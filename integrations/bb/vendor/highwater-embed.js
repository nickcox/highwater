// node_modules/svelte/src/internal/shared/utils.js
var e = Array.isArray, t = Array.prototype.indexOf, n = Array.prototype.includes, r = Array.from, i = Object.defineProperty, a = Object.getOwnPropertyDescriptor, o = Object.getOwnPropertyDescriptors, s = Object.prototype, c = Array.prototype, l = Object.getPrototypeOf, u = Object.isExtensible, d = () => {};
function f(e) {
	for (var t = 0; t < e.length; t++) e[t]();
}
function p() {
	var e, t;
	return {
		promise: new Promise((n, r) => {
			e = n, t = r;
		}),
		resolve: e,
		reject: t
	};
}
function m(e, t) {
	if (Array.isArray(e)) return e;
	if (t === void 0) return Array.from(e);
	if (!(Symbol.iterator in Object(e))) {
		let n = Math.min(t, e.length);
		return Array.from({ length: n }, (t, n) => e[n]);
	}
	let n = [];
	for (let r of e) if (n.push(r), n.length === t) break;
	return n;
}
// node_modules/svelte/src/internal/client/constants.js
var h = 1 << 24, g = 1024, _ = 2048, v = 4096, y = 8192, b = 16384, x = 32768, S = 1 << 25, ee = 65536, C = 1 << 19, w = 1 << 20, T = 1 << 25, E = 1 << 21, D = 1 << 22, te = 1 << 23, O = 1 << 26, k = Symbol("$state"), ne = Symbol("component"), A = Symbol("legacy props"), re = Symbol("attributes"), ie = Symbol("class"), ae = Symbol("style"), oe = Symbol("text"), se = Symbol("form reset");
new class extends Error {
	name = "StaleReactionError";
	message = "The reaction that called `getAbortSignal()` was re-run or destroyed";
}();
var ce = !!globalThis.document?.contentType && /* @__PURE__ */ globalThis.document.contentType.includes("xml"), le = {}, ue = Symbol("uninitialized"), de = "http://www.w3.org/2000/svg";
function fe() {
	console.warn("https://svelte.dev/e/derived_inert");
}
function pe(e) {
	console.warn("https://svelte.dev/e/hydration_mismatch");
}
function me() {
	console.warn("https://svelte.dev/e/select_multiple_invalid_value");
}
function he() {
	console.warn("https://svelte.dev/e/svelte_boundary_reset_noop");
}
// node_modules/svelte/src/internal/client/dom/hydration.js
var j = !1;
function ge(e) {
	j = e;
}
var _e;
function ve(e) {
	if (e === null) throw pe(), le;
	return _e = e;
}
function ye() {
	return ve(/* @__PURE__ */ gn(_e));
}
function M(e) {
	if (j) {
		if (/* @__PURE__ */ gn(_e) !== null) throw pe(), le;
		_e = e;
	}
}
function be(e = 1) {
	if (j) {
		for (var t = e, n = _e; t--;) n = /* @__PURE__ */ gn(n);
		_e = n;
	}
}
function xe(e = !0) {
	for (var t = 0, n = _e;;) {
		if (Tn(n) === 8) {
			var r = In(n) ?? "";
			if (r === "]") {
				if (t === 0) return n;
				--t;
			} else (r === "[" || r === "[!" || r.startsWith("[?") || r[0] === "[" && !isNaN(Number(r.slice(1)))) && (t += 1);
		}
		var i = /* @__PURE__ */ gn(n);
		e && Mn(n), n = i;
	}
}
function Se(e) {
	if (!e || Tn(e) !== 8) throw pe(), le;
	return In(e) ?? "";
}
// node_modules/svelte/src/internal/client/reactivity/equality.js
function Ce(e) {
	return e === this.v;
}
function we(e, t) {
	return e == e ? e !== t || typeof e == "object" && !!e || typeof e == "function" : t == t;
}
function Te(e) {
	return !we(e, this.v);
}
// node_modules/svelte/src/internal/shared/errors.js
function Ee(e) {
	throw Error("https://svelte.dev/e/lifecycle_outside_component");
}
function De(e, t, n) {
	throw Error("https://svelte.dev/e/each_key_duplicate");
}
function Oe(e) {
	throw Error("https://svelte.dev/e/effect_in_teardown");
}
function ke() {
	throw Error("https://svelte.dev/e/effect_in_unowned_derived");
}
function Ae(e) {
	throw Error("https://svelte.dev/e/effect_orphan");
}
function je() {
	throw Error("https://svelte.dev/e/effect_update_depth_exceeded");
}
function Me() {
	throw Error("https://svelte.dev/e/invalid_bundler_config");
}
function Ne(e) {
	throw Error("https://svelte.dev/e/props_invalid_value");
}
function Pe() {
	throw Error("https://svelte.dev/e/state_descriptors_fixed");
}
function Fe() {
	throw Error("https://svelte.dev/e/state_prototype_fixed");
}
function Ie() {
	throw Error("https://svelte.dev/e/state_unsafe_mutation");
}
function Le() {
	throw Error("https://svelte.dev/e/svelte_boundary_reset_onerror");
}
// node_modules/svelte/src/internal/client/dom/task.js
var N = [];
function Re() {
	var e = N;
	N = [], f(e);
}
function ze(e) {
	if (N.length === 0 && !Tt) {
		var t = N;
		queueMicrotask(() => {
			t === N && Re();
		});
	}
	N.push(e);
}
function Be() {
	for (; N.length > 0;) Re();
}
// node_modules/svelte/src/internal/client/reactivity/status.js
var Ve = ~(_ | v | g);
function He(e, t) {
	e.f = e.f & Ve | t;
}
function Ue(e) {
	e.f & 512 || e.edges === null ? He(e, g) : He(e, v);
}
// node_modules/svelte/src/internal/shared/context.js
function We(e) {
	let t = e.p;
	for (; t !== null && t.c === null;) t = t.p;
	return t?.c ?? null;
}
function Ge(e, t) {
	return e === null && Ee(t), e.c ??= new Map(We(e) || void 0);
}
// node_modules/svelte/src/internal/client/context.js
var Ke = null;
function qe(e) {
	Ke = e;
}
function Je(e) {
	return Ge(Ke, "getContext").get(e);
}
function Ye(e, t) {
	return Ge(Ke, "setContext").set(e, t), t;
}
function Xe(e, t = !1, n) {
	Ke = {
		p: Ke,
		i: !1,
		c: null,
		e: null,
		s: e,
		x: null,
		r: zr,
		l: null
	};
}
function Ze(e) {
	var t = Ke, n = t.e;
	if (n !== null) {
		t.e = null;
		for (var r of n) or(r);
	}
	return e !== void 0 && (t.x = e), t.i = !0, Ke = t.p, Qe(e);
}
function Qe(e = {}) {
	return i(e, ne, { value: !0 }), e;
}
function $e() {
	return !0;
}
// node_modules/svelte/src/internal/client/custom-renderer/state.js
var et = null;
// node_modules/svelte/src/internal/client/reactivity/async.js
function tt(e, t, n, r) {
	r(t.map($e() ? rt : at));
}
function nt(e) {
	for (; e.merged !== null;) e = e.merged;
	return e;
}
/*#__NO_SIDE_EFFECTS__*/
function rt(e) {
	var t = 2 | _;
	return zr !== null && (zr.f |= C), {
		ctx: Ke,
		deps: null,
		dv: null,
		edges: null,
		effects: null,
		equals: Ce,
		f: t,
		fn: e,
		reactions: null,
		rv: 0,
		v: ue,
		wv: 0,
		parent: zr,
		ac: null
	};
}
var it = Symbol("obsolete");
/*#__NO_SIDE_EFFECTS__*/
function P(e) {
	let t = /* @__PURE__ */ rt(e);
	return Hr(t), t;
}
/*#__NO_SIDE_EFFECTS__*/
function at(e) {
	let t = /* @__PURE__ */ rt(e);
	return t.equals = Te, t;
}
function ot(e) {
	var t = e.effects;
	if (t !== null) {
		e.effects = null;
		for (var n = 0; n < t.length; n += 1) vr(t[n]);
	}
}
function st(e) {
	var t = zr, n = e.parent;
	if (!Mr && n !== null && e.v !== ue && n.f & 24576) return fe(), Ue(e), e.v;
	Br(n);
	try {
		return ot(e), gi(e);
	} finally {
		Br(t);
	}
}
function ct(e) {
	var t = e;
	if (ui(t)) {
		var n = St?.records, r = n?.get(t);
		r !== void 0 && si(r.deps, r.dv) ? (n.delete(t), Ci(t, r)) : st(t);
	}
}
function lt(e) {
	var t = xt, n = t.get(e);
	if (n !== void 0 || $r !== null && !(e.f & 512) && (n = ri(e), n !== void 0)) return n;
	var r = ei, i = St, a = bt.get(e), o = a ?? e, s = a === void 0 ? (e.f & O) !== 0 : a.assigned, c = i.get_record(e);
	return s && !ci((c ?? e).deps, o.wv) ? n = o : c !== void 0 && si(c.deps, c.dv) ? n = c : a === void 0 && !s && e.dv !== null && si(e.deps, e.dv) ? n = e : (st(e), n = i.records?.get(e) ?? e), e.f & 512 ? t.set(e, n) : $r !== null && ii(e, n, r), n;
}
function ut(e) {
	if (e.effects !== null) for (let t of e.effects) (t.teardown || t.f & 0x8000000) && (t.teardown?.(), t.fn !== null && (t.teardown = d), Oi(t), gr(t));
}
function dt(e) {
	if (e.effects !== null) for (let t of e.effects) t.teardown && t.fn !== null && ki(t);
}
// node_modules/svelte/src/internal/client/reactivity/batch.js
var ft = null, pt = null, mt = null, ht = null, gt = null;
function _t(e) {
	gt = e;
}
function vt(e) {
	var t = gt = {
		reverted_values: new Map(gt?.reverted_values),
		derived_cache: /* @__PURE__ */ new Map(),
		parent: gt
	};
	for (let [n, r] of e ?? []) t.reverted_values.set(n, r);
	return t;
}
function yt(e) {
	for (var t = gt; t !== null; t = t.parent) t.reverted_values.delete(e), t.derived_cache.clear();
}
var bt = null, xt = null, St = null, Ct = null, wt = /* @__PURE__ */ new Set(), Tt = !1, Et = null, Dt = null, Ot = 0, kt = null, At = 0, jt = 1, Mt = null, Nt = class e {
	id = jt++;
	started = !1;
	linked = !0;
	prev = null;
	next = null;
	async_deriveds = /* @__PURE__ */ new Map();
	current = /* @__PURE__ */ new Map();
	previous = /* @__PURE__ */ new Map();
	records = null;
	folded = [];
	#e = /* @__PURE__ */ new Map();
	#t = /* @__PURE__ */ new Map();
	#n = /* @__PURE__ */ new Map();
	#r = [];
	#i = null;
	#a = /* @__PURE__ */ new Map();
	#o = [];
	#s = /* @__PURE__ */ new Set();
	#c = /* @__PURE__ */ new Set();
	is_fork = !1;
	merged = null;
	merge_requests = /* @__PURE__ */ new Set();
	#l = !1;
	constructor() {
		pt === null ? ft = pt = this : (pt.next = this, this.prev = pt), pt = this;
	}
	#u() {
		return !1;
	}
	#d(e) {
		return this.#s.has(e) || !!(e.f & 33554432) && !this.#c.has(e);
	}
	is_skipped(e) {
		for (var t = e; t !== null; t = t.parent) if (this.#d(t)) return !0;
		return !1;
	}
	is_blocked_by(e, t = null) {
		return !1;
	}
	is_boundary_ready(e) {
		return !0;
	}
	skip_effect(e) {
		this.#s.add(e), this.#c.delete(e);
	}
	unskip_effect(e) {
		(this.#s.delete(e) || !this.#c.has(e) && (e.f & 33554432 || this.folded.some((t) => t.#s.has(e)))) && this.revalidate_branch(e), this.#c.add(e);
	}
	unskip_new_effect(e) {
		this.#c.add(e);
	}
	revalidate_branch(e) {
		for (var t = e.first; t !== null; t = t.next) {
			var n = t.f;
			!(n & 24576) && !this.#d(t) && (!(n & 131168) && t.fn !== null && this.schedule(t, v), this.revalidate_branch(t));
		}
	}
	#f() {
		var e = [];
		for (let i of this.#o) if (!(i.f & 16384 || !(i.f & 6144))) {
			for (var t = i, n = !1; t.parent !== null;) {
				t = t.parent;
				var r = t.f;
				if (r & 96) {
					if (!(r & 1024)) {
						n = !0;
						break;
					}
					t.f ^= g;
				}
			}
			n || e.push(t);
		}
		return this.#o = [], e;
	}
	#p() {
		for (var e = this; e !== null;) e = e.#m();
	}
	#m() {
		if (mt = ht = this, this.#r.length > 0) {
			for (let e of this.#r) {
				var t = this.#n.get(e) ?? 0;
				t <= 1 ? this.#n.delete(e) : this.#n.set(e, t - 1);
			}
			this.#r.length = 0;
		}
		if (gt?.derived_cache.clear(), this.started = !0, Mt = this.id, this.#a.size > 0) {
			for (let [e, t] of this.#a) this.#S(e, t);
			this.#a.clear();
		}
		this.activate();
		for (var n = Et = [], r = [], i = Dt = []; this.#o.length > 0;) {
			Ot++ > 1e3 && (this.#w(), Ft());
			for (let e of this.#f()) try {
				this.#h(e, n, r);
			} catch (t) {
				throw Gt(e, !0), this.#u() || this.discard(), t;
			}
			if (this.#o.length > 0) {
				for (let e of r) this.#o.push(e);
				for (let e of n) this.#o.push(e);
				r.length = 0, n.length = 0;
			}
		}
		if (mt = null, i.length > 0) {
			var a = e.ensure();
			for (let e of i) e.f & 1024 || a.schedule(e, v);
		}
		if (Et = null, Dt = null, this.merge_requests.size > 0) {
			let e = Array.from(this.merge_requests, nt).filter((e) => e !== this && e.linked && !e.is_fork).sort((e, t) => e.id - t.id);
			if (this.merge_requests.clear(), e.length > 0) {
				this.#b(r), this.#b(n);
				for (var o = this, s = e.length; s--;) {
					var c = e[s];
					c !== o && (c.#v(o), o = c);
				}
				return o;
			}
		}
		if (this.#u()) {
			this.#b(r), this.#b(n);
			for (let e of this.#s) Gt(e);
			return i.length > 0 ? mt : null;
		}
		let l = this.#g();
		if (l) return this.#b(r), this.#b(n), l.#v(this), l;
		this.#C(!0), this.#x(this.#e);
		var u = It, d = Lt;
		try {
			It = !0, Vt(n, Vt(r));
		} finally {
			It = u, Lt = d;
		}
		this.#i?.resolve();
		var f = mt;
		if (this.#n.size === 0 && (this.#o.length === 0 || f !== null) && this.#w(), f !== null && gt !== null) for (let [e, t] of gt.reverted_values) f.previous.get(e)?.wv !== t.wv && gt.reverted_values.delete(e);
		return f;
	}
	#h(e, t, n) {
		e.f ^= g;
		for (var r = e.first; r !== null;) {
			var i = r.f, a = !!(i & 96);
			if (!(a && i & 1024 || i & 139264 || this.#d(r)) && r.fn !== null) {
				a ? r.f ^= g : i & 4 ? t.push(r) : ui(r) && ki(r);
				var o = r.first;
				if (o !== null) {
					r = o;
					continue;
				}
			}
			for (; r !== null;) {
				var s = r.next;
				if (s !== null) {
					r = s;
					break;
				}
				r = r.parent;
			}
		}
	}
	#g() {
		for (var e = this.prev; e !== null; e = e.prev) if (!e.is_fork && this.#_(e)) return e;
		return null;
	}
	#_(e) {
		for (let t of this.current.keys()) if (e.current.has(t)) return !0;
		return !1;
	}
	#v(e) {
		for (let t of e.merge_requests) this.merge_requests.add(t);
		e.merge_requests.clear();
		for (let [t, n] of e.current) {
			if (!this.previous.has(t)) {
				let n = e.previous.get(t);
				n && this.previous.set(t, n);
			}
			this.current.set(t, n);
		}
		for (let [t, n] of e.async_deriveds) {
			let e = this.async_deriveds.get(t);
			e && e !== n && n.promise.then(e.resolve, e.reject), this.async_deriveds.set(t, n);
		}
		for (let [t, n] of e.records ?? []) t.f & 16 || (this.records?.get(t), (this.records ??= /* @__PURE__ */ new Map()).set(t, n), e.records?.delete(t));
		if (e.async_deriveds.clear(), e.#n.size > 0) {
			for (let [t, n] of e.#n) this.#n.set(t, (this.#n.get(t) ?? 0) + n);
			e.#n.clear();
		}
		if (e.#r.length > 0) {
			for (let t of e.#r) this.#r.push(t);
			e.#r.length = 0;
		}
		if (e.#a.size > 0) {
			for (let [t, n] of e.#a) this.#y(t, n);
			e.#a.clear();
		}
		let t = () => e.discard();
		this.oncommit(t), this.ondiscard(t), e.merged = this, e.#w();
	}
	#y(e, t) {
		(t === 2048 || this.#a.get(e) !== 2048) && this.#a.set(e, t);
	}
	#b(e) {
		for (var t = 0; t < e.length; t += 1) {
			var n = e[t], r = n.f & (_ | v);
			r !== 0 && (this.#y(n, n.dv === null ? v : r), He(n, g));
		}
	}
	capture(e, t, n, r = !1, i = null) {
		var a = this.previous.get(e), o = Ht(this, e);
		a === void 0 && (a = o?.previous.get(e), a !== void 0 || e.v === ue && e.f & 4194306 || (a = {
			v: e.v,
			wv: e.wv,
			e: (e.f & te) !== 0,
			assigned: (e.f & O) !== 0
		}), a !== void 0 && this.previous.set(e, a)), Mr ? yt(e) : a !== void 0 && (gt?.reverted_values.set(e, a), gt?.derived_cache.clear());
		var s = {
			v: t,
			wv: n ? e.wv : ai(),
			e: r,
			assigned: !!(e.f & 2),
			async: (e.f & D) !== 0
		};
		this.current.set(e, s), It && (Lt ??= /* @__PURE__ */ new Set()).add(e), bt?.set(e, s), n && ti(), xt?.delete(e), !this.is_fork && o !== null && o.previous.set(e, s), !this.is_fork && !n && o === null && Ut(e, s), n || (kt = null, At = 0, this.mark(e, _, i), kt = null, cr && Kt.size > 0 && qt === 0 && $t());
	}
	deactivate() {
		mt = ht = bt = xt = St = null;
	}
	flush() {
		var e = vt(this.previous);
		try {
			if (this.#p(), wt.size > 0) for (let e of wt) wt.delete(e), e.linked && !e.#l && e.#p();
		} finally {
			Ot = 0, Ct = null, Et = null, Dt = null, gt = e.parent, this.deactivate();
		}
	}
	discard() {
		this.#x(this.#t);
		for (let e of this.async_deriveds.values()) e.reject(it);
		this.#w(), this.#i?.resolve();
	}
	commit_writes() {}
	increment(e) {}
	decrement(e) {}
	oncommit(e) {
		this.#e.set(e, zt?.size ? zt : null);
	}
	ondiscard(e) {
		this.#t.set(e, zt?.size ? zt : null);
	}
	#x(e) {
		Fi(() => {
			for (let [n, r] of e) if (r === null) n(this);
			else {
				var t = vt();
				for (let [e, n] of r) t.reverted_values.has(e) && t.reverted_values.set(e, n);
				try {
					n(this);
				} finally {
					gt = t.parent;
				}
			}
		}), e.clear();
	}
	settled() {
		return (this.#i ??= p()).promise;
	}
	static ensure() {
		if (mt === null) {
			let t = mt = new e();
			ht === null && !Tt && ze(() => {
				t.started || t.flush();
			});
		}
		return mt;
	}
	activate() {
		mt = this, St = this, Mt !== this.id && (Mt = null), bt = xt = null;
	}
	get_record(e) {
		for (var t = this.records?.get(e), n = this.folded.length; t === void 0 && n--;) t = this.folded[n].records?.get(e);
		return t;
	}
	mark(e, t, n = null) {
		var r = e.reactions;
		if (r !== null) {
			var i = $e(), a = r.length;
			if (At += a, At > 1e5 && kt === null && (kt = /* @__PURE__ */ new Set()), kt !== null) {
				if (kt.has(e)) return;
				kt.add(e);
			}
			for (var o = 0; o < a; o++) {
				var s = r[o], c = s.f;
				if (i || s !== zr) {
					var l = (c & _) === 0;
					if (cr && c & 131072) this.is_fork || (l && He(s, t), Kt.add(s));
					else if (c & 2) {
						l && He(s, t);
						var u = s;
						xt?.delete(u), this.mark(u, v, n);
					} else if (l) {
						var d = s;
						c & 16 && Rt !== null && (He(d, t), Rt.add(d)), n === null ? this.schedule(d, t) : (He(d, t), n.push(d));
					}
				}
			}
		}
	}
	schedule(e, t) {
		if (Ct = e, St !== null && St !== this && e !== Ir) this.#y(e, e.f & 2097152 ? t : v);
		else {
			if (ht !== this && Ir === null) {
				if (this.prev !== null || this.next !== null || this.is_fork) {
					this.#y(e, v);
					return;
				}
				t = v;
			}
			this.#S(e, t);
		}
	}
	#S(e, t) {
		e.f & 2048 || He(e, t), this.#o.push(e);
	}
	#C(e = !1) {
		var t = this.records;
		if (t !== null) {
			this.records = null;
			for (let [r, i] of t) if (!(r.f & 16386)) {
				var n = !!(r.f & 4194304) && pi(i) && !pi(r);
				if (e && !n && (Ci(r, i), r.f & 4194304)) for (let e = ft; e !== null; e = e.next) e !== this && !e.records?.has(r) && e.async_deriveds.get(r)?.reject(it);
				Ti(r);
			}
		}
	}
	#w() {
		if (this.linked) {
			var e = this.prev, t = this.next;
			e === null ? ft = t : e.next = t, t === null ? pt = e : t.prev = e, this.linked = !1, this.#C();
		}
	}
};
function Pt(e) {
	var t = Tt, n = St === mt ? null : St;
	Tt = !0;
	try {
		var r;
		for (e && (Pt(), r = e());;) {
			if (Be(), mt === null) return r;
			mt.flush();
		}
	} finally {
		Tt = t, St = n;
	}
}
function Ft() {
	try {
		je();
	} catch (e) {
		$n(e, Ct);
	}
}
var It = !1, Lt = null, Rt = null, zt = null;
function Bt(e) {
	if ((e.f & 32772) != 4) return !1;
	for (var t = e.b; t !== null; t = t.parent) if (t.is_pending) return t.defer_effect(e), !0;
	return !1;
}
function Vt(e, t = null) {
	var n = e.length;
	if (n === 0) return t;
	for (var r = 0; r < n;) {
		var i = e[r++];
		if (!(i.f & 24576) && !mt?.is_skipped(i) && !Bt(i) && ui(i)) {
			Rt = /* @__PURE__ */ new Set();
			var a = Jr;
			if (ki(i), i.edges === null && i.first === null && i.nodes === null && i.teardown === null && i.ac === null && br(i), Rt?.size > 0) {
				var o = gt;
				t !== null && vt(t);
				var s = zt;
				zt = new Map(t);
				try {
					for (let e of Rt) {
						if (e.f & 24576 || mt?.is_skipped(e)) continue;
						let t = [e], n = e.parent;
						for (; n !== null;) Rt.has(n) && (Rt.delete(n), t.push(n)), n = n.parent;
						for (let e = t.length - 1; e >= 0; e--) {
							let n = t[e];
							n.f & 24576 || mt?.is_skipped(n) || ki(n);
						}
					}
				} finally {
					zt = s, Rt?.clear(), gt = o;
				}
			}
			if (Jr !== a && mt !== null && Lt !== null) for (let e of Lt) {
				var c = mt.current.get(e);
				c !== void 0 && c.wv > a && (t ??= /* @__PURE__ */ new Map()).set(e, c);
			}
		}
		Lt?.clear();
	}
	return Rt = null, t;
}
function Ht(e, t) {
	for (var n = e.next; n !== null && (n.is_fork || !n.current.has(t));) n = n.next;
	return n;
}
function Ut(e, t) {
	ti(), e.v = t.v, e.wv = t.wv, e.f = t.e ? e.f | te : e.f & ~te, e.f & 2 && (e.f |= O, Ue(e));
}
function Wt(e) {
	var t = bt, n = xt, r = St;
	bt = xt = St = null;
	try {
		e();
	} finally {
		bt = t, xt = n, St = r;
	}
}
function Gt(e, t = !1) {
	if (!(!t && e.f & 32 && e.f & 1024)) {
		He(e, g);
		for (var n = e.first; n !== null;) Gt(n, t), n = n.next;
	}
}
// node_modules/svelte/src/internal/client/dev/tracing.js
var Kt = /* @__PURE__ */ new Set(), qt = 0;
function Jt(e, t) {
	return {
		f: 0,
		v: e,
		reactions: null,
		equals: Ce,
		rv: 0,
		wv: 0
	};
}
/*#__NO_SIDE_EFFECTS__*/
function F(e, t) {
	let n = Jt(e, t);
	return Hr(n), n;
}
/*#__NO_SIDE_EFFECTS__*/
function Yt(e, t = !1, n = !0) {
	let r = Jt(e);
	return t || (r.equals = Te), r;
}
function Xt(e) {
	Ir !== null && (!Lr || Ir.f & 131072) && $e() && Ir.f & 4325394 && (Vr === null || !Vr.has(e)) && Ie();
}
function I(e, t, n = !1) {
	return Xt(e), Zt(e, t, n);
}
function Zt(e, t, n = !1) {
	return Qt(e, n ? an(t) : t, Dt);
}
function Qt(e, t, n = null) {
	var r = e.equals(t) && !(e.f & 8388608), i = bt?.get(e);
	if (!r || i !== void 0 && (i.e || !e.equals.call(i, t))) {
		var a = Nt.ensure();
		(e.f & 67110914) == 2050 && st(e), a.capture(e, t, r, !1, n), $e() && zr !== null && zr.f & 1024 && !(zr.f & 96) && (Kr === null ? qr([e]) : Kr.push(e));
	} else Mr && yt(e);
	return t;
}
function $t() {
	Wt(en);
}
function en() {
	for (let e of Kt) {
		e.f & 1024 && He(e, v);
		let t;
		try {
			t = ui(e);
		} catch {
			t = !0;
		}
		t && ki(e);
	}
	Kt.clear();
}
function tn(e) {
	Zt(e, e.v + 1);
}
function nn(e) {
	return (bt?.get(e) ?? e).v;
}
function rn(e) {
	return ((Mr && e.wv <= Nr ? gt?.reverted_values.get(e) : void 0) ?? bt?.get(e) ?? e).v;
}
function an(t) {
	if (typeof t != "object" || !t || k in t || ne in t) return t;
	let n = l(t);
	if (n !== s && n !== c) return t;
	var r = /* @__PURE__ */ new Map(), i = e(t), o = /* @__PURE__ */ F(0), u = null, d = Xr, f = (e) => {
		if (Xr === d) return e();
		var t = Ir, n = Xr;
		Rr(null), Zr(d);
		var r = e();
		return Rr(t), Zr(n), r;
	};
	i && r.set("length", /* @__PURE__ */ F(t.length, u));
	var p = (e, t) => f(() => {
		var e = t?.writable ? t.value : ue, n = /* @__PURE__ */ F(e, u);
		try {
			n.v = an(e);
		} catch {}
		return n;
	});
	return new Proxy(t, {
		defineProperty(e, t, n) {
			"value" in n && n.configurable !== !1 && n.enumerable !== !1 && n.writable !== !1 || Pe(), Xt(o);
			var i = r.get(t);
			return i === void 0 ? f(() => {
				var e = /* @__PURE__ */ F(n.value, u);
				return r.set(t, e), e;
			}) : Zt(i, n.value, !0), !0;
		},
		deleteProperty(e, t) {
			Xt(o);
			var n = r.get(t);
			return n === void 0 && t in e && (n = p(t, a(e, t)), r.set(t, n)), n !== void 0 && (Zt(n, ue), tn(o)), !0;
		},
		get(e, n, i) {
			if (n === k) return t;
			var o = r.get(n), s = n in e;
			if (o === void 0 && (!s || a(e, n)?.writable) && (o = f(() => /* @__PURE__ */ F(an(s ? e[n] : ue), u)), r.set(n, o)), o !== void 0) {
				var c = H(o);
				return c === ue ? void 0 : c;
			}
			return Reflect.get(e, n, i);
		},
		getOwnPropertyDescriptor(e, t) {
			this.has?.(e, t);
			var n = Reflect.getOwnPropertyDescriptor(e, t), i = r.get(t);
			if (i !== void 0) {
				var a = H(i);
				if (a === ue) return;
				if (n && "value" in n) n.value = a;
				else return {
					enumerable: !0,
					configurable: !0,
					value: a,
					writable: !0
				};
			}
			return n;
		},
		has(e, t) {
			if (t === k) return !0;
			var n = r.get(t), i = n === void 0 && Reflect.has(e, t);
			return n !== void 0 || (zr !== null || Ir !== null) && (!i || a(e, t)?.writable) ? (n === void 0 && (n = f(() => /* @__PURE__ */ F(i ? an(e[t]) : ue, u)), r.set(t, n)), H(n) !== ue) : i;
		},
		set(e, t, n, s) {
			Xt(o);
			var c = r.get(t), l = t in e;
			if (i && t === "length") for (var u = n; u < nn(c); u += 1) {
				var d = r.get(u + "");
				d === void 0 && u in e && (d = p(u + "", a(e, u)), r.set(u + "", d)), d !== void 0 && Zt(d, ue);
			}
			var m = a(e, t);
			if (c === void 0) (!l || m?.writable) && (c = p(t, m), Zt(c, an(n)), r.set(t, c));
			else {
				l = nn(c) !== ue;
				var h = f(() => an(n));
				Zt(c, h);
			}
			if (m?.set && m.set.call(s, n), !l) {
				if (i && typeof t == "string") {
					var g = r.get("length"), _ = Number(t);
					Number.isInteger(_) && _ >= nn(g) && Zt(g, _ + 1);
				}
				tn(o);
			}
			return !0;
		},
		ownKeys(e) {
			H(o);
			var t = Reflect.ownKeys(e).filter((e) => {
				var t = r.get(e);
				return t === void 0 || rn(t) !== ue;
			});
			for (var [n, i] of r) rn(i) !== ue && !(n in e) && t.push(n);
			return t;
		},
		setPrototypeOf() {
			Fe();
		}
	});
}
function on(e) {
	try {
		if (typeof e == "object" && e && k in e) return e[k];
	} catch {}
	return e;
}
function sn(e, t) {
	return Object.is(on(e), on(t));
}
// node_modules/svelte/src/internal/client/dom/operations.js
var cn, ln = Me, un = Me;
function dn() {
	if (cn === void 0) {
		cn = window;
		var e = Element.prototype, t = Node.prototype, n = Text.prototype;
		ln = a(t, "firstChild").get, un = a(t, "nextSibling").get, u(e) && (e[ie] = void 0, e[re] = null, e[ae] = void 0, e.__e = void 0), u(n) && (n[oe] = void 0);
	}
}
function fn(e) {
	return document.createTextNode(e);
}
function pn() {
	return document.createTextNode("");
}
function mn() {
	return document.createTextNode("");
}
/*@__NO_SIDE_EFFECTS__*/
function hn(e) {
	return ln.call(e);
}
/*@__NO_SIDE_EFFECTS__*/
function gn(e) {
	return un.call(e);
}
function L(e, t) {
	if (!j) return /* @__PURE__ */ hn(e);
	var n = /* @__PURE__ */ hn(_e);
	if (n === null) n = kn(_e, pn());
	else if (t && Tn(n) !== 3) {
		var r = pn();
		return An(n, r), ve(r), r;
	}
	return t && Cn(n), ve(n), n;
}
function R(e, t = !1) {
	if (!j) {
		var n = /* @__PURE__ */ hn(e);
		return wn(n) && In(n) === "" ? /* @__PURE__ */ gn(n) : n;
	}
	if (t) {
		if (Tn(_e) !== 3) {
			var r = pn();
			return _e && An(_e, r), ve(r), r;
		}
		Cn(_e);
	}
	return _e;
}
function z(e, t = !1) {
	if (!j) return /* @__PURE__ */ hn(e);
	var n = L(e, t);
	return M(e), n;
}
function B(e, t = 1, n = !1) {
	let r = j ? _e : e;
	for (var i; t--;) i = r, r = /* @__PURE__ */ gn(r);
	if (!j) return r;
	if (n) {
		if (Tn(r) !== 3) {
			var a = pn();
			return r === null ? i && jn(i, a) : An(r, a), ve(a), a;
		}
		Cn(r);
	}
	return ve(r), r;
}
function _n(e) {
	e.textContent = "";
}
function vn() {
	return zt !== null && (zr.f & x) !== 0;
}
function yn(e, t, n) {
	return t == null || t === "http://www.w3.org/1999/xhtml" ? n ? document.createElement(e, { is: n }) : document.createElement(e) : n ? document.createElementNS(t, e, { is: n }) : document.createElementNS(t, e);
}
function bn() {
	return document.createDocumentFragment();
}
function xn(e = "") {
	return document.createComment(e);
}
function Sn(e, t, n = "") {
	if (t.startsWith("xlink:")) e.setAttributeNS("http://www.w3.org/1999/xlink", t, n);
	else return e.setAttribute(t, n);
}
function Cn(e) {
	if (e.nodeValue.length < 65536) return;
	let t = e.nextSibling;
	for (; t !== null && Tn(t) === 3;) t.remove(), e.nodeValue += t.nodeValue, t = e.nextSibling;
}
function wn(e) {
	return e instanceof Comment;
}
function Tn(e) {
	if (e != null) return e.nodeType;
}
function En(e) {
	return e.nodeName;
}
function Dn(e) {
	return e.lastChild;
}
function On(e) {
	return e.parentNode;
}
function kn(e, t) {
	return e.appendChild(t);
}
function An(e, t) {
	e.before(t);
}
function jn(e, t) {
	e.after(t);
}
function Mn(e) {
	e.remove();
}
function Nn(e, t) {
	return e.removeChild(t);
}
function Pn(e, t) {
	e.textContent = t;
}
function Fn(e, t) {
	e.nodeValue = t;
}
function In(e) {
	return e.nodeValue;
}
function Ln(e, t) {
	e.value = t ?? "";
}
function Rn(e, t) {
	e.checked = t;
}
function zn(e, t) {
	let n = e.value;
	e.defaultValue = t, e.value = n;
}
function Bn(e, t) {
	let n = e.checked;
	e.defaultChecked = t, e.checked = n;
}
function Vn(e, t) {
	return e.getAttribute(t);
}
function Hn(e, t) {
	e.removeAttribute(t);
}
function Un(e, t) {
	return e.hasAttribute(t);
}
function Wn(e, t) {
	e.innerHTML = t;
}
function Gn(e, t) {
	return document.importNode(e, t);
}
function Kn(e, t, n, r) {
	e.addEventListener(t, n, r);
}
function qn(e, t, n, r) {
	e.removeEventListener(t, n, r);
}
function Jn(e, t, n, r) {
	e.style.setProperty(t, n, r);
}
function Yn(e, t) {
	e.style.removeProperty(t);
}
function Xn(e, t) {
	e.style.cssText = t;
}
function Zn(e, t, n) {
	e.classList.toggle(t, n);
}
// node_modules/svelte/src/internal/client/error-handling.js
function Qn(e) {
	var t = zr;
	if (t === null) return e;
	if (!(t.f & 32768) && !(t.f & 4)) throw e;
	$n(e, t);
}
function $n(e, t) {
	if (e === le) throw e;
	if (!(t !== null && t.f & 16384)) {
		for (; t !== null;) {
			if (t.f & 128 && !(t.f & 33570816)) {
				if (!(t.f & 32768)) throw e;
				try {
					t.b.error(e);
					return;
				} catch (t) {
					e = t;
				}
			}
			t = t.parent;
		}
		throw e;
	}
}
// node_modules/svelte/src/internal/client/reactivity/effects.js
function er(e) {
	zr === null && (Ir === null && Ae(e), ke()), Mr && Oe(e);
}
function tr(e, t) {
	var n = t.last;
	n === null ? t.last = t.first = e : (n.next = e, e.prev = n, t.last = e);
}
function nr(e, t) {
	var n = zr;
	n !== null && n.f & 8192 && (e |= y);
	var r = {
		ctx: Ke,
		deps: null,
		dv: null,
		edges: null,
		nodes: null,
		f: e | _ | 512,
		first: null,
		fn: t,
		last: null,
		next: null,
		parent: n,
		b: n && n.b,
		prev: null,
		teardown: null,
		wv: 0,
		ac: null,
		r: et
	}, i = r;
	if (e & 4) Et === null ? Nt.ensure().schedule(r, _) : Et.push(r);
	else if (t !== null) {
		try {
			ki(r);
		} catch (e) {
			throw vr(r), e;
		}
		i.edges === null && i.teardown === null && i.nodes === null && i.first === i.last && !(i.f & 524288) && (i = i.first, e & 16 && e & 65536 && i !== null && (i.f |= ee));
	}
	if (i !== null && (i.parent = n, n !== null && tr(i, n), Ir !== null && Ir.f & 2 && !(e & 64))) {
		var a = Ir;
		(a.effects ??= []).push(i);
	}
	return r;
}
function rr() {
	return Ir !== null && !Lr;
}
function ir(e) {
	let t = nr(8, null);
	return He(t, g), t.teardown = e, t;
}
function ar(e) {
	er("$effect");
	var t = zr.f;
	if (!Ir && t & 32 && Ke !== null && !Ke.i) {
		var n = Ke;
		(n.e ??= []).push(e);
	} else return or(e);
}
function or(e) {
	return nr(4 | w, e);
}
function sr(e) {
	return er("$effect.pre"), nr(8 | w, e);
}
var cr = !1;
function lr(e) {
	Nt.ensure();
	let t = nr(64 | C, e);
	return (e = {}) => new Promise((n) => {
		e.outro ? xr(t, () => {
			vr(t), n(void 0);
		}) : (vr(t), n(void 0));
	});
}
function ur(e) {
	return nr(4, e);
}
function dr(e, t = 0) {
	return nr(8 | t, e);
}
function V(e, t = [], n = [], r = []) {
	tt(r, t, n, (t) => {
		nr(8, () => {
			e(...t.map(H));
		});
	});
}
function fr(e, t = 0) {
	return nr(16 | t, e);
}
function pr(e, t = 0) {
	return nr(h | t, e);
}
function mr(e) {
	return nr(32 | C, e);
}
function hr(e) {
	var t = e.teardown;
	if (t !== null) {
		let n = Mr, r = Nr, i = gt, a = Ir;
		Pr(!0), Rr(null);
		try {
			t.call(null);
		} catch (t) {
			$n(t, e.parent);
		} finally {
			Pr(n, r), _t(i), Rr(a);
		}
	}
}
function gr(e, t = !1) {
	var n = e.first;
	for (e.first = e.last = null; n !== null;) {
		var r = n.next;
		n.f & 64 ? n.parent = null : vr(n, t), n = r;
	}
}
function _r(e) {
	for (var t = e.first; t !== null;) {
		var n = t.next;
		t.f & 32 || vr(t), t = n;
	}
}
function vr(e, t = !0) {
	var n = !1;
	try {
		(t || e.f & 262144) && e.nodes !== null && e.nodes.end !== null && (yr(e.nodes.start, e.nodes.end), n = !0), e.f |= S, gr(e, t && !n), Oi(e);
		var r = e.nodes && e.nodes.t;
		if (r !== null) for (let e of r) e.stop();
		hr(e);
	} finally {}
	e.f ^= S, e.f |= b;
	var i = e.parent;
	i !== null && i.first !== null && br(e), e.next = e.prev = e.teardown = e.ctx = e.deps = e.dv = e.edges = e.fn = e.nodes = e.ac = e.b = e.r = null;
}
function yr(e, t) {
	for (; e !== null;) {
		var n = e === t ? null : /* @__PURE__ */ gn(e);
		Mn(e), e = n;
	}
}
function br(e) {
	var t = e.parent, n = e.prev, r = e.next;
	n !== null && (n.next = r), r !== null && (r.prev = n), t !== null && (t.first === e && (t.first = r), t.last === e && (t.last = n));
}
function xr(e, t, n = !0) {
	var r = [];
	e.f |= 256, Sr(e, r, !0);
	var i = () => {
		n && vr(e), t && t();
	}, a = r.length;
	if (a > 0) {
		var o = gt, s = () => {
			if (!--a) {
				var e = gt;
				try {
					o && (o.derived_cache.clear(), _t(o)), i();
				} finally {
					o && _t(e);
				}
			}
		};
		for (var c of r) c.out(s);
	} else i();
}
function Sr(e, t, n) {
	if (!(e.f & 8192)) {
		e.f ^= y;
		var r = e.nodes && e.nodes.t;
		if (r !== null) for (let e of r) (e.is_global || n) && t.push(e);
		for (var i = e.first; i !== null;) {
			var a = i.next;
			if (!(i.f & 64)) {
				var o = !!(i.f & 65536) || !!(i.f & 32) && !!(e.f & 16);
				Sr(i, t, o ? n : !1);
			}
			i = a;
		}
	}
}
function Cr(e) {
	e.f &= -257, wr(e, !0);
}
function wr(e, t) {
	if (!(e.f & 256) && e.f & 8192) {
		e.f ^= y, e.f & 1024 || Nt.ensure().schedule(e, v);
		for (var n = e.first; n !== null;) {
			var r = n.next, i = !!(n.f & 65536) || !!(n.f & 32);
			wr(n, i ? t : !1), n = r;
		}
		var a = e.nodes && e.nodes.t;
		if (a !== null) for (let e of a) (e.is_global || t) && e.in();
	}
}
function Tr(e, t) {
	if (e.nodes) try {
		for (var n = e.nodes.start, r = e.nodes.end; n !== null;) {
			var i = n === r ? null : /* @__PURE__ */ gn(n);
			kn(t, n), n = i;
		}
	} finally {}
}
// node_modules/svelte/src/internal/client/legacy.js
var Er = null;
// node_modules/svelte/src/internal/client/dom/elements/misc.js
function Dr(e, t) {
	if (t) {
		let t = document.body;
		e.autofocus = !0, ze(() => {
			document.activeElement === t && e.focus();
		});
	}
}
var Or = !1;
function kr() {
	Or || (Or = !0, Kn(document, "reset", (e) => {
		Promise.resolve().then(() => {
			if (!e.defaultPrevented) for (let t of e.target.elements) t[se]?.();
		});
	}, { capture: !0 }));
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/shared.js
function Ar(e) {
	var t = Ir, n = zr;
	Rr(null), Br(null);
	try {
		return e();
	} finally {
		Rr(t), Br(n);
	}
}
function jr(e, t, n, r = n) {
	e.addEventListener(t, () => Ar(n));
	let i = e[se];
	e[se] = i ? () => {
		i(), r(!0);
	} : () => r(!0), kr();
}
// node_modules/svelte/src/internal/client/runtime.js
var Mr = !1, Nr = 0;
function Pr(e, t = Jr) {
	Mr = e, Nr = t;
}
var Fr = {
	v: void 0,
	wv: 0,
	e: !1,
	assigned: !1
}, Ir = null, Lr = !1;
function Rr(e) {
	Ir = e;
}
var zr = null;
function Br(e) {
	zr = e;
}
var Vr = null;
function Hr(e) {
	Ir !== null && (Ir.f & 2097152 || Ir.f & 2) && (Vr ??= /* @__PURE__ */ new Set()).add(e);
}
var Ur = null, Wr = 0, Gr = null, Kr = null;
function qr(e) {
	Kr = e;
}
var Jr = 1, Yr = 0, Xr = Yr;
function Zr(e) {
	Xr = e;
}
var Qr = 0, $r = null, ei = 0;
function ti() {
	Qr !== 0 && ($r?.clear(), ei++);
}
function ni() {
	Qr = 0, $r = null;
}
function ri(e) {
	if ($r !== null) {
		var t = $r.get(e);
		if (t && t.entry.wv === t.wv) return t.entry;
	}
}
function ii(e, t, n) {
	$r !== null && n === ei && $r.set(e, {
		entry: t,
		wv: t.wv
	});
}
function ai(e = !1) {
	return e || ti(), ++Jr;
}
function oi(e) {
	return bt === null ? (ct(e), e.wv) : e.f & 2 ? lt(e).wv : (bt.get(e) ?? e).wv;
}
function si(e, t) {
	if (e !== null) {
		Qr !== 0 && bt !== null && (Qr += t.length, Qr > 1e5 && ($r ??= /* @__PURE__ */ new Map()));
		for (var n = 0; n < t.length; n++) if (oi(e[n]) !== t[n]) return !1;
	}
	return !0;
}
function ci(e, t, n = null) {
	if (e !== null) for (var r = 0; r < e.length; r++) {
		var i = e[r];
		if (i.f & 2) {
			var a = i;
			if (bt === null ? ct(i) : a = lt(i), a.wv > t) {
				if (a === i ? i.f & 67108864 : !("dv" in a)) return !0;
				if (n === null) n = /* @__PURE__ */ new Set();
				else if (n.has(a)) continue;
				if (ci(a.deps, t, n)) return !0;
				n.add(a);
			}
		} else if (oi(i) > t) return !0;
	}
	return !1;
}
function li(e) {
	return !!(e.f & 4194320) && St?.get_record(e) || e;
}
function ui(e) {
	var t = e.f;
	if (!(t & 6144)) return !1;
	if (t & 67108864) {
		if (ci(e.deps, e.wv)) return !0;
	} else if (t & 2048) return !0;
	else {
		var n = li(e), r = n.deps, i = n.dv;
		if (i === null) return !0;
		if (bt === null) {
			var a = Qr !== 0, o = ei;
			if (a && (Qr += i.length, Qr > 1e5 && ($r ??= /* @__PURE__ */ new Map(), !(t & 512) && $r.get(e) === null))) return !1;
			for (var s = 0, c = i.length; s < c; s++) {
				var l = r[s];
				if (ct(l), l.wv !== i[s]) return !0;
			}
			a && (t & 514) == 2 && o === ei && $r?.set(e, null);
		} else if (!si(r, i)) return !0;
	}
	return t & 512 && He(e, g), !1;
}
function di(e, t, n) {
	var r = e.reactions;
	if (r !== null && !(Vr !== null && Vr.has(e))) for (var i = 0; i < r.length; i++) {
		var a = r[i];
		if (a.f & 2) {
			var o = a;
			if (n ??= /* @__PURE__ */ new Set(), n.has(o)) continue;
			n.add(o), di(o, t, n);
		} else t === a && mt.schedule(t, n === void 0 ? _ : v);
	}
}
var fi = null;
function pi({ deps: e, dv: t }) {
	return t === null || t.some((t, n) => e[n].wv !== t);
}
function mi(e, t) {
	return e !== null && !e.is_fork && !t.is_fork && t.id < e.id && (bt === null || t.previous.size === 0 || e.folded.includes(t));
}
function hi(e) {
	return !(e & 4194304) && (e & 32784) != 32784 ? !1 : St !== null && St === mt;
}
function gi(e) {
	var t = Ur, n = Wr, r = Gr, i = Kr, a = Ir, o = Vr, s = Ke, c = Lr, l = Xr, u = e.f;
	Ur = null, Wr = 0, Gr = null, Kr = null, Ir = u & 96 ? null : e, Vr = null, qe(e.ctx), Lr = !1, Xr = ++Yr;
	var d = fi;
	fi = null;
	try {
		e.f |= E;
		var f = (0, e.fn)();
		if (e.f |= x, _i(e, u, f, !1), $e() && Kr !== null && !Lr && (Ur !== null || Wr > 0) && !(e.f & 6146)) for (var p = 0; p < Kr.length; p++) di(Kr[p], e);
		if (a !== null && a !== e) {
			if (Yr++, a.deps !== null) for (let e = 0; e < n; e += 1) a.deps[e].rv = Yr;
			if (t !== null) for (let e of t) e.rv = Yr;
			Kr !== null && (i === null ? i = Kr : i.push(...Kr));
		}
		return f;
	} catch (t) {
		var m = t;
		try {
			m = Qn(t);
		} finally {
			_i(e, u, m, m === t);
		}
		return m;
	} finally {
		fi?.signal, e.f ^= E, Ur = t, Wr = n, Gr = r, Kr = i, Ir = a, Vr = o, qe(s), Lr = c, Xr = l, fi = d;
	}
}
function _i(e, t, n, r) {
	var i = e.deps, a = Wr + (Ur === null ? 0 : Ur.length), o = e.dv;
	if (!(e.f & 16384)) {
		if (t & 2 && Mr) {
			for (var s = 0, c = 0; c < a; c++) {
				var l = c < Wr ? i[c] : Ur[c - Wr];
				s = Math.max(s, Pi(l));
			}
			Fr = {
				v: n,
				wv: s,
				e: r,
				assigned: (t & O) !== 0
			};
		} else if (t & 2 && bt === null && ft !== null && ft.next !== null && bi(e, t), Ur === null && bt === null && o !== null && a === i?.length && e.edges === i && !(t & 4194320)) {
			for (var u = 0; u < a; u++) o[u] = i[u].wv;
			o.length !== a && (o.length = a), t & 2 && vi(e, n, r);
		} else yi(e, t, a, n, r);
	}
}
function vi(e, t, n) {
	var r = e.f & ~O;
	(n || r & 8388608 || !e.equals(t)) && (e.v = t, e.wv = ai(!0), r = n ? r | te : r & ~te), e.f = r, Ue(e);
}
function yi(e, t, r, i, a) {
	var o = hi(t);
	if (bt !== null && t & 2) {
		var s = bt.get(e);
		s !== void 0 && s.wv !== e.wv && (o = !0);
	}
	var c = e.deps, l = c;
	(Ur !== null || Wr !== c?.length) && (l = Wr === 0 ? Ur : c.slice(0, Wr).concat(Ur ?? []));
	for (var u = !o && bt === null && e.dv !== null ? e.dv : [], d = 0; d < r; d++) {
		var f = l[d];
		u[d] = xi(f), bt !== null && t & 2 && (u[d] !== f.wv || (f.f & 1026) == 2) && (o = !0);
	}
	u.length !== r && (u.length = r), !o && bt !== null && t & 2 && bi(e, t);
	var p = o || wi(e), m = rr() && !!(e.f & 512), h = e.edges;
	if (o && h !== null) {
		if (Ur !== null) {
			e.edges = h = h.slice();
			for (f of Ur) n.call(h, f) || (h.push(f), m && (f.reactions ??= []).push(e));
		}
	} else if (!p && h === c) {
		if (h !== null) for (d = Wr; d < h.length; d++) Di(e, h[d]);
		if (m && Ur !== null) for (f of Ur) (f.reactions ??= []).push(e);
		e.edges = l;
	} else {
		var g = new Set(l);
		if (p) for (var _ = ft; _ !== null; _ = _.next) for (f of _.records?.get(e)?.deps ?? []) g.add(f);
		var v = p ? Array.from(g) : l;
		for (f of h ?? []) g.delete(f) || Di(e, f);
		if (m) for (f of g) (f.reactions ??= []).push(e);
		e.edges = v;
	}
	if (o) {
		var y = St;
		(y.records ??= /* @__PURE__ */ new Map()).set(e, t & 2 ? {
			deps: l,
			dv: u,
			v: i,
			e: a,
			wv: Si(e, y, i, a),
			ac: fi
		} : {
			deps: l,
			dv: u,
			ac: fi
		});
	} else e.deps = l, e.dv = u, t & 2 && (vi(e, i, a), St?.records?.delete(e));
}
function bi(e, t) {
	var n = e.dv;
	if (!(n === null || n.length === 0 || t & 67108864)) {
		for (var r, i = null, a = i !== null && mt !== null && mt.is_fork && !i.signal.aborted, o = ft; o !== null; o = o.next) o !== St && !o.records?.has(e) && (i === null || a || mi(mt, o)) && (r ??= {
			deps: e.deps,
			dv: n.slice(),
			v: e.v,
			wv: e.wv,
			e: (t & te) !== 0
		}, (o.records ??= /* @__PURE__ */ new Map()).set(e, r));
		a && r !== void 0 && (r.ac = i, e.ac = null);
	}
}
function xi(e) {
	if (bt === null) return e.wv;
	if (e.f & 2) {
		var t = xt.get(e);
		return t === void 0 ? Gr?.get(e) ?? -1 : t.wv;
	}
	return (bt.get(e) ?? e).wv;
}
function Si(e, t, n, r) {
	if (!r) {
		var i = t.get_record(e);
		if (i !== void 0 && !i.e && e.equals.call(i, n)) return i.wv;
		if (!(e.f & 8388608) && e.equals(n)) return e.wv;
	}
	return ai(!0);
}
function Ci(e, t) {
	if (e.deps = t.deps, e.dv = e.f & 2 ? t.dv.slice() : t.dv, e.f & 2) {
		var n = e;
		n.v = t.v, n.wv = t.wv, n.f = (t.e ? n.f | te : n.f & ~te) & ~O, Ue(n);
	}
	e.ac = t.ac ?? null, t.ac = null;
}
function wi(e) {
	for (var t = ft; t !== null; t = t.next) if (t.records?.has(e)) return !0;
	return !1;
}
function Ti(e) {
	var t = e.edges, r = e.deps;
	if (!(t === r || wi(e))) {
		for (var i of t) r !== null && n.call(r, i) || Di(e, i);
		e.edges = r;
	}
}
function Ei(e, t) {
	var r = e.reactions ??= [];
	n.call(r, t) || r.push(t);
}
function Di(e, r) {
	let i = r.reactions;
	if (i !== null) {
		var a = t.call(i, e);
		if (a !== -1) {
			var o = i.length - 1;
			o === 0 ? i = r.reactions = null : (i[a] = i[o], i.pop());
		}
	}
	if (i === null && r.f & 2 && (Ur === null || !n.call(Ur, r))) {
		var s = r;
		s.f & 512 && (s.f ^= 512, xt?.delete(s)), s.v !== ue && Ue(s), ut(s), Oi(s);
	}
}
function Oi(e) {
	var t = e.edges;
	if (t !== null) for (var n = 0; n < t.length; n++) Di(e, t[n]);
}
function ki(e) {
	var t = e.f;
	if (!(t & 16384)) {
		He(e, g);
		var n = zr;
		zr = e;
		try {
			t & 16777232 ? _r(e) : gr(e), hr(e);
			var r = gi(e);
			e.teardown = typeof r == "function" ? r : null, e.wv = Jr;
		} finally {
			zr = n;
		}
	}
}
async function Ai() {
	await Promise.resolve(), Pt();
}
function H(e) {
	var t = e.f, r = !!(t & 2), i = !1;
	Er?.add(e);
	var a = null;
	if (Ir !== null && !Lr && !(zr !== null && zr.f & 16384) && (Vr === null || !Vr.has(e))) {
		i = r && !(e.f & 512) && !!(Ir.f & 512);
		var o = Ir.deps;
		if (Ir.f & 2097152) e.rv < Yr && (e.rv = Yr, Ur === null && o !== null && o[Wr] === e ? Wr++ : Ur === null ? Ur = [e] : Ur.push(e));
		else {
			a = Ir;
			var s = Ir.edges;
			s !== null && n.call(s, e) || (Ir.edges = s === null ? [e] : [...s, e]), Ei(e, Ir);
		}
	}
	if (Mr) {
		var c = Ni(e);
		if (c !== void 0) {
			if (c.e) throw c.v;
			return c.v;
		}
	}
	var l;
	if (r) {
		var u = e, d = (u.f & x) === 0;
		if (i && (u.f |= 512), !(t & 512) && !d && Qr === 0) {
			Qr = 1;
			try {
				bt === null ? ct(u) : l = lt(u);
			} finally {
				ni();
			}
		} else bt === null ? ct(u) : l = lt(u);
		if (l !== void 0 && !(u.f & 512) && Ir !== null && !Lr && Ir.f & 2097152) {
			var f = (Gr ??= /* @__PURE__ */ new Map()).get(u);
			Gr.set(u, f === void 0 || f === l.wv ? l.wv : -1);
		}
		i && !d && (dt(u), Mi(u));
	} else bt !== null && (l = bt.get(e));
	if (a !== null && ji(a, e, l === void 0 ? e.wv : l.wv), l !== void 0 && l !== e) {
		if (l.e) throw l.v;
		return l.v;
	}
	if (e.f & 8388608) throw e.v;
	return e.v;
}
function ji(e, t, r) {
	var i = li(e), a = i.deps;
	i.dv === null || a !== null && n.call(a, t) || (i.deps = a === null ? [t] : [...a, t], i.dv.push(r));
}
function Mi(e) {
	if (e.f |= 512, e.edges !== null) for (let t of e.edges) Ei(t, e), t.f & 2 && !(t.f & 512) && (dt(t), Mi(t));
}
function Ni(e) {
	var t = e.wv > Nr ? void 0 : gt?.reverted_values.get(e);
	if (!(e.f & 2)) return t;
	var n = e, r = (gt ?? vt()).derived_cache, i = r.get(n);
	if (i !== void 0) return i;
	var a = t ?? bt?.get(n), o = a === void 0 ? (n.f & O) !== 0 : a.assigned, s = a === void 0 && !o ? n.dv : null, c = n.deps ?? [], l = o || s !== null, u = s?.length ?? c.length;
	a ??= {
		v: n.v,
		wv: n.wv,
		e: (n.f & te) !== 0,
		assigned: (n.f & O) !== 0
	};
	for (var d = 0; l && d < u; d++) {
		var f = Pi(c[d]);
		l = s === null ? f <= a.wv : f === s[d];
	}
	return l ? i = a : (st(n), i = Fr, a.wv < i.wv && !a.e && !i.e && n.equals.call(a, i.v) && (i.wv = a.wv)), r.set(n, i), i;
}
function Pi(e) {
	return (Ni(e) ?? bt?.get(e) ?? e).wv;
}
function Fi(e) {
	var t = Lr;
	try {
		return Lr = !0, e();
	} finally {
		Lr = t;
	}
}
function Ii(e) {
	if (!(typeof e != "object" || !e || e instanceof EventTarget)) {
		if (k in e) Li(e);
		else if (!Array.isArray(e)) for (let t in e) {
			let n = e[t];
			typeof n == "object" && n && k in n && Li(n);
		}
	}
}
function Li(e, t = /* @__PURE__ */ new Set()) {
	if (typeof e == "object" && e && !(e instanceof EventTarget) && !t.has(e)) {
		t.add(e), e instanceof Date && e.getTime();
		for (let n in e) try {
			Li(e[n], t);
		} catch {}
		let n = l(e);
		if (n !== Object.prototype && n !== Array.prototype && n !== Map.prototype && n !== Set.prototype && n !== Date.prototype) {
			let t = o(n);
			for (let n in t) {
				let r = t[n].get;
				if (r) try {
					r.call(e);
				} catch {}
			}
		}
	}
}
// node_modules/svelte/src/utils.js
function Ri(e) {
	return e.endsWith("capture") && e !== "gotpointercapture" && e !== "lostpointercapture";
}
var zi = [
	"beforeinput",
	"click",
	"change",
	"dblclick",
	"contextmenu",
	"focusin",
	"focusout",
	"input",
	"keydown",
	"keyup",
	"mousedown",
	"mousemove",
	"mouseout",
	"mouseover",
	"mouseup",
	"pointerdown",
	"pointermove",
	"pointerout",
	"pointerover",
	"pointerup",
	"touchend",
	"touchmove",
	"touchstart"
];
function Bi(e) {
	return zi.includes(e);
}
var Vi = /* @__PURE__ */ "allowfullscreen.async.autofocus.autoplay.checked.controls.default.disabled.formnovalidate.indeterminate.inert.ismap.loop.multiple.muted.nomodule.novalidate.open.playsinline.readonly.required.reversed.seamless.selected.webkitdirectory.defer.disablepictureinpicture.disableremoteplayback".split("."), Hi = {
	formnovalidate: "formNoValidate",
	ismap: "isMap",
	nomodule: "noModule",
	playsinline: "playsInline",
	readonly: "readOnly",
	defaultvalue: "defaultValue",
	defaultchecked: "defaultChecked",
	srcobject: "srcObject",
	novalidate: "noValidate",
	allowfullscreen: "allowFullscreen",
	disablepictureinpicture: "disablePictureInPicture",
	disableremoteplayback: "disableRemotePlayback"
};
function Ui(e) {
	return e = e.toLowerCase(), Hi[e] ?? e;
}
[...Vi];
var Wi = ["touchstart", "touchmove"];
function Gi(e) {
	return Wi.includes(e);
}
var Ki = [
	"textarea",
	"script",
	"style",
	"title"
];
function qi(e) {
	return Ki.includes(e);
}
// node_modules/svelte/src/internal/client/dom/elements/events.js
var Ji = Symbol("events"), Yi = Symbol("propagation stopped at"), Xi = /* @__PURE__ */ new Set(), Zi = /* @__PURE__ */ new Set();
function Qi(e, t, n, r = {}) {
	var i = et != null;
	function a(...e) {
		if (i) return Ar(() => n?.apply(this, e));
		var a = e[0];
		if (r.capture || aa.call(t, a), r.capture || a[Yi] !== t) return Ar(() => n?.call(this, a));
	}
	return Kn(t, e, a, r), a;
}
function $i(e, t, n, r, i) {
	var a = {
		capture: r,
		passive: i
	}, o = Qi(e, t, n, a);
	et == null && (t === document.body || t === window || t === document || t instanceof HTMLMediaElement) && ir(() => {
		qn(t, e, o, a);
	});
}
function U(e, t, n) {
	(t[Ji] ??= {})[e] = n;
}
function ea(e) {
	for (var t = 0; t < e.length; t++) Xi.add(e[t]);
	for (var n of Zi) n(e);
}
var ta = /* @__PURE__ */ new Map();
function na(e) {
	var t = /* @__PURE__ */ new Set(), n = (n) => {
		for (var r = 0; r < n.length; r++) {
			var i = n[r];
			if (!t.has(i)) {
				t.add(i);
				var a = Gi(i);
				for (let t of [e, document]) {
					var o = ta.get(t);
					o === void 0 && (o = /* @__PURE__ */ new Map(), ta.set(t, o));
					var s = o.get(i);
					s === void 0 ? (t.addEventListener(i, aa, { passive: a }), o.set(i, 1)) : o.set(i, s + 1);
				}
			}
		}
	};
	return n(r(Xi)), Zi.add(n), () => {
		for (var r of t) for (let t of [e, document]) {
			var i = ta.get(t), a = i.get(r);
			--a == 0 ? (t.removeEventListener(r, aa), i.delete(r), i.size === 0 && ta.delete(t)) : i.set(r, a);
		}
		Zi.delete(n);
	};
}
var ra = null, ia = !1;
function aa(e) {
	var t = this, n = e.cancelBubble;
	if (!(n && e[Yi] === t)) {
		n || delete e[Yi];
		var r = t.ownerDocument, a = e.type, o = e.composedPath?.() || [], s = o[0] || e.target;
		ra = e, ia || (ia = !0, setTimeout(() => {
			ia = !1, ra = null;
		}));
		var c = 0, l = ra === e && e[Ji];
		if (l) {
			var u = o.indexOf(l);
			if (u !== -1 && (t === document || t === window)) {
				e[Ji] = t;
				return;
			}
			var d = o.indexOf(t);
			if (d === -1) return;
			u <= d && (c = u);
		}
		if (s = o[c] || e.target, s !== t) {
			i(e, "currentTarget", {
				configurable: !0,
				get() {
					return s || r;
				}
			});
			var f = Ir, p = zr;
			Rr(null), Br(null);
			try {
				for (var m, h = []; s !== null && s !== t;) {
					try {
						var g = s[Ji]?.[a];
						g == null || s.disabled && e.target !== s || g.call(s, e);
					} catch (e) {
						m ? h.push(e) : m = e;
					}
					if (e.cancelBubble) {
						n || (e[Yi] = t);
						break;
					}
					c++, s = c < o.length ? o[c] : null;
				}
				if (m) {
					for (let e of h) queueMicrotask(() => {
						throw e;
					});
					throw m;
				}
			} finally {
				s = null, e[Ji] = t, delete e.currentTarget, Rr(f), Br(p);
			}
		}
	}
}
// node_modules/svelte/src/internal/client/dom/reconciler.js
var oa = globalThis?.window?.trustedTypes && /* @__PURE__ */ globalThis.window.trustedTypes.createPolicy("svelte-trusted-html", { createHTML: (e) => e });
function sa(e) {
	return oa?.createHTML(e) ?? e;
}
function ca(e) {
	var t = yn("template");
	return Wn(t, sa(e.replaceAll("<!>", "<!---->"))), t.content;
}
// node_modules/svelte/src/internal/client/dom/template.js
function la(e, t) {
	var n = zr;
	n.nodes === null && (n.nodes = {
		start: e,
		end: t,
		a: null,
		t: null
	});
}
/*#__NO_SIDE_EFFECTS__*/
function W(e, t) {
	var n = !!(t & 1), r, i = !e.startsWith("<!>");
	return () => {
		if (j) return la(_e, null), _e;
		r === void 0 && (r = ca(i ? e : "<!>" + e), n || (r = /* @__PURE__ */ hn(r)));
		var t = Gn(r, !0);
		return n ? la(/* @__PURE__ */ hn(t), Dn(t)) : la(t, t), t;
	};
}
/*#__NO_SIDE_EFFECTS__*/
function ua(e, t, n = "svg") {
	var r = !e.startsWith("<!>"), i = !!(t & 1), a = `<${n}>${r ? e : "<!>" + e}</${n}>`, o;
	return () => {
		if (j) return la(_e, null), _e;
		if (!o) {
			var e = /* @__PURE__ */ hn(ca(a));
			if (i) for (o = bn(); /* @__PURE__ */ hn(e);) kn(o, /* @__PURE__ */ hn(e));
			else o = /* @__PURE__ */ hn(e);
		}
		var t = Gn(o, !0);
		return i ? la(/* @__PURE__ */ hn(t), Dn(t)) : la(t, t), t;
	};
}
/*#__NO_SIDE_EFFECTS__*/
function da(e, t) {
	return /* @__PURE__ */ ua(e, t, "svg");
}
function fa(e = "") {
	if (!j) {
		var t = fn(e + "");
		return la(t, t), t;
	}
	var n = _e;
	return Tn(n) === 3 ? Cn(n) : (An(n, n = pn()), ve(n)), la(n, n), n;
}
function pa() {
	if (j) return la(_e, null), _e;
	var e = bn(), t = xn(""), n = mn();
	return kn(e, t), kn(e, n), la(t, n), e;
}
function G(e, t) {
	if (j) {
		var n = zr;
		n.f & 32768 && n.nodes.end !== null || (n.nodes.end = _e), ye();
	} else e !== null && An(e, t);
}
function ma() {
	let e;
	if (j && _e && Tn(_e) === 8 && (e = In(_e))?.startsWith("$")) {
		let t = e.substring(1);
		return ye(), t;
	}
	return (globalThis.__svelte ??= {}).uid ??= 1, `c${globalThis.__svelte.uid++}`;
}
// node_modules/svelte/src/internal/client/dom/blocks/boundary.js
var ha = ee | C, ga = class {
	parent;
	is_pending = !1;
	transform_error;
	#e;
	#t = j ? _e : null;
	#n;
	#r;
	#i;
	#a = null;
	#o = null;
	#s = null;
	#c = null;
	local_pending_count = 0;
	#l = [];
	effect_pending = null;
	effect_pending_subscriber = null;
	constructor(e, t, n, r) {
		this.#e = e, this.#n = t, this.#r = (e) => {
			var t = zr;
			t.b = this, t.f |= 128, n(e);
		}, this.parent = zr.b, this.transform_error = r ?? this.parent?.transform_error ?? ((e) => e), this.#i = fr(() => {
			if (j) {
				let e = Se(this.#t);
				if (ye(), e.startsWith("[?")) {
					let t = JSON.parse(e.slice(2));
					this.#d(t);
				} else this.#u();
			} else this.#m();
		}, ha), j && (this.#e = _e);
	}
	#u() {
		var e = j;
		try {
			this.#a = mr(() => this.#r(this.#e));
		} catch (t) {
			e && ge(!0), this.error(t);
		}
	}
	#d(e) {
		let t = this.#n.failed, { reset: n, invoke_onerror: r } = this.#f(e);
		ze(r), t && (this.#s = mr(() => {
			t(this.#e, () => e, () => n);
		}));
	}
	#f(e) {
		var t = !1, n = !1;
		let r = () => {
			this.#p() || (t ? he() : (t = !0, n && Le(), this.#s !== null && xr(this.#s, () => {
				this.#s = null;
			}), this.#h(() => {
				this.#m();
			})));
		};
		return {
			reset: r,
			invoke_onerror: () => {
				if (!this.#p()) try {
					n = !0, this.#n.onerror?.(e, r), n = !1;
				} catch (e) {
					$n(e, this.#i && this.#i.parent);
				}
			}
		};
	}
	#p() {
		return (this.#i.f & (b | S)) !== 0;
	}
	#m() {
		try {
			this.local_pending_count = 0, this.#a = mr(() => {
				this.#r(this.#e);
			}), Nt.ensure();
		} catch (e) {
			this.error(e);
		}
	}
	defer_effect(e) {
		this.#l.push(e);
	}
	#h(e) {
		var t = zr, n = Ir, r = Ke;
		Br(this.#i), Rr(this.#i), qe(this.#i.ctx);
		try {
			return Nt.ensure(), e();
		} finally {
			Br(t), Rr(n), qe(r);
		}
	}
	is_ready(e) {
		return e.is_boundary_ready(this.#a);
	}
	reveal() {
		if (this.is_pending = !1, this.#o && xr(this.#o, () => {
			this.#o = null;
		}), this.#c) try {
			An(this.#e, this.#c), this.#c = null;
		} finally {}
	}
	queue_effects(e) {
		for (let t of this.#l) He(t, _), e.push(t);
		this.#l.length = 0;
	}
	update_effect_pending(e) {}
	error(e) {
		throw e;
	}
};
function K(e, t) {
	var n = t == null ? "" : typeof t == "object" ? `${t}` : t;
	n !== (e[oe] ??= In(e)) && (e[oe] = n, Fn(e, `${n}`));
}
function _a(e, t) {
	return va(e, t);
}
function va(e, t) {
	return ya(e, t);
}
function ya(e, { target: t, anchor: n, props: r = {}, events: i, context: a, intro: o = !0, transformError: s, renderer: c }) {
	var l = void 0, u = lr(() => {
		var o = n ?? kn(t, mn());
		new ga(o, { pending: () => {} }, (t) => {
			Xe({});
			var n = Ke;
			if (a && (n.c = a), i && (r.$$events = i), j && la(t, null), l = e(t, r) || Qe(), j && (zr.nodes.end = _e, _e === null || Tn(_e) !== 8 || In(_e) !== "]")) throw pe(), le;
			Ze();
		}, s);
		var u = c ? null : na(t);
		return () => {
			if (u?.(), o !== n) {
				var e = On(o);
				e && Nn(e, o);
			}
		};
	});
	return ba.set(l, u), l;
}
var ba = /* @__PURE__ */ new WeakMap();
function xa(e, t) {
	let n = ba.get(e);
	return n ? (ba.delete(e), n(t)) : Promise.resolve();
}
// node_modules/svelte/src/internal/client/dom/blocks/branches.js
var Sa = class {
	anchor;
	#e = /* @__PURE__ */ new Map();
	#t = /* @__PURE__ */ new Map();
	#n = /* @__PURE__ */ new Map();
	#r = /* @__PURE__ */ new Set();
	#i = !0;
	#a = null;
	constructor(e, t = !0) {
		this.anchor = e, this.#i = t, this.#a = et;
	}
	#o = (e) => {
		if (this.#e.has(e)) try {
			var t = this.#e.get(e), n = this.#t.get(t);
			if (n) Cr(n), this.#r.delete(t);
			else {
				var r = this.#n.get(t);
				r && (Cr(r.effect), this.#t.set(t, r.effect), this.#n.delete(t), Mn(Dn(r.fragment)), An(this.anchor, r.fragment), n = r.effect, n.f &= ~T);
			}
			this.#s(e);
			for (let [e, r] of this.#t) {
				if (e === t || this.#r.has(e)) continue;
				let i = () => {
					if (Array.from(this.#e.values()).includes(e)) {
						var t = bn();
						Tr(r, t), kn(t, mn()), this.#n.set(e, {
							effect: r,
							fragment: t
						});
					} else vr(r);
					this.#r.delete(e), this.#t.delete(e);
				};
				this.#i || !n ? (this.#r.add(e), xr(r, i, !1)) : i();
			}
		} finally {}
	};
	#s = (e) => {
		for (let t of this.#e.keys()) t !== e && t.linked || this.#e.delete(t);
		let t = Array.from(this.#e.values());
		for (let [e, n] of this.#n) t.includes(e) || (vr(n.effect), this.#n.delete(e));
	};
	ensure(e, t) {
		var n = mt, r = vn();
		if (t && !this.#t.has(e) && !this.#n.has(e)) {
			if (r) {
				var i = bn(), a = mn();
				kn(i, a);
				var o = mr(() => t(a));
				o.f |= T, n.unskip_new_effect(o), this.#n.set(e, {
					effect: o,
					fragment: i
				});
			} else this.#t.set(e, mr(() => t(this.anchor)));
		}
		if (this.#e.set(n, e), r) {
			for (let [t, r] of this.#t) t === e ? n.unskip_effect(r) : n.skip_effect(r);
			for (let [t, r] of this.#n) t === e ? n.unskip_effect(r.effect) : n.skip_effect(r.effect);
			n.oncommit(this.#o), n.ondiscard(this.#s);
		} else j && (this.anchor = _e), this.#o(n);
	}
};
// node_modules/svelte/src/internal/client/dom/blocks/if.js
function q(e, t, n = !1) {
	var r;
	j && (r = _e, ye());
	var i = new Sa(e), a = n ? ee : 0;
	function o(e, t) {
		if (j) {
			var n = Se(r);
			if (e !== parseInt(n.substring(1))) {
				var a = xe();
				ve(a), i.anchor = a, ge(!1), i.ensure(e, t), ge(!0);
				return;
			}
		}
		i.ensure(e, t);
	}
	fr(() => {
		var e = !1;
		t((t, n = 0) => {
			e = !0, o(n, t);
		}), e || o(-1, null);
	}, a);
}
// node_modules/svelte/src/internal/client/dom/blocks/key.js
var Ca = Symbol("NaN");
function wa(e, t, n) {
	j && ye();
	var r = new Sa(e), i = !$e();
	fr(() => {
		var e = t();
		e !== e && (e = Ca), i && typeof e == "object" && e && (e = {}), r.ensure(e, n);
	});
}
// node_modules/clsx/dist/clsx.mjs
function Ta(e) {
	var t, n, r = "";
	if (typeof e == "string" || typeof e == "number") r += e;
	else if (typeof e == "object") {
		if (Array.isArray(e)) {
			var i = e.length;
			for (t = 0; t < i; t++) e[t] && (n = Ta(e[t])) && (r && (r += " "), r += n);
		} else for (n in e) e[n] && (r && (r += " "), r += n);
	}
	return r;
}
function Ea() {
	for (var e, t, n = 0, r = "", i = arguments.length; n < i; n++) (e = arguments[n]) && (t = Ta(e)) && (r && (r += " "), r += t);
	return r;
}
// node_modules/svelte/src/internal/shared/attributes.js
function Da(e) {
	return typeof e == "object" ? Ea(e) : e ?? "";
}
var Oa = [..." 	\n\r\f\xA0\v﻿"];
function ka(e, t, n) {
	var r = e == null ? "" : "" + e;
	if (t && (r = r ? r + " " + t : t), n) {
		for (var i of Object.keys(n)) if (n[i]) r = r ? r + " " + i : i;
		else if (r.length) for (var a = i.length, o = 0; (o = r.indexOf(i, o)) >= 0;) {
			var s = o + a;
			(o === 0 || Oa.includes(r[o - 1])) && (s === r.length || Oa.includes(r[s])) ? r = (o === 0 ? "" : r.substring(0, o)) + r.substring(s + 1) : o = s;
		}
	}
	return r === "" ? null : r;
}
function Aa(e, t = !1) {
	var n = t ? " !important;" : ";", r = "";
	for (var i of Object.keys(e)) {
		var a = e[i];
		a != null && a !== "" && (r += " " + i + ": " + a + n);
	}
	return r;
}
function ja(e) {
	return e[0] !== "-" || e[1] !== "-" ? e.toLowerCase() : e;
}
function Ma(e, t) {
	if (t) {
		var n = "", r, i;
		if (Array.isArray(t) ? (r = t[0], i = t[1]) : r = t, e) {
			e = String(e).replaceAll(/\/\*.*?\*\//g, "").trim();
			var a = !1, o = 0, s = !1, c = [];
			r && c.push(...Object.keys(r).map(ja)), i && c.push(...Object.keys(i).map(ja));
			var l = 0, u = -1;
			let t = e.length;
			for (var d = 0; d < t; d++) {
				var f = e[d];
				if (s ? f === "/" && e[d - 1] === "*" && (s = !1) : a ? a === f && (a = !1) : f === "/" && e[d + 1] === "*" ? s = !0 : f === "\"" || f === "'" ? a = f : f === "(" ? o++ : f === ")" && o--, !s && a === !1 && o === 0) {
					if (f === ":" && u === -1) u = d;
					else if (f === ";" || d === t - 1) {
						if (u !== -1) {
							var p = ja(e.substring(l, u).trim());
							if (!c.includes(p)) {
								f !== ";" && d++;
								var m = e.substring(l, d).trim();
								n += " " + m + ";";
							}
						}
						l = d + 1, u = -1;
					}
				}
			}
		}
		return r && (n += Aa(r)), i && (n += Aa(i, !0)), n = n.trim(), n === "" ? null : n;
	}
	return e == null ? null : String(e);
}
// node_modules/svelte/src/internal/client/dom/blocks/each.js
function Na(e, t) {
	return t;
}
function Pa(e, t, n) {
	for (var i = [], a = t.length, o, s = 0; s < a; s++) {
		let n = t[s];
		xr(n, () => {
			if (o) {
				if (o.pending.delete(n), o.done.add(n), o.pending.size === 0) {
					var t = e.outrogroups;
					Ia(e, r(o.done)), t.delete(o), t.size === 0 && (e.outrogroups = null);
				}
			} else i.push(n);
		}, !1);
	}
	if (i.length === a) {
		var c = n !== null && e.pending.size === 0;
		if (c) {
			var l = n, u = On(l);
			_n(u), kn(u, l), e.items.clear();
		}
		Ia(e, t, !c);
	} else {
		o = {
			pending: new Set(t),
			done: new Set(i)
		};
		for (let e of i) o.pending.delete(e);
		(e.outrogroups ??= /* @__PURE__ */ new Set()).add(o);
	}
}
function Fa(e) {
	var t = /* @__PURE__ */ new Set();
	for (let n of e.pending.values()) for (let r of n) t.add(e.items.get(r).e);
	return t;
}
function Ia(e, t, n = !0) {
	for (var r = e.pending.size > 0 ? Fa(e) : void 0, i = 0; i < t.length; i++) {
		var a = t[i];
		r?.has(a) ? (a.f |= T, Tr(a, bn()), a !== e.effect.last && (Ga(e, a.prev, a.next), Ga(e, e.effect.last, a), Ga(e, a, null))) : vr(t[i], n);
	}
}
function La(e, t) {
	if (e.outrogroups !== null) {
		for (let n of e.outrogroups) if (n.pending.has(t) || n.done.has(t)) return !0;
	}
	return !1;
}
var Ra = /* @__PURE__ */ new WeakMap(), za = {};
function Ba() {
	var e = Ra.get(et ?? za);
	if (e) return e;
	var t = mn();
	return Ra.set(et ?? za, t), t;
}
function J(t, n, i, a, o, s = null) {
	var c = t, l = /* @__PURE__ */ new Map();
	if (n & 4) {
		var u = t;
		c = j ? ve(/* @__PURE__ */ hn(u)) : kn(u, mn());
	}
	j && ye();
	var d = null, f = /* @__PURE__ */ at(() => {
		var t = i();
		return e(t) ? t : t == null ? [] : r(t);
	}), p = /* @__PURE__ */ new Map(), m = !0;
	function h(e) {
		if (!(v.effect.f & 16384)) {
			try {
				v.pending.delete(e);
				var t = H(f);
				v.fallback = d, Ha(v, t, c, n, a), d !== null && (t.length === 0 ? d.f & 33554432 ? (d.f ^= T, Wa(d, null, c)) : Cr(d) : xr(d, () => {
					d = null;
				}));
			} finally {}
			_();
		}
	}
	function g(e) {
		v.pending.delete(e), v.effect.f & 16384 || _();
	}
	function _() {
		for (var e, t = v.effect.last; t !== null;) {
			var n = t.prev;
			if (t.f & 32 && t !== d) {
				if (!(t.f & 33554432)) break;
				e ??= Fa(v), !e.has(t) && !La(v, t) && vr(t);
			}
			t = n;
		}
	}
	var v = {
		effect: fr(() => {
			var e = H(f), t = e.length;
			let r = !1;
			j && Se(c) === "[!" != (t === 0) && (c = xe(), ve(c), ge(!1), r = !0);
			for (var u = /* @__PURE__ */ new Set(), _ = mt, v = vn(), y = 0; y < t; y += 1) {
				j && Tn(_e) === 8 && In(_e) === "]" && (c = _e, r = !0, ge(!1));
				var b = e[y], x = a(b, y), S = m ? null : l.get(x);
				S ? (S.v && Qt(S.v, b), S.i && Qt(S.i, y), v && _.unskip_effect(S.e)) : (S = Ua(l, m ? c : Ba(), b, x, y, o, n, i), m || (S.e.f |= T, v && _.unskip_new_effect(S.e)), l.set(x, S)), u.add(x);
			}
			if (t === 0 && s && !d && (m ? d = mr(() => s(c)) : (d = mr(() => s(Ba())), d.f |= T, v && _.unskip_new_effect(d))), v && d !== null && (t === 0 ? _.unskip_effect(d) : _.skip_effect(d)), t > u.size && De("", "", ""), j && t > 0 && ve(xe()), !m) {
				if (p.set(_, u), v) {
					for (let [e, t] of l) u.has(e) || _.skip_effect(t.e);
					_.oncommit(h), _.ondiscard(g);
				} else h(_);
			}
			r && ge(!0), H(f);
		}),
		flags: n,
		items: l,
		pending: p,
		outrogroups: null,
		fallback: d
	};
	m = !1, j && (c = _e);
}
function Va(e) {
	for (; e !== null && !(e.f & 32);) e = e.next;
	return e;
}
function Ha(e, t, n, i, a) {
	var o = !!(i & 8), s = t.length, c = e.items, l = Va(e.effect.first), u, d = null, f, p = [], m = [], h, g, _, v;
	if (o) for (v = 0; v < s; v += 1) h = t[v], g = a(h, v), _ = c.get(g).e, _.f & 33554432 || (_.nodes?.a?.measure(), (f ??= /* @__PURE__ */ new Set()).add(_));
	for (v = 0; v < s; v += 1) {
		if (h = t[v], g = a(h, v), _ = c.get(g).e, e.outrogroups !== null) for (let t of e.outrogroups) t.pending.delete(_), t.done.delete(_);
		if (_.f & 8192 && (Cr(_), o && (_.nodes?.a?.unfix(), (f ??= /* @__PURE__ */ new Set()).delete(_))), _.f & 33554432) {
			if (_.f ^= T, _ === l) Wa(_, null, n);
			else {
				var y = d ? d.next : l;
				_ === e.effect.last && (e.effect.last = _.prev), _.prev && (_.prev.next = _.next), _.next && (_.next.prev = _.prev), Ga(e, d, _), Ga(e, _, y), Wa(_, y, n), d = _, p = [], m = [], l = Va(d.next);
				continue;
			}
		}
		if (_ !== l) {
			if (u !== void 0 && u.has(_)) {
				if (p.length < m.length) {
					var b = m[0], x;
					d = b.prev;
					var S = p[0], ee = p[p.length - 1];
					for (x = 0; x < p.length; x += 1) Wa(p[x], b, n);
					for (x = 0; x < m.length; x += 1) u.delete(m[x]);
					Ga(e, S.prev, ee.next), Ga(e, d, S), Ga(e, ee, b), l = b, d = ee, --v, p = [], m = [];
				} else u.delete(_), Wa(_, l, n), Ga(e, _.prev, _.next), Ga(e, _, d === null ? e.effect.first : d.next), Ga(e, d, _), d = _;
				continue;
			}
			for (p = [], m = []; l !== null && l !== _;) (u ??= /* @__PURE__ */ new Set()).add(l), m.push(l), l = Va(l.next);
			if (l === null) continue;
		}
		_.f & 33554432 || p.push(_), d = _, l = Va(_.next);
	}
	if (e.outrogroups !== null) {
		for (let t of e.outrogroups) t.pending.size === 0 && (Ia(e, r(t.done)), e.outrogroups?.delete(t));
		e.outrogroups.size === 0 && (e.outrogroups = null);
	}
	if (l !== null || u !== void 0) {
		var C = [];
		if (u !== void 0) for (_ of u) _.f & 8192 || C.push(_);
		for (; l !== null;) !(l.f & 8192) && l !== e.fallback && C.push(l), l = Va(l.next);
		var w = C.length;
		if (w > 0) {
			var E = i & 4 && s === 0 ? n : null;
			if (o) {
				for (v = 0; v < w; v += 1) {
					var D = C[v].nodes?.a;
					D?.measure(), D?.capture_size();
				}
				for (v = 0; v < w; v += 1) C[v].nodes?.a?.set_position();
				for (v = 0; v < w; v += 1) C[v].nodes?.a?.set_transform();
			}
			Pa(e, C, E);
		}
	}
	o && ze(() => {
		if (f !== void 0) for (_ of f) _.nodes?.a?.apply();
	});
}
function Ua(e, t, n, r, i, a, o, s) {
	var c = o & 1 ? o & 16 ? Jt(n) : /* @__PURE__ */ Yt(n, !1, !1) : null, l = o & 2 ? Jt(i) : null;
	return {
		v: c,
		i: l,
		e: mr(() => (a(t, c ?? n, l ?? i, s), () => {
			e.delete(r);
		}))
	};
}
function Wa(e, t, n) {
	if (e.nodes) for (var r = e.nodes.start, i = e.nodes.end, a = t && !(t.f & 33554432) ? t.nodes.start : n; r !== null;) {
		var o = /* @__PURE__ */ gn(r);
		if (An(a, r), r === i) return;
		r = o;
	}
}
function Ga(e, t, n) {
	t === null ? e.effect.first = n : t.next = n, n === null ? e.effect.last = t : n.prev = t;
}
// node_modules/svelte/src/internal/client/dom/blocks/snippet.js
function Ka(e, t, ...n) {
	var r = new Sa(e);
	fr(() => {
		let e = t() ?? null;
		r.ensure(e, e && ((t) => e(t, ...n)));
	}, ee);
}
// node_modules/svelte/src/internal/client/dom/blocks/svelte-element.js
function qa(e, t, n, r, i, a) {
	let o = j;
	j && ye();
	var s = null;
	j && Tn(_e) === 1 && (s = _e, ye());
	var c = j ? _e : e, l = new Sa(c, !1);
	fr(() => {
		let e = t() || null;
		var a = i ? i() : n || e === "svg" ? de : void 0;
		if (e === null) l.ensure(null, null);
		else return l.ensure(e, (t) => {
			if (e) {
				var n = j;
				if (s = j ? s : yn(e, a), la(s, s), r) {
					var i = null;
					j && qi(e) && kn(s, i = xn(""));
					var o = j ? /* @__PURE__ */ hn(s) : kn(s, mn());
					j && (o === null ? ge(!1) : ve(o)), r(s, o), i && Nn(s, i);
				}
				zr.nodes.end = s, n || An(t, s);
			}
			j && ve(t);
		}), () => {};
	}, ee), ir(() => {}), o && (ge(!0), ve(c));
}
// node_modules/svelte/src/internal/client/dom/css.js
function Ja(e, t) {
	ur(() => {
		e = zr?.parent?.nodes?.start ?? e;
		var n = e.getRootNode(), r = n.host ? n : n.head ?? n.ownerDocument.head;
		if (!r.querySelector("#" + t.hash)) {
			let e = yn("style");
			e.id = t.hash, Pn(e, t.code), kn(r, e);
		}
	});
}
// node_modules/svelte/src/internal/client/dom/elements/actions.js
function Ya(e, t, n) {
	ur(() => {
		var r = Fi(() => t(e, n?.()) || {});
		if (n && r?.update) {
			var i = !1, a = {};
			dr(() => {
				var e = n();
				Ii(e), i && we(a, e) && (a = e, r.update(e));
			}), i = !0;
		}
		if (r?.destroy) return () => r.destroy();
	});
}
// node_modules/svelte/src/internal/client/dom/elements/attachments.js
function Xa(e, t) {
	var n = void 0, r;
	pr(() => {
		n !== (n = t()) && (r &&= (vr(r), null), n && (r = mr(() => {
			ur(() => n(e));
		})));
	});
}
// node_modules/svelte/src/internal/client/dom/elements/class.js
function Za(e, t, n, r, i, a) {
	var o = e[ie];
	if (j || o !== n || o === void 0) {
		var s = ka(n, r, a);
		j && s === Vn(e, "class") || (s == null ? Hn(e, "class") : t ? e.className = s : Sn(e, "class", s)), e[ie] = n;
	} else if (a && i !== a) for (var c in a) {
		var l = !!a[c];
		(i == null || l !== !!i[c]) && Zn(e, c, l);
	}
	return a;
}
// node_modules/svelte/src/internal/client/dom/elements/style.js
function Qa(e, t = {}, n, r) {
	for (var i in n) {
		var a = n[i];
		t[i] !== a && (n[i] == null ? Yn(e, i) : Jn(e, i, a, r));
	}
}
function $a(e, t, n, r) {
	var i = e[ae];
	if (j || i !== t) {
		var a = Ma(t, r);
		j && a === Vn(e, "style") || (a == null ? Hn(e, "style") : Xn(e, a)), e[ae] = t;
	} else r && (Array.isArray(r) ? (Qa(e, n?.[0], r[0]), Qa(e, n?.[1], r[1], "important")) : Qa(e, n, r));
	return r;
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/select.js
function eo(e, t) {
	t ? Un(e, "selected") || Sn(e, "selected", "") : Hn(e, "selected");
}
function to(e, t) {
	var n = !("__defaultValue" in e);
	(n || e.__defaultValue !== t) && (e.__defaultValue = t, no(e, !n || "__value" in e));
}
function no(t, n) {
	var r = t.__defaultValue, i = t.multiple, a = i ? r ?? [] : null;
	if (!i || e(a)) {
		var o = t.selectedIndex, s = n && i ? new Set(t.selectedOptions) : null;
		for (var c of t.options) {
			var l = oo(c);
			eo(c, i ? a.includes(l) : sn(l, r));
		}
		if (n) {
			if (s !== null) for (c of t.options) {
				var u = s.has(c);
				c.selected !== u && (c.selected = u);
			}
			else t.selectedIndex !== o && (t.selectedIndex = o);
		}
	}
}
function ro(t, n, r = !1) {
	if (t.multiple) {
		if (n == null) return;
		if (!e(n)) return me();
		for (var i of t.options) i.selected = n.includes(oo(i));
	} else {
		for (i of t.options) if (sn(oo(i), n)) {
			i.selected = !0;
			return;
		}
		r && n === void 0 || (t.selectedIndex = -1);
	}
}
function io(e) {
	var t = new MutationObserver((t) => {
		t.every(so) || ("__defaultValue" in e && no(e, !1), "__value" in e && ro(e, e.__value));
	});
	t.observe(e, {
		childList: !0,
		subtree: !0,
		attributes: !0,
		attributeFilter: ["value"]
	}), ir(() => {
		t.disconnect();
	});
}
function ao(e, t, n = t) {
	var r = /* @__PURE__ */ new WeakSet(), i = !0;
	jr(e, "change", (t) => {
		var i = t ? "[selected]" : ":checked", a;
		if (e.multiple) a = [].map.call(e.querySelectorAll(i), oo);
		else {
			var o = e.querySelector(i) ?? e.querySelector("option:not([disabled])");
			a = o && oo(o);
		}
		n(a), e.__value = a, mt !== null && r.add(mt);
	}), ur(() => {
		var a = t();
		if (!(e === document.activeElement && r.has(St))) {
			if (ro(e, a, i), i && a === void 0) {
				var o = e.querySelector(":checked");
				o !== null && (a = oo(o), n(a));
			}
			e.__value = a, i = !1;
		}
	});
}
function oo(e) {
	return "__value" in e ? e.__value : e.value;
}
function so(e) {
	if (e.target.closest("selectedcontent") !== null) return !0;
	if (e.type === "childList") {
		var t = [...e.addedNodes, ...e.removedNodes];
		return t.length > 0 && t.every((e) => e.nodeName === "SELECTEDCONTENT");
	}
	return !1;
}
// node_modules/svelte/src/internal/client/dom/elements/attributes.js
var co = Symbol("class"), lo = Symbol("style"), uo = Symbol("is custom element"), fo = Symbol("is html"), po = ce ? "link" : "LINK", mo = ce ? "input" : "INPUT", ho = ce ? "option" : "OPTION", go = ce ? "select" : "SELECT";
function _o(e) {
	if (j) {
		var t = !1, n = () => {
			if (!t) {
				if (t = !0, Un(e, "value")) {
					var n = e.value;
					Y(e, "value", null), e.value = n;
				}
				if (Un(e, "checked")) {
					var r = e.checked;
					Y(e, "checked", null), e.checked = r;
				}
			}
		};
		e[se] = n, ze(n), kr();
	}
}
function vo(e, t) {
	var n = xo(e);
	n.value === (n.value = t ?? void 0) || et == null && typeof t == "string" && e.value === t || Ln(e, t);
}
function Y(e, t, n, r) {
	var i = xo(e);
	if (!(j && (i[t] = Vn(e, t), t === "src" || t === "srcset" || t === "href" && En(e) === po))) {
		var a = i[t];
		a !== (i[t] = n) && (n == null ? Hn(e, t) : typeof n != "string" && Co(e).has(t) ? e[t] = n : (!j || typeof n != "number" && typeof n != "boolean" || a !== String(n)) && Sn(e, t, n));
	}
}
function yo(e, t, n, r, i = !1, a = !1) {
	j && i && En(e) === mo && ("defaultValue" in n || "defaultChecked" in n || _o(e));
	var o = xo(e), s = o[uo], c = !o[fo];
	let l = j && s;
	l && ge(!1);
	var u = t || {}, d = En(e) === ho, f = En(e) === go;
	try {
		for (var p in t) !(p in n) && p[0] + p[1] !== "$$" && (n[p] = null);
		n.class ? n.class = Da(n.class) : (r || n[co]) && (n.class = null), n[lo] && (n.style ??= null);
		var m = Co(e);
		if (et == null && En(e) === mo && "type" in n && ("value" in n || "__value" in n)) {
			var h = n.type;
			(h !== u.type || h === void 0 && e.hasAttribute("type")) && (u.type = h, Y(e, "type", h, a));
		}
		for (let i in n) {
			let l = n[i];
			if (d && i === "value" && l == null) e.value = e.__value = "", u[i] = l;
			else if (i === "class") Za(e, et == null && e.namespaceURI === "http://www.w3.org/1999/xhtml", l, r, t?.[co], n[co]), u[i] = l, u[co] = n[co];
			else if (i === "style") $a(e, l, t?.[lo], n[lo]), u[i] = l, u[lo] = n[lo];
			else {
				var g = u[i];
				if (l !== g || l === void 0 && Un(e, i)) {
					u[i] = l;
					var _ = i[0] + i[1];
					if (_ !== "$$" && !(_ !== "on" && i.length > 2 && _.toLowerCase() === "on")) {
						if (_ === "on") {
							let t = {}, n = "$$" + i, r = i.slice(2);
							var v = et == null && Bi(r);
							if (Ri(r) && (r = r.slice(0, -7), t.capture = !0), !v && g) {
								if (l != null) continue;
								qn(e, r, u[n], t), u[n] = null;
							}
							if (v) U(r, e, l), ea([r]);
							else if (l != null) {
								function a(...e) {
									u[i].apply(this, e);
								}
								u[n] = Qi(r, e, a, t);
							}
						} else if (i === "style") Y(e, i, l);
						else if (i === "autofocus") et == null ? Dr(e, !!l) : l ? Sn(e, i, l) : Hn(e, i);
						else if (!s && (i === "__value" || i === "value" && l != null)) e.__value = l, (g == null || et != null || typeof l != "string" || e.value !== l) && Ln(e, l);
						else if (i === "selected" && d) eo(e, l);
						else {
							var y = i;
							c || (y = Ui(y));
							var b = y === "defaultValue" || y === "defaultChecked";
							if (f && y === "defaultValue") continue;
							if (l == null && !s && !b) {
								if (o[i] = null, (y === "value" || y === "checked") && et == null) {
									let n = e, r = t === void 0;
									if (y === "value") {
										let e = n.defaultValue;
										Hn(n, y), zn(n, e), Ln(n, n.__value = r ? e : null);
									} else {
										let e = n.defaultChecked;
										Hn(n, y), Bn(n, e), Rn(n, r ? e : !1);
									}
								} else Hn(e, i), y === "value" && (e.__value = null);
							} else b && et != null ? (y === "defaultValue" ? zn(e, l) : Bn(e, l), y in o && (o[y] = ue)) : b || (s || typeof l != "string") && m.has(y) ? (e[y] = l, y in o && (o[y] = ue)) : (et != null || typeof l != "function") && Y(e, y, l, a);
						}
					}
				}
			}
		}
	} finally {
		l && ge(!0);
	}
	return u;
}
function bo(e, t, n = [], r = [], i = [], a, o = !1, s = !1) {
	tt(i, n, r, (n) => {
		var r = void 0, i = {}, c = En(e) === go, l = !1;
		if (pr(() => {
			var u = t(...n.map(H)), d = yo(e, r, u, a, o, s);
			if (l && c) {
				var f = e;
				"defaultValue" in u && to(f, u.defaultValue), "value" in u && ro(f, u.value);
			}
			for (let e of Object.getOwnPropertySymbols(i)) u[e] || vr(i[e]);
			for (let t of Object.getOwnPropertySymbols(u)) {
				var p = u[t];
				t.description !== "@attach" || r && p === r[t] || (i[t] && vr(i[t]), i[t] = mr(() => Xa(e, () => p))), d[t] = p;
			}
			r = d;
		}), c) {
			var u = e;
			ur(() => {
				var e = r;
				"defaultValue" in e && to(u, e.defaultValue), ro(u, e.value, !0), io(u);
			});
		}
		l = !0;
	});
}
function xo(e) {
	return e[re] ??= {
		[uo]: En(e).includes("-"),
		[fo]: et == null && e.namespaceURI === "http://www.w3.org/1999/xhtml"
	};
}
var So = /* @__PURE__ */ new Map();
function Co(e) {
	var t = Vn(e, "is"), n = t || En(e), r = So.get(n);
	if (r) return r;
	r = /* @__PURE__ */ new Set(), customElements && (t || n.includes("-")) && !customElements.get(t || n.toLowerCase()) || So.set(n, r);
	for (var i, a = e, s = Element.prototype; s !== a;) {
		for (var c in i = o(a)) i[c].set && c !== "innerHTML" && c !== "textContent" && c !== "innerText" && r.add(c);
		a = l(a);
	}
	return r;
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/input.js
function wo(e, t, n = t) {
	var r = /* @__PURE__ */ new WeakSet();
	jr(e, "input", async (i) => {
		var a = i ? e.defaultValue : e.value;
		if (a = To(e) ? Eo(a) : a, n(a), mt !== null && r.add(mt), await Ai(), a !== (a = t())) {
			var o = e.selectionStart, s = e.selectionEnd, c = e.value.length;
			if (e.value = a ?? "", s !== null) {
				var l = e.value.length;
				o === s && s === c && l > c ? (e.selectionStart = l, e.selectionEnd = l) : (e.selectionStart = o, e.selectionEnd = Math.min(s, l));
			}
		}
	}), (j && e.defaultValue !== e.value || Fi(t) == null && e.value) && (n(To(e) ? Eo(e.value) : e.value), mt !== null && r.add(mt)), dr(() => {
		var n = t();
		e === document.activeElement && r.has(St) || To(e) && n === Eo(e.value) || (e.type !== "date" || n || e.value) && n !== e.value && (e.value = n ?? "");
	});
}
function To(e) {
	var t = e.type;
	return t === "number" || t === "range";
}
function Eo(e) {
	return e === "" ? null : +e;
}
var Do = /* @__PURE__ */ new class e {
	#e = /* @__PURE__ */ new WeakMap();
	#t;
	#n;
	static entries = /* @__PURE__ */ new WeakMap();
	constructor(e) {
		this.#n = e;
	}
	observe(e, t) {
		var n = this.#e.get(e) || /* @__PURE__ */ new Set();
		return n.add(t), this.#e.set(e, n), this.#r().observe(e, this.#n), () => {
			var n = this.#e.get(e);
			n.delete(t), n.size === 0 && (this.#e.delete(e), this.#t.unobserve(e));
		};
	}
	#r() {
		return this.#t ??= new ResizeObserver((t) => {
			for (var n of t) {
				e.entries.set(n.target, n);
				for (var r of this.#e.get(n.target) || []) r(n);
			}
		});
	}
}({ box: "border-box" });
function Oo(e, t, n) {
	var r = Do.observe(e, () => n(e[t]));
	ur(() => (Fi(() => n(e[t])), r));
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/this.js
function ko(e, t) {
	return e === t || e?.[k] === t;
}
function Ao(e = Qe(), t, n, r) {
	var i = Ke.r, a = zr;
	return ur(() => {
		var o, s;
		return dr(() => {
			o = s, s = r?.() || [], Fi(() => {
				ko(n(...s), e) || (t(e, ...s), o && ko(n(...o), e) && t(null, ...o));
			});
		}), () => {
			let r = a;
			for (; r !== i && r.parent !== null && r.parent.f & 33554432;) r = r.parent;
			let o = () => {
				s && ko(n(...s), e) && t(null, ...s);
			}, c = r.teardown;
			r.teardown = () => {
				o(), c?.();
			};
		};
	}), e;
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/universal.js
function jo(e, t, n, r, i) {
	var a = () => {
		r(n[e]);
	};
	n.addEventListener(t, a), i ? dr(() => {
		n[e] = i();
	}) : a(), (n === document.body || n === window || n === document) && ir(() => {
		n.removeEventListener(t, a);
	});
}
// node_modules/svelte/src/store/utils.js
function Mo(e, t, n) {
	if (e == null) return t(void 0), n && n(void 0), d;
	let r = Fi(() => e.subscribe(t, n));
	return r.unsubscribe ? () => r.unsubscribe() : r;
}
// node_modules/svelte/src/store/shared/index.js
var No = [];
function Po(e, t) {
	return { subscribe: Fo(e, t).subscribe };
}
function Fo(e, t = d) {
	let n = null, r = /* @__PURE__ */ new Set();
	function i(t) {
		if (we(e, t) && (e = t, n)) {
			let t = !No.length;
			for (let t of r) t[1](), No.push(t, e);
			if (t) {
				for (let e = 0; e < No.length; e += 2) No[e][0](No[e + 1]);
				No.length = 0;
			}
		}
	}
	function a(t) {
		i(t(e));
	}
	function o(o, s = d) {
		let c = [o, s];
		return r.add(c), r.size === 1 && (n = t(i, a) || d), o(e), () => {
			r.delete(c), r.size === 0 && n && (n(), n = null);
		};
	}
	return {
		set: i,
		update: a,
		subscribe: o
	};
}
function Io(e) {
	return { subscribe: e.subscribe.bind(e) };
}
function Lo(e) {
	let t;
	return Mo(e, (e) => t = e)(), t;
}
// node_modules/svelte/src/internal/client/reactivity/store.js
var Ro = !1, zo = Symbol("unmounted");
function Bo(e, t, n) {
	let r = n[t] ??= {
		store: null,
		source: /* @__PURE__ */ Yt(void 0),
		unsubscribe: d
	};
	if (r.store !== e && !(zo in n)) {
		if (r.unsubscribe(), r.store = e ?? null, e == null) r.source.v = void 0, r.unsubscribe = d;
		else {
			var i = !0;
			r.unsubscribe = Mo(e, (e) => {
				i ? r.source.v = e : I(r.source, e);
			}), i = !1;
		}
	}
	return e && zo in n ? Lo(e) : H(r.source);
}
function Vo() {
	let e = {};
	function t() {
		ir(() => {
			for (var t in e) e[t].unsubscribe();
			i(e, zo, {
				enumerable: !1,
				value: !0
			});
		});
	}
	return [e, t];
}
function Ho(e) {
	var t = Ro;
	try {
		return Ro = !1, [e(), Ro];
	} finally {
		Ro = t;
	}
}
// node_modules/svelte/src/internal/client/reactivity/props.js
function X(e, t, n, r) {
	var i = !0, o = !!(n & 8), s = !!(n & 16), c = r, l = !0, u = void 0, d = () => s && i ? (u ??= /* @__PURE__ */ rt(r), H(u)) : (l && (l = !1, c = s ? Fi(r) : r), c);
	let f;
	if (o) {
		var p = k in e || A in e;
		f = a(e, t)?.set ?? (p && t in e ? (n) => e[t] = n : void 0);
	}
	var m, h = !1;
	o ? [m, h] = Ho(() => e[t]) : m = e[t], m === void 0 && r !== void 0 && (m = d(), f && (i && Ne(t), f(m)));
	var g = i ? () => {
		var n = e[t];
		return n === void 0 ? d() : (l = !0, n);
	} : () => {
		var n = e[t];
		return n !== void 0 && (c = void 0), n === void 0 ? c : n;
	};
	if (i && !(n & 4)) return g;
	if (f) {
		var _ = e.$$legacy;
		return (function(e, t) {
			return arguments.length > 0 ? ((!i || !t || _ || h) && f(t ? g() : e), e) : g();
		});
	}
	var v = !1, y = (n & 1 ? rt : at)(() => (v = !1, g()));
	o && H(y);
	var b = zr;
	return (function(e, t) {
		if (arguments.length > 0) {
			let n = t ? H(y) : i && o ? an(e) : e;
			return I(y, n), v = !0, c !== void 0 && (c = n), e;
		}
		return Mr && v || b.f & 16384 ? y.v : H(y);
	});
}
// node_modules/svelte/src/index-client.js
function Uo(e) {
	Ke === null && Ee("onMount"), ar(() => {
		let t = Fi(e);
		if (typeof t == "function") return t;
	});
}
function Wo(e) {
	Ke === null && Ee("onDestroy"), Uo(() => () => Fi(e));
}
// node_modules/svelte/src/internal/disclose-version.js
dn(), typeof window < "u" && ((globalThis.__svelte ??= {}).v ??= /* @__PURE__ */ new Set()).add("5");
// src/lib/thread-mentions.ts
var Go = Symbol("thread mentions");
function Ko() {
	return Je(Go) ?? { labels: Po({}) };
}
function qo(e, t) {
	let n = [], r = 0;
	for (let i of e.matchAll(/@thread:(thr_[a-zA-Z0-9_-]+)(?![a-zA-Z0-9_\-…])/g)) {
		n.push({ text: e.slice(r, i.index) });
		let a = i[1];
		n.push(t[a] ? {
			text: `“${t[a]}”`,
			id: a
		} : { text: i[0] }), r = i.index + i[0].length;
	}
	return n.push({ text: e.slice(r) }), n;
}
function Jo(e, t) {
	return qo(e, t).map((e) => e.text).join("");
}
function* Yo(e) {
	for (let t of e.contextItems) yield t.label, t.preview && (yield t.preview.text, t.preview.expandedText !== void 0 && (yield t.preview.expandedText));
	for (let t of e.turns ?? []) t.prompt !== null && (yield t.prompt);
}
function Xo(e) {
	let t = /* @__PURE__ */ new Set();
	for (let n of e) for (let e of n.matchAll(/@thread:(thr_[a-zA-Z0-9_-]+)(?![a-zA-Z0-9_\-…])/g)) t.add(e[1]);
	return [...t];
}
// src/lib/dom-root.ts
function Zo(e) {
	let t = e?.getRootNode();
	return t instanceof Document || t instanceof ShadowRoot ? t : e?.ownerDocument ?? document;
}
// src/lib/state/inspector-sections.ts
function Qo() {
	return {
		preview: !1,
		expandedPreview: !1,
		basis: !1,
		diagnostics: !1,
		identifiers: !1,
		changes: !1,
		usage: !1,
		estimator: !1
	};
}
function $o(e, t) {
	e.open = t.state[t.key];
	let n = () => {
		t.state[t.key] = e.open;
	};
	return e.addEventListener("toggle", n), {
		update(n) {
			(n.state !== t.state || n.key !== t.key) && (t = n, e.open = t.state[t.key]);
		},
		destroy() {
			t.state[t.key] = e.open, e.removeEventListener("toggle", n);
		}
	};
}
// src/lib/state/presentation-preferences.ts
var es = "highwater.presentation.v1";
function ts() {
	return {
		version: 1,
		river: {
			verticalScale: "session",
			display: "itemTypes"
		},
		economics: {
			expanded: !1,
			lastMode: "cache",
			cacheView: "tokens"
		}
	};
}
var ns = () => typeof window > "u" ? null : window.localStorage, rs = (e) => typeof e == "object" && !!e && !Array.isArray(e);
function is(e, t = ts()) {
	let n = {
		version: 1,
		river: { ...t.river },
		economics: { ...t.economics }
	};
	if (!e || e.length > 4096) return n;
	try {
		let t = JSON.parse(e);
		if (!rs(t) || t.version !== 1) return n;
		rs(t.river) && ((t.river.verticalScale === "session" || t.river.verticalScale === "visible") && (n.river.verticalScale = t.river.verticalScale), (t.river.display === "items" || t.river.display === "itemTypes") && (n.river.display = t.river.display)), rs(t.economics) && (typeof t.economics.expanded == "boolean" && (n.economics.expanded = t.economics.expanded), (t.economics.lastMode === "cache" || t.economics.lastMode === "cost") && (n.economics.lastMode = t.economics.lastMode), (t.economics.cacheView === "tokens" || t.economics.cacheView === "share") && (n.economics.cacheView = t.economics.cacheView));
	} catch {}
	return n;
}
function as(e = ns, t = es, n = ts()) {
	try {
		return is(e()?.getItem(t) ?? null, n);
	} catch {
		return is(null, n);
	}
}
function os(e, t = ns, n = es) {
	try {
		t()?.setItem(n, JSON.stringify(is(JSON.stringify(e))));
	} catch {}
}
// src/lib/state/interaction.ts
var ss = {
	hoveredCallIndex: null,
	pinnedCallIndex: null,
	hoveredItemId: null,
	selectedItemId: null
};
function cs() {
	return { ...ss };
}
function ls(e) {
	return e.selectedItemId === null ? e.pinnedCallIndex === null ? e : {
		...e,
		pinnedCallIndex: null
	} : {
		...e,
		selectedItemId: null
	};
}
function us(e, t, n) {
	if (e === null) return null;
	let r = t.callByIndex.get(e);
	if (!r || t.analysis.modelCalls.filter((e) => e.sourceRecordId === r.sourceRecordId).length !== 1) return null;
	let i = n.analysis.modelCalls.filter((e) => e.sourceRecordId === r.sourceRecordId);
	return i.length === 1 ? i[0].index : null;
}
function ds(e, t, n) {
	return {
		...e,
		pinnedCallIndex: us(e.pinnedCallIndex, t, n),
		hoveredCallIndex: us(e.hoveredCallIndex, t, n),
		hoveredItemId: e.hoveredItemId !== null && n.itemById.has(e.hoveredItemId) ? e.hoveredItemId : null,
		selectedItemId: e.selectedItemId !== null && n.itemById.has(e.selectedItemId) ? e.selectedItemId : null
	};
}
// src/lib/context-river/viewport.ts
function fs(e, t, n, r) {
	if (!n.ready || e.length === 0) return null;
	if (t === null && n.isFitAll) return r === 1 ? e[0] : null;
	let i = t ?? n.centerCallIndex, a = i == null ? -1 : e.indexOf(i);
	return a < 0 ? null : e[a + r] ?? null;
}
function ps(e, t, n, r) {
	if (!n.ready || !e.length) return null;
	if (t === null && n.isFitAll) return r === 1 ? e[0].firstCall : null;
	let i = t ?? n.centerCallIndex;
	return i == null ? null : r === 1 ? e.find((e) => e.firstCall > i)?.firstCall ?? null : [...e].reverse().find((e) => e.firstCall < i)?.firstCall ?? null;
}
function ms(e, t, n, r) {
	let i = n * .15, a = e - t;
	return hs(a < i ? e - i : a > n - i ? e - n + i : t, r, n);
}
function hs(e, t, n) {
	let r = Number.isFinite(t) ? Math.max(0, t) : 0, i = Number.isFinite(n) ? Math.max(0, n) : 0;
	return Math.min(Math.max(0, Number.isFinite(e) ? e : 0), Math.max(0, r - i));
}
function gs(e, t, n, r = 0) {
	if (e.length === 0 || !Number.isFinite(n) || n <= 0) return {
		firstVisibleCallIndex: null,
		lastVisibleCallIndex: null
	};
	let i = t - r, a = i + n, o = e.filter((e) => Number.isFinite(e.x) && e.x >= i && e.x <= a).sort((e, t) => e.x - t.x);
	return {
		firstVisibleCallIndex: o[0]?.callIndex ?? null,
		lastVisibleCallIndex: o[o.length - 1]?.callIndex ?? null
	};
}
function _s(e, t) {
	return hs(e, e, t);
}
function vs(e, t, n = 0) {
	if (e.length === 0) return null;
	let r = t - n, i = e.filter((e) => Number.isFinite(e.x)).sort((e, t) => e.x - t.x);
	if (i.length === 0) return null;
	let a = i.find((e) => e.x >= r) ?? i[i.length - 1];
	return a ? {
		callIndex: a.callIndex,
		sourceRecordId: a.sourceRecordId ?? null,
		offsetFromViewportLeft: n + a.x - t
	} : null;
}
function ys(e, t, n, r, i = 0) {
	let a = (e.sourceRecordId ? t.find((t) => t.sourceRecordId === e.sourceRecordId) : void 0) ?? t.find((t) => t.callIndex === e.callIndex);
	if (!a || !Number.isFinite(n)) return null;
	let o = e.nextSourceRecordId ? t.find((t) => t.sourceRecordId === e.nextSourceRecordId) : e.nextCallIndex === void 0 ? void 0 : t.find((t) => t.callIndex === e.nextCallIndex), s = Number.isFinite(e.fractionToNext) ? Math.min(1, Math.max(0, e.fractionToNext)) : 0;
	return hs(i + (o && Number.isFinite(o.x) ? a.x + (o.x - a.x) * s : a.x) - e.offsetFromViewportLeft, r, n);
}
function bs(e, t) {
	if (t.length === 0 || e.trim() === "") return null;
	let n = Number(e);
	if (!Number.isFinite(n) || !Number.isInteger(n)) return null;
	let r = [...t].filter(Number.isFinite).sort((e, t) => e - t);
	if (r.length === 0) return null;
	let i = Math.min(Math.max(n, r[0]), r[r.length - 1]);
	return r.reduce((e, t) => Math.abs(t - i) < Math.abs(e - i) ? t : e);
}
// src/lib/state/view-link.ts
function xs(e, t) {
	if (!e.ready || e.isFitAll || t.length === 0) return null;
	if (e.firstVisibleCallIndex !== null && e.lastVisibleCallIndex !== null) return [e.firstVisibleCallIndex, e.lastVisibleCallIndex];
	let n = t.indexOf(e.centerCallIndex ?? -1);
	return n < 0 ? null : [t[Math.max(0, n - 1)], t[Math.min(t.length - 1, n + 1)]];
}
// src/lib/token-estimate.ts
var Ss = {
	"ctok-claude-v3": "Claude 3 to Opus 4.6",
	"ctok-claude-v4.7": "Claude Opus 4.7",
	"ctok-claude-v4.8": "Claude Opus 4.8, Sonnet 5 and Fable 5",
	"ctok-claude-v5": "Claude Opus 5 and later, Sonnet 5.5, Haiku 5.5 and Fable 5.1 and later"
};
function Cs(e) {
	if (e?.tokenizerFamily === "gemma4-gemini") return e.rule === "gemini-4-gemma4-vocabulary" ? "Gemma 4 vocabulary; Gemini 4 counts differ slightly, especially for code and whitespace" : "Gemma 4 vocabulary, which matches Gemini 3 counts closely";
	let t = e ? Ss[e.tokenizerFamily] : void 0;
	return !e || !t ? null : e.rule === "assumed-latest-claude-ctok" ? `Reconstructed tokenizer (ctok) for the newest measured generation, ${t}; this model has not been measured` : `Reconstructed tokenizer (ctok) for ${t}`;
}
var ws = {
	modelTokenizer: "Model tokenizer",
	apiSerializationEstimate: "Estimated API serialization",
	characterHeuristic: "Character heuristic",
	reportedUsage: "From reported usage"
};
function Ts(e, t = "Unavailable estimate method") {
	return e && ws[e] || t;
}
// src/lib/components/InfoPopover.svelte
var Es = /* @__PURE__ */ W("<span class=\"info svelte-jsd3h9\" role=\"presentation\"><button type=\"button\" class=\"info-trigger svelte-jsd3h9\">i</button> <div role=\"note\"><!></div></span>"), Ds = {
	hash: "svelte-jsd3h9",
	code: ".info.svelte-jsd3h9 {display:inline-flex;vertical-align:middle;}.info-trigger.svelte-jsd3h9 {display:inline-grid;place-items:center;width:16px;height:16px;margin-left:5px;padding:0;border:1px solid var(--control-border);border-radius:50%;color:var(--secondary);background:transparent;font:italic 600 10px/1 Georgia,\n      serif;cursor:pointer;}.info-trigger.svelte-jsd3h9:hover,\n  .info-trigger[aria-expanded='true'].svelte-jsd3h9 {color:var(--text);background:var(--surface-raised);}.info-popover.svelte-jsd3h9 {position:fixed;z-index:20;left:0;top:0;box-sizing:border-box;width:min(320px, calc(100vw - 24px));padding:10px 12px;border:1px solid var(--control-border);border-radius:var(--radius);background:var(--surface);color:var(--text);box-shadow:0 10px 28px var(--shadow-strong);font-size:var(--text-sm);font-weight:normal;text-align:left;white-space:normal;}.info-popover[hidden].svelte-jsd3h9 {display:none;}.info-popover.placing.svelte-jsd3h9 {visibility:hidden;}"
};
function Os(e, t) {
	Xe(t, !0), Ja(e, Ds);
	let n = /* @__PURE__ */ F(null), r = /* @__PURE__ */ F(null), i = /* @__PURE__ */ F(""), a = /* @__PURE__ */ F(!1), o = /* @__PURE__ */ F(!1);
	function s() {
		if (!H(a) || !H(n) || !H(r)) return;
		let e = H(r).offsetWidth, t = H(r).offsetHeight, s = H(n).getBoundingClientRect(), c = Math.max(12, Math.min(s.left - 8, window.innerWidth - e - 12)), l = s.bottom + 6, u = l + t <= window.innerHeight - 12 ? l : Math.max(12, s.top - t - 6);
		I(i, `left:${Math.round(c)}px;top:${Math.round(u)}px`), I(o, !0);
	}
	async function c() {
		I(o, !1), I(a, !0), await Ai(), s();
	}
	function l(e) {
		H(a) && (I(a, !1), I(o, !1), e && H(n)?.focus());
	}
	function u(e) {
		e.key === "Escape" && H(a) && (e.preventDefault(), e.stopPropagation(), l(!0));
	}
	function f(e) {
		let t = e.target;
		t instanceof Node && (H(n)?.contains(t) || H(r)?.contains(t) || l(!1));
	}
	var p = Es();
	$i("resize", cn, s), $i("scroll", cn, s), $i("pointerdown", cn, f);
	var m = L(p);
	Ao(m, (e) => I(n, e), () => H(n));
	var h = B(m, 2);
	let g;
	Ka(L(h), () => t.children ?? d), M(h), Ao(h, (e) => I(r, e), () => H(r)), M(p), V(() => {
		Y(m, "aria-label", t.label), Y(m, "aria-expanded", H(a)), Y(m, "aria-controls", t.id), Y(h, "id", t.id), g = Za(h, 1, "info-popover svelte-jsd3h9", null, g, { placing: !H(o) }), Y(h, "hidden", !H(a)), $a(h, H(i));
	}), U("keydown", p, u), U("click", m, () => H(a) ? l(!0) : c()), G(e, p), Ze();
}
ea(["keydown", "click"]);
var ks = {
	dark: {
		id: "dark",
		label: "Dark",
		colorScheme: "dark",
		tokens: {
			page: "#11171c",
			surface: "#161e24",
			plot: "#131b21",
			text: "#e5edf0",
			secondary: "#a5b4be",
			separator: "#2b3942",
			"control-border": "#607581",
			accent: "#9cd8c5",
			action: "#253f39",
			warning: "#ffd28d",
			error: "#ffc0ae",
			"text-strong": "#f4f8f9",
			muted: "#8b9aa4",
			"surface-raised": "#1d272e",
			"selected-surface": "#22333a",
			"chart-guide": "#1e2a31",
			"warning-surface": "#2a2415",
			"warning-border": "#7d6840",
			"error-surface": "#2a1c1f",
			"error-border": "#7d493f",
			compaction: "#ffb14e",
			"compaction-text": "#ffca87",
			"active-text": "#ffffff",
			selection: "#ffffff",
			"selection-soft": "#ffffff8c",
			"selection-focus": "#ffffffbf",
			"swatch-border": "#ffffff73",
			"presence-overlay": "#ffffff2e",
			shadow: "#00000059",
			"shadow-strong": "#00000080",
			"input-gap": "#aab4c7",
			"input-gap-base": "#8793aa",
			"unknown-fill": "#46516a",
			"unknown-mark": "#8793aa",
			"cache-read": "#428fdc",
			"cache-write": "#9167c7",
			"cache-write-mark": "#e0c9ff",
			"cache-fresh": "#277d68",
			"cache-fresh-mark": "#b5f6df",
			"cache-nonread": "#626e87",
			"cache-nonread-mark": "#aab5c9",
			cost: "#7ddbb7",
			"api-cost": "#b9a8ff",
			"event-warning": "#ffbd64",
			"event-success": "#80dcba",
			"event-target": "#aad3ef",
			"event-compaction-fill": "#4b3821",
			"event-compaction-text": "#ffffff",
			"event-warning-text": "#11171c",
			"event-success-text": "#11171c",
			"lifespan-version": "#728fc5"
		},
		itemTypes: {
			system: "#aab4c0",
			toolDefinition: "#e2957b",
			userMessage: "#7eafe3",
			assistantMessage: "#64c4af",
			toolResult: "#dab66c",
			compactionSummary: "#bba0e3",
			customMessage: "#da8faf",
			branchSummary: "#b8c879",
			thinking: "#9ad3e6",
			unrecordedContext: "#b5a58f",
			other: "#d9d4c9"
		},
		items: [
			"#6297e6",
			"#52c2a4",
			"#eb8966",
			"#f1c65d",
			"#b19bea",
			"#a6c760",
			"#49b6d4",
			"#a3abba",
			"#e48fbf",
			"#cbab8e"
		]
	},
	light: {
		id: "light",
		label: "Light",
		colorScheme: "light",
		tokens: {
			page: "#f1f5f6",
			surface: "#ffffff",
			plot: "#f8fafb",
			text: "#24343e",
			secondary: "#4b606d",
			separator: "#cbd5db",
			"control-border": "#788c97",
			accent: "#226953",
			action: "#d7eee5",
			warning: "#795000",
			error: "#a13727",
			"text-strong": "#132630",
			muted: "#576b77",
			"surface-raised": "#eaf0f3",
			"selected-surface": "#e1eee9",
			"chart-guide": "#e3eaee",
			"warning-surface": "#fff5df",
			"warning-border": "#9c7428",
			"error-surface": "#fff0ec",
			"error-border": "#af6252",
			compaction: "#9a5700",
			"compaction-text": "#855000",
			"active-text": "#153e30",
			selection: "#142c3c",
			"selection-soft": "#142c3cbf",
			"selection-focus": "#142c3c",
			"swatch-border": "#142c3c73",
			"presence-overlay": "#142c3c2e",
			shadow: "#183b4b26",
			"shadow-strong": "#183b4b38",
			"input-gap": "#586a82",
			"input-gap-base": "#61728a",
			"unknown-fill": "#d9dfeb",
			"unknown-mark": "#63738e",
			"cache-read": "#246db0",
			"cache-write": "#7850a9",
			"cache-write-mark": "#eadbff",
			"cache-fresh": "#236b58",
			"cache-fresh-mark": "#b5f6df",
			"cache-nonread": "#59657e",
			"cache-nonread-mark": "#d4ddeb",
			cost: "#216e50",
			"api-cost": "#7050ad",
			"event-warning": "#a35f00",
			"event-success": "#216e50",
			"event-target": "#316d9a",
			"event-compaction-fill": "#fff0d6",
			"event-compaction-text": "#704200",
			"event-warning-text": "#ffffff",
			"event-success-text": "#ffffff",
			"lifespan-version": "#436aa5"
		},
		itemTypes: {
			system: "#6c7f93",
			toolDefinition: "#cb643c",
			userMessage: "#3282d0",
			assistantMessage: "#11967d",
			toolResult: "#a57a05",
			compactionSummary: "#a865cc",
			customMessage: "#c45d97",
			branchSummary: "#82880a",
			thinking: "#168fa7",
			unrecordedContext: "#a27951",
			other: "#89816d"
		},
		items: [
			"#2666b0",
			"#118267",
			"#c25325",
			"#a67700",
			"#8754b9",
			"#697706",
			"#148ca8",
			"#69758a",
			"#bd4e89",
			"#926646"
		]
	}
}, As = Object.values(ks), js = As.map((e) => e.id), Ms = "highwater.theme.v1";
function Ns(e, t) {
	if (!e || e.length > 256) return "system";
	try {
		let n = JSON.parse(e);
		return typeof n == "string" && (n === "system" || t.includes(n)) ? n : "system";
	} catch {
		return "system";
	}
}
function Ps(e, t) {
	return ks[e === "system" ? t ? "dark" : "light" : e];
}
// src/lib/context-river/colors.ts
function Fs(e, t) {
	return t.itemTypes[e] ?? t.itemTypes.other;
}
function Is(e, t, n) {
	return n.items[e.itemColorSlotById.get(t) ?? 0] ?? n.items[0];
}
function Ls(e) {
	return Gs("#11171c", e) >= Gs("#ffffff", e) ? "#11171c" : "#ffffff";
}
function Rs(e) {
	let t = 0x811c9dc5;
	for (let n of e) t = Math.imul(t ^ (n.codePointAt(0) ?? 0), 16777619);
	return (t >>> 0) % 10;
}
function zs(e) {
	let [t, n, r] = Us(e), i = Math.cbrt(.41222147 * t + .53633254 * n + .05144599 * r), a = Math.cbrt(.2119035 * t + .68069955 * n + .10739696 * r), o = Math.cbrt(.08830246 * t + .28171884 * n + .6299787 * r);
	return [
		.21045426 * i + .79361779 * a - .00407205 * o,
		1.9779985 * i - 2.42859221 * a + .45059371 * o,
		.02590404 * i + .78277177 * a - .80867577 * o
	];
}
var Bs = .14, Vs = As[0].items.map(() => Array(10).fill(Bs));
for (let e of As) {
	let t = e.items.map(zs);
	for (let [e, n] of t.entries()) {
		for (let r = 0; r < e; r++) {
			let i = Math.hypot(...n.map((e, n) => e - t[r][n]));
			Vs[e][r] = Vs[r][e] = Math.min(Vs[e][r], i);
		}
		Vs[e][e] = 0;
	}
}
function Hs(e, t, n, r) {
	let i = new Map(t.map((e, t) => [e, t])), a = t.length, o = /* @__PURE__ */ new Set();
	for (let e of n.values()) for (let t = 1; t < e.length; t += 1) {
		let n = i.get(e[t - 1]), r = i.get(e[t]);
		n !== void 0 && r !== void 0 && o.add(Math.min(n, r) * a + Math.max(n, r));
	}
	let s = /* @__PURE__ */ new Map();
	for (let e of o) {
		let [n, r] = [t[Math.floor(e / a)], t[e % a]];
		for (let [e, t] of [[n, r], [r, n]]) {
			let n = s.get(e);
			n ? n.push(t) : s.set(e, [t]);
		}
	}
	let c = /* @__PURE__ */ new Map(), l = [...e].sort((e, t) => e.firstModelCall - t.firstModelCall || (i.get(e.id) ?? 0) - (i.get(t.id) ?? 0));
	for (let { id: e } of l) {
		let t = c.get(r.get(e) ?? "");
		if (t !== void 0) {
			c.set(e, t);
			continue;
		}
		let n = /* @__PURE__ */ new Map();
		for (let t of s.get(e) ?? []) {
			let e = c.get(t);
			e !== void 0 && n.set(e, (n.get(e) ?? 0) + 1);
		}
		let i = Rs(e), a = i, o = 1e400, l = -1;
		for (let e = 0; e < 10; e += 1) {
			let t = (i + e) % 10, r = n.get(t) ?? 0;
			if (r > o) continue;
			let s = Bs;
			for (let e of n.keys()) s = Math.min(s, Vs[t][e]);
			if ((r < o || s > l) && (a = t, o = r, l = s), r === 0 && s === Bs) break;
		}
		c.set(e, a);
	}
	return c;
}
function Us(e) {
	return [
		1,
		3,
		5
	].map((t) => {
		let n = Number.parseInt(e.slice(t, t + 2), 16) / 255;
		return n <= .03928 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4;
	});
}
function Ws(e) {
	let t = Us(e);
	return .2126 * t[0] + .7152 * t[1] + .0722 * t[2];
}
function Gs(e, t) {
	let n = Math.max(Ws(e), Ws(t)), r = Math.min(Ws(e), Ws(t));
	return (n + .05) / (r + .05);
}
// src/lib/theme/controller.ts
function Ks() {
	let e = Fo("system"), t = Fo(ks.dark), n = "system", r = null, i = null;
	function a() {
		let a = Ps(n, r?.matches ?? !0);
		e.set(n), t.set(a), i && (i.dataset.theme = a.id);
	}
	function o(e) {
		n = Ns(JSON.stringify(e), js), a();
		try {
			window.localStorage.setItem(Ms, JSON.stringify(n));
		} catch {}
	}
	function s(e) {
		t.set(ks[e]);
	}
	function c() {
		i = document.documentElement;
		let o = i.getAttribute("data-theme"), s = null;
		try {
			s = window.localStorage.getItem(Ms);
		} catch {}
		n = Ns(s, js);
		try {
			r = window.matchMedia("(prefers-color-scheme: dark)");
		} catch {
			r = null;
		}
		let c = () => {
			n === "system" && a();
		};
		return r?.addEventListener("change", c), a(), () => {
			r?.removeEventListener("change", c), o === null ? i?.removeAttribute("data-theme") : i?.setAttribute("data-theme", o), i = null, r = null, n = "system", e.set(n), t.set(ks.dark);
		};
	}
	return {
		preference: Io(e),
		palette: Io(t),
		setPreference: o,
		setPalette: s,
		start: c
	};
}
var qs = Ks(), Js = qs.palette, Ys = new Intl.NumberFormat(void 0, {
	notation: "compact",
	maximumFractionDigits: 1
}), Xs = new Intl.NumberFormat(), Zs = new Intl.NumberFormat(void 0, {
	style: "currency",
	currency: "USD",
	currencyDisplay: "narrowSymbol",
	minimumFractionDigits: 2,
	maximumFractionDigits: 4
}), Qs = new Intl.NumberFormat(void 0, {
	style: "currency",
	currency: "USD",
	currencyDisplay: "narrowSymbol",
	minimumFractionDigits: 2,
	maximumFractionDigits: 2
});
function Z(e) {
	return e == null ? "Unknown" : Ys.format(e);
}
function $s(e) {
	return e.map(({ startCall: e, endCall: t }) => e === t ? `call ${e}` : `calls ${e}–${t}`).join(", ");
}
function Q(e) {
	return Xs.format(e);
}
var ec = new Intl.NumberFormat(void 0, {
	style: "currency",
	currency: "USD",
	currencyDisplay: "narrowSymbol",
	maximumSignificantDigits: 2
});
function tc(e) {
	return ec.format(e);
}
function nc(e) {
	return e == null ? "Unknown" : e > 0 && e < 1e-4 ? `<${Zs.format(1e-4)}` : Zs.format(e);
}
function rc(e) {
	return e == null ? "Unknown" : e > 0 && e < .01 ? `<${Qs.format(.01)}` : Qs.format(e);
}
function ic(e) {
	return e == null ? "Unknown" : `${(e * 100).toFixed(+(e < .1))}%`;
}
function ac(e) {
	return `${(e * 100).toFixed(1)}%`;
}
function oc(e, t) {
	let n = t === "calculatedTokens" ? "calculated tokens" : t === "estimatedTokens" ? "estimated tokens" : t === "serializedBytes" ? "serialized bytes" : t === "unavailable" ? "unknown weight" : t;
	return `${Ys.format(e)} ${n}`;
}
function sc(e) {
	return e === "calculatedTokens" ? "calculated tokens" : e === "estimatedTokens" ? "estimated tokens" : e === "unavailable" ? "token geometry unavailable" : e;
}
function cc(e) {
	return e === null ? "Unknown" : `${Ys.format(e)} token-turns`;
}
function lc(e, t) {
	return `${Xs.format(e)} / ${Xs.format(t)}`;
}
// src/lib/components/CopyButton.svelte
var uc = /* @__PURE__ */ W("<span class=\"copy-control svelte-1kw4msz\"><button type=\"button\" class=\"svelte-1kw4msz\">Copy</button> <span class=\"copy-status svelte-1kw4msz\" role=\"status\"> </span></span>"), dc = {
	hash: "svelte-1kw4msz",
	code: ".copy-control.svelte-1kw4msz {display:inline-flex;flex-wrap:wrap;align-items:center;gap:5px 8px;min-width:0;}button.svelte-1kw4msz {background:var(--surface);border:1px solid var(--separator);border-radius:var(--control-radius);color:var(--text);cursor:pointer;padding:3px 7px;font:inherit;font-size:var(--text-xs);}.copy-status.svelte-1kw4msz {color:var(--secondary);font-size:var(--text-xs);}"
};
function fc(e, t) {
	Xe(t, !0), Ja(e, dc);
	let n = /* @__PURE__ */ F("");
	async function r() {
		try {
			let e = typeof navigator > "u" ? void 0 : navigator.clipboard;
			if (!e?.writeText) {
				I(n, `Clipboard is unavailable. Select the ${t.label} text and copy it manually.`);
				return;
			}
			await e.writeText(t.value), I(n, `${t.label.charAt(0).toUpperCase()}${t.label.slice(1)} copied.`);
		} catch {
			I(n, `Could not copy ${t.label}. Select the text and copy it manually.`);
		}
	}
	var i = uc(), a = L(i), o = z(B(a, 2), !0);
	M(i), V(() => {
		Y(a, "aria-label", `Copy ${t.label}`), K(o, H(n));
	}), U("click", a, r), G(e, i), Ze();
}
ea(["click"]);
// node_modules/d3-hierarchy/dist/d3-hierarchy.mjs
function pc(e) {
	var t = 0, n = e.children, r = n && n.length;
	if (!r) t = 1;
	else for (; --r >= 0;) t += n[r].value;
	e.value = t;
}
function mc() {
	return this.eachAfter(pc);
}
function hc(e, t) {
	let n = -1;
	for (let r of this) e.call(t, r, ++n, this);
	return this;
}
function gc(e, t) {
	for (var n = this, r = [n], i, a, o = -1; n = r.pop();) if (e.call(t, n, ++o, this), i = n.children) for (a = i.length - 1; a >= 0; --a) r.push(i[a]);
	return this;
}
function _c(e, t) {
	for (var n = this, r = [n], i = [], a, o, s, c = -1; n = r.pop();) if (i.push(n), a = n.children) for (o = 0, s = a.length; o < s; ++o) r.push(a[o]);
	for (; n = i.pop();) e.call(t, n, ++c, this);
	return this;
}
function vc(e, t) {
	let n = -1;
	for (let r of this) if (e.call(t, r, ++n, this)) return r;
}
function yc(e) {
	return this.eachAfter(function(t) {
		for (var n = +e(t.data) || 0, r = t.children, i = r && r.length; --i >= 0;) n += r[i].value;
		t.value = n;
	});
}
function bc(e) {
	return this.eachBefore(function(t) {
		t.children && t.children.sort(e);
	});
}
function xc(e) {
	for (var t = this, n = Sc(t, e), r = [t]; t !== n;) t = t.parent, r.push(t);
	for (var i = r.length; e !== n;) r.splice(i, 0, e), e = e.parent;
	return r;
}
function Sc(e, t) {
	if (e === t) return e;
	var n = e.ancestors(), r = t.ancestors(), i = null;
	for (e = n.pop(), t = r.pop(); e === t;) i = e, e = n.pop(), t = r.pop();
	return i;
}
function Cc() {
	for (var e = this, t = [e]; e = e.parent;) t.push(e);
	return t;
}
function wc() {
	return Array.from(this);
}
function Tc() {
	var e = [];
	return this.eachBefore(function(t) {
		t.children || e.push(t);
	}), e;
}
function Ec() {
	var e = this, t = [];
	return e.each(function(n) {
		n !== e && t.push({
			source: n.parent,
			target: n
		});
	}), t;
}
function* Dc() {
	var e = this, t, n = [e], r, i, a;
	do
		for (t = n.reverse(), n = []; e = t.pop();) if (yield e, r = e.children) for (i = 0, a = r.length; i < a; ++i) n.push(r[i]);
	while (n.length);
}
function Oc(e, t) {
	e instanceof Map ? (e = [void 0, e], t === void 0 && (t = jc)) : t === void 0 && (t = Ac);
	for (var n = new Pc(e), r, i = [n], a, o, s, c; r = i.pop();) if ((o = t(r.data)) && (c = (o = Array.from(o)).length)) for (r.children = o, s = c - 1; s >= 0; --s) i.push(a = o[s] = new Pc(o[s])), a.parent = r, a.depth = r.depth + 1;
	return n.eachBefore(Nc);
}
function kc() {
	return Oc(this).eachBefore(Mc);
}
function Ac(e) {
	return e.children;
}
function jc(e) {
	return Array.isArray(e) ? e[1] : null;
}
function Mc(e) {
	e.data.value !== void 0 && (e.value = e.data.value), e.data = e.data.data;
}
function Nc(e) {
	var t = 0;
	do
		e.height = t;
	while ((e = e.parent) && e.height < ++t);
}
function Pc(e) {
	this.data = e, this.depth = this.height = 0, this.parent = null;
}
Pc.prototype = Oc.prototype = {
	constructor: Pc,
	count: mc,
	each: hc,
	eachAfter: _c,
	eachBefore: gc,
	find: vc,
	sum: yc,
	sort: bc,
	path: xc,
	ancestors: Cc,
	descendants: wc,
	leaves: Tc,
	links: Ec,
	copy: kc,
	[Symbol.iterator]: Dc
};
function Fc(e) {
	if (typeof e != "function") throw Error();
	return e;
}
function Ic() {
	return 0;
}
function Lc(e) {
	return function() {
		return e;
	};
}
function Rc(e) {
	e.x0 = Math.round(e.x0), e.y0 = Math.round(e.y0), e.x1 = Math.round(e.x1), e.y1 = Math.round(e.y1);
}
function zc(e, t, n, r, i) {
	for (var a = e.children, o, s = -1, c = a.length, l = e.value && (r - t) / e.value; ++s < c;) o = a[s], o.y0 = n, o.y1 = i, o.x0 = t, o.x1 = t += o.value * l;
}
Object.create(Pc.prototype);
function Bc(e, t, n, r, i) {
	for (var a = e.children, o, s = -1, c = a.length, l = e.value && (i - n) / e.value; ++s < c;) o = a[s], o.x0 = t, o.x1 = r, o.y0 = n, o.y1 = n += o.value * l;
}
var Vc = (1 + Math.sqrt(5)) / 2;
function Hc(e, t, n, r, i, a) {
	for (var o = [], s = t.children, c, l, u = 0, d = 0, f = s.length, p, m, h = t.value, g, _, v, y, b, x, S; u < f;) {
		p = i - n, m = a - r;
		do
			g = s[d++].value;
		while (!g && d < f);
		for (_ = v = g, x = Math.max(m / p, p / m) / (h * e), S = g * g * x, b = Math.max(v / S, S / _); d < f; ++d) {
			if (g += l = s[d].value, l < _ && (_ = l), l > v && (v = l), S = g * g * x, y = Math.max(v / S, S / _), y > b) {
				g -= l;
				break;
			}
			b = y;
		}
		o.push(c = {
			value: g,
			dice: p < m,
			children: s.slice(u, d)
		}), c.dice ? zc(c, n, r, i, h ? r += m * g / h : a) : Bc(c, n, r, h ? n += p * g / h : i, a), h -= g, u = d;
	}
	return o;
}
var Uc = (function e(t) {
	function n(e, n, r, i, a) {
		Hc(t, e, n, r, i, a);
	}
	return n.ratio = function(t) {
		return e((t = +t) > 1 ? t : 1);
	}, n;
})(Vc);
function Wc() {
	var e = Uc, t = !1, n = 1, r = 1, i = [0], a = Ic, o = Ic, s = Ic, c = Ic, l = Ic;
	function u(e) {
		return e.x0 = e.y0 = 0, e.x1 = n, e.y1 = r, e.eachBefore(d), i = [0], t && e.eachBefore(Rc), e;
	}
	function d(t) {
		var n = i[t.depth], r = t.x0 + n, u = t.y0 + n, d = t.x1 - n, f = t.y1 - n;
		d < r && (r = d = (r + d) / 2), f < u && (u = f = (u + f) / 2), t.x0 = r, t.y0 = u, t.x1 = d, t.y1 = f, t.children && (n = i[t.depth + 1] = a(t) / 2, r += l(t) - n, u += o(t) - n, d -= s(t) - n, f -= c(t) - n, d < r && (r = d = (r + d) / 2), f < u && (u = f = (u + f) / 2), e(t, r, u, d, f));
	}
	return u.round = function(e) {
		return arguments.length ? (t = !!e, u) : t;
	}, u.size = function(e) {
		return arguments.length ? (n = +e[0], r = +e[1], u) : [n, r];
	}, u.tile = function(t) {
		return arguments.length ? (e = Fc(t), u) : e;
	}, u.padding = function(e) {
		return arguments.length ? u.paddingInner(e).paddingOuter(e) : u.paddingInner();
	}, u.paddingInner = function(e) {
		return arguments.length ? (a = typeof e == "function" ? e : Lc(+e), u) : a;
	}, u.paddingOuter = function(e) {
		return arguments.length ? u.paddingTop(e).paddingRight(e).paddingBottom(e).paddingLeft(e) : u.paddingTop();
	}, u.paddingTop = function(e) {
		return arguments.length ? (o = typeof e == "function" ? e : Lc(+e), u) : o;
	}, u.paddingRight = function(e) {
		return arguments.length ? (s = typeof e == "function" ? e : Lc(+e), u) : s;
	}, u.paddingBottom = function(e) {
		return arguments.length ? (c = typeof e == "function" ? e : Lc(+e), u) : c;
	}, u.paddingLeft = function(e) {
		return arguments.length ? (l = typeof e == "function" ? e : Lc(+e), u) : l;
	}, u;
}
(function e(t) {
	function n(e, n, r, i, a) {
		if ((o = e._squarify) && o.ratio === t) for (var o, s, c, l, u = -1, d, f = o.length, p = e.value; ++u < f;) {
			for (s = o[u], c = s.children, l = s.value = 0, d = c.length; l < d; ++l) s.value += c[l].value;
			s.dice ? zc(s, n, r, i, p ? r += (a - r) * s.value / p : a) : Bc(s, n, r, p ? n += (i - n) * s.value / p : i, a), p -= s.value;
		}
		else e._squarify = o = Hc(t, e, n, r, i, a), o.ratio = t;
	}
	return n.ratio = function(t) {
		return e((t = +t) > 1 ? t : 1);
	}, n;
})(Vc);
var Gc = {
	system: ["System", "System"],
	toolDefinition: ["Tool definition", "Tool definitions"],
	userMessage: ["User message", "User messages"],
	assistantMessage: ["Assistant message", "Assistant messages"],
	toolResult: ["Tool result", "Tool results"],
	compactionSummary: ["Compaction summary", "Compaction summaries"],
	customMessage: ["Agent-added context", "Agent-added context"],
	branchSummary: ["Branch summary", "Branch summaries"],
	thinking: ["Thinking", "Thinking"],
	unrecordedContext: ["Unrecorded request context", "Unrecorded request context"],
	other: ["Other", "Other context"]
};
// src/lib/kind-labels.ts
function Kc(e) {
	return Gc[e][0];
}
function qc(e) {
	return Gc[e][1];
}
// src/lib/item-label.ts
var Jc = {
	system: "System context",
	toolDefinition: "Tool definition",
	userMessage: "User message",
	assistantMessage: "Assistant message",
	toolResult: "Tool result",
	compactionSummary: "Compaction summary",
	customMessage: Kc("customMessage"),
	branchSummary: "Branch summary",
	thinking: "Thinking",
	unrecordedContext: "Unrecorded request context",
	other: "Context item"
};
function Yc(e, t = "Unlabelled context item") {
	let n = e?.label;
	if (e?.kind === "customMessage" && n === "Custom context message") return Jc.customMessage;
	if (n && n.trim().length > 0) return n;
	let r = e?.preview?.text;
	if (r && r.trim().length > 0) return r;
	if (e) {
		let n = e.kind.trim();
		return (Jc[n] ?? n.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/^\w/, (e) => e.toUpperCase())) || t;
	}
	return t;
}
function Xc(e) {
	let t = e.trim().match(/^((?:Read|Write|Edit)(?: result)?|File)\s*[·:]\s*(.+)$/i);
	if (!t && !/^(?:[a-z]:[\\/]|[~.]?[\\/])/i.test(e)) return null;
	let n = t?.[1] ?? "", r = (t?.[2] ?? e).trim();
	if (!/[\\/]/.test(r) || /^[a-z][a-z\d+.-]*:\/\//i.test(r)) return null;
	let i = r.split(/[\\/]/).filter(Boolean);
	return i.length > 0 ? {
		prefix: n,
		segments: i
	} : null;
}
function Zc(e) {
	let t = Xc(e)?.segments ?? [], n = t[t.length - 1];
	return !n || !e.endsWith(n) ? null : {
		leading: e.slice(0, -n.length),
		filename: n
	};
}
function Qc(e) {
	let t = e.map((e) => {
		let t = Yc(e);
		return {
			id: e.id,
			fullLabel: t,
			source: Xc(t)
		};
	}), n = {
		pathCount: 0,
		children: /* @__PURE__ */ new Map()
	};
	for (let { source: e } of t) {
		if (!e) continue;
		let t = n;
		for (let n = e.segments.length - 1; n >= 0; --n) {
			let r = e.segments[n], i = t.children.get(r);
			i || (i = {
				pathCount: 0,
				children: /* @__PURE__ */ new Map()
			}, t.children.set(r, i)), i.pathCount += 1, t = i;
		}
	}
	return new Map(t.map(({ id: e, fullLabel: t, source: r }) => {
		if (!r) return [e, t];
		let i = n, a = r.segments.length;
		for (let e = r.segments.length - 1, t = 1; e >= 0; --e, t += 1) if (i = i.children.get(r.segments[e]), i.pathCount === 1) {
			a = t;
			break;
		}
		let o = r.segments.slice(-a).join("/");
		return [e, r.prefix ? `${r.prefix} · ${o}` : o];
	}));
}
// src/lib/diagnostics.ts
var $c = {
	providerUsageIncomplete: {
		title: "Provider usage is incomplete",
		impact: "Prompt reconciliation may be unavailable or partial."
	},
	unsupportedTokenizer: { title: "No supported tokenizer is available for this model" },
	heuristicTokenizer: { title: "Tokens were estimated from character counts" },
	estimatedProviderSerialization: {
		title: "Provider serialization was estimated",
		impact: "The framing and prompt totals can differ from those of the original request."
	},
	unsupportedImage: {
		title: "Image content is not fully counted",
		impact: "Text counts may omit image payload tokens."
	},
	unsupportedPayload: {
		title: "Some content could not be tokenized",
		impact: "The affected payload is unavailable or unsupported by the selected method."
	},
	unavailablePayload: {
		title: "Some content is unavailable",
		impact: "The affected payload is excluded from the token estimate."
	},
	knownFramingOverheadAvailable: {
		title: "Known request framing is included",
		impact: "Supported message and tool framing overhead contributes to the calculated total."
	},
	missingSystemPrompt: {
		title: "No system prompt was found in the session",
		impact: "The provider may add system instructions that are not represented here."
	},
	missingToolDefinitions: {
		title: "No tool definitions were found in the session",
		impact: "Provider-side tool schemas may add prompt tokens not represented here."
	},
	modelSwitchTransformation: {
		title: "Content was transformed for a model switch",
		impact: "The later request may serialize earlier content differently."
	},
	negativeResidual: {
		title: "Calculated context exceeds reported prompt usage",
		impact: "Differences in serialization or provider accounting may explain the negative residual."
	},
	inferredFromReportedUsage: {
		title: "Size inferred from reported usage",
		impact: "This is the call's reported input less its recorded items, so it covers request content the session does not record."
	},
	estimatedImageSize: {
		title: "Image tokens are estimated from the image size",
		impact: "The provider's documented sizing rule is applied to the image's width and height."
	},
	unrecordedToolDefinition: {
		title: "A tool definition is not recorded",
		impact: "The tool reference loads a definition into the request whose size is unknown; only the reference is counted."
	},
	thinkingNotReadByModel: {
		title: "Thinking from another model",
		impact: "The provider drops thinking it cannot read for this model, so it adds no tokens to this request."
	}
};
function el(e) {
	return $c[e] ?? null;
}
// src/lib/composition.ts
var tl = [
	"system",
	"toolDefinition",
	"userMessage",
	"assistantMessage",
	"toolResult",
	"compactionSummary",
	"customMessage",
	"branchSummary",
	"thinking",
	"unrecordedContext",
	"other"
], nl = (e, t) => ({
	width: e,
	height: t,
	rectangles: [],
	groups: []
});
function rl(e) {
	return typeof e == "number" && Number.isSafeInteger(e) && e >= 0 ? e : null;
}
function il(e) {
	return el(e) ?? {
		title: "Additional estimate limitation",
		impact: "Select this item to inspect additional diagnostics."
	};
}
function al(e, t) {
	return e < t ? -1 : +(e > t);
}
function ol(e, t) {
	return e.tokens === null ? t.tokens === null ? 0 : 1 : t.tokens === null ? -1 : t.tokens - e.tokens;
}
function sl(e) {
	return [...e].sort((e, t) => ol(e, t) || e.sourceOrder - t.sourceOrder || al(e.id, t.id));
}
function cl(e) {
	return tl.flatMap((t) => {
		let n = sl(e.filter((e) => e.kind === t));
		return n.length === 0 ? [] : [{
			kind: t,
			label: qc(t),
			items: n
		}];
	});
}
function ll(e, t) {
	return e === null || e > t ? null : t - e;
}
function ul({ item: e, sourceOrder: t, tokens: n, ageAtCall: r, estimateMethods: i, estimateCoverage: a, explanations: o, knownContributionCount: s, missingContributionCount: c, partialEstimateContributionCount: l, unavailableCoverageContributionCount: u, scopePresenceCount: d, overflowed: f }) {
	return {
		id: e.id,
		kind: e.kind,
		kindLabel: Kc(e.kind),
		label: Yc(e),
		sourceOrder: t,
		tokens: n,
		share: null,
		estimateMethod: i.length === 1 ? i[0] : null,
		estimateMethods: i,
		estimateCoverage: a,
		explanations: o,
		ageAtCall: r,
		knownContributionCount: s,
		missingContributionCount: c,
		partialEstimateContributionCount: l,
		unavailableCoverageContributionCount: u,
		scopePresenceCount: d,
		overflowed: f
	};
}
function dl(e, t) {
	if (!(t === null || t <= 0)) for (let n of e) n.tokens !== null && (n.share = n.tokens / t);
}
function fl(e) {
	let t = cl(e.items), n = e.items.filter((e) => e.tokens !== null).length, r = e.items.length - n, i = e.items.reduce((e, t) => e + t.missingContributionCount, 0), a = e.items.reduce((e, t) => e + t.partialEstimateContributionCount, 0), o = e.items.reduce((e, t) => e + t.unavailableCoverageContributionCount, 0), s = e.totalOverflow || e.numericItemCallCount === 0 ? null : e.measuredTokenTotal, c = s !== null && s > 0, l = n > 0 && s === 0;
	return dl(e.items, s), {
		...e,
		measuredTokenTotal: s,
		groups: t,
		measuredItemCount: n,
		unmeasuredItemCount: r,
		missingItemCallCount: i,
		partialItemCallCount: a,
		unavailableCoverageItemCallCount: o,
		hasPositiveWeights: c,
		allMeasuredZero: l
	};
}
function pl(e, t) {
	let n = e.callByIndex.get(t);
	if (!n) return null;
	let r = e.analysis.modelCalls, i = r.findIndex((e) => e.index === t), a = new Map(r.map((e, t) => [e.index, t])), o = /* @__PURE__ */ new Set(), s = 0, c = !1, l = 0, u = [];
	return n.contextItemIds.forEach((t, r) => {
		if (o.has(t)) return;
		o.add(t);
		let d = e.itemById.get(t);
		if (!d) return;
		let f = n.tokenizationProfileId ? e.itemEstimateByProfile.get(t)?.get(n.tokenizationProfileId) ?? null : null, p = rl(f?.tokens), m = p === null ? 0 : 1, h = +(p === null), g = +(f?.coverage === "partial"), _ = +(f?.coverage === "unavailable");
		p !== null && (l += 1, s > 2 ** 53 - 1 - p ? c = !0 : s += p);
		let v = a.get(d.firstModelCall) ?? null, y = f ? [f.method] : [], b = p === null ? "unavailable" : f?.coverage ?? "unavailable";
		u.push(ul({
			item: d,
			sourceOrder: r,
			tokens: p,
			ageAtCall: ll(v, i),
			estimateMethods: y,
			estimateCoverage: b,
			explanations: (f?.noteCodes ?? []).map(il),
			knownContributionCount: m,
			missingContributionCount: h,
			partialEstimateContributionCount: g,
			unavailableCoverageContributionCount: _,
			scopePresenceCount: 1,
			overflowed: !1
		}));
	}), {
		...fl({
			callIndex: t,
			profileId: n.tokenizationProfileId,
			profileIds: n.tokenizationProfileId ? [n.tokenizationProfileId] : [],
			scope: "atCall",
			scopeStartCallIndex: n.index,
			scopeEndCallIndex: n.index,
			scopeCallCount: 1,
			items: u,
			measuredTokenTotal: s,
			numericItemCallCount: l,
			totalItemCallCount: u.length,
			totalOverflow: c
		}),
		scope: "atCall",
		callIndex: t
	};
}
function ml(e, t = null) {
	let n = e.analysis.modelCalls;
	if (t !== null && !e.callByIndex.has(t)) return null;
	let r = t === null ? n.length - 1 : n.findIndex((e) => e.index === t);
	if (t !== null && r < 0) return null;
	let i = r < 0 ? [] : n.slice(0, r + 1), a = new Map(e.analysis.contextItems.map((e, t) => [e.id, t])), o = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Set(), c = 0, l = !1, u = 0, d = 0;
	for (let t = 0; t < i.length; t += 1) {
		let n = i[t];
		n.tokenizationProfileId && s.add(n.tokenizationProfileId);
		let r = /* @__PURE__ */ new Set();
		for (let i of n.contextItemIds) {
			if (r.has(i)) continue;
			r.add(i);
			let s = e.itemById.get(i);
			if (!s) continue;
			d += 1;
			let f = o.get(i);
			f || (f = {
				item: s,
				sourceOrder: a.get(i) ?? 2 ** 53 - 1,
				totalTokens: 0,
				overflowed: !1,
				knownContributionCount: 0,
				missingContributionCount: 0,
				partialEstimateContributionCount: 0,
				unavailableCoverageContributionCount: 0,
				scopePresenceCount: 0,
				firstPresencePosition: t,
				methods: /* @__PURE__ */ new Set(),
				explanationCodes: /* @__PURE__ */ new Set()
			}, o.set(i, f)), f.scopePresenceCount += 1;
			let p = n.tokenizationProfileId ? e.itemEstimateByProfile.get(i)?.get(n.tokenizationProfileId) ?? null : null;
			if (p) {
				f.methods.add(p.method);
				for (let e of p.noteCodes) f.explanationCodes.add(e);
			}
			let m = rl(p?.tokens);
			p?.coverage === "partial" && (f.partialEstimateContributionCount += 1), p?.coverage === "unavailable" && (f.unavailableCoverageContributionCount += 1), m === null || !p ? f.missingContributionCount += 1 : (u += 1, f.knownContributionCount += 1, f.totalTokens > 2 ** 53 - 1 - m ? f.overflowed = !0 : f.overflowed || (f.totalTokens += m), c > 2 ** 53 - 1 - m ? l = !0 : l || (c += m));
		}
	}
	let f = [...o.values()].sort((e, t) => e.sourceOrder - t.sourceOrder || al(e.item.id, t.item.id)).map((e) => {
		let t = e.overflowed, n = e.knownContributionCount === 0 || t ? null : e.totalTokens, i = e.knownContributionCount === 0 ? "unavailable" : e.missingContributionCount > 0 || e.partialEstimateContributionCount > 0 || e.unavailableCoverageContributionCount > 0 ? "partial" : "complete";
		return ul({
			item: e.item,
			sourceOrder: e.sourceOrder,
			tokens: n,
			ageAtCall: ll(e.firstPresencePosition, r),
			estimateMethods: [...e.methods].sort(),
			estimateCoverage: i,
			explanations: [...e.explanationCodes].sort().map(il),
			knownContributionCount: e.knownContributionCount,
			missingContributionCount: e.missingContributionCount,
			partialEstimateContributionCount: e.partialEstimateContributionCount,
			unavailableCoverageContributionCount: e.unavailableCoverageContributionCount,
			scopePresenceCount: e.scopePresenceCount,
			overflowed: t
		});
	}), p = [...s].sort();
	return {
		...fl({
			callIndex: t,
			profileId: p.length === 1 ? p[0] : null,
			profileIds: p,
			scope: "cumulative",
			scopeStartCallIndex: i[0]?.index ?? null,
			scopeEndCallIndex: i[i.length - 1]?.index ?? null,
			scopeCallCount: i.length,
			items: f,
			measuredTokenTotal: c,
			numericItemCallCount: u,
			totalItemCallCount: d,
			totalOverflow: l
		}),
		scope: "cumulative"
	};
}
function hl() {
	let e = null, t = /* @__PURE__ */ new Map();
	return {
		get retainedEntryCount() {
			return t.size;
		},
		get(n, r, i) {
			e !== n && (t.clear(), e = n);
			let a = t.get(r);
			if (a?.endpoint === i) return a.projection;
			let o = r === "atCall" ? i === null ? null : pl(n, i) : ml(n, i);
			return t.set(r, {
				endpoint: i,
				projection: o
			}), o;
		}
	};
}
function gl(e, t, n = 10) {
	let r = t - 12, i = Math.floor(r / (n * .62));
	if (i < 4) return "";
	if (e.length <= i) return e;
	let a = e.match(/(?:[A-Za-z]:)?(?:[/\\][^/\\\s]+)+$/)?.[0];
	if (a) {
		let t = a.split(/[\\/]/).filter(Boolean), n = t[t.length - 1] ?? a, r = e.slice(0, e.length - a.length), o = `${r}…/${n}`;
		if (o.length <= i) return o;
		if (n.length >= i - 1) return `…${n.slice(-(i - 1))}`;
		let s = i - n.length - 2;
		return `${r.slice(0, Math.max(0, s))}…/${n}`;
	}
	let o = Math.ceil((i - 1) / 2), s = Math.floor((i - 1) / 2);
	return `${e.slice(0, o)}…${s > 0 ? e.slice(-s) : ""}`;
}
function _l(e, t, n) {
	if (!Number.isFinite(t) || !Number.isFinite(n) || t <= 0 || n <= 0 || !e.hasPositiveWeights || e.totalOverflow) return nl(Number.isFinite(t) && t > 0 ? t : 0, Number.isFinite(n) && n > 0 ? n : 0);
	let r = Oc({
		label: "Composition",
		children: e.groups.map((e) => ({
			label: e.label,
			kind: e.kind,
			children: e.items.filter((e) => e.tokens !== null).map((e) => ({
				label: e.label,
				kind: e.kind,
				item: e
			}))
		})).filter((e) => (e.children?.length ?? 0) > 0)
	}).sum((e) => e.item?.tokens ?? 0), i = Wc().size([t, n]).tile(Uc).paddingInner(2).paddingTop((e) => e.depth === 1 ? 15 : 0).round(!1)(r), a = new Map(sl(e.items).map((e, t) => [e.id, t])), o = [], s = [];
	return i.each((e) => {
		let t = e.x1 - e.x0, n = e.y1 - e.y0;
		e.depth === 1 && e.data.kind && t > 0 && n > 0 && s.push({
			kind: e.data.kind,
			label: e.data.label,
			x: e.x0,
			y: e.y0,
			width: t,
			height: n,
			labelText: t >= 58 && n >= 17 ? gl(e.data.label, t, 9) : ""
		});
		let r = e.data.item;
		if (!r || t <= 0 || n <= 0 || (r.tokens ?? 0) <= 0) return;
		let i = a.get(r.id);
		if (i === void 0) return;
		let c = t >= 68 && n >= 38;
		o.push({
			item: r,
			x: e.x0,
			y: e.y0,
			width: t,
			height: n,
			labelFits: c,
			labelText: c ? gl(r.label, t, 10) : "",
			optionIndex: i
		});
	}), {
		width: t,
		height: n,
		rectangles: o,
		groups: s
	};
}
// src/lib/components/CallComposition.svelte
var vl = /* @__PURE__ */ W("<div class=\"presentation-controls svelte-8fl9lq\" role=\"group\" aria-label=\"Composition presentation\"><button type=\"button\" class=\"svelte-8fl9lq\">Treemap</button> <button type=\"button\" class=\"svelte-8fl9lq\">List</button></div>"), yl = /* @__PURE__ */ W("<div class=\"composition-controls svelte-8fl9lq\"><div class=\"scope-controls svelte-8fl9lq\" role=\"group\" aria-label=\"Composition scope\"><button type=\"button\" class=\"svelte-8fl9lq\">At call</button> <button type=\"button\" class=\"svelte-8fl9lq\">Cumulative</button></div> <!></div>"), bl = /* @__PURE__ */ W("<div class=\"empty-state svelte-8fl9lq\"><h3 class=\"svelte-8fl9lq\">No model-call usage</h3> <p class=\"svelte-8fl9lq\">This session has no model calls. Terminal items remain available in Context lifespans.</p></div>"), xl = /* @__PURE__ */ W("<div class=\"empty-state svelte-8fl9lq\"><p class=\"svelte-8fl9lq\">Pin a call to inspect its item estimates.</p> <button type=\"button\">Inspect latest call</button></div>"), Sl = /* @__PURE__ */ W("<div class=\"empty-state svelte-8fl9lq\"><p class=\"svelte-8fl9lq\">Preparing composition…</p></div>"), Cl = /* @__PURE__ */ W("<p class=\"endpoint-status svelte-8fl9lq\" role=\"status\"> </p>"), wl = /* @__PURE__ */ W("<button type=\"button\">Whole session</button>"), Tl = /* @__PURE__ */ W("<div class=\"endpoint-actions svelte-8fl9lq\"><div class=\"call-stepper svelte-8fl9lq\" role=\"group\" aria-label=\"Inspect adjacent calls\"><button type=\"button\" aria-label=\"Inspect previous call\">Previous call</button> <button type=\"button\" aria-label=\"Inspect next call\">Next call</button></div> <!></div>"), El = /* @__PURE__ */ W("<p class=\"coverage-headline svelte-8fl9lq\"> </p>"), Dl = /* @__PURE__ */ W("<span> </span>"), Ol = /* @__PURE__ */ W("<li> <code class=\"svelte-8fl9lq\"> </code> <!></li>"), kl = /* @__PURE__ */ W("<ul class=\"svelte-8fl9lq\"></ul>"), Al = /* @__PURE__ */ W("<p class=\"svelte-8fl9lq\"><code class=\"svelte-8fl9lq\"> </code> <!></p>"), jl = /* @__PURE__ */ W("<p class=\"coverage-status svelte-8fl9lq\" role=\"status\"> </p>"), Ml = /* @__PURE__ */ W("<p class=\"coverage-status svelte-8fl9lq\">All numeric item estimates are zero; no equal-area rectangles are substituted.</p>"), Nl = /* @__PURE__ */ W("<p class=\"coverage-status svelte-8fl9lq\">No numeric item estimates are available in this scope; showing the complete List.</p>"), Pl = /* @__PURE__ */ W("<p class=\"omission-note svelte-8fl9lq\" role=\"status\"> <button type=\"button\" class=\"svelte-8fl9lq\">View all in List</button></p>"), Fl = /* @__PURE__ */ da("<clipPath><rect></rect></clipPath>"), Il = /* @__PURE__ */ da("<text class=\"svelte-8fl9lq\"> </text>"), Ll = /* @__PURE__ */ da("<g class=\"kind-group svelte-8fl9lq\"><title> </title><rect class=\"svelte-8fl9lq\"></rect><rect class=\"header-hover svelte-8fl9lq\"></rect><!></g>"), Rl = /* @__PURE__ */ da("<text class=\"tile-value svelte-8fl9lq\"> </text>"), zl = /* @__PURE__ */ da("<g aria-hidden=\"true\"><text class=\"svelte-8fl9lq\"> </text><!></g>"), Bl = /* @__PURE__ */ da("<g role=\"option\" tabindex=\"-1\"><title> </title><rect fill-opacity=\"1\"></rect><!></g>"), Vl = /* @__PURE__ */ W("<!> <div class=\"treemap-frame svelte-8fl9lq\"><svg class=\"composition-treemap svelte-8fl9lq\" role=\"listbox\" tabindex=\"0\"><defs><!><!></defs><!><!></svg></div>", 1), Hl = /* @__PURE__ */ W("<small class=\"svelte-8fl9lq\"> </small>"), Ul = /* @__PURE__ */ W("<small class=\"svelte-8fl9lq\"> <!></small>"), Wl = /* @__PURE__ */ W("<div role=\"option\" tabindex=\"-1\"><span class=\"kind-mark svelte-8fl9lq\" aria-hidden=\"true\"></span> <span class=\"row-label svelte-8fl9lq\"><b class=\"svelte-8fl9lq\"> </b> <small class=\"svelte-8fl9lq\"> </small> <!> <!> <!></span> <span class=\"row-measures svelte-8fl9lq\"><b class=\"svelte-8fl9lq\"> </b> <small class=\"svelte-8fl9lq\"> </small> <small class=\"svelte-8fl9lq\"> </small></span></div>"), Gl = /* @__PURE__ */ W("<div class=\"composition-list svelte-8fl9lq\" role=\"listbox\" tabindex=\"0\"></div>"), Kl = /* @__PURE__ */ W("<span class=\"svelte-8fl9lq\"> </span> <!>", 1), ql = /* @__PURE__ */ W("<span class=\"svelte-8fl9lq\"> </span>"), Jl = /* @__PURE__ */ W("<button type=\"button\" class=\"svelte-8fl9lq\">Reveal in River</button>"), Yl = /* @__PURE__ */ W("<section class=\"selected-composition-item svelte-8fl9lq\" aria-label=\"Selected item in Composition\"><div class=\"selected-summary-copy svelte-8fl9lq\"><strong class=\"svelte-8fl9lq\"> </strong> <!></div> <div class=\"selected-item-actions svelte-8fl9lq\"><button type=\"button\" class=\"svelte-8fl9lq\">View details</button> <button type=\"button\" class=\"svelte-8fl9lq\">Find in lifespans</button> <!></div></section>"), Xl = /* @__PURE__ */ W("<details class=\"reconciliation svelte-8fl9lq\"><summary class=\"svelte-8fl9lq\">Compare with provider usage</summary> <p class=\"svelte-8fl9lq\">Comparison is informational; it does not validate request overhead or change composition\n          areas.</p> <dl class=\"svelte-8fl9lq\"><div><dt class=\"svelte-8fl9lq\">Provider prompt</dt> <dd class=\"svelte-8fl9lq\"> </dd></div> <div><dt class=\"svelte-8fl9lq\">Calculated visible context</dt> <dd class=\"svelte-8fl9lq\"> </dd></div> <div><dt class=\"svelte-8fl9lq\">Known request framing</dt> <dd class=\"svelte-8fl9lq\"> </dd></div> <div><dt class=\"svelte-8fl9lq\">Difference</dt> <dd class=\"svelte-8fl9lq\"> </dd></div></dl></details>"), Zl = /* @__PURE__ */ W("<!> <header class=\"composition-header svelte-8fl9lq\"><div class=\"scope-title svelte-8fl9lq\"><h3 class=\"svelte-8fl9lq\"> </h3> <p class=\"svelte-8fl9lq\"> </p></div> <!></header> <!> <div class=\"composition-totals svelte-8fl9lq\" aria-label=\"Composition totals and coverage\"><strong class=\"svelte-8fl9lq\"> <!></strong> <span> <!></span> <!></div> <details class=\"coverage-details svelte-8fl9lq\"><summary class=\"svelte-8fl9lq\">Diagnostics</summary> <p class=\"svelte-8fl9lq\"> </p> <!> <p class=\"svelte-8fl9lq\"> </p></details> <!> <!> <details class=\"composition-help svelte-8fl9lq\"><summary class=\"svelte-8fl9lq\">Composition help</summary> <div class=\"help-content svelte-8fl9lq\"><p class=\"svelte-8fl9lq\"><!></p> <p class=\"svelte-8fl9lq\">Areas are approximate because kind-group gutters reduce their space. Zero and unavailable\n          values are never enlarged. Item colors are stable identity cues shared with River, not\n          cache or cost states; labels, group boundaries, and selection also carry meaning.</p> <p class=\"svelte-8fl9lq\">Select a tile or use List to inspect an item; use River zoom/select to investigate its\n          call placement, and search or filter lifespans to compare persistence.</p></div></details> <!> <!> <!>", 1), Ql = /* @__PURE__ */ W("<section class=\"composition svelte-8fl9lq\" aria-label=\"Context composition\"><!> <!></section>"), $l = {
	hash: "svelte-8fl9lq",
	code: ".composition.svelte-8fl9lq {min-width:0;container:composition / inline-size;}.composition-controls.svelte-8fl9lq,\n  .scope-controls.svelte-8fl9lq,\n  .presentation-controls.svelte-8fl9lq,\n  .composition-header.svelte-8fl9lq,\n  .endpoint-actions.svelte-8fl9lq,\n  .call-stepper.svelte-8fl9lq {display:flex;flex-wrap:wrap;align-items:center;gap:8px;}.composition-controls.svelte-8fl9lq {justify-content:space-between;gap:8px 16px;margin-bottom:10px;}.scope-controls.svelte-8fl9lq button[aria-pressed='true']:where(.svelte-8fl9lq),\n  .presentation-controls.svelte-8fl9lq button[aria-pressed='true']:where(.svelte-8fl9lq) {border-color:var(--accent);background:var(--action);color:var(--active-text);}.composition-header.svelte-8fl9lq {justify-content:space-between;margin:8px 0;}.endpoint-status.svelte-8fl9lq {margin:6px 0;color:var(--warning);font-size:var(--text-sm);}.scope-title.svelte-8fl9lq {min-width:0;}h3.svelte-8fl9lq {margin:0;color:var(--text-strong);font-size:var(--text-lg);}.composition-header.svelte-8fl9lq p:where(.svelte-8fl9lq),\n  .empty-state.svelte-8fl9lq p:where(.svelte-8fl9lq) {margin:3px 0 0;color:var(--secondary);font-size:var(--text-sm);overflow-wrap:anywhere;}.endpoint-actions.svelte-8fl9lq {justify-content:flex-end;}.composition-totals.svelte-8fl9lq {display:flex;flex-wrap:wrap;gap:5px 14px;color:var(--text);font-size:var(--text-sm);font-variant-numeric:tabular-nums;}.composition-totals.svelte-8fl9lq strong:where(.svelte-8fl9lq) {color:var(--text-strong);}.coverage-headline.svelte-8fl9lq,\n  .coverage-status.svelte-8fl9lq,\n  .omission-note.svelte-8fl9lq {margin:6px 0;color:var(--warning);font-size:var(--text-sm);}.coverage-headline.svelte-8fl9lq {color:var(--text-strong);font-weight:650;}.coverage-details.svelte-8fl9lq {margin:6px 0;color:var(--secondary);font-size:var(--text-sm);}.coverage-details.svelte-8fl9lq p:where(.svelte-8fl9lq) {max-width:75ch;margin:5px 0;}.omission-note.svelte-8fl9lq button:where(.svelte-8fl9lq) {margin-left:7px;padding:3px 7px;font-size:var(--text-xs);}.composition-help.svelte-8fl9lq,\n  .reconciliation.svelte-8fl9lq {margin:8px 0;color:var(--secondary);font-size:var(--text-sm);}summary.svelte-8fl9lq {width:fit-content;color:var(--text);cursor:pointer;}.help-content.svelte-8fl9lq {max-width:75ch;padding:4px 0 0 12px;}.help-content.svelte-8fl9lq p:where(.svelte-8fl9lq),\n  .reconciliation.svelte-8fl9lq p:where(.svelte-8fl9lq),\n  .coverage-details.svelte-8fl9lq ul:where(.svelte-8fl9lq) {display:grid;gap:5px;padding-left:20px;overflow-wrap:anywhere;}.coverage-details.svelte-8fl9lq code:where(.svelte-8fl9lq) {overflow-wrap:anywhere;}.reconciliation.svelte-8fl9lq dl:where(.svelte-8fl9lq) {display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:6px 12px;margin:7px 0 0;}dt.svelte-8fl9lq {color:var(--muted);font-size:10px;}dd.svelte-8fl9lq {margin:2px 0 0;color:var(--text);font-size:var(--text-sm);font-variant-numeric:tabular-nums;overflow-wrap:anywhere;}.treemap-frame.svelte-8fl9lq {width:100%;overflow:auto;border:1px solid var(--separator);border-radius:var(--radius);background:var(--plot);}.composition-treemap.svelte-8fl9lq {display:block;max-width:100%;background:var(--plot);}.kind-group.svelte-8fl9lq rect:where(.svelte-8fl9lq) {fill:none;stroke:var(--text);stroke-opacity:0.52;stroke-width:1;pointer-events:none;}.kind-group.svelte-8fl9lq .header-hover:where(.svelte-8fl9lq) {stroke:none;pointer-events:all;}.kind-group.svelte-8fl9lq text:where(.svelte-8fl9lq) {fill:var(--text-strong);font-size:9px;font-weight:600;pointer-events:none;}.composition-treemap.svelte-8fl9lq g[role='option']:where(.svelte-8fl9lq) {cursor:pointer;}.composition-treemap.svelte-8fl9lq g[role='option']:where(.svelte-8fl9lq) rect:where(.svelte-8fl9lq) {stroke:var(--plot);stroke-width:1;}.composition-treemap.svelte-8fl9lq:focus g[role='option'].active:where(.svelte-8fl9lq) rect:where(.svelte-8fl9lq) {stroke:var(--accent);stroke-width:2;}.composition-treemap.svelte-8fl9lq g[role='option'].selected:where(.svelte-8fl9lq) rect:where(.svelte-8fl9lq) {stroke:var(--selection);stroke-width:2;}.composition-treemap.svelte-8fl9lq g[role='option']:where(.svelte-8fl9lq) rect.partial:where(.svelte-8fl9lq) {stroke:var(--warning);stroke-dasharray:3 2;}.composition-treemap.svelte-8fl9lq g[role='option']:where(.svelte-8fl9lq) text:where(.svelte-8fl9lq) {fill:var(--text);font-size:10px;pointer-events:none;}.composition-treemap.svelte-8fl9lq g[role='option']:where(.svelte-8fl9lq) text.tile-value:where(.svelte-8fl9lq) {fill:var(--text);font-size:9px;}.composition-list.svelte-8fl9lq {display:grid;gap:3px;max-height:390px;overflow:auto;padding:3px;border:1px solid var(--separator);border-radius:var(--radius);background:var(--plot);overscroll-behavior:contain;}.composition-row.svelte-8fl9lq {display:grid;grid-template-columns:10px minmax(0, 1fr) minmax(130px, 0.55fr);align-items:center;gap:8px;min-width:0;padding:7px;border:1px solid transparent;border-radius:var(--control-radius);cursor:pointer;}.composition-list.svelte-8fl9lq:focus .composition-row.active:where(.svelte-8fl9lq) {border-color:var(--accent);background:var(--surface-raised);}.composition-row.selected.svelte-8fl9lq {border-color:var(--selection);background:var(--action);}.composition-row.unavailable.svelte-8fl9lq {color:var(--secondary);}.kind-mark.svelte-8fl9lq {width:9px;height:9px;border-radius:var(--radius-small);}.row-label.svelte-8fl9lq,\n  .row-measures.svelte-8fl9lq {display:grid;min-width:0;gap:2px;}.row-label.svelte-8fl9lq b:where(.svelte-8fl9lq) {overflow-wrap:anywhere;color:var(--text-strong);font-size:var(--text-sm);}.row-label.svelte-8fl9lq small:where(.svelte-8fl9lq),\n  .row-measures.svelte-8fl9lq small:where(.svelte-8fl9lq) {color:var(--secondary);font-size:10px;overflow-wrap:anywhere;}.row-measures.svelte-8fl9lq {text-align:right;font-variant-numeric:tabular-nums;}.row-measures.svelte-8fl9lq b:where(.svelte-8fl9lq) {color:var(--text-strong);font-size:var(--text-sm);}.selected-composition-item.svelte-8fl9lq {display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 14px;min-height:46px;margin-top:9px;padding:var(--control-padding);border:1px solid var(--separator);border-radius:var(--control-radius);background:var(--plot);}.selected-summary-copy.svelte-8fl9lq {display:grid;min-width:0;gap:2px;}.selected-summary-copy.svelte-8fl9lq strong:where(.svelte-8fl9lq),\n  .selected-summary-copy.svelte-8fl9lq span:where(.svelte-8fl9lq),\n  .selected-summary-copy.svelte-8fl9lq small:where(.svelte-8fl9lq) {overflow-wrap:anywhere;}.selected-summary-copy.svelte-8fl9lq strong:where(.svelte-8fl9lq) {color:var(--text-strong);font-size:var(--text-sm);}.selected-summary-copy.svelte-8fl9lq span:where(.svelte-8fl9lq),\n  .selected-summary-copy.svelte-8fl9lq small:where(.svelte-8fl9lq) {color:var(--secondary);font-size:var(--text-xs);}.selected-item-actions.svelte-8fl9lq {display:flex;flex-wrap:wrap;gap:6px;}.selected-item-actions.svelte-8fl9lq button:where(.svelte-8fl9lq) {padding:5px 7px;font-size:var(--text-xs);}.empty-state.svelte-8fl9lq {padding:12px;border:1px solid var(--separator);border-radius:var(--radius);background:var(--plot);}\n  @container composition (max-width: 590px) {.composition-header.svelte-8fl9lq {align-items:flex-start;}\n  }\n  @container composition (max-width: 390px) {.composition-row.svelte-8fl9lq {grid-template-columns:10px minmax(0, 1fr);}.row-measures.svelte-8fl9lq {grid-column:2;text-align:left;}\n  }"
};
function eu(e, t) {
	Xe(t, !0), Ja(e, $l);
	let n = () => Bo(o, "$threadLabels", i), r = () => Bo(Js, "$activePalette", i), [i, a] = Vo(), { labels: o } = Ko(), s = X(t, "pinnedCallIndex", 3, null), c = X(t, "selectedItemId", 3, null), l = X(t, "isVisible", 3, !1), u = X(t, "scope", 7, "cumulative"), d = X(t, "endpointNotice", 3, ""), f = X(t, "onScopeChange", 3, null), p = X(t, "onUnpinCall", 3, () => {}), m = X(t, "onRevealInRiver", 3, () => {}), h = X(t, "onViewDetails", 3, () => {}), g = X(t, "onFindInLifespans", 3, () => {}), _ = X(t, "compact", 3, !1), v = /* @__PURE__ */ F(void 0), y = /* @__PURE__ */ F(null), b = /* @__PURE__ */ F(null), x = /* @__PURE__ */ F(800), S = /* @__PURE__ */ F(null), ee = /* @__PURE__ */ P(() => H(S) ?? (_() ? "list" : "treemap")), C = /* @__PURE__ */ F(null), w = hl(), T = /* @__PURE__ */ P(() => t.indexed.analysis.modelCalls), E = /* @__PURE__ */ P(() => s() === null ? -1 : H(T).findIndex((e) => e.index === s())), D = /* @__PURE__ */ P(() => H(E) < 0 ? null : H(T)[H(E)]), te = /* @__PURE__ */ P(() => H(E) > 0 ? H(T)[H(E) - 1] : null), O = /* @__PURE__ */ P(() => H(E) >= 0 && H(E) < H(T).length - 1 ? H(T)[H(E) + 1] : null), k = /* @__PURE__ */ P(() => l() ? w.get(t.indexed, u(), s()) : null), ne = /* @__PURE__ */ P(() => H(k) ? sl(H(k).items) : []), A = /* @__PURE__ */ P(() => H(k) !== null && H(k).hasPositiveWeights && !H(k).totalOverflow), re = /* @__PURE__ */ P(() => H(k) && H(A) ? _l(H(k), H(x), 360) : {
		width: H(x),
		height: 360,
		rectangles: [],
		groups: []
	}), ie = /* @__PURE__ */ P(() => new Set(H(re).rectangles.map(({ item: e }) => e.id))), ae = /* @__PURE__ */ P(() => H(A) && H(re).rectangles.length > 0), oe = /* @__PURE__ */ P(() => H(ae) ? H(ee) : "list"), se = /* @__PURE__ */ P(() => H(oe) === "treemap" ? H(ne).filter((e) => H(ie).has(e.id)) : H(ne));
	sr(() => {
		H(se).length > 0 && !H(se).some((e) => e.id === H(C)) && I(C, H(se)[0].id, !0);
	});
	let ce = /* @__PURE__ */ P(() => H(se).findIndex((e) => e.id === H(C))), le = /* @__PURE__ */ P(() => H(ne).findIndex((e) => e.id === H(C))), ue = /* @__PURE__ */ P(() => H(le) < 0 ? void 0 : ke(H(le))), de = /* @__PURE__ */ P(() => c() ? t.indexed.itemById.get(c()) ?? null : null), fe = /* @__PURE__ */ P(() => H(k)?.items.find((e) => e.id === c()) ?? null), pe = /* @__PURE__ */ P(() => H(de) !== null && H(de).presence.length > 0), me = /* @__PURE__ */ P(() => (H(k)?.profileIds ?? []).map((e) => {
		let n = t.indexed.analysis.tokenAnalysis.profiles.find((t) => t.id === e);
		return {
			id: e,
			description: n ? `${n.provider} / ${n.model} · ${je(n.method)}` : "Tokenization profile unavailable"
		};
	})), he = /* @__PURE__ */ P(() => H(me).length === 0 ? "Token estimate method unavailable" : H(me).length === 1 ? H(me)[0].description : `Mixed profiles across ${Z(H(me).length)} call profiles`), j = /* @__PURE__ */ P(() => u() === "atCall" ? H(D) ? `Context composition · Call ${H(D).index}` : "Context composition · No call selected" : H(k)?.scopeEndCallIndex === null || H(k)?.scopeEndCallIndex === void 0 || s() === null ? "Cumulative context usage · Whole session" : `Cumulative context usage · Calls ${H(k).scopeStartCallIndex}–${H(k).scopeEndCallIndex}`), ge = /* @__PURE__ */ P(() => u() === "atCall" ? `${Z(H(k)?.items.length ?? 0)} ${H(k)?.items.length === 1 ? "item" : "items"} present` : `${Z(H(k)?.scopeCallCount ?? 0)} model calls included`), _e = /* @__PURE__ */ P(() => u() === "atCall" ? "Estimated tokens" : "Estimated token-turns"), ve = /* @__PURE__ */ P(() => u() === "atCall" ? "estimated item tokens" : "estimated token-turns"), ye = /* @__PURE__ */ P(() => (H(k)?.missingItemCallCount ?? 0) > 0 || (H(k)?.partialItemCallCount ?? 0) > 0 || (H(k)?.unavailableCoverageItemCallCount ?? 0) > 0), xe = /* @__PURE__ */ P(() => H(k)?.numericItemCallCount ?? 0), Se = /* @__PURE__ */ P(() => H(k)?.totalItemCallCount ?? 0), Ce = /* @__PURE__ */ P(() => H(k)?.items.filter((e) => e.tokens === 0).length ?? 0), we = /* @__PURE__ */ P(() => H(k)?.items.filter((e) => e.tokens === null && !e.overflowed).length ?? 0), Te = /* @__PURE__ */ P(() => H(k)?.items.filter((e) => e.overflowed).length ?? 0), Ee = /* @__PURE__ */ P(() => H(k)?.items.filter((e) => (e.tokens ?? 0) > 0).length ?? 0), De = /* @__PURE__ */ P(() => H(re).rectangles.length), Oe = /* @__PURE__ */ P(() => Math.max(0, H(Ee) - H(De)));
	function ke(e) {
		return `composition-option-${u()}-${s() ?? "whole"}-${e}`;
	}
	function Ae(e) {
		return `composition-tile-clip-${u()}-${s() ?? "whole"}-${e}`;
	}
	function je(e) {
		return Ts(e, "Mixed or unavailable estimate method");
	}
	function Me(e) {
		let t = e.tokens === null ? e.overflowed ? "safe subtotal unavailable because the sum overflowed" : "token estimate unavailable" : `${Z(e.tokens)} estimated ${u() === "atCall" ? "tokens" : "token-turns"}`, r = e.share === null ? "" : `${ic(e.share)} of ${H(ye) ? "available-estimate subset" : "numeric item estimates"}`, i = e.estimateMethods.length > 1 ? "mixed estimate methods" : je(e.estimateMethod), a = `estimate coverage ${e.estimateCoverage}`, o = u() === "cumulative" ? `${e.knownContributionCount} of ${e.scopePresenceCount} item-call contributions have numeric estimates; ${e.missingContributionCount} unavailable` : "", s = e.explanations.map(({ title: e, impact: t }) => t ? `${e}: ${t}` : e).join("; "), c = e.ageAtCall === null ? "age unavailable" : `age ${e.ageAtCall} calls at the ${u() === "atCall" ? "inspected call" : "scope endpoint"}`;
		return `${Jo(e.label, n())}, ${e.kindLabel}, ${t}, ${i}, ${a}${r ? `, ${r}` : ""}${o ? `, ${o}` : ""}${s ? `, ${s}` : ""}, ${c}`;
	}
	function Ne(e) {
		I(C, e.id, !0), t.onSelectItem(e.id);
	}
	async function Pe() {
		if (await Ai(), H(oe) !== "list" || !H(y) || !H(ue)) return;
		let e = Zo(H(y)).getElementById(H(ue));
		if (!e || !H(y).contains(e)) return;
		let t = H(y).getBoundingClientRect(), n = e.getBoundingClientRect();
		n.top < t.top ? H(y).scrollTop -= Math.ceil(t.top - n.top) : n.bottom > t.bottom && (H(y).scrollTop += Math.ceil(n.bottom - t.bottom));
	}
	function Fe(e) {
		if (H(se).length === 0) return;
		let t = H(ce) < 0 ? 0 : H(ce);
		if (e.key === "ArrowDown" || e.key === "ArrowRight") t = Math.min(H(se).length - 1, t + 1);
		else if (e.key === "ArrowUp" || e.key === "ArrowLeft") t = Math.max(0, t - 1);
		else if (e.key === "Home") t = 0;
		else if (e.key === "End") t = H(se).length - 1;
		else if (e.key === "Enter" || e.key === " ") {
			let n = H(se)[t];
			n && Ne(n), e.preventDefault();
			return;
		} else return;
		e.preventDefault(), I(C, H(se)[t]?.id ?? null, !0), Pe();
	}
	function Ie(e) {
		I(S, e, !0);
	}
	function Le(e) {
		u() !== e && (u(e), f()?.(e));
	}
	function N(e) {
		e.key === "Escape" && H(b)?.open && (e.preventDefault(), e.stopPropagation(), H(b).open = !1, H(b).querySelector("summary")?.focus());
	}
	function Re(e) {
		return e.tokens === null ? e.overflowed ? "Subtotal exceeds safe range" : "Unavailable" : `${Z(e.tokens)} ${u() === "atCall" ? "estimated tokens" : "estimated token-turns"}`;
	}
	function ze(e) {
		return e.share === null ? "Share unavailable" : `${ic(e.share)} of ${H(ye) ? "available-estimate subset" : "numeric estimates"}`;
	}
	function Be() {
		return !H(k) || H(Se) === 0 ? "No item appearances are in this scope" : H(xe) === H(Se) ? "Numeric estimates available for all item appearances in this scope" : `Numeric estimates available for ${Z(H(xe))} of ${Z(H(Se))} item appearances in this scope`;
	}
	function Ve() {
		let e = [];
		return H(Ce) > 0 && e.push(`${Z(H(Ce))} zero-valued items`), H(we) > 0 && e.push(`${Z(H(we))} unavailable estimates`), H(Te) > 0 && e.push(`${Z(H(Te))} overflowed subtotals`), H(Oe) > 0 && e.push(`${Z(H(Oe))} ${H(Oe) === 1 ? "item too small to show" : "items too small to show"}`), e.join("; ");
	}
	function He() {
		if (!H(k)) return "";
		let e = [];
		return H(k).totalOverflow && e.push("The safe integer range was exceeded; shares and areas are withheld."), H(k).missingItemCallCount > 0 && e.push(`${Z(H(k).missingItemCallCount)} of ${Z(H(k).totalItemCallCount)} item-call contributions have no numeric estimate; subtotals and shares use the available-estimate subset.`), H(k).partialItemCallCount > 0 && e.push("Some estimates use only part of the item’s content."), H(k).unavailableCoverageItemCallCount > 0 && e.push(`${Z(H(k).unavailableCoverageItemCallCount)} item-call estimates have unavailable semantic coverage; any numeric contributions remain usable but qualified.`), e.join(" ");
	}
	function Ue() {
		if (!H(v) || !l()) return;
		let e = H(v).clientWidth;
		e > 0 && Math.abs(e - H(x)) > .5 && I(x, e, !0);
	}
	ar(() => {
		l() && Fi(Ue);
	}), Uo(() => {
		Ue();
		let e = typeof ResizeObserver > "u" ? null : new ResizeObserver((e) => {
			let t = e[0]?.contentRect.width;
			l() && t && Math.abs(t - H(x)) > .5 && I(x, t, !0);
		});
		return H(v) && e?.observe(H(v)), window.addEventListener("resize", Ue), () => {
			e?.disconnect(), window.removeEventListener("resize", Ue);
		};
	});
	var We = Ql(), Ge = L(We), Ke = (e) => {
		var t = yl(), n = L(t), r = L(n), i = B(r, 2);
		M(n);
		var a = B(n, 2), o = (e) => {
			var t = vl(), n = L(t), r = B(n, 2);
			M(t), V(() => {
				Y(n, "aria-pressed", H(ee) === "treemap"), Y(r, "aria-pressed", H(ee) === "list");
			}), U("click", n, () => Ie("treemap")), U("click", r, () => Ie("list")), G(e, t);
		};
		q(a, (e) => {
			H(k) && (u() !== "atCall" || H(D) !== null) && e(o);
		}), M(t), V(() => {
			Y(r, "aria-pressed", u() === "atCall"), Y(i, "aria-pressed", u() === "cumulative");
		}), U("click", r, () => Le("atCall")), U("click", i, () => Le("cumulative")), G(e, t);
	};
	q(Ge, (e) => {
		H(T).length > 0 && e(Ke);
	});
	var qe = B(Ge, 2), Je = (e) => {
		G(e, bl());
	}, Ye = (e) => {
		var n = xl(), r = B(L(n), 2);
		M(n), U("click", r, () => t.onPinCall(H(T)[H(T).length - 1].index)), G(e, n);
	}, Qe = (e) => {
		G(e, Sl());
	}, $e = (e) => {
		let i = /* @__PURE__ */ P(He);
		var a = Zl(), o = R(a), l = (e) => {
			var t = Cl(), n = z(t, !0);
			V(() => K(n, d())), G(e, t);
		};
		q(o, (e) => {
			d() && u() === "cumulative" && s() === null && e(l);
		});
		var f = B(o, 2), _ = L(f), v = L(_), x = z(v, !0), S = z(B(v, 2));
		M(_);
		var ee = B(_, 2), w = (e) => {
			var n = Tl(), r = L(n), i = L(r), a = B(i, 2);
			M(r);
			var o = B(r, 2), s = (e) => {
				var t = wl();
				U("click", t, function(...e) {
					p()?.apply(this, e);
				}), G(e, t);
			};
			q(o, (e) => {
				u() === "cumulative" && e(s);
			}), M(n), V(() => {
				i.disabled = H(te) === null, a.disabled = H(O) === null;
			}), U("click", i, () => H(te) && t.onPinCall(H(te).index)), U("click", a, () => H(O) && t.onPinCall(H(O).index)), G(e, n);
		};
		q(ee, (e) => {
			s() !== null && e(w);
		}), M(f);
		var T = B(f, 2), E = (e) => {
			var t = El(), n = z(t, !0);
			V((e) => K(n, e), [() => Be()]), G(e, t);
		};
		q(T, (e) => {
			(H(Se) === 0 || H(xe) !== H(Se)) && e(E);
		});
		var A = B(T, 2), ie = L(A), ae = L(ie), se = B(ae), ce = (e) => {
			Os(e, {
				id: "composition-totals-note",
				label: "About these totals",
				children: (e, t) => {
					be(), G(e, fa("Totals and shares use only the item appearances with numeric estimates. Some appearances\n            have no estimate or are only partly counted, so the totals can be lower than the true\n            figure."));
				},
				$$slots: { default: !0 }
			});
		};
		q(se, (e) => {
			H(ye) && e(ce);
		}), M(ie);
		var le = B(ie, 2), Ce = L(le), we = B(Ce), Te = (e) => {
			var t = fa();
			V((e) => K(t, `· ${e ?? ""} with numeric estimates`), [() => Z(H(k).measuredItemCount)]), G(e, t);
		};
		q(we, (e) => {
			H(k).unmeasuredItemCount > 0 && e(Te);
		}), M(le);
		var Ee = B(le, 2), De = (e) => {
			var t = Dl(), n = z(t);
			V((e) => K(n, `${e ?? ""}
          ${H(k).unmeasuredItemCount === 1 ? "item" : "items"} without an estimate`), [() => Z(H(k).unmeasuredItemCount)]), G(e, t);
		};
		q(Ee, (e) => {
			H(k).unmeasuredItemCount > 0 && e(De);
		}), M(A);
		var Oe = B(A, 2), Pe = B(L(Oe), 2), Le = z(Pe), Ue = B(Pe, 2), We = (e) => {
			var t = kl();
			J(t, 21, () => H(me), (e) => e.id, (e, t) => {
				var n = Ol(), r = L(n), i = B(r), a = z(i, !0);
				fc(B(i, 2), {
					get value() {
						return H(t).id;
					},
					label: "profile ID"
				}), M(n), V(() => {
					K(r, `${H(t).description ?? ""} · `), K(a, H(t).id);
				}), G(e, n);
			}), M(t), G(e, t);
		}, Ge = (e) => {
			var t = Al(), n = L(t), r = z(n, !0);
			fc(B(n, 2), {
				get value() {
					return H(D).tokenizationProfileId;
				},
				label: "profile ID"
			}), M(t), V(() => K(r, H(D).tokenizationProfileId)), G(e, t);
		};
		q(Ue, (e) => {
			u() === "cumulative" && H(me).length > 0 ? e(We) : u() === "atCall" && H(D)?.tokenizationProfileId && e(Ge, 1);
		});
		var Ke = z(B(Ue, 2));
		M(Oe);
		var qe = B(Oe, 2), Je = (e) => {
			var t = jl(), n = z(t, !0);
			V(() => K(n, H(i))), G(e, t);
		};
		q(qe, (e) => {
			H(i) && e(Je);
		});
		var Ye = B(qe, 2), Xe = (e) => {
			G(e, Ml());
		}, Ze = (e) => {
			G(e, Nl());
		};
		q(Ye, (e) => {
			H(k).allMeasuredZero ? e(Xe) : H(k).measuredItemCount === 0 && e(Ze, 1);
		});
		var Qe = B(Ye, 2), $e = L(Qe), et = B($e, 2), tt = L(et), nt = L(tt), rt = (e) => {
			G(e, fa("Token-turns count an item's estimated tokens each time it appears in a model call. This\n            is input-context exposure, not unique content, provider usage, billed tokens, or cost."));
		}, it = (e) => {
			G(e, fa("Areas use only this call's applicable item estimates. Shares use the numeric-estimate\n            subset; unknown estimates are not inferred from provider totals."));
		};
		q(nt, (e) => {
			u() === "cumulative" ? e(rt) : e(it, -1);
		}), M(tt), be(4), M(et), M(Qe), Ao(Qe, (e) => I(b, e), () => H(b));
		var at = B(Qe, 2), ot = (e) => {
			var i = Vl(), a = R(i), o = (e) => {
				var t = Pl(), n = L(t), r = B(n);
				M(t), V((e, t, r) => K(n, `Treemap shows ${e ?? ""} of ${t ?? ""}
          ${H(k).items.length === 1 ? "item" : "items"}. ${r ?? ""}. `), [
					() => Z(H(re).rectangles.length),
					() => Z(H(k).items.length),
					() => Ve()
				]), U("click", r, () => Ie("list")), G(e, t);
			};
			q(a, (e) => {
				H(re).rectangles.length < H(k).items.length && e(o);
			});
			var s = B(a, 2), l = L(s);
			Y(l, "height", 360);
			var u = L(l), d = L(u);
			J(d, 17, () => H(re).groups, (e) => e.kind, (e, t) => {
				var n = Fl(), r = L(n);
				Y(r, "height", 13), M(n), V((e) => {
					Y(n, "id", `composition-group-clip-${H(t).kind}`), Y(r, "x", H(t).x + 3), Y(r, "y", H(t).y + 1), Y(r, "width", e);
				}, [() => Math.max(0, H(t).width - 6)]), G(e, n);
			}), J(B(d), 17, () => H(re).rectangles, (e) => e.item.id, (e, t) => {
				var n = Fl(), r = z(n);
				V((e, i, a) => {
					Y(n, "id", e), Y(r, "x", H(t).x + 4), Y(r, "y", H(t).y + 3), Y(r, "width", i), Y(r, "height", a);
				}, [
					() => Ae(H(t).optionIndex),
					() => Math.max(0, H(t).width - 8),
					() => Math.max(0, H(t).height - 6)
				]), G(e, n);
			}), M(u);
			var f = B(u);
			J(f, 17, () => H(re).groups, (e) => e.kind, (e, t) => {
				var n = Ll(), r = L(n), i = z(r, !0), a = B(r), o = B(a), s = B(o), c = (e) => {
					var n = Il(), r = z(n, !0);
					V(() => {
						Y(n, "x", H(t).x + 5), Y(n, "y", H(t).y + 11), Y(n, "clip-path", `url(#composition-group-clip-${H(t).kind})`), K(r, H(t).labelText);
					}), G(e, n);
				};
				q(s, (e) => {
					H(t).labelText && e(c);
				}), M(n), V((e) => {
					Y(n, "aria-label", `${H(t).label} group`), K(i, H(t).label), Y(a, "x", H(t).x), Y(a, "y", H(t).y), Y(a, "width", H(t).width), Y(a, "height", H(t).height), Y(o, "x", H(t).x), Y(o, "y", H(t).y), Y(o, "width", H(t).width), Y(o, "height", e);
				}, [() => Math.min(15, H(t).height)]), G(e, n);
			}), J(B(f), 17, () => H(re).rectangles, (e) => e.item.id, (e, i) => {
				var a = Bl();
				let o;
				var s = L(a), l = z(s, !0), u = B(s);
				let d;
				var f = B(u), p = (e) => {
					var a = zl(), o = L(a);
					let s;
					var c = z(o, !0), l = B(o), u = (e) => {
						var n = Rl();
						let a;
						var o = z(n);
						V((e, t, r) => {
							Y(n, "x", H(i).x + 5), Y(n, "y", H(i).y + 31), a = $a(n, "", a, { fill: e }), K(o, `${t ?? ""}${r ?? ""}`);
						}, [
							() => Ls(Is(t.indexed, H(i).item.id, r())),
							() => Z(H(i).item.tokens),
							() => H(i).item.share === null ? "" : ` · ${ic(H(i).item.share)}`
						]), G(e, n);
					};
					q(l, (e) => {
						H(i).height >= 49 && e(u);
					}), M(a), V((e, t, n) => {
						Y(a, "clip-path", e), Y(o, "x", H(i).x + 5), Y(o, "y", H(i).y + 16), s = $a(o, "", s, { fill: t }), K(c, n);
					}, [
						() => `url(#${Ae(H(i).optionIndex)})`,
						() => Ls(Is(t.indexed, H(i).item.id, r())),
						() => Jo(H(i).labelText, n())
					]), G(e, a);
				};
				q(f, (e) => {
					H(i).labelFits && H(i).labelText && e(p);
				}), M(a), V((e, t, n, r) => {
					Y(a, "id", e), Y(a, "aria-selected", c() === H(i).item.id), Y(a, "aria-label", t), Y(a, "data-composition-item", H(i).item.id), o = Za(a, 0, "svelte-8fl9lq", null, o, {
						selected: c() === H(i).item.id,
						active: H(C) === H(i).item.id
					}), K(l, n), Y(u, "x", H(i).x), Y(u, "y", H(i).y), Y(u, "width", H(i).width), Y(u, "height", H(i).height), Y(u, "fill", r), d = Za(u, 0, "svelte-8fl9lq", null, d, { partial: H(i).item.estimateCoverage !== "complete" });
				}, [
					() => ke(H(i).optionIndex),
					() => Me(H(i).item),
					() => Me(H(i).item),
					() => Is(t.indexed, H(i).item.id, r())
				]), U("pointerup", a, () => Ne(H(i).item)), G(e, a);
			}), M(l), M(s), V(() => {
				Y(l, "width", H(re).width), Y(l, "viewBox", `0 0 ${H(re).width} 360`), Y(l, "aria-label", `${H(j)} treemap; ${H(re).rectangles.length} visible ${H(re).rectangles.length === 1 ? "tile" : "tiles"} of ${H(k).items.length} ${H(k).items.length === 1 ? "item" : "items"}; use arrow keys to inspect`), Y(l, "aria-activedescendant", H(ue));
			}), U("keydown", l, Fe), G(e, i);
		}, st = (e) => {
			var i = Gl();
			J(i, 23, () => H(ne), (e) => e.id, (e, i, a) => {
				var o = Wl();
				let s;
				var l = L(o), d = B(l, 2), f = L(d), p = z(f, !0), m = B(f, 2), h = z(m), g = B(m, 2), _ = (e) => {
					var t = Hl(), n = z(t);
					V((e, t, r) => K(n, `${e ?? ""} of ${t ?? ""} item-call contributions numeric · ${r ?? ""} unavailable`), [
						() => Z(H(i).knownContributionCount),
						() => Z(H(i).scopePresenceCount),
						() => Z(H(i).missingContributionCount)
					]), G(e, t);
				};
				q(g, (e) => {
					u() === "cumulative" && e(_);
				});
				var v = B(g, 2), y = (e) => {
					var t = Hl(), n = z(t);
					V((e, t, r) => K(n, `Known subtotal only; ${e ?? ""} missing,
                  ${t ?? ""} partial-coverage, and
                  ${r ?? ""} unavailable-semantic contributions.`), [
						() => Z(H(i).missingContributionCount),
						() => Z(H(i).partialEstimateContributionCount),
						() => Z(H(i).unavailableCoverageContributionCount)
					]), G(e, t);
				};
				q(v, (e) => {
					(H(i).missingContributionCount > 0 || H(i).partialEstimateContributionCount > 0 || H(i).unavailableCoverageContributionCount > 0) && e(y);
				}), J(B(v, 2), 17, () => H(i).explanations, (e) => e.title, (e, t) => {
					var n = Ul(), r = L(n, !0), i = B(r), a = (e) => {
						var n = fa();
						V(() => K(n, `: ${H(t).impact ?? ""}`)), G(e, n);
					};
					q(i, (e) => {
						H(t).impact && e(a);
					}), M(n), V(() => K(r, H(t).title)), G(e, n);
				}), M(d);
				var b = B(d, 2), x = L(b), S = z(x, !0), ee = B(x, 2), w = z(ee, !0), T = z(B(ee, 2), !0);
				M(b), M(o), V((e, t, n, r, a, d, f) => {
					Y(o, "id", e), s = Za(o, 1, "composition-row svelte-8fl9lq", null, s, {
						selected: c() === H(i).id,
						active: H(C) === H(i).id,
						unavailable: H(i).tokens === null
					}), Y(o, "aria-selected", c() === H(i).id), Y(o, "aria-label", t), Y(o, "data-composition-item", H(i).id), $a(l, n), K(p, r), K(h, `${H(i).kindLabel ?? ""} · ${a ?? ""} · ${H(i).estimateCoverage ?? ""} estimate coverage`), K(S, d), K(w, f), K(T, H(i).ageAtCall === null ? "Age unavailable" : `${H(i).ageAtCall} calls old at ${u() === "atCall" ? "this call" : "scope endpoint"}`);
				}, [
					() => ke(H(a)),
					() => Me(H(i)),
					() => `background:${Is(t.indexed, H(i).id, r())}`,
					() => Jo(H(i).label, n()),
					() => H(i).estimateMethods.length > 1 ? "Mixed estimate methods" : je(H(i).estimateMethod),
					() => Re(H(i)),
					() => ze(H(i))
				]), U("pointerup", o, () => Ne(H(i))), G(e, o);
			}), M(i), Ao(i, (e) => I(y, e), () => H(y)), V(() => {
				Y(i, "aria-label", `${H(j)} items ranked by estimated contribution; ${H(ne).length} ${H(ne).length === 1 ? "item" : "items"}`), Y(i, "aria-activedescendant", H(ue));
			}), U("keydown", i, Fe), G(e, i);
		};
		q(at, (e) => {
			H(oe) === "treemap" ? e(ot) : e(st, -1);
		});
		var ct = B(at, 2), lt = (e) => {
			var t = Yl(), r = L(t), i = L(r), a = z(i, !0), o = B(i, 2), s = (e) => {
				var t = Kl(), n = R(t), r = z(n), i = B(n, 2), a = (e) => {
					var t = Hl(), n = z(t);
					V((e, t, r) => K(n, `Known subtotal; ${e ?? ""} item-call
                estimates unavailable, ${t ?? ""} partial-coverage, and ${r ?? ""} unavailable-semantic.`), [
						() => Z(H(fe).missingContributionCount),
						() => Z(H(fe).partialEstimateContributionCount),
						() => Z(H(fe).unavailableCoverageContributionCount)
					]), G(e, t);
				};
				q(i, (e) => {
					(H(fe).missingContributionCount > 0 || H(fe).partialEstimateContributionCount > 0 || H(fe).unavailableCoverageContributionCount > 0) && e(a);
				}), V((e, t) => K(r, `${e ?? ""} · ${t ?? ""}`), [() => Re(H(fe)), () => ze(H(fe))]), G(e, t);
			}, c = (e) => {
				var t = ql(), n = z(t, !0);
				V(() => K(n, u() === "atCall" ? `Not present at call ${H(D)?.index ?? "Unknown"}.` : "No contribution within this cumulative scope.")), G(e, t);
			};
			q(o, (e) => {
				H(fe) ? e(s) : e(c, -1);
			}), M(r);
			var l = B(r, 2), d = L(l), f = B(d, 2), p = B(f, 2), _ = (e) => {
				var t = Jl();
				U("click", t, () => m()(H(de).id)), G(e, t);
			};
			q(p, (e) => {
				H(pe) && e(_);
			}), M(l), M(t), V((e) => K(a, e), [() => Jo(H(de).label, n())]), U("click", d, function(...e) {
				h()?.apply(this, e);
			}), U("click", f, () => g()(H(de).id)), G(e, t);
		};
		q(ct, (e) => {
			c() && H(de) && e(lt);
		});
		var ut = B(ct, 2), dt = (e) => {
			var t = Xl(), n = B(L(t), 4), r = L(n), i = z(B(L(r), 2));
			M(r);
			var a = B(r, 2), o = z(B(L(a), 2));
			M(a);
			var s = B(a, 2), c = z(B(L(s), 2));
			M(s);
			var l = B(s, 2), u = z(B(L(l), 2), !0);
			M(l), M(n), M(t), V((e, t, n, r) => {
				K(i, `${e ?? ""} tokens`), K(o, `${t ?? ""} tokens`), K(c, `${n ?? ""} tokens`), K(u, r);
			}, [
				() => Z(H(D).reportedPromptTokens),
				() => Z(H(D).tokenAnalysis.calculatedVisibleTokens),
				() => Z(H(D).tokenAnalysis.knownFramingOverheadTokens),
				() => H(D).tokenAnalysis.residualTokens === null ? "Unknown" : `${Z(H(D).tokenAnalysis.residualTokens)} tokens`
			]), G(e, t);
		};
		q(ut, (e) => {
			u() === "atCall" && H(D) && e(dt);
		}), V((e, t, n, r, i, a, o) => {
			K(x, H(j)), K(S, `${H(_e) ?? ""} · ${H(ge) ?? ""}`), K(ae, `${e ?? ""}
        ${H(ve) ?? ""}`), K(Ce, `${t ?? ""}
        ${H(k).items.length === 1 ? "item" : "items"} `), K(Le, `Tokenizer: ${H(he) ?? ""}`), K(Ke, `${n ?? ""} of ${r ?? ""} item appearances
        have numeric estimates in this ${u() === "atCall" ? "call" : "cumulative scope"}.
        ${i ?? ""} are missing, ${a ?? ""} have partial payload coverage, and ${o ?? ""} have unavailable semantic coverage.`);
		}, [
			() => Z(H(k).measuredTokenTotal),
			() => Z(H(k).items.length),
			() => Z(H(xe)),
			() => Z(H(Se)),
			() => Z(H(k).missingItemCallCount),
			() => Z(H(k).partialItemCallCount),
			() => Z(H(k).unavailableCoverageItemCallCount)
		]), U("keydown", $e, N), G(e, a);
	};
	q(qe, (e) => {
		H(T).length === 0 ? e(Je) : u() === "atCall" && !H(D) ? e(Ye, 1) : H(k) ? e($e, -1) : e(Qe, 2);
	}), M(We), Ao(We, (e) => I(v, e), () => H(v)), G(e, We), Ze(), a();
}
ea([
	"click",
	"keydown",
	"pointerup"
]);
// src/lib/components/RiverCallJump.svelte
var tu = /* @__PURE__ */ W("<form class=\"call-jump svelte-1gbti2\" novalidate=\"\"><label class=\"svelte-1gbti2\"><!> <input aria-label=\"Call number\" title=\"Type a call number and press Enter to pin it without changing zoom\" type=\"number\" inputmode=\"numeric\" step=\"1\" placeholder=\"–\" class=\"svelte-1gbti2\"/></label> <span class=\"total svelte-1gbti2\"> </span></form>"), nu = {
	hash: "svelte-1gbti2",
	code: ".call-jump.svelte-1gbti2 {display:flex;align-items:center;gap:5px;min-width:0;margin:0 4px;font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap;}label.svelte-1gbti2 {display:flex;align-items:center;gap:5px;}input.svelte-1gbti2 {width:calc(max(var(--digits), 3) * 1ch + 18px);height:var(--control-size);min-width:0;padding:0 8px;font-size:inherit;font-weight:600;text-align:center;appearance:textfield;}input.svelte-1gbti2::-webkit-inner-spin-button,\n  input.svelte-1gbti2::-webkit-outer-spin-button {margin:0;appearance:none;}.total.svelte-1gbti2 {color:var(--secondary);font-weight:500;}"
};
function ru(e, t) {
	Xe(t, !0), Ja(e, nu);
	let n = X(t, "current", 3, null), r = X(t, "ready", 3, !1), i = X(t, "showLabel", 3, !0), a = X(t, "message", 15, ""), o = /* @__PURE__ */ F(null), s = /* @__PURE__ */ P(() => !r() || t.callIndices.length === 0), c = /* @__PURE__ */ P(() => t.callIndices[0] ?? 1), l = /* @__PURE__ */ P(() => t.callIndices[t.callIndices.length - 1] ?? 1);
	function u(e) {
		e.key === "Escape" && (e.isComposing ? e.stopPropagation() : (e.preventDefault(), e.stopPropagation(), I(o, null), a("")));
	}
	function d(e) {
		e.preventDefault();
		let r = H(o) ?? (n() === null ? "" : String(n())), i = bs(r, t.callIndices);
		i === null ? a("Enter a whole-number call index.") : (a(Number(r) === i ? "" : `Call ${r} is not available; moving to call ${i}.`), I(o, null), t.onJumpToCall(i));
	}
	var f = tu(), p = L(f), m = L(p), h = (e) => {
		G(e, fa("Call"));
	};
	q(m, (e) => {
		i() && e(h);
	});
	var g = B(m, 2);
	_o(g);
	let _;
	M(p);
	var v = z(B(p, 2));
	M(f), V((e) => {
		Y(g, "min", H(c)), Y(g, "max", H(l)), vo(g, H(o) ?? n() ?? ""), g.disabled = H(s), _ = $a(g, "", _, { "--digits": e }), K(v, `/ ${t.callIndices.length ?? ""}`);
	}, [() => String(H(l)).length]), $i("submit", f, d), U("input", g, (e) => I(o, e.currentTarget.value, !0)), $i("blur", g, () => I(o, null)), U("keydown", g, u), G(e, f), Ze();
}
ea(["input", "keydown"]);
// src/lib/components/CompactMenu.svelte
var iu = /* @__PURE__ */ W("<details class=\"view-options compact-menu svelte-1ilwl0u\"><summary class=\"svelte-1ilwl0u\"> </summary> <div class=\"menu-panel svelte-1ilwl0u\" role=\"group\"><!></div></details>"), au = {
	hash: "svelte-1ilwl0u",
	code: ".compact-menu.svelte-1ilwl0u {position:relative;}summary.svelte-1ilwl0u {display:inline-flex;align-items:center;gap:6px;min-height:var(--control-size);padding:var(--toggle-padding);border:1px solid var(--separator);border-radius:var(--control-radius);background:var(--surface);color:var(--text);list-style:none;white-space:nowrap;}summary.svelte-1ilwl0u::-webkit-details-marker {display:none;}summary.svelte-1ilwl0u::after {content:'';width:0;height:0;border-top:5px solid currentColor;border-right:4px solid transparent;border-left:4px solid transparent;}.compact-menu[open].svelte-1ilwl0u > summary:where(.svelte-1ilwl0u) {border-color:var(--accent);}.menu-panel.svelte-1ilwl0u {position:absolute;top:calc(100% + 4px);right:0;z-index:6;display:flex;flex-wrap:wrap;align-items:center;gap:8px;width:max-content;max-width:min(320px, calc(100cqw - 24px));padding:10px;border:1px solid var(--separator);border-radius:var(--radius);background:var(--surface-raised);box-shadow:0 6px 18px rgb(0 0 0 / 0.18);}"
};
function ou(e, t) {
	Xe(t, !0), Ja(e, au);
	let n = /* @__PURE__ */ F(!1), r;
	ar(() => {
		if (!H(n)) return;
		let e = (e) => {
			e.composedPath().includes(r) || I(n, !1);
		};
		return document.addEventListener("pointerdown", e, !0), () => document.removeEventListener("pointerdown", e, !0);
	});
	var i = iu(), a = L(i), o = z(a, !0), s = B(a, 2);
	Ka(L(s), () => t.children), M(s), M(i), Ao(i, (e) => r = e, () => r), V(() => {
		K(o, t.label), Y(s, "aria-label", t.label);
	}), jo("open", "toggle", i, (e) => I(n, e), () => H(n)), G(e, i), Ze();
}
// src/lib/components/ContextRiverNavigation.svelte
var su = /* @__PURE__ */ W("<button type=\"button\" class=\"step-call svelte-i2yay7\"><svg viewBox=\"0 0 16 16\" aria-hidden=\"true\" class=\"svelte-i2yay7\"><path fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path></svg></button>"), cu = /* @__PURE__ */ W("<span class=\"range-block svelte-i2yay7\"><span class=\"range svelte-i2yay7\" aria-live=\"polite\" data-testid=\"visible-call-range\"> </span> <span class=\"separator svelte-i2yay7\" aria-hidden=\"true\"></span></span> <span class=\"zoom-group svelte-i2yay7\"><button type=\"button\" aria-label=\"Zoom out\" title=\"Zoom out\">−</button> <span class=\"zoom-level svelte-i2yay7\" title=\"Zoom\"> </span> <button type=\"button\" aria-label=\"Zoom in\" title=\"Zoom in\">+</button> <button type=\"button\" aria-label=\"Fit all calls\" title=\"Fit all calls\">Fit all</button></span>", 1), lu = /* @__PURE__ */ W("<div class=\"view-controls svelte-i2yay7\" role=\"group\" aria-label=\"Chart zoom\"><!></div>"), uu = /* @__PURE__ */ W("<p class=\"jump-message svelte-i2yay7\" role=\"status\"> </p>"), du = /* @__PURE__ */ W("<div role=\"group\" aria-label=\"Context River navigation\"><div class=\"call-controls svelte-i2yay7\" role=\"group\" aria-label=\"Call selection\"><!> <!> <!></div> <!> <!></div>"), fu = {
	hash: "svelte-i2yay7",
	code: ".viewport-navigation.svelte-i2yay7 {display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px;margin:8px 0 12px;min-width:0;}.call-controls.svelte-i2yay7,\n  .view-controls.svelte-i2yay7,\n  .range-block.svelte-i2yay7,\n  .zoom-group.svelte-i2yay7 {display:flex;align-items:center;gap:7px;min-width:0;}.call-controls.svelte-i2yay7 {flex:none;gap:4px;}.view-controls.svelte-i2yay7 {margin-inline-start:auto;}.range.svelte-i2yay7 {text-align:end;color:var(--secondary);font-size:var(--text-sm);font-variant-numeric:tabular-nums;white-space:nowrap;}.separator.svelte-i2yay7 {width:1px;height:20px;margin:0 4px;background:var(--separator);}.jump-message.svelte-i2yay7 {flex-basis:100%;margin:0;color:var(--secondary);font-size:var(--text-sm);}.step-call.svelte-i2yay7 {width:var(--control-size);height:var(--control-size);padding:0;flex:0 0 var(--control-size);display:grid;place-items:center;}.step-call.svelte-i2yay7 svg:where(.svelte-i2yay7) {width:calc(var(--control-size) / 2);height:calc(var(--control-size) / 2);}.zoom-level.svelte-i2yay7 {min-width:5ch;text-align:center;color:var(--secondary);font-size:var(--text-sm);font-variant-numeric:tabular-nums;}\n  /* The compact layout has no container: it would confine the Zoom menu's stacking order. */.viewport-navigation.svelte-i2yay7:not(.compact) {container-type:inline-size;}\n  /* The axis still shows the visible calls. The inline range fits up to 9,999 calls at 620px. */\n  @container (max-width: 620px) {.range-block.svelte-i2yay7 {display:none;}\n  }.compact.svelte-i2yay7 .separator:where(.svelte-i2yay7) {display:none;}"
};
function pu(e, t) {
	Xe(t, !0), Ja(e, fu);
	let n = (e, t = d) => {
		let n = /* @__PURE__ */ P(() => H(_)[t()]);
		var r = su(), i = z(L(r));
		M(r), Ao(r, (e) => y[t()] = e, () => y?.[t()]), V(() => {
			Y(r, "aria-label", H(n).label), Y(r, "aria-keyshortcuts", H(n).keys), Y(r, "title", H(n).hint ? `${H(n).label} (${H(n).hint})` : H(n).label), r.disabled = H(v)[t()], Y(i, "d", H(n).icon);
		}), U("click", r, () => H(n).target !== null && o()(H(n).target)), G(e, r);
	}, r = (e) => {
		var n = cu(), r = R(n), i = L(r);
		let a;
		var o = z(i, !0);
		be(2), M(r);
		var s = B(r, 2), c = L(s), l = B(c, 2), d = z(l), f = B(l, 2), p = B(f, 2);
		M(s), V((e) => {
			a = $a(i, "", a, { "min-width": `${H(b) ?? ""}ch` }), K(o, H(x)), c.disabled = !t.viewport.ready || H(u) || !t.viewport.canZoomOut, K(d, `${e ?? ""}×`), f.disabled = !t.viewport.ready || H(u) || !t.viewport.canZoomIn, p.disabled = !t.viewport.ready || H(u) || t.viewport.isFitAll;
		}, [() => t.viewport.zoomFactor.toFixed(1)]), U("click", c, function(...e) {
			t.onZoomOut?.apply(this, e);
		}), U("click", f, function(...e) {
			t.onZoomIn?.apply(this, e);
		}), U("click", p, function(...e) {
			t.onFitAll?.apply(this, e);
		}), G(e, n);
	}, i = X(t, "turns", 19, () => []), a = X(t, "pinnedCallIndex", 3, null), o = X(t, "onSelectCall", 3, () => {}), s = X(t, "isVisible", 3, !0), c = X(t, "compact", 3, !1), l = /* @__PURE__ */ F(""), u = /* @__PURE__ */ P(() => t.callIndices.length === 0), f = /* @__PURE__ */ P(() => t.callIndices[0] ?? null), p = /* @__PURE__ */ P(() => t.callIndices[t.callIndices.length - 1] ?? null), m = /* @__PURE__ */ P(() => t.viewport.ready ? fs(t.callIndices, a(), t.viewport, -1) : null), h = /* @__PURE__ */ P(() => t.viewport.ready ? fs(t.callIndices, a(), t.viewport, 1) : null), g = {
		first: "M2.5 3.5v9M4 8h9.5M8 4 4 8l4 4",
		previousTurn: "M8 3.5 3.5 8 8 12.5M12.5 3.5 8 8l4.5 4.5",
		previous: "M10 3.5 5.5 8l4.5 4.5",
		next: "M6 3.5 10.5 8 6 12.5",
		nextTurn: "M8 3.5 12.5 8 8 12.5M3.5 3.5 8 8l-4.5 4.5",
		latest: "M13.5 3.5v9M12 8H2.5M8 4l4 4-4 4"
	}, _ = /* @__PURE__ */ P(() => [
		{
			label: "First call",
			icon: g.first,
			target: a() === H(f) ? null : H(f)
		},
		...i().length ? [{
			label: "Previous turn",
			icon: g.previousTurn,
			target: ps(i(), a(), t.viewport, -1),
			keys: "Shift+ArrowLeft H",
			hint: "Shift+← / H"
		}] : [],
		{
			label: "Previous call",
			icon: g.previous,
			target: H(m),
			keys: "ArrowLeft h",
			hint: "← / h"
		},
		{
			label: "Next call",
			icon: g.next,
			target: H(h),
			keys: "ArrowRight l",
			hint: "→ / l"
		},
		...i().length ? [{
			label: "Next turn",
			icon: g.nextTurn,
			target: ps(i(), a(), t.viewport, 1),
			keys: "Shift+ArrowRight L",
			hint: "Shift+→ / L"
		}] : [],
		{
			label: "Latest call",
			icon: g.latest,
			target: a() === H(p) ? null : H(p)
		}
	]), v = /* @__PURE__ */ P(() => H(_).map((e) => !t.viewport.ready || !s() || e.target === null)), y = [];
	sr(() => {
		let e = H(v), t = y.findIndex((e) => Zo(e).activeElement === e);
		if (t < 0 || !e[t]) return;
		let n = H(_).findIndex((e) => e.label === "Next call"), r = H(_).map((e, t) => t).slice(0, n).reverse(), i = H(_).map((e, t) => t).slice(n), a = t < n ? [...r, ...i] : [...i, ...r];
		Ai().then(() => a.map((e) => y[e]).find((e) => !e.disabled)?.focus());
	});
	let b = /* @__PURE__ */ P(() => `Showing ${H(p) ?? 0}–${H(p) ?? 0}`.length), x = /* @__PURE__ */ P(() => H(u) ? "No model calls" : t.viewport.ready ? t.viewport.firstVisibleCallIndex === null || t.viewport.lastVisibleCallIndex === null ? "No calls visible" : t.viewport.firstVisibleCallIndex === H(f) && t.viewport.lastVisibleCallIndex === H(p) ? "Showing all" : t.viewport.firstVisibleCallIndex === t.viewport.lastVisibleCallIndex ? `Showing call ${t.viewport.firstVisibleCallIndex}` : `Showing ${t.viewport.firstVisibleCallIndex}–${t.viewport.lastVisibleCallIndex}` : "Measuring chart viewport…");
	var S = du();
	let ee;
	var C = L(S), w = L(C);
	J(w, 17, () => H(_).slice(0, i().length ? 3 : 2), Na, (e, t, r) => {
		n(e, () => r);
	});
	var T = B(w, 2);
	{
		let e = /* @__PURE__ */ P(() => t.viewport.ready && s()), n = /* @__PURE__ */ P(() => !c());
		ru(T, {
			get callIndices() {
				return t.callIndices;
			},
			get current() {
				return a();
			},
			get ready() {
				return H(e);
			},
			get showLabel() {
				return H(n);
			},
			get onJumpToCall() {
				return o();
			},
			get message() {
				return H(l);
			},
			set message(e) {
				I(l, e, !0);
			}
		});
	}
	J(B(T, 2), 17, () => H(_).slice(i().length ? 3 : 2), Na, (e, t, r) => {
		n(e, () => r + (i().length ? 3 : 2));
	}), M(C);
	var E = B(C, 2), D = (e) => {
		ou(e, {
			label: "Zoom",
			children: (e, t) => {
				r(e);
			},
			$$slots: { default: !0 }
		});
	}, te = (e) => {
		var t = lu(), n = L(t);
		r(n), M(t), G(e, t);
	};
	q(E, (e) => {
		c() ? e(D) : e(te, -1);
	});
	var O = B(E, 2), k = (e) => {
		var t = uu(), n = z(t, !0);
		V(() => K(n, H(l))), G(e, t);
	};
	q(O, (e) => {
		H(l) && e(k);
	}), M(S), V(() => ee = Za(S, 1, "viewport-navigation svelte-i2yay7", null, ee, { compact: c() })), G(e, S), Ze();
}
ea(["click"]);
// src/lib/components/PathLabel.svelte
var mu = /* @__PURE__ */ W("<span class=\"path-label svelte-1l5vo67\"><span class=\"directory svelte-1l5vo67\"> </span><span class=\"filename svelte-1l5vo67\"> </span></span>"), hu = {
	hash: "svelte-1l5vo67",
	code: ".path-label.svelte-1l5vo67 {display:inline-flex;max-width:100%;vertical-align:bottom;white-space:nowrap;}.directory.svelte-1l5vo67,\n  .filename.svelte-1l5vo67 {min-width:0;overflow:hidden;text-overflow:ellipsis;}.filename.svelte-1l5vo67 {flex-shrink:0;max-width:100%;}"
};
function gu(e, t) {
	Xe(t, !0), Ja(e, hu);
	let n = /* @__PURE__ */ P(() => Zc(t.label));
	var r = pa(), i = R(r), a = (e) => {
		var t = mu(), r = L(t), i = z(r, !0), a = z(B(r), !0);
		M(t), V(() => {
			K(i, H(n).leading), K(a, H(n).filename);
		}), G(e, t);
	}, o = (e) => {
		var n = fa();
		V(() => K(n, t.label)), G(e, n);
	};
	q(i, (e) => {
		H(n) ? e(a) : e(o, -1);
	}), G(e, r), Ze();
}
// src/lib/context-river/lifespans.ts
function _u(e, t, n) {
	if (e.length === 0 || !Number.isFinite(n)) return null;
	let r = (t) => {
		let n = 0, r = e.length;
		for (; n < r;) {
			let i = n + Math.floor((r - n) / 2);
			e[i] < t ? n = i + 1 : r = i;
		}
		return n;
	}, i = r(t.startCall), a = r(t.endCall), o = a < e.length && e[a] === t.endCall ? a : a - 1;
	if (i > o || i >= e.length) return null;
	let s = Math.round(Math.max(0, Math.min(1, n)) * (e.length - 1));
	return e[Math.max(i, Math.min(o, s))];
}
function vu(e) {
	return e.presenceCallCount;
}
function yu(e) {
	return e.tokenTurns;
}
function bu(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) for (let e of n.tokenEstimates) e.tokens !== null && Number.isFinite(e.tokens) && t.set(e.profileId, (t.get(e.profileId) ?? 0) + 1);
	let n = null, r = 0;
	for (let [e, i] of t) (i > r || i === r && n !== null && ku(e, n) < 0) && (n = e, r = i);
	return n;
}
function xu(e, t) {
	return t === null ? null : e.tokenEstimates.find((e) => e.profileId === t)?.tokens ?? null;
}
function Su(e) {
	let t = e.map(yu).filter((e) => e !== null);
	return t.length === 0 ? null : t.reduce((e, t) => e + t, 0);
}
function Cu(e) {
	return e.reduce((e, t) => e + vu(t), 0);
}
function wu(e, t = "tokenTurns", n = null, r = (e) => [e]) {
	let i = new Map(e.map((e, t) => [e.id, t])), a = (e) => {
		let t = r(e);
		return t[t.length - 1] ?? e;
	};
	return [...e].sort((e, o) => {
		let s = 0;
		return s = t === "firstAppearance" ? Ou(Eu(e), Eu(o)) : t === "presenceCount" ? Cu(r(o)) - Cu(r(e)) : t === "size" ? Du(xu(a(e), n), xu(a(o), n)) : Du(Su(r(e)), Su(r(o))), s || (i.get(e.id) ?? 2 ** 53 - 1) - (i.get(o.id) ?? 2 ** 53 - 1) || ku(e.id, o.id);
	});
}
function Tu(e, t = 8) {
	if (e.length <= t) return [...e];
	let n = Math.max(2, Math.floor(t)), r = /* @__PURE__ */ new Set();
	for (let t = 0; t < n; t += 1) r.add(Math.round(t * (e.length - 1) / (n - 1)));
	return [...r].map((t) => e[t]);
}
function Eu(e) {
	return e.firstModelCall > 0 ? e.firstModelCall : null;
}
function Du(e, t) {
	return e === null ? t === null ? 0 : 1 : t === null ? -1 : t - e;
}
function Ou(e, t) {
	return e === null ? t === null ? 0 : 1 : t === null ? -1 : e - t;
}
function ku(e, t) {
	return e < t ? -1 : +(e > t);
}
// src/lib/item-versions.ts
function Au(e) {
	return e.kind === "system" ? "system" : e.kind === "toolDefinition" && e.metadata.toolName ? `toolDefinition:${e.metadata.toolName}` : null;
}
function ju(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		let e = Au(n);
		if (e === null || n.presence.length === 0) continue;
		let r = t.get(e);
		r ? r.push(n) : t.set(e, [n]);
	}
	let n = /* @__PURE__ */ new Map();
	for (let e of t.values()) {
		if (e.length < 2) continue;
		let t = [...e].sort((e, t) => e.firstModelCall - t.firstModelCall);
		if (!t.some((e, n) => n > 0 && e.firstModelCall <= t[n - 1].lastModelCall)) for (let [e, r] of t.entries()) n.set(r.id, {
			firstId: t[0].id,
			number: e + 1,
			count: t.length,
			previousId: t[e - 1]?.id ?? null,
			nextId: t[e + 1]?.id ?? null
		});
	}
	return n;
}
function Mu(e, t, n) {
	let r = t.get(n)?.firstId ?? n, i = [];
	for (let n = r; n !== null;) {
		let r = e.get(n);
		if (!r) break;
		i.push(r), n = t.get(n)?.nextId ?? null;
	}
	return i;
}
function Nu(e) {
	return [...new Set(e.map((e) => e.metadata.toolName ?? e.label))].sort();
}
function Pu(e, t, n) {
	let r = e.filter((e) => e.kind === "toolDefinition"), i = r.filter((e) => e.firstModelCall === n), a = Nu(i.filter((e) => t.get(e.id)?.previousId)), o = Nu(i.filter((e) => !t.get(e.id)?.previousId)), s = Nu(r.filter((e) => e.presence.length > 0 && e.lastModelCall === n - 1 && !t.get(e.id)?.nextId)), c = [
		o.length > 0 ? `tools added: ${o.join(", ")}` : "",
		a.length > 0 ? `tool definitions changed: ${a.join(", ")}` : "",
		s.length > 0 ? `tools removed: ${s.join(", ")}` : ""
	].filter(Boolean);
	return c.length > 0 ? c.join("; ") : "the prompt text changed";
}
// src/lib/compaction.ts
function Fu(e) {
	let t = e.details.summaryCall;
	return t !== null && t === e.beforeModelCall - 1 ? t : null;
}
function Iu(e, t) {
	let n = Fu(t), r = n === null ? void 0 : e.contextSetByCall.get(n), i = r && !t.sourceItemIds.some((e) => r.has(e)) ? n : null;
	return {
		endCall: (i ?? t.beforeModelCall) - 1,
		separateCall: i
	};
}
function Lu(e, t) {
	let n = e.compactionsBySummaryId.get(t);
	return n?.[n.length - 1] ?? null;
}
// src/lib/components/ContextLifespans.svelte
var Ru = /* @__PURE__ */ W("<span class=\"result-count svelte-1pk7niq\"> </span>"), zu = /* @__PURE__ */ W("<option> </option>"), Bu = /* @__PURE__ */ W("<button class=\"clear-filters svelte-1pk7niq\" type=\"button\">Clear filters</button>"), Vu = /* @__PURE__ */ W("<div class=\"browse-controls svelte-1pk7niq\" role=\"group\" aria-label=\"Filter and sort context items\"><label class=\"search-field svelte-1pk7niq\" for=\"lifespan-search\"><span id=\"lifespan-search-label\">Search items</span> <input id=\"lifespan-search\" aria-labelledby=\"lifespan-search-label\" type=\"search\" placeholder=\"Label or preview\" class=\"svelte-1pk7niq\"/></label> <label class=\"browse-field kind-field svelte-1pk7niq\" for=\"lifespan-kind\"><span>Item type</span> <select id=\"lifespan-kind\" aria-label=\"Filter by item type\" class=\"svelte-1pk7niq\"><option>All item types</option><!></select></label> <label class=\"browse-field sort-field svelte-1pk7niq\" for=\"lifespan-sort\"><span>Sort by</span> <select id=\"lifespan-sort\" aria-label=\"Sort items\" class=\"svelte-1pk7niq\"><option>Token-turn exposure</option><option>Size (tokens)</option><option>First appearance</option><option>Lifetime (calls present)</option></select></label> <label class=\"browse-field scope-field svelte-1pk7niq\" for=\"lifespan-scope\"><span>Scope</span> <select id=\"lifespan-scope\" aria-label=\"Scope context items\" class=\"svelte-1pk7niq\"><option>Whole session</option><option> </option></select></label> <!></div>"), Hu = /* @__PURE__ */ W("<div class=\"compact-browse svelte-1pk7niq\"><!></div>"), Uu = /* @__PURE__ */ W("<button type=\"button\" class=\"svelte-1pk7niq\"> </button>"), Wu = /* @__PURE__ */ W("<span class=\"scope-help svelte-1pk7niq\">Pin a call in Context River to enable call-specific scope.</span>"), Gu = /* @__PURE__ */ W("<p class=\"scope-status svelte-1pk7niq\" role=\"status\"> </p>"), Ku = /* @__PURE__ */ W("<button type=\"button\" class=\"svelte-1pk7niq\">Reset filters and find item</button>"), qu = /* @__PURE__ */ W("<p class=\"find-status svelte-1pk7niq\" role=\"status\"> <!></p>"), Ju = /* @__PURE__ */ W("<p class=\"sort-help svelte-1pk7niq\"> </p>"), Yu = /* @__PURE__ */ W("<p class=\"selection-note svelte-1pk7niq\">The selected item is hidden by these filters; its inspector remains available.</p>"), Xu = /* @__PURE__ */ W("<span class=\"axis-pin-marker svelte-1pk7niq\" aria-hidden=\"true\"><span class=\"svelte-1pk7niq\"> </span></span>"), Zu = /* @__PURE__ */ W("<span> </span>"), Qu = /* @__PURE__ */ W("<span class=\"axis-boundary svelte-1pk7niq\" aria-hidden=\"true\"></span>"), $u = /* @__PURE__ */ W("<p class=\"empty-state svelte-1pk7niq\">No context items in this session.</p>"), ed = /* @__PURE__ */ W("<p class=\"empty-state svelte-1pk7niq\">No items match these filters. Clear filters to see the full list.</p>"), td = /* @__PURE__ */ W("<span class=\"pin-marker svelte-1pk7niq\" aria-hidden=\"true\"></span>"), nd = /* @__PURE__ */ W("<span class=\"boundary svelte-1pk7niq\" aria-hidden=\"true\"></span>"), rd = /* @__PURE__ */ W("<button type=\"button\"></button>"), id = /* @__PURE__ */ W("<span class=\"version-mark svelte-1pk7niq\" aria-hidden=\"true\"></span>"), ad = /* @__PURE__ */ W("<!> <!>", 1), od = /* @__PURE__ */ W("<small class=\"svelte-1pk7niq\"> </small>"), sd = /* @__PURE__ */ W("<div tabindex=\"-1\"><div class=\"label svelte-1pk7niq\"><span class=\"swatch svelte-1pk7niq\"></span> <div class=\"label-copy svelte-1pk7niq\"><button type=\"button\"><!></button> <small class=\"svelte-1pk7niq\"> </small></div></div> <div class=\"track svelte-1pk7niq\"><!> <!> <!></div> <div class=\"meta svelte-1pk7niq\"> <!></div></div>"), cd = /* @__PURE__ */ W("<div class=\"more-rows svelte-1pk7niq\"><span> </span> <button type=\"button\"> </button></div>"), ld = /* @__PURE__ */ W("<div class=\"rows\"></div> <!>", 1), ud = /* @__PURE__ */ W("<div class=\"lifespan-content svelte-1pk7niq\"><!> <div class=\"lifespan-scope-status svelte-1pk7niq\"><span>Scope: <strong class=\"svelte-1pk7niq\"> </strong></span> <!></div> <!> <!> <!> <!> <div class=\"lifespan-legend svelte-1pk7niq\" aria-label=\"Lifespan markers\"><span class=\"svelte-1pk7niq\"><i class=\"legend-presence svelte-1pk7niq\"></i>Item presence</span> <span class=\"svelte-1pk7niq\"><i class=\"legend-pin svelte-1pk7niq\"></i>Pinned call</span> <span class=\"svelte-1pk7niq\"><i class=\"legend-compaction svelte-1pk7niq\"></i>Compaction boundary</span></div> <div class=\"axis-row svelte-1pk7niq\"><span class=\"axis-title svelte-1pk7niq\">Full-session calls</span> <div class=\"axis-track svelte-1pk7niq\" role=\"img\"><!> <!> <!></div> <span class=\"axis-note svelte-1pk7niq\">calls</span></div> <!></div>"), dd = /* @__PURE__ */ W("<section class=\"lifespans svelte-1pk7niq\" aria-label=\"Context lifespans\"><details class=\"lifespan-disclosure svelte-1pk7niq\"><summary class=\"lifespan-header svelte-1pk7niq\"><span class=\"disclosure-chevron svelte-1pk7niq\" aria-hidden=\"true\"></span> <span class=\"lifespan-heading svelte-1pk7niq\"><h2 class=\"svelte-1pk7niq\"> </h2></span> <!></summary> <!></details></section>"), fd = {
	hash: "svelte-1pk7niq",
	code: ".lifespans.svelte-1pk7niq {container:lifespans / inline-size;}.lifespan-disclosure.svelte-1pk7niq {min-width:0;}.lifespan-disclosure.svelte-1pk7niq > summary:where(.svelte-1pk7niq) {list-style:none;}.lifespan-disclosure.svelte-1pk7niq > summary:where(.svelte-1pk7niq)::-webkit-details-marker {display:none;}.lifespan-header.svelte-1pk7niq {position:sticky;top:0;z-index:4;display:grid;grid-template-columns:14px minmax(0, 1fr) auto;justify-content:space-between;gap:8px;align-items:start;margin:-2px -2px 8px;padding:6px 2px;background:var(--surface);cursor:pointer;}.disclosure-chevron.svelte-1pk7niq {width:9px;height:9px;margin:4px 0 0 2px;border-right:2px solid var(--text);border-bottom:2px solid var(--text);transform:rotate(-45deg);transition:transform 120ms ease;}.lifespan-disclosure[open].svelte-1pk7niq .disclosure-chevron:where(.svelte-1pk7niq) {transform:rotate(45deg);}.lifespan-heading.svelte-1pk7niq {display:grid;min-width:0;gap:2px;}.lifespan-content.svelte-1pk7niq {min-width:0;}h2.svelte-1pk7niq {font-size:var(--text-lg);margin:0;color:var(--text-strong);}.result-count.svelte-1pk7niq {color:var(--secondary);white-space:nowrap;}.browse-controls.svelte-1pk7niq {display:grid;grid-template-columns:minmax(180px, 1.5fr) minmax(130px, 1fr) minmax(150px, 1.1fr) minmax(165px, 1fr)\n      auto;align-items:end;gap:8px;margin:10px 0 12px;}.search-field.svelte-1pk7niq,\n  .kind-field.svelte-1pk7niq,\n  .sort-field.svelte-1pk7niq,\n  .scope-field.svelte-1pk7niq,\n  .clear-filters.svelte-1pk7niq {min-width:0;}.browse-controls.svelte-1pk7niq input:where(.svelte-1pk7niq),\n  .browse-controls.svelte-1pk7niq select:where(.svelte-1pk7niq) {box-sizing:border-box;}.search-field.svelte-1pk7niq,\n  .browse-field.svelte-1pk7niq {display:grid;gap:3px;color:var(--secondary);font-size:var(--text-sm);}.search-field.svelte-1pk7niq {grid-template-columns:1fr;}.browse-controls.svelte-1pk7niq input:where(.svelte-1pk7niq),\n  .browse-controls.svelte-1pk7niq select:where(.svelte-1pk7niq) {min-width:0;width:100%;background-color:var(--plot);border:1px solid var(--control-border);border-radius:var(--control-radius);color:var(--text-strong);padding:7px 8px;font:inherit;font-size:var(--text-sm);}.browse-controls.svelte-1pk7niq select:where(.svelte-1pk7niq) {padding-right:32px;}.browse-controls.svelte-1pk7niq button:where(.svelte-1pk7niq) {white-space:nowrap;}.sort-help.svelte-1pk7niq,\n  .scope-help.svelte-1pk7niq,\n  .scope-status.svelte-1pk7niq,\n  .selection-note.svelte-1pk7niq,\n  .find-status.svelte-1pk7niq,\n  .more-rows.svelte-1pk7niq {display:flex;align-items:center;gap:var(--space-3);margin-top:var(--space-3);color:var(--secondary);font-size:var(--text-sm);}.empty-state.svelte-1pk7niq {color:var(--secondary);font-size:var(--text-sm);margin:7px 0;}.lifespan-scope-status.svelte-1pk7niq {display:flex;flex-wrap:wrap;align-items:center;gap:7px 12px;margin:6px 0;color:var(--secondary);font-size:var(--text-sm);}.lifespan-scope-status.svelte-1pk7niq strong:where(.svelte-1pk7niq) {color:var(--text);}.lifespan-scope-status.svelte-1pk7niq button:where(.svelte-1pk7niq),\n  .find-status.svelte-1pk7niq button:where(.svelte-1pk7niq) {padding:4px 7px;font-size:var(--text-sm);}.find-status.svelte-1pk7niq button:where(.svelte-1pk7niq) {margin-left:7px;}.lifespan-legend.svelte-1pk7niq {display:flex;flex-wrap:wrap;gap:6px 16px;margin:7px 0;color:var(--secondary);font-size:var(--text-sm);}.lifespan-legend.svelte-1pk7niq span:where(.svelte-1pk7niq) {display:inline-flex;align-items:center;gap:5px;}.lifespan-legend.svelte-1pk7niq i:where(.svelte-1pk7niq) {display:inline-block;width:15px;height:8px;}.legend-presence.svelte-1pk7niq {border-radius:4px;background:var(--lifespan-version);}.legend-pin.svelte-1pk7niq {width:0 !important;border-left:2px solid var(--text-strong);}.legend-compaction.svelte-1pk7niq {height:0 !important;border-top:1px dashed var(--compaction);}.axis-row.svelte-1pk7niq,\n  .row.svelte-1pk7niq {display:grid;grid-template-columns:minmax(140px, 220px) minmax(0, 1fr) 115px;gap:10px;align-items:center;}.axis-row.svelte-1pk7niq {min-height:24px;margin:4px 0 2px;color:var(--secondary);font-size:10px;}.axis-title.svelte-1pk7niq {white-space:nowrap;}.axis-track.svelte-1pk7niq {height:22px;position:relative;min-width:0;border-bottom:1px solid var(--separator);}.axis-tick.svelte-1pk7niq {position:absolute;bottom:2px;transform:translateX(-50%);padding:0 2px;background:var(--plot);font-variant-numeric:tabular-nums;}.axis-tick.first.svelte-1pk7niq {transform:none;}.axis-tick.last.svelte-1pk7niq {transform:translateX(-100%);}.axis-tick.center.svelte-1pk7niq {transform:translateX(-50%);}.axis-pin-marker.svelte-1pk7niq,\n  .pin-marker.svelte-1pk7niq {position:absolute;z-index:3;height:100%;border-left:2px solid var(--text-strong);pointer-events:none;}.axis-pin-marker.svelte-1pk7niq,\n  .pin-marker.svelte-1pk7niq {top:0;}.axis-pin-marker.svelte-1pk7niq span:where(.svelte-1pk7niq) {position:absolute;top:0;left:2px;padding:0 2px;color:var(--text-strong);background:var(--plot);font-size:9px;white-space:nowrap;}.axis-boundary.svelte-1pk7niq,\n  .boundary.svelte-1pk7niq {position:absolute;z-index:2;height:100%;border-left:1px dashed var(--compaction);pointer-events:none;}.axis-boundary.svelte-1pk7niq {top:0;opacity:0.75;}.axis-note.svelte-1pk7niq {text-align:right;}.row.svelte-1pk7niq {scroll-margin-block:54px;padding:7px 3px;border-top:1px solid var(--chart-guide);transition:opacity 120ms ease;}.row.selected.svelte-1pk7niq {background:var(--selected-surface);box-shadow:inset 3px 0 var(--selection);}.row.svelte-1pk7niq:focus-visible {outline:2px solid var(--accent);outline-offset:-2px;}.row.selected.svelte-1pk7niq .segment:where(.svelte-1pk7niq) {outline:2px solid var(--selection);outline-offset:1px;}.label.svelte-1pk7niq {display:flex;align-items:center;gap:7px;min-width:0;}.swatch.svelte-1pk7niq {flex:0 0 9px;width:9px;height:9px;border-radius:var(--radius-small);}.label-copy.svelte-1pk7niq {display:grid;min-width:0;}.item-label.svelte-1pk7niq,\n  .terminal-item.svelte-1pk7niq {overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text);text-align:left;}.item-label.svelte-1pk7niq {min-width:0;width:100%;padding:0;border:0;border-radius:0;background:transparent;font:inherit;}.item-label.svelte-1pk7niq:hover {background:transparent;text-decoration:underline;}.item-label.svelte-1pk7niq:focus-visible {outline:2px solid var(--accent);outline-offset:1px;}.label-copy.svelte-1pk7niq small:where(.svelte-1pk7niq) {overflow:hidden;color:var(--muted);text-overflow:ellipsis;white-space:nowrap;font-size:10px;}.track.svelte-1pk7niq {height:22px;position:relative;min-width:0;background:var(--plot);border-radius:var(--control-radius);overflow:hidden;}.segment.svelte-1pk7niq {position:absolute;top:3px;height:16px;min-width:3px;padding:0;border:0;border-radius:4px;cursor:pointer;}.segment.replaced-after.svelte-1pk7niq {border-top-right-radius:0;border-bottom-right-radius:0;}.segment.replaces-before.svelte-1pk7niq {border-top-left-radius:0;border-bottom-left-radius:0;}.segment.compacted.svelte-1pk7niq {border-right:4px double var(--selection);background-image:repeating-linear-gradient(\n      135deg,\n      var(--presence-overlay) 0 3px,\n      transparent 3px 7px\n    );}.segment.svelte-1pk7niq:focus-visible {outline:2px solid var(--selection);outline-offset:1px;}.boundary.svelte-1pk7niq {top:0;}.version-mark.svelte-1pk7niq {position:absolute;z-index:3;top:3px;height:16px;border-left:1.5px solid var(--selection-focus);pointer-events:none;}.meta.svelte-1pk7niq {text-align:right;color:var(--secondary);font-size:var(--text-sm);white-space:nowrap;}.meta.svelte-1pk7niq small:where(.svelte-1pk7niq) {display:block;color:var(--muted);font-size:10px;}\n  @container lifespans (max-width: 900px) {.browse-controls.svelte-1pk7niq {grid-template-columns:minmax(0, 1.35fr) minmax(115px, 1fr) minmax(145px, 1.1fr) minmax(145px, 1fr)\n        auto;grid-template-areas:'search search kind kind .'\n        'sort sort scope scope reset';}.search-field.svelte-1pk7niq {grid-area:search;}.kind-field.svelte-1pk7niq {grid-area:kind;}.sort-field.svelte-1pk7niq {grid-area:sort;}.scope-field.svelte-1pk7niq {grid-area:scope;}.clear-filters.svelte-1pk7niq {grid-area:reset;justify-self:end;}\n  }\n  @container lifespans (max-width: 680px) {.browse-controls.svelte-1pk7niq {grid-template-columns:repeat(2, minmax(0, 1fr));grid-template-areas:'search search'\n        'kind kind'\n        'sort scope'\n        'reset reset';}.clear-filters.svelte-1pk7niq {justify-self:start;}\n  }\n  @container lifespans (max-width: 430px) {.browse-controls.svelte-1pk7niq {grid-template-columns:minmax(0, 1fr);grid-template-areas:'search'\n        'kind'\n        'sort'\n        'scope'\n        'reset';}.result-count.svelte-1pk7niq {white-space:normal;text-align:right;}\n  }\n  @container lifespans (max-width: 650px) {.axis-row.svelte-1pk7niq,\n    .row.svelte-1pk7niq {grid-template-columns:120px minmax(0, 1fr);}.axis-note.svelte-1pk7niq,\n    .meta.svelte-1pk7niq {display:none;}\n  }.compact-browse.svelte-1pk7niq {display:flex;justify-content:flex-end;margin-bottom:8px;}.compact-browse.svelte-1pk7niq .browse-controls:where(.svelte-1pk7niq) {width:min(300px, calc(100cqw - 46px));grid-template-columns:minmax(0, 1fr);grid-template-areas:'search'\n      'kind'\n      'sort'\n      'scope'\n      'reset';}\n  @container lifespans (max-width: 470px) {.axis-row.svelte-1pk7niq,\n    .row.svelte-1pk7niq {grid-template-columns:minmax(0, 1fr);}.axis-title.svelte-1pk7niq {display:none;}.row.svelte-1pk7niq .label:where(.svelte-1pk7niq) {min-width:0;}\n    /* The row tooltip and item details still show the full label. */.row.svelte-1pk7niq .item-label:where(.svelte-1pk7niq) {display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden;white-space:normal;overflow-wrap:anywhere;text-align:left;}\n  }\n  @media (prefers-reduced-motion: reduce) {.row.svelte-1pk7niq,\n    .disclosure-chevron.svelte-1pk7niq {transition:none;}\n  }"
};
function pd(e, t) {
	Xe(t, !0), Ja(e, fd);
	let n = () => Bo(o, "$threadLabels", i), r = () => Bo(Js, "$activePalette", i), [i, a] = Vo(), { labels: o } = Ko(), s = (...e) => Jo(Yc(...e), n()), c = X(t, "selectedItemId", 3, null), l = X(t, "pinnedCallIndex", 3, null), u = X(t, "findRequest", 3, null), d = X(t, "compact", 3, !1), f = [
		"assistantMessage",
		"branchSummary",
		"compactionSummary",
		"customMessage",
		"other",
		"system",
		"thinking",
		"toolDefinition",
		"toolResult",
		"unrecordedContext",
		"userMessage"
	], p = /* @__PURE__ */ F(""), m = /* @__PURE__ */ F("all"), h = /* @__PURE__ */ F("all"), g = /* @__PURE__ */ F(""), _ = /* @__PURE__ */ F("tokenTurns"), v = /* @__PURE__ */ F(50), y = /* @__PURE__ */ F(!1), b = -1, x = /* @__PURE__ */ F(null), S = /* @__PURE__ */ F(""), ee = /* @__PURE__ */ F(void 0), C = !0;
	Wo(() => {
		C = !1;
	});
	let w = /* @__PURE__ */ P(() => t.indexed.analysis.contextItems), T = /* @__PURE__ */ P(() => Qc(H(w))), E = /* @__PURE__ */ P(() => bu(H(w))), D = /* @__PURE__ */ P(() => H(E) === null ? null : t.indexed.analysis.tokenAnalysis.profiles.find((e) => e.id === H(E)) ?? null), te = /* @__PURE__ */ P(() => H(D) ? `${H(D).provider}/${H(D).model} · ${H(D).method}` : H(E) ?? "unavailable"), O = /* @__PURE__ */ P(() => l() === null ? null : t.indexed.contextSetByCall.get(l()) ?? null), k = /* @__PURE__ */ P(() => H(w).filter((e) => (t.indexed.versionByItemId.get(e.id)?.number ?? 1) === 1)), ne = /* @__PURE__ */ P(() => new Map(H(k).map((e) => [e.id, Mu(t.indexed.itemById, t.indexed.versionByItemId, e.id)]))), A = /* @__PURE__ */ P(() => (e) => H(ne).get(e.id) ?? [e]), re = /* @__PURE__ */ P(() => wu(H(k), H(_), H(E), H(A))), ie = /* @__PURE__ */ P(() => H(h) === "presentAtPin" && H(O) !== null ? H(re).filter((e) => H(A)(e).some((e) => H(O).has(e.id))) : H(re)), ae = /* @__PURE__ */ P(() => H(p).trim().slice(0, 120).toLowerCase()), oe = /* @__PURE__ */ P(() => H(ie).filter((e) => {
		let t = H(m) === "all" || e.kind === H(m), n = H(ae).length === 0 || H(A)(e).some((e) => e.label.toLowerCase().includes(H(ae)) || (e.preview?.text ?? "").toLowerCase().includes(H(ae)));
		return t && n;
	})), se = /* @__PURE__ */ P(() => H(oe).reduce((e, t) => e + H(A)(t).length, 0)), ce = /* @__PURE__ */ P(() => H(oe).slice(0, H(v))), le = /* @__PURE__ */ P(() => H(oe).length - H(ce).length), ue = /* @__PURE__ */ P(() => f.filter((e) => H(w).some((t) => t.kind === e))), de = /* @__PURE__ */ P(() => +!!H(ae) + (H(m) === "all" ? 0 : 1) + (H(h) === "all" ? 0 : 1)), fe = /* @__PURE__ */ P(() => H(ae).length > 0 || H(m) !== "all" || H(h) !== "all"), pe = /* @__PURE__ */ P(() => t.indexed.analysis.modelCalls.map((e) => e.index)), me = /* @__PURE__ */ P(() => Tu(H(pe))), he = /* @__PURE__ */ P(() => H(pe).length), j = /* @__PURE__ */ P(() => new Map(H(pe).map((e, t) => [e, t]))), ge = /* @__PURE__ */ P(() => l() === null || !H(j).has(l()) ? null : ye(l())), _e = /* @__PURE__ */ P(() => c() !== null && H(fe) && !H(oe).some((e) => Ee(e, c())));
	sr(() => {
		H(m) !== "all" && !H(ue).includes(H(m)) && I(m, "all");
	}), sr(() => {
		H(_) === "size" && H(E) === null && I(_, "tokenTurns");
	}), sr(() => {
		H(h) === "presentAtPin" && l() === null && (I(h, "all"), I(g, "Pin cleared; showing all items."));
	}), sr(() => {
		H(h) === "all" && l() !== null && I(g, "");
	}), sr(() => {
		H(ae), H(m), H(h), H(_), I(v, 50);
	}), sr(() => {
		if (u() && u().requestId !== b) {
			b = u().requestId, I(x, u().itemId, !0), I(S, ""), I(y, !0);
			let e = u().requestId;
			Ai().then(() => Ie(e));
		}
	}), sr(() => {
		!u() && H(x) && (I(x, null), I(S, ""));
	});
	function ve(e) {
		return `${Q(e)} item${e === 1 ? "" : "s"}`;
	}
	function ye(e) {
		let t = H(j).get(e);
		return t === void 0 ? 0 : H(he) <= 1 ? 50 : t / (H(he) - 1) * 100;
	}
	function xe(e, n, r) {
		if (e.detail === 0) {
			t.onSelectItem(n);
			return;
		}
		let i = e.currentTarget.closest(".track")?.getBoundingClientRect(), a = i && i.width > 0 ? _u(H(pe), r, (e.clientX - i.left) / i.width) : null;
		a === null ? t.onSelectItem(n) : t.onSelectItem(n, a);
	}
	function Se(e, t, n = !1, r = !1) {
		let i = H(he) <= 1 ? 8 : Math.min(2.2, 35 / Math.max(1, H(he) - 1)), a = n ? Ce(e.startCall) : Math.max(0, ye(e.startCall) - i), o = r ? Ce(e.endCall + 1) : Math.min(100, ye(e.endCall) + i);
		return `left:${a}%;width:${Math.max(1, o - a)}%;background-color:${t}`;
	}
	function Ce(e) {
		let t = H(pe)[0] ?? 1;
		if (e > (H(pe)[H(pe).length - 1] ?? 0)) return 100;
		let n = ye(e), r = ye(e - 1);
		return e <= t ? Math.max(0, n - 1) : (n + r) / 2;
	}
	function we(e) {
		return Jo(H(T).get(e.id) ?? Te(e), n());
	}
	function Te(e) {
		return s(e, "Unlabelled item");
	}
	function Ee(e, t) {
		return H(A)(e).some((e) => e.id === t);
	}
	function De(e) {
		return t.indexed.versionByItemId.get(e)?.firstId ?? e;
	}
	function Oe(e) {
		let t = [];
		for (let n of H(A)(e).flatMap((e) => e.presence)) {
			let e = t[t.length - 1];
			e && n.startCall === e.endCall + 1 ? t[t.length - 1] = {
				...e,
				endCall: n.endCall
			} : t.push(n);
		}
		return t;
	}
	function ke(e) {
		let t = Oe(e);
		if (t.length === 0) return "No model-call presence";
		let n = H(A)(e).length, r = n > 1 ? ` · ${n} versions` : "";
		return `Present at ${$s(t)}${r}`;
	}
	function Ae(e) {
		return H(A)(e).reduce((e, t) => e + t.tokenTurnsCoverage.coveredCalls, 0);
	}
	function je(e) {
		return H(A)(e).reduce((e, t) => e + t.tokenTurnsCoverage.totalCalls, 0);
	}
	function Me(e, n) {
		return (t.indexed.compactionBySourceId.get(e) ?? []).some((e) => Iu(t.indexed, e).endCall === n.endCall);
	}
	function Ne() {
		return `Full-session call axis ${H(pe).length === 0 ? "this session has no model calls" : `from call ${H(pe)[0]} to ${H(pe)[H(pe).length - 1]}; ticks ${H(me).join(", ")}`}; dashed markers show compaction boundaries${l() === null ? "" : `; solid vertical marker shows pinned call ${l()}`}; independent of chart zoom`;
	}
	function Pe() {
		I(p, ""), I(m, "all"), I(h, "all"), I(g, ""), I(S, "");
	}
	function Fe(e) {
		return `lifespan-item-${encodeURIComponent(e)}`;
	}
	async function Ie(e = b) {
		if (!C || e !== b || !H(x)) return;
		let t = De(H(x)), n = H(oe).findIndex((e) => e.id === t);
		if (n >= H(v) && (I(v, Math.ceil((n + 1) / 50) * 50), await Ai(), !C || e !== b)) return;
		let r = [...H(ee)?.querySelectorAll("[data-lifespan-item-id]") ?? []].find((e) => e.dataset.lifespanItemId === t);
		r ? (r.scrollIntoView({ block: "center" }), r.focus({ preventScroll: !0 }), I(S, "")) : (I(S, "The selected item is hidden by current lifespan filters."), Ai().then(() => {
			let e = H(ee)?.querySelector(".find-status button");
			e?.scrollIntoView({ block: "center" }), e?.focus();
		}));
	}
	async function Le() {
		Pe(), await Ai(), await Ie();
	}
	function N() {
		I(v, H(v) + 50);
	}
	var Re = dd(), ze = L(Re), Be = L(ze), Ve = B(L(Be), 2), He = z(L(Ve));
	M(Ve);
	var Ue = B(Ve, 2), We = (e) => {
		var t = Ru(), n = z(t);
		V((e, t) => K(n, `${e ?? ""} of ${t ?? ""}
          ${H(w).length === 1 ? "item" : "items"}`), [() => Q(H(se)), () => Q(H(w).length)]), G(e, t);
	};
	q(Ue, (e) => {
		H(fe) && e(We);
	}), M(Be);
	var Ge = B(Be, 2), Ke = (e) => {
		var n = ud();
		{
			let e = (e) => {
				var t = Vu(), n = L(t), r = B(L(n), 2);
				_o(r), Y(r, "maxlength", 120), M(n);
				var i = B(n, 2), a = B(L(i), 2), o = L(a);
				o.value = o.__value = "all", J(B(o), 16, () => H(ue), (e) => e, (e, t) => {
					var n = zu(), r = z(n, !0), i = {};
					V((e) => {
						K(r, e), i !== (i = t) && (n.value = (n.__value = i) ?? "");
					}, [() => Kc(t)]), G(e, n);
				}), M(a), io(a), M(i);
				var s = B(i, 2), c = B(L(s), 2), u = L(c);
				u.value = u.__value = "tokenTurns";
				var d = B(u);
				d.value = d.__value = "size";
				var f = B(d);
				f.value = f.__value = "firstAppearance";
				var g = B(f);
				g.value = g.__value = "presenceCount", M(c), io(c), M(s);
				var v = B(s, 2), y = B(L(v), 2), b = L(y);
				b.value = b.__value = "all";
				var x = B(b), S = z(x);
				x.value = x.__value = "presentAtPin", M(y), io(y), M(v);
				var ee = B(v, 2), C = (e) => {
					var t = Bu();
					U("click", t, Pe), G(e, t);
				};
				q(ee, (e) => {
					H(fe) && e(C);
				}), M(t), V(() => {
					d.disabled = H(E) === null, x.disabled = l() === null, K(S, `Present at call ${l() ?? "(pin a call first)" ?? ""}`);
				}), wo(r, () => H(p), (e) => I(p, e)), ao(a, () => H(m), (e) => I(m, e)), ao(c, () => H(_), (e) => I(_, e)), ao(y, () => H(h), (e) => I(h, e)), G(e, t);
			};
			var i = L(n), a = (t) => {
				var n = Hu(), r = L(n);
				{
					let t = /* @__PURE__ */ P(() => H(de) > 0 ? `Filter and sort (${H(de)})` : "Filter and sort");
					ou(r, {
						get label() {
							return H(t);
						},
						children: (t, n) => {
							e(t);
						},
						$$slots: { default: !0 }
					});
				}
				M(n), G(t, n);
			}, o = (t) => {
				e(t);
			};
			q(i, (e) => {
				d() ? e(a) : e(o, -1);
			});
			var s = B(i, 2), u = L(s), f = z(B(L(u)), !0);
			M(u);
			var v = B(u, 2), y = (e) => {
				var t = Uu(), n = z(t);
				V(() => {
					t.disabled = H(h) === "presentAtPin", K(n, `Show items present at call ${l() ?? ""}`);
				}), U("click", t, () => I(h, "presentAtPin")), G(e, t);
			}, b = (e) => {
				G(e, Wu());
			};
			q(v, (e) => {
				l() === null ? e(b, -1) : e(y);
			}), M(s);
			var ee = B(s, 2), C = (e) => {
				var t = Gu(), n = z(t, !0);
				V(() => K(n, H(g))), G(e, t);
			};
			q(ee, (e) => {
				H(g) && e(C);
			});
			var T = B(ee, 2), D = (e) => {
				var n = qu(), r = L(n), i = B(r), a = (e) => {
					var t = Ku();
					U("click", t, Le), G(e, t);
				}, o = /* @__PURE__ */ P(() => H(x) && t.indexed.itemById.has(H(x)));
				q(i, (e) => {
					H(o) && e(a);
				}), M(n), V(() => K(r, `${H(S) ?? ""} `)), G(e, n);
			};
			q(T, (e) => {
				H(S) && e(D);
			});
			var O = B(T, 2), k = (e) => {
				var t = Ju(), n = z(t);
				V(() => K(n, `Size uses one shared profile (${H(te) ?? ""}); items without a numeric estimate for
            it sort last.`)), G(e, t);
			};
			q(O, (e) => {
				H(_) === "size" && e(k);
			});
			var ne = B(O, 2), re = (e) => {
				G(e, Yu());
			};
			q(ne, (e) => {
				H(_e) && e(re);
			});
			var ie = B(ne, 4), ae = B(L(ie), 2), se = L(ae), pe = (e) => {
				var t = Xu(), n = z(L(t), !0);
				M(t), V(() => {
					$a(t, `left:${H(ge)}%`), K(n, l());
				}), G(e, t);
			};
			q(se, (e) => {
				H(ge) !== null && e(pe);
			});
			var he = B(se, 2);
			J(he, 19, () => H(me), (e) => `tick:${e}`, (e, t, n) => {
				var r = Zu();
				let i;
				var a = z(r, !0);
				V((e) => {
					i = Za(r, 1, "axis-tick svelte-1pk7niq", null, i, {
						first: H(n) === 0,
						last: H(n) === H(me).length - 1,
						center: H(me).length === 1
					}), $a(r, e), K(a, H(t));
				}, [() => `left:${ye(H(t))}%`]), G(e, r);
			}), J(B(he, 2), 17, () => t.indexed.analysis.compactions, (e) => e.id, (e, t) => {
				var n = Qu();
				V((e) => $a(n, e), [() => `left:${Ce(H(t).beforeModelCall)}%`]), G(e, n);
			}), M(ae), be(2), M(ie);
			var j = B(ie, 2), De = (e) => {
				G(e, $u());
			}, Oe = (e) => {
				G(e, ed());
			}, Ie = (e) => {
				var n = ld(), i = R(n);
				J(i, 21, () => H(ce), (e) => e.id, (e, n) => {
					let i = /* @__PURE__ */ P(() => we(H(n)));
					var a = sd();
					let o;
					var s = L(a), l = L(s), u = B(l, 2), d = L(u);
					let f;
					gu(L(d), { get label() {
						return H(i);
					} }), M(d);
					var p = z(B(d, 2));
					M(u), M(s);
					var m = B(s, 2), h = L(m), g = (e) => {
						var t = td();
						V(() => $a(t, `left:${H(ge)}%`)), G(e, t);
					};
					q(h, (e) => {
						H(ge) !== null && e(g);
					});
					var _ = B(h, 2);
					J(_, 17, () => t.indexed.analysis.compactions, (e) => e.id, (e, t) => {
						var n = nd();
						V((e) => $a(n, e), [() => `left:${Ce(H(t).beforeModelCall)}%`]), G(e, n);
					}), J(B(_, 2), 19, () => H(A)(H(n)), (e) => e.id, (e, a, o) => {
						let s = /* @__PURE__ */ P(() => H(A)(H(n)).length > 1 ? `${Te(H(n))} version ${H(o) + 1}` : Te(H(n)));
						var l = ad(), u = R(l);
						J(u, 19, () => H(a).presence, (e, t) => `${H(a).id}:${t}`, (e, l, u) => {
							let d = /* @__PURE__ */ P(() => H(u) === H(a).presence.length - 1 && H(A)(H(n))[H(o) + 1]?.firstModelCall === H(l).endCall + 1), f = /* @__PURE__ */ P(() => H(u) === 0 && H(o) > 0 && H(A)(H(n))[H(o) - 1]?.lastModelCall === H(l).startCall - 1);
							var p = rd();
							let m;
							V((e, t, n) => {
								m = Za(p, 1, "segment svelte-1pk7niq", null, m, {
									compacted: e,
									"replaced-after": H(d),
									"replaces-before": H(f)
								}), Y(p, "aria-label", `${H(s)}, calls ${H(l).startCall} through ${H(l).endCall}`), Y(p, "aria-pressed", c() === H(a).id), Y(p, "title", t), $a(p, n);
							}, [
								() => Me(H(a).id, H(l)),
								() => `${H(s) === Te(H(n)) ? H(i) : H(s)}: calls ${H(l).startCall}–${H(l).endCall}`,
								() => Se(H(l), Is(t.indexed, H(n).id, r()), H(f), H(d))
							]), $i("pointerenter", p, (e) => t.onHoverItem(H(a).id, e)), U("pointermove", p, (e) => t.onHoverItem(H(a).id, e)), $i("pointerleave", p, () => t.onHoverItem(null)), U("click", p, (e) => xe(e, H(a).id, H(l))), G(e, p);
						});
						var d = B(u, 2), f = (e) => {
							var t = id();
							V((e) => $a(t, e), [() => `left:${Ce(H(a).firstModelCall)}%`]), G(e, t);
						};
						q(d, (e) => {
							H(o) > 0 && e(f);
						}), G(e, l);
					}), M(m);
					var v = B(m, 2), y = L(v), b = B(y), x = (e) => {
						var t = od(), r = z(t);
						V((e) => K(r, `${e ?? ""} calls covered`), [() => lc(Ae(H(n)), je(H(n)))]), G(e, t);
					}, S = /* @__PURE__ */ P(() => Ae(H(n)) < je(H(n)));
					q(b, (e) => {
						H(S) && e(x);
					}), M(v), M(a), V((e, t, r, i, c, u, m, h, g, _) => {
						Y(a, "id", e), o = Za(a, 1, "row svelte-1pk7niq", null, o, { selected: t }), Y(a, "aria-label", r), Y(a, "data-lifespan-item-id", H(n).id), Y(s, "title", i), $a(l, c), f = Za(d, 1, "item-label svelte-1pk7niq", null, f, { "terminal-item": H(n).presence.length === 0 }), Y(d, "aria-label", u), K(p, `${m ?? ""} · ${h ?? ""}`), Y(v, "title", g), K(y, `${_ ?? ""} `);
					}, [
						() => Fe(H(n).id),
						() => Ee(H(n), c()),
						() => `${Te(H(n))}; ${Kc(H(n).kind)}; ${ke(H(n))}`,
						() => Te(H(n)),
						() => `background:${Is(t.indexed, H(n).id, r())}`,
						() => `Select ${Te(H(n))}${H(n).presence.length === 0 ? "; no model-call presence" : ""}`,
						() => Kc(H(n).kind),
						() => ke(H(n)),
						() => `${Cu(H(A)(H(n)))} calls; ${lc(Ae(H(n)), je(H(n)))} tokenized`,
						() => cc(Su(H(A)(H(n))))
					]), U("click", d, () => t.onSelectItem(H(n).id)), G(e, a);
				}), M(i);
				var a = B(i, 2), o = (e) => {
					var t = cd(), n = L(t), r = z(n), i = B(n, 2), a = z(i);
					M(t), V((e, t, n) => {
						K(r, `Showing ${e ?? ""} of ${t ?? ""}`), K(a, `Show ${n ?? ""} more`);
					}, [
						() => Q(H(ce).length),
						() => ve(H(oe).length),
						() => Q(Math.min(50, H(le)))
					]), U("click", i, N), G(e, t);
				};
				q(a, (e) => {
					H(le) > 0 && e(o);
				}), G(e, n);
			};
			q(j, (e) => {
				H(w).length === 0 ? e(De) : H(oe).length === 0 ? e(Oe, 1) : e(Ie, -1);
			}), M(n), V((e) => {
				K(f, H(h) === "all" ? "Whole session" : `Present at call ${l()}`), Y(ae, "aria-label", e);
			}, [() => Ne()]);
		}
		G(e, n);
	};
	q(Ge, (e) => {
		H(y) && e(Ke);
	}), M(ze), M(Re), Ao(Re, (e) => I(ee, e), () => H(ee)), V((e) => K(He, `Context lifespans · ${e ?? ""}`), [() => ve(H(w).length)]), jo("open", "toggle", ze, (e) => I(y, e), () => H(y)), G(e, Re), Ze(), a();
}
ea(["click", "pointermove"]);
// node_modules/d3-path/dist/d3-path.mjs
var md = Math.PI, hd = 2 * md, gd = 1e-6, _d = hd - gd;
function vd(e) {
	this._ += e[0];
	for (let t = 1, n = e.length; t < n; ++t) this._ += arguments[t] + e[t];
}
function yd(e) {
	let t = Math.floor(e);
	if (!(t >= 0)) throw Error(`invalid digits: ${e}`);
	if (t > 15) return vd;
	let n = 10 ** t;
	return function(e) {
		this._ += e[0];
		for (let t = 1, r = e.length; t < r; ++t) this._ += Math.round(arguments[t] * n) / n + e[t];
	};
}
function bd(e, t, n, r) {
	return e === n && t === r;
}
function xd(e) {
	let t = Math.floor(e);
	if (!(t <= 15)) return bd;
	let n = 10 ** t, r = function(e) {
		return Math.round(e * n);
	};
	return function(e, t, n, i) {
		return r(e) === r(n) && r(t) === r(i);
	};
}
var Sd = class {
	constructor(e) {
		this._x0 = this._y0 = this._x1 = this._y1 = null, this._ = "", this._append = e == null ? vd : yd(e), this._equal = e == null ? bd : xd(e);
	}
	moveTo(e, t) {
		this._append`M${this._x0 = this._x1 = +e},${this._y0 = this._y1 = +t}`;
	}
	closePath() {
		this._x1 !== null && (this._x1 = this._x0, this._y1 = this._y0, this._append`Z`);
	}
	lineTo(e, t) {
		this._append`L${this._x1 = +e},${this._y1 = +t}`;
	}
	quadraticCurveTo(e, t, n, r) {
		this._append`Q${+e},${+t},${this._x1 = +n},${this._y1 = +r}`;
	}
	bezierCurveTo(e, t, n, r, i, a) {
		this._append`C${+e},${+t},${+n},${+r},${this._x1 = +i},${this._y1 = +a}`;
	}
	arcTo(e, t, n, r, i) {
		if (e = +e, t = +t, n = +n, r = +r, i = +i, i < 0) throw Error(`negative radius: ${i}`);
		let a = this._x1, o = this._y1, s = n - e, c = r - t, l = a - e, u = o - t, d = l * l + u * u;
		if (this._x1 === null) this._append`M${this._x1 = e},${this._y1 = t}`;
		else if (d > gd) {
			if (!(Math.abs(u * s - c * l) > gd) || !i) this._append`L${this._x1 = e},${this._y1 = t}`;
			else {
				let f = n - a, p = r - o, m = s * s + c * c, h = f * f + p * p, g = Math.sqrt(m), _ = Math.sqrt(d), v = i * Math.tan((md - Math.acos((m + d - h) / (2 * g * _))) / 2), y = v / _, b = v / g;
				Math.abs(y - 1) > gd && this._append`L${e + y * l},${t + y * u}`, this._append`A${i},${i},0,0,${+(u * f > l * p)},${this._x1 = e + b * s},${this._y1 = t + b * c}`;
			}
		}
	}
	arc(e, t, n, r, i, a) {
		if (e = +e, t = +t, n = +n, a = !!a, n < 0) throw Error(`negative radius: ${n}`);
		let o = n * Math.cos(r), s = n * Math.sin(r), c = e + o, l = t + s, u = 1 ^ a, d = a ? r - i : i - r;
		if (this._x1 === null ? this._append`M${c},${l}` : (Math.abs(this._x1 - c) > gd || Math.abs(this._y1 - l) > gd) && this._append`L${c},${l}`, n) {
			if (d < 0 && (d = d % hd + hd), d > _d) this._append`A${n},${n},0,1,${u},${e - o},${t - s}A${n},${n},0,1,${u},${this._x1 = c},${this._y1 = l}`;
			else if (d > gd) {
				let a = e + n * Math.cos(i), o = t + n * Math.sin(i);
				if (d >= md && this._equal(c, l, a, o)) {
					d /= 2;
					let i = r + d;
					this._append`A${n},${n},0,${+(d >= md)},${u},${e + n * Math.cos(i)},${t + n * Math.sin(i)}`;
				}
				this._append`A${n},${n},0,${+(d >= md)},${u},${this._x1 = a},${this._y1 = o}`;
			}
		}
	}
	rect(e, t, n, r) {
		this._append`M${this._x0 = this._x1 = +e},${this._y0 = this._y1 = +t}h${n = +n}v${+r}h${-n}Z`;
	}
	toString() {
		return this._;
	}
};
Sd.prototype;
// node_modules/d3-shape/dist/d3-shape.mjs
function Cd(e) {
	return function() {
		return e;
	};
}
var wd = Math.cos, Td = Math.sin, Ed = Math.sqrt, Dd = 1e-12, Od = Math.PI;
Od / 2;
var kd = 2 * Od;
function Ad(e) {
	let t = 3;
	return e.digits = function(n) {
		if (!arguments.length) return t;
		if (n == null) t = null;
		else {
			let e = Math.floor(n);
			if (!(e >= 0)) throw RangeError(`invalid digits: ${n}`);
			t = e;
		}
		return e;
	}, () => new Sd(t);
}
Array.prototype.slice;
function jd(e) {
	return typeof e == "object" && "length" in e ? e : Array.from(e);
}
function Md(e) {
	this._context = e;
}
Md.prototype = {
	areaStart: function() {
		this._line = 0;
	},
	areaEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._point = 0;
	},
	lineEnd: function() {
		(this._line || this._line !== 0 && this._point === 1) && this._context.closePath(), this._line = 1 - this._line;
	},
	point: function(e, t) {
		switch (e = +e, t = +t, this._point) {
			case 0:
				this._point = 1, this._line ? this._context.lineTo(e, t) : this._context.moveTo(e, t);
				break;
			case 1: this._point = 2;
			default: this._context.lineTo(e, t);
		}
	}
};
function Nd(e) {
	return new Md(e);
}
function Pd(e) {
	return e[0];
}
function Fd(e) {
	return e[1];
}
function Id(e, t) {
	var n = Cd(!0), r = null, i = Nd, a = null, o = Ad(s);
	e = typeof e == "function" ? e : e === void 0 ? Pd : Cd(e), t = typeof t == "function" ? t : t === void 0 ? Fd : Cd(t);
	function s(s) {
		var c, l = (s = jd(s)).length, u, d = !1, f;
		for (r ?? (a = i(f = o())), c = 0; c <= l; ++c) !(c < l && n(u = s[c], c, s)) === d && ((d = !d) ? a.lineStart() : a.lineEnd()), d && a.point(+e(u, c, s), +t(u, c, s));
		if (f) return a = null, f + "" || null;
	}
	return s.x = function(t) {
		return arguments.length ? (e = typeof t == "function" ? t : Cd(+t), s) : e;
	}, s.y = function(e) {
		return arguments.length ? (t = typeof e == "function" ? e : Cd(+e), s) : t;
	}, s.defined = function(e) {
		return arguments.length ? (n = typeof e == "function" ? e : Cd(!!e), s) : n;
	}, s.curve = function(e) {
		return arguments.length ? (i = e, r != null && (a = i(r)), s) : i;
	}, s.context = function(e) {
		return arguments.length ? (e == null ? r = a = null : a = i(r = e), s) : r;
	}, s;
}
function Ld(e, t, n) {
	var r = null, i = Cd(!0), a = null, o = Nd, s = null, c = Ad(l);
	e = typeof e == "function" ? e : e === void 0 ? Pd : Cd(+e), t = typeof t == "function" ? t : Cd(t === void 0 ? 0 : +t), n = typeof n == "function" ? n : n === void 0 ? Fd : Cd(+n);
	function l(l) {
		var u, d, f, p = (l = jd(l)).length, m, h = !1, g, _ = Array(p), v = Array(p);
		for (a ?? (s = o(g = c())), u = 0; u <= p; ++u) {
			if (!(u < p && i(m = l[u], u, l)) === h) {
				if (h = !h) d = u, s.areaStart(), s.lineStart();
				else {
					for (s.lineEnd(), s.lineStart(), f = u - 1; f >= d; --f) s.point(_[f], v[f]);
					s.lineEnd(), s.areaEnd();
				}
			}
			h && (_[u] = +e(m, u, l), v[u] = +t(m, u, l), s.point(r ? +r(m, u, l) : _[u], n ? +n(m, u, l) : v[u]));
		}
		if (g) return s = null, g + "" || null;
	}
	function u() {
		return Id().defined(i).curve(o).context(a);
	}
	return l.x = function(t) {
		return arguments.length ? (e = typeof t == "function" ? t : Cd(+t), r = null, l) : e;
	}, l.x0 = function(t) {
		return arguments.length ? (e = typeof t == "function" ? t : Cd(+t), l) : e;
	}, l.x1 = function(e) {
		return arguments.length ? (r = e == null ? null : typeof e == "function" ? e : Cd(+e), l) : r;
	}, l.y = function(e) {
		return arguments.length ? (t = typeof e == "function" ? e : Cd(+e), n = null, l) : t;
	}, l.y0 = function(e) {
		return arguments.length ? (t = typeof e == "function" ? e : Cd(+e), l) : t;
	}, l.y1 = function(e) {
		return arguments.length ? (n = e == null ? null : typeof e == "function" ? e : Cd(+e), l) : n;
	}, l.lineX0 = l.lineY0 = function() {
		return u().x(e).y(t);
	}, l.lineY1 = function() {
		return u().x(e).y(n);
	}, l.lineX1 = function() {
		return u().x(r).y(t);
	}, l.defined = function(e) {
		return arguments.length ? (i = typeof e == "function" ? e : Cd(!!e), l) : i;
	}, l.curve = function(e) {
		return arguments.length ? (o = e, a != null && (s = o(a)), l) : o;
	}, l.context = function(e) {
		return arguments.length ? (e == null ? a = s = null : s = o(a = e), l) : a;
	}, l;
}
zd(Nd);
function Rd(e) {
	this._curve = e;
}
Rd.prototype = {
	areaStart: function() {
		this._curve.areaStart();
	},
	areaEnd: function() {
		this._curve.areaEnd();
	},
	lineStart: function() {
		this._curve.lineStart();
	},
	lineEnd: function() {
		this._curve.lineEnd();
	},
	point: function(e, t) {
		this._curve.point(t * Math.sin(e), t * -Math.cos(e));
	}
};
function zd(e) {
	function t(t) {
		return new Rd(e(t));
	}
	return t._curve = e, t;
}
Ed(3), Ed(1 / 3) * 2;
var Bd = Td(Od / 10) / Td(7 * Od / 10);
Td(kd / 10) * Bd, -wd(kd / 10) * Bd, Ed(3), Ed(3), Ed(3) / 2, (1 / Ed(12) / 2 + 1) * 3;
function Vd() {}
function Hd(e, t, n) {
	e._context.bezierCurveTo((2 * e._x0 + e._x1) / 3, (2 * e._y0 + e._y1) / 3, (e._x0 + 2 * e._x1) / 3, (e._y0 + 2 * e._y1) / 3, (e._x0 + 4 * e._x1 + t) / 6, (e._y0 + 4 * e._y1 + n) / 6);
}
function Ud(e) {
	this._context = e;
}
Ud.prototype = {
	areaStart: function() {
		this._line = 0;
	},
	areaEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._x0 = this._x1 = this._y0 = this._y1 = NaN, this._point = 0;
	},
	lineEnd: function() {
		switch (this._point) {
			case 3: Hd(this, this._x1, this._y1);
			case 2: this._context.lineTo(this._x1, this._y1);
		}
		(this._line || this._line !== 0 && this._point === 1) && this._context.closePath(), this._line = 1 - this._line;
	},
	point: function(e, t) {
		switch (e = +e, t = +t, this._point) {
			case 0:
				this._point = 1, this._line ? this._context.lineTo(e, t) : this._context.moveTo(e, t);
				break;
			case 1:
				this._point = 2;
				break;
			case 2: this._point = 3, this._context.lineTo((5 * this._x0 + this._x1) / 6, (5 * this._y0 + this._y1) / 6);
			default: Hd(this, e, t);
		}
		this._x0 = this._x1, this._x1 = e, this._y0 = this._y1, this._y1 = t;
	}
};
function Wd(e, t) {
	this._basis = new Ud(e), this._beta = t;
}
Wd.prototype = {
	lineStart: function() {
		this._x = [], this._y = [], this._basis.lineStart();
	},
	lineEnd: function() {
		var e = this._x, t = this._y, n = e.length - 1;
		if (n > 0) for (var r = e[0], i = t[0], a = e[n] - r, o = t[n] - i, s = -1, c; ++s <= n;) c = s / n, this._basis.point(this._beta * e[s] + (1 - this._beta) * (r + c * a), this._beta * t[s] + (1 - this._beta) * (i + c * o));
		this._x = this._y = null, this._basis.lineEnd();
	},
	point: function(e, t) {
		this._x.push(+e), this._y.push(+t);
	}
}, (function e(t) {
	function n(e) {
		return t === 1 ? new Ud(e) : new Wd(e, t);
	}
	return n.beta = function(t) {
		return e(+t);
	}, n;
})(.85);
function Gd(e, t, n) {
	e._context.bezierCurveTo(e._x1 + e._k * (e._x2 - e._x0), e._y1 + e._k * (e._y2 - e._y0), e._x2 + e._k * (e._x1 - t), e._y2 + e._k * (e._y1 - n), e._x2, e._y2);
}
function Kd(e, t) {
	this._context = e, this._k = (1 - t) / 6;
}
Kd.prototype = {
	areaStart: function() {
		this._line = 0;
	},
	areaEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._x0 = this._x1 = this._x2 = this._y0 = this._y1 = this._y2 = NaN, this._point = 0;
	},
	lineEnd: function() {
		switch (this._point) {
			case 2:
				this._context.lineTo(this._x2, this._y2);
				break;
			case 3: Gd(this, this._x1, this._y1);
		}
		(this._line || this._line !== 0 && this._point === 1) && this._context.closePath(), this._line = 1 - this._line;
	},
	point: function(e, t) {
		switch (e = +e, t = +t, this._point) {
			case 0:
				this._point = 1, this._line ? this._context.lineTo(e, t) : this._context.moveTo(e, t);
				break;
			case 1:
				this._point = 2, this._x1 = e, this._y1 = t;
				break;
			case 2: this._point = 3;
			default: Gd(this, e, t);
		}
		this._x0 = this._x1, this._x1 = this._x2, this._x2 = e, this._y0 = this._y1, this._y1 = this._y2, this._y2 = t;
	}
}, (function e(t) {
	function n(e) {
		return new Kd(e, t);
	}
	return n.tension = function(t) {
		return e(+t);
	}, n;
})(0);
function qd(e, t) {
	this._context = e, this._k = (1 - t) / 6;
}
qd.prototype = {
	areaStart: Vd,
	areaEnd: Vd,
	lineStart: function() {
		this._x0 = this._x1 = this._x2 = this._x3 = this._x4 = this._x5 = this._y0 = this._y1 = this._y2 = this._y3 = this._y4 = this._y5 = NaN, this._point = 0;
	},
	lineEnd: function() {
		switch (this._point) {
			case 1:
				this._context.moveTo(this._x3, this._y3), this._context.closePath();
				break;
			case 2:
				this._context.lineTo(this._x3, this._y3), this._context.closePath();
				break;
			case 3: this.point(this._x3, this._y3), this.point(this._x4, this._y4), this.point(this._x5, this._y5);
		}
	},
	point: function(e, t) {
		switch (e = +e, t = +t, this._point) {
			case 0:
				this._point = 1, this._x3 = e, this._y3 = t;
				break;
			case 1:
				this._point = 2, this._context.moveTo(this._x4 = e, this._y4 = t);
				break;
			case 2:
				this._point = 3, this._x5 = e, this._y5 = t;
				break;
			default: Gd(this, e, t);
		}
		this._x0 = this._x1, this._x1 = this._x2, this._x2 = e, this._y0 = this._y1, this._y1 = this._y2, this._y2 = t;
	}
}, (function e(t) {
	function n(e) {
		return new qd(e, t);
	}
	return n.tension = function(t) {
		return e(+t);
	}, n;
})(0);
function Jd(e, t) {
	this._context = e, this._k = (1 - t) / 6;
}
Jd.prototype = {
	areaStart: function() {
		this._line = 0;
	},
	areaEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._x0 = this._x1 = this._x2 = this._y0 = this._y1 = this._y2 = NaN, this._point = 0;
	},
	lineEnd: function() {
		(this._line || this._line !== 0 && this._point === 3) && this._context.closePath(), this._line = 1 - this._line;
	},
	point: function(e, t) {
		switch (e = +e, t = +t, this._point) {
			case 0:
				this._point = 1;
				break;
			case 1:
				this._point = 2;
				break;
			case 2:
				this._point = 3, this._line ? this._context.lineTo(this._x2, this._y2) : this._context.moveTo(this._x2, this._y2);
				break;
			case 3: this._point = 4;
			default: Gd(this, e, t);
		}
		this._x0 = this._x1, this._x1 = this._x2, this._x2 = e, this._y0 = this._y1, this._y1 = this._y2, this._y2 = t;
	}
}, (function e(t) {
	function n(e) {
		return new Jd(e, t);
	}
	return n.tension = function(t) {
		return e(+t);
	}, n;
})(0);
function Yd(e, t, n) {
	var r = e._x1, i = e._y1, a = e._x2, o = e._y2;
	if (e._l01_a > Dd) {
		var s = 2 * e._l01_2a + 3 * e._l01_a * e._l12_a + e._l12_2a, c = 3 * e._l01_a * (e._l01_a + e._l12_a);
		r = (r * s - e._x0 * e._l12_2a + e._x2 * e._l01_2a) / c, i = (i * s - e._y0 * e._l12_2a + e._y2 * e._l01_2a) / c;
	}
	if (e._l23_a > Dd) {
		var l = 2 * e._l23_2a + 3 * e._l23_a * e._l12_a + e._l12_2a, u = 3 * e._l23_a * (e._l23_a + e._l12_a);
		a = (a * l + e._x1 * e._l23_2a - t * e._l12_2a) / u, o = (o * l + e._y1 * e._l23_2a - n * e._l12_2a) / u;
	}
	e._context.bezierCurveTo(r, i, a, o, e._x2, e._y2);
}
function Xd(e, t) {
	this._context = e, this._alpha = t;
}
Xd.prototype = {
	areaStart: function() {
		this._line = 0;
	},
	areaEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._x0 = this._x1 = this._x2 = this._y0 = this._y1 = this._y2 = NaN, this._l01_a = this._l12_a = this._l23_a = this._l01_2a = this._l12_2a = this._l23_2a = this._point = 0;
	},
	lineEnd: function() {
		switch (this._point) {
			case 2:
				this._context.lineTo(this._x2, this._y2);
				break;
			case 3: this.point(this._x2, this._y2);
		}
		(this._line || this._line !== 0 && this._point === 1) && this._context.closePath(), this._line = 1 - this._line;
	},
	point: function(e, t) {
		if (e = +e, t = +t, this._point) {
			var n = this._x2 - e, r = this._y2 - t;
			this._l23_a = Math.sqrt(this._l23_2a = (n * n + r * r) ** +this._alpha);
		}
		switch (this._point) {
			case 0:
				this._point = 1, this._line ? this._context.lineTo(e, t) : this._context.moveTo(e, t);
				break;
			case 1:
				this._point = 2;
				break;
			case 2: this._point = 3;
			default: Yd(this, e, t);
		}
		this._l01_a = this._l12_a, this._l12_a = this._l23_a, this._l01_2a = this._l12_2a, this._l12_2a = this._l23_2a, this._x0 = this._x1, this._x1 = this._x2, this._x2 = e, this._y0 = this._y1, this._y1 = this._y2, this._y2 = t;
	}
}, (function e(t) {
	function n(e) {
		return t ? new Xd(e, t) : new Kd(e, 0);
	}
	return n.alpha = function(t) {
		return e(+t);
	}, n;
})(.5);
function Zd(e, t) {
	this._context = e, this._alpha = t;
}
Zd.prototype = {
	areaStart: Vd,
	areaEnd: Vd,
	lineStart: function() {
		this._x0 = this._x1 = this._x2 = this._x3 = this._x4 = this._x5 = this._y0 = this._y1 = this._y2 = this._y3 = this._y4 = this._y5 = NaN, this._l01_a = this._l12_a = this._l23_a = this._l01_2a = this._l12_2a = this._l23_2a = this._point = 0;
	},
	lineEnd: function() {
		switch (this._point) {
			case 1:
				this._context.moveTo(this._x3, this._y3), this._context.closePath();
				break;
			case 2:
				this._context.lineTo(this._x3, this._y3), this._context.closePath();
				break;
			case 3: this.point(this._x3, this._y3), this.point(this._x4, this._y4), this.point(this._x5, this._y5);
		}
	},
	point: function(e, t) {
		if (e = +e, t = +t, this._point) {
			var n = this._x2 - e, r = this._y2 - t;
			this._l23_a = Math.sqrt(this._l23_2a = (n * n + r * r) ** +this._alpha);
		}
		switch (this._point) {
			case 0:
				this._point = 1, this._x3 = e, this._y3 = t;
				break;
			case 1:
				this._point = 2, this._context.moveTo(this._x4 = e, this._y4 = t);
				break;
			case 2:
				this._point = 3, this._x5 = e, this._y5 = t;
				break;
			default: Yd(this, e, t);
		}
		this._l01_a = this._l12_a, this._l12_a = this._l23_a, this._l01_2a = this._l12_2a, this._l12_2a = this._l23_2a, this._x0 = this._x1, this._x1 = this._x2, this._x2 = e, this._y0 = this._y1, this._y1 = this._y2, this._y2 = t;
	}
}, (function e(t) {
	function n(e) {
		return t ? new Zd(e, t) : new qd(e, 0);
	}
	return n.alpha = function(t) {
		return e(+t);
	}, n;
})(.5);
function Qd(e, t) {
	this._context = e, this._alpha = t;
}
Qd.prototype = {
	areaStart: function() {
		this._line = 0;
	},
	areaEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._x0 = this._x1 = this._x2 = this._y0 = this._y1 = this._y2 = NaN, this._l01_a = this._l12_a = this._l23_a = this._l01_2a = this._l12_2a = this._l23_2a = this._point = 0;
	},
	lineEnd: function() {
		(this._line || this._line !== 0 && this._point === 3) && this._context.closePath(), this._line = 1 - this._line;
	},
	point: function(e, t) {
		if (e = +e, t = +t, this._point) {
			var n = this._x2 - e, r = this._y2 - t;
			this._l23_a = Math.sqrt(this._l23_2a = (n * n + r * r) ** +this._alpha);
		}
		switch (this._point) {
			case 0:
				this._point = 1;
				break;
			case 1:
				this._point = 2;
				break;
			case 2:
				this._point = 3, this._line ? this._context.lineTo(this._x2, this._y2) : this._context.moveTo(this._x2, this._y2);
				break;
			case 3: this._point = 4;
			default: Yd(this, e, t);
		}
		this._l01_a = this._l12_a, this._l12_a = this._l23_a, this._l01_2a = this._l12_2a, this._l12_2a = this._l23_2a, this._x0 = this._x1, this._x1 = this._x2, this._x2 = e, this._y0 = this._y1, this._y1 = this._y2, this._y2 = t;
	}
}, (function e(t) {
	function n(e) {
		return t ? new Qd(e, t) : new Jd(e, 0);
	}
	return n.alpha = function(t) {
		return e(+t);
	}, n;
})(.5);
function $d(e) {
	return e < 0 ? -1 : 1;
}
function ef(e, t, n) {
	var r = e._x1 - e._x0, i = t - e._x1, a = (e._y1 - e._y0) / (r || i < 0 && -0), o = (n - e._y1) / (i || r < 0 && -0), s = (a * i + o * r) / (r + i);
	return ($d(a) + $d(o)) * Math.min(Math.abs(a), Math.abs(o), .5 * Math.abs(s)) || 0;
}
function tf(e, t) {
	var n = e._x1 - e._x0;
	return n ? (3 * (e._y1 - e._y0) / n - t) / 2 : t;
}
function nf(e, t, n) {
	var r = e._x0, i = e._y0, a = e._x1, o = e._y1, s = (a - r) / 3;
	e._context.bezierCurveTo(r + s, i + s * t, a - s, o - s * n, a, o);
}
function rf(e) {
	this._context = e;
}
rf.prototype = {
	areaStart: function() {
		this._line = 0;
	},
	areaEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._x0 = this._x1 = this._y0 = this._y1 = this._t0 = NaN, this._point = 0;
	},
	lineEnd: function() {
		switch (this._point) {
			case 2:
				this._context.lineTo(this._x1, this._y1);
				break;
			case 3: nf(this, this._t0, tf(this, this._t0));
		}
		(this._line || this._line !== 0 && this._point === 1) && this._context.closePath(), this._line = 1 - this._line;
	},
	point: function(e, t) {
		var n = NaN;
		if (e = +e, t = +t, e !== this._x1 || t !== this._y1) {
			switch (this._point) {
				case 0:
					this._point = 1, this._line ? this._context.lineTo(e, t) : this._context.moveTo(e, t);
					break;
				case 1:
					this._point = 2;
					break;
				case 2:
					this._point = 3, nf(this, tf(this, n = ef(this, e, t)), n);
					break;
				default: nf(this, this._t0, n = ef(this, e, t));
			}
			this._x0 = this._x1, this._x1 = e, this._y0 = this._y1, this._y1 = t, this._t0 = n;
		}
	}
}, Object.create(rf.prototype).point = function(e, t) {
	rf.prototype.point.call(this, t, e);
};
function af(e) {
	return new rf(e);
}
// src/lib/context-river/reported-input.ts
function of(e, t) {
	if (e.analysis.displayWeightUnit === "unavailable" || t.stopReason?.endsWith("-aggregate") || t.reportedUsageCompleteness !== "complete") return null;
	let n = t.reportedPromptTokens, r = t.tokenAnalysis.calculatedVisibleTokens;
	return n === null || r === null || !t.tokenizationProfileId || !Number.isSafeInteger(n) || n < 0 || !Number.isSafeInteger(r) || r < 0 ? null : {
		callIndex: t.index,
		reconstructed: r,
		reported: n,
		gap: Math.max(0, n - r)
	};
}
function sf(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let r of t) {
		let t = e.callByIndex.get(r.callIndex), i = t ? of(e, t) : null;
		!i || !Number.isSafeInteger(r.totalDisplayWeight) || r.totalDisplayWeight < 0 || r.totalDisplayWeight !== i.reconstructed || n.set(i.callIndex, i);
	}
	return n;
}
function cf(e) {
	let t = [], n = null, r = 0;
	for (let i of e.analysis.modelCalls) {
		let a = of(e, i);
		a && (a.reconstructed > a.reported && (r += 1), n = Math.max(n ?? 0, a.gap), a.reported > 0 && t.push(a.gap / a.reported));
	}
	t.sort((e, t) => e - t);
	let i = Math.floor(t.length / 2);
	return {
		comparedCalls: t.length,
		medianGapShare: t.length === 0 ? null : t.length % 2 == 1 ? t[i] : (t[i - 1] + t[i]) / 2,
		maximumGap: n,
		estimateAboveReportedCalls: r
	};
}
function lf(e, t) {
	return e.map((e) => ({
		...e,
		totalDisplayWeight: Math.max(e.totalDisplayWeight, t.get(e.callIndex)?.reported ?? 0)
	}));
}
function uf(e) {
	return new Set(e.analysis.compactions.flatMap((t) => {
		let { separateCall: n } = Iu(e, t);
		return n === null ? [t.beforeModelCall] : [n, t.beforeModelCall];
	}));
}
function df(e, t, n, r, i = /* @__PURE__ */ new Set()) {
	let a = [], o = null;
	for (let [n, r] of e.entries()) {
		let s = t.get(r.callIndex);
		if (!s) {
			o = null;
			continue;
		}
		(!o || i.has(r.callIndex)) && (o = [], a.push(o));
		let c = e[n - 1], l = e[n + 1], u = Math.max(0, Math.min(6, c ? (r.x - c.x) / 2 : 1e400, l ? (l.x - r.x) / 2 : 1e400));
		o.push({
			x: r.x,
			halfWidth: u,
			reported: s.reported,
			gap: s.gap
		});
	}
	let s = n.height - n.margin.bottom, c = Math.max(0, s - n.margin.top), l = (e) => s - c * e / Math.max(1, r), u = Id().x((e) => e.x).y((e) => l(e.reported)).curve(Nd), d = Ld().x((e) => e.x).y0(s).y1((e) => l(e.reported)).curve(Nd);
	return a.map((e) => {
		let t = e.length === 1 ? [{
			...e[0],
			x: Math.max(n.margin.left, e[0].x - e[0].halfWidth)
		}, {
			...e[0],
			x: Math.min(n.width - n.margin.right, e[0].x + e[0].halfWidth)
		}] : e;
		return {
			line: u(t) ?? "",
			fill: e.some((e) => e.gap > 0) ? d(t) ?? "" : ""
		};
	});
}
// src/lib/analysis-validation.ts
var $ = class extends Error {
	constructor(e) {
		super(e), this.name = "AnalysisValidationError";
	}
};
function ff(e, t) {
	if (new Set(e).size !== e.length) throw new $(`Duplicate ${t}`);
}
function pf(e, t) {
	if (e !== null && (!Number.isSafeInteger(e) || e < 0)) throw new $(`${t} is not a safe non-negative integer`);
}
// src/lib/reconstruction.ts
var mf = "Showing what the chat session file recorded. Per-call timing and detailed token usage are unavailable; system prompt and tool definition details may be incomplete.", hf = {
	traceRecordsUnavailable: {
		title: "No matching call traces",
		detail: mf
	},
	traceRecordsIncomplete: {
		title: "Some calls have no matching trace",
		detail: "For those calls, the chat session file supplies what it recorded. Timing and detailed token usage are unavailable, and system prompt and tool definition details may be incomplete."
	},
	traceRecordsUnreadable: {
		title: "Could not read the VS Code Copilot Chat trace database",
		detail: mf
	}
};
function gf(e) {
	let t = e.reconstruction?.explanationCodes ?? [];
	for (let e of [
		"traceRecordsUnreadable",
		"traceRecordsUnavailable",
		"traceRecordsIncomplete"
	]) if (t.includes(e)) return {
		...hf[e],
		unreadable: e === "traceRecordsUnreadable"
	};
	return null;
}
var _f = {
	missingHistoricalSystemPrompt: "Historical system instructions are not recorded completely.",
	missingHistoricalToolDefinitions: "Historical tool declarations are not recorded completely.",
	unrecordedRequestTransforms: "Plugins and provider request transformations may not be recorded.",
	unknownOutputAccounting: "Output/reasoning overlap is unverified; recorded counters are kept separate.",
	unknownCompactionPrompt: "The exact prompt used to generate a compaction summary is not recorded.",
	unpairedCompactionSummary: "A summary has no matching compaction marker; no history reset was inferred.",
	ambiguousPruningBoundary: "A tool-result pruning boundary cannot be ordered precisely against a call.",
	unsupportedContent: "Some recorded content or attachments cannot be projected into model context.",
	storageGenerationSelection: "One storage generation was selected using recorded recency and projection availability.",
	aggregatedCompactionUsage: "A compaction billing record may aggregate multiple requests; request count and input exposure are unknown.",
	missingCompactionUsage: "Some compaction records have no request usage; session usage totals may be incomplete.",
	projectedRequestBoundaries: "Migrated assistant records may omit original request boundaries or include synthetic attempts.",
	unrecordedHarnessCalls: "The agent's own model calls, such as title generation and compaction, are not recorded.",
	inferredUnsentHistory: "A forked or spawned thread's first call reported far less input than its parent's history, so the oldest inherited items are shown as not sent. Where that history ends was inferred from usage.",
	inferredContextReset: "At the start of a turn the reported input fell far below the calculated context with no compaction recorded, so the earlier conversation is shown as reset. This was inferred from usage.",
	unverifiedCompactionRetention: "A compaction does not record which recent messages it kept; only its summary is carried forward.",
	unrenderedAttachments: "Some context the agent added was recorded without its text, so its size is unknown.",
	unrecordedRounds: "A request that was stopped or interrupted recorded its model calls as one, so its calls' context and output are not split.",
	traceRecordsIncomplete: hf.traceRecordsIncomplete.title + ". " + hf.traceRecordsIncomplete.detail,
	traceRecordsUnavailable: hf.traceRecordsUnavailable.title + ". Showing what the chat session file recorded. Per-call timing and detailed token usage are unavailable; system prompt and tool definition details may be incomplete.",
	traceRecordsUnreadable: hf.traceRecordsUnreadable.title + ". Showing what the chat session file recorded. Per-call timing and detailed token usage are unavailable; system prompt and tool definition details may be incomplete.",
	subagentCallsNotShown: "Subagents' model calls are recorded in the session's file but are not shown.",
	repairedCompactionLink: "A compaction marker named a later or missing record as its predecessor; the conversation was continued from the record before the marker."
};
function vf(e) {
	let t = e.reconstruction;
	if (t !== void 0 && (!t || t.status !== "partial" || !Array.isArray(t.explanationCodes) || t.explanationCodes.length === 0 || t.explanationCodes.length > 32 || t.explanationCodes.some((e) => typeof e != "string" || !Object.prototype.hasOwnProperty.call(_f, e)) || new Set(t.explanationCodes).size !== t.explanationCodes.length)) throw new $("Analysis has invalid source reconstruction coverage");
}
// src/lib/estimate-quality.ts
var yf = .02, bf = .1, xf = {
	modelTokenizer: "Tokens are counted with the model's own tokenizer.",
	apiSerializationEstimate: "Tokens are counted with a reconstruction of the model's tokenizer, and the request format around them is estimated.",
	characterHeuristic: "Some tokens are estimated from character counts."
}, Sf = {
	tokenizationDisabled: "Token counting is turned off for this server.",
	"one-or-more-context-items-unavailable": "Some context items have no content to count."
};
function Cf(e) {
	let { session: t } = e.analysis;
	if (t.reconciliationComparableCalls > 0 && t.medianAbsoluteResidualPercent !== null) {
		let e = t.medianAbsoluteResidualPercent;
		return {
			share: e,
			lead: `On median, the River's totals differ from the input the provider reported by ${ic(e)}, across ${Q(t.reconciliationComparableCalls)} calls.`
		};
	}
	let n = cf(e);
	if (n.medianGapShare === null) return null;
	let r = n.maximumGap === null ? "" : ` The largest gap is ${Z(n.maximumGap)} tokens.`;
	return {
		share: n.medianGapShare,
		lead: `On median, the River's totals differ from the input the provider reported by ${ic(n.medianGapShare)}, across ${Q(n.comparedCalls)} calls.${r}`
	};
}
function wf(e) {
	let [t, ...n] = e.modelCalls;
	return !t || n.length === 0 ? /* @__PURE__ */ new Set() : new Set(t.tokenAnalysis.explanationCodes.filter((e) => n.every((t) => t.tokenAnalysis.explanationCodes.includes(e))));
}
function Tf(e, t) {
	return e === "heuristicTokenizer" || e === "estimatedProviderSerialization" || e === "knownFramingOverheadAvailable" ? !0 : e === "missingSystemPrompt" || e === "missingToolDefinitions" ? t.contextItems.some((e) => e.kind === "unrecordedContext") || (t.reconstruction?.explanationCodes ?? []).some((e) => e.startsWith("missingHistorical")) : !1;
}
function Ef(e) {
	let { analysis: t } = e, { tokenAnalysis: n } = t, r = (t.reconstruction?.explanationCodes ?? []).map((e) => _f[e]).filter((e) => !!e);
	if (t.displayWeightUnit === "unavailable") {
		let e = Sf[n.fallbackReason ?? ""];
		return {
			level: "unavailable",
			label: "Estimates: unavailable",
			lead: "Token sizes aren't available for this session, so the River shows every item at the same placeholder size.",
			reasons: e ? [e, ...r] : r
		};
	}
	t.contextItems.some((e) => e.kind === "unrecordedContext") && r.push("Content the agent does not record, such as the system prompt and tool definitions, is measured from reported usage as \"Unrecorded request context\".");
	let i = n.itemEstimateCoverage;
	i.partialItems > 0 && r.push(`${Q(i.partialItems)} of ${Q(i.totalItems)} items have only part of their content counted.`), i.unavailableItems > 0 && r.push(`${Q(i.unavailableItems)} of ${Q(i.totalItems)} items could not be counted.`);
	let a = Object.keys(n.tokenizerMethods);
	for (let e of a) {
		let t = xf[e];
		t && r.push(t);
	}
	for (let e of wf(t)) {
		let n = el(e);
		n && !Tf(e, t) && r.push(`${n.title}.${n.impact ? ` ${n.impact}` : ""}`);
	}
	let o = Cf(e), s, c;
	if (o) s = o.share <= yf ? "good" : o.share <= bf ? "partial" : "rough", c = o.lead;
	else {
		let e = i.partialItems === 0 && i.unavailableItems === 0;
		s = a.includes("characterHeuristic") ? "rough" : e && a.every((e) => e === "modelTokenizer") ? "good" : "partial", c = "No call has reported input to compare against, so this is based on how the tokens were counted.";
	}
	return {
		level: s,
		label: `Estimates: ${s}`,
		lead: c,
		reasons: r
	};
}
// src/lib/economics-policy.ts
var Df = {
	"anthropic-messages-cache-v1": {
		provider: "anthropic",
		api: "anthropic-messages",
		cacheWriteStatus: "reported",
		hasFreshRatio: !0,
		hasWriteRatio: !0,
		inputCategory: "fresh"
	},
	"github-copilot-messages-cache-v1": {
		provider: "github-copilot",
		api: "anthropic-messages",
		cacheWriteStatus: "reported",
		hasFreshRatio: !0,
		hasWriteRatio: !0,
		inputCategory: "fresh"
	},
	"github-copilot-responses-cache-v1": {
		provider: "github-copilot",
		api: "openai-responses",
		cacheWriteStatus: "reported",
		hasFreshRatio: !0,
		hasWriteRatio: !0,
		inputCategory: "fresh"
	},
	"openai-completions-cache-v1": {
		provider: "openai",
		api: "openai-completions",
		cacheWriteStatus: "notReported",
		hasFreshRatio: !0,
		hasWriteRatio: !1,
		inputCategory: "uncached"
	},
	"openai-responses-cache-read-v1": {
		provider: "openai",
		api: "openai-responses",
		cacheWriteStatus: "notRetainedByPi",
		hasFreshRatio: !1,
		hasWriteRatio: !1,
		inputCategory: "nonRead"
	},
	"openai-codex-responses-cache-read-v1": {
		provider: "openai-codex",
		api: "openai-codex-responses",
		cacheWriteStatus: "notRetainedByPi",
		hasFreshRatio: !1,
		hasWriteRatio: !1,
		inputCategory: "nonRead"
	}
};
function Of(e) {
	return typeof e == "string" && Object.prototype.hasOwnProperty.call(Df, e) ? Df[e] : void 0;
}
// src/lib/cache-share.ts
function kf(e, t) {
	return e.economics.cacheReadMeasured ?? ((e.usage.cacheRead ?? 0) > 0 || t === "pi" || t === "claude-code");
}
function Af(e, t) {
	if (!e || e.usage.placeholder || !kf(e, t)) return null;
	let { cacheReadRatio: n, promptTokens: r, usageCompleteness: i, policyId: a } = e.economics, o = e.usage.cacheRead;
	return !Of(a) || i !== "complete" || !r || r < 0 || n == null || !Number.isFinite(n) || o == null || o < 0 || o > r || o === 0 != (n === 0) ? null : {
		ratio: n,
		reads: o,
		prompt: r
	};
}
function jf(e, t, n) {
	let r = e?.economics.cacheRatioDiscontinuity;
	return r && Af(e, t) && Af(n.get(r.previousCallIndex), t) ? r : null;
}
function Mf(e) {
	return e > 0 && e < 5e-4 ? "<0.1%" : ac(e);
}
// src/lib/cost-basis.ts
var Nf = "$0 usually means the agent had no price for the model, such as on a subscription login.", Pf = {
	piModelRates: {
		label: "Cost recorded by Pi",
		totalLabel: "Total cost recorded by Pi",
		promptLabel: "Input cost recorded by Pi",
		componentPrefix: "Pi-rate",
		basisLabel: "Configured Pi model rates",
		note: `Pi records cost using its configured model rates. ${Nf}`
	},
	sourceModelRates: {
		label: "Cost recorded by the agent",
		totalLabel: "Total cost recorded by the agent",
		promptLabel: "Input cost recorded by the agent",
		componentPrefix: "Agent rate",
		basisLabel: "Model rates set by the agent",
		note: `The agent records cost using its configured model rates. ${Nf}`
	},
	providerReported: {
		label: "Provider-reported cost",
		totalLabel: "Provider-reported cost total",
		promptLabel: "Provider-reported prompt cost",
		componentPrefix: "Reported",
		basisLabel: "Provider-reported",
		note: "The provider reported these costs."
	},
	unknown: {
		label: "Reported cost",
		totalLabel: "Reported cost total",
		promptLabel: "Reported prompt cost",
		componentPrefix: "Reported",
		basisLabel: "Not identified",
		note: "The cost basis is not identified."
	}
}, Ff = {
	...Pf.unknown,
	basisLabel: "None: Claude Code records no cost",
	note: "Claude Code records token usage but no cost for each call, so costs are calculated from the price table."
}, If = {
	...Pf.unknown,
	basisLabel: "None: Codex records no cost",
	note: "Codex records token usage but no cost for each call, so costs are calculated from the price table."
}, Lf = {
	...Pf.unknown,
	label: "Cost recorded by VS Code Copilot Chat",
	totalLabel: "Total cost recorded by VS Code Copilot Chat",
	basisLabel: "Copilot credits, at $0.01 a credit",
	note: "VS Code Copilot Chat records what it charged for each call in credits, in its trace database, and for each request in the session file. Calls without a record are priced from the price table."
}, Rf = {
	...Lf,
	label: "Cost recorded by Copilot app and CLI",
	totalLabel: "Total cost recorded by Copilot app and CLI",
	note: "Copilot app and CLI record what they charged for each call in credits, in the session file. Calls without a record are priced from the price table."
};
function zf(e, t) {
	return t === "claude-code" ? Ff : t === "codex" ? If : t === "vscode-copilot" ? Lf : t === "copilot" ? Rf : Pf[e] ?? Pf.unknown;
}
function Bf(e) {
	return e === "pi";
}
// src/lib/economics.ts
var Vf = {
	providerUsageIncomplete: {
		title: "Prompt usage is incomplete",
		impact: "A required bucket is missing or could not be summed, so no cache ratios are derived."
	},
	providerUsageMissing: {
		title: "Prompt usage is missing",
		impact: "This call has no persisted prompt buckets for its audited provider/API policy."
	},
	unexpectedCacheWriteBucket: {
		title: "Unexpected cache-write bucket",
		impact: "This normalized call has a nonzero write bucket outside the audited OpenAI policy, so its ratios are withheld."
	},
	cacheWriteNotReported: {
		title: "Cache writes are not separately reported",
		impact: "The audited API policy does not provide a separate cache-write ratio."
	},
	cacheWriteNotRetainedByPi: {
		title: "Pi did not retain cache-write detail",
		impact: "The adapter normalizes cache writes to zero and may drop upstream write tokens; this is not a measured zero."
	},
	cacheWriteTtlNotRetained: {
		title: "Cache-write lifetime is unavailable",
		impact: "The aggregate write count does not retain its TTL split, so a prompt-cost subtotal is omitted when writes exist."
	},
	piCostComponentsIncomplete: {
		title: "Cost components are incomplete",
		impact: "The available calculated total remains separate; no prompt-cost subtotal is inferred."
	},
	piCostMissing: {
		title: "Cost data is missing",
		impact: "No persisted cost components are available for this call."
	},
	piCostTotalDiffersFromComponents: {
		title: "Cost total differs from its components",
		impact: "The persisted total and component values are kept independently; neither is balanced or reassigned."
	},
	unsupportedEconomicsPolicy: {
		title: "Provider/API policy is unsupported",
		impact: "Raw usage remains visible, but no cache ratios or cost-component interpretation is derived."
	}
};
function Hf(e, t = "piModelRates", n = "pi") {
	if (e === "unknownCostBasis" && n === "claude-code") return {
		title: "Claude Code records no cost",
		impact: zf(t, n).note
	};
	if (e === "piModelRateCostBasis" || e === "sourceModelRateCostBasis" || e === "providerReportedCostBasis" || e === "unknownCostBasis") return t === "unknown" ? { title: "Cost basis is not identified" } : t === "providerReported" ? { title: "Cost was reported by the provider" } : {
		title: `Cost basis: ${zf(t).basisLabel}`,
		impact: Nf
	};
	if (!Object.prototype.hasOwnProperty.call(Vf, e)) return null;
	let r = Vf[e];
	if (e === "cacheWriteNotRetainedByPi" && !Bf(n)) return {
		title: "The agent did not record cache writes separately",
		impact: "The agent does not report cache writes separately. The zero in the log does not mean there were no writes."
	};
	if (e === "piCostComponentsIncomplete" || e === "piCostMissing" || e === "piCostTotalDiffersFromComponents") {
		let n = zf(t), i = n.label;
		return e === "piCostComponentsIncomplete" ? {
			title: `${i} components are incomplete`,
			impact: `The available ${n.totalLabel.toLowerCase()} remains separate; no prompt-cost subtotal is inferred.`
		} : e === "piCostMissing" ? {
			title: `${i} data is missing`,
			impact: "No persisted cost components are available for this call."
		} : {
			title: `${i} total differs from its components`,
			impact: r.impact
		};
	}
	return r;
}
// src/lib/agent-names.ts
var Uf = {
	pi: ["Pi"],
	opencode: ["OpenCode"],
	"claude-code": ["Claude Code"],
	codex: ["Codex"],
	copilot: ["Copilot app and CLI", "Copilot"],
	"vscode-copilot": ["VS Code Copilot Chat", "VS Code Copilot"]
};
function Wf(e) {
	return e !== void 0 && Object.prototype.hasOwnProperty.call(Uf, e) ? Uf[e] : void 0;
}
function Gf(e) {
	return Wf(e)?.[0] ?? "the agent";
}
// src/lib/cost-assessment.ts
function Kf(e, t) {
	return ["claude-code", "codex"].includes(t) && e.classificationRule === "billingModeTable";
}
function qf(e, t) {
	if (e.kind === "apiEquivalent" && Kf(e, t)) return "API rate";
	switch (e.kind) {
		case "recorded": return "Recorded";
		case "estimated": return "Estimated";
		case "apiEquivalent": return "Covered by a subscription";
		case "free": return "Free";
		default: return "Unknown";
	}
}
function Jf(e, t, n) {
	let r = n(e), i = t === null ? r : n(t);
	return r === i ? r : `${r}–${i}`;
}
function Yf(e) {
	return e.amount === null ? "Unknown" : Jf(e.amount, e.amountHigh, nc);
}
function Xf(e) {
	return e.low === null ? "Unknown" : Jf(e.low, e.high, rc);
}
var Zf = new Intl.DateTimeFormat("en-AU", {
	day: "numeric",
	month: "short",
	year: "numeric",
	timeZone: "UTC"
}), Qf = {
	documented: "date from the provider",
	firstObserved: "date first seen on the provider's pricing page",
	modelsDevCommit: "date recorded by models.dev, which may lag the provider"
};
function $f(e) {
	let t = e.rate;
	if (!t) return null;
	let n = t.validFrom ? `from ${Zf.format(new Date(t.validFrom))}` : "its first listed rate";
	return `${e.kind === "apiEquivalent" ? `${t.provider} API rate` : `${t.provider} rate`} for ${t.model}, ${n} (${Qf[t.startBasis]})`;
}
function ep(e, t) {
	return e.kind === "recorded" || e.recordedByHarness === null || e.amount !== null && e.amountHigh === null && e.recordedByHarness === e.amount ? null : `Recorded by ${Gf(t)}: ${nc(e.recordedByHarness)}`;
}
function tp(e, t) {
	let n = Gf(t);
	switch (e.classificationRule) {
		case "recordedCost": return t === "vscode-copilot" || t === "copilot" ? `Billed per token; this is what ${n} recorded charging, in credits at $0.01 each.` : `Billed per token; this is the cost ${n} recorded.`;
		case "billingModeTable": return Kf(e, t) ? `At ${t === "codex" ? "OpenAI" : "Anthropic"}'s API rate.` : e.billingMode === "subscription" ? "This provider is covered by a subscription, so this is what the call would have cost at the API rate." : e.kind === "free" ? "Billed per token, and the provider listed this model as free at the time." : `Billed per token. ${n} recorded no cost, so it is estimated at the provider's rate.`;
		case "opencodeZeroWithListedPrice": return "OpenCode recorded $0 although OpenAI listed a price, which happens when OpenCode signs in with a ChatGPT plan. Treated as a subscription: this is what the call would have cost at the API rate.";
		case "perTokenDefault": return e.kind === "free" ? "The provider listed this model as free at the time." : `${n} recorded no cost, so it is estimated at the provider's rate.`;
		case "failedAttempt": return "The attempt failed; its recorded zeros are not a measurement, so no cost is shown.";
		case "missingTime": return "The call has no time to choose a price by.";
		case "noPrice": return "No price is known for this model at the time.";
		case "missingUsage": return "Token counts needed to estimate the cost were not recorded.";
	}
}
var np = "A range because the agent did not record whether its output count already includes reasoning tokens.";
function rp(e, t) {
	let n = new Set(t.map(({ costAssessment: e }) => e.kind)), r = n.has("recorded"), i = n.has("estimated"), a = n.has("apiEquivalent"), o = i || a, s = o && !r ? "Estimated cost (USD)" : "Cost (USD)", c = [];
	if (r) {
		if (e === "copilot" || e === "vscode-copilot") c.push("Highwater values recorded Copilot credits at US$0.01 each.");
		else {
			let t = Gf(e);
			c.push(`${t} uses its configured model prices to record costs.`);
		}
	}
	return o && (e === "claude-code" || e === "codex") ? c.push("Estimated at API prices. Your subscription may cover this usage.") : (i && c.push("Highwater estimates missing or zero costs at API prices."), a && c.push("Subscription usage is shown at API prices.")), n.has("free") && c.push("Calls at a listed price of $0 count as free."), c.length || c.push("No call has a known or estimated cost."), {
		label: s,
		help: c.join(" "),
		showPrices: o || n.has("free"),
		estimated: i
	};
}
function ip(e, t) {
	return e?.amount == null ? "Unknown" : `${e.value}${t ? " (Partial)" : ""}`;
}
function ap(e) {
	let t = e.filter((e) => e.calls > 0), n = (e) => t.length && t.every((t) => t[e] !== null) ? t.reduce((t, n) => t + n[e], 0) : null;
	return {
		low: n("low"),
		high: n("high"),
		calls: t.reduce((e, t) => e + t.calls, 0)
	};
}
function op(e, t = !1) {
	let n = ap([e.billed, e.apiEquivalent]);
	return n.calls === 0 ? null : {
		amount: n.low,
		value: Xf(n),
		note: ((e) => `${e.toLocaleString("en-AU")} call${e === 1 ? "" : "s"}`)(n.calls),
		split: e.billed.calls > 0 && e.apiEquivalent.calls > 0 ? `${Xf(e.billed)} ${t ? "for per-token calls (includes estimates)" : "billed per token"} · ${Xf(e.apiEquivalent)} covered by a subscription` : null
	};
}
function sp(e) {
	let t = [];
	return e.unknownCalls > 0 && t.push(`${e.unknownCalls.toLocaleString("en-AU")} call${e.unknownCalls === 1 ? "" : "s"} without a price`), e.failedAttemptCalls > 0 && t.push(`${e.failedAttemptCalls.toLocaleString("en-AU")} failed attempt${e.failedAttemptCalls === 1 ? "" : "s"} not counted`), t.length ? t.join(" · ") : null;
}
// src/lib/recorded-usage.ts
var cp = {
	includesReasoning: "Recorded output includes reasoning",
	excludesReasoning: "Recorded output excludes reasoning",
	unknown: "Output/reasoning overlap not established"
};
function lp(e) {
	return cp[e];
}
function up(e) {
	let t = [{
		label: "Recorded output",
		value: e.placeholder ? "Unavailable" : e.recordedOutput === null ? "Not recorded" : Z(e.recordedOutput)
	}];
	return (e.reasoning !== null || e.placeholder?.reasoning != null) && t.push({
		label: "Recorded reasoning",
		value: e.placeholder ? "Unavailable" : Z(e.reasoning)
	}), t;
}
function dp(e) {
	let { recordedCalls: t, failedAttemptCalls: n, missingCalls: r } = e, i = t + n + r;
	if (i === 0 || t === i) return null;
	let a = [`${Q(t)} of ${Q(i)} calls`];
	return n > 0 && a.push(`${Q(n)} failed attempt${n === 1 ? "" : "s"} not recorded`), a.join(" · ");
}
// src/lib/components/ItemContribution.svelte
var fp = /* @__PURE__ */ W("<span class=\"track svelte-jx5fif\" aria-hidden=\"true\"><span class=\"fill svelte-jx5fif\"></span></span>"), pp = /* @__PURE__ */ W("<span class=\"unknown svelte-jx5fif\" aria-hidden=\"true\">Share unavailable</span>"), mp = /* @__PURE__ */ W("<span><!> <span class=\"detail svelte-jx5fif\"> </span></span>"), hp = {
	hash: "svelte-jx5fif",
	code: ".track.svelte-jx5fif {display:block;height:3px;margin-top:6px;overflow:hidden;border-radius:var(--radius-small);background:var(--separator);}.fill.svelte-jx5fif {display:block;height:100%;background:var(--secondary);}.unknown.svelte-jx5fif,\n  .detail.svelte-jx5fif {display:block;margin-top:5px;color:var(--secondary);font-size:var(--text-xs);font-weight:normal;}.detail.svelte-jx5fif {display:none;}button:focus .detail.svelte-jx5fif {display:block;}"
};
function gp(e, t) {
	Xe(t, !0), Ja(e, hp);
	var n = mp(), r = L(n), i = (e) => {
		var n = fp(), r = L(n);
		let i;
		M(n), V(() => i = $a(r, "", i, { width: `${t.value.share * 100}%` })), G(e, n);
	}, a = (e) => {
		G(e, pp());
	};
	q(r, (e) => {
		t.value.share === null ? e(a, -1) : e(i);
	});
	var o = B(r, 2), s = z(o, !0);
	M(n), V(() => {
		Y(o, "id", t.descriptionId), K(s, t.value.detail);
	}), G(e, n), Ze();
}
// src/lib/context-river/economics-track.ts
var _p = {
	cacheRead: {
		label: "Cache read",
		shortLabel: "Read"
	},
	cacheWrite: {
		label: "Cache write",
		shortLabel: "Write"
	},
	fresh: {
		label: "Fresh input",
		shortLabel: "Fresh"
	},
	uncached: {
		label: "Uncached input",
		shortLabel: "Uncached"
	},
	nonRead: {
		label: "Non-cache-read input",
		shortLabel: "Non-read"
	}
}, vp = [
	"cacheRead",
	"cacheWrite",
	"fresh",
	"uncached",
	"nonRead"
];
function yp(e, t) {
	return `Cache-read share ${e.direction === "drop" ? "dropped" : "rose"} from ${Mf(e.previousRatio)} on call ${e.previousCallIndex} to ${Mf(e.currentRatio)} on call ${t}`;
}
function bp(e) {
	return `${(e.delta * 100).toFixed(1)} percentage points`;
}
function xp(e) {
	let t = new Map(e.modelCalls.map((e) => [e.index, e])), n = e.modelCalls.map((n) => Cp(n, e, t));
	return {
		points: n,
		maximum: n.reduce((e, t) => t.status === "complete" || t.status === "zero" ? Math.max(e, t.promptTokens ?? 0) : e, 0),
		presentation: Sp(e, n)
	};
}
function Sp(e, t = e.modelCalls.map((t) => Cp(t, e))) {
	let n = [...new Set(e.modelCalls.map((e) => e.economics.policyId).filter((e) => e !== null && Of(e) !== void 0))], r = new Map(t.map((e) => [e.callIndex, e])), i = vp.flatMap((t) => {
		let i = n.filter((e) => {
			let n = Of(e);
			return t === "cacheRead" || t === n.inputCategory || t === "cacheWrite" && n.cacheWriteStatus === "reported";
		});
		if (i.length === 0) return [];
		let a = e.modelCalls.flatMap((e) => {
			if (!i.includes(e.economics.policyId ?? "")) return [];
			let t = r.get(e.index);
			return t ? [t] : [];
		}), o = a.length, s = a.filter((e) => (e.status === "complete" || e.status === "zero") && e.segments.some((e) => e.kind === t)).length, c = a.flatMap((e) => e.segments.filter((e) => e.kind === t).map((e) => e.value)), l = c.length > 0 && c.every((e) => e === 0), u = a.filter((e) => e.status === "missing").length, d = a.filter((e) => e.status === "partial").length, f = a.filter((e) => e.status === "unsupported").length, p;
		p = s === 0 ? f === o ? "unsupported" : u === o ? "missing" : u > 0 || d > 0 || f > 0 ? "partial" : "missing" : u > 0 || d > 0 || f > 0 || s < o ? "partial" : l ? "measuredZero" : "available";
		let m = t === "nonRead" ? "Read-only Responses policies cannot establish a separate fresh/write split." : "";
		return [{
			kind: t,
			label: _p[t].label,
			shortLabel: _p[t].shortLabel,
			applicablePolicyIds: i,
			availability: p,
			completeCalls: s,
			applicableCalls: o,
			note: m
		}];
	}), a = [], o = e.modelCalls.filter((e) => e.economics.policyId === null || e.economics.usageCompleteness === "unsupported").length;
	n.length === 0 ? a.push("No supported provider/API cache policy is available for this session.") : o > 0 && a.push(`${o} call${o === 1 ? "" : "s"} lack a supported cache interpretation; raw call details remain available.`), n.some((e) => Of(e)?.cacheWriteStatus === "notReported") && a.push("Chat Completions does not report cache writes separately; its input series is labeled uncached."), n.some((e) => Of(e)?.cacheWriteStatus === "notRetainedByPi") && a.push(Bf(e.session.source) ? "Read-only Responses policies: non-cache-read input may include writes; the audited Pi policy does not establish the write/fresh split." : "Read-only Responses policies: non-cache-read input may include writes; the source policy does not establish the write/fresh split.");
	let s = n.length > 1;
	return s && a.unshift("Categories vary by model/API."), {
		categories: i,
		applicablePolicyIds: n,
		mixedPolicy: s,
		summary: n.length === 0 ? "Cache categories unavailable under the retained provider/API policy." : s ? "Categories vary by model/API." : "Categories follow the audited provider/API policy.",
		notes: a
	};
}
function Cp(e, t, n) {
	let r = e.economics, i = (t, n) => ({
		callIndex: e.index,
		status: t,
		promptTokens: null,
		segments: [],
		shareSegments: [],
		shareStatus: "unavailable",
		shareDenominator: null,
		note: n,
		discontinuity: null
	});
	if (r.policyId === null || r.usageCompleteness === "unsupported") return i("unsupported", "Cache policy unsupported; raw fields remain in call details.");
	if (r.usageCompleteness === "missing") return i("missing", "Prompt usage is missing; this is not a numeric zero.");
	if (r.usageCompleteness !== "complete" || r.promptTokens === null) return i("partial", "Required prompt buckets are incomplete; no complete stack is shown.");
	let { input: a, cacheRead: o, cacheWrite: s } = e.usage;
	if (a === null || o === null) return i("partial", "Required normalized prompt buckets are incomplete.");
	let c = Of(r.policyId);
	if (!c) return i("unsupported", "Cache policy unsupported; raw fields remain in call details.");
	let l = t.session.source;
	if (e.usage.placeholder || r.promptTokens !== 0 && !Af(e, l)) return i("partial", "Cache-read share unavailable. See call details for recorded usage.");
	let u = [{
		kind: "cacheRead",
		label: "Cache read",
		value: o
	}], d = "";
	if (c.cacheWriteStatus === "reported") {
		if (s === null) return i("partial", "Recorded cache-write usage is incomplete.");
		u.push({
			kind: "cacheWrite",
			label: "Cache write",
			value: s
		});
	} else d = c.cacheWriteStatus === "notReported" ? "The audited Chat Completions target does not report a separate cache-write bucket." : Bf(t.session.source) ? "Non-cache-read input may include writes; Pi does not retain the write/fresh split." : "This total may include cache writes. The agent does not record how much is fresh input.";
	let f = c.inputCategory;
	u.push({
		kind: f,
		label: _p[f].label,
		value: a
	});
	let p = r.promptTokens === 0 ? "zero" : "complete", m = r.promptTokens === 0 ? "zeroPrompt" : "complete", h = r.promptTokens > 0 ? u.map((e) => ({
		...e,
		percentage: e.value / r.promptTokens * 100
	})) : [];
	return {
		callIndex: e.index,
		status: p,
		promptTokens: r.promptTokens,
		segments: u,
		shareSegments: h,
		shareStatus: m,
		shareDenominator: r.promptTokens,
		note: d,
		discontinuity: n ? jf(e, l, n) : null
	};
}
function wp(e) {
	let t = e.modelCalls.map(Tp);
	return {
		points: t,
		maximum: t.reduce((e, t) => t.status === "known" || t.status === "zero" ? Math.max(e, t.high ?? t.total ?? 0) : e, 0)
	};
}
function Tp(e) {
	let t = e.costAssessment, n = {
		callIndex: e.index,
		kind: t.kind,
		componentStatus: t.kind === "recorded" ? e.economics.costCompleteness : "complete"
	};
	if (t.amount !== null) return {
		...n,
		status: t.amount === 0 ? "zero" : "known",
		total: t.amount,
		high: t.amountHigh
	};
	let r = e.cost, i = r ? [
		r.input,
		r.output,
		r.cacheRead,
		r.cacheWrite
	].some((e) => e !== null) : !1;
	return {
		...n,
		status: i ? "partial" : "missing",
		total: null,
		high: null
	};
}
// src/lib/components/item-contribution.ts
function Ep(e, t) {
	let n = e.analysis.modelCalls, r = t ? n.findIndex((e) => e.index === t.index) : -1;
	return {
		added: Dp(e, t?.addedItemIds ?? [], t),
		dropped: Dp(e, t?.droppedItemIds ?? [], n[r - 1] ?? null)
	};
}
function Dp(e, t, n) {
	let r = /* @__PURE__ */ new Map(), i = 0, a = 0, o = !0;
	for (let s of t) {
		let t = n?.tokenizationProfileId ? e.itemById.get(s)?.tokenEstimates.find((e) => e.profileId === n.tokenizationProfileId) : void 0, c = t?.coverage === "unavailable" ? null : t?.tokens ?? null, l = c === null || t?.coverage !== "complete";
		l ? o = !1 : a += c, i += c ?? 0, r.set(s, {
			tokens: c,
			partial: l
		});
	}
	return {
		baseline: n,
		items: r,
		total: Number.isSafeInteger(i) ? i : null,
		complete: o,
		completeTotalOverflowed: !Number.isSafeInteger(a)
	};
}
function Op({ baseline: e, items: t, total: n, complete: r, completeTotalOverflowed: i }, a) {
	return new Map(Array.from(t, ([t, { tokens: o, partial: s }]) => {
		let c = r && n !== null && n > 0 && o !== null ? o / n : null, l = o === null ? "Token estimate unknown" : `${s ? "Partial estimate" : "Estimated"} ${Q(o)} tokens`, u = o === null ? "item estimate unavailable" : i ? `${a} token total exceeds supported numeric range` : r ? `${a} token total is zero` : `${a} token total incomplete or unavailable`;
		return [t, {
			share: c,
			detail: c === null ? `${l}; share unavailable${e ? ` for call ${e.index} (${u})` : " (no previous call)"}` : `${l}; ${ic(c)} of estimated ${a} tokens (call ${e.index})`
		}];
	}));
}
function kp(e, t) {
	return e.map((e, n) => ({
		id: e,
		position: n,
		tokens: t.get(e)?.tokens ?? null
	})).sort((e, t) => (t.tokens ?? -1) - (e.tokens ?? -1) || e.position - t.position).map((e) => e.id);
}
// src/lib/components/tool-summary.ts
function Ap(e) {
	let t = /* @__PURE__ */ new Map();
	for (let { name: n, failed: r } of e) {
		let e = t.get(n) ?? {
			name: n,
			count: 0,
			failed: !1
		};
		e.count++, e.failed ||= r, t.set(n, e);
	}
	return [...t.values()];
}
// src/lib/components/call-timing.ts
var jp = "The rate is reported output, including reasoning, over that time.";
function Mp(e, t) {
	switch (e) {
		case "vscode-copilot-trace-spans": return `From when VS Code Copilot Chat sent the request to the end of the response, according to its trace. ${jp}`;
		case "copilot-usage-duration": return `From the request to the end of the response, as recorded by Copilot app and CLI. ${jp}`;
		case "pi-message-timestamps": return `From Pi starting the response to recording it, including waiting and retries. ${jp}`;
		default: return t ? "Response time and output rate require timing from the VS Code Copilot Chat trace, not the chat session file." : "Response time and output rate are unavailable for this call.";
	}
}
function Np(e) {
	if (e === null) return "Unavailable";
	if (e < 1e3) return `${e.toLocaleString()} ms`;
	if (e < 6e4) return `${(e / 1e3).toLocaleString(void 0, { maximumFractionDigits: 2 })} s`;
	let t = Math.round(e / 1e3);
	return `${Math.floor(t / 60).toLocaleString()}m ${(t % 60).toLocaleString()}s`;
}
function Pp(e) {
	return e === null ? "Unavailable" : e > 0 && e < .01 ? "<0.01 tok/s" : `${e.toLocaleString(void 0, { maximumFractionDigits: 2 })} tok/s`;
}
// src/lib/components/ThreadMentionText.svelte
var Fp = /* @__PURE__ */ W("<button type=\"button\" class=\"svelte-1uh0k51\"> </button>"), Ip = {
	hash: "svelte-1uh0k51",
	code: "button.svelte-1uh0k51 {border:0;padding:0;background:none;color:var(--accent);font:inherit;cursor:pointer;text-decoration:underline;}"
};
function Lp(e, t) {
	Xe(t, !0), Ja(e, Ip);
	let n = () => Bo(a, "$labels", r), [r, i] = Vo(), { labels: a, openThread: o } = Ko();
	var s = pa();
	J(R(s), 1, () => qo(t.text, n()), Na, (e, t) => {
		var n = pa(), r = R(n), i = (e) => {
			var n = Fp(), r = z(n, !0);
			V(() => {
				Y(n, "title", H(t).id), K(r, H(t).text);
			}), U("click", n, () => o?.(H(t).id)), G(e, n);
		}, a = (e) => {
			var n = fa();
			V(() => K(n, H(t).text)), G(e, n);
		};
		q(r, (e) => {
			H(t).id ? e(i) : e(a, -1);
		}), G(e, n);
	}), G(e, s), Ze(), i();
}
ea(["click"]);
// src/lib/components/TurnDetails.svelte
var Rp = /* @__PURE__ */ W("<span class=\"status-group svelte-1nxhbxv\"><span class=\"status svelte-1nxhbxv\"> </span> <!></span>"), zp = /* @__PURE__ */ W("<span> </span>"), Bp = /* @__PURE__ */ W("<button class=\"toggle-prompt svelte-1nxhbxv\"> </button>"), Vp = /* @__PURE__ */ W("<button class=\"prompt svelte-1nxhbxv\" title=\"Show the message that started this turn\"><!></button> <!> <span class=\"sr-only\">Show the message that started this turn</span>", 1), Hp = /* @__PURE__ */ W("<p class=\"prompt svelte-1nxhbxv\"> </p>"), Up = /* @__PURE__ */ W("<p class=\"preview svelte-1nxhbxv\"><!></p>"), Wp = /* @__PURE__ */ W("<p class=\"note svelte-1nxhbxv\">Some model calls are recorded together, so the exact count is unavailable.</p>"), Gp = /* @__PURE__ */ W("<div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Failed tool calls</dt> <dd class=\"svelte-1nxhbxv\"> </dd></div>"), Kp = /* @__PURE__ */ W("<p class=\"note svelte-1nxhbxv\">No calls have a recorded cost or a usable price.</p>"), qp = /* @__PURE__ */ W("<p class=\"note svelte-1nxhbxv\"> </p>"), Jp = /* @__PURE__ */ W("<p class=\"note svelte-1nxhbxv\">Output tokens were not recorded.</p>"), Yp = /* @__PURE__ */ W("<details class=\"whole-turn svelte-1nxhbxv\"><summary class=\"svelte-1nxhbxv\"> </summary> <dl class=\"svelte-1nxhbxv\"><div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Cost</dt> <dd class=\"svelte-1nxhbxv\"> </dd></div> <div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Input</dt> <dd class=\"svelte-1nxhbxv\"> </dd></div> <div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Output tokens</dt> <dd class=\"svelte-1nxhbxv\"> </dd></div> <!></dl> <!> <!> <!> <!> <!> <!></details>"), Xp = /* @__PURE__ */ W("<span class=\"track svelte-1nxhbxv\" aria-hidden=\"true\"><span class=\"marker svelte-1nxhbxv\"></span></span>"), Zp = /* @__PURE__ */ W("<section class=\"turn svelte-1nxhbxv\" aria-label=\"Turn\"><div class=\"heading svelte-1nxhbxv\"><h4 class=\"svelte-1nxhbxv\">Turn</h4> <!></div> <!> <!> <dl class=\"svelte-1nxhbxv\"><div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Elapsed<!></dt> <dd> </dd></div> <div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\"> </dt> <dd class=\"svelte-1nxhbxv\"> </dd></div> <div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Tool calls</dt> <dd class=\"svelte-1nxhbxv\"> </dd></div></dl> <!> <!> <p class=\"position svelte-1nxhbxv\"><span class=\"position-label svelte-1nxhbxv\"> </span> <!></p></section>"), Qp = {
	hash: "svelte-1nxhbxv",
	code: ".whole-turn.svelte-1nxhbxv {margin-block-start:0.5rem;}.whole-turn.svelte-1nxhbxv > summary:where(.svelte-1nxhbxv) {cursor:pointer;font-size:0.8rem;}.whole-turn.svelte-1nxhbxv dd:where(.svelte-1nxhbxv) {overflow-wrap:anywhere;}.turn.svelte-1nxhbxv {border-block-start:1px solid var(--separator);margin-block-start:0.75rem;padding-block-start:0.75rem;}.heading.svelte-1nxhbxv {display:flex;align-items:center;justify-content:space-between;gap:0.4rem;}.status-group.svelte-1nxhbxv {display:inline-flex;align-items:center;gap:0.25rem;}h4.svelte-1nxhbxv,\n  p.svelte-1nxhbxv {margin:0;}.status.svelte-1nxhbxv,\n  .note.svelte-1nxhbxv,\n  dt.svelte-1nxhbxv {font-size:0.75rem;color:var(--muted);}.prompt.svelte-1nxhbxv {margin-block-start:0.4rem;overflow-wrap:anywhere;}.typed.svelte-1nxhbxv {display:block;white-space:pre-wrap;}.typed.collapsed.svelte-1nxhbxv {display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;line-clamp:3;overflow:hidden;}.toggle-prompt.svelte-1nxhbxv {display:block;}button.prompt.svelte-1nxhbxv {border:0;padding:0;background:none;color:inherit;font:inherit;text-align:start;cursor:pointer;}button.prompt.svelte-1nxhbxv:hover,\n  button.prompt.svelte-1nxhbxv:focus-visible {background-color:var(--surface-raised);text-decoration:underline;}button.prompt.svelte-1nxhbxv:focus-visible {outline:2px solid var(--accent);outline-offset:3px;}.preview.svelte-1nxhbxv {display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;white-space:pre-line;color:var(--muted);margin-block-start:0.4rem;}dl.svelte-1nxhbxv {display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:0.4rem;margin:0.5rem 0;}dl.svelte-1nxhbxv > div:where(.svelte-1nxhbxv) {display:flex;flex-direction:column;justify-content:space-between;}dt.svelte-1nxhbxv {display:flex;align-items:center;}dd.svelte-1nxhbxv {margin:0.15rem 0 0;font-variant-numeric:tabular-nums;font-weight:600;}.duration.svelte-1nxhbxv {white-space:nowrap;}.position.svelte-1nxhbxv {display:flex;align-items:center;gap:0.75rem;margin-block-start:0.5rem;font-size:0.75rem;color:var(--muted);}.position-label.svelte-1nxhbxv {flex:0 1 auto;}.track.svelte-1nxhbxv {flex:1 1 2rem;min-width:2rem;position:relative;height:2px;margin-inline:4px;background:var(--control-border);}.marker.svelte-1nxhbxv {position:absolute;top:50%;width:8px;height:8px;border-radius:50%;background:var(--accent);transform:translate(-50%, -50%);}"
};
function $p(e, t) {
	let n = ma();
	Xe(t, !0), Ja(e, Qp);
	let r = () => Bo(o, "$threadLabels", i), [i, a] = Vo(), { labels: o } = Ko(), s = X(t, "onSelectItem", 3, () => {}), c = /* @__PURE__ */ F(void 0), l = /* @__PURE__ */ P(() => H(c) === t.turn), u = /* @__PURE__ */ F(void 0), d = /* @__PURE__ */ F(0), f = /* @__PURE__ */ F(0), p = /* @__PURE__ */ F(!1);
	ar(() => {
		let [e, t, n] = [
			H(u),
			H(f),
			H(d)
		], r = requestAnimationFrame(() => {
			I(p, !!e && t > 0 && e.scrollHeight > n, !0);
		});
		return () => cancelAnimationFrame(r);
	});
	let m = /* @__PURE__ */ P(() => {
		if (t.turn.promptIsTyped || !t.turn.promptItemId) return "";
		let e = (t.indexed.itemById.get(t.turn.promptItemId)?.preview?.text ?? "").split(/\r?\n/).filter((e) => e.trim()), n = (t.turn.prompt ?? "").replace(/…$/, "").trim();
		for (; e.length && n;) {
			let t = e[0].trim();
			if (!n.startsWith(t) && !t.startsWith(n)) break;
			e.shift(), n = n.slice(t.length).trim();
		}
		return e.join("\n");
	}), h = /* @__PURE__ */ P(() => t.turn.status === "unfinished"), g = /* @__PURE__ */ P(() => t.turn.lastCall - t.turn.firstCall + 1), _ = /* @__PURE__ */ P(() => {
		let e = 0, n = 0;
		for (let r = t.turn.firstCall; r <= t.turn.lastCall; r++) for (let i of t.indexed.callByIndex.get(r)?.toolCallsAfter ?? []) e++, i.failed && n++;
		return {
			tools: e,
			failedTools: n
		};
	}), v = /* @__PURE__ */ P(() => H(_).tools), y = /* @__PURE__ */ P(() => H(_).failedTools), b = /* @__PURE__ */ P(() => t.turn.summary), x = /* @__PURE__ */ P(() => H(b) ? op(H(b).costSummary) : null), S = /* @__PURE__ */ P(() => H(b) ? sp(H(b).costSummary) : null), ee = /* @__PURE__ */ P(() => H(b) ? H(b).reportedUsageCoverage.recordedCalls === 0 ? "No call in this turn has recorded usage." : dp(H(b).reportedUsageCoverage) : null), C = (e) => e === null ? "Unknown" : e.toLocaleString("en-AU"), w = /* @__PURE__ */ P(() => t.callIndex - t.turn.firstCall + 1), T = /* @__PURE__ */ P(() => H(g) > 1 ? (H(w) - 1) / (H(g) - 1) * 100 : 0), E = /* @__PURE__ */ P(() => t.turn.durationEstimated === !0), D = /* @__PURE__ */ P(() => H(h) ? "From the user message to the latest recorded entry in this turn, including tool work." : H(E) ? "Estimated from the user message and final assistant response timestamps, including tool work." : t.turn.durationEstimated === void 0 ? "Whole-turn elapsed time, including tool work." : t.indexed.analysis.session.source === "vscode-copilot" ? "From the saved request and completion timestamps, including tool work." : "Whole-turn time reported by the agent, including tool work."), te = {
		completed: "Completed",
		failed: "Failed",
		interrupted: "Interrupted",
		unfinished: "In progress or no end recorded"
	};
	var O = Zp(), k = L(O), ne = B(L(k), 2), A = (e) => {
		var r = Rp(), i = L(r), a = z(i, !0), o = B(i, 2), s = (e) => {
			{
				let t = /* @__PURE__ */ P(() => `${n}-status`);
				Os(e, {
					get id() {
						return H(t);
					},
					label: "About this turn's status",
					children: (e, t) => {
						be(), G(e, fa("The turn may still be running. If it has stopped, the agent did not record when it\n            ended."));
					},
					$$slots: { default: !0 }
				});
			}
		};
		q(o, (e) => {
			H(h) && e(s);
		}), M(r), V(() => K(a, te[t.turn.status])), G(e, r);
	};
	q(ne, (e) => {
		t.turn.status && e(A);
	}), M(k);
	var re = B(k, 2), ie = (e) => {
		var i = Vp(), a = R(i), o = L(a), m = (e) => {
			var i = zp();
			let a;
			var o = z(i, !0);
			Ao(i, (e) => I(u, e), () => H(u)), V((e) => {
				a = Za(i, 1, "typed svelte-1nxhbxv", null, a, { collapsed: !H(l) }), Y(i, "id", `${n}-typed-prompt`), K(o, e);
			}, [() => Jo(t.turn.prompt, r())]), Oo(i, "clientHeight", (e) => I(d, e)), Oo(i, "clientWidth", (e) => I(f, e)), G(e, i);
		}, h = (e) => {
			var n = fa();
			V((e) => K(n, e), [() => Jo(t.turn.prompt ?? "Show starting message", r())]), G(e, n);
		};
		q(o, (e) => {
			t.turn.promptIsTyped && t.turn.prompt ? e(m) : e(h, -1);
		}), M(a);
		var g = B(a, 2), _ = (e) => {
			var r = Bp(), i = z(r, !0);
			V(() => {
				Y(r, "aria-expanded", H(l)), Y(r, "aria-controls", `${n}-typed-prompt`), K(i, H(l) ? "Show less" : "Show more");
			}), U("click", r, () => I(c, H(l) ? void 0 : t.turn)), G(e, r);
		};
		q(g, (e) => {
			t.turn.promptIsTyped && (H(l) || H(p)) && e(_);
		});
		var v = B(g, 2);
		V(() => {
			Y(a, "aria-label", t.turn.promptIsTyped ? "Show starting message" : void 0), Y(a, "aria-describedby", `${n}-prompt-action`), Y(v, "id", `${n}-prompt-action`);
		}), U("click", a, () => s()(t.turn.promptItemId)), G(e, i);
	}, ae = (e) => {
		var n = Hp(), i = z(n, !0);
		V((e) => K(i, e), [() => Jo(t.turn.prompt, r())]), G(e, n);
	};
	q(re, (e) => {
		t.turn.promptItemId ? e(ie) : t.turn.prompt && e(ae, 1);
	});
	var oe = B(re, 2), se = (e) => {
		var t = Up();
		Lp(L(t), { get text() {
			return H(m);
		} }), M(t), G(e, t);
	};
	q(oe, (e) => {
		H(m) && e(se);
	});
	var ce = B(oe, 2), le = L(ce), ue = L(le), de = B(L(ue)), fe = (e) => {
		{
			let t = /* @__PURE__ */ P(() => `${n}-elapsed`);
			Os(e, {
				get id() {
					return H(t);
				},
				label: "What turn elapsed time measures",
				children: (e, t) => {
					be();
					var n = fa();
					V(() => K(n, H(D))), G(e, n);
				},
				$$slots: { default: !0 }
			});
		}
	};
	q(de, (e) => {
		t.turn.durationMs !== null && e(fe);
	}), M(ue);
	var pe = B(ue, 2);
	let me;
	var he = z(pe);
	M(le);
	var j = B(le, 2), ge = L(j), _e = z(ge, !0), ve = z(B(ge, 2), !0);
	M(j);
	var ye = B(j, 2), xe = z(B(L(ye), 2), !0);
	M(ye), M(ce);
	var Se = B(ce, 2), Ce = (e) => {
		G(e, Wp());
	};
	q(Se, (e) => {
		t.turn.combinedCalls && e(Ce);
	});
	var we = B(Se, 2), Te = (e) => {
		var t = Yp(), n = L(t), r = z(n, !0), i = B(n, 2), a = L(i), o = z(B(L(a), 2), !0);
		M(a);
		var s = B(a, 2), c = z(B(L(s), 2), !0);
		M(s);
		var l = B(s, 2), u = z(B(L(l), 2), !0);
		M(l);
		var d = B(l, 2), f = (e) => {
			var t = Gp(), n = z(B(L(t), 2), !0);
			M(t), V(() => K(n, H(y))), G(e, t);
		};
		q(d, (e) => {
			H(y) > 0 && e(f);
		}), M(i);
		var p = B(i, 2), m = (e) => {
			G(e, Kp());
		};
		q(p, (e) => {
			H(x) || e(m);
		});
		var g = B(p, 2), _ = (e) => {
			var t = qp(), n = z(t, !0);
			V(() => K(n, H(S))), G(e, t);
		};
		q(g, (e) => {
			H(S) && e(_);
		});
		var v = B(g, 2), w = (e) => {
			var t = qp(), n = z(t, !0);
			V(() => K(n, H(x).split)), G(e, t);
		};
		q(v, (e) => {
			H(x)?.split && e(w);
		});
		var T = B(v, 2), E = (e) => {
			var t = qp(), n = z(t, !0);
			V(() => K(n, H(b).firstCallInputTokens === null && H(b).lastCallInputTokens === null ? "Input was not recorded for the first or last call." : H(b).firstCallInputTokens === null ? "Input shown for the last call; first call input was not recorded." : "Input shown for the first call; last call input was not recorded.")), G(e, t);
		};
		q(T, (e) => {
			(H(b).firstCallInputTokens === null || H(b).lastCallInputTokens === null) && e(E);
		});
		var D = B(T, 2), te = (e) => {
			var t = qp(), n = z(t, !0);
			V(() => K(n, H(ee))), G(e, t);
		};
		q(D, (e) => {
			H(ee) && e(te);
		});
		var O = B(D, 2), k = (e) => {
			G(e, Jp());
		};
		q(O, (e) => {
			H(b).reportedCompletionTokens === null && e(k);
		}), M(t), V((e, t) => {
			K(r, H(h) ? "So far" : "Whole turn"), K(o, H(x)?.value ?? "Unknown"), K(c, e), K(u, t);
		}, [() => H(b).firstCallInputTokens === null && H(b).lastCallInputTokens === null ? "Unknown" : H(b).firstCallInputTokens === null ? C(H(b).lastCallInputTokens) : H(b).lastCallInputTokens === null ? C(H(b).firstCallInputTokens) : `${C(H(b).firstCallInputTokens)} → ${C(H(b).lastCallInputTokens)}`, () => C(H(b).reportedCompletionTokens)]), G(e, t);
	};
	q(we, (e) => {
		H(b) && e(Te);
	});
	var Ee = B(we, 2), De = L(Ee), Oe = z(De), ke = B(De, 2), Ae = (e) => {
		var t = Xp(), n = L(t);
		let r;
		M(t), V(() => r = $a(n, "", r, { left: `${H(T)}%` })), G(e, t);
	};
	q(ke, (e) => {
		H(g) > 1 && e(Ae);
	}), M(Ee), M(O), V((e) => {
		me = Za(pe, 1, "svelte-1nxhbxv", null, me, { duration: t.turn.durationMs !== null }), K(he, `${t.turn.durationMs === null ? "" : H(h) ? "≥ " : H(E) ? "About " : ""}${e ?? ""}`), K(_e, t.turn.combinedCalls ? "Call entries" : "Model calls"), K(ve, H(g)), K(xe, H(v)), K(Oe, `${t.turn.combinedCalls ? "Entry" : "Call"}
      ${H(w) ?? ""} of ${H(g) ?? ""}${H(h) ? " so far" : ""} in this turn`);
	}, [() => Np(t.turn.durationMs)]), G(e, O), Ze(), a();
}
ea(["click"]);
// src/lib/components/CallDetails.svelte
var em = 0;
function tm(e, t, n) {
	let r = t(e);
	return e !== null && n ? `≈ ${r}` : r;
}
var nm = /* @__PURE__ */ W("<span class=\"retry-note svelte-1d84xhe\">VS Code Copilot Chat recorded this call as a retry after an error.</span>"), rm = /* @__PURE__ */ W("<button type=\"button\" class=\"svelte-1d84xhe\"> </button>"), im = /* @__PURE__ */ W("<small class=\"svelte-1d84xhe\">The total of several requests: this response ran web searches, so it is not compared\n              with the context.</small>"), am = /* @__PURE__ */ W("<small class=\"svelte-1d84xhe\">The compaction's own call, which wrote the summary that replaced the context.</small>"), om = /* @__PURE__ */ W("<small class=\"svelte-1d84xhe\">The total of the compaction's requests, which wrote the summary that replaced the\n              context.</small>"), sm = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div>"), cm = /* @__PURE__ */ W("<p class=\"svelte-1d84xhe\"> </p>"), lm = /* @__PURE__ */ W("<div class=\"cost-explanation svelte-1d84xhe\"><p class=\"svelte-1d84xhe\"> </p> <!> <!> <!></div>"), um = /* @__PURE__ */ W("<small class=\"svelte-1d84xhe\"> </small>"), dm = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Provider usage</dt> <dd class=\"svelte-1d84xhe\"> <!></dd></div>"), fm = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Response time (approx.)</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Effective output rate</dt> <dd class=\"svelte-1d84xhe\"> </dd></div>", 1), pm = /* @__PURE__ */ W(" <!>", 1), mm = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Timing</dt> <dd class=\"svelte-1d84xhe\"> <!></dd></div>"), hm = /* @__PURE__ */ W("<span class=\"timing-explanation svelte-1d84xhe\"> </span>"), gm = /* @__PURE__ */ W("<strong> </strong> <span class=\"sr-only\"> </span> <span class=\"share-value svelte-1d84xhe\" aria-hidden=\"true\"><span class=\"secondary svelte-1d84xhe\"> </span> </span> <span class=\"comparison svelte-1d84xhe\">Compared with <button type=\"button\" class=\"svelte-1d84xhe\"> </button></span>", 1), _m = /* @__PURE__ */ W(" <span class=\"secondary svelte-1d84xhe\" aria-hidden=\"true\"> </span> <span class=\"sr-only\"> </span>", 1), vm = /* @__PURE__ */ W("<span class=\"secondary svelte-1d84xhe\">Cache-read share</span> <span class=\"share-value svelte-1d84xhe\"><!></span>", 1), ym = /* @__PURE__ */ W("<li class=\"svelte-1d84xhe\"><button type=\"button\" class=\"svelte-1d84xhe\"><!><!></button></li>"), bm = /* @__PURE__ */ W("<div class=\"change-list svelte-1d84xhe\"><h4 class=\"svelte-1d84xhe\"> </h4> <p class=\"change-baseline svelte-1d84xhe\">Share of estimated added tokens</p> <ul role=\"list\" class=\"svelte-1d84xhe\"></ul></div>"), xm = /* @__PURE__ */ W("<div class=\"change-list svelte-1d84xhe\"><h4 class=\"svelte-1d84xhe\"> </h4> <p class=\"change-baseline svelte-1d84xhe\"><!></p> <ul role=\"list\" class=\"svelte-1d84xhe\"></ul></div>"), Sm = /* @__PURE__ */ W("<details class=\"svelte-1d84xhe\"><summary class=\"svelte-1d84xhe\"> </summary> <div><!> <!></div></details>"), Cm = /* @__PURE__ */ W("<p> </p>"), wm = /* @__PURE__ */ W("<span> </span>"), Tm = /* @__PURE__ */ W("<div class=\"tool-summary svelte-1d84xhe\"><b>Tools invoked after this response</b> <div class=\"tool-list svelte-1d84xhe\"></div></div>"), Em = /* @__PURE__ */ W("<p class=\"economics-note svelte-1d84xhe\">Failed or aborted attempt: recorded zeros are placeholders, not measured usage. Actual\n          token consumption and cost are unavailable; partial output does not establish usage.</p> <h4 class=\"svelte-1d84xhe\">Raw recorded placeholders</h4> <dl class=\"detail-rows svelte-1d84xhe\" aria-label=\"Raw recorded placeholders\"><!> <!></dl>", 1), Dm = /* @__PURE__ */ W("<p class=\"economics-note svelte-1d84xhe\">These dollar figures do not measure GitHub Copilot subscription charges or premium\n          requests.</p>"), Om = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div>", 1), km = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Reported total tokens</dt> <dd class=\"svelte-1d84xhe\"> </dd></div>"), Am = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div>", 1), jm = /* @__PURE__ */ W("<div class=\"ratio-discontinuity svelte-1d84xhe\" role=\"note\"><b> </b> <p class=\"svelte-1d84xhe\"> <!></p> <button type=\"button\" class=\"svelte-1d84xhe\"> </button></div>"), Mm = /* @__PURE__ */ W("<b> </b><!>", 1), Nm = /* @__PURE__ */ W("<b>Unrecognised cache or cost note</b>. See the code in Technical identifiers.", 1), Pm = /* @__PURE__ */ W("<li><!></li>"), Fm = /* @__PURE__ */ W("<h4 class=\"svelte-1d84xhe\">Cache and cost notes</h4> <ul class=\"economics-explanations svelte-1d84xhe\"></ul>", 1), Im = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Known framing</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Calculated request</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Residual</dt> <dd class=\"svelte-1d84xhe\"> </dd></div>", 1), Lm = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Reported input minus calculated context</dt> <dd class=\"svelte-1d84xhe\"> <!></dd></div>"), Rm = /* @__PURE__ */ W("<b>Unrecognised diagnostic</b>. See the code in Technical identifiers.", 1), zm = /* @__PURE__ */ W("<h4 class=\"svelte-1d84xhe\">Diagnostic explanations</h4> <ul class=\"diagnostics svelte-1d84xhe\"></ul>", 1), Bm = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Cache write 1h (source detail)</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Output accounting</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Completion total (including reasoning)</dt> <dd class=\"svelte-1d84xhe\"> </dd></div>", 1), Vm = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Reconciliation status</dt> <dd class=\"svelte-1d84xhe\"> </dd></div>"), Hm = /* @__PURE__ */ W("<small class=\"metric-note svelte-1d84xhe\"> </small>"), Um = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Tokenization profile ID</dt> <dd class=\"svelte-1d84xhe\"><code class=\"svelte-1d84xhe\"> </code> <!></dd></div>"), Wm = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Economics policy ID</dt> <dd class=\"svelte-1d84xhe\"><code class=\"svelte-1d84xhe\"> </code> <!></dd></div>"), Gm = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Compaction before this call</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Compaction ID</dt> <dd class=\"svelte-1d84xhe\"><code class=\"svelte-1d84xhe\"> </code></dd></div>", 1), Km = /* @__PURE__ */ W("<span class=\"error-mark svelte-1d84xhe\">failed</span>"), qm = /* @__PURE__ */ W("<li class=\"svelte-1d84xhe\"> <code class=\"svelte-1d84xhe\"> </code> <!> <!></li>"), Jm = /* @__PURE__ */ W("<h4 class=\"svelte-1d84xhe\">Tool-call IDs</h4> <ul class=\"tool-identifiers svelte-1d84xhe\"></ul>", 1), Ym = /* @__PURE__ */ W("<li><code class=\"svelte-1d84xhe\"> </code></li>"), Xm = /* @__PURE__ */ W("<h4 class=\"svelte-1d84xhe\">Raw diagnostic codes</h4> <ul class=\"svelte-1d84xhe\"></ul>", 1), Zm = /* @__PURE__ */ W("<h4 class=\"svelte-1d84xhe\">Raw economics codes</h4> <ul class=\"svelte-1d84xhe\"></ul>", 1), Qm = /* @__PURE__ */ W("<section class=\"call-details svelte-1d84xhe\"><header class=\"svelte-1d84xhe\"><div class=\"svelte-1d84xhe\"><h3 id=\"pinned-call-summary\" tabindex=\"-1\" class=\"svelte-1d84xhe\"> </h3> <span class=\"svelte-1d84xhe\"> </span> <!></div> <!></header> <dl class=\"essential-metrics svelte-1d84xhe\"><div><dt class=\"svelte-1d84xhe\">Input</dt> <dd class=\"svelte-1d84xhe\"> <!></dd></div> <!> <div><dt class=\"svelte-1d84xhe\">Cost</dt> <dd class=\"svelte-1d84xhe\"> <!><small class=\"svelte-1d84xhe\"> </small></dd></div> <!> <!></dl> <!> <div><!></div> <!> <!> <!> <!> <details class=\"usage-breakdown svelte-1d84xhe\"><summary class=\"svelte-1d84xhe\">Usage, cache and cost</summary> <!> <!> <dl class=\"detail-rows svelte-1d84xhe\"><div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Cache-read share</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Cache-write share</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <!> <!> <!> <!></dl> <!> <!></details> <details class=\"token-diagnostics svelte-1d84xhe\"><summary class=\"svelte-1d84xhe\">Token estimates</summary> <dl class=\"detail-rows svelte-1d84xhe\"><div><dt class=\"svelte-1d84xhe\">Visible context</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <!> <div><dt class=\"svelte-1d84xhe\">Added tokens</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Retained tokens</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Dropped tokens</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Oldest / median live age</dt> <dd class=\"svelte-1d84xhe\"> </dd></div></dl> <!></details> <details class=\"call-diagnostics svelte-1d84xhe\"><summary class=\"svelte-1d84xhe\">Diagnostics</summary> <dl class=\"detail-rows svelte-1d84xhe\"><!> <div><dt class=\"svelte-1d84xhe\">Cumulative prompt</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Cumulative completion (including reasoning)</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Cumulative reasoning</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Cumulative usage completeness</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Estimate coverage</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <!> <div><dt class=\"svelte-1d84xhe\">Model / tokenizer</dt> <dd class=\"svelte-1d84xhe\"><!></dd></div> <div><dt class=\"svelte-1d84xhe\">Token-weighted mean age</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Items aged ≥5 / ≥10 / ≥20 calls</dt> <dd class=\"svelte-1d84xhe\"> </dd></div></dl></details> <details class=\"technical-identifiers svelte-1d84xhe\"><summary class=\"svelte-1d84xhe\">Technical identifiers</summary> <dl class=\"identifier-list svelte-1d84xhe\"><div><dt class=\"svelte-1d84xhe\">Source record ID</dt> <dd class=\"svelte-1d84xhe\"><code class=\"svelte-1d84xhe\"> </code> <!></dd></div> <!> <!></dl> <dl class=\"technical-values svelte-1d84xhe\"><div><dt class=\"svelte-1d84xhe\">Stop reason</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <!></dl> <!> <!> <!></details></section>"), $m = {
	hash: "svelte-1d84xhe",
	code: ".call-details.svelte-1d84xhe {color:var(--text);min-width:0;max-width:100%;--detail-column-gap: 14px;--detail-column-width: min(100%, max(10rem, (100% - var(--detail-column-gap)) / 2));}header.svelte-1d84xhe {position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;gap:16px;align-items:start;margin:-2px 0 8px;padding:4px 0 7px;background:var(--surface);}header.svelte-1d84xhe div:where(.svelte-1d84xhe) {display:flex;flex-direction:column;gap:2px;}header.svelte-1d84xhe h3:where(.svelte-1d84xhe) {margin:0;color:var(--text);font-size:var(--text-lg);}header.svelte-1d84xhe h3:where(.svelte-1d84xhe):focus {outline:2px solid var(--accent);outline-offset:2px;}header.svelte-1d84xhe span:where(.svelte-1d84xhe) {color:var(--secondary);font-size:var(--text-sm);overflow-wrap:anywhere;}header.svelte-1d84xhe .retry-note:where(.svelte-1d84xhe) {display:block;margin-top:2px;}.essential-metrics.svelte-1d84xhe,\n  .detail-rows.svelte-1d84xhe,\n  .technical-values.svelte-1d84xhe {display:grid;grid-template-columns:repeat(auto-fit, minmax(var(--detail-column-width), 1fr));gap:7px var(--detail-column-gap);margin:0;}.cache-share.svelte-1d84xhe,\n  .share-value.svelte-1d84xhe {display:flex;align-items:baseline;flex-wrap:wrap;gap:3px 8px;overflow-wrap:anywhere;}.cache-share.svelte-1d84xhe {margin-top:9px;padding-top:7px;border-top:1px solid var(--separator);color:var(--text-strong);}.share-value.svelte-1d84xhe {margin-left:auto;justify-content:flex-end;font-variant-numeric:tabular-nums;}.secondary.svelte-1d84xhe,\n  .comparison.svelte-1d84xhe {font-size:var(--text-sm);color:var(--secondary);}.cache-share.drop.svelte-1d84xhe {padding:7px 9px;border:0;border-left:3px solid var(--event-warning);border-radius:4px;background:color-mix(in srgb, var(--event-warning) 10%, transparent);}.comparison.svelte-1d84xhe {flex-basis:100%;}.comparison.svelte-1d84xhe button:where(.svelte-1d84xhe) {background:none;border:none;padding:0;color:var(--text-strong);font:inherit;text-decoration:underline;cursor:pointer;}.cost-explanation.svelte-1d84xhe p:where(.svelte-1d84xhe) {margin:0;overflow-wrap:anywhere;}.cost-explanation.svelte-1d84xhe p:where(.svelte-1d84xhe) + p:where(.svelte-1d84xhe) {margin-top:6px;}.timing-explanation.svelte-1d84xhe {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;}dt.svelte-1d84xhe {color:var(--secondary);font-size:var(--text-sm);}dd.svelte-1d84xhe {margin:1px 0 0;color:var(--text-strong);overflow-wrap:anywhere;}dd.svelte-1d84xhe small:where(.svelte-1d84xhe) {display:block;color:var(--secondary);font-size:var(--text-sm);}.change-lists.svelte-1d84xhe {display:grid;grid-template-columns:repeat(auto-fit, minmax(var(--detail-column-width), 1fr));gap:8px var(--detail-column-gap);margin-top:10px;}.change-lists.single.svelte-1d84xhe {grid-template-columns:minmax(0, 1fr);}details.svelte-1d84xhe {margin-top:10px;min-width:0;}.change-list.svelte-1d84xhe {min-width:0;}.change-lists.svelte-1d84xhe h4:where(.svelte-1d84xhe) {margin-top:0;}.change-lists.svelte-1d84xhe ul:where(.svelte-1d84xhe) {list-style:none;padding-left:0;}.change-lists.svelte-1d84xhe button:where(.svelte-1d84xhe) {width:100%;text-align:left;}.change-baseline.svelte-1d84xhe {margin:0 0 6px;color:var(--secondary);font-size:var(--text-xs);}summary.svelte-1d84xhe {color:var(--text);cursor:pointer;}.tool-summary.svelte-1d84xhe {margin-top:10px;}.tool-list.svelte-1d84xhe {display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:4px;}.tool-chip.svelte-1d84xhe {display:inline;color:var(--secondary);font-size:var(--text-sm);cursor:default;}.tool-chip.failed.svelte-1d84xhe {color:var(--error);}.detail-rows.svelte-1d84xhe,\n  .technical-values.svelte-1d84xhe {margin-top:8px;}.economics-note.svelte-1d84xhe,\n  .economics-explanations.svelte-1d84xhe {color:var(--secondary);font-size:var(--text-sm);line-height:1.4;}.economics-note.svelte-1d84xhe {margin:6px 0;}.ratio-discontinuity.svelte-1d84xhe {margin-top:9px;padding:8px 10px;border-left:3px solid var(--event-warning);border-radius:4px;background:var(--surface-raised);color:var(--text);font-size:var(--text-sm);}.ratio-discontinuity.svelte-1d84xhe p:where(.svelte-1d84xhe) {margin:4px 0 7px;color:var(--text);}h4.svelte-1d84xhe {margin:11px 0 4px;color:var(--text);font-size:var(--text-sm);}ul.svelte-1d84xhe {margin:4px 0 0;padding-left:18px;overflow-wrap:anywhere;}.diagnostics.svelte-1d84xhe {font-size:var(--text-sm);}.identifier-list.svelte-1d84xhe {display:grid;gap:7px;margin:8px 0 0;}.identifier-list.svelte-1d84xhe dd:where(.svelte-1d84xhe) {display:grid;justify-items:start;gap:4px;}.tool-identifiers.svelte-1d84xhe li:where(.svelte-1d84xhe) {margin-top:5px;}code.svelte-1d84xhe {color:var(--secondary);overflow-wrap:anywhere;user-select:all;}button.svelte-1d84xhe:not(.copy-control:where(.svelte-1d84xhe) button:where(.svelte-1d84xhe)) {max-width:100%;overflow-wrap:anywhere;}.error-mark.svelte-1d84xhe {color:var(--error);margin-left:6px;}"
};
function eh(e, t) {
	Xe(t, !0), Ja(e, $m);
	let n = () => Bo(a, "$threadLabels", r), [r, i] = Vo(), { labels: a } = Ko(), o = (...e) => Jo(Yc(...e), n()), s = `call-contribution-${em++}`, c = X(t, "sections", 19, Qo), l = X(t, "pinned", 3, !1), u = X(t, "onSelectItem", 3, () => {}), d = X(t, "onPinCall", 3, () => {}), f = /* @__PURE__ */ P(() => t.call?.tokenAnalysis.metricsIncludePartialEstimates ?? !1), p = /* @__PURE__ */ P(() => t.call ? of(t.indexed, t.call) : null), h = /* @__PURE__ */ P(() => t.call?.compactionBefore ? t.indexed.compactionById.get(t.call.compactionBefore) ?? null : null), g = /* @__PURE__ */ P(() => Ap(t.call?.toolCallsAfter ?? [])), _ = /* @__PURE__ */ P(() => t.call ? up(t.call.usage) : []), v = /* @__PURE__ */ P(() => t.call?.tokenAnalysis.explanationCodes ?? []), y = /* @__PURE__ */ P(() => wf(t.indexed.analysis)), b = /* @__PURE__ */ P(() => H(v).filter((e) => !H(y).has(e))), x = /* @__PURE__ */ P(() => t.indexed.analysis.turns?.find((e) => t.call && e.firstCall <= t.call.index && t.call.index <= e.lastCall)), S = /* @__PURE__ */ P(() => t.indexed.analysis.session.callTimingBasis), ee = /* @__PURE__ */ P(() => H(S) === "vscode-copilot-trace-spans" && t.call?.timing.startedAtMs == null), C = /* @__PURE__ */ P(() => t.call?.timing.durationMs != null || H(S) === "pi-message-timestamps" || H(S) === "copilot-usage-duration"), w = /* @__PURE__ */ P(() => t.call?.economics.explanationCodes ?? []), T = /* @__PURE__ */ P(() => t.call !== null && t.call !== void 0 && t.call.stopReason !== "compaction-aggregate" && (t.call.stopReason === "compaction-call" || t.indexed.analysis.compactions.some((e) => e.details.summaryCall === t.call.index))), E = /* @__PURE__ */ P(() => t.indexed.analysis.session.source), D = /* @__PURE__ */ P(() => t.indexed.analysis.session.recordsCostComponents !== !1), te = /* @__PURE__ */ P(() => H(D) || H(E) === "opencode"), O = /* @__PURE__ */ P(() => zf(t.indexed.analysis.economics.costBasis, H(E))), k = /* @__PURE__ */ P(() => t.call?.costAssessment ?? null), ne = /* @__PURE__ */ P(() => H(k) ? $f(H(k)) : null), A = /* @__PURE__ */ P(() => Mp(t.call?.timing.basis ?? null, H(ee))), re = /* @__PURE__ */ P(() => H(k) ? ep(H(k), t.indexed.analysis.session.source) : null), ie = /* @__PURE__ */ P(() => t.call?.tokenizationProfileId ? t.indexed.analysis.tokenAnalysis.profiles.find((e) => e.id === t.call?.tokenizationProfileId) ?? null : null), ae = /* @__PURE__ */ P(() => Ep(t.indexed, t.call)), oe = /* @__PURE__ */ P(() => H(ae).added), se = /* @__PURE__ */ P(() => H(ae).dropped), ce = /* @__PURE__ */ P(() => H(se).baseline), le = /* @__PURE__ */ P(() => Op(H(oe), "added")), ue = /* @__PURE__ */ P(() => Op(H(se), "dropped"));
	function de(e) {
		return o(t.indexed.itemById.get(e), e);
	}
	function fe(e) {
		return e === 0 ? "0%" : Mf(e);
	}
	let pe = /* @__PURE__ */ P(() => Af(t.call, t.indexed.analysis.session.source)), me = /* @__PURE__ */ P(() => t.call && t.call.economics.cacheReadRatio !== null && !H(pe) && t.call.usage.cacheRead === 0), he = /* @__PURE__ */ P(() => jf(t.call, t.indexed.analysis.session.source, t.indexed.callByIndex)), j = /* @__PURE__ */ P(() => H(he)?.direction === "drop" ? H(he) : null), ge = /* @__PURE__ */ P(() => Of(t.call?.economics.policyId)?.inputCategory), _e = {
		fresh: "Fresh input",
		uncached: "Uncached input",
		nonRead: "Non-cache-read input (may include writes)"
	};
	function ve() {
		if (!t.call) return "Unknown";
		switch (t.call.economics.cacheWriteStatus) {
			case "reported": return Z(t.call.usage.cacheWrite);
			case "notReported": return "Not separately reported";
			case "notRetainedByPi": return Bf(t.indexed.analysis.session.source) ? "Not retained by Pi" : "Not retained by the agent";
			default: return `Recorded value: ${Z(t.call.usage.cacheWrite)}`;
		}
	}
	let ye = {
		fresh: "Fresh-input share",
		uncached: "Uncached-input share",
		nonRead: "Fresh / uncached input share"
	};
	function xe() {
		return t.call && t.call.economics.cacheWriteStatus === "unsupported" ? "Cache write (raw field)" : "Cache write";
	}
	function Se(e) {
		return e === null ? t.call ? t.call.economics.usageCompleteness === "unsupported" ? "Unsupported policy" : t.call.economics.usageCompleteness === "missing" ? "Provider usage missing" : t.call.economics.usageCompleteness === "partial" ? "Provider usage incomplete" : t.call.economics.promptTokens === 0 ? "No prompt tokens" : "Unavailable" : "Unknown" : ic(e);
	}
	function Ce() {
		return t.call ? t.call.economics.cacheWriteStatus === "notReported" ? "Not separately reported" : t.call.economics.cacheWriteStatus === "notRetainedByPi" ? Bf(t.indexed.analysis.session.source) ? "Not retained by Pi" : "Not retained by the agent" : t.call.economics.cacheWriteStatus === "unsupported" ? "Unsupported policy" : Se(t.call.economics.cacheWriteRatio) : "Unknown";
	}
	function we() {
		return t.call ? H(ge) === "nonRead" ? "Unavailable; writes may be included in non-read input" : H(me) ? "Unknown" : Se(t.call.economics.freshRatio) : "Unknown";
	}
	var Te = pa(), Ee = R(Te), De = (e) => {
		var n = Qm(), r = L(n), i = L(r), a = L(i), o = z(a), y = B(a, 2), S = z(y), k = B(y, 2), ae = (e) => {
			G(e, nm());
		};
		q(k, (e) => {
			t.call.retried && e(ae);
		}), M(i);
		var oe = B(i, 2), se = (e) => {
			var n = rm(), r = z(n, !0);
			V(() => K(r, t.backToCallOverviewLabel)), U("click", n, function(...e) {
				t.onBackToCallOverview?.apply(this, e);
			}), G(e, n);
		};
		q(oe, (e) => {
			t.onBackToCallOverview && e(se);
		}), M(r);
		var Te = B(r, 2), Ee = L(Te), De = B(L(Ee), 2), Oe = L(De), ke = B(Oe), Ae = (e) => {
			G(e, im());
		}, je = (e) => {
			G(e, am());
		}, Me = (e) => {
			G(e, om());
		};
		q(ke, (e) => {
			t.call.stopReason === "web-search-aggregate" ? e(Ae) : H(T) ? e(je, 1) : t.call.stopReason === "compaction-aggregate" && e(Me, 2);
		}), M(De), M(Ee);
		var Ne = B(Ee, 2);
		J(Ne, 17, () => H(_), Na, (e, t) => {
			var n = sm(), r = L(n), i = z(r, !0), a = z(B(r, 2), !0);
			M(n), V(() => {
				K(i, H(t).label), K(a, H(t).value);
			}), G(e, n);
		});
		var Pe = B(Ne, 2), Fe = B(L(Pe), 2), Ie = L(Fe, !0), Le = B(Ie);
		{
			let e = /* @__PURE__ */ P(() => `${s}-cost`);
			Os(Le, {
				get id() {
					return H(e);
				},
				label: "How this cost is worked out",
				children: (e, n) => {
					var r = lm(), i = L(r), a = z(i, !0), o = B(i, 2), s = (e) => {
						var t = cm(), n = z(t, !0);
						V(() => K(n, np)), G(e, t);
					};
					q(o, (e) => {
						t.call.costAssessment.amountHigh !== null && e(s);
					});
					var c = B(o, 2), l = (e) => {
						var t = cm(), n = z(t);
						V(() => K(n, `Rate: ${H(ne) ?? ""}.`)), G(e, t);
					};
					q(c, (e) => {
						H(ne) && e(l);
					});
					var u = B(c, 2), d = (e) => {
						var t = cm(), n = z(t, !0);
						V(() => K(n, H(re))), G(e, t);
					};
					q(u, (e) => {
						H(re) && e(d);
					}), M(r), V((e) => K(a, e), [() => tp(t.call.costAssessment, t.indexed.analysis.session.source)]), G(e, r);
				},
				$$slots: { default: !0 }
			});
		}
		var N = z(B(Le), !0);
		M(Fe), M(Pe);
		var Re = B(Pe, 2), ze = (e) => {
			var n = dm(), r = B(L(n), 2), i = L(r, !0), a = B(i), o = (e) => {
				var n = um(), r = z(n);
				V(() => K(r, `Audited policy: ${t.call.economics.usageCompleteness ?? ""}`)), G(e, n);
			};
			q(a, (e) => {
				t.call.economics.usageCompleteness !== t.call.reportedUsageCompleteness && e(o);
			}), M(r), M(n), V(() => K(i, t.call.usage.placeholder ? "Unavailable" : t.call.reportedUsageCompleteness)), G(e, n);
		};
		q(Re, (e) => {
			(t.call.usage.placeholder || t.call.reportedUsageCompleteness !== "complete" || t.call.economics.usageCompleteness !== t.call.reportedUsageCompleteness) && e(ze);
		});
		var Be = B(Re, 2), Ve = (e) => {
			var n = fm(), r = R(n), i = B(L(r), 2), a = z(i, !0);
			M(r);
			var o = B(r, 2), c = B(L(o), 2), l = z(c, !0);
			M(o), V((e, t) => {
				Y(i, "title", H(A)), Y(i, "aria-describedby", `${s}-timing`), K(a, e), Y(c, "title", H(A)), Y(c, "aria-describedby", `${s}-timing`), K(l, t);
			}, [() => Np(t.call.timing.durationMs), () => Pp(t.call.timing.effectiveOutputTokensPerSecond)]), G(e, n);
		}, He = (e) => {
			var t = mm(), n = B(L(t), 2), r = L(n, !0), i = B(r);
			{
				let e = /* @__PURE__ */ P(() => `${s}-timing`);
				Os(i, {
					get id() {
						return H(e);
					},
					label: "Why timing is not recorded",
					children: (e, t) => {
						be();
						var n = pm(), r = R(n, !0), i = B(r), a = (e) => {
							G(e, fa("The chat session file may still record token totals and tool activity."));
						};
						q(i, (e) => {
							H(ee) && e(a);
						}), V(() => K(r, H(A))), G(e, n);
					},
					$$slots: { default: !0 }
				});
			}
			M(n), M(t), V(() => K(r, H(ee) ? "Trace unavailable" : "Not recorded")), G(e, t);
		};
		q(Be, (e) => {
			H(C) ? e(Ve) : e(He, -1);
		}), M(Te);
		var Ue = B(Te, 2), We = (e) => {
			var t = hm(), n = z(t, !0);
			V(() => {
				Y(t, "id", `${s}-timing`), K(n, H(A));
			}), G(e, t);
		};
		q(Ue, (e) => {
			H(C) && e(We);
		});
		var Ge = B(Ue, 2);
		let Ke;
		var qe = L(Ge), Je = (e) => {
			var t = gm(), n = R(t), r = z(n, !0), i = B(n, 2), a = z(i), o = B(i, 2), s = L(o), c = z(s), l = B(s);
			M(o);
			var u = B(o, 2), f = B(L(u)), p = z(f);
			M(u), V((e, t, n, i) => {
				K(r, H(j).currentRatio === 0 ? "No cache reads" : "Cache-read share fell"), K(a, `From ${e ?? ""} to ${t ?? ""}`), K(c, `${n ?? ""} →`), K(l, ` ${i ?? ""}`), Y(f, "aria-label", `Pin previous call ${H(j).previousCallIndex}`), K(p, `call ${H(j).previousCallIndex ?? ""}`);
			}, [
				() => fe(H(j).previousRatio),
				() => fe(H(j).currentRatio),
				() => fe(H(j).previousRatio),
				() => fe(H(j).currentRatio)
			]), U("click", f, () => d()(H(j).previousCallIndex)), G(e, t);
		}, Ye = (e) => {
			var t = vm(), n = B(R(t), 2), r = L(n), i = (e) => {
				var t = _m(), n = R(t), r = B(n), i = z(r), a = z(B(r, 2));
				V((e, t, r, o, s) => {
					K(n, `${e ?? ""} `), K(i, `${t ?? ""} / ${r ?? ""}`), K(a, `${o ?? ""} cache-read tokens out of ${s ?? ""} prompt
              tokens`);
				}, [
					() => fe(H(pe).ratio),
					() => Z(H(pe).reads),
					() => Z(H(pe).prompt),
					() => Q(H(pe).reads),
					() => Q(H(pe).prompt)
				]), G(e, t);
			}, a = (e) => {
				G(e, fa("Unknown"));
			};
			q(r, (e) => {
				H(pe) ? e(i) : e(a, -1);
			}), M(n), G(e, t);
		};
		q(qe, (e) => {
			H(j) ? e(Je) : e(Ye, -1);
		}), M(Ge);
		var Xe = B(Ge, 2), Ze = (e) => {
			$p(e, {
				get turn() {
					return H(x);
				},
				get callIndex() {
					return t.call.index;
				},
				get indexed() {
					return t.indexed;
				},
				get onSelectItem() {
					return u();
				}
			});
		};
		q(Xe, (e) => {
			H(x) && e(Ze);
		});
		var Qe = B(Xe, 2), $e = (e) => {
			var n = Sm(), r = L(n), i = z(r), a = B(r, 2);
			let o;
			var l = L(a), d = (e) => {
				var n = bm(), r = L(n), i = z(r), a = B(r, 4);
				J(a, 21, () => t.call.addedItemIds, Na, (e, t, n) => {
					let r = /* @__PURE__ */ P(() => H(le).get(H(t)));
					var i = ym(), a = L(i), o = L(a);
					{
						let e = /* @__PURE__ */ P(() => de(H(t)));
						gu(o, { get label() {
							return H(e);
						} });
					}
					var c = B(o);
					{
						let e = /* @__PURE__ */ P(() => `${s}-added-${n}`);
						gp(c, {
							get value() {
								return H(r);
							},
							get descriptionId() {
								return H(e);
							}
						});
					}
					M(a), M(i), V((e, t) => {
						Y(a, "aria-label", e), Y(a, "aria-describedby", `${s}-added-${n}`), Y(a, "title", t);
					}, [() => `Select added item ${de(H(t))}`, () => `${de(H(t))} — ${H(r).detail}`]), U("click", a, () => u()(H(t))), G(e, i);
				}), M(a), M(n), V((e) => K(i, `Added items (${e ?? ""})`), [() => Q(t.call.addedItemIds.length)]), G(e, n);
			};
			q(l, (e) => {
				t.call.addedItemIds.length > 0 && e(d);
			});
			var f = B(l, 2), p = (e) => {
				var n = xm(), r = L(n), i = z(r), a = B(r, 2), o = L(a), c = (e) => {
					var t = fa();
					V(() => K(t, `Share of estimated dropped tokens · previous call ${H(ce).index ?? ""}`)), G(e, t);
				}, l = (e) => {
					G(e, fa("Previous\n                  call unavailable"));
				};
				q(o, (e) => {
					H(ce) ? e(c) : e(l, -1);
				}), M(a);
				var d = B(a, 2);
				J(d, 21, () => t.call.droppedItemIds, Na, (e, t, n) => {
					let r = /* @__PURE__ */ P(() => H(ue).get(H(t)));
					var i = ym(), a = L(i), o = L(a);
					{
						let e = /* @__PURE__ */ P(() => de(H(t)));
						gu(o, { get label() {
							return H(e);
						} });
					}
					var c = B(o);
					{
						let e = /* @__PURE__ */ P(() => `${s}-dropped-${n}`);
						gp(c, {
							get value() {
								return H(r);
							},
							get descriptionId() {
								return H(e);
							}
						});
					}
					M(a), M(i), V((e, t) => {
						Y(a, "aria-label", e), Y(a, "aria-describedby", `${s}-dropped-${n}`), Y(a, "title", t);
					}, [() => `Select dropped item ${de(H(t))}`, () => `${de(H(t))} — ${H(r).detail}`]), U("click", a, () => u()(H(t))), G(e, i);
				}), M(d), M(n), V((e) => K(i, `Dropped items (${e ?? ""})`), [() => Q(t.call.droppedItemIds.length)]), G(e, n);
			};
			q(f, (e) => {
				t.call.droppedItemIds.length > 0 && e(p);
			}), M(a), M(n), Ya(n, (e, t) => $o?.(e, t), () => ({
				state: c(),
				key: "changes"
			})), V((e, n, r) => {
				K(i, `Context changes · ${e ?? ""} added / ${n ?? ""} retained / ${r ?? ""} dropped`), o = Za(a, 1, "change-lists svelte-1d84xhe", null, o, { single: t.call.addedItemIds.length === 0 || t.call.droppedItemIds.length === 0 });
			}, [
				() => Q(t.call.transitionItemCounts.added),
				() => Q(t.call.transitionItemCounts.retained),
				() => Q(t.call.transitionItemCounts.dropped)
			]), G(e, n);
		}, et = (e) => {
			var n = Cm(), r = z(n);
			V((e, t, n) => K(r, `Context changes · ${e ?? ""} added / ${t ?? ""} retained / ${n ?? ""} dropped`), [
				() => Q(t.call.transitionItemCounts.added),
				() => Q(t.call.transitionItemCounts.retained),
				() => Q(t.call.transitionItemCounts.dropped)
			]), G(e, n);
		};
		q(Qe, (e) => {
			t.call.addedItemIds.length > 0 || t.call.droppedItemIds.length > 0 ? e($e) : e(et, -1);
		});
		var tt = B(Qe, 2), nt = (e) => {
			var t = Cm(), n = z(t);
			V((e, t) => K(n, `Compaction · ${e ?? ""} removed / ${t ?? ""} retained`), [() => Q(H(h).sourceItemIds.length), () => Q(H(h).retainedItemIds.length)]), G(e, t);
		};
		q(tt, (e) => {
			H(h) && e(nt);
		});
		var rt = B(tt, 2), it = (e) => {
			var t = Tm(), n = B(L(t), 2);
			J(n, 21, () => H(g), Na, (e, t) => {
				var n = wm();
				let r;
				var i = z(n);
				V(() => {
					r = Za(n, 1, "tool-chip svelte-1d84xhe", null, r, { failed: H(t).failed }), K(i, `${H(t).name ?? ""}${H(t).count > 1 ? ` × ${H(t).count}` : ""}${H(t).failed ? " · failed" : ""}`);
				}), G(e, n);
			}), M(n), M(t), G(e, t);
		};
		q(rt, (e) => {
			H(g).length > 0 && e(it);
		});
		var at = B(rt, 2), ot = B(L(at), 2), st = (e) => {
			let n = /* @__PURE__ */ P(() => t.call.usage.placeholder);
			var r = Em(), i = B(R(r), 4), a = L(i);
			J(a, 17, () => [
				["Input", H(n).input],
				["Output", H(n).output],
				["Cache read", H(n).cacheRead],
				["Cache write", H(n).cacheWrite],
				["Cache write 1h", H(n).cacheWrite1h],
				["Reasoning", H(n).reasoning],
				["Total tokens", H(n).totalTokens]
			], Na, (e, t) => {
				var n = /* @__PURE__ */ P(() => m(H(t), 2));
				let r = () => H(n)[0], i = () => H(n)[1];
				var a = sm(), o = L(a), s = z(o), c = z(B(o, 2), !0);
				M(a), V((e) => {
					K(s, `${r() ?? ""} (raw placeholder)`), K(c, e);
				}, [() => Z(i())]), G(e, a);
			}), J(B(a, 2), 17, () => [
				["Input", H(n).cost?.input],
				["Output", H(n).cost?.output],
				["Cache read", H(n).cost?.cacheRead],
				["Cache write", H(n).cost?.cacheWrite],
				["Total", H(n).cost?.total]
			], Na, (e, t) => {
				var n = /* @__PURE__ */ P(() => m(H(t), 2));
				let r = () => H(n)[0], i = () => H(n)[1];
				var a = sm(), o = L(a), s = z(o), c = z(B(o, 2), !0);
				M(a), V((e) => {
					K(s, `${r() ?? ""} cost (raw placeholder)`), K(c, e);
				}, [() => nc(i())]), G(e, a);
			}), M(i), G(e, r);
		};
		q(ot, (e) => {
			t.call.usage.placeholder && e(st);
		});
		var ct = B(ot, 2), lt = (e) => {
			G(e, Dm());
		};
		q(ct, (e) => {
			t.call.provider === "github-copilot" && e(lt);
		});
		var ut = B(ct, 2), dt = L(ut), ft = L(dt), pt = z(ft, !0), mt = z(B(ft, 2), !0);
		M(dt);
		var ht = B(dt, 2), gt = L(ht), _t = z(gt, !0), vt = z(B(gt, 2), !0);
		M(ht);
		var yt = B(ht, 2), bt = L(yt), xt = z(bt, !0), St = z(B(bt, 2), !0);
		M(yt);
		var Ct = B(yt, 2), wt = z(B(L(Ct), 2), !0);
		M(Ct);
		var Tt = B(Ct, 2), Et = z(B(L(Tt), 2), !0);
		M(Tt);
		var Dt = B(Tt, 2), Ot = L(Dt), kt = z(Ot, !0), At = z(B(Ot, 2), !0);
		M(Dt);
		var jt = B(Dt, 2), Mt = (e) => {
			var n = Om(), r = R(n), i = L(r), a = z(i), o = z(B(i, 2), !0);
			M(r);
			var s = B(r, 2), c = L(s), l = z(c, !0), u = z(B(c, 2), !0);
			M(s), V((e) => {
				K(a, `${H(O).label ?? ""} component completeness`), K(o, t.call.economics.costCompleteness), K(l, H(O).promptLabel), K(u, e);
			}, [() => nc(t.call.economics.piPromptCost)]), G(e, n);
		};
		q(jt, (e) => {
			H(D) && H(E) !== "copilot" && e(Mt);
		});
		var Nt = B(jt, 2), Pt = (e) => {
			var n = km(), r = z(B(L(n), 2), !0);
			M(n), V((e) => K(r, e), [() => Z(t.call.reportedTotalTokens)]), G(e, n);
		};
		q(Nt, (e) => {
			H(te) && e(Pt);
		});
		var Ft = B(Nt, 2), It = (e) => {
			var n = Am(), r = R(n), i = L(r), a = z(i), o = z(B(i, 2), !0);
			M(r);
			var s = B(r, 2), c = L(s), l = z(c), u = z(B(c, 2), !0);
			M(s);
			var d = B(s, 2), f = L(d), p = z(f), m = z(B(f, 2), !0);
			M(d);
			var h = B(d, 2), g = L(h), _ = z(g), v = z(B(g, 2), !0);
			M(h), V((e, t, n, r) => {
				K(a, `${H(O).componentPrefix ?? ""} input cost`), K(o, e), K(l, `${H(O).componentPrefix ?? ""} output cost`), K(u, t), K(p, `${H(O).componentPrefix ?? ""} cache-read cost`), K(m, n), K(_, `${H(O).componentPrefix ?? ""} cache-write cost`), K(v, r);
			}, [
				() => nc(t.call.cost?.input),
				() => nc(t.call.cost?.output),
				() => nc(t.call.cost?.cacheRead),
				() => nc(t.call.cost?.cacheWrite)
			]), G(e, n);
		};
		q(Ft, (e) => {
			H(D) && e(It);
		});
		var Lt = B(Ft, 2), Rt = (e) => {
			var n = sm(), r = L(n), i = z(r, !0), a = z(B(r, 2), !0);
			M(n), V((e) => {
				K(i, H(O).totalLabel), K(a, e);
			}, [() => nc(t.call.cost?.total)]), G(e, n);
		};
		q(Lt, (e) => {
			H(te) && e(Rt);
		}), M(ut);
		var zt = B(ut, 2), Bt = (e) => {
			var n = jm(), r = L(n), i = z(r, !0), a = B(r, 2), o = L(a), s = B(o), c = (e) => {
				var t = fa();
				V(() => K(t, `Compaction ${H(he).compactionBefore ?? ""} is nearby context.`)), G(e, t);
			};
			q(s, (e) => {
				H(he).compactionBefore && e(c);
			}), M(a);
			var l = B(a, 2), u = z(l);
			M(n), V((e, t, n, r) => {
				K(i, e), K(o, `Adjacent-call change: ${t ?? ""} to
            ${n ?? ""} prompt tokens; change of
            ${r ?? ""} (${H(he).magnitude ?? ""}). Method:
            ${H(he).method ?? ""}. `), K(u, `Inspect previous call ${H(he).previousCallIndex ?? ""}`);
			}, [
				() => yp(H(he), t.call.index),
				() => Q(H(he).previousPromptTokens),
				() => Q(H(he).currentPromptTokens),
				() => bp(H(he))
			]), U("click", l, () => d()(H(he).previousCallIndex)), G(e, n);
		};
		q(zt, (e) => {
			H(he) && e(Bt);
		});
		var Vt = B(zt, 2), Ht = (e) => {
			var n = Fm(), r = B(R(n), 2);
			J(r, 20, () => H(w), (e) => e, (e, n) => {
				let r = /* @__PURE__ */ P(() => Hf(n, t.indexed.analysis.economics.costBasis, t.indexed.analysis.session.source));
				var i = Pm(), a = L(i), o = (e) => {
					var t = Mm(), n = R(t), i = z(n, !0), a = B(n), o = (e) => {
						var t = fa();
						V(() => K(t, `– ${H(r).impact ?? ""}`)), G(e, t);
					};
					q(a, (e) => {
						H(r).impact && e(o);
					}), V(() => K(i, H(r).title)), G(e, t);
				}, s = (e) => {
					var t = Nm();
					be(), G(e, t);
				};
				q(a, (e) => {
					H(r) ? e(o) : e(s, -1);
				}), M(i), G(e, i);
			}), M(r), G(e, n);
		};
		q(Vt, (e) => {
			H(w).length > 0 && e(Ht);
		}), M(at), Ya(at, (e, t) => $o?.(e, t), () => ({
			state: c(),
			key: "usage"
		}));
		var Ut = B(at, 2), Wt = B(L(Ut), 2), Gt = L(Wt), Kt = z(B(L(Gt), 2), !0);
		M(Gt);
		var qt = B(Gt, 2), Jt = (e) => {
			var n = Im(), r = R(n), i = z(B(L(r), 2), !0);
			M(r);
			var a = B(r, 2), o = z(B(L(a), 2), !0);
			M(a);
			var s = B(a, 2), c = z(B(L(s), 2));
			M(s), V((e, t, n, r) => {
				K(i, e), K(o, t), K(c, `${n ?? ""} (${r ?? ""})`);
			}, [
				() => Z(t.call.tokenAnalysis.knownFramingOverheadTokens),
				() => Z(t.call.tokenAnalysis.calculatedRequestTokens),
				() => Z(t.call.tokenAnalysis.residualTokens),
				() => ic(t.call.tokenAnalysis.residualPercent)
			]), G(e, n);
		}, F = (e) => {
			var t = Lm(), n = B(L(t), 2), r = L(n), i = B(r), a = (e) => {
				var t = fa();
				V((e) => K(t, `(${e ?? ""} of reported input)`), [() => ic((H(p).reported - H(p).reconstructed) / H(p).reported)]), G(e, t);
			};
			q(i, (e) => {
				H(p).reported > 0 && e(a);
			}), M(n), M(t), V((e) => K(r, `${e ?? ""} tokens `), [() => Z(H(p).reported - H(p).reconstructed)]), G(e, t);
		};
		q(qt, (e) => {
			t.call.tokenAnalysis.calculatedRequestTokens === null ? H(p) && e(F, 1) : e(Jt);
		});
		var Yt = B(qt, 2), Xt = z(B(L(Yt), 2), !0);
		M(Yt);
		var I = B(Yt, 2), Zt = z(B(L(I), 2), !0);
		M(I);
		var Qt = B(I, 2), $t = z(B(L(Qt), 2), !0);
		M(Qt);
		var en = B(Qt, 2), tn = z(B(L(en), 2));
		M(en), M(Wt);
		var nn = B(Wt, 2), rn = (e) => {
			var t = zm(), n = B(R(t), 2);
			J(n, 20, () => H(b), (e) => e, (e, t) => {
				let n = /* @__PURE__ */ P(() => el(t));
				var r = Pm(), i = L(r), a = (e) => {
					var t = Mm(), r = R(t), i = z(r, !0), a = B(r), o = (e) => {
						var t = fa();
						V(() => K(t, `– ${H(n).impact ?? ""}`)), G(e, t);
					};
					q(a, (e) => {
						H(n).impact && e(o);
					}), V(() => K(i, H(n).title)), G(e, t);
				}, o = (e) => {
					var t = Rm();
					be(), G(e, t);
				};
				q(i, (e) => {
					H(n) ? e(a) : e(o, -1);
				}), M(r), G(e, r);
			}), M(n), G(e, t);
		};
		q(nn, (e) => {
			H(b).length > 0 && e(rn);
		}), M(Ut), Ya(Ut, (e, t) => $o?.(e, t), () => ({
			state: c(),
			key: "diagnostics"
		}));
		var an = B(Ut, 2), on = B(L(an), 2), sn = L(on), cn = (e) => {
			var n = Bm(), r = R(n), i = z(B(L(r), 2), !0);
			M(r);
			var a = B(r, 2), o = z(B(L(a), 2), !0);
			M(a);
			var s = B(a, 2), c = z(B(L(s), 2), !0);
			M(s), V((e, t, n) => {
				K(i, e), K(o, t), K(c, n);
			}, [
				() => Z(t.call.usage.cacheWrite1h),
				() => lp(t.call.usage.outputReasoningRelationship),
				() => Z(t.call.reportedCompletionTokens)
			]), G(e, n);
		};
		q(sn, (e) => {
			t.call.usage.placeholder || e(cn);
		});
		var ln = B(sn, 2), un = z(B(L(ln), 2), !0);
		M(ln);
		var dn = B(ln, 2), fn = z(B(L(dn), 2), !0);
		M(dn);
		var pn = B(dn, 2), mn = z(B(L(pn), 2), !0);
		M(pn);
		var hn = B(pn, 2), gn = z(B(L(hn), 2), !0);
		M(hn);
		var _n = B(hn, 2), vn = z(B(L(_n), 2));
		M(_n);
		var yn = B(_n, 2), bn = (e) => {
			var n = Vm(), r = z(B(L(n), 2), !0);
			M(n), V(() => K(r, t.call.tokenAnalysis.status)), G(e, n);
		};
		q(yn, (e) => {
			t.call.tokenAnalysis.status !== "unavailable" && e(bn);
		});
		var xn = B(yn, 2), Sn = B(L(xn), 2), Cn = L(Sn), wn = (e) => {
			var t = pm(), n = R(t), r = B(n), i = (e) => {
				var t = Hm(), n = z(t, !0);
				V((e) => K(n, e), [() => Cs(H(ie))]), G(e, t);
			}, a = /* @__PURE__ */ P(() => Cs(H(ie)));
			q(r, (e) => {
				H(a) && e(i);
			}), V((e) => K(n, `${H(ie).provider ?? ""} / ${H(ie).model ?? ""} · ${e ?? ""} `), [() => Ts(H(ie).method)]), G(e, t);
		}, Tn = (e) => {
			var n = fa();
			V(() => K(n, `Tokenizer profile unavailable · ${t.call.tokenizationProfileId ?? ""}`)), G(e, n);
		}, En = (e) => {
			G(e, fa("Unavailable"));
		};
		q(Cn, (e) => {
			H(ie) ? e(wn) : t.call.tokenizationProfileId ? e(Tn, 1) : e(En, -1);
		}), M(Sn), M(xn);
		var Dn = B(xn, 2), On = z(B(L(Dn), 2));
		M(Dn);
		var kn = B(Dn, 2), An = z(B(L(kn), 2));
		M(kn), M(on), M(an), Ya(an, (e, t) => $o?.(e, t), () => ({
			state: c(),
			key: "estimator"
		}));
		var jn = B(an, 2), Mn = B(L(jn), 2), Nn = L(Mn), Pn = B(L(Nn), 2), Fn = L(Pn), In = z(Fn, !0);
		fc(B(Fn, 2), {
			get value() {
				return t.call.sourceRecordId;
			},
			label: "source record ID"
		}), M(Pn), M(Nn);
		var Ln = B(Nn, 2), Rn = (e) => {
			var n = Um(), r = B(L(n), 2), i = L(r), a = z(i, !0);
			fc(B(i, 2), {
				get value() {
					return t.call.tokenizationProfileId;
				},
				label: "tokenization profile ID"
			}), M(r), M(n), V(() => K(a, t.call.tokenizationProfileId)), G(e, n);
		};
		q(Ln, (e) => {
			t.call.tokenizationProfileId && e(Rn);
		});
		var zn = B(Ln, 2), Bn = (e) => {
			var n = Wm(), r = B(L(n), 2), i = L(r), a = z(i, !0);
			fc(B(i, 2), {
				get value() {
					return t.call.economics.policyId;
				},
				label: "economics policy ID"
			}), M(r), M(n), V(() => K(a, t.call.economics.policyId)), G(e, n);
		};
		q(zn, (e) => {
			t.call.economics.policyId && e(Bn);
		}), M(Mn);
		var Vn = B(Mn, 2), Hn = L(Vn), Un = z(B(L(Hn), 2), !0);
		M(Hn);
		var Wn = B(Hn, 2), Gn = (e) => {
			var t = Gm(), n = R(t), r = z(B(L(n), 2));
			M(n);
			var i = B(n, 2), a = B(L(i), 2), o = z(L(a), !0);
			M(a), M(i), V((e, t) => {
				K(r, `${e ?? ""} removed ·
              ${t ?? ""} retained`), K(o, H(h).id);
			}, [() => Q(H(h).sourceItemIds.length), () => Q(H(h).retainedItemIds.length)]), G(e, t);
		};
		q(Wn, (e) => {
			H(h) && e(Gn);
		}), M(Vn);
		var Kn = B(Vn, 2), qn = (e) => {
			var n = Jm(), r = B(R(n), 2);
			J(r, 21, () => t.call.toolCallsAfter, (e) => e.id, (e, t) => {
				var n = qm(), r = L(n), i = B(r), a = z(i, !0), o = B(i, 2);
				{
					let e = /* @__PURE__ */ P(() => `${H(t).name} tool-call ID`);
					fc(o, {
						get value() {
							return H(t).id;
						},
						get label() {
							return H(e);
						}
					});
				}
				var s = B(o, 2), c = (e) => {
					G(e, Km());
				};
				q(s, (e) => {
					H(t).failed && e(c);
				}), M(n), V(() => {
					K(r, `${H(t).name ?? ""} `), K(a, H(t).id);
				}), G(e, n);
			}), M(r), G(e, n);
		};
		q(Kn, (e) => {
			H(g).length > 0 && e(qn);
		});
		var Jn = B(Kn, 2), Yn = (e) => {
			var t = Xm(), n = B(R(t), 2);
			J(n, 20, () => H(v), (e) => e, (e, t) => {
				var n = Ym(), r = z(L(n), !0);
				M(n), V(() => K(r, t)), G(e, n);
			}), M(n), G(e, t);
		};
		q(Jn, (e) => {
			H(v).length > 0 && e(Yn);
		});
		var Xn = B(Jn, 2), Zn = (e) => {
			var t = Zm(), n = B(R(t), 2);
			J(n, 20, () => H(w), (e) => e, (e, t) => {
				var n = Ym(), r = z(L(n), !0);
				M(n), V(() => K(r, t)), G(e, n);
			}), M(n), G(e, t);
		};
		q(Xn, (e) => {
			H(w).length > 0 && e(Zn);
		}), M(jn), Ya(jn, (e, t) => $o?.(e, t), () => ({
			state: c(),
			key: "identifiers"
		})), M(n), V((e, r, i, a, c, u, d, f, p, m, h, g, _, v, y, b, x, ee, C, w, T, E, D, te, O, k) => {
			Y(n, "aria-label", `${l() ? "Pinned" : "Model"} call ${t.call.index}`), K(o, `${l() ? "Pinned call" : "Call"}
          ${t.call.index ?? ""}`), K(S, `${t.call.provider ?? "Unknown provider" ?? ""} / ${t.call.model ?? "Unknown model" ?? ""}`), K(Oe, `${e ?? ""} `), Y(Fe, "aria-describedby", `${s}-cost`), K(Ie, r), K(N, i), Ke = Za(Ge, 1, "cache-share svelte-1d84xhe", null, Ke, { drop: H(j) !== null }), K(pt, H(ge) ? _e[H(ge)] : "Input as recorded"), K(mt, a), K(_t, t.call.economics.policyId ? "Cache read" : "Cache read (raw field)"), K(vt, c), K(xt, u), K(St, d), K(wt, f), K(Et, p), K(kt, H(ge) ? ye[H(ge)] : "Fresh / uncached input share"), K(At, m), K(Kt, h), K(Xt, g), K(Zt, _), K($t, v), K(tn, `${y ?? ""} /
            ${b ?? ""} calls`), K(un, x), K(fn, ee), K(mn, C), K(gn, t.call.cumulativeReportedUsageCompleteness), K(vn, `${w ?? ""}
            items complete · ${T ?? ""} partial
            · ${E ?? ""} unavailable`), K(On, `${D ?? ""} calls`), K(An, `${te ?? ""} /
            ${O ?? ""} /
            ${k ?? ""}`), K(In, t.call.sourceRecordId), K(Un, t.call.stopReason ?? "Unknown");
		}, [
			() => t.call.usage.placeholder ? "Unavailable" : Z(t.call.reportedPromptTokens),
			() => t.call.usage.placeholder ? "Unavailable" : Yf(t.call.costAssessment),
			() => qf(t.call.costAssessment, t.indexed.analysis.session.source),
			() => H(me) && H(ge) ? "Unknown" : Z(t.call.usage.input),
			() => H(me) ? "Unknown" : Z(t.call.usage.cacheRead),
			() => xe(),
			() => ve(),
			() => H(pe) ? fe(H(pe).ratio) : t.call.economics.cacheReadRatio === null ? Se(null) : "Unknown",
			() => Ce(),
			() => we(),
			() => Z(t.call.tokenAnalysis.calculatedVisibleTokens),
			() => tm(t.call.tokenAnalysis.addedTokens, Z, H(f)),
			() => tm(t.call.tokenAnalysis.retainedTokens, Z, H(f)),
			() => tm(t.call.tokenAnalysis.droppedTokens, Z, H(f)),
			() => Z(t.call.tokenAnalysis.age.oldestLiveItemAgeCalls),
			() => Z(t.call.tokenAnalysis.age.medianLiveItemAgeCalls),
			() => Z(t.call.cumulativeReportedPromptTokens),
			() => Z(t.call.cumulativeReportedCompletionTokens),
			() => Z(t.call.cumulativeReportedReasoningTokens),
			() => lc(t.call.tokenAnalysis.estimateCoverage.completeItems, t.call.tokenAnalysis.estimateCoverage.totalItems),
			() => Q(t.call.tokenAnalysis.estimateCoverage.partialItems),
			() => Q(t.call.tokenAnalysis.estimateCoverage.unavailableItems),
			() => tm(t.call.tokenAnalysis.age.tokenWeightedMeanAgeCalls, Z, H(f)),
			() => Q(t.call.tokenAnalysis.age.itemsAtLeast5CallsOld),
			() => Q(t.call.tokenAnalysis.age.itemsAtLeast10CallsOld),
			() => Q(t.call.tokenAnalysis.age.itemsAtLeast20CallsOld)
		]), G(e, n);
	};
	q(Ee, (e) => {
		t.call && e(De);
	}), G(e, Te), Ze(), i();
}
ea(["click"]);
// src/lib/components/ItemPreview.svelte
var th = /* @__PURE__ */ W("<pre class=\"svelte-cl7alh\"> </pre>"), nh = /* @__PURE__ */ W("<p class=\"preview-note svelte-cl7alh\">Expanded preview truncated.</p>"), rh = /* @__PURE__ */ W("<pre class=\"svelte-cl7alh\"> </pre> <!>", 1), ih = /* @__PURE__ */ W("<p class=\"content-preview svelte-cl7alh\"><b>Content preview</b> <!></p>"), ah = /* @__PURE__ */ W("<p class=\"preview-note svelte-cl7alh\">No content preview is available.</p>"), oh = /* @__PURE__ */ W("<p class=\"preview-note svelte-cl7alh\" role=\"status\">Loading content…</p>"), sh = /* @__PURE__ */ W("<p class=\"preview-note svelte-cl7alh\" role=\"alert\"> </p> <button type=\"button\" class=\"preview-toggle svelte-cl7alh\">Retry</button>", 1), ch = /* @__PURE__ */ W("<button type=\"button\" class=\"preview-toggle svelte-cl7alh\">Load more</button>"), lh = /* @__PURE__ */ W("<button type=\"button\" class=\"preview-toggle svelte-cl7alh\"> </button>"), uh = /* @__PURE__ */ W("<div class=\"preview-details\"><!> <!> <!> <!></div>"), dh = {
	hash: "svelte-cl7alh",
	code: ".content-preview.svelte-cl7alh {color:var(--text);white-space:pre-wrap;overflow-wrap:anywhere;}.preview-note.svelte-cl7alh {color:var(--secondary);font-size:var(--text-sm);}.preview-toggle.svelte-cl7alh {display:block;width:fit-content;margin:7px 0 0 auto;min-height:28px;padding:4px 8px;font-size:var(--text-xs);color:var(--secondary);background:transparent;border:1px solid transparent;}.preview-toggle.svelte-cl7alh:enabled:hover {text-decoration:underline;background:var(--plot);}pre.svelte-cl7alh {color:var(--text);background:var(--plot);border-radius:var(--control-radius);margin:7px 0 0;padding:8px;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;}"
};
function fh(e, t) {
	Xe(t, !0), Ja(e, dh);
	let n = /* @__PURE__ */ P(() => t.preview?.expandedText), r = /* @__PURE__ */ P(() => H(n) !== void 0 && (H(n) !== t.preview?.text || t.preview?.expandedTruncated)), i = /* @__PURE__ */ P(() => !!t.loadItemContent && H(n) === void 0 && !!t.preview?.truncated && t.preview.kind !== "unavailable"), a = /* @__PURE__ */ F(!1), o = /* @__PURE__ */ F(null), s = /* @__PURE__ */ F(null), c = /* @__PURE__ */ F(null), l = /* @__PURE__ */ F("");
	function u() {
		H(c)?.abort(), I(c, null), I(o, null), I(s, null), I(l, ""), I(a, !1);
	}
	async function d() {
		if (!t.loadItemContent || H(c)) return;
		I(a, !0), I(l, "");
		let e = new AbortController();
		I(c, e);
		try {
			let n = await t.loadItemContent(t.sessionId, t.itemId, H(s), e.signal);
			if (e.signal.aborted) return;
			I(o, (H(o) ?? "") + n.text), I(s, n.nextCursor, !0);
		} catch (t) {
			e.signal.aborted || I(l, t instanceof Error ? t.message : "Could not load item content.", !0);
		} finally {
			H(c) === e && I(c, null);
		}
	}
	Wo(() => H(c)?.abort());
	var f = uh(), p = L(f), m = (e) => {
		var t = th(), n = z(t, !0);
		V(() => K(n, H(o))), G(e, t);
	}, h = (e) => {
		var r = rh(), i = R(r), a = z(i, !0), o = B(i, 2), s = (e) => {
			G(e, nh());
		};
		q(o, (e) => {
			t.preview?.expandedTruncated && e(s);
		}), V(() => K(a, H(n))), G(e, r);
	}, g = (e) => {
		var n = ih();
		Lp(B(L(n), 2), { get text() {
			return t.preview.text;
		} }), M(n), G(e, n);
	}, _ = (e) => {
		G(e, ah());
	};
	q(p, (e) => {
		H(a) && H(o) !== null ? e(m) : H(r) && t.legacyExpanded ? e(h, 1) : t.preview?.text ? e(g, 2) : e(_, -1);
	});
	var v = B(p, 2), y = (e) => {
		G(e, oh());
	}, b = (e) => {
		var t = sh(), n = R(t), r = z(n, !0), i = B(n, 2);
		V(() => K(r, H(l))), U("click", i, d), G(e, t);
	};
	q(v, (e) => {
		H(c) ? e(y) : H(l) && e(b, 1);
	});
	var x = B(v, 2), S = (e) => {
		var t = ch();
		V(() => t.disabled = !!H(c)), U("click", t, d), G(e, t);
	};
	q(x, (e) => {
		H(a) && H(s) !== null && !H(l) && e(S);
	});
	var ee = B(x, 2), C = (e) => {
		var t = lh(), n = z(t, !0);
		V(() => {
			Y(t, "aria-expanded", H(a)), K(n, H(a) ? "Show less" : "Show more");
		}), U("click", t, () => H(a) ? u() : d()), G(e, t);
	}, w = (e) => {
		var n = lh(), r = z(n, !0);
		V(() => {
			Y(n, "aria-expanded", t.legacyExpanded), K(r, t.legacyExpanded ? "Show less" : "Show more");
		}), U("click", n, function(...e) {
			t.onToggleLegacy?.apply(this, e);
		}), G(e, n);
	};
	q(ee, (e) => {
		H(i) || H(a) ? e(C) : H(r) && e(w, 1);
	}), M(f), G(e, f), Ze();
}
ea(["click"]);
// src/lib/components/LineageLinks.svelte
var ph = /* @__PURE__ */ W("<button type=\"button\" class=\"svelte-1tjf0x2\"> </button>"), mh = /* @__PURE__ */ W("<div class=\"relations svelte-1tjf0x2\"><!></div>"), hh = /* @__PURE__ */ W("<details class=\"svelte-1tjf0x2\"><summary class=\"svelte-1tjf0x2\"> </summary> <!></details>"), gh = /* @__PURE__ */ W("<div class=\"relations svelte-1tjf0x2\"><span class=\"svelte-1tjf0x2\"> </span><!></div>"), _h = {
	hash: "svelte-1tjf0x2",
	code: "summary.svelte-1tjf0x2 {color:var(--text);cursor:pointer;}details.svelte-1tjf0x2 .relations:where(.svelte-1tjf0x2) {margin-top:5px;}.relations.svelte-1tjf0x2 {display:flex;flex-wrap:wrap;align-items:center;gap:5px;}span.svelte-1tjf0x2 {color:var(--secondary);font-size:var(--text-sm);}button.svelte-1tjf0x2 {max-width:100%;overflow-wrap:anywhere;text-align:left;}"
};
function vh(e, t) {
	Xe(t, !0), Ja(e, _h);
	let n = (e) => {
		var n = pa();
		J(R(n), 17, () => t.ids, Na, (e, n) => {
			let r = /* @__PURE__ */ P(() => t.itemLabel(H(n)));
			var i = ph(), a = z(i, !0);
			V(() => {
				Y(i, "aria-label", `Select ${t.direction} ${H(r)}`), K(a, H(r));
			}), U("click", i, () => t.onSelectItem(H(n))), G(e, i);
		}), G(e, n);
	}, r = /* @__PURE__ */ F(!1);
	var i = pa(), a = R(i), o = (e) => {
		var i = hh(), a = L(i), o = z(a), s = B(a, 2), c = (e) => {
			var t = mh(), r = L(t);
			n(r), M(t), G(e, t);
		};
		q(s, (e) => {
			H(r) && e(c);
		}), M(i), V(() => K(o, `${t.label ?? ""} (${t.ids.length ?? ""})`)), jo("open", "toggle", i, (e) => I(r, e), () => H(r)), G(e, i);
	}, s = (e) => {
		var r = gh(), i = L(r), a = z(i, !0), o = B(i);
		n(o), M(r), V(() => K(a, t.label)), G(e, r);
	};
	q(a, (e) => {
		t.ids.length > 3 ? e(o) : t.ids.length && e(s, 1);
	}), G(e, i), Ze();
}
ea(["click"]);
// src/lib/session-links.ts
function yh(e) {
	return e.metadata.childSession || null;
}
function bh(e, t = null) {
	let n = new URLSearchParams({ session: e });
	return t !== null && n.set("child", t), `#${n}`;
}
function xh(e, t) {
	return e.filter((e) => e.parentReference === t);
}
// src/lib/compaction-details.ts
var Sh = /* @__PURE__ */ new Set(["automatic", "manual"]), Ch = /* @__PURE__ */ new Set([
	"keptFromEntry",
	"recentExchange",
	"preservedSegment",
	"summaryOnly",
	"replacementHistory",
	"keptLastMessages",
	"inferredFromInput"
]), wh = [
	"durationMs",
	"messagesBefore",
	"messagesRemoved",
	"messagesKept",
	"messagesAddedWhileRunning",
	"tokensAfter",
	"systemTokensAfter",
	"toolDefinitionTokensAfter",
	"conversationTokensAfter"
];
function Th(e, t) {
	let n = e.details, r = (t) => {
		throw new $(`Compaction ${e.id} has ${t}`);
	};
	if (!n || typeof n != "object") return r("no details");
	n.trigger !== null && !Sh.has(n.trigger) && r("an unknown trigger"), n.rule !== null && !Ch.has(n.rule) && r("an unknown rule"), n.instructions !== null && typeof n.instructions != "string" && r("invalid instructions");
	for (let e of wh) {
		let t = n[e];
		t !== null && (!Number.isSafeInteger(t) || t < 0) && r(`an invalid ${e}`);
	}
	let i = n.startedBeforeModelCall;
	i !== null && (!Number.isSafeInteger(i) || i < 1 || i > e.beforeModelCall) && r("a start after it is applied"), n.summaryCall !== null && !t.has(n.summaryCall) && r("an unknown summary call");
}
var Eh = (e, t, n) => `${Q(e)} ${e === 1 ? t : n}`;
function Dh(e, t) {
	let n = Gf(t), r = e.details, i = e.retainedItemIds.length;
	switch (r.rule) {
		case "keptLastMessages": {
			let e = r.messagesKept ?? 0, t = r.messagesAddedWhileRunning;
			return `${n} kept the last ${Eh(e, "message", "messages")} from when the compaction started` + (t ? `, and the ${Eh(t, "message", "messages")} added while it ran.` : ".");
		}
		case "keptFromEntry": return `${n} kept everything from the first entry it marked to keep: ${Eh(i, "item", "items")}.`;
		case "preservedSegment": return `${n} kept the recent messages it recorded as preserved: ${Eh(r.messagesKept ?? i, "message", "messages")}.`;
		case "recentExchange": return `${n} kept its summary and the recent exchange it saved with it, as one item.`;
		case "replacementHistory": return `${n} recorded the conversation that replaced the old one; ${Eh(i, "item", "items")} in it were already in context.`;
		case "summaryOnly": return `${n} kept only its summary.`;
		case "inferredFromInput": return `${n} does not record what it kept, so this was worked out from the next call's input.`;
		default: return null;
	}
}
function Oh(e, t, n) {
	let r = e.details, i = Gf(t), a = [];
	if (r.trigger && a.push({
		label: "Started",
		value: r.trigger === "manual" ? r.instructions ? `By the user, with the focus “${r.instructions}”` : "By the user" : `Automatically by ${i}`
	}), a.push({
		label: "When",
		value: r.startedBeforeModelCall !== null && r.startedBeforeModelCall < e.beforeModelCall ? `Started before call ${r.startedBeforeModelCall} and ran in the background; applied before call ${e.beforeModelCall}` : `Before call ${e.beforeModelCall}`
	}), r.durationMs !== null && a.push({
		label: "Took",
		value: Np(r.durationMs)
	}), a.push({
		label: "Items",
		value: `${Q(e.sourceItemIds.length)} removed · ${Q(e.retainedItemIds.length)} kept`
	}), r.messagesBefore !== null || r.messagesRemoved !== null) {
		let e = [
			r.messagesBefore !== null && `${Q(r.messagesBefore)} before`,
			r.messagesRemoved !== null && `${Q(r.messagesRemoved)} removed`,
			r.messagesKept !== null && `${Q(r.messagesKept)} kept`
		].filter(Boolean);
		a.push({
			label: `Messages, as ${i} counts them`,
			value: e.join(" · ")
		});
	} else r.messagesKept !== null && a.push({
		label: `Messages, as ${i} counts them`,
		value: `${Q(r.messagesKept)} kept`
	});
	(e.tokensBefore !== null || r.tokensAfter !== null) && a.push({
		label: `Tokens, as ${i} counts them`,
		value: [e.tokensBefore !== null && `${Q(e.tokensBefore)} before`, r.tokensAfter !== null && `${Q(r.tokensAfter)} after`].filter(Boolean).join(" · ")
	});
	let o = [
		r.systemTokensAfter !== null && `${Q(r.systemTokensAfter)} system prompt`,
		r.toolDefinitionTokensAfter !== null && `${Q(r.toolDefinitionTokensAfter)} tool definitions`,
		r.conversationTokensAfter !== null && `${Q(r.conversationTokensAfter)} conversation`
	].filter(Boolean);
	o.length > 0 && a.push({
		label: "After it, in tokens",
		value: o.join(" · ")
	});
	let s = r.summaryCall === null ? null : n.get(r.summaryCall) ?? null;
	return a.push({
		label: "Its own call",
		value: s ? `Call ${s.index} · ${Z(s.reportedPromptTokens)} input · ${nc(s.costAssessment.amount)}` : `Not recorded by ${i}`
	}), {
		rule: Dh(e, t),
		rows: a,
		summaryCall: s
	};
}
// src/lib/components/ItemDetails.svelte
var kh = /* @__PURE__ */ W("<p class=\"presence-note svelte-bb734v\">This item has no model-call presence, so it has no location to reveal in Context River.</p>"), Ah = /* @__PURE__ */ W("<p class=\"presence-note svelte-bb734v\"> </p>"), jh = /* @__PURE__ */ W("<button type=\"button\">Reveal in River</button>"), Mh = /* @__PURE__ */ W("<button type=\"button\"> </button>"), Nh = /* @__PURE__ */ W("<small class=\"svelte-bb734v\">Latest actual presence; not a newly pinned call.</small>"), Ph = /* @__PURE__ */ W("<small class=\"svelte-bb734v\"> </small>"), Fh = /* @__PURE__ */ W("<small class=\"svelte-bb734v\">Includes partial, heuristic or unavailable profile estimates.</small>"), Ih = /* @__PURE__ */ W("Started <a class=\"svelte-bb734v\"> </a>", 1), Lh = /* @__PURE__ */ W("<h4 class=\"svelte-bb734v\">Child session</h4> <p class=\"svelte-bb734v\"><!></p>", 1), Rh = /* @__PURE__ */ W("<p class=\"svelte-bb734v\"> </p>"), zh = /* @__PURE__ */ W("<div><dt class=\"svelte-bb734v\"> </dt> <dd class=\"svelte-bb734v\"> </dd></div>"), Bh = /* @__PURE__ */ W("<p class=\"svelte-bb734v\"> </p> <!> <dl class=\"detail-rows compaction-rows svelte-bb734v\"></dl> <!>", 1), Vh = /* @__PURE__ */ W("<h4 class=\"svelte-bb734v\">Compaction</h4> <!> <!> <!>", 1), Hh = /* @__PURE__ */ W("<b class=\"svelte-bb734v\"> </b>"), Uh = /* @__PURE__ */ W("<li class=\"svelte-bb734v\"><!> <!></li>"), Wh = /* @__PURE__ */ W("<h4 class=\"svelte-bb734v\">Versions</h4> <ol class=\"versions svelte-bb734v\"></ol>", 1), Gh = /* @__PURE__ */ W("<!> <!>", 1), Kh = /* @__PURE__ */ W("<div class=\"lineage-actions svelte-bb734v\"><b>Lineage</b> <!></div>"), qh = /* @__PURE__ */ W("<small class=\"metric-note\"> </small>"), Jh = /* @__PURE__ */ W(" <!>", 1), Yh = /* @__PURE__ */ W("<div><dt class=\"svelte-bb734v\">Selected estimate method</dt> <dd class=\"svelte-bb734v\"> </dd></div> <div><dt class=\"svelte-bb734v\">Selected estimate coverage</dt> <dd class=\"svelte-bb734v\"> </dd></div>", 1), Xh = /* @__PURE__ */ W("<p class=\"svelte-bb734v\">Unavailable</p>"), Zh = /* @__PURE__ */ W("<li><b> </b> </li>"), Qh = /* @__PURE__ */ W("<ul class=\"svelte-bb734v\"></ul>"), $h = /* @__PURE__ */ W("<b> </b><!>", 1), eg = /* @__PURE__ */ W("<b>Unrecognised diagnostic</b>. See the code in Technical identifiers.", 1), tg = /* @__PURE__ */ W("<li><!></li>"), ng = /* @__PURE__ */ W("<h4 class=\"svelte-bb734v\">Diagnostic explanations</h4> <ul class=\"diagnostics svelte-bb734v\"></ul>", 1), rg = /* @__PURE__ */ W("<div><dt class=\"svelte-bb734v\">Estimate profile ID</dt> <dd class=\"svelte-bb734v\"><code class=\"svelte-bb734v\"> </code> <!></dd></div>"), ig = /* @__PURE__ */ W("<div><dt class=\"svelte-bb734v\">Source record ID</dt> <dd class=\"svelte-bb734v\"><code class=\"svelte-bb734v\"> </code> <!></dd></div>"), ag = /* @__PURE__ */ W("<div><dt class=\"svelte-bb734v\">Source tool-call ID</dt> <dd class=\"svelte-bb734v\"><code class=\"svelte-bb734v\"> </code> <!></dd></div>"), og = /* @__PURE__ */ W("<h4 class=\"svelte-bb734v\">Source metadata</h4> <ul class=\"svelte-bb734v\"></ul>", 1), sg = /* @__PURE__ */ W("<li><code class=\"svelte-bb734v\"> </code></li>"), cg = /* @__PURE__ */ W("<h4 class=\"svelte-bb734v\">Raw diagnostic codes</h4> <ul class=\"svelte-bb734v\"></ul>", 1), lg = /* @__PURE__ */ W("<header class=\"item-identity svelte-bb734v\"><div class=\"svelte-bb734v\"><span class=\"svelte-bb734v\"> </span> <h3 id=\"selected-item-summary\" class=\"selected-item-summary svelte-bb734v\" tabindex=\"-1\"> </h3></div></header> <!> <!> <!> <!> <details class=\"svelte-bb734v\"><summary class=\"svelte-bb734v\">Content preview</summary> <!></details> <dl class=\"essential-metrics svelte-bb734v\"><div><dt class=\"svelte-bb734v\">Lifetime</dt> <dd class=\"svelte-bb734v\"><!></dd></div> <div><dt class=\"svelte-bb734v\"><!></dt> <dd class=\"svelte-bb734v\"> <!></dd></div> <div><dt class=\"svelte-bb734v\">Whole-session exposure<!></dt> <dd class=\"svelte-bb734v\"> <!> <!></dd></div></dl> <!> <!> <!> <!> <details class=\"item-diagnostics svelte-bb734v\"><summary class=\"svelte-bb734v\">Diagnostics</summary> <dl class=\"detail-rows svelte-bb734v\"><div><dt class=\"svelte-bb734v\">Estimate basis</dt> <dd class=\"svelte-bb734v\"><!> </dd></div> <div><dt class=\"svelte-bb734v\">Token coverage</dt> <dd class=\"svelte-bb734v\"> </dd></div> <div><dt class=\"svelte-bb734v\">Serialized diagnostic size</dt> <dd class=\"svelte-bb734v\"> </dd></div> <!></dl> <h4 class=\"svelte-bb734v\">Profile estimates</h4> <!> <!></details> <details class=\"technical-identifiers svelte-bb734v\"><summary class=\"svelte-bb734v\">Technical identifiers</summary> <dl class=\"identifier-list svelte-bb734v\"><!> <div><dt class=\"svelte-bb734v\">Context ID</dt> <dd class=\"svelte-bb734v\"><code class=\"svelte-bb734v\"> </code><!></dd></div> <!> <!></dl> <!> <!></details>", 1), ug = /* @__PURE__ */ W("<p class=\"svelte-bb734v\">Select an item to inspect its context.</p>"), dg = /* @__PURE__ */ W("<section class=\"item-details svelte-bb734v\" aria-live=\"polite\"><!></section>"), fg = {
	hash: "svelte-bb734v",
	code: ".item-details.svelte-bb734v {color:var(--text);min-width:0;}.item-identity.svelte-bb734v {position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:4px 0 7px;background:var(--surface);}.item-identity.svelte-bb734v > div:where(.svelte-bb734v) {display:grid;min-width:0;gap:5px;}.item-identity.svelte-bb734v span:where(.svelte-bb734v) {display:inline-block;color:var(--text);border:1px solid var(--separator);border-radius:999px;padding:2px 7px;font-size:var(--text-sm);}h3.svelte-bb734v {color:var(--text-strong);font-size:var(--text-lg);margin:0 0 6px;overflow-wrap:anywhere;}h3.svelte-bb734v:focus {outline:2px solid var(--accent);outline-offset:2px;}a.svelte-bb734v {color:var(--accent);}h4.svelte-bb734v {margin:11px 0 4px;color:var(--text);font-size:var(--text-sm);}.presence-note.svelte-bb734v {color:var(--secondary);font-size:var(--text-sm);}details.svelte-bb734v {margin-top:10px;}summary.svelte-bb734v {color:var(--text);cursor:pointer;}.essential-metrics.svelte-bb734v,\n  .detail-rows.svelte-bb734v {display:grid;grid-template-columns:minmax(0, 1fr);gap:7px 14px;margin:10px 0 0;}dt.svelte-bb734v {color:var(--secondary);font-size:var(--text-sm);}dd.svelte-bb734v {margin:1px 0 0;overflow-wrap:anywhere;color:var(--text);}.essential-metrics.svelte-bb734v dd:where(.svelte-bb734v) small:where(.svelte-bb734v) {display:block;margin-top:2px;color:var(--secondary);font-size:var(--text-sm);}.versions.svelte-bb734v {display:grid;gap:6px;margin:0;padding:0;list-style:none;font-size:var(--text-sm);}.versions.svelte-bb734v li:where(.svelte-bb734v) {display:grid;justify-items:start;gap:2px;}.versions.svelte-bb734v b:where(.svelte-bb734v) {font-weight:600;}.versions.svelte-bb734v small:where(.svelte-bb734v) {color:var(--secondary);overflow-wrap:anywhere;}.lineage-actions.svelte-bb734v {display:grid;grid-template-columns:minmax(0, 1fr);gap:7px;margin-top:10px;}.diagnostics.svelte-bb734v,\n  .item-diagnostics.svelte-bb734v ul:where(.svelte-bb734v),\n  .technical-identifiers.svelte-bb734v ul:where(.svelte-bb734v) {margin:4px 0 0;padding-left:18px;overflow-wrap:anywhere;font-size:var(--text-sm);}.identifier-list.svelte-bb734v {display:grid;gap:7px;margin:8px 0 0;}.identifier-list.svelte-bb734v dd:where(.svelte-bb734v) {display:grid;justify-items:start;gap:4px;}code.svelte-bb734v {color:var(--secondary);overflow-wrap:anywhere;user-select:all;}.technical-identifiers.svelte-bb734v code:where(.svelte-bb734v) {display:block;}p.svelte-bb734v {margin:8px 0 0;}"
};
function pg(e, t) {
	Xe(t, !0), Ja(e, fg);
	let n = () => Bo(a, "$threadLabels", r), [r, i] = Vo(), { labels: a } = Ko(), o = (...e) => Jo(Yc(...e), n()), s = X(t, "sections", 23, Qo), c = X(t, "onInspectCall", 3, () => {}), l = X(t, "callIndex", 3, null), u = X(t, "pinnedCallIndex", 3, null), d = X(t, "onSelectItem", 3, () => {}), f = X(t, "onRevealInRiver", 3, () => {}), p = X(t, "sessions", 19, () => []), h = /* @__PURE__ */ P(() => t.item ? yh(t.item) : null), g = /* @__PURE__ */ P(() => H(h) ? p().find((e) => e.id === H(h)) : void 0), _ = /* @__PURE__ */ P(() => t.item ? t.indexed.compactionBySourceId.get(t.item.id) ?? [] : []), v = /* @__PURE__ */ P(() => t.item ? Lu(t.indexed, t.item.id) : null), y = /* @__PURE__ */ P(() => H(v) ? Oh(H(v), t.indexed.analysis.session.source, t.indexed.callByIndex) : null), b = /* @__PURE__ */ P(() => t.item ? t.indexed.compactionsByRetainedId.get(t.item.id) ?? [] : []), x = /* @__PURE__ */ P(() => t.item ? (t.indexed.incomingLineage.get(t.item.id) ?? []).map((e) => e.from) : []), S = /* @__PURE__ */ P(() => t.item ? (t.indexed.outgoingLineage.get(t.item.id) ?? []).map((e) => e.to) : []), ee = /* @__PURE__ */ P(() => t.item ? t.indexed.versionByItemId.get(t.item.id) ?? null : null), C = /* @__PURE__ */ P(() => t.item && H(ee) ? Mu(t.indexed.itemById, t.indexed.versionByItemId, t.item.id) : []), w = /* @__PURE__ */ P(() => t.indexed.analysis.modelCalls.length), T = /* @__PURE__ */ P(() => l() === null ? null : t.indexed.callByIndex.get(l()) ?? null), E = /* @__PURE__ */ P(() => u() === null ? null : t.indexed.callByIndex.get(u()) ?? null), D = /* @__PURE__ */ P(() => t.item !== null && H(E) !== null && !H(E).contextItemIds.includes(t.item.id)), te = /* @__PURE__ */ P(() => t.item?.presence.length ? t.indexed.callByIndex.get(t.item.presence[0].startCall) ?? null : null), O = /* @__PURE__ */ P(() => t.item && t.item.presence.length > 0 ? t.indexed.callByIndex.get(t.item.lastModelCall) ?? null : null), k = /* @__PURE__ */ P(() => H(T) && H(T).contextItemIds.includes(t.item?.id ?? "") ? H(T) : u() === null ? H(O) : null), ne = /* @__PURE__ */ P(() => H(T) === null && H(k) !== null), A = /* @__PURE__ */ P(() => t.item && H(k) ? t.item.tokenEstimates.find((e) => e.profileId === H(k)?.tokenizationProfileId) : void 0), re = /* @__PURE__ */ P(() => H(A) ? t.indexed.analysis.tokenAnalysis.profiles.find((e) => e.id === H(A).profileId) ?? null : null), ie = /* @__PURE__ */ P(() => s().expandedPreview);
	function ae() {
		I(ie, !H(ie)), s().expandedPreview = H(ie);
	}
	let oe = /* @__PURE__ */ P(() => [...new Set(t.item?.tokenEstimates.flatMap((e) => e.noteCodes) ?? [])]);
	function se(e) {
		return o(t.indexed.itemById.get(e), e);
	}
	function ce(e) {
		let n = t.indexed.callByIndex.get(e.firstModelCall)?.tokenizationProfileId ?? "";
		return t.indexed.itemEstimateByProfile.get(e.id)?.get(n)?.tokens ?? null;
	}
	function le(e, t) {
		return `Version ${t} · ${$s(e.presence)} · ${Z(ce(e))} tokens`;
	}
	var ue = dg(), de = L(ue), fe = (e) => {
		var n = lg(), r = R(n), i = L(r), a = L(i), l = z(a), p = z(B(a, 2), !0);
		M(i), M(r);
		var T = B(r, 2), O = (e) => {
			G(e, kh());
		}, ce = (e) => {
			var t = Ah(), n = z(t);
			V(() => K(n, `This item is not present at pinned call ${H(E).index ?? ""}. Its inspector remains selected.`)), G(e, t);
		};
		q(T, (e) => {
			t.item.presence.length === 0 ? e(O) : H(D) && H(E) && e(ce, 1);
		});
		var ue = B(T, 2), de = (e) => {
			var n = jh();
			U("click", n, () => f()(t.item.id)), G(e, n);
		};
		q(ue, (e) => {
			t.item.presence.length > 0 && e(de);
		});
		var fe = B(ue, 2), pe = (e) => {
			var t = Mh(), n = z(t);
			V(() => K(n, `Go to first appearance · ${H(te).index ?? ""}`)), U("click", t, () => c()(H(te).index)), G(e, t);
		};
		q(fe, (e) => {
			H(te) && H(te).index !== u() && e(pe);
		});
		var me = B(fe, 2), he = (e) => {
			var t = Ah(), n = z(t);
			V((e) => K(n, `Estimate: ${H(A).coverage ?? ""} · ${e ?? ""}`), [() => Ts(H(A).method)]), G(e, t);
		};
		q(me, (e) => {
			H(A) && (H(A).coverage !== "complete" || H(A).method === "characterHeuristic") && e(he);
		});
		var j = B(me, 2);
		wa(B(L(j), 2), () => JSON.stringify([t.sessionId ?? t.indexed.analysis.session.id, t.item.id]), (e) => {
			{
				let n = /* @__PURE__ */ P(() => t.sessionId ?? t.indexed.analysis.session.id);
				fh(e, {
					get preview() {
						return t.item.preview;
					},
					get itemId() {
						return t.item.id;
					},
					get sessionId() {
						return H(n);
					},
					get loadItemContent() {
						return t.loadItemContent;
					},
					get legacyExpanded() {
						return H(ie);
					},
					onToggleLegacy: ae
				});
			}
		}), M(j), Ya(j, (e, t) => $o?.(e, t), () => ({
			state: s(),
			key: "preview"
		}));
		var ge = B(j, 2), _e = L(ge), ve = B(L(_e), 2), ye = L(ve), xe = (e) => {
			G(e, fa("No model-call presence"));
		}, Se = (e) => {
			var n = fa();
			V((e, t, r, i) => K(n, `${e ?? ""} · present in ${t ?? ""} of
            ${r ?? ""} calls (${i ?? ""} ranges)`), [
				() => $s(t.item.presence),
				() => Z(vu(t.item)),
				() => Z(H(w)),
				() => Z(t.item.presence.length)
			]), G(e, n);
		};
		q(ye, (e) => {
			t.item.presence.length === 0 ? e(xe) : e(Se, -1);
		}), M(ve), M(_e);
		var Ce = B(_e, 2), we = L(Ce), Te = L(we), Ee = (e) => {
			var t = fa();
			V(() => K(t, u() === null ? H(ne) ? "Tokens at last included call" : "Tokens at call" : "Tokens at pinned call")), G(e, t);
		}, De = (e) => {
			G(e, fa("Tokens at pinned call · unavailable"));
		}, Oe = (e) => {
			G(e, fa("Tokens at last included call · unavailable"));
		};
		q(Te, (e) => {
			H(k) && H(A) ? e(Ee) : u() === null ? e(Oe, -1) : e(De, 1);
		}), M(we);
		var ke = B(we, 2), Ae = L(ke), je = B(Ae), Me = (e) => {
			G(e, Nh());
		};
		q(je, (e) => {
			H(ne) && e(Me);
		}), M(ke), M(Ce);
		var Ne = B(Ce, 2), Pe = L(Ne), Fe = B(L(Pe));
		{
			let e = /* @__PURE__ */ P(() => `item-exposure-note-${t.item.id}`);
			Os(Fe, {
				get id() {
					return H(e);
				},
				label: "About whole-session exposure",
				children: (e, t) => {
					be(), G(e, fa("Estimated tokens for this item summed across every call it appears in, in token-turns.\n            This measures context exposure, not usage or cost."));
				},
				$$slots: { default: !0 }
			});
		}
		M(Pe);
		var Ie = B(Pe, 2), Le = L(Ie), N = B(Le), Re = (e) => {
			var n = Ph(), r = z(n);
			V((e) => K(r, `Partial exposure · ${e ?? ""} calls covered`), [() => lc(t.item.tokenTurnsCoverage.coveredCalls, t.item.tokenTurnsCoverage.totalCalls)]), G(e, n);
		};
		q(N, (e) => {
			t.item.tokenTurnsCoverage.coveredCalls < t.item.tokenTurnsCoverage.totalCalls && e(Re);
		});
		var ze = B(N, 2), Be = (e) => {
			G(e, Fh());
		}, Ve = /* @__PURE__ */ P(() => t.item.tokenEstimates.some((e) => e.coverage !== "complete" || e.method === "characterHeuristic"));
		q(ze, (e) => {
			H(Ve) && e(Be);
		}), M(Ie), M(Ne), M(ge);
		var He = B(ge, 2), Ue = (e) => {
			var t = Lh(), n = B(R(t), 2), r = L(n), i = (e) => {
				var t = Ih(), n = B(R(t)), r = z(n, !0);
				V((e) => {
					Y(n, "href", e), K(r, H(g).displayName);
				}, [() => bh(H(g).id)]), G(e, t);
			}, a = (e) => {
				G(e, fa("Started a child session that is not listed."));
			};
			q(r, (e) => {
				H(g) ? e(i) : e(a, -1);
			}), M(n), G(e, t);
		};
		q(He, (e) => {
			H(h) && e(Ue);
		});
		var We = B(He, 2), Ge = (e) => {
			var t = Vh(), n = B(R(t), 2), r = (e) => {
				var t = Rh(), n = z(t);
				V((e) => K(n, `Removed at the compaction before call ${e ?? ""}.`), [() => H(_).map((e) => e.beforeModelCall).join(", ")]), G(e, t);
			};
			q(n, (e) => {
				H(_).length > 0 && e(r);
			});
			var i = B(n, 2), a = (e) => {
				var t = Rh(), n = z(t);
				V((e) => K(n, `Retained unchanged through compaction before call ${e ?? ""}.`), [() => H(b).map((e) => e.beforeModelCall).join(", ")]), G(e, t);
			};
			q(i, (e) => {
				H(b).length > 0 && e(a);
			});
			var o = B(i, 2), s = (e) => {
				var t = Bh(), n = R(t), r = z(n), i = B(n, 2), a = (e) => {
					var t = Rh(), n = z(t, !0);
					V(() => K(n, H(y).rule)), G(e, t);
				};
				q(i, (e) => {
					H(y).rule && e(a);
				});
				var o = B(i, 2);
				J(o, 21, () => H(y).rows, (e) => e.label, (e, t) => {
					var n = zh(), r = L(n), i = z(r, !0), a = z(B(r, 2), !0);
					M(n), V(() => {
						K(i, H(t).label), K(a, H(t).value);
					}), G(e, n);
				}), M(o);
				var s = B(o, 2), l = (e) => {
					let t = /* @__PURE__ */ P(() => H(y).summaryCall);
					var n = Mh(), r = z(n);
					V(() => K(r, `Inspect the compaction's call (${H(t).index ?? ""})`)), U("click", n, () => c()(H(t).index)), G(e, n);
				};
				q(s, (e) => {
					H(y).summaryCall && e(l);
				}), V((e) => K(r, `Replaces ${e ?? ""}
          ${H(v).sourceItemIds.length === 1 ? "item" : "items"} removed at the compaction
          before call ${H(v).beforeModelCall ?? ""}.`), [() => Z(H(v).sourceItemIds.length)]), G(e, t);
			};
			q(o, (e) => {
				H(v) && H(y) && e(s);
			}), G(e, t);
		};
		q(We, (e) => {
			(H(_).length > 0 || H(b).length > 0 || H(v)) && e(Ge);
		});
		var Ke = B(We, 2), qe = (e) => {
			var n = Wh(), r = B(R(n), 2);
			J(r, 23, () => H(C), (e) => e.id, (e, n, r) => {
				var i = Uh(), a = L(i), o = (e) => {
					var t = Hh(), i = z(t);
					V((e) => K(i, `${e ?? ""} · this version`), [() => le(H(n), H(r) + 1)]), G(e, t);
				}, s = (e) => {
					var t = Mh(), i = z(t, !0);
					V((e) => K(i, e), [() => le(H(n), H(r) + 1)]), U("click", t, () => d()(H(n).id)), G(e, t);
				};
				q(a, (e) => {
					H(n).id === t.item.id ? e(o) : e(s, -1);
				});
				var c = B(a, 2), l = (e) => {
					var r = Ph(), i = z(r);
					V((e) => K(i, `Call ${H(n).firstModelCall ?? ""}: ${e ?? ""}`), [() => Pu(t.indexed.analysis.contextItems, t.indexed.versionByItemId, H(n).firstModelCall)]), G(e, r);
				};
				q(c, (e) => {
					H(r) > 0 && t.item.kind === "system" && e(l);
				}), M(i), G(e, i);
			}), M(r), G(e, n);
		};
		q(Ke, (e) => {
			H(ee) && e(qe);
		});
		var Je = B(Ke, 2), Ye = (e) => {
			var n = Kh();
			wa(B(L(n), 2), () => JSON.stringify([t.sessionId ?? t.indexed.analysis.session.id, t.item.id]), (e) => {
				var t = Gh(), n = R(t);
				{
					let e = /* @__PURE__ */ P(() => H(v) ? "Replaced items" : "Predecessors");
					vh(n, {
						get label() {
							return H(e);
						},
						direction: "predecessor",
						get ids() {
							return H(x);
						},
						itemLabel: se,
						get onSelectItem() {
							return d();
						}
					});
				}
				vh(B(n, 2), {
					label: "Successors",
					direction: "successor",
					get ids() {
						return H(S);
					},
					itemLabel: se,
					get onSelectItem() {
						return d();
					}
				}), G(e, t);
			}), M(n), G(e, n);
		};
		q(Je, (e) => {
			(H(x).length > 0 || H(S).length > 0) && e(Ye);
		});
		var Xe = B(Je, 2), Ze = B(L(Xe), 2), Qe = L(Ze), $e = B(L(Qe), 2), et = L($e), tt = (e) => {
			var t = Jh(), n = R(t), r = B(n), i = (e) => {
				var t = qh(), n = z(t, !0);
				V((e) => K(n, e), [() => Cs(H(re))]), G(e, t);
			}, a = /* @__PURE__ */ P(() => Cs(H(re)));
			q(r, (e) => {
				H(a) && e(i);
			}), V((e) => K(n, `${e ?? ""} · call ${H(k).index ?? ""} `), [() => H(re) ? `${H(re).provider} / ${H(re).model} · ${Ts(H(A).method)}` : Ts(H(A).method)]), G(e, t);
		}, nt = (e) => {
			var t = fa();
			V(() => K(t, `No applicable estimate at pinned call ${u() ?? ""}`)), G(e, t);
		}, rt = (e) => {
			G(e, fa("No applicable model-call estimate"));
		};
		q(et, (e) => {
			H(k) && H(A) ? e(tt) : u() === null ? e(rt, -1) : e(nt, 1);
		});
		var it = B(et);
		M($e), M(Qe);
		var at = B(Qe, 2), ot = z(B(L(at), 2));
		M(at);
		var st = B(at, 2), ct = z(B(L(st), 2), !0);
		M(st);
		var lt = B(st, 2), ut = (e) => {
			var t = Yh(), n = R(t), r = z(B(L(n), 2), !0);
			M(n);
			var i = B(n, 2), a = z(B(L(i), 2), !0);
			M(i), V(() => {
				K(r, H(A).method), K(a, H(A).coverage);
			}), G(e, t);
		};
		q(lt, (e) => {
			H(A) && e(ut);
		}), M(Ze);
		var dt = B(Ze, 4), ft = (e) => {
			G(e, Xh());
		}, pt = (e) => {
			var n = Qh();
			J(n, 21, () => t.item.tokenEstimates, (e) => e.profileId, (e, t) => {
				var n = Zh(), r = L(n), i = z(r, !0), a = B(r);
				M(n), V((e) => {
					K(i, H(t).profileId), K(a, ` · ${e ?? ""} tokens ·
              ${H(t).method ?? ""} · ${H(t).coverage ?? ""}`);
				}, [() => Z(H(t).tokens)]), G(e, n);
			}), M(n), G(e, n);
		};
		q(dt, (e) => {
			t.item.tokenEstimates.length === 0 ? e(ft) : e(pt, -1);
		});
		var mt = B(dt, 2), ht = (e) => {
			var t = ng(), n = B(R(t), 2);
			J(n, 20, () => H(oe), (e) => e, (e, t) => {
				let n = /* @__PURE__ */ P(() => el(t));
				var r = tg(), i = L(r), a = (e) => {
					var t = $h(), r = R(t), i = z(r, !0), a = B(r), o = (e) => {
						var t = fa();
						V(() => K(t, `– ${H(n).impact ?? ""}`)), G(e, t);
					};
					q(a, (e) => {
						H(n).impact && e(o);
					}), V(() => K(i, H(n).title)), G(e, t);
				}, o = (e) => {
					var t = eg();
					be(), G(e, t);
				};
				q(i, (e) => {
					H(n) ? e(a) : e(o, -1);
				}), M(r), G(e, r);
			}), M(n), G(e, t);
		};
		q(mt, (e) => {
			H(oe).length > 0 && e(ht);
		}), M(Xe), Ya(Xe, (e, t) => $o?.(e, t), () => ({
			state: s(),
			key: "diagnostics"
		}));
		var gt = B(Xe, 2), _t = B(L(gt), 2), vt = L(_t), yt = (e) => {
			var t = rg(), n = B(L(t), 2), r = L(n), i = z(r, !0);
			fc(B(r, 2), {
				get value() {
					return H(A).profileId;
				},
				label: "estimate profile ID"
			}), M(n), M(t), V(() => K(i, H(A).profileId)), G(e, t);
		};
		q(vt, (e) => {
			H(A) && e(yt);
		});
		var bt = B(vt, 2), xt = B(L(bt), 2), St = L(xt), Ct = z(St, !0);
		fc(B(St), {
			get value() {
				return t.item.id;
			},
			label: "context ID"
		}), M(xt), M(bt);
		var wt = B(bt, 2), Tt = (e) => {
			var n = ig(), r = B(L(n), 2), i = L(r), a = z(i, !0);
			fc(B(i, 2), {
				get value() {
					return t.item.sourceRecordId;
				},
				label: "source record ID"
			}), M(r), M(n), V(() => K(a, t.item.sourceRecordId)), G(e, n);
		};
		q(wt, (e) => {
			t.item.sourceRecordId && e(Tt);
		});
		var Et = B(wt, 2), Dt = (e) => {
			var n = ag(), r = B(L(n), 2), i = L(r), a = z(i, !0);
			fc(B(i, 2), {
				get value() {
					return t.item.sourceToolCallId;
				},
				label: "source tool-call ID"
			}), M(r), M(n), V(() => K(a, t.item.sourceToolCallId)), G(e, n);
		};
		q(Et, (e) => {
			t.item.sourceToolCallId && e(Dt);
		}), M(_t);
		var Ot = B(_t, 2), kt = (e) => {
			var n = og(), r = B(R(n), 2);
			J(r, 21, () => Object.entries(t.item.metadata), Na, (e, t) => {
				var n = /* @__PURE__ */ P(() => m(H(t), 2));
				let r = () => H(n)[0], i = () => H(n)[1];
				var a = Zh(), o = L(a), s = z(o, !0), c = B(o);
				M(a), V(() => {
					K(s, r()), K(c, `: ${i() ?? ""}`);
				}), G(e, a);
			}), M(r), G(e, n);
		}, At = /* @__PURE__ */ P(() => Object.keys(t.item.metadata).length > 0);
		q(Ot, (e) => {
			H(At) && e(kt);
		});
		var jt = B(Ot, 2), Mt = (e) => {
			var t = cg(), n = B(R(t), 2);
			J(n, 20, () => H(oe), (e) => e, (e, t) => {
				var n = sg(), r = z(L(n), !0);
				M(n), V(() => K(r, t)), G(e, n);
			}), M(n), G(e, t);
		};
		q(jt, (e) => {
			H(oe).length > 0 && e(Mt);
		}), M(gt), Ya(gt, (e, t) => $o?.(e, t), () => ({
			state: s(),
			key: "identifiers"
		})), V((e, n, r, i, a, o) => {
			K(l, `${e ?? ""}${H(ee) ? ` · version ${H(ee).number} of ${H(ee).count}` : ""}`), K(p, n), K(Ae, `${r ?? ""} `), K(Le, `${i ?? ""} `), K(it, ` · ${H(A)?.coverage ?? "unavailable" ?? ""}`), K(ot, `${a ?? ""}
            calls covered`), K(ct, o), K(Ct, t.item.id);
		}, [
			() => Kc(t.item.kind),
			() => o(t.item),
			() => H(A) ? `${Z(H(A).tokens)} · call ${H(k)?.index}` : "Unavailable",
			() => cc(t.item.tokenTurns),
			() => lc(t.item.tokenTurnsCoverage.coveredCalls, t.item.tokenTurnsCoverage.totalCalls),
			() => oc(t.item.displayWeight, "serializedBytes")
		]), G(e, n);
	}, pe = (e) => {
		G(e, ug());
	};
	q(de, (e) => {
		t.item ? e(fe) : e(pe, -1);
	}), M(ue), G(e, ue), Ze(), i();
}
ea(["click"]);
// src/lib/components/Inspector.svelte
var mg = /* @__PURE__ */ W("<section class=\"panel inspector-empty-prompt svelte-gu3dqx\"><div class=\"panel-head svelte-gu3dqx\"><div class=\"svelte-gu3dqx\"><h2 class=\"svelte-gu3dqx\">Inspect workspace details</h2></div></div> <p class=\"muted svelte-gu3dqx\">Select a call to inspect usage.</p> <p class=\"muted svelte-gu3dqx\">Select an item to inspect its context.</p></section>"), hg = /* @__PURE__ */ W("<section class=\"panel svelte-gu3dqx\"><div class=\"panel-head svelte-gu3dqx\"><div class=\"svelte-gu3dqx\"><h2 class=\"svelte-gu3dqx\">Model call</h2></div> <button type=\"button\" class=\"panel-close svelte-gu3dqx\" aria-label=\"Close pinned call\">×</button></div> <!></section>"), gg = /* @__PURE__ */ W("<section class=\"panel svelte-gu3dqx\"><div class=\"panel-head svelte-gu3dqx\"><div class=\"svelte-gu3dqx\"><h2 class=\"svelte-gu3dqx\">Context item</h2> <p class=\"svelte-gu3dqx\">Selected item</p></div> <button type=\"button\" class=\"panel-close svelte-gu3dqx\" aria-label=\"Close context item\">×</button></div> <!></section>"), _g = /* @__PURE__ */ W("<p class=\"inspector-secondary-prompt muted svelte-gu3dqx\"> </p>"), vg = /* @__PURE__ */ W("<p class=\"inspector-secondary-prompt muted svelte-gu3dqx\">Select an item to inspect its context.</p>"), yg = /* @__PURE__ */ W("<!> <!> <!> <!>", 1), bg = {
	hash: "svelte-gu3dqx",
	code: ".panel.svelte-gu3dqx {background:var(--surface);border:0;border-radius:var(--radius);padding:var(--panel-padding);margin-top:0;min-width:0;}.panel-head.svelte-gu3dqx {display:flex;justify-content:space-between;gap:16px;align-items:start;margin-bottom:10px;min-width:0;}.panel-head.svelte-gu3dqx > :where(.svelte-gu3dqx) {min-width:0;}.panel-head.svelte-gu3dqx p:where(.svelte-gu3dqx) {color:var(--secondary);margin:4px 0 0;font-size:var(--text-sm);}h2.svelte-gu3dqx {font-size:var(--text-lg);margin:0;}.inspector-empty-prompt.svelte-gu3dqx {display:flex;flex-wrap:wrap;gap:4px 12px;padding:0;background:transparent;}.inspector-empty-prompt.svelte-gu3dqx .panel-head:where(.svelte-gu3dqx) {display:none;}.inspector-empty-prompt.svelte-gu3dqx p:where(.svelte-gu3dqx) {margin:0;color:var(--secondary);font-size:var(--text-sm);}.panel-close.svelte-gu3dqx {flex-shrink:0;align-self:flex-start;font-size:18px;padding:1px 7px;}.inspector-secondary-prompt.svelte-gu3dqx {margin:0;padding:9px 11px;border:1px solid var(--separator);border-radius:var(--radius);background:var(--plot);font-size:var(--text-sm);}.muted.svelte-gu3dqx {color:var(--secondary);}"
};
function xg(e, t) {
	Ja(e, bg);
	let n = X(t, "sessions", 19, () => []);
	var r = pa(), i = R(r), a = (e) => {
		G(e, mg());
	}, o = (e) => {
		var r = yg(), i = R(r), a = (e) => {
			var n = hg(), r = L(n), i = B(L(r), 2);
			M(r), eh(B(r, 2), {
				get sections() {
					return t.callSections;
				},
				get call() {
					return t.pinnedCall;
				},
				get indexed() {
					return t.indexed;
				},
				pinned: !0,
				get onBackToCallOverview() {
					return t.onBackToCallOverview;
				},
				get backToCallOverviewLabel() {
					return t.backToCallOverviewLabel;
				},
				get onSelectItem() {
					return t.onSelectItem;
				},
				get onPinCall() {
					return t.onPinCall;
				}
			}), M(n), U("click", i, function(...e) {
				t.onClosePinnedCall?.apply(this, e);
			}), G(e, n);
		};
		q(i, (e) => {
			t.pinnedCall && e(a);
		});
		var o = B(i, 2), s = (e) => {
			var r = gg(), i = L(r), a = B(L(i), 2);
			M(i);
			var o = B(i, 2);
			{
				let e = /* @__PURE__ */ P(() => t.pinnedCallIndex ?? t.hoveredCallIndex);
				pg(o, {
					get item() {
						return t.selectedItem;
					},
					get sessionId() {
						return t.sessionId;
					},
					get loadItemContent() {
						return t.loadItemContent;
					},
					get sections() {
						return t.itemSections;
					},
					get onInspectCall() {
						return t.onInspectCall;
					},
					get indexed() {
						return t.indexed;
					},
					get callIndex() {
						return H(e);
					},
					get pinnedCallIndex() {
						return t.pinnedCallIndex;
					},
					get onSelectItem() {
						return t.onSelectItem;
					},
					get onRevealInRiver() {
						return t.onRevealInRiver;
					},
					get sessions() {
						return n();
					}
				});
			}
			M(r), U("click", a, function(...e) {
				t.onCloseItem?.apply(this, e);
			}), G(e, r);
		};
		q(o, (e) => {
			t.selectedItem && e(s);
		});
		var c = B(o, 2), l = (e) => {
			var n = _g(), r = z(n, !0);
			V(() => K(r, t.hasCalls ? "Select a call to inspect usage." : "No call usage is available in this session.")), G(e, n);
		};
		q(c, (e) => {
			t.pinnedCall || e(l);
		});
		var u = B(c, 2), d = (e) => {
			G(e, vg());
		};
		q(u, (e) => {
			t.selectedItem || e(d);
		}), G(e, r);
	};
	q(i, (e) => {
		!t.pinnedCall && !t.selectedItem ? e(a) : e(o, -1);
	}), G(e, r);
}
ea(["click"]);
// src/lib/components/ItemHoverCard.svelte
var Sg = /* @__PURE__ */ W("<p class=\"content-preview svelte-c2davt\"><!></p>"), Cg = /* @__PURE__ */ W("<p class=\"preview-note svelte-c2davt\">Preview truncated</p>"), wg = /* @__PURE__ */ W("<p class=\"lineage svelte-c2davt\"> </p>"), Tg = /* @__PURE__ */ W("<section class=\"item-hover-card svelte-c2davt\"><header class=\"svelte-c2davt\"><span class=\"svelte-c2davt\"> </span><strong class=\"svelte-c2davt\"> </strong></header> <!> <!> <dl class=\"svelte-c2davt\"><div class=\"svelte-c2davt\"><dt class=\"svelte-c2davt\">Present</dt> <dd class=\"svelte-c2davt\"> </dd></div> <div class=\"svelte-c2davt\"><dt class=\"svelte-c2davt\">Lifetime</dt> <dd class=\"svelte-c2davt\"> </dd></div> <div class=\"svelte-c2davt\"><dt class=\"svelte-c2davt\">Serialized size</dt> <dd class=\"svelte-c2davt\"> </dd></div> <div class=\"svelte-c2davt\"><dt class=\"svelte-c2davt\">Calculated token-turns</dt> <dd class=\"svelte-c2davt\"> </dd></div> <div class=\"svelte-c2davt\"><dt class=\"svelte-c2davt\">Token coverage</dt> <dd class=\"svelte-c2davt\"> </dd></div></dl> <!></section>"), Eg = {
	hash: "svelte-c2davt",
	code: ".item-hover-card.svelte-c2davt {min-width:300px;max-width:360px;padding:10px;color:var(--text);background:var(--surface);border:1px solid var(--control-border);border-radius:var(--radius);box-shadow:0 10px 30px var(--shadow);}header.svelte-c2davt {display:flex;flex-direction:column;gap:4px;margin-bottom:10px;}header.svelte-c2davt span:where(.svelte-c2davt) {width:fit-content;color:var(--text);border:1px solid var(--separator);border-radius:999px;padding:2px 7px;font-size:var(--text-sm);}header.svelte-c2davt strong:where(.svelte-c2davt) {color:var(--text-strong);overflow-wrap:anywhere;}dl.svelte-c2davt {display:grid;grid-template-columns:repeat(2, minmax(120px, 1fr));gap:7px;margin:0;}dl.svelte-c2davt div:where(.svelte-c2davt) {background:var(--plot);border-radius:var(--control-radius);padding:6px 8px;}dt.svelte-c2davt {color:var(--secondary);font-size:var(--text-sm);}dd.svelte-c2davt {margin:1px 0 0;color:var(--text-strong);}p.svelte-c2davt {margin:9px 0 0;}.content-preview.svelte-c2davt {margin:0 0 9px;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--text);}.preview-note.svelte-c2davt {color:var(--secondary);font-size:var(--text-sm);}.lineage.svelte-c2davt {border-left:3px dashed var(--compaction);padding-left:8px;color:var(--compaction-text);}"
};
function Dg(e, t) {
	Xe(t, !0), Ja(e, Eg);
	let n = () => Bo(a, "$threadLabels", r), [r, i] = Vo(), { labels: a } = Ko(), o = (...e) => Jo(Yc(...e), n()), s = /* @__PURE__ */ P(() => t.item ? t.indexed.compactionBySourceId.get(t.item.id) ?? [] : []), c = /* @__PURE__ */ P(() => t.item ? Lu(t.indexed, t.item.id) : null), l = /* @__PURE__ */ P(() => H(s).length > 0 ? `Removed at the compaction before call ${H(s).map((e) => e.beforeModelCall).join(", ")}` : H(c) ? `Replaces ${Q(H(c).sourceItemIds.length)} ${H(c).sourceItemIds.length === 1 ? "item" : "items"} removed at the compaction before call ${H(c).beforeModelCall}` : null);
	var u = pa(), d = R(u), f = (e) => {
		var n = Tg(), r = L(n), i = L(r), a = z(i, !0), s = z(B(i), !0);
		M(r);
		var c = B(r, 2), u = (e) => {
			var n = Sg();
			Lp(L(n), { get text() {
				return t.item.preview.text;
			} }), M(n), G(e, n);
		};
		q(c, (e) => {
			t.item.preview?.text && e(u);
		});
		var d = B(c, 2), f = (e) => {
			G(e, Cg());
		};
		q(d, (e) => {
			t.item.preview?.truncated && e(f);
		});
		var p = B(d, 2), m = L(p), h = z(B(L(m), 2));
		M(m);
		var g = B(m, 2), _ = z(B(L(g), 2));
		M(g);
		var v = B(g, 2), y = z(B(L(v), 2), !0);
		M(v);
		var b = B(v, 2), x = z(B(L(b), 2), !0);
		M(b);
		var S = B(b, 2), ee = z(B(L(S), 2), !0);
		M(S), M(p);
		var C = B(p, 2), w = (e) => {
			var t = wg(), n = z(t, !0);
			V(() => K(n, H(l))), G(e, t);
		};
		q(C, (e) => {
			H(l) && e(w);
		}), M(n), V((e, r, i, o, c, l, u) => {
			Y(n, "aria-label", e), K(a, r), K(s, i), K(h, `Calls ${t.item.firstModelCall ?? ""}–${t.item.lastModelCall ?? ""}`), K(_, `${o ?? ""} calls · ${t.item.presence.length ?? ""} range${t.item.presence.length === 1 ? "" : "s"}`), K(y, c), K(x, l), K(ee, u);
		}, [
			() => `Context item ${o(t.item)}`,
			() => Kc(t.item.kind),
			() => o(t.item),
			() => vu(t.item),
			() => oc(t.item.displayWeight, "serializedBytes"),
			() => cc(yu(t.item)),
			() => lc(t.item.tokenTurnsCoverage.coveredCalls, t.item.tokenTurnsCoverage.totalCalls)
		]), G(e, n);
	};
	q(d, (e) => {
		t.item && e(f);
	}), G(e, u), Ze(), i();
}
// src/lib/session-label.ts
var Og = new Intl.DateTimeFormat(void 0, {
	day: "numeric",
	month: "short",
	hour: "numeric",
	minute: "2-digit"
}), kg = new Intl.DateTimeFormat(void 0, {
	day: "numeric",
	month: "short",
	year: "numeric",
	hour: "numeric",
	minute: "2-digit"
});
new Intl.NumberFormat(void 0, { maximumFractionDigits: 1 });
function Ag(e, t = /* @__PURE__ */ new Date()) {
	if (!e) return null;
	let n = new Date(e);
	return Number.isNaN(n.getTime()) ? null : (n.getFullYear() === t.getFullYear() ? Og : kg).format(n);
}
// src/lib/components/SessionSummary.svelte
var jg = /* @__PURE__ */ W(": <b class=\"svelte-m8zdew\"> </b>", 1), Mg = /* @__PURE__ */ W("<span class=\"price-source svelte-m8zdew\"> <!>.</span>"), Ng = /* @__PURE__ */ W(" <!>", 1), Pg = /* @__PURE__ */ W("<b class=\"svelte-m8zdew\"> </b>"), Fg = /* @__PURE__ */ W("<small class=\"metric-note svelte-m8zdew\"> </small>"), Ig = /* @__PURE__ */ W("<div class=\"cost-metric svelte-m8zdew\"><span class=\"svelte-m8zdew\"> <!><!></span> <!> <!> <!></div>"), Lg = /* @__PURE__ */ W("<div class=\"compact-metrics svelte-m8zdew\"><span class=\"svelte-m8zdew\"> </span> <span class=\"svelte-m8zdew\"> </span> <span class=\"svelte-m8zdew\"> </span> <!></div>"), Rg = /* @__PURE__ */ W("<div class=\"primary-metrics svelte-m8zdew\"><div class=\"svelte-m8zdew\"><span class=\"svelte-m8zdew\">Model calls</span><b class=\"svelte-m8zdew\"> </b></div> <div class=\"svelte-m8zdew\"><span class=\"svelte-m8zdew\">Avg calls per user turn</span><b class=\"svelte-m8zdew\"> </b></div> <div class=\"svelte-m8zdew\"><span class=\"svelte-m8zdew\">Peak context</span> <b class=\"svelte-m8zdew\"> </b></div> <!></div>"), zg = /* @__PURE__ */ W("<p><strong> </strong> <span class=\"svelte-m8zdew\"> </span></p>"), Bg = /* @__PURE__ */ W("<li class=\"svelte-m8zdew\"> </li>"), Vg = /* @__PURE__ */ W("<ul class=\"estimate-reasons svelte-m8zdew\"></ul>"), Hg = /* @__PURE__ */ W("<p class=\"estimate-lead svelte-m8zdew\"> </p> <!>", 1), Ug = /* @__PURE__ */ W("Not recorded<!>", 1), Wg = /* @__PURE__ */ W("<div class=\"title svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Title</dt> <dd class=\"svelte-m8zdew\"> </dd></div>"), Gg = /* @__PURE__ */ W("<span class=\"svelte-m8zdew\"> </span>"), Kg = /* @__PURE__ */ W("<button type=\"button\" class=\"maximum svelte-m8zdew\"> </button>"), qg = /* @__PURE__ */ W("<td class=\"svelte-m8zdew\"><!></td>"), Jg = /* @__PURE__ */ W("<td class=\"svelte-m8zdew\"> </td><td class=\"svelte-m8zdew\"> </td><td class=\"svelte-m8zdew\"> </td> <!>", 1), Yg = /* @__PURE__ */ W("<td class=\"svelte-m8zdew\">Unavailable</td>"), Xg = /* @__PURE__ */ W("<th scope=\"col\" class=\"svelte-m8zdew\">Max</th>"), Zg = /* @__PURE__ */ W("Cost includes only fully priced turns and uses the low end of ranges.\n                        Subscription API equivalents are not charges. <span class=\"sample svelte-m8zdew\"> </span>", 1), Qg = /* @__PURE__ */ W("Elapsed time runs from the user request to the completed response, including\n                        tool work. Only turns with known times count. <span class=\"sample svelte-m8zdew\"> </span>", 1), $g = /* @__PURE__ */ W("<div class=\"table-scroll svelte-m8zdew\" role=\"region\" aria-label=\"User turn statistics\" tabindex=\"0\"><table class=\"svelte-m8zdew\"><thead class=\"svelte-m8zdew\"><tr class=\"svelte-m8zdew\"><td class=\"svelte-m8zdew\"></td><th scope=\"col\" aria-label=\"Average\" class=\"svelte-m8zdew\"><span class=\"average svelte-m8zdew\">Average</span><span class=\"abbreviated svelte-m8zdew\">Avg</span></th><th scope=\"col\" class=\"svelte-m8zdew\">Median</th><th scope=\"col\" class=\"svelte-m8zdew\">P90</th><!></tr></thead><tbody class=\"svelte-m8zdew\"><tr class=\"svelte-m8zdew\"><th scope=\"row\" class=\"svelte-m8zdew\">Model calls</th><!></tr><tr class=\"svelte-m8zdew\"><th scope=\"row\" class=\"svelte-m8zdew\">Cost (USD)<!></th><!></tr><tr class=\"svelte-m8zdew\"><th scope=\"row\" class=\"svelte-m8zdew\">Elapsed time<!></th><!></tr></tbody></table></div>"), e_ = /* @__PURE__ */ W("<div><dt class=\"svelte-m8zdew\"> </dt> <dd class=\"svelte-m8zdew\"> <!></dd></div>"), t_ = /* @__PURE__ */ W("<div><dt class=\"svelte-m8zdew\"> </dt> <dd class=\"svelte-m8zdew\"> </dd></div>"), n_ = /* @__PURE__ */ W("<div><dt class=\"svelte-m8zdew\">Cache-write limits</dt> <dd class=\"svelte-m8zdew\">Some calls do not record cache writes, so a 0 for those calls may hide real writes.\n                See each call's audited policy.</dd></div>"), r_ = /* @__PURE__ */ W("<div><dt class=\"svelte-m8zdew\">Fallback code</dt> <dd class=\"svelte-m8zdew\"><code class=\"svelte-m8zdew\"> </code></dd></div>"), i_ = /* @__PURE__ */ W("<div><dt class=\"svelte-m8zdew\">Reconciliation (complete / comparable calls)</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div><dt class=\"svelte-m8zdew\">Residual median / maximum</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div><dt class=\"svelte-m8zdew\">Negative residual calls</dt> <dd class=\"svelte-m8zdew\"> </dd></div>", 1), a_ = /* @__PURE__ */ W("<div><dt class=\"svelte-m8zdew\">Calls where the estimate exceeds reported input</dt> <dd class=\"svelte-m8zdew\"> </dd></div>"), o_ = /* @__PURE__ */ W("<li> <!></li>"), s_ = /* @__PURE__ */ W("<h4 class=\"svelte-m8zdew\">Tokenization profiles</h4> <ul class=\"profiles svelte-m8zdew\"></ul>", 1), c_ = /* @__PURE__ */ W("<p class=\"svelte-m8zdew\">Child session of <a class=\"svelte-m8zdew\"> </a></p>"), l_ = /* @__PURE__ */ W("<p class=\"svelte-m8zdew\">Forked from <a class=\"svelte-m8zdew\"> </a></p>"), u_ = /* @__PURE__ */ W("<li><a class=\"svelte-m8zdew\"> </a></li>"), d_ = /* @__PURE__ */ W("<details><summary class=\"disclosure svelte-m8zdew\"> </summary> <ul class=\"svelte-m8zdew\"></ul></details>"), f_ = /* @__PURE__ */ W("<div class=\"session-relations svelte-m8zdew\"><!> <!> <!></div>"), p_ = /* @__PURE__ */ W("<section class=\"summary svelte-m8zdew\" aria-label=\"Session summary\"><!> <!> <div class=\"session-status svelte-m8zdew\"><div> <!></div> <details class=\"session-details svelte-m8zdew\" id=\"session-details\"><summary class=\"disclosure svelte-m8zdew\" id=\"session-details-summary\">Session details</summary> <div class=\"detail-columns svelte-m8zdew\"><section><h3 class=\"svelte-m8zdew\">Usage breakdown</h3> <dl class=\"svelte-m8zdew\"><div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Input tokens<!></dt> <dd class=\"svelte-m8zdew\"> <!></dd></div> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Output tokens</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Reasoning tokens</dt> <dd class=\"svelte-m8zdew\"><!></dd></div> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Cache-read share<!></dt> <dd class=\"svelte-m8zdew\"> </dd></div></dl></section> <section><h3 class=\"svelte-m8zdew\">Session metadata</h3> <dl class=\"svelte-m8zdew\"><div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Provider</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Model</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <!> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Working directory</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Compactions</dt> <dd class=\"svelte-m8zdew\"> </dd></div></dl></section> <section class=\"turn-stats svelte-m8zdew\"><h3 class=\"svelte-m8zdew\">Per user turn <!></h3> <!></section></div> <details class=\"diagnostics svelte-m8zdew\"><summary class=\"disclosure svelte-m8zdew\">Diagnostics</summary> <dl class=\"svelte-m8zdew\"><div><dt class=\"svelte-m8zdew\">Reported usage completeness</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div><dt class=\"svelte-m8zdew\">Usage policy coverage (complete / partial / missing / unsupported)</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <!> <!> <!> <!> <div><dt class=\"svelte-m8zdew\">Estimate coverage (complete / partial / unavailable)</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div><dt class=\"svelte-m8zdew\">Calculated token-turns</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div><dt class=\"svelte-m8zdew\">Token-turn exposure coverage</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <!> <div><dt class=\"svelte-m8zdew\">Tokenizer methods</dt> <dd class=\"svelte-m8zdew\"> </dd></div></dl> <!></details></details></div> <!></section>"), m_ = {
	hash: "svelte-m8zdew",
	code: ".trace-notice.svelte-m8zdew {border-inline-start:2px solid var(--border);margin:0;padding:0.35rem 0.65rem;font-size:0.82rem;}.trace-notice.unreadable.svelte-m8zdew {border-inline-start-color:var(--warning);}.trace-notice.svelte-m8zdew span:where(.svelte-m8zdew) {display:block;}.session-relations.svelte-m8zdew {margin-top:8px;color:var(--secondary);font-size:13px;}.session-relations.svelte-m8zdew p:where(.svelte-m8zdew) {margin:0 0 4px;}.session-relations.svelte-m8zdew ul:where(.svelte-m8zdew) {margin:6px 0 0;padding-left:20px;}.session-relations.svelte-m8zdew a:where(.svelte-m8zdew) {color:var(--accent);}.summary.svelte-m8zdew {container-type:inline-size;margin-top:16px;min-width:0;}.compact-metrics.svelte-m8zdew {display:flex;flex-wrap:wrap;gap:2px 0;margin:0 0 4px;color:var(--text-strong);font-weight:600;font-variant-numeric:tabular-nums;}.cost-metric.svelte-m8zdew {overflow-wrap:anywhere;}.compact-metrics.svelte-m8zdew > span:where(.svelte-m8zdew)::after {content:'·';margin:0 6px;color:var(--secondary);font-weight:400;}.primary-metrics.svelte-m8zdew {display:grid;grid-template-columns:repeat(4, minmax(0, 1fr));gap:9px;}.primary-metrics.svelte-m8zdew > div:where(.svelte-m8zdew) {min-width:0;padding:8px 12px 8px 0;}.primary-metrics.svelte-m8zdew span:where(.svelte-m8zdew) {display:block;color:var(--secondary);font-size:var(--text-sm);}.primary-metrics.svelte-m8zdew b:where(.svelte-m8zdew) {display:block;color:var(--text-strong);margin-top:2px;overflow-wrap:anywhere;font-variant-numeric:tabular-nums;}.metric-note.svelte-m8zdew {display:block;color:var(--secondary);font-size:var(--text-sm);font-weight:normal;}.session-status.svelte-m8zdew {margin-top:8px;}.session-status.svelte-m8zdew::after {content:'';display:block;clear:both;}.estimate-level.svelte-m8zdew {float:left;display:inline-flex;align-items:center;margin:0 16px 0 0;color:var(--secondary);font-size:var(--text-md);}.estimate-level.good.svelte-m8zdew {color:var(--accent);}.estimate-level.partial.svelte-m8zdew {color:var(--warning);}.estimate-level.rough.svelte-m8zdew {color:var(--error);}.price-source.svelte-m8zdew {display:block;margin-top:6px;color:var(--secondary);}.estimate-lead.svelte-m8zdew {margin:0;}.estimate-reasons.svelte-m8zdew {margin:8px 0 0;padding-left:18px;}.estimate-reasons.svelte-m8zdew li:where(.svelte-m8zdew) + li:where(.svelte-m8zdew) {margin-top:4px;}.session-details.svelte-m8zdew {max-width:100%;color:var(--text);}.session-details.svelte-m8zdew > summary:where(.svelte-m8zdew) {float:left;}.profiles.svelte-m8zdew {color:var(--secondary);}summary.svelte-m8zdew {cursor:pointer;width:fit-content;}.turn-stats.svelte-m8zdew {grid-column:1 / -1;border-top:1px solid var(--separator);padding-top:15px;min-width:0;font-size:var(--text-sm);}.table-scroll.svelte-m8zdew {overflow-x:auto;}table.svelte-m8zdew {border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;}th.svelte-m8zdew {color:var(--secondary);font-weight:normal;}th.svelte-m8zdew,\n  td.svelte-m8zdew {text-align:left;padding:7px 3px 7px 0;white-space:nowrap;}th.svelte-m8zdew:last-child,\n  td.svelte-m8zdew:last-child {padding-right:0;}.abbreviated.svelte-m8zdew {display:none;}\n  @container (width < 40rem) {th.svelte-m8zdew,\n    td.svelte-m8zdew {padding-right:7px;}td.svelte-m8zdew,\n    .maximum.svelte-m8zdew {white-space:normal;}\n  }.maximum.svelte-m8zdew {background:none;border:0;padding:0;font:inherit;color:inherit;text-align:left;text-decoration:underline;text-underline-offset:3px;cursor:pointer;}.maximum.svelte-m8zdew:focus-visible {outline:2px solid currentColor;outline-offset:-1px;}tbody.svelte-m8zdew tr:where(.svelte-m8zdew) {border-top:1px solid var(--separator);}tbody.svelte-m8zdew tr:where(.svelte-m8zdew):last-child > :where(.svelte-m8zdew) {padding-bottom:5px;}thead.svelte-m8zdew th:where(.svelte-m8zdew) {padding-top:3px;font-weight:500;}h3.svelte-m8zdew span:where(.svelte-m8zdew) {margin-left:8px;font-weight:normal;font-size:var(--text-sm);color:var(--secondary);}.sample.svelte-m8zdew {display:block;margin-top:6px;}.detail-columns.svelte-m8zdew {clear:both;display:grid;grid-template-columns:minmax(0, 1fr);align-items:start;row-gap:18px;margin-top:10px;padding:16px;background:var(--surface);border:1px solid var(--separator);border-radius:var(--radius);}\n  @container (width < 23rem) {.detail-columns.svelte-m8zdew {padding-inline:8px;}.average.svelte-m8zdew {display:none;}.abbreviated.svelte-m8zdew {display:inline;}\n  }\n  @container (min-width: 40rem) {.detail-columns.svelte-m8zdew {grid-template-columns:repeat(2, minmax(0, 1fr));--field-spacing: 14px;}table.svelte-m8zdew {table-layout:fixed;}thead.svelte-m8zdew tr:where(.svelte-m8zdew) > :where(.svelte-m8zdew):nth-child(-n + 3) {width:25%;}th.svelte-m8zdew,\n    td.svelte-m8zdew {white-space:normal;overflow-wrap:anywhere;}\n  }.detail-columns.svelte-m8zdew dl:where(.svelte-m8zdew) {gap:12px 0;overflow-wrap:anywhere;}.detail-columns.svelte-m8zdew dl:where(.svelte-m8zdew) > div:where(.svelte-m8zdew) {padding-inline-end:var(--field-spacing, 6px);}.title.svelte-m8zdew {grid-column:1 / -1;}h3.svelte-m8zdew {margin:0 0 7px;color:var(--text);font-size:var(--text-md);}h4.svelte-m8zdew {margin:10px 0 4px;font-size:var(--text-sm);}dl.svelte-m8zdew {display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:6px 14px;margin:0;}dt.svelte-m8zdew {color:var(--secondary);font-size:var(--text-sm);}dd.svelte-m8zdew {margin:1px 0 0;overflow-wrap:anywhere;color:var(--text);}.diagnostics.svelte-m8zdew {margin-top:10px;padding:0 12px;}.diagnostics.svelte-m8zdew > dl:where(.svelte-m8zdew) {margin-top:8px;}.profiles.svelte-m8zdew {margin:0;padding-left:18px;font-size:var(--text-sm);overflow-wrap:anywhere;}code.svelte-m8zdew {overflow-wrap:anywhere;color:var(--secondary);}"
};
function h_(e, t) {
	let n = ma();
	Xe(t, !0), Ja(e, m_);
	let r = (e) => {
		var t = Ig(), n = L(t), r = L(n, !0), i = B(r), a = (e) => {
			var t = jg(), n = z(B(R(t)), !0);
			V(() => K(n, H(ae))), G(e, t);
		};
		q(i, (e) => {
			o() && e(a);
		}), Os(B(i), {
			id: "session-cost-note",
			label: "About session cost",
			children: (e, t) => {
				be();
				var n = Ng(), r = R(n), i = B(r), a = (e) => {
					var t = Mg(), n = L(t), r = B(n), i = (e) => {
						var t = fa();
						V((e) => K(t, `, with corrections from model-prices ${e ?? ""}`), [() => H(se).amendmentsImportedFrom.slice(0, 7)]), G(e, t);
					};
					q(r, (e) => {
						H(se).amendmentsImportedFrom && e(i);
					}), be(), M(t), V((e, t) => K(n, `Prices from models.dev ${e ?? ""} (${t ?? ""})`), [() => H(se).modelsDevCommit.slice(0, 7), () => H(se).modelsDevCommittedAt.slice(0, 10)]), G(e, t);
				};
				q(i, (e) => {
					H(re).showPrices && e(a);
				}), V(() => K(r, `${H(re).help ?? ""} `)), G(e, n);
			},
			$$slots: { default: !0 }
		}), M(n);
		var s = B(n, 2), c = (e) => {
			var t = Pg(), n = z(t, !0);
			V(() => K(n, H(ae))), G(e, t);
		};
		q(s, (e) => {
			o() || e(c);
		});
		var l = B(s, 2), u = (e) => {
			var t = Fg(), n = z(t, !0);
			V((e) => K(n, e), [() => [H(ie)?.note, H(oe)].filter(Boolean).join(" · ")]), G(e, t);
		};
		q(l, (e) => {
			(H(oe) || !o() && H(ie)) && e(u);
		});
		var d = B(l, 2), f = (e) => {
			var t = Fg(), n = z(t, !0);
			V(() => K(n, H(ie).split)), G(e, t);
		};
		q(d, (e) => {
			H(ie)?.split && e(f);
		}), M(t), V(() => K(r, H(re).label)), G(e, t);
	}, i = X(t, "sessionId", 3, null), a = X(t, "sessions", 19, () => []), o = X(t, "compact", 3, !1), s = /* @__PURE__ */ P(() => a().find((e) => e.id === i())), c = /* @__PURE__ */ P(() => H(s)?.parentReference ? a().find((e) => e.id === H(s).parentReference) : void 0), l = /* @__PURE__ */ P(() => i() ? xh(a(), i()) : []), u = /* @__PURE__ */ P(() => H(s)?.forkedFromReference ? a().find((e) => e.id === H(s)?.forkedFromReference) : void 0), f = (e) => [
		e.displayName,
		e.subagentType,
		Ag(e.startedAt)
	].filter(Boolean).join(" · "), p = /* @__PURE__ */ P(() => t.indexed.analysis), m = /* @__PURE__ */ P(() => H(p).session), h = /* @__PURE__ */ P(() => H(p).tokenAnalysis), g = /* @__PURE__ */ P(() => H(p).userTurnStats), _ = /* @__PURE__ */ P(() => H(g) && [
		H(g).calls,
		H(g).costUsd,
		H(g).elapsedMs
	].some((e) => e.max !== void 0)), v = /* @__PURE__ */ P(() => H(g) && `${Q(H(g).calls.count)} ${H(g).calls.count === 1 ? "turn" : "turns"}`), y = (e) => e?.toLocaleString("en-AU", { maximumFractionDigits: 2 }) ?? "Unavailable", b = /* @__PURE__ */ P(() => y(H(g)?.calls.average ?? null)), x = /* @__PURE__ */ P(() => H(p).economics), S = /* @__PURE__ */ P(() => H(p).modelCalls.length - H(m).reportedUsageCoverage.failedAttemptCalls), ee = /* @__PURE__ */ P(() => H(x).cacheReadRatio != null && H(x).cacheReadEligibleCalls < H(S)), C = /* @__PURE__ */ P(() => [...new Set(H(p).modelCalls.map((e) => e.provider).filter(Boolean))].join(", ") || "Unknown"), w = /* @__PURE__ */ P(() => [...new Set(H(p).modelCalls.filter((e) => !e.usage.placeholder).map((e) => e.model).filter(Boolean))].join(", ") || "Unknown"), T = /* @__PURE__ */ P(() => H(h).itemEstimateCoverage), E = /* @__PURE__ */ P(() => Ef(t.indexed)), D = /* @__PURE__ */ P(() => gf(H(p))), te = /* @__PURE__ */ P(() => zf(H(x).costBasis, H(m).source)), O = /* @__PURE__ */ P(() => H(p).modelCalls.some((e) => e.economics.cacheWriteStatus === "notRetainedByPi")), k = /* @__PURE__ */ P(() => H(m).reconciliationComparableCalls > 0), ne = /* @__PURE__ */ P(() => H(k) ? null : cf(t.indexed)), A = /* @__PURE__ */ P(() => H(m).costSummary), re = /* @__PURE__ */ P(() => rp(H(m).source, H(p).modelCalls)), ie = /* @__PURE__ */ P(() => op(H(A), H(re).estimated)), ae = /* @__PURE__ */ P(() => ip(H(ie), H(A).unknownCalls > 0)), oe = /* @__PURE__ */ P(() => sp(H(A))), se = /* @__PURE__ */ P(() => H(A).priceData), ce = /* @__PURE__ */ P(() => H(m).reportedCostTotal === null ? null : dp(H(m).reportedCostCoverage)), le = /* @__PURE__ */ P(() => H(m).reportedPromptTokens === null ? null : dp(H(m).reportedUsageCoverage));
	var ue = p_(), de = L(ue), fe = (e) => {
		var t = Lg(), n = L(t), i = z(n), a = B(n, 2), o = z(a), s = B(a, 2), c = z(s), l = B(s, 2);
		r(l), M(t), V((e, t) => {
			K(i, `${e ?? ""}
        ${H(p).modelCalls.length === 1 ? "call" : "calls"}`), K(o, `Avg calls per user turn: ${H(b) ?? ""}`), K(c, `Peak context: ${t ?? ""}`);
		}, [() => Q(H(p).modelCalls.length), () => Z(H(m).peakCalculatedVisibleTokens)]), G(e, t);
	}, pe = (e) => {
		var t = Rg(), n = L(t), i = z(B(L(n)), !0);
		M(n);
		var a = B(n, 2), o = z(B(L(a)), !0);
		M(a);
		var s = B(a, 2), c = z(B(L(s), 2), !0);
		M(s);
		var l = B(s, 2);
		r(l), M(t), V((e, t) => {
			K(i, e), K(o, H(b)), K(c, t);
		}, [() => Q(H(p).modelCalls.length), () => H(m).peakCalculatedVisibleTokens === null ? "Unknown" : oc(H(m).peakCalculatedVisibleTokens, "calculatedTokens")]), G(e, t);
	};
	q(de, (e) => {
		o() ? e(fe) : e(pe, -1);
	});
	var me = B(de, 2), he = (e) => {
		var t = zg();
		let n;
		var r = L(t), i = z(r, !0), a = z(B(r, 2), !0);
		M(t), V(() => {
			n = Za(t, 1, "trace-notice svelte-m8zdew", null, n, { unreadable: H(D).unreadable }), K(i, H(D).title), K(a, H(D).detail);
		}), G(e, t);
	};
	q(me, (e) => {
		H(D) && e(he);
	});
	var j = B(me, 2), ge = L(j), _e = L(ge, !0), ve = B(_e);
	{
		let e = /* @__PURE__ */ P(() => `Why are estimates ${H(E).level}?`);
		Os(ve, {
			id: "estimate-quality-note",
			get label() {
				return H(e);
			},
			children: (e, t) => {
				var n = Hg(), r = R(n), i = z(r, !0), a = B(r, 2), o = (e) => {
					var t = Vg();
					J(t, 20, () => H(E).reasons, (e) => e, (e, t) => {
						var n = Bg(), r = z(n, !0);
						V(() => K(r, t)), G(e, n);
					}), M(t), G(e, t);
				};
				q(a, (e) => {
					H(E).reasons.length > 0 && e(o);
				}), V(() => K(i, H(E).lead)), G(e, n);
			},
			$$slots: { default: !0 }
		});
	}
	M(ge);
	var ye = B(ge, 2), xe = B(L(ye), 2), Se = L(xe), Ce = B(L(Se), 2), we = L(Ce), Te = L(we);
	Os(B(L(Te)), {
		id: "input-tokens-note",
		label: "About input tokens",
		children: (e, t) => {
			be(), G(e, fa("Input tokens summed over every call. Each call sends the whole context again, so\n                  most of these are cache reads."));
		},
		$$slots: { default: !0 }
	}), M(Te);
	var Ee = B(Te, 2), De = L(Ee), Oe = B(De), ke = (e) => {
		var t = Fg(), n = z(t, !0);
		V(() => K(n, H(le))), G(e, t);
	};
	q(Oe, (e) => {
		H(le) && e(ke);
	}), M(Ee), M(we);
	var Ae = B(we, 2), je = z(B(L(Ae), 2), !0);
	M(Ae);
	var Me = B(Ae, 2), Ne = B(L(Me), 2), Pe = L(Ne), Fe = (e) => {
		var t = Ug();
		Os(B(R(t)), {
			id: "reasoning-tokens-note",
			label: "Why reasoning tokens are not recorded",
			children: (e, t) => {
				be();
				var n = fa();
				V((e) => K(n, `${e ?? ""} does not record reasoning tokens separately for these
                    calls. Any reasoning is included in the output tokens.`), [() => Gf(H(m).source)]), G(e, n);
			},
			$$slots: { default: !0 }
		}), G(e, t);
	}, Ie = (e) => {
		var t = fa();
		V((e) => K(t, e), [() => Z(H(m).reportedReasoningTokens)]), G(e, t);
	};
	q(Pe, (e) => {
		H(m).reportedReasoningTokens === null ? e(Fe) : e(Ie, -1);
	}), M(Ne), M(Me);
	var Le = B(Me, 2), N = L(Le);
	Os(B(L(N)), {
		id: "cache-read-share-note",
		label: "About cache-read share",
		children: (e, t) => {
			be();
			var n = Ng(), r = R(n), i = B(r), a = (e) => {
				G(e, fa("Only calls with all three recorded input counters qualify."));
			}, o = (e) => {
				G(e, fa("The provider and API must also be supported."));
			}, s = (e) => {
				G(e, fa("Only matched traces record cache reads, not session totals."));
			}, c = (e) => {
				G(e, fa("Calls with positive cache writes are excluded."));
			};
			q(i, (e) => {
				H(m).source === "opencode" ? e(a) : H(m).source === "pi" ? e(o, 1) : H(m).source === "vscode-copilot" ? e(s, 2) : H(m).source === "codex" && e(c, 3);
			}), V((e) => K(r, `Cache reads as a share of input tokens, including cache writes. Calls included:
                  ${e ?? ""}. Failed
                  placeholders don’t count. Partial means some other calls lacked usable
                  measurements. `), [() => lc(H(x).cacheReadEligibleCalls, H(S))]), G(e, n);
		},
		$$slots: { default: !0 }
	}), M(N);
	var Re = z(B(N, 2));
	M(Le), M(Ce), M(Se);
	var ze = B(Se, 2), Be = B(L(ze), 2), Ve = L(Be), He = z(B(L(Ve), 2));
	M(Ve);
	var Ue = B(Ve, 2), We = z(B(L(Ue), 2), !0);
	M(Ue);
	var Ge = B(Ue, 2), Ke = (e) => {
		var t = Wg(), n = z(B(L(t), 2), !0);
		M(t), V(() => K(n, H(m).title)), G(e, t);
	};
	q(Ge, (e) => {
		H(m).title && e(Ke);
	});
	var qe = B(Ge, 2), Je = z(B(L(qe), 2), !0);
	M(qe);
	var Ye = B(qe, 2), Qe = z(B(L(Ye), 2), !0);
	M(Ye), M(Be), M(ze);
	var $e = B(ze, 2), et = L($e), tt = B(L(et)), nt = (e) => {
		var t = Gg(), n = z(t);
		V(() => K(n, `· ${H(v) ?? ""}`)), G(e, t);
	};
	q(tt, (e) => {
		H(g) && e(nt);
	}), M(et);
	var rt = B(et, 2), it = (e) => {
		let r = (e, n = d, r = d, i = d) => {
			var a = pa(), o = R(a), s = (e) => {
				var a = Jg(), o = R(a), s = z(o, !0), c = B(o), l = z(c, !0), u = B(c), d = z(u, !0), f = B(u, 2), p = (e) => {
					let a = /* @__PURE__ */ P(() => n().maxFirstCall), o = /* @__PURE__ */ P(() => Number.isFinite(n().max) ? n().max ?? null : null);
					var s = qg(), c = L(s), l = (e) => {
						var n = Kg(), s = z(n, !0);
						V((e, t) => {
							Y(n, "aria-label", e), K(s, t);
						}, [() => `Show turn with maximum ${i()}: ${r()(H(o))}`, () => r()(H(o))]), U("click", n, () => t.onInspectCall?.(H(a))), G(e, n);
					}, u = /* @__PURE__ */ P(() => H(o) !== null && t.onInspectCall && H(a) != null && Number.isSafeInteger(H(a)) && H(a) > 0 && t.indexed.callByIndex.has(H(a))), d = (e) => {
						var t = fa();
						V((e) => K(t, e), [() => r()(H(o))]), G(e, t);
					};
					q(c, (e) => {
						H(u) ? e(l) : e(d, -1);
					}), M(s), G(e, s);
				};
				q(f, (e) => {
					H(_) && e(p);
				}), V((e, t, n) => {
					K(s, e), K(l, t), K(d, n);
				}, [
					() => r()(n().average),
					() => r()(n().median),
					() => r()(n().p90)
				]), G(e, a);
			}, c = (e) => {
				var t = Yg();
				V(() => Y(t, "colspan", H(_) ? 4 : 3)), G(e, t);
			};
			q(o, (e) => {
				n().count ? e(s) : e(c, -1);
			}), G(e, a);
		};
		var i = $g(), a = L(i), o = L(a), s = L(o), c = B(L(s), 4), l = (e) => {
			G(e, Xg());
		};
		q(c, (e) => {
			H(_) && e(l);
		}), M(s), M(o);
		var u = B(o), f = L(u);
		r(B(L(f)), () => H(g).calls, () => y, () => "model calls"), M(f);
		var p = B(f), m = L(p);
		Os(B(L(m)), {
			id: "turn-cost-note",
			label: "About cost per user turn",
			children: (e, t) => {
				be();
				var n = Zg(), r = z(B(R(n)));
				V((e) => K(r, `Cost available for ${e ?? ""} of ${H(v) ?? ""}.`), [() => Q(H(g).costUsd.count)]), G(e, n);
			},
			$$slots: { default: !0 }
		}), M(m), r(B(m), () => H(g).costUsd, () => rc, () => "cost (USD)"), M(p);
		var h = B(p), b = L(h);
		Os(B(L(b)), {
			id: "turn-time-note",
			label: "About elapsed time per user turn",
			children: (e, t) => {
				be();
				var n = Qg(), r = z(B(R(n)));
				V((e, t) => K(r, `Elapsed time available for ${e ?? ""} of ${H(v) ?? ""}
                          (${t ?? ""} estimated).`), [() => Q(H(g).elapsedMs.count), () => Q(H(g).estimatedTimes)]), G(e, n);
			},
			$$slots: { default: !0 }
		}), M(b), r(B(b), () => H(g).elapsedMs, () => Np, () => "elapsed time"), M(h), M(u), M(a), M(i), V(() => Y(a, "aria-labelledby", n)), G(e, i);
	}, at = (e) => {
		var t = fa();
		V(() => K(t, H(g) ? "No user-started turns." : "User turn statistics unavailable for this analysis.")), G(e, t);
	};
	q(rt, (e) => {
		H(g) && H(g).calls.count ? e(it) : e(at, -1);
	}), M($e), M(xe);
	var ot = B(xe, 2), st = B(L(ot), 2), ct = L(st), lt = z(B(L(ct), 2), !0);
	M(ct);
	var ut = B(ct, 2), dt = z(B(L(ut), 2));
	M(ut);
	var ft = B(ut, 2), pt = (e) => {
		var t = e_(), n = L(t), r = z(n), i = B(n, 2), a = L(i), o = B(a), s = (e) => {
			var t = Fg(), n = z(t, !0);
			V(() => K(n, H(ce))), G(e, t);
		};
		q(o, (e) => {
			H(ce) && e(s);
		}), M(i), M(t), V((e, t) => {
			K(r, `Cost recorded by ${e ?? ""} (USD)`), K(a, `${t ?? ""} `);
		}, [() => Gf(H(m).source), () => rc(H(m).reportedCostTotal)]), G(e, t);
	};
	q(ft, (e) => {
		H(m).reportedCostTotal !== null && e(pt);
	});
	var mt = B(ft, 2), ht = (e) => {
		var t = t_(), n = L(t), r = z(n), i = z(B(n, 2));
		M(t), V((e, t, n, a) => {
			K(r, `${H(te).label ?? ""} component coverage (complete / partial / missing / unsupported)`), K(i, `${e ?? ""} complete ·
                ${t ?? ""} partial ·
                ${n ?? ""} missing ·
                ${a ?? ""} unsupported`);
		}, [
			() => Q(H(x).costCompleteness.complete),
			() => Q(H(x).costCompleteness.partial),
			() => Q(H(x).costCompleteness.missing),
			() => Q(H(x).costCompleteness.unsupported)
		]), G(e, t);
	};
	q(mt, (e) => {
		H(m).recordsCostComponents !== !1 && H(m).source !== "copilot" && e(ht);
	});
	var gt = B(mt, 2), _t = (e) => {
		G(e, n_());
	};
	q(gt, (e) => {
		H(O) && e(_t);
	});
	var vt = B(gt, 2), yt = (e) => {
		var t = r_(), n = B(L(t), 2), r = z(L(n), !0);
		M(n), M(t), V(() => K(r, H(h).fallbackReason)), G(e, t);
	};
	q(vt, (e) => {
		H(h).fallbackReason && e(yt);
	});
	var bt = B(vt, 2), xt = z(B(L(bt), 2));
	M(bt);
	var St = B(bt, 2), Ct = z(B(L(St), 2), !0);
	M(St);
	var wt = B(St, 2), Tt = z(B(L(wt), 2), !0);
	M(wt);
	var Et = B(wt, 2), Dt = (e) => {
		var t = i_(), n = R(t), r = z(B(L(n), 2));
		M(n);
		var i = B(n, 2), a = z(B(L(i), 2));
		M(i);
		var o = B(i, 2), s = z(B(L(o), 2), !0);
		M(o), V((e, t, n, i, o) => {
			K(r, `${e ?? ""} /
                ${t ?? ""}`), K(a, `${n ?? ""} /
                ${i ?? ""}`), K(s, o);
		}, [
			() => Q(H(m).reconciliationCompleteCalls),
			() => Q(H(m).reconciliationComparableCalls),
			() => ic(H(m).medianAbsoluteResidualPercent),
			() => ic(H(m).maximumAbsoluteResidualPercent),
			() => Q(H(m).negativeResidualCalls)
		]), G(e, t);
	}, Ot = (e) => {
		var t = a_(), n = z(B(L(t), 2), !0);
		M(t), V((e) => K(n, e), [() => Q(H(ne).estimateAboveReportedCalls)]), G(e, t);
	};
	q(Et, (e) => {
		H(k) ? e(Dt) : H(ne) && e(Ot, 1);
	});
	var kt = B(Et, 2), At = z(B(L(kt), 2), !0);
	M(kt), M(st);
	var jt = B(st, 2), Mt = (e) => {
		var t = s_(), n = B(R(t), 2);
		J(n, 21, () => H(h).profiles, (e) => e.id, (e, t) => {
			var n = o_(), r = L(n), i = B(r), a = (e) => {
				var n = fa();
				V(() => K(n, `· ${H(t).api ?? ""}`)), G(e, n);
			};
			q(i, (e) => {
				H(t).api && e(a);
			}), M(n), V(() => K(r, `${H(t).provider ?? ""} / ${H(t).model ?? ""} · ${H(t).method ?? ""} · ${H(t).tokenizerFamily ?? ""}
                (v${H(t).version ?? ""})`)), G(e, n);
		}), M(n), G(e, t);
	};
	q(jt, (e) => {
		H(h).profiles.length > 0 && e(Mt);
	}), M(ot), M(ye), M(j);
	var Nt = B(j, 2), Pt = (e) => {
		var t = f_(), n = L(t), r = (e) => {
			var t = c_(), n = B(L(t)), r = z(n, !0);
			M(t), V((e) => {
				Y(n, "href", e), K(r, H(c).displayName);
			}, [() => bh(H(c).id, i())]), G(e, t);
		};
		q(n, (e) => {
			H(c) && i() && e(r);
		});
		var a = B(n, 2), o = (e) => {
			var t = l_(), n = B(L(t)), r = z(n, !0);
			M(t), V((e) => {
				Y(n, "href", e), K(r, H(u).displayName);
			}, [() => bh(H(u).id)]), G(e, t);
		};
		q(a, (e) => {
			H(u) && e(o);
		});
		var s = B(a, 2), d = (e) => {
			var t = d_(), n = L(t), r = z(n), i = B(n, 2);
			J(i, 21, () => H(l), (e) => e.id, (e, t) => {
				var n = u_(), r = L(n), i = z(r, !0);
				M(n), V((e, t) => {
					Y(r, "href", e), K(i, t);
				}, [() => bh(H(t).id), () => f(H(t))]), G(e, n);
			}), M(i), M(t), V((e) => K(r, `${e ?? ""}
            ${H(l).length === 1 ? "child session" : "child sessions"}`), [() => Q(H(l).length)]), G(e, t);
		};
		q(s, (e) => {
			H(l).length > 0 && e(d);
		}), M(t), G(e, t);
	};
	q(Nt, (e) => {
		(H(c) || H(u) || H(l).length > 0) && e(Pt);
	}), M(ue), V((e, t, r, i, a, o, s, c, l, u, d, f, p, h, g) => {
		Za(ge, 1, `estimate-level ${H(E).level}`, "svelte-m8zdew"), K(_e, H(E).label), K(De, `${e ?? ""} `), K(je, t), K(Re, `${r ?? ""}${H(ee) ? " · Partial" : ""}`), K(He, `${H(C) ?? ""} · recorded by ${i ?? ""}`), K(We, H(w)), K(Je, H(m).workingDirectory ?? "Unknown"), K(Qe, a), Y(et, "id", n), K(lt, H(m).reportedUsageCompleteness), K(dt, `${o ?? ""} complete ·
              ${s ?? ""} partial ·
              ${c ?? ""} missing ·
              ${l ?? ""} unsupported`), K(xt, `${u ?? ""} complete ·
              ${d ?? ""} partial ·
              ${f ?? ""} unavailable`), K(Ct, p), K(Tt, h), K(At, g);
	}, [
		() => Z(H(m).reportedPromptTokens),
		() => Z(H(m).reportedCompletionTokens),
		() => H(x).cacheReadRatio === 0 ? "0%" : ic(H(x).cacheReadRatio),
		() => Gf(H(m).source),
		() => Q(H(p).compactions.length),
		() => Q(H(x).usageCompleteness.complete),
		() => Q(H(x).usageCompleteness.partial),
		() => Q(H(x).usageCompleteness.missing),
		() => Q(H(x).usageCompleteness.unsupported),
		() => lc(H(T).completeItems, H(T).totalItems),
		() => Q(H(T).partialItems),
		() => Q(H(T).unavailableItems),
		() => Z(H(m).calculatedTokenTurns),
		() => lc(H(m).calculatedTokenTurnsCoverage.coveredCalls, H(m).calculatedTokenTurnsCoverage.totalCalls),
		() => Object.entries(H(h).tokenizerMethods).map(([e, t]) => `${e}: ${Q(t)}`).join(" · ") || "None"
	]), G(e, ue), Ze();
}
ea(["click"]);
// src/lib/components/ChartHelp.svelte
var g_ = /* @__PURE__ */ W("<h4 class=\"svelte-1f7lrk7\">System and tools</h4> <p class=\"svelte-1f7lrk7\">System instructions and tool declarations can change between calls. Their estimated sizes\n        cover those items, not the whole request. Session logs can omit them even when the request\n        includes them. Provider-reported input and cost remain independent totals.</p>", 1), __ = /* @__PURE__ */ W("<div class=\"chart-help svelte-1f7lrk7\"><button type=\"button\" class=\"help-trigger svelte-1f7lrk7\" aria-label=\"Chart help\" aria-controls=\"chart-help-popover\" title=\"Chart help\"><span class=\"long-label\">Chart help</span><span class=\"short-label\">?</span></button> <div id=\"chart-help-popover\" class=\"help-popover svelte-1f7lrk7\" role=\"group\" aria-labelledby=\"chart-help-title\"><div class=\"help-heading svelte-1f7lrk7\"><h3 id=\"chart-help-title\" class=\"svelte-1f7lrk7\">Chart help</h3> <button type=\"button\" class=\"help-close svelte-1f7lrk7\" aria-label=\"Close help\" title=\"Close (Esc)\">×</button></div> <h4 class=\"svelte-1f7lrk7\">Navigate the river</h4> <ul class=\"svelte-1f7lrk7\"><li class=\"svelte-1f7lrk7\">Drag across a range to zoom; scroll horizontally or Shift-drag to pan.</li> <li class=\"svelte-1f7lrk7\">Use pinch or modifier-wheel zoom; ordinary page scrolling remains available.</li> <li class=\"svelte-1f7lrk7\">Type a call number between the call buttons and press Enter to pin it without changing zoom.\n        Use <strong>Previous call</strong> and <strong>Next call</strong> to step one call at a\n        time, or <strong>First call</strong> and <strong>Latest call</strong> to jump to either end.\n        Use <strong>Previous turn</strong> and <strong>Next turn</strong>, Shift+← / Shift+→ or H /\n        L to move between recognised turns. Previous turn goes to the current turn’s start first.</li> <li class=\"svelte-1f7lrk7\">The lifespan list spans the full session; filter or search it to locate an item.</li> <li class=\"svelte-1f7lrk7\">Use Find in lifespans from Composition to open and focus a selected item's row.</li> <li class=\"svelte-1f7lrk7\">Escape closes this help first, then clears the selected item, the pin, and Fit all.</li></ul> <!> <p class=\"svelte-1f7lrk7\">Ticks on the call axis mark the first call of each recognised turn. Hover a tick for its\n      prompt. While any two ticks in view are too close together, only the pinned call’s turn keeps\n      its tick; zoom in to show the rest. A band under the call axis and faint lines through the\n      River mark the pinned call’s turn.</p> <h4 class=\"svelte-1f7lrk7\">Read the scale</h4> <p class=\"svelte-1f7lrk7\">Session scale keeps ribbon heights comparable across calls. Visible calls mode rescales to\n      visible columns and interpolated viewport edges, so heights can change while panning or\n      zooming. Cached tokens still occupy context capacity.</p></div></div>"), v_ = {
	hash: "svelte-1f7lrk7",
	code: ".chart-help.svelte-1f7lrk7 {display:flex;align-items:center;gap:6px 12px;min-height:var(--toggle-height);color:var(--secondary);font-size:var(--text-sm);}.help-trigger.svelte-1f7lrk7 {cursor:pointer;padding:5px 8px;white-space:nowrap;border:1px solid var(--separator);border-radius:var(--control-radius);color:var(--text);background:var(--surface);font:inherit;}.help-trigger.svelte-1f7lrk7:hover {background:var(--surface-raised);}.help-heading.svelte-1f7lrk7 {display:flex;align-items:center;justify-content:space-between;gap:12px;}.help-heading.svelte-1f7lrk7 h3:where(.svelte-1f7lrk7) {margin:0;}.help-close.svelte-1f7lrk7 {display:inline-flex;align-items:center;justify-content:center;width:var(--control-size);height:var(--control-size);padding:0;font-size:18px;line-height:1;}.help-popover.svelte-1f7lrk7 {position:fixed;z-index:20;left:12px;top:12px;width:min(30rem, calc(100vw - 24px));max-height:min(70vh, calc(100vh - 24px));overflow:auto;overscroll-behavior:contain;padding:14px 16px;border:1px solid var(--control-border);border-radius:var(--radius);background:var(--surface);color:var(--text);box-shadow:0 12px 32px var(--shadow-strong);font-size:var(--text-md);}h3.svelte-1f7lrk7,\n  h4.svelte-1f7lrk7 {margin:0 0 6px;color:var(--text-strong);}h3.svelte-1f7lrk7 {font-size:var(--text-lg);}h4.svelte-1f7lrk7 {margin-top:12px;font-size:var(--text-sm);}p.svelte-1f7lrk7 {margin:5px 0;}ul.svelte-1f7lrk7 {margin:5px 0;padding-left:20px;}li.svelte-1f7lrk7 + li:where(.svelte-1f7lrk7) {margin-top:4px;}"
};
function y_(e, t) {
	Xe(t, !0), Ja(e, v_);
	let n = X(t, "isVisible", 3, !0), r = null, i = /* @__PURE__ */ F(null), a = /* @__PURE__ */ F(null), o = /* @__PURE__ */ F(null), s = /* @__PURE__ */ F(""), c = /* @__PURE__ */ F(!1);
	ar(() => {
		n() || Fi(() => u(!1));
	}), ar(() => {
		t.hasSystemOrTools, l();
	});
	function l() {
		if (!H(c) || !H(i) || !H(a)) return;
		let e = H(i).closest(".session-view")?.getBoundingClientRect(), t = Math.max(0, e?.left ?? 0) + 12, n = Math.min(window.innerWidth, e?.right ?? window.innerWidth) - 12, r = Math.min(480, Math.max(0, n - t)), o = Math.min(H(a).scrollHeight, Math.max(0, window.innerHeight - 24)), l = H(i).getBoundingClientRect(), u = Math.max(t, Math.min(l.right - r, n - r)), d = l.bottom + 8, f = d + o <= window.innerHeight - 12 ? d : Math.max(12, l.top - o - 8);
		I(s, `left:${Math.round(u)}px;top:${Math.round(f)}px;width:${Math.round(r)}px;max-height:${Math.round(o)}px`);
	}
	function u(e = !0) {
		H(c) && (I(c, !1), e && H(i)?.focus());
	}
	function d() {
		H(c) ? u() : (I(c, !0), Ai().then(() => H(o)?.focus({ preventScroll: !0 })));
	}
	ar(() => {
		if (!H(c)) return;
		let e = (e) => {
			e.key !== "Escape" || e.defaultPrevented || (e.preventDefault(), e.stopPropagation(), u());
		}, t = (e) => {
			r && !e.composedPath().includes(r) && u(!1);
		};
		return window.addEventListener("keydown", e, !0), document.addEventListener("pointerdown", t, !0), () => {
			window.removeEventListener("keydown", e, !0), document.removeEventListener("pointerdown", t, !0);
		};
	});
	var f = __();
	$i("resize", cn, l), $i("scroll", cn, l);
	var p = L(f);
	Ao(p, (e) => I(i, e), () => H(i));
	var m = B(p, 2), h = L(m), g = B(L(h), 2);
	Ao(g, (e) => I(o, e), () => H(o)), M(h);
	var _ = B(h, 6), v = (e) => {
		var t = g_();
		be(2), G(e, t);
	};
	q(_, (e) => {
		t.hasSystemOrTools && e(v);
	}), be(6), M(m), Ao(m, (e) => I(a, e), () => H(a)), M(f), Ao(f, (e) => r = e, () => r), V(() => {
		Y(p, "aria-expanded", H(c)), Y(m, "aria-hidden", !H(c)), Y(m, "hidden", !H(c)), $a(m, H(s));
	}), U("click", p, d), U("click", g, () => u()), G(e, f), Ze();
}
ea(["click"]);
// src/lib/context-river/navigation.ts
function b_(e, t, n) {
	let r = e.find((e) => e.callIndex === t);
	return r ? {
		callIndex: t,
		sourceRecordId: r.sourceRecordId ?? null,
		offsetFromViewportLeft: n
	} : null;
}
function x_(e, t, n, r) {
	let i = e.findIndex((e) => e.callIndex === t), a = e.findIndex((e) => e.callIndex === n);
	if (i < 0 || a < 0) return null;
	if (i === a) {
		let n = b_(e, t, r);
		return n ? {
			intervalCount: 0,
			anchor: n
		} : null;
	}
	let o = e[Math.min(i, a)], s = e[Math.max(i, a)];
	return {
		intervalCount: Math.abs(a - i),
		anchor: {
			callIndex: o.callIndex,
			sourceRecordId: o.sourceRecordId ?? null,
			nextCallIndex: s.callIndex,
			nextSourceRecordId: s.sourceRecordId ?? null,
			fractionToNext: .5,
			offsetFromViewportLeft: r
		}
	};
}
function S_(e, t, n) {
	if (e.length === 0) return null;
	let r = e.findIndex((e) => e.x >= t), i = r < 0 ? e[e.length - 1] : r === 0 ? e[0] : e[r - 1], a = r > 0 ? e[r] : void 0;
	return {
		callIndex: i.callIndex,
		sourceRecordId: i.sourceRecordId ?? null,
		...a ? {
			nextCallIndex: a.callIndex,
			nextSourceRecordId: a.sourceRecordId ?? null,
			fractionToNext: Math.min(1, Math.max(0, (t - i.x) / (a.x - i.x)))
		} : {},
		offsetFromViewportLeft: n
	};
}
function C_(e, t, n) {
	return e === 0 ? t / (Math.min(15, n) - 1) : t / e;
}
function w_(e, t, n, r, i) {
	let a = t === null || n <= 0 || t <= n * 1.005 ? null : Math.min(r, Math.max(n, t));
	return {
		spacing: a,
		adjustment: a === null ? "fit" : i && e !== a ? {
			kind: "anchor",
			anchor: i
		} : null,
		immediateAnchor: a !== null && e === a ? i : null
	};
}
// src/lib/context-river/dom-interaction.ts
function T_(e, t) {
	let n = !1, r = Zo(e), i = () => {
		!n && e.clientWidth > 0 && t.onResize(e.clientWidth, "element");
	};
	e.addEventListener("scroll", t.onScroll, { passive: !0 }), e.addEventListener("wheel", t.onWheel, { passive: !1 }), window.addEventListener("pointermove", t.onPointerMove), window.addEventListener("pointerup", t.onPointerUp), window.addEventListener("pointercancel", t.onPointerCancel), window.addEventListener("lostpointercapture", t.onPointerCancel), window.addEventListener("keyup", t.onKeyUp), window.addEventListener("blur", t.onBlur), document.addEventListener("scroll", t.onDocumentScroll, !0), r !== document && r.addEventListener("scroll", t.onDocumentScroll, !0), window.addEventListener("resize", i), i();
	let a = typeof ResizeObserver > "u" ? null : new ResizeObserver((e) => {
		if (n) return;
		let r = e[0]?.contentRect.width;
		r && r > 0 && t.onResize(r, "observer");
	});
	return a?.observe(e), () => {
		n || (n = !0, a?.disconnect(), e.removeEventListener("scroll", t.onScroll), e.removeEventListener("wheel", t.onWheel), window.removeEventListener("pointermove", t.onPointerMove), window.removeEventListener("pointerup", t.onPointerUp), window.removeEventListener("pointercancel", t.onPointerCancel), window.removeEventListener("lostpointercapture", t.onPointerCancel), window.removeEventListener("keyup", t.onKeyUp), window.removeEventListener("blur", t.onBlur), document.removeEventListener("scroll", t.onDocumentScroll, !0), r !== document && r.removeEventListener("scroll", t.onDocumentScroll, !0), window.removeEventListener("resize", i));
	};
}
function E_(e) {
	return {
		pointerId: e.pointerId,
		pointerType: e.pointerType,
		button: e.button,
		x: e.clientX,
		y: e.clientY,
		shiftKey: e.shiftKey
	};
}
function D_(e, t) {
	try {
		e.setPointerCapture(t);
	} catch {}
}
function O_(e, t) {
	try {
		e.hasPointerCapture?.(t) && e.releasePointerCapture(t);
	} catch {}
}
// src/lib/context-river/overlay-focus.ts
function k_(e = Ai) {
	let t = 0, n = !1, r = null;
	return {
		observeIdentity(e) {
			n || r !== e && (r = e, t += 1);
		},
		focusAfterUpdate(r, i = () => !0, a) {
			if (n) return;
			let o = ++t;
			e().then(() => {
				if (n || o !== t || !i()) return;
				let e = r();
				e?.isConnected && !e.closest("[hidden]") && (a ? e.focus(a) : e.focus());
			});
		},
		cancel() {
			t += 1;
		},
		dispose() {
			n = !0, r = null, t += 1;
		}
	};
}
// node_modules/d3-array/dist/d3-array.mjs
function A_(e, t) {
	return e == null || t == null ? NaN : e < t ? -1 : e > t ? 1 : e >= t ? 0 : NaN;
}
function j_(e, t) {
	return e == null || t == null ? NaN : t < e ? -1 : t > e ? 1 : t >= e ? 0 : NaN;
}
function M_(e) {
	let t, n, r;
	e.length === 2 ? (t = e === A_ || e === j_ ? e : N_, n = e, r = e) : (t = A_, n = (t, n) => A_(e(t), n), r = (t, n) => e(t) - n);
	function i(e, r, i = 0, a = e.length) {
		if (i < a) {
			if (t(r, r) !== 0) return a;
			do {
				let t = i + a >>> 1;
				n(e[t], r) < 0 ? i = t + 1 : a = t;
			} while (i < a);
		}
		return i;
	}
	function a(e, r, i = 0, a = e.length) {
		if (i < a) {
			if (t(r, r) !== 0) return a;
			do {
				let t = i + a >>> 1;
				n(e[t], r) <= 0 ? i = t + 1 : a = t;
			} while (i < a);
		}
		return i;
	}
	function o(e, t, n = 0, a = e.length) {
		let o = i(e, t, n, a - 1);
		return o > n && r(e[o - 1], t) > -r(e[o], t) ? o - 1 : o;
	}
	return {
		left: i,
		center: o,
		right: a
	};
}
function N_() {
	return 0;
}
function P_(e) {
	return e === null ? NaN : +e;
}
var F_ = M_(A_), I_ = F_.right;
F_.left, M_(P_).center, Array.prototype.slice;
var L_ = Math.sqrt(50), R_ = Math.sqrt(10), z_ = Math.sqrt(2);
function B_(e, t, n) {
	let r = (t - e) / Math.max(0, n), i = Math.floor(Math.log10(r)), a = r / 10 ** i, o = a >= L_ ? 10 : a >= R_ ? 5 : a >= z_ ? 2 : 1, s, c, l;
	return i < 0 ? (l = 10 ** -i / o, s = Math.round(e * l), c = Math.round(t * l), s / l < e && ++s, c / l > t && --c, l = -l) : (l = 10 ** i * o, s = Math.round(e / l), c = Math.round(t / l), s * l < e && ++s, c * l > t && --c), c < s && .5 <= n && n < 2 ? B_(e, t, n * 2) : [
		s,
		c,
		l
	];
}
function V_(e, t, n) {
	if (t = +t, e = +e, n = +n, !(n > 0)) return [];
	if (e === t) return [e];
	let r = t < e, [i, a, o] = r ? B_(t, e, n) : B_(e, t, n);
	if (!(a >= i)) return [];
	let s = a - i + 1, c = Array(s);
	if (r) {
		if (o < 0) for (let e = 0; e < s; ++e) c[e] = (a - e) / -o;
		else for (let e = 0; e < s; ++e) c[e] = (a - e) * o;
	} else if (o < 0) for (let e = 0; e < s; ++e) c[e] = (i + e) / -o;
	else for (let e = 0; e < s; ++e) c[e] = (i + e) * o;
	return c;
}
function H_(e, t, n) {
	return t = +t, e = +e, n = +n, B_(e, t, n)[2];
}
function U_(e, t, n) {
	t = +t, e = +e, n = +n;
	let r = t < e, i = r ? H_(t, e, n) : H_(e, t, n);
	return (r ? -1 : 1) * (i < 0 ? 1 / -i : i);
}
// src/lib/context-river/vertical-scale.ts
function W_(e, t, n) {
	if (e.length === 0 || !Number.isFinite(t) || !Number.isFinite(n)) return {
		maxWeight: 0,
		visibleCallCount: 0,
		usesInterpolatedEdge: !1
	};
	let r = e, i = Math.min(t, n), a = Math.max(t, n), o = X_(r, i), s = Z_(r, a), c = Q_(r, i), l = Q_(r, a), u = Math.max(0, c.weight, l.weight);
	for (let e = o; e < s; e += 1) u = Math.max(u, r[e].totalDisplayWeight);
	return {
		maxWeight: u,
		visibleCallCount: Math.max(0, s - o),
		usesInterpolatedEdge: c.interpolated || l.interpolated
	};
}
function G_(e, t = 4, n = .06) {
	if (!Number.isFinite(e) || e <= 0) return [0];
	let r = e * (1 - n);
	return [
		0,
		...V_(0, e, Math.max(1, Math.floor(t))).filter((e) => e > 0 && e < r),
		e
	];
}
var K_ = new Intl.NumberFormat(void 0, {
	notation: "compact",
	maximumFractionDigits: 1
}), q_ = new Intl.NumberFormat(void 0, { maximumFractionDigits: 1 }), J_ = new Intl.NumberFormat(void 0, { maximumFractionDigits: 0 });
function Y_(e) {
	return Number.isFinite(e) ? Math.abs(e) >= 1e3 ? K_.format(e) : Number.isInteger(e) ? J_.format(e) : q_.format(e) : "—";
}
function X_(e, t) {
	let n = 0, r = e.length;
	for (; n < r;) {
		let i = Math.floor((n + r) / 2);
		e[i].x < t ? n = i + 1 : r = i;
	}
	return n;
}
function Z_(e, t) {
	let n = 0, r = e.length;
	for (; n < r;) {
		let i = Math.floor((n + r) / 2);
		e[i].x <= t ? n = i + 1 : r = i;
	}
	return n;
}
function Q_(e, t) {
	let n = e[0], r = e[e.length - 1];
	if (t <= n.x) return {
		weight: Math.max(0, n.totalDisplayWeight),
		interpolated: !1
	};
	if (t >= r.x) return {
		weight: Math.max(0, r.totalDisplayWeight),
		interpolated: !1
	};
	let i = X_(e, t), a = e[i];
	if (Math.abs(a.x - t) < 1e-8) return {
		weight: Math.max(0, a.totalDisplayWeight),
		interpolated: !1
	};
	let o = e[i - 1], s = a.x - o.x;
	if (s <= 0) return {
		weight: Math.max(0, a.totalDisplayWeight),
		interpolated: !1
	};
	let c = Math.min(1, Math.max(0, (t - o.x) / s));
	return {
		weight: Math.max(0, o.totalDisplayWeight + (a.totalDisplayWeight - o.totalDisplayWeight) * c),
		interpolated: !0
	};
}
// src/lib/context-river/EventGlyph.svelte
var $_ = /* @__PURE__ */ da("<rect x=\"1\" y=\"1\" rx=\"4\" class=\"glyph-compaction svelte-1kmdkag\"></rect><text text-anchor=\"middle\" class=\"svelte-1kmdkag\">C</text>", 1), e1 = /* @__PURE__ */ da("<path class=\"glyph-target svelte-1kmdkag\"></path><text text-anchor=\"middle\" class=\"svelte-1kmdkag\">M</text>", 1), t1 = /* @__PURE__ */ da("<circle class=\"glyph-ratio svelte-1kmdkag\"></circle><text text-anchor=\"middle\" class=\"svelte-1kmdkag\"> </text>", 1), n1 = /* @__PURE__ */ da("<g><!></g>"), r1 = /* @__PURE__ */ da("<svg><!></svg>"), i1 = {
	hash: "svelte-1kmdkag",
	code: ".event-glyph-svg.svelte-1kmdkag {display:inline-block;flex:0 0 auto;overflow:visible;vertical-align:middle;}.event-glyph-svg.svelte-1kmdkag text:where(.svelte-1kmdkag) {fill:var(--active-text);font:750 9px ui-sans-serif,\n      system-ui,\n      sans-serif;pointer-events:none;}.event-glyph-svg-compaction.svelte-1kmdkag text:where(.svelte-1kmdkag) {fill:var(--event-compaction-text);}.event-glyph-svg-ratioChange.svelte-1kmdkag text:where(.svelte-1kmdkag) {fill:var(--event-warning-text);}.event-glyph-svg.rise.svelte-1kmdkag text:where(.svelte-1kmdkag) {fill:var(--event-success-text);}.glyph-compaction.svelte-1kmdkag {fill:var(--event-compaction-fill);stroke:var(--compaction);stroke-width:1.25;}.glyph-target.svelte-1kmdkag {fill:var(--action);stroke:var(--event-target);stroke-width:1.25;}.glyph-ratio.svelte-1kmdkag {fill:var(--event-warning);stroke:var(--page);stroke-width:1.25;}.event-glyph-svg.rise.svelte-1kmdkag .glyph-ratio:where(.svelte-1kmdkag) {fill:var(--event-success);}"
};
function a1(e, t) {
	Ja(e, i1);
	let n = X(t, "direction", 3, void 0), r = X(t, "size", 3, 22), i = X(t, "label", 3, void 0), a = X(t, "svg", 3, !1), o = X(t, "x", 3, void 0), s = X(t, "y", 3, void 0);
	var c = pa(), l = R(c), u = (e) => {
		var a = n1(), c = L(a), l = (e) => {
			var t = $_(), n = R(t), i = B(n);
			V(() => {
				Y(n, "width", r() - 2), Y(n, "height", r() - 2), Y(i, "x", r() / 2), Y(i, "y", r() / 2 + 4);
			}), G(e, t);
		}, u = (e) => {
			var t = e1(), n = R(t), i = B(n);
			V(() => {
				Y(n, "d", `M ${r() / 2} 1 l ${r() / 2 - 1} ${r() / 2 - 1} l -${r() / 2 - 1} ${r() / 2 - 1} l -${r() / 2 - 1} -${r() / 2 - 1} Z`), Y(i, "x", r() / 2), Y(i, "y", r() / 2 + 4);
			}), G(e, t);
		}, d = (e) => {
			var t = t1(), i = R(t), a = B(i), o = z(a, !0);
			V(() => {
				Y(i, "cx", r() / 2), Y(i, "cy", r() / 2), Y(i, "r", r() / 2 - 2), Y(a, "x", r() / 2), Y(a, "y", r() / 2 + 4), K(o, n() === "drop" ? "↓" : "↑");
			}), G(e, t);
		};
		q(c, (e) => {
			t.kind === "compaction" ? e(l) : t.kind === "targetChange" ? e(u, 1) : e(d, -1);
		}), M(a), V(() => {
			Za(a, 0, `event-glyph-svg event-glyph-svg-${t.kind} ${n() ?? ""}`, "svelte-1kmdkag"), Y(a, "transform", `translate(${o() ?? 0} ${s() ?? 0})`), Y(a, "aria-label", i());
		}), G(e, a);
	}, d = (e) => {
		var a = r1(), o = L(a), s = (e) => {
			var t = $_(), n = R(t), i = B(n);
			V(() => {
				Y(n, "width", r() - 2), Y(n, "height", r() - 2), Y(i, "x", r() / 2), Y(i, "y", r() / 2 + 4);
			}), G(e, t);
		}, c = (e) => {
			var t = e1(), n = R(t), i = B(n);
			V(() => {
				Y(n, "d", `M ${r() / 2} 1 l ${r() / 2 - 1} ${r() / 2 - 1} l -${r() / 2 - 1} ${r() / 2 - 1} l -${r() / 2 - 1} -${r() / 2 - 1} Z`), Y(i, "x", r() / 2), Y(i, "y", r() / 2 + 4);
			}), G(e, t);
		}, l = (e) => {
			var t = t1(), i = R(t), a = B(i), o = z(a, !0);
			V(() => {
				Y(i, "cx", r() / 2), Y(i, "cy", r() / 2), Y(i, "r", r() / 2 - 2), Y(a, "x", r() / 2), Y(a, "y", r() / 2 + 4), K(o, n() === "drop" ? "↓" : "↑");
			}), G(e, t);
		};
		q(o, (e) => {
			t.kind === "compaction" ? e(s) : t.kind === "targetChange" ? e(c, 1) : e(l, -1);
		}), M(a), V(() => {
			Za(a, 0, `event-glyph-svg event-glyph-svg-${t.kind} ${n() ?? ""}`, "svelte-1kmdkag"), Y(a, "width", r()), Y(a, "height", r()), Y(a, "viewBox", `0 0 ${r()} ${r()}`), Y(a, "aria-label", i()), Y(a, "aria-hidden", i() ? void 0 : "true"), Y(a, "role", i() ? "img" : void 0);
		}), G(e, a);
	};
	q(l, (e) => {
		a() ? e(u) : e(d, -1);
	}), G(e, c);
}
// src/lib/context-river/event-clustering.ts
var o1 = {
	compaction: "compaction",
	targetChange: "model/provider change",
	ratioChange: "cache-share change"
};
function s1(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		let e = o1[n.kind];
		t.set(e, (t.get(e) ?? 0) + 1);
	}
	let n = [...t.entries()].sort(([e], [t]) => e.localeCompare(t)).map(([e, t]) => `${t} ${e}${t === 1 ? "" : "s"}`).join(" · ");
	return `${e.length} event${e.length === 1 ? "" : "s"} · ${n}`;
}
function c1(e) {
	return `${e.length} events`;
}
function l1(e) {
	let t = [...new Set(e.map((e) => e.callIndex))].sort((e, t) => e - t), n = [];
	for (let e of t) {
		let t = n[n.length - 1];
		if (!t) {
			n.push(String(e));
			continue;
		}
		let [r, i = r] = t.split("-").map(Number);
		e === i + 1 ? n[n.length - 1] = `${r}-${e}` : n.push(String(e));
	}
	return n.join(", ");
}
function u1(e, t) {
	return e.length === 1 ? t : Math.max(46, 14 + c1(e).length * 7.2);
}
function d1(e, t) {
	let n = u1(e, t.markerSize), r = Math.max(1, t.chartWidth - t.left - t.right), i = Math.min(n + 16, r), a = Math.min(n, i), o = e.reduce((e, t) => e + t.x, 0) / e.length, s = Math.max(t.left + i / 2, Math.min(t.chartWidth - t.right - i / 2, o));
	return {
		id: `event-cluster-${e[0]?.id ?? "empty"}`,
		x: s,
		anchorX: o,
		events: e,
		badgeWidth: a,
		hitWidth: i,
		left: s - i / 2,
		right: s + i / 2,
		compositionLabel: s1(e),
		badgeLabel: c1(e),
		callRanges: l1(e)
	};
}
function f1(e, t) {
	let n = {
		chartWidth: Math.max(0, t.chartWidth),
		left: Math.max(0, t.left),
		right: Math.max(0, t.right),
		markerSize: t.markerSize ?? 22,
		collisionGap: t.collisionGap ?? 6
	}, r = [...e].sort((e, t) => e.x - t.x || e.id.localeCompare(t.id)), i = [];
	for (let e of r) {
		let t = d1([e], n), r = i[i.length - 1];
		r && t.left < r.right + n.collisionGap ? i[i.length - 1] = d1([...r.events, e], n) : i.push(t);
	}
	for (let e = 1; e < i.length;) {
		let t = i[e - 1], r = i[e];
		t && r && r.left < t.right + n.collisionGap ? (i.splice(e - 1, 2, d1([...t.events, ...r.events], n)), e = Math.max(1, e - 1)) : e += 1;
	}
	return i;
}
// src/lib/context-river/EconomicsTrack.svelte
var p1 = /* @__PURE__ */ W("<span class=\"track-y-label svelte-18b1ucv\"> </span>"), m1 = /* @__PURE__ */ da("<line class=\"track-gridline svelte-18b1ucv\"></line>"), h1 = /* @__PURE__ */ da("<line class=\"compaction-span svelte-18b1ucv\"><title> </title></line>"), g1 = /* @__PURE__ */ da("<rect class=\"event-count-badge svelte-18b1ucv\" rx=\"5\"></rect><text class=\"event-count svelte-18b1ucv\" text-anchor=\"middle\"> </text>", 1), _1 = /* @__PURE__ */ da("<g role=\"button\" tabindex=\"0\"><title> </title><rect class=\"event-hit svelte-18b1ucv\" rx=\"5\"></rect><!></g>"), v1 = /* @__PURE__ */ da("<rect></rect>"), y1 = /* @__PURE__ */ da("<circle class=\"zero-mark svelte-18b1ucv\" r=\"3\"></circle>"), b1 = /* @__PURE__ */ da("<rect class=\"missing-mark svelte-18b1ucv\" width=\"8\" height=\"8\"></rect>"), x1 = /* @__PURE__ */ da("<path class=\"uncertain-mark svelte-18b1ucv\"></path>"), S1 = /* @__PURE__ */ da("<line class=\"track-pin svelte-18b1ucv\"></line>"), C1 = /* @__PURE__ */ da("<line class=\"track-hover svelte-18b1ucv\"></line>"), w1 = /* @__PURE__ */ da("<g role=\"button\"><title> </title><!><!><!></g>"), T1 = /* @__PURE__ */ da("<line class=\"cost-range svelte-18b1ucv\"></line>"), E1 = /* @__PURE__ */ da("<line></line><circle r=\"3.5\"></circle>", 1), D1 = /* @__PURE__ */ da("<circle r=\"3.5\"></circle>"), O1 = /* @__PURE__ */ da("<g role=\"button\"><title> </title><!><!><!><!></g>"), k1 = /* @__PURE__ */ W("<div class=\"track-shell svelte-18b1ucv\" role=\"presentation\"><div></div> <svg class=\"economics-track-svg svelte-18b1ucv\" role=\"group\"><defs><pattern id=\"economics-write-pattern\" width=\"6\" height=\"6\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><rect width=\"6\" height=\"6\" fill=\"var(--cache-write)\"></rect><path d=\"M0 0V6\" stroke=\"var(--cache-write-mark)\" stroke-width=\"1.5\" opacity=\".7\"></path></pattern><pattern id=\"economics-fresh-pattern\" width=\"6\" height=\"6\" patternUnits=\"userSpaceOnUse\"><rect width=\"6\" height=\"6\" fill=\"var(--cache-fresh)\"></rect><circle cx=\"2\" cy=\"2\" r=\"1\" fill=\"var(--cache-fresh-mark)\"></circle></pattern><pattern id=\"economics-nonread-pattern\" width=\"7\" height=\"7\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><rect width=\"7\" height=\"7\" fill=\"var(--cache-nonread)\"></rect><path d=\"M0 0V7\" stroke=\"var(--cache-nonread-mark)\" stroke-width=\"1.5\" opacity=\".8\"></path></pattern></defs><rect class=\"track-background svelte-18b1ucv\" x=\"0\" y=\"0\"></rect><rect class=\"track-plot svelte-18b1ucv\"></rect><!><g class=\"track-event-header svelte-18b1ucv\" aria-label=\"Cache &amp; cost events\"><text class=\"svelte-18b1ucv\">Events</text></g><g class=\"track-event-lane svelte-18b1ucv\" aria-label=\"Event markers\"><rect class=\"svelte-18b1ucv\"></rect><!><!></g><!></svg></div>"), A1 = {
	hash: "svelte-18b1ucv",
	code: ".track-shell.svelte-18b1ucv {position:relative;min-width:0;}.economics-track-svg.svelte-18b1ucv {display:block;max-width:none;background:var(--plot);touch-action:pan-y;}.track-background.svelte-18b1ucv {fill:var(--plot);pointer-events:none;}.track-plot.svelte-18b1ucv {fill:var(--plot);pointer-events:none;}.track-gridline.svelte-18b1ucv {stroke:var(--separator);stroke-width:0.75;opacity:0.7;pointer-events:none;}.track-event-header.svelte-18b1ucv {fill:var(--muted);font-size:var(--text-xs);pointer-events:none;}.track-event-header.svelte-18b1ucv text:where(.svelte-18b1ucv):first-child {fill:var(--text);font-weight:750;}.track-event-lane.svelte-18b1ucv {pointer-events:all;}.track-event-lane.svelte-18b1ucv > rect:where(.svelte-18b1ucv) {fill:none;stroke:none;pointer-events:none;}.track-event-trigger.svelte-18b1ucv {cursor:pointer;pointer-events:all;outline:none;}.event-hit.svelte-18b1ucv {fill:transparent;stroke:transparent;stroke-width:2;pointer-events:all;}.event-count-badge.svelte-18b1ucv {stroke-width:1.25;fill:var(--action);stroke:var(--text);}.event-count.svelte-18b1ucv {fill:var(--active-text);font-size:var(--text-xs);font-weight:750;pointer-events:none;}.track-event-trigger.svelte-18b1ucv:focus-visible .event-hit:where(.svelte-18b1ucv) {fill:var(--action);fill-opacity:0.35;stroke:var(--selection);stroke-width:2.5;}.track-y-axis.svelte-18b1ucv {position:sticky;z-index:1;left:0;pointer-events:none;}.track-y-axis.scrolled.svelte-18b1ucv {background:var(--plot);}.track-y-label.svelte-18b1ucv {position:absolute;right:5px;color:var(--text);font-size:9px;line-height:1;white-space:nowrap;transform:translateY(-50%);}.economics-mark.svelte-18b1ucv {cursor:pointer;outline:none;}.cache-segment.svelte-18b1ucv {stroke:var(--plot);stroke-width:0.6;}.cache-segment.cacheRead.svelte-18b1ucv {fill:var(--cache-read);}.cache-segment.cacheWrite.svelte-18b1ucv {fill:url(#economics-write-pattern);}.cache-segment.fresh.svelte-18b1ucv,\n  .cache-segment.uncached.svelte-18b1ucv {fill:url(#economics-fresh-pattern);}.cache-segment.nonRead.svelte-18b1ucv {fill:url(#economics-nonread-pattern);}.economics-mark.zero.svelte-18b1ucv .zero-mark:where(.svelte-18b1ucv) {fill:var(--plot);stroke:var(--text);stroke-width:1.5;}.uncertain-mark.svelte-18b1ucv {fill:var(--surface-raised);stroke:var(--warning);stroke-width:1.5;}.economics-mark.partial.svelte-18b1ucv .uncertain-mark:where(.svelte-18b1ucv) {fill:var(--surface-raised);stroke:var(--warning);}.economics-mark.unsupported.svelte-18b1ucv .uncertain-mark:where(.svelte-18b1ucv) {fill:var(--error-surface);stroke:var(--error);stroke-dasharray:2 1;}.missing-mark.svelte-18b1ucv {fill:none;stroke:var(--cache-nonread-mark);stroke-dasharray:2 1;stroke-width:1.5;}.cost-stem.svelte-18b1ucv {stroke:var(--cost);stroke-width:1.5;}.cost-stem.partial.svelte-18b1ucv {stroke:var(--warning);stroke-dasharray:3 2;}.cost-dot.svelte-18b1ucv {fill:var(--cost);stroke:var(--plot);stroke-width:1;}.cost-dot.partial.svelte-18b1ucv {stroke:var(--warning);stroke-width:2;}.cost-zero.svelte-18b1ucv {fill:var(--plot);stroke:var(--cost);stroke-width:1.5;}.cost-zero.partial.svelte-18b1ucv {stroke:var(--warning);stroke-dasharray:2 1;}.api-equivalent.svelte-18b1ucv .cost-stem:where(.svelte-18b1ucv) {stroke:var(--api-cost);stroke-dasharray:3 2;}.api-equivalent.svelte-18b1ucv .cost-dot:where(.svelte-18b1ucv) {fill:var(--plot);stroke:var(--api-cost);stroke-width:1.5;}.api-equivalent.svelte-18b1ucv .cost-zero:where(.svelte-18b1ucv) {stroke:var(--api-cost);}.cost-range.svelte-18b1ucv {stroke:var(--cost);stroke-width:4;stroke-linecap:round;opacity:0.45;}.api-equivalent.svelte-18b1ucv .cost-range:where(.svelte-18b1ucv) {stroke:var(--api-cost);}.track-pin.svelte-18b1ucv {stroke:var(--selection);stroke-width:1.5;pointer-events:none;}.track-hover.svelte-18b1ucv {stroke:var(--secondary);stroke-width:1;stroke-dasharray:3 3;pointer-events:none;}.economics-mark.svelte-18b1ucv:focus-visible .cache-segment:where(.svelte-18b1ucv),\n  .economics-mark.svelte-18b1ucv:focus-visible .cost-dot:where(.svelte-18b1ucv),\n  .economics-mark.svelte-18b1ucv:focus-visible .cost-zero:where(.svelte-18b1ucv),\n  .economics-mark.svelte-18b1ucv:focus-visible .zero-mark:where(.svelte-18b1ucv),\n  .economics-mark.svelte-18b1ucv:focus-visible .uncertain-mark:where(.svelte-18b1ucv) {stroke:var(--selection);stroke-width:2.5;}.compaction-span.svelte-18b1ucv {stroke:var(--compaction);stroke-width:2;stroke-dasharray:4 3;stroke-linecap:round;}"
};
function j1(e, t) {
	Xe(t, !0), Ja(e, A1);
	let n, r = X(t, "cacheView", 3, "tokens"), i = X(t, "onReadoutChange", 3, () => {}), a = X(t, "onEventBreakdownChange", 3, () => {}), o = X(t, "scrolled", 3, !1), s = k_();
	sr(() => s.observeIdentity(t.indexed)), Wo(() => s.dispose());
	let c = /* @__PURE__ */ P(() => t.mode === "cost" ? 190 : 262), l = /* @__PURE__ */ P(() => t.mode === "cost" ? 116 : 188), u = /* @__PURE__ */ P(() => H(l) + 16 + 2), d = /* @__PURE__ */ P(() => Math.max(44, H(c) - H(u) - 10)), f = /* @__PURE__ */ P(() => H(u) + H(d) / 2), p = {
		top: 14,
		right: 24,
		bottom: 62,
		left: 42
	}, m = /* @__PURE__ */ P(() => t.mode === "cache" ? 180 : 108), h = /* @__PURE__ */ P(() => H(m) - p.top), g = /* @__PURE__ */ F(null), _ = "", v = "", y = /* @__PURE__ */ P(() => t.mode === "cache" ? xp(t.indexed.analysis) : null), b = /* @__PURE__ */ P(() => t.mode === "cost" ? wp(t.indexed.analysis) : null), x = /* @__PURE__ */ P(() => new Map(H(y)?.points.map((e) => [e.callIndex, e]) ?? [])), S = /* @__PURE__ */ P(() => H(y)?.maximum ?? H(b)?.maximum ?? 0), ee = /* @__PURE__ */ P(() => t.mode === "cost" ? H(S) > 0 ? H(S) : 1 : r() === "share" ? 100 : Math.max(1, H(S))), C = /* @__PURE__ */ P(() => new Map(t.columns.map((e) => [e.callIndex, e]))), w = /* @__PURE__ */ P(() => ue(t.indexed.analysis.compactions, t.columns, t.width)), T = /* @__PURE__ */ P(() => le(t.indexed.analysis.compactions, t.columns, H(w))), E = /* @__PURE__ */ P(() => de(t.indexed.analysis.modelCalls, t.columns)), D = /* @__PURE__ */ P(() => new Map(H(E).map((e) => [e.callIndex, e]))), te = /* @__PURE__ */ P(() => t.columns.length < 2 ? 14 : t.columns.reduce((e, n, r) => r === 0 ? e : Math.min(e, n.x - t.columns[r - 1].x), 1e400)), O = /* @__PURE__ */ P(() => Math.max(1.5, Math.min(12, H(te) * .68))), k = /* @__PURE__ */ P(() => G_(t.mode === "cache" && r() === "share" ? 100 : H(S), 3, .25)), ne = /* @__PURE__ */ P(() => H(k).map((e) => ({
		value: e,
		y: p.top + H(h) * (1 - e / H(ee))
	}))), A = /* @__PURE__ */ P(() => H(y) ? ve(H(y), H(C), {
		cacheView: r(),
		domainMaximum: H(ee),
		baseline: H(m),
		innerHeight: H(h),
		targetChangesByCall: H(D)
	}) : []), re = /* @__PURE__ */ P(() => H(b) ? ye(H(b), H(C), {
		domainMaximum: H(ee),
		baseline: H(m),
		innerHeight: H(h),
		targetChangesByCall: H(D)
	}) : []), ie = /* @__PURE__ */ P(() => fe(H(w), H(E), H(y), H(C))), ae = /* @__PURE__ */ P(() => f1(H(ie), {
		chartWidth: t.width,
		left: p.left,
		right: p.right,
		markerSize: 22,
		collisionGap: 6
	})), oe = /* @__PURE__ */ P(() => H(ae).find((e) => e.id === H(g)) ?? null);
	sr(() => {
		if (H(oe)) {
			let e = JSON.stringify({
				id: H(oe).id,
				x: H(oe).x,
				events: H(oe).events.map((e) => ({
					id: e.id,
					kind: e.kind,
					callIndex: e.callIndex,
					x: e.x,
					label: e.label,
					direction: e.direction,
					magnitude: e.magnitude
				}))
			});
			if (e === v) return;
			v = e;
			let t = {
				id: H(oe).id,
				events: H(oe).events,
				callIndices: [...new Set(H(oe).events.map((e) => e.callIndex))].sort((e, t) => e - t),
				anchorX: H(oe).x,
				anchorY: H(f),
				laneTop: H(u),
				laneHeight: H(d)
			};
			Fi(() => a()(t));
		} else v !== "" && (v = "", Fi(() => a()(null)));
	});
	let se = /* @__PURE__ */ P(() => t.hoveredCallIndex ?? t.pinnedCallIndex), ce = /* @__PURE__ */ P(() => H(se) === null ? "" : _e(H(se)));
	sr(() => {
		if (H(ce) === _) return;
		_ = H(ce);
		let e = H(ce);
		Fi(() => i()(e));
	});
	function le(e, t, n) {
		let r = new Map(t.map((e) => [e.callIndex, e.x])), i = new Map(n.map((e) => [e.callIndex, e.x]));
		return e.flatMap((e) => {
			let t = e.details.startedBeforeModelCall, n = i.get(e.beforeModelCall);
			if (t === null || t >= e.beforeModelCall || n === void 0) return [];
			let a = r.get(t), o = r.get(t - 1);
			if (a === void 0) return [];
			let s = o === void 0 ? a : (o + a) / 2;
			return [{
				callIndex: e.beforeModelCall,
				startX: s,
				endX: n,
				label: `Compaction ran in the background from before call ${t} to before call ${e.beforeModelCall}`
			}];
		});
	}
	function ue(e, t, n) {
		let r = new Map(t.map((e) => [e.callIndex, e.x])), i = t.slice(1).map((e, n) => e.x - t[n].x), a = i.length > 0 ? i.reduce((e, t) => Math.min(e, t), 1e400) : Math.max(0, n - p.left - p.right), o = Math.max(0, n - p.left - p.right);
		return e.map((e) => {
			let t = Fu(e), n = t === null ? void 0 : r.get(t), i = r.get(e.beforeModelCall), s = r.get(e.beforeModelCall - 1), c = n === void 0 ? i !== void 0 && s !== void 0 ? (s + i) / 2 : i === void 0 ? p.left + o : i - Math.min(a / 2, 16) : n;
			return {
				callIndex: e.beforeModelCall,
				x: c,
				label: `Compaction before call ${e.beforeModelCall}`
			};
		});
	}
	function de(e, t) {
		let n = new Map(t.map((e) => [e.callIndex, e.x]));
		return e.flatMap((t, r) => {
			let i = e[r - 1], a = n.get(t.index);
			if (!i || a === void 0 || i.provider === t.provider && i.model === t.model && i.api === t.api) return [];
			let o = `${i.provider ?? "Unknown"} / ${i.model ?? "Unknown"} / ${i.api ?? "Unknown API"}`, s = `${t.provider ?? "Unknown"} / ${t.model ?? "Unknown"} / ${t.api ?? "Unknown API"}`;
			return [{
				callIndex: t.index,
				x: a,
				label: `Model / provider change (Target changes from ${o} to ${s})`
			}];
		});
	}
	function fe(e, t, n, r) {
		let i = [];
		for (let t of e) i.push({
			id: `compaction-${t.callIndex}`,
			kind: "compaction",
			callIndex: t.callIndex,
			x: t.x,
			label: t.label
		});
		for (let e of t) i.push({
			id: `target-${e.callIndex}`,
			kind: "targetChange",
			callIndex: e.callIndex,
			x: e.x,
			label: `${e.label} at call ${e.callIndex}`
		});
		if (n) for (let e of n.points) {
			let t = e.discontinuity, n = r.get(e.callIndex)?.x;
			t && n !== void 0 && i.push({
				id: `ratio-${e.callIndex}`,
				kind: "ratioChange",
				callIndex: e.callIndex,
				x: n,
				direction: t.direction,
				magnitude: t.magnitude,
				label: yp(t, e.callIndex)
			});
		}
		return i.sort((e, t) => e.x - t.x || e.id.localeCompare(t.id));
	}
	function pe(e) {
		return `${e.label} · call ${e.callIndex}`;
	}
	ar(() => {
		if (H(g) !== null && !H(ae).some((e) => e.id === H(g))) {
			let e = H(g);
			I(g, null), s.focusAfterUpdate(() => j(e), () => H(g) === null);
		}
	});
	function me(e) {
		let t = e.id;
		I(g, t, !0), s.focusAfterUpdate(() => Zo(n).getElementById(`${t}-close`), () => H(g) === t);
	}
	function he(e = !0) {
		let t = H(g);
		I(g, null), s.cancel(), e && t && s.focusAfterUpdate(() => j(t), () => H(g) === null);
	}
	function j(e) {
		return Zo(n).getElementById(e) ?? Zo(n).querySelector(".economics-track-header button");
	}
	function ge(e, t) {
		(e.key === "Enter" || e.key === " ") && (e.preventDefault(), me(t));
	}
	function _e(e) {
		let n = t.indexed.callByIndex.get(e);
		if (!n) return "";
		if (t.mode === "cache") {
			let i = H(x).get(e), a = n.costAssessment.amount === null ? "" : ` · Cost ${Yf(n.costAssessment)} USD (${qf(n.costAssessment, t.indexed.analysis.session.source)})`, o = t.pinnedCallIndex === e && t.hoveredCallIndex !== e ? " · pinned" : "";
			if (!i || i.status !== "complete" && i.status !== "zero") return `Call ${e}${o} · ${i?.note ?? "Cache data unavailable"}${a}`;
			let s = i.segments.map((e) => `${e.label} ${Q(e.value)}`).join(" · "), c = Te(i), l = n.economics.promptTokens, u = n.economics.cacheReadRatio, d = l === null || l <= 0 ? "Cache-read share unavailable: no input tokens or no recorded total" : u === null ? `cache-read share unavailable of ${Q(l)} input tokens` : `cache-read share ${Mf(u)} of ${Q(l)} input tokens`;
			return `Call ${e}${o} · ${s} · ${r() === "share" ? `${c} · ` : ""}${d}${a}`;
		}
		return n.costAssessment.amount === null ? `Call ${e} · cost unavailable` : `Call ${e} · Cost ${Yf(n.costAssessment)} USD (${qf(n.costAssessment, t.indexed.analysis.session.source)})`;
	}
	function ve(e, t, n) {
		return e.points.flatMap((e) => {
			let r = t.get(e.callIndex)?.x;
			return r === void 0 ? [] : [be(e, r, n)];
		});
	}
	function ye(e, t, n) {
		return e.points.flatMap((e) => {
			let r = t.get(e.callIndex)?.x;
			return r === void 0 ? [] : [Se(e, r, n)];
		});
	}
	function be(e, n, { cacheView: r, domainMaximum: i, baseline: a, innerHeight: o, targetChangesByCall: s }) {
		let c = a, l = (r === "share" ? e.shareSegments : e.segments).map((e) => {
			let t = r === "share" && "percentage" in e ? e.percentage : e.value, n = t / i * o, a = c - n;
			return c = a, {
				...e,
				displayValue: t,
				y: a,
				height: n
			};
		}), u = t.indexed.callByIndex.get(e.callIndex), d = e.segments.map((e) => `${e.label} ${Q(e.value)}`).join(" · "), f = Te(e), p = u?.economics.cacheReadRatio == null ? "Unknown" : Mf(u.economics.cacheReadRatio), m = e.discontinuity, h = s.get(e.callIndex)?.label, g = h ? ` · ${h}.` : "", _ = m ? ` · ${yp(m, e.callIndex)} (${bp(m)}, ${m.magnitude})` : "", v = r === "share" ? ` · ${f}` : "", y = e.status === "complete" || e.status === "zero";
		return {
			point: e,
			x: n,
			segments: l,
			labelDetail: y ? ` · ${Q(e.promptTokens ?? 0)} input tokens · ${d}${v} · cache-read share ${p}${e.note ? ` · ${e.note}` : ""}${g}${_}` : ` · ${e.note}${g}`,
			showsPin: y
		};
	}
	function xe(e, t, n) {
		let r = e.point.callIndex;
		return `Call ${r}${e.showsPin && t === r && n !== r ? " · pinned" : ""}${e.labelDetail}`;
	}
	function Se(e, n, { domainMaximum: r, baseline: i, innerHeight: a, targetChangesByCall: o }) {
		let s = (e) => e === null ? i : i - e / r * a, c = s(e.total), l = e.high === null ? null : s(e.high), u = o.get(e.callIndex)?.label, d = u ? ` · ${u}.` : "", f = t.indexed.callByIndex.get(e.callIndex)?.costAssessment, p = e.kind === "recorded" ? ` · cost components ${e.componentStatus}` : "";
		return {
			point: e,
			x: n,
			y: c,
			yHigh: l,
			ariaLabel: (e.status === "known" || e.status === "zero") && f ? `Call ${e.callIndex} · Cost ${Yf(f)} USD (${qf(f, t.indexed.analysis.session.source)})${p}${d}` : e.status === "partial" ? `Call ${e.callIndex} · cost unavailable · some recorded cost components are present` : `Call ${e.callIndex} · cost unavailable`
		};
	}
	function Ce(e) {
		return r() === "share" ? `${e.toFixed(0)}%` : Y_(e);
	}
	function we(e) {
		return tc(e);
	}
	function Te(e) {
		return e.shareStatus === "complete" ? e.shareSegments.map((e) => `${e.label} ${Mf(e.percentage / 100)}`).join(" · ") : e.shareStatus === "zeroPrompt" ? "share undefined: zero prompt tokens" : "share unavailable: incomplete or unsupported usage";
	}
	function Ee(e) {
		Zo(n).getElementById(`economics-call-${e}`)?.focus();
	}
	function De(e, n) {
		if (e.key === "Enter" || e.key === " ") {
			e.preventDefault(), t.onPinCall(n);
			return;
		}
		let r = t.indexed.analysis.modelCalls, i = r.findIndex((e) => e.index === n), a = i;
		if (e.key === "ArrowLeft") a = Math.max(0, i - 1);
		else if (e.key === "ArrowRight") a = Math.min(r.length - 1, i + 1);
		else if (e.key === "Home") a = 0;
		else if (e.key === "End") a = r.length - 1;
		else return;
		e.preventDefault();
		let o = r[a];
		o && (I(Oe, o.index), t.onHoverCall(o.index), Ee(o.index));
	}
	let Oe = /* @__PURE__ */ P(() => t.pinnedCallIndex ?? t.indexed.analysis.modelCalls[0]?.index ?? null);
	var ke = { closeEventBreakdown: he }, Ae = k1(), je = L(Ae);
	let Me, Ne;
	J(je, 21, () => H(ne), Na, (e, n) => {
		var r = p1();
		let i;
		var a = z(r, !0);
		V((e) => {
			i = $a(r, "", i, { top: `${H(n).y}px` }), K(a, e);
		}, [() => t.mode === "cache" ? Ce(H(n).value) : we(H(n).value)]), G(e, r);
	}), M(je);
	var Pe = B(je, 2), Fe = B(L(Pe)), Ie = B(Fe), Le = B(Ie);
	J(Le, 17, () => H(ne), Na, (e, n) => {
		var r = m1();
		V(() => {
			Y(r, "x1", p.left), Y(r, "x2", t.width - p.right), Y(r, "y1", H(n).y), Y(r, "y2", H(n).y);
		}), G(e, r);
	});
	var N = B(Le), Re = z(N), ze = B(N), Be = L(ze), Ve = B(Be);
	J(Ve, 17, () => H(T), (e) => e.callIndex, (e, t) => {
		var n = h1(), r = z(L(n), !0);
		M(n), V(() => {
			Y(n, "x1", H(t).startX), Y(n, "x2", H(t).endX), Y(n, "y1", H(f)), Y(n, "y2", H(f)), K(r, H(t).label);
		}), G(e, n);
	}), J(B(Ve), 17, () => H(ae), (e) => e.id, (e, t) => {
		let n = /* @__PURE__ */ P(() => H(t).events[0]);
		var r = _1();
		let i;
		var a = L(r), o = z(a), s = B(a), c = B(s), l = (e) => {
			{
				let r = /* @__PURE__ */ P(() => H(t).x - 11), i = /* @__PURE__ */ P(() => H(f) - 11), a = /* @__PURE__ */ P(() => H(n).kind === "compaction" ? "Compaction" : H(n).kind === "targetChange" ? "Model / provider change" : `Cache-share ${H(n).direction === "drop" ? "drop" : "rise"}`);
				a1(e, {
					svg: !0,
					get kind() {
						return H(n).kind;
					},
					get direction() {
						return H(n).direction;
					},
					size: 22,
					get x() {
						return H(r);
					},
					get y() {
						return H(i);
					},
					get label() {
						return H(a);
					}
				});
			}
		}, p = (e) => {
			var n = g1(), r = R(n);
			Y(r, "height", 22);
			var i = B(r), a = z(i, !0);
			V(() => {
				Y(r, "x", H(t).x - H(t).badgeWidth / 2), Y(r, "y", H(f) - 11), Y(r, "width", H(t).badgeWidth), Y(i, "x", H(t).x), Y(i, "y", H(f) + 4), K(a, H(t).badgeLabel);
			}), G(e, n);
		};
		q(c, (e) => {
			H(t).events.length === 1 ? e(l) : e(p, -1);
		}), M(r), V((e, a) => {
			Y(r, "id", H(t).id), i = Za(r, 0, `track-event-trigger ${H(t).events.length === 1 ? "track-event-singleton" : "track-event-cluster"} track-${H(n)?.kind ?? "cluster"} ${H(n)?.kind === "compaction" ? "track-compaction-marker" : H(n)?.kind === "targetChange" ? "track-target-change" : H(n)?.kind === "ratioChange" ? "track-ratioChange ratio-change-marker" : ""}`, "svelte-18b1ucv", i, {
				rise: H(n)?.direction === "rise",
				large: H(n)?.magnitude === "large"
			}), Y(r, "aria-label", e), K(o, `${H(t).compositionLabel ?? ""} at calls ${H(t).callRanges ?? ""} ·
            ${a ?? ""}`), Y(s, "x", H(t).x - H(t).hitWidth / 2), Y(s, "y", H(u) + 6), Y(s, "width", H(t).hitWidth), Y(s, "height", H(d) - 12);
		}, [() => H(t).events.length === 1 ? `${pe(H(n))}; activate for details` : `${H(t).compositionLabel} at calls ${H(t).callRanges}; activate for breakdown`, () => H(t).events.map((e) => pe(e)).join("; ")]), U("click", r, (e) => {
			e.stopPropagation(), me(H(t));
		}), U("keydown", r, (e) => ge(e, H(t))), G(e, r);
	}), M(ze);
	var He = B(ze), Ue = (e) => {
		var n = pa();
		J(R(n), 17, () => H(A), (e) => e.point.callIndex, (e, n) => {
			var r = w1();
			let i;
			var a = L(r), o = z(a, !0), s = B(a), c = (e) => {
				var t = pa();
				J(R(t), 19, () => H(n).segments, (e, t) => `${e.kind}-${t}`, (e, t) => {
					var r = pa(), i = R(r), a = (e) => {
						var r = v1();
						V(() => {
							Za(r, 0, `cache-segment ${H(t).kind}`, "svelte-18b1ucv"), Y(r, "x", H(n).x - H(O) / 2), Y(r, "y", H(t).y), Y(r, "width", H(O)), Y(r, "height", H(t).height);
						}), G(e, r);
					};
					q(i, (e) => {
						H(t).height > 0 && e(a);
					}), G(e, r);
				}), G(e, t);
			}, l = (e) => {
				var t = y1();
				V(() => {
					Y(t, "cx", H(n).x), Y(t, "cy", H(m) - 2);
				}), G(e, t);
			}, u = (e) => {
				var t = b1();
				V(() => {
					Y(t, "x", H(n).x - 4), Y(t, "y", H(m) - 7);
				}), G(e, t);
			}, d = (e) => {
				var t = x1();
				V(() => Y(t, "d", `M ${H(n).x} ${H(m) - 8} l 5 5 l -5 5 l -5 -5 Z`)), G(e, t);
			};
			q(s, (e) => {
				H(n).point.status === "complete" ? e(c) : H(n).point.status === "zero" ? e(l, 1) : H(n).point.status === "missing" ? e(u, 2) : e(d, -1);
			});
			var f = B(s), h = (e) => {
				var t = S1();
				V(() => {
					Y(t, "x1", H(n).x), Y(t, "x2", H(n).x), Y(t, "y1", p.top), Y(t, "y2", H(m));
				}), G(e, t);
			};
			q(f, (e) => {
				t.pinnedCallIndex === H(n).point.callIndex && e(h);
			});
			var g = B(f), _ = (e) => {
				var t = C1();
				V(() => {
					Y(t, "x1", H(n).x), Y(t, "x2", H(n).x), Y(t, "y1", p.top), Y(t, "y2", H(m));
				}), G(e, t);
			};
			q(g, (e) => {
				t.hoveredCallIndex === H(n).point.callIndex && e(_);
			}), M(r), V((e, a) => {
				Y(r, "id", `economics-call-${H(n).point.callIndex}`), i = Za(r, 0, "economics-mark cache-mark svelte-18b1ucv", null, i, {
					partial: H(n).point.status === "partial",
					missing: H(n).point.status === "missing",
					unsupported: H(n).point.status === "unsupported",
					zero: H(n).point.status === "zero",
					pinned: t.pinnedCallIndex === H(n).point.callIndex,
					hovered: t.hoveredCallIndex === H(n).point.callIndex
				}), Y(r, "tabindex", H(Oe) === H(n).point.callIndex ? 0 : -1), Y(r, "aria-label", e), Y(r, "aria-current", t.pinnedCallIndex === H(n).point.callIndex ? "true" : void 0), K(o, a);
			}, [() => xe(H(n), t.pinnedCallIndex, t.hoveredCallIndex), () => xe(H(n), t.pinnedCallIndex, t.hoveredCallIndex)]), $i("pointerenter", r, () => t.onHoverCall(H(n).point.callIndex)), $i("pointerleave", r, () => t.onHoverCall(null)), $i("focus", r, () => t.onHoverCall(H(n).point.callIndex)), U("keydown", r, (e) => De(e, H(n).point.callIndex)), U("click", r, (e) => t.onMarkClick(e, H(n).point.callIndex)), G(e, r);
		}), G(e, n);
	}, We = (e) => {
		var n = pa();
		J(R(n), 17, () => H(re), (e) => e.point.callIndex, (e, n) => {
			var r = O1();
			let i;
			var a = L(r), o = z(a, !0), s = B(a), c = (e) => {
				var t = T1();
				V(() => {
					Y(t, "x1", H(n).x), Y(t, "x2", H(n).x), Y(t, "y1", H(n).y), Y(t, "y2", H(n).yHigh);
				}), G(e, t);
			};
			q(s, (e) => {
				H(n).point.status === "known" && H(n).yHigh !== null && e(c);
			});
			var l = B(s), u = (e) => {
				var t = E1(), r = R(t);
				let i;
				var a = B(r);
				let o;
				V(() => {
					i = Za(r, 0, "cost-stem svelte-18b1ucv", null, i, { partial: H(n).point.componentStatus === "partial" }), Y(r, "x1", H(n).x), Y(r, "x2", H(n).x), Y(r, "y1", H(m)), Y(r, "y2", H(n).y), o = Za(a, 0, "cost-dot svelte-18b1ucv", null, o, { partial: H(n).point.componentStatus === "partial" }), Y(a, "cx", H(n).x), Y(a, "cy", H(n).y);
				}), G(e, t);
			}, d = (e) => {
				var t = D1();
				let r;
				V(() => {
					r = Za(t, 0, "cost-zero svelte-18b1ucv", null, r, { partial: H(n).point.componentStatus === "partial" }), Y(t, "cx", H(n).x), Y(t, "cy", H(m) - 2);
				}), G(e, t);
			}, f = (e) => {
				var t = x1();
				V(() => Y(t, "d", `M ${H(n).x} ${H(m) - 8} l 5 5 l -5 5 l -5 -5 Z`)), G(e, t);
			}, h = (e) => {
				var t = b1();
				V(() => {
					Y(t, "x", H(n).x - 4), Y(t, "y", H(m) - 7);
				}), G(e, t);
			};
			q(l, (e) => {
				H(n).point.status === "known" ? e(u) : H(n).point.status === "zero" ? e(d, 1) : H(n).point.status === "partial" ? e(f, 2) : e(h, -1);
			});
			var g = B(l), _ = (e) => {
				var t = S1();
				V(() => {
					Y(t, "x1", H(n).x), Y(t, "x2", H(n).x), Y(t, "y1", p.top), Y(t, "y2", H(m));
				}), G(e, t);
			};
			q(g, (e) => {
				t.pinnedCallIndex === H(n).point.callIndex && e(_);
			});
			var v = B(g), y = (e) => {
				var t = C1();
				V(() => {
					Y(t, "x1", H(n).x), Y(t, "x2", H(n).x), Y(t, "y1", p.top), Y(t, "y2", H(m));
				}), G(e, t);
			};
			q(v, (e) => {
				t.hoveredCallIndex === H(n).point.callIndex && e(y);
			}), M(r), V(() => {
				Y(r, "id", `economics-call-${H(n).point.callIndex}`), i = Za(r, 0, "economics-mark cost-mark svelte-18b1ucv", null, i, {
					partial: H(n).point.status === "partial" || H(n).point.componentStatus === "partial",
					missing: H(n).point.status === "missing",
					zero: H(n).point.status === "zero",
					"api-equivalent": H(n).point.kind === "apiEquivalent",
					pinned: t.pinnedCallIndex === H(n).point.callIndex,
					hovered: t.hoveredCallIndex === H(n).point.callIndex
				}), Y(r, "tabindex", H(Oe) === H(n).point.callIndex ? 0 : -1), Y(r, "aria-label", H(n).ariaLabel), Y(r, "aria-current", t.pinnedCallIndex === H(n).point.callIndex ? "true" : void 0), K(o, H(n).ariaLabel);
			}), $i("pointerenter", r, () => t.onHoverCall(H(n).point.callIndex)), $i("focus", r, () => t.onHoverCall(H(n).point.callIndex)), U("keydown", r, (e) => De(e, H(n).point.callIndex)), U("click", r, (e) => t.onMarkClick(e, H(n).point.callIndex)), G(e, r);
		}), G(e, n);
	};
	return q(He, (e) => {
		t.mode === "cache" ? e(Ue) : e(We, -1);
	}), M(Pe), M(Ae), Ao(Ae, (e) => n = e, () => n), V((e, n) => {
		$a(Ae, `width:${t.width}px`), Me = Za(je, 1, "track-y-axis svelte-18b1ucv", null, Me, { scrolled: o() }), Ne = $a(je, "", Ne, {
			width: `${p.left}px`,
			height: `${H(c)}px`,
			"margin-bottom": `${-H(c)}px`
		}), Y(Pe, "viewBox", `0 0 ${t.width} ${H(c)}`), Y(Pe, "width", t.width), Y(Pe, "height", H(c)), Y(Pe, "aria-label", t.mode === "cache" ? "Cache usage track. One keyboard stop; use left and right arrows to inspect calls." : "Cost track. One keyboard stop; use left and right arrows to inspect calls."), Y(Fe, "width", t.width), Y(Fe, "height", H(c)), Y(Ie, "x", p.left), Y(Ie, "y", p.top), Y(Ie, "width", e), Y(Ie, "height", H(h)), Y(Re, "x", p.left + 4), Y(Re, "y", H(l) + 12), Y(Be, "x", p.left), Y(Be, "y", H(u)), Y(Be, "width", n), Y(Be, "height", H(d));
	}, [() => Math.max(0, t.width - p.left - p.right), () => Math.max(0, t.width - p.left - p.right)]), $i("pointerleave", Ae, () => t.onHoverCall(null)), G(e, Ae), Ze(ke);
}
ea(["click", "keydown"]);
// src/lib/context-river/EconomicsBreakdown.svelte
var M1 = /* @__PURE__ */ W("<button type=\"button\" class=\"svelte-51gj1f\">Compaction details</button>"), N1 = /* @__PURE__ */ W("<li class=\"svelte-51gj1f\"><span class=\"event-list-label svelte-51gj1f\"><!> <span> </span></span> <span class=\"event-actions svelte-51gj1f\"><!> <button type=\"button\" class=\"svelte-51gj1f\"> </button></span></li>"), P1 = /* @__PURE__ */ W("<div class=\"event-breakdown svelte-51gj1f\" role=\"dialog\" tabindex=\"-1\" aria-label=\"Cache &amp; cost event breakdown\"><div class=\"event-breakdown-header svelte-51gj1f\"><strong> </strong> <button type=\"button\" aria-label=\"Close event breakdown\" class=\"svelte-51gj1f\">×</button></div> <button type=\"button\" class=\"zoom-events-button\">Zoom to these calls</button> <ul class=\"svelte-51gj1f\"></ul></div>"), F1 = {
	hash: "svelte-51gj1f",
	code: ".event-breakdown.svelte-51gj1f {position:fixed;z-index:6;width:min(300px, calc(100vw - 16px));max-height:min(220px, calc(100vh - 16px));overflow:auto;padding:8px;color:var(--text);background:var(--surface);border:1px solid var(--control-border);border-radius:var(--control-radius);box-shadow:0 8px 24px var(--shadow);}.event-breakdown-header.svelte-51gj1f,\n  li.svelte-51gj1f {display:flex;align-items:start;justify-content:space-between;gap:8px;}.event-breakdown-header.svelte-51gj1f {color:var(--text-strong);font-size:var(--text-sm);}.event-breakdown-header.svelte-51gj1f button:where(.svelte-51gj1f) {padding:1px 6px;font-size:var(--text-lg);line-height:1.1;}ul.svelte-51gj1f {display:grid;gap:7px;margin:7px 0 0;padding:0;list-style:none;font-size:var(--text-xs);}li.svelte-51gj1f > span:where(.svelte-51gj1f) {min-width:0;overflow-wrap:anywhere;}.event-list-label.svelte-51gj1f {display:grid;grid-template-columns:auto minmax(0, 1fr);align-items:center;gap:4px;}li.svelte-51gj1f button:where(.svelte-51gj1f) {max-width:100%;padding:3px 6px;font-size:10px;overflow-wrap:anywhere;}\n  @container river-chart (max-width: 570px) {.event-breakdown.svelte-51gj1f {position:static;width:100%;max-height:180px;margin:8px 0 0;}\n  }.event-actions.svelte-51gj1f {display:flex;flex:0 0 auto;max-width:50%;flex-wrap:wrap;justify-content:flex-end;gap:4px;}"
};
function I1(e, t) {
	Xe(t, !0), Ja(e, F1);
	let n = X(t, "element", 15, null), r = X(t, "positionStyle", 3, ""), i = X(t, "onInspectCompaction", 3, () => {});
	function a(e) {
		e.key === "Escape" && (e.preventDefault(), e.stopPropagation(), t.onClose());
	}
	var o = P1(), s = L(o), c = L(s), l = z(c), u = B(c, 2);
	M(s);
	var d = B(s, 2), f = B(d, 2);
	J(f, 21, () => t.breakdown.events, (e) => e.id, (e, n) => {
		var r = N1(), a = L(r), o = L(a);
		a1(o, {
			get kind() {
				return H(n).kind;
			},
			get direction() {
				return H(n).direction;
			},
			size: 18
		});
		var s = z(B(o, 2));
		M(a);
		var c = B(a, 2), l = L(c), u = (e) => {
			var t = M1();
			U("click", t, () => i()(H(n).callIndex)), G(e, t);
		};
		q(l, (e) => {
			H(n).kind === "compaction" && e(u);
		});
		var d = B(l, 2), f = z(d);
		M(c), M(r), V(() => {
			K(s, `${H(n).label ?? ""} · call ${H(n).callIndex ?? ""}`), K(f, `Inspect call ${H(n).callIndex ?? ""}`);
		}), U("click", d, () => t.onInspect(H(n).callIndex)), G(e, r);
	}), M(f), M(o), Ao(o, (e) => n(e), () => n()), V((e) => {
		$a(o, r()), K(l, `${t.breakdown.events.length ?? ""}
      ${t.breakdown.events.length === 1 ? "event" : "events"} · calls ${e ?? ""}`), Y(u, "id", `${t.breakdown.id}-close`), d.disabled = !t.canZoomIn || t.breakdown.callIndices.length === 0;
	}, [() => t.breakdown.callIndices.join(", ")]), U("keydown", o, a), U("click", u, function(...e) {
		t.onClose?.apply(this, e);
	}), U("click", d, function(...e) {
		t.onZoom?.apply(this, e);
	}), G(e, o), Ze();
}
ea(["keydown", "click"]);
// src/lib/context-river/GroupBreakdown.svelte
var L1 = /* @__PURE__ */ W("<li> </li>"), R1 = /* @__PURE__ */ W("<p class=\"svelte-17hzezc\">Showing the first 12 members.</p>"), z1 = /* @__PURE__ */ W("<div class=\"group-breakdown svelte-17hzezc\" role=\"dialog\" tabindex=\"-1\"><div class=\"event-breakdown-header svelte-17hzezc\"><strong> </strong> <button id=\"group-breakdown-close\" type=\"button\" aria-label=\"Close item type breakdown\" class=\"svelte-17hzezc\">×</button></div> <p class=\"svelte-17hzezc\"> </p> <ul class=\"svelte-17hzezc\"></ul> <!> <button type=\"button\">Show items here</button></div>"), B1 = {
	hash: "svelte-17hzezc",
	code: ".group-breakdown.svelte-17hzezc {position:fixed;box-sizing:border-box;z-index:6;width:min(340px, calc(100vw - 16px));max-height:min(220px, calc(100vh - 16px));overflow:auto;padding:9px;color:var(--text);background:var(--surface);border:1px solid var(--control-border);border-radius:var(--control-radius);box-shadow:0 8px 24px var(--shadow);}.event-breakdown-header.svelte-17hzezc {display:flex;align-items:start;justify-content:space-between;gap:8px;color:var(--text-strong);font-size:var(--text-sm);}.event-breakdown-header.svelte-17hzezc button:where(.svelte-17hzezc) {padding:1px 6px;font-size:var(--text-lg);line-height:1.1;}p.svelte-17hzezc {margin:7px 0;color:var(--text);font-size:var(--text-xs);}ul.svelte-17hzezc {max-height:150px;overflow:auto;margin:7px 0;padding-left:18px;color:var(--text);font-size:var(--text-xs);}"
};
function V1(e, t) {
	Xe(t, !0), Ja(e, B1);
	let n, r = /* @__PURE__ */ F(340), i = /* @__PURE__ */ F(220), a = /* @__PURE__ */ F(1280), o = /* @__PURE__ */ F(800), s = /* @__PURE__ */ P(() => Math.max(8, Math.min(t.anchor.x + 8, H(a) - H(r) - 8))), c = /* @__PURE__ */ P(() => Math.max(8, Math.min(t.anchor.y + 8, H(o) - H(i) - 8)));
	Uo(() => {
		let e = () => {
			I(a, window.innerWidth, !0), I(o, window.innerHeight, !0);
			let e = n.getBoundingClientRect();
			I(r, e.width, !0), I(i, e.height, !0);
		}, s = n.closest(".chart-frame")?.querySelector("[data-testid=\"river-host\"]"), c = {
			x: window.scrollX,
			y: window.scrollY,
			left: s?.scrollLeft,
			top: s?.scrollTop
		}, l = (e) => {
			e.target instanceof Node && n.contains(e.target) || (window.scrollX !== c.x || window.scrollY !== c.y || s?.scrollLeft !== c.left || s?.scrollTop !== c.top) && t.onClose();
		}, u = new ResizeObserver(e);
		return u.observe(n), e(), window.addEventListener("resize", e), window.addEventListener("scroll", l, !0), () => {
			u.disconnect(), window.removeEventListener("resize", e), window.removeEventListener("scroll", l, !0);
		};
	});
	function l(e) {
		e.key === "Escape" && (e.preventDefault(), e.stopPropagation(), t.onClose());
	}
	var u = z1();
	let d;
	var f = L(u), p = L(f), m = z(p), h = B(p, 2);
	M(f);
	var g = B(f, 2), _ = z(g), v = B(g, 2);
	J(v, 21, () => t.memberLabels, Na, (e, t, n, r) => {
		var i = L1(), a = z(i, !0);
		V(() => K(a, H(t))), G(e, i);
	}), M(v);
	var y = B(v, 2), b = (e) => {
		G(e, R1());
	};
	q(y, (e) => {
		t.memberCount > 12 && e(b);
	});
	var x = B(y, 2);
	M(u), Ao(u, (e) => n = e, () => n), V(() => {
		Y(u, "aria-label", `Item type ${t.label} breakdown`), d = $a(u, "", d, {
			left: `${H(s)}px`,
			top: `${H(c)}px`
		}), K(m, `Item type: ${t.label ?? ""}`), K(_, `${t.memberCount ?? ""}
    ${t.memberCount === 1 ? "member" : "members"}${t.callIndex === null ? "" : ` at call ${t.callIndex}`}.`);
	}), U("keydown", u, l), U("click", h, function(...e) {
		t.onClose?.apply(this, e);
	}), U("click", x, function(...e) {
		t.onShowItems?.apply(this, e);
	}), G(e, u), Ze();
}
ea(["keydown", "click"]);
// src/lib/context-river/overlay-position.ts
function H1(e) {
	return e.querySelector(".economics-track-svg");
}
function U1(e, t) {
	let n = H1(e);
	if (!n) return null;
	let r = n.getBoundingClientRect(), i = Number(n.getAttribute("width")) || n.viewBox.baseVal.width, a = i > 0 ? r.width / i : 1, o = n.viewBox.baseVal.height > 0 ? r.height / n.viewBox.baseVal.height : 1;
	return {
		x: r.left + t.anchorX * a,
		y: r.top + t.anchorY * o
	};
}
function W1(e, t) {
	let n = U1(e, t);
	if (!n) return !1;
	let r = e.getBoundingClientRect(), i = e.parentElement?.getBoundingClientRect(), a = Math.max(0, r.left, i?.left ?? -1e400), o = Math.min(window.innerWidth, r.right, i?.right ?? 1e400), s = Math.max(0, r.top, i?.top ?? -1e400), c = Math.min(window.innerHeight, r.bottom, i?.bottom ?? 1e400);
	return o >= a && c >= s && n.x >= a && n.x <= o && n.y >= s && n.y <= c;
}
function G1(e, t, n) {
	if (!n || !t || getComputedStyle(t).position !== "fixed") return "";
	let r = U1(e, n), i = H1(e);
	if (!r || !i) return "";
	let a = i.getBoundingClientRect(), o = t.getBoundingClientRect(), s = e.getBoundingClientRect(), c = Math.min(300, Math.max(120, o.width || 300)), l = o.height || 160, u = Math.max(8, s.left + 8), d = Math.max(u, Math.min(window.innerWidth - c - 8, s.right - c - 8)), f = Math.max(u, Math.min(d, r.x - c / 2)), p = i.viewBox.baseVal.height > 0 ? a.height / i.viewBox.baseVal.height : 1, m = a.top + n.laneTop * p, h = a.top + (n.laneTop + n.laneHeight) * p + 8, g = m - l - 8;
	return `left:${f}px;top:${h + l <= window.innerHeight - 8 ? h : g >= 8 ? g : Math.max(8, Math.min(window.innerHeight - l - 8, h))}px`;
}
// src/lib/context-river/EconomicsControls.svelte
var K1 = /* @__PURE__ */ W("<div class=\"toggle-group cache-view-toggle\" role=\"group\" aria-label=\"Cache view\"><span class=\"toggle-label\">Cache view</span> <button type=\"button\">Tokens</button> <button type=\"button\">Share (%)</button><!></div>"), q1 = /* @__PURE__ */ W("<div class=\"economics-track-controls svelte-1x8cxwu\"><div class=\"toggle-group\" role=\"group\" aria-label=\"Cache &amp; cost track\"><button type=\"button\">Cache</button> <button type=\"button\">Cost</button></div> <!> <span class=\"track-title svelte-1x8cxwu\"> </span></div>"), J1 = /* @__PURE__ */ W("<span class=\"svelte-1x8cxwu\"><i></i> </span>"), Y1 = /* @__PURE__ */ W("<span class=\"legend-muted svelte-1x8cxwu\">No supported numeric cache categories</span>"), X1 = /* @__PURE__ */ W("<span class=\"inline-availability svelte-1x8cxwu\"> </span>"), Z1 = /* @__PURE__ */ W("<div class=\"track-legend-group svelte-1x8cxwu\" aria-label=\"Token categories\"><span class=\"legend-group-title svelte-1x8cxwu\">Token categories</span> <div class=\"track-legend svelte-1x8cxwu\"></div></div> <!>", 1), Q1 = /* @__PURE__ */ W("<span class=\"svelte-1x8cxwu\"><i class=\"swatch api-equivalent svelte-1x8cxwu\"></i>Subscription · USD</span>"), $1 = /* @__PURE__ */ W("<div class=\"track-legend-group svelte-1x8cxwu\" aria-label=\"Cost values\"><span class=\"legend-group-title svelte-1x8cxwu\">Cost values</span> <div class=\"track-legend svelte-1x8cxwu\"><span class=\"svelte-1x8cxwu\"><i class=\"swatch cost svelte-1x8cxwu\"></i>Billed · USD</span> <!></div></div>"), e0 = /* @__PURE__ */ W("<span class=\"svelte-1x8cxwu\"><!>Share rise/drop</span>"), t0 = /* @__PURE__ */ W("<p class=\"availability-summary svelte-1x8cxwu\"> </p>"), n0 = /* @__PURE__ */ W("<div class=\"track-legend-groups essential-legend svelte-1x8cxwu\"><!></div> <details class=\"economics-legend svelte-1x8cxwu\"><summary class=\"disclosure svelte-1x8cxwu\">Key</summary> <div class=\"track-legend-group svelte-1x8cxwu\" aria-label=\"Events\"><span class=\"legend-group-title svelte-1x8cxwu\">Events</span> <div class=\"track-legend svelte-1x8cxwu\"><!> <span class=\"svelte-1x8cxwu\"><!>Compaction</span> <span class=\"svelte-1x8cxwu\"><!>Model / provider change</span></div></div> <div class=\"track-legend-group svelte-1x8cxwu\" aria-label=\"Data quality\"><span class=\"legend-group-title svelte-1x8cxwu\">Data quality</span> <div class=\"track-legend svelte-1x8cxwu\"><span class=\"svelte-1x8cxwu\"><i class=\"swatch uncertain svelte-1x8cxwu\"></i>Partial / unsupported</span> <span class=\"svelte-1x8cxwu\"><i class=\"swatch missing svelte-1x8cxwu\"></i>Missing</span> <span class=\"svelte-1x8cxwu\"><i class=\"swatch zero svelte-1x8cxwu\"></i>Measured zero</span></div></div> <!></details>", 1), r0 = /* @__PURE__ */ W("<div class=\"economics-track-header svelte-1x8cxwu\" role=\"group\" aria-label=\"Cache &amp; cost controls and legend\"><button class=\"economics-disclosure disclosure svelte-1x8cxwu\" type=\"button\" aria-controls=\"economics-expanded\"><span>Cache &amp; cost</span></button> <div id=\"economics-expanded\"><!> <!></div></div>"), i0 = {
	hash: "svelte-1x8cxwu",
	code: ".economics-disclosure.svelte-1x8cxwu {justify-self:start;display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:4px 0;border:0;border-radius:0;background:transparent;color:var(--secondary);font:inherit;font-size:var(--text-md);}.economics-disclosure.svelte-1x8cxwu:hover {background:transparent;color:var(--text);}.economics-track-header.svelte-1x8cxwu {position:sticky;left:0;z-index:3;display:grid;width:100%;gap:6px;margin:0 0 8px;padding:8px 0;border:0;border-top:1px solid var(--separator);border-radius:0;background:var(--surface);}.economics-track-controls.svelte-1x8cxwu {display:flex;flex-wrap:wrap;align-items:center;gap:7px 14px;color:var(--text);font-size:var(--text-sm);}.economics-legend.svelte-1x8cxwu {min-width:0;color:var(--text);font-size:var(--text-xs);}.economics-legend[open].svelte-1x8cxwu {padding-top:2px;}.economics-legend.svelte-1x8cxwu summary:where(.svelte-1x8cxwu) {width:fit-content;color:var(--secondary);cursor:pointer;}.track-legend-groups.svelte-1x8cxwu {display:flex;flex-wrap:wrap;align-items:start;gap:8px 18px;padding-top:6px;color:var(--text);font-size:var(--text-sm);}.essential-legend.svelte-1x8cxwu {padding:2px 0 0;}.legend-muted.svelte-1x8cxwu,\n  .availability-summary.svelte-1x8cxwu {color:var(--secondary);}.inline-availability.svelte-1x8cxwu {align-self:center;max-width:38rem;color:var(--warning);line-height:1.35;}.availability-summary.svelte-1x8cxwu {margin:6px 0;line-height:1.4;}.track-title.svelte-1x8cxwu {min-width:0;color:var(--text);font-weight:650;overflow-wrap:anywhere;}.track-legend-group.svelte-1x8cxwu {display:flex;flex-wrap:wrap;align-items:center;gap:5px 12px;min-width:0;}.legend-group-title.svelte-1x8cxwu {color:var(--text-strong);font-weight:650;}.track-legend.svelte-1x8cxwu {display:flex;flex-wrap:wrap;gap:5px 12px;align-items:center;}.track-legend.svelte-1x8cxwu span:where(.svelte-1x8cxwu) {display:inline-flex;align-items:center;gap:4px;max-width:100%;overflow-wrap:anywhere;}.swatch.svelte-1x8cxwu {display:inline-block;width:10px;height:10px;border:1px solid var(--text);border-radius:var(--radius-small);flex:0 0 auto;}.swatch.read.svelte-1x8cxwu,\n  .swatch.cacheRead.svelte-1x8cxwu {background:var(--cache-read);}.swatch.write.svelte-1x8cxwu,\n  .swatch.cacheWrite.svelte-1x8cxwu {background:repeating-linear-gradient(\n      135deg,\n      var(--cache-write) 0 3px,\n      var(--cache-write-mark) 3px 4px\n    );}.swatch.fresh.svelte-1x8cxwu {background:radial-gradient(circle, var(--cache-fresh-mark) 1px, var(--cache-fresh) 1.5px);}.swatch.nonread.svelte-1x8cxwu,\n  .swatch.nonRead.svelte-1x8cxwu {background:repeating-linear-gradient(\n      135deg,\n      var(--cache-nonread) 0 3px,\n      var(--cache-nonread-mark) 3px 4px\n    );}.swatch.uncached.svelte-1x8cxwu {background:radial-gradient(circle, var(--cache-fresh-mark) 1px, var(--cache-fresh) 1.5px);}.swatch.uncertain.svelte-1x8cxwu {background:transparent;border-color:var(--warning);transform:rotate(45deg) scale(0.78);}.swatch.change-rise.svelte-1x8cxwu,\n  .swatch.change-drop.svelte-1x8cxwu {display:inline-flex;align-items:center;justify-content:center;width:14px;border:0;color:var(--event-warning-text);background:var(--event-warning);font-size:10px;font-style:normal;font-weight:800;line-height:1;}.swatch.change-drop.svelte-1x8cxwu {margin-left:-4px;}.swatch.compaction.svelte-1x8cxwu,\n  .swatch.target.svelte-1x8cxwu {display:inline-flex;width:16px;justify-content:center;border-color:var(--accent);background:var(--action);color:var(--active-text);font-size:7px;font-style:normal;font-weight:750;}.swatch.target.svelte-1x8cxwu {border-radius:0;transform:rotate(45deg) scale(0.8);}.swatch.missing.svelte-1x8cxwu {background:transparent;border-style:dashed;}.swatch.zero.svelte-1x8cxwu {border-radius:50%;background:transparent;}.swatch.cost.svelte-1x8cxwu {border-radius:50%;background:var(--cost);}.swatch.api-equivalent.svelte-1x8cxwu {border-radius:50%;background:transparent;border-color:var(--api-cost);}\n  @container river-chart (max-width: 570px) {.economics-track-controls.svelte-1x8cxwu {align-items:start;}.track-legend.svelte-1x8cxwu {gap:5px 9px;}\n  }"
};
function a0(e, t) {
	Xe(t, !0), Ja(e, i0);
	let n = X(t, "hasApiEquivalentCost", 3, !1), r = X(t, "headerElement", 15), i = X(t, "triggerElement", 15);
	var a = r0(), o = L(a);
	Ao(o, (e) => i(e), () => i());
	var s = B(o, 2), c = L(s), l = (e) => {
		var n = q1(), r = L(n), i = L(r), a = B(i, 2);
		M(r);
		var o = B(r, 2), s = (e) => {
			var n = K1(), r = B(L(n), 2), i = B(r, 2);
			Os(B(i), {
				id: "cache-share-note",
				label: "About Share (%)",
				children: (e, t) => {
					be(), G(e, fa("Shows cache reads, cache writes and fresh input as shares of each call's input tokens.\n              Calls with missing, partial or zero input are marked, not drawn as zero."));
				},
				$$slots: { default: !0 }
			}), M(n), V(() => {
				Y(r, "aria-pressed", t.cacheView === "tokens"), Y(i, "aria-pressed", t.cacheView === "share");
			}), U("click", r, () => t.onCacheViewChange("tokens")), U("click", i, () => t.onCacheViewChange("share")), G(e, n);
		};
		q(o, (e) => {
			t.mode === "cache" && e(s);
		});
		var c = z(B(o, 2), !0);
		M(n), V(() => {
			Y(i, "aria-pressed", t.mode === "cache"), Y(a, "aria-pressed", t.mode === "cost"), K(c, t.mode === "cache" ? t.cacheView === "share" ? "Cache share per call · share of each call's input · fixed 0–100% axis" : "Prompt tokens per call · session-wide scale" : "Cost per call · USD · session-wide scale");
		}), U("click", i, () => t.onModeChange("cache")), U("click", a, () => t.onModeChange("cost")), G(e, n);
	};
	q(c, (e) => {
		t.mode !== "off" && e(l);
	});
	var u = B(c, 2), d = (e) => {
		var r = n0(), i = R(r), a = L(i), o = (e) => {
			var n = Z1(), r = R(n), i = B(L(r), 2);
			J(i, 21, () => t.cachePresentation.categories, (e) => e.kind, (e, t) => {
				var n = J1(), r = L(n), i = B(r);
				M(n), V(() => {
					Za(r, 1, `swatch ${H(t).kind}`, "svelte-1x8cxwu"), K(i, `${H(t).label ?? ""}${H(t).availability === "measuredZero" ? " · 0 in this session" : ""}`);
				}), G(e, n);
			}, (e) => {
				G(e, Y1());
			}), M(i), M(r), J(B(r, 2), 17, () => t.cachePresentation.notes, Na, (e, t) => {
				var n = X1(), r = z(n, !0);
				V(() => K(r, H(t))), G(e, n);
			}), G(e, n);
		}, s = (e) => {
			var t = $1(), r = B(L(t), 2), i = B(L(r), 2), a = (e) => {
				G(e, Q1());
			};
			q(i, (e) => {
				n() && e(a);
			}), M(r), M(t), G(e, t);
		};
		q(a, (e) => {
			t.mode === "cache" ? e(o) : e(s, -1);
		}), M(i);
		var c = B(i, 2), l = B(L(c), 2), u = B(L(l), 2), d = L(u), f = (e) => {
			var t = e0();
			a1(L(t), {
				kind: "ratioChange",
				direction: "rise",
				size: 16
			}), be(), M(t), G(e, t);
		};
		q(d, (e) => {
			t.mode === "cache" && e(f);
		});
		var p = B(d, 2);
		a1(L(p), {
			kind: "compaction",
			size: 16
		}), be(), M(p);
		var m = B(p, 2);
		a1(L(m), {
			kind: "targetChange",
			size: 16
		}), be(), M(m), M(u), M(l);
		var h = B(l, 4), g = (e) => {
			var n = t0(), r = z(n);
			V(() => K(r, `Billed calls show the cost the agent recorded, or an estimate at the provider's rate
            when it recorded none. Subscription calls show what they would have cost at the lab's
            API rate. A shaded bar marks a range. ${t.costCopy.note ?? ""}`)), G(e, n);
		};
		q(h, (e) => {
			t.mode === "cost" && e(g);
		}), M(c), G(e, r);
	};
	q(u, (e) => {
		t.mode !== "off" && e(d);
	}), M(s), M(a), Ao(a, (e) => r(e), () => r()), V(() => {
		Y(o, "aria-expanded", t.mode !== "off"), Y(s, "hidden", t.mode === "off");
	}), U("pointerdown", a, (e) => e.stopPropagation()), U("click", a, (e) => e.stopPropagation()), U("click", o, () => t.onModeChange(t.mode === "off" ? t.lastMode : "off")), G(e, a), Ze();
}
ea(["pointerdown", "click"]);
// src/lib/context-river/hit-testing.ts
function o0(e, t) {
	if (t.length === 0) return null;
	let n = 0, r = t.length;
	for (; n < r;) {
		let i = Math.floor((n + r) / 2);
		t[i].x < e ? n = i + 1 : r = i;
	}
	if (n === 0) return t[0].callIndex;
	if (n === t.length) return t[t.length - 1]?.callIndex ?? null;
	let i = t[n - 1], a = t[n];
	return e - i.x <= a.x - e ? i.callIndex : a.callIndex;
}
function s0(e, t, n, r) {
	return n <= 0 ? 0 : (e - t) / n * r;
}
// src/lib/context-river/axis-labels.ts
function c0(e) {
	return String(e).length * 7;
}
function l0(e, t) {
	return (c0(e.callIndex) + c0(t.callIndex)) / 2 + 8;
}
function u0(e, t) {
	return Math.abs(e.x - t.x) < l0(e, t);
}
function d0(e, t, n) {
	if (e.length === 0) return /* @__PURE__ */ new Set();
	let r = Number.isFinite(t) && t > 0 ? t : 1, i = e.length < 2 ? 1e400 : e.reduce((t, n, r) => r === 0 ? t : Math.min(t, n.x - (e[r - 1]?.x ?? n.x)), 1e400), a = i < r ? Math.ceil(r / Math.max(1, i)) : 1, o = /* @__PURE__ */ new Set([0, e.length - 1]);
	if (n !== null) {
		let t = e.findIndex((e) => e.callIndex === n);
		t >= 0 && o.add(t);
	}
	let s = (t) => e[t]?.callIndex === n && n !== null ? 0 : t === 0 || t === e.length - 1 ? 1 : 2, c = [];
	for (let t of [...o].sort((t, n) => s(t) - s(n) || (e[t]?.x ?? 0) - (e[n]?.x ?? 0))) {
		let n = e[t];
		n && c.every((t) => {
			let r = e[t];
			return r !== void 0 && !u0(n, r);
		}) && c.push(t);
	}
	c.sort((t, n) => (e[t]?.x ?? 0) - (e[n]?.x ?? 0));
	let l = new Set(c), u = new Set(o);
	for (let t = 0; t < e.length; t += a) u.add(t);
	let d = [...u].sort((t, n) => (e[t]?.x ?? 0) - (e[n]?.x ?? 0)), f = /* @__PURE__ */ new Set(), p = null, m = 0;
	for (let t of d) {
		let n = e[t];
		if (!n) continue;
		for (; m < c.length && (e[c[m]]?.x ?? 1e400) < n.x;) p = c[m], m += 1;
		if (l.has(t)) {
			f.add(t), p = t, c[m] === t && (m += 1);
			continue;
		}
		if (o.has(t)) continue;
		let r = p === null ? void 0 : e[p], i = c[m] === void 0 ? void 0 : e[c[m]];
		r && u0(n, r) || i && u0(n, i) || (f.add(t), p = t);
	}
	return f;
}
function f0(e, t, n, r) {
	let i = e.filter((e) => e >= t && e <= n).sort((e, t) => e - t);
	return i.every((e, t) => t === 0 || e - i[t - 1] >= r);
}
// node_modules/d3-color/dist/d3-color.mjs
function p0(e, t, n) {
	e.prototype = t.prototype = n, n.constructor = e;
}
function m0(e, t) {
	var n = Object.create(e.prototype);
	for (var r in t) n[r] = t[r];
	return n;
}
function h0() {}
var g0 = .7, _0 = 1 / g0, v0 = "\\s*([+-]?\\d+)\\s*", y0 = "\\s*([+-]?(?:\\d*\\.)?\\d+(?:[eE][+-]?\\d+)?)\\s*", b0 = "\\s*([+-]?(?:\\d*\\.)?\\d+(?:[eE][+-]?\\d+)?)%\\s*", x0 = /^#([0-9a-f]{3,8})$/, S0 = RegExp(`^rgb\\(${v0},${v0},${v0}\\)$`), C0 = RegExp(`^rgb\\(${b0},${b0},${b0}\\)$`), w0 = RegExp(`^rgba\\(${v0},${v0},${v0},${y0}\\)$`), T0 = RegExp(`^rgba\\(${b0},${b0},${b0},${y0}\\)$`), E0 = RegExp(`^hsl\\(${y0},${b0},${b0}\\)$`), D0 = RegExp(`^hsla\\(${y0},${b0},${b0},${y0}\\)$`), O0 = {
	aliceblue: 0xf0f8ff,
	antiquewhite: 0xfaebd7,
	aqua: 65535,
	aquamarine: 8388564,
	azure: 0xf0ffff,
	beige: 0xf5f5dc,
	bisque: 0xffe4c4,
	black: 0,
	blanchedalmond: 0xffebcd,
	blue: 255,
	blueviolet: 9055202,
	brown: 0xa52a2a,
	burlywood: 0xdeb887,
	cadetblue: 6266528,
	chartreuse: 8388352,
	chocolate: 0xd2691e,
	coral: 0xff7f50,
	cornflowerblue: 6591981,
	cornsilk: 0xfff8dc,
	crimson: 0xdc143c,
	cyan: 65535,
	darkblue: 139,
	darkcyan: 35723,
	darkgoldenrod: 0xb8860b,
	darkgray: 0xa9a9a9,
	darkgreen: 25600,
	darkgrey: 0xa9a9a9,
	darkkhaki: 0xbdb76b,
	darkmagenta: 9109643,
	darkolivegreen: 5597999,
	darkorange: 0xff8c00,
	darkorchid: 0x9932cc,
	darkred: 9109504,
	darksalmon: 0xe9967a,
	darkseagreen: 9419919,
	darkslateblue: 4734347,
	darkslategray: 3100495,
	darkslategrey: 3100495,
	darkturquoise: 52945,
	darkviolet: 9699539,
	deeppink: 0xff1493,
	deepskyblue: 49151,
	dimgray: 6908265,
	dimgrey: 6908265,
	dodgerblue: 2003199,
	firebrick: 0xb22222,
	floralwhite: 0xfffaf0,
	forestgreen: 2263842,
	fuchsia: 0xff00ff,
	gainsboro: 0xdcdcdc,
	ghostwhite: 0xf8f8ff,
	gold: 0xffd700,
	goldenrod: 0xdaa520,
	gray: 8421504,
	green: 32768,
	greenyellow: 0xadff2f,
	grey: 8421504,
	honeydew: 0xf0fff0,
	hotpink: 0xff69b4,
	indianred: 0xcd5c5c,
	indigo: 4915330,
	ivory: 0xfffff0,
	khaki: 0xf0e68c,
	lavender: 0xe6e6fa,
	lavenderblush: 0xfff0f5,
	lawngreen: 8190976,
	lemonchiffon: 0xfffacd,
	lightblue: 0xadd8e6,
	lightcoral: 0xf08080,
	lightcyan: 0xe0ffff,
	lightgoldenrodyellow: 0xfafad2,
	lightgray: 0xd3d3d3,
	lightgreen: 9498256,
	lightgrey: 0xd3d3d3,
	lightpink: 0xffb6c1,
	lightsalmon: 0xffa07a,
	lightseagreen: 2142890,
	lightskyblue: 8900346,
	lightslategray: 7833753,
	lightslategrey: 7833753,
	lightsteelblue: 0xb0c4de,
	lightyellow: 0xffffe0,
	lime: 65280,
	limegreen: 3329330,
	linen: 0xfaf0e6,
	magenta: 0xff00ff,
	maroon: 8388608,
	mediumaquamarine: 6737322,
	mediumblue: 205,
	mediumorchid: 0xba55d3,
	mediumpurple: 9662683,
	mediumseagreen: 3978097,
	mediumslateblue: 8087790,
	mediumspringgreen: 64154,
	mediumturquoise: 4772300,
	mediumvioletred: 0xc71585,
	midnightblue: 1644912,
	mintcream: 0xf5fffa,
	mistyrose: 0xffe4e1,
	moccasin: 0xffe4b5,
	navajowhite: 0xffdead,
	navy: 128,
	oldlace: 0xfdf5e6,
	olive: 8421376,
	olivedrab: 7048739,
	orange: 0xffa500,
	orangered: 0xff4500,
	orchid: 0xda70d6,
	palegoldenrod: 0xeee8aa,
	palegreen: 0x98fb98,
	paleturquoise: 0xafeeee,
	palevioletred: 0xdb7093,
	papayawhip: 0xffefd5,
	peachpuff: 0xffdab9,
	peru: 0xcd853f,
	pink: 0xffc0cb,
	plum: 0xdda0dd,
	powderblue: 0xb0e0e6,
	purple: 8388736,
	rebeccapurple: 6697881,
	red: 0xff0000,
	rosybrown: 0xbc8f8f,
	royalblue: 4286945,
	saddlebrown: 9127187,
	salmon: 0xfa8072,
	sandybrown: 0xf4a460,
	seagreen: 3050327,
	seashell: 0xfff5ee,
	sienna: 0xa0522d,
	silver: 0xc0c0c0,
	skyblue: 8900331,
	slateblue: 6970061,
	slategray: 7372944,
	slategrey: 7372944,
	snow: 0xfffafa,
	springgreen: 65407,
	steelblue: 4620980,
	tan: 0xd2b48c,
	teal: 32896,
	thistle: 0xd8bfd8,
	tomato: 0xff6347,
	turquoise: 4251856,
	violet: 0xee82ee,
	wheat: 0xf5deb3,
	white: 0xffffff,
	whitesmoke: 0xf5f5f5,
	yellow: 0xffff00,
	yellowgreen: 0x9acd32
};
p0(h0, N0, {
	copy(e) {
		return Object.assign(new this.constructor(), this, e);
	},
	displayable() {
		return this.rgb().displayable();
	},
	hex: k0,
	formatHex: k0,
	formatHex8: A0,
	formatHsl: j0,
	formatRgb: M0,
	toString: M0
});
function k0() {
	return this.rgb().formatHex();
}
function A0() {
	return this.rgb().formatHex8();
}
function j0() {
	return K0(this).formatHsl();
}
function M0() {
	return this.rgb().formatRgb();
}
function N0(e) {
	var t, n;
	return e = (e + "").trim().toLowerCase(), (t = x0.exec(e)) ? (n = t[1].length, t = parseInt(t[1], 16), n === 6 ? P0(t) : n === 3 ? new R0(t >> 8 & 15 | t >> 4 & 240, t >> 4 & 15 | t & 240, (t & 15) << 4 | t & 15, 1) : n === 8 ? F0(t >> 24 & 255, t >> 16 & 255, t >> 8 & 255, (t & 255) / 255) : n === 4 ? F0(t >> 12 & 15 | t >> 8 & 240, t >> 8 & 15 | t >> 4 & 240, t >> 4 & 15 | t & 240, ((t & 15) << 4 | t & 15) / 255) : null) : (t = S0.exec(e)) ? new R0(t[1], t[2], t[3], 1) : (t = C0.exec(e)) ? new R0(t[1] * 255 / 100, t[2] * 255 / 100, t[3] * 255 / 100, 1) : (t = w0.exec(e)) ? F0(t[1], t[2], t[3], t[4]) : (t = T0.exec(e)) ? F0(t[1] * 255 / 100, t[2] * 255 / 100, t[3] * 255 / 100, t[4]) : (t = E0.exec(e)) ? G0(t[1], t[2] / 100, t[3] / 100, 1) : (t = D0.exec(e)) ? G0(t[1], t[2] / 100, t[3] / 100, t[4]) : O0.hasOwnProperty(e) ? P0(O0[e]) : e === "transparent" ? new R0(NaN, NaN, NaN, 0) : null;
}
function P0(e) {
	return new R0(e >> 16 & 255, e >> 8 & 255, e & 255, 1);
}
function F0(e, t, n, r) {
	return r <= 0 && (e = t = n = NaN), new R0(e, t, n, r);
}
function I0(e) {
	return e instanceof h0 || (e = N0(e)), e ? (e = e.rgb(), new R0(e.r, e.g, e.b, e.opacity)) : new R0();
}
function L0(e, t, n, r) {
	return arguments.length === 1 ? I0(e) : new R0(e, t, n, r ?? 1);
}
function R0(e, t, n, r) {
	this.r = +e, this.g = +t, this.b = +n, this.opacity = +r;
}
p0(R0, L0, m0(h0, {
	brighter(e) {
		return e = e == null ? _0 : _0 ** +e, new R0(this.r * e, this.g * e, this.b * e, this.opacity);
	},
	darker(e) {
		return e = e == null ? g0 : g0 ** +e, new R0(this.r * e, this.g * e, this.b * e, this.opacity);
	},
	rgb() {
		return this;
	},
	clamp() {
		return new R0(U0(this.r), U0(this.g), U0(this.b), H0(this.opacity));
	},
	displayable() {
		return -.5 <= this.r && this.r < 255.5 && -.5 <= this.g && this.g < 255.5 && -.5 <= this.b && this.b < 255.5 && 0 <= this.opacity && this.opacity <= 1;
	},
	hex: z0,
	formatHex: z0,
	formatHex8: B0,
	formatRgb: V0,
	toString: V0
}));
function z0() {
	return `#${W0(this.r)}${W0(this.g)}${W0(this.b)}`;
}
function B0() {
	return `#${W0(this.r)}${W0(this.g)}${W0(this.b)}${W0((isNaN(this.opacity) ? 1 : this.opacity) * 255)}`;
}
function V0() {
	let e = H0(this.opacity);
	return `${e === 1 ? "rgb(" : "rgba("}${U0(this.r)}, ${U0(this.g)}, ${U0(this.b)}${e === 1 ? ")" : `, ${e})`}`;
}
function H0(e) {
	return isNaN(e) ? 1 : Math.max(0, Math.min(1, e));
}
function U0(e) {
	return Math.max(0, Math.min(255, Math.round(e) || 0));
}
function W0(e) {
	return e = U0(e), (e < 16 ? "0" : "") + e.toString(16);
}
function G0(e, t, n, r) {
	return r <= 0 ? e = t = n = NaN : n <= 0 || n >= 1 ? e = t = NaN : t <= 0 && (e = NaN), new J0(e, t, n, r);
}
function K0(e) {
	if (e instanceof J0) return new J0(e.h, e.s, e.l, e.opacity);
	if (e instanceof h0 || (e = N0(e)), !e) return new J0();
	if (e instanceof J0) return e;
	e = e.rgb();
	var t = e.r / 255, n = e.g / 255, r = e.b / 255, i = Math.min(t, n, r), a = Math.max(t, n, r), o = NaN, s = a - i, c = (a + i) / 2;
	return s ? (o = t === a ? (n - r) / s + (n < r) * 6 : n === a ? (r - t) / s + 2 : (t - n) / s + 4, s /= c < .5 ? a + i : 2 - a - i, o *= 60) : s = c > 0 && c < 1 ? 0 : o, new J0(o, s, c, e.opacity);
}
function q0(e, t, n, r) {
	return arguments.length === 1 ? K0(e) : new J0(e, t, n, r ?? 1);
}
function J0(e, t, n, r) {
	this.h = +e, this.s = +t, this.l = +n, this.opacity = +r;
}
p0(J0, q0, m0(h0, {
	brighter(e) {
		return e = e == null ? _0 : _0 ** +e, new J0(this.h, this.s, this.l * e, this.opacity);
	},
	darker(e) {
		return e = e == null ? g0 : g0 ** +e, new J0(this.h, this.s, this.l * e, this.opacity);
	},
	rgb() {
		var e = this.h % 360 + (this.h < 0) * 360, t = isNaN(e) || isNaN(this.s) ? 0 : this.s, n = this.l, r = n + (n < .5 ? n : 1 - n) * t, i = 2 * n - r;
		return new R0(Z0(e >= 240 ? e - 240 : e + 120, i, r), Z0(e, i, r), Z0(e < 120 ? e + 240 : e - 120, i, r), this.opacity);
	},
	clamp() {
		return new J0(Y0(this.h), X0(this.s), X0(this.l), H0(this.opacity));
	},
	displayable() {
		return (0 <= this.s && this.s <= 1 || isNaN(this.s)) && 0 <= this.l && this.l <= 1 && 0 <= this.opacity && this.opacity <= 1;
	},
	formatHsl() {
		let e = H0(this.opacity);
		return `${e === 1 ? "hsl(" : "hsla("}${Y0(this.h)}, ${X0(this.s) * 100}%, ${X0(this.l) * 100}%${e === 1 ? ")" : `, ${e})`}`;
	}
}));
function Y0(e) {
	return e = (e || 0) % 360, e < 0 ? e + 360 : e;
}
function X0(e) {
	return Math.max(0, Math.min(1, e || 0));
}
function Z0(e, t, n) {
	return (e < 60 ? t + (n - t) * e / 60 : e < 180 ? n : e < 240 ? t + (n - t) * (240 - e) / 60 : t) * 255;
}
var Q0 = Math.PI / 180, $0 = 180 / Math.PI, ev = 18, tv = .96422, nv = 1, rv = .82521, iv = 4 / 29, av = 6 / 29, ov = 3 * av * av, sv = av * av * av;
function cv(e) {
	if (e instanceof uv) return new uv(e.l, e.a, e.b, e.opacity);
	if (e instanceof _v) return vv(e);
	e instanceof R0 || (e = I0(e));
	var t = mv(e.r), n = mv(e.g), r = mv(e.b), i = dv((.2225045 * t + .7168786 * n + .0606169 * r) / nv), a, o;
	return t === n && n === r ? a = o = i : (a = dv((.4360747 * t + .3850649 * n + .1430804 * r) / tv), o = dv((.0139322 * t + .0971045 * n + .7141733 * r) / rv)), new uv(116 * i - 16, 500 * (a - i), 200 * (i - o), e.opacity);
}
function lv(e, t, n, r) {
	return arguments.length === 1 ? cv(e) : new uv(e, t, n, r ?? 1);
}
function uv(e, t, n, r) {
	this.l = +e, this.a = +t, this.b = +n, this.opacity = +r;
}
p0(uv, lv, m0(h0, {
	brighter(e) {
		return new uv(this.l + ev * (e ?? 1), this.a, this.b, this.opacity);
	},
	darker(e) {
		return new uv(this.l - ev * (e ?? 1), this.a, this.b, this.opacity);
	},
	rgb() {
		var e = (this.l + 16) / 116, t = isNaN(this.a) ? e : e + this.a / 500, n = isNaN(this.b) ? e : e - this.b / 200;
		return t = tv * fv(t), e = nv * fv(e), n = rv * fv(n), new R0(pv(3.1338561 * t - 1.6168667 * e - .4906146 * n), pv(-.9787684 * t + 1.9161415 * e + .033454 * n), pv(.0719453 * t - .2289914 * e + 1.4052427 * n), this.opacity);
	}
}));
function dv(e) {
	return e > sv ? e ** (1 / 3) : e / ov + iv;
}
function fv(e) {
	return e > av ? e * e * e : ov * (e - iv);
}
function pv(e) {
	return 255 * (e <= .0031308 ? 12.92 * e : 1.055 * e ** (1 / 2.4) - .055);
}
function mv(e) {
	return (e /= 255) <= .04045 ? e / 12.92 : ((e + .055) / 1.055) ** 2.4;
}
function hv(e) {
	if (e instanceof _v) return new _v(e.h, e.c, e.l, e.opacity);
	if (e instanceof uv || (e = cv(e)), e.a === 0 && e.b === 0) return new _v(NaN, 0 < e.l && e.l < 100 ? 0 : NaN, e.l, e.opacity);
	var t = Math.atan2(e.b, e.a) * $0;
	return new _v(t < 0 ? t + 360 : t, Math.sqrt(e.a * e.a + e.b * e.b), e.l, e.opacity);
}
function gv(e, t, n, r) {
	return arguments.length === 1 ? hv(e) : new _v(e, t, n, r ?? 1);
}
function _v(e, t, n, r) {
	this.h = +e, this.c = +t, this.l = +n, this.opacity = +r;
}
function vv(e) {
	if (isNaN(e.h)) return new uv(e.l, 0, 0, e.opacity);
	var t = e.h * Q0;
	return new uv(e.l, Math.cos(t) * e.c, Math.sin(t) * e.c, e.opacity);
}
p0(_v, gv, m0(h0, {
	brighter(e) {
		return new _v(this.h, this.c, this.l + ev * (e ?? 1), this.opacity);
	},
	darker(e) {
		return new _v(this.h, this.c, this.l - ev * (e ?? 1), this.opacity);
	},
	rgb() {
		return vv(this).rgb();
	}
}));
var yv = -.14861, bv = 1.78277, xv = -.29227, Sv = -.90649, Cv = 1.97294, wv = Cv * Sv, Tv = Cv * bv, Ev = bv * xv - Sv * yv;
function Dv(e) {
	if (e instanceof kv) return new kv(e.h, e.s, e.l, e.opacity);
	e instanceof R0 || (e = I0(e));
	var t = e.r / 255, n = e.g / 255, r = e.b / 255, i = (Ev * r + wv * t - Tv * n) / (Ev + wv - Tv), a = r - i, o = (Cv * (n - i) - xv * a) / Sv, s = Math.sqrt(o * o + a * a) / (Cv * i * (1 - i)), c = s ? Math.atan2(o, a) * $0 - 120 : NaN;
	return new kv(c < 0 ? c + 360 : c, s, i, e.opacity);
}
function Ov(e, t, n, r) {
	return arguments.length === 1 ? Dv(e) : new kv(e, t, n, r ?? 1);
}
function kv(e, t, n, r) {
	this.h = +e, this.s = +t, this.l = +n, this.opacity = +r;
}
p0(kv, Ov, m0(h0, {
	brighter(e) {
		return e = e == null ? _0 : _0 ** +e, new kv(this.h, this.s, this.l * e, this.opacity);
	},
	darker(e) {
		return e = e == null ? g0 : g0 ** +e, new kv(this.h, this.s, this.l * e, this.opacity);
	},
	rgb() {
		var e = isNaN(this.h) ? 0 : (this.h + 120) * Q0, t = +this.l, n = isNaN(this.s) ? 0 : this.s * t * (1 - t), r = Math.cos(e), i = Math.sin(e);
		return new R0(255 * (t + n * (yv * r + bv * i)), 255 * (t + n * (xv * r + Sv * i)), 255 * (t + Cv * r * n), this.opacity);
	}
}));
var Av = (e) => () => e;
function jv(e, t) {
	return function(n) {
		return e + n * t;
	};
}
function Mv(e, t, n) {
	return e **= +n, t = t ** +n - e, n = 1 / n, function(r) {
		return (e + r * t) ** +n;
	};
}
function Nv(e, t) {
	var n = t - e;
	return n ? jv(e, n > 180 || n < -180 ? n - 360 * Math.round(n / 360) : n) : Av(isNaN(e) ? t : e);
}
function Pv(e) {
	return (e = +e) == 1 ? Fv : function(t, n) {
		return n - t ? Mv(t, n, e) : Av(isNaN(t) ? n : t);
	};
}
function Fv(e, t) {
	var n = t - e;
	return n ? jv(e, n) : Av(isNaN(e) ? t : e);
}
var Iv = (function e(t) {
	var n = Pv(t);
	function r(e, t) {
		var r = n((e = L0(e)).r, (t = L0(t)).r), i = n(e.g, t.g), a = n(e.b, t.b), o = Fv(e.opacity, t.opacity);
		return function(t) {
			return e.r = r(t), e.g = i(t), e.b = a(t), e.opacity = o(t), e + "";
		};
	}
	return r.gamma = e, r;
})(1);
function Lv(e, t) {
	t ||= [];
	var n = e ? Math.min(t.length, e.length) : 0, r = t.slice(), i;
	return function(a) {
		for (i = 0; i < n; ++i) r[i] = e[i] * (1 - a) + t[i] * a;
		return r;
	};
}
function Rv(e) {
	return ArrayBuffer.isView(e) && !(e instanceof DataView);
}
function zv(e, t) {
	for (var n = t ? t.length : 0, r = e ? Math.min(n, e.length) : 0, i = Array(r), a = Array(n), o = 0; o < r; ++o) i[o] = Jv(e[o], t[o]);
	for (; o < n; ++o) a[o] = t[o];
	return function(e) {
		for (o = 0; o < r; ++o) a[o] = i[o](e);
		return a;
	};
}
function Bv(e, t) {
	var n = /* @__PURE__ */ new Date();
	return e = +e, t = +t, function(r) {
		return n.setTime(e * (1 - r) + t * r), n;
	};
}
function Vv(e, t) {
	return e = +e, t = +t, function(n) {
		return e * (1 - n) + t * n;
	};
}
function Hv(e, t) {
	var n = {}, r = {}, i;
	for (i in typeof e == "object" && e || (e = {}), typeof t == "object" && t || (t = {}), t) i in e ? n[i] = Jv(e[i], t[i]) : r[i] = t[i];
	return function(e) {
		for (i in n) r[i] = n[i](e);
		return r;
	};
}
var Uv = /[-+]?(?:\d+\.?\d*|\.?\d+)(?:[eE][-+]?\d+)?/g, Wv = new RegExp(Uv.source, "g");
function Gv(e) {
	return function() {
		return e;
	};
}
function Kv(e) {
	return function(t) {
		return e(t) + "";
	};
}
function qv(e, t) {
	var n = Uv.lastIndex = Wv.lastIndex = 0, r, i, a, o = -1, s = [], c = [];
	for (e += "", t += ""; (r = Uv.exec(e)) && (i = Wv.exec(t));) (a = i.index) > n && (a = t.slice(n, a), s[o] ? s[o] += a : s[++o] = a), (r = r[0]) === (i = i[0]) ? s[o] ? s[o] += i : s[++o] = i : (s[++o] = null, c.push({
		i: o,
		x: Vv(r, i)
	})), n = Wv.lastIndex;
	return n < t.length && (a = t.slice(n), s[o] ? s[o] += a : s[++o] = a), s.length < 2 ? c[0] ? Kv(c[0].x) : Gv(t) : (t = c.length, function(e) {
		for (var n = 0, r; n < t; ++n) s[(r = c[n]).i] = r.x(e);
		return s.join("");
	});
}
function Jv(e, t) {
	var n = typeof t, r;
	return t == null || n === "boolean" ? Av(t) : (n === "number" ? Vv : n === "string" ? (r = N0(t)) ? (t = r, Iv) : qv : t instanceof N0 ? Iv : t instanceof Date ? Bv : Rv(t) ? Lv : Array.isArray(t) ? zv : typeof t.valueOf != "function" && typeof t.toString != "function" || isNaN(t) ? Hv : Vv)(e, t);
}
function Yv(e, t) {
	return e = +e, t = +t, function(n) {
		return Math.round(e * (1 - n) + t * n);
	};
}
var Xv = 1e-12;
function Zv(e) {
	return ((e = Math.exp(e)) + 1 / e) / 2;
}
function Qv(e) {
	return ((e = Math.exp(e)) - 1 / e) / 2;
}
function $v(e) {
	return ((e = Math.exp(2 * e)) - 1) / (e + 1);
}
(function e(t, n, r) {
	function i(e, i) {
		var a = e[0], o = e[1], s = e[2], c = i[0], l = i[1], u = i[2], d = c - a, f = l - o, p = d * d + f * f, m, h;
		if (p < Xv) h = Math.log(u / s) / t, m = function(e) {
			return [
				a + e * d,
				o + e * f,
				s * Math.exp(t * e * h)
			];
		};
		else {
			var g = Math.sqrt(p), _ = (u * u - s * s + r * p) / (2 * s * n * g), v = (u * u - s * s - r * p) / (2 * u * n * g), y = Math.log(Math.sqrt(_ * _ + 1) - _);
			h = (Math.log(Math.sqrt(v * v + 1) - v) - y) / t, m = function(e) {
				var r = e * h, i = Zv(y), c = s / (n * g) * (i * $v(t * r + y) - Qv(y));
				return [
					a + c * d,
					o + c * f,
					s * i / Zv(t * r + y)
				];
			};
		}
		return m.duration = Math.abs(h) * 1e3 * t / Math.SQRT2, m;
	}
	return i.rho = function(t) {
		var n = Math.max(.001, +t), r = n * n;
		return e(n, r, r * r);
	}, i;
})(Math.SQRT2, 2, 4);
function ey(e) {
	return (function t(n) {
		n = +n;
		function r(t, r) {
			var i = e((t = Ov(t)).h, (r = Ov(r)).h), a = Fv(t.s, r.s), o = Fv(t.l, r.l), s = Fv(t.opacity, r.opacity);
			return function(e) {
				return t.h = i(e), t.s = a(e), t.l = o(e ** +n), t.opacity = s(e), t + "";
			};
		}
		return r.gamma = t, r;
	})(1);
}
ey(Nv), ey(Fv);
// node_modules/d3-format/dist/d3-format.mjs
function ty(e) {
	return Math.abs(e = Math.round(e)) >= 1e21 ? e.toLocaleString("en").replace(/,/g, "") : e.toString(10);
}
function ny(e, t) {
	if (!isFinite(e) || e === 0) return null;
	var n = (e = t ? e.toExponential(t - 1) : e.toExponential()).indexOf("e"), r = e.slice(0, n);
	return [r.length > 1 ? r[0] + r.slice(2) : r, +e.slice(n + 1)];
}
function ry(e) {
	return e = ny(Math.abs(e)), e ? e[1] : NaN;
}
function iy(e, t) {
	return function(n, r) {
		for (var i = n.length, a = [], o = 0, s = e[0], c = 0; i > 0 && s > 0 && (c + s + 1 > r && (s = Math.max(1, r - c)), a.push(n.substring(i -= s, i + s)), !((c += s + 1) > r));) s = e[o = (o + 1) % e.length];
		return a.reverse().join(t);
	};
}
function ay(e) {
	return function(t) {
		return t.replace(/[0-9]/g, function(t) {
			return e[+t];
		});
	};
}
var oy = /^(?:(.)?([<>=^]))?([+\-( ])?([$#])?(0)?(\d+)?(,)?(\.\d+)?(~)?([a-z%])?$/i;
function sy(e) {
	if (!(t = oy.exec(e))) throw Error("invalid format: " + e);
	var t;
	return new cy({
		fill: t[1],
		align: t[2],
		sign: t[3],
		symbol: t[4],
		zero: t[5],
		width: t[6],
		comma: t[7],
		precision: t[8] && t[8].slice(1),
		trim: t[9],
		type: t[10]
	});
}
sy.prototype = cy.prototype;
function cy(e) {
	this.fill = e.fill === void 0 ? " " : e.fill + "", this.align = e.align === void 0 ? ">" : e.align + "", this.sign = e.sign === void 0 ? "-" : e.sign + "", this.symbol = e.symbol === void 0 ? "" : e.symbol + "", this.zero = !!e.zero, this.width = e.width === void 0 ? void 0 : +e.width, this.comma = !!e.comma, this.precision = e.precision === void 0 ? void 0 : +e.precision, this.trim = !!e.trim, this.type = e.type === void 0 ? "" : e.type + "";
}
cy.prototype.toString = function() {
	return this.fill + this.align + this.sign + this.symbol + (this.zero ? "0" : "") + (this.width === void 0 ? "" : Math.max(1, this.width | 0)) + (this.comma ? "," : "") + (this.precision === void 0 ? "" : "." + Math.max(0, this.precision | 0)) + (this.trim ? "~" : "") + this.type;
};
function ly(e) {
	e: for (var t = e.length, n = 1, r = -1, i; n < t; ++n) switch (e[n]) {
		case ".":
			r = i = n;
			break;
		case "0":
			r === 0 && (r = n), i = n;
			break;
		default:
			if (!+e[n]) break e;
			r > 0 && (r = 0);
	}
	return r > 0 ? e.slice(0, r) + e.slice(i + 1) : e;
}
var uy;
function dy(e, t) {
	var n = ny(e, t);
	if (!n) return uy = void 0, e.toPrecision(t);
	var r = n[0], i = n[1], a = i - (uy = Math.max(-8, Math.min(8, Math.floor(i / 3))) * 3) + 1, o = r.length;
	return a === o ? r : a > o ? r + Array(a - o + 1).join("0") : a > 0 ? r.slice(0, a) + "." + r.slice(a) : "0." + Array(1 - a).join("0") + ny(e, Math.max(0, t + a - 1))[0];
}
function fy(e, t) {
	var n = ny(e, t);
	if (!n) return e + "";
	var r = n[0], i = n[1];
	return i < 0 ? "0." + Array(-i).join("0") + r : r.length > i + 1 ? r.slice(0, i + 1) + "." + r.slice(i + 1) : r + Array(i - r.length + 2).join("0");
}
var py = {
	"%": (e, t) => (e * 100).toFixed(t),
	b: (e) => Math.round(e).toString(2),
	c: (e) => e + "",
	d: ty,
	e: (e, t) => e.toExponential(t),
	f: (e, t) => e.toFixed(t),
	g: (e, t) => e.toPrecision(t),
	o: (e) => Math.round(e).toString(8),
	p: (e, t) => fy(e * 100, t),
	r: fy,
	s: dy,
	X: (e) => Math.round(e).toString(16).toUpperCase(),
	x: (e) => Math.round(e).toString(16)
};
function my(e) {
	return e;
}
var hy = Array.prototype.map, gy = [
	"y",
	"z",
	"a",
	"f",
	"p",
	"n",
	"µ",
	"m",
	"",
	"k",
	"M",
	"G",
	"T",
	"P",
	"E",
	"Z",
	"Y"
];
function _y(e) {
	var t = e.grouping === void 0 || e.thousands === void 0 ? my : iy(hy.call(e.grouping, Number), e.thousands + ""), n = e.currency === void 0 ? "" : e.currency[0] + "", r = e.currency === void 0 ? "" : e.currency[1] + "", i = e.decimal === void 0 ? "." : e.decimal + "", a = e.numerals === void 0 ? my : ay(hy.call(e.numerals, String)), o = e.percent === void 0 ? "%" : e.percent + "", s = e.minus === void 0 ? "−" : e.minus + "", c = e.nan === void 0 ? "NaN" : e.nan + "";
	function l(e, l) {
		e = sy(e);
		var u = e.fill, d = e.align, f = e.sign, p = e.symbol, m = e.zero, h = e.width, g = e.comma, _ = e.precision, v = e.trim, y = e.type;
		y === "n" ? (g = !0, y = "g") : py[y] || (_ === void 0 && (_ = 12), v = !0, y = "g"), (m || u === "0" && d === "=") && (m = !0, u = "0", d = "=");
		var b = (l && l.prefix !== void 0 ? l.prefix : "") + (p === "$" ? n : p === "#" && /[boxX]/.test(y) ? "0" + y.toLowerCase() : ""), x = (p === "$" ? r : /[%p]/.test(y) ? o : "") + (l && l.suffix !== void 0 ? l.suffix : ""), S = py[y], ee = /[defgprs%]/.test(y);
		_ = _ === void 0 ? 6 : /[gprs]/.test(y) ? Math.max(1, Math.min(21, _)) : Math.max(0, Math.min(20, _));
		function C(e) {
			var n = b, r = x, o, l, p;
			if (y === "c") r = S(e) + r, e = "";
			else {
				e = +e;
				var C = e < 0 || 1 / e < 0;
				if (e = isNaN(e) ? c : S(Math.abs(e), _), v && (e = ly(e)), C && +e == 0 && f !== "+" && (C = !1), n = (C ? f === "(" ? f : s : f === "-" || f === "(" ? "" : f) + n, r = (y === "s" && !isNaN(e) && uy !== void 0 ? gy[8 + uy / 3] : "") + r + (C && f === "(" ? ")" : ""), ee) {
					for (o = -1, l = e.length; ++o < l;) if (p = e.charCodeAt(o), 48 > p || p > 57) {
						r = (p === 46 ? i + e.slice(o + 1) : e.slice(o)) + r, e = e.slice(0, o);
						break;
					}
				}
			}
			g && !m && (e = t(e, 1e400));
			var w = n.length + e.length + r.length, T = w < h ? Array(h - w + 1).join(u) : "";
			switch (g && m && (e = t(T + e, T.length ? h - r.length : 1e400), T = ""), d) {
				case "<":
					e = n + e + r + T;
					break;
				case "=":
					e = n + T + e + r;
					break;
				case "^":
					e = T.slice(0, w = T.length >> 1) + n + e + r + T.slice(w);
					break;
				default: e = T + n + e + r;
			}
			return a(e);
		}
		return C.toString = function() {
			return e + "";
		}, C;
	}
	function u(e, t) {
		var n = Math.max(-8, Math.min(8, Math.floor(ry(t) / 3))) * 3, r = 10 ** -n, i = l((e = sy(e), e.type = "f", e), { suffix: gy[8 + n / 3] });
		return function(e) {
			return i(r * e);
		};
	}
	return {
		format: l,
		formatPrefix: u
	};
}
var vy, yy, by;
xy({
	thousands: ",",
	grouping: [3],
	currency: ["$", ""]
});
function xy(e) {
	return vy = _y(e), yy = vy.format, by = vy.formatPrefix, vy;
}
function Sy(e) {
	return Math.max(0, -ry(Math.abs(e)));
}
function Cy(e, t) {
	return Math.max(0, Math.max(-8, Math.min(8, Math.floor(ry(t) / 3))) * 3 - ry(Math.abs(e)));
}
function wy(e, t) {
	return e = Math.abs(e), t = Math.abs(t) - e, Math.max(0, ry(t) - ry(e)) + 1;
}
// node_modules/d3-scale/dist/d3-scale.mjs
function Ty(e, t) {
	switch (arguments.length) {
		case 0: break;
		case 1:
			this.range(e);
			break;
		default: this.range(t).domain(e);
	}
	return this;
}
function Ey(e) {
	return function() {
		return e;
	};
}
function Dy(e) {
	return +e;
}
var Oy = [0, 1];
function ky(e) {
	return e;
}
function Ay(e, t) {
	return (t -= e = +e) ? function(n) {
		return (n - e) / t;
	} : Ey(isNaN(t) ? NaN : .5);
}
function jy(e, t) {
	var n;
	return e > t && (n = e, e = t, t = n), function(n) {
		return Math.max(e, Math.min(t, n));
	};
}
function My(e, t, n) {
	var r = e[0], i = e[1], a = t[0], o = t[1];
	return i < r ? (r = Ay(i, r), a = n(o, a)) : (r = Ay(r, i), a = n(a, o)), function(e) {
		return a(r(e));
	};
}
function Ny(e, t, n) {
	var r = Math.min(e.length, t.length) - 1, i = Array(r), a = Array(r), o = -1;
	for (e[r] < e[0] && (e = e.slice().reverse(), t = t.slice().reverse()); ++o < r;) i[o] = Ay(e[o], e[o + 1]), a[o] = n(t[o], t[o + 1]);
	return function(t) {
		var n = I_(e, t, 1, r) - 1;
		return a[n](i[n](t));
	};
}
function Py(e, t) {
	return t.domain(e.domain()).range(e.range()).interpolate(e.interpolate()).clamp(e.clamp()).unknown(e.unknown());
}
function Fy() {
	var e = Oy, t = Oy, n = Jv, r, i, a, o = ky, s, c, l;
	function u() {
		var n = Math.min(e.length, t.length);
		return o !== ky && (o = jy(e[0], e[n - 1])), s = n > 2 ? Ny : My, c = l = null, d;
	}
	function d(i) {
		return i == null || isNaN(i = +i) ? a : (c ||= s(e.map(r), t, n))(r(o(i)));
	}
	return d.invert = function(n) {
		return o(i((l ||= s(t, e.map(r), Vv))(n)));
	}, d.domain = function(t) {
		return arguments.length ? (e = Array.from(t, Dy), u()) : e.slice();
	}, d.range = function(e) {
		return arguments.length ? (t = Array.from(e), u()) : t.slice();
	}, d.rangeRound = function(e) {
		return t = Array.from(e), n = Yv, u();
	}, d.clamp = function(e) {
		return arguments.length ? (o = e ? !0 : ky, u()) : o !== ky;
	}, d.interpolate = function(e) {
		return arguments.length ? (n = e, u()) : n;
	}, d.unknown = function(e) {
		return arguments.length ? (a = e, d) : a;
	}, function(e, t) {
		return r = e, i = t, u();
	};
}
function Iy() {
	return Fy()(ky, ky);
}
function Ly(e, t, n, r) {
	var i = U_(e, t, n), a;
	switch (r = sy(r ?? ",f"), r.type) {
		case "s":
			var o = Math.max(Math.abs(e), Math.abs(t));
			return r.precision == null && !isNaN(a = Cy(i, o)) && (r.precision = a), by(r, o);
		case "":
		case "e":
		case "g":
		case "p":
		case "r":
			r.precision == null && !isNaN(a = wy(i, Math.max(Math.abs(e), Math.abs(t)))) && (r.precision = a - (r.type === "e"));
			break;
		case "f":
		case "%": r.precision == null && !isNaN(a = Sy(i)) && (r.precision = a - (r.type === "%") * 2);
	}
	return yy(r);
}
function Ry(e) {
	var t = e.domain;
	return e.ticks = function(e) {
		var n = t();
		return V_(n[0], n[n.length - 1], e ?? 10);
	}, e.tickFormat = function(e, n) {
		var r = t();
		return Ly(r[0], r[r.length - 1], e ?? 10, n);
	}, e.nice = function(n) {
		n ??= 10;
		var r = t(), i = 0, a = r.length - 1, o = r[i], s = r[a], c, l, u = 10;
		for (s < o && (l = o, o = s, s = l, l = i, i = a, a = l); u-- > 0;) {
			if (l = H_(o, s, n), l === c) return r[i] = o, r[a] = s, t(r);
			if (l > 0) o = Math.floor(o / l) * l, s = Math.ceil(s / l) * l;
			else if (l < 0) o = Math.ceil(o * l) / l, s = Math.floor(s * l) / l;
			else break;
			c = l;
		}
		return e;
	}, e;
}
function zy() {
	var e = Iy();
	return e.copy = function() {
		return Py(e, zy());
	}, Ty.apply(e, arguments), Ry(e);
}
// src/lib/context-river/compaction-merge.ts
function By(e, t, n, r, i, a, o) {
	let s = Math.max(0, Math.min(o, (r - e) / 2)), c = e + s, l = r - s, u = (t + n) / 2, d = (i + a) / 2;
	return {
		path: `M ${e} ${u} C ${c} ${u}, ${l} ${d}, ${r} ${d}`,
		mergePath: n > t && a > i ? `M ${e} ${t} C ${c} ${t}, ${l} ${i}, ${r} ${i} L ${r} ${a} C ${l} ${a}, ${c} ${n}, ${e} ${n} Z` : ""
	};
}
// src/lib/context-river/layout.ts
function Vy(e, t, n) {
	let { endCall: r, separateCall: i } = Iu(e, t);
	if (i === null) return {
		sourceCall: r,
		input: null
	};
	let [a, ...o] = e.callByIndex.get(i)?.contextItemIds ?? [], s = a === void 0 ? void 0 : e.itemById.get(a)?.presence, c = a === void 0 ? void 0 : n.get(a)?.get(i);
	return {
		sourceCall: r,
		input: a !== void 0 && o.length === 0 && s?.length === 1 && s[0].startCall === i && s[0].endCall === i && c !== void 0 && c.y1 > c.y0 && n.get(t.summaryItemId)?.has(t.beforeModelCall) === !0 ? {
			itemId: a,
			callIndex: i
		} : null
	};
}
function Hy(e, t) {
	return Ld().x((e) => e.x).y0((e) => e.y0).y1((e) => e.y1).curve(t ? Nd : af)(Uy(e)) ?? "";
}
function Uy(e) {
	if (e.length < 3) return e;
	let t = [e[0]];
	for (let n = 1; n < e.length - 1; n += 1) {
		let r = e[n - 1], i = e[n], a = e[n + 1];
		(r.y0 !== i.y0 || i.y0 !== a.y0 || r.y1 !== i.y1 || i.y1 !== a.y1) && t.push(i);
	}
	return t.push(e[e.length - 1]), t;
}
function Wy(e) {
	return (e.y0 + e.y1) / 2;
}
function Gy(e) {
	let t = [...new Set(e)].sort((e, t) => e - t), n = [];
	for (let e of t) {
		let t = n[n.length - 1];
		t && e === t[t.length - 1] + 1 ? t.push(e) : n.push([e]);
	}
	return n;
}
function Ky(e, t, n) {
	if (e.length !== 1) return e;
	let r = e[0], i = Math.max(5, Math.min(t * .28, 18));
	return [{
		...r,
		x: Math.max(n.margin.left, r.x - i),
		xBasis: {
			kind: "singleton",
			callIndex: r.callIndex,
			side: -1
		}
	}, {
		...r,
		x: Math.min(n.width - n.margin.right, r.x + i),
		xBasis: {
			kind: "singleton",
			callIndex: r.callIndex,
			side: 1
		}
	}];
}
function qy(e, t, n) {
	return e.itemById.has(n) ? e.analysis.displayWeightUnit === "calculatedTokens" || e.analysis.displayWeightUnit === "estimatedTokens" ? e.itemEstimateByProfile.get(n)?.get(t.tokenizationProfileId ?? "")?.tokens ?? 0 : 1 : 0;
}
function Jy(e, t, n) {
	let r = e.analysis.modelCalls, i = Math.max(0, t - n.left - n.right);
	if (r.length === 0 || i === 0) return [];
	let a = r.length > 1 ? i / (r.length - 1) : i;
	return r.map((t, o) => ({
		callIndex: t.index,
		x: r.length > 1 ? n.left + o * a : n.left + i / 2,
		totalDisplayWeight: t.contextItemIds.reduce((n, r) => n + qy(e, t, r), 0)
	}));
}
function Yy(e) {
	return e.reduce((e, t) => t.y1 > t.y0 ? Math.min(e, t.y1 - t.y0) : e, 1e400);
}
function Xy(e, t, n) {
	let { analysis: r, itemById: i } = e, a = Math.max(0, t.width - t.margin.left - t.margin.right), o = Math.max(0, t.height - t.margin.top - t.margin.bottom);
	if (a === 0 || o === 0) return {
		chartUnit: r.displayWeightUnit,
		columns: [],
		ribbons: [],
		compactions: [],
		lineageConnectors: [],
		versionMarks: [],
		innerWidth: a,
		innerHeight: o,
		maxTotalDisplayWeight: 0
	};
	if (r.modelCalls.length === 0) return {
		chartUnit: r.displayWeightUnit,
		columns: [],
		ribbons: [],
		compactions: r.compactions.map((e) => ({
			compactionId: e.id,
			beforeModelCall: e.beforeModelCall,
			ownCall: null,
			x: t.margin.left + a
		})),
		lineageConnectors: [],
		versionMarks: [],
		innerWidth: a,
		innerHeight: o,
		maxTotalDisplayWeight: 0
	};
	let s = r.modelCalls.length, c = t.groupByKind === !0, l = /* @__PURE__ */ new Map();
	if (c) for (let e of r.contextItems) {
		let t = l.get(e.kind) ?? [];
		t.push(e.id), l.set(e.kind, t);
	}
	let u = n ? [...n] : Jy(e, t.width, t.margin), d = s > 1 ? a / (s - 1) : a, f = new Map(u.map((e) => [e.callIndex, e.x])), p = Math.max(0, ...u.map((e) => e.totalDisplayWeight)), m = t.verticalDomainMax ?? p, h = Number.isFinite(m) && m >= 0 ? m : p, g = zy().domain([0, Math.max(1, h)]).range([t.margin.top + o, t.margin.top]), _ = /* @__PURE__ */ new Map(), v = /* @__PURE__ */ new Map();
	for (let n of r.modelCalls) {
		let r = 0, i = c ? [...l.entries()].map(([e, t]) => ({
			key: `kind:${e}`,
			memberItemIds: t
		})) : (e.orderedItemIdsByCall.get(n.index) ?? []).map((e) => ({
			key: e,
			memberItemIds: [e]
		}));
		for (let a of i) {
			let i = a.memberItemIds.reduce((t, r) => t + (e.contextSetByCall.get(n.index)?.has(r) ? qy(e, n, r) : 0), 0);
			if (i <= 0 && !a.memberItemIds.some((t) => e.contextSetByCall.get(n.index)?.has(t))) continue;
			let o = g(r);
			r += i;
			let s = g(r), c = {
				callIndex: n.index,
				x: f.get(n.index) ?? t.margin.left,
				y0: Math.min(o, s),
				y1: Math.max(o, s)
			}, l = _.get(a.key) ?? /* @__PURE__ */ new Map();
			l.set(n.index, c), _.set(a.key, l);
			let u = v.get(a.key) ?? /* @__PURE__ */ new Map();
			u.set(n.index, i), v.set(a.key, u);
		}
	}
	let y = (e) => {
		let n = f.get(e), r = f.get(e - 1);
		return n !== void 0 && r !== void 0 ? (r + n) / 2 : n === void 0 ? t.margin.left + a : n - Math.min(d / 2, 16);
	}, b = r.compactions.map((e) => {
		let t = Fu(e), n = t === null ? void 0 : f.get(t);
		return {
			compactionId: e.id,
			beforeModelCall: e.beforeModelCall,
			ownCall: n === void 0 ? null : t,
			x: n ?? y(e.beforeModelCall)
		};
	}), x = new Map(c ? [] : r.compactions.map((t) => [t.id, Vy(e, t, _)])), S = new Map([...x.values()].flatMap((e) => e.input ? [[e.input.itemId, e.input.callIndex]] : [])), ee = r.compactions.flatMap((e) => {
		let t = x.get(e.id);
		return !t || t.sourceCall === e.beforeModelCall - 1 ? [] : e.retainedItemIds.flatMap((n) => {
			let r = _.get(n)?.get(t.sourceCall), i = _.get(n)?.get(e.beforeModelCall);
			return r && i ? [{
				compaction: e,
				itemId: n,
				sourceCall: t.sourceCall,
				source: r,
				target: i
			}] : [];
		});
	}), C = /* @__PURE__ */ new Map();
	for (let e of ee) C.set(e.itemId, [...C.get(e.itemId) ?? [], e]);
	let w = [], T = [];
	if (c) for (let [n, i] of l) {
		let a = Gy(r.modelCalls.filter((t) => i.some((n) => e.contextSetByCall.get(t.index)?.has(n))).map((e) => e.index));
		for (let [e, r] of a.entries()) {
			let a = r.flatMap((e) => {
				let t = _.get(`kind:${n}`)?.get(e);
				return t ? [t] : [];
			});
			if (a.length === 0) continue;
			let o = Ky(a, d, t), s = Yy(o), c = s < t.minimumVisibleThickness, l = Hy(o, !1);
			w.push({
				key: `kind:${n}:${e}`,
				itemId: `kind:${n}`,
				groupKind: n,
				memberItemIds: [...i],
				valueByCall: v.get(`kind:${n}`),
				rangeIndex: e,
				startCall: r[0],
				endCall: r[r.length - 1],
				points: o,
				path: l,
				hitPath: l,
				isSubpixel: c,
				thinnest: s
			});
		}
	}
	else for (let n of r.contextItems) for (let [r, a] of n.presence.entries()) {
		let o = [];
		for (let e = a.startCall; e <= a.endCall; e += 1) {
			let t = _.get(n.id)?.get(e);
			t && o.push(t);
		}
		if (o.length === 0) continue;
		let s = !1, c = C.get(n.id) ?? [], l = c.some((e) => e.sourceCall === a.endCall);
		l && (s = !0);
		let u = (e.compactionBySourceId.get(n.id) ?? []).find((e) => x.get(e.id)?.sourceCall === a.endCall), f = u ? x.get(u.id)?.input ?? {
			itemId: u.summaryItemId,
			callIndex: u.beforeModelCall
		} : void 0, p = f && _.get(f.itemId)?.get(f.callIndex);
		if (p && (s = !0), f && !p) {
			let e = Wy(o[o.length - 1]);
			o = [...o, {
				callIndex: f.callIndex,
				x: y(f.callIndex),
				xBasis: {
					kind: "boundary",
					beforeModelCall: f.callIndex
				},
				y0: e,
				y1: e
			}], s = !0;
		}
		let m = (e.compactionsBySummaryId.get(n.id) ?? []).find((e) => e.beforeModelCall === a.startCall)?.beforeModelCall ?? (S.get(n.id) === a.startCall || c.some((e) => e.compaction.beforeModelCall === a.startCall) ? a.startCall : void 0);
		m !== void 0 && (o = [{
			...o[0],
			x: y(m),
			xBasis: {
				kind: "boundary",
				beforeModelCall: m
			}
		}, ...o], s = !0);
		let h = e.versionByItemId.get(n.id)?.nextId, g = h && r === n.presence.length - 1 && !u && i.get(h)?.firstModelCall === a.endCall + 1 ? _.get(h)?.get(a.endCall + 1) : void 0;
		g && h && (o = [...o, g], n.kind === "system" && T.push({
			key: `${h}:version`,
			itemId: h,
			callIndex: g.callIndex,
			x: g.x,
			y0: g.y0,
			y1: g.y1
		})), o = o.length === 1 && (p || l) ? [Ky(o, d, t)[0], o[0]] : Ky(o, d, t);
		let v = Yy(o), b = v < t.minimumVisibleThickness, ee = Hy(o, s);
		w.push({
			key: `${n.id}:${r}`,
			itemId: n.id,
			rangeIndex: r,
			startCall: a.startCall,
			endCall: a.endCall,
			points: o,
			path: ee,
			hitPath: ee,
			isSubpixel: b,
			thinnest: v,
			linear: s
		});
	}
	let E = Math.max(8, Math.min(d * .25, 24)), D = (e, t, n, r, i, a, o = "removed") => {
		let s = y(a);
		return {
			key: `${e.id}:${t}:${r}`,
			fromItemId: t,
			toItemId: r,
			compactionId: e.id,
			summaryItemId: e.summaryItemId,
			kind: o,
			targetBeforeModelCall: a,
			sourceX: n.x,
			sourceY: Wy(n),
			sourceY0: n.y0,
			sourceY1: n.y1,
			targetX: s,
			summaryY: Wy(i),
			summaryY0: i.y0,
			summaryY1: i.y1,
			...By(n.x, n.y0, n.y1, s, i.y0, i.y1, E)
		};
	}, te = c ? [] : r.compactions.flatMap((t) => {
		let n = _.get(t.summaryItemId)?.get(t.beforeModelCall);
		if (!n) return [];
		let r = x.get(t.id), i = r.input && {
			...r.input,
			point: _.get(r.input.itemId).get(r.input.callIndex)
		}, a = i ?? {
			itemId: t.summaryItemId,
			callIndex: t.beforeModelCall,
			point: n
		}, o = (e.incomingLineage.get(t.summaryItemId) ?? []).filter((e) => e.kind === "frameworkCompaction" && t.sourceItemIds.includes(e.from)).flatMap((e) => {
			let n = _.get(e.from)?.get(r.sourceCall);
			return n ? [D(t, e.from, n, a.itemId, a.point, a.callIndex)] : [];
		}), s = i ? [D(t, i.itemId, i.point, t.summaryItemId, n, t.beforeModelCall, "input")] : [], c = ee.filter((e) => e.compaction === t).map((e) => D(t, e.itemId, e.source, e.itemId, e.target, t.beforeModelCall, "kept"));
		return [
			...o,
			...s,
			...c
		];
	});
	return {
		chartUnit: r.displayWeightUnit,
		columns: u,
		ribbons: w,
		compactions: b,
		lineageConnectors: te,
		versionMarks: T,
		innerWidth: a,
		innerHeight: o,
		maxTotalDisplayWeight: p
	};
}
// src/lib/context-river/horizontal-projection.ts
function Zy(e, t, n, r) {
	let i = t - r.left - r.right, a = Math.max(0, n - r.left - r.right);
	if (a === 0 || i <= 0) return [];
	let o = a / i;
	return e.map((e) => ({
		...e,
		x: r.left + (e.x - r.left) * o
	}));
}
function Qy(e, t, n, r) {
	let i = Math.max(0, n - r.left - r.right), a = i / (t - r.left - r.right), o = r.left * (1 - a), s = `matrix(${a} 0 0 1 ${o} 0)`;
	if (i === 0) return {
		layout: {
			...e,
			innerWidth: i,
			columns: [],
			ribbons: [],
			compactions: [],
			lineageConnectors: [],
			versionMarks: [],
			maxTotalDisplayWeight: 0
		},
		scale: a,
		offset: o,
		transform: s
	};
	if (n === t) return {
		layout: e,
		scale: a,
		offset: o,
		transform: s
	};
	let c = Zy(e.columns, t, n, r), l = new Map(c.map((e) => [e.callIndex, e.x])), u = c.length > 1 ? i / (c.length - 1) : i, d = (e) => {
		let t = l.get(e), n = l.get(e - 1);
		return t !== void 0 && n !== void 0 ? (n + t) / 2 : t === void 0 ? r.left + i : t - Math.min(u / 2, 16);
	}, f = (e) => {
		if (e.xBasis?.kind === "boundary") return (d(e.xBasis.beforeModelCall) - o) / a;
		if (e.xBasis?.kind === "singleton") {
			let t = l.get(e.xBasis.callIndex) ?? r.left, i = Math.max(5, Math.min(u * .28, 18));
			return ((e.xBasis.side === -1 ? Math.max(r.left, t - i) : Math.min(n - r.right, t + i)) - o) / a;
		}
		return e.x;
	}, p = e.ribbons.map((e) => {
		let t = e.points[0], n = e.points[e.points.length - 1];
		if (!t || !n || Math.abs(f(t) - t.x) < 1e-8 && Math.abs(f(n) - n.x) < 1e-8) return e;
		let r = e.points.slice();
		r[0] = {
			...t,
			x: f(t)
		}, r[r.length - 1] = {
			...n,
			x: f(n)
		};
		let i = Hy(r, e.linear === !0);
		return {
			...e,
			points: r,
			path: i,
			hitPath: i
		};
	}), m = Math.max(8, Math.min(u * .25, 24)) / a, h = e.lineageConnectors.map((e) => {
		let t = (d(e.targetBeforeModelCall) - o) / a;
		return {
			...e,
			targetX: t,
			...By(e.sourceX, e.sourceY0, e.sourceY1, t, e.summaryY0, e.summaryY1, m)
		};
	});
	return {
		scale: a,
		offset: o,
		transform: s,
		layout: {
			...e,
			columns: c,
			ribbons: p,
			lineageConnectors: h,
			innerWidth: i,
			compactions: e.compactions.map((e) => ({
				...e,
				x: (e.ownCall === null ? void 0 : l.get(e.ownCall)) ?? d(e.beforeModelCall)
			}))
		}
	};
}
// src/lib/context-river/reveal.ts
function $y(e, t, n) {
	return !Number.isFinite(n.left) || !Number.isFinite(n.right) || n.right < n.left ? !1 : t.some((t) => {
		if (t.itemId !== e || t.points.length === 0) return !1;
		let r = 1e400, i = -1e400;
		for (let e of t.points) Number.isFinite(e.x) && (r = Math.min(r, e.x), i = Math.max(i, e.x));
		return i >= n.left && r <= n.right;
	});
}
function e2(e, t) {
	return e.some((e) => e.startCall <= t && t <= e.endCall);
}
function t2(e, t, n, r = null) {
	if (r !== null && e2(e, r)) return t.some((e) => e.callIndex === r) ? r : null;
	if (e.length === 0 || t.length === 0) return null;
	let i = Number.isFinite(n) ? n : r === null ? NaN : t.find((e) => e.callIndex === r)?.x ?? NaN;
	if (!Number.isFinite(i)) return null;
	let a = null;
	for (let n of t) {
		if (!e2(e, n.callIndex) || !Number.isFinite(n.x)) continue;
		let t = Math.abs(n.x - i);
		(a === null || t < a.distance) && (a = {
			...n,
			distance: t
		});
	}
	return a ? a.callIndex : null;
}
// src/lib/context-river/gestures.ts
function n2() {
	return {
		pointers: [],
		gesture: null,
		suppressClick: !1
	};
}
function r2(e, t) {
	return p2(e, t);
}
function i2(e, t) {
	return e.filter((e) => e.pointerId !== t);
}
function a2(e, t) {
	let n = t ? t.map((t) => e.find((e) => e.pointerId === t)) : e.slice(0, 2);
	if (n.length < 2 || n.some((e) => e === void 0)) return null;
	let r = n[0], i = n[1];
	return {
		x: (r.x + i.x) / 2,
		y: (r.y + i.y) / 2
	};
}
function o2(e, t, n) {
	if (t.pointerType === "mouse" && t.button !== 0 && t.button !== 1) return {
		state: e,
		effects: []
	};
	let r = p2(e.pointers, t), i = {
		...e,
		pointers: r,
		suppressClick: !1
	};
	if (e.gesture?.kind === "pinch") return {
		state: i,
		effects: [{
			kind: "capture",
			pointerIds: [t.pointerId]
		}]
	};
	if (r.length >= 2) {
		let e = r[0], t = r[1], a = n.pinchAnchor ? {
			kind: "pinch",
			pointerIds: [e.pointerId, t.pointerId],
			startDistance: Math.max(1, m2(e, t)),
			startSpacing: n.callSpacing,
			anchor: n.pinchAnchor
		} : null;
		return {
			state: {
				...i,
				gesture: a
			},
			effects: [
				{ kind: "clear-requested-range" },
				{ kind: "clear-selection" },
				{
					kind: "capture",
					pointerIds: r.map((e) => e.pointerId)
				}
			]
		};
	}
	let a = n.spaceHeld || t.shiftKey || t.pointerType === "mouse" && t.button === 1, o = {
		kind: a ? "pan" : "candidate",
		pointerId: t.pointerId,
		startX: t.x,
		startY: t.y,
		currentX: t.x,
		scrollLeft: n.scrollLeft
	};
	return {
		state: {
			...i,
			gesture: o
		},
		effects: a ? [
			{ kind: "clear-requested-range" },
			{
				kind: "capture",
				pointerIds: [t.pointerId]
			},
			{ kind: "prevent-default" }
		] : []
	};
}
function s2(e, t, n) {
	if (!e.pointers.some((e) => e.pointerId === t.pointerId)) return {
		state: e,
		effects: []
	};
	let r = p2(e.pointers, t), i = {
		...e,
		pointers: r
	}, a = e.gesture;
	if (!a) return {
		state: i,
		effects: []
	};
	if (a.kind === "pinch") {
		if (!a.pointerIds.includes(t.pointerId)) return {
			state: i,
			effects: []
		};
		let e = r.find((e) => e.pointerId === a.pointerIds[0]), n = r.find((e) => e.pointerId === a.pointerIds[1]);
		if (!e || !n) return {
			state: {
				...i,
				gesture: null
			},
			effects: []
		};
		let o = a2(r, a.pointerIds);
		return o ? {
			state: i,
			effects: [{
				kind: "pinch-zoom",
				centerX: o.x,
				distance: Math.max(1, m2(e, n)),
				startDistance: a.startDistance,
				startSpacing: a.startSpacing,
				anchor: a.anchor
			}]
		} : {
			state: {
				...i,
				gesture: null
			},
			effects: []
		};
	}
	if (a.pointerId !== t.pointerId) return {
		state: i,
		effects: []
	};
	let o = {
		...a,
		currentX: t.x
	};
	if (o.kind === "candidate") {
		let e = t.x - o.startX, r = t.y - o.startY;
		if (Math.abs(e) < n.dragThreshold && Math.abs(r) < n.dragThreshold) return {
			state: {
				...i,
				gesture: o
			},
			effects: []
		};
		if (Math.abs(e) > Math.abs(r) * 1.2) {
			let e = {
				...o,
				kind: "range"
			};
			return {
				state: {
					...i,
					gesture: e
				},
				effects: [{
					kind: "capture",
					pointerIds: [t.pointerId]
				}, {
					kind: "selection",
					startX: e.startX,
					currentX: t.x
				}]
			};
		}
		return {
			state: {
				...i,
				gesture: {
					...o,
					kind: "cancel"
				}
			},
			effects: [{
				kind: "capture",
				pointerIds: [t.pointerId]
			}]
		};
	}
	return o.kind === "range" ? {
		state: {
			...i,
			gesture: o
		},
		effects: [{
			kind: "selection",
			startX: o.startX,
			currentX: t.x
		}]
	} : o.kind === "pan" ? {
		state: {
			...i,
			gesture: o
		},
		effects: [{
			kind: "scroll",
			scrollLeft: o.scrollLeft - (t.x - o.startX)
		}]
	} : {
		state: {
			...i,
			gesture: o
		},
		effects: []
	};
}
function c2(e, t, n) {
	if (!e.pointers.some((e) => e.pointerId === t)) return {
		state: e,
		effects: []
	};
	let r = i2(e.pointers, t), i = [{ kind: "clear-selection" }], a = e.gesture, o = a, s = e.suppressClick;
	if (a?.kind === "pinch") {
		if (s = !0, i.push({ kind: "suppress-click" }), a.pointerIds.includes(t)) {
			let e = a2(r);
			o = r.length >= 2 && e && n.pinchAnchor ? {
				kind: "pinch",
				pointerIds: [r[0].pointerId, r[1].pointerId],
				startDistance: Math.max(1, m2(r[0], r[1])),
				startSpacing: n.callSpacing,
				anchor: n.pinchAnchor
			} : null;
		}
	} else a?.pointerId === t && (a.kind === "range" ? (i.push({
		kind: "zoom-range",
		startX: a.startX,
		endX: n.clientX
	}), i.push({ kind: "suppress-click" }), s = !0) : (a.kind === "pan" || a.kind === "cancel") && (i.push({ kind: "suppress-click" }), s = !0), o = null);
	return {
		state: {
			pointers: r,
			gesture: o,
			suppressClick: s
		},
		effects: i
	};
}
function l2(e, t) {
	return e.pointers.some((e) => e.pointerId === t) ? {
		state: n2(),
		effects: [{ kind: "clear-selection" }, {
			kind: "release",
			pointerIds: e.pointers.map((e) => e.pointerId)
		}]
	} : {
		state: e,
		effects: []
	};
}
function u2(e) {
	return e.pointers.length === 0 && e.gesture === null ? {
		state: n2(),
		effects: []
	} : {
		state: n2(),
		effects: [{ kind: "clear-selection" }, {
			kind: "release",
			pointerIds: e.pointers.map((e) => e.pointerId)
		}]
	};
}
function d2(e) {
	return e.suppressClick ? {
		state: {
			...e,
			suppressClick: !1
		},
		suppressed: !0
	} : {
		state: e,
		suppressed: !1
	};
}
function f2(e) {
	return e.suppressClick ? {
		...e,
		suppressClick: !1
	} : e;
}
function p2(e, t) {
	let n = e.findIndex((e) => e.pointerId === t.pointerId);
	return n < 0 ? [...e, t] : e.map((e, r) => r === n ? t : e);
}
function m2(e, t) {
	return Math.hypot(t.x - e.x, t.y - e.y);
}
// src/lib/context-river/ContextRiver.svelte
var h2 = 0, g2 = /* @__PURE__ */ W("<div class=\"vertical-axis-margin-cover svelte-13ao2q1\"></div>"), _2 = /* @__PURE__ */ W("<span> </span>"), v2 = /* @__PURE__ */ da("<path fill=\"black\" vector-effect=\"non-scaling-stroke\"></path>"), y2 = /* @__PURE__ */ da("<path fill=\"black\"></path>"), b2 = /* @__PURE__ */ da("<pattern width=\"8\" height=\"8\" patternUnits=\"userSpaceOnUse\"><rect width=\"8\" height=\"8\" fill=\"var(--input-gap-base)\" opacity=\".08\"></rect><path d=\"M-2 2L2-2M0 8L8 0M6 10L10 6\" stroke=\"var(--input-gap)\" stroke-width=\"1\" opacity=\".45\"></path></pattern><mask maskUnits=\"userSpaceOnUse\" style=\"mask-type:luminance\"><rect fill=\"white\"></rect><g><!><!></g></mask>", 1), x2 = /* @__PURE__ */ da("<linearGradient gradientUnits=\"userSpaceOnUse\"><stop offset=\"0%\"></stop><stop offset=\"100%\"></stop></linearGradient>"), S2 = /* @__PURE__ */ da("<line class=\"weight-gridline svelte-13ao2q1\"></line>"), C2 = /* @__PURE__ */ da("<line class=\"column-guide svelte-13ao2q1\"></line>"), w2 = /* @__PURE__ */ da("<g class=\"compaction-marker svelte-13ao2q1\"><title> </title><line class=\"svelte-13ao2q1\"></line><text class=\"svelte-13ao2q1\"> </text></g>"), T2 = /* @__PURE__ */ da("<path class=\"compaction-merge svelte-13ao2q1\" aria-hidden=\"true\"></path>"), E2 = /* @__PURE__ */ da("<title> </title>"), D2 = /* @__PURE__ */ da("<g><path vector-effect=\"non-scaling-stroke\"></path><path class=\"ribbon-hit svelte-13ao2q1\" vector-effect=\"non-scaling-stroke\" pointer-events=\"fill\" role=\"button\"><!></path></g>"), O2 = /* @__PURE__ */ da("<path class=\"unreconciled-input\"></path>"), k2 = /* @__PURE__ */ da("<!><path class=\"reported-input-line svelte-13ao2q1\"></path>", 1), A2 = /* @__PURE__ */ da("<g class=\"reported-input-overlay svelte-13ao2q1\" aria-hidden=\"true\" data-testid=\"reported-input-overlay\"></g>"), j2 = /* @__PURE__ */ da("<rect class=\"turn-shading svelte-13ao2q1\"></rect>"), M2 = /* @__PURE__ */ da("<line class=\"turn-boundary svelte-13ao2q1\"></line>"), N2 = /* @__PURE__ */ da("<g role=\"button\"><rect width=\"44\" height=\"38\" class=\"svelte-13ao2q1\"></rect><text text-anchor=\"middle\" class=\"svelte-13ao2q1\"> </text></g>"), P2 = /* @__PURE__ */ da("<rect class=\"turn-boundary-hit svelte-13ao2q1\" height=\"10\"><title> </title></rect>"), F2 = /* @__PURE__ */ da("<path class=\"lineage-connector visible svelte-13ao2q1\" vector-effect=\"non-scaling-stroke\"></path>"), I2 = /* @__PURE__ */ da("<path></path><!>", 1), L2 = /* @__PURE__ */ da("<path class=\"emphasis-edge svelte-13ao2q1\" stroke-width=\"3.5\" vector-effect=\"non-scaling-stroke\"></path><path class=\"ribbon-emphasis hovered svelte-13ao2q1\" vector-effect=\"non-scaling-stroke\"></path>", 1), R2 = /* @__PURE__ */ da("<path class=\"emphasis-edge svelte-13ao2q1\" stroke-width=\"4.5\" vector-effect=\"non-scaling-stroke\"></path><path class=\"ribbon-emphasis selected svelte-13ao2q1\" vector-effect=\"non-scaling-stroke\"></path>", 1), z2 = /* @__PURE__ */ da("<line class=\"version-mark svelte-13ao2q1\" vector-effect=\"non-scaling-stroke\"></line>"), B2 = /* @__PURE__ */ da("<rect class=\"zoom-selection svelte-13ao2q1\"></rect>"), V2 = /* @__PURE__ */ da("<line class=\"turn-edge svelte-13ao2q1\"></line>"), H2 = /* @__PURE__ */ da("<line class=\"crosshair svelte-13ao2q1\"></line>"), U2 = /* @__PURE__ */ da("<line class=\"pin-line svelte-13ao2q1\"></line>"), W2 = /* @__PURE__ */ W("<div role=\"status\"><strong class=\"svelte-13ao2q1\"> </strong> <span> </span> <span> </span></div>"), G2 = /* @__PURE__ */ W("<span class=\"svelte-13ao2q1\"><i class=\"svelte-13ao2q1\"></i> </span>"), K2 = /* @__PURE__ */ W("<div class=\"group-type-legend svelte-13ao2q1\" role=\"group\" aria-label=\"Item type legend\"><strong class=\"svelte-13ao2q1\">Item types</strong> <!></div>"), q2 = /* @__PURE__ */ W("<span class=\"svelte-13ao2q1\"><i class=\"input-gap-key svelte-13ao2q1\"></i>Unreconciled input<!></span>"), J2 = /* @__PURE__ */ W("<span class=\"input-comparison-readout svelte-13ao2q1\"> <!> tokens</span>"), Y2 = /* @__PURE__ */ W("<span class=\"input-comparison-readout svelte-13ao2q1\"> </span>"), X2 = /* @__PURE__ */ W("<span class=\"input-comparison-readout svelte-13ao2q1\">Hover or pin a call to compare its estimated and reported input.</span>"), Z2 = /* @__PURE__ */ W("<div class=\"input-reference-legend svelte-13ao2q1\" role=\"group\" aria-label=\"Input reference legend\"><span class=\"svelte-13ao2q1\"><i class=\"input-reference-key svelte-13ao2q1\"></i>Reported input</span> <!> <!></div>"), Q2 = /* @__PURE__ */ W("<div class=\"economics-readout svelte-13ao2q1\" aria-label=\"Cache &amp; cost call readout\"> </div>"), $2 = /* @__PURE__ */ W("<div class=\"vertical-scale-controls svelte-13ao2q1\"><div class=\"toggle-group svelte-13ao2q1\" role=\"group\" aria-label=\"Vertical scale\"><span class=\"toggle-label\">Vertical scale</span> <button type=\"button\">Session scale</button> <button type=\"button\">Visible calls</button></div> <div class=\"toggle-group svelte-13ao2q1\" role=\"group\" aria-label=\"River display\"><span class=\"toggle-label\">Display</span> <button type=\"button\">Items</button> <button type=\"button\">Item types</button></div></div> <div class=\"chart-frame svelte-13ao2q1\"><div class=\"chart-plot svelte-13ao2q1\"><!> <div class=\"vertical-axis-overlay svelte-13ao2q1\" role=\"img\"></div> <div class=\"river-scroll svelte-13ao2q1\" data-testid=\"river-host\" role=\"application\" tabindex=\"0\" aria-label=\"Context River\" aria-describedby=\"context-river-description\"><span id=\"context-river-description\" class=\"sr-only\"> </span> <div class=\"river-canvas svelte-13ao2q1\"><svg class=\"river-plot svelte-13ao2q1\"><defs><!><!><pattern id=\"unknown-geometry\" width=\"8\" height=\"8\" patternUnits=\"userSpaceOnUse\"><rect width=\"8\" height=\"8\" fill=\"var(--unknown-fill)\"></rect><path d=\"M0 0V8\" stroke=\"var(--unknown-mark)\" stroke-width=\"2\" opacity=\".65\"></path></pattern></defs><rect class=\"plot-background svelte-13ao2q1\"></rect><!><!><!><g data-testid=\"river-ribbon-geometry\"><!><!></g><!></svg> <svg class=\"river-overlay svelte-13ao2q1\"><!><!><!><!><g aria-hidden=\"true\"><!><!><!><!></g><!><!><!><!></svg></div> <!> <!> <!> <!> <!></div></div> <!> <!> <!></div>", 1), e4 = {
	hash: "svelte-13ao2q1",
	code: ".vertical-scale-controls.svelte-13ao2q1 {display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:6px 0 10px;color:var(--secondary);font-size:var(--text-md);}.vertical-scale-controls.svelte-13ao2q1 > .toggle-group:where(.svelte-13ao2q1) {white-space:nowrap;}.chart-frame.svelte-13ao2q1 {position:relative;max-width:100%;container:river-chart / inline-size;}.group-type-legend.svelte-13ao2q1 {position:sticky;left:0;display:flex;flex-wrap:wrap;align-items:center;gap:5px 12px;width:100%;margin:6px 0 0;padding-left:var(--plot-left);color:var(--text);font-size:var(--text-sm);}.group-type-legend.svelte-13ao2q1 strong:where(.svelte-13ao2q1) {color:var(--text-strong);}.group-type-legend.svelte-13ao2q1 span:where(.svelte-13ao2q1) {display:inline-flex;align-items:center;gap:4px;}.group-type-legend.svelte-13ao2q1 i:where(.svelte-13ao2q1) {width:10px;height:10px;border-radius:var(--radius-small);border:1px solid var(--swatch-border);}.group-hover-card.svelte-13ao2q1 {position:absolute;z-index:4;display:grid;gap:2px;width:max-content;max-width:240px;padding:6px 9px;border:1px solid var(--separator);border-left:3px solid var(--group-color);border-radius:var(--control-radius);background:var(--plot);color:var(--text);font-size:var(--text-sm);box-shadow:0 6px 18px var(--shadow);pointer-events:none;transform:translate(14px, 14px);}.group-hover-card.flip.svelte-13ao2q1 {transform:translate(calc(-100% - 14px), 14px);}.group-hover-card.svelte-13ao2q1 strong:where(.svelte-13ao2q1) {color:var(--text-strong);}.chart-plot.svelte-13ao2q1 {position:relative;min-width:0;max-width:100%;}.economics-readout.svelte-13ao2q1 {min-height:28px;padding:0.45rem 0 0 var(--plot-left);color:var(--secondary);font-size:var(--text-sm);font-variant-numeric:tabular-nums;overflow-wrap:anywhere;}.vertical-axis-overlay.svelte-13ao2q1 {position:absolute;z-index:2;left:0;width:var(--plot-left);border-right:1px solid var(--control-border);background:var(--plot);pointer-events:none;}.vertical-axis-margin-cover.svelte-13ao2q1 {position:absolute;z-index:2;top:0;left:0;width:var(--plot-left);border-radius:var(--radius) 0 0 var(--radius);background:var(--plot);pointer-events:none;}.vertical-axis-tick.svelte-13ao2q1 {position:absolute;right:5px;color:var(--text);font-size:10px;line-height:1;white-space:nowrap;transform:translateY(-50%);}.vertical-axis-tick.top.svelte-13ao2q1 {transform:none;}.vertical-axis-tick.bottom.svelte-13ao2q1 {transform:translateY(-100%);}.river-scroll.svelte-13ao2q1 {overflow-x:auto;max-width:100%;overscroll-behavior-x:contain;scrollbar-color:var(--control-border) var(--plot);scrollbar-width:thin;outline:none;user-select:none;-webkit-user-select:none;}.river-scroll.svelte-13ao2q1:focus-visible {outline:2px solid var(--accent);outline-offset:2px;}.river-scroll.svelte-13ao2q1::-webkit-scrollbar {height:9px;}.river-scroll.svelte-13ao2q1::-webkit-scrollbar-track {background:var(--plot);border-radius:var(--control-radius);}.river-scroll.svelte-13ao2q1::-webkit-scrollbar-thumb {background:var(--control-border);border:2px solid var(--plot);border-radius:var(--control-radius);}svg.svelte-13ao2q1 {display:block;background:var(--plot);border-radius:var(--radius);touch-action:pan-y;}.plot-background.svelte-13ao2q1 {fill:var(--plot);}.weight-gridline.svelte-13ao2q1 {stroke:var(--separator);stroke-width:0.75;opacity:0.72;pointer-events:none;}.column-guide.svelte-13ao2q1 {stroke:var(--chart-guide);stroke-width:1;pointer-events:none;}.river-overlay.svelte-13ao2q1 .call-target:where(.svelte-13ao2q1) {pointer-events:all;}.turn-shading.svelte-13ao2q1 {fill:var(--selected-surface);}.turn-boundary.svelte-13ao2q1 {stroke:var(--secondary);stroke-width:1;opacity:0.75;}.turn-boundary-hit.svelte-13ao2q1 {fill:transparent;pointer-events:all;}.call-target.svelte-13ao2q1 {cursor:pointer;color:var(--secondary);}.call-target.svelte-13ao2q1 rect:where(.svelte-13ao2q1) {fill:transparent;}.call-target.svelte-13ao2q1 text:where(.svelte-13ao2q1) {fill:currentColor;font-size:var(--text-sm);}.call-target.svelte-13ao2q1:hover,\n  .call-target.svelte-13ao2q1:focus-visible,\n  .call-target.pinned.svelte-13ao2q1 {color:var(--text-strong);outline:none;}.call-target.svelte-13ao2q1:focus-visible rect:where(.svelte-13ao2q1) {stroke:var(--selection);stroke-width:2;}.call-target.condensed.svelte-13ao2q1 {pointer-events:none;}.call-target.condensed.svelte-13ao2q1:focus-visible {pointer-events:all;}.compaction-marker.svelte-13ao2q1 {pointer-events:none;}.compaction-marker.svelte-13ao2q1 line:where(.svelte-13ao2q1) {stroke:var(--compaction);stroke-width:1.5;stroke-dasharray:6 5;}.compaction-marker.svelte-13ao2q1 text:where(.svelte-13ao2q1) {fill:var(--compaction-text);font-size:10px;font-weight:700;letter-spacing:0.08em;}.reported-input-overlay.svelte-13ao2q1 {pointer-events:none;}.reported-input-line.svelte-13ao2q1 {fill:none;stroke:var(--secondary);stroke-width:1.5;stroke-dasharray:5 4;pointer-events:none;}.input-reference-legend.svelte-13ao2q1 {position:sticky;left:0;width:100%;display:flex;flex-wrap:wrap;align-items:center;gap:0.35rem 1rem;padding:0.45rem 0 0.45rem var(--plot-left);color:var(--secondary);font-size:var(--text-sm);}.input-reference-legend.svelte-13ao2q1 span:where(.svelte-13ao2q1) {display:inline-flex;align-items:center;gap:0.4rem;}.input-reference-legend.svelte-13ao2q1 i:where(.svelte-13ao2q1) {display:inline-block;width:18px;height:10px;flex-shrink:0;}.input-reference-key.svelte-13ao2q1 {border-top:2px dashed var(--secondary);margin-top:8px;}.input-gap-key.svelte-13ao2q1 {background:repeating-linear-gradient(\n      135deg,\n      transparent 0 4px,\n      color-mix(in srgb, var(--input-gap) 46%, transparent) 4px 5px\n    );border:1px solid color-mix(in srgb, var(--input-gap-base) 34%, transparent);}.input-comparison-readout.svelte-13ao2q1 {flex-basis:100%;}\n\n  /* Hover and selection never restyle ribbons: that would re-rasterise every\n     ribbon. Emphasis is drawn in .river-overlay instead. */.river-canvas.svelte-13ao2q1 {position:relative;}\n  /* Composite the overlay, not the ribbon SVG: promoting the ribbon SVG changes\n     how Chrome hit-tests sub-pixel ribbons. */.river-overlay.svelte-13ao2q1 {position:absolute;top:0;left:0;background:none;pointer-events:none;will-change:transform;}.ribbon.svelte-13ao2q1 {pointer-events:none;fill-opacity:0.88;stroke-opacity:0.88;}.ribbon-group.unknown.svelte-13ao2q1 .ribbon:where(.svelte-13ao2q1) {fill-opacity:0.92;}.emphasis-edge.svelte-13ao2q1 {fill:none;stroke:var(--plot);}.ribbon-emphasis.svelte-13ao2q1 {fill-opacity:1;}.ribbon-emphasis.hovered.svelte-13ao2q1 {stroke:var(--selection-soft);stroke-width:1.5;}.ribbon-emphasis.selected.svelte-13ao2q1 {stroke:var(--selection);stroke-width:2.5;}.ribbon.subpixel.svelte-13ao2q1 {paint-order:stroke;}.ribbon-hit.svelte-13ao2q1 {fill:transparent;stroke:transparent;stroke-width:0;cursor:pointer;pointer-events:fill;\n    /* The browser draws its focus ring around the path before the horizontal zoom\n       scales it, which stretches the ring's rounded ends far past the ribbon. The\n       :focus-visible stroke below marks keyboard focus instead. */outline:none;}.ribbon-hit.svelte-13ao2q1:focus-visible {stroke:var(--selection-focus);stroke-width:3;outline:none;}.compaction-merge.svelte-13ao2q1 {opacity:0.4;pointer-events:none;}\n  /* This overlays a 0.4 base merge, giving about 0.5 combined opacity for the summary and 0.8 for a source. */.compaction-merge-emphasis.svelte-13ao2q1 {opacity:0.15;}.compaction-merge-emphasis.emphasized.svelte-13ao2q1 {opacity:0.65;}.version-mark.svelte-13ao2q1 {stroke:var(--selection);stroke-width:1.5;opacity:0.8;}.lineage-connector.svelte-13ao2q1 {fill:none;stroke:var(--selection);stroke-width:1.5;stroke-dasharray:4 4;opacity:0.88;}.turn-edge.svelte-13ao2q1 {stroke:var(--secondary);stroke-width:1;opacity:0.45;pointer-events:none;}.crosshair.svelte-13ao2q1 {stroke:var(--secondary);stroke-width:1;stroke-dasharray:4 4;pointer-events:none;}.pin-line.svelte-13ao2q1 {stroke:var(--selection);stroke-width:2;pointer-events:none;}.zoom-selection.svelte-13ao2q1 {fill:color-mix(in srgb, var(--accent) 20%, transparent);stroke:var(--accent);stroke-width:1.5;stroke-dasharray:4 3;pointer-events:none;}"
};
function t4(e, t) {
	Xe(t, !0), Ja(e, e4);
	let n = () => Bo(o, "$threadLabels", i), r = () => Bo(Js, "$activePalette", i), [i, a] = Vo(), { labels: o } = Ko(), s = (...e) => Jo(Yc(...e), n()), c = `compaction-merge-${h2++}`, l = 0, u = X(t, "pinnedCallIndex", 3, null), d = X(t, "hoveredCallIndex", 3, null), f = X(t, "selectedItemId", 3, null), p = X(t, "hoveredItemId", 3, null), m = X(t, "navigationCommand", 3, null), h = X(t, "isVisible", 3, !0), g = X(t, "onViewportChange", 3, () => {}), _ = X(t, "onNavigationSettled", 3, () => {}), v = X(t, "onSelectionVisibility", 3, () => {}), y = X(t, "consumeUnhandledEscape", 3, !0), b = X(t, "preferences", 23, ts), x = X(t, "onPreferencesChange", 3, () => {}), S = null, ee = /* @__PURE__ */ F(void 0), C = /* @__PURE__ */ F(void 0);
	function w(e) {
		b(e), x()(e);
	}
	function T(e) {
		fn(e.river.verticalScale), H(ce) !== e.river.display && Jn(!1), I(ce, e.river.display, !0);
		let t = e.economics.expanded ? e.economics.lastMode : "off";
		if (t === "off" && H(ue) !== "off") {
			let e = Zo(O).activeElement, t = e instanceof Node && (H(C)?.contains(e) || O?.querySelector(".economics-track-svg")?.contains(e) || H(ye)?.contains(e));
			$n(!1), j.cancel(), I(de, ""), I(fe, null), I(ve, ""), t && H(ee)?.focus();
		}
		I(le, e.economics.cacheView, !0), I(ue, t, !0);
	}
	function E(e) {
		w({
			...b(),
			river: {
				...b().river,
				display: e
			}
		});
	}
	function D(e) {
		w({
			...b(),
			river: {
				...b().river,
				verticalScale: e
			}
		});
	}
	function te(e) {
		w({
			...b(),
			economics: {
				...b().economics,
				cacheView: e
			}
		});
	}
	let O, k, ne, A = /* @__PURE__ */ F(960), re = /* @__PURE__ */ F(!1), ie = /* @__PURE__ */ F(0), ae = /* @__PURE__ */ F(0), oe = /* @__PURE__ */ F(0), se = /* @__PURE__ */ F("session"), ce = /* @__PURE__ */ F("items"), le = /* @__PURE__ */ F("tokens"), ue = /* @__PURE__ */ F("off"), de = /* @__PURE__ */ F(""), fe = /* @__PURE__ */ F(null), pe = /* @__PURE__ */ F(null), me = null, he = k_(), j = k_(), ge = /* @__PURE__ */ F(null), _e, ve = /* @__PURE__ */ F(""), ye = /* @__PURE__ */ F(null), xe = /* @__PURE__ */ F(null), Se = /* @__PURE__ */ F(null), Ce = /* @__PURE__ */ F(null), we = /* @__PURE__ */ F(null), Te = "", Ee = 960, De = null, Oe = "", ke = "", Ae = [], je = /* @__PURE__ */ F(null), Me = null, Ne = /* @__PURE__ */ F(null), Pe = n2(), Fe = null, Ie = !1, Le = !0, N = {
		top: 36,
		right: 24,
		bottom: 54,
		left: 42
	}, Re = 1.5, ze = {
		maxWeight: 0,
		visibleCallCount: 0,
		usesInterpolatedEdge: !1
	};
	function Be() {
		Me = null, h() ? O && O.clientWidth > 0 && (I(A, O.clientWidth, !0), I(re, !0), dn()) : (he.cancel(), j.cancel(), Bn(), t.onHoverCall(null), t.onHoverItem(null), H(fe) && $n(!1));
	}
	let Ve = /* @__PURE__ */ F(null), He = /* @__PURE__ */ P(() => zf(t.indexed.analysis.economics.costBasis, t.indexed.analysis.session.source)), Ue = /* @__PURE__ */ P(() => H(pe) ? H(pe).memberIds.slice(0, 12).map((e) => s(t.indexed.itemById.get(e), e)) : []), We = /* @__PURE__ */ P(() => JSON.stringify(t.indexed.analysis.modelCalls.map((e) => [e.index, e.sourceRecordId]))), Ge = /* @__PURE__ */ P(() => t.indexed.analysis.modelCalls.length), Ke = /* @__PURE__ */ P(() => Math.max(1, H(A) - N.left - N.right)), qe = /* @__PURE__ */ P(() => H(Ge) > 1 ? H(Ke) / (H(Ge) - 1) : 0), Je = /* @__PURE__ */ P(() => Math.max(H(Se) ?? H(qe), H(qe))), Ye = /* @__PURE__ */ P(() => H(Ge) > 1 && H(Se) !== null ? Math.max(H(A), N.left + N.right + (H(Ge) - 1) * H(Se)) : Math.max(1, H(A))), Qe = /* @__PURE__ */ P(() => Jy(t.indexed, 960, N)), $e = /* @__PURE__ */ P(() => sf(t.indexed, H(Qe))), et = /* @__PURE__ */ P(() => lf(H(Qe), H($e))), tt = /* @__PURE__ */ P(() => Math.max(0, ...H(et).map((e) => e.totalDisplayWeight))), nt = /* @__PURE__ */ P(() => Zy(H(et), 960, H(Ye), N)), rt = /* @__PURE__ */ P(() => Math.max(N.left, H(ie) - H(oe))), it = /* @__PURE__ */ P(() => Math.min(H(Ye) - N.right, H(ie) - H(oe) + H(A))), at = /* @__PURE__ */ P(() => H(ae) - H(oe) > 0), ot = /* @__PURE__ */ P(() => Math.max(N.left, H(ae) - H(oe))), st = /* @__PURE__ */ P(() => Math.min(H(Ye) - N.right, H(ae) - H(oe) + H(A))), ct = /* @__PURE__ */ P(() => Xy(t.indexed, {
		width: 960,
		height: 500,
		margin: N,
		minimumVisibleThickness: 1,
		verticalDomainMax: H($e).size > 0 ? H(tt) : void 0,
		groupByKind: H(ce) === "itemTypes"
	}, H(Qe))), lt = /* @__PURE__ */ P(() => Qy(H(ct), 960, H(Ye), N)), ut = /* @__PURE__ */ P(() => H(lt).layout), dt = /* @__PURE__ */ P(() => f() === null || !H(re) || !h() ? null : {
		itemId: f(),
		visible: _r(f(), H(ce), H(ut).ribbons, {
			left: (H(ot) - H(lt).offset) / (H(lt).scale || 1),
			right: (H(st) - H(lt).offset) / (H(lt).scale || 1)
		})
	}), ft = /* @__PURE__ */ P(() => JSON.stringify(H(dt))), pt = /* @__PURE__ */ P(() => H(se) === "visible" ? W_(H(nt), H(rt), H(it)) : ze), mt = /* @__PURE__ */ P(() => Math.max(1, H($e).size > 0 ? H(tt) : H(ct).maxTotalDisplayWeight)), ht = /* @__PURE__ */ P(() => H(se) === "visible" ? H(mt) / Math.max(1, H(pt).maxWeight) : 1), gt = /* @__PURE__ */ P(() => (500 - N.bottom) * (1 - H(ht))), _t = /* @__PURE__ */ P(() => H(ht) === 1 ? H(lt).transform : `${H(lt).transform} matrix(1 0 0 ${H(ht)} 0 ${H(gt)})`), vt = /* @__PURE__ */ P(() => Sp(t.indexed.analysis)), yt = /* @__PURE__ */ P(() => H(se) === "visible" ? H(pt).maxWeight : H(tt)), bt = /* @__PURE__ */ P(() => Math.max(1, H(yt))), xt = /* @__PURE__ */ P(() => uf(t.indexed)), St = /* @__PURE__ */ P(() => df(H(ut).columns, H($e), {
		width: H(Ye),
		height: 500,
		margin: N,
		minimumVisibleThickness: 1
	}, H(bt), H(xt))), Ct = /* @__PURE__ */ P(() => [...H($e).values()].some((e) => e.gap > 0)), wt = /* @__PURE__ */ P(() => H($e).get(u() ?? d() ?? -1)), Tt = /* @__PURE__ */ P(() => G_(H(yt))), Et = /* @__PURE__ */ P(() => H(Tt).map((e, t) => ({
		value: e,
		position: t,
		y: N.top + H(ut).innerHeight * (1 - e / H(bt)),
		percent: Math.max(0, Math.min(100, 100 * (1 - e / H(bt))))
	}))), Dt = /* @__PURE__ */ P(() => t.indexed.analysis.displayWeightUnit === "unavailable" ? "structural placeholder stack weight (token geometry unavailable)" : sc(t.indexed.analysis.displayWeightUnit)), Ot = /* @__PURE__ */ P(() => H(se) === "session" ? `Session-wide scale in ${H(Dt)}. Ribbon heights remain comparable across the session.` : `${H(pt).visibleCallCount} visible call markers in ${H(Dt)}. Viewport edges are interpolated where needed; ribbon heights change as you pan or zoom.`), kt = /* @__PURE__ */ P(() => `Vertical axis. ${H(Ot)} Tick values: ${H(Tt).map(Y_).join(", ")}.`), At = /* @__PURE__ */ P(() => (t.indexed.analysis.turns ?? []).flatMap((e) => {
		let t = H(ut).columns.findIndex((t) => t.callIndex === e.firstCall), n = H(ut).columns.findIndex((t) => t.callIndex === e.lastCall);
		if (t < 0 || n < 0) return [];
		let r = H(ut).columns[t].x, i = H(ut).columns[n].x, a = H(ut).columns[n + 1]?.x;
		return [{
			turn: e,
			start: r,
			shadeEnd: a ?? Math.max(i, r + 12),
			nextBoundary: a
		}];
	})), jt = /* @__PURE__ */ P(() => u() === null ? null : H(At).find(({ turn: e }) => u() >= e.firstCall && u() <= e.lastCall) ?? null), Mt = /* @__PURE__ */ P(() => f0(H(At).map((e) => e.start), H(ot), H(st), 3) ? H(At) : H(jt) ? [H(jt)] : []), Nt = /* @__PURE__ */ P(() => H(Mt).map((e, t) => {
		let n = H(Mt)[t - 1], r = H(Mt)[t + 1];
		return {
			region: e,
			left: n ? Math.max(e.start - 5, (n.start + e.start) / 2) : e.start - 5,
			right: r ? Math.min(e.start + 5, (e.start + r.start) / 2) : e.start + 5
		};
	})), Pt = /* @__PURE__ */ P(() => new Map(H(ut).columns.map((e) => [e.callIndex, e]))), Ft = /* @__PURE__ */ P(() => new Map(H(ut).ribbons.filter((e) => e.groupKind === void 0).map((e) => [e.itemId, e]))), It = /* @__PURE__ */ P(() => p() === null ? null : H(Ft).get(p()) ?? null), Lt = /* @__PURE__ */ P(() => f() === null ? null : H(Ft).get(f()) ?? null), Rt = /* @__PURE__ */ P(() => f() ?? p()), zt = /* @__PURE__ */ P(() => new Map(H(ut).ribbons.map((e) => [e.key, e]))), Bt = /* @__PURE__ */ P(() => H(ut).ribbons.reduce((e, t) => {
		let n = e.get(t.itemId);
		return n ? n.push(t) : e.set(t.itemId, [t]), e;
	}, /* @__PURE__ */ new Map())), Vt = /* @__PURE__ */ P(() => H(Ve) !== null && H(zt).has(H(Ve)) ? H(Ve) : H(Lt)?.key ?? H(ut).ribbons[0]?.key ?? null), Ht = /* @__PURE__ */ P(() => d0(H(ut).columns, 52, u())), Ut = /* @__PURE__ */ P(() => [...H(Ht)].map((e) => H(ut).columns[e]?.callIndex)), Wt = /* @__PURE__ */ P(() => u() !== null && H(Ut).includes(u()) ? u() : H(Ut)[0] ?? null), Gt = /* @__PURE__ */ P(() => H(Rt) === null ? [] : H(ut).lineageConnectors.map((e, t) => ({
		connector: e,
		index: t
	})).filter(({ connector: e }) => e.fromItemId === H(Rt) || e.toItemId === H(Rt) || e.kind !== "kept" && e.summaryItemId === H(Rt) || e.kind === "input" && (t.indexed.compactionBySourceId.get(H(Rt)) ?? []).some((t) => t.id === e.compactionId))), Kt = /* @__PURE__ */ P(() => H(ut).columns.map((e) => ({
		callIndex: e.callIndex,
		x: e.x,
		sourceRecordId: t.indexed.callByIndex.get(e.callIndex)?.sourceRecordId ?? null
	}))), qt = /* @__PURE__ */ P(() => H(Kt).length < 2 ? 1e400 : H(Kt).reduce((e, t, n) => n === 0 ? e : Math.min(e, t.x - H(Kt)[n - 1].x), 1e400)), Jt = /* @__PURE__ */ P(() => H(qt) < 52 ? Math.ceil(52 / Math.max(1, H(qt))) : 1), Yt = /* @__PURE__ */ P(() => d0(H(ut).columns, 52, null)), Xt = /* @__PURE__ */ P(() => H(qe) > 0 ? Math.max(1, H(Je) / H(qe)) : 1), Zt = /* @__PURE__ */ P(() => H(Se) === null || H(Ye) <= H(A) + 1), Qt = /* @__PURE__ */ P(() => H(qe) * Math.min(256, Math.max(1, H(Ge) - 1))), $t = /* @__PURE__ */ P(() => H(Ge) > 1 && H(Je) < H(Qt) - .5), en = /* @__PURE__ */ P(() => H(Ge) > 1 && !H(Zt) && H(Xt) > 1.01), tn = /* @__PURE__ */ P(() => H(Ne) ? {
		x: Math.min(kn(H(Ne).startClientX), kn(H(Ne).currentClientX)),
		width: Math.abs(kn(H(Ne).currentClientX) - kn(H(Ne).startClientX))
	} : null);
	sr(() => {
		let e = b();
		e !== S && (S = e, Fi(() => T(e)));
	}), sr(() => he.observeIdentity(t.indexed)), sr(() => j.observeIdentity(t.indexed)), sr(() => {
		if (H(ft) === ke) return;
		ke = H(ft);
		let e = H(dt);
		Fi(() => v()(e));
	}), sr(() => {
		Le !== h() && (Le = h(), Fi(Be));
	}), sr(() => {
		H(We), H(A), H(Se), H(Ce), Fi(nn);
	}), ar(() => {
		m(), h(), H(Ye), H(ut), H(We), H(A), H(re), H(Se), H(je), H(we), H(fe), H(ye), Fi(rn);
	});
	function nn() {
		if (O) {
			if (H(Ce) && H(Se) !== null && H(A) !== Ee) I(we, H(Ce), !0);
			else if (!H(je) && H(Se) !== null && (H(We) !== Te || H(A) !== Ee)) {
				let e = H(A) === Ee ? vs(Ae, O.scrollLeft, un()) : S_(Ae, O.scrollLeft + Ee / 2 - H(oe), H(A) / 2);
				e && I(je, {
					kind: "anchor",
					anchor: e
				}, !0);
			}
		}
	}
	function rn() {
		if (!O) return;
		me && !me.isConnected && (me = null);
		let e = Me !== null && Me === H(je) && H(We) === Te && H(A) === Ee;
		if (Me = null, _n(), m() && m().id !== De && ln() && (De = m().id, On(m())), H(we)) {
			let e = H(we);
			if (I(we, null), H(Ce) === e && H(Se) !== null) {
				let t = yn(e.startCallIndex, e.endCallIndex, sn() / 2);
				if (t) {
					let e = C_(t.intervalCount, H(Ke), H(Ge));
					xn(Math.min(H(Qt), e), t.anchor);
				} else I(Ce, null);
			}
		}
		if (dn(), Te = H(We), Ee = H(A), Ae = H(Kt), hn(e), H(fe) && H(ye)) {
			let e = Qn();
			e !== H(ve) && I(ve, e, !0);
		}
	}
	let an = null;
	function on() {
		an === null && (an = requestAnimationFrame(() => {
			an = null;
			let e = O.scrollLeft !== H(ae);
			dn(), hn(e), Zn();
		}));
	}
	Uo(() => {
		let e = T_(O, {
			onScroll: on,
			onDocumentScroll: Zn,
			onWheel: (e) => {
				if (!(e.metaKey || e.ctrlKey) || H(Ge) < 2) return;
				e.preventDefault();
				let t = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 16 : e.deltaMode === WheelEvent.DOM_DELTA_PAGE ? e.deltaY * Math.max(1, O.clientHeight) : e.deltaY;
				t !== 0 && mn(() => Sn(e.clientX, Math.exp(-t * .0035)));
			},
			onPointerMove: Ln,
			onPointerUp: Rn,
			onPointerCancel: zn,
			onKeyUp: (e) => {
				e.code === "Space" && (Ie = !1);
			},
			onBlur: () => {
				Ie = !1, Bn();
			},
			onResize: (e, t) => {
				if (H(A) !== e) {
					let t = Pe.pointers.length > 0;
					Bn(), t && (Pe = {
						...Pe,
						suppressClick: !0
					}), I(A, e, !0);
				}
				I(re, !0), dn(), t === "element" && (hn(), Zn());
			}
		});
		return () => {
			he.dispose(), j.dispose(), Bn(), Fe !== null && window.clearTimeout(Fe), an !== null && cancelAnimationFrame(an), e();
		};
	});
	function sn() {
		return O?.clientWidth > 0 ? O.clientWidth : H(re) ? H(A) : 0;
	}
	function cn() {
		return Math.max(O?.scrollWidth ?? 0, H(Ye));
	}
	function ln() {
		return !h() || !O || O.clientWidth <= 0 ? !1 : Math.abs(O.clientWidth - H(A)) > .5 ? (I(A, O.clientWidth, !0), I(re, !0), !1) : !0;
	}
	function un() {
		if (!O || !k) return 0;
		let e = O.getBoundingClientRect(), t = k.getBoundingClientRect();
		return !Number.isFinite(e.left) || !Number.isFinite(t.left) ? 0 : t.left - e.left + O.scrollLeft - O.clientLeft;
	}
	function dn() {
		if (!O) return;
		H(ae) !== O.scrollLeft && I(ae, O.scrollLeft, !0);
		let e = un();
		Math.abs(H(oe) - e) > .01 && I(oe, e, !0), H(se) === "visible" && H(ie) !== O.scrollLeft && I(ie, O.scrollLeft, !0);
	}
	function fn(e) {
		I(se, e, !0), e === "visible" && O && (I(ie, O.scrollLeft, !0), I(oe, un(), !0));
	}
	function pn() {
		let e = sn(), t = H(re) || e > 0, n = H(oe), r = t ? gs(H(Kt), O.scrollLeft, e, n) : {
			firstVisibleCallIndex: null,
			lastVisibleCallIndex: null
		};
		return {
			ready: t,
			isFitAll: H(Zt),
			zoomFactor: H(Xt),
			canZoomIn: H($t),
			canZoomOut: H(en),
			totalCallCount: H(Ge),
			centerCallIndex: t ? o0(O.scrollLeft + e / 2 - n, H(ut).columns) : null,
			...r
		};
	}
	function mn(e) {
		if (!t.onNavigateAway) return e();
		let n = O.scrollLeft, r = H(je);
		e(), H(je) === r ? n !== O.scrollLeft && hn(!0) : Me = H(je);
	}
	function hn(e = !1) {
		if (!O) return;
		let n = pn();
		e && t.onNavigateAway && h() && O.clientWidth > 0 && Math.abs(O.clientWidth - H(A)) <= .5 && !H(je) && !H(we) && H(Ge) > 0 && n.lastVisibleCallIndex !== t.indexed.analysis.modelCalls[H(Ge) - 1].index && t.onNavigateAway();
		let r = JSON.stringify(n);
		r !== Oe && (Oe = r, g()(n)), n.ready && De !== null && !H(je) && !H(we) && De !== l && (l = De, _()(De));
	}
	function gn(e, t = !1) {
		let n = O.scrollLeft;
		O.scrollLeft = hs(e, cn(), sn()), dn(), hn(t && n !== O.scrollLeft);
	}
	function _n() {
		if (!H(je)) return;
		let e = H(je);
		if (I(je, null), e === "fit") {
			O.scrollLeft = 0, dn();
			return;
		}
		let t = ys(e.anchor, H(Kt), sn(), cn(), un());
		O.scrollLeft = t ?? hs(O.scrollLeft, cn(), sn()), dn();
	}
	function vn(e, t) {
		return b_(H(Kt), e, t);
	}
	function yn(e, t, n) {
		return x_(H(Kt), e, t, n);
	}
	function bn(e) {
		let t = Math.min(H(Ye) - N.right, Math.max(N.left, kn(e))), n = O.getBoundingClientRect();
		return S_(H(Kt), t, e - n.left - O.clientLeft);
	}
	function xn(e, t = null) {
		let n = H(Se), r = w_(H(Se), e, H(qe), H(Qt), t);
		if (I(Se, r.spacing, !0), r.adjustment && (I(je, r.adjustment, !0), H(Se) === n && _n()), r.immediateAnchor) {
			let e = ys(r.immediateAnchor, H(Kt), sn(), cn(), un());
			e !== null && gn(e);
		}
	}
	function Sn(e, t) {
		if (H(Ge) < 2 || !Number.isFinite(t) || t <= 0) return;
		I(Ce, null);
		let n = bn(e);
		xn(Math.min(H(Qt), Math.max(H(qe), H(Je) * t)), n);
	}
	function Cn(e) {
		Sn(O.getBoundingClientRect().left + sn() / 2, e === "in" ? Re : 1 / Re);
	}
	function wn(e, t = !1) {
		if (t || I(Ce, null), H(Ge) < 2) return;
		let n = H(Je);
		if (H(Se) === null) {
			let e = Math.min(15, H(Ge));
			e > 1 && (n = H(Ke) / (e - 1));
		}
		let r = vn(e, sn() / 2);
		xn(n, r);
	}
	function Tn(e, t) {
		let n = An(e, !0), r = An(t, !0);
		n !== null && r !== null && En(n, r);
	}
	function En(e, t) {
		let n = yn(e, t, sn() / 2);
		n && (I(Ce, {
			startCallIndex: e,
			endCallIndex: t
		}, !0), n.intervalCount === 0 ? wn(e, !0) : xn(Math.min(H(Qt), H(Ke) / n.intervalCount), n.anchor));
	}
	function Dn(e, n) {
		let r = t.indexed.itemById.get(e);
		if (!r || r.presence.length === 0) return;
		E("items"), I(ce, "items");
		let i = H(st) > H(ot) ? (H(ot) + H(st)) / 2 : NaN, a = n === null ? NaN : H(Pt).get(n)?.x ?? NaN, o = t2(r.presence, H(ut).columns, Number.isFinite(i) ? i : a, u());
		if (o === null) return;
		let s = vn(o, sn() / 2);
		if (!s) return;
		let c = ys(s, H(Kt), sn(), cn(), un());
		c !== null && gn(c);
	}
	function On(e) {
		if (e.kind === "reveal-item") Dn(e.itemId, e.referenceCallIndex);
		else if (e.kind === "fit") I(Ce, null), xn(null);
		else if (e.kind === "zoom-in" || e.kind === "zoom-out") mn(() => Cn(e.kind === "zoom-in" ? "in" : "out"));
		else if (e.kind === "latest") I(Ce, null), gn(_s(cn(), sn()));
		else if (e.kind === "ensure-call") {
			let t = H(Kt).find((t) => t.callIndex === e.callIndex);
			if (!t) return;
			let n = ms(t.x + un(), O.scrollLeft, sn(), cn());
			Math.abs(n - O.scrollLeft) > .5 && I(Ce, null), gn(n);
		} else if (e.kind === "range") En(e.startCallIndex, e.endCallIndex);
		else if (e.kind === "recent") {
			let n = t.indexed.analysis.modelCalls, r = Math.max(2, Math.floor(H(Ke) / e.minCallSpacing) + 1);
			if (n.length <= r) {
				I(Ce, null), xn(null);
				return;
			}
			En(n[n.length - r].index, n[n.length - 1].index);
		}
	}
	function kn(e) {
		let t = k.getBoundingClientRect();
		return s0(e, t.left, t.width, H(Ye));
	}
	function An(e, t = !1) {
		let n = kn(e);
		if (t) n = Math.min(H(Ye) - N.right, Math.max(N.left, n));
		else if (n < N.left || n > H(Ye) - N.right) return null;
		return o0(n, H(ut).columns);
	}
	function jn(e) {
		return An(e.clientX);
	}
	function Mn(e) {
		let t = d2(Pe);
		return Pe = t.state, t.suppressed ? (Fe !== null && window.clearTimeout(Fe), Fe = null, e.preventDefault(), e.stopPropagation(), !0) : !1;
	}
	function Nn() {
		Fe !== null && window.clearTimeout(Fe), Fe = window.setTimeout(() => {
			Pe = f2(Pe), Fe = null;
		}, 0);
	}
	function Pn(e) {
		for (let t of e) switch (t.kind) {
			case "capture":
				t.pointerIds.forEach((e) => D_(O, e));
				break;
			case "release":
				t.pointerIds.forEach((e) => O_(O, e));
				break;
			case "clear-selection":
				I(Ne, null);
				break;
			case "clear-requested-range":
				I(Ce, null);
				break;
			case "selection":
				I(Ne, {
					startClientX: t.startX,
					currentClientX: t.currentX
				});
				break;
			case "scroll":
				gn(t.scrollLeft, !0);
				break;
			case "zoom-range":
				mn(() => Tn(t.startX, t.endX));
				break;
			case "pinch-zoom": {
				let e = O.getBoundingClientRect(), n = {
					...t.anchor,
					offsetFromViewportLeft: t.centerX - e.left - O.clientLeft
				}, r = t.distance / t.startDistance, i = t.startSpacing * r ** 1.7;
				mn(() => xn(i, n));
				break;
			}
			case "suppress-click": Nn();
		}
	}
	function Fn(e) {
		return e.target instanceof Node && ne !== void 0 && ne.contains(e.target);
	}
	function In(e) {
		if (!Fn(e)) return;
		let t = E_(e), n = a2(r2(Pe.pointers, t)), r = n ? bn(n.x) : null, i = o2(Pe, t, {
			spaceHeld: Ie,
			scrollLeft: O.scrollLeft,
			callSpacing: H(Je),
			pinchAnchor: r
		});
		Pe = i.state, i.effects.some((e) => e.kind === "prevent-default") && e.preventDefault(), Pn(i.effects);
	}
	function Ln(e) {
		if (!Pe.pointers.some((t) => t.pointerId === e.pointerId)) return;
		let t = s2(Pe, E_(e), { dragThreshold: 7 });
		Pe = t.state, Pn(t.effects);
	}
	function Rn(e) {
		let t = a2(i2(Pe.pointers, e.pointerId)), n = t ? bn(t.x) : null, r = c2(Pe, e.pointerId, {
			clientX: e.clientX,
			callSpacing: H(Je),
			pinchAnchor: n
		});
		Pe = r.state, Pn(r.effects);
	}
	function zn(e) {
		let t = l2(Pe, e.pointerId);
		Pe = t.state, Pn(t.effects);
	}
	function Bn() {
		let e = u2(Pe);
		Pe = e.state, Pn(e.effects), Fe !== null && window.clearTimeout(Fe), Fe = null;
	}
	function Vn(e) {
		Fn(e) && t.onHoverCall(jn(e));
	}
	function Hn(e) {
		w({
			...b(),
			economics: {
				...b().economics,
				expanded: e !== "off",
				lastMode: e === "off" ? b().economics.lastMode : e
			}
		});
	}
	function Un() {
		return !h() || H(ue) === "off" ? !1 : H(fe) ? ($n(), !0) : (Hn("off"), H(ee)?.focus({ preventScroll: !0 }), !0);
	}
	function Wn(e) {
		I(de, e, !0);
	}
	function Gn(e) {
		I(fe, e, !0), e === null && I(ve, "");
	}
	function Kn() {
		let e = H(fe)?.callIndices ?? [];
		if (e.length === 0) return;
		let t = Math.min(...e), n = Math.max(...e);
		t === n ? wn(t) : En(t, n);
	}
	function qn(e, t, n, r = null, i) {
		H(pe) === null && (me = r ?? (Zo(O).activeElement instanceof HTMLElement ? Zo(O).activeElement : null));
		let a = r?.getBoundingClientRect(), o = {
			kind: e,
			memberIds: t,
			callIndex: n,
			anchor: i ?? {
				x: a ? (Math.max(8, a.left) + Math.min(window.innerWidth - 8, a.right)) / 2 : 8,
				y: a ? (Math.max(8, a.top) + Math.min(window.innerHeight - 8, a.bottom)) / 2 : 8
			}
		};
		I(pe, o), he.focusAfterUpdate(() => Zo(O).getElementById("group-breakdown-close"), () => H(pe) !== null && h(), { preventScroll: !0 });
	}
	function Jn(e = !0) {
		let t = me;
		I(pe, null), me = null, he.cancel(), e && t?.isConnected && he.focusAfterUpdate(() => t, () => H(pe) === null && h(), { preventScroll: !0 });
	}
	function Yn(e, t, n, r) {
		let i = An(r.clientX, !0), a = _e.getBoundingClientRect(), o = r.clientX - a.left;
		I(ge, {
			kind: e,
			total: i === null ? 0 : t?.get(i) ?? 0,
			callIndex: i,
			itemCount: n,
			x: o,
			y: r.clientY - a.top,
			flip: o > a.width - 260
		});
	}
	function Xn() {
		E("items"), Jn(!1);
	}
	function Zn() {
		H(fe) && (I(ve, Qn(), !0), O && !W1(O, H(fe)) && $n(!1));
	}
	function Qn() {
		return O ? G1(O, H(ye), H(fe)) : "";
	}
	function $n(e = !0) {
		H(xe)?.closeEventBreakdown(e);
	}
	function er(e) {
		let n = t.indexed.analysis.compactions.find((t) => t.beforeModelCall === e);
		n && ($n(!1), t.onSelectItem(n.summaryItemId), t.indexed.callByIndex.has(e) && t.onPinCall(e));
	}
	function tr(e) {
		$n(!1), t.onPinCall(e), j.focusAfterUpdate(() => Zo(O).getElementById(`economics-call-${e}`), () => h() && t.indexed.callByIndex.has(e));
	}
	function nr(e, n) {
		Mn(e) || (e.stopPropagation(), t.onPinCall(n));
	}
	function rr(e) {
		if (Mn(e) || !Fn(e)) return;
		let n = jn(e);
		n !== null && t.onEmptyClick(n);
	}
	function ir(e, t) {
		Mn(e) || (e.stopPropagation(), or(t, e.detail > 0 ? An(e.clientX, !0) : null));
	}
	function or(e, n = null) {
		t.onSelectItem(e);
		let r = n ?? t.indexed.itemById.get(e)?.presence[0]?.startCall;
		r !== void 0 && t.indexed.callByIndex.has(r) && t.onPinCall(r);
	}
	function cr(e, n, r) {
		if (Mn(e)) return;
		e.stopPropagation();
		let i = An(e.clientX, !0);
		qn(n, i === null ? r : r.filter((e) => t.indexed.contextSetByCall.get(i)?.has(e)), i, e.currentTarget instanceof SVGElement ? e.currentTarget : null, {
			x: e.clientX,
			y: e.clientY
		});
	}
	function lr(e, n, r) {
		if (e.key === "Enter" || e.key === " ") {
			e.preventDefault();
			let i = u();
			qn(n, i === null ? r : r.filter((e) => t.indexed.contextSetByCall.get(i)?.has(e)), i, e.currentTarget instanceof SVGElement ? e.currentTarget : null);
		} else e.key === "Escape" && ur(e);
	}
	function ur(e) {
		(t.onEscape() !== !1 || y()) && (e.preventDefault(), e.stopPropagation());
	}
	function dr(e) {
		e.key === "Escape" ? ur(e) : e.code === "Space" && (e.target === O || e.target === k) && (Ie = !0, e.preventDefault());
	}
	function fr(e, n) {
		if (![
			"ArrowUp",
			"ArrowDown",
			"Home",
			"End"
		].includes(e.key)) return !1;
		e.preventDefault();
		let r;
		if (n.groupKind !== void 0) r = H(ut).ribbons;
		else {
			let e = u() !== null && u() >= n.startCall && u() <= n.endCall ? u() : n.startCall;
			r = (t.indexed.orderedItemIdsByCall.get(e) ?? []).flatMap((t) => H(Bt).get(t)?.filter((t) => t.startCall <= e && e <= t.endCall) ?? []);
		}
		let i = r.findIndex((e) => e.key === n.key), a = e.key === "Home" ? r[0] : e.key === "End" ? r[r.length - 1] : r[i + (e.key === "ArrowUp" ? 1 : -1)];
		return a && (I(Ve, a.key, !0), O?.querySelector(`[data-ribbon-key="${CSS.escape(a.key)}"]`)?.focus({ preventScroll: !0 })), !0;
	}
	function pr(e, t) {
		e.key === "Enter" || e.key === " " ? (e.preventDefault(), or(t)) : e.key === "Escape" && ur(e);
	}
	function mr(e, n) {
		e.key === "Enter" || e.key === " " ? (e.preventDefault(), t.onPinCall(n)) : e.key === "Escape" && ur(e);
	}
	function hr(e) {
		return e.thinnest * H(ht) < 1;
	}
	function gr(e) {
		return s(t.indexed.itemById.get(e), e);
	}
	function _r(e, n, r, i) {
		if (n === "items") return $y(e, r, i);
		let a = t.indexed.itemById.get(e);
		return a ? r.some((t) => t.memberItemIds?.includes(e) && t.points.some((e) => e2(a.presence, e.callIndex) && e.x >= i.left && e.x <= i.right)) : !1;
	}
	var vr = { dismissEconomics: Un }, yr = $2(), br = R(yr), xr = L(br), Sr = B(L(xr), 2), Cr = B(Sr, 2);
	M(xr);
	var wr = B(xr, 2), Tr = B(L(wr), 2), Er = B(Tr, 2);
	M(wr), M(br);
	var Dr = B(br, 2);
	let Or;
	var kr = L(Dr), Ar = L(kr), jr = (e) => {
		var t = g2();
		$a(t, "", {}, { height: "500px" }), G(e, t);
	};
	q(Ar, (e) => {
		H(at) && e(jr);
	});
	var Mr = B(Ar, 2);
	J(Mr, 21, () => H(Et), (e) => e.value, (e, t) => {
		var n = _2();
		let r, i;
		var a = z(n, !0);
		V((e) => {
			r = Za(n, 1, "vertical-axis-tick svelte-13ao2q1", null, r, {
				top: H(t).position === H(Et).length - 1,
				bottom: H(t).position === 0
			}), i = $a(n, "", i, { top: `${H(t).percent}%` }), K(a, e);
		}, [() => Y_(H(t).value)]), G(e, n);
	}), M(Mr);
	var Nr = B(Mr, 2), Pr = L(Nr), Fr = z(Pr), Ir = B(Pr, 2);
	let Lr;
	var Rr = L(Ir);
	Y(Rr, "height", 500);
	var zr = L(Rr), Br = L(zr), Vr = (e) => {
		var t = b2(), n = R(t), r = B(n), i = L(r), a = B(i), o = L(a);
		J(o, 17, () => H(ut).ribbons, (e) => e.key, (e, t) => {
			var n = v2();
			V((e, r) => {
				Y(n, "d", H(t).path), Y(n, "stroke", e), Y(n, "stroke-width", r);
			}, [() => hr(H(t)) ? "black" : "none", () => hr(H(t)) ? 1.25 : 0]), G(e, n);
		}), J(B(o), 17, () => H(ut).lineageConnectors, (e) => e.key, (e, t) => {
			var n = y2();
			V(() => Y(n, "d", H(t).mergePath)), G(e, n);
		}), M(a), M(r), V(() => {
			Y(n, "id", `${c}-input-hatch`), Y(r, "id", `${c}-input-mask`), Y(r, "x", N.left), Y(r, "y", N.top), Y(r, "width", H(ut).innerWidth), Y(r, "height", H(ut).innerHeight), Y(i, "x", N.left), Y(i, "y", N.top), Y(i, "width", H(ut).innerWidth), Y(i, "height", H(ut).innerHeight), Y(a, "transform", H(_t));
		}), G(e, t);
	};
	q(Br, (e) => {
		H(Ct) && e(Vr);
	});
	var Hr = B(Br);
	J(Hr, 19, () => H(ut).lineageConnectors, (e) => e.key, (e, n, i) => {
		var a = x2(), o = L(a), s = B(o);
		M(a), V((e, t) => {
			Y(a, "id", `${c}-${H(i)}`), Y(a, "x1", H(n).sourceX), Y(a, "y1", H(n).sourceY), Y(a, "x2", H(n).targetX), Y(a, "y2", H(n).sourceY), Y(o, "stop-color", e), Y(s, "stop-color", t);
		}, [() => Is(t.indexed, H(n).fromItemId, r()), () => Is(t.indexed, H(n).toItemId, r())]), G(e, a);
	});
	var Ur = B(Hr);
	M(zr);
	var Wr = B(zr), Gr = B(Wr);
	J(Gr, 17, () => H(Et), (e) => e.value, (e, t) => {
		var n = S2();
		V(() => {
			Y(n, "x1", N.left), Y(n, "x2", H(Ye) - N.right), Y(n, "y1", H(t).y), Y(n, "y2", H(t).y);
		}), G(e, n);
	});
	var Kr = B(Gr);
	J(Kr, 19, () => H(ut).columns, (e) => e.callIndex, (e, t, n) => {
		var r = pa(), i = R(r), a = (e) => {
			var n = C2();
			V(() => {
				Y(n, "x1", H(t).x), Y(n, "x2", H(t).x), Y(n, "y1", N.top), Y(n, "y2", 500 - N.bottom);
			}), G(e, n);
		}, o = /* @__PURE__ */ P(() => H(Yt).has(H(n)));
		q(i, (e) => {
			H(o) && e(a);
		}), G(e, r);
	});
	var qr = B(Kr);
	J(qr, 17, () => H(ut).compactions, (e) => e.compactionId, (e, t) => {
		var n = w2(), r = L(n), i = z(r), a = B(r), o = B(a), s = z(o, !0);
		M(n), V(() => {
			Y(n, "aria-label", `Compaction before call ${H(t).beforeModelCall}`), K(i, `Compaction before call ${H(t).beforeModelCall ?? ""}`), Y(a, "x1", H(t).x), Y(a, "x2", H(t).x), Y(a, "y1", N.top - 8), Y(a, "y2", 500 - N.bottom), Y(o, "x", H(t).x + 5), Y(o, "y", N.top - 13), K(s, H(qt) < 64 ? "C" : "COMPACT");
		}), G(e, n);
	});
	var Jr = B(qr), Yr = L(Jr);
	J(Yr, 19, () => H(ut).lineageConnectors, (e) => e.key, (e, t, n) => {
		var r = T2();
		V(() => {
			Y(r, "d", H(t).mergePath), Y(r, "fill", `url(#${c}-${H(n)})`);
		}), G(e, r);
	}), J(B(Yr), 17, () => H(ut).ribbons, (e) => e.key, (e, n) => {
		let i = /* @__PURE__ */ P(() => H(n).groupKind !== void 0), a = /* @__PURE__ */ P(() => H(n).groupKind ? Fs(H(n).groupKind, r()) : Is(t.indexed, H(n).itemId, r())), o = /* @__PURE__ */ P(() => H(i) ? `Item type ${qc(H(n).groupKind)} · ${H(n).memberItemIds?.length ?? 0} ${H(n).memberItemIds?.length === 1 ? "item" : "items"}` : gr(H(n).itemId));
		var s = D2();
		let c;
		var l = L(s);
		let u;
		var d = B(l), p = L(d), m = (e) => {
			var t = E2(), n = z(t, !0);
			V(() => K(n, H(o))), G(e, t);
		};
		q(p, (e) => {
			H(i) || e(m);
		}), M(d), M(s), V((e, r, p) => {
			c = Za(s, 0, "ribbon-group svelte-13ao2q1", null, c, {
				"group-ribbon": H(i),
				selected: !H(i) && f() === H(n).itemId,
				unknown: t.indexed.analysis.displayWeightUnit === "unavailable"
			}), u = Za(l, 0, "ribbon svelte-13ao2q1", null, u, { subpixel: e }), Y(l, "d", H(n).path), Y(l, "fill", t.indexed.analysis.displayWeightUnit === "unavailable" ? "url(#unknown-geometry)" : H(a)), Y(l, "stroke", r), Y(l, "stroke-width", p), Y(d, "d", H(n).hitPath), Y(d, "tabindex", H(n).key === H(Vt) ? 0 : -1), Y(d, "data-ribbon-key", H(n).key), Y(d, "aria-label", H(o)), Y(d, "aria-pressed", !H(i) && f() === H(n).itemId);
		}, [
			() => hr(H(n)),
			() => hr(H(n)) ? H(a) : "none",
			() => hr(H(n)) ? 1.25 : 0
		]), $i("pointerenter", d, (e) => H(i) ? Yn(H(n).groupKind, H(n).valueByCall, H(n).memberItemIds?.length ?? 0, e) : t.onHoverItem(H(n).itemId, e)), U("pointermove", d, (e) => H(i) ? Yn(H(n).groupKind, H(n).valueByCall, H(n).memberItemIds?.length ?? 0, e) : t.onHoverItem(H(n).itemId, e)), $i("pointerleave", d, () => {
			H(i) ? I(ge, null) : t.onHoverItem(null);
		}), U("mousedown", d, (e) => {
			H(i) && e.preventDefault();
		}), U("click", d, (e) => H(i) ? cr(e, H(n).groupKind, H(n).memberItemIds ?? []) : ir(e, H(n).itemId)), $i("focus", d, () => I(Ve, H(n).key, !0)), U("keydown", d, (e) => {
			fr(e, H(n)) || (H(i) ? lr(e, H(n).groupKind, H(n).memberItemIds ?? []) : pr(e, H(n).itemId));
		}), G(e, s);
	}), M(Jr);
	var Xr = B(Jr), Zr = (e) => {
		var t = A2();
		J(t, 21, () => H(St), Na, (e, t) => {
			var n = k2(), r = R(n), i = (e) => {
				var n = O2();
				V(() => {
					Y(n, "d", H(t).fill), Y(n, "fill", `url(#${c}-input-hatch)`), Y(n, "mask", `url(#${c}-input-mask)`);
				}), G(e, n);
			};
			q(r, (e) => {
				H(Ct) && H(t).fill && e(i);
			});
			var a = B(r);
			V(() => Y(a, "d", H(t).line)), G(e, n);
		}), M(t), G(e, t);
	};
	q(Xr, (e) => {
		H($e).size > 0 && e(Zr);
	}), M(Rr), Ao(Rr, (e) => k = e, () => k);
	var Qr = B(Rr, 2);
	Y(Qr, "height", 500);
	var $r = L(Qr), ei = (e) => {
		var t = j2();
		V(() => {
			Y(t, "x", H(jt).start), Y(t, "y", 500 - N.bottom), Y(t, "width", H(jt).shadeEnd - H(jt).start), Y(t, "height", N.bottom - 11);
		}), G(e, t);
	};
	q($r, (e) => {
		H(jt) && e(ei);
	});
	var ti = B($r);
	J(ti, 17, () => H(Mt), Na, (e, t) => {
		var n = M2();
		V(() => {
			Y(n, "x1", H(t).start), Y(n, "x2", H(t).start), Y(n, "y1", 500 - N.bottom), Y(n, "y2", 500 - N.bottom + 6);
		}), G(e, n);
	});
	var ni = B(ti);
	J(ni, 19, () => H(ut).columns, (e) => e.callIndex, (e, n, r) => {
		var i = pa(), a = R(i), o = (e) => {
			var r = N2();
			let i;
			var a = L(r), o = B(a);
			Y(o, "y", 483);
			var s = z(o, !0);
			M(r), V(() => {
				i = Za(r, 0, "call-target svelte-13ao2q1", null, i, {
					condensed: H(Jt) > 1,
					pinned: u() === H(n).callIndex
				}), Y(r, "data-call-index", H(n).callIndex), Y(r, "tabindex", H(n).callIndex === H(Wt) ? 0 : -1), Y(r, "aria-label", `Pin model call ${H(n).callIndex}`), Y(a, "x", H(n).x - 22), Y(a, "y", 500 - N.bottom + 5), Y(o, "x", H(n).x), K(s, H(n).callIndex);
			}), U("keydown", r, (e) => mr(e, H(n).callIndex)), U("click", r, (e) => {
				Mn(e) || (e.stopPropagation(), t.onPinCall(H(n).callIndex));
			}), G(e, r);
		}, s = /* @__PURE__ */ P(() => H(Ht).has(H(r)));
		q(a, (e) => {
			H(s) && e(o);
		}), G(e, i);
	});
	var ri = B(ni);
	J(ri, 17, () => H(Nt), Na, (e, r) => {
		let i = () => H(r).region, a = () => H(r).left, o = () => H(r).right;
		var s = P2(), c = z(L(s), !0);
		M(s), V((e) => {
			Y(s, "x", a()), Y(s, "y", 500 - N.bottom), Y(s, "width", o() - a()), K(c, e);
		}, [() => Jo((i().turn.promptIsTyped && i().turn.promptItemId ? t.indexed.itemById.get(i().turn.promptItemId)?.label.replace(/^User · /, "") : i().turn.prompt) ?? "Turn start", n())]), G(e, s);
	});
	var ii = B(ri), ai = L(ii);
	J(ai, 17, () => H(Gt), ({ connector: e, index: t }) => e.key, (e, t) => {
		let n = () => H(t).connector, r = () => H(t).index;
		var i = I2(), a = R(i);
		let o;
		var s = B(a), l = (e) => {
			var t = F2();
			V(() => Y(t, "d", n().path)), G(e, t);
		};
		q(s, (e) => {
			n().fromItemId === H(Rt) && e(l);
		}), V(() => {
			o = Za(a, 0, "compaction-merge-emphasis svelte-13ao2q1", null, o, { emphasized: n().fromItemId === H(Rt) }), Y(a, "d", n().mergePath), Y(a, "fill", `url(#${c}-${r()})`);
		}), G(e, i);
	});
	var oi = B(ai), si = (e) => {
		var n = L2(), i = R(n), a = B(i);
		V((e) => {
			Y(i, "d", H(It).path), Y(a, "d", H(It).path), Y(a, "fill", e);
		}, [() => Is(t.indexed, H(It).itemId, r())]), G(e, n);
	};
	q(oi, (e) => {
		H(It) && H(It) !== H(Lt) && e(si);
	});
	var ci = B(oi), li = (e) => {
		var n = R2(), i = R(n), a = B(i);
		V((e) => {
			Y(i, "d", H(Lt).path), Y(a, "d", H(Lt).path), Y(a, "fill", e);
		}, [() => Is(t.indexed, H(Lt).itemId, r())]), G(e, n);
	};
	q(ci, (e) => {
		H(Lt) && e(li);
	}), J(B(ci), 17, () => H(ut).versionMarks, (e) => e.key, (e, t) => {
		var n = z2();
		V(() => {
			Y(n, "x1", H(t).x), Y(n, "x2", H(t).x), Y(n, "y1", H(t).y0), Y(n, "y2", H(t).y1);
		}), G(e, n);
	}), M(ii);
	var ui = B(ii), di = (e) => {
		var t = B2();
		V(() => {
			Y(t, "x", H(tn).x), Y(t, "y", N.top), Y(t, "width", H(tn).width), Y(t, "height", H(ut).innerHeight);
		}), G(e, t);
	};
	q(ui, (e) => {
		H(tn) && H(tn).width > 0 && e(di);
	});
	var fi = B(ui), pi = (e) => {
		var t = pa();
		J(R(t), 17, () => [H(jt).start, H(jt).nextBoundary], Na, (e, t) => {
			var n = pa(), r = R(n), i = (e) => {
				var n = V2();
				V(() => {
					Y(n, "x1", H(t)), Y(n, "x2", H(t)), Y(n, "y1", N.top), Y(n, "y2", 500 - N.bottom);
				}), G(e, n);
			};
			q(r, (e) => {
				H(t) !== void 0 && e(i);
			}), G(e, n);
		}), G(e, t);
	};
	q(fi, (e) => {
		H(jt) && e(pi);
	});
	var mi = B(fi), hi = (e) => {
		let t = /* @__PURE__ */ P(() => H(Pt).get(d()));
		var n = pa(), r = R(n), i = (e) => {
			var n = H2();
			V(() => {
				Y(n, "x1", H(t).x), Y(n, "x2", H(t).x), Y(n, "y1", N.top), Y(n, "y2", 500 - N.bottom);
			}), G(e, n);
		};
		q(r, (e) => {
			H(t) && e(i);
		}), G(e, n);
	};
	q(mi, (e) => {
		d() !== null && e(hi);
	});
	var gi = B(mi), _i = (e) => {
		let t = /* @__PURE__ */ P(() => H(Pt).get(u()));
		var n = pa(), r = R(n), i = (e) => {
			var n = U2();
			V(() => {
				Y(n, "x1", H(t).x), Y(n, "x2", H(t).x), Y(n, "y1", N.top), Y(n, "y2", 500 - N.bottom);
			}), G(e, n);
		};
		q(r, (e) => {
			H(t) && e(i);
		}), G(e, n);
	};
	q(gi, (e) => {
		u() !== null && e(_i);
	}), M(Qr), M(Ir), Ao(Ir, (e) => ne = e, () => ne);
	var vi = B(Ir, 2), yi = (e) => {
		var t = W2();
		let n, i;
		var a = L(t), o = z(a, !0), s = B(a, 2), c = z(s), l = z(B(s, 2));
		M(t), V((e, r, a, s) => {
			n = Za(t, 1, "group-hover-card svelte-13ao2q1", null, n, { flip: H(ge).flip }), i = $a(t, "", i, {
				left: `${H(ge).x}px`,
				top: `${H(ge).y}px`,
				"--group-color": e
			}), K(o, r), K(c, `${a ?? ""}
            ${H(Dt) ?? ""} at call ${H(ge).callIndex ?? "—" ?? ""}`), K(l, `${s ?? ""}
            ${H(ge).itemCount === 1 ? "item" : "items"}`);
		}, [
			() => Fs(H(ge).kind, r()),
			() => qc(H(ge).kind),
			() => Y_(H(ge).total),
			() => H(ge).itemCount.toLocaleString()
		]), G(e, t);
	};
	q(vi, (e) => {
		H(ge) && e(yi);
	});
	var bi = B(vi, 2), xi = (e) => {
		var t = K2();
		J(B(L(t), 2), 17, () => [...new Set(H(ut).ribbons.map((e) => e.groupKind).filter(Boolean))], Na, (e, t) => {
			var n = G2(), i = L(n), a = B(i, 1, !0);
			M(n), V((e, t) => {
				$a(i, e), K(a, t);
			}, [() => `background:${Fs(H(t), r())}`, () => qc(H(t))]), G(e, n);
		}), M(t), G(e, t);
	};
	q(bi, (e) => {
		H(ce) === "itemTypes" && e(xi);
	});
	var Si = B(bi, 2), Ci = (e) => {
		var t = Z2(), n = B(L(t), 2), r = (e) => {
			var t = q2();
			Os(B(L(t), 2), {
				id: "unreconciled-input-note",
				label: "About unreconciled input",
				children: (e, t) => {
					be(), G(e, fa("The reported input minus the content estimated in the River. It can include request\n                framing and estimation differences. It is not lost content, and it is not attributed\n                to cost."));
				},
				$$slots: { default: !0 }
			}), M(t), G(e, t);
		};
		q(n, (e) => {
			H(Ct) && e(r);
		});
		var i = B(n, 2), a = (e) => {
			var t = J2(), n = L(t), r = B(n), i = (e) => {
				var t = fa();
				V((e) => K(t, `estimate
                exceeds reported by ~${e ?? ""}`), [() => Y_(H(wt).reconstructed - H(wt).reported)]), G(e, t);
			}, a = (e) => {
				var t = fa();
				V((e) => K(t, `unreconciled ~${e ?? ""}`), [() => Y_(H(wt).gap)]), G(e, t);
			};
			q(r, (e) => {
				H(wt).reconstructed > H(wt).reported ? e(i) : e(a, -1);
			}), be(), M(t), V((e, t) => K(n, `Call ${H(wt).callIndex ?? ""}: calculated context ${e ?? ""} · reported ${t ?? ""} · `), [() => Y_(H(wt).reconstructed), () => Y_(H(wt).reported)]), G(e, t);
		}, o = (e) => {
			var t = Y2(), n = z(t);
			V(() => K(n, `Call ${u() ?? d() ?? ""}: input comparison unavailable`)), G(e, t);
		}, s = (e) => {
			G(e, X2());
		};
		q(i, (e) => {
			H(wt) ? e(a) : u() !== null || d() !== null ? e(o, 1) : e(s, -1);
		}), M(t), G(e, t);
	};
	q(Si, (e) => {
		H($e).size > 0 && e(Ci);
	});
	var wi = B(Si, 2);
	{
		let e = /* @__PURE__ */ P(() => t.indexed.analysis.session.costSummary.apiEquivalent.calls > 0);
		a0(wi, {
			get mode() {
				return H(ue);
			},
			get lastMode() {
				return b().economics.lastMode;
			},
			get cacheView() {
				return H(le);
			},
			get cachePresentation() {
				return H(vt);
			},
			get costCopy() {
				return H(He);
			},
			get hasApiEquivalentCost() {
				return H(e);
			},
			onModeChange: Hn,
			onCacheViewChange: te,
			get headerElement() {
				return H(C);
			},
			set headerElement(e) {
				I(C, e, !0);
			},
			get triggerElement() {
				return H(ee);
			},
			set triggerElement(e) {
				I(ee, e, !0);
			}
		});
	}
	var Ti = B(wi, 2), Ei = (e) => {
		Ao(j1(e, {
			get indexed() {
				return t.indexed;
			},
			get columns() {
				return H(ut).columns;
			},
			get width() {
				return H(Ye);
			},
			get mode() {
				return H(ue);
			},
			get cacheView() {
				return H(le);
			},
			get pinnedCallIndex() {
				return u();
			},
			get hoveredCallIndex() {
				return d();
			},
			get onPinCall() {
				return t.onPinCall;
			},
			get onHoverCall() {
				return t.onHoverCall;
			},
			onMarkClick: nr,
			onReadoutChange: Wn,
			onEventBreakdownChange: Gn,
			get scrolled() {
				return H(at);
			}
		}), (e) => I(xe, e, !0), () => H(xe));
	};
	q(Ti, (e) => {
		H(ue) !== "off" && e(Ei);
	}), M(Nr), Ao(Nr, (e) => O = e, () => O), M(kr), Ao(kr, (e) => _e = e, () => _e);
	var Di = B(kr, 2), Oi = (e) => {
		{
			let t = /* @__PURE__ */ P(() => qc(H(pe).kind));
			V1(e, {
				get label() {
					return H(t);
				},
				get anchor() {
					return H(pe).anchor;
				},
				get memberLabels() {
					return H(Ue);
				},
				get memberCount() {
					return H(pe).memberIds.length;
				},
				get callIndex() {
					return H(pe).callIndex;
				},
				onClose: () => Jn(),
				onShowItems: Xn
			});
		}
	};
	q(Di, (e) => {
		H(pe) && e(Oi);
	});
	var ki = B(Di, 2), Ai = (e) => {
		I1(e, {
			get breakdown() {
				return H(fe);
			},
			get positionStyle() {
				return H(ve);
			},
			get canZoomIn() {
				return H($t);
			},
			onClose: () => $n(),
			onZoom: () => mn(Kn),
			onInspect: tr,
			onInspectCompaction: er,
			get element() {
				return H(ye);
			},
			set element(e) {
				I(ye, e, !0);
			}
		});
	};
	q(ki, (e) => {
		H(fe) && e(Ai);
	});
	var ji = B(ki, 2), Mi = (e) => {
		var t = Q2(), n = z(t, !0);
		V(() => K(n, H(de) || "Hover or focus a call to see its values.")), G(e, t);
	};
	q(ji, (e) => {
		H(ue) !== "off" && e(Mi);
	}), M(Dr), V(() => {
		Y(Sr, "aria-pressed", H(se) === "session"), Y(Cr, "aria-pressed", H(se) === "visible"), Y(Tr, "aria-pressed", H(ce) === "items"), Y(Er, "aria-pressed", H(ce) === "itemTypes"), Or = $a(Dr, "", Or, { "--plot-left": `${N.left}px` }), Y(Mr, "aria-label", H(kt)), $a(Mr, `top:${N.top}px;height:${H(ut).innerHeight}px`), K(Fr, `Context items flow horizontally through model calls. Tab reaches one context item and one
        call label; Up and Down arrows move between items in the stack, Home and End move to its
        bottom and top, Left and Right arrows move between calls, and Enter selects. Dashed vertical
        markers indicate compaction. Ticks under the first call of each turn mark turn starts; while
        any two in view are too close together, only the pinned call’s turn keeps its tick. A band
        under the call axis and faint lines through the River mark the pinned call’s turn. In
        individual-item view, colour-blended connections show lossy summarization, not conserved
        tokens or source contributions to the summary. ${H(Ot) ?? ""}.
        ${H($e).size > 0 ? "The dashed reported-input reference is recorded after each call. Hatched unreconciled input is its approximate excess over the calculated context, not recovered items or cost attribution. Where a session does not record its system prompt or tools, an Unrecorded request context item is measured from the reported input at the first call and after each compaction or model change, so the hatching shows change since then. Scaling includes the reference. Missing comparisons break the line." : ""}
        ${t.indexed.analysis.displayWeightUnit === "unavailable" ? "Token geometry is unavailable; ribbon regions are structural placeholders, not measured token widths." : ""}`), Lr = $a(Ir, "", Lr, { width: `${H(Ye)}px` }), Y(Rr, "viewBox", `0 0 ${H(Ye)} 500`), Y(Rr, "width", H(Ye)), Y(Ur, "patternTransform", `matrix(${1 / (H(lt).scale || 1)} 0 0 ${1 / H(ht)} ${-H(lt).offset / (H(lt).scale || 1)} ${-H(gt) / H(ht)}) rotate(35)`), Y(Wr, "x", N.left), Y(Wr, "y", N.top), Y(Wr, "width", H(ut).innerWidth), Y(Wr, "height", H(ut).innerHeight), Y(Jr, "transform", H(_t)), Y(Qr, "viewBox", `0 0 ${H(Ye)} 500`), Y(Qr, "width", H(Ye)), Y(ii, "transform", H(_t));
	}), U("click", Sr, () => D("session")), U("click", Cr, () => D("visible")), U("click", Tr, () => E("items")), U("click", Er, () => E("itemTypes")), U("pointerdown", Nr, In), U("pointermove", Nr, Vn), $i("selectstart", Nr, (e) => e.preventDefault()), $i("pointerleave", Nr, () => {
		t.onHoverCall(null), t.onHoverItem(null);
	}), U("keydown", Nr, dr), U("click", Nr, rr), $i("pointerleave", Ir, () => t.onHoverCall(null)), G(e, yr);
	var Ni = Ze(vr);
	return a(), Ni;
}
ea([
	"click",
	"pointerdown",
	"pointermove",
	"keydown",
	"mousedown"
]);
// src/lib/components/CallOverview.svelte
var n4 = /* @__PURE__ */ W("<span class=\"model svelte-182syzp\"> </span> <button id=\"call-overview-details\" type=\"button\" class=\"svelte-182syzp\">Details</button>", 1), r4 = /* @__PURE__ */ W("<p class=\"empty svelte-182syzp\"> </p>"), i4 = /* @__PURE__ */ W("<small class=\"svelte-182syzp\"> </small>"), a4 = /* @__PURE__ */ W("<p class=\"empty svelte-182syzp\">No items added or dropped.</p>"), o4 = /* @__PURE__ */ W("<li class=\"svelte-182syzp\"><span class=\"change added svelte-182syzp\" aria-hidden=\"true\">+</span> <button type=\"button\" class=\"svelte-182syzp\"><span class=\"visually-hidden svelte-182syzp\">Added</span><!></button> <span class=\"size svelte-182syzp\"> </span></li>"), s4 = /* @__PURE__ */ W("<li class=\"more svelte-182syzp\"> </li>"), c4 = /* @__PURE__ */ W("<li class=\"svelte-182syzp\"><span class=\"change dropped svelte-182syzp\" aria-hidden=\"true\">−</span> <button type=\"button\" class=\"svelte-182syzp\"><span class=\"visually-hidden svelte-182syzp\">Dropped</span><!></button> <span class=\"size svelte-182syzp\"> </span></li>"), l4 = /* @__PURE__ */ W("<ul role=\"list\" class=\"svelte-182syzp\"><!> <!> <!> <!></ul>"), u4 = /* @__PURE__ */ W("<p class=\"empty svelte-182syzp\">No item estimates at this call.</p>"), d4 = /* @__PURE__ */ W("<li class=\"svelte-182syzp\"><button type=\"button\" class=\"svelte-182syzp\"><!></button> <span class=\"size svelte-182syzp\"> </span></li>"), f4 = /* @__PURE__ */ W("<ol role=\"list\" class=\"svelte-182syzp\"></ol> <button type=\"button\" class=\"link svelte-182syzp\">Show all in Composition</button>", 1), p4 = /* @__PURE__ */ W("<span> </span>"), m4 = /* @__PURE__ */ W("<div class=\"tools svelte-182syzp\"><h3 class=\"svelte-182syzp\">Tools invoked after this response</h3> <div class=\"tool-list svelte-182syzp\"></div></div>"), h4 = /* @__PURE__ */ W("<dl class=\"figures svelte-182syzp\"><div><dt class=\"svelte-182syzp\">Call</dt> <dd class=\"svelte-182syzp\"> </dd></div> <div><dt class=\"svelte-182syzp\">Input</dt> <dd class=\"svelte-182syzp\"> <!></dd></div> <div><dt class=\"svelte-182syzp\">Cost</dt> <dd class=\"svelte-182syzp\"> </dd></div></dl> <div><div><h3 title=\"Highwater's token estimates; they need not match the reported change in input.\" class=\"svelte-182syzp\"> </h3> <!></div> <div><h3 class=\"svelte-182syzp\">Largest items in context</h3> <!></div></div> <!>", 1), g4 = /* @__PURE__ */ W("<section class=\"panel call-overview svelte-182syzp\" aria-labelledby=\"call-overview-heading\"><div class=\"heading svelte-182syzp\"><h2 id=\"call-overview-heading\" class=\"svelte-182syzp\"> </h2> <!></div> <!></section>"), _4 = {
	hash: "svelte-182syzp",
	code: ".panel.svelte-182syzp {background:var(--surface);border-radius:var(--radius);padding:var(--panel-padding);min-width:0;}.heading.svelte-182syzp {display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;}h2.svelte-182syzp {margin:0;font-size:var(--text-lg);}.model.svelte-182syzp {color:var(--secondary);font-size:var(--text-sm);overflow-wrap:anywhere;}.heading.svelte-182syzp button:where(.svelte-182syzp) {margin-left:auto;}.figures.svelte-182syzp {display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:8px 16px;margin:12px 0 0;}.figures.svelte-182syzp dt:where(.svelte-182syzp) {color:var(--secondary);font-size:var(--text-sm);}.figures.svelte-182syzp dd:where(.svelte-182syzp) {margin:0;color:var(--text-strong);font-weight:600;font-variant-numeric:tabular-nums;}.figures.svelte-182syzp small:where(.svelte-182syzp) {margin-left:4px;color:var(--secondary);font-weight:400;}.lists.svelte-182syzp {display:grid;grid-template-columns:minmax(0, 1fr);gap:12px 24px;margin-top:14px;}.lists.two-columns.svelte-182syzp {grid-template-columns:repeat(2, minmax(0, 1fr));}h3.svelte-182syzp {margin:0 0 6px;color:var(--text-strong);font-size:var(--text-sm);}ul.svelte-182syzp,\n  ol.svelte-182syzp {margin:0;padding:0;list-style:none;}li.svelte-182syzp {display:flex;align-items:baseline;gap:6px;min-width:0;padding:2px 0;}li.svelte-182syzp button:where(.svelte-182syzp) {min-width:0;padding:0;overflow:hidden;border:0;background:transparent;color:var(--text);text-align:left;text-overflow:ellipsis;white-space:nowrap;}li.svelte-182syzp button:where(.svelte-182syzp):hover {color:var(--accent);text-decoration:underline;}.change.svelte-182syzp {flex:none;width:1ch;font-weight:700;}.added.svelte-182syzp {color:var(--accent);}.dropped.svelte-182syzp {color:var(--secondary);}.size.svelte-182syzp {flex:none;margin-left:auto;color:var(--secondary);font-size:var(--text-sm);font-variant-numeric:tabular-nums;}.more.svelte-182syzp,\n  .empty.svelte-182syzp {color:var(--secondary);font-size:var(--text-sm);}.empty.svelte-182syzp {margin:8px 0 0;}.link.svelte-182syzp {margin-top:6px;padding:0;border:0;background:transparent;color:var(--accent);font-size:var(--text-sm);}.tools.svelte-182syzp {margin-top:14px;}.tool-list.svelte-182syzp {display:flex;flex-wrap:wrap;gap:6px;}.tool-chip.svelte-182syzp {padding:2px 8px;border:1px solid var(--separator);border-radius:999px;font-size:var(--text-sm);}.tool-chip.failed.svelte-182syzp {border-color:var(--error);color:var(--error);}.visually-hidden.svelte-182syzp {position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;}"
};
function v4(e, t) {
	Xe(t, !0), Ja(e, _4);
	let n = () => Bo(a, "$threadLabels", r), [r, i] = Vo(), { labels: a } = Ko(), o = (...e) => Jo(Yc(...e), n()), s = X(t, "following", 3, !1), c = X(t, "twoColumns", 3, !1), l = X(t, "onSelectItem", 3, () => {}), u = X(t, "onViewDetails", 3, () => {}), d = X(t, "onShowComposition", 3, () => {}), f = /* @__PURE__ */ P(() => Ep(t.indexed, t.call)), p = /* @__PURE__ */ P(() => H(f).added), m = /* @__PURE__ */ P(() => H(f).dropped), h = /* @__PURE__ */ P(() => H(m).baseline), g = /* @__PURE__ */ P(() => t.call?.reportedPromptTokens != null && H(h)?.reportedPromptTokens != null ? t.call.reportedPromptTokens - H(h).reportedPromptTokens : null), _ = /* @__PURE__ */ P(() => kp(t.call?.addedItemIds ?? [], H(p).items)), v = /* @__PURE__ */ P(() => kp(t.call?.droppedItemIds ?? [], H(m).items)), y = /* @__PURE__ */ P(() => t.call ? sl(pl(t.indexed, t.call.index)?.items ?? []).slice(0, 5) : []), b = /* @__PURE__ */ P(() => Ap(t.call?.toolCallsAfter ?? []));
	function x(e) {
		return o(t.indexed.itemById.get(e), e);
	}
	function S(e, t, { total: n, complete: r }) {
		let i = `${Q(e)} ${t}`;
		return e === 0 || n === null ? i : `${i} (≈ ${Z(n)}${r ? "" : ", partial"})`;
	}
	function ee(e) {
		return `${e > 0 ? "+" : e < 0 ? "−" : "±"}${Z(Math.abs(e))}`;
	}
	var C = g4(), w = L(C), T = L(w), E = z(T, !0), D = B(T, 2), te = (e) => {
		var n = n4(), r = R(n), i = z(r), a = B(r, 2);
		V(() => K(i, `${t.call.provider ?? "Unknown provider" ?? ""} / ${t.call.model ?? "Unknown model" ?? ""}`)), U("click", a, function(...e) {
			u()?.apply(this, e);
		}), G(e, n);
	};
	q(D, (e) => {
		t.call && e(te);
	}), M(w);
	var O = B(w, 2), k = (e) => {
		var n = r4(), r = z(n, !0);
		V(() => K(r, t.indexed.analysis.modelCalls.length === 0 ? "No model calls yet." : "Select a call in the chart to see it here.")), G(e, n);
	}, ne = (e) => {
		var r = h4(), i = R(r), a = L(i), o = z(B(L(a), 2));
		M(a);
		var s = B(a, 2), u = B(L(s), 2), f = L(u), C = B(f), w = (e) => {
			var t = i4(), n = z(t, !0);
			V((e) => {
				Y(t, "title", `Change since call ${H(h)?.index}`), K(n, e);
			}, [() => ee(H(g))]), G(e, t);
		};
		q(C, (e) => {
			H(g) !== null && !t.call.usage.placeholder && e(w);
		}), M(u), M(s);
		var T = B(s, 2), E = z(B(L(T), 2), !0);
		M(T), M(i);
		var D = B(i, 2);
		let te;
		var O = L(D), k = L(O), ne = z(k), A = B(k, 2), re = (e) => {
			G(e, a4());
		}, ie = (e) => {
			var n = l4(), r = L(n);
			J(r, 16, () => H(_).slice(0, 5), (e) => e, (e, t) => {
				let n = /* @__PURE__ */ P(() => H(p).items.get(t));
				var r = o4(), i = B(L(r), 2), a = B(L(i));
				{
					let e = /* @__PURE__ */ P(() => x(t));
					gu(a, { get label() {
						return H(e);
					} });
				}
				M(i);
				var o = B(i, 2), s = z(o, !0);
				M(r), V((e) => {
					Y(o, "title", H(n)?.partial ? "Partial or missing estimate" : void 0), K(s, e);
				}, [() => H(n)?.tokens == null ? "Unknown" : Z(H(n).tokens)]), U("click", i, () => l()(t)), G(e, r);
			});
			var i = B(r, 2), a = (e) => {
				var n = s4(), r = z(n);
				V((e) => K(r, `${e ?? ""} more added`), [() => Q(t.call.addedItemIds.length - 5)]), G(e, n);
			};
			q(i, (e) => {
				t.call.addedItemIds.length > 5 && e(a);
			});
			var o = B(i, 2);
			J(o, 16, () => H(v).slice(0, 5), (e) => e, (e, t) => {
				let n = /* @__PURE__ */ P(() => H(m).items.get(t));
				var r = c4(), i = B(L(r), 2), a = B(L(i));
				{
					let e = /* @__PURE__ */ P(() => x(t));
					gu(a, { get label() {
						return H(e);
					} });
				}
				M(i);
				var o = B(i, 2), s = z(o, !0);
				M(r), V((e) => {
					Y(o, "title", H(n)?.partial ? "Partial or missing estimate" : void 0), K(s, e);
				}, [() => H(n)?.tokens == null ? "Unknown" : Z(H(n).tokens)]), U("click", i, () => l()(t)), G(e, r);
			});
			var s = B(o, 2), c = (e) => {
				var n = s4(), r = z(n);
				V((e) => K(r, `${e ?? ""} more dropped`), [() => Q(t.call.droppedItemIds.length - 5)]), G(e, n);
			};
			q(s, (e) => {
				t.call.droppedItemIds.length > 5 && e(c);
			}), M(n), G(e, n);
		};
		q(A, (e) => {
			t.call.addedItemIds.length === 0 && t.call.droppedItemIds.length === 0 ? e(re) : e(ie, -1);
		}), M(O);
		var ae = B(O, 2), oe = B(L(ae), 2), se = (e) => {
			G(e, u4());
		}, ce = (e) => {
			var t = f4(), r = R(t);
			J(r, 21, () => H(y), (e) => e.id, (e, t) => {
				var r = d4(), i = L(r), a = L(i);
				{
					let e = /* @__PURE__ */ P(() => Jo(H(t).label, n()));
					gu(a, { get label() {
						return H(e);
					} });
				}
				M(i);
				var o = z(B(i, 2));
				M(r), V((e, t) => K(o, `${e ?? ""}${t ?? ""}`), [() => Z(H(t).tokens), () => H(t).share === null ? "" : ` · ${ic(H(t).share)}`]), U("click", i, () => l()(H(t).id)), G(e, r);
			}), M(r), U("click", B(r, 2), function(...e) {
				d()?.apply(this, e);
			}), G(e, t);
		};
		q(oe, (e) => {
			H(y).length === 0 ? e(se) : e(ce, -1);
		}), M(ae), M(D);
		var le = B(D, 2), ue = (e) => {
			var t = m4(), n = B(L(t), 2);
			J(n, 21, () => H(b), (e) => e.name, (e, t) => {
				var n = p4();
				let r;
				var i = z(n);
				V(() => {
					r = Za(n, 1, "tool-chip svelte-182syzp", null, r, { failed: H(t).failed }), K(i, `${H(t).name ?? ""}${H(t).count > 1 ? ` × ${H(t).count}` : ""}${H(t).failed ? " · failed" : ""}`);
				}), G(e, n);
			}), M(n), M(t), G(e, t);
		};
		q(le, (e) => {
			H(b).length > 0 && e(ue);
		}), V((e, n, r, i, a) => {
			K(o, `${t.call.index ?? ""} of ${e ?? ""}`), K(f, `${n ?? ""} `), K(E, r), te = Za(D, 1, "lists svelte-182syzp", null, te, { "two-columns": c() }), K(ne, `Context changes · ${i ?? ""} · ${a ?? ""}`);
		}, [
			() => Q(t.indexed.analysis.modelCalls.length),
			() => t.call.usage.placeholder ? "Unavailable" : Z(t.call.reportedPromptTokens),
			() => t.call.usage.placeholder ? "Unavailable" : Yf(t.call.costAssessment),
			() => S(t.call.addedItemIds.length, "added", H(p)),
			() => S(t.call.droppedItemIds.length, "dropped", H(m))
		]), G(e, r);
	};
	q(O, (e) => {
		t.call ? e(ne, -1) : e(k);
	}), M(C), V(() => K(E, t.call ? s() ? "Latest call" : `Call ${t.call.index}` : "Latest call")), G(e, C), Ze(), i();
}
ea(["click"]);
// src/lib/state/session-sections.ts
var y4 = [
	"summary",
	"call",
	"chart",
	"details",
	"lifespans"
], b4 = [
	"summary",
	"chart",
	"details",
	"lifespans"
], x4 = [
	"summary",
	"call",
	"chart",
	"details",
	"lifespans"
];
function S4(e, t = b4) {
	let n = [];
	for (let r of e ?? t) y4.includes(r) && !n.includes(r) && n.push(r);
	return t.forEach((e, r) => {
		if (n.includes(e)) return;
		let i = t.slice(0, r).reverse().find((e) => n.includes(e));
		n.splice(i === void 0 ? 0 : n.indexOf(i) + 1, 0, e);
	}), n;
}
var C4 = /* @__PURE__ */ new Set(["summary", "call"]);
function w4(e) {
	let t = /* @__PURE__ */ new Map(), n = e.indexOf("details"), r = (e) => e !== void 0 && !C4.has(e), i = n >= 0 && (r(e[n - 1]) || r(e[n + 1])), a = i ? e.filter((e) => e !== "details") : e;
	if (a.forEach((e, n) => t.set(e, {
		column: C4.has(e) || e === "details" ? "1 / -1" : "1",
		row: String(n + 1)
	})), !i) return t;
	let o = r(e[n - 1]) ? e[n - 1] : e[n + 1], s = a.indexOf(o), c = s;
	for (; s > 0 && r(a[s - 1]);) --s;
	for (; c < a.length - 1 && r(a[c + 1]);) c += 1;
	return t.set("details", {
		column: "2",
		row: `${s + 1} / span ${c - s + 1}`
	}), t;
}
// src/lib/components/SessionView.svelte
var T4 = /* @__PURE__ */ W("<div class=\"summary-section svelte-okw1rh\"><!></div>"), E4 = /* @__PURE__ */ W("<div class=\"call-section svelte-okw1rh\"><!></div>"), D4 = /* @__PURE__ */ W("<button type=\"button\" aria-label=\"Copy view link\" class=\"svelte-okw1rh\"><span class=\"long-label\">Copy view link</span><span class=\"short-label\">Copy link</span></button>"), O4 = /* @__PURE__ */ W("<button type=\"button\" class=\"mobile-view-details svelte-okw1rh\">View call <span aria-hidden=\"true\">↓</span></button>"), k4 = /* @__PURE__ */ W("<button type=\"button\" class=\"mobile-view-details svelte-okw1rh\">View item <span aria-hidden=\"true\">↓</span></button>"), A4 = /* @__PURE__ */ W("<p class=\"river-pending svelte-okw1rh\" role=\"status\">Drawing the River…</p>"), j4 = /* @__PURE__ */ W("<div class=\"selection-location-note svelte-okw1rh\" role=\"status\"><span>The selected item has no presence in the current River view.</span> <button type=\"button\">Reveal in River</button> <button type=\"button\">Clear item</button></div>"), M4 = /* @__PURE__ */ W("<div class=\"item-hover-position svelte-okw1rh\"><!></div>"), N4 = /* @__PURE__ */ W("<!> <div class=\"chart-area svelte-okw1rh\"><!> <!> <!></div>", 1), P4 = /* @__PURE__ */ W("<div class=\"no-model-calls svelte-okw1rh\"><h3 class=\"svelte-okw1rh\">No model calls</h3> <p class=\"svelte-okw1rh\">This session has no completed assistant model responses on its current branch.</p> <p class=\"svelte-okw1rh\">Terminal compaction summaries, if present, remain available in Context lifespans.</p></div>"), F4 = /* @__PURE__ */ W("<section class=\"panel river-panel svelte-okw1rh\"><div class=\"panel-head svelte-okw1rh\"><div class=\"svelte-okw1rh\"><h2 class=\"svelte-okw1rh\"> </h2> <!></div> <div class=\"panel-actions svelte-okw1rh\"><!> <!> <!> <button type=\"button\" class=\"clear-selection svelte-okw1rh\"><span class=\"long-label\">Clear selection</span><span class=\"short-label\">Clear</span></button></div></div> <div class=\"visualization-tabs svelte-okw1rh\" role=\"tablist\" aria-label=\"Context visualization\"><button id=\"river-tab\" type=\"button\" role=\"tab\" aria-controls=\"river-panel\" class=\"svelte-okw1rh\">River</button> <button id=\"composition-tab\" type=\"button\" role=\"tab\" aria-controls=\"composition-panel\" class=\"svelte-okw1rh\">Composition</button></div> <div id=\"river-panel\" class=\"visualization-panel svelte-okw1rh\" role=\"tabpanel\" aria-labelledby=\"river-tab\" tabindex=\"0\"><!></div> <div id=\"composition-panel\" class=\"visualization-panel svelte-okw1rh\" role=\"tabpanel\" aria-labelledby=\"composition-tab\" tabindex=\"0\"><!></div></section>"), I4 = /* @__PURE__ */ W("<aside id=\"inspector\" aria-label=\"Inspector\" tabindex=\"-1\"><!></aside>"), L4 = /* @__PURE__ */ W("<section class=\"panel lifespan-panel svelte-okw1rh\"><!></section>"), R4 = /* @__PURE__ */ W("<div class=\"session-view\" role=\"presentation\"><div></div></div>"), z4 = {
	hash: "svelte-okw1rh",
	code: ".panel.svelte-okw1rh {background:var(--surface);border:0;border-radius:var(--radius);padding:var(--panel-padding);margin-top:14px;min-width:0;}.river-panel.svelte-okw1rh {container:river-panel / inline-size;}.panel-head.svelte-okw1rh {display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 16px;align-items:start;margin-bottom:10px;min-width:0;}.panel-head.svelte-okw1rh > :where(.svelte-okw1rh) {min-width:0;}.river-panel.svelte-okw1rh > .panel-head:where(.svelte-okw1rh) > div:where(.svelte-okw1rh):first-child {display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;}h2.svelte-okw1rh {font-size:var(--text-lg);margin:0;}.panel-actions.svelte-okw1rh {display:flex;align-items:center;gap:8px;flex-wrap:wrap;}.mobile-view-details.svelte-okw1rh {display:none;}#inspector.svelte-okw1rh {scroll-margin-top:16px;}.selected-item-summary {scroll-margin:16px;}.exploration-grid.svelte-okw1rh {display:grid;min-width:0;grid-template-columns:minmax(0, 1fr);align-items:start;gap:var(--panel-gap);}.exploration-grid.svelte-okw1rh > :where(.svelte-okw1rh) {grid-column:1;min-width:0;margin-top:0;}\n  @container highwater (min-width: 1051px) {.exploration-grid.occupied.svelte-okw1rh {grid-template-columns:minmax(0, 1fr) 320px;}.exploration-grid.occupied.svelte-okw1rh > :where(.svelte-okw1rh) {grid-column:var(--wide-column);grid-row:var(--wide-row);}.exploration-grid.occupied.svelte-okw1rh > .inspector-column.beside:where(.svelte-okw1rh) {position:sticky;top:16px;max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);overflow-y:auto;overscroll-behavior:contain;scrollbar-color:var(--control-border) var(--plot);scrollbar-width:thin;}\n  }.visualization-tabs.svelte-okw1rh {display:flex;gap:6px;margin:0 0 10px;border-bottom:1px solid var(--separator);}.visualization-tabs.svelte-okw1rh button:where(.svelte-okw1rh) {background:transparent;border:0;border-bottom:2px solid transparent;border-radius:0;}.visualization-tabs.svelte-okw1rh button[aria-selected='true']:where(.svelte-okw1rh) {border-color:var(--accent);background:transparent;color:var(--accent);}.visualization-panel.svelte-okw1rh {min-width:0;}.visualization-panel[hidden].svelte-okw1rh {display:none;}.no-model-calls.svelte-okw1rh {padding:12px;border:1px solid var(--separator);border-radius:var(--radius);background:var(--plot);}.no-model-calls.svelte-okw1rh h3:where(.svelte-okw1rh) {margin:0;color:var(--text-strong);font-size:14px;}.no-model-calls.svelte-okw1rh p:where(.svelte-okw1rh) {margin:4px 0 0;color:var(--secondary);font-size:var(--text-sm);}.inspector-column.svelte-okw1rh {display:grid;align-self:start;gap:var(--panel-gap);min-width:0;}.chart-area.svelte-okw1rh {position:relative;min-width:0;}.river-pending.svelte-okw1rh {min-height:360px;margin:0;padding:24px;color:var(--text);}.selection-location-note.svelte-okw1rh {display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px;color:var(--text);font-size:var(--text-sm);}.item-hover-position.svelte-okw1rh {position:fixed;z-index:5;pointer-events:none;}\n  @container highwater (max-width: 1050px) {.clear-selection.svelte-okw1rh,\n    .panel-actions.svelte-okw1rh:has(.clear-selection:where(.svelte-okw1rh):only-child) {display:none;}.mobile-view-details.svelte-okw1rh {display:inline-block;white-space:nowrap;}.panel-actions.svelte-okw1rh button:where(.svelte-okw1rh) {padding-inline:6px;font-size:var(--text-sm);}\n  }.panel-head.svelte-okw1rh .short-label {display:none;}\n  @container river-panel (max-width: 610px) {.panel-head.svelte-okw1rh .long-label {display:none;}.panel-head.svelte-okw1rh .short-label {display:inline;}\n  }\n  @container highwater (max-width: 850px) {.item-hover-position.svelte-okw1rh {display:none;}\n  }"
};
function B4(e, t) {
	Xe(t, !0), Ja(e, z4);
	let n = X(t, "sessions", 19, () => []), r = X(t, "sessionReference", 3, null), i = X(t, "presentation", 31, () => an(ts())), a = X(t, "viewState", 15, null), o = X(t, "riverSessionId", 15, null), s = X(t, "onPreferencesChange", 3, () => {}), c = X(t, "copyDisabled", 3, !1), l = X(t, "keyboardScope", 3, "window"), u = X(t, "onStopFollowing", 3, () => {}), d = X(t, "sections", 3, b4), f = X(t, "following", 3, !1), p = X(t, "density", 3, "standard"), m = S4(Fi(() => d())), h = w4(m), g = /* @__PURE__ */ P(() => f() && m.includes("call"));
	function _(e) {
		let t = h.get(e);
		return `--wide-column:${t.column};--wide-row:${t.row}`;
	}
	let v = /* @__PURE__ */ P(() => r() ?? t.indexed.analysis.session.id), y = /* @__PURE__ */ F(Qo()), b = /* @__PURE__ */ F(Qo()), x = null, S = null, ee = /* @__PURE__ */ F(0), C = /* @__PURE__ */ F(0), w = /* @__PURE__ */ F(null);
	function T(e) {
		i(e), s()(e);
	}
	let E = /* @__PURE__ */ F(cs()), D, te = /* @__PURE__ */ F("river"), O = /* @__PURE__ */ F("cumulative"), k = /* @__PURE__ */ F(""), ne = /* @__PURE__ */ F(null), A = /* @__PURE__ */ F(null), re = 0, ie = 0, ae = /* @__PURE__ */ F(null), oe = /* @__PURE__ */ F(null), se = 0, ce = () => ({
		ready: !1,
		isFitAll: !0,
		zoomFactor: 1,
		canZoomIn: !1,
		canZoomOut: !1,
		totalCallCount: 0,
		firstVisibleCallIndex: null,
		lastVisibleCallIndex: null
	}), le = /* @__PURE__ */ F(ce()), ue = /* @__PURE__ */ F(null), de = /* @__PURE__ */ F(null), fe = /* @__PURE__ */ F(null), pe = /* @__PURE__ */ F(null), me = /* @__PURE__ */ F(!1), he = /* @__PURE__ */ F(!1), j = /* @__PURE__ */ F(!1);
	function ge(e) {
		let t = e > 0 && (H(me) ? e <= 540 : e <= 520);
		t !== H(me) && I(me, t, !0);
		let n = p() === "compact" ? 510 : 540;
		I(he, e > 0 && (H(he) ? e <= n + 20 : e <= n), !0);
		let r = e > 0 && (H(j) ? e <= 780 : e <= 760);
		r !== H(j) && I(j, r, !0);
	}
	function _e(e) {
		e !== o() && requestAnimationFrame(() => setTimeout(() => {
			(r() ?? t.indexed.analysis.session.id) !== e || Te || o(e);
		}));
	}
	let ve = /* @__PURE__ */ P(() => H(E).pinnedCallIndex === null ? null : t.indexed?.callByIndex.get(H(E).pinnedCallIndex) ?? null), ye = /* @__PURE__ */ P(() => H(E).selectedItemId ? t.indexed?.itemById.get(H(E).selectedItemId) ?? null : null), be = /* @__PURE__ */ P(() => H(ye) !== null && H(ye).presence.length > 0 && H(de)?.itemId === H(ye).id && !H(de).visible), xe = /* @__PURE__ */ P(() => H(E).hoveredItemId ? t.indexed?.itemById.get(H(E).hoveredItemId) ?? null : null), Se = /* @__PURE__ */ P(() => t.indexed?.analysis.modelCalls.map((e) => e.index) ?? []), Ce = /* @__PURE__ */ P(() => H(te) === "river" ? "Context River" : "Composition");
	sr(() => {
		let e = t.indexed, n = H(v);
		Fi(() => {
			let t = S;
			if (t === e) _e(n);
			else {
				if (t && t.analysis.session.id === e.analysis.session.id) {
					let n = H(E).pinnedCallIndex;
					I(E, ds(H(E), t, e)), n !== null && H(E).pinnedCallIndex === null && H(O) === "cumulative" && I(k, "The pinned call is no longer available; cumulative scope now covers the whole session."), H(oe) && !e.itemById.has(H(oe).itemId) && I(oe, null), H(ne)?.kind === "reveal-item" && (!e.itemById.has(H(ne).itemId) || H(E).selectedItemId !== H(ne).itemId ? I(ne, null) : I(ne, {
						...H(ne),
						referenceCallIndex: H(E).pinnedCallIndex
					}));
				} else t && (I(E, cs()), I(ae, null), I(y, Qo()), I(b, Qo()), I(te, "river"), I(O, "cumulative"), I(k, ""), I(ne, null), I(oe, null), I(de, null), Pe(), I(w, null), I(ee, 0), I(C, 0));
				S = e, _e(n);
			}
		});
	}), sr(() => {
		a({
			linkedView: {
				session: H(v),
				view: H(te),
				display: i().river.display,
				scope: H(O),
				pin: H(E).pinnedCallIndex,
				item: H(E).selectedItemId,
				range: H(w) ? H(w).range : xs(H(le), H(Se))
			},
			navigationRevision: H(C),
			riverReady: o() === H(v),
			settled: H(te) === "composition" || H(Se).length === 0 || H(le).ready && (!H(ne) || H(ee) === H(ne).id)
		});
	}), sr(() => {
		t.indexed?.analysis.modelCalls.length === 0 && (H(ne) !== null || H(le).ready || !H(le).isFitAll || H(le).totalCallCount !== 0) && (I(ne, null), Pe());
	}), sr(() => {
		H(E), H(te), t.indexed, H(ve), H(ye), o(), x = Zo(D).activeElement;
	}), ar(() => {
		H(E), H(te), t.indexed, H(ve), H(ye), o(), Fi(we);
	});
	function we() {
		!x || x.isConnected || Zo(D).activeElement !== document.body && Zo(D).activeElement !== null && Zo(D).activeElement?.isConnected || (Zo(D).getElementById("selected-item-summary") ?? Zo(D).getElementById("pinned-call-summary") ?? Zo(D).getElementById(H(te) === "river" ? "river-tab" : "composition-tab"))?.focus({ preventScroll: !0 });
	}
	ar(() => {
		H(ue), H(xe), H(fe), Fi(Je);
	});
	let Te = !1;
	Uo(() => {
		l() === "window" && window.addEventListener("keydown", tt);
		let e = typeof ResizeObserver > "u" ? null : new ResizeObserver(([e]) => {
			let t = e.contentRect.width;
			requestAnimationFrame(() => {
				Te || ge(t);
			});
		});
		return e?.observe(D), () => {
			Te = !0, e?.disconnect(), l() === "window" && window.removeEventListener("keydown", tt);
		};
	});
	function Ee(e) {
		return e.session !== H(v) || o() !== H(v) ? !1 : (I(E, {
			...cs(),
			selectedItemId: e.item,
			pinnedCallIndex: e.pin
		}), I(te, e.view, !0), i({
			...i(),
			river: {
				...i().river,
				display: e.display
			}
		}), I(O, e.scope, !0), I(k, ""), I(w, { range: e.range }), I(ne, t.indexed.analysis.modelCalls.length ? e.range ? {
			id: ++re,
			kind: "range",
			startCallIndex: e.range[0],
			endCallIndex: e.range[1]
		} : {
			id: ++re,
			kind: "fit"
		} : null), H(ne) || I(w, null), !0);
	}
	function De() {
		let e = H(Se)[H(Se).length - 1];
		e !== void 0 && m.includes("call") ? (I(E, {
			...H(E),
			pinnedCallIndex: e
		}), I(k, ""), I(C, H(C) + 1), I(ne, {
			id: ++re,
			kind: "recent",
			minCallSpacing: 4
		})) : We("latest");
	}
	function Oe() {
		I(ae, null), u()(), I(E, {
			...H(E),
			pinnedCallIndex: null
		});
	}
	function ke() {
		I(ae, H(v), !0), Ae();
	}
	function Ae() {
		let e = H(v);
		Ai().then(() => {
			if (e !== H(v)) return;
			let t = Zo(D).getElementById("pinned-call-summary");
			t?.scrollIntoView({ block: "start" }), t?.focus({ preventScroll: !0 });
		});
	}
	function je() {
		let e = Zo(D).getElementById("call-overview-details");
		e && (I(ae, null), e.scrollIntoView({ block: "center" }), e.focus({ preventScroll: !0 }));
	}
	function Me() {
		I(te, "composition"), I(O, "atCall"), Ai().then(() => {
			let e = Zo(D).getElementById("composition-tab");
			e?.scrollIntoView({ block: "start" }), e?.focus({ preventScroll: !0 });
		});
	}
	function Ne(e) {
		I(ee, e, !0), e === H(ne)?.id && I(w, null);
	}
	function Pe() {
		I(le, ce());
	}
	function Fe(e) {
		H(E).hoveredCallIndex !== e && I(E, {
			...H(E),
			hoveredCallIndex: e
		});
	}
	function Ie(e) {
		u()(), I(E, {
			...H(E),
			pinnedCallIndex: e
		}), I(k, "");
	}
	function Le(e) {
		I(O, e, !0);
	}
	function N(e) {
		H(te) === "river" && I(le, e);
	}
	function Re(e) {
		(e?.itemId !== H(de)?.itemId || e?.visible !== H(de)?.visible) && I(de, e);
	}
	function ze(e) {
		t.indexed?.itemById.has(e) && H(Se).length !== 0 && (I(C, H(C) + 1), I(te, "river"), I(ne, {
			id: ++re,
			kind: "reveal-item",
			itemId: e,
			referenceCallIndex: H(E).pinnedCallIndex
		}), Ai().then(() => {
			Zo(D).querySelector("#river-panel .chart-area")?.scrollIntoView({ block: "nearest" });
		}));
	}
	function Be(e) {
		t.indexed?.itemById.has(e) && I(oe, {
			requestId: ++se,
			itemId: e
		});
	}
	function Ve() {
		let e = H(v), n = H(ye)?.id ?? null, r = ++ie;
		if (n === null) {
			let e = Zo(D).getElementById("inspector");
			if (!e) return;
			e.scrollIntoView({ block: "start" }), e.focus({ preventScroll: !0 });
		} else Ai().then(() => {
			if (r !== ie || e !== H(v) || H(E).selectedItemId !== n || !t.indexed?.itemById.has(n)) return;
			let i = Zo(D).getElementById("inspector"), a = Zo(D).getElementById("selected-item-summary");
			if (i && a) {
				if (getComputedStyle(i).overflowY !== "visible" && i.scrollHeight > i.clientHeight) {
					let e = i.getBoundingClientRect(), t = a.getBoundingClientRect();
					t.top < e.top + 12 ? i.scrollTop -= e.top + 12 - t.top : t.bottom > e.bottom - 12 && (i.scrollTop += t.bottom - (e.bottom - 12)), a.focus({ preventScroll: !0 });
				} else a.scrollIntoView({ block: "start" }), a.focus({ preventScroll: !0 });
			}
		});
	}
	function He(e, n = !1) {
		if (!t.indexed?.callByIndex.has(e)) return;
		let r = H(v), i = t.indexed.callByIndex.get(e)?.sourceRecordId, a = H(E).selectedItemId, o = ++ie;
		n ? Ge(e) : Ie(e), Ai().then(() => {
			if (o !== ie || r !== H(v) || H(E).selectedItemId !== a || H(ve)?.sourceRecordId !== i) return;
			let e = Zo(D).getElementById("pinned-call-summary");
			e?.scrollIntoView({ block: "nearest" }), e?.focus({ preventScroll: !0 });
		});
	}
	function Ue() {
		H(g) ? Ye(null) : (u()(), I(E, cs()), I(k, ""), I(ne, null));
	}
	function We(e) {
		(e === "fit" || e === "latest") && I(C, H(C) + 1), I(ne, {
			id: ++re,
			kind: e
		});
	}
	function Ge(e) {
		Ie(e), I(ne, {
			id: ++re,
			kind: "ensure-call",
			callIndex: e
		});
	}
	function Ke(e) {
		let t;
		if (e.key === "Home") t = "river";
		else if (e.key === "End") t = "composition";
		else if (e.key === "ArrowLeft" || e.key === "ArrowRight") t = H(te) === "river" ? "composition" : "river";
		else return;
		e.preventDefault(), I(te, t, !0);
		let n = t === "river" ? "river-tab" : "composition-tab";
		Zo(D).getElementById(n)?.focus();
	}
	function qe(e, t) {
		e === null ? (I(ue, null), I(pe, null)) : t && I(ue, {
			x: t.clientX,
			y: t.clientY
		}), H(E).hoveredItemId !== e && I(E, {
			...H(E),
			hoveredItemId: e
		});
	}
	function Je() {
		if (!H(fe) || !H(ue)) return;
		let e = H(fe).getBoundingClientRect();
		if (e.width === 0 || e.height === 0) return;
		let { x: t, y: n } = H(ue), r = t + 14, i = n + 14, a = r + e.width <= window.innerWidth - 12 ? r : t - 14 - e.width, o = i + e.height <= window.innerHeight - 12 ? i : n - 14 - e.height, s = {
			left: Math.round(Math.min(Math.max(12, a), Math.max(12, window.innerWidth - e.width - 12))),
			top: Math.round(Math.min(Math.max(12, o), Math.max(12, window.innerHeight - e.height - 12)))
		};
		(s.left !== H(pe)?.left || s.top !== H(pe)?.top) && I(pe, s);
	}
	function Ye(e) {
		H(ne)?.kind === "reveal-item" && H(ne).itemId !== e && I(ne, null), H(oe) && H(oe).itemId !== e && I(oe, null), I(E, {
			...H(E),
			selectedItemId: e
		});
	}
	function Qe(e, t) {
		Ye(e), t !== void 0 && Ie(t);
	}
	function $e(e) {
		H(ne)?.kind === "reveal-item" && I(ne, null), u()(), I(E, {
			...H(E),
			pinnedCallIndex: e
		});
	}
	function et() {
		let e = Zo(D).activeElement?.closest("details[open]") ?? Zo(D).querySelector(".view-options[open]");
		if (e instanceof HTMLDetailsElement) return e.open = !1, e.querySelector("summary")?.focus(), !0;
		if (H(A)?.dismissEconomics()) return !0;
		if (H(E).selectedItemId !== null || H(E).pinnedCallIndex !== null && !H(g)) {
			let e = H(E).pinnedCallIndex;
			return I(E, ls(H(E))), H(E).pinnedCallIndex !== e && u()(), H(ne)?.kind === "reveal-item" && H(E).selectedItemId !== H(ne).itemId && I(ne, null), !0;
		}
		return !H(le).isFitAll && (We("fit"), !0);
	}
	function tt(e) {
		if (e.key === "Escape" && !e.defaultPrevented) {
			(et() || l() === "window") && e.preventDefault();
			return;
		}
		if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || H(te) !== "river") return;
		let n = e.key === "ArrowLeft" || e.key === "h" || e.key === "H" ? -1 : e.key === "ArrowRight" || e.key === "l" || e.key === "L" ? 1 : null;
		if (n === null) return;
		let r = e.target;
		if (!(r instanceof Element)) return;
		let i = l() === "window" && r === document.body && document.querySelectorAll("main").length === 1, a = t.keyboardOwner ?? D;
		if (!i && !a?.contains(r) || [
			"h",
			"l",
			"H",
			"L"
		].includes(e.key) && i || r.closest(".turn-stats .table-scroll, input, textarea, select, [contenteditable]:not([contenteditable=\"false\"]), [role=\"tab\"], [role=\"slider\"], [role=\"spinbutton\"], [role=\"combobox\"], [role=\"listbox\"], [role=\"menu\"], [role=\"radio\"]")) return;
		let o = l() === "root" ? r.closest("[data-call-index]")?.getAttribute("data-call-index") : null, s = e.shiftKey || e.key === "H" || e.key === "L", c = o ? Number(o) : H(E).pinnedCallIndex, u = s ? ps(t.indexed.analysis.turns ?? [], c, H(le), n) : fs(H(Se), c, H(le), n);
		e.preventDefault(), u !== null && (i && D.querySelector(".river-scroll")?.focus({ preventScroll: !0 }), Ge(u), l() === "root" && r.closest(".call-target") && Ai().then(() => D.querySelector(`.call-target[aria-label="Pin model call ${u}"]`)?.focus({ preventScroll: !0 })));
	}
	var nt = {
		restoreView: Ee,
		followLatest: De
	}, rt = R4();
	$i("resize", cn, Je);
	var it = L(rt);
	let at;
	return J(it, 20, () => m, (e) => e, (e, r) => {
		var a = pa(), s = R(a), d = (e) => {
			var i = T4();
			wa(L(i), () => H(v), (e) => {
				h_(e, {
					get indexed() {
						return t.indexed;
					},
					get sessionId() {
						return H(v);
					},
					get sessions() {
						return n();
					},
					get compact() {
						return H(j);
					},
					onInspectCall: (e) => He(e, !0)
				});
			}), M(i), V((e) => $a(i, e), [() => _(r)]), G(e, i);
		}, p = (e) => {
			var n = E4(), i = L(n);
			{
				let e = /* @__PURE__ */ P(() => !H(j));
				v4(i, {
					get indexed() {
						return t.indexed;
					},
					get call() {
						return H(ve);
					},
					get following() {
						return f();
					},
					get twoColumns() {
						return H(e);
					},
					onSelectItem: (e) => {
						Ye(e), Ve();
					},
					onViewDetails: ke,
					onShowComposition: Me
				});
			}
			M(n), V((e) => $a(n, e), [() => _(r)]), G(e, n);
		}, m = (e) => {
			var n = F4(), a = L(n), s = L(a), d = L(s), p = z(d, !0), m = B(d, 2), h = (e) => {
				{
					let n = /* @__PURE__ */ P(() => H(te) === "river"), r = /* @__PURE__ */ P(() => t.indexed.analysis.contextItems.some((e) => e.kind === "system" || e.kind === "toolDefinition"));
					y_(e, {
						get isVisible() {
							return H(n);
						},
						get hasSystemOrTools() {
							return H(r);
						}
					});
				}
			};
			q(m, (e) => {
				H(te) === "river" && e(h);
			}), M(s);
			var y = B(s, 2), b = L(y), x = (e) => {
				var n = D4();
				V(() => n.disabled = c()), U("click", n, function(...e) {
					t.onCopyViewLink?.apply(this, e);
				}), G(e, n);
			};
			q(b, (e) => {
				t.onCopyViewLink && e(x);
			});
			var S = B(b, 2), ee = (e) => {
				var t = O4();
				U("click", t, Ae), G(e, t);
			};
			q(S, (e) => {
				H(ve) && e(ee);
			});
			var C = B(S, 2), w = (e) => {
				var t = k4();
				U("click", t, Ve), G(e, t);
			};
			q(C, (e) => {
				H(ye) && e(w);
			});
			var D = B(C, 2);
			M(y), M(a);
			var re = B(a, 2), ie = L(re), ae = B(ie, 2);
			M(re);
			var oe = B(re, 2), se = L(oe), ce = (e) => {
				var n = N4(), r = R(n);
				wa(r, () => H(v), (e) => {
					{
						let n = /* @__PURE__ */ P(() => H(te) === "river");
						pu(e, {
							get turns() {
								return t.indexed.analysis.turns;
							},
							get compact() {
								return H(he);
							},
							get isVisible() {
								return H(n);
							},
							get viewport() {
								return H(le);
							},
							get callIndices() {
								return H(Se);
							},
							get pinnedCallIndex() {
								return H(E).pinnedCallIndex;
							},
							onSelectCall: Ge,
							onFitAll: () => We("fit"),
							onZoomIn: () => We("zoom-in"),
							onZoomOut: () => We("zoom-out")
						});
					}
				});
				var a = B(r, 2), s = L(a), c = (e) => {
					G(e, A4());
				}, d = (e) => {
					var n = pa();
					wa(R(n), () => H(v), (e) => {
						{
							let n = /* @__PURE__ */ P(() => H(te) === "river"), r = /* @__PURE__ */ P(() => f() ? u() : void 0), a = /* @__PURE__ */ P(() => l() === "window");
							Ao(t4(e, {
								get indexed() {
									return t.indexed;
								},
								get preferences() {
									return i();
								},
								onPreferencesChange: T,
								get pinnedCallIndex() {
									return H(E).pinnedCallIndex;
								},
								get hoveredCallIndex() {
									return H(E).hoveredCallIndex;
								},
								get selectedItemId() {
									return H(E).selectedItemId;
								},
								get hoveredItemId() {
									return H(E).hoveredItemId;
								},
								get navigationCommand() {
									return H(ne);
								},
								get isVisible() {
									return H(n);
								},
								onViewportChange: N,
								get onNavigateAway() {
									return H(r);
								},
								onNavigationSettled: Ne,
								onSelectionVisibility: Re,
								onHoverCall: Fe,
								onPinCall: Ie,
								onHoverItem: qe,
								onSelectItem: Ye,
								onEmptyClick: $e,
								onEscape: et,
								get consumeUnhandledEscape() {
									return H(a);
								}
							}), (e) => I(A, e, !0), () => H(A));
						}
					}), G(e, n);
				};
				q(s, (e) => {
					o() === H(v) ? e(d, -1) : e(c);
				});
				var p = B(s, 2), m = (e) => {
					var t = j4(), n = B(L(t), 2), r = B(n, 2);
					M(t), U("click", n, () => ze(H(ye).id)), U("click", r, () => Ye(null)), G(e, t);
				};
				q(p, (e) => {
					H(be) && H(ye) && e(m);
				});
				var h = B(p, 2), g = (e) => {
					var n = M4();
					Dg(L(n), {
						get item() {
							return H(xe);
						},
						get indexed() {
							return t.indexed;
						}
					}), M(n), Ao(n, (e) => I(fe, e), () => H(fe)), V(() => $a(n, `left:${H(pe)?.left ?? 12}px;top:${H(pe)?.top ?? 12}px`)), G(e, n);
				};
				q(h, (e) => {
					H(xe) && H(E).selectedItemId !== H(E).hoveredItemId && e(g);
				}), M(a), G(e, n);
			}, ue = (e) => {
				G(e, P4());
			};
			q(se, (e) => {
				t.indexed.analysis.modelCalls.length > 0 ? e(ce) : e(ue, -1);
			}), M(oe);
			var de = B(oe, 2);
			wa(L(de), () => H(v), (e) => {
				{
					let n = /* @__PURE__ */ P(() => H(te) === "composition");
					eu(e, {
						get indexed() {
							return t.indexed;
						},
						get pinnedCallIndex() {
							return H(E).pinnedCallIndex;
						},
						get selectedItemId() {
							return H(E).selectedItemId;
						},
						get isVisible() {
							return H(n);
						},
						get scope() {
							return H(O);
						},
						get endpointNotice() {
							return H(k);
						},
						onScopeChange: Le,
						onPinCall: Ie,
						onUnpinCall: Oe,
						onSelectItem: Ye,
						onRevealInRiver: ze,
						onViewDetails: Ve,
						onFindInLifespans: Be,
						get compact() {
							return H(me);
						}
					});
				}
			}), M(de), M(n), V((e) => {
				$a(n, e), K(p, H(Ce)), Y(D, "aria-label", H(g) ? "Clear selected item" : "Clear selected item and pinned call"), Y(D, "title", H(g) ? "Clears the selected item. The latest call stays pinned while following." : "Clears the selected item and pinned call"), D.disabled = H(E).selectedItemId === null && (H(g) || H(E).pinnedCallIndex === null), Y(ie, "aria-selected", H(te) === "river"), Y(ie, "tabindex", H(te) === "river" ? 0 : -1), Y(ae, "aria-selected", H(te) === "composition"), Y(ae, "tabindex", H(te) === "composition" ? 0 : -1), Y(oe, "hidden", H(te) !== "river"), Y(de, "hidden", H(te) !== "composition");
			}, [() => _(r)]), U("click", D, Ue), U("click", ie, () => I(te, "river")), U("keydown", ie, Ke), U("click", ae, () => I(te, "composition")), U("keydown", ae, Ke), G(e, n);
		}, x = (e) => {
			var i = I4();
			let a;
			var o = L(i);
			{
				let e = /* @__PURE__ */ P(() => H(Se).length > 0), r = /* @__PURE__ */ P(() => H(ae) === H(v) ? je : void 0), i = /* @__PURE__ */ P(() => f() ? "Back to latest call" : "Back to call overview");
				xg(o, {
					get indexed() {
						return t.indexed;
					},
					get sessionId() {
						return H(v);
					},
					get loadItemContent() {
						return t.loadItemContent;
					},
					get sessions() {
						return n();
					},
					get pinnedCall() {
						return H(ve);
					},
					get selectedItem() {
						return H(ye);
					},
					get callSections() {
						return H(b);
					},
					get itemSections() {
						return H(y);
					},
					get pinnedCallIndex() {
						return H(E).pinnedCallIndex;
					},
					get hoveredCallIndex() {
						return H(E).hoveredCallIndex;
					},
					get hasCalls() {
						return H(e);
					},
					onClosePinnedCall: Oe,
					get onBackToCallOverview() {
						return H(r);
					},
					get backToCallOverviewLabel() {
						return H(i);
					},
					onCloseItem: () => Ye(null),
					onSelectItem: Ye,
					onPinCall: Ie,
					onInspectCall: He,
					onRevealInRiver: ze
				});
			}
			M(i), V((e, t) => {
				a = Za(i, 1, "inspector-column svelte-okw1rh", null, a, {
					beside: e,
					empty: !H(ve) && !H(ye)
				}), $a(i, t);
			}, [() => h.get("details")?.column === "2", () => _(r)]), G(e, i);
		}, S = (e) => {
			var n = L4();
			wa(L(n), () => H(v), (e) => {
				pd(e, {
					get indexed() {
						return t.indexed;
					},
					get selectedItemId() {
						return H(E).selectedItemId;
					},
					get pinnedCallIndex() {
						return H(E).pinnedCallIndex;
					},
					onSelectItem: Qe,
					onHoverItem: qe,
					get findRequest() {
						return H(oe);
					},
					get compact() {
						return H(me);
					}
				});
			}), M(n), V((e) => $a(n, e), [() => _(r)]), G(e, n);
		};
		q(s, (e) => {
			r === "summary" ? e(d) : r === "call" ? e(p, 1) : r === "chart" ? e(m, 2) : r === "details" ? e(x, 3) : r === "lifespans" && e(S, 4);
		}), G(e, a);
	}), M(it), M(rt), Ao(rt, (e) => D = e, () => D), V(() => at = Za(it, 1, "exploration-grid svelte-okw1rh", null, at, { occupied: H(ye) !== null || H(ve) !== null })), U("keydown", rt, function(...e) {
		(l() === "root" ? tt : void 0)?.apply(this, e);
	}), G(e, rt), Ze(nt);
}
ea(["keydown", "click"]);
// src/lib/economics-validation.ts
var V4 = /* @__PURE__ */ new Set([
	"piModelRates",
	"sourceModelRates",
	"providerReported",
	"unknown"
]), H4 = /* @__PURE__ */ new Set([
	"complete",
	"partial",
	"missing",
	"unsupported"
]), U4 = /* @__PURE__ */ new Set([
	"reported",
	"notReported",
	"notRetainedByPi",
	"unsupported"
]), W4 = .25, G4 = .5, K4 = "adjacent-cache-read-share-v1", q4 = 1e3;
function J4(e, t) {
	if (e !== null && (!Number.isFinite(e) || e < 0 || e > 1)) throw new $(`${t} is outside 0..1`);
}
function Y4(e, t, n, r) {
	if (n === 0) {
		if (e !== null || t !== 0) throw new $(`${r} has an invalid zero denominator`);
		return;
	}
	let i = t / n;
	if (e === null || Math.abs(e - i) > Math.max(1e-12, i * 1e-9)) throw new $(`${r} disagrees with its reported token buckets`);
}
function X4(e) {
	let t = e.economics;
	if (!t || typeof t != "object") throw new $(`Call ${e.index} has no economics record`);
	if (!H4.has(t.usageCompleteness) || !H4.has(t.costCompleteness) || !U4.has(t.cacheWriteStatus)) throw new $(`Call ${e.index} has an unsupported economics status`);
	if (!Array.isArray(t.explanationCodes) || t.explanationCodes.some((e) => typeof e != "string")) throw new $(`Call ${e.index} has invalid economics explanations`);
	pf(t.promptTokens, `Call ${e.index} economics promptTokens`);
	for (let [t, n] of [
		["input", e.usage.input],
		["output", e.usage.output],
		["recordedOutput", e.usage.recordedOutput],
		["cacheRead", e.usage.cacheRead],
		["cacheWrite", e.usage.cacheWrite],
		["cacheWrite1h", e.usage.cacheWrite1h],
		["reasoning", e.usage.reasoning],
		["totalTokens", e.usage.totalTokens],
		["reportedPromptTokens", e.reportedPromptTokens],
		["reportedCompletionTokens", e.reportedCompletionTokens],
		["reportedTotalTokens", e.reportedTotalTokens],
		["cumulativeReportedPromptTokens", e.cumulativeReportedPromptTokens],
		["cumulativeReportedCompletionTokens", e.cumulativeReportedCompletionTokens],
		["cumulativeReportedReasoningTokens", e.cumulativeReportedReasoningTokens]
	]) pf(n, `Call ${e.index} ${t}`);
	if (![
		"includesReasoning",
		"excludesReasoning",
		"unknown"
	].includes(e.usage.outputReasoningRelationship)) throw new $(`Call ${e.index} has an unsupported output/reasoning relationship`);
	let n = e.usage.placeholder;
	if (n !== null) {
		if (!n || typeof n != "object" || Array.isArray(n) || n.reason !== "failedAttempt") throw new $(`Call ${e.index} has invalid usage placeholder evidence`);
		for (let t of [
			n.input,
			n.output,
			n.cacheRead,
			n.cacheWrite,
			n.totalTokens
		]) if (t !== 0) throw new $(`Call ${e.index} has nonzero or missing placeholder counters`);
		for (let t of [n.cacheWrite1h, n.reasoning]) if (t !== null && t !== 0) throw new $(`Call ${e.index} has invalid placeholder breakdowns`);
		if (n.cost !== null) {
			let t = n.cost;
			if (!t || typeof t != "object" || Array.isArray(t) || [
				t.input,
				t.output,
				t.cacheRead,
				t.cacheWrite,
				t.total
			].some((e) => e !== null && e !== 0)) throw new $(`Call ${e.index} has invalid placeholder cost`);
		}
		if ([
			e.usage.input,
			e.usage.output,
			e.usage.recordedOutput,
			e.usage.cacheRead,
			e.usage.cacheWrite,
			e.usage.cacheWrite1h,
			e.usage.reasoning,
			e.usage.totalTokens,
			e.reportedPromptTokens,
			e.reportedCompletionTokens,
			e.reportedTotalTokens
		].some((e) => e !== null) || e.cost !== null) throw new $(`Call ${e.index} treats placeholder counters as measured usage`);
	}
	let r = e.cost ? [
		e.cost.input,
		e.cost.output,
		e.cost.cacheRead,
		e.cost.cacheWrite,
		e.cost.total
	] : [];
	for (let t of r) if (t !== null && !Number.isFinite(t)) throw new $(`Call ${e.index} has a non-finite raw cost`);
	if (r.some((e) => e !== null && e < 0) && t.costCompleteness === "complete") throw new $(`Call ${e.index} marks negative cost components as complete`);
	for (let [n, r] of [
		["cacheReadRatio", t.cacheReadRatio],
		["cacheWriteRatio", t.cacheWriteRatio],
		["freshRatio", t.freshRatio]
	]) J4(r, `Call ${e.index} economics ${n}`);
	if (Z4(e), t.piPromptCost !== null && (!Number.isFinite(t.piPromptCost) || t.piPromptCost < 0)) throw new $(`Call ${e.index} has an invalid calculated prompt cost`);
	let i = Of(t.policyId);
	if (t.policyId === null) {
		if (t.usageCompleteness !== "unsupported" || t.costCompleteness !== "unsupported" || t.cacheWriteStatus !== "unsupported" || t.promptTokens !== null || t.cacheReadRatio !== null || t.cacheWriteRatio !== null || t.freshRatio !== null || t.piPromptCost !== null || t.cacheRatioDiscontinuity !== null) throw new $(`Call ${e.index} has economics without a supported policy`);
		return;
	}
	if (!i || e.provider !== i.provider || e.api !== i.api || t.cacheWriteStatus !== i.cacheWriteStatus) throw new $(`Call ${e.index} has an unsupported economics policy`);
	if (t.usageCompleteness === "unsupported" || t.costCompleteness === "unsupported") throw new $(`Call ${e.index} marks a supported policy as unsupported`);
	if (t.piPromptCost !== null && t.costCompleteness !== "complete") throw new $(`Call ${e.index} has a prompt cost with incomplete components`);
	if (t.usageCompleteness !== "complete") {
		if (t.promptTokens !== null || t.cacheReadRatio !== null || t.cacheWriteRatio !== null || t.freshRatio !== null) throw new $(`Call ${e.index} derives ratios from incomplete usage`);
		return;
	}
	if (t.promptTokens === null) throw new $(`Call ${e.index} has complete usage without prompt tokens`);
	let a = e.usage.input, o = e.usage.cacheRead, s = e.usage.cacheWrite;
	if (pf(a, `Call ${e.index} input`), pf(o, `Call ${e.index} cacheRead`), pf(s, `Call ${e.index} cacheWrite`), a === null || o === null || i.hasWriteRatio && s === null) throw new $(`Call ${e.index} has incomplete normalized prompt buckets`);
	if (BigInt(a) + BigInt(o) + BigInt(i.hasWriteRatio ? s : 0) !== BigInt(t.promptTokens)) throw new $(`Call ${e.index} prompt tokens disagree with normalized buckets`);
	if (Y4(t.cacheReadRatio, o, t.promptTokens, `Call ${e.index} cacheReadRatio`), i.hasWriteRatio) Y4(t.cacheWriteRatio, s, t.promptTokens, `Call ${e.index} cacheWriteRatio`);
	else if (t.cacheWriteRatio !== null) throw new $(`Call ${e.index} has an unsupported cache-write ratio`);
	if (i.hasFreshRatio) Y4(t.freshRatio, a, t.promptTokens, `Call ${e.index} freshRatio`);
	else if (t.freshRatio !== null) throw new $(`Call ${e.index} has an unsupported fresh-input ratio`);
	if (t.costCompleteness === "complete" && t.usageCompleteness === "complete" && i.hasFreshRatio && t.piPromptCost === null) throw new $(`Call ${e.index} is missing a complete prompt cost`);
}
function Z4(e) {
	let t = e.economics.cacheRatioDiscontinuity;
	if (t === null) return;
	if (!t || typeof t != "object" || !Number.isSafeInteger(t.previousCallIndex) || t.previousCallIndex < 0 || !["drop", "rise"].includes(t.direction) || !["notable", "large"].includes(t.magnitude) || t.method !== K4 || !Number.isFinite(t.previousRatio) || !Number.isFinite(t.currentRatio) || !Number.isFinite(t.delta) || t.delta < W4 || t.delta > 1 || t.compactionBefore !== null && typeof t.compactionBefore != "string") throw new $(`Call ${e.index} has invalid cache-ratio change data`);
	pf(t.previousPromptTokens, `Call ${e.index} previous prompt tokens`), pf(t.currentPromptTokens, `Call ${e.index} current prompt tokens`), J4(t.previousRatio, `Call ${e.index} previous cache-read ratio`), J4(t.currentRatio, `Call ${e.index} current cache-read ratio`);
	let n = Math.abs(t.currentRatio - t.previousRatio);
	if (Math.abs(n - t.delta) > Math.max(1e-12, n * 1e-9) || t.direction !== (t.currentRatio < t.previousRatio ? "drop" : "rise") || t.magnitude !== (t.delta >= G4 ? "large" : "notable") || t.compactionBefore !== e.compactionBefore) throw new $(`Call ${e.index} has inconsistent cache-ratio change data`);
}
function Q4(e) {
	let t = [...e].sort((e, t) => e.index - t.index);
	for (let e = 0; e < t.length; e += 1) {
		let n = t[e], r = n.economics.cacheRatioDiscontinuity;
		if (r === null) continue;
		let i = t[e - 1];
		if (!i || i.index + 1 !== n.index || r.previousCallIndex !== i.index || r.previousPromptTokens !== i.economics.promptTokens || r.currentPromptTokens !== n.economics.promptTokens || i.economics.usageCompleteness !== "complete" || n.economics.usageCompleteness !== "complete" || i.economics.policyId === null || i.economics.policyId !== n.economics.policyId || i.provider !== n.provider || i.model !== n.model || i.api !== n.api || i.economics.cacheReadRatio !== r.previousRatio || n.economics.cacheReadRatio !== r.currentRatio || (i.economics.promptTokens ?? 0) < q4 || (n.economics.promptTokens ?? 0) < q4) throw new $(`Call ${n.index} has an ineligible cache-ratio change`);
	}
}
function $4(e, t) {
	if (!e || !V4.has(e.costBasis)) throw new $("Analysis has an unsupported economics cost basis");
	if (!Array.isArray(e.supportedPolicyIds)) throw new $("Analysis has invalid supported economics policies");
	ff(e.supportedPolicyIds, "economics policy ID");
	for (let t of e.supportedPolicyIds) if (!Of(t)) throw new $(`Analysis has an unsupported economics policy ${String(t)}`);
	for (let [t, n] of [["usage", e.usageCompleteness], ["cost", e.costCompleteness]]) {
		if (!n || typeof n != "object") throw new $(`Analysis has invalid ${t} economics coverage`);
		for (let e of [
			"complete",
			"partial",
			"missing",
			"unsupported"
		]) if (!Number.isSafeInteger(n[e]) || n[e] < 0) throw new $(`Analysis has invalid ${t} economics ${e} count`);
	}
	if (!Number.isSafeInteger(e.cacheReadEligibleCalls) || e.cacheReadEligibleCalls < 0 || e.cacheReadEligibleCalls > t.length) throw new $("Analysis has invalid cache-read coverage count");
	if (pf(e.cacheReadPromptTokens, "Analysis cache-read prompt token total"), pf(e.cacheReadTokens, "Analysis cache-read token total"), J4(e.cacheReadRatio, "Analysis cache-read ratio"), !Array.isArray(e.explanationCodes) || e.explanationCodes.some((e) => typeof e != "string")) throw new $("Analysis has invalid economics explanations");
	for (let n of t) if (X4(n), n.economics.policyId !== null && !e.supportedPolicyIds.includes(n.economics.policyId)) throw new $(`Call ${n.index} economics policy is missing from the summary`);
	if (Q4(t), e.cacheReadPromptTokens === null != (e.cacheReadTokens === null)) throw new $("Analysis has incomplete cache-read token totals");
	if (e.cacheReadPromptTokens !== null && e.cacheReadTokens !== null) {
		if (e.cacheReadRatio === null && e.cacheReadPromptTokens > 0) throw new $("Analysis is missing a cache-read ratio for covered tokens");
		Y4(e.cacheReadRatio, e.cacheReadTokens, e.cacheReadPromptTokens, "Analysis cache-read ratio");
	} else if (e.cacheReadRatio !== null) throw new $("Analysis has a cache-read ratio without covered tokens");
}
// src/lib/timing-validation.ts
var e3 = /* @__PURE__ */ new Set([
	"openai-codex-responses",
	"openai-responses",
	"openai-completions",
	"anthropic-messages",
	"google-generative-ai",
	"google-vertex",
	"azure-openai-responses",
	"bedrock-converse-stream",
	"pi-messages"
]);
function t3(e, t) {
	let n = e.timing, r = () => {
		throw new $(`Call ${e.index} has invalid response timing`);
	};
	if (!n || typeof n != "object") return r();
	for (let e of [n.startedAtMs, n.recordedAtMs]) e === null || Number.isSafeInteger(e) && Number.isFinite(new Date(e).getTime()) || r();
	let { durationMs: i, effectiveOutputTokensPerSecond: a, basis: o } = n;
	if (i === null) {
		(a !== null || o !== null) && r();
		return;
	}
	t !== void 0 && o !== t && r();
	let s = e.usage.output;
	s !== null && (!Number.isSafeInteger(s) || s < 0) && r();
	let c = (e) => {
		e === null ? a !== null && r() : (a === null || !Number.isFinite(a) || a < 0 || Math.abs(a - e) > Math.max(1, Math.abs(e)) * 1e-9) && r();
	};
	o === "vscode-copilot-trace-spans" || o === "copilot-usage-duration" ? ((!Number.isSafeInteger(i) || i <= 0 || n.startedAtMs === null || n.recordedAtMs === null || n.recordedAtMs - n.startedAtMs !== i) && r(), c(s === null ? null : s * 1e3 / i)) : ((!Number.isSafeInteger(i) || i <= 0 || o !== "pi-message-timestamps" || !e3.has(e.api ?? "") || ![
		"stop",
		"toolUse",
		"length",
		"error",
		"aborted"
	].includes(e.stopReason ?? "") || n.startedAtMs === null || n.recordedAtMs === null || n.recordedAtMs - n.startedAtMs !== i) && r(), c([
		"stop",
		"toolUse",
		"length"
	].includes(e.stopReason ?? "") && s !== null ? s * 1e3 / i : null));
}
// src/lib/cost-validation.ts
var n3 = /* @__PURE__ */ new Set([
	"recorded",
	"estimated",
	"apiEquivalent",
	"free",
	"unknown"
]), r3 = /* @__PURE__ */ new Set([
	"recordedCost",
	"billingModeTable",
	"opencodeZeroWithListedPrice",
	"perTokenDefault",
	"failedAttempt",
	"missingTime",
	"noPrice",
	"missingUsage"
]), i3 = /* @__PURE__ */ new Set([
	"documented",
	"firstObserved",
	"modelsDevCommit"
]), a3 = (e) => typeof e == "number" && Number.isFinite(e) && e >= 0, o3 = (e) => typeof e == "number" && Number.isSafeInteger(e) && e >= 0;
function s3(e) {
	let t = e.costAssessment, n = (t) => {
		throw new $(`Model call ${e.index} cost ${t}`);
	};
	t && n3.has(t.kind) || n("has an unknown kind"), r3.has(t.classificationRule) || n("has an unknown classification rule"), t.amount !== null && !a3(t.amount) && n("has an invalid amount"), t.kind === "unknown" != (t.amount === null) && n("amount disagrees with its kind"), t.amountHigh !== null && (!a3(t.amountHigh) || t.amount === null || t.amountHigh < t.amount) && n("has an invalid range"), t.recordedByHarness !== null && !a3(t.recordedByHarness) && n("has an invalid recorded value"), t.billingMode !== null && !["perToken", "subscription"].includes(t.billingMode) && n("has an unknown billing mode"), t.kind === "apiEquivalent" != (t.billingMode === "subscription" && t.amount !== null) && n("is API-equivalent without a subscription, or the reverse");
	let r = t.rate;
	r !== null && ((typeof r.provider != "string" || typeof r.model != "string" || typeof r.labEquivalent != "boolean" || typeof r.source != "string" || !i3.has(r.startBasis) || r.validFrom !== null && Number.isNaN(Date.parse(r.validFrom))) && n("has an invalid rate"), r.labEquivalent && t.kind !== "apiEquivalent" && n("uses a lab rate outside a subscription")), (t.kind === "estimated" || t.kind === "apiEquivalent") && r === null && n("is calculated without a rate");
}
function c3(e, t) {
	let n = () => {
		throw new $(`Session ${t} cost subtotal is inconsistent`);
	};
	e && o3(e.calls) || n();
	let { low: r, high: i, calls: a } = e;
	a === 0 ? (r !== null || i !== null) && n() : (r !== null || i !== null) && (!a3(r) || !a3(i) || i < r) && n();
}
function l3(e) {
	if (!e) throw new $("Session has no cost summary");
	if (c3(e.billed, "billed"), c3(e.apiEquivalent, "API-equivalent"), !o3(e.unknownCalls) || !o3(e.failedAttemptCalls)) throw new $("Session cost summary has invalid call counts");
	let t = e.priceData;
	if (!t || typeof t.modelsDevCommit != "string" || typeof t.modelsDevCommittedAt != "string" || t.amendmentsImportedFrom !== null && typeof t.amendmentsImportedFrom != "string") throw new $("Session cost summary has no price data source");
}
// src/lib/analysis-ordering.ts
function u3(e) {
	let t = /* @__PURE__ */ new Map(), n = 0;
	for (let r of e.modelCalls) for (let e of r.contextItemIds) t.has(e) || t.set(e, n++);
	let r = /* @__PURE__ */ new Map();
	for (let n of e.contextItems) {
		let e = t.get(n.id) ?? (2 ** 53 - 1) / 2;
		n.kind === "system" ? r.set(n.id, -2e6 + e) : n.kind === "toolDefinition" ? r.set(n.id, -1e6 + e) : r.set(n.id, e);
	}
	let i = /* @__PURE__ */ new Map(), a = (e, t) => {
		let n = t === void 0 ? void 0 : r.get(t);
		n !== void 0 && (r.set(e, n), i.set(e, t));
	}, o = [...ju(e.contextItems)].sort(([, e], [, t]) => e.number - t.number);
	for (let [e, t] of o) a(e, t.previousId ?? void 0);
	let s = e.contextItems.filter((e) => e.kind === "unrecordedContext" && e.presence.length > 0).sort((e, t) => e.firstModelCall - t.firstModelCall);
	for (let [e, t] of s.entries()) a(t.id, s[e - 1]?.id);
	let c = new Map(e.contextItems.map((e) => [e.id, e])), l = (e, t) => (r.get(e.id) ?? 0) - (r.get(t.id) ?? 0) || e.id.localeCompare(t.id);
	for (let t of e.compactions) {
		let n = d3(t.sourceItemIds.flatMap((e) => c.get(e) ?? []), l), r = d3(e.contextItems.filter((e) => e.firstModelCall === t.beforeModelCall), l);
		for (let [e, t] of r) {
			let r = n.get(e) ?? [];
			for (let [e, n] of t.entries()) a(n.id, r[e]?.id);
		}
	}
	for (let t of e.compactions) {
		let e = t.sourceItemIds.map((e) => r.get(e)).filter((e) => e !== void 0).sort((e, t) => e - t);
		if (e.length === 0) continue;
		let n = Math.floor(e.length / 2), i = e.length % 2 == 0 ? (e[n - 1] + e[n]) / 2 : e[n];
		r.set(t.summaryItemId, i + 1e-4);
	}
	return {
		orderedItemIds: e.contextItems.map((e) => e.id).sort((e, t) => (r.get(e) ?? 0) - (r.get(t) ?? 0) || e.localeCompare(t)),
		takesPlaceOf: i
	};
}
function d3(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let t of e) {
		if (t.kind !== "customMessage") continue;
		let e = n.get(t.label);
		e ? e.push(t) : n.set(t.label, [t]);
	}
	for (let e of n.values()) e.sort(t);
	return n;
}
// src/lib/analysis-structure.ts
function f3(e, t, n) {
	let r = e.get(t);
	r ? r.push(n) : e.set(t, [n]);
}
function p3(e) {
	ff(e.contextItems.map((e) => e.id), "context item ID");
	let t = e.modelCalls.map((e) => e.index);
	if (new Set(t).size !== t.length) throw new $("Duplicate model-call index");
	let n = new Map(e.contextItems.map((e) => [e.id, e])), r = new Map(e.modelCalls.map((e) => [e.index, e])), i = new Map(e.modelCalls.map((e) => [e.index, new Set(e.contextItemIds)])), a = /* @__PURE__ */ new Map();
	for (let t of e.contextItems) a.set(t.id, new Map(t.tokenEstimates.map((e) => [e.profileId, e])));
	let { orderedItemIds: o, takesPlaceOf: s } = u3(e), c = new Map(o.map((e, t) => [e, t])), l = new Map(e.modelCalls.map((e) => [e.index, [...e.contextItemIds].sort((e, t) => (c.get(e) ?? 0) - (c.get(t) ?? 0))])), u = e.modelCalls[0]?.index ?? 0, d = e.modelCalls[e.modelCalls.length - 1]?.index ?? 0, f = d + 1, p = new Set(e.compactions.map((e) => e.summaryItemId)), m = new Set(e.compactions.filter((e) => e.beforeModelCall === f).map((e) => e.summaryItemId)), h = /* @__PURE__ */ new Map();
	for (let t of e.contextItems) {
		if (!Number.isFinite(t.displayWeight) || t.displayWeight < 0) throw new $(`Item ${t.id} has an invalid display weight`);
		if (t.ageAtFinalModelCall !== null && (!Number.isSafeInteger(t.ageAtFinalModelCall) || t.ageAtFinalModelCall < 0)) throw new $(`Item ${t.id} has an invalid final age`);
		if (t.preview !== null) {
			if (![
				"text",
				"toolCall",
				"toolResult",
				"summary",
				"image",
				"unavailable"
			].includes(t.preview.kind)) throw new $(`Item ${t.id} has an unsupported preview kind`);
			if (typeof t.preview.text != "string" || typeof t.preview.truncated != "boolean" || [...t.preview.text].length > 160 || t.preview.expandedTruncated !== void 0 && typeof t.preview.expandedTruncated != "boolean" || t.preview.expandedText !== void 0 && (typeof t.preview.expandedText != "string" || typeof t.preview.expandedTruncated != "boolean" || [...t.preview.expandedText].length > 640)) throw new $(`Item ${t.id} has an invalid preview`);
		}
		ff(t.tokenEstimates.map((e) => e.profileId), `token estimate profile for item ${t.id}`);
		for (let e of t.tokenEstimates) {
			if (e.tokens !== null && (!Number.isSafeInteger(e.tokens) || e.tokens < 0)) throw new $(`Item ${t.id} has an invalid token estimate`);
			if (![
				"modelTokenizer",
				"apiSerializationEstimate",
				"characterHeuristic",
				"reportedUsage",
				"unavailable"
			].includes(e.method)) throw new $(`Item ${t.id} has an unsupported tokenization method`);
			if (![
				"complete",
				"partial",
				"unavailable"
			].includes(e.coverage)) throw new $(`Item ${t.id} has an unsupported token coverage`);
		}
		if (t.presenceCallCount !== t.presence.reduce((e, t) => e + t.endCall - t.startCall + 1, 0)) throw new $(`Item ${t.id} has an invalid presence call count`);
		let e = m.has(t.id);
		if (t.presence.length === 0) {
			if (!p.has(t.id) || t.firstModelCall !== 0 || t.lastModelCall !== 0) throw new $(`Item ${t.id} has no presence ranges`);
			h.set(t.id, /* @__PURE__ */ new Set());
			continue;
		}
		if (e) throw new $(`Terminal compaction summary ${t.id} has presence ranges`);
		let n = /* @__PURE__ */ new Set(), r = 0;
		for (let e of t.presence) {
			if (!Number.isInteger(e.startCall) || !Number.isInteger(e.endCall) || e.startCall > e.endCall || e.startCall < u || e.endCall > d) throw new $(`Item ${t.id} has an invalid presence range`);
			if (e.startCall <= r) throw new $(`Item ${t.id} has overlapping or unsorted presence ranges`);
			r = e.endCall;
			for (let r = e.startCall; r <= e.endCall; r += 1) if (n.add(r), !i.get(r)?.has(t.id)) throw new $(`Item ${t.id} presence disagrees with model call ${r}`);
		}
		if (t.firstModelCall !== t.presence[0].startCall || t.lastModelCall !== r) throw new $(`Item ${t.id} lifetime does not match its presence ranges`);
		h.set(t.id, n);
	}
	for (let [t, r] of e.modelCalls.entries()) {
		let o = i.get(r.index) ?? /* @__PURE__ */ new Set();
		for (let [e, t] of [
			["context", r.contextItemIds],
			["added", r.addedItemIds],
			["dropped", r.droppedItemIds]
		]) {
			ff(t, `${e} item reference in call ${r.index}`);
			for (let e of t) if (!n.has(e)) throw new $(`Call ${r.index} references unknown item ${e}`);
		}
		if (["calculatedTokens", "estimatedTokens"].includes(e.displayWeightUnit)) {
			if (r.tokenizationProfileId === null) throw new $(`Call ${r.index} has no tokenization profile`);
			for (let e of r.contextItemIds) {
				let t = a.get(e)?.get(r.tokenizationProfileId);
				if (!t || t.tokens === null) throw new $(`Call ${r.index} is missing a token weight for ${e}`);
			}
		}
		let s = t === 0 ? /* @__PURE__ */ new Set() : i.get(e.modelCalls[t - 1].index) ?? /* @__PURE__ */ new Set(), c = r.contextItemIds.filter((e) => !s.has(e)), l = [...s].filter((e) => !o.has(e));
		if (c.join("\0") !== r.addedItemIds.join("\0") || l.join("\0") !== r.droppedItemIds.join("\0")) throw new $(`Call ${r.index} has invalid context deltas`);
		let u = r.contextItemIds.length - c.length;
		if (r.transitionItemCounts.added !== c.length || r.transitionItemCounts.retained !== u || r.transitionItemCounts.dropped !== l.length) throw new $(`Call ${r.index} has invalid transition counts`);
		for (let e of r.contextItemIds) if (!h.get(e)?.has(r.index)) throw new $(`Model call ${r.index} references item ${e} outside its presence ranges`);
	}
	let g = new Set(e.modelCalls.map((e) => e.index)), _ = /* @__PURE__ */ new Map(), v = /* @__PURE__ */ new Map(), y = /* @__PURE__ */ new Map(), b = /* @__PURE__ */ new Map();
	for (let t of e.compactions) {
		if (_.has(t.id)) throw new $(`Duplicate compaction ID ${t.id}`);
		if (!Number.isInteger(t.beforeModelCall) || t.beforeModelCall < (u || 1) || t.beforeModelCall > f) throw new $(`Compaction ${t.id} has an invalid call boundary`);
		if (!n.has(t.summaryItemId)) throw new $(`Compaction ${t.id} references a missing summary`);
		Th(t, g);
		for (let e of [...t.sourceItemIds, ...t.retainedItemIds]) if (!n.has(e)) throw new $(`Compaction ${t.id} references unknown item ${e}`);
		_.set(t.id, t), f3(v, t.summaryItemId, t);
		for (let e of t.sourceItemIds) f3(y, e, t);
		for (let e of t.retainedItemIds) f3(b, e, t);
	}
	let x = /* @__PURE__ */ new Map(), S = /* @__PURE__ */ new Map();
	for (let t of e.lineage) {
		if (!n.has(t.from) || !n.has(t.to)) throw new $(`Lineage references missing item ${t.from} → ${t.to}`);
		if (t.kind !== "frameworkCompaction") throw new $(`Unsupported lineage kind ${String(t.kind)}`);
		f3(x, t.from, t), f3(S, t.to, t);
	}
	return {
		analysis: e,
		itemById: n,
		callByIndex: r,
		outgoingLineage: x,
		incomingLineage: S,
		compactionById: _,
		compactionsBySummaryId: v,
		compactionBySourceId: y,
		compactionsByRetainedId: b,
		itemEstimateByProfile: a,
		contextSetByCall: i,
		orderedItemIdsByCall: l,
		itemColorSlotById: Hs(e.contextItems, o, l, s),
		versionByItemId: ju(e.contextItems)
	};
}
// src/lib/analysis.ts
var m3 = /* @__PURE__ */ new Set([
	"system",
	"toolDefinition",
	"userMessage",
	"assistantMessage",
	"toolResult",
	"compactionSummary",
	"customMessage",
	"branchSummary",
	"thinking",
	"unrecordedContext",
	"other"
]);
function h3(e) {
	return m3.has(e) ? e : "other";
}
function g3(e) {
	let t = e.contextItems.map((e) => e.id), n = (e, n, r) => {
		if (!Array.isArray(e)) throw new $(`Model call ${n} has no ${r} list`);
		return e.map((e) => {
			if (typeof e != "number" || !Number.isSafeInteger(e) || e < 0 || e >= t.length) throw new $(`Model call ${n} ${r} references an unknown item position`);
			return t[e];
		});
	};
	return {
		...e,
		modelCalls: e.modelCalls.map(({ contextItemIndexes: e, addedItemIndexes: t, droppedItemIndexes: r, ...i }) => ({
			...i,
			contextItemIds: n(e, i.index, "contextItemIndexes"),
			addedItemIds: n(t, i.index, "addedItemIndexes"),
			droppedItemIds: n(r, i.index, "droppedItemIndexes")
		}))
	};
}
function _3(e) {
	if (e.displayWeightUnit !== e.tokenAnalysis.chartUnit) throw new $("Chart unit disagrees with token-analysis metadata");
	if (![
		"calculatedTokens",
		"estimatedTokens",
		"unavailable"
	].includes(e.displayWeightUnit)) throw new $(`Unsupported chart unit ${String(e.displayWeightUnit)}`);
	if (vf(e), e.turns !== void 0) {
		if (!Array.isArray(e.turns)) throw new $("Invalid turns");
		let t = new Set(e.modelCalls.map((e) => e.index)), n = 0;
		for (let r of e.turns) {
			if (!r || !Number.isSafeInteger(r.firstCall) || !Number.isSafeInteger(r.lastCall) || r.firstCall <= n || r.lastCall < r.firstCall || r.lastCall - r.firstCall >= t.size || r.prompt !== null && typeof r.prompt != "string" || r.promptItemId != null && typeof r.promptItemId != "string" || r.promptIsTyped !== void 0 && typeof r.promptIsTyped != "boolean" || r.promptIsTyped === !0 && r.prompt === null || r.durationMs !== null && (!Number.isSafeInteger(r.durationMs) || r.durationMs < 0) || ![
				null,
				"completed",
				"failed",
				"interrupted",
				"unfinished"
			].includes(r.status) || r.durationEstimated !== void 0 && typeof r.durationEstimated != "boolean" || typeof r.combinedCalls != "boolean") throw new $("Invalid turn details");
			for (let e = r.firstCall; e <= r.lastCall; e++) if (!t.has(e)) throw new $("Turn references a missing call");
			if (r.summary !== void 0) {
				let e = r.summary;
				if (v3(e.reportedUsageCoverage, "Turn usage"), l3(e.costSummary), ![
					e.reportedPromptTokens,
					e.reportedCompletionTokens,
					e.reportedReasoningTokens,
					e.firstCallInputTokens,
					e.lastCallInputTokens
				].every((e) => e === null || Number.isSafeInteger(e) && e >= 0)) throw new $("Invalid turn summary");
			}
			n = r.lastCall;
		}
	}
	for (let t of e.modelCalls) if (typeof t.tokenAnalysis.metricsIncludePartialEstimates != "boolean") throw new $(`Model call ${t.index} does not say whether its metrics include partial estimates`);
	if ($4(e.economics, e.modelCalls), e.modelCalls.forEach((t) => t3(t, e.session.callTimingBasis)), e.modelCalls.forEach(s3), l3(e.session.costSummary), e.session.reportedCostTotal !== null && (!Number.isFinite(e.session.reportedCostTotal) || e.session.reportedCostTotal < 0)) throw new $("Analysis has an invalid calculated session cost total");
	if (v3(e.session.reportedCostCoverage, "Session cost"), v3(e.session.reportedUsageCoverage, "Session usage"), e.session.reportedCostCoverage.recordedCalls === 0 && e.session.reportedCostTotal !== null) throw new $("Session cost subtotal has no recorded calls");
	if (e.session.reportedUsageCoverage.recordedCalls === 0 && e.session.reportedPromptTokens !== null) throw new $("Session prompt subtotal has no recorded calls");
}
function v3(e, t) {
	let n = e ? [
		e.recordedCalls,
		e.failedAttemptCalls,
		e.missingCalls
	] : [];
	if (n.length !== 3 || !n.every((e) => Number.isSafeInteger(e) && e >= 0)) throw new $(`${t} coverage is not a set of call counts`);
}
function y3(e) {
	return {
		...e,
		modelCalls: [...e.modelCalls].sort((e, t) => e.index - t.index),
		contextItems: e.contextItems.map((e) => ({
			...e,
			kind: h3(e.kind),
			presence: [...e.presence],
			metadata: { ...e.metadata }
		})),
		compactions: [...e.compactions].sort((e, t) => e.beforeModelCall - t.beforeModelCall || e.id.localeCompare(t.id)),
		lineage: [...e.lineage].sort((e, t) => e.to.localeCompare(t.to) || e.from.localeCompare(t.from) || e.kind.localeCompare(t.kind))
	};
}
function b3(e) {
	if (e.schemaVersion !== 1) throw new $(`Unsupported analysis schema ${String(e.schemaVersion)}`);
	let t = g3(e);
	return _3(t), p3(y3(t));
}
// src/lib/embed/analysis-controller.ts
function x3(e) {
	let t = {
		indexed: null,
		loading: !1,
		error: "",
		revision: 0,
		kind: null
	}, n = Fo(t), r = null, i = null, a = !1;
	function o(e) {
		t = {
			...t,
			...e
		}, n.set(t);
	}
	async function s() {
		if (a) return;
		i?.abort();
		let n = new AbortController();
		i = n;
		let s = () => !a && i === n && !n.signal.aborted;
		o({
			loading: !0,
			error: ""
		});
		try {
			let i = await e(n.signal, r);
			if (!s()) return;
			if (i.status === "notModified") {
				if (!t.indexed) throw Error("Not modified without a previous analysis");
				r = i.etag ?? r;
			} else {
				let e = b3(i.analysis);
				if (!s()) return;
				let n = t.indexed?.analysis.session.id === e.analysis.session.id ? "replacement" : "selection";
				r = i.etag, o({
					indexed: e,
					kind: n,
					revision: t.revision + 1
				});
			}
		} catch (e) {
			if (!s()) return;
			o({ error: e instanceof $ ? `Analysis is inconsistent: ${e.message}` : e instanceof Error ? e.message : String(e) });
		} finally {
			s() && (i = null, o({ loading: !1 }));
		}
	}
	function c() {
		a = !0, i?.abort(), i = null;
	}
	return {
		...Io(n),
		refresh: s,
		dispose: c
	};
}
// src/lib/embed/EmbeddedSession.svelte
var S3 = /* @__PURE__ */ W("<span aria-hidden=\"true\"></span> <span class=\"sr-only\"> </span>", 1), C3 = /* @__PURE__ */ W("<button type=\"button\">Retry</button>"), w3 = /* @__PURE__ */ W("<p role=\"alert\" class=\"svelte-11525tj\"> <!></p>"), T3 = /* @__PURE__ */ W("<p>Analysing session…</p>"), E3 = /* @__PURE__ */ W("<div class=\"embedded-session svelte-11525tj\"><header class=\"svelte-11525tj\"><button type=\"button\" class=\"follow svelte-11525tj\">Follow latest</button> <span role=\"status\" class=\"svelte-11525tj\"><!></span> <!> <!></header> <!> <!></div>"), D3 = {
	hash: "svelte-11525tj",
	code: ".embedded-session.svelte-11525tj {min-width:0;padding:12px;}header.svelte-11525tj {display:flex;align-items:center;flex-wrap:wrap;gap:8px;}.follow[aria-pressed='true'].svelte-11525tj {border-color:var(--accent);background-color:var(--action);color:var(--active-text);}[role='status'].svelte-11525tj {display:inline-flex;align-items:center;color:var(--secondary);font-size:var(--text-sm);}[role='status'].svelte-11525tj:empty {position:absolute;}.status-dot.svelte-11525tj {width:0.5rem;height:0.5rem;border-radius:50%;background:var(--event-success);}.status-dot.updating.svelte-11525tj {background:var(--event-warning);}p[role='alert'].svelte-11525tj {color:var(--error);}"
};
function O3(e, t) {
	Xe(t, !0), Ja(e, D3);
	let n = () => Bo(s, "$controller", r), [r, i] = Vo(), a = X(t, "defaultVerticalScale", 3, "session"), o = X(t, "density", 3, "standard"), s = x3((e, n) => Fi(() => t.loadAnalysis(e, n))), c = Fo({});
	Ye(Go, {
		labels: c,
		openThread: (e) => t.openThread?.(e)
	});
	let l = /* @__PURE__ */ new Set(), u = 0;
	ar(() => {
		let e = n().indexed;
		if (!e || !t.resolveThreadLabels) return;
		let r = Xo(Yo(e.analysis)).filter((e) => !l.has(e));
		if (!r.length || Date.now() < u) return;
		let i = new AbortController();
		return t.resolveThreadLabels(r, i.signal).then((e) => {
			i.signal.aborted || (r.forEach((e) => l.add(e)), c.update((t) => ({
				...t,
				...e
			})));
		}).catch(() => {
			i.signal.aborted || (u = Date.now() + 6e4);
		}), () => i.abort();
	});
	let d = /* @__PURE__ */ F(Fi(() => {
		let e = ts();
		return e.river.verticalScale = a(), as(void 0, t.preferencesKey, e);
	})), f = /* @__PURE__ */ F(!0), p = /* @__PURE__ */ P(() => n().loading ? "Updating…" : "Live"), m = 0, h = 0, g = /* @__PURE__ */ F(void 0), _ = !1;
	function v(e) {
		os(e, void 0, t.preferencesKey);
	}
	function y() {
		I(f, !1), h += 1;
	}
	function b() {
		I(f, !0), H(g)?.followLatest();
	}
	ar(() => {
		let e = n().revision;
		if (e !== m && (m = e, n().kind === "selection" && I(f, !0), H(f))) {
			let e = ++h;
			Ai().then(() => {
				!_ && H(f) && e === h && H(g)?.followLatest();
			});
		}
	}), Uo(() => (s.refresh(), () => {
		_ = !0, s.dispose();
	}));
	function x() {
		s.refresh();
	}
	var S = { refresh: x }, ee = E3(), C = L(ee), w = L(C), T = B(w, 2), E = L(T), D = (e) => {
		G(e, fa("Update failed"));
	}, te = (e) => {
		var t = S3(), r = R(t);
		let i;
		var a = z(B(r, 2), !0);
		V(() => {
			i = Za(r, 1, "status-dot svelte-11525tj", null, i, { updating: n().loading }), Y(r, "title", H(p)), K(a, H(p));
		}), G(e, t);
	};
	q(E, (e) => {
		n().error ? e(D) : (n().loading || H(f) && n().indexed) && e(te, 1);
	}), M(T);
	var O = B(T, 2), k = (e) => {
		var t = C3();
		U("click", t, () => s.refresh()), G(e, t);
	};
	q(O, (e) => {
		n().error && e(k);
	}), qa(B(O, 2), () => "slot", !1, (e, t) => {
		bo(e, () => ({
			name: "header-end",
			class: ""
		}), void 0, void 0, void 0, "svelte-11525tj");
	}), M(C);
	var ne = B(C, 2), A = (e) => {
		var t = w3(), r = L(t, !0), i = B(r), a = (e) => {
			G(e, fa("Showing the previous analysis."));
		};
		q(i, (e) => {
			n().indexed && e(a);
		}), M(t), V(() => K(r, n().error)), G(e, t);
	};
	q(ne, (e) => {
		n().error && e(A);
	});
	var re = B(ne, 2), ie = (e) => {
		Ao(B4(e, {
			get indexed() {
				return n().indexed;
			},
			get loadItemContent() {
				return t.loadItemContent;
			},
			keyboardScope: "root",
			onPreferencesChange: v,
			onStopFollowing: y,
			get sections() {
				return t.sections;
			},
			get following() {
				return H(f);
			},
			get density() {
				return o();
			},
			get presentation() {
				return H(d);
			},
			set presentation(e) {
				I(d, e);
			}
		}), (e) => I(g, e, !0), () => H(g));
	}, ae = (e) => {
		G(e, T3());
	};
	q(re, (e) => {
		n().indexed ? e(ie) : n().loading && e(ae, 1);
	}), M(ee), V(() => {
		Y(w, "aria-pressed", H(f)), Y(w, "title", H(f) ? "Following new calls. Select to stop following." : "Select to follow new calls.");
	}), U("click", w, () => H(f) ? y() : b()), G(e, ee);
	var oe = Ze(S);
	return i(), oe;
}
ea(["click"]);
// scripts/theme-html.ts
function k3(e) {
	let t = Object.entries(e.tokens).map(([e, t]) => `--${e}:${t};`), n = Object.entries(e.itemTypes).map(([e, t]) => `--item-type-${e}:${t};`), r = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='${e.tokens.secondary.replace("#", "%23")}' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")`;
	return `color-scheme:${e.colorScheme};${t.join("")}${n.join("")}--chevron:${r};`;
}
function A3(e = Object.values(ks), t = "html") {
	let n = t === "html" ? ":root" : ":host", r = t === "html" ? "html{background:var(--page)}" : "", i = (e) => t === "html" ? `html[data-theme="${e}"]` : `:host([data-theme="${e}"])`;
	return `${n}{${k3(ks.dark)}}${r}${e.map((e) => `${i(e.id)}{${k3(e)}}`).join("")}`;
}
// src/lib/styles/workspace.css?inline
var j3 = ":root,:host{--text-xs:11px;--text-sm:12px;--text-md:13px;--text-lg:15px;--radius:8px;--control-radius:6px;--radius-small:2px;--space-1:4px;--space-2:8px;--space-3:12px;--space-4:16px;--space-5:24px;--space-6:32px;--control-padding:7px 9px;--control-size:32px;--toggle-height:30px;--toggle-padding:4px 9px;--panel-padding:15px;--panel-gap:14px}*{box-sizing:border-box}button,select{background-color:var(--surface);border:1px solid var(--control-border);color:var(--text);border-radius:var(--control-radius);padding:var(--control-padding)}button{cursor:pointer}button:where(:enabled):hover{background-color:var(--surface-raised)}button:disabled{cursor:default}button:disabled:not([aria-pressed=true]){color:var(--muted);border-color:var(--separator)}:focus-visible{outline:2px solid var(--accent);outline-offset:3px}summary:focus-visible{border-radius:var(--radius-small)}.sr-only{clip:rect(0, 0, 0, 0);white-space:nowrap;border:0;width:1px;height:1px;margin:-1px;padding:0;position:absolute;overflow:hidden}.toggle-group{flex-wrap:wrap;align-items:center;gap:5px;display:flex}.toggle-label{color:var(--text);margin-right:3px;font-weight:650}.toggle-group>button{min-height:var(--toggle-height);padding:var(--toggle-padding);border:1px solid var(--separator);background-color:var(--surface);color:var(--text);font:inherit}.toggle-group>button[aria-pressed=true]{border-color:var(--accent);background-color:var(--action);color:var(--active-text)}input{color:var(--text);background:var(--plot);border:1px solid var(--control-border)}summary{cursor:pointer}.disclosure{width:fit-content;color:var(--secondary);cursor:pointer;align-items:center;gap:7px;font-size:13px;list-style:none;display:inline-flex}.disclosure::-webkit-details-marker{display:none}.disclosure:before{content:\"\";border-top:4px solid #0000;border-bottom:4px solid #0000;border-left:6px solid;transition:transform .12s}details[open]>.disclosure:before,.disclosure[aria-expanded=true]:before{transform:rotate(90deg)}select{appearance:none;background-image:var(--chevron);background-position:right 12px center;background-repeat:no-repeat;background-size:12px 8px}@media (prefers-reduced-motion:reduce){*,:before,:after{scroll-behavior:auto!important}}", M3 = {
	standard: b4,
	panel: x4
};
function N3(e, t) {
	return {
		label: qc(e),
		colour: ks[t].itemTypes[e]
	};
}
var P3 = /* @__PURE__ */ new WeakMap();
function F3(e) {
	let { target: t } = e, n = P3.get(t) ?? t.attachShadow({ mode: "open" });
	if (n.hasChildNodes()) throw Error("Highwater is already mounted in this target");
	P3.set(t, n);
	let r = t.getAttribute("data-theme"), i = document.createElement("style");
	i.textContent = A3(void 0, ":host") + j3 + "\n    :host { display:block; background:var(--page); color:var(--text);\n      font:14px/1.45 Inter,ui-sans-serif,system-ui,sans-serif; }\n    .highwater-embed-root { container-type:inline-size; container-name:highwater; min-width:0; }\n    .highwater-embed-root.compact { font-size:13px; --control-padding:4px 8px; --control-size:24px;\n      --toggle-height:24px; --toggle-padding:3px 8px; --panel-padding:12px; --panel-gap:10px; }\n    .highwater-embed-root.compact :is(button, select, input, summary) { font-size:12px; }\n  ";
	let a = document.createElement("div");
	a.className = e.density === "compact" ? "highwater-embed-root compact" : "highwater-embed-root", n.append(i, a);
	let o = !1;
	function s(e) {
		o || (t.dataset.theme = e, qs.setPalette(e));
	}
	s(e.theme);
	let c;
	try {
		c = _a(O3, {
			target: a,
			props: {
				loadAnalysis: e.loadAnalysis,
				resolveThreadLabels: e.resolveThreadLabels,
				openThread: e.openThread,
				loadItemContent: e.loadItemContent,
				preferencesKey: e.preferencesKey,
				sections: e.sections,
				defaultVerticalScale: e.defaultVerticalScale,
				density: e.density
			}
		});
	} catch (e) {
		throw n.replaceChildren(), r === null ? t.removeAttribute("data-theme") : t.setAttribute("data-theme", r), e;
	}
	return {
		refresh: () => {
			o || c.refresh();
		},
		setTheme: s,
		destroy: () => {
			o || (o = !0, xa(c), n.replaceChildren(), r === null ? t.removeAttribute("data-theme") : t.setAttribute("data-theme", r));
		}
	};
}
export { N3 as contextItemPresentation, F3 as mountHighwater, M3 as sectionPresets };
