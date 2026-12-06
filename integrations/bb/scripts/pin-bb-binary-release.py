#!/usr/bin/env python3
"""Review a published Highwater release and generate the bb plugin's checksum pins.

Run from any directory. Downloads stay under the repository's target/. Review the resulting
manifest before committing it; runtime provisioning never trusts remote checksums.
"""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import stat
import tarfile
import urllib.request
import zipfile

PACKAGE = Path(__file__).resolve().parents[1]
ROOT = PACKAGE.parents[1]
LIMIT = 32 * 1024 * 1024
EXPANDED = 128 * 1024 * 1024
TARGETS = {
    "darwin-arm64": "aarch64-apple-darwin",
    "darwin-x64": "x86_64-apple-darwin",
    "linux-arm64": "aarch64-unknown-linux-gnu",
    "linux-x64": "x86_64-unknown-linux-gnu",
    "win32-x64": "x86_64-pc-windows-msvc",
}

def download(url, limit=LIMIT):
    with urllib.request.urlopen(url, timeout=30) as response:
        if not response.url.startswith("https://"):
            raise ValueError("Download redirected away from HTTPS")
        data = response.read(limit + 1)
        if len(data) > limit:
            raise ValueError("Download exceeds size limit")
        return data

def sha(data):
    return hashlib.sha256(data).hexdigest()

def read_release_archive(data, archive_format, directory, executable):
    if len(data) > LIMIT:
        raise ValueError("Release archive exceeds size limit")

    required = {f"{directory}/{name}" for name in (executable, "LICENSE", "README.md", "CHANGELOG.md")}
    allowed = required | {f"{directory}/THIRD_PARTY_NOTICES.md"}
    seen = set()
    contents = {}
    expanded = 0

    def validate_member(name, is_directory, size):
        nonlocal expanded
        expanded += size
        if len(seen) >= 16 or size < 0 or expanded > EXPANDED:
            raise ValueError("Release archive exceeds expanded size or entry limit")
        if name in seen:
            raise ValueError(f"Duplicate release member: {name}")
        seen.add(name)
        if is_directory:
            if name not in (directory, directory + "/") or size != 0:
                raise ValueError(f"Unexpected release directory: {name}")
        elif name not in allowed:
            raise ValueError(f"Unexpected release file: {name}")

    if archive_format == "zip":
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            for entry in archive.infolist():
                kind = stat.S_IFMT(entry.external_attr >> 16)
                is_directory = entry.is_dir()
                expected_kind = stat.S_IFDIR if is_directory else stat.S_IFREG
                if entry.filename != entry.orig_filename:
                    raise ValueError("Invalid release member name")
                if entry.flag_bits & 1 or kind not in (0, expected_kind):
                    raise ValueError("Encrypted entries, links and special files are forbidden")
                validate_member(entry.filename, is_directory, entry.file_size)
                if not is_directory:
                    contents[entry.filename] = archive.read(entry)
    else:
        with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as archive:
            for entry in archive:
                if entry.type not in (tarfile.DIRTYPE, tarfile.REGTYPE, tarfile.AREGTYPE):
                    raise ValueError("Links and special files are forbidden")
                validate_member(entry.name, entry.isdir(), entry.size)
                if entry.isfile():
                    with archive.extractfile(entry) as stream:
                        contents[entry.name] = stream.read()

    if not required <= contents.keys():
        raise ValueError("Release archive is missing required files")
    binary = contents[f"{directory}/{executable}"]
    licence = contents[f"{directory}/LICENSE"]
    if not binary or not licence:
        raise ValueError("Release archive has an empty executable or licence")
    return binary, licence

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("version", help="Published release version, without v")
    args = parser.parse_args()
    version = args.version
    if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version):
        parser.error("Expected a stable semver version")
    release = json.loads(download(f"https://api.github.com/repos/nickcox/highwater/releases/tags/v{version}"))
    if release["draft"] or release["prerelease"]:
        raise ValueError("Expected a published stable release")
    assets = {a["name"]: a for a in release["assets"]}
    sums = dict((line.split()[1], line.split()[0]) for line in download(assets["SHA256SUMS"]["browser_download_url"]).decode().splitlines())
    output = ROOT / "target" / "bb-release-pins" / version
    output.mkdir(parents=True, exist_ok=True)
    platforms = {}
    for platform, target in TARGETS.items():
        directory = f"highwater-{version}-{target}"
        archive_format = "zip" if platform.startswith("win32") else "tar.gz"
        name = f"{directory}.{archive_format}"
        asset = assets[name]
        path = output / name
        data = path.read_bytes() if path.exists() else download(asset["browser_download_url"])
        digest = sha(data)
        if len(data) != asset["size"] or digest != sums[name] or "sha256:" + digest != asset["digest"]:
            raise ValueError(f"Release checksum mismatch: {name}")
        path.write_bytes(data)
        binary = "highwater.exe" if platform.startswith("win32") else "highwater"
        payload, licence = read_release_archive(data, archive_format, directory, binary)
        if licence.replace(b"\r\n", b"\n") != (ROOT / "LICENSE").read_bytes().replace(b"\r\n", b"\n"):
            raise ValueError("Release licence differs; review before pinning")
        platforms[platform] = {"target": target, "format": archive_format, "archiveSha256": digest, "archiveBytes": len(data), "binarySha256": sha(payload), "binaryBytes": len(payload), "licenceSha256": sha(licence)}
        print(platform, digest, sha(payload))
    release_pin = {"version": version, "platforms": platforms}
    destination = PACKAGE / "host/binary-release.json"
    old = json.loads(destination.read_text()) if destination.exists() else None
    if old and old["version"] == version and old != release_pin:
        raise ValueError("Existing pins changed for the same version; investigate the release")
    # The plugin uses only the release it pins; older pins are not kept.
    destination.write_text(json.dumps(release_pin, indent=2) + "\n")
    print(f"Review {destination}, including the release provenance, before committing.")

if __name__ == "__main__":
    main()
