"""Prepare pinned workers and run the fixed text projection over a frozen corpus."""

import errno
import hashlib
import os
import platform
import re
import resource
import selectors
import shutil
import signal
import struct
import subprocess
import tempfile
import time
import tomllib
from contextlib import contextmanager
from pathlib import Path, PurePosixPath

from . import BenchError
from .corpus import (BASELINE, MAPPING_CONFIDENCE, atomic_file, candidate_policy,
                     baseline_identity, case_fields, code, decode_json, evidence_policy, freeze_manifest, identity_allowlist, integer,
                     iter_cases, json_bytes, private_file,
                     read_json, read_manifest, require, result_roster, roster_entry, sha256,
                     valid_label, versioned)

FRAME_LIMIT = 16 * 1024 * 1024
ISOLATION_POLICY = "minimal-system-files-v2"
DEFAULT_TIMEOUT_MS = 10_000
SYSTEM_PATH = "/usr/bin:/bin:/usr/sbin:/sbin"


def _paths(values):
    require(isinstance(values, list) and all(isinstance(value, str) for value in values),
            "Candidate paths must be an array of strings.")
    return [_relative(value) for value in values]


def _relative(value):
    require(isinstance(value, str) and value and "\\" not in value and "\0" not in value,
            "Candidate paths must be portable relative paths.")
    path = PurePosixPath(value)
    require(not path.is_absolute() and ".." not in path.parts and str(path) == value and value != ".",
            "Candidate paths must be portable relative paths.")
    return value


def _regular(root, name):
    name = _relative(name)
    path = root / name
    require(root.resolve() == root and path.resolve() == path and path.is_file(),
            "A declared candidate input or executable is missing or is not a regular file.")
    return path


def _build_args(candidate):
    argv = candidate.get("build")
    require(isinstance(argv, list) and argv[:4] == ["cargo", "build", "--locked", "--release"]
            and len(argv) % 2 == 0, "Expected a locked release Cargo build command.")
    flags = {}
    for option, value in zip(argv[4::2], argv[5::2]):
        require(isinstance(option, str) and option not in flags and (
            (option in {"--bin", "--features"} and isinstance(value, str)
             and re.fullmatch(r"[A-Za-z0-9_,.-]+", value)) or option == "--manifest-path"
        ), "Unsupported option in candidate Cargo build command.")
        flags[option] = value
    manifest = PurePosixPath(_relative(flags.get("--manifest-path", "Cargo.toml")))
    paths = candidate["inputs"]
    require(all(PurePosixPath(path).name in {"Cargo.toml", "Cargo.lock", "build.rs"}
                or ("src" in PurePosixPath(path).parts[:-1] and PurePosixPath(path).suffix == ".rs")
                for path in paths), "Candidate builds may only stage declared Cargo or Rust source files.")
    require(manifest.name == "Cargo.toml" and str(manifest) in paths
            and str(manifest.with_name("Cargo.lock")) in paths,
            "Candidate build must declare the Cargo manifest and lockfile as inputs.")
    return argv


def _metadata_list(value):
    return isinstance(value, list) and all(isinstance(v, str) and 0 < len(v) <= 256
                                           and v.isascii() and v.isprintable() for v in value)


def _candidate_table(catalogue):
    require(versioned(catalogue) and isinstance(catalogue.get("candidates"), list),
            "Incompatible candidate catalogue.")
    table = {}
    for entry in catalogue["candidates"]:
        require(isinstance(entry, dict) and code(entry.get("id")) and valid_label(entry["id"]),
                "Invalid candidate ID.")
        candidate = dict(entry)
        identity = candidate["id"]
        require(identity != BASELINE and identity not in table, "Duplicate or reserved candidate ID.")
        candidate["executable"] = _relative(candidate.get("executable"))
        candidate["inputs"] = _paths(candidate.get("inputs", []))
        candidate["requiredAssets"] = _paths(candidate.get("requiredAssets", []))
        candidate["args"] = candidate.get("args", [])
        require(_metadata_list(candidate["args"]), "Invalid candidate runtime argument list.")
        for field in ("families", "provenance"):
            require(identity_allowlist(candidate.get(field, [])), "Invalid candidate metadata allowlist.")
        mapping = candidate.get("mappingConfidence")
        require(mapping is None or (isinstance(mapping, str) and mapping in MAPPING_CONFIDENCE),
                "Invalid candidate mapping confidence.")
        require(type(candidate.get("enabled", True)) is bool and
                type(candidate.get("diagnosticOnly", False)) is bool,
                "Invalid candidate catalogue flag.")
        _build_args(candidate)
        table[identity] = candidate
    return table


def _copy(root, output, name, mode=0o400):
    src = _regular(root, name)
    dest = output / name
    dest.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    # Using a new file rather than a symlink keeps the private run independent of builds.
    with src.open("rb") as source, dest.open("xb") as target:
        shutil.copyfileobj(source, target)
        os.fchmod(target.fileno(), mode)
    return sha256(dest)


def _clean_env(home):
    return {"PATH": SYSTEM_PATH, "HOME": str(home), "TMPDIR": str(home), "LANG": "C", "LC_ALL": "C",
            "TZ": "UTC", "OMP_NUM_THREADS": "1", "RAYON_NUM_THREADS": "1",
            "RUST_BACKTRACE": "0", "PYTHONDONTWRITEBYTECODE": "1"}


APPLE_TOOLS = Path("/Library/Developer/CommandLineTools")
APPLE_BOOT_TREES = tuple(map(Path, (
    "/System/Volumes/Preboot/Cryptexes", "/System/Cryptexes",
)))


def _sb_paths(paths, kind):
    return " ".join(f"({kind} {json_bytes(str(path)).decode('utf-8')})" for path in sorted(set(paths)))


def _reject_overlap(private_paths, exposed_trees, exposed_files=()):
    private_paths = [Path(item).resolve() for item in private_paths]
    for item in private_paths:
        require(not any(item.is_relative_to(root) or root.is_relative_to(item)
                        for root in map(Path.resolve, exposed_trees)),
                "Private or staging paths overlap a required system tree; move the checkout and private data outside it.")
        require(not any(path.resolve().is_relative_to(item) for path in exposed_files),
                "Private or staging paths overlap a system file needed for candidate isolation.")


def _apple_build_trees():
    return tuple(path.resolve() for path in (APPLE_TOOLS / "SDKs/MacOSX.sdk", APPLE_TOOLS / "usr/lib/clang"))


def check_source_locations(paths):
    """Reject explicitly selected private roots inside unavoidable system read trees."""
    if platform.system() == "Darwin":
        _reject_overlap(paths, [*APPLE_BOOT_TREES, *_apple_build_trees()])


def _rust_build_files(toolchain, target):
    std_path = f"lib/rustlib/{target}/lib"
    components = ((f"manifest-cargo-{target}", ("bin/cargo",)),
                  (f"manifest-rustc-{target}", ("bin/rustc", "lib/librustc", "lib/libLLVM")),
                  (f"manifest-rust-std-{target}", (f"{std_path}/",)))
    files = set()
    for filename, prefixes in components:
        manifest = toolchain / "lib/rustlib" / filename
        require(manifest.is_file() and manifest.resolve().is_relative_to(toolchain),
                "Candidate preparation requires installed rustup components with file manifests.")
        for line in manifest.read_text(encoding="utf-8").splitlines():
            if not line.startswith("file:"):
                continue
            name = line.removeprefix("file:")
            if name in prefixes or any(name.startswith(prefix) and Path(name).suffix in {".dylib", ".rlib", ".rmeta"}
                                       for prefix in prefixes):
                files.add(_regular(toolchain, name))
    require({toolchain / "bin/cargo", toolchain / "bin/rustc"} <= files
            and any(path.parent == toolchain / std_path for path in files),
            "The Rust toolchain's native compiler or standard library is missing.")
    # rustc enumerates this exact directory to locate its installed standard crates.
    return {toolchain / std_path, *files}


def _apple_system_build_paths(toolchain, build_env):
    sdk, resources = _apple_build_trees()
    require(Path(build_env["SDKROOT"]) == sdk, "The Apple SDK location changed before building.")
    tools = APPLE_TOOLS.resolve()
    for tree in (sdk, resources):
        require(tree.is_relative_to(tools) and tree.is_dir() and tree.stat().st_uid == 0
                and not tree.stat().st_mode & 0o022,
                "Candidate preparation needs Apple Command Line Tools with a root-owned SDK and clang resource tree.")
    system_files = [Path(name) for name in (
        "/bin/sh", "/bin/bash", "/usr/bin/env", "/usr/bin/xcrun", "/usr/bin/uname",
        "/usr/bin/sw_vers", "/private/etc/ssl/cert.pem", "/private/etc/ssl/openssl.cnf",
        "/private/etc/hosts", "/private/etc/resolv.conf",
        "/Library/Preferences/com.apple.dt.Xcode.plist", "/System/Library/CoreServices/SystemVersion.plist",
        "/System/Library/Keychains/SystemRootCertificates.keychain",
    )]
    system_files += [tools / "usr/bin" / name for name in
                     ("clang", "clang++", "ld", "ld-classic", "ar", "as", "libtool", "ranlib", "nm", "strip")]
    system_files += [tools / "usr/lib" / name for name in
                     ("libLTO.dylib", "libcodedirectory.dylib", "libswiftDemangle.dylib", "libtapi.dylib", "libxcrun.dylib")]
    for path in system_files:
        if path.is_file():
            require(path.resolve().stat().st_uid == 0 and not path.resolve().stat().st_mode & 0o022,
                    "A system compiler or certificate file is not root-owned and read-only to ordinary users.")
    rustc_target = "aarch64-apple-darwin" if platform.machine() == "arm64" else "x86_64-apple-darwin"
    return [sdk, resources], _rust_build_files(toolchain, rustc_target) | {p.resolve() for p in system_files if p.is_file()}


def _linux_runtime_files():
    arch = platform.machine()
    require(arch in ("x86_64", "aarch64"), "Candidate runtime isolation supports Linux x86_64 and aarch64 only.")
    libs = ("libc.so.6", "libm.so.6", "libgcc_s.so.1", "libpthread.so.0", "libdl.so.2",
            "librt.so.1", "libstdc++.so.6", "ld-linux-x86-64.so.2" if arch == "x86_64" else "ld-linux-aarch64.so.1")
    paths = {Path("/usr/bin/true")}
    for root in ("/usr/lib", "/lib", "/usr/lib64", "/lib64", f"/usr/lib/{arch}-linux-gnu", f"/lib/{arch}-linux-gnu"):
        paths.update(Path(root) / name for name in libs)
    paths = sorted(path for path in paths if path.is_file())
    require(all(path.resolve().stat().st_uid == 0 and not path.resolve().stat().st_mode & 0o022 for path in paths),
            "Linux candidate runtime files must be root-owned and read-only to ordinary users.")
    return paths


def _sandbox(directory, *, build=False, toolchain=None, build_env=None, private_paths=()):
    """Candidate processes see their stage or bundle, never a host package prefix."""
    system = platform.system()
    if system == "Darwin" and Path("/usr/bin/sandbox-exec").is_file():
        trees = []
        files = {Path(name) for name in ("/usr/bin/true", "/dev/null", "/dev/zero", "/dev/random", "/dev/urandom")}
        if build:
            trees, compiler_files = _apple_system_build_paths(toolchain, build_env)
            files.update(compiler_files)
        _reject_overlap([directory, *private_paths], [*APPLE_BOOT_TREES, *trees], files)
        read_trees = _sb_paths([directory, *trees], "subpath")
        read_files = _sb_paths(files, "literal")
        writable = f"(allow file-write* {_sb_paths([directory], 'subpath')})" if build else ""
        network = ('(allow network-outbound (remote tcp "*:443") (remote tcp "*:53") '
                   '(remote udp "*:53") (literal "/private/var/run/mDNSResponder"))') if build else "(deny network*)"
        # dyld-support grants the necessary Apple boot dependencies without importing
        # system.sb, which recursively grants system paths and additional services.
        profile = (f'(version 1) (deny default) (import "dyld-support.sb") '
                   f"(allow process-exec process-fork sysctl-read) (allow file-read-metadata) "
                   f"(allow file-read* file-map-executable {read_trees} {read_files}) "
                   f'(allow file-write-data (literal "/dev/null")) {writable} {network}')
        return ["/usr/bin/sandbox-exec", "-p", profile]
    if system == "Linux":
        require(not build, "Isolated network-enabled candidate preparation is not available on Linux; use macOS or run baseline-only.")
        bwrap = shutil.which("bwrap", path=SYSTEM_PATH)
        if bwrap:
            files = _linux_runtime_files()
            _reject_overlap([directory, *private_paths], [], files)
            prefix = [bwrap, "--die-with-parent", "--unshare-all"]
            for path in files:
                prefix += ["--ro-bind", str(path.resolve()), str(path)]
            return prefix + ["--dev", "/dev", "--ro-bind", str(directory), str(directory),
                             "--chdir", str(directory), "--"]
    raise BenchError("Candidate isolation requires macOS sandbox-exec or Linux bubblewrap with user namespaces.")


def _quiet_output(argv):
    try:
        return subprocess.check_output(argv, stderr=subprocess.DEVNULL, timeout=15).decode("utf-8")
    except (OSError, subprocess.SubprocessError, UnicodeError):
        return ""


def _probe(prefix, directory):
    try:
        subprocess.run(prefix + ["/usr/bin/true"], cwd=directory, env=_clean_env(directory),
                       stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                       stderr=subprocess.DEVNULL, check=True, timeout=15)
    except (OSError, subprocess.SubprocessError):
        raise BenchError("Cannot start candidate isolation; check sandbox-exec or Linux bubblewrap user namespaces.") from None


def _apple_build_env():
    if platform.system() != "Darwin":
        return {}
    clang = APPLE_TOOLS / "usr/bin/clang"
    sdk = APPLE_TOOLS / "SDKs/MacOSX.sdk"
    require(clang.is_file() and sdk.is_dir(), "Install Apple Command Line Tools before preparing candidates.")
    arch = "AARCH64" if platform.machine() == "arm64" else "X86_64"
    return {"CC": str(clang), "SDKROOT": str(sdk.resolve()),
            "CARGO_HTTP_SSL_CAINFO": "/private/etc/ssl/cert.pem",
            f"CARGO_TARGET_{arch}_APPLE_DARWIN_LINKER": str(clang)}


def _rust_version(text):
    match = re.fullmatch(r"(\d+)\.(\d+)(?:\.(\d+))?", text) if isinstance(text, str) else None
    require(match is not None, "Invalid candidate Rust version requirement.")
    return tuple(int(part or 0) for part in match.groups())


def _required_toolchains(stage, builds):
    requirements = {}
    for argv in builds:
        options = dict(zip(argv[4::2], argv[5::2]))
        name = options.get("--manifest-path", "Cargo.toml")
        with _regular(stage, name).open("rb") as stream:
            manifest = tomllib.load(stream)
        version = manifest.get("package", {}).get("rust-version")
        require(version is not None, "Each worker Cargo manifest must declare package.rust-version.")
        requirements[name] = _rust_version(version)
    return requirements


def _toolchain(minimum):
    rustup = shutil.which("rustup") or (Path.home() / ".cargo/bin/rustup")
    # Listing installed toolchains does not install or update one. Do not mount user
    # configuration or registry caches in the build sandbox.
    installed = _quiet_output([rustup, "toolchain", "list", "--verbose"])
    bins = []
    for line in installed.splitlines():
        match = re.match(r"^\S+\s+(?:\([^)]*\)\s+)?(/.*)$", line)
        if match:
            bins.append(Path(match[1]) / "bin")
    bins.extend(Path(path) for path in SYSTEM_PATH.split(":"))
    for directory in bins:
        cargo, rustc = (directory / tool for tool in ("cargo", "rustc"))
        if not (cargo.is_file() and rustc.is_file()) or any(path.resolve().name == "rustup" for path in (cargo, rustc)):
            continue
        version = _quiet_output([rustc, "--version"]).strip()
        match = re.match(r"^rustc (\d+\.\d+\.\d+) ", version)
        if match and _rust_version(match[1]) >= minimum:
            return cargo.resolve(), rustc.resolve()
    dotted = ".".join(map(str, minimum))
    raise BenchError(f"Prepare requires an installed stable Rust toolchain at least {dotted}; nothing was installed.")


def _kill_group(process):
    try:
        os.killpg(process.pid, signal.SIGKILL)
    except ProcessLookupError:
        pass
    except PermissionError:
        # Darwin may return EPERM when the process group contains only a zombie.
        if process.poll() is None:
            process.kill()
    process.wait()


def prepare(output, catalogue_path, selected):
    """Build only from declared public inputs. Never pass corpus paths into this stage."""
    require(platform.system() == "Darwin", "Isolated candidate preparation currently requires macOS and Apple Command Line Tools.")
    catalogue_path = catalogue_path.resolve()
    catalogue_digest = sha256(catalogue_path)
    catalogue = read_json(catalogue_path, "candidate catalogue")
    table = _candidate_table(catalogue)
    root = catalogue_path.parent
    chosen = selected or [name for name, entry in table.items() if entry.get("enabled", True)]
    require(chosen and len(set(chosen)) == len(chosen) and all(name in table for name in chosen),
            "Select known candidate IDs without duplicates.")
    require(integer(catalogue.get("maxFrameBytes", FRAME_LIMIT), FRAME_LIMIT, FRAME_LIMIT),
            "Candidate catalogue frame limit is incompatible with this runner.")
    entries = [table[name] for name in chosen]
    require(all(entry.get("families") and entry.get("provenance") for entry in entries),
            "Selected candidate requires pinned family and provenance lists before preparation.")
    workers = {}
    for entry in entries:
        build_command = tuple(entry["build"])
        require(workers.setdefault(entry["executable"], build_command) == build_command,
                "Different candidate Cargo builds cannot share an executable path.")
        for name in entry["inputs"] + entry["requiredAssets"]:
            _regular(root, name)
    bundle = output / "bundle"
    bundle.mkdir(mode=0o700)
    sources, artifacts = {}, {}
    with tempfile.TemporaryDirectory(prefix=".build-", dir=output) as stage_name:
        stage = Path(stage_name)
        for name in sorted({name for entry in entries for name in entry["inputs"]}):
            sources[name] = _copy(root, stage, name)
        builds = sorted({tuple(entry["build"]) for entry in entries})
        requirements = _required_toolchains(stage, builds)
        cargo, rustc = _toolchain(max(requirements.values()))
        build_env = _apple_build_env()
        require(cargo.parent == rustc.parent, "Cargo and rustc must be in the same installed toolchain.")
        build = _sandbox(stage, build=True, toolchain=cargo.parent.parent, build_env=build_env,
                         private_paths=(output, root, Path(__file__).resolve().parents[2]))
        _probe(build, stage)
        env = _clean_env(stage)
        env.update({"PATH": f"{cargo.parent}:{SYSTEM_PATH}", "CARGO_HOME": str(stage / ".cargo"),
                    "RUSTC": str(rustc), "CARGO_TERM_COLOR": "never"})
        env.update(build_env)
        for argv in builds:
            try:
                process = subprocess.Popen(build + [str(cargo), *argv[1:]], cwd=stage, env=env,
                                           stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                                           stderr=subprocess.DEVNULL, start_new_session=True)
                try:
                    require(process.wait(timeout=1800) == 0,
                            "Candidate Cargo build failed in isolation; check the catalogue inputs and dependency access.")
                finally:
                    _kill_group(process)
            except (OSError, subprocess.SubprocessError):
                raise BenchError("Could not complete the isolated Cargo build; check the toolchain and sandbox.") from None
            require(all(sha256(_regular(stage, name)) == digest for name, digest in sources.items()),
                    "Candidate build modified a declared source input.")
            for executable, command in workers.items():
                if command == argv:
                    require(os.access(_regular(stage, executable), os.X_OK), "Candidate worker is not executable.")
                    artifacts[executable] = _copy(stage, bundle, executable, 0o500)
        for entry in entries:
            for name in entry["requiredAssets"]:
                require(name not in workers,
                        "Candidate asset path collides with an executable.")
                if name not in artifacts:
                    artifacts[name] = _copy(root, bundle, name)
                sources[name] = artifacts[name]
    require(sha256(catalogue_path) == catalogue_digest and
            all(sha256(_regular(root, name)) == digest for name, digest in sources.items()),
            "Candidate sources, catalogue or assets changed during preparation.")
    with atomic_file(output / "catalogue.json", 0o400, fresh=True) as snapshot:
        snapshot.write(catalogue_path.read_bytes())
    require(sha256(output / "catalogue.json") == catalogue_digest,
            "Candidate catalogue changed during preparation.")
    freeze_manifest(output, {"schemaVersion": 1, "kind": "preparedWorkers", "catalogueSha256": catalogue_digest,
                             "isolationPolicy": ISOLATION_POLICY,
                             "candidates": entries, "notPrepared": sorted(table.keys() - set(chosen)),
                             "inputs": sources, "artifacts": artifacts,
                             "platform": [platform.system(), platform.machine()],
                             "toolchain": {"requirements": requirements,
                                           "rustc": _quiet_output([rustc, "-vV"]).strip(),
                                           "cargo": _quiet_output([cargo, "--version"]).strip()}})


def verify_prepared(directory, manifest_digest=None):
    manifest = read_manifest(directory, "preparedWorkers")
    require(manifest.get("isolationPolicy") == ISOLATION_POLICY,
            "Prepared workers use an older isolation policy; prepare again in a new directory.")
    if manifest_digest is not None:
        require(sha256(directory / "manifest.json") == manifest_digest,
                "Prepared worker manifest differs from the frozen run manifest.")
    snapshot = directory / "catalogue.json"
    private_file(snapshot)
    require(sha256(snapshot) == manifest.get("catalogueSha256"), "Frozen candidate catalogue has changed.")
    require(manifest.get("platform") == [platform.system(), platform.machine()],
            "Prepared workers were built for a different platform.")
    bundle = directory / "bundle"
    require(not bundle.is_symlink() and bundle.is_dir(), "Prepared worker bundle is missing.")
    table = _candidate_table(manifest)
    require(table and all(entry.get("families") and entry.get("provenance") for entry in table.values()),
            "Prepared candidates must declare pinned family and provenance lists.")
    expected = {entry["executable"] for entry in table.values()}
    expected.update(name for entry in table.values() for name in entry["requiredAssets"])
    require(isinstance(manifest.get("artifacts"), dict) and set(manifest["artifacts"]) == expected,
            "Prepared worker artifact list is incompatible.")
    actual = {path.relative_to(bundle).as_posix() for path in bundle.rglob("*")
              if not path.is_dir() or path.is_symlink()}
    require(actual == expected, "Prepared worker bundle contains missing or undeclared files.")
    for name, digest in manifest["artifacts"].items():
        path = _regular(bundle, name)
        private_file(path)
        require(sha256(path) == digest, "A prepared worker executable or asset has changed.")
    return table


def _limits():
    resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
    resource.setrlimit(resource.RLIMIT_FSIZE, (16 * 1024 * 1024,) * 2)
    # macOS does not reliably enforce RLIMIT_AS for all allocations.
    if platform.system() == "Linux":
        resource.setrlimit(resource.RLIMIT_AS, (2 * 1024**3,) * 2)


class _WorkerFailure(Exception):
    pass


class Worker:
    def __init__(self, argv, directory, timeout_ms):
        self.argv = argv
        self.directory = directory
        self.timeout = timeout_ms / 1000
        self.process = None
        self.serial = 0

    def _start(self):
        self.process = subprocess.Popen(
            self.argv, cwd=self.directory, env=_clean_env(self.directory), stdin=subprocess.PIPE,
            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, start_new_session=True,
            preexec_fn=_limits, bufsize=0,
        )
        os.set_blocking(self.process.stdin.fileno(), False)
        os.set_blocking(self.process.stdout.fileno(), False)

    def close(self):
        if self.process is not None:
            try:
                _kill_group(self.process)
            finally:
                self.process.stdin.close()
                self.process.stdout.close()
            self.process = None

    @staticmethod
    @contextmanager
    def _ready(fd, event, deadline):
        with selectors.DefaultSelector() as selector:
            selector.register(fd, event)
            remaining = deadline - time.monotonic()
            if remaining <= 0 or not selector.select(remaining):
                raise _WorkerFailure("worker_timeout")
            yield

    def _read(self, length, deadline):
        data = bytearray()
        fd = self.process.stdout.fileno()
        while len(data) < length:
            with self._ready(fd, selectors.EVENT_READ, deadline):
                try:
                    chunk = os.read(fd, length - len(data))
                except BlockingIOError:
                    continue
            if not chunk:
                raise _WorkerFailure("truncated_worker_frame" if data else "worker_eof")
            data.extend(chunk)
        return data

    def _write(self, frame, deadline):
        left = memoryview(frame)
        fd = self.process.stdin.fileno()
        while left:
            with self._ready(fd, selectors.EVENT_WRITE, deadline):
                try:
                    left = left[os.write(fd, left):]
                except BlockingIOError:
                    continue

    def count(self, candidate, target, text):
        """Return a validated response or a stable local error, never worker stderr."""
        self.serial += 1
        request_id = f"r{self.serial}"
        if len(text) > FRAME_LIMIT:
            return {"status": "error", "errorCode": "request_frame_too_large"}
        request = json_bytes({"schemaVersion": 1, "requestId": request_id, "candidate": candidate,
                              "target": target, "text": text})
        if len(request) > FRAME_LIMIT:
            return {"status": "error", "errorCode": "request_frame_too_large"}
        deadline = time.monotonic() + self.timeout
        try:
            if self.process is None:
                try:
                    self._start()
                except (OSError, subprocess.SubprocessError):
                    raise _WorkerFailure("worker_start_failed") from None
            self._write(struct.pack(">I", len(request)) + request, deadline)
            size = struct.unpack(">I", self._read(4, deadline))[0]
            if not 0 < size <= FRAME_LIMIT:
                raise _WorkerFailure("invalid_worker_frame_size")
            try:
                response = decode_json(self._read(size, deadline))
            except (ValueError, RecursionError):
                raise _WorkerFailure("invalid_worker_json") from None
            return _response(response, request_id)
        except _WorkerFailure as error:
            self.close()
            return {"status": "error", "errorCode": str(error)}
        except OSError as error:
            self.close()
            return {"status": "error", "errorCode": "worker_eof" if error.errno == errno.EPIPE else "worker_io"}


def _response(response, request_id):
    if (not versioned(response) or response.get("requestId") != request_id or not
            {"status", "tokens", "family", "provenance", "errorCode"} <= response.keys()):
        raise _WorkerFailure("invalid_worker_response")
    status = response["status"]
    if status not in ("ok", "unsupported", "error") or (status == "ok" and not integer(response["tokens"])) or (
            status != "ok" and response["tokens"] is not None):
        raise _WorkerFailure("invalid_worker_count")
    for field in ("family", "provenance", "errorCode"):
        if response[field] is not None:
            if not isinstance(response[field], str) or len(response[field]) > 1024:
                raise _WorkerFailure("invalid_worker_response")
    if status == "ok" and response["errorCode"] is not None:
        raise _WorkerFailure("invalid_worker_response")
    for field in ("engineLoadNs", "countNs"):
        if field in response and response[field] is not None and not integer(response[field]):
            raise _WorkerFailure("invalid_worker_timing")
    if status != "ok":
        # Never persist arbitrary worker strings, even error messages that look like identifiers.
        response["errorCode"] = "worker_unsupported" if status == "unsupported" else "worker_reported_error"
    return response


def _result(case, split, candidate):
    return {**case_fields(case), "split": split, "candidate": candidate,
            "status": "unsupported", "predictedTokens": None, "errorCode": "no_parts",
            "family": None, "provenance": None}


def baseline_result(case, split):
    result = _result(case, split, BASELINE)
    result.update(baseline_identity(case))
    counts = [part["baselineTokens"] for part in case["parts"]]
    if counts:
        if any(value is None for value in counts):
            result["errorCode"] = "missing_baseline_part"
        elif not integer(total := sum(counts)):
            result.update(status="error", errorCode="count_overflow")
        else:
            result.update(status="ok", predictedTokens=total, errorCode=None)
    return result


def candidate_result(case, split, candidate, worker):
    result = _result(case, split, candidate["id"])
    result.update(diagnosticOnly=candidate.get("diagnosticOnly", False),
                  mappingConfidence=candidate.get("mappingConfidence"))
    if not case["parts"]:
        return result
    started = time.perf_counter_ns()
    total = 0
    status, error = "ok", None
    chosen = None
    engine_load, engine_count = [], []
    for part in case["parts"]:
        response = worker.count(candidate["id"], case["target"], part["text"])
        status, error = response["status"], response["errorCode"]
        if status != "ok":
            # No partial counts. Stop at the first failed or unsupported part so one
            # unavailable worker cannot incur a timeout per part of a long history.
            break
        family, provenance = response.get("family"), response.get("provenance")
        if family not in candidate["families"] or provenance not in candidate["provenance"]:
            status, error = "error", "invalid_worker_metadata"
            break
        identity = (family, provenance)
        if chosen is not None and identity != chosen:
            status, error = "error", "mixed_worker_identity"
            break
        chosen = identity
        total += response["tokens"]
        if response.get("engineLoadNs") is not None:
            engine_load.append(response["engineLoadNs"])
        engine_count.append(response.get("countNs"))
    result["wallElapsedNs"] = time.perf_counter_ns() - started
    if status != "ok":
        result.update(status=status, errorCode=error)
    elif not integer(total):
        result.update(status="error", errorCode="count_overflow")
    else:
        result.update(status="ok", predictedTokens=total, errorCode=None, family=chosen[0], provenance=chosen[1])
        for field, values in (("engineLoadNs", engine_load), ("countNs", engine_count)):
            if values and all(value is not None for value in values) and integer(value := sum(values)):
                result[field] = value
    return result


def verify_corpus(directory, manifest):
    frozen = manifest.get("files")
    require(isinstance(frozen, dict) and set(frozen) == {"corpus.jsonl", "export-manifest.json"},
            "Corpus file list in the run manifest is incompatible.")
    for name, digest in frozen.items():
        path = directory / name
        private_file(path)
        require(sha256(path) == digest, "Frozen corpus or exporter manifest has changed.")


def run(directory):
    manifest = read_manifest(directory, "tokenizerRun")
    verify_corpus(directory, manifest)
    names, expected_cases, expected_digest, policies, baseline_expected = result_roster(manifest)
    policy = evidence_policy(manifest)
    timeout = manifest.get("workerTimeoutMs")
    splits = manifest.get("splits")
    resampling = manifest.get("resamplingGroups")
    require(integer(timeout, 1, 600_000) and isinstance(splits, dict) and isinstance(resampling, dict)
            and splits.keys() == resampling.keys()
            and all(split in ("development", "evaluation") and code(resampling[group])
                    and splits.get(resampling[group]) == split
                    and resampling.get(resampling[group]) == resampling[group]
                    for group, split in splits.items()),
            "Run timeout or split assignment is incompatible.")
    prepared = manifest.get("prepared")
    if prepared is None:
        table = {}
    else:
        require(isinstance(prepared, dict) and isinstance(prepared.get("directory"), str)
                and isinstance(prepared.get("manifestSha256"), str), "Prepared worker selection is incompatible.")
        location = (directory / prepared["directory"]).resolve()
        table = verify_prepared(location, prepared["manifestSha256"])
    require(names == [BASELINE, *table] and
            all(candidate_policy(entry) == policies[name] for name, entry in table.items()),
            "Frozen result roster is incompatible with the prepared candidates.")
    if prepared is not None:
        bundle = location / "bundle"
        prefix = _sandbox(bundle, private_paths=(directory,))
        _probe(prefix, bundle)
    corpus = directory / "corpus.jsonl"
    counters = {identity: {} for identity in names}
    with atomic_file(directory / "results.jsonl") as stream:
        for identity in counters:
            candidate = table.get(identity)
            worker = None if candidate is None else Worker(
                prefix + [str(bundle / candidate["executable"]), *candidate["args"]], bundle, timeout)
            digest = hashlib.sha256()
            baseline_digest = hashlib.sha256() if worker is None else None
            try:
                for case in iter_cases(corpus):
                    require(evidence_policy(case) == policy, "Corpus case evidence policy differs from the run manifest.")
                    split = splits.get(case["groupId"])
                    require(split is not None, "Frozen split is missing a corpus group.")
                    result = (baseline_result(case, split) if worker is None
                              else candidate_result(case, split, candidate, worker))
                    result["resamplingGroupId"] = resampling[case["groupId"]]
                    digest.update(roster_entry(result))
                    if baseline_digest is not None:
                        baseline_digest.update(roster_entry(result, baseline={field: result[field] for field in
                                              ("family", "provenance", "baselineMethod", "baselineFallback")}))
                    counts = counters[identity]
                    label = result["errorCode"] or "ok"
                    counts[label] = counts.get(label, 0) + 1
                    stream.write(json_bytes(result) + b"\n")
            finally:
                if worker is not None:
                    worker.close()
            require(sum(counters[identity].values()) == expected_cases and digest.hexdigest() == expected_digest
                    and (baseline_digest is None or baseline_digest.hexdigest() == baseline_expected),
                    "Incomplete result roster or mismatched case metadata; the new results were not published.")
        verify_corpus(directory, manifest)
        if prepared is not None:
            verify_prepared(location, prepared["manifestSha256"])
    return counters
