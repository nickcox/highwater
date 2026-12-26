// node_modules/svelte/src/internal/shared/utils.js
var e = Array.isArray, t = Array.prototype.indexOf, n = Array.prototype.includes, r = Array.from, i = Object.defineProperty, a = Object.getOwnPropertyDescriptor, o = Object.getOwnPropertyDescriptors, s = Object.prototype, c = Array.prototype, l = Object.getPrototypeOf, u = Object.isExtensible, d = Object.prototype.hasOwnProperty, f = () => {};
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
var h = 1 << 24, g = 2048, _ = 4096, v = 8192, y = 16384, b = 32768, x = 1 << 25, S = 65536, C = 1 << 19, w = 1 << 28, ee = 1 << 20, te = 1 << 21, T = 1 << 22, E = 1 << 23, D = 1 << 26, ne = Symbol("$state"), O = Symbol("component"), k = Symbol("legacy props"), re = Symbol("attributes"), ie = Symbol("class"), ae = Symbol("style"), oe = Symbol("text"), se = Symbol("form reset"), ce = !!globalThis.document?.contentType && /* @__PURE__ */ globalThis.document.contentType.includes("xml"), le = {}, ue = Symbol("uninitialized"), de = "http://www.w3.org/2000/svg";
function fe(e) {
	console.warn("https://svelte.dev/e/hydration_mismatch");
}
function pe(e) {
	console.warn("https://svelte.dev/e/svelte_boundary_reset_noop");
}
// node_modules/svelte/src/internal/client/dom/hydration.js
var A = !1;
function me(e) {
	A = e;
}
var he = !1;
function ge(e) {
	he = e;
}
var j;
function _e(e) {
	if (e === null) throw fe(), le;
	return j = e;
}
function ve() {
	return _e(/* @__PURE__ */ ii(j));
}
function M(e) {
	if (A) {
		if (/* @__PURE__ */ ii(j) !== null) throw fe(), le;
		j = e;
	}
}
function ye(e = 1) {
	if (A) {
		for (var t = e, n = j; t--;) n = /* @__PURE__ */ ii(n);
		j = n;
	}
}
function be(e = !0) {
	for (var t = 0, n = j;;) {
		if (di(n) === 8) {
			var r = vi(n) ?? "";
			if (r === "]") {
				if (t === 0) return n;
				--t;
			} else (r === "[" || r === "[!" || r.startsWith("[?") || r[0] === "[" && !isNaN(Number(r.slice(1)))) && (t += 1);
		}
		var i = /* @__PURE__ */ ii(n);
		e && _i(n), n = i;
	}
}
function xe(e) {
	if (!e || di(e) !== 8) throw fe(), le;
	return vi(e) ?? "";
}
// node_modules/svelte/src/internal/client/reactivity/equality.js
function Se(e) {
	return e === this.v;
}
function Ce(e, t) {
	return e == e ? e !== t || typeof e == "object" && !!e || typeof e == "function" : t == t;
}
function we(e) {
	return !Ce(e, this.v);
}
// node_modules/svelte/src/internal/shared/errors.js
function Te(e) {
	throw Error("https://svelte.dev/e/lifecycle_outside_component");
}
function Ee(e) {
	throw Error("https://svelte.dev/e/effect_update_depth_exceeded");
}
function et(e) {
	throw Error("https://svelte.dev/e/invalid_bundler_config");
}
function tt(e) {
	throw Error("https://svelte.dev/e/svelte_boundary_reset_onerror");
}
// node_modules/svelte/src/internal/client/dom/task.js
var nt = [];
function rt() {
	var e = nt;
	nt = [], function(e) {
		for (var t = 0; t < e.length; t++) e[t]();
	}(e);
}
function it(e) {
	if (nt.length === 0 && !pn) {
		var t = nt;
		queueMicrotask(() => {
			t === nt && rt();
		});
	}
	nt.push(e);
}
function at() {
	for (; nt.length > 0;) rt();
}
// node_modules/svelte/src/internal/client/reactivity/status.js
var ot = ~(g | _);
function st(e, t) {
	e.f = e.f & ot | t;
}
function ct(e) {
	e.f & 512 || e.edges === null ? st(e, 0) : st(e, _);
}
// node_modules/svelte/src/internal/shared/context.js
function lt(e) {
	let t = e.p;
	for (; t !== null && t.c === null;) t = t.p;
	return t?.c ?? null;
}
function N(e, t) {
	return e === null && Te({ name: t }), e.c ??= new Map(lt(e) || void 0);
}
// node_modules/svelte/src/internal/client/context.js
var ut = null;
function dt(e) {
	ut = e;
}
function ft(e, t = !1, n) {
	ut = {
		p: ut,
		i: !1,
		c: null,
		e: null,
		s: e,
		x: null,
		r: So,
		l: null
	};
}
function pt(e) {
	var t = ut, n = t.e;
	if (n !== null) {
		t.e = null;
		for (var r of n) da(r);
	}
	return e !== void 0 && (t.x = e), t.i = !0, ut = t.p, mt(e);
}
function mt(e = {}) {
	return i(e, O, { value: !0 }), e;
}
function ht() {
	return !0;
}
// node_modules/svelte/src/internal/client/custom-renderer/state.js
var gt = null;
// node_modules/svelte/src/internal/client/reactivity/async.js
function _t(e, t, n, r) {
	r(t.map(ht() ? yt : bt));
}
function vt(e) {
	for (; e.merged !== null;) e = e.merged;
	return e;
}
/*#__NO_SIDE_EFFECTS__*/
function yt(e) {
	var t = 2 | g;
	return So !== null && (So.f |= C), {
		ctx: ut,
		deps: null,
		dv: null,
		edges: null,
		effects: null,
		equals: Se,
		f: t,
		fn: e,
		reactions: null,
		mv: 0,
		rv: 0,
		v: ue,
		wv: 0,
		parent: So,
		ac: null
	};
}
/*#__NO_SIDE_EFFECTS__*/
function P(e) {
	let t = /* @__PURE__ */ yt(e);
	return To(t), t;
}
/*#__NO_SIDE_EFFECTS__*/
function bt(e) {
	let t = /* @__PURE__ */ yt(e);
	return t.equals = we, t;
}
function xt(e) {
	var t = e.effects;
	if (t !== null) {
		e.effects = null;
		for (var n = 0; n < t.length; n += 1) wa(t[n]);
	}
}
function St(e) {
	var t = So, n = e.parent;
	if (!mo && n !== null && e.v !== ue && n.f & 24576) return console.warn("https://svelte.dev/e/derived_inert"), ct(e), e.v;
	Co(n);
	try {
		return xt(e), Es(e);
	} finally {
		Co(t);
	}
}
function Ct(e) {
	var t = e;
	if (Cs(t)) {
		var n = dn?.records, r = n?.get(t), i = r === void 0 ? null : xs(t);
		if (r !== void 0 && vs(r.deps, r.dv, i)) {
			if (Ss(i)) return;
			n.delete(t), ac(t, r);
		} else St(t);
	}
}
function wt(e) {
	return e;
}
function Tt(e) {
	if (e.effects !== null) for (let t of e.effects) t.teardown && t.fn !== null && dc(t);
}
// node_modules/svelte/src/internal/client/reactivity/batch.js
var Et = null, en = null, tn = null, nn = null, rn = null;
function an(e) {
	rn = e;
}
function on(e) {
	var t = rn = {
		reverted_values: new Map(rn?.reverted_values),
		derived_cache: null,
		parent: rn
	};
	for (let [n, r] of e ?? []) t.reverted_values.set(n, r);
	return t;
}
function sn(e, t) {
	for (var n = rn; n !== null; n = n.parent) {
		var r = n.reverted_values;
		if (t !== void 0) {
			var i = r.get(e);
			if (i === void 0 || i.v === ln(e)) continue;
			r.set(t, {
				v: t.v,
				wv: gs(),
				e: !1,
				assigned: !1
			});
		}
		r.delete(e), n.derived_cache?.clear();
	}
}
var cn = null;
function ln(e) {
	return (cn?.get(e) ?? e).v;
}
var un = null, dn = null, fn = null, pn = !1, mn = null, hn = null, gn = 0, _n = 0;
function vn() {
	return ++_n;
}
var yn = 1, bn = null, xn = 0, Sn = [], Cn = [], wn = class e {
	id = yn++;
	started = !1;
	linked = !0;
	prev = null;
	next = null;
	async_deriveds = null;
	current = /* @__PURE__ */ new Map();
	previous = /* @__PURE__ */ new Map();
	records = null;
	folded = [];
	#e = null;
	#t = null;
	#n = null;
	#r = [];
	#i = null;
	#a = null;
	#o = [];
	#s = null;
	#c = null;
	is_fork = !1;
	merged = null;
	merge_requests = null;
	constructor() {
		en === null ? Et = en = this : (en.next = this, this.prev = en), en = this;
	}
	#l() {
		return !1;
	}
	#u(e) {
		if (this.#s?.has(e)) return !0;
		if (this.#c?.has(e)) return !1;
		if (e.f & 268435456) return !0;
		for (var t = this.folded.length - 1; t >= 0; t--) {
			var n = this.folded[t];
			if (n.#s?.has(e)) return !0;
			if (n.#c?.has(e)) return !1;
		}
		return !1;
	}
	is_skipped(e) {
		for (var t = e; t !== null; t = t.parent) if (this.#u(t)) return !0;
		return !1;
	}
	is_blocked_by(e, t = null) {
		return !1;
	}
	is_boundary_ready(e) {
		return !0;
	}
	skip_effect(e) {
		(this.#s ??= /* @__PURE__ */ new Set()).add(e), this.#c?.delete(e);
	}
	unskip_effect(e) {
		(this.#s?.delete(e) || !this.#c?.has(e) && e.f & 268435456) && this.revalidate_branch(e), (this.#c ??= /* @__PURE__ */ new Set()).add(e);
	}
	get has_skipped_branches() {
		return this.#s !== null && this.#s.size > 0;
	}
	unskip_new_effect(e) {
		(this.#c ??= /* @__PURE__ */ new Set()).add(e);
	}
	revalidate_branch(e) {
		for (var t = e.first; t !== null; t = t.next) {
			var n = t.f;
			!(n & 24576) && !this.#u(t) && (!(n & 131168) && t.fn !== null && this.schedule(t, _), this.revalidate_branch(t));
		}
	}
	#d(e) {
		var t = [];
		for (let i of this.#o) if (!(i.f & 24576 || !(i.f & 6144))) {
			for (var n = i, r = !1; n.parent !== null;) if ((n = n.parent).f & 96) {
				if (n.wv === e) {
					r = !0;
					break;
				}
				n.wv = e;
			}
			r || t.push(n);
		}
		return this.#o = [], t;
	}
	#f() {
		for (var e = this; e !== null;) e = e.#p();
	}
	#p() {
		if (tn = nn = this, this.#n !== null && this.#r.length > 0) {
			for (let e of this.#r) {
				var t = this.#n.get(e) ?? 0;
				t <= 1 ? this.#n.delete(e) : this.#n.set(e, t - 1);
			}
			this.#r.length = 0;
		}
		if (rn?.derived_cache?.clear(), this.started = !0, bn = this.id, this.#a !== null) {
			for (let [e, t] of this.#a) this.#x(e, t);
			this.#a.clear();
		}
		this.activate();
		var n = mn = [], r = [], i = hn = [];
		for (xn + 1; this.#o.length > 0;) {
			gn++ > 1e3 && (this.#C(), er());
			var a = ++xn, o = this.#d(a);
			Sn.push(o), Cn.push(a);
			try {
				for (let e = 0; e < o.length; e++) {
					var s = o[e];
					s.f & 16384 || this.#m(s, n, r, a);
				}
			} catch (e) {
				let t = this.#l();
				if (t) this.#y(r), this.#y(n), this.#y(this.#o), this.#y(i);
				else {
					for (let e of this.#o) st(e, 0);
					for (let e of i) st(e, 0);
				}
				this.#o = [];
				for (let e of o) pr(e, 0);
				throw t || this.discard(), e;
			} finally {
				Sn.pop(), Cn.pop();
			}
			if (this.#o.length > 0) {
				for (let e of r) this.#o.push(e);
				for (let e of n) this.#o.push(e);
				r.length = 0, n.length = 0;
			}
		}
		if (tn = null, i.length > 0) {
			var c = e.ensure();
			for (let e of i) e.f & 6144 && c.schedule(e, _);
		}
		if (hn = mn = null, this.merge_requests !== null && this.merge_requests.size > 0) {
			let e = Array.from(this.merge_requests, vt).filter((e) => e !== this && e.linked && !e.is_fork).sort((e, t) => e.id - t.id);
			if (this.merge_requests.clear(), e.length > 0) {
				this.#y(r), this.#y(n);
				for (var l = this, u = e.length; u--;) {
					var d = e[u];
					d !== l && (d.#_(l), l = d);
				}
				return l;
			}
		}
		let f = this.#h();
		if (f) return this.#y(r), this.#y(n), f.#_(this), f;
		this.#S(!0), this.#b(this.#e);
		var p = tr, m = nr;
		try {
			tr = !0, or(n, or(r));
		} finally {
			tr = p, nr = m;
		}
		this.#i?.resolve();
		var h = tn;
		if (this.#n?.size || this.#o.length !== 0 && h === null || this.#C(), h !== null && rn !== null) for (let [e, t] of rn.reverted_values) h.previous.get(e)?.wv !== t.wv && rn.reverted_values.delete(e);
		return h;
	}
	#m(e, t, n, r) {
		e.wv = r - 1;
		for (var i = e.first; i !== null;) {
			var a = i.f, o = !!(a & 96);
			if (!(o && i.wv < r || a & 139264 || this.#u(i)) && i.fn !== null) {
				o ? a & 64 && (i.wv = r - 1) : a & 4 ? t.push(i) : a & 1048576 ? n.push(i) : Cs(i) && dc(i);
				var s = i.first;
				if (s !== null) {
					i = s;
					continue;
				}
			}
			for (; i !== null;) {
				var c = i.next;
				if (c !== null) {
					i = c;
					break;
				}
				i = i.parent;
			}
		}
	}
	#h() {
		for (var e = this.prev; e !== null; e = e.prev) if (!e.is_fork && this.#g(e)) return e;
		return null;
	}
	#g(e) {
		for (let t of this.current.keys()) if (e.current.has(t)) return !0;
		return !1;
	}
	#_(e) {
		if (e.merge_requests !== null) {
			for (let t of e.merge_requests) (this.merge_requests ??= /* @__PURE__ */ new Set()).add(t);
			e.merge_requests.clear();
		}
		for (let [t, n] of e.current) {
			if (!this.previous.has(t)) {
				let n = e.previous.get(t);
				n && this.previous.set(t, n);
			}
			this.current.set(t, n);
		}
		for (let [t, n] of e.records ?? []) t.f & 16 || (this.records?.get(t), (this.records ??= /* @__PURE__ */ new Map()).set(t, n), e.records?.delete(t));
		if (e.#r.length > 0) {
			for (let t of e.#r) this.#r.push(t);
			e.#r.length = 0;
		}
		if (e.#a !== null) {
			for (let [t, n] of e.#a) this.#v(t, n);
			e.#a.clear();
		}
		let t = () => e.discard();
		this.oncommit(t), this.ondiscard(t), e.merged = this, e.#C();
	}
	#v(e, t) {
		(t === 2048 || this.#a?.get(e) !== 2048) && (this.#a ??= /* @__PURE__ */ new Map()).set(e, t);
	}
	#y(e) {
		for (var t = 0; t < e.length; t += 1) {
			var n = e[t], r = n.f & (g | _);
			r !== 0 && (this.#v(n, n.dv === null ? _ : r), st(n, 0));
		}
	}
	capture(e, t, n, r = !1, i = null) {
		var a = this.previous.get(e), o = sr(this, e);
		a === void 0 && ((a = o?.previous.get(e)) !== void 0 || e.v === ue && e.f & 4194306 || (a = {
			v: e.v,
			wv: e.wv,
			e: (e.f & E) !== 0,
			assigned: (e.f & D) !== 0
		}), a !== void 0 && this.previous.set(e, a)), mo ? sn(e) : a !== void 0 && (rn?.reverted_values.set(e, a), rn?.derived_cache?.clear());
		var s = {
			v: t,
			wv: n ? e.wv : gs(),
			e: r,
			assigned: !!(e.f & 2),
			async: (e.f & T) !== 0
		};
		this.current.set(e, s), tr && (nr ??= /* @__PURE__ */ new Set()).add(e), cn?.set(e, s), n && ms(), un?.delete(e), !this.is_fork && o !== null && o.previous.set(e, s), !this.is_fork && !n && o === null && cr(e, s), n || (_n++, this.mark(e, g, i));
	}
	deactivate() {
		tn = nn = dn = null;
	}
	flush() {
		var e = on(this.previous);
		try {
			this.#f();
		} finally {
			gn = 0, hn = mn = fn = null, rn = e.parent, this.deactivate();
		}
	}
	discard() {
		this.#b(this.#t), this.#C(), this.#i?.resolve();
	}
	commit_writes() {}
	increment(e) {}
	decrement(e) {}
	oncommit(e) {
		(this.#e ??= /* @__PURE__ */ new Map()).set(e, ir?.size ? ir : null);
	}
	ondiscard(e) {
		(this.#t ??= /* @__PURE__ */ new Map()).set(e, ir?.size ? ir : null);
	}
	#b(e) {
		e !== null && e.size !== 0 && (_c(() => {
			for (let [n, r] of e) if (r === null) n(this);
			else {
				var t = on();
				for (let [e, n] of r) t.reverted_values.has(e) && t.reverted_values.set(e, n);
				try {
					n(this);
				} finally {
					rn = t.parent;
				}
			}
		}), e.clear());
	}
	settled() {
		return (this.#i ??= p()).promise;
	}
	static ensure() {
		if (tn === null) {
			let t = tn = new e();
			nn === null && !pn && it(() => {
				t.started || t.flush();
			});
		}
		return tn;
	}
	activate() {
		tn = this, dn = this, bn !== this.id && (bn = null);
	}
	with_view(e) {
		return dn === this ? e() : fr(() => (this.activate(), e()));
	}
	get_record(e) {
		return this.records?.get(e);
	}
	mark(e, t, n = null) {
		var r = e.reactions;
		if (r !== null) for (var i = ht(), a = r.length, o = 0; o < a; o++) {
			var s = r[o], c = s.f;
			if (i || s !== So) {
				var l = (c & g) === 0;
				if (pa && c & 131072) {
					if (!this.is_fork) {
						l && st(s, t);
						var u = s;
						lr.size === 0 && it(ur), lr.set(u, this);
					}
				} else if (c & 2) {
					l && st(s, t);
					var d = s;
					un?.delete(d), d.mv !== _n && (d.mv = _n, this.mark(d, _, n));
				} else if (l) {
					var f = s;
					c & 16 && rr !== null && (st(f, t), rr.add(f)), n === null ? this.schedule(f, t) : (st(f, t), n.push(f));
				}
			}
		}
	}
	schedule(e, t) {
		fn = e, nn === this || !this.started && !this.is_fork && e === vo || !this.started && !this.is_fork && this.prev === null && this.next === null && dn === null ? this.#x(e, t) : (e.f & 2097152 || (t = _), this.#v(e, t));
	}
	#x(e, t) {
		e.f & 2048 || st(e, t), this.#o.push(e);
	}
	#S(e = !1) {
		var t = this.records;
		if (t !== null) {
			this.records = null;
			for (let [n, r] of t) n.f & 16386 || (e && ac(n, r), sc(n));
		}
	}
	#C() {
		if (this.linked) {
			var e = this.prev, t = this.next;
			e === null ? Et = t : e.next = t, t === null ? en = e : t.prev = e, this.linked = !1, this.#S();
		}
	}
};
function Tn(e) {
	return En(e);
}
function En(e) {
	var t = pn, n = dn === tn ? null : dn;
	pn = !0;
	try {
		var r;
		for (e && (En(), r = e());;) {
			if (at(), tn === null) return r;
			tn.flush();
		}
	} finally {
		pn = t, dn = n;
	}
}
function er() {
	try {
		Ee();
	} catch (e) {
		oa(e, fn);
	}
}
var tr = !1, nr = null, rr = null, ir = null;
function ar(e) {
	if ((e.f & 32772) != 4) return !1;
	for (var t = e.b; t !== null; t = t.parent) if (t.is_pending) return t.defer_effect(e), !0;
	return !1;
}
function or(e, t = null) {
	var n = e.length;
	if (n === 0) return t;
	for (var r = 0; r < n;) {
		var i = e[r++];
		if (!(i.f & 24576) && !tn?.is_skipped(i) && !ar(i) && Cs(i)) {
			rr = /* @__PURE__ */ new Set();
			var a = ns;
			if (dc(i), i.edges === null && i.first === null && i.nodes === null && i.teardown === null && i.ac === null && Ea(i), rr?.size > 0) {
				var o = rn;
				t !== null && on(t);
				var s = ir;
				ir = new Map(t);
				try {
					for (let e of rr) {
						if (e.f & 24576 || tn?.is_skipped(e)) continue;
						let t = [e], n = e.parent;
						for (; n !== null;) rr.has(n) && (rr.delete(n), t.push(n)), n = n.parent;
						for (let e = t.length - 1; e >= 0; e--) {
							let n = t[e];
							n.f & 24576 || tn?.is_skipped(n) || dc(n);
						}
					}
				} finally {
					ir = s, rr?.clear(), rn = o;
				}
			}
			if (ns !== a && tn !== null && nr !== null) for (let e of nr) {
				var c = tn.current.get(e);
				c !== void 0 && c.wv > a && (t ??= /* @__PURE__ */ new Map()).set(e, c);
			}
		}
		nr?.clear();
	}
	return rr = null, t;
}
function sr(e, t) {
	for (var n = e.next; n !== null && (n.is_fork || !n.current.has(t));) n = n.next;
	return n;
}
function cr(e, t) {
	ms(), e.v = t.v, e.wv = t.wv, e.f = t.e ? e.f | E : e.f & ~E, e.f & 2 && (e.f |= D, ct(e));
}
var lr = /* @__PURE__ */ new Map();
function ur() {
	Tn(() => {
		let e = lr;
		lr = /* @__PURE__ */ new Map();
		for (let [t, n] of e) {
			let e = dr.get(t);
			t.f & 16384 || !(t.f & 10240) && (t.f & 4096 || st(t, _), Cs(t) === !1) || yr(e);
		}
	});
}
var dr = /* @__PURE__ */ new WeakMap();
function fr(e) {
	var t = dn;
	dn = null;
	try {
		return e();
	} finally {
		dn = t;
	}
}
function pr(e, t) {
	if (!(t !== 0 && e.f & 32 && e.wv < t)) {
		st(e, 0);
		for (var n = e.first; n !== null;) pr(n, t), n = n.next;
	}
}
function mr(e, t) {
	return {
		f: 0,
		v: e,
		reactions: null,
		equals: Se,
		rv: 0,
		wv: 0
	};
}
/*#__NO_SIDE_EFFECTS__*/
function F(e, t) {
	let n = mr(e, t);
	return To(n), n;
}
/*#__NO_SIDE_EFFECTS__*/
function hr(e, t = !1, n = !0) {
	let r = mr(e);
	return t || (r.equals = we), r;
}
function gr(e) {
	if (vo !== null) {
		var t = vo.f;
		(t & 131072 || !bo && t & 4194322) && ht() && (wo === null || !wo.has(e)) && function(e) {
			throw Error("https://svelte.dev/e/state_unsafe_mutation");
		}();
	}
}
function I(e, t, n = !1) {
	return gr(e), _r(e, t, n);
}
function _r(e, t, n = !1) {
	return vr(e, n ? Sr(t) : t, hn);
}
function vr(e, t, n = null) {
	var r = e.equals(t) && !(e.f & 8388608), i = cn?.get(e);
	if (!r || i !== void 0 && (i.e || !e.equals.call(i, t))) {
		var a = wn.ensure();
		(e.f & 67110914) == 2050 && St(e), a.capture(e, t, r, !1, n), ht() && So !== null && !(So.f & 6240) && function(e) {
			yo !== null && (ts ??= []).push(e);
		}(e);
	} else mo && sn(e);
	return t;
}
function yr(e) {
	{
		let t = e, n = e.v + 1;
		gr(t), vr(t, n, hn);
	}
}
function br(e) {
	_r(e, e.v + 1);
}
function xr(e) {
	return ((mo && e.wv <= ho ? rn?.reverted_values.get(e) : void 0) ?? cn?.get(e) ?? e).v;
}
function Sr(t) {
	if (typeof t != "object" || !t || ne in t || O in t) return t;
	let n = l(t);
	if (n !== s && n !== c) return t;
	var r = /* @__PURE__ */ new Map(), i = e(t), o = /* @__PURE__ */ F(0), f = null, p = cs, m = (e) => {
		if (cs === p) return e();
		var t = vo, n = cs;
		xo(null), ls(p);
		var r = e();
		return xo(t), ls(n), r;
	}, h = t;
	i && r.set("length", /* @__PURE__ */ F(t.length, f));
	var g = (e, t) => m(() => {
		var e = t?.writable ? t.value : ue, n = /* @__PURE__ */ F(e, f);
		try {
			n.v = Sr(e);
		} catch {}
		return n;
	});
	return new Proxy(h, {
		defineProperty(e, t, n) {
			"value" in n && n.configurable !== !1 && n.enumerable !== !1 && n.writable !== !1 || function(e) {
				throw Error("https://svelte.dev/e/state_descriptors_fixed");
			}(), gr(o);
			var i = r.get(t);
			return i === void 0 ? m(() => {
				var e = /* @__PURE__ */ F(n.value, f);
				return r.set(t, e), e;
			}) : _r(i, n.value, !0), !0;
		},
		deleteProperty(e, t) {
			gr(o);
			var n = r.get(t);
			if (n === void 0) {
				var i = a(e, t);
				if (i === void 0) return !0;
				n = g(t, i), r.set(t, n);
			} else if (ln(n) === ue) return mo && sn(n, o), !0;
			return _r(n, ue), br(o), !0;
		},
		get(e, i, o) {
			if (i === ne) return t;
			var s = r.get(i);
			if (s === void 0) {
				var c = i in e, l = c ? a(e, i) : void 0;
				(!c || l?.writable || !l && vo !== null) && (s = m(() => /* @__PURE__ */ F(l ? Sr(e[i]) : ue, f)), r.set(i, s));
			}
			if (s !== void 0) {
				var u = H(s);
				return u === ue ? Reflect.get(n, i, o) : u;
			}
			return Reflect.get(e, i, o);
		},
		getOwnPropertyDescriptor(e, t) {
			this.has?.(e, t);
			var n = Reflect.getOwnPropertyDescriptor(e, t), i = r.get(t);
			if (i === void 0 && n === void 0 && vo !== null && (i = g(t, n), r.set(t, i)), i !== void 0) {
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
			if (t === ne) return !0;
			var i = r.get(t), o = i === void 0 && Reflect.has(e, t);
			return i !== void 0 || (So !== null || vo !== null) && (!o || a(e, t)?.writable) ? (i === void 0 && (i = m(() => /* @__PURE__ */ F(o ? Sr(e[t]) : ue, f)), r.set(t, i)), H(i) !== ue || t in n) : o;
		},
		set(e, t, c, l) {
			gr(o);
			var d = r.get(t), f = a(e, t), p = d === void 0 ? f !== void 0 : ln(d) !== ue;
			if (!p && f === void 0 && t in e && (!(a(n, t) ?? a(s, t))?.writable || !u(e))) return !0;
			if (i && t === "length") for (var h = c; h < ln(d); h += 1) {
				var _ = r.get(h + "");
				_ === void 0 && h in e && (_ = g(h + "", a(e, h)), r.set(h + "", _)), _ !== void 0 && _r(_, ue);
			}
			if (d === void 0) (!p || f?.writable) && (d = g(t, f), _r(d, Sr(c)), r.set(t, d));
			else {
				var v = m(() => Sr(c));
				_r(d, v);
			}
			if (f?.set && f.set.call(l, c), !p) {
				if (i && typeof t == "string") {
					var y = r.get("length"), b = Number(t);
					Number.isInteger(b) && b >= ln(y) && _r(y, b + 1);
				}
				br(o);
			}
			return !0;
		},
		ownKeys(e) {
			H(o);
			var t = Reflect.ownKeys(e).filter((e) => {
				var t = r.get(e);
				return t === void 0 || xr(t) !== ue;
			});
			for (var [n, i] of r) xr(i) !== ue && !d.call(e, n) && t.push(n);
			return t;
		},
		setPrototypeOf() {
			(function(e) {
				throw Error("https://svelte.dev/e/state_prototype_fixed");
			})();
		}
	});
}
function Cr(e) {
	try {
		if (typeof e == "object" && e && ne in e) return e[ne];
	} catch {}
	return e;
}
function wr(e, t) {
	return Object.is(Cr(e), Cr(t));
}
// node_modules/svelte/src/internal/client/dom/operations.js
var Tr, Er = et, ei = et;
function ti() {
	return document.createTextNode("");
}
function ni() {
	return document.createTextNode("");
}
/*@__NO_SIDE_EFFECTS__*/
function ri(e) {
	return Er.call(e);
}
/*@__NO_SIDE_EFFECTS__*/
function ii(e) {
	return ei.call(e);
}
function L(e, t) {
	if (!A) return /* @__PURE__ */ ri(e);
	var n = /* @__PURE__ */ ri(j);
	if (n === null) n = hi(j, ti());
	else if (t && di(n) !== 3) {
		var r = ti();
		return gi(n, r), _e(r), r;
	}
	return t && ui(n), _e(n), n;
}
function R(e, t = !1) {
	if (!A) {
		var n = /* @__PURE__ */ ri(e);
		return n instanceof Comment && vi(n) === "" ? /* @__PURE__ */ ii(n) : n;
	}
	if (t) {
		if (di(j) !== 3) {
			var r = ti();
			return j && gi(j, r), _e(r), r;
		}
		ui(j);
	}
	return j;
}
function z(e, t = !1) {
	if (!A) return /* @__PURE__ */ ri(e);
	var n = L(e, t);
	return M(e), n;
}
function B(e, t = 1, n = !1) {
	let r = A ? j : e;
	for (var i; t--;) i = r, r = /* @__PURE__ */ ii(r);
	if (!A) return r;
	if (n) {
		if (di(r) !== 3) {
			var a = ti();
			return r === null ? i && function(e, t) {
				e.after(t);
			}(i, a) : gi(r, a), _e(a), a;
		}
		ui(r);
	}
	return _e(r), r;
}
function ai() {
	return ir !== null && (So.f & b) !== 0;
}
function oi(e, t, n) {
	return t == null || t === "http://www.w3.org/1999/xhtml" ? n ? document.createElement(e, { is: n }) : document.createElement(e) : n ? document.createElementNS(t, e, { is: n }) : document.createElementNS(t, e);
}
function si() {
	return document.createDocumentFragment();
}
function ci(e = "") {
	return document.createComment(e);
}
function li(e, t, n = "") {
	if (t.startsWith("xlink:")) e.setAttributeNS("http://www.w3.org/1999/xlink", t, n);
	else return e.setAttribute(t, n);
}
function ui(e) {
	if (e.nodeValue.length < 65536) return;
	let t = e.nextSibling;
	for (; t !== null && di(t) === 3;) t.remove(), e.nodeValue += t.nodeValue, t = e.nextSibling;
}
function di(e) {
	if (e != null) return e.nodeType;
}
function fi(e) {
	return e.nodeName;
}
function pi(e) {
	return e.lastChild;
}
function mi(e) {
	return e.parentNode;
}
function hi(e, t) {
	return e.appendChild(t);
}
function gi(e, t) {
	e.before(t);
}
function _i(e) {
	e.remove();
}
function vi(e) {
	return e.nodeValue;
}
function yi(e, t) {
	e.value = t ?? "";
}
function bi(e, t) {
	e.checked = t;
}
function xi(e, t) {
	let n = e.value;
	e.defaultValue = t, e.value = n;
}
function Si(e, t) {
	let n = e.checked;
	e.defaultChecked = t, e.checked = n;
}
function Ci(e, t) {
	return e.getAttribute(t);
}
function wi(e, t) {
	e.removeAttribute(t);
}
function Ti(e, t) {
	return e.hasAttribute(t);
}
function Ei(e, t) {
	return document.importNode(e, t);
}
function ea(e, t, n, r) {
	e.addEventListener(t, n, r);
}
function ta(e, t, n, r) {
	e.removeEventListener(t, n, r);
}
function na(e, t, n, r) {
	e.style.setProperty(t, n, r);
}
function ra(e, t) {
	e.style.removeProperty(t);
}
function ia(e, t, n) {
	e.classList.toggle(t, n);
}
// node_modules/svelte/src/internal/client/error-handling.js
function aa(e) {
	var t = So;
	if (t === null) return e;
	if (!(t.f & 32768) && !(t.f & 4)) throw e;
	oa(e, t);
}
function oa(e, t) {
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
function sa(e) {
	So === null && (vo === null && function(e) {
		throw Error("https://svelte.dev/e/effect_orphan");
	}({ rune: e }), function(e) {
		throw Error("https://svelte.dev/e/effect_in_unowned_derived");
	}()), mo && function(e) {
		throw Error("https://svelte.dev/e/effect_in_teardown");
	}({ rune: e });
}
function ca(e, t) {
	var n = So;
	n !== null && n.f & 8192 && (e |= v);
	var r = {
		ctx: ut,
		deps: null,
		dv: null,
		edges: null,
		nodes: null,
		f: e | g | 512,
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
		r: gt
	}, i = r;
	if (e & 4) mn === null ? wn.ensure().schedule(r, g) : mn.push(r);
	else if (t !== null) {
		try {
			dc(r);
		} catch (e) {
			throw wa(r), e;
		}
		i.edges === null && i.teardown === null && i.nodes === null && i.first === i.last && !(i.f & 524288) && (i = i.first, e & 16 && e & 65536 && i !== null && (i.f |= S));
	}
	if (i !== null && (i.parent = n, n !== null && function(e, t) {
		var n = t.last;
		n === null ? t.last = t.first = e : (n.next = e, e.prev = n, t.last = e);
	}(i, n), vo !== null && vo.f & 2 && !(e & 64))) {
		var a = vo;
		(a.effects ??= []).push(i);
	}
	return r;
}
function la(e) {
	let t = ca(0, null);
	return st(t, 0), t.teardown = e, t;
}
function ua(e) {
	sa("$effect");
	var t = So.f;
	if (!vo && t & 32 && ut !== null && !ut.i) {
		var n = ut;
		(n.e ??= []).push(e);
	} else return da(e);
}
function da(e) {
	return ca(4, e);
}
function fa(e) {
	return sa("$effect.pre"), ca(0, e);
}
var pa = !1;
function ma(e) {
	wn.ensure();
	let t = ca(64 | C, e);
	return (e = {}) => new Promise((n) => {
		e.outro ? eo(t, () => {
			wa(t), n(void 0);
		}) : (wa(t), n(void 0));
	});
}
function ha(e) {
	return ca(4, e);
}
function ga(e, t = 0) {
	return ca(t, e);
}
function V(e, t = [], n = [], r = []) {
	_t(r, t, n, (t) => {
		ca(0, () => {
			e(...t.map(H));
		});
	});
}
function _a(e, t = 0) {
	return ca(16 | t, e);
}
function va(e, t = 0) {
	return ca(h | t, e);
}
function ya(e) {
	return ca(32 | C, e);
}
function ba(e) {
	var t = e.teardown;
	if (t !== null) {
		e.teardown = null;
		let n = mo, r = ho, i = rn, a = vo;
		go(!0), xo(null);
		try {
			t.call(null);
		} catch (t) {
			oa(t, e.parent);
		} finally {
			go(n, r), an(i), xo(a);
		}
	}
}
function xa(e, t = !1, n = null) {
	var r = n === null ? e.first : n.next;
	for (n === null && (e.first = e.last = null); r !== null;) {
		var i = r.next;
		r.f & 64 ? (n !== null && Ea(r), Ca(r)) : wa(r, t), r = i;
	}
}
function Sa(e) {
	for (var t = e.first; t !== null;) {
		var n = t.next;
		t.f & 64 ? (Ea(t), Ca(t)) : t.f & 32 || wa(t), t = n;
	}
}
function Ca(e) {
	e.parent = e.prev = e.next = null, function(e) {
		for (let t = Cn.length - 1; t >= 0; t--) e.wv >= Cn[t] && Sn[t].push(e);
	}(e);
}
function wa(e, t = !0) {
	var n = !1;
	try {
		t && e.nodes !== null && e.nodes.end !== null && (Ta(e.nodes.start, e.nodes.end), n = !0), e.f |= x, xa(e, t && !n), uc(e);
		var r = e.nodes && e.nodes.t;
		if (r !== null) for (let e of r) e.stop();
		ba(e);
	} finally {}
	e.f ^= x, e.f |= y;
	var i = e.parent;
	i !== null && i.first !== null && Ea(e), e.next = e.prev = e.teardown = e.ctx = e.deps = e.dv = e.edges = e.fn = e.nodes = e.ac = e.b = e.r = null;
}
function Ta(e, t) {
	for (; e !== null;) {
		var n = e === t ? null : /* @__PURE__ */ ii(e);
		_i(e), e = n;
	}
}
function Ea(e) {
	var t = e.parent, n = e.prev, r = e.next;
	n !== null && (n.next = r), r !== null && (r.prev = n), t !== null && (t.first === e && (t.first = r), t.last === e && (t.last = n));
}
function eo(e, t, n = !0) {
	var r = [];
	e.f |= 256, to(e, r, !0);
	var i = () => {
		n && wa(e), t && t();
	}, a = r.length;
	if (a > 0) {
		var o = rn, s = () => {
			if (!--a) {
				var e = rn;
				try {
					o && (o.derived_cache?.clear(), an(o)), i();
				} finally {
					o && an(e);
				}
			}
		};
		for (var c of r) c.out(s);
	} else i();
}
function to(e, t, n) {
	if (!(e.f & 8192)) {
		e.f ^= v;
		var r = e.nodes && e.nodes.t;
		if (r !== null) for (let e of r) (e.is_global || n) && t.push(e);
		for (var i = e.first; i !== null;) {
			var a = i.next;
			if (!(i.f & 268435520)) {
				var o = !!(i.f & 65536) || !!(i.f & 32) && !!(e.f & 16);
				to(i, t, o ? n : !1);
			}
			i = a;
		}
	}
}
function no(e) {
	if (e.f & 8448) {
		var t = (e.f & w) === 0;
		t && (e.f &= -257), ro(e, !0, t);
	}
}
function ro(e, t, n) {
	e.f &= ~v, e.f & 6144 && wn.ensure().schedule(e, _);
	for (var r = e.first; r !== null;) {
		var i = r.next, a = !!(r.f & 65536) || !!(r.f & 32);
		r.f & 268435776 || ro(r, a ? t : !1, n), r = i;
	}
	var o = e.nodes && e.nodes.t;
	if (n && o !== null) for (let e of o) (e.is_global || t) && e.in();
}
function io(e, t) {
	if (e.nodes) try {
		for (var n = e.nodes.start, r = e.nodes.end; n !== null;) {
			var i = n === r ? null : /* @__PURE__ */ ii(n);
			hi(t, n), n = i;
		}
	} finally {}
}
// node_modules/svelte/src/internal/client/legacy.js
var ao = null;
// node_modules/svelte/src/internal/client/dom/elements/misc.js
function oo(e, t) {
	if (t) {
		let t = document.body;
		e.autofocus = !0, it(() => {
			document.activeElement === t && e.focus();
		});
	}
}
var so = !1;
function co() {
	so || (so = !0, ea(document, "reset", (e) => {
		if (!(e.target instanceof HTMLFormElement)) return;
		let t = e.target;
		Promise.resolve().then(function n() {
			if (e.eventPhase !== Event.NONE) setTimeout(n);
			else if (!e.defaultPrevented) {
				var r = Reflect.get(HTMLFormElement.prototype, "elements", t);
				for (let e of r) e[se]?.();
			}
		});
	}, { capture: !0 }));
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/shared.js
function lo(e) {
	var t = vo, n = So;
	xo(null), Co(null);
	try {
		return e();
	} finally {
		xo(t), Co(n);
	}
}
function uo(e, t, n, r = n) {
	e.addEventListener(t, () => lo(n));
	let i = e[se];
	e[se] = i ? () => {
		i(), r(!0);
	} : () => r(!0), co();
}
function fo(e, t) {
	return typeof t == "object" && t ? e.some((e) => e === t || Cr(e) === t) : e.includes(t);
}
function po(t, n) {
	if (e(t) && n.some((e) => typeof e == "object" && !!e)) {
		var r = /* @__PURE__ */ new Map();
		for (var i of t) {
			var a = Cr(i);
			a !== i && r.set(a, i);
		}
		for (var o = 0; o < n.length; o++) n[o] = r.get(n[o]) ?? n[o];
	}
	return Sr(n);
}
// node_modules/svelte/src/internal/client/runtime.js
var mo = !1, ho = 0;
function go(e, t = ns) {
	mo = e, ho = t;
}
var _o = {
	v: void 0,
	wv: 0,
	e: !1,
	assigned: !1
}, vo = null, yo = null, bo = !1;
function xo(e) {
	vo = e;
}
var So = null;
function Co(e) {
	So = e;
}
var wo = null;
function To(e) {
	vo !== null && (vo.f & 2097152 || vo.f & 2) && (wo ??= /* @__PURE__ */ new Set()).add(e);
}
var Eo = null, es = null, ts = null, ns = 1, rs = [], is = 1, as = 1;
function os() {
	return as - is - (Eo === null ? 0 : Eo.length);
}
var ss = 0, cs = 0;
function ls(e) {
	cs = e;
}
var us = 0, ds = null, fs = 0, ps = 0;
function ms() {
	(us !== 0 || cn !== null) && (ds?.clear(), ps++, fs = vn());
}
function hs() {
	us = 0, ds = null;
}
function gs(e = !1) {
	return e || ms(), ++ns;
}
function _s(e) {
	return cn === null ? (Ct(e), e.wv) : e.f & 2 ? wt(e).wv : (cn.get(e) ?? e).wv;
}
function vs(e, t, n = null) {
	if (e !== null) {
		us !== 0 && cn !== null && (us += t.length) > 1e5 && (ds ??= /* @__PURE__ */ new Map());
		for (var r = 0; r < t.length; r++) {
			var i = _s(e[r]);
			if (Ss(n)) return !0;
			if (i !== t[r]) return !1;
		}
	}
	return !0;
}
function ys(e, t, n = null, r = null) {
	if (e !== null) for (var i = 0; i < e.length; i++) {
		if (Ss(n)) return !1;
		var a = e[i];
		if (a.f & 2) {
			var o = a;
			if (cn === null ? Ct(a) : o = wt(a), Ss(n)) return !1;
			if (o.wv > t) {
				if (o === a ? a.f & 67108864 : !("dv" in o)) return !0;
				if (r === null) r = /* @__PURE__ */ new Set();
				else if (r.has(o)) continue;
				if (ys(o.deps, t, n, r)) return !0;
				r.add(o);
			}
		} else if (_s(a) > t) return !0;
	}
	return !1;
}
function bs(e) {
	return !!(e.f & 4194320) && dn?.get_record(e) || e;
}
function xs(e) {
	var t = e.f & 2 ? e.parent : e;
	return Ss(t) ? null : t;
}
function Ss(e) {
	return e !== null && !!(e.f & 16384);
}
function Cs(e) {
	var t = e.f;
	if (!(t & 6144)) return !1;
	if ((t & 67110912) == 2048) return !0;
	var n = xs(e);
	if (t & 67108864) {
		if (ys(e.deps, e.wv, n)) return !0;
	} else {
		var r = bs(e), i = r.deps, a = r.dv;
		if (a === null) return !0;
		if (us !== 0 && (t & 514) == 2 && cn === null) {
			var o = e, s = fs;
			if (o.mv === s) return !1;
			if (!vs(i, a, n)) return !0;
			s === fs && !Ss(n) && (o.mv = s);
		} else if (!vs(i, a, n)) return !0;
	}
	return Ss(n) || t & 512 && st(e, 0), !1;
}
function ws(e, t, n, r = g) {
	var i = e.reactions;
	if (i !== null && !(wo !== null && wo.has(e))) for (var a = 0; a < i.length; a++) {
		var o = i[a];
		if (o.f & 2) {
			var s = o;
			if (s.mv === n) continue;
			s.mv = n, ws(s, t, n, _);
		} else t === o && wn.ensure().schedule(t, r);
	}
}
var Ts = null;
function Es(e) {
	var t = Eo, n = is, r = es, i = ts, a = vo, o = yo, s = wo, c = ut, l = bo, u = cs, d = e.f, f = e.deps;
	is = as, ts = es = Eo = null, vo = d & 96 ? null : e, wo = null, yo = e, dt(e.ctx), bo = !1, cs = ++ss;
	var p = Ts;
	Ts = null;
	try {
		e.f |= te;
		var m = (0, e.fn)();
		if (e.f |= b, tc(e, d, m, !1), ts !== null && ht() && !bo && as > is && !(e.f & 6146)) for (var h = vn(), g = 0; g < ts.length; g++) ws(ts[g], e, h);
		return ts !== null && a !== null && a === o && a !== e && (i === null ? i = ts : i.push(...ts)), m;
	} catch (t) {
		var _ = t;
		try {
			_ = aa(t);
		} finally {
			tc(e, d, _, _ === t);
		}
		return _;
	} finally {
		Ts?.signal, Eo !== null && ec(Eo, Eo.length), f !== null && ec(f, os()), e.f ^= te, as = is, is = n, Eo = t, es = r, ts = i, vo = a, yo = o, wo = s, dt(c), bo = l, cs = u, Ts = p;
	}
}
function ec(e, t) {
	if (is === 1) for (let n = 0; n < t; n++) e[n].rv = 0;
	else for (let n = t - 1; n >= 0; n--) e[n].rv = rs.pop();
}
function tc(e, t, n, r) {
	var i = e.deps, a = as - is, o = e.dv;
	if (!(e.f & 16384)) {
		if (t & 2 && mo) mc(i, a, t, n, r);
		else if (t & 2 && cn === null && Et !== null && Et.next !== null && ic(e, t), Eo === null && cn === null && o !== null && a === i?.length && e.edges === i && !(t & 4194320)) {
			for (var s = 0; s < a; s++) o[s] = i[s].wv;
			o.length !== a && (o.length = a), t & 2 && nc(e, n, r);
		} else rc(e, t, a, n, r);
	}
}
function nc(e, t, n) {
	var r = e.f & ~D;
	(n || r & 8388608 || !e.equals(t)) && (e.v = t, e.wv = gs(!0), r = n ? r | E : r & ~E), e.f = r, ct(e);
}
function rc(e, t, r, i, a) {
	var o = !(t & 4194304) && (t & 32784) != 32784 ? !1 : dn !== null && dn === tn, s = e.deps, c = s, l = os();
	(Eo !== null || l !== s?.length) && (c = l === 0 ? Eo : s.slice(0, l).concat(Eo ?? []));
	var u = (!o && cn === null ? e.dv : es) ?? [];
	if (cn === null) for (var d = 0; d < r; d++) u[d] = c[d].wv;
	else for (d = 0; d < r; d++) {
		var f = c[d];
		f.f & 2 ? u[d] ??= -1 : u[d] = (cn.get(f) ?? f).wv;
	}
	if (cn !== null && t & 2) {
		var p = e, m = cn.get(p);
		for (o = m !== void 0 && m.wv !== p.wv, d = 0; !o && d < r; d++) f = c[d], o = u[d] !== f.wv || !!(f.f & 6144);
		o || ic(p, t);
	}
	u.length !== r && (u.length = r);
	var h = o || oc(e), g = vo !== null && !bo && !!(e.f & 512), _ = e.edges;
	if (o && _ !== null) {
		if (Eo !== null) {
			e.edges = _ = _.slice();
			for (f of Eo) n.call(_, f) || (_.push(f), g && (f.reactions ??= []).push(e));
		}
	} else if (!h && _ === s) {
		if (_ !== null) for (d = l; d < _.length; d++) lc(e, _[d]);
		if (g && Eo !== null) for (f of Eo) (f.reactions ??= []).push(e);
		e.edges = c;
	} else {
		var v = new Set(c);
		if (h) for (var y = Et; y !== null; y = y.next) for (f of y.records?.get(e)?.deps ?? []) v.add(f);
		var b = h ? Array.from(v) : c;
		for (f of _ ?? []) v.delete(f) || lc(e, f);
		if (g) for (f of v) (f.reactions ??= []).push(e);
		e.edges = b;
	}
	if (o) {
		var x = dn;
		(x.records ??= /* @__PURE__ */ new Map()).set(e, t & 2 ? {
			deps: c,
			dv: u,
			v: i,
			e: a,
			wv: function(e, t, n, r) {
				return e.wv;
			}(e, x, i, a),
			ac: Ts
		} : {
			deps: c,
			dv: u,
			ac: Ts
		});
	} else e.deps = c, e.dv = u, t & 2 && (nc(e, i, a), dn?.records?.delete(e));
}
function ic(e, t) {
	var n = e.dv;
	if (!(n === null || n.length === 0 || t & 67108864)) for (var r, i = Et; i !== null; i = i.next) i !== dn && !i.records?.has(e) && (r ??= {
		deps: e.deps,
		dv: n.slice(),
		v: e.v,
		wv: e.wv,
		e: (t & E) !== 0
	}, (i.records ??= /* @__PURE__ */ new Map()).set(e, r));
}
function ac(e, t) {
	if (e.deps = t.deps, e.dv = e.f & 2 ? t.dv.slice() : t.dv, e.f & 2) {
		var n = e;
		n.v = t.v, n.wv = t.wv, n.f = (t.e ? n.f | E : n.f & ~E) & ~D, ct(n);
	}
	e.ac = t.ac ?? null, t.ac = null;
}
function oc(e) {
	for (var t = Et; t !== null; t = t.next) if (t.records?.has(e)) return !0;
	return !1;
}
function sc(e) {
	var t = e.edges, r = e.deps;
	if (!(t === r || oc(e))) {
		for (var i of t) r !== null && n.call(r, i) || lc(e, i);
		e.edges = r;
	}
}
function cc(e, t) {
	var r = e.reactions ??= [];
	n.call(r, t) || r.push(t);
}
function lc(e, r) {
	let i = r.reactions;
	if (i !== null) {
		var a = t.call(i, e);
		if (a !== -1) {
			var o = i.length - 1;
			o === 0 ? i = r.reactions = null : (i[a] = i[o], i.pop());
		}
	}
	if (i === null && r.f & 2 && (Eo === null || !n.call(Eo, r))) {
		var s = r;
		s.f & 512 && (s.f ^= 512, un?.delete(s)), s.v !== ue && ct(s), function(e) {
			if (e.effects !== null) for (let t of e.effects) (t.teardown || t.f & 0x8000000) && (t.teardown?.(), t.fn !== null && (t.teardown = f), uc(t), xa(t));
		}(s), uc(s);
	}
}
function uc(e) {
	var t = e.edges;
	if (t !== null) for (var n = 0; n < t.length; n++) lc(e, t[n]);
}
function dc(e) {
	var t = e.f;
	if (!(t & 16384)) {
		st(e, 0);
		var n = So;
		So = e;
		try {
			if (t & 16777232 ? Sa(e) : xa(e), ba(e), e.f & 16384) return;
			var r = Es(e);
			e.teardown = typeof r == "function" ? r : null, t & 96 || (e.wv = ns);
		} finally {
			So = n;
		}
	}
}
async function fc() {
	await Promise.resolve(), Tn();
}
function H(e) {
	var t = e.f, r = !!(t & 2), i = !1;
	ao?.add(e);
	var a = null, o = !1;
	if (vo !== null && !bo && !(So !== null && So.f & 16384) && (wo === null || !wo.has(e))) {
		i = r && !(e.f & 512) && !!(vo.f & 512);
		var s = vo.deps;
		if (vo.f & 2097152) e.rv < is && (is !== 1 && rs.push(e.rv), e.rv = as++, Eo === null ? (s === null || s[e.rv - is] !== e) && (Eo = [e]) : Eo.push(e)), o = !0;
		else {
			a = vo;
			var c = vo.edges;
			c !== null && n.call(c, e) || (vo.edges = c === null ? [e] : [...c, e]), cc(e, vo);
		}
	}
	if (mo) {
		var l = hc(e);
		if (l !== void 0) {
			if (l.e) throw l.v;
			return l.v;
		}
	}
	var u;
	if (r) {
		var d = e, f = !(t & 32768) && d.edges === null;
		if (i && (d.f |= 512), !(t & 512) && !f) {
			var p = us === 0;
			p && (us = 1, fs = vn());
			try {
				cn === null ? Ct(d) : u = wt(d);
			} finally {
				p && hs(), i && (Tt(d), pc(d));
			}
		} else cn === null ? Ct(d) : u = wt(d);
		if (u !== void 0 && o) {
			var m = e.rv - is, h = es ??= Array(m + 1), g = h[m];
			g === void 0 ? h[m] = u.wv : g !== u.wv && (h[m] = -1);
		}
	} else cn !== null && (u = cn.get(e));
	if (a !== null && function(e, t, r) {
		var i = bs(e), a = i.deps;
		i.dv === null || a !== null && n.call(a, t) || (i.deps = a === null ? [t] : [...a, t], i.dv.push(r));
	}(a, e, u === void 0 ? e.wv : u.wv), u !== void 0 && u !== e) {
		if (u.e) throw u.v;
		return u.v;
	}
	if (e.f & 8388608) throw e.v;
	return e.v;
}
function pc(e) {
	if (e.f |= 512, e.edges !== null) for (let t of e.edges) cc(t, e), t.f & 2 && !(t.f & 512) && (Tt(t), pc(t));
}
function mc(e, t, n, r, i) {
	for (var a = 0, o = os(), s = 0; s < t; s++) {
		var c = s < o ? e[s] : Eo[s - o];
		a = Math.max(a, gc(c));
	}
	_o = {
		v: r,
		wv: a,
		e: i,
		assigned: (n & D) !== 0
	};
}
function hc(e) {
	var t = e.wv > ho ? void 0 : rn?.reverted_values.get(e);
	if (!(e.f & 2)) return t;
	var n = e, r = (rn ?? on()).derived_cache ??= /* @__PURE__ */ new Map(), i = r.get(n);
	if (i !== void 0) return i;
	var a = t ?? cn?.get(n), o = a === void 0 ? (n.f & D) !== 0 : a.assigned, s = a === void 0 && !o ? n.dv : null, c = n.deps ?? [], l = o || s !== null, u = s?.length ?? c.length;
	a ??= {
		v: n.v,
		wv: n.wv,
		e: (n.f & E) !== 0,
		assigned: (n.f & D) !== 0
	};
	for (var d = 0; l && d < u; d++) {
		var f = gc(c[d]);
		l = s === null ? f <= a.wv : f === s[d];
	}
	return l ? i = a : (St(n), i = _o, a.wv < i.wv && !a.e && !i.e && n.equals.call(a, i.v) && (i.wv = a.wv)), r.set(n, i), i;
}
function gc(e) {
	return (hc(e) ?? cn?.get(e) ?? e).wv;
}
function _c(e) {
	var t = bo;
	try {
		return bo = !0, e();
	} finally {
		bo = t;
	}
}
function vc(e) {
	if (!(typeof e != "object" || !e || e instanceof EventTarget)) {
		if (ne in e) yc(e);
		else if (!Array.isArray(e)) for (let t in e) {
			let n = e[t];
			typeof n == "object" && n && ne in n && yc(n);
		}
	}
}
function yc(e, t = /* @__PURE__ */ new Set()) {
	if (typeof e == "object" && e && !(e instanceof EventTarget) && !t.has(e)) {
		t.add(e), e instanceof Date && e.getTime();
		for (let n in e) try {
			yc(e[n], t);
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
function bc(e) {
	return e.endsWith("capture") && e !== "gotpointercapture" && e !== "lostpointercapture";
}
var xc = [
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
function Sc(e) {
	return xc.includes(e);
}
var Cc = /* @__PURE__ */ "allowfullscreen.async.autofocus.autoplay.checked.controls.default.disabled.formnovalidate.indeterminate.inert.ismap.loop.multiple.muted.nomodule.novalidate.open.playsinline.readonly.required.reversed.seamless.selected.webkitdirectory.defer.disablepictureinpicture.disableremoteplayback".split("."), wc = {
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
function Tc(e) {
	return e = e.toLowerCase(), wc[e] ?? e;
}
[...Cc];
var Ec = ["touchstart", "touchmove"];
function el(e) {
	return Ec.includes(e);
}
var tl = [
	"textarea",
	"script",
	"style",
	"title"
], nl = Symbol("events"), rl = Symbol("propagation stopped at"), il = /* @__PURE__ */ new Set(), al = /* @__PURE__ */ new Set();
function ol(e, t, n, r = {}) {
	var i = gt != null;
	function a(...e) {
		if (i) return lo(() => n?.apply(this, e));
		var a = e[0];
		if (r.capture || pl.call(t, a), r.capture || a[rl] !== t) return lo(() => n?.call(this, a));
	}
	return ea(t, e, a, r), a;
}
function sl(e, t, n, r, i) {
	var a = {
		capture: r,
		passive: i
	}, o = ol(e, t, n, a);
	gt == null && (t === document.body || t === window || t === document || t instanceof HTMLMediaElement) && la(() => {
		ta(t, e, o, a);
	});
}
function U(e, t, n) {
	(t[nl] ??= {})[e] = n;
}
function cl(e) {
	for (var t = 0; t < e.length; t++) il.add(e[t]);
	for (var n of al) n(e);
}
var ll = /* @__PURE__ */ new Map();
function ul(e) {
	var t = /* @__PURE__ */ new Set(), n = (n) => {
		for (var r = 0; r < n.length; r++) {
			var i = n[r];
			if (!t.has(i)) {
				t.add(i);
				var a = el(i);
				for (let t of [e, document]) {
					var o = ll.get(t);
					o === void 0 && (o = /* @__PURE__ */ new Map(), ll.set(t, o));
					var s = o.get(i);
					s === void 0 ? (t.addEventListener(i, pl, { passive: a }), o.set(i, 1)) : o.set(i, s + 1);
				}
			}
		}
	};
	return n(r(il)), al.add(n), () => {
		for (var r of t) for (let t of [e, document]) {
			var i = ll.get(t), a = i.get(r);
			--a == 0 ? (t.removeEventListener(r, pl), i.delete(r), i.size === 0 && ll.delete(t)) : i.set(r, a);
		}
		al.delete(n);
	};
}
var dl = null, fl = !1;
function pl(e) {
	var t = this, n = e.cancelBubble;
	if (!(n && e[rl] === t)) {
		n || delete e[rl];
		var r = t.ownerDocument, a = e.type, o = e.composedPath?.() || [], s = o[0] || e.target;
		dl = e, fl || (fl = !0, setTimeout(() => {
			fl = !1, dl = null;
		}));
		var c = 0, l = dl === e && e[nl];
		if (l) {
			var u = o.indexOf(l);
			if (u !== -1 && (t === document || t === window)) {
				e[nl] = t;
				return;
			}
			var d = o.indexOf(t);
			if (d === -1) return;
			u <= d && (c = u);
		}
		if ((s = o[c] || e.target) !== t) {
			i(e, "currentTarget", {
				configurable: !0,
				get() {
					return s || r;
				}
			});
			var f = vo, p = So;
			xo(null), Co(null);
			try {
				for (var m, h = []; s !== null && s !== t;) {
					try {
						var g = s[nl]?.[a];
						g == null || s.disabled && e.target !== s || g.call(s, e);
					} catch (e) {
						m ? h.push(e) : m = e;
					}
					if (e.cancelBubble) {
						n || (e[rl] = t);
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
				s = null, e[nl] = t, delete e.currentTarget, xo(f), Co(p);
			}
		}
	}
}
// node_modules/svelte/src/internal/client/dom/reconciler.js
var ml = globalThis?.window?.trustedTypes && /* @__PURE__ */ globalThis.window.trustedTypes.createPolicy("svelte-trusted-html", { createHTML: (e) => e });
function hl(e) {
	var t, n = oi("template");
	return function(e, t) {
		e.innerHTML = t;
	}(n, (t = e.replaceAll("<!>", "<!---->"), ml?.createHTML(t) ?? t)), n.content;
}
// node_modules/svelte/src/internal/client/dom/template.js
function gl(e, t) {
	var n = So;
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
		if (A) return gl(j, null), j;
		r === void 0 && (r = hl(i ? e : "<!>" + e), n || (r = /* @__PURE__ */ ri(r)));
		var t = Ei(r, !0);
		return n ? gl(/* @__PURE__ */ ri(t), pi(t)) : gl(t, t), t;
	};
}
/*#__NO_SIDE_EFFECTS__*/
function _l(e, t, n = "svg") {
	var r = !e.startsWith("<!>"), i = !!(t & 1), a = `<${n}>${r ? e : "<!>" + e}</${n}>`, o;
	return () => {
		if (A) return gl(j, null), j;
		if (!o) {
			var e = /* @__PURE__ */ ri(hl(a));
			if (i) for (o = si(); /* @__PURE__ */ ri(e);) hi(o, /* @__PURE__ */ ri(e));
			else o = /* @__PURE__ */ ri(e);
		}
		var t = Ei(o, !0);
		return i ? gl(/* @__PURE__ */ ri(t), pi(t)) : gl(t, t), t;
	};
}
/*#__NO_SIDE_EFFECTS__*/
function vl(e, t) {
	return /* @__PURE__ */ _l(e, t, "svg");
}
function yl(e = "") {
	if (!A) {
		var t = function(e) {
			return document.createTextNode(e);
		}(e + "");
		return gl(t, t), t;
	}
	var n = j;
	return di(n) === 3 ? ui(n) : (gi(n, n = ti()), _e(n)), gl(n, n), n;
}
function bl() {
	if (A) return gl(j, null), j;
	var e = si(), t = ci(""), n = ni();
	return hi(e, t), hi(e, n), gl(t, n), e;
}
function G(e, t) {
	if (A) {
		var n = So;
		n.f & 32768 && n.nodes.end !== null || (n.nodes.end = j), ve();
	} else e !== null && gi(e, t);
}
function xl() {
	let e;
	if (A && j && di(j) === 8 && (e = vi(j))?.startsWith("$")) {
		let t = e.substring(1);
		return ve(), t;
	}
	return (globalThis.__svelte ??= {}).uid ??= 1, `c${globalThis.__svelte.uid++}`;
}
// node_modules/svelte/src/internal/client/dom/blocks/boundary.js
var Sl = S | C, Cl = class {
	parent;
	is_pending = !1;
	transform_error;
	#e;
	#t = A ? j : null;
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
			var t = So;
			t.b = this, t.f |= 128, n(e);
		}, this.parent = So.b, this.transform_error = r ?? this.parent?.transform_error ?? ((e) => e), this.#i = _a(() => {
			if (A) {
				let e = xe(this.#t);
				if (ve(), e.startsWith("[?")) {
					let t = JSON.parse(e.slice(2));
					this.#d(t);
				} else this.#u();
			} else this.#m();
		}, Sl), A && (this.#e = j);
	}
	#u() {
		var e = A;
		try {
			this.#a = ya(() => this.#r(this.#e));
		} catch (t) {
			e && me(!0), this.error(t);
		}
	}
	#d(e) {
		let t = this.#n.failed, { reset: n, invoke_onerror: r } = this.#f(e);
		it(r), t && (this.#s = ya(() => {
			t(this.#e, () => e, () => n);
		}));
	}
	#f(e) {
		var t = !1, n = !1;
		let r = () => {
			this.#p() || (t ? pe() : (t = !0, n && tt(), this.#s !== null && eo(this.#s, () => {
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
					oa(e, this.#i && this.#i.parent);
				}
			}
		};
	}
	#p() {
		return (this.#i.f & (y | x)) !== 0;
	}
	#m() {
		try {
			this.local_pending_count = 0, this.#a = ya(() => {
				this.#r(this.#e);
			}), wn.ensure();
		} catch (e) {
			this.error(e);
		}
	}
	defer_effect(e) {
		this.#l.push(e);
	}
	#h(e) {
		var t = So, n = vo, r = ut;
		Co(this.#i), xo(this.#i), dt(this.#i.ctx);
		try {
			return wn.ensure().with_view(e);
		} finally {
			Co(t), xo(n), dt(r);
		}
	}
	is_ready(e) {
		return e.is_boundary_ready(this.#a);
	}
	reveal() {
		if (this.is_pending = !1, this.#o && eo(this.#o, () => {
			this.#o = null;
		}), this.#c) try {
			gi(this.#e, this.#c), this.#c = null;
		} finally {}
	}
	queue_effects(e) {
		for (let t of this.#l) st(t, g), e.push(t);
		this.#l.length = 0;
	}
	update_effect_pending(e) {}
	error(e) {
		throw e;
	}
};
function K(e, t) {
	var n = t == null ? "" : typeof t == "object" ? `${t}` : t;
	n !== (e[oe] ??= vi(e)) && (e[oe] = n, function(e, t) {
		e.nodeValue = t;
	}(e, `${n}`));
}
function wl(e, t) {
	return Tl(e, t);
}
function Tl(e, t) {
	var n = he;
	ge(!1);
	try {
		return El(e, t);
	} finally {
		ge(n);
	}
}
function El(e, { target: t, anchor: n, props: r = {}, events: i, context: a, intro: o = !0, transformError: s, renderer: c }) {
	var l = void 0, u = ma(() => {
		var o = n ?? hi(t, ni());
		new Cl(o, { pending: () => {} }, (t) => {
			ft({});
			var n = ut;
			if (a && (n.c = a), i && (r.$$events = i), A && gl(t, null), l = e(t, r) || mt(), A && (So.nodes.end = j, j === null || di(j) !== 8 || vi(j) !== "]")) throw fe(), le;
			pt();
		}, s);
		var u = c ? null : ul(t);
		return () => {
			if (u?.(), o !== n) {
				var e = mi(o);
				e && function(e, t) {
					return e.removeChild(t);
				}(e, o);
			}
		};
	});
	return eu.set(l, u), l;
}
var eu = /* @__PURE__ */ new WeakMap(), tu = class {
	anchor;
	#e = /* @__PURE__ */ new Map();
	#t = /* @__PURE__ */ new Map();
	#n = /* @__PURE__ */ new Map();
	#r = /* @__PURE__ */ new Set();
	#i = !0;
	#a = null;
	#o = null;
	constructor(e, t = !0) {
		this.anchor = e, this.#i = t, this.#a = gt;
	}
	#s(e, t) {
		if (this.#e.has(t)) {
			if (e && t.is_skipped(e)) st(e, g), this.#c(t);
			else try {
				var n = this.#e.get(t), r = this.#t.get(n);
				if (r) no(r), this.#r.delete(n);
				else {
					var i = this.#n.get(n);
					i && (this.#t.set(n, i.effect), this.#n.delete(n), _i(pi(i.fragment)), gi(this.anchor, i.fragment), r = i.effect, r.f &= ~w, no(r));
				}
				this.#c(t);
				for (let [e, t] of this.#t) {
					if (e === n || this.#r.has(e)) continue;
					let i = () => {
						if (Array.from(this.#e.values()).includes(e)) {
							var n = si();
							io(t, n), t.f |= w, no(t), hi(n, ni()), this.#n.set(e, {
								effect: t,
								fragment: n
							});
						} else wa(t);
						this.#r.delete(e), this.#t.delete(e);
					};
					this.#i || !r ? (this.#r.add(e), eo(t, i, !1)) : i();
				}
			} finally {}
		}
	}
	#c = (e) => {
		for (let t of this.#e.keys()) t !== e && t.linked || this.#e.delete(t);
		let t = Array.from(this.#e.values());
		for (let [e, n] of this.#n) t.includes(e) || (wa(n.effect), this.#n.delete(e));
	};
	ensure(e, t) {
		var n = tn, r = ai();
		if (t && !this.#t.has(e) && !this.#n.has(e)) {
			if (r) {
				var i = si(), a = ni();
				hi(i, a);
				var o = ya(() => t(a));
				o.f |= w, n.unskip_new_effect(o), this.#n.set(e, {
					effect: o,
					fragment: i
				});
			} else this.#t.set(e, ya(() => t(this.anchor)));
		}
		if (this.#e.set(n, e), A && (this.anchor = j), r) {
			for (let [t, r] of this.#t) t === e ? n.unskip_effect(r) : n.skip_effect(r);
			for (let [t, r] of this.#n) t === e ? n.unskip_effect(r.effect) : n.skip_effect(r.effect);
			this.#o ??= this.#s.bind(this, So), n.oncommit(this.#o), n.ondiscard(this.#c);
		} else if (this.#s(null, n), n !== null && n.has_skipped_branches) {
			var s = this.#t.get(e);
			s !== void 0 && n.unskip_effect(s);
		}
	}
};
// node_modules/svelte/src/internal/client/dom/blocks/if.js
function q(e, t, n = !1) {
	var r;
	A && (r = j, ve());
	var i = new tu(e);
	function a(e, t) {
		if (A) {
			var n = xe(r);
			if (e !== parseInt(n.substring(1))) {
				var a = be();
				_e(a), i.anchor = a, me(!1), i.ensure(e, t), me(!0);
				return;
			}
		}
		i.ensure(e, t);
	}
	_a(() => {
		var e = !1;
		t((t, n = 0) => {
			e = !0, a(n, t);
		}), e || a(-1, null);
	}, n ? S : 0);
}
// node_modules/svelte/src/internal/client/dom/blocks/key.js
var nu = Symbol("NaN");
function ru(e, t, n) {
	A && ve();
	var r = new tu(e), i = !ht();
	_a(() => {
		var e = t();
		e !== e && (e = nu), i && typeof e == "object" && e && (e = {}), r.ensure(e, n);
	});
}
// node_modules/svelte/src/internal/shared/attributes.js
function iu(e) {
	return typeof e == "object" ? ou(e) : e ?? "";
}
var au = /[ \t\n\r\f\v\u00a0\ufeff]+/;
function ou(t) {
	var n = [], r = /* @__PURE__ */ new Map();
	function i(e) {
		var t = n.length;
		if (n.push(e), !au.test(e)) {
			var i = r.get(e);
			i ? i.push(t) : r.set(e, [t]);
		}
	}
	function a() {
		for (n.pop(); n[n.length - 1] === "";) n.pop();
	}
	function o(t) {
		if (t) {
			if (typeof t == "string" || typeof t == "number") {
				n.length && i(" ");
				for (var s of ("" + t).match(/[^ \t\n\r\f\v\u00a0\ufeff]+|[ \t\n\r\f\v\u00a0\ufeff]/g) || []) i(s);
			} else if (e(t)) for (var c = 0; c < t.length; c++) o(t[c]);
			else if (typeof t == "object") for (var l in t) {
				var u = t[l];
				if (u && l) o(l);
				else if (u === !1) for (var d of l.split(au)) {
					var f = r.get(d);
					if (f) {
						r.delete(d);
						for (var p of f) p < n.length - 2 ? n[p] = n[p + 1] = "" : (a(), a());
					}
				}
			}
		}
	}
	return o(t), n.join("");
}
function su(e, t) {
	for (var n = 0; (n = e.indexOf(t, n)) >= 0;) {
		var r = n + t.length;
		if ((n === 0 || au.test(e[n - 1])) && (r === e.length || au.test(e[r]))) {
			if (r === e.length) return e.substring(0, n - 1);
			e = e.substring(0, n) + e.substring(r + 1);
		} else n = r;
	}
	return e;
}
function cu(e, t, n) {
	var r = e == null ? "" : "" + e;
	if (t && (r = r ? r + " " + t : t), n) for (var i of Object.keys(n)) n[i] ? r = r ? r + " " + i : i : r.length && (r = su(r, i));
	return r === "" ? null : r;
}
function lu(e, t = !1) {
	var n = t ? " !important;" : ";", r = "";
	for (var i of Object.keys(e)) {
		var a = e[i];
		a != null && a !== "" && (r += " " + i + ": " + a + n);
	}
	return r;
}
function uu(e) {
	return e[0] !== "-" || e[1] !== "-" ? e.toLowerCase() : e;
}
function du(e, t) {
	if (t) {
		var n = "", r, i;
		if (Array.isArray(t) ? (r = t[0], i = t[1]) : r = t, e) {
			e = String(e).trim();
			var a = !1, o = 0, s = [];
			r && s.push(...Object.keys(r).map(uu)), i && s.push(...Object.keys(i).map(uu));
			var c = 0, l = "", u = null;
			let t = e.length;
			for (var d = 0; d <= t; d++) {
				var f = e[d];
				if (a) a === f && (a = !1);
				else if (f === "/" && e[d + 1] === "*") {
					var p = e.indexOf("*/", d + 2);
					if (p === -1) break;
					l += e.slice(c, d), d = p + 1, c = d + 1;
				} else f === "\"" || f === "'" ? a = f : f === "(" ? o++ : f === ")" ? o-- : o === 0 && (f === ":" && u === null ? u = uu((l + e.slice(c, d)).trim()) : (f === ";" || d === t) && (u !== null && !s.includes(u) && (l += e.slice(c, d), n += " " + l.trim() + ";"), c = d + 1, l = "", u = null));
			}
		}
		return r && (n += lu(r)), i && (n += lu(i, !0)), (n = n.trim()) === "" ? null : n;
	}
	return e == null ? null : String(e);
}
// node_modules/svelte/src/internal/client/dom/blocks/each.js
function fu(e, t) {
	return t;
}
function pu(e, t, n) {
	for (var i = [], a = t.length, o, s = 0; s < a; s++) {
		let n = t[s];
		eo(n, () => {
			if (o) {
				if (o.pending.delete(n), o.done.add(n), o.pending.size === 0) {
					var t = e.outrogroups;
					hu(e, r(o.done)), t.delete(o), t.size === 0 && (e.outrogroups = null);
				}
			} else i.push(n);
		}, !1);
	}
	if (i.length === a) {
		var c = n !== null && e.pending.size === 0;
		if (c) {
			var l = n, u = mi(l);
			(function(e) {
				e.textContent = "";
			})(u), hi(u, l), e.items.clear();
		}
		hu(e, t, !c);
	} else {
		o = {
			pending: new Set(t),
			done: new Set(i)
		};
		for (let e of i) o.pending.delete(e);
		(e.outrogroups ??= /* @__PURE__ */ new Set()).add(o);
	}
}
function mu(e) {
	var t = /* @__PURE__ */ new Set();
	for (let n of e.pending.values()) for (let r of n) t.add(e.items.get(r).e);
	return t;
}
function hu(e, t, n = !0) {
	for (var r = e.pending.size > 0 ? mu(e) : void 0, i = 0; i < t.length; i++) {
		var a = t[i];
		r?.has(a) ? (a.f |= w, io(a, si()), no(a), a !== e.effect.last && (wu(e, a.prev, a.next), wu(e, e.effect.last, a), wu(e, a, null))) : wa(t[i], n);
	}
}
function gu(e, t) {
	if (e.outrogroups !== null) {
		for (let n of e.outrogroups) if (n.pending.has(t) || n.done.has(t)) return !0;
	}
	return !1;
}
var _u = /* @__PURE__ */ new WeakMap(), vu = {};
function yu() {
	var e = _u.get(gt ?? vu);
	if (e) return e;
	var t = ni();
	return _u.set(gt ?? vu, t), t;
}
function J(t, n, i, a, o, s = null) {
	var c = t, l = /* @__PURE__ */ new Map();
	if (n & 4) {
		var u = t;
		c = A ? _e(/* @__PURE__ */ ri(u)) : hi(u, ni());
	}
	A && ve();
	var d = null, f = /* @__PURE__ */ bt(() => {
		var t = i();
		return e(t) ? t : t == null ? [] : r(t);
	}), p = /* @__PURE__ */ new Map(), m = 0;
	function h(e) {
		if (!(v.effect.f & 16384)) {
			try {
				if (v.pending.delete(e), m === 1) return;
				var t = H(f);
				v.fallback = d, xu(v, t, c, n, a), d !== null && (t.length === 0 ? d.f & 268435456 ? (d.f ^= w, Cu(d, null, c)) : no(d) : eo(d, () => {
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
				if (!(t.f & 268435456)) break;
				!(e ??= mu(v)).has(t) && !gu(v, t) && wa(t);
			}
			t = n;
		}
	}
	var v = {
		effect: _a(() => {
			var e = ++m === 1, t = H(f), r = t.length;
			let u = !1;
			A && xe(c) === "[!" != (r === 0) && (c = be(), _e(c), me(!1), u = !0);
			for (var _ = /* @__PURE__ */ new Set(), v = tn, y = ai() || !1, b = 0; b < r; b += 1) {
				A && di(j) === 8 && vi(j) === "]" && (c = j, u = !0, me(!1));
				var x = t[b], S = a(x, b), C = e ? null : l.get(S);
				C ? (C.v && vr(C.v, x), C.i && vr(C.i, b), y && v.unskip_effect(C.e)) : (C = Su(l, e ? c : yu(), x, S, b, o, n, i), e || (C.e.f |= w), y && v.unskip_new_effect(C.e), l.set(S, C)), _.add(S);
			}
			if (r === 0 && s && !d && (e ? d = ya(() => s(c)) : (d = ya(() => s(yu())), d.f |= w, y && v.unskip_new_effect(d))), y && d !== null && (r === 0 ? v.unskip_effect(d) : v.skip_effect(d)), r > _.size && function(e) {
				throw Error("https://svelte.dev/e/each_key_duplicate");
			}({
				a: "",
				b: "",
				value: ""
			}), A && r > 0 && _e(be()), !e || y) {
				if (p.set(v, _), y) {
					if (l.size !== _.size) for (let [e, t] of l) _.has(e) || v.skip_effect(t.e);
					v.oncommit(h), v.ondiscard(g);
				} else if (h(v), v !== null && v.has_skipped_branches) {
					for (let e of _) {
						var ee = l.get(e);
						ee !== void 0 && v.unskip_effect(ee.e);
					}
					r === 0 && d !== null && v.unskip_effect(d);
				}
			}
			u && me(!0), H(f);
		}),
		flags: n,
		items: l,
		pending: p,
		outrogroups: null,
		fallback: d
	};
	A && (c = j);
}
function bu(e) {
	for (; e !== null && !(e.f & 32);) e = e.next;
	return e;
}
function xu(e, t, n, i, a) {
	var o = !!(i & 8), s = t.length, c = e.items, l = bu(e.effect.first), u, d = null, f, p = [], m = [], h, g, _, v;
	if (o) for (v = 0; v < s; v += 1) h = t[v], g = a(h, v), (_ = c.get(g).e).f & 268435456 || (_.nodes?.a?.measure(), (f ??= /* @__PURE__ */ new Set()).add(_));
	for (v = 0; v < s; v += 1) {
		if (h = t[v], g = a(h, v), _ = c.get(g).e, e.outrogroups !== null) for (let t of e.outrogroups) t.pending.delete(_), t.done.delete(_);
		if (_.f & 8192 && (no(_), o && (_.nodes?.a?.unfix(), (f ??= /* @__PURE__ */ new Set()).delete(_))), _.f & 268435456) {
			if (_.f ^= w, o && _.nodes?.a?.unfix(), _ === l) Cu(_, null, n), no(_);
			else {
				var y = d ? d.next : l;
				_ === e.effect.last && (e.effect.last = _.prev), _.prev && (_.prev.next = _.next), _.next && (_.next.prev = _.prev), wu(e, d, _), wu(e, _, y), Cu(_, y, n), no(_), d = _, p = [], m = [], l = bu(d.next);
				continue;
			}
		}
		if (_ !== l) {
			if (u !== void 0 && u.has(_)) {
				if (p.length < m.length) {
					var b = m[0], x;
					d = b.prev;
					var S = p[0], C = p[p.length - 1];
					for (x = 0; x < p.length; x += 1) Cu(p[x], b, n);
					for (x = 0; x < m.length; x += 1) u.delete(m[x]);
					wu(e, S.prev, C.next), wu(e, d, S), wu(e, C, b), l = b, d = C, --v, p = [], m = [];
				} else u.delete(_), Cu(_, l, n), wu(e, _.prev, _.next), wu(e, _, d === null ? e.effect.first : d.next), wu(e, d, _), d = _;
				continue;
			}
			for (p = [], m = []; l !== null && l !== _;) (u ??= /* @__PURE__ */ new Set()).add(l), m.push(l), l = bu(l.next);
			if (l === null) continue;
		}
		_.f & 268435456 || p.push(_), d = _, l = bu(_.next);
	}
	if (e.outrogroups !== null) {
		for (let t of e.outrogroups) t.pending.size === 0 && (hu(e, r(t.done)), e.outrogroups?.delete(t));
		e.outrogroups.size === 0 && (e.outrogroups = null);
	}
	if (l !== null || u !== void 0) {
		var ee = [];
		if (u !== void 0) for (_ of u) _.f & 8192 || ee.push(_);
		for (; l !== null;) !(l.f & 268443648) && l !== e.fallback && ee.push(l), l = bu(l.next);
		var te = ee.length;
		if (te > 0) {
			var T = i & 4 && s === 0 ? n : null;
			if (o) {
				for (v = 0; v < te; v += 1) {
					var E = ee[v].nodes?.a;
					E?.measure(), E?.capture_size();
				}
				for (v = 0; v < te; v += 1) ee[v].nodes?.a?.set_position();
				for (v = 0; v < te; v += 1) ee[v].nodes?.a?.set_transform();
			}
			pu(e, ee, T);
		}
	}
	o && it(() => {
		if (f !== void 0) for (_ of f) _.nodes?.a?.apply();
	});
}
function Su(e, t, n, r, i, a, o, s) {
	var c = o & 1 ? o & 16 ? mr(n) : /* @__PURE__ */ hr(n, !1, !1) : null, l = o & 2 ? mr(i) : null;
	return {
		v: c,
		i: l,
		e: ya(() => (a(t, c ?? n, l ?? i, s), () => {
			e.delete(r);
		}))
	};
}
function Cu(e, t, n) {
	if (e.nodes) for (var r = e.nodes.start, i = e.nodes.end, a = t && !(t.f & 268435456) ? t.nodes.start : n; r !== null;) {
		var o = /* @__PURE__ */ ii(r);
		if (gi(a, r), r === i) return;
		r = o;
	}
}
function wu(e, t, n) {
	t === null ? e.effect.first = n : t.next = n, n === null ? e.effect.last = t : n.prev = t;
}
// node_modules/svelte/src/internal/client/dom/blocks/snippet.js
function Tu(e, t, ...n) {
	var r = new tu(e);
	_a(() => {
		let e = t() ?? null;
		r.ensure(e, e && ((t) => e(t, ...n)));
	}, S);
}
// node_modules/svelte/src/internal/client/dom/blocks/svelte-element.js
function Eu(e, t, n, r, i, a) {
	let o = A;
	A && ve();
	var s = null;
	A && di(j) === 1 && (s = j, ve());
	var c = A ? j : e, l = new tu(c, !1);
	_a(() => {
		let e = t() || null;
		var a = i ? i() : n || e === "svg" ? de : void 0;
		if (e === null) l.ensure(null, null);
		else return l.ensure(e, (t) => {
			if (e) {
				var n = A;
				if (s = A ? s : oi(e, a), gl(s, s), r) {
					var i = null;
					A && function(e) {
						return tl.includes(e);
					}(e) && hi(s, i = ci(""));
					var o = A ? /* @__PURE__ */ ri(s) : hi(s, ni());
					A && (o === null ? me(!1) : _e(o)), r(s, o), i && _i(i);
				}
				So.nodes.end = s, n || gi(t, s);
			}
			A && _e(t);
		}), () => {};
	}, S), la(() => {}), o && (me(!0), _e(c));
}
// node_modules/svelte/src/internal/client/dom/css.js
function ed(e, t) {
	ha(() => {
		e = So?.parent?.nodes?.start ?? e;
		var n = e.getRootNode(), r = n.host ? n : n.head ?? n.ownerDocument.head;
		if (!r.querySelector("#" + t.hash)) {
			let e = oi("style");
			e.id = t.hash, function(e, t) {
				e.textContent = t;
			}(e, t.code), hi(r, e);
		}
	});
}
// node_modules/svelte/src/internal/client/dom/elements/actions.js
function td(e, t, n) {
	ha(() => {
		var r = _c(() => t(e, n?.()) || {});
		if (n && r?.update) {
			var i = !1, a = {};
			ga(() => {
				var e = n();
				vc(e), i && Ce(a, e) && (a = e, r.update(e));
			}, ee), i = !0;
		}
		if (r?.destroy) return () => r.destroy();
	});
}
// node_modules/svelte/src/internal/client/dom/elements/attachments.js
function nd(e, t) {
	var n = void 0, r;
	va(() => {
		n !== (n = t()) && (r &&= (wa(r), null), n && (r = ya(() => {
			ha(() => n(e));
		})));
	});
}
// node_modules/svelte/src/internal/client/dom/elements/class.js
function rd(e, t, n, r, i, a) {
	var o = e[ie];
	if (A || o !== n || o === void 0) {
		var s = cu(n, r, a);
		A && s === Ci(e, "class") || (s == null ? wi(e, "class") : t ? e.className = s : li(e, "class", s)), e[ie] = n;
	} else if (a && i !== a) for (var c in a) {
		var l = !!a[c];
		(i == null || l !== !!i[c]) && ia(e, c, l);
	}
	return a;
}
// node_modules/svelte/src/internal/client/dom/elements/style.js
function id(e, t = {}, n, r) {
	for (var i in n) {
		var a = n[i];
		t[i] !== a && (n[i] == null ? ra(e, i) : na(e, i, a, r));
	}
}
function ad(e, t, n, r) {
	var i = e[ae];
	if (A || i !== t) {
		var a = du(t, r);
		A && a === Ci(e, "style") || (a == null ? wi(e, "style") : function(e, t) {
			e.style.cssText = t;
		}(e, a)), e[ae] = t;
	} else r && (Array.isArray(r) ? (id(e, n?.[0], r[0]), id(e, n?.[1], r[1], "important")) : id(e, n, r));
	return r;
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/select.js
function od(e, t) {
	t ? Ti(e, "selected") || li(e, "selected", "") : wi(e, "selected");
}
function sd(e, t) {
	var n = !("__defaultValue" in e);
	(n || e.__defaultValue !== t) && (e.__defaultValue = t, cd(e, !n || "__value" in e));
}
function cd(t, n) {
	var r = t.__defaultValue, i = t.multiple, a = i ? r ?? [] : null;
	if (!i || e(a)) {
		var o = t.selectedIndex, s = n && i ? new Set(t.selectedOptions) : null;
		for (var c of t.options) {
			var l = fd(c);
			od(c, i ? fo(a, l) : wr(l, r));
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
function ld(t, n, r = !1) {
	if (t.multiple) {
		if (n == null) return;
		if (!e(n)) return console.warn("https://svelte.dev/e/select_multiple_invalid_value"), void 0;
		for (var i of t.options) i.selected = fo(n, fd(i));
	} else {
		for (i of t.options) if (wr(fd(i), n)) {
			t.size > 1 && !i.selected ? t.selectedIndex = i.index : i.selected = !0;
			return;
		}
		r && n === void 0 || (t.selectedIndex = -1);
	}
}
function ud(e) {
	var t = new MutationObserver((t) => {
		t.every(pd) || ("__defaultValue" in e && cd(e, !1), "__value" in e && ld(e, e.__value));
	});
	t.observe(e, {
		childList: !0,
		subtree: !0,
		attributes: !0,
		attributeFilter: ["value"]
	}), la(() => {
		t.disconnect();
	});
}
function dd(t, n, r = n) {
	var i = /* @__PURE__ */ new WeakSet(), a = !0;
	uo(t, "change", (e) => {
		var n = e ? "[selected]" : ":checked", a;
		if (t.multiple) a = [].map.call(t.querySelectorAll(n), fd);
		else {
			var o = t.querySelector(n) ?? t.querySelector("option:not([disabled])");
			a = o && fd(o);
		}
		r(a), t.__value = a, tn !== null && i.add(tn);
	}), ha(() => {
		var o = n();
		if (t === document.activeElement && i.has(dn)) {
			if (t.multiple && e(o)) for (let e = 0; e < o.length; e++) o[e];
		} else {
			if (ld(t, o, a), a && o === void 0) {
				var s = t.querySelector(":checked");
				s !== null && (o = fd(s), r(o));
			}
			t.__value = o, a = !1;
		}
	});
}
function fd(e) {
	return "__value" in e ? e.__value : e.value;
}
function pd(e) {
	if (e.target.closest("selectedcontent") !== null) return !0;
	if (e.type === "childList") {
		var t = [...e.addedNodes, ...e.removedNodes];
		return t.length > 0 && t.every((e) => e.nodeName === "SELECTEDCONTENT");
	}
	return !1;
}
// node_modules/svelte/src/internal/client/dom/elements/attributes.js
var md = Symbol("class"), hd = Symbol("style"), gd = Symbol("is custom element"), _d = Symbol("is html"), vd = ce ? "link" : "LINK", yd = ce ? "input" : "INPUT", bd = ce ? "option" : "OPTION", xd = ce ? "select" : "SELECT";
function Sd(e) {
	if (A) {
		var t = !1, n = () => {
			if (!t) {
				if (t = !0, Ti(e, "value")) {
					var n = e.value;
					Y(e, "value", null), e.value = n;
				}
				if (Ti(e, "checked")) {
					var r = e.checked;
					Y(e, "checked", null), e.checked = r;
				}
			}
		};
		e[se] = n, it(n), co();
	}
}
function Cd(e, t) {
	var n = typeof t == "string" || !!t, r = Ed(e);
	if (r.multiple !== n) {
		var i = !A && r.multiple === void 0;
		if (r.multiple = n, e.multiple !== n) {
			var a = i && !n ? e.selectedOptions : null, o = a && a.length > 1 ? a[a.length - 1] : null;
			e.multiple = n, o && !o.selected && (o.defaultSelected = !1, o.defaultSelected = !0);
		}
	}
}
function Y(e, t, n, r) {
	var i = Ed(e);
	if (!(A && (i[t] = Ci(e, t), t === "src" || t === "srcset" || t === "href" && fi(e) === vd))) {
		var a = i[t];
		a !== (i[t] = n) && (n == null ? wi(e, t) : typeof n != "string" && tf(e).has(t) ? e[t] = n : (!A || typeof n != "number" && typeof n != "boolean" || a !== String(n)) && li(e, t, n));
	}
}
function wd(e, t, n, r, i = !1, a = !1) {
	A && i && fi(e) === yd && ("defaultValue" in n || "defaultChecked" in n || Sd(e));
	var o = Ed(e), s = o[gd], c = !o[_d];
	let l = A && s;
	l && me(!1);
	var u = t || {}, d = fi(e) === bd, f = fi(e) === xd;
	try {
		for (var p in t) !(p in n) && p[0] + p[1] !== "$$" && (n[p] = null);
		n.class ? n.class = iu(n.class) : (r || n[md]) && (n.class = null), n[hd] && (n.style ??= null);
		var m = tf(e);
		if (gt == null && fi(e) === yd && "type" in n && ("value" in n || "__value" in n)) {
			var h = n.type;
			(h !== u.type || h === void 0 && e.hasAttribute("type")) && (u.type = h, Y(e, "type", h, a));
		}
		var g;
		for (let i in n) {
			let l = n[i];
			if (d && i === "value" && l == null) e.value = e.__value = "", u[i] = l;
			else if (f && gt == null && i.toLowerCase() === "multiple") g = l;
			else if (i === "class") rd(e, gt == null && e.namespaceURI === "http://www.w3.org/1999/xhtml", l, r, t?.[md], n[md]), u[i] = l, u[md] = n[md];
			else if (i === "style") ad(e, l, t?.[hd], n[hd]), u[i] = l, u[hd] = n[hd];
			else {
				var _ = u[i];
				if (l !== _ || l === void 0 && Ti(e, i)) {
					u[i] = l;
					var v = i[0] + i[1];
					if (v !== "$$" && !(v !== "on" && i.length > 2 && v.toLowerCase() === "on")) {
						if (v === "on") {
							let t = {}, n = "$$" + i, r = i.slice(2);
							var y = gt == null && Sc(r);
							if (bc(r) && (r = r.slice(0, -7), t.capture = !0), !y && _) {
								if (l != null) continue;
								ta(e, r, u[n], t), u[n] = null;
							}
							y ? (U(r, e, l), cl([r])) : l != null && (u[n] = ol(r, e, function(...e) {
								u[i].apply(this, e);
							}, t));
						} else if (i === "style") Y(e, i, l);
						else if (i === "autofocus") gt == null ? oo(e, !!l) : l ? li(e, i, l) : wi(e, i);
						else if (!s && (i === "__value" || i === "value" && l != null)) e.__value = l, (_ == null || gt != null || typeof l != "string" || e.value !== l) && yi(e, l);
						else if (i === "selected" && d) od(e, l);
						else {
							var b = i;
							c || (b = Tc(b));
							var x = b === "defaultValue" || b === "defaultChecked";
							if (f && b === "defaultValue") continue;
							if (l == null && !s && !x) {
								if (o[i] = null, (b === "value" || b === "checked") && gt == null) {
									let n = e, r = t === void 0;
									if (b === "value") {
										let e = n.defaultValue;
										wi(n, b), xi(n, e), yi(n, n.__value = r ? e : null);
									} else {
										let e = n.defaultChecked;
										wi(n, b), Si(n, e), bi(n, r ? e : !1);
									}
								} else wi(e, i), b === "value" && (e.__value = null);
							} else x && gt != null ? (b === "defaultValue" ? xi(e, l) : Si(e, l), b in o && (o[b] = ue)) : x || (s || typeof l != "string") && m.has(b) ? (e[b] = l, b in o && (o[b] = ue)) : (gt != null || typeof l != "function") && Y(e, b, l, a);
						}
					}
				}
			}
		}
		f && gt == null && Cd(e, g);
	} finally {
		l && me(!0);
	}
	return u;
}
function Td(e, t, n = [], r = [], i = [], a, o = !1, s = !1) {
	_t(i, n, r, (n) => {
		var r = void 0, i = {}, c = fi(e) === xd, l = !1;
		if (va(() => {
			var u = t(...n.map(H)), d = wd(e, r, u, a, o, s);
			if (l && c) {
				var f = e;
				"defaultValue" in u && sd(f, u.defaultValue), "value" in u && ld(f, u.value);
			}
			for (let e of Object.getOwnPropertySymbols(i)) u[e] || wa(i[e]);
			for (let t of Object.getOwnPropertySymbols(u)) {
				var p = u[t];
				t.description !== "@attach" || r && p === r[t] || (i[t] && wa(i[t]), i[t] = ya(() => nd(e, () => p))), d[t] = p;
			}
			r = d;
		}), c) {
			var u = e;
			ha(() => {
				var e = r;
				"defaultValue" in e && sd(u, e.defaultValue), ld(u, e.value, !0), ud(u);
			});
		}
		l = !0;
	});
}
function Ed(e) {
	return e[re] ??= {
		[gd]: fi(e).includes("-"),
		[_d]: gt == null && e.namespaceURI === "http://www.w3.org/1999/xhtml"
	};
}
var ef = /* @__PURE__ */ new Map();
function tf(e) {
	var t = Ci(e, "is"), n = t || fi(e), r = ef.get(n);
	if (r) return r;
	r = /* @__PURE__ */ new Set(), customElements && (t || n.includes("-")) && !customElements.get(t || n.toLowerCase()) || ef.set(n, r);
	for (var i, a = e, s = Element.prototype; s !== a;) {
		for (var c in i = o(a)) i[c].set && c !== "innerHTML" && c !== "textContent" && c !== "innerText" && r.add(c);
		a = l(a);
	}
	return r;
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/input.js
function nf(e, t, n = t) {
	var r = /* @__PURE__ */ new WeakSet();
	uo(e, "input", async (i) => {
		var a = i ? e.defaultValue : e.value;
		if (a = rf(e) ? af(a) : a, n(a), tn !== null && r.add(tn), await fc(), a !== (a = t())) {
			var o = e.selectionStart, s = e.selectionEnd, c = e.value.length;
			if (e.value = a ?? "", s !== null) {
				var l = e.value.length;
				o === s && s === c && l > c ? (e.selectionStart = l, e.selectionEnd = l) : (e.selectionStart = o, e.selectionEnd = Math.min(s, l));
			}
		}
	}), (A && e.defaultValue !== e.value || _c(t) == null && e.value) && (n(rf(e) ? af(e.value) : e.value), tn !== null && r.add(tn)), ga(() => {
		var n = t();
		e === document.activeElement && r.has(dn) || rf(e) && n === af(e.value) || (e.type !== "date" || n || e.value) && n !== e.value && (e.value = n ?? "");
	});
}
function rf(e) {
	var t = e.type;
	return t === "number" || t === "range";
}
function af(e) {
	return e === "" ? null : +e;
}
var of = /* @__PURE__ */ new class e {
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
function sf(e, t, n) {
	var r = of.observe(e, () => n(e[t]));
	ha(() => (_c(() => n(e[t])), r));
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/this.js
function cf(e, t) {
	return e === t || e?.[ne] === t;
}
function lf(e = mt(), t, n, r) {
	var i = ut.r, a = So;
	return ha(() => {
		var o, s;
		return ga(() => {
			o = s, s = r?.() || [], _c(() => {
				cf(n(...s), e) || (t(e, ...s), o && cf(n(...o), e) && t(null, ...o));
			});
		}), () => {
			let r = a;
			for (; r !== i && r.parent !== null && r.parent.f & 33554432;) r = r.parent;
			let o = () => {
				s && cf(n(...s), e) && t(null, ...s);
			}, c = r.teardown;
			r.teardown = () => {
				o(), c?.();
			};
		};
	}), e;
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/universal.js
function uf(e, t, n, r, i) {
	var a = () => {
		r(n[e]);
	};
	n.addEventListener(t, a), i ? ga(() => {
		n[e] = i();
	}) : a(), (n === document.body || n === window || n === document) && la(() => {
		n.removeEventListener(t, a);
	});
}
// node_modules/svelte/src/store/utils.js
function df(e, t, n) {
	if (e == null) return t(void 0), n && n(void 0), f;
	let r = _c(() => e.subscribe(t, n));
	return r.unsubscribe ? () => r.unsubscribe() : r;
}
// node_modules/svelte/src/store/shared/index.js
var ff = [];
function pf(e, t = f) {
	let n = null, r = /* @__PURE__ */ new Set();
	function i(t) {
		if (Ce(e, t) && (e = t, n)) {
			let t = !ff.length;
			for (let t of r) t[1](), ff.push(t, e);
			if (t) {
				for (let e = 0; e < ff.length; e += 2) ff[e][0](ff[e + 1]);
				ff.length = 0;
			}
		}
	}
	function a(t) {
		i(t(e));
	}
	return {
		set: i,
		update: a,
		subscribe: function(o, s = f) {
			let c = [o, s];
			return r.add(c), r.size === 1 && (n = t(i, a) || f), o(e), () => {
				if (r.delete(c), r.size === 0 && n) {
					let e = n;
					n = null, e();
				}
			};
		}
	};
}
function mf(e) {
	return { subscribe: e.subscribe.bind(e) };
}
// node_modules/svelte/src/internal/client/reactivity/store.js
var hf = !1, gf = Symbol("unmounted");
function _f(e, t, n) {
	let r = n[t] ??= {
		store: null,
		source: /* @__PURE__ */ hr(void 0),
		unsubscribe: f
	};
	if (r.store !== e && !(gf in n)) {
		if (r.unsubscribe(), r.store = e ?? null, e == null) r.source.v = void 0, r.unsubscribe = f;
		else {
			var i = !0;
			r.unsubscribe = df(e, (e) => {
				i ? r.source.v = e : I(r.source, e);
			}), i = !1;
		}
	}
	return e && gf in n ? function(e) {
		let t;
		return df(e, (e) => t = e)(), t;
	}(e) : H(r.source);
}
function vf() {
	let e = {};
	return [e, function() {
		la(() => {
			for (var t in e) e[t].unsubscribe();
			i(e, gf, {
				enumerable: !1,
				value: !0
			});
		});
	}];
}
function yf(e) {
	var t = hf;
	try {
		return hf = !1, [e(), hf];
	} finally {
		hf = t;
	}
}
// node_modules/svelte/src/internal/client/reactivity/props.js
function X(e, t, n, r) {
	var i = !!(n & 8), o = !!(n & 16), s = r, c = !0, l = void 0, u = () => o ? (l ??= /* @__PURE__ */ yt(r), H(l)) : (c && (c = !1, s = o ? _c(r) : r), s);
	let d;
	if (i) {
		var f = ne in e || k in e;
		d = a(e, t)?.set ?? (f && t in e ? (n) => e[t] = n : void 0);
	}
	var p, m = !1;
	i ? [p, m] = yf(() => e[t]) : p = e[t], p === void 0 && r !== void 0 && (p = u(), d && (function(e) {
		throw Error("https://svelte.dev/e/props_invalid_value");
	}({ key: t }), d(p)));
	var h = () => {
		var n = e[t];
		return n === void 0 ? u() : (c = !0, n);
	};
	if (!(n & 4)) return h;
	if (d) {
		var g = e.$$legacy;
		return (function(e, t) {
			return arguments.length > 0 ? ((!t || g || m) && d(t ? h() : e), e) : h();
		});
	}
	var _ = (n & 1 ? yt : bt)(h);
	i && H(_);
	var v = So;
	return (function(e, t) {
		if (arguments.length > 0) {
			let n = t ? H(_) : i ? Sr(e) : e;
			return I(_, n), s !== void 0 && (s = n), e;
		}
		return v.f & 16384 ? _.v : H(_);
	});
}
// node_modules/svelte/src/index-client.js
function bf(e) {
	ut === null && Te({ name: "onMount" }), ua(() => {
		let t = _c(e);
		if (typeof t == "function") return t;
	});
}
function xf(e) {
	ut === null && Te({ name: "onDestroy" }), bf(() => () => _c(e));
}
// node_modules/svelte/src/internal/disclose-version.js
(function() {
	if (Tr === void 0) {
		Tr = window;
		var e = Element.prototype, t = Node.prototype, n = Text.prototype;
		Er = a(t, "firstChild").get, ei = a(t, "nextSibling").get, u(e) && (e[ie] = void 0, e[re] = null, e[ae] = void 0, e.__e = void 0), u(n) && (n[oe] = void 0);
	}
})(), typeof window < "u" && ((globalThis.__svelte ??= {}).v ??= /* @__PURE__ */ new Set()).add("5");
// src/lib/thread-mentions.ts
var Sf = Symbol("thread mentions");
function Cf() {
	return function(e) {
		return N(ut, "getContext").get(e);
	}(Sf) ?? { labels: function(e, t) {
		return { subscribe: pf(e, t).subscribe };
	}({}) };
}
function wf(e, t) {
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
function Tf(e, t) {
	return wf(e, t).map((e) => e.text).join("");
}
function* Ef(e) {
	for (let t of e.contextItems) yield t.label, t.preview && (yield t.preview.text, t.preview.expandedText !== void 0 && (yield t.preview.expandedText));
	for (let t of e.turns ?? []) t.prompt !== null && (yield t.prompt);
}
function ep(e) {
	let t = /* @__PURE__ */ new Set();
	for (let n of e) for (let e of n.matchAll(/@thread:(thr_[a-zA-Z0-9_-]+)(?![a-zA-Z0-9_\-…])/g)) t.add(e[1]);
	return [...t];
}
// src/lib/dom-root.ts
function tp(e) {
	let t = e?.getRootNode();
	return t instanceof Document || t instanceof ShadowRoot ? t : e?.ownerDocument ?? document;
}
// src/lib/state/inspector-sections.ts
function np() {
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
function rp(e, t) {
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
var ip = "highwater.presentation.v1";
function ap() {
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
var op = () => typeof window > "u" ? null : window.localStorage, sp = (e) => typeof e == "object" && !!e && !Array.isArray(e);
function cp(e, t = ap()) {
	let n = {
		version: 1,
		river: { ...t.river },
		economics: { ...t.economics }
	};
	if (!e || e.length > 4096) return n;
	try {
		let t = JSON.parse(e);
		if (!sp(t) || t.version !== 1) return n;
		sp(t.river) && ((t.river.verticalScale === "session" || t.river.verticalScale === "visible") && (n.river.verticalScale = t.river.verticalScale), t.river.display === "items" || t.river.display === "itemTypes") && (n.river.display = t.river.display), sp(t.economics) && (typeof t.economics.expanded == "boolean" && (n.economics.expanded = t.economics.expanded), (t.economics.lastMode === "cache" || t.economics.lastMode === "cost") && (n.economics.lastMode = t.economics.lastMode), t.economics.cacheView === "tokens" || t.economics.cacheView === "share") && (n.economics.cacheView = t.economics.cacheView);
	} catch {}
	return n;
}
function lp(e = op, t = ip, n = ap()) {
	try {
		return cp(e()?.getItem(t) ?? null, n);
	} catch {
		return cp(null, n);
	}
}
function up(e, t = op, n = ip) {
	try {
		t()?.setItem(n, JSON.stringify(cp(JSON.stringify(e))));
	} catch {}
}
// src/lib/state/interaction.ts
var dp = {
	hoveredCallIndex: null,
	pinnedCallIndex: null,
	hoveredItemId: null,
	selectedItemId: null
};
function fp() {
	return { ...dp };
}
function pp(e, t, n) {
	if (e === null) return null;
	let r = t.callByIndex.get(e);
	if (!r || t.analysis.modelCalls.filter((e) => e.sourceRecordId === r.sourceRecordId).length !== 1) return null;
	let i = n.analysis.modelCalls.filter((e) => e.sourceRecordId === r.sourceRecordId);
	return i.length === 1 ? i[0].index : null;
}
function mp(e, t, n) {
	return {
		...e,
		pinnedCallIndex: pp(e.pinnedCallIndex, t, n),
		hoveredCallIndex: pp(e.hoveredCallIndex, t, n),
		hoveredItemId: e.hoveredItemId !== null && n.itemById.has(e.hoveredItemId) ? e.hoveredItemId : null,
		selectedItemId: e.selectedItemId !== null && n.itemById.has(e.selectedItemId) ? e.selectedItemId : null
	};
}
// src/lib/context-river/viewport.ts
function hp(e, t, n, r) {
	if (!n.ready || e.length === 0) return null;
	if (t === null && n.isFitAll) return r === 1 ? e[0] : null;
	let i = t ?? n.centerCallIndex, a = i == null ? -1 : e.indexOf(i);
	return a < 0 ? null : e[a + r] ?? null;
}
function gp(e, t, n, r) {
	if (!n.ready || !e.length) return null;
	if (t === null && n.isFitAll) return r === 1 ? e[0].firstCall : null;
	let i = t ?? n.centerCallIndex;
	return i == null ? null : r === 1 ? e.find((e) => e.firstCall > i)?.firstCall ?? null : [...e].reverse().find((e) => e.firstCall < i)?.firstCall ?? null;
}
function _p(e, t, n) {
	return Math.min(Math.max(0, Number.isFinite(e) ? e : 0), Math.max(0, (Number.isFinite(t) ? Math.max(0, t) : 0) - (Number.isFinite(n) ? Math.max(0, n) : 0)));
}
function vp(e, t, n, r = 0) {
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
function yp(e, t, n = 0) {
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
function bp(e, t, n, r, i = 0) {
	let a = (e.sourceRecordId ? t.find((t) => t.sourceRecordId === e.sourceRecordId) : void 0) ?? t.find((t) => t.callIndex === e.callIndex);
	if (!a || !Number.isFinite(n)) return null;
	let o = e.nextSourceRecordId ? t.find((t) => t.sourceRecordId === e.nextSourceRecordId) : e.nextCallIndex === void 0 ? void 0 : t.find((t) => t.callIndex === e.nextCallIndex), s = Number.isFinite(e.fractionToNext) ? Math.min(1, Math.max(0, e.fractionToNext)) : 0;
	return _p(i + (o && Number.isFinite(o.x) ? a.x + (o.x - a.x) * s : a.x) - e.offsetFromViewportLeft, r, n);
}
function xp(e, t) {
	if (t.length === 0 || e.trim() === "") return null;
	let n = Number(e);
	if (!Number.isFinite(n) || !Number.isInteger(n)) return null;
	let r = [...t].filter(Number.isFinite).sort((e, t) => e - t);
	if (r.length === 0) return null;
	let i = Math.min(Math.max(n, r[0]), r[r.length - 1]);
	return r.reduce((e, t) => Math.abs(t - i) < Math.abs(e - i) ? t : e);
}
// src/lib/state/view-link.ts
function Sp(e, t) {
	if (!e.ready || e.isFitAll || t.length === 0) return null;
	if (e.firstVisibleCallIndex !== null && e.lastVisibleCallIndex !== null) return [e.firstVisibleCallIndex, e.lastVisibleCallIndex];
	let n = t.indexOf(e.centerCallIndex ?? -1);
	return n < 0 ? null : [t[Math.max(0, n - 1)], t[Math.min(t.length - 1, n + 1)]];
}
// src/lib/token-estimate.ts
var Cp = {
	"ctok-claude-v3": "Claude 3 to Opus 4.6",
	"ctok-claude-v4.7": "Claude Opus 4.7",
	"ctok-claude-v4.8": "Claude Opus 4.8, Sonnet 5 and Fable 5",
	"ctok-claude-v5": "Claude Opus 5 and later, Sonnet 5.5, Haiku 5.5 and Fable 5.1 and later"
};
function wp(e) {
	if (e?.tokenizerFamily === "gemma4-gemini") return e.rule === "gemini-4-gemma4-vocabulary" ? "Gemma 4 vocabulary; Gemini 4 counts differ slightly, especially for code and whitespace" : "Gemma 4 vocabulary, which matches Gemini 3 counts closely";
	let t = e ? Cp[e.tokenizerFamily] : void 0;
	return !e || !t ? null : e.rule === "assumed-latest-claude-ctok" ? `Reconstructed tokenizer (ctok) for the newest measured generation, ${t}; this model has not been measured` : `Reconstructed tokenizer (ctok) for ${t}`;
}
var Tp = {
	modelTokenizer: "Model tokenizer",
	apiSerializationEstimate: "Estimated API serialization",
	characterHeuristic: "Character heuristic",
	reportedUsage: "From reported usage"
};
function Ep(e, t = "Unavailable estimate method") {
	return e && Tp[e] || t;
}
// src/lib/components/InfoPopover.svelte
var em = /* @__PURE__ */ W("<span class=\"info svelte-jsd3h9\" role=\"presentation\"><button type=\"button\" class=\"info-trigger svelte-jsd3h9\">i</button> <div role=\"note\"><!></div></span>"), tm = {
	hash: "svelte-jsd3h9",
	code: ".info.svelte-jsd3h9 {display:inline-flex;vertical-align:middle;}.info-trigger.svelte-jsd3h9 {display:inline-grid;place-items:center;width:16px;height:16px;margin-left:5px;padding:0;border:1px solid var(--control-border);border-radius:50%;color:var(--secondary);background:transparent;font:italic 600 10px/1 Georgia,\n      serif;cursor:pointer;}.info-trigger.svelte-jsd3h9:hover,\n  .info-trigger[aria-expanded='true'].svelte-jsd3h9 {color:var(--text);background:var(--surface-raised);}.info-popover.svelte-jsd3h9 {position:fixed;z-index:20;left:0;top:0;box-sizing:border-box;width:min(320px, calc(100vw - 24px));padding:10px 12px;border:1px solid var(--control-border);border-radius:var(--radius);background:var(--surface);color:var(--text);box-shadow:0 10px 28px var(--shadow-strong);font-size:var(--text-sm);font-weight:normal;text-align:left;white-space:normal;}.info-popover[hidden].svelte-jsd3h9 {display:none;}.info-popover.placing.svelte-jsd3h9 {visibility:hidden;}"
};
function nm(e, t) {
	ft(t, !0), ed(e, tm);
	let n = /* @__PURE__ */ F(null), r = /* @__PURE__ */ F(null), i = /* @__PURE__ */ F(""), a = /* @__PURE__ */ F(!1), o = /* @__PURE__ */ F(!1);
	function s() {
		if (!H(a) || !H(n) || !H(r)) return;
		let e = H(r).offsetWidth, t = H(r).offsetHeight, s = H(n).getBoundingClientRect(), c = Math.max(12, Math.min(s.left - 8, window.innerWidth - e - 12)), l = s.bottom + 6, u = l + t <= window.innerHeight - 12 ? l : Math.max(12, s.top - t - 6);
		I(i, `left:${Math.round(c)}px;top:${Math.round(u)}px`), I(o, !0);
	}
	async function c() {
		I(o, !1), I(a, !0), await fc(), s();
	}
	function l(e) {
		H(a) && (I(a, !1), I(o, !1), e && H(n)?.focus());
	}
	var u = em();
	sl("resize", Tr, s), sl("scroll", Tr, s), sl("pointerdown", Tr, function(e) {
		let t = e.target;
		t instanceof Node && (H(n)?.contains(t) || H(r)?.contains(t) || l(!1));
	});
	var d = L(u);
	lf(d, (e) => I(n, e), () => H(n));
	var p = B(d, 2);
	let m;
	Tu(L(p), () => t.children ?? f), M(p), lf(p, (e) => I(r, e), () => H(r)), M(u), V(() => {
		Y(d, "aria-label", t.label), Y(d, "aria-expanded", H(a)), Y(d, "aria-controls", t.id), Y(p, "id", t.id), m = rd(p, 1, "info-popover svelte-jsd3h9", null, m, { placing: !H(o) }), Y(p, "hidden", !H(a)), ad(p, H(i));
	}), U("keydown", u, function(e) {
		e.key === "Escape" && H(a) && (e.preventDefault(), e.stopPropagation(), l(!0));
	}), U("click", d, () => H(a) ? l(!0) : c()), G(e, u), pt();
}
cl(["keydown", "click"]);
var rm = {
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
}, im = Object.values(rm), am = im.map((e) => e.id), om = "highwater.theme.v1";
function sm(e, t) {
	if (!e || e.length > 256) return "system";
	try {
		let n = JSON.parse(e);
		return typeof n == "string" && (n === "system" || t.includes(n)) ? n : "system";
	} catch {
		return "system";
	}
}
// src/lib/context-river/colors.ts
function cm(e, t) {
	return t.itemTypes[e] ?? t.itemTypes.other;
}
function lm(e, t, n) {
	return n.items[e.itemColorSlotById.get(t) ?? 0] ?? n.items[0];
}
function um(e) {
	return vm("#11171c", e) >= vm("#ffffff", e) ? "#11171c" : "#ffffff";
}
function dm(e) {
	let t = 0x811c9dc5;
	for (let n of e) t = Math.imul(t ^ (n.codePointAt(0) ?? 0), 16777619);
	return (t >>> 0) % 10;
}
function fm(e) {
	let [t, n, r] = gm(e), i = Math.cbrt(.41222147 * t + .53633254 * n + .05144599 * r), a = Math.cbrt(.2119035 * t + .68069955 * n + .10739696 * r), o = Math.cbrt(.08830246 * t + .28171884 * n + .6299787 * r);
	return [
		.21045426 * i + .79361779 * a - .00407205 * o,
		1.9779985 * i - 2.42859221 * a + .45059371 * o,
		.02590404 * i + .78277177 * a - .80867577 * o
	];
}
var pm = .14, mm = im[0].items.map(() => Array(10).fill(pm));
for (let e of im) {
	let t = e.items.map(fm);
	for (let [e, n] of t.entries()) {
		for (let r = 0; r < e; r++) {
			let i = Math.hypot(...n.map((e, n) => e - t[r][n]));
			mm[e][r] = mm[r][e] = Math.min(mm[e][r], i);
		}
		mm[e][e] = 0;
	}
}
function hm(e, t, n, r) {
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
		let i = dm(e), a = i, o = 1e400, l = -1;
		for (let e = 0; e < 10; e += 1) {
			let t = (i + e) % 10, r = n.get(t) ?? 0;
			if (r > o) continue;
			let s = pm;
			for (let e of n.keys()) s = Math.min(s, mm[t][e]);
			if ((r < o || s > l) && (a = t, o = r, l = s), r === 0 && s === pm) break;
		}
		c.set(e, a);
	}
	return c;
}
function gm(e) {
	return [
		1,
		3,
		5
	].map((t) => {
		let n = Number.parseInt(e.slice(t, t + 2), 16) / 255;
		return n <= .03928 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4;
	});
}
function _m(e) {
	let t = gm(e);
	return .2126 * t[0] + .7152 * t[1] + .0722 * t[2];
}
function vm(e, t) {
	let n = Math.max(_m(e), _m(t)), r = Math.min(_m(e), _m(t));
	return (n + .05) / (r + .05);
}
var ym = function() {
	let e = pf("system"), t = pf(rm.dark), n = "system", r = null, i = null;
	function a() {
		let a = function(e, t) {
			return rm[e === "system" ? t ? "dark" : "light" : e];
		}(n, r?.matches ?? !0);
		e.set(n), t.set(a), i && (i.dataset.theme = a.id);
	}
	return {
		preference: mf(e),
		palette: mf(t),
		setPreference: function(e) {
			n = sm(JSON.stringify(e), am), a();
			try {
				window.localStorage.setItem(om, JSON.stringify(n));
			} catch {}
		},
		setPalette: function(e) {
			t.set(rm[e]);
		},
		start: function() {
			i = document.documentElement;
			let o = i.getAttribute("data-theme"), s = null;
			try {
				s = window.localStorage.getItem(om);
			} catch {}
			n = sm(s, am);
			try {
				r = window.matchMedia("(prefers-color-scheme: dark)");
			} catch {
				r = null;
			}
			let c = () => {
				n === "system" && a();
			};
			return r?.addEventListener("change", c), a(), () => {
				r?.removeEventListener("change", c), o === null ? i?.removeAttribute("data-theme") : i?.setAttribute("data-theme", o), i = null, r = null, n = "system", e.set(n), t.set(rm.dark);
			};
		}
	};
}(), bm = ym.palette;
// src/lib/context-river/format.ts
function xm(e) {
	let t = e?.stopReason;
	return t === "cache-warm" ? " · Cache warming" : t?.startsWith("usage:") ? ` · ${t.slice(6)}` : "";
}
var Sm = new Intl.NumberFormat(void 0, {
	notation: "compact",
	maximumFractionDigits: 1
}), Cm = new Intl.NumberFormat(), wm = new Intl.NumberFormat(void 0, {
	style: "currency",
	currency: "USD",
	currencyDisplay: "narrowSymbol",
	minimumFractionDigits: 2,
	maximumFractionDigits: 4
}), Tm = new Intl.NumberFormat(void 0, {
	style: "currency",
	currency: "USD",
	currencyDisplay: "narrowSymbol",
	minimumFractionDigits: 2,
	maximumFractionDigits: 2
});
function Z(e) {
	return e == null ? "Unknown" : Sm.format(e);
}
function Em(e) {
	return e.map(({ startCall: e, endCall: t }) => e === t ? `call ${e}` : `calls ${e}–${t}`).join(", ");
}
function Q(e) {
	return Cm.format(e);
}
var eh = new Intl.NumberFormat(void 0, {
	style: "currency",
	currency: "USD",
	currencyDisplay: "narrowSymbol",
	maximumSignificantDigits: 2
});
function th(e) {
	return e == null ? "Unknown" : e > 0 && e < 1e-4 ? `<${wm.format(1e-4)}` : wm.format(e);
}
function nh(e) {
	return e == null ? "Unknown" : e > 0 && e < .01 ? `<${Tm.format(.01)}` : Tm.format(e);
}
function rh(e) {
	return e == null ? "Unknown" : `${(e * 100).toFixed(+(e < .1))}%`;
}
function ih(e, t) {
	let n = t === "calculatedTokens" ? "calculated tokens" : t === "estimatedTokens" ? "estimated tokens" : t === "serializedBytes" ? "serialized bytes" : t === "unavailable" ? "unknown weight" : t;
	return `${Sm.format(e)} ${n}`;
}
function ah(e) {
	return e === null ? "Unknown" : `${Sm.format(e)} token-turns`;
}
function oh(e, t) {
	return `${Cm.format(e)} / ${Cm.format(t)}`;
}
// src/lib/components/CopyButton.svelte
var sh = /* @__PURE__ */ W("<span class=\"copy-control svelte-1kw4msz\"><button type=\"button\" class=\"svelte-1kw4msz\">Copy</button> <span class=\"copy-status svelte-1kw4msz\" role=\"status\"> </span></span>"), ch = {
	hash: "svelte-1kw4msz",
	code: ".copy-control.svelte-1kw4msz {display:inline-flex;flex-wrap:wrap;align-items:center;gap:5px 8px;min-width:0;}button.svelte-1kw4msz {background:var(--surface);border:1px solid var(--separator);border-radius:var(--control-radius);color:var(--text);cursor:pointer;padding:3px 7px;font:inherit;font-size:var(--text-xs);}.copy-status.svelte-1kw4msz {color:var(--secondary);font-size:var(--text-xs);}"
};
function lh(e, t) {
	ft(t, !0), ed(e, ch);
	let n = /* @__PURE__ */ F("");
	var r = sh(), i = L(r), a = z(B(i, 2), !0);
	M(r), V(() => {
		Y(i, "aria-label", `Copy ${t.label}`), K(a, H(n));
	}), U("click", i, async function() {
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
	}), G(e, r), pt();
}
cl(["click"]);
// node_modules/d3-hierarchy/dist/d3-hierarchy.mjs
function uh(e) {
	var t = 0, n = e.children, r = n && n.length;
	if (!r) t = 1;
	else for (; --r >= 0;) t += n[r].value;
	e.value = t;
}
function dh(e, t) {
	if (e === t) return e;
	var n = e.ancestors(), r = t.ancestors(), i = null;
	for (e = n.pop(), t = r.pop(); e === t;) i = e, e = n.pop(), t = r.pop();
	return i;
}
function fh(e, t) {
	e instanceof Map ? (e = [void 0, e], t === void 0 && (t = mh)) : t === void 0 && (t = ph);
	for (var n = new _h(e), r, i = [n], a, o, s, c; r = i.pop();) if ((o = t(r.data)) && (c = (o = Array.from(o)).length)) for (r.children = o, s = c - 1; s >= 0; --s) i.push(a = o[s] = new _h(o[s])), a.parent = r, a.depth = r.depth + 1;
	return n.eachBefore(gh);
}
function ph(e) {
	return e.children;
}
function mh(e) {
	return Array.isArray(e) ? e[1] : null;
}
function hh(e) {
	e.data.value !== void 0 && (e.value = e.data.value), e.data = e.data.data;
}
function gh(e) {
	var t = 0;
	do
		e.height = t;
	while ((e = e.parent) && e.height < ++t);
}
function _h(e) {
	this.data = e, this.depth = this.height = 0, this.parent = null;
}
_h.prototype = fh.prototype = {
	constructor: _h,
	count: function() {
		return this.eachAfter(uh);
	},
	each: function(e, t) {
		let n = -1;
		for (let r of this) e.call(t, r, ++n, this);
		return this;
	},
	eachAfter: function(e, t) {
		for (var n = this, r = [n], i = [], a, o, s, c = -1; n = r.pop();) if (i.push(n), a = n.children) for (o = 0, s = a.length; o < s; ++o) r.push(a[o]);
		for (; n = i.pop();) e.call(t, n, ++c, this);
		return this;
	},
	eachBefore: function(e, t) {
		for (var n = this, r = [n], i, a, o = -1; n = r.pop();) if (e.call(t, n, ++o, this), i = n.children) for (a = i.length - 1; a >= 0; --a) r.push(i[a]);
		return this;
	},
	find: function(e, t) {
		let n = -1;
		for (let r of this) if (e.call(t, r, ++n, this)) return r;
	},
	sum: function(e) {
		return this.eachAfter(function(t) {
			for (var n = +e(t.data) || 0, r = t.children, i = r && r.length; --i >= 0;) n += r[i].value;
			t.value = n;
		});
	},
	sort: function(e) {
		return this.eachBefore(function(t) {
			t.children && t.children.sort(e);
		});
	},
	path: function(e) {
		for (var t = this, n = dh(t, e), r = [t]; t !== n;) t = t.parent, r.push(t);
		for (var i = r.length; e !== n;) r.splice(i, 0, e), e = e.parent;
		return r;
	},
	ancestors: function() {
		for (var e = this, t = [e]; e = e.parent;) t.push(e);
		return t;
	},
	descendants: function() {
		return Array.from(this);
	},
	leaves: function() {
		var e = [];
		return this.eachBefore(function(t) {
			t.children || e.push(t);
		}), e;
	},
	links: function() {
		var e = this, t = [];
		return e.each(function(n) {
			n !== e && t.push({
				source: n.parent,
				target: n
			});
		}), t;
	},
	copy: function() {
		return fh(this).eachBefore(hh);
	},
	[Symbol.iterator]: function* () {
		var e = this, t, n = [e], r, i, a;
		do
			for (t = n.reverse(), n = []; e = t.pop();) if (yield e, r = e.children) for (i = 0, a = r.length; i < a; ++i) n.push(r[i]);
		while (n.length);
	}
};
function vh() {
	return 0;
}
function yh(e) {
	return function() {
		return e;
	};
}
function bh(e) {
	e.x0 = Math.round(e.x0), e.y0 = Math.round(e.y0), e.x1 = Math.round(e.x1), e.y1 = Math.round(e.y1);
}
function xh(e, t, n, r, i) {
	for (var a = e.children, o, s = -1, c = a.length, l = e.value && (r - t) / e.value; ++s < c;) o = a[s], o.y0 = n, o.y1 = i, o.x0 = t, o.x1 = t += o.value * l;
}
Object.create(_h.prototype);
function Sh(e, t, n, r, i) {
	for (var a = e.children, o, s = -1, c = a.length, l = e.value && (i - n) / e.value; ++s < c;) o = a[s], o.x0 = t, o.x1 = r, o.y0 = n, o.y1 = n += o.value * l;
}
var Ch = (1 + Math.sqrt(5)) / 2;
function wh(e, t, n, r, i, a) {
	for (var o = [], s = t.children, c, l, u = 0, d = 0, f = s.length, p, m, h = t.value, g, _, v, y, b, x, S; u < f;) {
		p = i - n, m = a - r;
		do
			g = s[d++].value;
		while (!g && d < f);
		for (_ = v = g, x = Math.max(m / p, p / m) / (h * e), S = g * g * x, b = Math.max(v / S, S / _); d < f; ++d) {
			if (g += l = s[d].value, l < _ && (_ = l), l > v && (v = l), S = g * g * x, (y = Math.max(v / S, S / _)) > b) {
				g -= l;
				break;
			}
			b = y;
		}
		o.push(c = {
			value: g,
			dice: p < m,
			children: s.slice(u, d)
		}), c.dice ? xh(c, n, r, i, h ? r += m * g / h : a) : Sh(c, n, r, h ? n += p * g / h : i, a), h -= g, u = d;
	}
	return o;
}
var Th = (function e(t) {
	function n(e, n, r, i, a) {
		wh(t, e, n, r, i, a);
	}
	return n.ratio = function(t) {
		return e((t = +t) > 1 ? t : 1);
	}, n;
})(Ch);
function Eh() {
	var e = Th, t = !1, n = 1, r = 1, i = [0], a = vh, o = vh, s = vh, c = vh, l = vh;
	function u(e) {
		return e.x0 = e.y0 = 0, e.x1 = n, e.y1 = r, e.eachBefore(d), i = [0], t && e.eachBefore(bh), e;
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
		return arguments.length ? (e = function(e) {
			if (typeof e != "function") throw Error();
			return e;
		}(t), u) : e;
	}, u.padding = function(e) {
		return arguments.length ? u.paddingInner(e).paddingOuter(e) : u.paddingInner();
	}, u.paddingInner = function(e) {
		return arguments.length ? (a = typeof e == "function" ? e : yh(+e), u) : a;
	}, u.paddingOuter = function(e) {
		return arguments.length ? u.paddingTop(e).paddingRight(e).paddingBottom(e).paddingLeft(e) : u.paddingTop();
	}, u.paddingTop = function(e) {
		return arguments.length ? (o = typeof e == "function" ? e : yh(+e), u) : o;
	}, u.paddingRight = function(e) {
		return arguments.length ? (s = typeof e == "function" ? e : yh(+e), u) : s;
	}, u.paddingBottom = function(e) {
		return arguments.length ? (c = typeof e == "function" ? e : yh(+e), u) : c;
	}, u.paddingLeft = function(e) {
		return arguments.length ? (l = typeof e == "function" ? e : yh(+e), u) : l;
	}, u;
}
(function e(t) {
	function n(e, n, r, i, a) {
		if ((o = e._squarify) && o.ratio === t) for (var o, s, c, l, u = -1, d, f = o.length, p = e.value; ++u < f;) {
			for (s = o[u], c = s.children, l = s.value = 0, d = c.length; l < d; ++l) s.value += c[l].value;
			s.dice ? xh(s, n, r, i, p ? r += (a - r) * s.value / p : a) : Sh(s, n, r, p ? n += (i - n) * s.value / p : i, a), p -= s.value;
		}
		else e._squarify = o = wh(t, e, n, r, i, a), o.ratio = t;
	}
	return n.ratio = function(t) {
		return e((t = +t) > 1 ? t : 1);
	}, n;
})(Ch);
var eg = {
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
function tg(e) {
	return eg[e][0];
}
function ng(e) {
	return eg[e][1];
}
// src/lib/item-label.ts
var rg = {
	system: "System context",
	toolDefinition: "Tool definition",
	userMessage: "User message",
	assistantMessage: "Assistant message",
	toolResult: "Tool result",
	compactionSummary: "Compaction summary",
	customMessage: tg("customMessage"),
	branchSummary: "Branch summary",
	thinking: "Thinking",
	unrecordedContext: "Unrecorded request context",
	other: "Context item"
};
function ig(e, t = "Unlabelled context item") {
	let n = e?.label;
	if (e?.kind === "customMessage" && n === "Custom context message") return rg.customMessage;
	if (n && n.trim().length > 0) return n;
	let r = e?.preview?.text;
	if (r && r.trim().length > 0) return r;
	if (e) {
		let n = e.kind.trim();
		return (rg[n] ?? n.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/^\w/, (e) => e.toUpperCase())) || t;
	}
	return t;
}
function ag(e) {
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
function og(e) {
	let t = e.map((e) => {
		let t = ig(e);
		return {
			id: e.id,
			fullLabel: t,
			source: ag(t)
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
		for (let e = r.segments.length - 1, t = 1; e >= 0; --e, t += 1) if ((i = i.children.get(r.segments[e])).pathCount === 1) {
			a = t;
			break;
		}
		let o = r.segments.slice(-a).join("/");
		return [e, r.prefix ? `${r.prefix} · ${o}` : o];
	}));
}
// src/lib/diagnostics.ts
var sg = {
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
function cg(e) {
	return sg[e] ?? null;
}
// src/lib/composition.ts
var lg = [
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
], ug = (e, t) => ({
	width: e,
	height: t,
	rectangles: [],
	groups: []
});
function dg(e) {
	return typeof e == "number" && Number.isSafeInteger(e) && e >= 0 ? e : null;
}
function fg(e) {
	return cg(e) ?? {
		title: "Additional estimate limitation",
		impact: "Select this item to inspect additional diagnostics."
	};
}
function pg(e, t) {
	return e < t ? -1 : +(e > t);
}
function mg(e) {
	return [...e].sort((e, t) => function(e, t) {
		return e.tokens === null ? t.tokens === null ? 0 : 1 : t.tokens === null ? -1 : t.tokens - e.tokens;
	}(e, t) || e.sourceOrder - t.sourceOrder || pg(e.id, t.id));
}
function hg(e, t) {
	return e === null || e > t ? null : t - e;
}
function gg({ item: e, sourceOrder: t, tokens: n, ageAtCall: r, estimateMethods: i, estimateCoverage: a, explanations: o, knownContributionCount: s, missingContributionCount: c, partialEstimateContributionCount: l, unavailableCoverageContributionCount: u, scopePresenceCount: d, overflowed: f }) {
	return {
		id: e.id,
		kind: e.kind,
		kindLabel: tg(e.kind),
		label: ig(e),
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
function _g(e) {
	let t = function(e) {
		return lg.flatMap((t) => {
			let n = mg(e.filter((e) => e.kind === t));
			return n.length === 0 ? [] : [{
				kind: t,
				label: ng(t),
				items: n
			}];
		});
	}(e.items), n = e.items.filter((e) => e.tokens !== null).length, r = e.items.length - n, i = e.items.reduce((e, t) => e + t.missingContributionCount, 0), a = e.items.reduce((e, t) => e + t.partialEstimateContributionCount, 0), o = e.items.reduce((e, t) => e + t.unavailableCoverageContributionCount, 0), s = e.totalOverflow || e.numericItemCallCount === 0 ? null : e.measuredTokenTotal, c = s !== null && s > 0, l = n > 0 && s === 0;
	return function(e, t) {
		if (!(t === null || t <= 0)) for (let n of e) n.tokens !== null && (n.share = n.tokens / t);
	}(e.items, s), {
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
function vg(e, t) {
	let n = e.callByIndex.get(t);
	if (!n) return null;
	let r = e.analysis.modelCalls, i = r.findIndex((e) => e.index === t), a = new Map(r.map((e, t) => [e.index, t])), o = /* @__PURE__ */ new Set(), s = 0, c = !1, l = 0, u = [];
	return n.contextItemIds.forEach((t, r) => {
		if (o.has(t)) return;
		o.add(t);
		let d = e.itemById.get(t);
		if (!d) return;
		let f = n.tokenizationProfileId ? e.itemEstimateByProfile.get(t)?.get(n.tokenizationProfileId) ?? null : null, p = dg(f?.tokens), m = p === null ? 0 : 1, h = +(p === null), g = +(f?.coverage === "partial"), _ = +(f?.coverage === "unavailable");
		p !== null && (l += 1, s > 2 ** 53 - 1 - p ? c = !0 : s += p);
		let v = a.get(d.firstModelCall) ?? null, y = f ? [f.method] : [], b = p === null ? "unavailable" : f?.coverage ?? "unavailable";
		u.push(gg({
			item: d,
			sourceOrder: r,
			tokens: p,
			ageAtCall: hg(v, i),
			estimateMethods: y,
			estimateCoverage: b,
			explanations: (f?.noteCodes ?? []).map(fg),
			knownContributionCount: m,
			missingContributionCount: h,
			partialEstimateContributionCount: g,
			unavailableCoverageContributionCount: _,
			scopePresenceCount: 1,
			overflowed: !1
		}));
	}), {
		..._g({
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
function yg(e, t = null) {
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
			let m = dg(p?.tokens);
			p?.coverage === "partial" && (f.partialEstimateContributionCount += 1), p?.coverage === "unavailable" && (f.unavailableCoverageContributionCount += 1), m === null || !p ? f.missingContributionCount += 1 : (u += 1, f.knownContributionCount += 1, f.totalTokens > 2 ** 53 - 1 - m ? f.overflowed = !0 : f.overflowed || (f.totalTokens += m), c > 2 ** 53 - 1 - m ? l = !0 : l || (c += m));
		}
	}
	let f = [...o.values()].sort((e, t) => e.sourceOrder - t.sourceOrder || pg(e.item.id, t.item.id)).map((e) => {
		let t = e.overflowed, n = e.knownContributionCount === 0 || t ? null : e.totalTokens, i = e.knownContributionCount === 0 ? "unavailable" : e.missingContributionCount > 0 || e.partialEstimateContributionCount > 0 || e.unavailableCoverageContributionCount > 0 ? "partial" : "complete";
		return gg({
			item: e.item,
			sourceOrder: e.sourceOrder,
			tokens: n,
			ageAtCall: hg(e.firstPresencePosition, r),
			estimateMethods: [...e.methods].sort(),
			estimateCoverage: i,
			explanations: [...e.explanationCodes].sort().map(fg),
			knownContributionCount: e.knownContributionCount,
			missingContributionCount: e.missingContributionCount,
			partialEstimateContributionCount: e.partialEstimateContributionCount,
			unavailableCoverageContributionCount: e.unavailableCoverageContributionCount,
			scopePresenceCount: e.scopePresenceCount,
			overflowed: t
		});
	}), p = [...s].sort();
	return {
		..._g({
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
function bg() {
	let e = null, t = /* @__PURE__ */ new Map();
	return {
		get retainedEntryCount() {
			return t.size;
		},
		get(n, r, i) {
			e !== n && (t.clear(), e = n);
			let a = t.get(r);
			if (a?.endpoint === i) return a.projection;
			let o = r === "atCall" ? i === null ? null : vg(n, i) : yg(n, i);
			return t.set(r, {
				endpoint: i,
				projection: o
			}), o;
		}
	};
}
function xg(e, t, n = 10) {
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
function Sg(e, t, n) {
	if (!Number.isFinite(t) || !Number.isFinite(n) || t <= 0 || n <= 0 || !e.hasPositiveWeights || e.totalOverflow) return ug(Number.isFinite(t) && t > 0 ? t : 0, Number.isFinite(n) && n > 0 ? n : 0);
	let r = fh({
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
	}).sum((e) => e.item?.tokens ?? 0), i = Eh().size([t, n]).tile(Th).paddingInner(2).paddingTop((e) => e.depth === 1 ? 15 : 0).round(!1)(r), a = new Map(mg(e.items).map((e, t) => [e.id, t])), o = [], s = [];
	return i.each((e) => {
		let t = e.x1 - e.x0, n = e.y1 - e.y0;
		e.depth === 1 && e.data.kind && t > 0 && n > 0 && s.push({
			kind: e.data.kind,
			label: e.data.label,
			x: e.x0,
			y: e.y0,
			width: t,
			height: n,
			labelText: t >= 58 && n >= 17 ? xg(e.data.label, t, 9) : ""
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
			labelText: c ? xg(r.label, t, 10) : "",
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
var Cg = /* @__PURE__ */ W("<div class=\"presentation-controls svelte-8fl9lq\" role=\"group\" aria-label=\"Composition presentation\"><button type=\"button\" class=\"svelte-8fl9lq\">Treemap</button> <button type=\"button\" class=\"svelte-8fl9lq\">List</button></div>"), wg = /* @__PURE__ */ W("<div class=\"composition-controls svelte-8fl9lq\"><div class=\"scope-controls svelte-8fl9lq\" role=\"group\" aria-label=\"Composition scope\"><button type=\"button\" class=\"svelte-8fl9lq\">At call</button> <button type=\"button\" class=\"svelte-8fl9lq\">Cumulative</button></div> <!></div>"), Tg = /* @__PURE__ */ W("<div class=\"empty-state svelte-8fl9lq\"><h3 class=\"svelte-8fl9lq\">No model-call usage</h3> <p class=\"svelte-8fl9lq\">This session has no model calls. Terminal items remain available in Context lifespans.</p></div>"), Eg = /* @__PURE__ */ W("<div class=\"empty-state svelte-8fl9lq\"><p class=\"svelte-8fl9lq\">Pin a call to inspect its item estimates.</p> <button type=\"button\">Inspect latest call</button></div>"), e_ = /* @__PURE__ */ W("<div class=\"empty-state svelte-8fl9lq\"><p class=\"svelte-8fl9lq\">Preparing composition…</p></div>"), t_ = /* @__PURE__ */ W("<p class=\"endpoint-status svelte-8fl9lq\" role=\"status\"> </p>"), n_ = /* @__PURE__ */ W("<button type=\"button\">Whole session</button>"), r_ = /* @__PURE__ */ W("<div class=\"endpoint-actions svelte-8fl9lq\"><div class=\"call-stepper svelte-8fl9lq\" role=\"group\" aria-label=\"Inspect adjacent calls\"><button type=\"button\" aria-label=\"Inspect previous call\">Previous call</button> <button type=\"button\" aria-label=\"Inspect next call\">Next call</button></div> <!></div>"), i_ = /* @__PURE__ */ W("<p class=\"coverage-headline svelte-8fl9lq\"> </p>"), a_ = /* @__PURE__ */ W("<span> </span>"), o_ = /* @__PURE__ */ W("<li> <code class=\"svelte-8fl9lq\"> </code> <!></li>"), s_ = /* @__PURE__ */ W("<ul class=\"svelte-8fl9lq\"></ul>"), c_ = /* @__PURE__ */ W("<p class=\"svelte-8fl9lq\"><code class=\"svelte-8fl9lq\"> </code> <!></p>"), l_ = /* @__PURE__ */ W("<p class=\"coverage-status svelte-8fl9lq\" role=\"status\"> </p>"), u_ = /* @__PURE__ */ W("<p class=\"coverage-status svelte-8fl9lq\">All numeric item estimates are zero; no equal-area rectangles are substituted.</p>"), d_ = /* @__PURE__ */ W("<p class=\"coverage-status svelte-8fl9lq\">No numeric item estimates are available in this scope; showing the complete List.</p>"), f_ = /* @__PURE__ */ W("<p class=\"omission-note svelte-8fl9lq\" role=\"status\"> <button type=\"button\" class=\"svelte-8fl9lq\">View all in List</button></p>"), p_ = /* @__PURE__ */ vl("<clipPath><rect></rect></clipPath>"), m_ = /* @__PURE__ */ vl("<text class=\"svelte-8fl9lq\"> </text>"), h_ = /* @__PURE__ */ vl("<g class=\"kind-group svelte-8fl9lq\"><title> </title><rect class=\"svelte-8fl9lq\"></rect><rect class=\"header-hover svelte-8fl9lq\"></rect><!></g>"), g_ = /* @__PURE__ */ vl("<text class=\"tile-value svelte-8fl9lq\"> </text>"), __ = /* @__PURE__ */ vl("<g aria-hidden=\"true\"><text class=\"svelte-8fl9lq\"> </text><!></g>"), v_ = /* @__PURE__ */ vl("<g role=\"option\" tabindex=\"-1\"><title> </title><rect fill-opacity=\"1\"></rect><!></g>"), y_ = /* @__PURE__ */ W("<!> <div class=\"treemap-frame svelte-8fl9lq\"><svg class=\"composition-treemap svelte-8fl9lq\" role=\"listbox\" tabindex=\"0\"><defs><!><!></defs><!><!></svg></div>", 1), b_ = /* @__PURE__ */ W("<small class=\"svelte-8fl9lq\"> </small>"), x_ = /* @__PURE__ */ W("<small class=\"svelte-8fl9lq\"> <!></small>"), S_ = /* @__PURE__ */ W("<div role=\"option\" tabindex=\"-1\"><span class=\"kind-mark svelte-8fl9lq\" aria-hidden=\"true\"></span> <span class=\"row-label svelte-8fl9lq\"><b class=\"svelte-8fl9lq\"> </b> <small class=\"svelte-8fl9lq\"> </small> <!> <!> <!></span> <span class=\"row-measures svelte-8fl9lq\"><b class=\"svelte-8fl9lq\"> </b> <small class=\"svelte-8fl9lq\"> </small> <small class=\"svelte-8fl9lq\"> </small></span></div>"), C_ = /* @__PURE__ */ W("<div class=\"composition-list svelte-8fl9lq\" role=\"listbox\" tabindex=\"0\"></div>"), w_ = /* @__PURE__ */ W("<span class=\"svelte-8fl9lq\"> </span> <!>", 1), T_ = /* @__PURE__ */ W("<span class=\"svelte-8fl9lq\"> </span>"), E_ = /* @__PURE__ */ W("<button type=\"button\" class=\"svelte-8fl9lq\">Reveal in River</button>"), e1 = /* @__PURE__ */ W("<section class=\"selected-composition-item svelte-8fl9lq\" aria-label=\"Selected item in Composition\"><div class=\"selected-summary-copy svelte-8fl9lq\"><strong class=\"svelte-8fl9lq\"> </strong> <!></div> <div class=\"selected-item-actions svelte-8fl9lq\"><button type=\"button\" class=\"svelte-8fl9lq\">View details</button> <button type=\"button\" class=\"svelte-8fl9lq\">Find in lifespans</button> <!></div></section>"), t1 = /* @__PURE__ */ W("<details class=\"reconciliation svelte-8fl9lq\"><summary class=\"svelte-8fl9lq\">Compare with provider usage</summary> <p class=\"svelte-8fl9lq\">Comparison is informational; it does not validate request overhead or change composition\n          areas.</p> <dl class=\"svelte-8fl9lq\"><div><dt class=\"svelte-8fl9lq\">Provider prompt</dt> <dd class=\"svelte-8fl9lq\"> </dd></div> <div><dt class=\"svelte-8fl9lq\">Calculated visible context</dt> <dd class=\"svelte-8fl9lq\"> </dd></div> <div><dt class=\"svelte-8fl9lq\">Known request framing</dt> <dd class=\"svelte-8fl9lq\"> </dd></div> <div><dt class=\"svelte-8fl9lq\">Difference</dt> <dd class=\"svelte-8fl9lq\"> </dd></div></dl></details>"), n1 = /* @__PURE__ */ W("<!> <header class=\"composition-header svelte-8fl9lq\"><div class=\"scope-title svelte-8fl9lq\"><h3 class=\"svelte-8fl9lq\"> </h3> <p class=\"svelte-8fl9lq\"> </p></div> <!></header> <!> <div class=\"composition-totals svelte-8fl9lq\" aria-label=\"Composition totals and coverage\"><strong class=\"svelte-8fl9lq\"> <!></strong> <span> <!></span> <!></div> <details class=\"coverage-details svelte-8fl9lq\"><summary class=\"svelte-8fl9lq\">Diagnostics</summary> <p class=\"svelte-8fl9lq\"> </p> <!> <p class=\"svelte-8fl9lq\"> </p></details> <!> <!> <details class=\"composition-help svelte-8fl9lq\"><summary class=\"svelte-8fl9lq\">Composition help</summary> <div class=\"help-content svelte-8fl9lq\"><p class=\"svelte-8fl9lq\"><!></p> <p class=\"svelte-8fl9lq\">Areas are approximate because kind-group gutters reduce their space. Zero and unavailable\n          values are never enlarged. Item colors are stable identity cues shared with River, not\n          cache or cost states; labels, group boundaries, and selection also carry meaning.</p> <p class=\"svelte-8fl9lq\">Select a tile or use List to inspect an item; use River zoom/select to investigate its\n          call placement, and search or filter lifespans to compare persistence.</p></div></details> <!> <!> <!>", 1), r1 = /* @__PURE__ */ W("<section class=\"composition svelte-8fl9lq\" aria-label=\"Context composition\"><!> <!></section>"), i1 = {
	hash: "svelte-8fl9lq",
	code: ".composition.svelte-8fl9lq {min-width:0;container:composition / inline-size;}.composition-controls.svelte-8fl9lq,\n  .scope-controls.svelte-8fl9lq,\n  .presentation-controls.svelte-8fl9lq,\n  .composition-header.svelte-8fl9lq,\n  .endpoint-actions.svelte-8fl9lq,\n  .call-stepper.svelte-8fl9lq {display:flex;flex-wrap:wrap;align-items:center;gap:8px;}.composition-controls.svelte-8fl9lq {justify-content:space-between;gap:8px 16px;margin-bottom:10px;}.scope-controls.svelte-8fl9lq button[aria-pressed='true']:where(.svelte-8fl9lq),\n  .presentation-controls.svelte-8fl9lq button[aria-pressed='true']:where(.svelte-8fl9lq) {border-color:var(--accent);background:var(--action);color:var(--active-text);}.composition-header.svelte-8fl9lq {justify-content:space-between;margin:8px 0;}.endpoint-status.svelte-8fl9lq {margin:6px 0;color:var(--warning);font-size:var(--text-sm);}.scope-title.svelte-8fl9lq {min-width:0;}h3.svelte-8fl9lq {margin:0;color:var(--text-strong);font-size:var(--text-lg);}.composition-header.svelte-8fl9lq p:where(.svelte-8fl9lq),\n  .empty-state.svelte-8fl9lq p:where(.svelte-8fl9lq) {margin:3px 0 0;color:var(--secondary);font-size:var(--text-sm);overflow-wrap:anywhere;}.endpoint-actions.svelte-8fl9lq {justify-content:flex-end;}.composition-totals.svelte-8fl9lq {display:flex;flex-wrap:wrap;gap:5px 14px;color:var(--text);font-size:var(--text-sm);font-variant-numeric:tabular-nums;}.composition-totals.svelte-8fl9lq strong:where(.svelte-8fl9lq) {color:var(--text-strong);}.coverage-headline.svelte-8fl9lq,\n  .coverage-status.svelte-8fl9lq,\n  .omission-note.svelte-8fl9lq {margin:6px 0;color:var(--warning);font-size:var(--text-sm);}.coverage-headline.svelte-8fl9lq {color:var(--text-strong);font-weight:650;}.coverage-details.svelte-8fl9lq {margin:6px 0;color:var(--secondary);font-size:var(--text-sm);}.coverage-details.svelte-8fl9lq p:where(.svelte-8fl9lq) {max-width:75ch;margin:5px 0;}.omission-note.svelte-8fl9lq button:where(.svelte-8fl9lq) {margin-left:7px;padding:3px 7px;font-size:var(--text-xs);}.composition-help.svelte-8fl9lq,\n  .reconciliation.svelte-8fl9lq {margin:8px 0;color:var(--secondary);font-size:var(--text-sm);}summary.svelte-8fl9lq {width:fit-content;color:var(--text);cursor:pointer;}.help-content.svelte-8fl9lq {max-width:75ch;padding:4px 0 0 12px;}.help-content.svelte-8fl9lq p:where(.svelte-8fl9lq),\n  .reconciliation.svelte-8fl9lq p:where(.svelte-8fl9lq),\n  .coverage-details.svelte-8fl9lq ul:where(.svelte-8fl9lq) {display:grid;gap:5px;padding-left:20px;overflow-wrap:anywhere;}.coverage-details.svelte-8fl9lq code:where(.svelte-8fl9lq) {overflow-wrap:anywhere;}.reconciliation.svelte-8fl9lq dl:where(.svelte-8fl9lq) {display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:6px 12px;margin:7px 0 0;}dt.svelte-8fl9lq {color:var(--muted);font-size:10px;}dd.svelte-8fl9lq {margin:2px 0 0;color:var(--text);font-size:var(--text-sm);font-variant-numeric:tabular-nums;overflow-wrap:anywhere;}.treemap-frame.svelte-8fl9lq {width:100%;overflow:auto;border:1px solid var(--separator);border-radius:var(--radius);background:var(--plot);}.composition-treemap.svelte-8fl9lq {display:block;max-width:100%;background:var(--plot);}.kind-group.svelte-8fl9lq rect:where(.svelte-8fl9lq) {fill:none;stroke:var(--text);stroke-opacity:0.52;stroke-width:1;pointer-events:none;}.kind-group.svelte-8fl9lq .header-hover:where(.svelte-8fl9lq) {stroke:none;pointer-events:all;}.kind-group.svelte-8fl9lq text:where(.svelte-8fl9lq) {fill:var(--text-strong);font-size:9px;font-weight:600;pointer-events:none;}.composition-treemap.svelte-8fl9lq g[role='option']:where(.svelte-8fl9lq) {cursor:pointer;}.composition-treemap.svelte-8fl9lq g[role='option']:where(.svelte-8fl9lq) rect:where(.svelte-8fl9lq) {stroke:var(--plot);stroke-width:1;}.composition-treemap.svelte-8fl9lq:focus g[role='option'].active:where(.svelte-8fl9lq) rect:where(.svelte-8fl9lq) {stroke:var(--accent);stroke-width:2;}.composition-treemap.svelte-8fl9lq g[role='option'].selected:where(.svelte-8fl9lq) rect:where(.svelte-8fl9lq) {stroke:var(--selection);stroke-width:2;}.composition-treemap.svelte-8fl9lq g[role='option']:where(.svelte-8fl9lq) rect.partial:where(.svelte-8fl9lq) {stroke:var(--warning);stroke-dasharray:3 2;}.composition-treemap.svelte-8fl9lq g[role='option']:where(.svelte-8fl9lq) text:where(.svelte-8fl9lq) {fill:var(--text);font-size:10px;pointer-events:none;}.composition-treemap.svelte-8fl9lq g[role='option']:where(.svelte-8fl9lq) text.tile-value:where(.svelte-8fl9lq) {fill:var(--text);font-size:9px;}.composition-list.svelte-8fl9lq {display:grid;gap:3px;max-height:390px;overflow:auto;padding:3px;border:1px solid var(--separator);border-radius:var(--radius);background:var(--plot);overscroll-behavior:contain;}.composition-row.svelte-8fl9lq {display:grid;grid-template-columns:10px minmax(0, 1fr) minmax(130px, 0.55fr);align-items:center;gap:8px;min-width:0;padding:7px;border:1px solid transparent;border-radius:var(--control-radius);cursor:pointer;}.composition-list.svelte-8fl9lq:focus .composition-row.active:where(.svelte-8fl9lq) {border-color:var(--accent);background:var(--surface-raised);}.composition-row.selected.svelte-8fl9lq {border-color:var(--selection);background:var(--action);}.composition-row.unavailable.svelte-8fl9lq {color:var(--secondary);}.kind-mark.svelte-8fl9lq {width:9px;height:9px;border-radius:var(--radius-small);}.row-label.svelte-8fl9lq,\n  .row-measures.svelte-8fl9lq {display:grid;min-width:0;gap:2px;}.row-label.svelte-8fl9lq b:where(.svelte-8fl9lq) {overflow-wrap:anywhere;color:var(--text-strong);font-size:var(--text-sm);}.row-label.svelte-8fl9lq small:where(.svelte-8fl9lq),\n  .row-measures.svelte-8fl9lq small:where(.svelte-8fl9lq) {color:var(--secondary);font-size:10px;overflow-wrap:anywhere;}.row-measures.svelte-8fl9lq {text-align:right;font-variant-numeric:tabular-nums;}.row-measures.svelte-8fl9lq b:where(.svelte-8fl9lq) {color:var(--text-strong);font-size:var(--text-sm);}.selected-composition-item.svelte-8fl9lq {display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 14px;min-height:46px;margin-top:9px;padding:var(--control-padding);border:1px solid var(--separator);border-radius:var(--control-radius);background:var(--plot);}.selected-summary-copy.svelte-8fl9lq {display:grid;min-width:0;gap:2px;}.selected-summary-copy.svelte-8fl9lq strong:where(.svelte-8fl9lq),\n  .selected-summary-copy.svelte-8fl9lq span:where(.svelte-8fl9lq),\n  .selected-summary-copy.svelte-8fl9lq small:where(.svelte-8fl9lq) {overflow-wrap:anywhere;}.selected-summary-copy.svelte-8fl9lq strong:where(.svelte-8fl9lq) {color:var(--text-strong);font-size:var(--text-sm);}.selected-summary-copy.svelte-8fl9lq span:where(.svelte-8fl9lq),\n  .selected-summary-copy.svelte-8fl9lq small:where(.svelte-8fl9lq) {color:var(--secondary);font-size:var(--text-xs);}.selected-item-actions.svelte-8fl9lq {display:flex;flex-wrap:wrap;gap:6px;}.selected-item-actions.svelte-8fl9lq button:where(.svelte-8fl9lq) {padding:5px 7px;font-size:var(--text-xs);}.empty-state.svelte-8fl9lq {padding:12px;border:1px solid var(--separator);border-radius:var(--radius);background:var(--plot);}\n  @container composition (max-width: 590px) {.composition-header.svelte-8fl9lq {align-items:flex-start;}\n  }\n  @container composition (max-width: 390px) {.composition-row.svelte-8fl9lq {grid-template-columns:10px minmax(0, 1fr);}.row-measures.svelte-8fl9lq {grid-column:2;text-align:left;}\n  }"
};
function a1(e, t) {
	ft(t, !0), ed(e, i1);
	let n = () => _f(o, "$threadLabels", i), r = () => _f(bm, "$activePalette", i), [i, a] = vf(), { labels: o } = Cf(), s = X(t, "pinnedCallIndex", 3, null), c = X(t, "selectedItemId", 3, null), l = X(t, "isVisible", 3, !1), u = X(t, "scope", 7, "cumulative"), d = X(t, "endpointNotice", 3, ""), f = X(t, "onScopeChange", 3, null), p = X(t, "onUnpinCall", 3, () => {}), m = X(t, "onRevealInRiver", 3, () => {}), h = X(t, "onViewDetails", 3, () => {}), g = X(t, "onFindInLifespans", 3, () => {}), _ = X(t, "compact", 3, !1), v = /* @__PURE__ */ F(void 0), y = /* @__PURE__ */ F(null), b = /* @__PURE__ */ F(null), x = /* @__PURE__ */ F(800), S = /* @__PURE__ */ F(null), C = /* @__PURE__ */ P(() => H(S) ?? (_() ? "list" : "treemap")), w = /* @__PURE__ */ F(null), ee = bg(), te = /* @__PURE__ */ P(() => t.indexed.analysis.modelCalls), T = /* @__PURE__ */ P(() => s() === null ? -1 : H(te).findIndex((e) => e.index === s())), E = /* @__PURE__ */ P(() => H(T) < 0 ? null : H(te)[H(T)]), D = /* @__PURE__ */ P(() => H(T) > 0 ? H(te)[H(T) - 1] : null), ne = /* @__PURE__ */ P(() => H(T) >= 0 && H(T) < H(te).length - 1 ? H(te)[H(T) + 1] : null), O = /* @__PURE__ */ P(() => l() ? ee.get(t.indexed, u(), s()) : null), k = /* @__PURE__ */ P(() => H(O) ? mg(H(O).items) : []), re = /* @__PURE__ */ P(() => H(O) !== null && H(O).hasPositiveWeights && !H(O).totalOverflow), ie = /* @__PURE__ */ P(() => H(O) && H(re) ? Sg(H(O), H(x), 360) : {
		width: H(x),
		height: 360,
		rectangles: [],
		groups: []
	}), ae = /* @__PURE__ */ P(() => new Set(H(ie).rectangles.map(({ item: e }) => e.id))), oe = /* @__PURE__ */ P(() => H(re) && H(ie).rectangles.length > 0), se = /* @__PURE__ */ P(() => H(oe) ? H(C) : "list"), ce = /* @__PURE__ */ P(() => H(se) === "treemap" ? H(k).filter((e) => H(ae).has(e.id)) : H(k));
	fa(() => {
		H(ce).length > 0 && !H(ce).some((e) => e.id === H(w)) && I(w, H(ce)[0].id, !0);
	});
	let le = /* @__PURE__ */ P(() => H(ce).findIndex((e) => e.id === H(w))), ue = /* @__PURE__ */ P(() => H(k).findIndex((e) => e.id === H(w))), de = /* @__PURE__ */ P(() => H(ue) < 0 ? void 0 : nt(H(ue))), fe = /* @__PURE__ */ P(() => c() ? t.indexed.itemById.get(c()) ?? null : null), pe = /* @__PURE__ */ P(() => H(O)?.items.find((e) => e.id === c()) ?? null), A = /* @__PURE__ */ P(() => H(fe) !== null && H(fe).presence.length > 0), me = /* @__PURE__ */ P(() => (H(O)?.profileIds ?? []).map((e) => {
		let n = t.indexed.analysis.tokenAnalysis.profiles.find((t) => t.id === e);
		return {
			id: e,
			description: n ? `${n.provider} / ${n.model} · ${it(n.method)}` : "Tokenization profile unavailable"
		};
	})), he = /* @__PURE__ */ P(() => H(me).length === 0 ? "Token estimate method unavailable" : H(me).length === 1 ? H(me)[0].description : `Mixed profiles across ${Z(H(me).length)} call profiles`), ge = /* @__PURE__ */ P(() => u() === "atCall" ? H(E) ? `Context composition · Call ${H(E).index}${xm(H(E))}` : "Context composition · No call selected" : H(O)?.scopeEndCallIndex === null || H(O)?.scopeEndCallIndex === void 0 || s() === null ? "Cumulative context usage · Whole session" : `Cumulative context usage · Calls ${H(O).scopeStartCallIndex}–${H(O).scopeEndCallIndex}`), j = /* @__PURE__ */ P(() => u() === "atCall" ? `${Z(H(O)?.items.length ?? 0)} ${H(O)?.items.length === 1 ? "item" : "items"} present` : `${Z(H(O)?.scopeCallCount ?? 0)} model calls included`), _e = /* @__PURE__ */ P(() => u() === "atCall" ? "Estimated tokens" : "Estimated token-turns"), ve = /* @__PURE__ */ P(() => u() === "atCall" ? "estimated item tokens" : "estimated token-turns"), be = /* @__PURE__ */ P(() => (H(O)?.missingItemCallCount ?? 0) > 0 || (H(O)?.partialItemCallCount ?? 0) > 0 || (H(O)?.unavailableCoverageItemCallCount ?? 0) > 0), xe = /* @__PURE__ */ P(() => H(O)?.numericItemCallCount ?? 0), Se = /* @__PURE__ */ P(() => H(O)?.totalItemCallCount ?? 0), Ce = /* @__PURE__ */ P(() => H(O)?.items.filter((e) => e.tokens === 0).length ?? 0), we = /* @__PURE__ */ P(() => H(O)?.items.filter((e) => e.tokens === null && !e.overflowed).length ?? 0), Te = /* @__PURE__ */ P(() => H(O)?.items.filter((e) => e.overflowed).length ?? 0), Ee = /* @__PURE__ */ P(() => H(O)?.items.filter((e) => (e.tokens ?? 0) > 0).length ?? 0), et = /* @__PURE__ */ P(() => H(ie).rectangles.length), tt = /* @__PURE__ */ P(() => Math.max(0, H(Ee) - H(et)));
	function nt(e) {
		return `composition-option-${u()}-${s() ?? "whole"}-${e}`;
	}
	function rt(e) {
		return `composition-tile-clip-${u()}-${s() ?? "whole"}-${e}`;
	}
	function it(e) {
		return Ep(e, "Mixed or unavailable estimate method");
	}
	function at(e) {
		let t = e.tokens === null ? e.overflowed ? "safe subtotal unavailable because the sum overflowed" : "token estimate unavailable" : `${Z(e.tokens)} estimated ${u() === "atCall" ? "tokens" : "token-turns"}`, r = e.share === null ? "" : `${rh(e.share)} of ${H(be) ? "available-estimate subset" : "numeric item estimates"}`, i = e.estimateMethods.length > 1 ? "mixed estimate methods" : it(e.estimateMethod), a = `estimate coverage ${e.estimateCoverage}`, o = u() === "cumulative" ? `${e.knownContributionCount} of ${e.scopePresenceCount} item-call contributions have numeric estimates; ${e.missingContributionCount} unavailable` : "", s = e.explanations.map(({ title: e, impact: t }) => t ? `${e}: ${t}` : e).join("; "), c = e.ageAtCall === null ? "age unavailable" : `age ${e.ageAtCall} calls at the ${u() === "atCall" ? "inspected call" : "scope endpoint"}`;
		return `${Tf(e.label, n())}, ${e.kindLabel}, ${t}, ${i}, ${a}${r ? `, ${r}` : ""}${o ? `, ${o}` : ""}${s ? `, ${s}` : ""}, ${c}`;
	}
	function ot(e) {
		I(w, e.id, !0), t.onSelectItem(e.id);
	}
	async function st() {
		if (await fc(), H(se) !== "list" || !H(y) || !H(de)) return;
		let e = tp(H(y)).getElementById(H(de));
		if (!e || !H(y).contains(e)) return;
		let t = H(y).getBoundingClientRect(), n = e.getBoundingClientRect();
		n.top < t.top ? H(y).scrollTop -= Math.ceil(t.top - n.top) : n.bottom > t.bottom && (H(y).scrollTop += Math.ceil(n.bottom - t.bottom));
	}
	function ct(e) {
		if (H(ce).length === 0) return;
		let t = H(le) < 0 ? 0 : H(le);
		if (e.key === "ArrowDown" || e.key === "ArrowRight") t = Math.min(H(ce).length - 1, t + 1);
		else if (e.key === "ArrowUp" || e.key === "ArrowLeft") t = Math.max(0, t - 1);
		else if (e.key === "Home") t = 0;
		else if (e.key === "End") t = H(ce).length - 1;
		else if (e.key === "Enter" || e.key === " ") {
			let n = H(ce)[t];
			n && ot(n), e.preventDefault();
			return;
		} else return;
		e.preventDefault(), I(w, H(ce)[t]?.id ?? null, !0), st();
	}
	function lt(e) {
		I(S, e, !0);
	}
	function N(e) {
		u() !== e && (u(e), f()?.(e));
	}
	function ut(e) {
		e.key === "Escape" && H(b)?.open && (e.preventDefault(), e.stopPropagation(), H(b).open = !1, H(b).querySelector("summary")?.focus());
	}
	function dt(e) {
		return e.tokens === null ? e.overflowed ? "Subtotal exceeds safe range" : "Unavailable" : `${Z(e.tokens)} ${u() === "atCall" ? "estimated tokens" : "estimated token-turns"}`;
	}
	function mt(e) {
		return e.share === null ? "Share unavailable" : `${rh(e.share)} of ${H(be) ? "available-estimate subset" : "numeric estimates"}`;
	}
	function ht() {
		let e = [];
		return H(Ce) > 0 && e.push(`${Z(H(Ce))} zero-valued items`), H(we) > 0 && e.push(`${Z(H(we))} unavailable estimates`), H(Te) > 0 && e.push(`${Z(H(Te))} overflowed subtotals`), H(tt) > 0 && e.push(`${Z(H(tt))} ${H(tt) === 1 ? "item too small to show" : "items too small to show"}`), e.join("; ");
	}
	function gt() {
		if (!H(O)) return "";
		let e = [];
		return H(O).totalOverflow && e.push("The safe integer range was exceeded; shares and areas are withheld."), H(O).missingItemCallCount > 0 && e.push(`${Z(H(O).missingItemCallCount)} of ${Z(H(O).totalItemCallCount)} item-call contributions have no numeric estimate; subtotals and shares use the available-estimate subset.`), H(O).partialItemCallCount > 0 && e.push("Some estimates use only part of the item’s content."), H(O).unavailableCoverageItemCallCount > 0 && e.push(`${Z(H(O).unavailableCoverageItemCallCount)} item-call estimates have unavailable semantic coverage; any numeric contributions remain usable but qualified.`), e.join(" ");
	}
	function _t() {
		if (!H(v) || !l()) return;
		let e = H(v).clientWidth;
		e > 0 && Math.abs(e - H(x)) > .5 && I(x, e, !0);
	}
	ua(() => {
		l() && _c(_t);
	}), bf(() => {
		_t();
		let e = typeof ResizeObserver > "u" ? null : new ResizeObserver((e) => {
			let t = e[0]?.contentRect.width;
			l() && t && Math.abs(t - H(x)) > .5 && I(x, t, !0);
		});
		return H(v) && e?.observe(H(v)), window.addEventListener("resize", _t), () => {
			e?.disconnect(), window.removeEventListener("resize", _t);
		};
	});
	var vt = r1(), yt = L(vt), bt = (e) => {
		var t = wg(), n = L(t), r = L(n), i = B(r, 2);
		M(n);
		var a = B(n, 2), o = (e) => {
			var t = Cg(), n = L(t), r = B(n, 2);
			M(t), V(() => {
				Y(n, "aria-pressed", H(C) === "treemap"), Y(r, "aria-pressed", H(C) === "list");
			}), U("click", n, () => lt("treemap")), U("click", r, () => lt("list")), G(e, t);
		};
		q(a, (e) => {
			H(O) && (u() !== "atCall" || H(E) !== null) && e(o);
		}), M(t), V(() => {
			Y(r, "aria-pressed", u() === "atCall"), Y(i, "aria-pressed", u() === "cumulative");
		}), U("click", r, () => N("atCall")), U("click", i, () => N("cumulative")), G(e, t);
	};
	q(yt, (e) => {
		H(te).length > 0 && e(bt);
	});
	var xt = B(yt, 2), St = (e) => {
		G(e, Tg());
	}, Ct = (e) => {
		var n = Eg(), r = B(L(n), 2);
		M(n), U("click", r, () => t.onPinCall(H(te)[H(te).length - 1].index)), G(e, n);
	}, wt = (e) => {
		G(e, e_());
	}, Tt = (e) => {
		let i = /* @__PURE__ */ P(gt);
		var a = n1(), o = R(a), l = (e) => {
			var t = t_(), n = z(t, !0);
			V(() => K(n, d())), G(e, t);
		};
		q(o, (e) => {
			d() && u() === "cumulative" && s() === null && e(l);
		});
		var f = B(o, 2), _ = L(f), v = L(_), x = z(v, !0), S = z(B(v, 2));
		M(_);
		var C = B(_, 2), ee = (e) => {
			var n = r_(), r = L(n), i = L(r), a = B(i, 2);
			M(r);
			var o = B(r, 2), s = (e) => {
				var t = n_();
				U("click", t, function(...e) {
					p()?.apply(this, e);
				}), G(e, t);
			};
			q(o, (e) => {
				u() === "cumulative" && e(s);
			}), M(n), V(() => {
				i.disabled = H(D) === null, a.disabled = H(ne) === null;
			}), U("click", i, () => H(D) && t.onPinCall(H(D).index)), U("click", a, () => H(ne) && t.onPinCall(H(ne).index)), G(e, n);
		};
		q(C, (e) => {
			s() !== null && e(ee);
		}), M(f);
		var te = B(f, 2), T = (e) => {
			var t = i_(), n = z(t, !0);
			V((e) => K(n, e), [() => !H(O) || H(Se) === 0 ? "No item appearances are in this scope" : H(xe) === H(Se) ? "Numeric estimates available for all item appearances in this scope" : `Numeric estimates available for ${Z(H(xe))} of ${Z(H(Se))} item appearances in this scope`]), G(e, t);
		};
		q(te, (e) => {
			(H(Se) === 0 || H(xe) !== H(Se)) && e(T);
		});
		var re = B(te, 2), ae = L(re), oe = L(ae), ce = B(oe), le = (e) => {
			nm(e, {
				id: "composition-totals-note",
				label: "About these totals",
				children: (e, t) => {
					ye(), G(e, yl("Totals and shares use only the item appearances with numeric estimates. Some appearances\n            have no estimate or are only partly counted, so the totals can be lower than the true\n            figure."));
				},
				$$slots: { default: !0 }
			});
		};
		q(ce, (e) => {
			H(be) && e(le);
		}), M(ae);
		var ue = B(ae, 2), Ce = L(ue), we = B(Ce), Te = (e) => {
			var t = yl();
			V((e) => K(t, `· ${e ?? ""} with numeric estimates`), [() => Z(H(O).measuredItemCount)]), G(e, t);
		};
		q(we, (e) => {
			H(O).unmeasuredItemCount > 0 && e(Te);
		}), M(ue);
		var Ee = B(ue, 2), et = (e) => {
			var t = a_(), n = z(t);
			V((e) => K(n, `${e ?? ""}
          ${H(O).unmeasuredItemCount === 1 ? "item" : "items"} without an estimate`), [() => Z(H(O).unmeasuredItemCount)]), G(e, t);
		};
		q(Ee, (e) => {
			H(O).unmeasuredItemCount > 0 && e(et);
		}), M(re);
		var tt = B(re, 2), st = B(L(tt), 2), N = z(st), ft = B(st, 2), pt = (e) => {
			var t = s_();
			J(t, 21, () => H(me), (e) => e.id, (e, t) => {
				var n = o_(), r = L(n), i = B(r), a = z(i, !0);
				lh(B(i, 2), {
					get value() {
						return H(t).id;
					},
					label: "profile ID"
				}), M(n), V(() => {
					K(r, `${H(t).description ?? ""} · `), K(a, H(t).id);
				}), G(e, n);
			}), M(t), G(e, t);
		}, _t = (e) => {
			var t = c_(), n = L(t), r = z(n, !0);
			lh(B(n, 2), {
				get value() {
					return H(E).tokenizationProfileId;
				},
				label: "profile ID"
			}), M(t), V(() => K(r, H(E).tokenizationProfileId)), G(e, t);
		};
		q(ft, (e) => {
			u() === "cumulative" && H(me).length > 0 ? e(pt) : u() === "atCall" && H(E)?.tokenizationProfileId && e(_t, 1);
		});
		var vt = z(B(ft, 2));
		M(tt);
		var yt = B(tt, 2), bt = (e) => {
			var t = l_(), n = z(t, !0);
			V(() => K(n, H(i))), G(e, t);
		};
		q(yt, (e) => {
			H(i) && e(bt);
		});
		var xt = B(yt, 2), St = (e) => {
			G(e, u_());
		}, Ct = (e) => {
			G(e, d_());
		};
		q(xt, (e) => {
			H(O).allMeasuredZero ? e(St) : H(O).measuredItemCount === 0 && e(Ct, 1);
		});
		var wt = B(xt, 2), Tt = L(wt), Et = B(Tt, 2), en = L(Et), tn = L(en), nn = (e) => {
			G(e, yl("Token-turns count an item's estimated tokens each time it appears in a model call. This\n            is input-context exposure, not unique content, provider usage, billed tokens, or cost."));
		}, rn = (e) => {
			G(e, yl("Areas use only this call's applicable item estimates. Shares use the numeric-estimate\n            subset; unknown estimates are not inferred from provider totals."));
		};
		q(tn, (e) => {
			u() === "cumulative" ? e(nn) : e(rn, -1);
		}), M(en), ye(4), M(Et), M(wt), lf(wt, (e) => I(b, e), () => H(b));
		var an = B(wt, 2), on = (e) => {
			var i = y_(), a = R(i), o = (e) => {
				var t = f_(), n = L(t), r = B(n);
				M(t), V((e, t, r) => K(n, `Treemap shows ${e ?? ""} of ${t ?? ""}
          ${H(O).items.length === 1 ? "item" : "items"}. ${r ?? ""}. `), [
					() => Z(H(ie).rectangles.length),
					() => Z(H(O).items.length),
					() => ht()
				]), U("click", r, () => lt("list")), G(e, t);
			};
			q(a, (e) => {
				H(ie).rectangles.length < H(O).items.length && e(o);
			});
			var s = B(a, 2), l = L(s);
			Y(l, "height", 360);
			var u = L(l), d = L(u);
			J(d, 17, () => H(ie).groups, (e) => e.kind, (e, t) => {
				var n = p_(), r = L(n);
				Y(r, "height", 13), M(n), V((e) => {
					Y(n, "id", `composition-group-clip-${H(t).kind}`), Y(r, "x", H(t).x + 3), Y(r, "y", H(t).y + 1), Y(r, "width", e);
				}, [() => Math.max(0, H(t).width - 6)]), G(e, n);
			}), J(B(d), 17, () => H(ie).rectangles, (e) => e.item.id, (e, t) => {
				var n = p_(), r = z(n);
				V((e, i, a) => {
					Y(n, "id", e), Y(r, "x", H(t).x + 4), Y(r, "y", H(t).y + 3), Y(r, "width", i), Y(r, "height", a);
				}, [
					() => rt(H(t).optionIndex),
					() => Math.max(0, H(t).width - 8),
					() => Math.max(0, H(t).height - 6)
				]), G(e, n);
			}), M(u);
			var f = B(u);
			J(f, 17, () => H(ie).groups, (e) => e.kind, (e, t) => {
				var n = h_(), r = L(n), i = z(r, !0), a = B(r), o = B(a), s = B(o), c = (e) => {
					var n = m_(), r = z(n, !0);
					V(() => {
						Y(n, "x", H(t).x + 5), Y(n, "y", H(t).y + 11), Y(n, "clip-path", `url(#composition-group-clip-${H(t).kind})`), K(r, H(t).labelText);
					}), G(e, n);
				};
				q(s, (e) => {
					H(t).labelText && e(c);
				}), M(n), V((e) => {
					Y(n, "aria-label", `${H(t).label} group`), K(i, H(t).label), Y(a, "x", H(t).x), Y(a, "y", H(t).y), Y(a, "width", H(t).width), Y(a, "height", H(t).height), Y(o, "x", H(t).x), Y(o, "y", H(t).y), Y(o, "width", H(t).width), Y(o, "height", e);
				}, [() => Math.min(15, H(t).height)]), G(e, n);
			}), J(B(f), 17, () => H(ie).rectangles, (e) => e.item.id, (e, i) => {
				var a = v_();
				let o;
				var s = L(a), l = z(s, !0), u = B(s);
				let d;
				var f = B(u), p = (e) => {
					var a = __(), o = L(a);
					let s;
					var c = z(o, !0), l = B(o), u = (e) => {
						var n = g_();
						let a;
						var o = z(n);
						V((e, t, r) => {
							Y(n, "x", H(i).x + 5), Y(n, "y", H(i).y + 31), a = ad(n, "", a, { fill: e }), K(o, `${t ?? ""}${r ?? ""}`);
						}, [
							() => um(lm(t.indexed, H(i).item.id, r())),
							() => Z(H(i).item.tokens),
							() => H(i).item.share === null ? "" : ` · ${rh(H(i).item.share)}`
						]), G(e, n);
					};
					q(l, (e) => {
						H(i).height >= 49 && e(u);
					}), M(a), V((e, t, n) => {
						Y(a, "clip-path", e), Y(o, "x", H(i).x + 5), Y(o, "y", H(i).y + 16), s = ad(o, "", s, { fill: t }), K(c, n);
					}, [
						() => `url(#${rt(H(i).optionIndex)})`,
						() => um(lm(t.indexed, H(i).item.id, r())),
						() => Tf(H(i).labelText, n())
					]), G(e, a);
				};
				q(f, (e) => {
					H(i).labelFits && H(i).labelText && e(p);
				}), M(a), V((e, t, n, r) => {
					Y(a, "id", e), Y(a, "aria-selected", c() === H(i).item.id), Y(a, "aria-label", t), Y(a, "data-composition-item", H(i).item.id), o = rd(a, 0, "svelte-8fl9lq", null, o, {
						selected: c() === H(i).item.id,
						active: H(w) === H(i).item.id
					}), K(l, n), Y(u, "x", H(i).x), Y(u, "y", H(i).y), Y(u, "width", H(i).width), Y(u, "height", H(i).height), Y(u, "fill", r), d = rd(u, 0, "svelte-8fl9lq", null, d, { partial: H(i).item.estimateCoverage !== "complete" });
				}, [
					() => nt(H(i).optionIndex),
					() => at(H(i).item),
					() => at(H(i).item),
					() => lm(t.indexed, H(i).item.id, r())
				]), U("pointerup", a, () => ot(H(i).item)), G(e, a);
			}), M(l), M(s), V(() => {
				Y(l, "width", H(ie).width), Y(l, "viewBox", `0 0 ${H(ie).width} 360`), Y(l, "aria-label", `${H(ge)} treemap; ${H(ie).rectangles.length} visible ${H(ie).rectangles.length === 1 ? "tile" : "tiles"} of ${H(O).items.length} ${H(O).items.length === 1 ? "item" : "items"}; use arrow keys to inspect`), Y(l, "aria-activedescendant", H(de));
			}), U("keydown", l, ct), G(e, i);
		}, sn = (e) => {
			var i = C_();
			J(i, 23, () => H(k), (e) => e.id, (e, i, a) => {
				var o = S_();
				let s;
				var l = L(o), d = B(l, 2), f = L(d), p = z(f, !0), m = B(f, 2), h = z(m), g = B(m, 2), _ = (e) => {
					var t = b_(), n = z(t);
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
					var t = b_(), n = z(t);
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
					var n = x_(), r = L(n, !0), i = B(r), a = (e) => {
						var n = yl();
						V(() => K(n, `: ${H(t).impact ?? ""}`)), G(e, n);
					};
					q(i, (e) => {
						H(t).impact && e(a);
					}), M(n), V(() => K(r, H(t).title)), G(e, n);
				}), M(d);
				var b = B(d, 2), x = L(b), S = z(x, !0), C = B(x, 2), ee = z(C, !0), te = z(B(C, 2), !0);
				M(b), M(o), V((e, t, n, r, a, d, f) => {
					Y(o, "id", e), s = rd(o, 1, "composition-row svelte-8fl9lq", null, s, {
						selected: c() === H(i).id,
						active: H(w) === H(i).id,
						unavailable: H(i).tokens === null
					}), Y(o, "aria-selected", c() === H(i).id), Y(o, "aria-label", t), Y(o, "data-composition-item", H(i).id), ad(l, n), K(p, r), K(h, `${H(i).kindLabel ?? ""} · ${a ?? ""} · ${H(i).estimateCoverage ?? ""} estimate coverage`), K(S, d), K(ee, f), K(te, H(i).ageAtCall === null ? "Age unavailable" : `${H(i).ageAtCall} calls old at ${u() === "atCall" ? "this call" : "scope endpoint"}`);
				}, [
					() => nt(H(a)),
					() => at(H(i)),
					() => `background:${lm(t.indexed, H(i).id, r())}`,
					() => Tf(H(i).label, n()),
					() => H(i).estimateMethods.length > 1 ? "Mixed estimate methods" : it(H(i).estimateMethod),
					() => dt(H(i)),
					() => mt(H(i))
				]), U("pointerup", o, () => ot(H(i))), G(e, o);
			}), M(i), lf(i, (e) => I(y, e), () => H(y)), V(() => {
				Y(i, "aria-label", `${H(ge)} items ranked by estimated contribution; ${H(k).length} ${H(k).length === 1 ? "item" : "items"}`), Y(i, "aria-activedescendant", H(de));
			}), U("keydown", i, ct), G(e, i);
		};
		q(an, (e) => {
			H(se) === "treemap" ? e(on) : e(sn, -1);
		});
		var cn = B(an, 2), ln = (e) => {
			var t = e1(), r = L(t), i = L(r), a = z(i, !0), o = B(i, 2), s = (e) => {
				var t = w_(), n = R(t), r = z(n), i = B(n, 2), a = (e) => {
					var t = b_(), n = z(t);
					V((e, t, r) => K(n, `Known subtotal; ${e ?? ""} item-call
                estimates unavailable, ${t ?? ""} partial-coverage, and ${r ?? ""} unavailable-semantic.`), [
						() => Z(H(pe).missingContributionCount),
						() => Z(H(pe).partialEstimateContributionCount),
						() => Z(H(pe).unavailableCoverageContributionCount)
					]), G(e, t);
				};
				q(i, (e) => {
					(H(pe).missingContributionCount > 0 || H(pe).partialEstimateContributionCount > 0 || H(pe).unavailableCoverageContributionCount > 0) && e(a);
				}), V((e, t) => K(r, `${e ?? ""} · ${t ?? ""}`), [() => dt(H(pe)), () => mt(H(pe))]), G(e, t);
			}, c = (e) => {
				var t = T_(), n = z(t, !0);
				V(() => K(n, u() === "atCall" ? `Not present at call ${H(E)?.index ?? "Unknown"}.` : "No contribution within this cumulative scope.")), G(e, t);
			};
			q(o, (e) => {
				H(pe) ? e(s) : e(c, -1);
			}), M(r);
			var l = B(r, 2), d = L(l), f = B(d, 2), p = B(f, 2), _ = (e) => {
				var t = E_();
				U("click", t, () => m()(H(fe).id)), G(e, t);
			};
			q(p, (e) => {
				H(A) && e(_);
			}), M(l), M(t), V((e) => K(a, e), [() => Tf(H(fe).label, n())]), U("click", d, function(...e) {
				h()?.apply(this, e);
			}), U("click", f, () => g()(H(fe).id)), G(e, t);
		};
		q(cn, (e) => {
			c() && H(fe) && e(ln);
		});
		var un = B(cn, 2), dn = (e) => {
			var t = t1(), n = B(L(t), 4), r = L(n), i = z(B(L(r), 2));
			M(r);
			var a = B(r, 2), o = z(B(L(a), 2));
			M(a);
			var s = B(a, 2), c = z(B(L(s), 2));
			M(s);
			var l = B(s, 2), u = z(B(L(l), 2), !0);
			M(l), M(n), M(t), V((e, t, n, r) => {
				K(i, `${e ?? ""} tokens`), K(o, `${t ?? ""} tokens`), K(c, `${n ?? ""} tokens`), K(u, r);
			}, [
				() => Z(H(E).reportedPromptTokens),
				() => Z(H(E).tokenAnalysis.calculatedVisibleTokens),
				() => Z(H(E).tokenAnalysis.knownFramingOverheadTokens),
				() => H(E).tokenAnalysis.residualTokens === null ? "Unknown" : `${Z(H(E).tokenAnalysis.residualTokens)} tokens`
			]), G(e, t);
		};
		q(un, (e) => {
			u() === "atCall" && H(E) && e(dn);
		}), V((e, t, n, r, i, a, o) => {
			K(x, H(ge)), K(S, `${H(_e) ?? ""} · ${H(j) ?? ""}`), K(oe, `${e ?? ""}
        ${H(ve) ?? ""}`), K(Ce, `${t ?? ""}
        ${H(O).items.length === 1 ? "item" : "items"} `), K(N, `Tokenizer: ${H(he) ?? ""}`), K(vt, `${n ?? ""} of ${r ?? ""} item appearances
        have numeric estimates in this ${u() === "atCall" ? "call" : "cumulative scope"}.
        ${i ?? ""} are missing, ${a ?? ""} have partial payload coverage, and ${o ?? ""} have unavailable semantic coverage.`);
		}, [
			() => Z(H(O).measuredTokenTotal),
			() => Z(H(O).items.length),
			() => Z(H(xe)),
			() => Z(H(Se)),
			() => Z(H(O).missingItemCallCount),
			() => Z(H(O).partialItemCallCount),
			() => Z(H(O).unavailableCoverageItemCallCount)
		]), U("keydown", Tt, ut), G(e, a);
	};
	q(xt, (e) => {
		H(te).length === 0 ? e(St) : u() === "atCall" && !H(E) ? e(Ct, 1) : H(O) ? e(Tt, -1) : e(wt, 2);
	}), M(vt), lf(vt, (e) => I(v, e), () => H(v)), G(e, vt), pt(), a();
}
cl([
	"click",
	"keydown",
	"pointerup"
]);
// src/lib/components/RiverCallJump.svelte
var o1 = /* @__PURE__ */ W("<form class=\"call-jump svelte-1gbti2\" novalidate=\"\"><label class=\"svelte-1gbti2\"><!> <input aria-label=\"Call number\" title=\"Type a call number and press Enter to pin it without changing zoom\" type=\"number\" inputmode=\"numeric\" step=\"1\" placeholder=\"–\" class=\"svelte-1gbti2\"/></label> <span class=\"total svelte-1gbti2\"> </span></form>"), s1 = {
	hash: "svelte-1gbti2",
	code: ".call-jump.svelte-1gbti2 {display:flex;align-items:center;gap:5px;min-width:0;margin:0 4px;font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap;}label.svelte-1gbti2 {display:flex;align-items:center;gap:5px;}input.svelte-1gbti2 {width:calc(max(var(--digits), 3) * 1ch + 18px);height:var(--control-size);min-width:0;padding:0 8px;font-size:inherit;font-weight:600;text-align:center;appearance:textfield;}input.svelte-1gbti2::-webkit-inner-spin-button,\n  input.svelte-1gbti2::-webkit-outer-spin-button {margin:0;appearance:none;}.total.svelte-1gbti2 {color:var(--secondary);font-weight:500;}"
};
function c1(e, t) {
	ft(t, !0), ed(e, s1);
	let n = X(t, "current", 3, null), r = X(t, "ready", 3, !1), i = X(t, "showLabel", 3, !0), a = X(t, "message", 15, ""), o = /* @__PURE__ */ F(null), s = /* @__PURE__ */ P(() => !r() || t.callIndices.length === 0), c = /* @__PURE__ */ P(() => t.callIndices[0] ?? 1), l = /* @__PURE__ */ P(() => t.callIndices[t.callIndices.length - 1] ?? 1);
	var u = o1(), d = L(u), f = L(d), p = (e) => {
		G(e, yl("Call"));
	};
	q(f, (e) => {
		i() && e(p);
	});
	var m = B(f, 2);
	Sd(m);
	let h;
	M(d);
	var g = z(B(d, 2));
	M(u), V((e) => {
		Y(m, "min", H(c)), Y(m, "max", H(l)), function(e, t) {
			var n = Ed(e);
			n.value === (n.value = t ?? void 0) || gt == null && typeof t == "string" && e.value === t || yi(e, t);
		}(m, H(o) ?? n() ?? ""), m.disabled = H(s), h = ad(m, "", h, { "--digits": e }), K(g, `/ ${t.callIndices.length ?? ""}`);
	}, [() => String(H(l)).length]), sl("submit", u, function(e) {
		e.preventDefault();
		let r = H(o) ?? (n() === null ? "" : String(n())), i = xp(r, t.callIndices);
		i === null ? a("Enter a whole-number call index.") : (a(Number(r) === i ? "" : `Call ${r} is not available; moving to call ${i}.`), I(o, null), t.onJumpToCall(i));
	}), U("input", m, (e) => I(o, e.currentTarget.value, !0)), sl("blur", m, () => I(o, null)), U("keydown", m, function(e) {
		e.key === "Escape" && (e.isComposing ? e.stopPropagation() : (e.preventDefault(), e.stopPropagation(), I(o, null), a("")));
	}), G(e, u), pt();
}
cl(["input", "keydown"]);
// src/lib/components/CompactMenu.svelte
var l1 = /* @__PURE__ */ W("<details class=\"view-options compact-menu svelte-1ilwl0u\"><summary class=\"svelte-1ilwl0u\"> </summary> <div class=\"menu-panel svelte-1ilwl0u\" role=\"group\"><!></div></details>"), u1 = {
	hash: "svelte-1ilwl0u",
	code: ".compact-menu.svelte-1ilwl0u {position:relative;}summary.svelte-1ilwl0u {display:inline-flex;align-items:center;gap:6px;min-height:var(--control-size);padding:var(--toggle-padding);border:1px solid var(--separator);border-radius:var(--control-radius);background:var(--surface);color:var(--text);list-style:none;white-space:nowrap;}summary.svelte-1ilwl0u::-webkit-details-marker {display:none;}summary.svelte-1ilwl0u::after {content:'';width:0;height:0;border-top:5px solid currentColor;border-right:4px solid transparent;border-left:4px solid transparent;}.compact-menu[open].svelte-1ilwl0u > summary:where(.svelte-1ilwl0u) {border-color:var(--accent);}.menu-panel.svelte-1ilwl0u {position:absolute;top:calc(100% + 4px);right:0;z-index:6;display:flex;flex-wrap:wrap;align-items:center;gap:8px;width:max-content;max-width:min(320px, calc(100cqw - 24px));padding:10px;border:1px solid var(--separator);border-radius:var(--radius);background:var(--surface-raised);box-shadow:0 6px 18px rgb(0 0 0 / 0.18);}"
};
function d1(e, t) {
	ft(t, !0), ed(e, u1);
	let n = /* @__PURE__ */ F(!1), r;
	ua(() => {
		if (!H(n)) return;
		let e = (e) => {
			e.composedPath().includes(r) || I(n, !1);
		};
		return document.addEventListener("pointerdown", e, !0), () => document.removeEventListener("pointerdown", e, !0);
	});
	var i = l1(), a = L(i), o = z(a, !0), s = B(a, 2);
	Tu(L(s), () => t.children), M(s), M(i), lf(i, (e) => r = e, () => r), V(() => {
		K(o, t.label), Y(s, "aria-label", t.label);
	}), uf("open", "toggle", i, (e) => I(n, e), () => H(n)), G(e, i), pt();
}
// src/lib/components/ContextRiverNavigation.svelte
var f1 = /* @__PURE__ */ W("<button type=\"button\" class=\"step-call svelte-i2yay7\"><svg viewBox=\"0 0 16 16\" aria-hidden=\"true\" class=\"svelte-i2yay7\"><path fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path></svg></button>"), p1 = /* @__PURE__ */ W("<span class=\"range-block svelte-i2yay7\"><span class=\"range svelte-i2yay7\" aria-live=\"polite\" data-testid=\"visible-call-range\"> </span> <span class=\"separator svelte-i2yay7\" aria-hidden=\"true\"></span></span> <span class=\"zoom-group svelte-i2yay7\"><button type=\"button\" aria-label=\"Zoom out\" title=\"Zoom out\">−</button> <span class=\"zoom-level svelte-i2yay7\" title=\"Zoom\"> </span> <button type=\"button\" aria-label=\"Zoom in\" title=\"Zoom in\">+</button> <button type=\"button\" aria-label=\"Fit all calls\" title=\"Fit all calls\">Fit all</button></span>", 1), m1 = /* @__PURE__ */ W("<div class=\"view-controls svelte-i2yay7\" role=\"group\" aria-label=\"Chart zoom\"><!></div>"), h1 = /* @__PURE__ */ W("<p class=\"jump-message svelte-i2yay7\" role=\"status\"> </p>"), g1 = /* @__PURE__ */ W("<div role=\"group\" aria-label=\"Context River navigation\"><div class=\"call-controls svelte-i2yay7\" role=\"group\" aria-label=\"Call selection\"><!> <!> <!></div> <!> <!></div>"), _1 = {
	hash: "svelte-i2yay7",
	code: ".viewport-navigation.svelte-i2yay7 {display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px;margin:8px 0 12px;min-width:0;}.call-controls.svelte-i2yay7,\n  .view-controls.svelte-i2yay7,\n  .range-block.svelte-i2yay7,\n  .zoom-group.svelte-i2yay7 {display:flex;align-items:center;gap:7px;min-width:0;}.call-controls.svelte-i2yay7 {flex:none;gap:4px;}.view-controls.svelte-i2yay7 {margin-inline-start:auto;}.range.svelte-i2yay7 {text-align:end;color:var(--secondary);font-size:var(--text-sm);font-variant-numeric:tabular-nums;white-space:nowrap;}.separator.svelte-i2yay7 {width:1px;height:20px;margin:0 4px;background:var(--separator);}.jump-message.svelte-i2yay7 {flex-basis:100%;margin:0;color:var(--secondary);font-size:var(--text-sm);}.step-call.svelte-i2yay7 {width:var(--control-size);height:var(--control-size);padding:0;flex:0 0 var(--control-size);display:grid;place-items:center;}.step-call.svelte-i2yay7 svg:where(.svelte-i2yay7) {width:calc(var(--control-size) / 2);height:calc(var(--control-size) / 2);}.zoom-level.svelte-i2yay7 {min-width:5ch;text-align:center;color:var(--secondary);font-size:var(--text-sm);font-variant-numeric:tabular-nums;}\n  /* The compact layout has no container: it would confine the Zoom menu's stacking order. */.viewport-navigation.svelte-i2yay7:not(.compact) {container-type:inline-size;}\n  /* The axis still shows the visible calls. The inline range fits up to 9,999 calls at 620px. */\n  @container (max-width: 620px) {.range-block.svelte-i2yay7 {display:none;}\n  }.compact.svelte-i2yay7 .separator:where(.svelte-i2yay7) {display:none;}"
};
function v1(e, t) {
	ft(t, !0), ed(e, _1);
	let n = (e, t = f) => {
		let n = /* @__PURE__ */ P(() => H(_)[t()]);
		var r = f1(), i = z(L(r));
		M(r), lf(r, (e) => y[t()] = e, () => y?.[t()]), V(() => {
			Y(r, "aria-label", H(n).label), Y(r, "aria-keyshortcuts", H(n).keys), Y(r, "title", H(n).hint ? `${H(n).label} (${H(n).hint})` : H(n).label), r.disabled = H(v)[t()], Y(i, "d", H(n).icon);
		}), U("click", r, () => H(n).target !== null && o()(H(n).target)), G(e, r);
	}, r = (e) => {
		var n = p1(), r = R(n), i = L(r);
		let a;
		var o = z(i, !0);
		ye(2), M(r);
		var s = B(r, 2), c = L(s), l = B(c, 2), d = z(l), f = B(l, 2), p = B(f, 2);
		M(s), V((e) => {
			a = ad(i, "", a, { "min-width": `${H(b) ?? ""}ch` }), K(o, H(x)), c.disabled = !t.viewport.ready || H(u) || !t.viewport.canZoomOut, K(d, `${e ?? ""}×`), f.disabled = !t.viewport.ready || H(u) || !t.viewport.canZoomIn, p.disabled = !t.viewport.ready || H(u) || t.viewport.isFitAll;
		}, [() => t.viewport.zoomFactor.toFixed(1)]), U("click", c, function(...e) {
			t.onZoomOut?.apply(this, e);
		}), U("click", f, function(...e) {
			t.onZoomIn?.apply(this, e);
		}), U("click", p, function(...e) {
			t.onFitAll?.apply(this, e);
		}), G(e, n);
	}, i = X(t, "turns", 19, () => []), a = X(t, "pinnedCallIndex", 3, null), o = X(t, "onSelectCall", 3, () => {}), s = X(t, "isVisible", 3, !0), c = X(t, "compact", 3, !1), l = /* @__PURE__ */ F(""), u = /* @__PURE__ */ P(() => t.callIndices.length === 0), d = /* @__PURE__ */ P(() => t.callIndices[0] ?? null), p = /* @__PURE__ */ P(() => t.callIndices[t.callIndices.length - 1] ?? null), m = /* @__PURE__ */ P(() => t.viewport.ready ? hp(t.callIndices, a(), t.viewport, -1) : null), h = /* @__PURE__ */ P(() => t.viewport.ready ? hp(t.callIndices, a(), t.viewport, 1) : null), g = {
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
			target: a() === H(d) ? null : H(d)
		},
		...i().length ? [{
			label: "Previous turn",
			icon: g.previousTurn,
			target: gp(i(), a(), t.viewport, -1),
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
			target: gp(i(), a(), t.viewport, 1),
			keys: "Shift+ArrowRight L",
			hint: "Shift+→ / L"
		}] : [],
		{
			label: "Latest call",
			icon: g.latest,
			target: a() === H(p) ? null : H(p)
		}
	]), v = /* @__PURE__ */ P(() => H(_).map((e) => !t.viewport.ready || !s() || e.target === null)), y = [];
	fa(() => {
		let e = H(v), t = y.findIndex((e) => tp(e).activeElement === e);
		if (t < 0 || !e[t]) return;
		let n = H(_).findIndex((e) => e.label === "Next call"), r = H(_).map((e, t) => t).slice(0, n).reverse(), i = H(_).map((e, t) => t).slice(n), a = t < n ? [...r, ...i] : [...i, ...r];
		fc().then(() => a.map((e) => y[e]).find((e) => !e.disabled)?.focus());
	});
	let b = /* @__PURE__ */ P(() => `Showing ${H(p) ?? 0}–${H(p) ?? 0}`.length), x = /* @__PURE__ */ P(() => H(u) ? "No model calls" : t.viewport.ready ? t.viewport.firstVisibleCallIndex === null || t.viewport.lastVisibleCallIndex === null ? "No calls visible" : t.viewport.firstVisibleCallIndex === H(d) && t.viewport.lastVisibleCallIndex === H(p) ? "Showing all" : t.viewport.firstVisibleCallIndex === t.viewport.lastVisibleCallIndex ? `Showing call ${t.viewport.firstVisibleCallIndex}` : `Showing ${t.viewport.firstVisibleCallIndex}–${t.viewport.lastVisibleCallIndex}` : "Measuring chart viewport…");
	var S = g1();
	let C;
	var w = L(S), ee = L(w);
	J(ee, 17, () => H(_).slice(0, i().length ? 3 : 2), fu, (e, t, r) => {
		n(e, () => r);
	});
	var te = B(ee, 2);
	{
		let e = /* @__PURE__ */ P(() => t.viewport.ready && s()), n = /* @__PURE__ */ P(() => !c());
		c1(te, {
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
	J(B(te, 2), 17, () => H(_).slice(i().length ? 3 : 2), fu, (e, t, r) => {
		n(e, () => r + (i().length ? 3 : 2));
	}), M(w);
	var T = B(w, 2), E = (e) => {
		d1(e, {
			label: "Zoom",
			children: (e, t) => {
				r(e);
			},
			$$slots: { default: !0 }
		});
	}, D = (e) => {
		var t = m1(), n = L(t);
		r(n), M(t), G(e, t);
	};
	q(T, (e) => {
		c() ? e(E) : e(D, -1);
	});
	var ne = B(T, 2), O = (e) => {
		var t = h1(), n = z(t, !0);
		V(() => K(n, H(l))), G(e, t);
	};
	q(ne, (e) => {
		H(l) && e(O);
	}), M(S), V(() => C = rd(S, 1, "viewport-navigation svelte-i2yay7", null, C, { compact: c() })), G(e, S), pt();
}
cl(["click"]);
// src/lib/components/PathLabel.svelte
var y1 = /* @__PURE__ */ W("<span class=\"path-label svelte-1l5vo67\"><span class=\"directory svelte-1l5vo67\"> </span><span class=\"filename svelte-1l5vo67\"> </span></span>"), b1 = {
	hash: "svelte-1l5vo67",
	code: ".path-label.svelte-1l5vo67 {display:inline-flex;max-width:100%;vertical-align:bottom;white-space:nowrap;}.directory.svelte-1l5vo67,\n  .filename.svelte-1l5vo67 {min-width:0;overflow:hidden;text-overflow:ellipsis;}.filename.svelte-1l5vo67 {flex-shrink:0;max-width:100%;}"
};
function x1(e, t) {
	ft(t, !0), ed(e, b1);
	let n = /* @__PURE__ */ P(() => function(e) {
		let t = ag(e)?.segments ?? [], n = t[t.length - 1];
		return !n || !e.endsWith(n) ? null : {
			leading: e.slice(0, -n.length),
			filename: n
		};
	}(t.label));
	var r = bl(), i = R(r), a = (e) => {
		var t = y1(), r = L(t), i = z(r, !0), a = z(B(r), !0);
		M(t), V(() => {
			K(i, H(n).leading), K(a, H(n).filename);
		}), G(e, t);
	}, o = (e) => {
		var n = yl();
		V(() => K(n, t.label)), G(e, n);
	};
	q(i, (e) => {
		H(n) ? e(a) : e(o, -1);
	}), G(e, r), pt();
}
// src/lib/context-river/lifespans.ts
function S1(e, t, n) {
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
function C1(e) {
	return e.presenceCallCount;
}
function w1(e) {
	return e.tokenTurns;
}
function T1(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) for (let e of n.tokenEstimates) e.tokens !== null && Number.isFinite(e.tokens) && t.set(e.profileId, (t.get(e.profileId) ?? 0) + 1);
	let n = null, r = 0;
	for (let [e, i] of t) (i > r || i === r && n !== null && o0(e, n) < 0) && (n = e, r = i);
	return n;
}
function E1(e, t) {
	return t === null ? null : e.tokenEstimates.find((e) => e.profileId === t)?.tokens ?? null;
}
function e0(e) {
	let t = e.map(w1).filter((e) => e !== null);
	return t.length === 0 ? null : t.reduce((e, t) => e + t, 0);
}
function t0(e) {
	return e.reduce((e, t) => e + C1(t), 0);
}
function n0(e, t = "tokenTurns", n = null, r = (e) => [e]) {
	let i = new Map(e.map((e, t) => [e.id, t])), a = (e) => {
		let t = r(e);
		return t[t.length - 1] ?? e;
	};
	return [...e].sort((e, o) => (t === "firstAppearance" ? function(e, t) {
		return e === null ? t === null ? 0 : 1 : t === null ? -1 : e - t;
	}(i0(e), i0(o)) : t === "presenceCount" ? t0(r(o)) - t0(r(e)) : t === "size" ? a0(E1(a(e), n), E1(a(o), n)) : a0(e0(r(e)), e0(r(o)))) || (i.get(e.id) ?? 2 ** 53 - 1) - (i.get(o.id) ?? 2 ** 53 - 1) || o0(e.id, o.id));
}
function r0(e, t = 8) {
	if (e.length <= t) return [...e];
	let n = Math.max(2, Math.floor(t)), r = /* @__PURE__ */ new Set();
	for (let t = 0; t < n; t += 1) r.add(Math.round(t * (e.length - 1) / (n - 1)));
	return [...r].map((t) => e[t]);
}
function i0(e) {
	return e.firstModelCall > 0 ? e.firstModelCall : null;
}
function a0(e, t) {
	return e === null ? t === null ? 0 : 1 : t === null ? -1 : t - e;
}
function o0(e, t) {
	return e < t ? -1 : +(e > t);
}
// src/lib/item-versions.ts
function s0(e) {
	return e.kind === "system" ? "system" : e.kind === "toolDefinition" && e.metadata.toolName ? `toolDefinition:${e.metadata.toolName}` : null;
}
function c0(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		let e = s0(n);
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
function l0(e, t, n) {
	let r = t.get(n)?.firstId ?? n, i = [];
	for (let n = r; n !== null;) {
		let r = e.get(n);
		if (!r) break;
		i.push(r), n = t.get(n)?.nextId ?? null;
	}
	return i;
}
function u0(e) {
	return [...new Set(e.map((e) => e.metadata.toolName ?? e.label))].sort();
}
function d0(e, t, n) {
	let r = e.filter((e) => e.kind === "toolDefinition"), i = r.filter((e) => e.firstModelCall === n), a = u0(i.filter((e) => t.get(e.id)?.previousId)), o = u0(i.filter((e) => !t.get(e.id)?.previousId)), s = u0(r.filter((e) => e.presence.length > 0 && e.lastModelCall === n - 1 && !t.get(e.id)?.nextId)), c = [
		o.length > 0 ? `tools added: ${o.join(", ")}` : "",
		a.length > 0 ? `tool definitions changed: ${a.join(", ")}` : "",
		s.length > 0 ? `tools removed: ${s.join(", ")}` : ""
	].filter(Boolean);
	return c.length > 0 ? c.join("; ") : "the prompt text changed";
}
// src/lib/compaction.ts
function f0(e) {
	let t = e.details.summaryCall;
	return t !== null && t === e.beforeModelCall - 1 ? t : null;
}
function p0(e, t) {
	let n = f0(t), r = n === null ? void 0 : e.contextSetByCall.get(n), i = r && !t.sourceItemIds.some((e) => r.has(e)) ? n : null;
	return {
		endCall: (i ?? t.beforeModelCall) - 1,
		separateCall: i
	};
}
function m0(e, t) {
	let n = e.compactionsBySummaryId.get(t);
	return n?.[n.length - 1] ?? null;
}
// src/lib/components/ContextLifespans.svelte
var h0 = /* @__PURE__ */ W("<span class=\"result-count svelte-1pk7niq\"> </span>"), g0 = /* @__PURE__ */ W("<option> </option>"), _0 = /* @__PURE__ */ W("<button class=\"clear-filters svelte-1pk7niq\" type=\"button\">Clear filters</button>"), v0 = /* @__PURE__ */ W("<div class=\"browse-controls svelte-1pk7niq\" role=\"group\" aria-label=\"Filter and sort context items\"><label class=\"search-field svelte-1pk7niq\" for=\"lifespan-search\"><span id=\"lifespan-search-label\">Search items</span> <input id=\"lifespan-search\" aria-labelledby=\"lifespan-search-label\" type=\"search\" placeholder=\"Label or preview\" class=\"svelte-1pk7niq\"/></label> <label class=\"browse-field kind-field svelte-1pk7niq\" for=\"lifespan-kind\"><span>Item type</span> <select id=\"lifespan-kind\" aria-label=\"Filter by item type\" class=\"svelte-1pk7niq\"><option>All item types</option><!></select></label> <label class=\"browse-field sort-field svelte-1pk7niq\" for=\"lifespan-sort\"><span>Sort by</span> <select id=\"lifespan-sort\" aria-label=\"Sort items\" class=\"svelte-1pk7niq\"><option>Token-turn exposure</option><option>Size (tokens)</option><option>First appearance</option><option>Lifetime (calls present)</option></select></label> <label class=\"browse-field scope-field svelte-1pk7niq\" for=\"lifespan-scope\"><span>Scope</span> <select id=\"lifespan-scope\" aria-label=\"Scope context items\" class=\"svelte-1pk7niq\"><option>Whole session</option><option> </option></select></label> <!></div>"), y0 = /* @__PURE__ */ W("<div class=\"compact-browse svelte-1pk7niq\"><!></div>"), b0 = /* @__PURE__ */ W("<button type=\"button\" class=\"svelte-1pk7niq\"> </button>"), x0 = /* @__PURE__ */ W("<span class=\"scope-help svelte-1pk7niq\">Pin a call in Context River to enable call-specific scope.</span>"), S0 = /* @__PURE__ */ W("<p class=\"scope-status svelte-1pk7niq\" role=\"status\"> </p>"), C0 = /* @__PURE__ */ W("<button type=\"button\" class=\"svelte-1pk7niq\">Reset filters and find item</button>"), w0 = /* @__PURE__ */ W("<p class=\"find-status svelte-1pk7niq\" role=\"status\"> <!></p>"), T0 = /* @__PURE__ */ W("<p class=\"sort-help svelte-1pk7niq\"> </p>"), E0 = /* @__PURE__ */ W("<p class=\"selection-note svelte-1pk7niq\">The selected item is hidden by these filters; its inspector remains available.</p>"), ev = /* @__PURE__ */ W("<span class=\"axis-pin-marker svelte-1pk7niq\" aria-hidden=\"true\"><span class=\"svelte-1pk7niq\"> </span></span>"), tv = /* @__PURE__ */ W("<span> </span>"), nv = /* @__PURE__ */ W("<span class=\"axis-boundary svelte-1pk7niq\" aria-hidden=\"true\"></span>"), rv = /* @__PURE__ */ W("<p class=\"empty-state svelte-1pk7niq\">No context items in this session.</p>"), iv = /* @__PURE__ */ W("<p class=\"empty-state svelte-1pk7niq\">No items match these filters. Clear filters to see the full list.</p>"), av = /* @__PURE__ */ W("<span class=\"pin-marker svelte-1pk7niq\" aria-hidden=\"true\"></span>"), ov = /* @__PURE__ */ W("<span class=\"boundary svelte-1pk7niq\" aria-hidden=\"true\"></span>"), sv = /* @__PURE__ */ W("<button type=\"button\"></button>"), cv = /* @__PURE__ */ W("<span class=\"version-mark svelte-1pk7niq\" aria-hidden=\"true\"></span>"), lv = /* @__PURE__ */ W("<!> <!>", 1), uv = /* @__PURE__ */ W("<small class=\"svelte-1pk7niq\"> </small>"), dv = /* @__PURE__ */ W("<div tabindex=\"-1\"><div class=\"label svelte-1pk7niq\"><span class=\"swatch svelte-1pk7niq\"></span> <div class=\"label-copy svelte-1pk7niq\"><button type=\"button\"><!></button> <small class=\"svelte-1pk7niq\"> </small></div></div> <div class=\"track svelte-1pk7niq\"><!> <!> <!></div> <div class=\"meta svelte-1pk7niq\"> <!></div></div>"), fv = /* @__PURE__ */ W("<div class=\"more-rows svelte-1pk7niq\"><span> </span> <button type=\"button\"> </button></div>"), pv = /* @__PURE__ */ W("<div class=\"rows\"></div> <!>", 1), mv = /* @__PURE__ */ W("<div class=\"lifespan-content svelte-1pk7niq\"><!> <div class=\"lifespan-scope-status svelte-1pk7niq\"><span>Scope: <strong class=\"svelte-1pk7niq\"> </strong></span> <!></div> <!> <!> <!> <!> <div class=\"lifespan-legend svelte-1pk7niq\" aria-label=\"Lifespan markers\"><span class=\"svelte-1pk7niq\"><i class=\"legend-presence svelte-1pk7niq\"></i>Item presence</span> <span class=\"svelte-1pk7niq\"><i class=\"legend-pin svelte-1pk7niq\"></i>Pinned call</span> <span class=\"svelte-1pk7niq\"><i class=\"legend-compaction svelte-1pk7niq\"></i>Compaction boundary</span></div> <div class=\"axis-row svelte-1pk7niq\"><span class=\"axis-title svelte-1pk7niq\">Full-session calls</span> <div class=\"axis-track svelte-1pk7niq\" role=\"img\"><!> <!> <!></div> <span class=\"axis-note svelte-1pk7niq\">calls</span></div> <!></div>"), hv = /* @__PURE__ */ W("<section class=\"lifespans svelte-1pk7niq\" aria-label=\"Context lifespans\"><details class=\"lifespan-disclosure svelte-1pk7niq\"><summary class=\"lifespan-header svelte-1pk7niq\"><span class=\"disclosure-chevron svelte-1pk7niq\" aria-hidden=\"true\"></span> <span class=\"lifespan-heading svelte-1pk7niq\"><h2 class=\"svelte-1pk7niq\"> </h2></span> <!></summary> <!></details></section>"), gv = {
	hash: "svelte-1pk7niq",
	code: ".lifespans.svelte-1pk7niq {container:lifespans / inline-size;}.lifespan-disclosure.svelte-1pk7niq {min-width:0;}.lifespan-disclosure.svelte-1pk7niq > summary:where(.svelte-1pk7niq) {list-style:none;}.lifespan-disclosure.svelte-1pk7niq > summary:where(.svelte-1pk7niq)::-webkit-details-marker {display:none;}.lifespan-header.svelte-1pk7niq {position:sticky;top:0;z-index:4;display:grid;grid-template-columns:14px minmax(0, 1fr) auto;justify-content:space-between;gap:8px;align-items:start;margin:-2px -2px 8px;padding:6px 2px;background:var(--surface);cursor:pointer;}.disclosure-chevron.svelte-1pk7niq {width:9px;height:9px;margin:4px 0 0 2px;border-right:2px solid var(--text);border-bottom:2px solid var(--text);transform:rotate(-45deg);transition:transform 120ms ease;}.lifespan-disclosure[open].svelte-1pk7niq .disclosure-chevron:where(.svelte-1pk7niq) {transform:rotate(45deg);}.lifespan-heading.svelte-1pk7niq {display:grid;min-width:0;gap:2px;}.lifespan-content.svelte-1pk7niq {min-width:0;}h2.svelte-1pk7niq {font-size:var(--text-lg);margin:0;color:var(--text-strong);}.result-count.svelte-1pk7niq {color:var(--secondary);white-space:nowrap;}.browse-controls.svelte-1pk7niq {display:grid;grid-template-columns:minmax(180px, 1.5fr) minmax(130px, 1fr) minmax(150px, 1.1fr) minmax(165px, 1fr)\n      auto;align-items:end;gap:8px;margin:10px 0 12px;}.search-field.svelte-1pk7niq,\n  .kind-field.svelte-1pk7niq,\n  .sort-field.svelte-1pk7niq,\n  .scope-field.svelte-1pk7niq,\n  .clear-filters.svelte-1pk7niq {min-width:0;}.browse-controls.svelte-1pk7niq input:where(.svelte-1pk7niq),\n  .browse-controls.svelte-1pk7niq select:where(.svelte-1pk7niq) {box-sizing:border-box;}.search-field.svelte-1pk7niq,\n  .browse-field.svelte-1pk7niq {display:grid;gap:3px;color:var(--secondary);font-size:var(--text-sm);}.search-field.svelte-1pk7niq {grid-template-columns:1fr;}.browse-controls.svelte-1pk7niq input:where(.svelte-1pk7niq),\n  .browse-controls.svelte-1pk7niq select:where(.svelte-1pk7niq) {min-width:0;width:100%;background-color:var(--plot);border:1px solid var(--control-border);border-radius:var(--control-radius);color:var(--text-strong);padding:7px 8px;font:inherit;font-size:var(--text-sm);}.browse-controls.svelte-1pk7niq select:where(.svelte-1pk7niq) {padding-right:32px;}.browse-controls.svelte-1pk7niq button:where(.svelte-1pk7niq) {white-space:nowrap;}.sort-help.svelte-1pk7niq,\n  .scope-help.svelte-1pk7niq,\n  .scope-status.svelte-1pk7niq,\n  .selection-note.svelte-1pk7niq,\n  .find-status.svelte-1pk7niq,\n  .more-rows.svelte-1pk7niq {display:flex;align-items:center;gap:var(--space-3);margin-top:var(--space-3);color:var(--secondary);font-size:var(--text-sm);}.empty-state.svelte-1pk7niq {color:var(--secondary);font-size:var(--text-sm);margin:7px 0;}.lifespan-scope-status.svelte-1pk7niq {display:flex;flex-wrap:wrap;align-items:center;gap:7px 12px;margin:6px 0;color:var(--secondary);font-size:var(--text-sm);}.lifespan-scope-status.svelte-1pk7niq strong:where(.svelte-1pk7niq) {color:var(--text);}.lifespan-scope-status.svelte-1pk7niq button:where(.svelte-1pk7niq),\n  .find-status.svelte-1pk7niq button:where(.svelte-1pk7niq) {padding:4px 7px;font-size:var(--text-sm);}.find-status.svelte-1pk7niq button:where(.svelte-1pk7niq) {margin-left:7px;}.lifespan-legend.svelte-1pk7niq {display:flex;flex-wrap:wrap;gap:6px 16px;margin:7px 0;color:var(--secondary);font-size:var(--text-sm);}.lifespan-legend.svelte-1pk7niq span:where(.svelte-1pk7niq) {display:inline-flex;align-items:center;gap:5px;}.lifespan-legend.svelte-1pk7niq i:where(.svelte-1pk7niq) {display:inline-block;width:15px;height:8px;}.legend-presence.svelte-1pk7niq {border-radius:4px;background:var(--lifespan-version);}.legend-pin.svelte-1pk7niq {width:0 !important;border-left:2px solid var(--text-strong);}.legend-compaction.svelte-1pk7niq {height:0 !important;border-top:1px dashed var(--compaction);}.axis-row.svelte-1pk7niq,\n  .row.svelte-1pk7niq {display:grid;grid-template-columns:minmax(140px, 220px) minmax(0, 1fr) 115px;gap:10px;align-items:center;}.axis-row.svelte-1pk7niq {min-height:24px;margin:4px 0 2px;color:var(--secondary);font-size:10px;}.axis-title.svelte-1pk7niq {white-space:nowrap;}.axis-track.svelte-1pk7niq {height:22px;position:relative;min-width:0;border-bottom:1px solid var(--separator);}.axis-tick.svelte-1pk7niq {position:absolute;bottom:2px;transform:translateX(-50%);padding:0 2px;background:var(--plot);font-variant-numeric:tabular-nums;}.axis-tick.first.svelte-1pk7niq {transform:none;}.axis-tick.last.svelte-1pk7niq {transform:translateX(-100%);}.axis-tick.center.svelte-1pk7niq {transform:translateX(-50%);}.axis-pin-marker.svelte-1pk7niq,\n  .pin-marker.svelte-1pk7niq {position:absolute;z-index:3;height:100%;border-left:2px solid var(--text-strong);pointer-events:none;}.axis-pin-marker.svelte-1pk7niq,\n  .pin-marker.svelte-1pk7niq {top:0;}.axis-pin-marker.svelte-1pk7niq span:where(.svelte-1pk7niq) {position:absolute;top:0;left:2px;padding:0 2px;color:var(--text-strong);background:var(--plot);font-size:9px;white-space:nowrap;}.axis-boundary.svelte-1pk7niq,\n  .boundary.svelte-1pk7niq {position:absolute;z-index:2;height:100%;border-left:1px dashed var(--compaction);pointer-events:none;}.axis-boundary.svelte-1pk7niq {top:0;opacity:0.75;}.axis-note.svelte-1pk7niq {text-align:right;}.row.svelte-1pk7niq {scroll-margin-block:54px;padding:7px 3px;border-top:1px solid var(--chart-guide);transition:opacity 120ms ease;}.row.selected.svelte-1pk7niq {background:var(--selected-surface);box-shadow:inset 3px 0 var(--selection);}.row.svelte-1pk7niq:focus-visible {outline:2px solid var(--accent);outline-offset:-2px;}.row.selected.svelte-1pk7niq .segment:where(.svelte-1pk7niq) {outline:2px solid var(--selection);outline-offset:1px;}.label.svelte-1pk7niq {display:flex;align-items:center;gap:7px;min-width:0;}.swatch.svelte-1pk7niq {flex:0 0 9px;width:9px;height:9px;border-radius:var(--radius-small);}.label-copy.svelte-1pk7niq {display:grid;min-width:0;}.item-label.svelte-1pk7niq,\n  .terminal-item.svelte-1pk7niq {overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text);text-align:left;}.item-label.svelte-1pk7niq {min-width:0;width:100%;padding:0;border:0;border-radius:0;background:transparent;font:inherit;}.item-label.svelte-1pk7niq:hover {background:transparent;text-decoration:underline;}.item-label.svelte-1pk7niq:focus-visible {outline:2px solid var(--accent);outline-offset:1px;}.label-copy.svelte-1pk7niq small:where(.svelte-1pk7niq) {overflow:hidden;color:var(--muted);text-overflow:ellipsis;white-space:nowrap;font-size:10px;}.track.svelte-1pk7niq {height:22px;position:relative;min-width:0;background:var(--plot);border-radius:var(--control-radius);overflow:hidden;}.segment.svelte-1pk7niq {position:absolute;top:3px;height:16px;min-width:3px;padding:0;border:0;border-radius:4px;cursor:pointer;}.segment.replaced-after.svelte-1pk7niq {border-top-right-radius:0;border-bottom-right-radius:0;}.segment.replaces-before.svelte-1pk7niq {border-top-left-radius:0;border-bottom-left-radius:0;}.segment.compacted.svelte-1pk7niq {border-right:4px double var(--selection);background-image:repeating-linear-gradient(\n      135deg,\n      var(--presence-overlay) 0 3px,\n      transparent 3px 7px\n    );}.segment.svelte-1pk7niq:focus-visible {outline:2px solid var(--selection);outline-offset:1px;}.boundary.svelte-1pk7niq {top:0;}.version-mark.svelte-1pk7niq {position:absolute;z-index:3;top:3px;height:16px;border-left:1.5px solid var(--selection-focus);pointer-events:none;}.meta.svelte-1pk7niq {text-align:right;color:var(--secondary);font-size:var(--text-sm);white-space:nowrap;}.meta.svelte-1pk7niq small:where(.svelte-1pk7niq) {display:block;color:var(--muted);font-size:10px;}\n  @container lifespans (max-width: 900px) {.browse-controls.svelte-1pk7niq {grid-template-columns:minmax(0, 1.35fr) minmax(115px, 1fr) minmax(145px, 1.1fr) minmax(145px, 1fr)\n        auto;grid-template-areas:'search search kind kind .'\n        'sort sort scope scope reset';}.search-field.svelte-1pk7niq {grid-area:search;}.kind-field.svelte-1pk7niq {grid-area:kind;}.sort-field.svelte-1pk7niq {grid-area:sort;}.scope-field.svelte-1pk7niq {grid-area:scope;}.clear-filters.svelte-1pk7niq {grid-area:reset;justify-self:end;}\n  }\n  @container lifespans (max-width: 680px) {.browse-controls.svelte-1pk7niq {grid-template-columns:repeat(2, minmax(0, 1fr));grid-template-areas:'search search'\n        'kind kind'\n        'sort scope'\n        'reset reset';}.clear-filters.svelte-1pk7niq {justify-self:start;}\n  }\n  @container lifespans (max-width: 430px) {.browse-controls.svelte-1pk7niq {grid-template-columns:minmax(0, 1fr);grid-template-areas:'search'\n        'kind'\n        'sort'\n        'scope'\n        'reset';}.result-count.svelte-1pk7niq {white-space:normal;text-align:right;}\n  }\n  @container lifespans (max-width: 650px) {.axis-row.svelte-1pk7niq,\n    .row.svelte-1pk7niq {grid-template-columns:120px minmax(0, 1fr);}.axis-note.svelte-1pk7niq,\n    .meta.svelte-1pk7niq {display:none;}\n  }.compact-browse.svelte-1pk7niq {display:flex;justify-content:flex-end;margin-bottom:8px;}.compact-browse.svelte-1pk7niq .browse-controls:where(.svelte-1pk7niq) {width:min(300px, calc(100cqw - 46px));grid-template-columns:minmax(0, 1fr);grid-template-areas:'search'\n      'kind'\n      'sort'\n      'scope'\n      'reset';}\n  @container lifespans (max-width: 470px) {.axis-row.svelte-1pk7niq,\n    .row.svelte-1pk7niq {grid-template-columns:minmax(0, 1fr);}.axis-title.svelte-1pk7niq {display:none;}.row.svelte-1pk7niq .label:where(.svelte-1pk7niq) {min-width:0;}\n    /* The row tooltip and item details still show the full label. */.row.svelte-1pk7niq .item-label:where(.svelte-1pk7niq) {display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden;white-space:normal;overflow-wrap:anywhere;text-align:left;}\n  }\n  @media (prefers-reduced-motion: reduce) {.row.svelte-1pk7niq,\n    .disclosure-chevron.svelte-1pk7niq {transition:none;}\n  }"
};
function _v(e, t) {
	ft(t, !0), ed(e, gv);
	let n = () => _f(o, "$threadLabels", i), r = () => _f(bm, "$activePalette", i), [i, a] = vf(), { labels: o } = Cf(), s = (...e) => Tf(ig(...e), n()), c = X(t, "selectedItemId", 3, null), l = X(t, "pinnedCallIndex", 3, null), u = X(t, "findRequest", 3, null), d = X(t, "compact", 3, !1), f = [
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
	], p = /* @__PURE__ */ F(""), m = /* @__PURE__ */ F("all"), h = /* @__PURE__ */ F("all"), g = /* @__PURE__ */ F(""), _ = /* @__PURE__ */ F("tokenTurns"), v = /* @__PURE__ */ F(50), y = /* @__PURE__ */ F(!1), b = -1, x = /* @__PURE__ */ F(null), S = /* @__PURE__ */ F(""), C = /* @__PURE__ */ F(void 0), w = !0;
	xf(() => {
		w = !1;
	});
	let ee = /* @__PURE__ */ P(() => t.indexed.analysis.contextItems), te = /* @__PURE__ */ P(() => og(H(ee))), T = /* @__PURE__ */ P(() => T1(H(ee))), E = /* @__PURE__ */ P(() => H(T) === null ? null : t.indexed.analysis.tokenAnalysis.profiles.find((e) => e.id === H(T)) ?? null), D = /* @__PURE__ */ P(() => H(E) ? `${H(E).provider}/${H(E).model} · ${H(E).method}` : H(T) ?? "unavailable"), ne = /* @__PURE__ */ P(() => l() === null ? null : t.indexed.contextSetByCall.get(l()) ?? null), O = /* @__PURE__ */ P(() => H(ee).filter((e) => (t.indexed.versionByItemId.get(e.id)?.number ?? 1) === 1)), k = /* @__PURE__ */ P(() => new Map(H(O).map((e) => [e.id, l0(t.indexed.itemById, t.indexed.versionByItemId, e.id)]))), re = /* @__PURE__ */ P(() => (e) => H(k).get(e.id) ?? [e]), ie = /* @__PURE__ */ P(() => n0(H(O), H(_), H(T), H(re))), ae = /* @__PURE__ */ P(() => H(h) === "presentAtPin" && H(ne) !== null ? H(ie).filter((e) => H(re)(e).some((e) => H(ne).has(e.id))) : H(ie)), oe = /* @__PURE__ */ P(() => H(p).trim().slice(0, 120).toLowerCase()), se = /* @__PURE__ */ P(() => H(ae).filter((e) => {
		let t = H(m) === "all" || e.kind === H(m), n = H(oe).length === 0 || H(re)(e).some((e) => e.label.toLowerCase().includes(H(oe)) || (e.preview?.text ?? "").toLowerCase().includes(H(oe)));
		return t && n;
	})), ce = /* @__PURE__ */ P(() => H(se).reduce((e, t) => e + H(re)(t).length, 0)), le = /* @__PURE__ */ P(() => H(se).slice(0, H(v))), ue = /* @__PURE__ */ P(() => H(se).length - H(le).length), de = /* @__PURE__ */ P(() => f.filter((e) => H(ee).some((t) => t.kind === e))), fe = /* @__PURE__ */ P(() => +!!H(oe) + (H(m) === "all" ? 0 : 1) + (H(h) === "all" ? 0 : 1)), pe = /* @__PURE__ */ P(() => H(oe).length > 0 || H(m) !== "all" || H(h) !== "all"), A = /* @__PURE__ */ P(() => t.indexed.analysis.modelCalls.map((e) => e.index)), me = /* @__PURE__ */ P(() => r0(H(A))), he = /* @__PURE__ */ P(() => H(A).length), ge = /* @__PURE__ */ P(() => new Map(H(A).map((e, t) => [e, t]))), j = /* @__PURE__ */ P(() => l() === null || !H(ge).has(l()) ? null : be(l())), _e = /* @__PURE__ */ P(() => c() !== null && H(pe) && !H(se).some((e) => Te(e, c())));
	fa(() => {
		H(m) !== "all" && !H(de).includes(H(m)) && I(m, "all");
	}), fa(() => {
		H(_) === "size" && H(T) === null && I(_, "tokenTurns");
	}), fa(() => {
		H(h) === "presentAtPin" && l() === null && (I(h, "all"), I(g, "Pin cleared; showing all items."));
	}), fa(() => {
		H(h) === "all" && l() !== null && I(g, "");
	}), fa(() => {
		H(oe), H(m), H(h), H(_), I(v, 50);
	}), fa(() => {
		if (u() && u().requestId !== b) {
			b = u().requestId, I(x, u().itemId, !0), I(S, ""), I(y, !0);
			let e = u().requestId;
			fc().then(() => ot(e));
		}
	}), fa(() => {
		!u() && H(x) && (I(x, null), I(S, ""));
	});
	function ve(e) {
		return `${Q(e)} item${e === 1 ? "" : "s"}`;
	}
	function be(e) {
		let t = H(ge).get(e);
		return t === void 0 ? 0 : H(he) <= 1 ? 50 : t / (H(he) - 1) * 100;
	}
	function xe(e, n, r) {
		if (e.detail === 0) {
			t.onSelectItem(n);
			return;
		}
		let i = e.currentTarget.closest(".track")?.getBoundingClientRect(), a = i && i.width > 0 ? S1(H(A), r, (e.clientX - i.left) / i.width) : null;
		a === null ? t.onSelectItem(n) : t.onSelectItem(n, a);
	}
	function Se(e, t, n = !1, r = !1) {
		let i = H(he) <= 1 ? 8 : Math.min(2.2, 35 / Math.max(1, H(he) - 1)), a = n ? Ce(e.startCall) : Math.max(0, be(e.startCall) - i), o = r ? Ce(e.endCall + 1) : Math.min(100, be(e.endCall) + i);
		return `left:${a}%;width:${Math.max(1, o - a)}%;background-color:${t}`;
	}
	function Ce(e) {
		let t = H(A)[0] ?? 1;
		if (e > (H(A)[H(A).length - 1] ?? 0)) return 100;
		let n = be(e), r = be(e - 1);
		return e <= t ? Math.max(0, n - 1) : (n + r) / 2;
	}
	function we(e) {
		return s(e, "Unlabelled item");
	}
	function Te(e, t) {
		return H(re)(e).some((e) => e.id === t);
	}
	function Ee(e) {
		let t = [];
		for (let n of H(re)(e).flatMap((e) => e.presence)) {
			let e = t[t.length - 1];
			e && n.startCall === e.endCall + 1 ? t[t.length - 1] = {
				...e,
				endCall: n.endCall
			} : t.push(n);
		}
		return t;
	}
	function et(e) {
		let t = Ee(e);
		if (t.length === 0) return "No model-call presence";
		let n = H(re)(e).length, r = n > 1 ? ` · ${n} versions` : "";
		return `Present at ${Em(t)}${r}`;
	}
	function tt(e) {
		return H(re)(e).reduce((e, t) => e + t.tokenTurnsCoverage.coveredCalls, 0);
	}
	function nt(e) {
		return H(re)(e).reduce((e, t) => e + t.tokenTurnsCoverage.totalCalls, 0);
	}
	function rt(e, n) {
		return (t.indexed.compactionBySourceId.get(e) ?? []).some((e) => p0(t.indexed, e).endCall === n.endCall);
	}
	function it() {
		return `Full-session call axis ${H(A).length === 0 ? "this session has no model calls" : `from call ${H(A)[0]} to ${H(A)[H(A).length - 1]}; ticks ${H(me).join(", ")}`}; dashed markers show compaction boundaries${l() === null ? "" : `; solid vertical marker shows pinned call ${l()}`}; independent of chart zoom`;
	}
	function at() {
		I(p, ""), I(m, "all"), I(h, "all"), I(g, ""), I(S, "");
	}
	async function ot(e = b) {
		var n;
		if (!w || e !== b || !H(x)) return;
		let r = (n = H(x), t.indexed.versionByItemId.get(n)?.firstId ?? n), i = H(se).findIndex((e) => e.id === r);
		if (i >= H(v) && (I(v, Math.ceil((i + 1) / 50) * 50), await fc(), !w || e !== b)) return;
		let a = [...H(C)?.querySelectorAll("[data-lifespan-item-id]") ?? []].find((e) => e.dataset.lifespanItemId === r);
		a ? (a.scrollIntoView({ block: "center" }), a.focus({ preventScroll: !0 }), I(S, "")) : (I(S, "The selected item is hidden by current lifespan filters."), fc().then(() => {
			let e = H(C)?.querySelector(".find-status button");
			e?.scrollIntoView({ block: "center" }), e?.focus();
		}));
	}
	async function st() {
		at(), await fc(), await ot();
	}
	function ct() {
		I(v, H(v) + 50);
	}
	var lt = hv(), N = L(lt), ut = L(N), dt = B(L(ut), 2), mt = z(L(dt));
	M(dt);
	var ht = B(dt, 2), gt = (e) => {
		var t = h0(), n = z(t);
		V((e, t) => K(n, `${e ?? ""} of ${t ?? ""}
          ${H(ee).length === 1 ? "item" : "items"}`), [() => Q(H(ce)), () => Q(H(ee).length)]), G(e, t);
	};
	q(ht, (e) => {
		H(pe) && e(gt);
	}), M(ut);
	var _t = B(ut, 2), vt = (e) => {
		var i = mv();
		{
			let e = (e) => {
				var t = v0(), n = L(t), r = B(L(n), 2);
				Sd(r), Y(r, "maxlength", 120), M(n);
				var i = B(n, 2), a = B(L(i), 2), o = L(a);
				o.value = o.__value = "all", J(B(o), 16, () => H(de), (e) => e, (e, t) => {
					var n = g0(), r = z(n, !0), i = {};
					V((e) => {
						K(r, e), i !== (i = t) && (n.value = (n.__value = i) ?? "");
					}, [() => tg(t)]), G(e, n);
				}), M(a), ud(a), M(i);
				var s = B(i, 2), c = B(L(s), 2), u = L(c);
				u.value = u.__value = "tokenTurns";
				var d = B(u);
				d.value = d.__value = "size";
				var f = B(d);
				f.value = f.__value = "firstAppearance";
				var g = B(f);
				g.value = g.__value = "presenceCount", M(c), ud(c), M(s);
				var v = B(s, 2), y = B(L(v), 2), b = L(y);
				b.value = b.__value = "all";
				var x = B(b), S = z(x);
				x.value = x.__value = "presentAtPin", M(y), ud(y), M(v);
				var C = B(v, 2), w = (e) => {
					var t = _0();
					U("click", t, at), G(e, t);
				};
				q(C, (e) => {
					H(pe) && e(w);
				}), M(t), V(() => {
					d.disabled = H(T) === null, x.disabled = l() === null, K(S, `Present at call ${l() ?? "(pin a call first)" ?? ""}`);
				}), nf(r, () => H(p), (e) => I(p, e)), dd(a, () => H(m), (e) => I(m, a.multiple ? po(H(m), e) : e)), dd(c, () => H(_), (e) => I(_, c.multiple ? po(H(_), e) : e)), dd(y, () => H(h), (e) => I(h, y.multiple ? po(H(h), e) : e)), G(e, t);
			};
			var a = L(i), o = (t) => {
				var n = y0(), r = L(n);
				{
					let t = /* @__PURE__ */ P(() => H(fe) > 0 ? `Filter and sort (${H(fe)})` : "Filter and sort");
					d1(r, {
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
			}, s = (t) => {
				e(t);
			};
			q(a, (e) => {
				d() ? e(o) : e(s, -1);
			});
			var u = B(a, 2), f = L(u), v = z(B(L(f)), !0);
			M(f);
			var y = B(f, 2), b = (e) => {
				var t = b0(), n = z(t);
				V(() => {
					t.disabled = H(h) === "presentAtPin", K(n, `Show items present at call ${l() ?? ""}`);
				}), U("click", t, () => I(h, "presentAtPin")), G(e, t);
			}, C = (e) => {
				G(e, x0());
			};
			q(y, (e) => {
				l() === null ? e(C, -1) : e(b);
			}), M(u);
			var w = B(u, 2), E = (e) => {
				var t = S0(), n = z(t, !0);
				V(() => K(n, H(g))), G(e, t);
			};
			q(w, (e) => {
				H(g) && e(E);
			});
			var ne = B(w, 2), O = (e) => {
				var n = w0(), r = L(n), i = B(r), a = (e) => {
					var t = C0();
					U("click", t, st), G(e, t);
				}, o = /* @__PURE__ */ P(() => H(x) && t.indexed.itemById.has(H(x)));
				q(i, (e) => {
					H(o) && e(a);
				}), M(n), V(() => K(r, `${H(S) ?? ""} `)), G(e, n);
			};
			q(ne, (e) => {
				H(S) && e(O);
			});
			var k = B(ne, 2), ie = (e) => {
				var t = T0(), n = z(t);
				V(() => K(n, `Size uses one shared profile (${H(D) ?? ""}); items without a numeric estimate for
            it sort last.`)), G(e, t);
			};
			q(k, (e) => {
				H(_) === "size" && e(ie);
			});
			var ae = B(k, 2), oe = (e) => {
				G(e, E0());
			};
			q(ae, (e) => {
				H(_e) && e(oe);
			});
			var ce = B(ae, 4), A = B(L(ce), 2), he = L(A), ge = (e) => {
				var t = ev(), n = z(L(t), !0);
				M(t), V(() => {
					ad(t, `left:${H(j)}%`), K(n, l());
				}), G(e, t);
			};
			q(he, (e) => {
				H(j) !== null && e(ge);
			});
			var Ee = B(he, 2);
			J(Ee, 19, () => H(me), (e) => `tick:${e}`, (e, t, n) => {
				var r = tv();
				let i;
				var a = z(r, !0);
				V((e) => {
					i = rd(r, 1, "axis-tick svelte-1pk7niq", null, i, {
						first: H(n) === 0,
						last: H(n) === H(me).length - 1,
						center: H(me).length === 1
					}), ad(r, e), K(a, H(t));
				}, [() => `left:${be(H(t))}%`]), G(e, r);
			}), J(B(Ee, 2), 17, () => t.indexed.analysis.compactions, (e) => e.id, (e, t) => {
				var n = nv();
				V((e) => ad(n, e), [() => `left:${Ce(H(t).beforeModelCall)}%`]), G(e, n);
			}), M(A), ye(2), M(ce);
			var ot = B(ce, 2), lt = (e) => {
				G(e, rv());
			}, N = (e) => {
				G(e, iv());
			}, ut = (e) => {
				var i = pv(), a = R(i);
				J(a, 21, () => H(le), (e) => e.id, (e, i) => {
					let a = /* @__PURE__ */ P(() => {
						var e = H(i);
						return Tf(H(te).get(e.id) ?? we(e), n());
					});
					var o = dv();
					let s;
					var l = L(o), u = L(l), d = B(u, 2), f = L(d);
					let p;
					x1(L(f), { get label() {
						return H(a);
					} }), M(f);
					var m = z(B(f, 2));
					M(d), M(l);
					var h = B(l, 2), g = L(h), _ = (e) => {
						var t = av();
						V(() => ad(t, `left:${H(j)}%`)), G(e, t);
					};
					q(g, (e) => {
						H(j) !== null && e(_);
					});
					var v = B(g, 2);
					J(v, 17, () => t.indexed.analysis.compactions, (e) => e.id, (e, t) => {
						var n = ov();
						V((e) => ad(n, e), [() => `left:${Ce(H(t).beforeModelCall)}%`]), G(e, n);
					}), J(B(v, 2), 19, () => H(re)(H(i)), (e) => e.id, (e, n, o) => {
						let s = /* @__PURE__ */ P(() => H(re)(H(i)).length > 1 ? `${we(H(i))} version ${H(o) + 1}` : we(H(i)));
						var l = lv(), u = R(l);
						J(u, 19, () => H(n).presence, (e, t) => `${H(n).id}:${t}`, (e, l, u) => {
							let d = /* @__PURE__ */ P(() => H(u) === H(n).presence.length - 1 && H(re)(H(i))[H(o) + 1]?.firstModelCall === H(l).endCall + 1), f = /* @__PURE__ */ P(() => H(u) === 0 && H(o) > 0 && H(re)(H(i))[H(o) - 1]?.lastModelCall === H(l).startCall - 1);
							var p = sv();
							let m;
							V((e, t, r) => {
								m = rd(p, 1, "segment svelte-1pk7niq", null, m, {
									compacted: e,
									"replaced-after": H(d),
									"replaces-before": H(f)
								}), Y(p, "aria-label", `${H(s)}, calls ${H(l).startCall} through ${H(l).endCall}`), Y(p, "aria-pressed", c() === H(n).id), Y(p, "title", t), ad(p, r);
							}, [
								() => rt(H(n).id, H(l)),
								() => `${H(s) === we(H(i)) ? H(a) : H(s)}: calls ${H(l).startCall}–${H(l).endCall}`,
								() => Se(H(l), lm(t.indexed, H(i).id, r()), H(f), H(d))
							]), sl("pointerenter", p, (e) => t.onHoverItem(H(n).id, e)), U("pointermove", p, (e) => t.onHoverItem(H(n).id, e)), sl("pointerleave", p, () => t.onHoverItem(null)), U("click", p, (e) => xe(e, H(n).id, H(l))), G(e, p);
						});
						var d = B(u, 2), f = (e) => {
							var t = cv();
							V((e) => ad(t, e), [() => `left:${Ce(H(n).firstModelCall)}%`]), G(e, t);
						};
						q(d, (e) => {
							H(o) > 0 && e(f);
						}), G(e, l);
					}), M(h);
					var y = B(h, 2), b = L(y), x = B(b), S = (e) => {
						var t = uv(), n = z(t);
						V((e) => K(n, `${e ?? ""} calls covered`), [() => oh(tt(H(i)), nt(H(i)))]), G(e, t);
					}, C = /* @__PURE__ */ P(() => tt(H(i)) < nt(H(i)));
					q(x, (e) => {
						H(C) && e(S);
					}), M(y), M(o), V((e, t, n, r, a, c, d, h, g, _) => {
						Y(o, "id", e), s = rd(o, 1, "row svelte-1pk7niq", null, s, { selected: t }), Y(o, "aria-label", n), Y(o, "data-lifespan-item-id", H(i).id), Y(l, "title", r), ad(u, a), p = rd(f, 1, "item-label svelte-1pk7niq", null, p, { "terminal-item": H(i).presence.length === 0 }), Y(f, "aria-label", c), K(m, `${d ?? ""} · ${h ?? ""}`), Y(y, "title", g), K(b, `${_ ?? ""} `);
					}, [
						() => function(e) {
							return `lifespan-item-${encodeURIComponent(e)}`;
						}(H(i).id),
						() => Te(H(i), c()),
						() => `${we(H(i))}; ${tg(H(i).kind)}; ${et(H(i))}`,
						() => we(H(i)),
						() => `background:${lm(t.indexed, H(i).id, r())}`,
						() => `Select ${we(H(i))}${H(i).presence.length === 0 ? "; no model-call presence" : ""}`,
						() => tg(H(i).kind),
						() => et(H(i)),
						() => `${t0(H(re)(H(i)))} calls; ${oh(tt(H(i)), nt(H(i)))} tokenized`,
						() => ah(e0(H(re)(H(i))))
					]), U("click", f, () => t.onSelectItem(H(i).id)), G(e, o);
				}), M(a);
				var o = B(a, 2), s = (e) => {
					var t = fv(), n = L(t), r = z(n), i = B(n, 2), a = z(i);
					M(t), V((e, t, n) => {
						K(r, `Showing ${e ?? ""} of ${t ?? ""}`), K(a, `Show ${n ?? ""} more`);
					}, [
						() => Q(H(le).length),
						() => ve(H(se).length),
						() => Q(Math.min(50, H(ue)))
					]), U("click", i, ct), G(e, t);
				};
				q(o, (e) => {
					H(ue) > 0 && e(s);
				}), G(e, i);
			};
			q(ot, (e) => {
				H(ee).length === 0 ? e(lt) : H(se).length === 0 ? e(N, 1) : e(ut, -1);
			}), M(i), V((e) => {
				K(v, H(h) === "all" ? "Whole session" : `Present at call ${l()}`), Y(A, "aria-label", e);
			}, [() => it()]);
		}
		G(e, i);
	};
	q(_t, (e) => {
		H(y) && e(vt);
	}), M(N), M(lt), lf(lt, (e) => I(C, e), () => H(C)), V((e) => K(mt, `Context lifespans · ${e ?? ""}`), [() => ve(H(ee).length)]), uf("open", "toggle", N, (e) => I(y, e), () => H(y)), G(e, lt), pt(), a();
}
cl(["click", "pointermove"]);
// node_modules/d3-path/dist/d3-path.mjs
var vv = Math.PI, yv = 2 * vv, bv = 1e-6, xv = yv - bv;
function Sv(e) {
	this._ += e[0];
	for (let t = 1, n = e.length; t < n; ++t) this._ += arguments[t] + e[t];
}
function Cv(e) {
	let t = Math.floor(e);
	if (!(t >= 0)) throw Error(`invalid digits: ${e}`);
	if (t > 15) return Sv;
	let n = 10 ** t;
	return function(e) {
		this._ += e[0];
		for (let t = 1, r = e.length; t < r; ++t) this._ += Math.round(arguments[t] * n) / n + e[t];
	};
}
function wv(e, t, n, r) {
	return e === n && t === r;
}
function Tv(e) {
	let t = Math.floor(e);
	if (!(t <= 15)) return wv;
	let n = 10 ** t, r = function(e) {
		return Math.round(e * n);
	};
	return function(e, t, n, i) {
		return r(e) === r(n) && r(t) === r(i);
	};
}
var Ev = class {
	constructor(e) {
		this._x0 = this._y0 = this._x1 = this._y1 = null, this._ = "", this._append = e == null ? Sv : Cv(e), this._equal = e == null ? wv : Tv(e);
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
		if (e = +e, t = +t, n = +n, r = +r, (i = +i) < 0) throw Error(`negative radius: ${i}`);
		let a = this._x1, o = this._y1, s = n - e, c = r - t, l = a - e, u = o - t, d = l * l + u * u;
		if (this._x1 === null) this._append`M${this._x1 = e},${this._y1 = t}`;
		else if (d > bv) {
			if (!(Math.abs(u * s - c * l) > bv) || !i) this._append`L${this._x1 = e},${this._y1 = t}`;
			else {
				let f = n - a, p = r - o, m = s * s + c * c, h = f * f + p * p, g = Math.sqrt(m), _ = Math.sqrt(d), v = i * Math.tan((vv - Math.acos((m + d - h) / (2 * g * _))) / 2), y = v / _, b = v / g;
				Math.abs(y - 1) > bv && this._append`L${e + y * l},${t + y * u}`, this._append`A${i},${i},0,0,${+(u * f > l * p)},${this._x1 = e + b * s},${this._y1 = t + b * c}`;
			}
		}
	}
	arc(e, t, n, r, i, a) {
		if (e = +e, t = +t, n = +n, a = !!a, n < 0) throw Error(`negative radius: ${n}`);
		let o = n * Math.cos(r), s = n * Math.sin(r), c = e + o, l = t + s, u = 1 ^ a, d = a ? r - i : i - r;
		if (this._x1 === null ? this._append`M${c},${l}` : (Math.abs(this._x1 - c) > bv || Math.abs(this._y1 - l) > bv) && this._append`L${c},${l}`, n) {
			if (d < 0 && (d = d % yv + yv), d > xv) this._append`A${n},${n},0,1,${u},${e - o},${t - s}A${n},${n},0,1,${u},${this._x1 = c},${this._y1 = l}`;
			else if (d > bv) {
				let a = e + n * Math.cos(i), o = t + n * Math.sin(i);
				if (d >= vv && this._equal(c, l, a, o)) {
					d /= 2;
					let i = r + d;
					this._append`A${n},${n},0,${+(d >= vv)},${u},${e + n * Math.cos(i)},${t + n * Math.sin(i)}`;
				}
				this._append`A${n},${n},0,${+(d >= vv)},${u},${this._x1 = a},${this._y1 = o}`;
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
Ev.prototype;
// node_modules/d3-shape/dist/d3-shape.mjs
function ey(e) {
	return function() {
		return e;
	};
}
var ty = Math.cos, ny = Math.sin, ry = Math.sqrt, iy = 1e-12, ay = Math.PI;
ay / 2;
var oy = 2 * ay;
function sy(e) {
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
	}, () => new Ev(t);
}
function cy(e) {
	return typeof e == "object" && "length" in e ? e : Array.from(e);
}
function ly(e) {
	this._context = e;
}
ly.prototype = {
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
function uy(e) {
	return new ly(e);
}
function dy(e) {
	return e[0];
}
function fy(e) {
	return e[1];
}
function py(e, t) {
	var n = ey(!0), r = null, i = uy, a = null, o = sy(s);
	e = typeof e == "function" ? e : e === void 0 ? dy : ey(e), t = typeof t == "function" ? t : t === void 0 ? fy : ey(t);
	function s(s) {
		var c, l = (s = cy(s)).length, u, d = !1, f;
		for (r ?? (a = i(f = o())), c = 0; c <= l; ++c) !(c < l && n(u = s[c], c, s)) === d && ((d = !d) ? a.lineStart() : a.lineEnd()), d && a.point(+e(u, c, s), +t(u, c, s));
		if (f) return a = null, f + "" || null;
	}
	return s.x = function(t) {
		return arguments.length ? (e = typeof t == "function" ? t : ey(+t), s) : e;
	}, s.y = function(e) {
		return arguments.length ? (t = typeof e == "function" ? e : ey(+e), s) : t;
	}, s.defined = function(e) {
		return arguments.length ? (n = typeof e == "function" ? e : ey(!!e), s) : n;
	}, s.curve = function(e) {
		return arguments.length ? (i = e, r != null && (a = i(r)), s) : i;
	}, s.context = function(e) {
		return arguments.length ? (e == null ? r = a = null : a = i(r = e), s) : r;
	}, s;
}
function my(e, t, n) {
	var r = null, i = ey(!0), a = null, o = uy, s = null, c = sy(l);
	e = typeof e == "function" ? e : e === void 0 ? dy : ey(+e), t = typeof t == "function" ? t : ey(t === void 0 ? 0 : +t), n = typeof n == "function" ? n : n === void 0 ? fy : ey(+n);
	function l(l) {
		var u, d, f, p = (l = cy(l)).length, m, h = !1, g, _ = Array(p), v = Array(p);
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
		return py().defined(i).curve(o).context(a);
	}
	return l.x = function(t) {
		return arguments.length ? (e = typeof t == "function" ? t : ey(+t), r = null, l) : e;
	}, l.x0 = function(t) {
		return arguments.length ? (e = typeof t == "function" ? t : ey(+t), l) : e;
	}, l.x1 = function(e) {
		return arguments.length ? (r = e == null ? null : typeof e == "function" ? e : ey(+e), l) : r;
	}, l.y = function(e) {
		return arguments.length ? (t = typeof e == "function" ? e : ey(+e), n = null, l) : t;
	}, l.y0 = function(e) {
		return arguments.length ? (t = typeof e == "function" ? e : ey(+e), l) : t;
	}, l.y1 = function(e) {
		return arguments.length ? (n = e == null ? null : typeof e == "function" ? e : ey(+e), l) : n;
	}, l.lineX0 = l.lineY0 = function() {
		return u().x(e).y(t);
	}, l.lineY1 = function() {
		return u().x(e).y(n);
	}, l.lineX1 = function() {
		return u().x(r).y(t);
	}, l.defined = function(e) {
		return arguments.length ? (i = typeof e == "function" ? e : ey(!!e), l) : i;
	}, l.curve = function(e) {
		return arguments.length ? (o = e, a != null && (s = o(a)), l) : o;
	}, l.context = function(e) {
		return arguments.length ? (e == null ? a = s = null : s = o(a = e), l) : a;
	}, l;
}
(function(e) {
	function t(t) {
		return new hy(e(t));
	}
	return t._curve = e, t;
})(uy);
function hy(e) {
	this._curve = e;
}
hy.prototype = {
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
}, ry(3), ry(1 / 3) * 2;
var gy = ny(ay / 10) / ny(7 * ay / 10);
ny(oy / 10) * gy, -ty(oy / 10) * gy, ry(3), ry(3), ry(3) / 2, (1 / ry(12) / 2 + 1) * 3;
function _y() {}
function vy(e, t, n) {
	e._context.bezierCurveTo((2 * e._x0 + e._x1) / 3, (2 * e._y0 + e._y1) / 3, (e._x0 + 2 * e._x1) / 3, (e._y0 + 2 * e._y1) / 3, (e._x0 + 4 * e._x1 + t) / 6, (e._y0 + 4 * e._y1 + n) / 6);
}
function yy(e) {
	this._context = e;
}
yy.prototype = {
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
			case 3: vy(this, this._x1, this._y1);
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
			default: vy(this, e, t);
		}
		this._x0 = this._x1, this._x1 = e, this._y0 = this._y1, this._y1 = t;
	}
};
function by(e, t) {
	this._basis = new yy(e), this._beta = t;
}
by.prototype = {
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
		return t === 1 ? new yy(e) : new by(e, t);
	}
	return n.beta = function(t) {
		return e(+t);
	}, n;
})(.85);
function xy(e, t, n) {
	e._context.bezierCurveTo(e._x1 + e._k * (e._x2 - e._x0), e._y1 + e._k * (e._y2 - e._y0), e._x2 + e._k * (e._x1 - t), e._y2 + e._k * (e._y1 - n), e._x2, e._y2);
}
function Sy(e, t) {
	this._context = e, this._k = (1 - t) / 6;
}
Sy.prototype = {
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
			case 3: xy(this, this._x1, this._y1);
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
			default: xy(this, e, t);
		}
		this._x0 = this._x1, this._x1 = this._x2, this._x2 = e, this._y0 = this._y1, this._y1 = this._y2, this._y2 = t;
	}
}, (function e(t) {
	function n(e) {
		return new Sy(e, t);
	}
	return n.tension = function(t) {
		return e(+t);
	}, n;
})(0);
function Cy(e, t) {
	this._context = e, this._k = (1 - t) / 6;
}
Cy.prototype = {
	areaStart: _y,
	areaEnd: _y,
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
			default: xy(this, e, t);
		}
		this._x0 = this._x1, this._x1 = this._x2, this._x2 = e, this._y0 = this._y1, this._y1 = this._y2, this._y2 = t;
	}
}, (function e(t) {
	function n(e) {
		return new Cy(e, t);
	}
	return n.tension = function(t) {
		return e(+t);
	}, n;
})(0);
function wy(e, t) {
	this._context = e, this._k = (1 - t) / 6;
}
wy.prototype = {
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
			default: xy(this, e, t);
		}
		this._x0 = this._x1, this._x1 = this._x2, this._x2 = e, this._y0 = this._y1, this._y1 = this._y2, this._y2 = t;
	}
}, (function e(t) {
	function n(e) {
		return new wy(e, t);
	}
	return n.tension = function(t) {
		return e(+t);
	}, n;
})(0);
function Ty(e, t, n) {
	var r = e._x1, i = e._y1, a = e._x2, o = e._y2;
	if (e._l01_a > iy) {
		var s = 2 * e._l01_2a + 3 * e._l01_a * e._l12_a + e._l12_2a, c = 3 * e._l01_a * (e._l01_a + e._l12_a);
		r = (r * s - e._x0 * e._l12_2a + e._x2 * e._l01_2a) / c, i = (i * s - e._y0 * e._l12_2a + e._y2 * e._l01_2a) / c;
	}
	if (e._l23_a > iy) {
		var l = 2 * e._l23_2a + 3 * e._l23_a * e._l12_a + e._l12_2a, u = 3 * e._l23_a * (e._l23_a + e._l12_a);
		a = (a * l + e._x1 * e._l23_2a - t * e._l12_2a) / u, o = (o * l + e._y1 * e._l23_2a - n * e._l12_2a) / u;
	}
	e._context.bezierCurveTo(r, i, a, o, e._x2, e._y2);
}
function Ey(e, t) {
	this._context = e, this._alpha = t;
}
Ey.prototype = {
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
			default: Ty(this, e, t);
		}
		this._l01_a = this._l12_a, this._l12_a = this._l23_a, this._l01_2a = this._l12_2a, this._l12_2a = this._l23_2a, this._x0 = this._x1, this._x1 = this._x2, this._x2 = e, this._y0 = this._y1, this._y1 = this._y2, this._y2 = t;
	}
}, (function e(t) {
	function n(e) {
		return t ? new Ey(e, t) : new Sy(e, 0);
	}
	return n.alpha = function(t) {
		return e(+t);
	}, n;
})(.5);
function e2(e, t) {
	this._context = e, this._alpha = t;
}
e2.prototype = {
	areaStart: _y,
	areaEnd: _y,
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
			default: Ty(this, e, t);
		}
		this._l01_a = this._l12_a, this._l12_a = this._l23_a, this._l01_2a = this._l12_2a, this._l12_2a = this._l23_2a, this._x0 = this._x1, this._x1 = this._x2, this._x2 = e, this._y0 = this._y1, this._y1 = this._y2, this._y2 = t;
	}
}, (function e(t) {
	function n(e) {
		return t ? new e2(e, t) : new Cy(e, 0);
	}
	return n.alpha = function(t) {
		return e(+t);
	}, n;
})(.5);
function t2(e, t) {
	this._context = e, this._alpha = t;
}
t2.prototype = {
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
			default: Ty(this, e, t);
		}
		this._l01_a = this._l12_a, this._l12_a = this._l23_a, this._l01_2a = this._l12_2a, this._l12_2a = this._l23_2a, this._x0 = this._x1, this._x1 = this._x2, this._x2 = e, this._y0 = this._y1, this._y1 = this._y2, this._y2 = t;
	}
}, (function e(t) {
	function n(e) {
		return t ? new t2(e, t) : new wy(e, 0);
	}
	return n.alpha = function(t) {
		return e(+t);
	}, n;
})(.5);
function n2(e) {
	return e < 0 ? -1 : 1;
}
function r2(e, t, n) {
	var r = e._x1 - e._x0, i = t - e._x1, a = (e._y1 - e._y0) / (r || i < 0 && -0), o = (n - e._y1) / (i || r < 0 && -0), s = (a * i + o * r) / (r + i);
	return (n2(a) + n2(o)) * Math.min(Math.abs(a), Math.abs(o), .5 * Math.abs(s)) || 0;
}
function i2(e, t) {
	var n = e._x1 - e._x0;
	return n ? (3 * (e._y1 - e._y0) / n - t) / 2 : t;
}
function a2(e, t, n) {
	var r = e._x0, i = e._y0, a = e._x1, o = e._y1, s = (a - r) / 3;
	e._context.bezierCurveTo(r + s, i + s * t, a - s, o - s * n, a, o);
}
function o2(e) {
	this._context = e;
}
o2.prototype = {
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
			case 3: a2(this, this._t0, i2(this, this._t0));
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
					this._point = 3, a2(this, i2(this, n = r2(this, e, t)), n);
					break;
				default: a2(this, this._t0, n = r2(this, e, t));
			}
			this._x0 = this._x1, this._x1 = e, this._y0 = this._y1, this._y1 = t, this._t0 = n;
		}
	}
}, Object.create(o2.prototype).point = function(e, t) {
	o2.prototype.point.call(this, t, e);
};
function s2(e) {
	return new o2(e);
}
// src/lib/context-river/reported-input.ts
function c2(e, t) {
	if (e.analysis.displayWeightUnit === "unavailable" || t.stopReason?.endsWith("-aggregate") || t.reportedUsageCompleteness !== "complete") return null;
	let n = t.reportedPromptTokens, r = t.tokenAnalysis.calculatedVisibleTokens;
	return n === null || r === null || !t.tokenizationProfileId || !Number.isSafeInteger(n) || n < 0 || !Number.isSafeInteger(r) || r < 0 ? null : {
		callIndex: t.index,
		reconstructed: r,
		reported: n,
		gap: Math.max(0, n - r)
	};
}
function l2(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let r of t) {
		let t = e.callByIndex.get(r.callIndex), i = t ? c2(e, t) : null;
		!i || !Number.isSafeInteger(r.totalDisplayWeight) || r.totalDisplayWeight < 0 || r.totalDisplayWeight !== i.reconstructed || n.set(i.callIndex, i);
	}
	return n;
}
function u2(e) {
	let t = [], n = null, r = 0;
	for (let i of e.analysis.modelCalls) {
		let a = c2(e, i);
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
function d2(e, t, n, r, i = /* @__PURE__ */ new Set()) {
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
	let s = n.height - n.margin.bottom, c = Math.max(0, s - n.margin.top), l = (e) => s - c * e / Math.max(1, r), u = py().x((e) => e.x).y((e) => l(e.reported)).curve(uy), d = my().x((e) => e.x).y0(s).y1((e) => l(e.reported)).curve(uy);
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
function f2(e, t) {
	if (new Set(e).size !== e.length) throw new $(`Duplicate ${t}`);
}
function p2(e, t) {
	if (e !== null && (!Number.isSafeInteger(e) || e < 0)) throw new $(`${t} is not a safe non-negative integer`);
}
// src/lib/reconstruction.ts
var m2 = "Showing what the chat session file recorded. Per-call timing and detailed token usage are unavailable; system prompt and tool definition details may be incomplete.", h2 = {
	traceRecordsUnavailable: {
		title: "No matching call traces",
		detail: m2
	},
	traceRecordsIncomplete: {
		title: "Some calls have no matching trace",
		detail: "For those calls, the chat session file supplies what it recorded. Timing and detailed token usage are unavailable, and system prompt and tool definition details may be incomplete."
	},
	traceRecordsUnreadable: {
		title: "Could not read the VS Code Copilot Chat trace database",
		detail: m2
	}
};
function g2(e) {
	let t = e.reconstruction?.explanationCodes ?? [];
	for (let e of [
		"traceRecordsUnreadable",
		"traceRecordsUnavailable",
		"traceRecordsIncomplete"
	]) if (t.includes(e)) return {
		...h2[e],
		unreadable: e === "traceRecordsUnreadable"
	};
	return null;
}
var _2 = {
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
	traceRecordsIncomplete: h2.traceRecordsIncomplete.title + ". " + h2.traceRecordsIncomplete.detail,
	traceRecordsUnavailable: h2.traceRecordsUnavailable.title + ". Showing what the chat session file recorded. Per-call timing and detailed token usage are unavailable; system prompt and tool definition details may be incomplete.",
	traceRecordsUnreadable: h2.traceRecordsUnreadable.title + ". Showing what the chat session file recorded. Per-call timing and detailed token usage are unavailable; system prompt and tool definition details may be incomplete.",
	subagentCallsNotShown: "Subagents' model calls are recorded in the session's file but are not shown.",
	repairedCompactionLink: "A compaction marker named a later or missing record as its predecessor; the conversation was continued from the record before the marker."
};
function v2(e) {
	let t = e.reconstruction;
	if (t !== void 0 && (!t || t.status !== "partial" || !Array.isArray(t.explanationCodes) || t.explanationCodes.length === 0 || t.explanationCodes.length > 32 || t.explanationCodes.some((e) => typeof e != "string" || !Object.prototype.hasOwnProperty.call(_2, e)) || new Set(t.explanationCodes).size !== t.explanationCodes.length)) throw new $("Analysis has invalid source reconstruction coverage");
}
// src/lib/estimate-quality.ts
var y2 = .02, b2 = .1, x2 = {
	modelTokenizer: "Tokens are counted with the model's own tokenizer.",
	apiSerializationEstimate: "Tokens are counted with a reconstruction of the model's tokenizer, and the request format around them is estimated.",
	characterHeuristic: "Some tokens are estimated from character counts."
}, S2 = {
	tokenizationDisabled: "Token counting is turned off for this server.",
	"one-or-more-context-items-unavailable": "Some context items have no content to count."
};
function C2(e) {
	let { session: t } = e.analysis;
	if (t.reconciliationComparableCalls > 0 && t.medianAbsoluteResidualPercent !== null) {
		let e = t.medianAbsoluteResidualPercent;
		return {
			share: e,
			lead: `On median, the River's totals differ from the input the provider reported by ${rh(e)}, across ${Q(t.reconciliationComparableCalls)} calls.`
		};
	}
	let n = u2(e);
	if (n.medianGapShare === null) return null;
	let r = n.maximumGap === null ? "" : ` The largest gap is ${Z(n.maximumGap)} tokens.`;
	return {
		share: n.medianGapShare,
		lead: `On median, the River's totals differ from the input the provider reported by ${rh(n.medianGapShare)}, across ${Q(n.comparedCalls)} calls.${r}`
	};
}
function w2(e) {
	let [t, ...n] = e.modelCalls;
	return !t || n.length === 0 ? /* @__PURE__ */ new Set() : new Set(t.tokenAnalysis.explanationCodes.filter((e) => n.every((t) => t.tokenAnalysis.explanationCodes.includes(e))));
}
function T2(e, t) {
	return e === "heuristicTokenizer" || e === "estimatedProviderSerialization" || e === "knownFramingOverheadAvailable" ? !0 : e === "missingSystemPrompt" || e === "missingToolDefinitions" ? t.contextItems.some((e) => e.kind === "unrecordedContext") || (t.reconstruction?.explanationCodes ?? []).some((e) => e.startsWith("missingHistorical")) : !1;
}
function E2(e) {
	let { analysis: t } = e, { tokenAnalysis: n } = t, r = (t.reconstruction?.explanationCodes ?? []).map((e) => _2[e]).filter((e) => !!e);
	if (t.displayWeightUnit === "unavailable") {
		let e = S2[n.fallbackReason ?? ""];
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
		let t = x2[e];
		t && r.push(t);
	}
	for (let e of w2(t)) {
		let n = cg(e);
		n && !T2(e, t) && r.push(`${n.title}.${n.impact ? ` ${n.impact}` : ""}`);
	}
	let o = C2(e), s, c;
	if (o) s = o.share <= y2 ? "good" : o.share <= b2 ? "partial" : "rough", c = o.lead;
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
var e4 = {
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
function t4(e) {
	return typeof e == "string" && Object.prototype.hasOwnProperty.call(e4, e) ? e4[e] : void 0;
}
function n4(e, t) {
	if (!e || e.usage.placeholder || !function(e, t) {
		return e.economics.cacheReadMeasured ?? ((e.usage.cacheRead ?? 0) > 0 || t === "pi" || t === "claude-code");
	}(e, t)) return null;
	let { cacheReadRatio: n, promptTokens: r, usageCompleteness: i, policyId: a } = e.economics, o = e.usage.cacheRead;
	return !t4(a) || i !== "complete" || !r || r < 0 || n == null || !Number.isFinite(n) || o == null || o < 0 || o > r || o === 0 != (n === 0) ? null : {
		ratio: n,
		reads: o,
		prompt: r
	};
}
function r4(e, t, n) {
	let r = e?.economics.cacheRatioDiscontinuity;
	return r && n4(e, t) && n4(n.get(r.previousCallIndex), t) ? r : null;
}
function i4(e) {
	return e > 0 && e < 5e-4 ? "<0.1%" : function(e) {
		return `${(e * 100).toFixed(1)}%`;
	}(e);
}
// src/lib/cost-basis.ts
var a4 = "$0 usually means the agent had no price for the model, such as on a subscription login.", o4 = {
	piModelRates: {
		label: "Cost recorded by Pi",
		totalLabel: "Total cost recorded by Pi",
		promptLabel: "Input cost recorded by Pi",
		componentPrefix: "Pi-rate",
		basisLabel: "Configured Pi model rates",
		note: `Pi records cost using its configured model rates. ${a4}`
	},
	sourceModelRates: {
		label: "Cost recorded by the agent",
		totalLabel: "Total cost recorded by the agent",
		promptLabel: "Input cost recorded by the agent",
		componentPrefix: "Agent rate",
		basisLabel: "Model rates set by the agent",
		note: `The agent records cost using its configured model rates. ${a4}`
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
}, s4 = {
	...o4.unknown,
	basisLabel: "None: Claude Code records no cost",
	note: "Claude Code records token usage but no cost for each call, so costs are calculated from the price table."
}, c4 = {
	...o4.unknown,
	basisLabel: "None: Codex records no cost",
	note: "Codex records token usage but no cost for each call, so costs are calculated from the price table."
}, l4 = {
	...o4.unknown,
	label: "Cost recorded by VS Code Copilot Chat",
	totalLabel: "Total cost recorded by VS Code Copilot Chat",
	basisLabel: "Copilot credits, at $0.01 a credit",
	note: "VS Code Copilot Chat records what it charged for each call in credits, in its trace database, and for each request in the session file. Calls without a record are priced from the price table."
}, u4 = {
	...l4,
	label: "Cost recorded by Copilot app and CLI",
	totalLabel: "Total cost recorded by Copilot app and CLI",
	note: "Copilot app and CLI record what they charged for each call in credits, in the session file. Calls without a record are priced from the price table."
};
function d4(e, t) {
	return t === "claude-code" ? s4 : t === "codex" ? c4 : t === "vscode-copilot" ? l4 : t === "copilot" ? u4 : o4[e] ?? o4.unknown;
}
function f4(e) {
	return e === "pi";
}
// src/lib/economics.ts
var p4 = {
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
function m4(e, t = "piModelRates", n = "pi") {
	if (e === "unknownCostBasis" && n === "claude-code") return {
		title: "Claude Code records no cost",
		impact: d4(t, n).note
	};
	if (e === "piModelRateCostBasis" || e === "sourceModelRateCostBasis" || e === "providerReportedCostBasis" || e === "unknownCostBasis") return t === "unknown" ? { title: "Cost basis is not identified" } : t === "providerReported" ? { title: "Cost was reported by the provider" } : {
		title: `Cost basis: ${d4(t).basisLabel}`,
		impact: a4
	};
	if (!Object.prototype.hasOwnProperty.call(p4, e)) return null;
	let r = p4[e];
	if (e === "cacheWriteNotRetainedByPi" && !f4(n)) return {
		title: "The agent did not record cache writes separately",
		impact: "The agent does not report cache writes separately. The zero in the log does not mean there were no writes."
	};
	if (e === "piCostComponentsIncomplete" || e === "piCostMissing" || e === "piCostTotalDiffersFromComponents") {
		let n = d4(t), i = n.label;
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
var h4 = {
	pi: ["Pi"],
	opencode: ["OpenCode"],
	"claude-code": ["Claude Code"],
	codex: ["Codex"],
	copilot: ["Copilot app and CLI", "Copilot"],
	"vscode-copilot": ["VS Code Copilot Chat", "VS Code Copilot"]
};
function g4(e) {
	return (e !== void 0 && Object.prototype.hasOwnProperty.call(h4, e) ? h4[e] : void 0)?.[0] ?? "the agent";
}
// src/lib/cost-assessment.ts
function _4(e, t) {
	return ["claude-code", "codex"].includes(t) && e.classificationRule === "billingModeTable";
}
function v4(e, t) {
	if (e.kind === "apiEquivalent" && _4(e, t)) return "API rate";
	switch (e.kind) {
		case "recorded": return "Recorded";
		case "estimated": return "Estimated";
		case "apiEquivalent": return "Covered by a subscription";
		case "free": return "Free";
		default: return "Unknown";
	}
}
function y4(e, t, n) {
	let r = n(e), i = t === null ? r : n(t);
	return r === i ? r : `${r}–${i}`;
}
function b4(e) {
	return e.amount === null ? "Unknown" : y4(e.amount, e.amountHigh, th);
}
function x4(e) {
	return e.low === null ? "Unknown" : y4(e.low, e.high, nh);
}
var S4 = new Intl.DateTimeFormat("en-AU", {
	day: "numeric",
	month: "short",
	year: "numeric",
	timeZone: "UTC"
}), C4 = {
	documented: "date from the provider",
	firstObserved: "date first seen on the provider's pricing page",
	modelsDevCommit: "date recorded by models.dev, which may lag the provider"
};
function w4(e) {
	let t = e.rate;
	if (!t) return null;
	let n = t.validFrom ? `from ${S4.format(new Date(t.validFrom))}` : "its first listed rate";
	return `${e.kind === "apiEquivalent" ? `${t.provider} API rate` : `${t.provider} rate`} for ${t.model}, ${n} (${C4[t.startBasis]})`;
}
function T4(e, t) {
	return e.kind === "recorded" || e.recordedByHarness === null || e.amount !== null && e.amountHigh === null && e.recordedByHarness === e.amount ? null : `Recorded by ${g4(t)}: ${th(e.recordedByHarness)}`;
}
function E4(e, t) {
	let n = g4(t);
	switch (e.classificationRule) {
		case "recordedCost": return t === "vscode-copilot" || t === "copilot" ? `Billed per token; this is what ${n} recorded charging, in credits at $0.01 each.` : `Billed per token; this is the cost ${n} recorded.`;
		case "billingModeTable": return _4(e, t) ? `At ${t === "codex" ? "OpenAI" : "Anthropic"}'s API rate.` : e.billingMode === "subscription" ? "This provider is covered by a subscription, so this is what the call would have cost at the API rate." : e.kind === "free" ? "Billed per token, and the provider listed this model as free at the time." : `Billed per token. ${n} recorded no cost, so it is estimated at the provider's rate.`;
		case "opencodeZeroWithListedPrice": return "OpenCode recorded $0 although OpenAI listed a price, which happens when OpenCode signs in with a ChatGPT plan. Treated as a subscription: this is what the call would have cost at the API rate.";
		case "perTokenDefault": return e.kind === "free" ? "The provider listed this model as free at the time." : `${n} recorded no cost, so it is estimated at the provider's rate.`;
		case "failedAttempt": return "The attempt failed; its recorded zeros are not a measurement, so no cost is shown.";
		case "missingTime": return "The call has no time to choose a price by.";
		case "noPrice": return "No price is known for this model at the time.";
		case "missingUsage": return "Token counts needed to estimate the cost were not recorded.";
	}
}
var e3 = "A range because the agent did not record whether its output count already includes reasoning tokens.";
function t3(e, t) {
	let n = new Set(t.map(({ costAssessment: e }) => e.kind)), r = n.has("recorded"), i = n.has("estimated"), a = n.has("apiEquivalent"), o = i || a, s = o && !r ? "Estimated cost (USD)" : "Cost (USD)", c = [];
	if (r) {
		if (e === "copilot" || e === "vscode-copilot") c.push("Highwater values recorded Copilot credits at US$0.01 each.");
		else {
			let t = g4(e);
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
function n3(e) {
	let t = e.filter((e) => e.calls > 0), n = (e) => t.length && t.every((t) => t[e] !== null) ? t.reduce((t, n) => t + n[e], 0) : null;
	return {
		low: n("low"),
		high: n("high"),
		calls: t.reduce((e, t) => e + t.calls, 0)
	};
}
function r3(e, t = !1) {
	let n = n3([e.billed, e.apiEquivalent]);
	return n.calls === 0 ? null : {
		amount: n.low,
		value: x4(n),
		note: ((e) => `${e.toLocaleString("en-AU")} call${e === 1 ? "" : "s"}`)(n.calls),
		split: e.billed.calls > 0 && e.apiEquivalent.calls > 0 ? `${x4(e.billed)} ${t ? "for per-token calls (includes estimates)" : "billed per token"} · ${x4(e.apiEquivalent)} covered by a subscription` : null
	};
}
function i3(e) {
	let t = [];
	return e.unknownCalls > 0 && t.push(`${e.unknownCalls.toLocaleString("en-AU")} call${e.unknownCalls === 1 ? "" : "s"} without a price`), e.failedAttemptCalls > 0 && t.push(`${e.failedAttemptCalls.toLocaleString("en-AU")} failed attempt${e.failedAttemptCalls === 1 ? "" : "s"} not counted`), t.length ? t.join(" · ") : null;
}
// src/lib/recorded-usage.ts
var a3 = {
	includesReasoning: "Recorded output includes reasoning",
	excludesReasoning: "Recorded output excludes reasoning",
	unknown: "Output/reasoning overlap not established"
};
function o3(e) {
	let { recordedCalls: t, failedAttemptCalls: n, missingCalls: r } = e, i = t + n + r;
	if (i === 0 || t === i) return null;
	let a = [`${Q(t)} of ${Q(i)} calls`];
	return n > 0 && a.push(`${Q(n)} failed attempt${n === 1 ? "" : "s"} not recorded`), a.join(" · ");
}
// src/lib/components/ItemContribution.svelte
var s3 = /* @__PURE__ */ W("<span class=\"track svelte-jx5fif\" aria-hidden=\"true\"><span class=\"fill svelte-jx5fif\"></span></span>"), c3 = /* @__PURE__ */ W("<span class=\"unknown svelte-jx5fif\" aria-hidden=\"true\">Share unavailable</span>"), l3 = /* @__PURE__ */ W("<span><!> <span class=\"detail svelte-jx5fif\"> </span></span>"), u3 = {
	hash: "svelte-jx5fif",
	code: ".track.svelte-jx5fif {display:block;height:3px;margin-top:6px;overflow:hidden;border-radius:var(--radius-small);background:var(--separator);}.fill.svelte-jx5fif {display:block;height:100%;background:var(--secondary);}.unknown.svelte-jx5fif,\n  .detail.svelte-jx5fif {display:block;margin-top:5px;color:var(--secondary);font-size:var(--text-xs);font-weight:normal;}.detail.svelte-jx5fif {display:none;}button:focus .detail.svelte-jx5fif {display:block;}"
};
function d3(e, t) {
	ft(t, !0), ed(e, u3);
	var n = l3(), r = L(n), i = (e) => {
		var n = s3(), r = L(n);
		let i;
		M(n), V(() => i = ad(r, "", i, { width: `${t.value.share * 100}%` })), G(e, n);
	}, a = (e) => {
		G(e, c3());
	};
	q(r, (e) => {
		t.value.share === null ? e(a, -1) : e(i);
	});
	var o = B(r, 2), s = z(o, !0);
	M(n), V(() => {
		Y(o, "id", t.descriptionId), K(s, t.value.detail);
	}), G(e, n), pt();
}
// src/lib/context-river/economics-track.ts
var f3 = {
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
}, p3 = [
	"cacheRead",
	"cacheWrite",
	"fresh",
	"uncached",
	"nonRead"
];
function m3(e, t) {
	return `Cache-read share ${e.direction === "drop" ? "dropped" : "rose"} from ${i4(e.previousRatio)} on call ${e.previousCallIndex} to ${i4(e.currentRatio)} on call ${t}`;
}
function h3(e) {
	return `${(e.delta * 100).toFixed(1)} percentage points`;
}
function g3(e, t = e.modelCalls.map((t) => _3(t, e))) {
	let n = [...new Set(e.modelCalls.map((e) => e.economics.policyId).filter((e) => e !== null && t4(e) !== void 0))], r = new Map(t.map((e) => [e.callIndex, e])), i = p3.flatMap((t) => {
		let i = n.filter((e) => {
			let n = t4(e);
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
			label: f3[t].label,
			shortLabel: f3[t].shortLabel,
			applicablePolicyIds: i,
			availability: p,
			completeCalls: s,
			applicableCalls: o,
			note: m
		}];
	}), a = [], o = e.modelCalls.filter((e) => e.economics.policyId === null || e.economics.usageCompleteness === "unsupported").length;
	n.length === 0 ? a.push("No supported provider/API cache policy is available for this session.") : o > 0 && a.push(`${o} call${o === 1 ? "" : "s"} lack a supported cache interpretation; raw call details remain available.`), n.some((e) => t4(e)?.cacheWriteStatus === "notReported") && a.push("Chat Completions does not report cache writes separately; its input series is labeled uncached."), n.some((e) => t4(e)?.cacheWriteStatus === "notRetainedByPi") && a.push(f4(e.session.source) ? "Read-only Responses policies: non-cache-read input may include writes; the audited Pi policy does not establish the write/fresh split." : "Read-only Responses policies: non-cache-read input may include writes; the source policy does not establish the write/fresh split.");
	let s = n.length > 1;
	return s && a.unshift("Categories vary by model/API."), {
		categories: i,
		applicablePolicyIds: n,
		mixedPolicy: s,
		summary: n.length === 0 ? "Cache categories unavailable under the retained provider/API policy." : s ? "Categories vary by model/API." : "Categories follow the audited provider/API policy.",
		notes: a
	};
}
function _3(e, t, n) {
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
	let c = t4(r.policyId);
	if (!c) return i("unsupported", "Cache policy unsupported; raw fields remain in call details.");
	let l = t.session.source;
	if (e.usage.placeholder || r.promptTokens !== 0 && !n4(e, l)) return i("partial", "Cache-read share unavailable. See call details for recorded usage.");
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
	} else d = c.cacheWriteStatus === "notReported" ? "The audited Chat Completions target does not report a separate cache-write bucket." : f4(t.session.source) ? "Non-cache-read input may include writes; Pi does not retain the write/fresh split." : "This total may include cache writes. The agent does not record how much is fresh input.";
	let f = c.inputCategory;
	u.push({
		kind: f,
		label: f3[f].label,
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
		discontinuity: n ? r4(e, l, n) : null
	};
}
function v3(e) {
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
function y3(e, t) {
	let n = e.analysis.modelCalls, r = t ? n.findIndex((e) => e.index === t.index) : -1;
	return {
		added: b3(e, t?.addedItemIds ?? [], t),
		dropped: b3(e, t?.droppedItemIds ?? [], n[r - 1] ?? null)
	};
}
function b3(e, t, n) {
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
function x3({ baseline: e, items: t, total: n, complete: r, completeTotalOverflowed: i }, a) {
	return new Map(Array.from(t, ([t, { tokens: o, partial: s }]) => {
		let c = r && n !== null && n > 0 && o !== null ? o / n : null, l = o === null ? "Token estimate unknown" : `${s ? "Partial estimate" : "Estimated"} ${Q(o)} tokens`, u = o === null ? "item estimate unavailable" : i ? `${a} token total exceeds supported numeric range` : r ? `${a} token total is zero` : `${a} token total incomplete or unavailable`;
		return [t, {
			share: c,
			detail: c === null ? `${l}; share unavailable${e ? ` for call ${e.index} (${u})` : " (no previous call)"}` : `${l}; ${rh(c)} of estimated ${a} tokens (call ${e.index})`
		}];
	}));
}
function S3(e, t) {
	return e.map((e, n) => ({
		id: e,
		position: n,
		tokens: t.get(e)?.tokens ?? null
	})).sort((e, t) => (t.tokens ?? -1) - (e.tokens ?? -1) || e.position - t.position).map((e) => e.id);
}
// src/lib/components/tool-summary.ts
function C3(e) {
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
var w3 = "The rate is reported output, including reasoning, over that time.";
function T3(e, t) {
	switch (e) {
		case "vscode-copilot-trace-spans": return `From when VS Code Copilot Chat sent the request to the end of the response, according to its trace. ${w3}`;
		case "copilot-usage-duration": return `From the request to the end of the response, as recorded by Copilot app and CLI. ${w3}`;
		case "pi-message-timestamps": return `From Pi starting the response to recording it, including waiting and retries. ${w3}`;
		default: return t ? "Response time and output rate require timing from the VS Code Copilot Chat trace, not the chat session file." : "Response time and output rate are unavailable for this call.";
	}
}
function E3(e) {
	if (e === null) return "Unavailable";
	if (e < 1e3) return `${e.toLocaleString()} ms`;
	if (e < 6e4) return `${(e / 1e3).toLocaleString(void 0, { maximumFractionDigits: 2 })} s`;
	let t = Math.round(e / 1e3);
	return `${Math.floor(t / 60).toLocaleString()}m ${(t % 60).toLocaleString()}s`;
}
// src/lib/components/ThreadMentionText.svelte
var e6 = /* @__PURE__ */ W("<button type=\"button\" class=\"svelte-1uh0k51\"> </button>"), t6 = {
	hash: "svelte-1uh0k51",
	code: "button.svelte-1uh0k51 {border:0;padding:0;background:none;color:var(--accent);font:inherit;cursor:pointer;text-decoration:underline;}"
};
function n6(e, t) {
	ft(t, !0), ed(e, t6);
	let n = () => _f(a, "$labels", r), [r, i] = vf(), { labels: a, openThread: o } = Cf();
	var s = bl();
	J(R(s), 1, () => wf(t.text, n()), fu, (e, t) => {
		var n = bl(), r = R(n), i = (e) => {
			var n = e6(), r = z(n, !0);
			V(() => {
				Y(n, "title", H(t).id), K(r, H(t).text);
			}), U("click", n, () => o?.(H(t).id)), G(e, n);
		}, a = (e) => {
			var n = yl();
			V(() => K(n, H(t).text)), G(e, n);
		};
		q(r, (e) => {
			H(t).id ? e(i) : e(a, -1);
		}), G(e, n);
	}), G(e, s), pt(), i();
}
cl(["click"]);
// src/lib/components/TurnDetails.svelte
var r6 = /* @__PURE__ */ W("<span class=\"status-group svelte-1nxhbxv\"><span class=\"status svelte-1nxhbxv\"> </span> <!></span>"), i6 = /* @__PURE__ */ W("<span> </span>"), a6 = /* @__PURE__ */ W("<button class=\"toggle-prompt svelte-1nxhbxv\"> </button>"), o6 = /* @__PURE__ */ W("<button class=\"prompt svelte-1nxhbxv\" title=\"Show the message that started this turn\"><!></button> <!> <span class=\"sr-only\">Show the message that started this turn</span>", 1), s6 = /* @__PURE__ */ W("<p class=\"prompt svelte-1nxhbxv\"> </p>"), c6 = /* @__PURE__ */ W("<p class=\"preview svelte-1nxhbxv\"><!></p>"), l6 = /* @__PURE__ */ W("<p class=\"note svelte-1nxhbxv\">Some model calls are recorded together, so the exact count is unavailable.</p>"), u6 = /* @__PURE__ */ W("<div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Failed tool calls</dt> <dd class=\"svelte-1nxhbxv\"> </dd></div>"), d6 = /* @__PURE__ */ W("<p class=\"note svelte-1nxhbxv\">No calls have a recorded cost or a usable price.</p>"), f6 = /* @__PURE__ */ W("<p class=\"note svelte-1nxhbxv\"> </p>"), p6 = /* @__PURE__ */ W("<p class=\"note svelte-1nxhbxv\">Output tokens were not recorded.</p>"), m6 = /* @__PURE__ */ W("<details class=\"whole-turn svelte-1nxhbxv\"><summary class=\"svelte-1nxhbxv\"> </summary> <dl class=\"svelte-1nxhbxv\"><div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Cost</dt> <dd class=\"svelte-1nxhbxv\"> </dd></div> <div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Input</dt> <dd class=\"svelte-1nxhbxv\"> </dd></div> <div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Output tokens</dt> <dd class=\"svelte-1nxhbxv\"> </dd></div> <!></dl> <!> <!> <!> <!> <!> <!></details>"), h6 = /* @__PURE__ */ W("<span class=\"track svelte-1nxhbxv\" aria-hidden=\"true\"><span class=\"marker svelte-1nxhbxv\"></span></span>"), g6 = /* @__PURE__ */ W("<section class=\"turn svelte-1nxhbxv\" aria-label=\"Turn\"><div class=\"heading svelte-1nxhbxv\"><h4 class=\"svelte-1nxhbxv\">Turn</h4> <!></div> <!> <!> <dl class=\"svelte-1nxhbxv\"><div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Elapsed<!></dt> <dd> </dd></div> <div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\"> </dt> <dd class=\"svelte-1nxhbxv\"> </dd></div> <div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Tool calls</dt> <dd class=\"svelte-1nxhbxv\"> </dd></div></dl> <!> <!> <p class=\"position svelte-1nxhbxv\"><span class=\"position-label svelte-1nxhbxv\"> </span> <!></p></section>"), _6 = {
	hash: "svelte-1nxhbxv",
	code: ".whole-turn.svelte-1nxhbxv {margin-block-start:0.5rem;}.whole-turn.svelte-1nxhbxv > summary:where(.svelte-1nxhbxv) {cursor:pointer;font-size:0.8rem;}.whole-turn.svelte-1nxhbxv dd:where(.svelte-1nxhbxv) {overflow-wrap:anywhere;}.turn.svelte-1nxhbxv {border-block-start:1px solid var(--separator);margin-block-start:0.75rem;padding-block-start:0.75rem;}.heading.svelte-1nxhbxv {display:flex;align-items:center;justify-content:space-between;gap:0.4rem;}.status-group.svelte-1nxhbxv {display:inline-flex;align-items:center;gap:0.25rem;}h4.svelte-1nxhbxv,\n  p.svelte-1nxhbxv {margin:0;}.status.svelte-1nxhbxv,\n  .note.svelte-1nxhbxv,\n  dt.svelte-1nxhbxv {font-size:0.75rem;color:var(--muted);}.prompt.svelte-1nxhbxv {margin-block-start:0.4rem;overflow-wrap:anywhere;}.typed.svelte-1nxhbxv {display:block;white-space:pre-wrap;}.typed.collapsed.svelte-1nxhbxv {display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;line-clamp:3;overflow:hidden;}.toggle-prompt.svelte-1nxhbxv {display:block;}button.prompt.svelte-1nxhbxv {border:0;padding:0;background:none;color:inherit;font:inherit;text-align:start;cursor:pointer;}button.prompt.svelte-1nxhbxv:hover,\n  button.prompt.svelte-1nxhbxv:focus-visible {background-color:var(--surface-raised);text-decoration:underline;}button.prompt.svelte-1nxhbxv:focus-visible {outline:2px solid var(--accent);outline-offset:3px;}.preview.svelte-1nxhbxv {display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;white-space:pre-line;color:var(--muted);margin-block-start:0.4rem;}dl.svelte-1nxhbxv {display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:0.4rem;margin:0.5rem 0;}dl.svelte-1nxhbxv > div:where(.svelte-1nxhbxv) {display:flex;flex-direction:column;justify-content:space-between;}dt.svelte-1nxhbxv {display:flex;align-items:center;}dd.svelte-1nxhbxv {margin:0.15rem 0 0;font-variant-numeric:tabular-nums;font-weight:600;}.duration.svelte-1nxhbxv {white-space:nowrap;}.position.svelte-1nxhbxv {display:flex;align-items:center;gap:0.75rem;margin-block-start:0.5rem;font-size:0.75rem;color:var(--muted);}.position-label.svelte-1nxhbxv {flex:0 1 auto;}.track.svelte-1nxhbxv {flex:1 1 2rem;min-width:2rem;position:relative;height:2px;margin-inline:4px;background:var(--control-border);}.marker.svelte-1nxhbxv {position:absolute;top:50%;width:8px;height:8px;border-radius:50%;background:var(--accent);transform:translate(-50%, -50%);}"
};
function v6(e, t) {
	let n = xl();
	ft(t, !0), ed(e, _6);
	let r = () => _f(o, "$threadLabels", i), [i, a] = vf(), { labels: o } = Cf(), s = X(t, "onSelectItem", 3, () => {}), c = /* @__PURE__ */ F(void 0), l = /* @__PURE__ */ P(() => H(c) === t.turn), u = /* @__PURE__ */ F(void 0), d = /* @__PURE__ */ F(0), f = /* @__PURE__ */ F(0), p = /* @__PURE__ */ F(!1);
	ua(() => {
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
	}), v = /* @__PURE__ */ P(() => H(_).tools), y = /* @__PURE__ */ P(() => H(_).failedTools), b = /* @__PURE__ */ P(() => t.turn.summary), x = /* @__PURE__ */ P(() => H(b) ? r3(H(b).costSummary) : null), S = /* @__PURE__ */ P(() => H(b) ? i3(H(b).costSummary) : null), C = /* @__PURE__ */ P(() => H(b) ? H(b).reportedUsageCoverage.recordedCalls === 0 ? "No call in this turn has recorded usage." : o3(H(b).reportedUsageCoverage) : null), w = (e) => e === null ? "Unknown" : e.toLocaleString("en-AU"), ee = /* @__PURE__ */ P(() => t.callIndex - t.turn.firstCall + 1), te = /* @__PURE__ */ P(() => H(g) > 1 ? (H(ee) - 1) / (H(g) - 1) * 100 : 0), T = /* @__PURE__ */ P(() => t.turn.durationEstimated === !0), E = /* @__PURE__ */ P(() => H(h) ? "From the user message to the latest recorded entry in this turn, including tool work." : H(T) ? "Estimated from the user message and final assistant response timestamps, including tool work." : t.turn.durationEstimated === void 0 ? "Whole-turn elapsed time, including tool work." : t.indexed.analysis.session.source === "vscode-copilot" ? "From the saved request and completion timestamps, including tool work." : "Whole-turn time reported by the agent, including tool work."), D = {
		completed: "Completed",
		failed: "Failed",
		interrupted: "Interrupted",
		unfinished: "In progress or no end recorded"
	};
	var ne = g6(), O = L(ne), k = B(L(O), 2), re = (e) => {
		var r = r6(), i = L(r), a = z(i, !0), o = B(i, 2), s = (e) => {
			{
				let t = /* @__PURE__ */ P(() => `${n}-status`);
				nm(e, {
					get id() {
						return H(t);
					},
					label: "About this turn's status",
					children: (e, t) => {
						ye(), G(e, yl("The turn may still be running. If it has stopped, the agent did not record when it\n            ended."));
					},
					$$slots: { default: !0 }
				});
			}
		};
		q(o, (e) => {
			H(h) && e(s);
		}), M(r), V(() => K(a, D[t.turn.status])), G(e, r);
	};
	q(k, (e) => {
		t.turn.status && e(re);
	}), M(O);
	var ie = B(O, 2), ae = (e) => {
		var i = o6(), a = R(i), o = L(a), m = (e) => {
			var i = i6();
			let a;
			var o = z(i, !0);
			lf(i, (e) => I(u, e), () => H(u)), V((e) => {
				a = rd(i, 1, "typed svelte-1nxhbxv", null, a, { collapsed: !H(l) }), Y(i, "id", `${n}-typed-prompt`), K(o, e);
			}, [() => Tf(t.turn.prompt, r())]), sf(i, "clientHeight", (e) => I(d, e)), sf(i, "clientWidth", (e) => I(f, e)), G(e, i);
		}, h = (e) => {
			var n = yl();
			V((e) => K(n, e), [() => Tf(t.turn.prompt ?? "Show starting message", r())]), G(e, n);
		};
		q(o, (e) => {
			t.turn.promptIsTyped && t.turn.prompt ? e(m) : e(h, -1);
		}), M(a);
		var g = B(a, 2), _ = (e) => {
			var r = a6(), i = z(r, !0);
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
	}, oe = (e) => {
		var n = s6(), i = z(n, !0);
		V((e) => K(i, e), [() => Tf(t.turn.prompt, r())]), G(e, n);
	};
	q(ie, (e) => {
		t.turn.promptItemId ? e(ae) : t.turn.prompt && e(oe, 1);
	});
	var se = B(ie, 2), ce = (e) => {
		var t = c6();
		n6(L(t), { get text() {
			return H(m);
		} }), M(t), G(e, t);
	};
	q(se, (e) => {
		H(m) && e(ce);
	});
	var le = B(se, 2), ue = L(le), de = L(ue), fe = B(L(de)), pe = (e) => {
		{
			let t = /* @__PURE__ */ P(() => `${n}-elapsed`);
			nm(e, {
				get id() {
					return H(t);
				},
				label: "What turn elapsed time measures",
				children: (e, t) => {
					ye();
					var n = yl();
					V(() => K(n, H(E))), G(e, n);
				},
				$$slots: { default: !0 }
			});
		}
	};
	q(fe, (e) => {
		t.turn.durationMs !== null && e(pe);
	}), M(de);
	var A = B(de, 2);
	let me;
	var he = z(A);
	M(ue);
	var ge = B(ue, 2), j = L(ge), _e = z(j, !0), ve = z(B(j, 2), !0);
	M(ge);
	var be = B(ge, 2), xe = z(B(L(be), 2), !0);
	M(be), M(le);
	var Se = B(le, 2), Ce = (e) => {
		G(e, l6());
	};
	q(Se, (e) => {
		t.turn.combinedCalls && e(Ce);
	});
	var we = B(Se, 2), Te = (e) => {
		var t = m6(), n = L(t), r = z(n, !0), i = B(n, 2), a = L(i), o = z(B(L(a), 2), !0);
		M(a);
		var s = B(a, 2), c = z(B(L(s), 2), !0);
		M(s);
		var l = B(s, 2), u = z(B(L(l), 2), !0);
		M(l);
		var d = B(l, 2), f = (e) => {
			var t = u6(), n = z(B(L(t), 2), !0);
			M(t), V(() => K(n, H(y))), G(e, t);
		};
		q(d, (e) => {
			H(y) > 0 && e(f);
		}), M(i);
		var p = B(i, 2), m = (e) => {
			G(e, d6());
		};
		q(p, (e) => {
			H(x) || e(m);
		});
		var g = B(p, 2), _ = (e) => {
			var t = f6(), n = z(t, !0);
			V(() => K(n, H(S))), G(e, t);
		};
		q(g, (e) => {
			H(S) && e(_);
		});
		var v = B(g, 2), ee = (e) => {
			var t = f6(), n = z(t, !0);
			V(() => K(n, H(x).split)), G(e, t);
		};
		q(v, (e) => {
			H(x)?.split && e(ee);
		});
		var te = B(v, 2), T = (e) => {
			var t = f6(), n = z(t, !0);
			V(() => K(n, H(b).firstCallInputTokens === null && H(b).lastCallInputTokens === null ? "Input was not recorded for the first or last call." : H(b).firstCallInputTokens === null ? "Input shown for the last call; first call input was not recorded." : "Input shown for the first call; last call input was not recorded.")), G(e, t);
		};
		q(te, (e) => {
			(H(b).firstCallInputTokens === null || H(b).lastCallInputTokens === null) && e(T);
		});
		var E = B(te, 2), D = (e) => {
			var t = f6(), n = z(t, !0);
			V(() => K(n, H(C))), G(e, t);
		};
		q(E, (e) => {
			H(C) && e(D);
		});
		var ne = B(E, 2), O = (e) => {
			G(e, p6());
		};
		q(ne, (e) => {
			H(b).reportedCompletionTokens === null && e(O);
		}), M(t), V((e, t) => {
			K(r, H(h) ? "So far" : "Whole turn"), K(o, H(x)?.value ?? "Unknown"), K(c, e), K(u, t);
		}, [() => H(b).firstCallInputTokens === null && H(b).lastCallInputTokens === null ? "Unknown" : H(b).firstCallInputTokens === null ? w(H(b).lastCallInputTokens) : H(b).lastCallInputTokens === null ? w(H(b).firstCallInputTokens) : `${w(H(b).firstCallInputTokens)} → ${w(H(b).lastCallInputTokens)}`, () => w(H(b).reportedCompletionTokens)]), G(e, t);
	};
	q(we, (e) => {
		H(b) && e(Te);
	});
	var Ee = B(we, 2), et = L(Ee), tt = z(et), nt = B(et, 2), rt = (e) => {
		var t = h6(), n = L(t);
		let r;
		M(t), V(() => r = ad(n, "", r, { left: `${H(te)}%` })), G(e, t);
	};
	q(nt, (e) => {
		H(g) > 1 && e(rt);
	}), M(Ee), M(ne), V((e) => {
		me = rd(A, 1, "svelte-1nxhbxv", null, me, { duration: t.turn.durationMs !== null }), K(he, `${t.turn.durationMs === null ? "" : H(h) ? "≥ " : H(T) ? "About " : ""}${e ?? ""}`), K(_e, t.turn.combinedCalls ? "Call entries" : "Model calls"), K(ve, H(g)), K(xe, H(v)), K(tt, `${t.turn.combinedCalls ? "Entry" : "Call"}
      ${H(ee) ?? ""} of ${H(g) ?? ""}${H(h) ? " so far" : ""} in this turn`);
	}, [() => E3(t.turn.durationMs)]), G(e, ne), pt(), a();
}
cl(["click"]);
// src/lib/components/CallDetails.svelte
var y6 = 0;
function b6(e, t, n) {
	let r = t(e);
	return e !== null && n ? `≈ ${r}` : r;
}
var x6 = /* @__PURE__ */ W("<span class=\"retry-note svelte-1d84xhe\">VS Code Copilot Chat recorded this call as a retry after an error.</span>"), S6 = /* @__PURE__ */ W("<button type=\"button\" class=\"svelte-1d84xhe\"> </button>"), C6 = /* @__PURE__ */ W("<small class=\"svelte-1d84xhe\">The total of several requests: this response ran web searches, so it is not compared\n              with the context.</small>"), w6 = /* @__PURE__ */ W("<small class=\"svelte-1d84xhe\">Pi repeated the previous request to keep the prompt cache from expiring.</small>"), T6 = /* @__PURE__ */ W("<small class=\"svelte-1d84xhe\">The compaction's own call, which wrote the summary that replaced the context.</small>"), E6 = /* @__PURE__ */ W("<small class=\"svelte-1d84xhe\">The total of the compaction's requests, which wrote the summary that replaced the\n              context.</small>"), eb = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div>"), tb = /* @__PURE__ */ W("<p class=\"svelte-1d84xhe\"> </p>"), nb = /* @__PURE__ */ W("<div class=\"cost-explanation svelte-1d84xhe\"><p class=\"svelte-1d84xhe\"> </p> <!> <!> <!></div>"), rb = /* @__PURE__ */ W("<small class=\"svelte-1d84xhe\"> </small>"), ib = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Provider usage</dt> <dd class=\"svelte-1d84xhe\"> <!></dd></div>"), ab = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Response time (approx.)</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Effective output rate</dt> <dd class=\"svelte-1d84xhe\"> </dd></div>", 1), ob = /* @__PURE__ */ W(" <!>", 1), sb = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Timing</dt> <dd class=\"svelte-1d84xhe\"> <!></dd></div>"), cb = /* @__PURE__ */ W("<span class=\"timing-explanation svelte-1d84xhe\"> </span>"), lb = /* @__PURE__ */ W("<strong> </strong> <span class=\"sr-only\"> </span> <span class=\"share-value svelte-1d84xhe\" aria-hidden=\"true\"><span class=\"secondary svelte-1d84xhe\"> </span> </span> <span class=\"comparison svelte-1d84xhe\">Compared with <button type=\"button\" class=\"svelte-1d84xhe\"> </button></span>", 1), ub = /* @__PURE__ */ W(" <span class=\"secondary svelte-1d84xhe\" aria-hidden=\"true\"> </span> <span class=\"sr-only\"> </span>", 1), db = /* @__PURE__ */ W("<span class=\"secondary svelte-1d84xhe\">Cache-read share</span> <span class=\"share-value svelte-1d84xhe\"><!></span>", 1), fb = /* @__PURE__ */ W("<li class=\"svelte-1d84xhe\"><button type=\"button\" class=\"svelte-1d84xhe\"><!><!></button></li>"), pb = /* @__PURE__ */ W("<div class=\"change-list svelte-1d84xhe\"><h4 class=\"svelte-1d84xhe\"> </h4> <p class=\"change-baseline svelte-1d84xhe\">Share of estimated added tokens</p> <ul role=\"list\" class=\"svelte-1d84xhe\"></ul></div>"), mb = /* @__PURE__ */ W("<div class=\"change-list svelte-1d84xhe\"><h4 class=\"svelte-1d84xhe\"> </h4> <p class=\"change-baseline svelte-1d84xhe\"><!></p> <ul role=\"list\" class=\"svelte-1d84xhe\"></ul></div>"), hb = /* @__PURE__ */ W("<details class=\"svelte-1d84xhe\"><summary class=\"svelte-1d84xhe\"> </summary> <div><!> <!></div></details>"), gb = /* @__PURE__ */ W("<p> </p>"), _b = /* @__PURE__ */ W("<span> </span>"), vb = /* @__PURE__ */ W("<div class=\"tool-summary svelte-1d84xhe\"><b>Tools invoked after this response</b> <div class=\"tool-list svelte-1d84xhe\"></div></div>"), yb = /* @__PURE__ */ W("<p class=\"economics-note svelte-1d84xhe\">Failed or aborted attempt: recorded zeros are placeholders, not measured usage. Actual\n          token consumption and cost are unavailable; partial output does not establish usage.</p> <h4 class=\"svelte-1d84xhe\">Raw recorded placeholders</h4> <dl class=\"detail-rows svelte-1d84xhe\" aria-label=\"Raw recorded placeholders\"><!> <!></dl>", 1), bb = /* @__PURE__ */ W("<p class=\"economics-note svelte-1d84xhe\">These dollar figures do not measure GitHub Copilot subscription charges or premium\n          requests.</p>"), xb = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div>", 1), Sb = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Reported total tokens</dt> <dd class=\"svelte-1d84xhe\"> </dd></div>"), Cb = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div>", 1), wb = /* @__PURE__ */ W("<div class=\"ratio-discontinuity svelte-1d84xhe\" role=\"note\"><b> </b> <p class=\"svelte-1d84xhe\"> <!></p> <button type=\"button\" class=\"svelte-1d84xhe\"> </button></div>"), Tb = /* @__PURE__ */ W("<b> </b><!>", 1), Eb = /* @__PURE__ */ W("<b>Unrecognised cache or cost note</b>. See the code in Technical identifiers.", 1), e8 = /* @__PURE__ */ W("<li><!></li>"), t8 = /* @__PURE__ */ W("<h4 class=\"svelte-1d84xhe\">Cache and cost notes</h4> <ul class=\"economics-explanations svelte-1d84xhe\"></ul>", 1), n8 = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Known framing</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Calculated request</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Residual</dt> <dd class=\"svelte-1d84xhe\"> </dd></div>", 1), r8 = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Reported input minus calculated context</dt> <dd class=\"svelte-1d84xhe\"> <!></dd></div>"), i8 = /* @__PURE__ */ W("<b>Unrecognised diagnostic</b>. See the code in Technical identifiers.", 1), a8 = /* @__PURE__ */ W("<h4 class=\"svelte-1d84xhe\">Diagnostic explanations</h4> <ul class=\"diagnostics svelte-1d84xhe\"></ul>", 1), o8 = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Cache write 1h (source detail)</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Output accounting</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Completion total (including reasoning)</dt> <dd class=\"svelte-1d84xhe\"> </dd></div>", 1), s8 = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Reconciliation status</dt> <dd class=\"svelte-1d84xhe\"> </dd></div>"), c8 = /* @__PURE__ */ W("<small class=\"metric-note svelte-1d84xhe\"> </small>"), l8 = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Tokenization profile ID</dt> <dd class=\"svelte-1d84xhe\"><code class=\"svelte-1d84xhe\"> </code> <!></dd></div>"), u8 = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Economics policy ID</dt> <dd class=\"svelte-1d84xhe\"><code class=\"svelte-1d84xhe\"> </code> <!></dd></div>"), d8 = /* @__PURE__ */ W("<div><dt class=\"svelte-1d84xhe\">Compaction before this call</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Compaction ID</dt> <dd class=\"svelte-1d84xhe\"><code class=\"svelte-1d84xhe\"> </code></dd></div>", 1), f8 = /* @__PURE__ */ W("<span class=\"error-mark svelte-1d84xhe\">failed</span>"), p8 = /* @__PURE__ */ W("<li class=\"svelte-1d84xhe\"> <code class=\"svelte-1d84xhe\"> </code> <!> <!></li>"), m8 = /* @__PURE__ */ W("<h4 class=\"svelte-1d84xhe\">Tool-call IDs</h4> <ul class=\"tool-identifiers svelte-1d84xhe\"></ul>", 1), h8 = /* @__PURE__ */ W("<li><code class=\"svelte-1d84xhe\"> </code></li>"), g8 = /* @__PURE__ */ W("<h4 class=\"svelte-1d84xhe\">Raw diagnostic codes</h4> <ul class=\"svelte-1d84xhe\"></ul>", 1), _8 = /* @__PURE__ */ W("<h4 class=\"svelte-1d84xhe\">Raw economics codes</h4> <ul class=\"svelte-1d84xhe\"></ul>", 1), v8 = /* @__PURE__ */ W("<section class=\"call-details svelte-1d84xhe\"><header class=\"svelte-1d84xhe\"><div class=\"svelte-1d84xhe\"><h3 id=\"pinned-call-summary\" tabindex=\"-1\" class=\"svelte-1d84xhe\"> </h3> <span class=\"svelte-1d84xhe\"> </span> <!></div> <!></header> <dl class=\"essential-metrics svelte-1d84xhe\"><div><dt class=\"svelte-1d84xhe\">Input</dt> <dd class=\"svelte-1d84xhe\"> <!></dd></div> <!> <div><dt class=\"svelte-1d84xhe\">Cost</dt> <dd class=\"svelte-1d84xhe\"> <!><small class=\"svelte-1d84xhe\"> </small></dd></div> <!> <!></dl> <!> <div><!></div> <!> <!> <!> <!> <details class=\"usage-breakdown svelte-1d84xhe\"><summary class=\"svelte-1d84xhe\">Usage, cache and cost</summary> <!> <!> <dl class=\"detail-rows svelte-1d84xhe\"><div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Cache-read share</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Cache-write share</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <!> <!> <!> <!></dl> <!> <!></details> <details class=\"token-diagnostics svelte-1d84xhe\"><summary class=\"svelte-1d84xhe\">Token estimates</summary> <dl class=\"detail-rows svelte-1d84xhe\"><div><dt class=\"svelte-1d84xhe\">Visible context</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <!> <div><dt class=\"svelte-1d84xhe\">Added tokens</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Retained tokens</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Dropped tokens</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Oldest / median live age</dt> <dd class=\"svelte-1d84xhe\"> </dd></div></dl> <!></details> <details class=\"call-diagnostics svelte-1d84xhe\"><summary class=\"svelte-1d84xhe\">Diagnostics</summary> <dl class=\"detail-rows svelte-1d84xhe\"><!> <div><dt class=\"svelte-1d84xhe\">Cumulative prompt</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Cumulative completion (including reasoning)</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Cumulative reasoning</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Cumulative usage completeness</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Estimate coverage</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <!> <div><dt class=\"svelte-1d84xhe\">Model / tokenizer</dt> <dd class=\"svelte-1d84xhe\"><!></dd></div> <div><dt class=\"svelte-1d84xhe\">Token-weighted mean age</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Items aged ≥5 / ≥10 / ≥20 calls</dt> <dd class=\"svelte-1d84xhe\"> </dd></div></dl></details> <details class=\"technical-identifiers svelte-1d84xhe\"><summary class=\"svelte-1d84xhe\">Technical identifiers</summary> <dl class=\"identifier-list svelte-1d84xhe\"><div><dt class=\"svelte-1d84xhe\">Source record ID</dt> <dd class=\"svelte-1d84xhe\"><code class=\"svelte-1d84xhe\"> </code> <!></dd></div> <!> <!></dl> <dl class=\"technical-values svelte-1d84xhe\"><div><dt class=\"svelte-1d84xhe\">Stop reason</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <!></dl> <!> <!> <!></details></section>"), y8 = {
	hash: "svelte-1d84xhe",
	code: ".call-details.svelte-1d84xhe {color:var(--text);min-width:0;max-width:100%;--detail-column-gap: 14px;--detail-column-width: min(100%, max(10rem, (100% - var(--detail-column-gap)) / 2));}header.svelte-1d84xhe {position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;gap:16px;align-items:start;margin:-2px 0 8px;padding:4px 0 7px;background:var(--surface);}header.svelte-1d84xhe div:where(.svelte-1d84xhe) {display:flex;flex-direction:column;gap:2px;}header.svelte-1d84xhe h3:where(.svelte-1d84xhe) {margin:0;overflow-wrap:anywhere;color:var(--text);font-size:var(--text-lg);}header.svelte-1d84xhe h3:where(.svelte-1d84xhe):focus {outline:2px solid var(--accent);outline-offset:2px;}header.svelte-1d84xhe span:where(.svelte-1d84xhe) {color:var(--secondary);font-size:var(--text-sm);overflow-wrap:anywhere;}header.svelte-1d84xhe .retry-note:where(.svelte-1d84xhe) {display:block;margin-top:2px;}.essential-metrics.svelte-1d84xhe,\n  .detail-rows.svelte-1d84xhe,\n  .technical-values.svelte-1d84xhe {display:grid;grid-template-columns:repeat(auto-fit, minmax(var(--detail-column-width), 1fr));gap:7px var(--detail-column-gap);margin:0;}.cache-share.svelte-1d84xhe,\n  .share-value.svelte-1d84xhe {display:flex;align-items:baseline;flex-wrap:wrap;gap:3px 8px;overflow-wrap:anywhere;}.cache-share.svelte-1d84xhe {margin-top:9px;padding-top:7px;border-top:1px solid var(--separator);color:var(--text-strong);}.share-value.svelte-1d84xhe {margin-left:auto;justify-content:flex-end;font-variant-numeric:tabular-nums;}.secondary.svelte-1d84xhe,\n  .comparison.svelte-1d84xhe {font-size:var(--text-sm);color:var(--secondary);}.cache-share.drop.svelte-1d84xhe {padding:7px 9px;border:0;border-left:3px solid var(--event-warning);border-radius:4px;background:color-mix(in srgb, var(--event-warning) 10%, transparent);}.comparison.svelte-1d84xhe {flex-basis:100%;}.comparison.svelte-1d84xhe button:where(.svelte-1d84xhe) {background:none;border:none;padding:0;color:var(--text-strong);font:inherit;text-decoration:underline;cursor:pointer;}.cost-explanation.svelte-1d84xhe p:where(.svelte-1d84xhe) {margin:0;overflow-wrap:anywhere;}.cost-explanation.svelte-1d84xhe p:where(.svelte-1d84xhe) + p:where(.svelte-1d84xhe) {margin-top:6px;}.timing-explanation.svelte-1d84xhe {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;}dt.svelte-1d84xhe {color:var(--secondary);font-size:var(--text-sm);}dd.svelte-1d84xhe {margin:1px 0 0;color:var(--text-strong);overflow-wrap:anywhere;}dd.svelte-1d84xhe small:where(.svelte-1d84xhe) {display:block;color:var(--secondary);font-size:var(--text-sm);}.change-lists.svelte-1d84xhe {display:grid;grid-template-columns:repeat(auto-fit, minmax(var(--detail-column-width), 1fr));gap:8px var(--detail-column-gap);margin-top:10px;}.change-lists.single.svelte-1d84xhe {grid-template-columns:minmax(0, 1fr);}details.svelte-1d84xhe {margin-top:10px;min-width:0;}.change-list.svelte-1d84xhe {min-width:0;}.change-lists.svelte-1d84xhe h4:where(.svelte-1d84xhe) {margin-top:0;}.change-lists.svelte-1d84xhe ul:where(.svelte-1d84xhe) {list-style:none;padding-left:0;}.change-lists.svelte-1d84xhe button:where(.svelte-1d84xhe) {width:100%;text-align:left;}.change-baseline.svelte-1d84xhe {margin:0 0 6px;color:var(--secondary);font-size:var(--text-xs);}summary.svelte-1d84xhe {color:var(--text);cursor:pointer;}.tool-summary.svelte-1d84xhe {margin-top:10px;}.tool-list.svelte-1d84xhe {display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:4px;}.tool-chip.svelte-1d84xhe {display:inline;color:var(--secondary);font-size:var(--text-sm);cursor:default;}.tool-chip.failed.svelte-1d84xhe {color:var(--error);}.detail-rows.svelte-1d84xhe,\n  .technical-values.svelte-1d84xhe {margin-top:8px;}.economics-note.svelte-1d84xhe,\n  .economics-explanations.svelte-1d84xhe {color:var(--secondary);font-size:var(--text-sm);line-height:1.4;}.economics-note.svelte-1d84xhe {margin:6px 0;}.ratio-discontinuity.svelte-1d84xhe {margin-top:9px;padding:8px 10px;border-left:3px solid var(--event-warning);border-radius:4px;background:var(--surface-raised);color:var(--text);font-size:var(--text-sm);}.ratio-discontinuity.svelte-1d84xhe p:where(.svelte-1d84xhe) {margin:4px 0 7px;color:var(--text);}h4.svelte-1d84xhe {margin:11px 0 4px;color:var(--text);font-size:var(--text-sm);}ul.svelte-1d84xhe {margin:4px 0 0;padding-left:18px;overflow-wrap:anywhere;}.diagnostics.svelte-1d84xhe {font-size:var(--text-sm);}.identifier-list.svelte-1d84xhe {display:grid;gap:7px;margin:8px 0 0;}.identifier-list.svelte-1d84xhe dd:where(.svelte-1d84xhe) {display:grid;justify-items:start;gap:4px;}.tool-identifiers.svelte-1d84xhe li:where(.svelte-1d84xhe) {margin-top:5px;}code.svelte-1d84xhe {color:var(--secondary);overflow-wrap:anywhere;user-select:all;}button.svelte-1d84xhe:not(.copy-control:where(.svelte-1d84xhe) button:where(.svelte-1d84xhe)) {max-width:100%;overflow-wrap:anywhere;}.error-mark.svelte-1d84xhe {color:var(--error);margin-left:6px;}"
};
function b8(e, t) {
	ft(t, !0), ed(e, y8);
	let n = () => _f(a, "$threadLabels", r), [r, i] = vf(), { labels: a } = Cf(), o = (...e) => Tf(ig(...e), n()), s = `call-contribution-${y6++}`, c = X(t, "sections", 19, np), l = X(t, "pinned", 3, !1), u = X(t, "onSelectItem", 3, () => {}), d = X(t, "onPinCall", 3, () => {}), f = /* @__PURE__ */ P(() => t.call?.tokenAnalysis.metricsIncludePartialEstimates ?? !1), p = /* @__PURE__ */ P(() => t.call ? c2(t.indexed, t.call) : null), h = /* @__PURE__ */ P(() => t.call?.compactionBefore ? t.indexed.compactionById.get(t.call.compactionBefore) ?? null : null), g = /* @__PURE__ */ P(() => C3(t.call?.toolCallsAfter ?? [])), _ = /* @__PURE__ */ P(() => {
		var e, n;
		return t.call ? (e = t.call.usage, n = [{
			label: "Recorded output",
			value: e.placeholder ? "Unavailable" : e.recordedOutput === null ? "Not recorded" : Z(e.recordedOutput)
		}], (e.reasoning !== null || e.placeholder?.reasoning != null) && n.push({
			label: "Recorded reasoning",
			value: e.placeholder ? "Unavailable" : Z(e.reasoning)
		}), n) : [];
	}), v = /* @__PURE__ */ P(() => t.call?.tokenAnalysis.explanationCodes ?? []), y = /* @__PURE__ */ P(() => w2(t.indexed.analysis)), b = /* @__PURE__ */ P(() => H(v).filter((e) => !H(y).has(e))), x = /* @__PURE__ */ P(() => t.indexed.analysis.turns?.find((e) => t.call && e.firstCall <= t.call.index && t.call.index <= e.lastCall)), S = /* @__PURE__ */ P(() => t.indexed.analysis.session.callTimingBasis), C = /* @__PURE__ */ P(() => H(S) === "vscode-copilot-trace-spans" && t.call?.timing.startedAtMs == null), w = /* @__PURE__ */ P(() => t.call?.timing.durationMs != null || H(S) === "pi-message-timestamps" || H(S) === "copilot-usage-duration"), ee = /* @__PURE__ */ P(() => t.call?.economics.explanationCodes ?? []), te = /* @__PURE__ */ P(() => t.call !== null && t.call !== void 0 && t.call.stopReason !== "compaction-aggregate" && (t.call.stopReason === "compaction-call" || t.indexed.analysis.compactions.some((e) => e.details.summaryCall === t.call.index))), T = /* @__PURE__ */ P(() => t.indexed.analysis.session.source), E = /* @__PURE__ */ P(() => t.indexed.analysis.session.recordsCostComponents !== !1), D = /* @__PURE__ */ P(() => H(E) || H(T) === "opencode"), ne = /* @__PURE__ */ P(() => d4(t.indexed.analysis.economics.costBasis, H(T))), O = /* @__PURE__ */ P(() => t.call?.costAssessment ?? null), k = /* @__PURE__ */ P(() => H(O) ? w4(H(O)) : null), re = /* @__PURE__ */ P(() => T3(t.call?.timing.basis ?? null, H(C))), ie = /* @__PURE__ */ P(() => H(O) ? T4(H(O), t.indexed.analysis.session.source) : null), ae = /* @__PURE__ */ P(() => t.call?.tokenizationProfileId ? t.indexed.analysis.tokenAnalysis.profiles.find((e) => e.id === t.call?.tokenizationProfileId) ?? null : null), oe = /* @__PURE__ */ P(() => y3(t.indexed, t.call)), se = /* @__PURE__ */ P(() => H(oe).added), ce = /* @__PURE__ */ P(() => H(oe).dropped), le = /* @__PURE__ */ P(() => H(ce).baseline), ue = /* @__PURE__ */ P(() => x3(H(se), "added")), de = /* @__PURE__ */ P(() => x3(H(ce), "dropped"));
	function fe(e) {
		return o(t.indexed.itemById.get(e), e);
	}
	function pe(e) {
		return e === 0 ? "0%" : i4(e);
	}
	let A = /* @__PURE__ */ P(() => n4(t.call, t.indexed.analysis.session.source)), me = /* @__PURE__ */ P(() => t.call && t.call.economics.cacheReadRatio !== null && !H(A) && t.call.usage.cacheRead === 0), he = /* @__PURE__ */ P(() => r4(t.call, t.indexed.analysis.session.source, t.indexed.callByIndex)), ge = /* @__PURE__ */ P(() => H(he)?.direction === "drop" ? H(he) : null), j = /* @__PURE__ */ P(() => t4(t.call?.economics.policyId)?.inputCategory), _e = {
		fresh: "Fresh input",
		uncached: "Uncached input",
		nonRead: "Non-cache-read input (may include writes)"
	};
	function ve() {
		if (!t.call) return "Unknown";
		switch (t.call.economics.cacheWriteStatus) {
			case "reported": return Z(t.call.usage.cacheWrite);
			case "notReported": return "Not separately reported";
			case "notRetainedByPi": return f4(t.indexed.analysis.session.source) ? "Not retained by Pi" : "Not retained by the agent";
			default: return `Recorded value: ${Z(t.call.usage.cacheWrite)}`;
		}
	}
	let be = {
		fresh: "Fresh-input share",
		uncached: "Uncached-input share",
		nonRead: "Fresh / uncached input share"
	};
	function xe(e) {
		return e === null ? t.call ? t.call.economics.usageCompleteness === "unsupported" ? "Unsupported policy" : t.call.economics.usageCompleteness === "missing" ? "Provider usage missing" : t.call.economics.usageCompleteness === "partial" ? "Provider usage incomplete" : t.call.economics.promptTokens === 0 ? "No prompt tokens" : "Unavailable" : "Unknown" : rh(e);
	}
	function Se() {
		return t.call ? t.call.economics.cacheWriteStatus === "notReported" ? "Not separately reported" : t.call.economics.cacheWriteStatus === "notRetainedByPi" ? f4(t.indexed.analysis.session.source) ? "Not retained by Pi" : "Not retained by the agent" : t.call.economics.cacheWriteStatus === "unsupported" ? "Unsupported policy" : xe(t.call.economics.cacheWriteRatio) : "Unknown";
	}
	var Ce = bl(), we = R(Ce), Te = (e) => {
		var n = v8(), r = L(n), i = L(r), a = L(i), o = z(a), y = B(a, 2), S = z(y), O = B(y, 2), oe = (e) => {
			G(e, x6());
		};
		q(O, (e) => {
			t.call.retried && e(oe);
		}), M(i);
		var se = B(i, 2), ce = (e) => {
			var n = S6(), r = z(n, !0);
			V(() => K(r, t.backToCallOverviewLabel)), U("click", n, function(...e) {
				t.onBackToCallOverview?.apply(this, e);
			}), G(e, n);
		};
		q(se, (e) => {
			t.onBackToCallOverview && e(ce);
		}), M(r);
		var Ce = B(r, 2), we = L(Ce), Te = B(L(we), 2), Ee = L(Te), et = B(Ee), tt = (e) => {
			G(e, C6());
		}, nt = (e) => {
			G(e, w6());
		}, rt = (e) => {
			G(e, T6());
		}, it = (e) => {
			G(e, E6());
		};
		q(et, (e) => {
			t.call.stopReason === "web-search-aggregate" ? e(tt) : t.call.stopReason === "cache-warm" ? e(nt, 1) : H(te) ? e(rt, 2) : t.call.stopReason === "compaction-aggregate" && e(it, 3);
		}), M(Te), M(we);
		var at = B(we, 2);
		J(at, 17, () => H(_), fu, (e, t) => {
			var n = eb(), r = L(n), i = z(r, !0), a = z(B(r, 2), !0);
			M(n), V(() => {
				K(i, H(t).label), K(a, H(t).value);
			}), G(e, n);
		});
		var ot = B(at, 2), st = B(L(ot), 2), ct = L(st, !0), lt = B(ct);
		{
			let e = /* @__PURE__ */ P(() => `${s}-cost`);
			nm(lt, {
				get id() {
					return H(e);
				},
				label: "How this cost is worked out",
				children: (e, n) => {
					var r = nb(), i = L(r), a = z(i, !0), o = B(i, 2), s = (e) => {
						var t = tb(), n = z(t, !0);
						V(() => K(n, e3)), G(e, t);
					};
					q(o, (e) => {
						t.call.costAssessment.amountHigh !== null && e(s);
					});
					var c = B(o, 2), l = (e) => {
						var t = tb(), n = z(t);
						V(() => K(n, `Rate: ${H(k) ?? ""}.`)), G(e, t);
					};
					q(c, (e) => {
						H(k) && e(l);
					});
					var u = B(c, 2), d = (e) => {
						var t = tb(), n = z(t, !0);
						V(() => K(n, H(ie))), G(e, t);
					};
					q(u, (e) => {
						H(ie) && e(d);
					}), M(r), V((e) => K(a, e), [() => E4(t.call.costAssessment, t.indexed.analysis.session.source)]), G(e, r);
				},
				$$slots: { default: !0 }
			});
		}
		var N = z(B(lt), !0);
		M(st), M(ot);
		var ut = B(ot, 2), dt = (e) => {
			var n = ib(), r = B(L(n), 2), i = L(r, !0), a = B(i), o = (e) => {
				var n = rb(), r = z(n);
				V(() => K(r, `Audited policy: ${t.call.economics.usageCompleteness ?? ""}`)), G(e, n);
			};
			q(a, (e) => {
				t.call.economics.usageCompleteness !== t.call.reportedUsageCompleteness && e(o);
			}), M(r), M(n), V(() => K(i, t.call.usage.placeholder ? "Unavailable" : t.call.reportedUsageCompleteness)), G(e, n);
		};
		q(ut, (e) => {
			(t.call.usage.placeholder || t.call.reportedUsageCompleteness !== "complete" || t.call.economics.usageCompleteness !== t.call.reportedUsageCompleteness) && e(dt);
		});
		var ft = B(ut, 2), pt = (e) => {
			var n = ab(), r = R(n), i = B(L(r), 2), a = z(i, !0);
			M(r);
			var o = B(r, 2), c = B(L(o), 2), l = z(c, !0);
			M(o), V((e, t) => {
				Y(i, "title", H(re)), Y(i, "aria-describedby", `${s}-timing`), K(a, e), Y(c, "title", H(re)), Y(c, "aria-describedby", `${s}-timing`), K(l, t);
			}, [() => E3(t.call.timing.durationMs), () => {
				var e = t.call.timing.effectiveOutputTokensPerSecond;
				return e === null ? "Unavailable" : e > 0 && e < .01 ? "<0.01 tok/s" : `${e.toLocaleString(void 0, { maximumFractionDigits: 2 })} tok/s`;
			}]), G(e, n);
		}, mt = (e) => {
			var t = sb(), n = B(L(t), 2), r = L(n, !0), i = B(r);
			{
				let e = /* @__PURE__ */ P(() => `${s}-timing`);
				nm(i, {
					get id() {
						return H(e);
					},
					label: "Why timing is not recorded",
					children: (e, t) => {
						ye();
						var n = ob(), r = R(n, !0), i = B(r), a = (e) => {
							G(e, yl("The chat session file may still record token totals and tool activity."));
						};
						q(i, (e) => {
							H(C) && e(a);
						}), V(() => K(r, H(re))), G(e, n);
					},
					$$slots: { default: !0 }
				});
			}
			M(n), M(t), V(() => K(r, H(C) ? "Trace unavailable" : "Not recorded")), G(e, t);
		};
		q(ft, (e) => {
			H(w) ? e(pt) : e(mt, -1);
		}), M(Ce);
		var ht = B(Ce, 2), gt = (e) => {
			var t = cb(), n = z(t, !0);
			V(() => {
				Y(t, "id", `${s}-timing`), K(n, H(re));
			}), G(e, t);
		};
		q(ht, (e) => {
			H(w) && e(gt);
		});
		var _t = B(ht, 2);
		let vt;
		var yt = L(_t), xt = (e) => {
			var t = lb(), n = R(t), r = z(n, !0), i = B(n, 2), a = z(i), o = B(i, 2), s = L(o), c = z(s), l = B(s);
			M(o);
			var u = B(o, 2), f = B(L(u)), p = z(f);
			M(u), V((e, t, n, i) => {
				K(r, H(ge).currentRatio === 0 ? "No cache reads" : "Cache-read share fell"), K(a, `From ${e ?? ""} to ${t ?? ""}`), K(c, `${n ?? ""} →`), K(l, ` ${i ?? ""}`), Y(f, "aria-label", `Pin previous call ${H(ge).previousCallIndex}`), K(p, `call ${H(ge).previousCallIndex ?? ""}`);
			}, [
				() => pe(H(ge).previousRatio),
				() => pe(H(ge).currentRatio),
				() => pe(H(ge).previousRatio),
				() => pe(H(ge).currentRatio)
			]), U("click", f, () => d()(H(ge).previousCallIndex)), G(e, t);
		}, St = (e) => {
			var t = db(), n = B(R(t), 2), r = L(n), i = (e) => {
				var t = ub(), n = R(t), r = B(n), i = z(r), a = z(B(r, 2));
				V((e, t, r, o, s) => {
					K(n, `${e ?? ""} `), K(i, `${t ?? ""} / ${r ?? ""}`), K(a, `${o ?? ""} cache-read tokens out of ${s ?? ""} prompt
              tokens`);
				}, [
					() => pe(H(A).ratio),
					() => Z(H(A).reads),
					() => Z(H(A).prompt),
					() => Q(H(A).reads),
					() => Q(H(A).prompt)
				]), G(e, t);
			}, a = (e) => {
				G(e, yl("Unknown"));
			};
			q(r, (e) => {
				H(A) ? e(i) : e(a, -1);
			}), M(n), G(e, t);
		};
		q(yt, (e) => {
			H(ge) ? e(xt) : e(St, -1);
		}), M(_t);
		var Ct = B(_t, 2), wt = (e) => {
			v6(e, {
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
		q(Ct, (e) => {
			H(x) && e(wt);
		});
		var Tt = B(Ct, 2), Et = (e) => {
			var n = hb(), r = L(n), i = z(r), a = B(r, 2);
			let o;
			var l = L(a), d = (e) => {
				var n = pb(), r = L(n), i = z(r), a = B(r, 4);
				J(a, 21, () => t.call.addedItemIds, fu, (e, t, n) => {
					let r = /* @__PURE__ */ P(() => H(ue).get(H(t)));
					var i = fb(), a = L(i), o = L(a);
					{
						let e = /* @__PURE__ */ P(() => fe(H(t)));
						x1(o, { get label() {
							return H(e);
						} });
					}
					var c = B(o);
					{
						let e = /* @__PURE__ */ P(() => `${s}-added-${n}`);
						d3(c, {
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
					}, [() => `Select added item ${fe(H(t))}`, () => `${fe(H(t))} — ${H(r).detail}`]), U("click", a, () => u()(H(t))), G(e, i);
				}), M(a), M(n), V((e) => K(i, `Added items (${e ?? ""})`), [() => Q(t.call.addedItemIds.length)]), G(e, n);
			};
			q(l, (e) => {
				t.call.addedItemIds.length > 0 && e(d);
			});
			var f = B(l, 2), p = (e) => {
				var n = mb(), r = L(n), i = z(r), a = B(r, 2), o = L(a), c = (e) => {
					var t = yl();
					V(() => K(t, `Share of estimated dropped tokens · previous call ${H(le).index ?? ""}`)), G(e, t);
				}, l = (e) => {
					G(e, yl("Previous\n                  call unavailable"));
				};
				q(o, (e) => {
					H(le) ? e(c) : e(l, -1);
				}), M(a);
				var d = B(a, 2);
				J(d, 21, () => t.call.droppedItemIds, fu, (e, t, n) => {
					let r = /* @__PURE__ */ P(() => H(de).get(H(t)));
					var i = fb(), a = L(i), o = L(a);
					{
						let e = /* @__PURE__ */ P(() => fe(H(t)));
						x1(o, { get label() {
							return H(e);
						} });
					}
					var c = B(o);
					{
						let e = /* @__PURE__ */ P(() => `${s}-dropped-${n}`);
						d3(c, {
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
					}, [() => `Select dropped item ${fe(H(t))}`, () => `${fe(H(t))} — ${H(r).detail}`]), U("click", a, () => u()(H(t))), G(e, i);
				}), M(d), M(n), V((e) => K(i, `Dropped items (${e ?? ""})`), [() => Q(t.call.droppedItemIds.length)]), G(e, n);
			};
			q(f, (e) => {
				t.call.droppedItemIds.length > 0 && e(p);
			}), M(a), M(n), td(n, (e, t) => rp?.(e, t), () => ({
				state: c(),
				key: "changes"
			})), V((e, n, r) => {
				K(i, `Context changes · ${e ?? ""} added / ${n ?? ""} retained / ${r ?? ""} dropped`), o = rd(a, 1, "change-lists svelte-1d84xhe", null, o, { single: t.call.addedItemIds.length === 0 || t.call.droppedItemIds.length === 0 });
			}, [
				() => Q(t.call.transitionItemCounts.added),
				() => Q(t.call.transitionItemCounts.retained),
				() => Q(t.call.transitionItemCounts.dropped)
			]), G(e, n);
		}, en = (e) => {
			var n = gb(), r = z(n);
			V((e, t, n) => K(r, `Context changes · ${e ?? ""} added / ${t ?? ""} retained / ${n ?? ""} dropped`), [
				() => Q(t.call.transitionItemCounts.added),
				() => Q(t.call.transitionItemCounts.retained),
				() => Q(t.call.transitionItemCounts.dropped)
			]), G(e, n);
		};
		q(Tt, (e) => {
			t.call.addedItemIds.length > 0 || t.call.droppedItemIds.length > 0 ? e(Et) : e(en, -1);
		});
		var tn = B(Tt, 2), nn = (e) => {
			var t = gb(), n = z(t);
			V((e, t) => K(n, `Compaction · ${e ?? ""} removed / ${t ?? ""} retained`), [() => Q(H(h).sourceItemIds.length), () => Q(H(h).retainedItemIds.length)]), G(e, t);
		};
		q(tn, (e) => {
			H(h) && e(nn);
		});
		var rn = B(tn, 2), an = (e) => {
			var t = vb(), n = B(L(t), 2);
			J(n, 21, () => H(g), fu, (e, t) => {
				var n = _b();
				let r;
				var i = z(n);
				V(() => {
					r = rd(n, 1, "tool-chip svelte-1d84xhe", null, r, { failed: H(t).failed }), K(i, `${H(t).name ?? ""}${H(t).count > 1 ? ` × ${H(t).count}` : ""}${H(t).failed ? " · failed" : ""}`);
				}), G(e, n);
			}), M(n), M(t), G(e, t);
		};
		q(rn, (e) => {
			H(g).length > 0 && e(an);
		});
		var on = B(rn, 2), sn = B(L(on), 2), cn = (e) => {
			let n = /* @__PURE__ */ P(() => t.call.usage.placeholder);
			var r = yb(), i = B(R(r), 4), a = L(i);
			J(a, 17, () => [
				["Input", H(n).input],
				["Output", H(n).output],
				["Cache read", H(n).cacheRead],
				["Cache write", H(n).cacheWrite],
				["Cache write 1h", H(n).cacheWrite1h],
				["Reasoning", H(n).reasoning],
				["Total tokens", H(n).totalTokens]
			], fu, (e, t) => {
				let n = /* @__PURE__ */ bt(() => m(H(t), 2)), r = () => H(n)[0], i = () => H(n)[1];
				var a = eb(), o = L(a), s = z(o), c = z(B(o, 2), !0);
				M(a), V((e) => {
					K(s, `${r() ?? ""} (raw placeholder)`), K(c, e);
				}, [() => Z(i())]), G(e, a);
			}), J(B(a, 2), 17, () => [
				["Input", H(n).cost?.input],
				["Output", H(n).cost?.output],
				["Cache read", H(n).cost?.cacheRead],
				["Cache write", H(n).cost?.cacheWrite],
				["Total", H(n).cost?.total]
			], fu, (e, t) => {
				let n = /* @__PURE__ */ bt(() => m(H(t), 2)), r = () => H(n)[0], i = () => H(n)[1];
				var a = eb(), o = L(a), s = z(o), c = z(B(o, 2), !0);
				M(a), V((e) => {
					K(s, `${r() ?? ""} cost (raw placeholder)`), K(c, e);
				}, [() => th(i())]), G(e, a);
			}), M(i), G(e, r);
		};
		q(sn, (e) => {
			t.call.usage.placeholder && e(cn);
		});
		var ln = B(sn, 2), un = (e) => {
			G(e, bb());
		};
		q(ln, (e) => {
			t.call.provider === "github-copilot" && e(un);
		});
		var dn = B(ln, 2), fn = L(dn), pn = L(fn), mn = z(pn, !0), hn = z(B(pn, 2), !0);
		M(fn);
		var gn = B(fn, 2), _n = L(gn), vn = z(_n, !0), yn = z(B(_n, 2), !0);
		M(gn);
		var bn = B(gn, 2), xn = L(bn), Sn = z(xn, !0), Cn = z(B(xn, 2), !0);
		M(bn);
		var wn = B(bn, 2), Tn = z(B(L(wn), 2), !0);
		M(wn);
		var En = B(wn, 2), er = z(B(L(En), 2), !0);
		M(En);
		var tr = B(En, 2), nr = L(tr), rr = z(nr, !0), ir = z(B(nr, 2), !0);
		M(tr);
		var ar = B(tr, 2), or = (e) => {
			var n = xb(), r = R(n), i = L(r), a = z(i), o = z(B(i, 2), !0);
			M(r);
			var s = B(r, 2), c = L(s), l = z(c, !0), u = z(B(c, 2), !0);
			M(s), V((e) => {
				K(a, `${H(ne).label ?? ""} component completeness`), K(o, t.call.economics.costCompleteness), K(l, H(ne).promptLabel), K(u, e);
			}, [() => th(t.call.economics.piPromptCost)]), G(e, n);
		};
		q(ar, (e) => {
			H(E) && H(T) !== "copilot" && e(or);
		});
		var sr = B(ar, 2), cr = (e) => {
			var n = Sb(), r = z(B(L(n), 2), !0);
			M(n), V((e) => K(r, e), [() => Z(t.call.reportedTotalTokens)]), G(e, n);
		};
		q(sr, (e) => {
			H(D) && e(cr);
		});
		var lr = B(sr, 2), ur = (e) => {
			var n = Cb(), r = R(n), i = L(r), a = z(i), o = z(B(i, 2), !0);
			M(r);
			var s = B(r, 2), c = L(s), l = z(c), u = z(B(c, 2), !0);
			M(s);
			var d = B(s, 2), f = L(d), p = z(f), m = z(B(f, 2), !0);
			M(d);
			var h = B(d, 2), g = L(h), _ = z(g), v = z(B(g, 2), !0);
			M(h), V((e, t, n, r) => {
				K(a, `${H(ne).componentPrefix ?? ""} input cost`), K(o, e), K(l, `${H(ne).componentPrefix ?? ""} output cost`), K(u, t), K(p, `${H(ne).componentPrefix ?? ""} cache-read cost`), K(m, n), K(_, `${H(ne).componentPrefix ?? ""} cache-write cost`), K(v, r);
			}, [
				() => th(t.call.cost?.input),
				() => th(t.call.cost?.output),
				() => th(t.call.cost?.cacheRead),
				() => th(t.call.cost?.cacheWrite)
			]), G(e, n);
		};
		q(lr, (e) => {
			H(E) && e(ur);
		});
		var dr = B(lr, 2), fr = (e) => {
			var n = eb(), r = L(n), i = z(r, !0), a = z(B(r, 2), !0);
			M(n), V((e) => {
				K(i, H(ne).totalLabel), K(a, e);
			}, [() => th(t.call.cost?.total)]), G(e, n);
		};
		q(dr, (e) => {
			H(D) && e(fr);
		}), M(dn);
		var pr = B(dn, 2), mr = (e) => {
			var n = wb(), r = L(n), i = z(r, !0), a = B(r, 2), o = L(a), s = B(o), c = (e) => {
				var t = yl();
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
				() => m3(H(he), t.call.index),
				() => Q(H(he).previousPromptTokens),
				() => Q(H(he).currentPromptTokens),
				() => h3(H(he))
			]), U("click", l, () => d()(H(he).previousCallIndex)), G(e, n);
		};
		q(pr, (e) => {
			H(he) && e(mr);
		});
		var F = B(pr, 2), hr = (e) => {
			var n = t8(), r = B(R(n), 2);
			J(r, 20, () => H(ee), (e) => e, (e, n) => {
				let r = /* @__PURE__ */ P(() => m4(n, t.indexed.analysis.economics.costBasis, t.indexed.analysis.session.source));
				var i = e8(), a = L(i), o = (e) => {
					var t = Tb(), n = R(t), i = z(n, !0), a = B(n), o = (e) => {
						var t = yl();
						V(() => K(t, `– ${H(r).impact ?? ""}`)), G(e, t);
					};
					q(a, (e) => {
						H(r).impact && e(o);
					}), V(() => K(i, H(r).title)), G(e, t);
				}, s = (e) => {
					var t = Eb();
					ye(), G(e, t);
				};
				q(a, (e) => {
					H(r) ? e(o) : e(s, -1);
				}), M(i), G(e, i);
			}), M(r), G(e, n);
		};
		q(F, (e) => {
			H(ee).length > 0 && e(hr);
		}), M(on), td(on, (e, t) => rp?.(e, t), () => ({
			state: c(),
			key: "usage"
		}));
		var gr = B(on, 2), I = B(L(gr), 2), _r = L(I), vr = z(B(L(_r), 2), !0);
		M(_r);
		var yr = B(_r, 2), br = (e) => {
			var n = n8(), r = R(n), i = z(B(L(r), 2), !0);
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
				() => rh(t.call.tokenAnalysis.residualPercent)
			]), G(e, n);
		}, xr = (e) => {
			var t = r8(), n = B(L(t), 2), r = L(n), i = B(r), a = (e) => {
				var t = yl();
				V((e) => K(t, `(${e ?? ""} of reported input)`), [() => rh((H(p).reported - H(p).reconstructed) / H(p).reported)]), G(e, t);
			};
			q(i, (e) => {
				H(p).reported > 0 && e(a);
			}), M(n), M(t), V((e) => K(r, `${e ?? ""} tokens `), [() => Z(H(p).reported - H(p).reconstructed)]), G(e, t);
		};
		q(yr, (e) => {
			t.call.tokenAnalysis.calculatedRequestTokens === null ? H(p) && e(xr, 1) : e(br);
		});
		var Sr = B(yr, 2), Cr = z(B(L(Sr), 2), !0);
		M(Sr);
		var wr = B(Sr, 2), Tr = z(B(L(wr), 2), !0);
		M(wr);
		var Er = B(wr, 2), ei = z(B(L(Er), 2), !0);
		M(Er);
		var ti = B(Er, 2), ni = z(B(L(ti), 2));
		M(ti), M(I);
		var ri = B(I, 2), ii = (e) => {
			var t = a8(), n = B(R(t), 2);
			J(n, 20, () => H(b), (e) => e, (e, t) => {
				let n = /* @__PURE__ */ P(() => cg(t));
				var r = e8(), i = L(r), a = (e) => {
					var t = Tb(), r = R(t), i = z(r, !0), a = B(r), o = (e) => {
						var t = yl();
						V(() => K(t, `– ${H(n).impact ?? ""}`)), G(e, t);
					};
					q(a, (e) => {
						H(n).impact && e(o);
					}), V(() => K(i, H(n).title)), G(e, t);
				}, o = (e) => {
					var t = i8();
					ye(), G(e, t);
				};
				q(i, (e) => {
					H(n) ? e(a) : e(o, -1);
				}), M(r), G(e, r);
			}), M(n), G(e, t);
		};
		q(ri, (e) => {
			H(b).length > 0 && e(ii);
		}), M(gr), td(gr, (e, t) => rp?.(e, t), () => ({
			state: c(),
			key: "diagnostics"
		}));
		var ai = B(gr, 2), oi = B(L(ai), 2), si = L(oi), ci = (e) => {
			var n = o8(), r = R(n), i = z(B(L(r), 2), !0);
			M(r);
			var a = B(r, 2), o = z(B(L(a), 2), !0);
			M(a);
			var s = B(a, 2), c = z(B(L(s), 2), !0);
			M(s), V((e, t, n) => {
				K(i, e), K(o, t), K(c, n);
			}, [
				() => Z(t.call.usage.cacheWrite1h),
				() => function(e) {
					return a3[e];
				}(t.call.usage.outputReasoningRelationship),
				() => Z(t.call.reportedCompletionTokens)
			]), G(e, n);
		};
		q(si, (e) => {
			t.call.usage.placeholder || e(ci);
		});
		var li = B(si, 2), ui = z(B(L(li), 2), !0);
		M(li);
		var di = B(li, 2), fi = z(B(L(di), 2), !0);
		M(di);
		var pi = B(di, 2), mi = z(B(L(pi), 2), !0);
		M(pi);
		var hi = B(pi, 2), gi = z(B(L(hi), 2), !0);
		M(hi);
		var _i = B(hi, 2), vi = z(B(L(_i), 2));
		M(_i);
		var yi = B(_i, 2), bi = (e) => {
			var n = s8(), r = z(B(L(n), 2), !0);
			M(n), V(() => K(r, t.call.tokenAnalysis.status)), G(e, n);
		};
		q(yi, (e) => {
			t.call.tokenAnalysis.status !== "unavailable" && e(bi);
		});
		var xi = B(yi, 2), Si = B(L(xi), 2), Ci = L(Si), wi = (e) => {
			var t = ob(), n = R(t), r = B(n), i = (e) => {
				var t = c8(), n = z(t, !0);
				V((e) => K(n, e), [() => wp(H(ae))]), G(e, t);
			}, a = /* @__PURE__ */ P(() => wp(H(ae)));
			q(r, (e) => {
				H(a) && e(i);
			}), V((e) => K(n, `${H(ae).provider ?? ""} / ${H(ae).model ?? ""} · ${e ?? ""} `), [() => Ep(H(ae).method)]), G(e, t);
		}, Ti = (e) => {
			var n = yl();
			V(() => K(n, `Tokenizer profile unavailable · ${t.call.tokenizationProfileId ?? ""}`)), G(e, n);
		}, Ei = (e) => {
			G(e, yl("Unavailable"));
		};
		q(Ci, (e) => {
			H(ae) ? e(wi) : t.call.tokenizationProfileId ? e(Ti, 1) : e(Ei, -1);
		}), M(Si), M(xi);
		var ea = B(xi, 2), ta = z(B(L(ea), 2));
		M(ea);
		var na = B(ea, 2), ra = z(B(L(na), 2));
		M(na), M(oi), M(ai), td(ai, (e, t) => rp?.(e, t), () => ({
			state: c(),
			key: "estimator"
		}));
		var ia = B(ai, 2), aa = B(L(ia), 2), oa = L(aa), sa = B(L(oa), 2), ca = L(sa), la = z(ca, !0);
		lh(B(ca, 2), {
			get value() {
				return t.call.sourceRecordId;
			},
			label: "source record ID"
		}), M(sa), M(oa);
		var ua = B(oa, 2), da = (e) => {
			var n = l8(), r = B(L(n), 2), i = L(r), a = z(i, !0);
			lh(B(i, 2), {
				get value() {
					return t.call.tokenizationProfileId;
				},
				label: "tokenization profile ID"
			}), M(r), M(n), V(() => K(a, t.call.tokenizationProfileId)), G(e, n);
		};
		q(ua, (e) => {
			t.call.tokenizationProfileId && e(da);
		});
		var fa = B(ua, 2), pa = (e) => {
			var n = u8(), r = B(L(n), 2), i = L(r), a = z(i, !0);
			lh(B(i, 2), {
				get value() {
					return t.call.economics.policyId;
				},
				label: "economics policy ID"
			}), M(r), M(n), V(() => K(a, t.call.economics.policyId)), G(e, n);
		};
		q(fa, (e) => {
			t.call.economics.policyId && e(pa);
		}), M(aa);
		var ma = B(aa, 2), ha = L(ma), ga = z(B(L(ha), 2), !0);
		M(ha);
		var _a = B(ha, 2), va = (e) => {
			var t = d8(), n = R(t), r = z(B(L(n), 2));
			M(n);
			var i = B(n, 2), a = B(L(i), 2), o = z(L(a), !0);
			M(a), M(i), V((e, t) => {
				K(r, `${e ?? ""} removed ·
              ${t ?? ""} retained`), K(o, H(h).id);
			}, [() => Q(H(h).sourceItemIds.length), () => Q(H(h).retainedItemIds.length)]), G(e, t);
		};
		q(_a, (e) => {
			H(h) && e(va);
		}), M(ma);
		var ya = B(ma, 2), ba = (e) => {
			var n = m8(), r = B(R(n), 2);
			J(r, 21, () => t.call.toolCallsAfter, (e) => e.id, (e, t) => {
				var n = p8(), r = L(n), i = B(r), a = z(i, !0), o = B(i, 2);
				{
					let e = /* @__PURE__ */ P(() => `${H(t).name} tool-call ID`);
					lh(o, {
						get value() {
							return H(t).id;
						},
						get label() {
							return H(e);
						}
					});
				}
				var s = B(o, 2), c = (e) => {
					G(e, f8());
				};
				q(s, (e) => {
					H(t).failed && e(c);
				}), M(n), V(() => {
					K(r, `${H(t).name ?? ""} `), K(a, H(t).id);
				}), G(e, n);
			}), M(r), G(e, n);
		};
		q(ya, (e) => {
			H(g).length > 0 && e(ba);
		});
		var xa = B(ya, 2), Sa = (e) => {
			var t = g8(), n = B(R(t), 2);
			J(n, 20, () => H(v), (e) => e, (e, t) => {
				var n = h8(), r = z(L(n), !0);
				M(n), V(() => K(r, t)), G(e, n);
			}), M(n), G(e, t);
		};
		q(xa, (e) => {
			H(v).length > 0 && e(Sa);
		});
		var Ca = B(xa, 2), wa = (e) => {
			var t = _8(), n = B(R(t), 2);
			J(n, 20, () => H(ee), (e) => e, (e, t) => {
				var n = h8(), r = z(L(n), !0);
				M(n), V(() => K(r, t)), G(e, n);
			}), M(n), G(e, t);
		};
		q(Ca, (e) => {
			H(ee).length > 0 && e(wa);
		}), M(ia), td(ia, (e, t) => rp?.(e, t), () => ({
			state: c(),
			key: "identifiers"
		})), M(n), V((e, r, i, a, c, u, d, f, p, m, h, g, _, v, y, b, x, C, w, ee, te, T, E, D, ne, O, k) => {
			Y(n, "aria-label", `${l() ? "Pinned" : "Model"} call ${t.call.index}`), K(o, `${l() ? "Pinned call" : "Call"}
          ${t.call.index ?? ""}${e ?? ""}`), K(S, `${t.call.provider ?? "Unknown provider" ?? ""} / ${t.call.model ?? "Unknown model" ?? ""}`), K(Ee, `${r ?? ""} `), Y(st, "aria-describedby", `${s}-cost`), K(ct, i), K(N, a), vt = rd(_t, 1, "cache-share svelte-1d84xhe", null, vt, { drop: H(ge) !== null }), K(mn, H(j) ? _e[H(j)] : "Input as recorded"), K(hn, c), K(vn, t.call.economics.policyId ? "Cache read" : "Cache read (raw field)"), K(yn, u), K(Sn, d), K(Cn, f), K(Tn, p), K(er, m), K(rr, H(j) ? be[H(j)] : "Fresh / uncached input share"), K(ir, h), K(vr, g), K(Cr, _), K(Tr, v), K(ei, y), K(ni, `${b ?? ""} /
            ${x ?? ""} calls`), K(ui, C), K(fi, w), K(mi, ee), K(gi, t.call.cumulativeReportedUsageCompleteness), K(vi, `${te ?? ""}
            items complete · ${T ?? ""} partial
            · ${E ?? ""} unavailable`), K(ta, `${D ?? ""} calls`), K(ra, `${ne ?? ""} /
            ${O ?? ""} /
            ${k ?? ""}`), K(la, t.call.sourceRecordId), K(ga, t.call.stopReason ?? "Unknown");
		}, [
			() => xm(t.call),
			() => t.call.usage.placeholder ? "Unavailable" : Z(t.call.reportedPromptTokens),
			() => t.call.usage.placeholder ? "Unavailable" : b4(t.call.costAssessment),
			() => v4(t.call.costAssessment, t.indexed.analysis.session.source),
			() => H(me) && H(j) ? "Unknown" : Z(t.call.usage.input),
			() => H(me) ? "Unknown" : Z(t.call.usage.cacheRead),
			() => t.call && t.call.economics.cacheWriteStatus === "unsupported" ? "Cache write (raw field)" : "Cache write",
			() => ve(),
			() => H(A) ? pe(H(A).ratio) : t.call.economics.cacheReadRatio === null ? xe(null) : "Unknown",
			() => Se(),
			() => t.call ? H(j) === "nonRead" ? "Unavailable; writes may be included in non-read input" : H(me) ? "Unknown" : xe(t.call.economics.freshRatio) : "Unknown",
			() => Z(t.call.tokenAnalysis.calculatedVisibleTokens),
			() => b6(t.call.tokenAnalysis.addedTokens, Z, H(f)),
			() => b6(t.call.tokenAnalysis.retainedTokens, Z, H(f)),
			() => b6(t.call.tokenAnalysis.droppedTokens, Z, H(f)),
			() => Z(t.call.tokenAnalysis.age.oldestLiveItemAgeCalls),
			() => Z(t.call.tokenAnalysis.age.medianLiveItemAgeCalls),
			() => Z(t.call.cumulativeReportedPromptTokens),
			() => Z(t.call.cumulativeReportedCompletionTokens),
			() => Z(t.call.cumulativeReportedReasoningTokens),
			() => oh(t.call.tokenAnalysis.estimateCoverage.completeItems, t.call.tokenAnalysis.estimateCoverage.totalItems),
			() => Q(t.call.tokenAnalysis.estimateCoverage.partialItems),
			() => Q(t.call.tokenAnalysis.estimateCoverage.unavailableItems),
			() => b6(t.call.tokenAnalysis.age.tokenWeightedMeanAgeCalls, Z, H(f)),
			() => Q(t.call.tokenAnalysis.age.itemsAtLeast5CallsOld),
			() => Q(t.call.tokenAnalysis.age.itemsAtLeast10CallsOld),
			() => Q(t.call.tokenAnalysis.age.itemsAtLeast20CallsOld)
		]), G(e, n);
	};
	q(we, (e) => {
		t.call && e(Te);
	}), G(e, Ce), pt(), i();
}
cl(["click"]);
// src/lib/components/ItemPreview.svelte
var x8 = /* @__PURE__ */ W("<pre class=\"svelte-cl7alh\"> </pre>"), S8 = /* @__PURE__ */ W("<p class=\"preview-note svelte-cl7alh\">Expanded preview truncated.</p>"), C8 = /* @__PURE__ */ W("<pre class=\"svelte-cl7alh\"> </pre> <!>", 1), w8 = /* @__PURE__ */ W("<p class=\"content-preview svelte-cl7alh\"><b>Content preview</b> <!></p>"), T8 = /* @__PURE__ */ W("<p class=\"preview-note svelte-cl7alh\">No content preview is available.</p>"), E8 = /* @__PURE__ */ W("<p class=\"preview-note svelte-cl7alh\" role=\"status\">Loading content…</p>"), ex = /* @__PURE__ */ W("<p class=\"preview-note svelte-cl7alh\" role=\"alert\"> </p> <button type=\"button\" class=\"preview-toggle svelte-cl7alh\">Retry</button>", 1), tx = /* @__PURE__ */ W("<button type=\"button\" class=\"preview-toggle svelte-cl7alh\">Load more</button>"), nx = /* @__PURE__ */ W("<button type=\"button\" class=\"preview-toggle svelte-cl7alh\"> </button>"), rx = /* @__PURE__ */ W("<div class=\"preview-details\"><!> <!> <!> <!></div>"), ix = {
	hash: "svelte-cl7alh",
	code: ".content-preview.svelte-cl7alh {color:var(--text);white-space:pre-wrap;overflow-wrap:anywhere;}.preview-note.svelte-cl7alh {color:var(--secondary);font-size:var(--text-sm);}.preview-toggle.svelte-cl7alh {display:block;width:fit-content;margin:7px 0 0 auto;min-height:28px;padding:4px 8px;font-size:var(--text-xs);color:var(--secondary);background:transparent;border:1px solid transparent;}.preview-toggle.svelte-cl7alh:enabled:hover {text-decoration:underline;background:var(--plot);}pre.svelte-cl7alh {color:var(--text);background:var(--plot);border-radius:var(--control-radius);margin:7px 0 0;padding:8px;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;}"
};
function ax(e, t) {
	ft(t, !0), ed(e, ix);
	let n = /* @__PURE__ */ P(() => t.preview?.expandedText), r = /* @__PURE__ */ P(() => H(n) !== void 0 && (H(n) !== t.preview?.text || t.preview?.expandedTruncated)), i = /* @__PURE__ */ P(() => !!t.loadItemContent && H(n) === void 0 && !!t.preview?.truncated && t.preview.kind !== "unavailable"), a = /* @__PURE__ */ F(!1), o = /* @__PURE__ */ F(null), s = /* @__PURE__ */ F(null), c = /* @__PURE__ */ F(null), l = /* @__PURE__ */ F("");
	async function u() {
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
	xf(() => H(c)?.abort());
	var d = rx(), f = L(d), p = (e) => {
		var t = x8(), n = z(t, !0);
		V(() => K(n, H(o))), G(e, t);
	}, m = (e) => {
		var r = C8(), i = R(r), a = z(i, !0), o = B(i, 2), s = (e) => {
			G(e, S8());
		};
		q(o, (e) => {
			t.preview?.expandedTruncated && e(s);
		}), V(() => K(a, H(n))), G(e, r);
	}, h = (e) => {
		var n = w8();
		n6(B(L(n), 2), { get text() {
			return t.preview.text;
		} }), M(n), G(e, n);
	}, g = (e) => {
		G(e, T8());
	};
	q(f, (e) => {
		H(a) && H(o) !== null ? e(p) : H(r) && t.legacyExpanded ? e(m, 1) : t.preview?.text ? e(h, 2) : e(g, -1);
	});
	var _ = B(f, 2), v = (e) => {
		G(e, E8());
	}, y = (e) => {
		var t = ex(), n = R(t), r = z(n, !0), i = B(n, 2);
		V(() => K(r, H(l))), U("click", i, u), G(e, t);
	};
	q(_, (e) => {
		H(c) ? e(v) : H(l) && e(y, 1);
	});
	var b = B(_, 2), x = (e) => {
		var t = tx();
		V(() => t.disabled = !!H(c)), U("click", t, u), G(e, t);
	};
	q(b, (e) => {
		H(a) && H(s) !== null && !H(l) && e(x);
	});
	var S = B(b, 2), C = (e) => {
		var t = nx(), n = z(t, !0);
		V(() => {
			Y(t, "aria-expanded", H(a)), K(n, H(a) ? "Show less" : "Show more");
		}), U("click", t, () => H(a) ? (H(c)?.abort(), I(c, null), I(o, null), I(s, null), I(l, ""), I(a, !1), void 0) : u()), G(e, t);
	}, w = (e) => {
		var n = nx(), r = z(n, !0);
		V(() => {
			Y(n, "aria-expanded", t.legacyExpanded), K(r, t.legacyExpanded ? "Show less" : "Show more");
		}), U("click", n, function(...e) {
			t.onToggleLegacy?.apply(this, e);
		}), G(e, n);
	};
	q(S, (e) => {
		H(i) || H(a) ? e(C) : H(r) && e(w, 1);
	}), M(d), G(e, d), pt();
}
cl(["click"]);
// src/lib/components/LineageLinks.svelte
var ox = /* @__PURE__ */ W("<button type=\"button\" class=\"svelte-1tjf0x2\"> </button>"), sx = /* @__PURE__ */ W("<div class=\"relations svelte-1tjf0x2\"><!></div>"), cx = /* @__PURE__ */ W("<details class=\"svelte-1tjf0x2\"><summary class=\"svelte-1tjf0x2\"> </summary> <!></details>"), lx = /* @__PURE__ */ W("<div class=\"relations svelte-1tjf0x2\"><span class=\"svelte-1tjf0x2\"> </span><!></div>"), ux = {
	hash: "svelte-1tjf0x2",
	code: "summary.svelte-1tjf0x2 {color:var(--text);cursor:pointer;}details.svelte-1tjf0x2 .relations:where(.svelte-1tjf0x2) {margin-top:5px;}.relations.svelte-1tjf0x2 {display:flex;flex-wrap:wrap;align-items:center;gap:5px;}span.svelte-1tjf0x2 {color:var(--secondary);font-size:var(--text-sm);}button.svelte-1tjf0x2 {max-width:100%;overflow-wrap:anywhere;text-align:left;}"
};
function dx(e, t) {
	ft(t, !0), ed(e, ux);
	let n = (e) => {
		var n = bl();
		J(R(n), 17, () => t.ids, fu, (e, n) => {
			let r = /* @__PURE__ */ P(() => t.itemLabel(H(n)));
			var i = ox(), a = z(i, !0);
			V(() => {
				Y(i, "aria-label", `Select ${t.direction} ${H(r)}`), K(a, H(r));
			}), U("click", i, () => t.onSelectItem(H(n))), G(e, i);
		}), G(e, n);
	}, r = /* @__PURE__ */ F(!1);
	var i = bl(), a = R(i), o = (e) => {
		var i = cx(), a = L(i), o = z(a), s = B(a, 2), c = (e) => {
			var t = sx(), r = L(t);
			n(r), M(t), G(e, t);
		};
		q(s, (e) => {
			H(r) && e(c);
		}), M(i), V(() => K(o, `${t.label ?? ""} (${t.ids.length ?? ""})`)), uf("open", "toggle", i, (e) => I(r, e), () => H(r)), G(e, i);
	}, s = (e) => {
		var r = lx(), i = L(r), a = z(i, !0), o = B(i);
		n(o), M(r), V(() => K(a, t.label)), G(e, r);
	};
	q(a, (e) => {
		t.ids.length > 3 ? e(o) : t.ids.length && e(s, 1);
	}), G(e, i), pt();
}
cl(["click"]);
function fx(e, t = null) {
	let n = new URLSearchParams({ session: e });
	return t !== null && n.set("child", t), `#${n}`;
}
// src/lib/compaction-details.ts
var px = /* @__PURE__ */ new Set(["automatic", "manual"]), mx = /* @__PURE__ */ new Set([
	"keptFromEntry",
	"recentExchange",
	"preservedSegment",
	"summaryOnly",
	"replacementHistory",
	"keptLastMessages",
	"inferredFromInput"
]), hx = [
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
function gx(e, t) {
	let n = e.details, r = (t) => {
		throw new $(`Compaction ${e.id} has ${t}`);
	};
	if (!n || typeof n != "object") return r("no details");
	n.trigger !== null && !px.has(n.trigger) && r("an unknown trigger"), n.rule !== null && !mx.has(n.rule) && r("an unknown rule"), n.instructions !== null && typeof n.instructions != "string" && r("invalid instructions");
	for (let e of hx) {
		let t = n[e];
		t !== null && (!Number.isSafeInteger(t) || t < 0) && r(`an invalid ${e}`);
	}
	let i = n.startedBeforeModelCall;
	i !== null && (!Number.isSafeInteger(i) || i < 1 || i > e.beforeModelCall) && r("a start after it is applied"), n.summaryCall !== null && !t.has(n.summaryCall) && r("an unknown summary call");
}
var _x = (e, t, n) => `${Q(e)} ${e === 1 ? t : n}`;
function vx(e, t) {
	let n = g4(t), r = e.details, i = e.retainedItemIds.length;
	switch (r.rule) {
		case "keptLastMessages": {
			let e = r.messagesKept ?? 0, t = r.messagesAddedWhileRunning;
			return `${n} kept the last ${_x(e, "message", "messages")} from when the compaction started` + (t ? `, and the ${_x(t, "message", "messages")} added while it ran.` : ".");
		}
		case "keptFromEntry": return `${n} kept everything from the first entry it marked to keep: ${_x(i, "item", "items")}.`;
		case "preservedSegment": return `${n} kept the recent messages it recorded as preserved: ${_x(r.messagesKept ?? i, "message", "messages")}.`;
		case "recentExchange": return `${n} kept its summary and the recent exchange it saved with it, as one item.`;
		case "replacementHistory": return `${n} recorded the conversation that replaced the old one; ${_x(i, "item", "items")} in it were already in context.`;
		case "summaryOnly": return `${n} kept only its summary.`;
		case "inferredFromInput": return `${n} does not record what it kept, so this was worked out from the next call's input.`;
		default: return null;
	}
}
function yx(e, t, n) {
	let r = e.details, i = g4(t), a = [];
	if (r.trigger && a.push({
		label: "Started",
		value: r.trigger === "manual" ? r.instructions ? `By the user, with the focus “${r.instructions}”` : "By the user" : `Automatically by ${i}`
	}), a.push({
		label: "When",
		value: r.startedBeforeModelCall !== null && r.startedBeforeModelCall < e.beforeModelCall ? `Started before call ${r.startedBeforeModelCall} and ran in the background; applied before call ${e.beforeModelCall}` : `Before call ${e.beforeModelCall}`
	}), r.durationMs !== null && a.push({
		label: "Took",
		value: E3(r.durationMs)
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
		value: s ? `Call ${s.index} · ${Z(s.reportedPromptTokens)} input · ${th(s.costAssessment.amount)}` : `Not recorded by ${i}`
	}), {
		rule: vx(e, t),
		rows: a,
		summaryCall: s
	};
}
// src/lib/components/ItemDetails.svelte
var bx = /* @__PURE__ */ W("<p class=\"presence-note svelte-bb734v\">This item has no model-call presence, so it has no location to reveal in Context River.</p>"), xx = /* @__PURE__ */ W("<p class=\"presence-note svelte-bb734v\"> </p>"), Sx = /* @__PURE__ */ W("<button type=\"button\">Reveal in River</button>"), Cx = /* @__PURE__ */ W("<button type=\"button\"> </button>"), wx = /* @__PURE__ */ W("<small class=\"svelte-bb734v\">Latest actual presence; not a newly pinned call.</small>"), Tx = /* @__PURE__ */ W("<small class=\"svelte-bb734v\"> </small>"), Ex = /* @__PURE__ */ W("<small class=\"svelte-bb734v\">Includes partial, heuristic or unavailable profile estimates.</small>"), e5 = /* @__PURE__ */ W("Started <a class=\"svelte-bb734v\"> </a>", 1), t5 = /* @__PURE__ */ W("<h4 class=\"svelte-bb734v\">Child session</h4> <p class=\"svelte-bb734v\"><!></p>", 1), n5 = /* @__PURE__ */ W("<p class=\"svelte-bb734v\"> </p>"), r5 = /* @__PURE__ */ W("<div><dt class=\"svelte-bb734v\"> </dt> <dd class=\"svelte-bb734v\"> </dd></div>"), i5 = /* @__PURE__ */ W("<p class=\"svelte-bb734v\"> </p> <!> <dl class=\"detail-rows compaction-rows svelte-bb734v\"></dl> <!>", 1), a5 = /* @__PURE__ */ W("<h4 class=\"svelte-bb734v\">Compaction</h4> <!> <!> <!>", 1), o5 = /* @__PURE__ */ W("<b class=\"svelte-bb734v\"> </b>"), s5 = /* @__PURE__ */ W("<li class=\"svelte-bb734v\"><!> <!></li>"), c5 = /* @__PURE__ */ W("<h4 class=\"svelte-bb734v\">Versions</h4> <ol class=\"versions svelte-bb734v\"></ol>", 1), l5 = /* @__PURE__ */ W("<!> <!>", 1), u5 = /* @__PURE__ */ W("<div class=\"lineage-actions svelte-bb734v\"><b>Lineage</b> <!></div>"), d5 = /* @__PURE__ */ W("<small class=\"metric-note\"> </small>"), f5 = /* @__PURE__ */ W(" <!>", 1), p5 = /* @__PURE__ */ W("<div><dt class=\"svelte-bb734v\">Selected estimate method</dt> <dd class=\"svelte-bb734v\"> </dd></div> <div><dt class=\"svelte-bb734v\">Selected estimate coverage</dt> <dd class=\"svelte-bb734v\"> </dd></div>", 1), m5 = /* @__PURE__ */ W("<p class=\"svelte-bb734v\">Unavailable</p>"), h5 = /* @__PURE__ */ W("<li><b> </b> </li>"), g5 = /* @__PURE__ */ W("<ul class=\"svelte-bb734v\"></ul>"), _5 = /* @__PURE__ */ W("<b> </b><!>", 1), v5 = /* @__PURE__ */ W("<b>Unrecognised diagnostic</b>. See the code in Technical identifiers.", 1), y5 = /* @__PURE__ */ W("<li><!></li>"), b5 = /* @__PURE__ */ W("<h4 class=\"svelte-bb734v\">Diagnostic explanations</h4> <ul class=\"diagnostics svelte-bb734v\"></ul>", 1), x5 = /* @__PURE__ */ W("<div><dt class=\"svelte-bb734v\">Estimate profile ID</dt> <dd class=\"svelte-bb734v\"><code class=\"svelte-bb734v\"> </code> <!></dd></div>"), S5 = /* @__PURE__ */ W("<div><dt class=\"svelte-bb734v\">Source record ID</dt> <dd class=\"svelte-bb734v\"><code class=\"svelte-bb734v\"> </code> <!></dd></div>"), C5 = /* @__PURE__ */ W("<div><dt class=\"svelte-bb734v\">Source tool-call ID</dt> <dd class=\"svelte-bb734v\"><code class=\"svelte-bb734v\"> </code> <!></dd></div>"), w5 = /* @__PURE__ */ W("<h4 class=\"svelte-bb734v\">Source metadata</h4> <ul class=\"svelte-bb734v\"></ul>", 1), T5 = /* @__PURE__ */ W("<li><code class=\"svelte-bb734v\"> </code></li>"), E5 = /* @__PURE__ */ W("<h4 class=\"svelte-bb734v\">Raw diagnostic codes</h4> <ul class=\"svelte-bb734v\"></ul>", 1), e7 = /* @__PURE__ */ W("<header class=\"item-identity svelte-bb734v\"><div class=\"svelte-bb734v\"><span class=\"svelte-bb734v\"> </span> <h3 id=\"selected-item-summary\" class=\"selected-item-summary svelte-bb734v\" tabindex=\"-1\"> </h3></div></header> <!> <!> <!> <!> <details class=\"svelte-bb734v\"><summary class=\"svelte-bb734v\">Content preview</summary> <!></details> <dl class=\"essential-metrics svelte-bb734v\"><div><dt class=\"svelte-bb734v\">Lifetime</dt> <dd class=\"svelte-bb734v\"><!></dd></div> <div><dt class=\"svelte-bb734v\"><!></dt> <dd class=\"svelte-bb734v\"> <!></dd></div> <div><dt class=\"svelte-bb734v\">Whole-session exposure<!></dt> <dd class=\"svelte-bb734v\"> <!> <!></dd></div></dl> <!> <!> <!> <!> <details class=\"item-diagnostics svelte-bb734v\"><summary class=\"svelte-bb734v\">Diagnostics</summary> <dl class=\"detail-rows svelte-bb734v\"><div><dt class=\"svelte-bb734v\">Estimate basis</dt> <dd class=\"svelte-bb734v\"><!> </dd></div> <div><dt class=\"svelte-bb734v\">Token coverage</dt> <dd class=\"svelte-bb734v\"> </dd></div> <div><dt class=\"svelte-bb734v\">Serialized diagnostic size</dt> <dd class=\"svelte-bb734v\"> </dd></div> <!></dl> <h4 class=\"svelte-bb734v\">Profile estimates</h4> <!> <!></details> <details class=\"technical-identifiers svelte-bb734v\"><summary class=\"svelte-bb734v\">Technical identifiers</summary> <dl class=\"identifier-list svelte-bb734v\"><!> <div><dt class=\"svelte-bb734v\">Context ID</dt> <dd class=\"svelte-bb734v\"><code class=\"svelte-bb734v\"> </code><!></dd></div> <!> <!></dl> <!> <!></details>", 1), t7 = /* @__PURE__ */ W("<p class=\"svelte-bb734v\">Select an item to inspect its context.</p>"), n7 = /* @__PURE__ */ W("<section class=\"item-details svelte-bb734v\" aria-live=\"polite\"><!></section>"), r7 = {
	hash: "svelte-bb734v",
	code: ".item-details.svelte-bb734v {color:var(--text);min-width:0;}.item-identity.svelte-bb734v {position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:4px 0 7px;background:var(--surface);}.item-identity.svelte-bb734v > div:where(.svelte-bb734v) {display:grid;min-width:0;gap:5px;}.item-identity.svelte-bb734v span:where(.svelte-bb734v) {display:inline-block;color:var(--text);border:1px solid var(--separator);border-radius:999px;padding:2px 7px;font-size:var(--text-sm);}h3.svelte-bb734v {color:var(--text-strong);font-size:var(--text-lg);margin:0 0 6px;overflow-wrap:anywhere;}h3.svelte-bb734v:focus {outline:2px solid var(--accent);outline-offset:2px;}a.svelte-bb734v {color:var(--accent);}h4.svelte-bb734v {margin:11px 0 4px;color:var(--text);font-size:var(--text-sm);}.presence-note.svelte-bb734v {color:var(--secondary);font-size:var(--text-sm);}details.svelte-bb734v {margin-top:10px;}summary.svelte-bb734v {color:var(--text);cursor:pointer;}.essential-metrics.svelte-bb734v,\n  .detail-rows.svelte-bb734v {display:grid;grid-template-columns:minmax(0, 1fr);gap:7px 14px;margin:10px 0 0;}dt.svelte-bb734v {color:var(--secondary);font-size:var(--text-sm);}dd.svelte-bb734v {margin:1px 0 0;overflow-wrap:anywhere;color:var(--text);}.essential-metrics.svelte-bb734v dd:where(.svelte-bb734v) small:where(.svelte-bb734v) {display:block;margin-top:2px;color:var(--secondary);font-size:var(--text-sm);}.versions.svelte-bb734v {display:grid;gap:6px;margin:0;padding:0;list-style:none;font-size:var(--text-sm);}.versions.svelte-bb734v li:where(.svelte-bb734v) {display:grid;justify-items:start;gap:2px;}.versions.svelte-bb734v b:where(.svelte-bb734v) {font-weight:600;}.versions.svelte-bb734v small:where(.svelte-bb734v) {color:var(--secondary);overflow-wrap:anywhere;}.lineage-actions.svelte-bb734v {display:grid;grid-template-columns:minmax(0, 1fr);gap:7px;margin-top:10px;}.diagnostics.svelte-bb734v,\n  .item-diagnostics.svelte-bb734v ul:where(.svelte-bb734v),\n  .technical-identifiers.svelte-bb734v ul:where(.svelte-bb734v) {margin:4px 0 0;padding-left:18px;overflow-wrap:anywhere;font-size:var(--text-sm);}.identifier-list.svelte-bb734v {display:grid;gap:7px;margin:8px 0 0;}.identifier-list.svelte-bb734v dd:where(.svelte-bb734v) {display:grid;justify-items:start;gap:4px;}code.svelte-bb734v {color:var(--secondary);overflow-wrap:anywhere;user-select:all;}.technical-identifiers.svelte-bb734v code:where(.svelte-bb734v) {display:block;}p.svelte-bb734v {margin:8px 0 0;}"
};
function i7(e, t) {
	ft(t, !0), ed(e, r7);
	let n = () => _f(a, "$threadLabels", r), [r, i] = vf(), { labels: a } = Cf(), o = (...e) => Tf(ig(...e), n()), s = X(t, "sections", 23, np), c = X(t, "onInspectCall", 3, () => {}), l = X(t, "callIndex", 3, null), u = X(t, "pinnedCallIndex", 3, null), d = X(t, "onSelectItem", 3, () => {}), f = X(t, "onRevealInRiver", 3, () => {}), p = X(t, "sessions", 19, () => []), h = /* @__PURE__ */ P(() => t.item && t.item.metadata.childSession || null), g = /* @__PURE__ */ P(() => H(h) ? p().find((e) => e.id === H(h)) : void 0), _ = /* @__PURE__ */ P(() => t.item ? t.indexed.compactionBySourceId.get(t.item.id) ?? [] : []), v = /* @__PURE__ */ P(() => t.item ? m0(t.indexed, t.item.id) : null), y = /* @__PURE__ */ P(() => H(v) ? yx(H(v), t.indexed.analysis.session.source, t.indexed.callByIndex) : null), b = /* @__PURE__ */ P(() => t.item ? t.indexed.compactionsByRetainedId.get(t.item.id) ?? [] : []), x = /* @__PURE__ */ P(() => t.item ? (t.indexed.incomingLineage.get(t.item.id) ?? []).map((e) => e.from) : []), S = /* @__PURE__ */ P(() => t.item ? (t.indexed.outgoingLineage.get(t.item.id) ?? []).map((e) => e.to) : []), C = /* @__PURE__ */ P(() => t.item ? t.indexed.versionByItemId.get(t.item.id) ?? null : null), w = /* @__PURE__ */ P(() => t.item && H(C) ? l0(t.indexed.itemById, t.indexed.versionByItemId, t.item.id) : []), ee = /* @__PURE__ */ P(() => t.indexed.analysis.modelCalls.length), te = /* @__PURE__ */ P(() => l() === null ? null : t.indexed.callByIndex.get(l()) ?? null), T = /* @__PURE__ */ P(() => u() === null ? null : t.indexed.callByIndex.get(u()) ?? null), E = /* @__PURE__ */ P(() => t.item !== null && H(T) !== null && !H(T).contextItemIds.includes(t.item.id)), D = /* @__PURE__ */ P(() => t.item?.presence.length ? t.indexed.callByIndex.get(t.item.presence[0].startCall) ?? null : null), ne = /* @__PURE__ */ P(() => t.item && t.item.presence.length > 0 ? t.indexed.callByIndex.get(t.item.lastModelCall) ?? null : null), O = /* @__PURE__ */ P(() => H(te) && H(te).contextItemIds.includes(t.item?.id ?? "") ? H(te) : u() === null ? H(ne) : null), k = /* @__PURE__ */ P(() => H(te) === null && H(O) !== null), re = /* @__PURE__ */ P(() => t.item && H(O) ? t.item.tokenEstimates.find((e) => e.profileId === H(O)?.tokenizationProfileId) : void 0), ie = /* @__PURE__ */ P(() => H(re) ? t.indexed.analysis.tokenAnalysis.profiles.find((e) => e.id === H(re).profileId) ?? null : null), ae = /* @__PURE__ */ P(() => s().expandedPreview);
	function oe() {
		I(ae, !H(ae)), s().expandedPreview = H(ae);
	}
	let se = /* @__PURE__ */ P(() => [...new Set(t.item?.tokenEstimates.flatMap((e) => e.noteCodes) ?? [])]);
	function ce(e) {
		return o(t.indexed.itemById.get(e), e);
	}
	function le(e, n) {
		return `Version ${n} · ${Em(e.presence)} · ${Z(function(e) {
			let n = t.indexed.callByIndex.get(e.firstModelCall)?.tokenizationProfileId ?? "";
			return t.indexed.itemEstimateByProfile.get(e.id)?.get(n)?.tokens ?? null;
		}(e))} tokens`;
	}
	var ue = n7(), de = L(ue), fe = (e) => {
		var n = e7(), r = R(n), i = L(r), a = L(i), l = z(a), p = z(B(a, 2), !0);
		M(i), M(r);
		var te = B(r, 2), ne = (e) => {
			G(e, bx());
		}, ue = (e) => {
			var t = xx(), n = z(t);
			V(() => K(n, `This item is not present at pinned call ${H(T).index ?? ""}. Its inspector remains selected.`)), G(e, t);
		};
		q(te, (e) => {
			t.item.presence.length === 0 ? e(ne) : H(E) && H(T) && e(ue, 1);
		});
		var de = B(te, 2), fe = (e) => {
			var n = Sx();
			U("click", n, () => f()(t.item.id)), G(e, n);
		};
		q(de, (e) => {
			t.item.presence.length > 0 && e(fe);
		});
		var pe = B(de, 2), A = (e) => {
			var t = Cx(), n = z(t);
			V(() => K(n, `Go to first appearance · ${H(D).index ?? ""}`)), U("click", t, () => c()(H(D).index)), G(e, t);
		};
		q(pe, (e) => {
			H(D) && H(D).index !== u() && e(A);
		});
		var me = B(pe, 2), he = (e) => {
			var t = xx(), n = z(t);
			V((e) => K(n, `Estimate: ${H(re).coverage ?? ""} · ${e ?? ""}`), [() => Ep(H(re).method)]), G(e, t);
		};
		q(me, (e) => {
			H(re) && (H(re).coverage !== "complete" || H(re).method === "characterHeuristic") && e(he);
		});
		var ge = B(me, 2);
		ru(B(L(ge), 2), () => JSON.stringify([t.sessionId ?? t.indexed.analysis.session.id, t.item.id]), (e) => {
			{
				let n = /* @__PURE__ */ P(() => t.sessionId ?? t.indexed.analysis.session.id);
				ax(e, {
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
						return H(ae);
					},
					onToggleLegacy: oe
				});
			}
		}), M(ge), td(ge, (e, t) => rp?.(e, t), () => ({
			state: s(),
			key: "preview"
		}));
		var j = B(ge, 2), _e = L(j), ve = B(L(_e), 2), be = L(ve), xe = (e) => {
			G(e, yl("No model-call presence"));
		}, Se = (e) => {
			var n = yl();
			V((e, t, r, i) => K(n, `${e ?? ""} · present in ${t ?? ""} of
            ${r ?? ""} calls (${i ?? ""} ranges)`), [
				() => Em(t.item.presence),
				() => Z(C1(t.item)),
				() => Z(H(ee)),
				() => Z(t.item.presence.length)
			]), G(e, n);
		};
		q(be, (e) => {
			t.item.presence.length === 0 ? e(xe) : e(Se, -1);
		}), M(ve), M(_e);
		var Ce = B(_e, 2), we = L(Ce), Te = L(we), Ee = (e) => {
			var t = yl();
			V(() => K(t, u() === null ? H(k) ? "Tokens at last included call" : "Tokens at call" : "Tokens at pinned call")), G(e, t);
		}, et = (e) => {
			G(e, yl("Tokens at pinned call · unavailable"));
		}, tt = (e) => {
			G(e, yl("Tokens at last included call · unavailable"));
		};
		q(Te, (e) => {
			H(O) && H(re) ? e(Ee) : u() === null ? e(tt, -1) : e(et, 1);
		}), M(we);
		var nt = B(we, 2), rt = L(nt), it = B(rt), at = (e) => {
			G(e, wx());
		};
		q(it, (e) => {
			H(k) && e(at);
		}), M(nt), M(Ce);
		var ot = B(Ce, 2), st = L(ot), ct = B(L(st));
		{
			let e = /* @__PURE__ */ P(() => `item-exposure-note-${t.item.id}`);
			nm(ct, {
				get id() {
					return H(e);
				},
				label: "About whole-session exposure",
				children: (e, t) => {
					ye(), G(e, yl("Estimated tokens for this item summed across every call it appears in, in token-turns.\n            This measures context exposure, not usage or cost."));
				},
				$$slots: { default: !0 }
			});
		}
		M(st);
		var lt = B(st, 2), N = L(lt), ut = B(N), dt = (e) => {
			var n = Tx(), r = z(n);
			V((e) => K(r, `Partial exposure · ${e ?? ""} calls covered`), [() => oh(t.item.tokenTurnsCoverage.coveredCalls, t.item.tokenTurnsCoverage.totalCalls)]), G(e, n);
		};
		q(ut, (e) => {
			t.item.tokenTurnsCoverage.coveredCalls < t.item.tokenTurnsCoverage.totalCalls && e(dt);
		});
		var ft = B(ut, 2), pt = (e) => {
			G(e, Ex());
		}, mt = /* @__PURE__ */ P(() => t.item.tokenEstimates.some((e) => e.coverage !== "complete" || e.method === "characterHeuristic"));
		q(ft, (e) => {
			H(mt) && e(pt);
		}), M(lt), M(ot), M(j);
		var ht = B(j, 2), gt = (e) => {
			var t = t5(), n = B(R(t), 2), r = L(n), i = (e) => {
				var t = e5(), n = B(R(t)), r = z(n, !0);
				V((e) => {
					Y(n, "href", e), K(r, H(g).displayName);
				}, [() => fx(H(g).id)]), G(e, t);
			}, a = (e) => {
				G(e, yl("Started a child session that is not listed."));
			};
			q(r, (e) => {
				H(g) ? e(i) : e(a, -1);
			}), M(n), G(e, t);
		};
		q(ht, (e) => {
			H(h) && e(gt);
		});
		var _t = B(ht, 2), vt = (e) => {
			var t = a5(), n = B(R(t), 2), r = (e) => {
				var t = n5(), n = z(t);
				V((e) => K(n, `Removed at the compaction before call ${e ?? ""}.`), [() => H(_).map((e) => e.beforeModelCall).join(", ")]), G(e, t);
			};
			q(n, (e) => {
				H(_).length > 0 && e(r);
			});
			var i = B(n, 2), a = (e) => {
				var t = n5(), n = z(t);
				V((e) => K(n, `Retained unchanged through compaction before call ${e ?? ""}.`), [() => H(b).map((e) => e.beforeModelCall).join(", ")]), G(e, t);
			};
			q(i, (e) => {
				H(b).length > 0 && e(a);
			});
			var o = B(i, 2), s = (e) => {
				var t = i5(), n = R(t), r = z(n), i = B(n, 2), a = (e) => {
					var t = n5(), n = z(t, !0);
					V(() => K(n, H(y).rule)), G(e, t);
				};
				q(i, (e) => {
					H(y).rule && e(a);
				});
				var o = B(i, 2);
				J(o, 21, () => H(y).rows, (e) => e.label, (e, t) => {
					var n = r5(), r = L(n), i = z(r, !0), a = z(B(r, 2), !0);
					M(n), V(() => {
						K(i, H(t).label), K(a, H(t).value);
					}), G(e, n);
				}), M(o);
				var s = B(o, 2), l = (e) => {
					let t = /* @__PURE__ */ P(() => H(y).summaryCall);
					var n = Cx(), r = z(n);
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
		q(_t, (e) => {
			(H(_).length > 0 || H(b).length > 0 || H(v)) && e(vt);
		});
		var yt = B(_t, 2), xt = (e) => {
			var n = c5(), r = B(R(n), 2);
			J(r, 23, () => H(w), (e) => e.id, (e, n, r) => {
				var i = s5(), a = L(i), o = (e) => {
					var t = o5(), i = z(t);
					V((e) => K(i, `${e ?? ""} · this version`), [() => le(H(n), H(r) + 1)]), G(e, t);
				}, s = (e) => {
					var t = Cx(), i = z(t, !0);
					V((e) => K(i, e), [() => le(H(n), H(r) + 1)]), U("click", t, () => d()(H(n).id)), G(e, t);
				};
				q(a, (e) => {
					H(n).id === t.item.id ? e(o) : e(s, -1);
				});
				var c = B(a, 2), l = (e) => {
					var r = Tx(), i = z(r);
					V((e) => K(i, `Call ${H(n).firstModelCall ?? ""}: ${e ?? ""}`), [() => d0(t.indexed.analysis.contextItems, t.indexed.versionByItemId, H(n).firstModelCall)]), G(e, r);
				};
				q(c, (e) => {
					H(r) > 0 && t.item.kind === "system" && e(l);
				}), M(i), G(e, i);
			}), M(r), G(e, n);
		};
		q(yt, (e) => {
			H(C) && e(xt);
		});
		var St = B(yt, 2), Ct = (e) => {
			var n = u5();
			ru(B(L(n), 2), () => JSON.stringify([t.sessionId ?? t.indexed.analysis.session.id, t.item.id]), (e) => {
				var t = l5(), n = R(t);
				{
					let e = /* @__PURE__ */ P(() => H(v) ? "Replaced items" : "Predecessors");
					dx(n, {
						get label() {
							return H(e);
						},
						direction: "predecessor",
						get ids() {
							return H(x);
						},
						itemLabel: ce,
						get onSelectItem() {
							return d();
						}
					});
				}
				dx(B(n, 2), {
					label: "Successors",
					direction: "successor",
					get ids() {
						return H(S);
					},
					itemLabel: ce,
					get onSelectItem() {
						return d();
					}
				}), G(e, t);
			}), M(n), G(e, n);
		};
		q(St, (e) => {
			(H(x).length > 0 || H(S).length > 0) && e(Ct);
		});
		var wt = B(St, 2), Tt = B(L(wt), 2), Et = L(Tt), en = B(L(Et), 2), tn = L(en), nn = (e) => {
			var t = f5(), n = R(t), r = B(n), i = (e) => {
				var t = d5(), n = z(t, !0);
				V((e) => K(n, e), [() => wp(H(ie))]), G(e, t);
			}, a = /* @__PURE__ */ P(() => wp(H(ie)));
			q(r, (e) => {
				H(a) && e(i);
			}), V((e) => K(n, `${e ?? ""} · call ${H(O).index ?? ""} `), [() => H(ie) ? `${H(ie).provider} / ${H(ie).model} · ${Ep(H(re).method)}` : Ep(H(re).method)]), G(e, t);
		}, rn = (e) => {
			var t = yl();
			V(() => K(t, `No applicable estimate at pinned call ${u() ?? ""}`)), G(e, t);
		}, an = (e) => {
			G(e, yl("No applicable model-call estimate"));
		};
		q(tn, (e) => {
			H(O) && H(re) ? e(nn) : u() === null ? e(an, -1) : e(rn, 1);
		});
		var on = B(tn);
		M(en), M(Et);
		var sn = B(Et, 2), cn = z(B(L(sn), 2));
		M(sn);
		var ln = B(sn, 2), un = z(B(L(ln), 2), !0);
		M(ln);
		var dn = B(ln, 2), fn = (e) => {
			var t = p5(), n = R(t), r = z(B(L(n), 2), !0);
			M(n);
			var i = B(n, 2), a = z(B(L(i), 2), !0);
			M(i), V(() => {
				K(r, H(re).method), K(a, H(re).coverage);
			}), G(e, t);
		};
		q(dn, (e) => {
			H(re) && e(fn);
		}), M(Tt);
		var pn = B(Tt, 4), mn = (e) => {
			G(e, m5());
		}, hn = (e) => {
			var n = g5();
			J(n, 21, () => t.item.tokenEstimates, (e) => e.profileId, (e, t) => {
				var n = h5(), r = L(n), i = z(r, !0), a = B(r);
				M(n), V((e) => {
					K(i, H(t).profileId), K(a, ` · ${e ?? ""} tokens ·
              ${H(t).method ?? ""} · ${H(t).coverage ?? ""}`);
				}, [() => Z(H(t).tokens)]), G(e, n);
			}), M(n), G(e, n);
		};
		q(pn, (e) => {
			t.item.tokenEstimates.length === 0 ? e(mn) : e(hn, -1);
		});
		var gn = B(pn, 2), _n = (e) => {
			var t = b5(), n = B(R(t), 2);
			J(n, 20, () => H(se), (e) => e, (e, t) => {
				let n = /* @__PURE__ */ P(() => cg(t));
				var r = y5(), i = L(r), a = (e) => {
					var t = _5(), r = R(t), i = z(r, !0), a = B(r), o = (e) => {
						var t = yl();
						V(() => K(t, `– ${H(n).impact ?? ""}`)), G(e, t);
					};
					q(a, (e) => {
						H(n).impact && e(o);
					}), V(() => K(i, H(n).title)), G(e, t);
				}, o = (e) => {
					var t = v5();
					ye(), G(e, t);
				};
				q(i, (e) => {
					H(n) ? e(a) : e(o, -1);
				}), M(r), G(e, r);
			}), M(n), G(e, t);
		};
		q(gn, (e) => {
			H(se).length > 0 && e(_n);
		}), M(wt), td(wt, (e, t) => rp?.(e, t), () => ({
			state: s(),
			key: "diagnostics"
		}));
		var vn = B(wt, 2), yn = B(L(vn), 2), bn = L(yn), xn = (e) => {
			var t = x5(), n = B(L(t), 2), r = L(n), i = z(r, !0);
			lh(B(r, 2), {
				get value() {
					return H(re).profileId;
				},
				label: "estimate profile ID"
			}), M(n), M(t), V(() => K(i, H(re).profileId)), G(e, t);
		};
		q(bn, (e) => {
			H(re) && e(xn);
		});
		var Sn = B(bn, 2), Cn = B(L(Sn), 2), wn = L(Cn), Tn = z(wn, !0);
		lh(B(wn), {
			get value() {
				return t.item.id;
			},
			label: "context ID"
		}), M(Cn), M(Sn);
		var En = B(Sn, 2), er = (e) => {
			var n = S5(), r = B(L(n), 2), i = L(r), a = z(i, !0);
			lh(B(i, 2), {
				get value() {
					return t.item.sourceRecordId;
				},
				label: "source record ID"
			}), M(r), M(n), V(() => K(a, t.item.sourceRecordId)), G(e, n);
		};
		q(En, (e) => {
			t.item.sourceRecordId && e(er);
		});
		var tr = B(En, 2), nr = (e) => {
			var n = C5(), r = B(L(n), 2), i = L(r), a = z(i, !0);
			lh(B(i, 2), {
				get value() {
					return t.item.sourceToolCallId;
				},
				label: "source tool-call ID"
			}), M(r), M(n), V(() => K(a, t.item.sourceToolCallId)), G(e, n);
		};
		q(tr, (e) => {
			t.item.sourceToolCallId && e(nr);
		}), M(yn);
		var rr = B(yn, 2), ir = (e) => {
			var n = w5(), r = B(R(n), 2);
			J(r, 21, () => Object.entries(t.item.metadata), fu, (e, t) => {
				let n = /* @__PURE__ */ bt(() => m(H(t), 2)), r = () => H(n)[0], i = () => H(n)[1];
				var a = h5(), o = L(a), s = z(o, !0), c = B(o);
				M(a), V(() => {
					K(s, r()), K(c, `: ${i() ?? ""}`);
				}), G(e, a);
			}), M(r), G(e, n);
		}, ar = /* @__PURE__ */ P(() => Object.keys(t.item.metadata).length > 0);
		q(rr, (e) => {
			H(ar) && e(ir);
		});
		var or = B(rr, 2), sr = (e) => {
			var t = E5(), n = B(R(t), 2);
			J(n, 20, () => H(se), (e) => e, (e, t) => {
				var n = T5(), r = z(L(n), !0);
				M(n), V(() => K(r, t)), G(e, n);
			}), M(n), G(e, t);
		};
		q(or, (e) => {
			H(se).length > 0 && e(sr);
		}), M(vn), td(vn, (e, t) => rp?.(e, t), () => ({
			state: s(),
			key: "identifiers"
		})), V((e, n, r, i, a, o) => {
			K(l, `${e ?? ""}${H(C) ? ` · version ${H(C).number} of ${H(C).count}` : ""}`), K(p, n), K(rt, `${r ?? ""} `), K(N, `${i ?? ""} `), K(on, ` · ${H(re)?.coverage ?? "unavailable" ?? ""}`), K(cn, `${a ?? ""}
            calls covered`), K(un, o), K(Tn, t.item.id);
		}, [
			() => tg(t.item.kind),
			() => o(t.item),
			() => H(re) ? `${Z(H(re).tokens)} · call ${H(O)?.index}` : "Unavailable",
			() => ah(t.item.tokenTurns),
			() => oh(t.item.tokenTurnsCoverage.coveredCalls, t.item.tokenTurnsCoverage.totalCalls),
			() => ih(t.item.displayWeight, "serializedBytes")
		]), G(e, n);
	}, pe = (e) => {
		G(e, t7());
	};
	q(de, (e) => {
		t.item ? e(fe) : e(pe, -1);
	}), M(ue), G(e, ue), pt(), i();
}
cl(["click"]);
// src/lib/components/Inspector.svelte
var a7 = /* @__PURE__ */ W("<section class=\"panel inspector-empty-prompt svelte-gu3dqx\"><div class=\"panel-head svelte-gu3dqx\"><div class=\"svelte-gu3dqx\"><h2 class=\"svelte-gu3dqx\">Inspect workspace details</h2></div></div> <p class=\"muted svelte-gu3dqx\">Select a call to inspect usage.</p> <p class=\"muted svelte-gu3dqx\">Select an item to inspect its context.</p></section>"), o7 = /* @__PURE__ */ W("<section class=\"panel svelte-gu3dqx\"><div class=\"panel-head svelte-gu3dqx\"><div class=\"svelte-gu3dqx\"><h2 class=\"svelte-gu3dqx\">Model call</h2></div> <button type=\"button\" class=\"panel-close svelte-gu3dqx\" aria-label=\"Close pinned call\">×</button></div> <!></section>"), s7 = /* @__PURE__ */ W("<section class=\"panel svelte-gu3dqx\"><div class=\"panel-head svelte-gu3dqx\"><div class=\"svelte-gu3dqx\"><h2 class=\"svelte-gu3dqx\">Context item</h2> <p class=\"svelte-gu3dqx\">Selected item</p></div> <button type=\"button\" class=\"panel-close svelte-gu3dqx\" aria-label=\"Close context item\">×</button></div> <!></section>"), c7 = /* @__PURE__ */ W("<p class=\"inspector-secondary-prompt muted svelte-gu3dqx\"> </p>"), l7 = /* @__PURE__ */ W("<p class=\"inspector-secondary-prompt muted svelte-gu3dqx\">Select an item to inspect its context.</p>"), u7 = /* @__PURE__ */ W("<!> <!> <!> <!>", 1), d7 = {
	hash: "svelte-gu3dqx",
	code: ".panel.svelte-gu3dqx {background:var(--surface);border:0;border-radius:var(--radius);padding:var(--panel-padding);margin-top:0;min-width:0;}.panel-head.svelte-gu3dqx {display:flex;justify-content:space-between;gap:16px;align-items:start;margin-bottom:10px;min-width:0;}.panel-head.svelte-gu3dqx > :where(.svelte-gu3dqx) {min-width:0;}.panel-head.svelte-gu3dqx p:where(.svelte-gu3dqx) {color:var(--secondary);margin:4px 0 0;font-size:var(--text-sm);}h2.svelte-gu3dqx {font-size:var(--text-lg);margin:0;}.inspector-empty-prompt.svelte-gu3dqx {display:flex;flex-wrap:wrap;gap:4px 12px;padding:0;background:transparent;}.inspector-empty-prompt.svelte-gu3dqx .panel-head:where(.svelte-gu3dqx) {display:none;}.inspector-empty-prompt.svelte-gu3dqx p:where(.svelte-gu3dqx) {margin:0;color:var(--secondary);font-size:var(--text-sm);}.panel-close.svelte-gu3dqx {flex-shrink:0;align-self:flex-start;font-size:18px;padding:1px 7px;}.inspector-secondary-prompt.svelte-gu3dqx {margin:0;padding:9px 11px;border:1px solid var(--separator);border-radius:var(--radius);background:var(--plot);font-size:var(--text-sm);}.muted.svelte-gu3dqx {color:var(--secondary);}"
};
function f7(e, t) {
	ed(e, d7);
	let n = X(t, "sessions", 19, () => []);
	var r = bl(), i = R(r), a = (e) => {
		G(e, a7());
	}, o = (e) => {
		var r = u7(), i = R(r), a = (e) => {
			var n = o7(), r = L(n), i = B(L(r), 2);
			M(r), b8(B(r, 2), {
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
			var r = s7(), i = L(r), a = B(L(i), 2);
			M(i);
			var o = B(i, 2);
			{
				let e = /* @__PURE__ */ P(() => t.pinnedCallIndex ?? t.hoveredCallIndex);
				i7(o, {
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
			var n = c7(), r = z(n, !0);
			V(() => K(r, t.hasCalls ? "Select a call to inspect usage." : "No call usage is available in this session.")), G(e, n);
		};
		q(c, (e) => {
			t.pinnedCall || e(l);
		});
		var u = B(c, 2), d = (e) => {
			G(e, l7());
		};
		q(u, (e) => {
			t.selectedItem || e(d);
		}), G(e, r);
	};
	q(i, (e) => {
		!t.pinnedCall && !t.selectedItem ? e(a) : e(o, -1);
	}), G(e, r);
}
cl(["click"]);
// src/lib/components/ItemHoverCard.svelte
var p7 = /* @__PURE__ */ W("<p class=\"content-preview svelte-c2davt\"><!></p>"), m7 = /* @__PURE__ */ W("<p class=\"preview-note svelte-c2davt\">Preview truncated</p>"), h7 = /* @__PURE__ */ W("<p class=\"lineage svelte-c2davt\"> </p>"), g7 = /* @__PURE__ */ W("<section class=\"item-hover-card svelte-c2davt\"><header class=\"svelte-c2davt\"><span class=\"svelte-c2davt\"> </span><strong class=\"svelte-c2davt\"> </strong></header> <!> <!> <dl class=\"svelte-c2davt\"><div class=\"svelte-c2davt\"><dt class=\"svelte-c2davt\">Present</dt> <dd class=\"svelte-c2davt\"> </dd></div> <div class=\"svelte-c2davt\"><dt class=\"svelte-c2davt\">Lifetime</dt> <dd class=\"svelte-c2davt\"> </dd></div> <div class=\"svelte-c2davt\"><dt class=\"svelte-c2davt\">Serialized size</dt> <dd class=\"svelte-c2davt\"> </dd></div> <div class=\"svelte-c2davt\"><dt class=\"svelte-c2davt\">Calculated token-turns</dt> <dd class=\"svelte-c2davt\"> </dd></div> <div class=\"svelte-c2davt\"><dt class=\"svelte-c2davt\">Token coverage</dt> <dd class=\"svelte-c2davt\"> </dd></div></dl> <!></section>"), _7 = {
	hash: "svelte-c2davt",
	code: ".item-hover-card.svelte-c2davt {min-width:300px;max-width:360px;padding:10px;color:var(--text);background:var(--surface);border:1px solid var(--control-border);border-radius:var(--radius);box-shadow:0 10px 30px var(--shadow);}header.svelte-c2davt {display:flex;flex-direction:column;gap:4px;margin-bottom:10px;}header.svelte-c2davt span:where(.svelte-c2davt) {width:fit-content;color:var(--text);border:1px solid var(--separator);border-radius:999px;padding:2px 7px;font-size:var(--text-sm);}header.svelte-c2davt strong:where(.svelte-c2davt) {color:var(--text-strong);overflow-wrap:anywhere;}dl.svelte-c2davt {display:grid;grid-template-columns:repeat(2, minmax(120px, 1fr));gap:7px;margin:0;}dl.svelte-c2davt div:where(.svelte-c2davt) {background:var(--plot);border-radius:var(--control-radius);padding:6px 8px;}dt.svelte-c2davt {color:var(--secondary);font-size:var(--text-sm);}dd.svelte-c2davt {margin:1px 0 0;color:var(--text-strong);}p.svelte-c2davt {margin:9px 0 0;}.content-preview.svelte-c2davt {margin:0 0 9px;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--text);}.preview-note.svelte-c2davt {color:var(--secondary);font-size:var(--text-sm);}.lineage.svelte-c2davt {border-left:3px dashed var(--compaction);padding-left:8px;color:var(--compaction-text);}"
};
function v7(e, t) {
	ft(t, !0), ed(e, _7);
	let n = () => _f(a, "$threadLabels", r), [r, i] = vf(), { labels: a } = Cf(), o = (...e) => Tf(ig(...e), n()), s = /* @__PURE__ */ P(() => t.item ? t.indexed.compactionBySourceId.get(t.item.id) ?? [] : []), c = /* @__PURE__ */ P(() => t.item ? m0(t.indexed, t.item.id) : null), l = /* @__PURE__ */ P(() => H(s).length > 0 ? `Removed at the compaction before call ${H(s).map((e) => e.beforeModelCall).join(", ")}` : H(c) ? `Replaces ${Q(H(c).sourceItemIds.length)} ${H(c).sourceItemIds.length === 1 ? "item" : "items"} removed at the compaction before call ${H(c).beforeModelCall}` : null);
	var u = bl(), d = R(u), f = (e) => {
		var n = g7(), r = L(n), i = L(r), a = z(i, !0), s = z(B(i), !0);
		M(r);
		var c = B(r, 2), u = (e) => {
			var n = p7();
			n6(L(n), { get text() {
				return t.item.preview.text;
			} }), M(n), G(e, n);
		};
		q(c, (e) => {
			t.item.preview?.text && e(u);
		});
		var d = B(c, 2), f = (e) => {
			G(e, m7());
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
		var S = B(b, 2), C = z(B(L(S), 2), !0);
		M(S), M(p);
		var w = B(p, 2), ee = (e) => {
			var t = h7(), n = z(t, !0);
			V(() => K(n, H(l))), G(e, t);
		};
		q(w, (e) => {
			H(l) && e(ee);
		}), M(n), V((e, r, i, o, c, l, u) => {
			Y(n, "aria-label", e), K(a, r), K(s, i), K(h, `Calls ${t.item.firstModelCall ?? ""}–${t.item.lastModelCall ?? ""}`), K(_, `${o ?? ""} calls · ${t.item.presence.length ?? ""} range${t.item.presence.length === 1 ? "" : "s"}`), K(y, c), K(x, l), K(C, u);
		}, [
			() => `Context item ${o(t.item)}`,
			() => tg(t.item.kind),
			() => o(t.item),
			() => C1(t.item),
			() => ih(t.item.displayWeight, "serializedBytes"),
			() => ah(w1(t.item)),
			() => oh(t.item.tokenTurnsCoverage.coveredCalls, t.item.tokenTurnsCoverage.totalCalls)
		]), G(e, n);
	};
	q(d, (e) => {
		t.item && e(f);
	}), G(e, u), pt(), i();
}
// src/lib/session-label.ts
var y7 = new Intl.DateTimeFormat(void 0, {
	day: "numeric",
	month: "short",
	hour: "numeric",
	minute: "2-digit"
}), b7 = new Intl.DateTimeFormat(void 0, {
	day: "numeric",
	month: "short",
	year: "numeric",
	hour: "numeric",
	minute: "2-digit"
});
new Intl.NumberFormat(void 0, { maximumFractionDigits: 1 });
function x7(e, t = /* @__PURE__ */ new Date()) {
	if (!e) return null;
	let n = new Date(e);
	return Number.isNaN(n.getTime()) ? null : (n.getFullYear() === t.getFullYear() ? y7 : b7).format(n);
}
// src/lib/components/SessionSummary.svelte
var S7 = /* @__PURE__ */ W(": <b class=\"svelte-m8zdew\"> </b>", 1), C7 = /* @__PURE__ */ W("<span class=\"price-source svelte-m8zdew\"> <!>.</span>"), w7 = /* @__PURE__ */ W(" <!>", 1), T7 = /* @__PURE__ */ W("<b class=\"svelte-m8zdew\"> </b>"), E7 = /* @__PURE__ */ W("<small class=\"metric-note svelte-m8zdew\"> </small>"), e9 = /* @__PURE__ */ W("<div class=\"cost-metric svelte-m8zdew\"><span class=\"svelte-m8zdew\"> <!><!></span> <!> <!> <!></div>"), t9 = /* @__PURE__ */ W("<div class=\"compact-metrics svelte-m8zdew\"><span class=\"svelte-m8zdew\"> </span> <span class=\"svelte-m8zdew\"> </span> <span class=\"svelte-m8zdew\"> </span> <!></div>"), n9 = /* @__PURE__ */ W("<div class=\"primary-metrics svelte-m8zdew\"><div class=\"svelte-m8zdew\"><span class=\"svelte-m8zdew\">Model calls</span><b class=\"svelte-m8zdew\"> </b></div> <div class=\"svelte-m8zdew\"><span class=\"svelte-m8zdew\">Avg calls per user turn</span><b class=\"svelte-m8zdew\"> </b></div> <div class=\"svelte-m8zdew\"><span class=\"svelte-m8zdew\">Peak context</span> <b class=\"svelte-m8zdew\"> </b></div> <!></div>"), r9 = /* @__PURE__ */ W("<p><strong> </strong> <span class=\"svelte-m8zdew\"> </span></p>"), i9 = /* @__PURE__ */ W("<li class=\"svelte-m8zdew\"> </li>"), a9 = /* @__PURE__ */ W("<ul class=\"estimate-reasons svelte-m8zdew\"></ul>"), o9 = /* @__PURE__ */ W("<p class=\"estimate-lead svelte-m8zdew\"> </p> <!>", 1), s9 = /* @__PURE__ */ W("Not recorded<!>", 1), c9 = /* @__PURE__ */ W("<div class=\"title svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Title</dt> <dd class=\"svelte-m8zdew\"> </dd></div>"), l9 = /* @__PURE__ */ W("<span class=\"svelte-m8zdew\"> </span>"), u9 = /* @__PURE__ */ W("<button type=\"button\" class=\"maximum svelte-m8zdew\"> </button>"), d9 = /* @__PURE__ */ W("<td class=\"svelte-m8zdew\"><!></td>"), f9 = /* @__PURE__ */ W("<td class=\"svelte-m8zdew\"> </td><td class=\"svelte-m8zdew\"> </td><td class=\"svelte-m8zdew\"> </td> <!>", 1), p9 = /* @__PURE__ */ W("<td class=\"svelte-m8zdew\">Unavailable</td>"), m9 = /* @__PURE__ */ W("<th scope=\"col\" class=\"svelte-m8zdew\">Max</th>"), h9 = /* @__PURE__ */ W("Cost includes only fully priced turns and uses the low end of ranges.\n                        Subscription API equivalents are not charges. <span class=\"sample svelte-m8zdew\"> </span>", 1), g9 = /* @__PURE__ */ W("Elapsed time runs from the user request to the completed response, including\n                        tool work. Only turns with known times count. <span class=\"sample svelte-m8zdew\"> </span>", 1), _9 = /* @__PURE__ */ W("<div class=\"table-scroll svelte-m8zdew\" role=\"region\" aria-label=\"User turn statistics\" tabindex=\"0\"><table class=\"svelte-m8zdew\"><thead class=\"svelte-m8zdew\"><tr class=\"svelte-m8zdew\"><td class=\"svelte-m8zdew\"></td><th scope=\"col\" aria-label=\"Average\" class=\"svelte-m8zdew\"><span class=\"average svelte-m8zdew\">Average</span><span class=\"abbreviated svelte-m8zdew\">Avg</span></th><th scope=\"col\" class=\"svelte-m8zdew\">Median</th><th scope=\"col\" class=\"svelte-m8zdew\">P90</th><!></tr></thead><tbody class=\"svelte-m8zdew\"><tr class=\"svelte-m8zdew\"><th scope=\"row\" class=\"svelte-m8zdew\">Model calls</th><!></tr><tr class=\"svelte-m8zdew\"><th scope=\"row\" class=\"svelte-m8zdew\">Cost (USD)<!></th><!></tr><tr class=\"svelte-m8zdew\"><th scope=\"row\" class=\"svelte-m8zdew\">Elapsed time<!></th><!></tr></tbody></table></div>"), v9 = /* @__PURE__ */ W("<div><dt class=\"svelte-m8zdew\"> </dt> <dd class=\"svelte-m8zdew\"> <!></dd></div>"), y9 = /* @__PURE__ */ W("<div><dt class=\"svelte-m8zdew\"> </dt> <dd class=\"svelte-m8zdew\"> </dd></div>"), b9 = /* @__PURE__ */ W("<div><dt class=\"svelte-m8zdew\">Cache-write limits</dt> <dd class=\"svelte-m8zdew\">Some calls do not record cache writes, so a 0 for those calls may hide real writes.\n                See each call's audited policy.</dd></div>"), x9 = /* @__PURE__ */ W("<div><dt class=\"svelte-m8zdew\">Fallback code</dt> <dd class=\"svelte-m8zdew\"><code class=\"svelte-m8zdew\"> </code></dd></div>"), S9 = /* @__PURE__ */ W("<div><dt class=\"svelte-m8zdew\">Reconciliation (complete / comparable calls)</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div><dt class=\"svelte-m8zdew\">Residual median / maximum</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div><dt class=\"svelte-m8zdew\">Negative residual calls</dt> <dd class=\"svelte-m8zdew\"> </dd></div>", 1), C9 = /* @__PURE__ */ W("<div><dt class=\"svelte-m8zdew\">Calls where the estimate exceeds reported input</dt> <dd class=\"svelte-m8zdew\"> </dd></div>"), w9 = /* @__PURE__ */ W("<li> <!></li>"), T9 = /* @__PURE__ */ W("<h4 class=\"svelte-m8zdew\">Tokenization profiles</h4> <ul class=\"profiles svelte-m8zdew\"></ul>", 1), E9 = /* @__PURE__ */ W("<p class=\"svelte-m8zdew\">Child session of <a class=\"svelte-m8zdew\"> </a></p>"), eS = /* @__PURE__ */ W("<p class=\"svelte-m8zdew\">Forked from <a class=\"svelte-m8zdew\"> </a></p>"), tS = /* @__PURE__ */ W("<li><a class=\"svelte-m8zdew\"> </a></li>"), nS = /* @__PURE__ */ W("<details><summary class=\"disclosure svelte-m8zdew\"> </summary> <ul class=\"svelte-m8zdew\"></ul></details>"), rS = /* @__PURE__ */ W("<div class=\"session-relations svelte-m8zdew\"><!> <!> <!></div>"), iS = /* @__PURE__ */ W("<section class=\"summary svelte-m8zdew\" aria-label=\"Session summary\"><!> <!> <div class=\"session-status svelte-m8zdew\"><div> <!></div> <details class=\"session-details svelte-m8zdew\" id=\"session-details\"><summary class=\"disclosure svelte-m8zdew\" id=\"session-details-summary\">Session details</summary> <div class=\"detail-columns svelte-m8zdew\"><section><h3 class=\"svelte-m8zdew\">Usage breakdown</h3> <dl class=\"svelte-m8zdew\"><div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Input tokens<!></dt> <dd class=\"svelte-m8zdew\"> <!></dd></div> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Output tokens</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Reasoning tokens</dt> <dd class=\"svelte-m8zdew\"><!></dd></div> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Cache-read share<!></dt> <dd class=\"svelte-m8zdew\"> </dd></div></dl></section> <section><h3 class=\"svelte-m8zdew\">Session metadata</h3> <dl class=\"svelte-m8zdew\"><div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Provider</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Model</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <!> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Working directory</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Compactions</dt> <dd class=\"svelte-m8zdew\"> </dd></div></dl></section> <section class=\"turn-stats svelte-m8zdew\"><h3 class=\"svelte-m8zdew\">Per user turn <!></h3> <!></section></div> <details class=\"diagnostics svelte-m8zdew\"><summary class=\"disclosure svelte-m8zdew\">Diagnostics</summary> <dl class=\"svelte-m8zdew\"><div><dt class=\"svelte-m8zdew\">Reported usage completeness</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div><dt class=\"svelte-m8zdew\">Usage policy coverage (complete / partial / missing / unsupported)</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <!> <!> <!> <!> <div><dt class=\"svelte-m8zdew\">Estimate coverage (complete / partial / unavailable)</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div><dt class=\"svelte-m8zdew\">Calculated token-turns</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div><dt class=\"svelte-m8zdew\">Token-turn exposure coverage</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <!> <div><dt class=\"svelte-m8zdew\">Tokenizer methods</dt> <dd class=\"svelte-m8zdew\"> </dd></div></dl> <!></details></details></div> <!></section>"), aS = {
	hash: "svelte-m8zdew",
	code: ".trace-notice.svelte-m8zdew {border-inline-start:2px solid var(--border);margin:0;padding:0.35rem 0.65rem;font-size:0.82rem;}.trace-notice.unreadable.svelte-m8zdew {border-inline-start-color:var(--warning);}.trace-notice.svelte-m8zdew span:where(.svelte-m8zdew) {display:block;}.session-relations.svelte-m8zdew {margin-top:8px;color:var(--secondary);font-size:13px;}.session-relations.svelte-m8zdew p:where(.svelte-m8zdew) {margin:0 0 4px;}.session-relations.svelte-m8zdew ul:where(.svelte-m8zdew) {margin:6px 0 0;padding-left:20px;}.session-relations.svelte-m8zdew a:where(.svelte-m8zdew) {color:var(--accent);}.summary.svelte-m8zdew {container-type:inline-size;margin-top:16px;min-width:0;}.compact-metrics.svelte-m8zdew {display:flex;flex-wrap:wrap;gap:2px 0;margin:0 0 4px;color:var(--text-strong);font-weight:600;font-variant-numeric:tabular-nums;}.cost-metric.svelte-m8zdew {overflow-wrap:anywhere;}.compact-metrics.svelte-m8zdew > span:where(.svelte-m8zdew)::after {content:'·';margin:0 6px;color:var(--secondary);font-weight:400;}.primary-metrics.svelte-m8zdew {display:grid;grid-template-columns:repeat(4, minmax(0, 1fr));gap:9px;}.primary-metrics.svelte-m8zdew > div:where(.svelte-m8zdew) {min-width:0;padding:8px 12px 8px 0;}.primary-metrics.svelte-m8zdew span:where(.svelte-m8zdew) {display:block;color:var(--secondary);font-size:var(--text-sm);}.primary-metrics.svelte-m8zdew b:where(.svelte-m8zdew) {display:block;color:var(--text-strong);margin-top:2px;overflow-wrap:anywhere;font-variant-numeric:tabular-nums;}.metric-note.svelte-m8zdew {display:block;color:var(--secondary);font-size:var(--text-sm);font-weight:normal;}.session-status.svelte-m8zdew {margin-top:8px;}.session-status.svelte-m8zdew::after {content:'';display:block;clear:both;}.estimate-level.svelte-m8zdew {float:left;display:inline-flex;align-items:center;margin:0 16px 0 0;color:var(--secondary);font-size:var(--text-md);}.estimate-level.good.svelte-m8zdew {color:var(--accent);}.estimate-level.partial.svelte-m8zdew {color:var(--warning);}.estimate-level.rough.svelte-m8zdew {color:var(--error);}.price-source.svelte-m8zdew {display:block;margin-top:6px;color:var(--secondary);}.estimate-lead.svelte-m8zdew {margin:0;}.estimate-reasons.svelte-m8zdew {margin:8px 0 0;padding-left:18px;}.estimate-reasons.svelte-m8zdew li:where(.svelte-m8zdew) + li:where(.svelte-m8zdew) {margin-top:4px;}.session-details.svelte-m8zdew {max-width:100%;color:var(--text);}.session-details.svelte-m8zdew > summary:where(.svelte-m8zdew) {float:left;}.profiles.svelte-m8zdew {color:var(--secondary);}summary.svelte-m8zdew {cursor:pointer;width:fit-content;}.turn-stats.svelte-m8zdew {grid-column:1 / -1;border-top:1px solid var(--separator);padding-top:15px;min-width:0;font-size:var(--text-sm);}.table-scroll.svelte-m8zdew {overflow-x:auto;}table.svelte-m8zdew {border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;}th.svelte-m8zdew {color:var(--secondary);font-weight:normal;}th.svelte-m8zdew,\n  td.svelte-m8zdew {text-align:left;padding:7px 3px 7px 0;white-space:nowrap;}th.svelte-m8zdew:last-child,\n  td.svelte-m8zdew:last-child {padding-right:0;}.abbreviated.svelte-m8zdew {display:none;}\n  @container (width < 40rem) {th.svelte-m8zdew,\n    td.svelte-m8zdew {padding-right:7px;}td.svelte-m8zdew,\n    .maximum.svelte-m8zdew {white-space:normal;}\n  }.maximum.svelte-m8zdew {background:none;border:0;padding:0;font:inherit;color:inherit;text-align:left;text-decoration:underline;text-underline-offset:3px;cursor:pointer;}.maximum.svelte-m8zdew:focus-visible {outline:2px solid currentColor;outline-offset:-1px;}tbody.svelte-m8zdew tr:where(.svelte-m8zdew) {border-top:1px solid var(--separator);}tbody.svelte-m8zdew tr:where(.svelte-m8zdew):last-child > :where(.svelte-m8zdew) {padding-bottom:5px;}thead.svelte-m8zdew th:where(.svelte-m8zdew) {padding-top:3px;font-weight:500;}h3.svelte-m8zdew span:where(.svelte-m8zdew) {margin-left:8px;font-weight:normal;font-size:var(--text-sm);color:var(--secondary);}.sample.svelte-m8zdew {display:block;margin-top:6px;}.detail-columns.svelte-m8zdew {clear:both;display:grid;grid-template-columns:minmax(0, 1fr);align-items:start;row-gap:18px;margin-top:10px;padding:16px;background:var(--surface);border:1px solid var(--separator);border-radius:var(--radius);}\n  @container (width < 23rem) {.detail-columns.svelte-m8zdew {padding-inline:8px;}.average.svelte-m8zdew {display:none;}.abbreviated.svelte-m8zdew {display:inline;}\n  }\n  @container (min-width: 40rem) {.detail-columns.svelte-m8zdew {grid-template-columns:repeat(2, minmax(0, 1fr));--field-spacing: 14px;}table.svelte-m8zdew {table-layout:fixed;}thead.svelte-m8zdew tr:where(.svelte-m8zdew) > :where(.svelte-m8zdew):nth-child(-n + 3) {width:25%;}th.svelte-m8zdew,\n    td.svelte-m8zdew {white-space:normal;overflow-wrap:anywhere;}\n  }.detail-columns.svelte-m8zdew dl:where(.svelte-m8zdew) {gap:12px 0;overflow-wrap:anywhere;}.detail-columns.svelte-m8zdew dl:where(.svelte-m8zdew) > div:where(.svelte-m8zdew) {padding-inline-end:var(--field-spacing, 6px);}.title.svelte-m8zdew {grid-column:1 / -1;}h3.svelte-m8zdew {margin:0 0 7px;color:var(--text);font-size:var(--text-md);}h4.svelte-m8zdew {margin:10px 0 4px;font-size:var(--text-sm);}dl.svelte-m8zdew {display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:6px 14px;margin:0;}dt.svelte-m8zdew {color:var(--secondary);font-size:var(--text-sm);}dd.svelte-m8zdew {margin:1px 0 0;overflow-wrap:anywhere;color:var(--text);}.diagnostics.svelte-m8zdew {margin-top:10px;padding:0 12px;}.diagnostics.svelte-m8zdew > dl:where(.svelte-m8zdew) {margin-top:8px;}.profiles.svelte-m8zdew {margin:0;padding-left:18px;font-size:var(--text-sm);overflow-wrap:anywhere;}code.svelte-m8zdew {overflow-wrap:anywhere;color:var(--secondary);}"
};
function oS(e, t) {
	let n = xl();
	ft(t, !0), ed(e, aS);
	let r = (e) => {
		var t = e9(), n = L(t), r = L(n, !0), i = B(r), a = (e) => {
			var t = S7(), n = z(B(R(t)), !0);
			V(() => K(n, H(oe))), G(e, t);
		};
		q(i, (e) => {
			o() && e(a);
		}), nm(B(i), {
			id: "session-cost-note",
			label: "About session cost",
			children: (e, t) => {
				ye();
				var n = w7(), r = R(n), i = B(r), a = (e) => {
					var t = C7(), n = L(t), r = B(n), i = (e) => {
						var t = yl();
						V((e) => K(t, `, with corrections from model-prices ${e ?? ""}`), [() => H(ce).amendmentsImportedFrom.slice(0, 7)]), G(e, t);
					};
					q(r, (e) => {
						H(ce).amendmentsImportedFrom && e(i);
					}), ye(), M(t), V((e, t) => K(n, `Prices from models.dev ${e ?? ""} (${t ?? ""})`), [() => H(ce).modelsDevCommit.slice(0, 7), () => H(ce).modelsDevCommittedAt.slice(0, 10)]), G(e, t);
				};
				q(i, (e) => {
					H(ie).showPrices && e(a);
				}), V(() => K(r, `${H(ie).help ?? ""} `)), G(e, n);
			},
			$$slots: { default: !0 }
		}), M(n);
		var s = B(n, 2), c = (e) => {
			var t = T7(), n = z(t, !0);
			V(() => K(n, H(oe))), G(e, t);
		};
		q(s, (e) => {
			o() || e(c);
		});
		var l = B(s, 2), u = (e) => {
			var t = E7(), n = z(t, !0);
			V((e) => K(n, e), [() => [H(ae)?.note, H(se)].filter(Boolean).join(" · ")]), G(e, t);
		};
		q(l, (e) => {
			(H(se) || !o() && H(ae)) && e(u);
		});
		var d = B(l, 2), f = (e) => {
			var t = E7(), n = z(t, !0);
			V(() => K(n, H(ae).split)), G(e, t);
		};
		q(d, (e) => {
			H(ae)?.split && e(f);
		}), M(t), V(() => K(r, H(ie).label)), G(e, t);
	}, i = X(t, "sessionId", 3, null), a = X(t, "sessions", 19, () => []), o = X(t, "compact", 3, !1), s = /* @__PURE__ */ P(() => a().find((e) => e.id === i())), c = /* @__PURE__ */ P(() => H(s)?.parentReference ? a().find((e) => e.id === H(s).parentReference) : void 0), l = /* @__PURE__ */ P(() => i() ? function(e, t) {
		return e.filter((e) => e.parentReference === t);
	}(a(), i()) : []), u = /* @__PURE__ */ P(() => H(s)?.forkedFromReference ? a().find((e) => e.id === H(s)?.forkedFromReference) : void 0), d = (e) => [
		e.displayName,
		e.subagentType,
		x7(e.startedAt)
	].filter(Boolean).join(" · "), p = /* @__PURE__ */ P(() => t.indexed.analysis), m = /* @__PURE__ */ P(() => H(p).session), h = /* @__PURE__ */ P(() => H(p).tokenAnalysis), g = /* @__PURE__ */ P(() => H(p).userTurnStats), _ = /* @__PURE__ */ P(() => H(g) && [
		H(g).calls,
		H(g).costUsd,
		H(g).elapsedMs
	].some((e) => e.max !== void 0)), v = /* @__PURE__ */ P(() => H(g) && `${Q(H(g).calls.count)} ${H(g).calls.count === 1 ? "turn" : "turns"}`), y = (e) => e?.toLocaleString("en-AU", { maximumFractionDigits: 2 }) ?? "Unavailable", b = /* @__PURE__ */ P(() => y(H(g)?.calls.average ?? null)), x = /* @__PURE__ */ P(() => H(p).economics), S = /* @__PURE__ */ P(() => H(p).modelCalls.length - H(m).reportedUsageCoverage.failedAttemptCalls), C = /* @__PURE__ */ P(() => H(x).cacheReadRatio != null && H(x).cacheReadEligibleCalls < H(S)), w = /* @__PURE__ */ P(() => [...new Set(H(p).modelCalls.map((e) => e.provider).filter(Boolean))].join(", ") || "Unknown"), ee = /* @__PURE__ */ P(() => [...new Set(H(p).modelCalls.filter((e) => !e.usage.placeholder).map((e) => e.model).filter(Boolean))].join(", ") || "Unknown"), te = /* @__PURE__ */ P(() => H(h).itemEstimateCoverage), T = /* @__PURE__ */ P(() => E2(t.indexed)), E = /* @__PURE__ */ P(() => g2(H(p))), D = /* @__PURE__ */ P(() => d4(H(x).costBasis, H(m).source)), ne = /* @__PURE__ */ P(() => H(p).modelCalls.some((e) => e.economics.cacheWriteStatus === "notRetainedByPi")), O = /* @__PURE__ */ P(() => H(m).reconciliationComparableCalls > 0), k = /* @__PURE__ */ P(() => H(O) ? null : u2(t.indexed)), re = /* @__PURE__ */ P(() => H(m).costSummary), ie = /* @__PURE__ */ P(() => t3(H(m).source, H(p).modelCalls)), ae = /* @__PURE__ */ P(() => r3(H(re), H(ie).estimated)), oe = /* @__PURE__ */ P(() => function(e, t) {
		return e?.amount == null ? "Unknown" : `${e.value}${t ? " (Partial)" : ""}`;
	}(H(ae), H(re).unknownCalls > 0)), se = /* @__PURE__ */ P(() => i3(H(re))), ce = /* @__PURE__ */ P(() => H(re).priceData), le = /* @__PURE__ */ P(() => H(m).reportedCostTotal === null ? null : o3(H(m).reportedCostCoverage)), ue = /* @__PURE__ */ P(() => H(m).reportedPromptTokens === null ? null : o3(H(m).reportedUsageCoverage));
	var de = iS(), fe = L(de), pe = (e) => {
		var t = t9(), n = L(t), i = z(n), a = B(n, 2), o = z(a), s = B(a, 2), c = z(s), l = B(s, 2);
		r(l), M(t), V((e, t) => {
			K(i, `${e ?? ""}
        ${H(p).modelCalls.length === 1 ? "call" : "calls"}`), K(o, `Avg calls per user turn: ${H(b) ?? ""}`), K(c, `Peak context: ${t ?? ""}`);
		}, [() => Q(H(p).modelCalls.length), () => Z(H(m).peakCalculatedVisibleTokens)]), G(e, t);
	}, A = (e) => {
		var t = n9(), n = L(t), i = z(B(L(n)), !0);
		M(n);
		var a = B(n, 2), o = z(B(L(a)), !0);
		M(a);
		var s = B(a, 2), c = z(B(L(s), 2), !0);
		M(s);
		var l = B(s, 2);
		r(l), M(t), V((e, t) => {
			K(i, e), K(o, H(b)), K(c, t);
		}, [() => Q(H(p).modelCalls.length), () => H(m).peakCalculatedVisibleTokens === null ? "Unknown" : ih(H(m).peakCalculatedVisibleTokens, "calculatedTokens")]), G(e, t);
	};
	q(fe, (e) => {
		o() ? e(pe) : e(A, -1);
	});
	var me = B(fe, 2), he = (e) => {
		var t = r9();
		let n;
		var r = L(t), i = z(r, !0), a = z(B(r, 2), !0);
		M(t), V(() => {
			n = rd(t, 1, "trace-notice svelte-m8zdew", null, n, { unreadable: H(E).unreadable }), K(i, H(E).title), K(a, H(E).detail);
		}), G(e, t);
	};
	q(me, (e) => {
		H(E) && e(he);
	});
	var ge = B(me, 2), j = L(ge), _e = L(j, !0), ve = B(_e);
	{
		let e = /* @__PURE__ */ P(() => `Why are estimates ${H(T).level}?`);
		nm(ve, {
			id: "estimate-quality-note",
			get label() {
				return H(e);
			},
			children: (e, t) => {
				var n = o9(), r = R(n), i = z(r, !0), a = B(r, 2), o = (e) => {
					var t = a9();
					J(t, 20, () => H(T).reasons, (e) => e, (e, t) => {
						var n = i9(), r = z(n, !0);
						V(() => K(r, t)), G(e, n);
					}), M(t), G(e, t);
				};
				q(a, (e) => {
					H(T).reasons.length > 0 && e(o);
				}), V(() => K(i, H(T).lead)), G(e, n);
			},
			$$slots: { default: !0 }
		});
	}
	M(j);
	var be = B(j, 2), xe = B(L(be), 2), Se = L(xe), Ce = B(L(Se), 2), we = L(Ce), Te = L(we);
	nm(B(L(Te)), {
		id: "input-tokens-note",
		label: "About input tokens",
		children: (e, t) => {
			ye(), G(e, yl("Input tokens summed over every call. Each call sends the whole context again, so\n                  most of these are cache reads."));
		},
		$$slots: { default: !0 }
	}), M(Te);
	var Ee = B(Te, 2), et = L(Ee), tt = B(et), nt = (e) => {
		var t = E7(), n = z(t, !0);
		V(() => K(n, H(ue))), G(e, t);
	};
	q(tt, (e) => {
		H(ue) && e(nt);
	}), M(Ee), M(we);
	var rt = B(we, 2), it = z(B(L(rt), 2), !0);
	M(rt);
	var at = B(rt, 2), ot = B(L(at), 2), st = L(ot), ct = (e) => {
		var t = s9();
		nm(B(R(t)), {
			id: "reasoning-tokens-note",
			label: "Why reasoning tokens are not recorded",
			children: (e, t) => {
				ye();
				var n = yl();
				V((e) => K(n, `${e ?? ""} does not record reasoning tokens separately for these
                    calls. Any reasoning is included in the output tokens.`), [() => g4(H(m).source)]), G(e, n);
			},
			$$slots: { default: !0 }
		}), G(e, t);
	}, lt = (e) => {
		var t = yl();
		V((e) => K(t, e), [() => Z(H(m).reportedReasoningTokens)]), G(e, t);
	};
	q(st, (e) => {
		H(m).reportedReasoningTokens === null ? e(ct) : e(lt, -1);
	}), M(ot), M(at);
	var N = B(at, 2), ut = L(N);
	nm(B(L(ut)), {
		id: "cache-read-share-note",
		label: "About cache-read share",
		children: (e, t) => {
			ye();
			var n = w7(), r = R(n), i = B(r), a = (e) => {
				G(e, yl("Only calls with all three recorded input counters qualify."));
			}, o = (e) => {
				G(e, yl("The provider and API must also be supported."));
			}, s = (e) => {
				G(e, yl("Only matched traces record cache reads, not session totals."));
			}, c = (e) => {
				G(e, yl("Calls with positive cache writes are excluded."));
			};
			q(i, (e) => {
				H(m).source === "opencode" ? e(a) : H(m).source === "pi" ? e(o, 1) : H(m).source === "vscode-copilot" ? e(s, 2) : H(m).source === "codex" && e(c, 3);
			}), V((e) => K(r, `Cache reads as a share of input tokens, including cache writes. Calls included:
                  ${e ?? ""}. Failed
                  placeholders don’t count. Partial means some other calls lacked usable
                  measurements. `), [() => oh(H(x).cacheReadEligibleCalls, H(S))]), G(e, n);
		},
		$$slots: { default: !0 }
	}), M(ut);
	var dt = z(B(ut, 2));
	M(N), M(Ce), M(Se);
	var mt = B(Se, 2), ht = B(L(mt), 2), gt = L(ht), _t = z(B(L(gt), 2));
	M(gt);
	var vt = B(gt, 2), yt = z(B(L(vt), 2), !0);
	M(vt);
	var bt = B(vt, 2), xt = (e) => {
		var t = c9(), n = z(B(L(t), 2), !0);
		M(t), V(() => K(n, H(m).title)), G(e, t);
	};
	q(bt, (e) => {
		H(m).title && e(xt);
	});
	var St = B(bt, 2), Ct = z(B(L(St), 2), !0);
	M(St);
	var wt = B(St, 2), Tt = z(B(L(wt), 2), !0);
	M(wt), M(ht), M(mt);
	var Et = B(mt, 2), en = L(Et), tn = B(L(en)), nn = (e) => {
		var t = l9(), n = z(t);
		V(() => K(n, `· ${H(v) ?? ""}`)), G(e, t);
	};
	q(tn, (e) => {
		H(g) && e(nn);
	}), M(en);
	var rn = B(en, 2), an = (e) => {
		let r = (e, n = f, r = f, i = f) => {
			var a = bl(), o = R(a), s = (e) => {
				var a = f9(), o = R(a), s = z(o, !0), c = B(o), l = z(c, !0), u = B(c), d = z(u, !0), f = B(u, 2), p = (e) => {
					let a = /* @__PURE__ */ P(() => n().maxFirstCall), o = /* @__PURE__ */ P(() => Number.isFinite(n().max) ? n().max ?? null : null);
					var s = d9(), c = L(s), l = (e) => {
						var n = u9(), s = z(n, !0);
						V((e, t) => {
							Y(n, "aria-label", e), K(s, t);
						}, [() => `Show turn with maximum ${i()}: ${r()(H(o))}`, () => r()(H(o))]), U("click", n, () => t.onInspectCall?.(H(a))), G(e, n);
					}, u = /* @__PURE__ */ P(() => H(o) !== null && t.onInspectCall && H(a) != null && Number.isSafeInteger(H(a)) && H(a) > 0 && t.indexed.callByIndex.has(H(a))), d = (e) => {
						var t = yl();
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
				var t = p9();
				V(() => Y(t, "colspan", H(_) ? 4 : 3)), G(e, t);
			};
			q(o, (e) => {
				n().count ? e(s) : e(c, -1);
			}), G(e, a);
		};
		var i = _9(), a = L(i), o = L(a), s = L(o), c = B(L(s), 4), l = (e) => {
			G(e, m9());
		};
		q(c, (e) => {
			H(_) && e(l);
		}), M(s), M(o);
		var u = B(o), d = L(u);
		r(B(L(d)), () => H(g).calls, () => y, () => "model calls"), M(d);
		var p = B(d), m = L(p);
		nm(B(L(m)), {
			id: "turn-cost-note",
			label: "About cost per user turn",
			children: (e, t) => {
				ye();
				var n = h9(), r = z(B(R(n)));
				V((e) => K(r, `Cost available for ${e ?? ""} of ${H(v) ?? ""}.`), [() => Q(H(g).costUsd.count)]), G(e, n);
			},
			$$slots: { default: !0 }
		}), M(m), r(B(m), () => H(g).costUsd, () => nh, () => "cost (USD)"), M(p);
		var h = B(p), b = L(h);
		nm(B(L(b)), {
			id: "turn-time-note",
			label: "About elapsed time per user turn",
			children: (e, t) => {
				ye();
				var n = g9(), r = z(B(R(n)));
				V((e, t) => K(r, `Elapsed time available for ${e ?? ""} of ${H(v) ?? ""}
                          (${t ?? ""} estimated).`), [() => Q(H(g).elapsedMs.count), () => Q(H(g).estimatedTimes)]), G(e, n);
			},
			$$slots: { default: !0 }
		}), M(b), r(B(b), () => H(g).elapsedMs, () => E3, () => "elapsed time"), M(h), M(u), M(a), M(i), V(() => Y(a, "aria-labelledby", n)), G(e, i);
	}, on = (e) => {
		var t = yl();
		V(() => K(t, H(g) ? "No user-started turns." : "User turn statistics unavailable for this analysis.")), G(e, t);
	};
	q(rn, (e) => {
		H(g) && H(g).calls.count ? e(an) : e(on, -1);
	}), M(Et), M(xe);
	var sn = B(xe, 2), cn = B(L(sn), 2), ln = L(cn), un = z(B(L(ln), 2), !0);
	M(ln);
	var dn = B(ln, 2), fn = z(B(L(dn), 2));
	M(dn);
	var pn = B(dn, 2), mn = (e) => {
		var t = v9(), n = L(t), r = z(n), i = B(n, 2), a = L(i), o = B(a), s = (e) => {
			var t = E7(), n = z(t, !0);
			V(() => K(n, H(le))), G(e, t);
		};
		q(o, (e) => {
			H(le) && e(s);
		}), M(i), M(t), V((e, t) => {
			K(r, `Cost recorded by ${e ?? ""} (USD)`), K(a, `${t ?? ""} `);
		}, [() => g4(H(m).source), () => nh(H(m).reportedCostTotal)]), G(e, t);
	};
	q(pn, (e) => {
		H(m).reportedCostTotal !== null && e(mn);
	});
	var hn = B(pn, 2), gn = (e) => {
		var t = y9(), n = L(t), r = z(n), i = z(B(n, 2));
		M(t), V((e, t, n, a) => {
			K(r, `${H(D).label ?? ""} component coverage (complete / partial / missing / unsupported)`), K(i, `${e ?? ""} complete ·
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
	q(hn, (e) => {
		H(m).recordsCostComponents !== !1 && H(m).source !== "copilot" && e(gn);
	});
	var _n = B(hn, 2), vn = (e) => {
		G(e, b9());
	};
	q(_n, (e) => {
		H(ne) && e(vn);
	});
	var yn = B(_n, 2), bn = (e) => {
		var t = x9(), n = B(L(t), 2), r = z(L(n), !0);
		M(n), M(t), V(() => K(r, H(h).fallbackReason)), G(e, t);
	};
	q(yn, (e) => {
		H(h).fallbackReason && e(bn);
	});
	var xn = B(yn, 2), Sn = z(B(L(xn), 2));
	M(xn);
	var Cn = B(xn, 2), wn = z(B(L(Cn), 2), !0);
	M(Cn);
	var Tn = B(Cn, 2), En = z(B(L(Tn), 2), !0);
	M(Tn);
	var er = B(Tn, 2), tr = (e) => {
		var t = S9(), n = R(t), r = z(B(L(n), 2));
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
			() => rh(H(m).medianAbsoluteResidualPercent),
			() => rh(H(m).maximumAbsoluteResidualPercent),
			() => Q(H(m).negativeResidualCalls)
		]), G(e, t);
	}, nr = (e) => {
		var t = C9(), n = z(B(L(t), 2), !0);
		M(t), V((e) => K(n, e), [() => Q(H(k).estimateAboveReportedCalls)]), G(e, t);
	};
	q(er, (e) => {
		H(O) ? e(tr) : H(k) && e(nr, 1);
	});
	var rr = B(er, 2), ir = z(B(L(rr), 2), !0);
	M(rr), M(cn);
	var ar = B(cn, 2), or = (e) => {
		var t = T9(), n = B(R(t), 2);
		J(n, 21, () => H(h).profiles, (e) => e.id, (e, t) => {
			var n = w9(), r = L(n), i = B(r), a = (e) => {
				var n = yl();
				V(() => K(n, `· ${H(t).api ?? ""}`)), G(e, n);
			};
			q(i, (e) => {
				H(t).api && e(a);
			}), M(n), V(() => K(r, `${H(t).provider ?? ""} / ${H(t).model ?? ""} · ${H(t).method ?? ""} · ${H(t).tokenizerFamily ?? ""}
                (v${H(t).version ?? ""})`)), G(e, n);
		}), M(n), G(e, t);
	};
	q(ar, (e) => {
		H(h).profiles.length > 0 && e(or);
	}), M(sn), M(be), M(ge);
	var sr = B(ge, 2), cr = (e) => {
		var t = rS(), n = L(t), r = (e) => {
			var t = E9(), n = B(L(t)), r = z(n, !0);
			M(t), V((e) => {
				Y(n, "href", e), K(r, H(c).displayName);
			}, [() => fx(H(c).id, i())]), G(e, t);
		};
		q(n, (e) => {
			H(c) && i() && e(r);
		});
		var a = B(n, 2), o = (e) => {
			var t = eS(), n = B(L(t)), r = z(n, !0);
			M(t), V((e) => {
				Y(n, "href", e), K(r, H(u).displayName);
			}, [() => fx(H(u).id)]), G(e, t);
		};
		q(a, (e) => {
			H(u) && e(o);
		});
		var s = B(a, 2), f = (e) => {
			var t = nS(), n = L(t), r = z(n), i = B(n, 2);
			J(i, 21, () => H(l), (e) => e.id, (e, t) => {
				var n = tS(), r = L(n), i = z(r, !0);
				M(n), V((e, t) => {
					Y(r, "href", e), K(i, t);
				}, [() => fx(H(t).id), () => d(H(t))]), G(e, n);
			}), M(i), M(t), V((e) => K(r, `${e ?? ""}
            ${H(l).length === 1 ? "child session" : "child sessions"}`), [() => Q(H(l).length)]), G(e, t);
		};
		q(s, (e) => {
			H(l).length > 0 && e(f);
		}), M(t), G(e, t);
	};
	q(sr, (e) => {
		(H(c) || H(u) || H(l).length > 0) && e(cr);
	}), M(de), V((e, t, r, i, a, o, s, c, l, u, d, f, p, h, g) => {
		rd(j, 1, `estimate-level ${H(T).level}`, "svelte-m8zdew"), K(_e, H(T).label), K(et, `${e ?? ""} `), K(it, t), K(dt, `${r ?? ""}${H(C) ? " · Partial" : ""}`), K(_t, `${H(w) ?? ""} · recorded by ${i ?? ""}`), K(yt, H(ee)), K(Ct, H(m).workingDirectory ?? "Unknown"), K(Tt, a), Y(en, "id", n), K(un, H(m).reportedUsageCompleteness), K(fn, `${o ?? ""} complete ·
              ${s ?? ""} partial ·
              ${c ?? ""} missing ·
              ${l ?? ""} unsupported`), K(Sn, `${u ?? ""} complete ·
              ${d ?? ""} partial ·
              ${f ?? ""} unavailable`), K(wn, p), K(En, h), K(ir, g);
	}, [
		() => Z(H(m).reportedPromptTokens),
		() => Z(H(m).reportedCompletionTokens),
		() => H(x).cacheReadRatio === 0 ? "0%" : rh(H(x).cacheReadRatio),
		() => g4(H(m).source),
		() => Q(H(p).compactions.length),
		() => Q(H(x).usageCompleteness.complete),
		() => Q(H(x).usageCompleteness.partial),
		() => Q(H(x).usageCompleteness.missing),
		() => Q(H(x).usageCompleteness.unsupported),
		() => oh(H(te).completeItems, H(te).totalItems),
		() => Q(H(te).partialItems),
		() => Q(H(te).unavailableItems),
		() => Z(H(m).calculatedTokenTurns),
		() => oh(H(m).calculatedTokenTurnsCoverage.coveredCalls, H(m).calculatedTokenTurnsCoverage.totalCalls),
		() => Object.entries(H(h).tokenizerMethods).map(([e, t]) => `${e}: ${Q(t)}`).join(" · ") || "None"
	]), G(e, de), pt();
}
cl(["click"]);
// src/lib/components/ChartHelp.svelte
var sS = /* @__PURE__ */ W("<h4 class=\"svelte-1f7lrk7\">System and tools</h4> <p class=\"svelte-1f7lrk7\">System instructions and tool declarations can change between calls. Their estimated sizes\n        cover those items, not the whole request. Session logs can omit them even when the request\n        includes them. Provider-reported input and cost remain independent totals.</p>", 1), cS = /* @__PURE__ */ W("<div class=\"chart-help svelte-1f7lrk7\"><button type=\"button\" class=\"help-trigger svelte-1f7lrk7\" aria-label=\"Chart help\" aria-controls=\"chart-help-popover\" title=\"Chart help\"><span class=\"long-label\">Chart help</span><span class=\"short-label\">?</span></button> <div id=\"chart-help-popover\" class=\"help-popover svelte-1f7lrk7\" role=\"group\" aria-labelledby=\"chart-help-title\"><div class=\"help-heading svelte-1f7lrk7\"><h3 id=\"chart-help-title\" class=\"svelte-1f7lrk7\">Chart help</h3> <button type=\"button\" class=\"help-close svelte-1f7lrk7\" aria-label=\"Close help\" title=\"Close (Esc)\">×</button></div> <h4 class=\"svelte-1f7lrk7\">Navigate the river</h4> <ul class=\"svelte-1f7lrk7\"><li class=\"svelte-1f7lrk7\">Drag across a range to zoom; scroll horizontally or Shift-drag to pan.</li> <li class=\"svelte-1f7lrk7\">Use pinch or modifier-wheel zoom; ordinary page scrolling remains available.</li> <li class=\"svelte-1f7lrk7\">Type a call number between the call buttons and press Enter to pin it without changing zoom.\n        Use <strong>Previous call</strong> and <strong>Next call</strong> to step one call at a\n        time, or <strong>First call</strong> and <strong>Latest call</strong> to jump to either end.\n        Use <strong>Previous turn</strong> and <strong>Next turn</strong>, Shift+← / Shift+→ or H /\n        L to move between recognised turns. Previous turn goes to the current turn’s start first.</li> <li class=\"svelte-1f7lrk7\">The lifespan list spans the full session; filter or search it to locate an item.</li> <li class=\"svelte-1f7lrk7\">Use Find in lifespans from Composition to open and focus a selected item's row.</li> <li class=\"svelte-1f7lrk7\">Escape closes this help first, then clears the selected item, the pin, and Fit all.</li></ul> <!> <p class=\"svelte-1f7lrk7\">Ticks on the call axis mark the first call of each recognised turn. Hover a tick for its\n      prompt. While any two ticks in view are too close together, only the pinned call’s turn keeps\n      its tick; zoom in to show the rest. A band under the call axis and faint lines through the\n      River mark the pinned call’s turn.</p> <h4 class=\"svelte-1f7lrk7\">Read the scale</h4> <p class=\"svelte-1f7lrk7\">Session scale keeps ribbon heights comparable across calls. Visible calls mode rescales to\n      visible columns and interpolated viewport edges, so heights can change while panning or\n      zooming. Cached tokens still occupy context capacity.</p></div></div>"), lS = {
	hash: "svelte-1f7lrk7",
	code: ".chart-help.svelte-1f7lrk7 {display:flex;align-items:center;gap:6px 12px;min-height:var(--toggle-height);color:var(--secondary);font-size:var(--text-sm);}.help-trigger.svelte-1f7lrk7 {cursor:pointer;padding:5px 8px;white-space:nowrap;border:1px solid var(--separator);border-radius:var(--control-radius);color:var(--text);background:var(--surface);font:inherit;}.help-trigger.svelte-1f7lrk7:hover {background:var(--surface-raised);}.help-heading.svelte-1f7lrk7 {display:flex;align-items:center;justify-content:space-between;gap:12px;}.help-heading.svelte-1f7lrk7 h3:where(.svelte-1f7lrk7) {margin:0;}.help-close.svelte-1f7lrk7 {display:inline-flex;align-items:center;justify-content:center;width:var(--control-size);height:var(--control-size);padding:0;font-size:18px;line-height:1;}.help-popover.svelte-1f7lrk7 {position:fixed;z-index:20;left:12px;top:12px;width:min(30rem, calc(100vw - 24px));max-height:min(70vh, calc(100vh - 24px));overflow:auto;overscroll-behavior:contain;padding:14px 16px;border:1px solid var(--control-border);border-radius:var(--radius);background:var(--surface);color:var(--text);box-shadow:0 12px 32px var(--shadow-strong);font-size:var(--text-md);}h3.svelte-1f7lrk7,\n  h4.svelte-1f7lrk7 {margin:0 0 6px;color:var(--text-strong);}h3.svelte-1f7lrk7 {font-size:var(--text-lg);}h4.svelte-1f7lrk7 {margin-top:12px;font-size:var(--text-sm);}p.svelte-1f7lrk7 {margin:5px 0;}ul.svelte-1f7lrk7 {margin:5px 0;padding-left:20px;}li.svelte-1f7lrk7 + li:where(.svelte-1f7lrk7) {margin-top:4px;}"
};
function uS(e, t) {
	ft(t, !0), ed(e, lS);
	let n = X(t, "isVisible", 3, !0), r = null, i = /* @__PURE__ */ F(null), a = /* @__PURE__ */ F(null), o = /* @__PURE__ */ F(null), s = /* @__PURE__ */ F(""), c = /* @__PURE__ */ F(!1);
	ua(() => {
		n() || _c(() => u(!1));
	}), ua(() => {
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
	ua(() => {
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
	var d = cS();
	sl("resize", Tr, l), sl("scroll", Tr, l);
	var f = L(d);
	lf(f, (e) => I(i, e), () => H(i));
	var p = B(f, 2), m = L(p), h = B(L(m), 2);
	lf(h, (e) => I(o, e), () => H(o)), M(m);
	var g = B(m, 6), _ = (e) => {
		var t = sS();
		ye(2), G(e, t);
	};
	q(g, (e) => {
		t.hasSystemOrTools && e(_);
	}), ye(6), M(p), lf(p, (e) => I(a, e), () => H(a)), M(d), lf(d, (e) => r = e, () => r), V(() => {
		Y(f, "aria-expanded", H(c)), Y(p, "aria-hidden", !H(c)), Y(p, "hidden", !H(c)), ad(p, H(s));
	}), U("click", f, function() {
		H(c) ? u() : (I(c, !0), fc().then(() => H(o)?.focus({ preventScroll: !0 })));
	}), U("click", h, () => u()), G(e, d), pt();
}
cl(["click"]);
// src/lib/context-river/navigation.ts
function dS(e, t, n) {
	let r = e.find((e) => e.callIndex === t);
	return r ? {
		callIndex: t,
		sourceRecordId: r.sourceRecordId ?? null,
		offsetFromViewportLeft: n
	} : null;
}
function fS(e, t, n, r) {
	let i = e.findIndex((e) => e.callIndex === t), a = e.findIndex((e) => e.callIndex === n);
	if (i < 0 || a < 0) return null;
	if (i === a) {
		let n = dS(e, t, r);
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
function pS(e, t, n) {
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
// src/lib/context-river/dom-interaction.ts
function mS(e, t) {
	let n = !1, r = tp(e), i = () => {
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
function hS(e) {
	return {
		pointerId: e.pointerId,
		pointerType: e.pointerType,
		button: e.button,
		x: e.clientX,
		y: e.clientY,
		shiftKey: e.shiftKey
	};
}
function gS(e, t) {
	try {
		e.setPointerCapture(t);
	} catch {}
}
function _S(e, t) {
	try {
		e.hasPointerCapture?.(t) && e.releasePointerCapture(t);
	} catch {}
}
// src/lib/context-river/overlay-focus.ts
function vS(e = fc) {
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
function yS(e, t) {
	return e == null || t == null ? NaN : e < t ? -1 : e > t ? 1 : e >= t ? 0 : NaN;
}
function bS(e, t) {
	return e == null || t == null ? NaN : t < e ? -1 : t > e ? 1 : t >= e ? 0 : NaN;
}
function xS(e) {
	let t, n, r;
	e.length === 2 ? (t = e === yS || e === bS ? e : SS, r = n = e) : (t = yS, n = (t, n) => yS(e(t), n), r = (t, n) => e(t) - n);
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
	return {
		left: i,
		center: function(e, t, n = 0, a = e.length) {
			let o = i(e, t, n, a - 1);
			return o > n && r(e[o - 1], t) > -r(e[o], t) ? o - 1 : o;
		},
		right: function(e, r, i = 0, a = e.length) {
			if (i < a) {
				if (t(r, r) !== 0) return a;
				do {
					let t = i + a >>> 1;
					n(e[t], r) <= 0 ? i = t + 1 : a = t;
				} while (i < a);
			}
			return i;
		}
	};
}
function SS() {
	return 0;
}
var CS = xS(yS), wS = CS.right;
CS.left, xS(function(e) {
	return e === null ? NaN : +e;
}).center;
var TS = Math.sqrt(50), ES = Math.sqrt(10), eC = Math.sqrt(2);
function tC(e, t, n) {
	let r = (t - e) / Math.max(0, n), i = Math.floor(Math.log10(r)), a = r / 10 ** i, o = a >= TS ? 10 : a >= ES ? 5 : a >= eC ? 2 : 1, s, c, l;
	return i < 0 ? (l = 10 ** -i / o, s = Math.round(e * l), c = Math.round(t * l), s / l < e && ++s, c / l > t && --c, l = -l) : (l = 10 ** i * o, s = Math.round(e / l), c = Math.round(t / l), s * l < e && ++s, c * l > t && --c), c < s && .5 <= n && n < 2 ? tC(e, t, n * 2) : [
		s,
		c,
		l
	];
}
function nC(e, t, n) {
	if (t = +t, e = +e, !((n = +n) > 0)) return [];
	if (e === t) return [e];
	let r = t < e, [i, a, o] = r ? tC(t, e, n) : tC(e, t, n);
	if (!(a >= i)) return [];
	let s = a - i + 1, c = Array(s);
	if (r) {
		if (o < 0) for (let e = 0; e < s; ++e) c[e] = (a - e) / -o;
		else for (let e = 0; e < s; ++e) c[e] = (a - e) * o;
	} else if (o < 0) for (let e = 0; e < s; ++e) c[e] = (i + e) / -o;
	else for (let e = 0; e < s; ++e) c[e] = (i + e) * o;
	return c;
}
function rC(e, t, n) {
	return t = +t, e = +e, n = +n, tC(e, t, n)[2];
}
// src/lib/context-river/vertical-scale.ts
function iC(e, t, n) {
	if (e.length === 0 || !Number.isFinite(t) || !Number.isFinite(n)) return {
		maxWeight: 0,
		visibleCallCount: 0,
		usesInterpolatedEdge: !1
	};
	let r = e, i = Math.min(t, n), a = Math.max(t, n), o = uC(r, i), s = dC(r, a), c = fC(r, i), l = fC(r, a), u = Math.max(0, c.weight, l.weight);
	for (let e = o; e < s; e += 1) u = Math.max(u, r[e].totalDisplayWeight);
	return {
		maxWeight: u,
		visibleCallCount: Math.max(0, s - o),
		usesInterpolatedEdge: c.interpolated || l.interpolated
	};
}
function aC(e, t = 4, n = .06) {
	if (!Number.isFinite(e) || e <= 0) return [0];
	let r = e * (1 - n);
	return [
		0,
		...nC(0, e, Math.max(1, Math.floor(t))).filter((e) => e > 0 && e < r),
		e
	];
}
var oC = new Intl.NumberFormat(void 0, {
	notation: "compact",
	maximumFractionDigits: 1
}), sC = new Intl.NumberFormat(void 0, { maximumFractionDigits: 1 }), cC = new Intl.NumberFormat(void 0, { maximumFractionDigits: 0 });
function lC(e) {
	return Number.isFinite(e) ? Math.abs(e) >= 1e3 ? oC.format(e) : Number.isInteger(e) ? cC.format(e) : sC.format(e) : "—";
}
function uC(e, t) {
	let n = 0, r = e.length;
	for (; n < r;) {
		let i = Math.floor((n + r) / 2);
		e[i].x < t ? n = i + 1 : r = i;
	}
	return n;
}
function dC(e, t) {
	let n = 0, r = e.length;
	for (; n < r;) {
		let i = Math.floor((n + r) / 2);
		e[i].x <= t ? n = i + 1 : r = i;
	}
	return n;
}
function fC(e, t) {
	let n = e[0], r = e[e.length - 1];
	if (t <= n.x) return {
		weight: Math.max(0, n.totalDisplayWeight),
		interpolated: !1
	};
	if (t >= r.x) return {
		weight: Math.max(0, r.totalDisplayWeight),
		interpolated: !1
	};
	let i = uC(e, t), a = e[i];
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
var pC = /* @__PURE__ */ vl("<rect x=\"1\" y=\"1\" rx=\"4\" class=\"glyph-compaction svelte-1kmdkag\"></rect><text text-anchor=\"middle\" class=\"svelte-1kmdkag\">C</text>", 1), mC = /* @__PURE__ */ vl("<path class=\"glyph-target svelte-1kmdkag\"></path><text text-anchor=\"middle\" class=\"svelte-1kmdkag\">M</text>", 1), hC = /* @__PURE__ */ vl("<circle class=\"glyph-ratio svelte-1kmdkag\"></circle><text text-anchor=\"middle\" class=\"svelte-1kmdkag\"> </text>", 1), gC = /* @__PURE__ */ vl("<g><!></g>"), _C = /* @__PURE__ */ vl("<svg><!></svg>"), vC = {
	hash: "svelte-1kmdkag",
	code: ".event-glyph-svg.svelte-1kmdkag {display:inline-block;flex:0 0 auto;overflow:visible;vertical-align:middle;}.event-glyph-svg.svelte-1kmdkag text:where(.svelte-1kmdkag) {fill:var(--active-text);font:750 9px ui-sans-serif,\n      system-ui,\n      sans-serif;pointer-events:none;}.event-glyph-svg-compaction.svelte-1kmdkag text:where(.svelte-1kmdkag) {fill:var(--event-compaction-text);}.event-glyph-svg-ratioChange.svelte-1kmdkag text:where(.svelte-1kmdkag) {fill:var(--event-warning-text);}.event-glyph-svg.rise.svelte-1kmdkag text:where(.svelte-1kmdkag) {fill:var(--event-success-text);}.glyph-compaction.svelte-1kmdkag {fill:var(--event-compaction-fill);stroke:var(--compaction);stroke-width:1.25;}.glyph-target.svelte-1kmdkag {fill:var(--action);stroke:var(--event-target);stroke-width:1.25;}.glyph-ratio.svelte-1kmdkag {fill:var(--event-warning);stroke:var(--page);stroke-width:1.25;}.event-glyph-svg.rise.svelte-1kmdkag .glyph-ratio:where(.svelte-1kmdkag) {fill:var(--event-success);}"
};
function yC(e, t) {
	ed(e, vC);
	let n = X(t, "direction", 3, void 0), r = X(t, "size", 3, 22), i = X(t, "label", 3, void 0), a = X(t, "svg", 3, !1), o = X(t, "x", 3, void 0), s = X(t, "y", 3, void 0);
	var c = bl(), l = R(c), u = (e) => {
		var a = gC(), c = L(a), l = (e) => {
			var t = pC(), n = R(t), i = B(n);
			V(() => {
				Y(n, "width", r() - 2), Y(n, "height", r() - 2), Y(i, "x", r() / 2), Y(i, "y", r() / 2 + 4);
			}), G(e, t);
		}, u = (e) => {
			var t = mC(), n = R(t), i = B(n);
			V(() => {
				Y(n, "d", `M ${r() / 2} 1 l ${r() / 2 - 1} ${r() / 2 - 1} l -${r() / 2 - 1} ${r() / 2 - 1} l -${r() / 2 - 1} -${r() / 2 - 1} Z`), Y(i, "x", r() / 2), Y(i, "y", r() / 2 + 4);
			}), G(e, t);
		}, d = (e) => {
			var t = hC(), i = R(t), a = B(i), o = z(a, !0);
			V(() => {
				Y(i, "cx", r() / 2), Y(i, "cy", r() / 2), Y(i, "r", r() / 2 - 2), Y(a, "x", r() / 2), Y(a, "y", r() / 2 + 4), K(o, n() === "drop" ? "↓" : "↑");
			}), G(e, t);
		};
		q(c, (e) => {
			t.kind === "compaction" ? e(l) : t.kind === "targetChange" ? e(u, 1) : e(d, -1);
		}), M(a), V(() => {
			rd(a, 0, `event-glyph-svg event-glyph-svg-${t.kind} ${n() ?? ""}`, "svelte-1kmdkag"), Y(a, "transform", `translate(${o() ?? 0} ${s() ?? 0})`), Y(a, "aria-label", i());
		}), G(e, a);
	}, d = (e) => {
		var a = _C(), o = L(a), s = (e) => {
			var t = pC(), n = R(t), i = B(n);
			V(() => {
				Y(n, "width", r() - 2), Y(n, "height", r() - 2), Y(i, "x", r() / 2), Y(i, "y", r() / 2 + 4);
			}), G(e, t);
		}, c = (e) => {
			var t = mC(), n = R(t), i = B(n);
			V(() => {
				Y(n, "d", `M ${r() / 2} 1 l ${r() / 2 - 1} ${r() / 2 - 1} l -${r() / 2 - 1} ${r() / 2 - 1} l -${r() / 2 - 1} -${r() / 2 - 1} Z`), Y(i, "x", r() / 2), Y(i, "y", r() / 2 + 4);
			}), G(e, t);
		}, l = (e) => {
			var t = hC(), i = R(t), a = B(i), o = z(a, !0);
			V(() => {
				Y(i, "cx", r() / 2), Y(i, "cy", r() / 2), Y(i, "r", r() / 2 - 2), Y(a, "x", r() / 2), Y(a, "y", r() / 2 + 4), K(o, n() === "drop" ? "↓" : "↑");
			}), G(e, t);
		};
		q(o, (e) => {
			t.kind === "compaction" ? e(s) : t.kind === "targetChange" ? e(c, 1) : e(l, -1);
		}), M(a), V(() => {
			rd(a, 0, `event-glyph-svg event-glyph-svg-${t.kind} ${n() ?? ""}`, "svelte-1kmdkag"), Y(a, "width", r()), Y(a, "height", r()), Y(a, "viewBox", `0 0 ${r()} ${r()}`), Y(a, "aria-label", i()), Y(a, "aria-hidden", i() ? void 0 : "true"), Y(a, "role", i() ? "img" : void 0);
		}), G(e, a);
	};
	q(l, (e) => {
		a() ? e(u) : e(d, -1);
	}), G(e, c);
}
// src/lib/context-river/event-clustering.ts
var bC = {
	compaction: "compaction",
	targetChange: "model/provider change",
	ratioChange: "cache-share change"
};
function xC(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		let e = bC[n.kind];
		t.set(e, (t.get(e) ?? 0) + 1);
	}
	let n = [...t.entries()].sort(([e], [t]) => e.localeCompare(t)).map(([e, t]) => `${t} ${e}${t === 1 ? "" : "s"}`).join(" · ");
	return `${e.length} event${e.length === 1 ? "" : "s"} · ${n}`;
}
function SC(e) {
	return `${e.length} events`;
}
function CC(e) {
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
function wC(e, t) {
	let n = function(e, t) {
		return e.length === 1 ? t : Math.max(46, 14 + SC(e).length * 7.2);
	}(e, t.markerSize), r = Math.max(1, t.chartWidth - t.left - t.right), i = Math.min(n + 16, r), a = Math.min(n, i), o = e.reduce((e, t) => e + t.x, 0) / e.length, s = Math.max(t.left + i / 2, Math.min(t.chartWidth - t.right - i / 2, o));
	return {
		id: `event-cluster-${e[0]?.id ?? "empty"}`,
		x: s,
		anchorX: o,
		events: e,
		badgeWidth: a,
		hitWidth: i,
		left: s - i / 2,
		right: s + i / 2,
		compositionLabel: xC(e),
		badgeLabel: SC(e),
		callRanges: CC(e)
	};
}
function TC(e, t) {
	let n = {
		chartWidth: Math.max(0, t.chartWidth),
		left: Math.max(0, t.left),
		right: Math.max(0, t.right),
		markerSize: t.markerSize ?? 22,
		collisionGap: t.collisionGap ?? 6
	}, r = [...e].sort((e, t) => e.x - t.x || e.id.localeCompare(t.id)), i = [];
	for (let e of r) {
		let t = wC([e], n), r = i[i.length - 1];
		r && t.left < r.right + n.collisionGap ? i[i.length - 1] = wC([...r.events, e], n) : i.push(t);
	}
	for (let e = 1; e < i.length;) {
		let t = i[e - 1], r = i[e];
		t && r && r.left < t.right + n.collisionGap ? (i.splice(e - 1, 2, wC([...t.events, ...r.events], n)), e = Math.max(1, e - 1)) : e += 1;
	}
	return i;
}
// src/lib/context-river/EconomicsTrack.svelte
var EC = /* @__PURE__ */ W("<span class=\"track-y-label svelte-18b1ucv\"> </span>"), ew = /* @__PURE__ */ vl("<line class=\"track-gridline svelte-18b1ucv\"></line>"), tw = /* @__PURE__ */ vl("<line class=\"compaction-span svelte-18b1ucv\"><title> </title></line>"), nw = /* @__PURE__ */ vl("<rect class=\"event-count-badge svelte-18b1ucv\" rx=\"5\"></rect><text class=\"event-count svelte-18b1ucv\" text-anchor=\"middle\"> </text>", 1), rw = /* @__PURE__ */ vl("<g role=\"button\" tabindex=\"0\"><title> </title><rect class=\"event-hit svelte-18b1ucv\" rx=\"5\"></rect><!></g>"), iw = /* @__PURE__ */ vl("<rect></rect>"), aw = /* @__PURE__ */ vl("<circle class=\"zero-mark svelte-18b1ucv\" r=\"3\"></circle>"), ow = /* @__PURE__ */ vl("<rect class=\"missing-mark svelte-18b1ucv\" width=\"8\" height=\"8\"></rect>"), sw = /* @__PURE__ */ vl("<path class=\"uncertain-mark svelte-18b1ucv\"></path>"), cw = /* @__PURE__ */ vl("<line class=\"track-pin svelte-18b1ucv\"></line>"), lw = /* @__PURE__ */ vl("<line class=\"track-hover svelte-18b1ucv\"></line>"), uw = /* @__PURE__ */ vl("<g role=\"button\"><title> </title><!><!><!></g>"), dw = /* @__PURE__ */ vl("<line class=\"cost-range svelte-18b1ucv\"></line>"), fw = /* @__PURE__ */ vl("<line></line><circle r=\"3.5\"></circle>", 1), pw = /* @__PURE__ */ vl("<circle r=\"3.5\"></circle>"), mw = /* @__PURE__ */ vl("<g role=\"button\"><title> </title><!><!><!><!></g>"), hw = /* @__PURE__ */ W("<div class=\"track-shell svelte-18b1ucv\" role=\"presentation\"><div></div> <svg class=\"economics-track-svg svelte-18b1ucv\" role=\"group\"><defs><pattern id=\"economics-write-pattern\" width=\"6\" height=\"6\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><rect width=\"6\" height=\"6\" fill=\"var(--cache-write)\"></rect><path d=\"M0 0V6\" stroke=\"var(--cache-write-mark)\" stroke-width=\"1.5\" opacity=\".7\"></path></pattern><pattern id=\"economics-fresh-pattern\" width=\"6\" height=\"6\" patternUnits=\"userSpaceOnUse\"><rect width=\"6\" height=\"6\" fill=\"var(--cache-fresh)\"></rect><circle cx=\"2\" cy=\"2\" r=\"1\" fill=\"var(--cache-fresh-mark)\"></circle></pattern><pattern id=\"economics-nonread-pattern\" width=\"7\" height=\"7\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><rect width=\"7\" height=\"7\" fill=\"var(--cache-nonread)\"></rect><path d=\"M0 0V7\" stroke=\"var(--cache-nonread-mark)\" stroke-width=\"1.5\" opacity=\".8\"></path></pattern></defs><rect class=\"track-background svelte-18b1ucv\" x=\"0\" y=\"0\"></rect><rect class=\"track-plot svelte-18b1ucv\"></rect><!><g class=\"track-event-header svelte-18b1ucv\" aria-label=\"Cache &amp; cost events\"><text class=\"svelte-18b1ucv\">Events</text></g><g class=\"track-event-lane svelte-18b1ucv\" aria-label=\"Event markers\"><rect class=\"svelte-18b1ucv\"></rect><!><!></g><!></svg></div>"), gw = {
	hash: "svelte-18b1ucv",
	code: ".track-shell.svelte-18b1ucv {position:relative;min-width:0;}.economics-track-svg.svelte-18b1ucv {display:block;max-width:none;background:var(--plot);touch-action:pan-y;}.track-background.svelte-18b1ucv {fill:var(--plot);pointer-events:none;}.track-plot.svelte-18b1ucv {fill:var(--plot);pointer-events:none;}.track-gridline.svelte-18b1ucv {stroke:var(--separator);stroke-width:0.75;opacity:0.7;pointer-events:none;}.track-event-header.svelte-18b1ucv {fill:var(--muted);font-size:var(--text-xs);pointer-events:none;}.track-event-header.svelte-18b1ucv text:where(.svelte-18b1ucv):first-child {fill:var(--text);font-weight:750;}.track-event-lane.svelte-18b1ucv {pointer-events:all;}.track-event-lane.svelte-18b1ucv > rect:where(.svelte-18b1ucv) {fill:none;stroke:none;pointer-events:none;}.track-event-trigger.svelte-18b1ucv {cursor:pointer;pointer-events:all;outline:none;}.event-hit.svelte-18b1ucv {fill:transparent;stroke:transparent;stroke-width:2;pointer-events:all;}.event-count-badge.svelte-18b1ucv {stroke-width:1.25;fill:var(--action);stroke:var(--text);}.event-count.svelte-18b1ucv {fill:var(--active-text);font-size:var(--text-xs);font-weight:750;pointer-events:none;}.track-event-trigger.svelte-18b1ucv:focus-visible .event-hit:where(.svelte-18b1ucv) {fill:var(--action);fill-opacity:0.35;stroke:var(--selection);stroke-width:2.5;}.track-y-axis.svelte-18b1ucv {position:sticky;z-index:1;left:0;pointer-events:none;}.track-y-axis.scrolled.svelte-18b1ucv {background:var(--plot);}.track-y-label.svelte-18b1ucv {position:absolute;right:5px;color:var(--text);font-size:9px;line-height:1;white-space:nowrap;transform:translateY(-50%);}.economics-mark.svelte-18b1ucv {cursor:pointer;outline:none;}.cache-segment.svelte-18b1ucv {stroke:var(--plot);stroke-width:0.6;}.cache-segment.cacheRead.svelte-18b1ucv {fill:var(--cache-read);}.cache-segment.cacheWrite.svelte-18b1ucv {fill:url(#economics-write-pattern);}.cache-segment.fresh.svelte-18b1ucv,\n  .cache-segment.uncached.svelte-18b1ucv {fill:url(#economics-fresh-pattern);}.cache-segment.nonRead.svelte-18b1ucv {fill:url(#economics-nonread-pattern);}.economics-mark.zero.svelte-18b1ucv .zero-mark:where(.svelte-18b1ucv) {fill:var(--plot);stroke:var(--text);stroke-width:1.5;}.uncertain-mark.svelte-18b1ucv {fill:var(--surface-raised);stroke:var(--warning);stroke-width:1.5;}.economics-mark.partial.svelte-18b1ucv .uncertain-mark:where(.svelte-18b1ucv) {fill:var(--surface-raised);stroke:var(--warning);}.economics-mark.unsupported.svelte-18b1ucv .uncertain-mark:where(.svelte-18b1ucv) {fill:var(--error-surface);stroke:var(--error);stroke-dasharray:2 1;}.missing-mark.svelte-18b1ucv {fill:none;stroke:var(--cache-nonread-mark);stroke-dasharray:2 1;stroke-width:1.5;}.cost-stem.svelte-18b1ucv {stroke:var(--cost);stroke-width:1.5;}.cost-stem.partial.svelte-18b1ucv {stroke:var(--warning);stroke-dasharray:3 2;}.cost-dot.svelte-18b1ucv {fill:var(--cost);stroke:var(--plot);stroke-width:1;}.cost-dot.partial.svelte-18b1ucv {stroke:var(--warning);stroke-width:2;}.cost-zero.svelte-18b1ucv {fill:var(--plot);stroke:var(--cost);stroke-width:1.5;}.cost-zero.partial.svelte-18b1ucv {stroke:var(--warning);stroke-dasharray:2 1;}.api-equivalent.svelte-18b1ucv .cost-stem:where(.svelte-18b1ucv) {stroke:var(--api-cost);stroke-dasharray:3 2;}.api-equivalent.svelte-18b1ucv .cost-dot:where(.svelte-18b1ucv) {fill:var(--plot);stroke:var(--api-cost);stroke-width:1.5;}.api-equivalent.svelte-18b1ucv .cost-zero:where(.svelte-18b1ucv) {stroke:var(--api-cost);}.cost-range.svelte-18b1ucv {stroke:var(--cost);stroke-width:4;stroke-linecap:round;opacity:0.45;}.api-equivalent.svelte-18b1ucv .cost-range:where(.svelte-18b1ucv) {stroke:var(--api-cost);}.track-pin.svelte-18b1ucv {stroke:var(--selection);stroke-width:1.5;pointer-events:none;}.track-hover.svelte-18b1ucv {stroke:var(--secondary);stroke-width:1;stroke-dasharray:3 3;pointer-events:none;}.economics-mark.svelte-18b1ucv:focus-visible .cache-segment:where(.svelte-18b1ucv),\n  .economics-mark.svelte-18b1ucv:focus-visible .cost-dot:where(.svelte-18b1ucv),\n  .economics-mark.svelte-18b1ucv:focus-visible .cost-zero:where(.svelte-18b1ucv),\n  .economics-mark.svelte-18b1ucv:focus-visible .zero-mark:where(.svelte-18b1ucv),\n  .economics-mark.svelte-18b1ucv:focus-visible .uncertain-mark:where(.svelte-18b1ucv) {stroke:var(--selection);stroke-width:2.5;}.compaction-span.svelte-18b1ucv {stroke:var(--compaction);stroke-width:2;stroke-dasharray:4 3;stroke-linecap:round;}"
};
function _w(e, t) {
	ft(t, !0), ed(e, gw);
	let n, r = X(t, "cacheView", 3, "tokens"), i = X(t, "onReadoutChange", 3, () => {}), a = X(t, "onEventBreakdownChange", 3, () => {}), o = X(t, "scrolled", 3, !1), s = vS();
	fa(() => s.observeIdentity(t.indexed)), xf(() => s.dispose());
	let c = /* @__PURE__ */ P(() => t.mode === "cost" ? 190 : 262), l = /* @__PURE__ */ P(() => t.mode === "cost" ? 116 : 188), u = /* @__PURE__ */ P(() => H(l) + 16 + 2), d = /* @__PURE__ */ P(() => Math.max(44, H(c) - H(u) - 10)), f = /* @__PURE__ */ P(() => H(u) + H(d) / 2), p = {
		top: 14,
		right: 24,
		bottom: 62,
		left: 42
	}, m = /* @__PURE__ */ P(() => t.mode === "cache" ? 180 : 108), h = /* @__PURE__ */ P(() => H(m) - p.top), g = /* @__PURE__ */ F(null), _ = "", v = "", y = /* @__PURE__ */ P(() => t.mode === "cache" ? function(e) {
		let t = new Map(e.modelCalls.map((e) => [e.index, e])), n = e.modelCalls.map((n) => _3(n, e, t));
		return {
			points: n,
			maximum: n.reduce((e, t) => t.status === "complete" || t.status === "zero" ? Math.max(e, t.promptTokens ?? 0) : e, 0),
			presentation: g3(e, n)
		};
	}(t.indexed.analysis) : null), b = /* @__PURE__ */ P(() => t.mode === "cost" ? function(e) {
		let t = e.modelCalls.map(v3);
		return {
			points: t,
			maximum: t.reduce((e, t) => t.status === "known" || t.status === "zero" ? Math.max(e, t.high ?? t.total ?? 0) : e, 0)
		};
	}(t.indexed.analysis) : null), x = /* @__PURE__ */ P(() => new Map(H(y)?.points.map((e) => [e.callIndex, e]) ?? [])), S = /* @__PURE__ */ P(() => H(y)?.maximum ?? H(b)?.maximum ?? 0), C = /* @__PURE__ */ P(() => t.mode === "cost" ? H(S) > 0 ? H(S) : 1 : r() === "share" ? 100 : Math.max(1, H(S))), w = /* @__PURE__ */ P(() => new Map(t.columns.map((e) => [e.callIndex, e]))), ee = /* @__PURE__ */ P(() => de(t.indexed.analysis.compactions, t.columns, t.width)), te = /* @__PURE__ */ P(() => ue(t.indexed.analysis.compactions, t.columns, H(ee))), T = /* @__PURE__ */ P(() => fe(t.indexed.analysis.modelCalls, t.columns)), E = /* @__PURE__ */ P(() => new Map(H(T).map((e) => [e.callIndex, e]))), D = /* @__PURE__ */ P(() => t.columns.length < 2 ? 14 : t.columns.reduce((e, n, r) => r === 0 ? e : Math.min(e, n.x - t.columns[r - 1].x), 1e400)), ne = /* @__PURE__ */ P(() => Math.max(1.5, Math.min(12, H(D) * .68))), O = /* @__PURE__ */ P(() => aC(t.mode === "cache" && r() === "share" ? 100 : H(S), 3, .25)), k = /* @__PURE__ */ P(() => H(O).map((e) => ({
		value: e,
		y: p.top + H(h) * (1 - e / H(C))
	}))), re = /* @__PURE__ */ P(() => H(y) ? function(e, t, n) {
		return e.points.flatMap((e) => {
			let r = t.get(e.callIndex)?.x;
			return r === void 0 ? [] : [j(e, r, n)];
		});
	}(H(y), H(w), {
		cacheView: r(),
		domainMaximum: H(C),
		baseline: H(m),
		innerHeight: H(h),
		targetChangesByCall: H(E)
	}) : []), ie = /* @__PURE__ */ P(() => H(b) ? function(e, t, n) {
		return e.points.flatMap((e) => {
			let r = t.get(e.callIndex)?.x;
			return r === void 0 ? [] : [ve(e, r, n)];
		});
	}(H(b), H(w), {
		domainMaximum: H(C),
		baseline: H(m),
		innerHeight: H(h),
		targetChangesByCall: H(E)
	}) : []), ae = /* @__PURE__ */ P(() => pe(H(ee), H(T), H(y), H(w))), oe = /* @__PURE__ */ P(() => TC(H(ae), {
		chartWidth: t.width,
		left: p.left,
		right: p.right,
		markerSize: 22,
		collisionGap: 6
	})), se = /* @__PURE__ */ P(() => H(oe).find((e) => e.id === H(g)) ?? null);
	fa(() => {
		if (H(se)) {
			let e = JSON.stringify({
				id: H(se).id,
				x: H(se).x,
				events: H(se).events.map((e) => ({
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
				id: H(se).id,
				events: H(se).events,
				callIndices: [...new Set(H(se).events.map((e) => e.callIndex))].sort((e, t) => e - t),
				anchorX: H(se).x,
				anchorY: H(f),
				laneTop: H(u),
				laneHeight: H(d)
			};
			_c(() => a()(t));
		} else v !== "" && (v = "", _c(() => a()(null)));
	});
	let ce = /* @__PURE__ */ P(() => t.hoveredCallIndex ?? t.pinnedCallIndex), le = /* @__PURE__ */ P(() => H(ce) === null ? "" : ge(H(ce)));
	fa(() => {
		if (H(le) === _) return;
		_ = H(le);
		let e = H(le);
		_c(() => i()(e));
	});
	function ue(e, t, n) {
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
	function de(e, t, n) {
		let r = new Map(t.map((e) => [e.callIndex, e.x])), i = t.slice(1).map((e, n) => e.x - t[n].x), a = i.length > 0 ? i.reduce((e, t) => Math.min(e, t), 1e400) : Math.max(0, n - p.left - p.right), o = Math.max(0, n - p.left - p.right);
		return e.map((e) => {
			let t = f0(e), n = t === null ? void 0 : r.get(t), i = r.get(e.beforeModelCall), s = r.get(e.beforeModelCall - 1), c = n === void 0 ? i !== void 0 && s !== void 0 ? (s + i) / 2 : i === void 0 ? p.left + o : i - Math.min(a / 2, 16) : n;
			return {
				callIndex: e.beforeModelCall,
				x: c,
				label: `Compaction before call ${e.beforeModelCall}`
			};
		});
	}
	function fe(e, t) {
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
	function pe(e, t, n, r) {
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
				label: m3(t, e.callIndex)
			});
		}
		return i.sort((e, t) => e.x - t.x || e.id.localeCompare(t.id));
	}
	function A(e) {
		return `${e.label} · call ${e.callIndex}`;
	}
	ua(() => {
		if (H(g) !== null && !H(oe).some((e) => e.id === H(g))) {
			let e = H(g);
			I(g, null), s.focusAfterUpdate(() => he(e), () => H(g) === null);
		}
	});
	function me(e) {
		let t = e.id;
		I(g, t, !0), s.focusAfterUpdate(() => tp(n).getElementById(`${t}-close`), () => H(g) === t);
	}
	function he(e) {
		return tp(n).getElementById(e) ?? tp(n).querySelector(".economics-track-header button");
	}
	function ge(e) {
		let n = t.indexed.callByIndex.get(e);
		if (!n) return "";
		let i = `Call ${e}${xm(n)}`;
		if (t.mode === "cache") {
			let a = H(x).get(e), o = n.costAssessment.amount === null ? "" : ` · Cost ${b4(n.costAssessment)} USD (${v4(n.costAssessment, t.indexed.analysis.session.source)})`, s = t.pinnedCallIndex === e && t.hoveredCallIndex !== e ? " · pinned" : "";
			if (!a || a.status !== "complete" && a.status !== "zero") return `${i}${s} · ${a?.note ?? "Cache data unavailable"}${o}`;
			let c = a.segments.map((e) => `${e.label} ${Q(e.value)}`).join(" · "), l = ye(a), u = n.economics.promptTokens, d = n.economics.cacheReadRatio, f = u === null || u <= 0 ? "Cache-read share unavailable: no input tokens or no recorded total" : d === null ? `cache-read share unavailable of ${Q(u)} input tokens` : `cache-read share ${i4(d)} of ${Q(u)} input tokens`;
			return `${i}${s} · ${c} · ${r() === "share" ? `${l} · ` : ""}${f}${o}`;
		}
		return n.costAssessment.amount === null ? `${i} · cost unavailable` : `${i} · Cost ${b4(n.costAssessment)} USD (${v4(n.costAssessment, t.indexed.analysis.session.source)})`;
	}
	function j(e, n, { cacheView: r, domainMaximum: i, baseline: a, innerHeight: o, targetChangesByCall: s }) {
		let c = a, l = (r === "share" ? e.shareSegments : e.segments).map((e) => {
			let t = r === "share" && "percentage" in e ? e.percentage : e.value, n = t / i * o, a = c - n;
			return c = a, {
				...e,
				displayValue: t,
				y: a,
				height: n
			};
		}), u = t.indexed.callByIndex.get(e.callIndex), d = e.segments.map((e) => `${e.label} ${Q(e.value)}`).join(" · "), f = ye(e), p = u?.economics.cacheReadRatio == null ? "Unknown" : i4(u.economics.cacheReadRatio), m = e.discontinuity, h = s.get(e.callIndex)?.label, g = h ? ` · ${h}.` : "", _ = m ? ` · ${m3(m, e.callIndex)} (${h3(m)}, ${m.magnitude})` : "", v = r === "share" ? ` · ${f}` : "", y = e.status === "complete" || e.status === "zero";
		return {
			point: e,
			x: n,
			segments: l,
			labelDetail: y ? ` · ${Q(e.promptTokens ?? 0)} input tokens · ${d}${v} · cache-read share ${p}${e.note ? ` · ${e.note}` : ""}${g}${_}` : ` · ${e.note}${g}`,
			showsPin: y
		};
	}
	function _e(e, n, r) {
		let i = e.point.callIndex, a = e.showsPin && n === i && r !== i;
		return `Call ${i}${xm(t.indexed.callByIndex.get(i))}${a ? " · pinned" : ""}${e.labelDetail}`;
	}
	function ve(e, n, { domainMaximum: r, baseline: i, innerHeight: a, targetChangesByCall: o }) {
		let s = (e) => e === null ? i : i - e / r * a, c = s(e.total), l = e.high === null ? null : s(e.high), u = o.get(e.callIndex)?.label, d = u ? ` · ${u}.` : "", f = t.indexed.callByIndex.get(e.callIndex), p = `Call ${e.callIndex}${xm(f)}`, m = f?.costAssessment, h = e.kind === "recorded" ? ` · cost components ${e.componentStatus}` : "";
		return {
			point: e,
			x: n,
			y: c,
			yHigh: l,
			ariaLabel: (e.status === "known" || e.status === "zero") && m ? `${p} · Cost ${b4(m)} USD (${v4(m, t.indexed.analysis.session.source)})${h}${d}` : e.status === "partial" ? `${p} · cost unavailable · some recorded cost components are present` : `${p} · cost unavailable`
		};
	}
	function ye(e) {
		return e.shareStatus === "complete" ? e.shareSegments.map((e) => `${e.label} ${i4(e.percentage / 100)}`).join(" · ") : e.shareStatus === "zeroPrompt" ? "share undefined: zero prompt tokens" : "share unavailable: incomplete or unsupported usage";
	}
	function be(e, r) {
		if (e.key === "Enter" || e.key === " ") {
			e.preventDefault(), t.onPinCall(r);
			return;
		}
		let i = t.indexed.analysis.modelCalls, a = i.findIndex((e) => e.index === r), o = a;
		if (e.key === "ArrowLeft") o = Math.max(0, a - 1);
		else if (e.key === "ArrowRight") o = Math.min(i.length - 1, a + 1);
		else if (e.key === "Home") o = 0;
		else if (e.key === "End") o = i.length - 1;
		else return;
		e.preventDefault();
		let s = i[o];
		s && (I(xe, s.index), t.onHoverCall(s.index), function(e) {
			tp(n).getElementById(`economics-call-${e}`)?.focus();
		}(s.index));
	}
	let xe = /* @__PURE__ */ P(() => t.pinnedCallIndex ?? t.indexed.analysis.modelCalls[0]?.index ?? null);
	var Se = { closeEventBreakdown: function(e = !0) {
		let t = H(g);
		I(g, null), s.cancel(), e && t && s.focusAfterUpdate(() => he(t), () => H(g) === null);
	} }, Ce = hw(), we = L(Ce);
	let Te, Ee;
	J(we, 21, () => H(k), fu, (e, n) => {
		var i = EC();
		let a;
		var o = z(i, !0);
		V((e) => {
			a = ad(i, "", a, { top: `${H(n).y}px` }), K(o, e);
		}, [() => {
			var e;
			return t.mode === "cache" ? (e = H(n).value, r() === "share" ? `${e.toFixed(0)}%` : lC(e)) : function(e) {
				return function(e) {
					return eh.format(e);
				}(e);
			}(H(n).value);
		}]), G(e, i);
	}), M(we);
	var et = B(we, 2), tt = B(L(et)), nt = B(tt), rt = B(nt);
	J(rt, 17, () => H(k), fu, (e, n) => {
		var r = ew();
		V(() => {
			Y(r, "x1", p.left), Y(r, "x2", t.width - p.right), Y(r, "y1", H(n).y), Y(r, "y2", H(n).y);
		}), G(e, r);
	});
	var it = B(rt), at = z(it), ot = B(it), st = L(ot), ct = B(st);
	J(ct, 17, () => H(te), (e) => e.callIndex, (e, t) => {
		var n = tw(), r = z(L(n), !0);
		M(n), V(() => {
			Y(n, "x1", H(t).startX), Y(n, "x2", H(t).endX), Y(n, "y1", H(f)), Y(n, "y2", H(f)), K(r, H(t).label);
		}), G(e, n);
	}), J(B(ct), 17, () => H(oe), (e) => e.id, (e, t) => {
		let n = /* @__PURE__ */ P(() => H(t).events[0]);
		var r = rw();
		let i;
		var a = L(r), o = z(a), s = B(a), c = B(s), l = (e) => {
			{
				let r = /* @__PURE__ */ P(() => H(t).x - 11), i = /* @__PURE__ */ P(() => H(f) - 11), a = /* @__PURE__ */ P(() => H(n).kind === "compaction" ? "Compaction" : H(n).kind === "targetChange" ? "Model / provider change" : `Cache-share ${H(n).direction === "drop" ? "drop" : "rise"}`);
				yC(e, {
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
			var n = nw(), r = R(n);
			Y(r, "height", 22);
			var i = B(r), a = z(i, !0);
			V(() => {
				Y(r, "x", H(t).x - H(t).badgeWidth / 2), Y(r, "y", H(f) - 11), Y(r, "width", H(t).badgeWidth), Y(i, "x", H(t).x), Y(i, "y", H(f) + 4), K(a, H(t).badgeLabel);
			}), G(e, n);
		};
		q(c, (e) => {
			H(t).events.length === 1 ? e(l) : e(p, -1);
		}), M(r), V((e, a) => {
			Y(r, "id", H(t).id), i = rd(r, 0, `track-event-trigger ${H(t).events.length === 1 ? "track-event-singleton" : "track-event-cluster"} track-${H(n)?.kind ?? "cluster"} ${H(n)?.kind === "compaction" ? "track-compaction-marker" : H(n)?.kind === "targetChange" ? "track-target-change" : H(n)?.kind === "ratioChange" ? "track-ratioChange ratio-change-marker" : ""}`, "svelte-18b1ucv", i, {
				rise: H(n)?.direction === "rise",
				large: H(n)?.magnitude === "large"
			}), Y(r, "aria-label", e), K(o, `${H(t).compositionLabel ?? ""} at calls ${H(t).callRanges ?? ""} ·
            ${a ?? ""}`), Y(s, "x", H(t).x - H(t).hitWidth / 2), Y(s, "y", H(u) + 6), Y(s, "width", H(t).hitWidth), Y(s, "height", H(d) - 12);
		}, [() => H(t).events.length === 1 ? `${A(H(n))}; activate for details` : `${H(t).compositionLabel} at calls ${H(t).callRanges}; activate for breakdown`, () => H(t).events.map((e) => A(e)).join("; ")]), U("click", r, (e) => {
			e.stopPropagation(), me(H(t));
		}), U("keydown", r, (e) => function(e, t) {
			(e.key === "Enter" || e.key === " ") && (e.preventDefault(), me(t));
		}(e, H(t))), G(e, r);
	}), M(ot);
	var lt = B(ot), N = (e) => {
		var n = bl();
		J(R(n), 17, () => H(re), (e) => e.point.callIndex, (e, n) => {
			var r = uw();
			let i;
			var a = L(r), o = z(a, !0), s = B(a), c = (e) => {
				var t = bl();
				J(R(t), 19, () => H(n).segments, (e, t) => `${e.kind}-${t}`, (e, t) => {
					var r = bl(), i = R(r), a = (e) => {
						var r = iw();
						V(() => {
							rd(r, 0, `cache-segment ${H(t).kind}`, "svelte-18b1ucv"), Y(r, "x", H(n).x - H(ne) / 2), Y(r, "y", H(t).y), Y(r, "width", H(ne)), Y(r, "height", H(t).height);
						}), G(e, r);
					};
					q(i, (e) => {
						H(t).height > 0 && e(a);
					}), G(e, r);
				}), G(e, t);
			}, l = (e) => {
				var t = aw();
				V(() => {
					Y(t, "cx", H(n).x), Y(t, "cy", H(m) - 2);
				}), G(e, t);
			}, u = (e) => {
				var t = ow();
				V(() => {
					Y(t, "x", H(n).x - 4), Y(t, "y", H(m) - 7);
				}), G(e, t);
			}, d = (e) => {
				var t = sw();
				V(() => Y(t, "d", `M ${H(n).x} ${H(m) - 8} l 5 5 l -5 5 l -5 -5 Z`)), G(e, t);
			};
			q(s, (e) => {
				H(n).point.status === "complete" ? e(c) : H(n).point.status === "zero" ? e(l, 1) : H(n).point.status === "missing" ? e(u, 2) : e(d, -1);
			});
			var f = B(s), h = (e) => {
				var t = cw();
				V(() => {
					Y(t, "x1", H(n).x), Y(t, "x2", H(n).x), Y(t, "y1", p.top), Y(t, "y2", H(m));
				}), G(e, t);
			};
			q(f, (e) => {
				t.pinnedCallIndex === H(n).point.callIndex && e(h);
			});
			var g = B(f), _ = (e) => {
				var t = lw();
				V(() => {
					Y(t, "x1", H(n).x), Y(t, "x2", H(n).x), Y(t, "y1", p.top), Y(t, "y2", H(m));
				}), G(e, t);
			};
			q(g, (e) => {
				t.hoveredCallIndex === H(n).point.callIndex && e(_);
			}), M(r), V((e, a) => {
				Y(r, "id", `economics-call-${H(n).point.callIndex}`), i = rd(r, 0, "economics-mark cache-mark svelte-18b1ucv", null, i, {
					partial: H(n).point.status === "partial",
					missing: H(n).point.status === "missing",
					unsupported: H(n).point.status === "unsupported",
					zero: H(n).point.status === "zero",
					pinned: t.pinnedCallIndex === H(n).point.callIndex,
					hovered: t.hoveredCallIndex === H(n).point.callIndex
				}), Y(r, "tabindex", H(xe) === H(n).point.callIndex ? 0 : -1), Y(r, "aria-label", e), Y(r, "aria-current", t.pinnedCallIndex === H(n).point.callIndex ? "true" : void 0), K(o, a);
			}, [() => _e(H(n), t.pinnedCallIndex, t.hoveredCallIndex), () => _e(H(n), t.pinnedCallIndex, t.hoveredCallIndex)]), sl("pointerenter", r, () => t.onHoverCall(H(n).point.callIndex)), sl("pointerleave", r, () => t.onHoverCall(null)), sl("focus", r, () => t.onHoverCall(H(n).point.callIndex)), U("keydown", r, (e) => be(e, H(n).point.callIndex)), U("click", r, (e) => t.onMarkClick(e, H(n).point.callIndex)), G(e, r);
		}), G(e, n);
	}, ut = (e) => {
		var n = bl();
		J(R(n), 17, () => H(ie), (e) => e.point.callIndex, (e, n) => {
			var r = mw();
			let i;
			var a = L(r), o = z(a, !0), s = B(a), c = (e) => {
				var t = dw();
				V(() => {
					Y(t, "x1", H(n).x), Y(t, "x2", H(n).x), Y(t, "y1", H(n).y), Y(t, "y2", H(n).yHigh);
				}), G(e, t);
			};
			q(s, (e) => {
				H(n).point.status === "known" && H(n).yHigh !== null && e(c);
			});
			var l = B(s), u = (e) => {
				var t = fw(), r = R(t);
				let i;
				var a = B(r);
				let o;
				V(() => {
					i = rd(r, 0, "cost-stem svelte-18b1ucv", null, i, { partial: H(n).point.componentStatus === "partial" }), Y(r, "x1", H(n).x), Y(r, "x2", H(n).x), Y(r, "y1", H(m)), Y(r, "y2", H(n).y), o = rd(a, 0, "cost-dot svelte-18b1ucv", null, o, { partial: H(n).point.componentStatus === "partial" }), Y(a, "cx", H(n).x), Y(a, "cy", H(n).y);
				}), G(e, t);
			}, d = (e) => {
				var t = pw();
				let r;
				V(() => {
					r = rd(t, 0, "cost-zero svelte-18b1ucv", null, r, { partial: H(n).point.componentStatus === "partial" }), Y(t, "cx", H(n).x), Y(t, "cy", H(m) - 2);
				}), G(e, t);
			}, f = (e) => {
				var t = sw();
				V(() => Y(t, "d", `M ${H(n).x} ${H(m) - 8} l 5 5 l -5 5 l -5 -5 Z`)), G(e, t);
			}, h = (e) => {
				var t = ow();
				V(() => {
					Y(t, "x", H(n).x - 4), Y(t, "y", H(m) - 7);
				}), G(e, t);
			};
			q(l, (e) => {
				H(n).point.status === "known" ? e(u) : H(n).point.status === "zero" ? e(d, 1) : H(n).point.status === "partial" ? e(f, 2) : e(h, -1);
			});
			var g = B(l), _ = (e) => {
				var t = cw();
				V(() => {
					Y(t, "x1", H(n).x), Y(t, "x2", H(n).x), Y(t, "y1", p.top), Y(t, "y2", H(m));
				}), G(e, t);
			};
			q(g, (e) => {
				t.pinnedCallIndex === H(n).point.callIndex && e(_);
			});
			var v = B(g), y = (e) => {
				var t = lw();
				V(() => {
					Y(t, "x1", H(n).x), Y(t, "x2", H(n).x), Y(t, "y1", p.top), Y(t, "y2", H(m));
				}), G(e, t);
			};
			q(v, (e) => {
				t.hoveredCallIndex === H(n).point.callIndex && e(y);
			}), M(r), V(() => {
				Y(r, "id", `economics-call-${H(n).point.callIndex}`), i = rd(r, 0, "economics-mark cost-mark svelte-18b1ucv", null, i, {
					partial: H(n).point.status === "partial" || H(n).point.componentStatus === "partial",
					missing: H(n).point.status === "missing",
					zero: H(n).point.status === "zero",
					"api-equivalent": H(n).point.kind === "apiEquivalent",
					pinned: t.pinnedCallIndex === H(n).point.callIndex,
					hovered: t.hoveredCallIndex === H(n).point.callIndex
				}), Y(r, "tabindex", H(xe) === H(n).point.callIndex ? 0 : -1), Y(r, "aria-label", H(n).ariaLabel), Y(r, "aria-current", t.pinnedCallIndex === H(n).point.callIndex ? "true" : void 0), K(o, H(n).ariaLabel);
			}), sl("pointerenter", r, () => t.onHoverCall(H(n).point.callIndex)), sl("focus", r, () => t.onHoverCall(H(n).point.callIndex)), U("keydown", r, (e) => be(e, H(n).point.callIndex)), U("click", r, (e) => t.onMarkClick(e, H(n).point.callIndex)), G(e, r);
		}), G(e, n);
	};
	return q(lt, (e) => {
		t.mode === "cache" ? e(N) : e(ut, -1);
	}), M(et), M(Ce), lf(Ce, (e) => n = e, () => n), V((e, n) => {
		ad(Ce, `width:${t.width}px`), Te = rd(we, 1, "track-y-axis svelte-18b1ucv", null, Te, { scrolled: o() }), Ee = ad(we, "", Ee, {
			width: `${p.left}px`,
			height: `${H(c)}px`,
			"margin-bottom": `${-H(c)}px`
		}), Y(et, "viewBox", `0 0 ${t.width} ${H(c)}`), Y(et, "width", t.width), Y(et, "height", H(c)), Y(et, "aria-label", t.mode === "cache" ? "Cache usage track. One keyboard stop; use left and right arrows to inspect calls." : "Cost track. One keyboard stop; use left and right arrows to inspect calls."), Y(tt, "width", t.width), Y(tt, "height", H(c)), Y(nt, "x", p.left), Y(nt, "y", p.top), Y(nt, "width", e), Y(nt, "height", H(h)), Y(at, "x", p.left + 4), Y(at, "y", H(l) + 12), Y(st, "x", p.left), Y(st, "y", H(u)), Y(st, "width", n), Y(st, "height", H(d));
	}, [() => Math.max(0, t.width - p.left - p.right), () => Math.max(0, t.width - p.left - p.right)]), sl("pointerleave", Ce, () => t.onHoverCall(null)), G(e, Ce), pt(Se);
}
cl(["click", "keydown"]);
// src/lib/context-river/EconomicsBreakdown.svelte
var vw = /* @__PURE__ */ W("<button type=\"button\" class=\"svelte-51gj1f\">Compaction details</button>"), yw = /* @__PURE__ */ W("<li class=\"svelte-51gj1f\"><span class=\"event-list-label svelte-51gj1f\"><!> <span> </span></span> <span class=\"event-actions svelte-51gj1f\"><!> <button type=\"button\" class=\"svelte-51gj1f\"> </button></span></li>"), bw = /* @__PURE__ */ W("<div class=\"event-breakdown svelte-51gj1f\" role=\"dialog\" tabindex=\"-1\" aria-label=\"Cache &amp; cost event breakdown\"><div class=\"event-breakdown-header svelte-51gj1f\"><strong> </strong> <button type=\"button\" aria-label=\"Close event breakdown\" class=\"svelte-51gj1f\">×</button></div> <button type=\"button\" class=\"zoom-events-button\">Zoom to these calls</button> <ul class=\"svelte-51gj1f\"></ul></div>"), xw = {
	hash: "svelte-51gj1f",
	code: ".event-breakdown.svelte-51gj1f {position:fixed;z-index:6;width:min(300px, calc(100vw - 16px));max-height:min(220px, calc(100vh - 16px));overflow:auto;padding:8px;color:var(--text);background:var(--surface);border:1px solid var(--control-border);border-radius:var(--control-radius);box-shadow:0 8px 24px var(--shadow);}.event-breakdown-header.svelte-51gj1f,\n  li.svelte-51gj1f {display:flex;align-items:start;justify-content:space-between;gap:8px;}.event-breakdown-header.svelte-51gj1f {color:var(--text-strong);font-size:var(--text-sm);}.event-breakdown-header.svelte-51gj1f button:where(.svelte-51gj1f) {padding:1px 6px;font-size:var(--text-lg);line-height:1.1;}ul.svelte-51gj1f {display:grid;gap:7px;margin:7px 0 0;padding:0;list-style:none;font-size:var(--text-xs);}li.svelte-51gj1f > span:where(.svelte-51gj1f) {min-width:0;overflow-wrap:anywhere;}.event-list-label.svelte-51gj1f {display:grid;grid-template-columns:auto minmax(0, 1fr);align-items:center;gap:4px;}li.svelte-51gj1f button:where(.svelte-51gj1f) {max-width:100%;padding:3px 6px;font-size:10px;overflow-wrap:anywhere;}\n  @container river-chart (max-width: 570px) {.event-breakdown.svelte-51gj1f {position:static;width:100%;max-height:180px;margin:8px 0 0;}\n  }.event-actions.svelte-51gj1f {display:flex;flex:0 0 auto;max-width:50%;flex-wrap:wrap;justify-content:flex-end;gap:4px;}"
};
function Sw(e, t) {
	ft(t, !0), ed(e, xw);
	let n = X(t, "element", 15, null), r = X(t, "positionStyle", 3, ""), i = X(t, "onInspectCompaction", 3, () => {});
	var a = bw(), o = L(a), s = L(o), c = z(s), l = B(s, 2);
	M(o);
	var u = B(o, 2), d = B(u, 2);
	J(d, 21, () => t.breakdown.events, (e) => e.id, (e, n) => {
		var r = yw(), a = L(r), o = L(a);
		yC(o, {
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
			var t = vw();
			U("click", t, () => i()(H(n).callIndex)), G(e, t);
		};
		q(l, (e) => {
			H(n).kind === "compaction" && e(u);
		});
		var d = B(l, 2), f = z(d);
		M(c), M(r), V(() => {
			K(s, `${H(n).label ?? ""} · call ${H(n).callIndex ?? ""}`), K(f, `Inspect call ${H(n).callIndex ?? ""}`);
		}), U("click", d, () => t.onInspect(H(n).callIndex)), G(e, r);
	}), M(d), M(a), lf(a, (e) => n(e), () => n()), V((e) => {
		ad(a, r()), K(c, `${t.breakdown.events.length ?? ""}
      ${t.breakdown.events.length === 1 ? "event" : "events"} · calls ${e ?? ""}`), Y(l, "id", `${t.breakdown.id}-close`), u.disabled = !t.canZoomIn || t.breakdown.callIndices.length === 0;
	}, [() => t.breakdown.callIndices.join(", ")]), U("keydown", a, function(e) {
		e.key === "Escape" && (e.preventDefault(), e.stopPropagation(), t.onClose());
	}), U("click", l, function(...e) {
		t.onClose?.apply(this, e);
	}), U("click", u, function(...e) {
		t.onZoom?.apply(this, e);
	}), G(e, a), pt();
}
cl(["keydown", "click"]);
// src/lib/context-river/GroupBreakdown.svelte
var Cw = /* @__PURE__ */ W("<li> </li>"), ww = /* @__PURE__ */ W("<p class=\"svelte-17hzezc\">Showing the first 12 members.</p>"), Tw = /* @__PURE__ */ W("<div class=\"group-breakdown svelte-17hzezc\" role=\"dialog\" tabindex=\"-1\"><div class=\"event-breakdown-header svelte-17hzezc\"><strong> </strong> <button id=\"group-breakdown-close\" type=\"button\" aria-label=\"Close item type breakdown\" class=\"svelte-17hzezc\">×</button></div> <p class=\"svelte-17hzezc\"> </p> <ul class=\"svelte-17hzezc\"></ul> <!> <button type=\"button\">Show items here</button></div>"), Ew = {
	hash: "svelte-17hzezc",
	code: ".group-breakdown.svelte-17hzezc {position:fixed;box-sizing:border-box;z-index:6;width:min(340px, calc(100vw - 16px));max-height:min(220px, calc(100vh - 16px));overflow:auto;padding:9px;color:var(--text);background:var(--surface);border:1px solid var(--control-border);border-radius:var(--control-radius);box-shadow:0 8px 24px var(--shadow);}.event-breakdown-header.svelte-17hzezc {display:flex;align-items:start;justify-content:space-between;gap:8px;color:var(--text-strong);font-size:var(--text-sm);}.event-breakdown-header.svelte-17hzezc button:where(.svelte-17hzezc) {padding:1px 6px;font-size:var(--text-lg);line-height:1.1;}p.svelte-17hzezc {margin:7px 0;color:var(--text);font-size:var(--text-xs);}ul.svelte-17hzezc {max-height:150px;overflow:auto;margin:7px 0;padding-left:18px;color:var(--text);font-size:var(--text-xs);}"
};
function eT(e, t) {
	ft(t, !0), ed(e, Ew);
	let n = X(t, "callUsage", 3, ""), r, i = /* @__PURE__ */ F(340), a = /* @__PURE__ */ F(220), o = /* @__PURE__ */ F(1280), s = /* @__PURE__ */ F(800), c = /* @__PURE__ */ P(() => Math.max(8, Math.min(t.anchor.x + 8, H(o) - H(i) - 8))), l = /* @__PURE__ */ P(() => Math.max(8, Math.min(t.anchor.y + 8, H(s) - H(a) - 8)));
	bf(() => {
		let e = () => {
			I(o, window.innerWidth, !0), I(s, window.innerHeight, !0);
			let e = r.getBoundingClientRect();
			I(i, e.width, !0), I(a, e.height, !0);
		}, n = r.closest(".chart-frame")?.querySelector("[data-testid=\"river-host\"]"), c = {
			x: window.scrollX,
			y: window.scrollY,
			left: n?.scrollLeft,
			top: n?.scrollTop
		}, l = (e) => {
			e.target instanceof Node && r.contains(e.target) || (window.scrollX !== c.x || window.scrollY !== c.y || n?.scrollLeft !== c.left || n?.scrollTop !== c.top) && t.onClose();
		}, u = new ResizeObserver(e);
		return u.observe(r), e(), window.addEventListener("resize", e), window.addEventListener("scroll", l, !0), () => {
			u.disconnect(), window.removeEventListener("resize", e), window.removeEventListener("scroll", l, !0);
		};
	});
	var u = Tw();
	let d;
	var f = L(u), p = L(f), m = z(p), h = B(p, 2);
	M(f);
	var g = B(f, 2), _ = z(g), v = B(g, 2);
	J(v, 21, () => t.memberLabels, fu, (e, t, n, r) => {
		var i = Cw(), a = z(i, !0);
		V(() => K(a, H(t))), G(e, i);
	}), M(v);
	var y = B(v, 2), b = (e) => {
		G(e, ww());
	};
	q(y, (e) => {
		t.memberCount > 12 && e(b);
	});
	var x = B(y, 2);
	M(u), lf(u, (e) => r = e, () => r), V(() => {
		Y(u, "aria-label", `Item type ${t.label} breakdown`), d = ad(u, "", d, {
			left: `${H(c)}px`,
			top: `${H(l)}px`
		}), K(m, `Item type: ${t.label ?? ""}`), K(_, `${t.memberCount ?? ""}
    ${t.memberCount === 1 ? "member" : "members"}${t.callIndex === null ? "" : ` at call ${t.callIndex}${n()}`}.`);
	}), U("keydown", u, function(e) {
		e.key === "Escape" && (e.preventDefault(), e.stopPropagation(), t.onClose());
	}), U("click", h, function(...e) {
		t.onClose?.apply(this, e);
	}), U("click", x, function(...e) {
		t.onShowItems?.apply(this, e);
	}), G(e, u), pt();
}
cl(["keydown", "click"]);
// src/lib/context-river/overlay-position.ts
function tT(e) {
	return e.querySelector(".economics-track-svg");
}
function nT(e, t) {
	let n = tT(e);
	if (!n) return null;
	let r = n.getBoundingClientRect(), i = Number(n.getAttribute("width")) || n.viewBox.baseVal.width, a = i > 0 ? r.width / i : 1, o = n.viewBox.baseVal.height > 0 ? r.height / n.viewBox.baseVal.height : 1;
	return {
		x: r.left + t.anchorX * a,
		y: r.top + t.anchorY * o
	};
}
function rT(e, t) {
	let n = nT(e, t);
	if (!n) return !1;
	let r = e.getBoundingClientRect(), i = e.parentElement?.getBoundingClientRect(), a = Math.max(0, r.left, i?.left ?? -1e400), o = Math.min(window.innerWidth, r.right, i?.right ?? 1e400), s = Math.max(0, r.top, i?.top ?? -1e400), c = Math.min(window.innerHeight, r.bottom, i?.bottom ?? 1e400);
	return o >= a && c >= s && n.x >= a && n.x <= o && n.y >= s && n.y <= c;
}
function iT(e, t, n) {
	if (!n || !t || getComputedStyle(t).position !== "fixed") return "";
	let r = nT(e, n), i = tT(e);
	if (!r || !i) return "";
	let a = i.getBoundingClientRect(), o = t.getBoundingClientRect(), s = e.getBoundingClientRect(), c = Math.min(300, Math.max(120, o.width || 300)), l = o.height || 160, u = Math.max(8, s.left + 8), d = Math.max(u, Math.min(window.innerWidth - c - 8, s.right - c - 8)), f = Math.max(u, Math.min(d, r.x - c / 2)), p = i.viewBox.baseVal.height > 0 ? a.height / i.viewBox.baseVal.height : 1, m = a.top + n.laneTop * p, h = a.top + (n.laneTop + n.laneHeight) * p + 8, g = m - l - 8;
	return `left:${f}px;top:${h + l <= window.innerHeight - 8 ? h : g >= 8 ? g : Math.max(8, Math.min(window.innerHeight - l - 8, h))}px`;
}
// src/lib/context-river/EconomicsControls.svelte
var aT = /* @__PURE__ */ W("<div class=\"toggle-group cache-view-toggle\" role=\"group\" aria-label=\"Cache view\"><span class=\"toggle-label\">Cache view</span> <button type=\"button\">Tokens</button> <button type=\"button\">Share (%)</button><!></div>"), oT = /* @__PURE__ */ W("<div class=\"economics-track-controls svelte-1x8cxwu\"><div class=\"toggle-group\" role=\"group\" aria-label=\"Cache &amp; cost track\"><button type=\"button\">Cache</button> <button type=\"button\">Cost</button></div> <!> <span class=\"track-title svelte-1x8cxwu\"> </span></div>"), sT = /* @__PURE__ */ W("<span class=\"svelte-1x8cxwu\"><i></i> </span>"), cT = /* @__PURE__ */ W("<span class=\"legend-muted svelte-1x8cxwu\">No supported numeric cache categories</span>"), lT = /* @__PURE__ */ W("<span class=\"inline-availability svelte-1x8cxwu\"> </span>"), uT = /* @__PURE__ */ W("<div class=\"track-legend-group svelte-1x8cxwu\" aria-label=\"Token categories\"><span class=\"legend-group-title svelte-1x8cxwu\">Token categories</span> <div class=\"track-legend svelte-1x8cxwu\"></div></div> <!>", 1), dT = /* @__PURE__ */ W("<span class=\"svelte-1x8cxwu\"><i class=\"swatch api-equivalent svelte-1x8cxwu\"></i>Subscription · USD</span>"), fT = /* @__PURE__ */ W("<div class=\"track-legend-group svelte-1x8cxwu\" aria-label=\"Cost values\"><span class=\"legend-group-title svelte-1x8cxwu\">Cost values</span> <div class=\"track-legend svelte-1x8cxwu\"><span class=\"svelte-1x8cxwu\"><i class=\"swatch cost svelte-1x8cxwu\"></i>Billed · USD</span> <!></div></div>"), pT = /* @__PURE__ */ W("<span class=\"svelte-1x8cxwu\"><!>Share rise/drop</span>"), mT = /* @__PURE__ */ W("<p class=\"availability-summary svelte-1x8cxwu\"> </p>"), hT = /* @__PURE__ */ W("<div class=\"track-legend-groups essential-legend svelte-1x8cxwu\"><!></div> <details class=\"economics-legend svelte-1x8cxwu\"><summary class=\"disclosure svelte-1x8cxwu\">Key</summary> <div class=\"track-legend-group svelte-1x8cxwu\" aria-label=\"Events\"><span class=\"legend-group-title svelte-1x8cxwu\">Events</span> <div class=\"track-legend svelte-1x8cxwu\"><!> <span class=\"svelte-1x8cxwu\"><!>Compaction</span> <span class=\"svelte-1x8cxwu\"><!>Model / provider change</span></div></div> <div class=\"track-legend-group svelte-1x8cxwu\" aria-label=\"Data quality\"><span class=\"legend-group-title svelte-1x8cxwu\">Data quality</span> <div class=\"track-legend svelte-1x8cxwu\"><span class=\"svelte-1x8cxwu\"><i class=\"swatch uncertain svelte-1x8cxwu\"></i>Partial / unsupported</span> <span class=\"svelte-1x8cxwu\"><i class=\"swatch missing svelte-1x8cxwu\"></i>Missing</span> <span class=\"svelte-1x8cxwu\"><i class=\"swatch zero svelte-1x8cxwu\"></i>Measured zero</span></div></div> <!></details>", 1), gT = /* @__PURE__ */ W("<div class=\"economics-track-header svelte-1x8cxwu\" role=\"group\" aria-label=\"Cache &amp; cost controls and legend\"><button class=\"economics-disclosure disclosure svelte-1x8cxwu\" type=\"button\" aria-controls=\"economics-expanded\"><span>Cache &amp; cost</span></button> <div id=\"economics-expanded\"><!> <!></div></div>"), _T = {
	hash: "svelte-1x8cxwu",
	code: ".economics-disclosure.svelte-1x8cxwu {justify-self:start;display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:4px 0;border:0;border-radius:0;background:transparent;color:var(--secondary);font:inherit;font-size:var(--text-md);}.economics-disclosure.svelte-1x8cxwu:hover {background:transparent;color:var(--text);}.economics-track-header.svelte-1x8cxwu {position:sticky;left:0;z-index:3;display:grid;width:100%;gap:6px;margin:0 0 8px;padding:8px 0;border:0;border-top:1px solid var(--separator);border-radius:0;background:var(--surface);}.economics-track-controls.svelte-1x8cxwu {display:flex;flex-wrap:wrap;align-items:center;gap:7px 14px;color:var(--text);font-size:var(--text-sm);}.economics-legend.svelte-1x8cxwu {min-width:0;color:var(--text);font-size:var(--text-xs);}.economics-legend[open].svelte-1x8cxwu {padding-top:2px;}.economics-legend.svelte-1x8cxwu summary:where(.svelte-1x8cxwu) {width:fit-content;color:var(--secondary);cursor:pointer;}.track-legend-groups.svelte-1x8cxwu {display:flex;flex-wrap:wrap;align-items:start;gap:8px 18px;padding-top:6px;color:var(--text);font-size:var(--text-sm);}.essential-legend.svelte-1x8cxwu {padding:2px 0 0;}.legend-muted.svelte-1x8cxwu,\n  .availability-summary.svelte-1x8cxwu {color:var(--secondary);}.inline-availability.svelte-1x8cxwu {align-self:center;max-width:38rem;color:var(--warning);line-height:1.35;}.availability-summary.svelte-1x8cxwu {margin:6px 0;line-height:1.4;}.track-title.svelte-1x8cxwu {min-width:0;color:var(--text);font-weight:650;overflow-wrap:anywhere;}.track-legend-group.svelte-1x8cxwu {display:flex;flex-wrap:wrap;align-items:center;gap:5px 12px;min-width:0;}.legend-group-title.svelte-1x8cxwu {color:var(--text-strong);font-weight:650;}.track-legend.svelte-1x8cxwu {display:flex;flex-wrap:wrap;gap:5px 12px;align-items:center;}.track-legend.svelte-1x8cxwu span:where(.svelte-1x8cxwu) {display:inline-flex;align-items:center;gap:4px;max-width:100%;overflow-wrap:anywhere;}.swatch.svelte-1x8cxwu {display:inline-block;width:10px;height:10px;border:1px solid var(--text);border-radius:var(--radius-small);flex:0 0 auto;}.swatch.read.svelte-1x8cxwu,\n  .swatch.cacheRead.svelte-1x8cxwu {background:var(--cache-read);}.swatch.write.svelte-1x8cxwu,\n  .swatch.cacheWrite.svelte-1x8cxwu {background:repeating-linear-gradient(\n      135deg,\n      var(--cache-write) 0 3px,\n      var(--cache-write-mark) 3px 4px\n    );}.swatch.fresh.svelte-1x8cxwu {background:radial-gradient(circle, var(--cache-fresh-mark) 1px, var(--cache-fresh) 1.5px);}.swatch.nonread.svelte-1x8cxwu,\n  .swatch.nonRead.svelte-1x8cxwu {background:repeating-linear-gradient(\n      135deg,\n      var(--cache-nonread) 0 3px,\n      var(--cache-nonread-mark) 3px 4px\n    );}.swatch.uncached.svelte-1x8cxwu {background:radial-gradient(circle, var(--cache-fresh-mark) 1px, var(--cache-fresh) 1.5px);}.swatch.uncertain.svelte-1x8cxwu {background:transparent;border-color:var(--warning);transform:rotate(45deg) scale(0.78);}.swatch.change-rise.svelte-1x8cxwu,\n  .swatch.change-drop.svelte-1x8cxwu {display:inline-flex;align-items:center;justify-content:center;width:14px;border:0;color:var(--event-warning-text);background:var(--event-warning);font-size:10px;font-style:normal;font-weight:800;line-height:1;}.swatch.change-drop.svelte-1x8cxwu {margin-left:-4px;}.swatch.compaction.svelte-1x8cxwu,\n  .swatch.target.svelte-1x8cxwu {display:inline-flex;width:16px;justify-content:center;border-color:var(--accent);background:var(--action);color:var(--active-text);font-size:7px;font-style:normal;font-weight:750;}.swatch.target.svelte-1x8cxwu {border-radius:0;transform:rotate(45deg) scale(0.8);}.swatch.missing.svelte-1x8cxwu {background:transparent;border-style:dashed;}.swatch.zero.svelte-1x8cxwu {border-radius:50%;background:transparent;}.swatch.cost.svelte-1x8cxwu {border-radius:50%;background:var(--cost);}.swatch.api-equivalent.svelte-1x8cxwu {border-radius:50%;background:transparent;border-color:var(--api-cost);}\n  @container river-chart (max-width: 570px) {.economics-track-controls.svelte-1x8cxwu {align-items:start;}.track-legend.svelte-1x8cxwu {gap:5px 9px;}\n  }"
};
function vT(e, t) {
	ft(t, !0), ed(e, _T);
	let n = X(t, "hasApiEquivalentCost", 3, !1), r = X(t, "headerElement", 15), i = X(t, "triggerElement", 15);
	var a = gT(), o = L(a);
	lf(o, (e) => i(e), () => i());
	var s = B(o, 2), c = L(s), l = (e) => {
		var n = oT(), r = L(n), i = L(r), a = B(i, 2);
		M(r);
		var o = B(r, 2), s = (e) => {
			var n = aT(), r = B(L(n), 2), i = B(r, 2);
			nm(B(i), {
				id: "cache-share-note",
				label: "About Share (%)",
				children: (e, t) => {
					ye(), G(e, yl("Shows cache reads, cache writes and fresh input as shares of each call's input tokens.\n              Calls with missing, partial or zero input are marked, not drawn as zero."));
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
		var r = hT(), i = R(r), a = L(i), o = (e) => {
			var n = uT(), r = R(n), i = B(L(r), 2);
			J(i, 21, () => t.cachePresentation.categories, (e) => e.kind, (e, t) => {
				var n = sT(), r = L(n), i = B(r);
				M(n), V(() => {
					rd(r, 1, `swatch ${H(t).kind}`, "svelte-1x8cxwu"), K(i, `${H(t).label ?? ""}${H(t).availability === "measuredZero" ? " · 0 in this session" : ""}`);
				}), G(e, n);
			}, (e) => {
				G(e, cT());
			}), M(i), M(r), J(B(r, 2), 17, () => t.cachePresentation.notes, fu, (e, t) => {
				var n = lT(), r = z(n, !0);
				V(() => K(r, H(t))), G(e, n);
			}), G(e, n);
		}, s = (e) => {
			var t = fT(), r = B(L(t), 2), i = B(L(r), 2), a = (e) => {
				G(e, dT());
			};
			q(i, (e) => {
				n() && e(a);
			}), M(r), M(t), G(e, t);
		};
		q(a, (e) => {
			t.mode === "cache" ? e(o) : e(s, -1);
		}), M(i);
		var c = B(i, 2), l = B(L(c), 2), u = B(L(l), 2), d = L(u), f = (e) => {
			var t = pT();
			yC(L(t), {
				kind: "ratioChange",
				direction: "rise",
				size: 16
			}), ye(), M(t), G(e, t);
		};
		q(d, (e) => {
			t.mode === "cache" && e(f);
		});
		var p = B(d, 2);
		yC(L(p), {
			kind: "compaction",
			size: 16
		}), ye(), M(p);
		var m = B(p, 2);
		yC(L(m), {
			kind: "targetChange",
			size: 16
		}), ye(), M(m), M(u), M(l);
		var h = B(l, 4), g = (e) => {
			var n = mT(), r = z(n);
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
	}), M(s), M(a), lf(a, (e) => r(e), () => r()), V(() => {
		Y(o, "aria-expanded", t.mode !== "off"), Y(s, "hidden", t.mode === "off");
	}), U("pointerdown", a, (e) => e.stopPropagation()), U("click", a, (e) => e.stopPropagation()), U("click", o, () => t.onModeChange(t.mode === "off" ? t.lastMode : "off")), G(e, a), pt();
}
cl(["pointerdown", "click"]);
// src/lib/context-river/hit-testing.ts
function yT(e, t) {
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
// src/lib/context-river/axis-labels.ts
function bT(e) {
	return String(e).length * 7;
}
function xT(e, t) {
	return Math.abs(e.x - t.x) < function(e, t) {
		return (bT(e.callIndex) + bT(t.callIndex)) / 2 + 8;
	}(e, t);
}
function ST(e, t, n) {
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
			return r !== void 0 && !xT(n, r);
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
		r && xT(n, r) || i && xT(n, i) || (f.add(t), p = t);
	}
	return f;
}
// node_modules/d3-color/dist/d3-color.mjs
function CT(e, t, n) {
	e.prototype = t.prototype = n, n.constructor = e;
}
function wT(e, t) {
	var n = Object.create(e.prototype);
	for (var r in t) n[r] = t[r];
	return n;
}
function TT() {}
var ET = .7, eE = 1 / ET, tE = "\\s*([+-]?\\d+)\\s*", nE = "\\s*([+-]?(?:\\d*\\.)?\\d+(?:[eE][+-]?\\d+)?)\\s*", rE = "\\s*([+-]?(?:\\d*\\.)?\\d+(?:[eE][+-]?\\d+)?)%\\s*", iE = /^#([0-9a-f]{3,8})$/, aE = RegExp(`^rgb\\(${tE},${tE},${tE}\\)$`), oE = RegExp(`^rgb\\(${rE},${rE},${rE}\\)$`), sE = RegExp(`^rgba\\(${tE},${tE},${tE},${nE}\\)$`), cE = RegExp(`^rgba\\(${rE},${rE},${rE},${nE}\\)$`), lE = RegExp(`^hsl\\(${nE},${rE},${rE}\\)$`), uE = RegExp(`^hsla\\(${nE},${rE},${rE},${nE}\\)$`), dE = {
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
CT(TT, mE, {
	copy(e) {
		return Object.assign(new this.constructor(), this, e);
	},
	displayable() {
		return this.rgb().displayable();
	},
	hex: fE,
	formatHex: fE,
	formatHex8: function() {
		return this.rgb().formatHex8();
	},
	formatHsl: function() {
		return EE(this).formatHsl();
	},
	formatRgb: pE,
	toString: pE
});
function fE() {
	return this.rgb().formatHex();
}
function pE() {
	return this.rgb().formatRgb();
}
function mE(e) {
	var t, n;
	return e = (e + "").trim().toLowerCase(), (t = iE.exec(e)) ? (n = t[1].length, t = parseInt(t[1], 16), n === 6 ? hE(t) : n === 3 ? new yE(t >> 8 & 15 | t >> 4 & 240, t >> 4 & 15 | t & 240, (t & 15) << 4 | t & 15, 1) : n === 8 ? gE(t >> 24 & 255, t >> 16 & 255, t >> 8 & 255, (t & 255) / 255) : n === 4 ? gE(t >> 12 & 15 | t >> 8 & 240, t >> 8 & 15 | t >> 4 & 240, t >> 4 & 15 | t & 240, ((t & 15) << 4 | t & 15) / 255) : null) : (t = aE.exec(e)) ? new yE(t[1], t[2], t[3], 1) : (t = oE.exec(e)) ? new yE(t[1] * 255 / 100, t[2] * 255 / 100, t[3] * 255 / 100, 1) : (t = sE.exec(e)) ? gE(t[1], t[2], t[3], t[4]) : (t = cE.exec(e)) ? gE(t[1] * 255 / 100, t[2] * 255 / 100, t[3] * 255 / 100, t[4]) : (t = lE.exec(e)) ? TE(t[1], t[2] / 100, t[3] / 100, 1) : (t = uE.exec(e)) ? TE(t[1], t[2] / 100, t[3] / 100, t[4]) : dE.hasOwnProperty(e) ? hE(dE[e]) : e === "transparent" ? new yE(NaN, NaN, NaN, 0) : null;
}
function hE(e) {
	return new yE(e >> 16 & 255, e >> 8 & 255, e & 255, 1);
}
function gE(e, t, n, r) {
	return r <= 0 && (e = t = n = NaN), new yE(e, t, n, r);
}
function _E(e) {
	return e instanceof TT || (e = mE(e)), e ? (e = e.rgb(), new yE(e.r, e.g, e.b, e.opacity)) : new yE();
}
function vE(e, t, n, r) {
	return arguments.length === 1 ? _E(e) : new yE(e, t, n, r ?? 1);
}
function yE(e, t, n, r) {
	this.r = +e, this.g = +t, this.b = +n, this.opacity = +r;
}
CT(yE, vE, wT(TT, {
	brighter(e) {
		return e = e == null ? eE : eE ** +e, new yE(this.r * e, this.g * e, this.b * e, this.opacity);
	},
	darker(e) {
		return e = e == null ? ET : ET ** +e, new yE(this.r * e, this.g * e, this.b * e, this.opacity);
	},
	rgb() {
		return this;
	},
	clamp() {
		return new yE(CE(this.r), CE(this.g), CE(this.b), SE(this.opacity));
	},
	displayable() {
		return -.5 <= this.r && this.r < 255.5 && -.5 <= this.g && this.g < 255.5 && -.5 <= this.b && this.b < 255.5 && 0 <= this.opacity && this.opacity <= 1;
	},
	hex: bE,
	formatHex: bE,
	formatHex8: function() {
		return `#${wE(this.r)}${wE(this.g)}${wE(this.b)}${wE((isNaN(this.opacity) ? 1 : this.opacity) * 255)}`;
	},
	formatRgb: xE,
	toString: xE
}));
function bE() {
	return `#${wE(this.r)}${wE(this.g)}${wE(this.b)}`;
}
function xE() {
	let e = SE(this.opacity);
	return `${e === 1 ? "rgb(" : "rgba("}${CE(this.r)}, ${CE(this.g)}, ${CE(this.b)}${e === 1 ? ")" : `, ${e})`}`;
}
function SE(e) {
	return isNaN(e) ? 1 : Math.max(0, Math.min(1, e));
}
function CE(e) {
	return Math.max(0, Math.min(255, Math.round(e) || 0));
}
function wE(e) {
	return ((e = CE(e)) < 16 ? "0" : "") + e.toString(16);
}
function TE(e, t, n, r) {
	return r <= 0 ? e = t = n = NaN : n <= 0 || n >= 1 ? e = t = NaN : t <= 0 && (e = NaN), new eD(e, t, n, r);
}
function EE(e) {
	if (e instanceof eD) return new eD(e.h, e.s, e.l, e.opacity);
	if (e instanceof TT || (e = mE(e)), !e) return new eD();
	if (e instanceof eD) return e;
	e = e.rgb();
	var t = e.r / 255, n = e.g / 255, r = e.b / 255, i = Math.min(t, n, r), a = Math.max(t, n, r), o = NaN, s = a - i, c = (a + i) / 2;
	return s ? (o = t === a ? (n - r) / s + (n < r) * 6 : n === a ? (r - t) / s + 2 : (t - n) / s + 4, s /= c < .5 ? a + i : 2 - a - i, o *= 60) : s = c > 0 && c < 1 ? 0 : o, new eD(o, s, c, e.opacity);
}
function eD(e, t, n, r) {
	this.h = +e, this.s = +t, this.l = +n, this.opacity = +r;
}
CT(eD, function(e, t, n, r) {
	return arguments.length === 1 ? EE(e) : new eD(e, t, n, r ?? 1);
}, wT(TT, {
	brighter(e) {
		return e = e == null ? eE : eE ** +e, new eD(this.h, this.s, this.l * e, this.opacity);
	},
	darker(e) {
		return e = e == null ? ET : ET ** +e, new eD(this.h, this.s, this.l * e, this.opacity);
	},
	rgb() {
		var e = this.h % 360 + (this.h < 0) * 360, t = isNaN(e) || isNaN(this.s) ? 0 : this.s, n = this.l, r = n + (n < .5 ? n : 1 - n) * t, i = 2 * n - r;
		return new yE(rD(e >= 240 ? e - 240 : e + 120, i, r), rD(e, i, r), rD(e < 120 ? e + 240 : e - 120, i, r), this.opacity);
	},
	clamp() {
		return new eD(tD(this.h), nD(this.s), nD(this.l), SE(this.opacity));
	},
	displayable() {
		return (0 <= this.s && this.s <= 1 || isNaN(this.s)) && 0 <= this.l && this.l <= 1 && 0 <= this.opacity && this.opacity <= 1;
	},
	formatHsl() {
		let e = SE(this.opacity);
		return `${e === 1 ? "hsl(" : "hsla("}${tD(this.h)}, ${nD(this.s) * 100}%, ${nD(this.l) * 100}%${e === 1 ? ")" : `, ${e})`}`;
	}
}));
function tD(e) {
	return (e = (e || 0) % 360) < 0 ? e + 360 : e;
}
function nD(e) {
	return Math.max(0, Math.min(1, e || 0));
}
function rD(e, t, n) {
	return (e < 60 ? t + (n - t) * e / 60 : e < 180 ? n : e < 240 ? t + (n - t) * (240 - e) / 60 : t) * 255;
}
var iD = Math.PI / 180, aD = 180 / Math.PI, oD = 18, sD = .96422, cD = 1, lD = .82521, uD = 4 / 29, dD = 6 / 29, fD = 3 * dD * dD, pD = dD * dD * dD;
function mD(e) {
	if (e instanceof hD) return new hD(e.l, e.a, e.b, e.opacity);
	if (e instanceof xD) return SD(e);
	e instanceof yE || (e = _E(e));
	var t = yD(e.r), n = yD(e.g), r = yD(e.b), i = gD((.2225045 * t + .7168786 * n + .0606169 * r) / cD), a, o;
	return t === n && n === r ? a = o = i : (a = gD((.4360747 * t + .3850649 * n + .1430804 * r) / sD), o = gD((.0139322 * t + .0971045 * n + .7141733 * r) / lD)), new hD(116 * i - 16, 500 * (a - i), 200 * (i - o), e.opacity);
}
function hD(e, t, n, r) {
	this.l = +e, this.a = +t, this.b = +n, this.opacity = +r;
}
CT(hD, function(e, t, n, r) {
	return arguments.length === 1 ? mD(e) : new hD(e, t, n, r ?? 1);
}, wT(TT, {
	brighter(e) {
		return new hD(this.l + oD * (e ?? 1), this.a, this.b, this.opacity);
	},
	darker(e) {
		return new hD(this.l - oD * (e ?? 1), this.a, this.b, this.opacity);
	},
	rgb() {
		var e = (this.l + 16) / 116, t = isNaN(this.a) ? e : e + this.a / 500, n = isNaN(this.b) ? e : e - this.b / 200;
		return t = sD * _D(t), e = cD * _D(e), n = lD * _D(n), new yE(vD(3.1338561 * t - 1.6168667 * e - .4906146 * n), vD(-.9787684 * t + 1.9161415 * e + .033454 * n), vD(.0719453 * t - .2289914 * e + 1.4052427 * n), this.opacity);
	}
}));
function gD(e) {
	return e > pD ? e ** (1 / 3) : e / fD + uD;
}
function _D(e) {
	return e > dD ? e * e * e : fD * (e - uD);
}
function vD(e) {
	return 255 * (e <= .0031308 ? 12.92 * e : 1.055 * e ** (1 / 2.4) - .055);
}
function yD(e) {
	return (e /= 255) <= .04045 ? e / 12.92 : ((e + .055) / 1.055) ** 2.4;
}
function bD(e) {
	if (e instanceof xD) return new xD(e.h, e.c, e.l, e.opacity);
	if (e instanceof hD || (e = mD(e)), e.a === 0 && e.b === 0) return new xD(NaN, 0 < e.l && e.l < 100 ? 0 : NaN, e.l, e.opacity);
	var t = Math.atan2(e.b, e.a) * aD;
	return new xD(t < 0 ? t + 360 : t, Math.sqrt(e.a * e.a + e.b * e.b), e.l, e.opacity);
}
function xD(e, t, n, r) {
	this.h = +e, this.c = +t, this.l = +n, this.opacity = +r;
}
function SD(e) {
	if (isNaN(e.h)) return new hD(e.l, 0, 0, e.opacity);
	var t = e.h * iD;
	return new hD(e.l, Math.cos(t) * e.c, Math.sin(t) * e.c, e.opacity);
}
CT(xD, function(e, t, n, r) {
	return arguments.length === 1 ? bD(e) : new xD(e, t, n, r ?? 1);
}, wT(TT, {
	brighter(e) {
		return new xD(this.h, this.c, this.l + oD * (e ?? 1), this.opacity);
	},
	darker(e) {
		return new xD(this.h, this.c, this.l - oD * (e ?? 1), this.opacity);
	},
	rgb() {
		return SD(this).rgb();
	}
}));
var CD = -.14861, wD = 1.78277, TD = -.29227, ED = -.90649, eO = 1.97294, tO = eO * ED, nO = eO * wD, rO = wD * TD - ED * CD;
function iO(e) {
	if (e instanceof oO) return new oO(e.h, e.s, e.l, e.opacity);
	e instanceof yE || (e = _E(e));
	var t = e.r / 255, n = e.g / 255, r = e.b / 255, i = (rO * r + tO * t - nO * n) / (rO + tO - nO), a = r - i, o = (eO * (n - i) - TD * a) / ED, s = Math.sqrt(o * o + a * a) / (eO * i * (1 - i)), c = s ? Math.atan2(o, a) * aD - 120 : NaN;
	return new oO(c < 0 ? c + 360 : c, s, i, e.opacity);
}
function aO(e, t, n, r) {
	return arguments.length === 1 ? iO(e) : new oO(e, t, n, r ?? 1);
}
function oO(e, t, n, r) {
	this.h = +e, this.s = +t, this.l = +n, this.opacity = +r;
}
CT(oO, aO, wT(TT, {
	brighter(e) {
		return e = e == null ? eE : eE ** +e, new oO(this.h, this.s, this.l * e, this.opacity);
	},
	darker(e) {
		return e = e == null ? ET : ET ** +e, new oO(this.h, this.s, this.l * e, this.opacity);
	},
	rgb() {
		var e = isNaN(this.h) ? 0 : (this.h + 120) * iD, t = +this.l, n = isNaN(this.s) ? 0 : this.s * t * (1 - t), r = Math.cos(e), i = Math.sin(e);
		return new yE(255 * (t + n * (CD * r + wD * i)), 255 * (t + n * (TD * r + ED * i)), 255 * (t + eO * r * n), this.opacity);
	}
}));
var sO = (e) => () => e;
function cO(e, t) {
	return function(n) {
		return e + n * t;
	};
}
function lO(e) {
	return (e = +e) == 1 ? uO : function(t, n) {
		return n - t ? function(e, t, n) {
			return e **= +n, t = t ** +n - e, n = 1 / n, function(r) {
				return (e + r * t) ** +n;
			};
		}(t, n, e) : sO(isNaN(t) ? n : t);
	};
}
function uO(e, t) {
	var n = t - e;
	return n ? cO(e, n) : sO(isNaN(e) ? t : e);
}
var dO = (function e(t) {
	var n = lO(t);
	function r(e, t) {
		var r = n((e = vE(e)).r, (t = vE(t)).r), i = n(e.g, t.g), a = n(e.b, t.b), o = uO(e.opacity, t.opacity);
		return function(t) {
			return e.r = r(t), e.g = i(t), e.b = a(t), e.opacity = o(t), e + "";
		};
	}
	return r.gamma = e, r;
})(1);
function fO(e, t) {
	t ||= [];
	var n = e ? Math.min(t.length, e.length) : 0, r = t.slice(), i;
	return function(a) {
		for (i = 0; i < n; ++i) r[i] = e[i] * (1 - a) + t[i] * a;
		return r;
	};
}
function pO(e, t) {
	for (var n = t ? t.length : 0, r = e ? Math.min(n, e.length) : 0, i = Array(r), a = Array(n), o = 0; o < r; ++o) i[o] = bO(e[o], t[o]);
	for (; o < n; ++o) a[o] = t[o];
	return function(e) {
		for (o = 0; o < r; ++o) a[o] = i[o](e);
		return a;
	};
}
function mO(e, t) {
	var n = /* @__PURE__ */ new Date();
	return e = +e, t = +t, function(r) {
		return n.setTime(e * (1 - r) + t * r), n;
	};
}
function hO(e, t) {
	return e = +e, t = +t, function(n) {
		return e * (1 - n) + t * n;
	};
}
function gO(e, t) {
	var n = {}, r = {}, i;
	for (i in typeof e == "object" && e || (e = {}), typeof t == "object" && t || (t = {}), t) i in e ? n[i] = bO(e[i], t[i]) : r[i] = t[i];
	return function(e) {
		for (i in n) r[i] = n[i](e);
		return r;
	};
}
var _O = /[-+]?(?:\d+\.?\d*|\.?\d+)(?:[eE][-+]?\d+)?/g, vO = new RegExp(_O.source, "g");
function yO(e, t) {
	var n = _O.lastIndex = vO.lastIndex = 0, r, i, a, o = -1, s = [], c = [];
	for (e += "", t += ""; (r = _O.exec(e)) && (i = vO.exec(t));) (a = i.index) > n && (a = t.slice(n, a), s[o] ? s[o] += a : s[++o] = a), (r = r[0]) === (i = i[0]) ? s[o] ? s[o] += i : s[++o] = i : (s[++o] = null, c.push({
		i: o,
		x: hO(r, i)
	})), n = vO.lastIndex;
	return n < t.length && (a = t.slice(n), s[o] ? s[o] += a : s[++o] = a), s.length < 2 ? c[0] ? function(e) {
		return function(t) {
			return e(t) + "";
		};
	}(c[0].x) : function(e) {
		return function() {
			return e;
		};
	}(t) : (t = c.length, function(e) {
		for (var n = 0, r; n < t; ++n) s[(r = c[n]).i] = r.x(e);
		return s.join("");
	});
}
function bO(e, t) {
	var n, r = typeof t, i;
	return t == null || r === "boolean" ? sO(t) : (r === "number" ? hO : r === "string" ? (i = mE(t)) ? (t = i, dO) : yO : t instanceof mE ? dO : t instanceof Date ? mO : (n = t, ArrayBuffer.isView(n) && !(n instanceof DataView) ? fO : Array.isArray(t) ? pO : typeof t.valueOf != "function" && typeof t.toString != "function" || isNaN(t) ? gO : hO))(e, t);
}
function xO(e, t) {
	return e = +e, t = +t, function(n) {
		return Math.round(e * (1 - n) + t * n);
	};
}
var SO = 1e-12;
function CO(e) {
	return ((e = Math.exp(e)) + 1 / e) / 2;
}
(function e(t, n, r) {
	function i(e, i) {
		var a = e[0], o = e[1], s = e[2], c = i[0], l = i[1], u = i[2], d = c - a, f = l - o, p = d * d + f * f, m, h;
		if (p < SO) h = Math.log(u / s) / t, m = function(e) {
			return [
				a + e * d,
				o + e * f,
				s * Math.exp(t * e * h)
			];
		};
		else {
			var g = Math.sqrt(p), _ = (u * u - s * s + r * p) / (2 * s * n * g), v = (u * u - s * s - r * p) / (2 * u * n * g), y = Math.log(Math.sqrt(_ * _ + 1) - _);
			h = (Math.log(Math.sqrt(v * v + 1) - v) - y) / t, m = function(e) {
				var r = e * h, i = CO(y), c = s / (n * g) * (i * function(e) {
					return ((e = Math.exp(2 * e)) - 1) / (e + 1);
				}(t * r + y) - function(e) {
					return ((e = Math.exp(e)) - 1 / e) / 2;
				}(y));
				return [
					a + c * d,
					o + c * f,
					s * i / CO(t * r + y)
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
function wO(e) {
	return (function t(n) {
		n = +n;
		function r(t, r) {
			var i = e((t = aO(t)).h, (r = aO(r)).h), a = uO(t.s, r.s), o = uO(t.l, r.l), s = uO(t.opacity, r.opacity);
			return function(e) {
				return t.h = i(e), t.s = a(e), t.l = o(e ** +n), t.opacity = s(e), t + "";
			};
		}
		return r.gamma = t, r;
	})(1);
}
wO(function(e, t) {
	var n = t - e;
	return n ? cO(e, n > 180 || n < -180 ? n - 360 * Math.round(n / 360) : n) : sO(isNaN(e) ? t : e);
}), wO(uO);
function TO(e, t) {
	if (!isFinite(e) || e === 0) return null;
	var n = (e = t ? e.toExponential(t - 1) : e.toExponential()).indexOf("e"), r = e.slice(0, n);
	return [r.length > 1 ? r[0] + r.slice(2) : r, +e.slice(n + 1)];
}
function EO(e) {
	return (e = TO(Math.abs(e))) ? e[1] : NaN;
}
function ek(e, t) {
	return function(n, r) {
		for (var i = n.length, a = [], o = 0, s = e[0], c = 0; i > 0 && s > 0 && (c + s + 1 > r && (s = Math.max(1, r - c)), a.push(n.substring(i -= s, i + s)), !((c += s + 1) > r));) s = e[o = (o + 1) % e.length];
		return a.reverse().join(t);
	};
}
var tk = /^(?:(.)?([<>=^]))?([+\-( ])?([$#])?(0)?(\d+)?(,)?(\.\d+)?(~)?([a-z%])?$/i;
function nk(e) {
	if (!(t = tk.exec(e))) throw Error("invalid format: " + e);
	var t;
	return new rk({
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
nk.prototype = rk.prototype;
function rk(e) {
	this.fill = e.fill === void 0 ? " " : e.fill + "", this.align = e.align === void 0 ? ">" : e.align + "", this.sign = e.sign === void 0 ? "-" : e.sign + "", this.symbol = e.symbol === void 0 ? "" : e.symbol + "", this.zero = !!e.zero, this.width = e.width === void 0 ? void 0 : +e.width, this.comma = !!e.comma, this.precision = e.precision === void 0 ? void 0 : +e.precision, this.trim = !!e.trim, this.type = e.type === void 0 ? "" : e.type + "";
}
rk.prototype.toString = function() {
	return this.fill + this.align + this.sign + this.symbol + (this.zero ? "0" : "") + (this.width === void 0 ? "" : Math.max(1, this.width | 0)) + (this.comma ? "," : "") + (this.precision === void 0 ? "" : "." + Math.max(0, this.precision | 0)) + (this.trim ? "~" : "") + this.type;
};
function ik(e) {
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
var ak;
function ok(e, t) {
	var n = TO(e, t);
	if (!n) return e + "";
	var r = n[0], i = n[1];
	return i < 0 ? "0." + Array(-i).join("0") + r : r.length > i + 1 ? r.slice(0, i + 1) + "." + r.slice(i + 1) : r + Array(i - r.length + 2).join("0");
}
var sk = {
	"%": (e, t) => (e * 100).toFixed(t),
	b: (e) => Math.round(e).toString(2),
	c: (e) => e + "",
	d: 
	// node_modules/d3-format/dist/d3-format.mjs
	function(e) {
		return Math.abs(e = Math.round(e)) >= 1e21 ? e.toLocaleString("en").replace(/,/g, "") : e.toString(10);
	},
	e: (e, t) => e.toExponential(t),
	f: (e, t) => e.toFixed(t),
	g: (e, t) => e.toPrecision(t),
	o: (e) => Math.round(e).toString(8),
	p: (e, t) => ok(e * 100, t),
	r: ok,
	s: function(e, t) {
		var n = TO(e, t);
		if (!n) return ak = void 0, e.toPrecision(t);
		var r = n[0], i = n[1], a = i - (ak = Math.max(-8, Math.min(8, Math.floor(i / 3))) * 3) + 1, o = r.length;
		return a === o ? r : a > o ? r + Array(a - o + 1).join("0") : a > 0 ? r.slice(0, a) + "." + r.slice(a) : "0." + Array(1 - a).join("0") + TO(e, Math.max(0, t + a - 1))[0];
	},
	X: (e) => Math.round(e).toString(16).toUpperCase(),
	x: (e) => Math.round(e).toString(16)
};
function ck(e) {
	return e;
}
var lk = Array.prototype.map, uk = [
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
], dk = function(e) {
	var t = e.grouping === void 0 || e.thousands === void 0 ? ck : ek(lk.call(e.grouping, Number), e.thousands + ""), n = e.currency === void 0 ? "" : e.currency[0] + "", r = e.currency === void 0 ? "" : e.currency[1] + "", i = e.decimal === void 0 ? "." : e.decimal + "", a = e.numerals === void 0 ? ck : function(e) {
		return function(t) {
			return t.replace(/[0-9]/g, function(t) {
				return e[+t];
			});
		};
	}(lk.call(e.numerals, String)), o = e.percent === void 0 ? "%" : e.percent + "", s = e.minus === void 0 ? "−" : e.minus + "", c = e.nan === void 0 ? "NaN" : e.nan + "";
	function l(e, l) {
		e = nk(e);
		var u = e.fill, d = e.align, f = e.sign, p = e.symbol, m = e.zero, h = e.width, g = e.comma, _ = e.precision, v = e.trim, y = e.type;
		y === "n" ? (g = !0, y = "g") : sk[y] || (_ === void 0 && (_ = 12), v = !0, y = "g"), (m || u === "0" && d === "=") && (m = !0, u = "0", d = "=");
		var b = (l && l.prefix !== void 0 ? l.prefix : "") + (p === "$" ? n : p === "#" && /[boxX]/.test(y) ? "0" + y.toLowerCase() : ""), x = (p === "$" ? r : /[%p]/.test(y) ? o : "") + (l && l.suffix !== void 0 ? l.suffix : ""), S = sk[y], C = /[defgprs%]/.test(y);
		_ = _ === void 0 ? 6 : /[gprs]/.test(y) ? Math.max(1, Math.min(21, _)) : Math.max(0, Math.min(20, _));
		function w(e) {
			var n = b, r = x, o, l, p;
			if (y === "c") r = S(e) + r, e = "";
			else {
				e = +e;
				var w = e < 0 || 1 / e < 0;
				if (e = isNaN(e) ? c : S(Math.abs(e), _), v && (e = ik(e)), w && +e == 0 && f !== "+" && (w = !1), n = (w ? f === "(" ? f : s : f === "-" || f === "(" ? "" : f) + n, r = (y === "s" && !isNaN(e) && ak !== void 0 ? uk[8 + ak / 3] : "") + r + (w && f === "(" ? ")" : ""), C) {
					for (o = -1, l = e.length; ++o < l;) if (p = e.charCodeAt(o), 48 > p || p > 57) {
						r = (p === 46 ? i + e.slice(o + 1) : e.slice(o)) + r, e = e.slice(0, o);
						break;
					}
				}
			}
			g && !m && (e = t(e, 1e400));
			var ee = n.length + e.length + r.length, te = ee < h ? Array(h - ee + 1).join(u) : "";
			switch (g && m && (e = t(te + e, te.length ? h - r.length : 1e400), te = ""), d) {
				case "<":
					e = n + e + r + te;
					break;
				case "=":
					e = n + te + e + r;
					break;
				case "^":
					e = te.slice(0, ee = te.length >> 1) + n + e + r + te.slice(ee);
					break;
				default: e = te + n + e + r;
			}
			return a(e);
		}
		return w.toString = function() {
			return e + "";
		}, w;
	}
	return {
		format: l,
		formatPrefix: function(e, t) {
			var n = Math.max(-8, Math.min(8, Math.floor(EO(t) / 3))) * 3, r = 10 ** -n, i = l((e = nk(e), e.type = "f", e), { suffix: uk[8 + n / 3] });
			return function(e) {
				return i(r * e);
			};
		}
	};
}({
	thousands: ",",
	grouping: [3],
	currency: ["$", ""]
}), fk = dk.format, pk = dk.formatPrefix;
function mk(e) {
	return Math.max(0, -EO(Math.abs(e)));
}
function hk(e, t) {
	return Math.max(0, Math.max(-8, Math.min(8, Math.floor(EO(t) / 3))) * 3 - EO(Math.abs(e)));
}
function gk(e, t) {
	return e = Math.abs(e), t = Math.abs(t) - e, Math.max(0, EO(t) - EO(e)) + 1;
}
// node_modules/d3-scale/dist/d3-scale.mjs
function _k(e, t) {
	switch (arguments.length) {
		case 0: break;
		case 1:
			this.range(e);
			break;
		default: this.range(t).domain(e);
	}
	return this;
}
function vk(e) {
	return +e;
}
var yk = [0, 1];
function bk(e) {
	return e;
}
function xk(e, t) {
	return (t -= e = +e) ? function(n) {
		return (n - e) / t;
	} : function(e) {
		return function() {
			return e;
		};
	}(isNaN(t) ? NaN : .5);
}
function Sk(e, t, n) {
	var r = e[0], i = e[1], a = t[0], o = t[1];
	return i < r ? (r = xk(i, r), a = n(o, a)) : (r = xk(r, i), a = n(a, o)), function(e) {
		return a(r(e));
	};
}
function Ck(e, t, n) {
	var r = Math.min(e.length, t.length) - 1, i = Array(r), a = Array(r), o = -1;
	for (e[r] < e[0] && (e = e.slice().reverse(), t = t.slice().reverse()); ++o < r;) i[o] = xk(e[o], e[o + 1]), a[o] = n(t[o], t[o + 1]);
	return function(t) {
		var n = wS(e, t, 1, r) - 1;
		return a[n](i[n](t));
	};
}
function wk() {
	var e = yk, t = yk, n = bO, r, i, a, o = bk, s, c, l;
	function u() {
		var n = Math.min(e.length, t.length);
		return o !== bk && (o = function(e, t) {
			var n;
			return e > t && (n = e, e = t, t = n), function(n) {
				return Math.max(e, Math.min(t, n));
			};
		}(e[0], e[n - 1])), s = n > 2 ? Ck : Sk, c = l = null, d;
	}
	function d(i) {
		return i == null || isNaN(i = +i) ? a : (c ||= s(e.map(r), t, n))(r(o(i)));
	}
	return d.invert = function(n) {
		return o(i((l ||= s(t, e.map(r), hO))(n)));
	}, d.domain = function(t) {
		return arguments.length ? (e = Array.from(t, vk), u()) : e.slice();
	}, d.range = function(e) {
		return arguments.length ? (t = Array.from(e), u()) : t.slice();
	}, d.rangeRound = function(e) {
		return t = Array.from(e), n = xO, u();
	}, d.clamp = function(e) {
		return arguments.length ? (o = e ? !0 : bk, u()) : o !== bk;
	}, d.interpolate = function(e) {
		return arguments.length ? (n = e, u()) : n;
	}, d.unknown = function(e) {
		return arguments.length ? (a = e, d) : a;
	}, function(e, t) {
		return r = e, i = t, u();
	};
}
function Tk(e, t, n, r) {
	var i = function(e, t, n) {
		t = +t, e = +e, n = +n;
		let r = t < e, i = r ? rC(t, e, n) : rC(e, t, n);
		return (r ? -1 : 1) * (i < 0 ? 1 / -i : i);
	}(e, t, n), a;
	switch ((r = nk(r ?? ",f")).type) {
		case "s":
			var o = Math.max(Math.abs(e), Math.abs(t));
			return r.precision == null && !isNaN(a = hk(i, o)) && (r.precision = a), pk(r, o);
		case "":
		case "e":
		case "g":
		case "p":
		case "r":
			r.precision == null && !isNaN(a = gk(i, Math.max(Math.abs(e), Math.abs(t)))) && (r.precision = a - (r.type === "e"));
			break;
		case "f":
		case "%": r.precision == null && !isNaN(a = mk(i)) && (r.precision = a - (r.type === "%") * 2);
	}
	return fk(r);
}
function Ek(e) {
	var t = e.domain;
	return e.ticks = function(e) {
		var n = t();
		return nC(n[0], n[n.length - 1], e ?? 10);
	}, e.tickFormat = function(e, n) {
		var r = t();
		return Tk(r[0], r[r.length - 1], e ?? 10, n);
	}, e.nice = function(n) {
		n ??= 10;
		var r = t(), i = 0, a = r.length - 1, o = r[i], s = r[a], c, l, u = 10;
		for (s < o && (l = o, o = s, s = l, l = i, i = a, a = l); u-- > 0;) {
			if ((l = rC(o, s, n)) === c) return r[i] = o, r[a] = s, t(r);
			if (l > 0) o = Math.floor(o / l) * l, s = Math.ceil(s / l) * l;
			else if (l < 0) o = Math.ceil(o * l) / l, s = Math.floor(s * l) / l;
			else break;
			c = l;
		}
		return e;
	}, e;
}
function eA() {
	var e = wk()(bk, bk);
	return e.copy = function() {
		return function(e, t) {
			return t.domain(e.domain()).range(e.range()).interpolate(e.interpolate()).clamp(e.clamp()).unknown(e.unknown());
		}(e, eA());
	}, _k.apply(e, arguments), Ek(e);
}
// src/lib/context-river/compaction-merge.ts
function tA(e, t, n, r, i, a, o) {
	let s = Math.max(0, Math.min(o, (r - e) / 2)), c = e + s, l = r - s, u = (t + n) / 2, d = (i + a) / 2;
	return {
		path: `M ${e} ${u} C ${c} ${u}, ${l} ${d}, ${r} ${d}`,
		mergePath: n > t && a > i ? `M ${e} ${t} C ${c} ${t}, ${l} ${i}, ${r} ${i} L ${r} ${a} C ${l} ${a}, ${c} ${n}, ${e} ${n} Z` : ""
	};
}
// src/lib/context-river/layout.ts
function nA(e, t, n) {
	let { endCall: r, separateCall: i } = p0(e, t);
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
function rA(e, t) {
	return my().x((e) => e.x).y0((e) => e.y0).y1((e) => e.y1).curve(t ? uy : s2)(iA(e)) ?? "";
}
function iA(e) {
	if (e.length < 3) return e;
	let t = [e[0]];
	for (let n = 1; n < e.length - 1; n += 1) {
		let r = e[n - 1], i = e[n], a = e[n + 1];
		(r.y0 !== i.y0 || i.y0 !== a.y0 || r.y1 !== i.y1 || i.y1 !== a.y1) && t.push(i);
	}
	return t.push(e[e.length - 1]), t;
}
function aA(e) {
	return (e.y0 + e.y1) / 2;
}
function oA(e) {
	let t = [...new Set(e)].sort((e, t) => e - t), n = [];
	for (let e of t) {
		let t = n[n.length - 1];
		t && e === t[t.length - 1] + 1 ? t.push(e) : n.push([e]);
	}
	return n;
}
function sA(e, t, n) {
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
function cA(e, t, n) {
	return e.itemById.has(n) ? e.analysis.displayWeightUnit === "calculatedTokens" || e.analysis.displayWeightUnit === "estimatedTokens" ? e.itemEstimateByProfile.get(n)?.get(t.tokenizationProfileId ?? "")?.tokens ?? 0 : 1 : 0;
}
function lA(e, t, n) {
	let r = e.analysis.modelCalls, i = Math.max(0, t - n.left - n.right);
	if (r.length === 0 || i === 0) return [];
	let a = r.length > 1 ? i / (r.length - 1) : i;
	return r.map((t, o) => ({
		callIndex: t.index,
		x: r.length > 1 ? n.left + o * a : n.left + i / 2,
		totalDisplayWeight: t.contextItemIds.reduce((n, r) => n + cA(e, t, r), 0)
	}));
}
function uA(e) {
	return e.reduce((e, t) => t.y1 > t.y0 ? Math.min(e, t.y1 - t.y0) : e, 1e400);
}
function dA(e, t, n) {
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
	let u = n ? [...n] : lA(e, t.width, t.margin), d = s > 1 ? a / (s - 1) : a, f = new Map(u.map((e) => [e.callIndex, e.x])), p = Math.max(0, ...u.map((e) => e.totalDisplayWeight)), m = t.verticalDomainMax ?? p, h = Number.isFinite(m) && m >= 0 ? m : p, g = eA().domain([0, Math.max(1, h)]).range([t.margin.top + o, t.margin.top]), _ = /* @__PURE__ */ new Map(), v = /* @__PURE__ */ new Map();
	for (let n of r.modelCalls) {
		let r = 0, i = c ? [...l.entries()].map(([e, t]) => ({
			key: `kind:${e}`,
			memberItemIds: t
		})) : (e.orderedItemIdsByCall.get(n.index) ?? []).map((e) => ({
			key: e,
			memberItemIds: [e]
		}));
		for (let a of i) {
			let i = a.memberItemIds.reduce((t, r) => t + (e.contextSetByCall.get(n.index)?.has(r) ? cA(e, n, r) : 0), 0);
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
		let t = f0(e), n = t === null ? void 0 : f.get(t);
		return {
			compactionId: e.id,
			beforeModelCall: e.beforeModelCall,
			ownCall: n === void 0 ? null : t,
			x: n ?? y(e.beforeModelCall)
		};
	}), x = new Map(c ? [] : r.compactions.map((t) => [t.id, nA(e, t, _)])), S = new Map([...x.values()].flatMap((e) => e.input ? [[e.input.itemId, e.input.callIndex]] : [])), C = r.compactions.flatMap((e) => {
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
	}), w = /* @__PURE__ */ new Map();
	for (let e of C) w.set(e.itemId, [...w.get(e.itemId) ?? [], e]);
	let ee = [], te = [];
	if (c) for (let [n, i] of l) {
		let a = oA(r.modelCalls.filter((t) => i.some((n) => e.contextSetByCall.get(t.index)?.has(n))).map((e) => e.index));
		for (let [e, r] of a.entries()) {
			let a = r.flatMap((e) => {
				let t = _.get(`kind:${n}`)?.get(e);
				return t ? [t] : [];
			});
			if (a.length === 0) continue;
			let o = sA(a, d, t), s = uA(o), c = s < t.minimumVisibleThickness, l = rA(o, !1);
			ee.push({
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
		let s = !1, c = w.get(n.id) ?? [], l = c.some((e) => e.sourceCall === a.endCall);
		l && (s = !0);
		let u = (e.compactionBySourceId.get(n.id) ?? []).find((e) => x.get(e.id)?.sourceCall === a.endCall), f = u ? x.get(u.id)?.input ?? {
			itemId: u.summaryItemId,
			callIndex: u.beforeModelCall
		} : void 0, p = f && _.get(f.itemId)?.get(f.callIndex);
		if (p && (s = !0), f && !p) {
			let e = aA(o[o.length - 1]);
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
		g && h && (o = [...o, g], n.kind === "system" && te.push({
			key: `${h}:version`,
			itemId: h,
			callIndex: g.callIndex,
			x: g.x,
			y0: g.y0,
			y1: g.y1
		})), o = o.length === 1 && (p || l) ? [sA(o, d, t)[0], o[0]] : sA(o, d, t);
		let v = uA(o), b = v < t.minimumVisibleThickness, C = rA(o, s);
		ee.push({
			key: `${n.id}:${r}`,
			itemId: n.id,
			rangeIndex: r,
			startCall: a.startCall,
			endCall: a.endCall,
			points: o,
			path: C,
			hitPath: C,
			isSubpixel: b,
			thinnest: v,
			linear: s
		});
	}
	let T = Math.max(8, Math.min(d * .25, 24)), E = (e, t, n, r, i, a, o = "removed") => {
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
			sourceY: aA(n),
			sourceY0: n.y0,
			sourceY1: n.y1,
			targetX: s,
			summaryY: aA(i),
			summaryY0: i.y0,
			summaryY1: i.y1,
			...tA(n.x, n.y0, n.y1, s, i.y0, i.y1, T)
		};
	}, D = c ? [] : r.compactions.flatMap((t) => {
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
			return n ? [E(t, e.from, n, a.itemId, a.point, a.callIndex)] : [];
		}), s = i ? [E(t, i.itemId, i.point, t.summaryItemId, n, t.beforeModelCall, "input")] : [], c = C.filter((e) => e.compaction === t).map((e) => E(t, e.itemId, e.source, e.itemId, e.target, t.beforeModelCall, "kept"));
		return [
			...o,
			...s,
			...c
		];
	});
	return {
		chartUnit: r.displayWeightUnit,
		columns: u,
		ribbons: ee,
		compactions: b,
		lineageConnectors: D,
		versionMarks: te,
		innerWidth: a,
		innerHeight: o,
		maxTotalDisplayWeight: p
	};
}
// src/lib/context-river/horizontal-projection.ts
function fA(e, t, n, r) {
	let i = t - r.left - r.right, a = Math.max(0, n - r.left - r.right);
	if (a === 0 || i <= 0) return [];
	let o = a / i;
	return e.map((e) => ({
		...e,
		x: r.left + (e.x - r.left) * o
	}));
}
function pA(e, t, n, r) {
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
	let c = fA(e.columns, t, n, r), l = new Map(c.map((e) => [e.callIndex, e.x])), u = c.length > 1 ? i / (c.length - 1) : i, d = (e) => {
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
		let i = rA(r, e.linear === !0);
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
			...tA(e.sourceX, e.sourceY0, e.sourceY1, t, e.summaryY0, e.summaryY1, m)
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
function mA(e, t, n) {
	return !Number.isFinite(n.left) || !Number.isFinite(n.right) || n.right < n.left ? !1 : t.some((t) => {
		if (t.itemId !== e || t.points.length === 0) return !1;
		let r = 1e400, i = -1e400;
		for (let e of t.points) Number.isFinite(e.x) && (r = Math.min(r, e.x), i = Math.max(i, e.x));
		return i >= n.left && r <= n.right;
	});
}
function hA(e, t) {
	return e.some((e) => e.startCall <= t && t <= e.endCall);
}
function gA(e, t, n, r = null) {
	if (r !== null && hA(e, r)) return t.some((e) => e.callIndex === r) ? r : null;
	if (e.length === 0 || t.length === 0) return null;
	let i = Number.isFinite(n) ? n : r === null ? NaN : t.find((e) => e.callIndex === r)?.x ?? NaN;
	if (!Number.isFinite(i)) return null;
	let a = null;
	for (let n of t) {
		if (!hA(e, n.callIndex) || !Number.isFinite(n.x)) continue;
		let t = Math.abs(n.x - i);
		(a === null || t < a.distance) && (a = {
			...n,
			distance: t
		});
	}
	return a ? a.callIndex : null;
}
function _A(e) {
	return e ** 1.7;
}
function vA() {
	return {
		pointers: [],
		gesture: null,
		suppressClick: !1
	};
}
function yA(e, t) {
	return e.filter((e) => e.pointerId !== t);
}
function bA(e, t) {
	let n = t ? t.map((t) => e.find((e) => e.pointerId === t)) : e.slice(0, 2);
	if (n.length < 2 || n.some((e) => e === void 0)) return null;
	let r = n[0], i = n[1];
	return {
		x: (r.x + i.x) / 2,
		y: (r.y + i.y) / 2
	};
}
function xA(e, t, n) {
	if (t.pointerType === "mouse" && t.button !== 0 && t.button !== 1) return {
		state: e,
		effects: []
	};
	let r = wA(e.pointers, t), i = {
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
			startDistance: Math.max(1, TA(e, t)),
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
function SA(e, t, n) {
	if (!e.pointers.some((e) => e.pointerId === t.pointerId)) return {
		state: e,
		effects: []
	};
	let r = wA(e.pointers, t), i = {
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
		let o = bA(r, a.pointerIds);
		return o ? {
			state: i,
			effects: [{
				kind: "pinch-zoom",
				centerX: o.x,
				distance: Math.max(1, TA(e, n)),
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
function CA(e, t, n) {
	if (!e.pointers.some((e) => e.pointerId === t)) return {
		state: e,
		effects: []
	};
	let r = yA(e.pointers, t), i = [{ kind: "clear-selection" }], a = e.gesture, o = a, s = e.suppressClick;
	if (a?.kind === "pinch") {
		if (s = !0, i.push({ kind: "suppress-click" }), a.pointerIds.includes(t)) {
			let e = bA(r);
			o = r.length >= 2 && e && n.pinchAnchor ? {
				kind: "pinch",
				pointerIds: [r[0].pointerId, r[1].pointerId],
				startDistance: Math.max(1, TA(r[0], r[1])),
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
function wA(e, t) {
	let n = e.findIndex((e) => e.pointerId === t.pointerId);
	return n < 0 ? [...e, t] : e.map((e, r) => r === n ? t : e);
}
function TA(e, t) {
	return Math.hypot(t.x - e.x, t.y - e.y);
}
// src/lib/context-river/ContextRiver.svelte
var EA = 0, ej = /* @__PURE__ */ W("<div class=\"vertical-axis-margin-cover svelte-13ao2q1\"></div>"), tj = /* @__PURE__ */ W("<span> </span>"), nj = /* @__PURE__ */ vl("<path fill=\"black\" vector-effect=\"non-scaling-stroke\"></path>"), rj = /* @__PURE__ */ vl("<path fill=\"black\"></path>"), ij = /* @__PURE__ */ vl("<pattern width=\"8\" height=\"8\" patternUnits=\"userSpaceOnUse\"><rect width=\"8\" height=\"8\" fill=\"var(--input-gap-base)\" opacity=\".08\"></rect><path d=\"M-2 2L2-2M0 8L8 0M6 10L10 6\" stroke=\"var(--input-gap)\" stroke-width=\"1\" opacity=\".45\"></path></pattern><mask maskUnits=\"userSpaceOnUse\" style=\"mask-type:luminance\"><rect fill=\"white\"></rect><g><!><!></g></mask>", 1), aj = /* @__PURE__ */ vl("<linearGradient gradientUnits=\"userSpaceOnUse\"><stop offset=\"0%\"></stop><stop offset=\"100%\"></stop></linearGradient>"), oj = /* @__PURE__ */ vl("<line class=\"weight-gridline svelte-13ao2q1\"></line>"), sj = /* @__PURE__ */ vl("<line class=\"column-guide svelte-13ao2q1\"></line>"), cj = /* @__PURE__ */ vl("<g class=\"compaction-marker svelte-13ao2q1\"><title> </title><line class=\"svelte-13ao2q1\"></line><text class=\"svelte-13ao2q1\"> </text></g>"), lj = /* @__PURE__ */ vl("<path class=\"compaction-merge svelte-13ao2q1\" aria-hidden=\"true\"></path>"), uj = /* @__PURE__ */ vl("<title> </title>"), dj = /* @__PURE__ */ vl("<g><path vector-effect=\"non-scaling-stroke\"></path><path class=\"ribbon-hit svelte-13ao2q1\" vector-effect=\"non-scaling-stroke\" pointer-events=\"fill\" role=\"button\"><!></path></g>"), fj = /* @__PURE__ */ vl("<path class=\"unreconciled-input\"></path>"), pj = /* @__PURE__ */ vl("<!><path class=\"reported-input-line svelte-13ao2q1\"></path>", 1), mj = /* @__PURE__ */ vl("<g class=\"reported-input-overlay svelte-13ao2q1\" aria-hidden=\"true\" data-testid=\"reported-input-overlay\"></g>"), hj = /* @__PURE__ */ vl("<rect class=\"turn-shading svelte-13ao2q1\"></rect>"), gj = /* @__PURE__ */ vl("<line class=\"turn-boundary svelte-13ao2q1\"></line>"), _j = /* @__PURE__ */ vl("<path class=\"warming-mark svelte-13ao2q1\" aria-hidden=\"true\" d=\"M0 -5 4 0 0 5 -4 0Z\"></path>"), vj = /* @__PURE__ */ vl("<g role=\"button\"><!><rect width=\"44\" height=\"38\" class=\"svelte-13ao2q1\"></rect><text text-anchor=\"middle\" class=\"svelte-13ao2q1\"> </text></g>"), yj = /* @__PURE__ */ vl("<!><!>", 1), bj = /* @__PURE__ */ vl("<rect class=\"turn-boundary-hit svelte-13ao2q1\" height=\"10\"><title> </title></rect>"), xj = /* @__PURE__ */ vl("<path class=\"lineage-connector visible svelte-13ao2q1\" vector-effect=\"non-scaling-stroke\"></path>"), Sj = /* @__PURE__ */ vl("<path></path><!>", 1), Cj = /* @__PURE__ */ vl("<path class=\"emphasis-edge svelte-13ao2q1\" stroke-width=\"3.5\" vector-effect=\"non-scaling-stroke\"></path><path class=\"ribbon-emphasis hovered svelte-13ao2q1\" vector-effect=\"non-scaling-stroke\"></path>", 1), wj = /* @__PURE__ */ vl("<path class=\"emphasis-edge svelte-13ao2q1\" stroke-width=\"4.5\" vector-effect=\"non-scaling-stroke\"></path><path class=\"ribbon-emphasis selected svelte-13ao2q1\" vector-effect=\"non-scaling-stroke\"></path>", 1), Tj = /* @__PURE__ */ vl("<line class=\"version-mark svelte-13ao2q1\" vector-effect=\"non-scaling-stroke\"></line>"), Ej = /* @__PURE__ */ vl("<rect class=\"zoom-selection svelte-13ao2q1\"></rect>"), eM = /* @__PURE__ */ vl("<line class=\"turn-edge svelte-13ao2q1\"></line>"), tM = /* @__PURE__ */ vl("<line class=\"crosshair svelte-13ao2q1\"></line>"), nM = /* @__PURE__ */ vl("<line class=\"pin-line svelte-13ao2q1\"></line>"), rM = /* @__PURE__ */ W("<div role=\"status\"><strong class=\"svelte-13ao2q1\"> </strong> <span> </span> <span> </span></div>"), iM = /* @__PURE__ */ W("<span class=\"svelte-13ao2q1\"><i class=\"svelte-13ao2q1\"></i> </span>"), aM = /* @__PURE__ */ W("<div class=\"group-type-legend svelte-13ao2q1\" role=\"group\" aria-label=\"Item type legend\"><strong class=\"svelte-13ao2q1\">Item types</strong> <!></div>"), oM = /* @__PURE__ */ W("<span class=\"svelte-13ao2q1\"><svg width=\"8\" height=\"10\" aria-hidden=\"true\" class=\"svelte-13ao2q1\"><path class=\"warming-mark svelte-13ao2q1\" d=\"M4 0 8 5 4 10 0 5Z\"></path></svg>Cache warming</span>"), sM = /* @__PURE__ */ W("<span class=\"svelte-13ao2q1\"><i class=\"input-gap-key svelte-13ao2q1\"></i>Unreconciled input<!></span>"), cM = /* @__PURE__ */ W("<span class=\"input-comparison-readout svelte-13ao2q1\"> <!> tokens</span>"), lM = /* @__PURE__ */ W("<span class=\"input-comparison-readout svelte-13ao2q1\"> </span>"), uM = /* @__PURE__ */ W("<span class=\"input-comparison-readout svelte-13ao2q1\">Hover or pin a call to compare its estimated and reported input.</span>"), dM = /* @__PURE__ */ W("<span class=\"svelte-13ao2q1\"><i class=\"input-reference-key svelte-13ao2q1\"></i>Reported input</span> <!> <!>", 1), fM = /* @__PURE__ */ W("<div class=\"input-reference-legend svelte-13ao2q1\" role=\"group\" aria-label=\"Input reference legend\"><!> <!></div>"), pM = /* @__PURE__ */ W("<div class=\"economics-readout svelte-13ao2q1\" aria-label=\"Cache &amp; cost call readout\"> </div>"), mM = /* @__PURE__ */ W("<div class=\"vertical-scale-controls svelte-13ao2q1\"><div class=\"toggle-group svelte-13ao2q1\" role=\"group\" aria-label=\"Vertical scale\"><span class=\"toggle-label\">Vertical scale</span> <button type=\"button\">Session scale</button> <button type=\"button\">Visible calls</button></div> <div class=\"toggle-group svelte-13ao2q1\" role=\"group\" aria-label=\"River display\"><span class=\"toggle-label\">Display</span> <button type=\"button\">Items</button> <button type=\"button\">Item types</button></div></div> <div class=\"chart-frame svelte-13ao2q1\"><div class=\"chart-plot svelte-13ao2q1\"><!> <div class=\"vertical-axis-overlay svelte-13ao2q1\" role=\"img\"></div> <div class=\"river-scroll svelte-13ao2q1\" data-testid=\"river-host\" role=\"application\" tabindex=\"0\" aria-label=\"Context River\" aria-describedby=\"context-river-description\"><span id=\"context-river-description\" class=\"sr-only\"> </span> <div class=\"river-canvas svelte-13ao2q1\"><svg class=\"river-plot svelte-13ao2q1\"><defs><!><!><pattern id=\"unknown-geometry\" width=\"8\" height=\"8\" patternUnits=\"userSpaceOnUse\"><rect width=\"8\" height=\"8\" fill=\"var(--unknown-fill)\"></rect><path d=\"M0 0V8\" stroke=\"var(--unknown-mark)\" stroke-width=\"2\" opacity=\".65\"></path></pattern></defs><rect class=\"plot-background svelte-13ao2q1\"></rect><!><!><!><g data-testid=\"river-ribbon-geometry\"><!><!></g><!></svg> <svg class=\"river-overlay svelte-13ao2q1\"><!><!><!><!><g aria-hidden=\"true\"><!><!><!><!></g><!><!><!><!></svg></div> <!> <!> <!> <!> <!></div></div> <!> <!> <!></div>", 1), hM = {
	hash: "svelte-13ao2q1",
	code: ".vertical-scale-controls.svelte-13ao2q1 {display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:6px 0 10px;color:var(--secondary);font-size:var(--text-md);}.vertical-scale-controls.svelte-13ao2q1 > .toggle-group:where(.svelte-13ao2q1) {white-space:nowrap;}.chart-frame.svelte-13ao2q1 {position:relative;max-width:100%;container:river-chart / inline-size;}.group-type-legend.svelte-13ao2q1 {position:sticky;left:0;display:flex;flex-wrap:wrap;align-items:center;gap:5px 12px;width:100%;margin:6px 0 0;padding-left:var(--plot-left);color:var(--text);font-size:var(--text-sm);}.group-type-legend.svelte-13ao2q1 strong:where(.svelte-13ao2q1) {color:var(--text-strong);}.group-type-legend.svelte-13ao2q1 span:where(.svelte-13ao2q1) {display:inline-flex;align-items:center;gap:4px;}.group-type-legend.svelte-13ao2q1 i:where(.svelte-13ao2q1) {width:10px;height:10px;border-radius:var(--radius-small);border:1px solid var(--swatch-border);}.group-hover-card.svelte-13ao2q1 {position:absolute;z-index:4;display:grid;gap:2px;width:max-content;max-width:240px;padding:6px 9px;border:1px solid var(--separator);border-left:3px solid var(--group-color);border-radius:var(--control-radius);background:var(--plot);color:var(--text);font-size:var(--text-sm);box-shadow:0 6px 18px var(--shadow);pointer-events:none;transform:translate(14px, 14px);}.group-hover-card.flip.svelte-13ao2q1 {transform:translate(calc(-100% - 14px), 14px);}.group-hover-card.svelte-13ao2q1 strong:where(.svelte-13ao2q1) {color:var(--text-strong);}.chart-plot.svelte-13ao2q1 {position:relative;min-width:0;max-width:100%;}.economics-readout.svelte-13ao2q1 {min-height:28px;padding:0.45rem 0 0 var(--plot-left);color:var(--secondary);font-size:var(--text-sm);font-variant-numeric:tabular-nums;overflow-wrap:anywhere;}.vertical-axis-overlay.svelte-13ao2q1 {position:absolute;z-index:2;left:0;width:var(--plot-left);border-right:1px solid var(--control-border);background:var(--plot);pointer-events:none;}.vertical-axis-margin-cover.svelte-13ao2q1 {position:absolute;z-index:2;top:0;left:0;width:var(--plot-left);border-radius:var(--radius) 0 0 var(--radius);background:var(--plot);pointer-events:none;}.vertical-axis-tick.svelte-13ao2q1 {position:absolute;right:5px;color:var(--text);font-size:10px;line-height:1;white-space:nowrap;transform:translateY(-50%);}.vertical-axis-tick.top.svelte-13ao2q1 {transform:none;}.vertical-axis-tick.bottom.svelte-13ao2q1 {transform:translateY(-100%);}.river-scroll.svelte-13ao2q1 {overflow-x:auto;max-width:100%;overscroll-behavior-x:contain;scrollbar-color:var(--control-border) var(--plot);scrollbar-width:thin;outline:none;user-select:none;-webkit-user-select:none;}.river-scroll.svelte-13ao2q1:focus-visible {outline:2px solid var(--accent);outline-offset:2px;}.river-scroll.svelte-13ao2q1::-webkit-scrollbar {height:9px;}.river-scroll.svelte-13ao2q1::-webkit-scrollbar-track {background:var(--plot);border-radius:var(--control-radius);}.river-scroll.svelte-13ao2q1::-webkit-scrollbar-thumb {background:var(--control-border);border:2px solid var(--plot);border-radius:var(--control-radius);}svg.svelte-13ao2q1 {display:block;background:var(--plot);border-radius:var(--radius);touch-action:pan-y;}.plot-background.svelte-13ao2q1 {fill:var(--plot);}.weight-gridline.svelte-13ao2q1 {stroke:var(--separator);stroke-width:0.75;opacity:0.72;pointer-events:none;}.column-guide.svelte-13ao2q1 {stroke:var(--chart-guide);stroke-width:1;pointer-events:none;}.river-overlay.svelte-13ao2q1 .call-target:where(.svelte-13ao2q1) {pointer-events:all;}.turn-shading.svelte-13ao2q1 {fill:var(--selected-surface);}.turn-boundary.svelte-13ao2q1 {stroke:var(--secondary);stroke-width:1;opacity:0.75;}.turn-boundary-hit.svelte-13ao2q1 {fill:transparent;pointer-events:all;}.call-target.svelte-13ao2q1 {cursor:pointer;color:var(--secondary);}.input-reference-legend.svelte-13ao2q1 svg:where(.svelte-13ao2q1) {background:none;border-radius:0;}.warming-mark.svelte-13ao2q1 {fill:var(--text-strong);pointer-events:none;}.call-target.svelte-13ao2q1 rect:where(.svelte-13ao2q1) {fill:transparent;}.call-target.svelte-13ao2q1 text:where(.svelte-13ao2q1) {fill:currentColor;font-size:var(--text-sm);}.call-target.svelte-13ao2q1:hover,\n  .call-target.svelte-13ao2q1:focus-visible,\n  .call-target.pinned.svelte-13ao2q1 {color:var(--text-strong);outline:none;}.call-target.svelte-13ao2q1:focus-visible rect:where(.svelte-13ao2q1) {stroke:var(--selection);stroke-width:2;}.call-target.condensed.svelte-13ao2q1 {pointer-events:none;}.call-target.condensed.svelte-13ao2q1:focus-visible {pointer-events:all;}.compaction-marker.svelte-13ao2q1 {pointer-events:none;}.compaction-marker.svelte-13ao2q1 line:where(.svelte-13ao2q1) {stroke:var(--compaction);stroke-width:1.5;stroke-dasharray:6 5;}.compaction-marker.svelte-13ao2q1 text:where(.svelte-13ao2q1) {fill:var(--compaction-text);font-size:10px;font-weight:700;letter-spacing:0.08em;}.reported-input-overlay.svelte-13ao2q1 {pointer-events:none;}.reported-input-line.svelte-13ao2q1 {fill:none;stroke:var(--secondary);stroke-width:1.5;stroke-dasharray:5 4;pointer-events:none;}.input-reference-legend.svelte-13ao2q1 {position:sticky;left:0;width:100%;display:flex;flex-wrap:wrap;align-items:center;gap:0.35rem 1rem;padding:0.45rem 0 0.45rem var(--plot-left);color:var(--secondary);font-size:var(--text-sm);}.input-reference-legend.svelte-13ao2q1 span:where(.svelte-13ao2q1) {display:inline-flex;align-items:center;gap:0.4rem;}.input-reference-legend.svelte-13ao2q1 i:where(.svelte-13ao2q1) {display:inline-block;width:18px;height:10px;flex-shrink:0;}.input-reference-key.svelte-13ao2q1 {border-top:2px dashed var(--secondary);margin-top:8px;}.input-gap-key.svelte-13ao2q1 {background:repeating-linear-gradient(\n      135deg,\n      transparent 0 4px,\n      color-mix(in srgb, var(--input-gap) 46%, transparent) 4px 5px\n    );border:1px solid color-mix(in srgb, var(--input-gap-base) 34%, transparent);}.input-comparison-readout.svelte-13ao2q1 {flex-basis:100%;}\n\n  /* Hover and selection never restyle ribbons: that would re-rasterise every\n     ribbon. Emphasis is drawn in .river-overlay instead. */.river-canvas.svelte-13ao2q1 {position:relative;}\n  /* Composite the overlay, not the ribbon SVG: promoting the ribbon SVG changes\n     how Chrome hit-tests sub-pixel ribbons. */.river-overlay.svelte-13ao2q1 {position:absolute;top:0;left:0;background:none;pointer-events:none;will-change:transform;}.ribbon.svelte-13ao2q1 {pointer-events:none;fill-opacity:0.88;stroke-opacity:0.88;}.ribbon-group.unknown.svelte-13ao2q1 .ribbon:where(.svelte-13ao2q1) {fill-opacity:0.92;}.emphasis-edge.svelte-13ao2q1 {fill:none;stroke:var(--plot);}.ribbon-emphasis.svelte-13ao2q1 {fill-opacity:1;}.ribbon-emphasis.hovered.svelte-13ao2q1 {stroke:var(--selection-soft);stroke-width:1.5;}.ribbon-emphasis.selected.svelte-13ao2q1 {stroke:var(--selection);stroke-width:2.5;}.ribbon.subpixel.svelte-13ao2q1 {paint-order:stroke;}.ribbon-hit.svelte-13ao2q1 {fill:transparent;stroke:transparent;stroke-width:0;cursor:pointer;pointer-events:fill;\n    /* The browser draws its focus ring around the path before the horizontal zoom\n       scales it, which stretches the ring's rounded ends far past the ribbon. The\n       :focus-visible stroke below marks keyboard focus instead. */outline:none;}.ribbon-hit.svelte-13ao2q1:focus-visible {stroke:var(--selection-focus);stroke-width:3;outline:none;}.compaction-merge.svelte-13ao2q1 {opacity:0.4;pointer-events:none;}\n  /* This overlays a 0.4 base merge, giving about 0.5 combined opacity for the summary and 0.8 for a source. */.compaction-merge-emphasis.svelte-13ao2q1 {opacity:0.15;}.compaction-merge-emphasis.emphasized.svelte-13ao2q1 {opacity:0.65;}.version-mark.svelte-13ao2q1 {stroke:var(--selection);stroke-width:1.5;opacity:0.8;}.lineage-connector.svelte-13ao2q1 {fill:none;stroke:var(--selection);stroke-width:1.5;stroke-dasharray:4 4;opacity:0.88;}.turn-edge.svelte-13ao2q1 {stroke:var(--secondary);stroke-width:1;opacity:0.45;pointer-events:none;}.crosshair.svelte-13ao2q1 {stroke:var(--secondary);stroke-width:1;stroke-dasharray:4 4;pointer-events:none;}.pin-line.svelte-13ao2q1 {stroke:var(--selection);stroke-width:2;pointer-events:none;}.zoom-selection.svelte-13ao2q1 {fill:color-mix(in srgb, var(--accent) 20%, transparent);stroke:var(--accent);stroke-width:1.5;stroke-dasharray:4 3;pointer-events:none;}"
};
function gM(e, t) {
	ft(t, !0), ed(e, hM);
	let n = () => _f(o, "$threadLabels", i), r = () => _f(bm, "$activePalette", i), [i, a] = vf(), { labels: o } = Cf(), s = (...e) => Tf(ig(...e), n()), c = `compaction-merge-${EA++}`, l = 0, u = X(t, "pinnedCallIndex", 3, null), d = X(t, "hoveredCallIndex", 3, null), f = X(t, "selectedItemId", 3, null), p = X(t, "hoveredItemId", 3, null), m = X(t, "navigationCommand", 3, null), h = X(t, "isVisible", 3, !0), g = X(t, "onViewportChange", 3, () => {}), _ = X(t, "onNavigationSettled", 3, () => {}), v = X(t, "onSelectionVisibility", 3, () => {}), y = X(t, "consumeUnhandledEscape", 3, !0), b = X(t, "preferences", 23, ap), x = X(t, "onPreferencesChange", 3, () => {}), S = null, C = /* @__PURE__ */ F(void 0), w = /* @__PURE__ */ F(void 0);
	function ee(e) {
		b(e), x()(e);
	}
	function te(e) {
		(function(e) {
			I(se, e, !0), e === "visible" && D && (I(ie, D.scrollLeft, !0), I(oe, di(), !0));
		})(e.river.verticalScale), H(ce) !== e.river.display && ba(!1), I(ce, e.river.display, !0);
		let t = e.economics.expanded ? e.economics.lastMode : "off";
		if (t === "off" && H(ue) !== "off") {
			let e = tp(D).activeElement, t = e instanceof Node && (H(w)?.contains(e) || D?.querySelector(".economics-track-svg")?.contains(e) || H(ve)?.contains(e));
			Ta(!1), he.cancel(), I(de, ""), I(fe, null), I(_e, ""), t && H(C)?.focus();
		}
		I(le, e.economics.cacheView, !0), I(ue, t, !0);
	}
	function T(e) {
		ee({
			...b(),
			river: {
				...b().river,
				display: e
			}
		});
	}
	function E(e) {
		ee({
			...b(),
			river: {
				...b().river,
				verticalScale: e
			}
		});
	}
	let D, ne, O, k = /* @__PURE__ */ F(960), re = /* @__PURE__ */ F(!1), ie = /* @__PURE__ */ F(0), ae = /* @__PURE__ */ F(0), oe = /* @__PURE__ */ F(0), se = /* @__PURE__ */ F("session"), ce = /* @__PURE__ */ F("items"), le = /* @__PURE__ */ F("tokens"), ue = /* @__PURE__ */ F("off"), de = /* @__PURE__ */ F(""), fe = /* @__PURE__ */ F(null), pe = /* @__PURE__ */ F(null), A = null, me = vS(), he = vS(), ge = /* @__PURE__ */ F(null), j, _e = /* @__PURE__ */ F(""), ve = /* @__PURE__ */ F(null), be = /* @__PURE__ */ F(null), xe = /* @__PURE__ */ F(null), Se = /* @__PURE__ */ F(null), Ce = /* @__PURE__ */ F(null), we = "", Te = 960, Ee = null, et = "", tt = "", nt = [], rt = /* @__PURE__ */ F(null), it = null, at = /* @__PURE__ */ F(null), ot = vA(), st = null, ct = !1, lt = !0, N = {
		top: 36,
		right: 24,
		bottom: 54,
		left: 42
	}, ut = 1.5, dt = {
		maxWeight: 0,
		visibleCallCount: 0,
		usesInterpolatedEdge: !1
	};
	function mt() {
		it = null, h() ? D && D.clientWidth > 0 && (I(k, D.clientWidth, !0), I(re, !0), fi()) : (me.cancel(), he.cancel(), ma(), t.onHoverCall(null), t.onHoverItem(null), H(fe) && Ta(!1));
	}
	let ht = /* @__PURE__ */ F(null), gt = /* @__PURE__ */ P(() => d4(t.indexed.analysis.economics.costBasis, t.indexed.analysis.session.source)), _t = /* @__PURE__ */ P(() => H(pe) ? H(pe).memberIds.slice(0, 12).map((e) => s(t.indexed.itemById.get(e), e)) : []), vt = /* @__PURE__ */ P(() => JSON.stringify(t.indexed.analysis.modelCalls.map((e) => [e.index, e.sourceRecordId]))), yt = /* @__PURE__ */ P(() => t.indexed.analysis.modelCalls.length), bt = /* @__PURE__ */ P(() => Math.max(1, H(k) - N.left - N.right)), xt = /* @__PURE__ */ P(() => H(yt) > 1 ? H(bt) / (H(yt) - 1) : 0), St = /* @__PURE__ */ P(() => Math.max(H(xe) ?? H(xt), H(xt))), Ct = /* @__PURE__ */ P(() => H(yt) > 1 && H(xe) !== null ? Math.max(H(k), N.left + N.right + (H(yt) - 1) * H(xe)) : Math.max(1, H(k))), wt = /* @__PURE__ */ P(() => lA(t.indexed, 960, N)), Tt = /* @__PURE__ */ P(() => l2(t.indexed, H(wt))), Et = /* @__PURE__ */ P(() => function(e, t) {
		return e.map((e) => ({
			...e,
			totalDisplayWeight: Math.max(e.totalDisplayWeight, t.get(e.callIndex)?.reported ?? 0)
		}));
	}(H(wt), H(Tt))), en = /* @__PURE__ */ P(() => Math.max(0, ...H(Et).map((e) => e.totalDisplayWeight))), tn = /* @__PURE__ */ P(() => fA(H(Et), 960, H(Ct), N)), nn = /* @__PURE__ */ P(() => Math.max(N.left, H(ie) - H(oe))), rn = /* @__PURE__ */ P(() => Math.min(H(Ct) - N.right, H(ie) - H(oe) + H(k))), an = /* @__PURE__ */ P(() => H(ae) - H(oe) > 0), on = /* @__PURE__ */ P(() => Math.max(N.left, H(ae) - H(oe))), sn = /* @__PURE__ */ P(() => Math.min(H(Ct) - N.right, H(ae) - H(oe) + H(k))), cn = /* @__PURE__ */ P(() => dA(t.indexed, {
		width: 960,
		height: 500,
		margin: N,
		minimumVisibleThickness: 1,
		verticalDomainMax: H(Tt).size > 0 ? H(en) : void 0,
		groupByKind: H(ce) === "itemTypes"
	}, H(wt))), ln = /* @__PURE__ */ P(() => pA(H(cn), 960, H(Ct), N)), un = /* @__PURE__ */ P(() => H(ln).layout), dn = /* @__PURE__ */ P(() => f() === null || !H(re) || !h() ? null : {
		itemId: f(),
		visible: co(f(), H(ce), H(un).ribbons, {
			left: (H(on) - H(ln).offset) / (H(ln).scale || 1),
			right: (H(sn) - H(ln).offset) / (H(ln).scale || 1)
		})
	}), fn = /* @__PURE__ */ P(() => JSON.stringify(H(dn))), pn = /* @__PURE__ */ P(() => H(se) === "visible" ? iC(H(tn), H(nn), H(rn)) : dt), mn = /* @__PURE__ */ P(() => Math.max(1, H(Tt).size > 0 ? H(en) : H(cn).maxTotalDisplayWeight)), hn = /* @__PURE__ */ P(() => H(se) === "visible" ? H(mn) / Math.max(1, H(pn).maxWeight) : 1), gn = /* @__PURE__ */ P(() => (500 - N.bottom) * (1 - H(hn))), _n = /* @__PURE__ */ P(() => H(hn) === 1 ? H(ln).transform : `${H(ln).transform} matrix(1 0 0 ${H(hn)} 0 ${H(gn)})`), vn = /* @__PURE__ */ P(() => g3(t.indexed.analysis)), yn = /* @__PURE__ */ P(() => H(se) === "visible" ? H(pn).maxWeight : H(en)), bn = /* @__PURE__ */ P(() => Math.max(1, H(yn))), xn = /* @__PURE__ */ P(() => function(e) {
		return new Set(e.analysis.compactions.flatMap((t) => {
			let { separateCall: n } = p0(e, t);
			return n === null ? [t.beforeModelCall] : [n, t.beforeModelCall];
		}));
	}(t.indexed)), Sn = /* @__PURE__ */ P(() => d2(H(un).columns, H(Tt), {
		width: H(Ct),
		height: 500,
		margin: N,
		minimumVisibleThickness: 1
	}, H(bn), H(xn))), Cn = /* @__PURE__ */ P(() => [...H(Tt).values()].some((e) => e.gap > 0)), wn = /* @__PURE__ */ P(() => H(Tt).get(u() ?? d() ?? -1)), Tn = /* @__PURE__ */ P(() => aC(H(yn))), En = /* @__PURE__ */ P(() => H(Tn).map((e, t) => ({
		value: e,
		position: t,
		y: N.top + H(un).innerHeight * (1 - e / H(bn)),
		percent: Math.max(0, Math.min(100, 100 * (1 - e / H(bn))))
	}))), er = /* @__PURE__ */ P(() => {
		var e;
		return t.indexed.analysis.displayWeightUnit === "unavailable" ? "structural placeholder stack weight (token geometry unavailable)" : (e = t.indexed.analysis.displayWeightUnit) === "calculatedTokens" ? "calculated tokens" : e === "estimatedTokens" ? "estimated tokens" : e === "unavailable" ? "token geometry unavailable" : e;
	}), tr = /* @__PURE__ */ P(() => H(se) === "session" ? `Session-wide scale in ${H(er)}. Ribbon heights remain comparable across the session.` : `${H(pn).visibleCallCount} visible call markers in ${H(er)}. Viewport edges are interpolated where needed; ribbon heights change as you pan or zoom.`), nr = /* @__PURE__ */ P(() => `Vertical axis. ${H(tr)} Tick values: ${H(Tn).map(lC).join(", ")}.`), rr = /* @__PURE__ */ P(() => (t.indexed.analysis.turns ?? []).flatMap((e) => {
		let t = H(un).columns.findIndex((t) => t.callIndex === e.firstCall), n = H(un).columns.findIndex((t) => t.callIndex === e.lastCall);
		if (t < 0 || n < 0) return [];
		let r = H(un).columns[t].x, i = H(un).columns[n].x, a = H(un).columns[n + 1]?.x;
		return [{
			turn: e,
			start: r,
			shadeEnd: a ?? Math.max(i, r + 12),
			nextBoundary: a
		}];
	})), ir = /* @__PURE__ */ P(() => u() === null ? null : H(rr).find(({ turn: e }) => u() >= e.firstCall && u() <= e.lastCall) ?? null), ar = /* @__PURE__ */ P(() => function(e, t, n, r) {
		let i = e.filter((e) => e >= t && e <= n).sort((e, t) => e - t);
		return i.every((e, t) => t === 0 || e - i[t - 1] >= r);
	}(H(rr).map((e) => e.start), H(on), H(sn), 3) ? H(rr) : H(ir) ? [H(ir)] : []), or = /* @__PURE__ */ P(() => H(ar).map((e, t) => {
		let n = H(ar)[t - 1], r = H(ar)[t + 1];
		return {
			region: e,
			left: n ? Math.max(e.start - 5, (n.start + e.start) / 2) : e.start - 5,
			right: r ? Math.min(e.start + 5, (e.start + r.start) / 2) : e.start + 5
		};
	})), sr = /* @__PURE__ */ P(() => new Map(H(un).columns.map((e) => [e.callIndex, e]))), cr = /* @__PURE__ */ P(() => new Map(H(un).ribbons.filter((e) => e.groupKind === void 0).map((e) => [e.itemId, e]))), lr = /* @__PURE__ */ P(() => p() === null ? null : H(cr).get(p()) ?? null), ur = /* @__PURE__ */ P(() => f() === null ? null : H(cr).get(f()) ?? null), dr = /* @__PURE__ */ P(() => f() ?? p()), fr = /* @__PURE__ */ P(() => new Map(H(un).ribbons.map((e) => [e.key, e]))), pr = /* @__PURE__ */ P(() => H(un).ribbons.reduce((e, t) => {
		let n = e.get(t.itemId);
		return n ? n.push(t) : e.set(t.itemId, [t]), e;
	}, /* @__PURE__ */ new Map())), mr = /* @__PURE__ */ P(() => H(ht) !== null && H(fr).has(H(ht)) ? H(ht) : H(ur)?.key ?? H(un).ribbons[0]?.key ?? null), hr = /* @__PURE__ */ P(() => ST(H(un).columns, 52, u())), gr = /* @__PURE__ */ P(() => [...H(hr)].map((e) => H(un).columns[e]?.callIndex)), _r = /* @__PURE__ */ P(() => u() !== null && H(gr).includes(u()) ? u() : H(gr)[0] ?? null), vr = /* @__PURE__ */ P(() => H(dr) === null ? [] : H(un).lineageConnectors.map((e, t) => ({
		connector: e,
		index: t
	})).filter(({ connector: e }) => e.fromItemId === H(dr) || e.toItemId === H(dr) || e.kind !== "kept" && e.summaryItemId === H(dr) || e.kind === "input" && (t.indexed.compactionBySourceId.get(H(dr)) ?? []).some((t) => t.id === e.compactionId))), yr = /* @__PURE__ */ P(() => H(un).columns.map((e) => ({
		callIndex: e.callIndex,
		x: e.x,
		sourceRecordId: t.indexed.callByIndex.get(e.callIndex)?.sourceRecordId ?? null
	}))), br = /* @__PURE__ */ P(() => H(yr).length < 2 ? 1e400 : H(yr).reduce((e, t, n) => n === 0 ? e : Math.min(e, t.x - H(yr)[n - 1].x), 1e400)), xr = /* @__PURE__ */ P(() => t.indexed.analysis.modelCalls.some((e) => e.stopReason === "cache-warm")), Sr = /* @__PURE__ */ P(() => Math.max(2, Math.min(8, H(br) * .85))), Cr = /* @__PURE__ */ P(() => H(br) < 52 ? Math.ceil(52 / Math.max(1, H(br))) : 1), wr = /* @__PURE__ */ P(() => ST(H(un).columns, 52, null)), Tr = /* @__PURE__ */ P(() => H(xt) > 0 ? Math.max(1, H(St) / H(xt)) : 1), Er = /* @__PURE__ */ P(() => H(xe) === null || H(Ct) <= H(k) + 1), ei = /* @__PURE__ */ P(() => H(xt) * Math.min(256, Math.max(1, H(yt) - 1))), ti = /* @__PURE__ */ P(() => H(yt) > 1 && H(St) < H(ei) - .5), ni = /* @__PURE__ */ P(() => H(yt) > 1 && !H(Er) && H(Tr) > 1.01), ri = /* @__PURE__ */ P(() => H(at) ? {
		x: Math.min(na(H(at).startClientX), na(H(at).currentClientX)),
		width: Math.abs(na(H(at).currentClientX) - na(H(at).startClientX))
	} : null);
	fa(() => {
		let e = b();
		e !== S && (S = e, _c(() => te(e)));
	}), fa(() => me.observeIdentity(t.indexed)), fa(() => he.observeIdentity(t.indexed)), fa(() => {
		if (H(fn) === tt) return;
		tt = H(fn);
		let e = H(dn);
		_c(() => v()(e));
	}), fa(() => {
		lt !== h() && (lt = h(), _c(mt));
	}), fa(() => {
		H(vt), H(k), H(xe), H(Se), _c(ii);
	}), ua(() => {
		m(), h(), H(Ct), H(un), H(vt), H(k), H(re), H(xe), H(rt), H(Ce), H(fe), H(ve), _c(ai);
	});
	function ii() {
		if (D) {
			if (H(Se) && H(xe) !== null && H(k) !== Te) I(Ce, H(Se), !0);
			else if (!H(rt) && H(xe) !== null && (H(vt) !== we || H(k) !== Te)) {
				let e = H(k) === Te ? yp(nt, D.scrollLeft, di()) : pS(nt, D.scrollLeft + Te / 2 - H(oe), H(k) / 2);
				e && I(rt, {
					kind: "anchor",
					anchor: e
				}, !0);
			}
		}
	}
	function ai() {
		if (!D) return;
		A && !A.isConnected && (A = null);
		let e = it !== null && it === H(rt) && H(vt) === we && H(k) === Te;
		if (it = null, _i(), m() && m().id !== Ee && ui() && (Ee = m().id, ta(m())), H(Ce)) {
			let e = H(Ce);
			if (I(Ce, null), H(Se) === e && H(xe) !== null) {
				let t = bi(e.startCallIndex, e.endCallIndex, ci() / 2);
				if (t) {
					let e = function(e, t, n) {
						return e === 0 ? t / (Math.min(15, n) - 1) : t / e;
					}(t.intervalCount, H(bt), H(yt));
					Si(Math.min(H(ei), e), t.anchor);
				} else I(Se, null);
			}
		}
		if (fi(), we = H(vt), Te = H(k), nt = H(yr), hi(e), H(fe) && H(ve)) {
			let e = wa();
			e !== H(_e) && I(_e, e, !0);
		}
	}
	let oi = null;
	function si() {
		oi === null && (oi = requestAnimationFrame(() => {
			oi = null;
			let e = D.scrollLeft !== H(ae);
			fi(), hi(e), Ca();
		}));
	}
	bf(() => {
		let e = mS(D, {
			onScroll: si,
			onDocumentScroll: Ca,
			onWheel: (e) => {
				!(e.metaKey || e.ctrlKey) || H(yt) < 2 || (e.preventDefault(), e.deltaY !== 0 && mi(() => Ci(e.clientX, function(e, t) {
					let n = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 16 : e.deltaMode === WheelEvent.DOM_DELTA_PAGE ? e.deltaY * Math.max(1, t) : e.deltaY;
					return Math.exp(-n * .0035);
				}(e, D.clientHeight))));
			},
			onPointerMove: la,
			onPointerUp: da,
			onPointerCancel: pa,
			onKeyUp: (e) => {
				e.code === "Space" && (ct = !1);
			},
			onBlur: () => {
				ct = !1, ma();
			},
			onResize: (e, t) => {
				if (H(k) !== e) {
					let t = ot.pointers.length > 0;
					ma(), t && (ot = {
						...ot,
						suppressClick: !0
					}), I(k, e, !0);
				}
				I(re, !0), fi(), t === "element" && (hi(), Ca());
			}
		});
		return () => {
			me.dispose(), he.dispose(), ma(), st !== null && window.clearTimeout(st), oi !== null && cancelAnimationFrame(oi), e();
		};
	});
	function ci() {
		return D?.clientWidth > 0 ? D.clientWidth : H(re) ? H(k) : 0;
	}
	function li() {
		return Math.max(D?.scrollWidth ?? 0, H(Ct));
	}
	function ui() {
		return !h() || !D || D.clientWidth <= 0 ? !1 : Math.abs(D.clientWidth - H(k)) > .5 ? (I(k, D.clientWidth, !0), I(re, !0), !1) : !0;
	}
	function di() {
		if (!D || !ne) return 0;
		let e = D.getBoundingClientRect(), t = ne.getBoundingClientRect();
		return !Number.isFinite(e.left) || !Number.isFinite(t.left) ? 0 : t.left - e.left + D.scrollLeft - D.clientLeft;
	}
	function fi() {
		if (!D) return;
		H(ae) !== D.scrollLeft && I(ae, D.scrollLeft, !0);
		let e = di();
		Math.abs(H(oe) - e) > .01 && I(oe, e, !0), H(se) === "visible" && H(ie) !== D.scrollLeft && I(ie, D.scrollLeft, !0);
	}
	function pi() {
		let e = ci(), t = H(re) || e > 0, n = H(oe), r = t ? vp(H(yr), D.scrollLeft, e, n) : {
			firstVisibleCallIndex: null,
			lastVisibleCallIndex: null
		};
		return {
			ready: t,
			isFitAll: H(Er),
			zoomFactor: H(Tr),
			canZoomIn: H(ti),
			canZoomOut: H(ni),
			totalCallCount: H(yt),
			centerCallIndex: t ? yT(D.scrollLeft + e / 2 - n, H(un).columns) : null,
			...r
		};
	}
	function mi(e) {
		if (!t.onNavigateAway) return e();
		let n = D.scrollLeft, r = H(rt);
		e(), H(rt) === r ? n !== D.scrollLeft && hi(!0) : it = H(rt);
	}
	function hi(e = !1) {
		if (!D) return;
		let n = pi();
		e && t.onNavigateAway && h() && D.clientWidth > 0 && Math.abs(D.clientWidth - H(k)) <= .5 && !H(rt) && !H(Ce) && H(yt) > 0 && n.lastVisibleCallIndex !== t.indexed.analysis.modelCalls[H(yt) - 1].index && t.onNavigateAway();
		let r = JSON.stringify(n);
		r !== et && (et = r, g()(n)), n.ready && Ee !== null && !H(rt) && !H(Ce) && Ee !== l && (l = Ee, _()(Ee));
	}
	function gi(e, t = !1) {
		let n = D.scrollLeft;
		D.scrollLeft = _p(e, li(), ci()), fi(), hi(t && n !== D.scrollLeft);
	}
	function _i() {
		if (!H(rt)) return;
		let e = H(rt);
		if (I(rt, null), e === "fit") {
			D.scrollLeft = 0, fi();
			return;
		}
		let t = bp(e.anchor, H(yr), ci(), li(), di());
		D.scrollLeft = t ?? _p(D.scrollLeft, li(), ci()), fi();
	}
	function vi(e) {
		return xm(t.indexed.callByIndex.get(e ?? -1));
	}
	function yi(e, t) {
		return dS(H(yr), e, t);
	}
	function bi(e, t, n) {
		return fS(H(yr), e, t, n);
	}
	function xi(e) {
		let t = Math.min(H(Ct) - N.right, Math.max(N.left, na(e))), n = D.getBoundingClientRect();
		return pS(H(yr), t, e - n.left - D.clientLeft);
	}
	function Si(e, t = null) {
		let n = H(xe), r = function(e, t, n, r, i) {
			let a = t === null || n <= 0 || t <= n * 1.005 ? null : Math.min(r, Math.max(n, t));
			return {
				spacing: a,
				adjustment: a === null ? "fit" : i && e !== a ? {
					kind: "anchor",
					anchor: i
				} : null,
				immediateAnchor: a !== null && e === a ? i : null
			};
		}(H(xe), e, H(xt), H(ei), t);
		if (I(xe, r.spacing, !0), r.adjustment && (I(rt, r.adjustment, !0), H(xe) === n && _i()), r.immediateAnchor) {
			let e = bp(r.immediateAnchor, H(yr), ci(), li(), di());
			e !== null && gi(e);
		}
	}
	function Ci(e, t) {
		if (H(yt) < 2 || !Number.isFinite(t) || t <= 0) return;
		I(Se, null);
		let n = xi(e);
		Si(Math.min(H(ei), Math.max(H(xt), H(St) * t)), n);
	}
	function wi(e, t = !1) {
		if (t || I(Se, null), H(yt) < 2) return;
		let n = H(St);
		if (H(xe) === null) {
			let e = Math.min(15, H(yt));
			e > 1 && (n = H(bt) / (e - 1));
		}
		let r = yi(e, ci() / 2);
		Si(n, r);
	}
	function Ti(e, t) {
		let n = ra(e, !0), r = ra(t, !0);
		n !== null && r !== null && Ei(n, r);
	}
	function Ei(e, t) {
		let n = bi(e, t, ci() / 2);
		n && (I(Se, {
			startCallIndex: e,
			endCallIndex: t
		}, !0), n.intervalCount === 0 ? wi(e, !0) : Si(Math.min(H(ei), H(bt) / n.intervalCount), n.anchor));
	}
	function ea(e, n) {
		let r = t.indexed.itemById.get(e);
		if (!r || r.presence.length === 0) return;
		T("items"), I(ce, "items");
		let i = H(sn) > H(on) ? (H(on) + H(sn)) / 2 : NaN, a = n === null ? NaN : H(sr).get(n)?.x ?? NaN, o = gA(r.presence, H(un).columns, Number.isFinite(i) ? i : a, u());
		if (o === null) return;
		let s = yi(o, ci() / 2);
		if (!s) return;
		let c = bp(s, H(yr), ci(), li(), di());
		c !== null && gi(c);
	}
	function ta(e) {
		if (e.kind === "reveal-item") ea(e.itemId, e.referenceCallIndex);
		else if (e.kind === "fit") I(Se, null), Si(null);
		else if (e.kind === "zoom-in" || e.kind === "zoom-out") mi(() => function(e) {
			Ci(D.getBoundingClientRect().left + ci() / 2, e === "in" ? ut : 1 / ut);
		}(e.kind === "zoom-in" ? "in" : "out"));
		else if (e.kind === "latest") I(Se, null), gi(function(e, t) {
			return _p(e, e, t);
		}(li(), ci()));
		else if (e.kind === "ensure-call") {
			let t = H(yr).find((t) => t.callIndex === e.callIndex);
			if (!t) return;
			let n = function(e, t, n, r) {
				let i = n * .15, a = e - t;
				return _p(a < i ? e - i : a > n - i ? e - n + i : t, r, n);
			}(t.x + di(), D.scrollLeft, ci(), li());
			Math.abs(n - D.scrollLeft) > .5 && I(Se, null), gi(n);
		} else if (e.kind === "range") Ei(e.startCallIndex, e.endCallIndex);
		else if (e.kind === "recent") {
			let n = t.indexed.analysis.modelCalls, r = Math.max(2, Math.floor(H(bt) / e.minCallSpacing) + 1);
			if (n.length <= r) {
				I(Se, null), Si(null);
				return;
			}
			Ei(n[n.length - r].index, n[n.length - 1].index);
		}
	}
	function na(e) {
		let t = ne.getBoundingClientRect();
		return function(e, t, n, r) {
			return n <= 0 ? 0 : (e - t) / n * r;
		}(e, t.left, t.width, H(Ct));
	}
	function ra(e, t = !1) {
		let n = na(e);
		if (t) n = Math.min(H(Ct) - N.right, Math.max(N.left, n));
		else if (n < N.left || n > H(Ct) - N.right) return null;
		return yT(n, H(un).columns);
	}
	function ia(e) {
		return ra(e.clientX);
	}
	function aa(e) {
		var t = ot;
		let n = t.suppressClick ? {
			state: {
				...t,
				suppressClick: !1
			},
			suppressed: !0
		} : {
			state: t,
			suppressed: !1
		};
		return ot = n.state, n.suppressed ? (st !== null && window.clearTimeout(st), st = null, e.preventDefault(), e.stopPropagation(), !0) : !1;
	}
	function oa() {
		st !== null && window.clearTimeout(st), st = window.setTimeout(() => {
			var e;
			ot = (e = ot).suppressClick ? {
				...e,
				suppressClick: !1
			} : e, st = null;
		}, 0);
	}
	function sa(e) {
		for (let t of e) switch (t.kind) {
			case "capture":
				t.pointerIds.forEach((e) => gS(D, e));
				break;
			case "release":
				t.pointerIds.forEach((e) => _S(D, e));
				break;
			case "clear-selection":
				I(at, null);
				break;
			case "clear-requested-range":
				I(Se, null);
				break;
			case "selection":
				I(at, {
					startClientX: t.startX,
					currentClientX: t.currentX
				});
				break;
			case "scroll":
				gi(t.scrollLeft, !0);
				break;
			case "zoom-range":
				mi(() => Ti(t.startX, t.endX));
				break;
			case "pinch-zoom": {
				let e = D.getBoundingClientRect(), n = {
					...t.anchor,
					offsetFromViewportLeft: t.centerX - e.left - D.clientLeft
				}, r = t.distance / t.startDistance, i = t.startSpacing * _A(r);
				mi(() => Si(i, n));
				break;
			}
			case "suppress-click": oa();
		}
	}
	function ca(e) {
		return e.target instanceof Node && O !== void 0 && O.contains(e.target);
	}
	function la(e) {
		if (!ot.pointers.some((t) => t.pointerId === e.pointerId)) return;
		let t = SA(ot, hS(e), { dragThreshold: 7 });
		ot = t.state, sa(t.effects);
	}
	function da(e) {
		let t = bA(yA(ot.pointers, e.pointerId)), n = t ? xi(t.x) : null, r = CA(ot, e.pointerId, {
			clientX: e.clientX,
			callSpacing: H(St),
			pinchAnchor: n
		});
		ot = r.state, sa(r.effects);
	}
	function pa(e) {
		let t = function(e, t) {
			return e.pointers.some((e) => e.pointerId === t) ? {
				state: vA(),
				effects: [{ kind: "clear-selection" }, {
					kind: "release",
					pointerIds: e.pointers.map((e) => e.pointerId)
				}]
			} : {
				state: e,
				effects: []
			};
		}(ot, e.pointerId);
		ot = t.state, sa(t.effects);
	}
	function ma() {
		var e = ot;
		let t = e.pointers.length === 0 && e.gesture === null ? {
			state: vA(),
			effects: []
		} : {
			state: vA(),
			effects: [{ kind: "clear-selection" }, {
				kind: "release",
				pointerIds: e.pointers.map((e) => e.pointerId)
			}]
		};
		ot = t.state, sa(t.effects), st !== null && window.clearTimeout(st), st = null;
	}
	function ha(e) {
		ee({
			...b(),
			economics: {
				...b().economics,
				expanded: e !== "off",
				lastMode: e === "off" ? b().economics.lastMode : e
			}
		});
	}
	function ga(e) {
		I(de, e, !0);
	}
	function _a(e) {
		I(fe, e, !0), e === null && I(_e, "");
	}
	function va() {
		let e = H(fe)?.callIndices ?? [];
		if (e.length === 0) return;
		let t = Math.min(...e), n = Math.max(...e);
		t === n ? wi(t) : Ei(t, n);
	}
	function ya(e, t, n, r = null, i) {
		H(pe) === null && (A = r ?? (tp(D).activeElement instanceof HTMLElement ? tp(D).activeElement : null));
		let a = r?.getBoundingClientRect(), o = {
			kind: e,
			memberIds: t,
			callIndex: n,
			anchor: i ?? {
				x: a ? (Math.max(8, a.left) + Math.min(window.innerWidth - 8, a.right)) / 2 : 8,
				y: a ? (Math.max(8, a.top) + Math.min(window.innerHeight - 8, a.bottom)) / 2 : 8
			}
		};
		I(pe, o), me.focusAfterUpdate(() => tp(D).getElementById("group-breakdown-close"), () => H(pe) !== null && h(), { preventScroll: !0 });
	}
	function ba(e = !0) {
		let t = A;
		I(pe, null), A = null, me.cancel(), e && t?.isConnected && me.focusAfterUpdate(() => t, () => H(pe) === null && h(), { preventScroll: !0 });
	}
	function xa(e, t, n, r) {
		let i = ra(r.clientX, !0), a = j.getBoundingClientRect(), o = r.clientX - a.left;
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
	function Sa() {
		T("items"), ba(!1);
	}
	function Ca() {
		H(fe) && (I(_e, wa(), !0), D && !rT(D, H(fe)) && Ta(!1));
	}
	function wa() {
		return D ? iT(D, H(ve), H(fe)) : "";
	}
	function Ta(e = !0) {
		H(be)?.closeEventBreakdown(e);
	}
	function Ea(e) {
		let n = t.indexed.analysis.compactions.find((t) => t.beforeModelCall === e);
		n && (Ta(!1), t.onSelectItem(n.summaryItemId), t.indexed.callByIndex.has(e) && t.onPinCall(e));
	}
	function eo(e) {
		Ta(!1), t.onPinCall(e), he.focusAfterUpdate(() => tp(D).getElementById(`economics-call-${e}`), () => h() && t.indexed.callByIndex.has(e));
	}
	function to(e, n) {
		aa(e) || (e.stopPropagation(), t.onPinCall(n));
	}
	function no(e, n = null) {
		t.onSelectItem(e);
		let r = n ?? t.indexed.itemById.get(e)?.presence[0]?.startCall;
		r !== void 0 && t.indexed.callByIndex.has(r) && t.onPinCall(r);
	}
	function ro(e, n, r) {
		if (aa(e)) return;
		e.stopPropagation();
		let i = ra(e.clientX, !0);
		ya(n, i === null ? r : r.filter((e) => t.indexed.contextSetByCall.get(i)?.has(e)), i, e.currentTarget instanceof SVGElement ? e.currentTarget : null, {
			x: e.clientX,
			y: e.clientY
		});
	}
	function io(e, n, r) {
		if (e.key === "Enter" || e.key === " ") {
			e.preventDefault();
			let i = u();
			ya(n, i === null ? r : r.filter((e) => t.indexed.contextSetByCall.get(i)?.has(e)), i, e.currentTarget instanceof SVGElement ? e.currentTarget : null);
		} else e.key === "Escape" && ao(e);
	}
	function ao(e) {
		(t.onEscape() !== !1 || y()) && (e.preventDefault(), e.stopPropagation());
	}
	function oo(e, n) {
		if (![
			"ArrowUp",
			"ArrowDown",
			"Home",
			"End"
		].includes(e.key)) return !1;
		e.preventDefault();
		let r;
		if (n.groupKind !== void 0) r = H(un).ribbons;
		else {
			let e = u() !== null && u() >= n.startCall && u() <= n.endCall ? u() : n.startCall;
			r = (t.indexed.orderedItemIdsByCall.get(e) ?? []).flatMap((t) => H(pr).get(t)?.filter((t) => t.startCall <= e && e <= t.endCall) ?? []);
		}
		let i = r.findIndex((e) => e.key === n.key), a = e.key === "Home" ? r[0] : e.key === "End" ? r[r.length - 1] : r[i + (e.key === "ArrowUp" ? 1 : -1)];
		return a && (I(ht, a.key, !0), D?.querySelector(`[data-ribbon-key="${CSS.escape(a.key)}"]`)?.focus({ preventScroll: !0 })), !0;
	}
	function so(e) {
		return e.thinnest * H(hn) < 1;
	}
	function co(e, n, r, i) {
		if (n === "items") return mA(e, r, i);
		let a = t.indexed.itemById.get(e);
		return a ? r.some((t) => t.memberItemIds?.includes(e) && t.points.some((e) => hA(a.presence, e.callIndex) && e.x >= i.left && e.x <= i.right)) : !1;
	}
	var lo = { dismissEconomics: function() {
		return !h() || H(ue) === "off" ? !1 : H(fe) ? (Ta(), !0) : (ha("off"), H(C)?.focus({ preventScroll: !0 }), !0);
	} }, uo = mM(), fo = R(uo), po = L(fo), mo = B(L(po), 2), ho = B(mo, 2);
	M(po);
	var go = B(po, 2), _o = B(L(go), 2), vo = B(_o, 2);
	M(go), M(fo);
	var yo = B(fo, 2);
	let bo;
	var xo = L(yo), So = L(xo), Co = (e) => {
		var t = ej();
		ad(t, "", {}, { height: "500px" }), G(e, t);
	};
	q(So, (e) => {
		H(an) && e(Co);
	});
	var wo = B(So, 2);
	J(wo, 21, () => H(En), (e) => e.value, (e, t) => {
		var n = tj();
		let r, i;
		var a = z(n, !0);
		V((e) => {
			r = rd(n, 1, "vertical-axis-tick svelte-13ao2q1", null, r, {
				top: H(t).position === H(En).length - 1,
				bottom: H(t).position === 0
			}), i = ad(n, "", i, { top: `${H(t).percent}%` }), K(a, e);
		}, [() => lC(H(t).value)]), G(e, n);
	}), M(wo);
	var To = B(wo, 2), Eo = L(To), es = z(Eo), ts = B(Eo, 2);
	let ns;
	var rs = L(ts);
	Y(rs, "height", 500);
	var is = L(rs), as = L(is), os = (e) => {
		var t = ij(), n = R(t), r = B(n), i = L(r), a = B(i), o = L(a);
		J(o, 17, () => H(un).ribbons, (e) => e.key, (e, t) => {
			var n = nj();
			V((e, r) => {
				Y(n, "d", H(t).path), Y(n, "stroke", e), Y(n, "stroke-width", r);
			}, [() => so(H(t)) ? "black" : "none", () => so(H(t)) ? 1.25 : 0]), G(e, n);
		}), J(B(o), 17, () => H(un).lineageConnectors, (e) => e.key, (e, t) => {
			var n = rj();
			V(() => Y(n, "d", H(t).mergePath)), G(e, n);
		}), M(a), M(r), V(() => {
			Y(n, "id", `${c}-input-hatch`), Y(r, "id", `${c}-input-mask`), Y(r, "x", N.left), Y(r, "y", N.top), Y(r, "width", H(un).innerWidth), Y(r, "height", H(un).innerHeight), Y(i, "x", N.left), Y(i, "y", N.top), Y(i, "width", H(un).innerWidth), Y(i, "height", H(un).innerHeight), Y(a, "transform", H(_n));
		}), G(e, t);
	};
	q(as, (e) => {
		H(Cn) && e(os);
	});
	var ss = B(as);
	J(ss, 19, () => H(un).lineageConnectors, (e) => e.key, (e, n, i) => {
		var a = aj(), o = L(a), s = B(o);
		M(a), V((e, t) => {
			Y(a, "id", `${c}-${H(i)}`), Y(a, "x1", H(n).sourceX), Y(a, "y1", H(n).sourceY), Y(a, "x2", H(n).targetX), Y(a, "y2", H(n).sourceY), Y(o, "stop-color", e), Y(s, "stop-color", t);
		}, [() => lm(t.indexed, H(n).fromItemId, r()), () => lm(t.indexed, H(n).toItemId, r())]), G(e, a);
	});
	var cs = B(ss);
	M(is);
	var ls = B(is), us = B(ls);
	J(us, 17, () => H(En), (e) => e.value, (e, t) => {
		var n = oj();
		V(() => {
			Y(n, "x1", N.left), Y(n, "x2", H(Ct) - N.right), Y(n, "y1", H(t).y), Y(n, "y2", H(t).y);
		}), G(e, n);
	});
	var ds = B(us);
	J(ds, 19, () => H(un).columns, (e) => e.callIndex, (e, t, n) => {
		var r = bl(), i = R(r), a = (e) => {
			var n = sj();
			V(() => {
				Y(n, "x1", H(t).x), Y(n, "x2", H(t).x), Y(n, "y1", N.top), Y(n, "y2", 500 - N.bottom);
			}), G(e, n);
		}, o = /* @__PURE__ */ P(() => H(wr).has(H(n)));
		q(i, (e) => {
			H(o) && e(a);
		}), G(e, r);
	});
	var fs = B(ds);
	J(fs, 17, () => H(un).compactions, (e) => e.compactionId, (e, t) => {
		var n = cj(), r = L(n), i = z(r), a = B(r), o = B(a), s = z(o, !0);
		M(n), V(() => {
			Y(n, "aria-label", `Compaction before call ${H(t).beforeModelCall}`), K(i, `Compaction before call ${H(t).beforeModelCall ?? ""}`), Y(a, "x1", H(t).x), Y(a, "x2", H(t).x), Y(a, "y1", N.top - 8), Y(a, "y2", 500 - N.bottom), Y(o, "x", H(t).x + 5), Y(o, "y", N.top - 13), K(s, H(br) < 64 ? "C" : "COMPACT");
		}), G(e, n);
	});
	var ps = B(fs), ms = L(ps);
	J(ms, 19, () => H(un).lineageConnectors, (e) => e.key, (e, t, n) => {
		var r = lj();
		V(() => {
			Y(r, "d", H(t).mergePath), Y(r, "fill", `url(#${c}-${H(n)})`);
		}), G(e, r);
	}), J(B(ms), 17, () => H(un).ribbons, (e) => e.key, (e, n) => {
		let i = /* @__PURE__ */ P(() => H(n).groupKind !== void 0), a = /* @__PURE__ */ P(() => H(n).groupKind ? cm(H(n).groupKind, r()) : lm(t.indexed, H(n).itemId, r())), o = /* @__PURE__ */ P(() => {
			var e;
			return H(i) ? `Item type ${ng(H(n).groupKind)} · ${H(n).memberItemIds?.length ?? 0} ${H(n).memberItemIds?.length === 1 ? "item" : "items"}` : (e = H(n).itemId, s(t.indexed.itemById.get(e), e));
		});
		var c = dj();
		let l;
		var u = L(c);
		let d;
		var p = B(u), m = L(p), h = (e) => {
			var t = uj(), n = z(t, !0);
			V(() => K(n, H(o))), G(e, t);
		};
		q(m, (e) => {
			H(i) || e(h);
		}), M(p), M(c), V((e, r, s) => {
			l = rd(c, 0, "ribbon-group svelte-13ao2q1", null, l, {
				"group-ribbon": H(i),
				selected: !H(i) && f() === H(n).itemId,
				unknown: t.indexed.analysis.displayWeightUnit === "unavailable"
			}), d = rd(u, 0, "ribbon svelte-13ao2q1", null, d, { subpixel: e }), Y(u, "d", H(n).path), Y(u, "fill", t.indexed.analysis.displayWeightUnit === "unavailable" ? "url(#unknown-geometry)" : H(a)), Y(u, "stroke", r), Y(u, "stroke-width", s), Y(p, "d", H(n).hitPath), Y(p, "tabindex", H(n).key === H(mr) ? 0 : -1), Y(p, "data-ribbon-key", H(n).key), Y(p, "aria-label", H(o)), Y(p, "aria-pressed", !H(i) && f() === H(n).itemId);
		}, [
			() => so(H(n)),
			() => so(H(n)) ? H(a) : "none",
			() => so(H(n)) ? 1.25 : 0
		]), sl("pointerenter", p, (e) => H(i) ? xa(H(n).groupKind, H(n).valueByCall, H(n).memberItemIds?.length ?? 0, e) : t.onHoverItem(H(n).itemId, e)), U("pointermove", p, (e) => H(i) ? xa(H(n).groupKind, H(n).valueByCall, H(n).memberItemIds?.length ?? 0, e) : t.onHoverItem(H(n).itemId, e)), sl("pointerleave", p, () => {
			H(i) ? I(ge, null) : t.onHoverItem(null);
		}), U("mousedown", p, (e) => {
			H(i) && e.preventDefault();
		}), U("click", p, (e) => H(i) ? ro(e, H(n).groupKind, H(n).memberItemIds ?? []) : function(e, t) {
			aa(e) || (e.stopPropagation(), no(t, e.detail > 0 ? ra(e.clientX, !0) : null));
		}(e, H(n).itemId)), sl("focus", p, () => I(ht, H(n).key, !0)), U("keydown", p, (e) => {
			oo(e, H(n)) || (H(i) ? io(e, H(n).groupKind, H(n).memberItemIds ?? []) : function(e, t) {
				e.key === "Enter" || e.key === " " ? (e.preventDefault(), no(t)) : e.key === "Escape" && ao(e);
			}(e, H(n).itemId));
		}), G(e, c);
	}), M(ps);
	var hs = B(ps), gs = (e) => {
		var t = mj();
		J(t, 21, () => H(Sn), fu, (e, t) => {
			var n = pj(), r = R(n), i = (e) => {
				var n = fj();
				V(() => {
					Y(n, "d", H(t).fill), Y(n, "fill", `url(#${c}-input-hatch)`), Y(n, "mask", `url(#${c}-input-mask)`);
				}), G(e, n);
			};
			q(r, (e) => {
				H(Cn) && H(t).fill && e(i);
			});
			var a = B(r);
			V(() => Y(a, "d", H(t).line)), G(e, n);
		}), M(t), G(e, t);
	};
	q(hs, (e) => {
		H(Tt).size > 0 && e(gs);
	}), M(rs), lf(rs, (e) => ne = e, () => ne);
	var _s = B(rs, 2);
	Y(_s, "height", 500);
	var vs = L(_s), ys = (e) => {
		var t = hj();
		V(() => {
			Y(t, "x", H(ir).start), Y(t, "y", 500 - N.bottom), Y(t, "width", H(ir).shadeEnd - H(ir).start), Y(t, "height", N.bottom - 11);
		}), G(e, t);
	};
	q(vs, (e) => {
		H(ir) && e(ys);
	});
	var bs = B(vs);
	J(bs, 17, () => H(ar), fu, (e, t) => {
		var n = gj();
		V(() => {
			Y(n, "x1", H(t).start), Y(n, "x2", H(t).start), Y(n, "y1", 500 - N.bottom), Y(n, "y2", 500 - N.bottom + 6);
		}), G(e, n);
	});
	var xs = B(bs);
	J(xs, 19, () => H(un).columns, (e) => e.callIndex, (e, n, r) => {
		var i = yj(), a = R(i), o = (e) => {
			var t = _j();
			V(() => {
				Y(t, "data-call-index", H(n).callIndex), Y(t, "transform", `translate(${H(n).x} ${500 - N.bottom + 15}) scale(${H(Sr) / 8} 1)`);
			}), G(e, t);
		}, s = /* @__PURE__ */ P(() => H(xr) && t.indexed.callByIndex.get(H(n).callIndex)?.stopReason === "cache-warm");
		q(a, (e) => {
			H(s) && e(o);
		});
		var c = B(a), l = (e) => {
			var r = vj();
			let i;
			var a = L(r), o = (e) => {
				var t = uj(), r = z(t);
				V((e) => K(r, `Call ${H(n).callIndex ?? ""}${e ?? ""}`), [() => vi(H(n).callIndex)]), G(e, t);
			}, s = /* @__PURE__ */ P(() => vi(H(n).callIndex));
			q(a, (e) => {
				H(s) && e(o);
			});
			var c = B(a), l = B(c);
			Y(l, "y", 483);
			var d = z(l, !0);
			M(r), V((e) => {
				i = rd(r, 0, "call-target svelte-13ao2q1", null, i, {
					condensed: H(Cr) > 1,
					pinned: u() === H(n).callIndex
				}), Y(r, "data-call-index", H(n).callIndex), Y(r, "tabindex", H(n).callIndex === H(_r) ? 0 : -1), Y(r, "aria-label", e), Y(c, "x", H(n).x - 22), Y(c, "y", 500 - N.bottom + 5), Y(l, "x", H(n).x), K(d, H(n).callIndex);
			}, [() => `Pin model call ${H(n).callIndex}${vi(H(n).callIndex)}`]), U("keydown", r, (e) => function(e, n) {
				e.key === "Enter" || e.key === " " ? (e.preventDefault(), t.onPinCall(n)) : e.key === "Escape" && ao(e);
			}(e, H(n).callIndex)), U("click", r, (e) => {
				aa(e) || (e.stopPropagation(), t.onPinCall(H(n).callIndex));
			}), G(e, r);
		}, d = /* @__PURE__ */ P(() => H(hr).has(H(r)));
		q(c, (e) => {
			H(d) && e(l);
		}), G(e, i);
	});
	var Ss = B(xs);
	J(Ss, 17, () => H(or), fu, (e, r) => {
		let i = () => H(r).region, a = () => H(r).left, o = () => H(r).right;
		var s = bj(), c = z(L(s), !0);
		M(s), V((e) => {
			Y(s, "x", a()), Y(s, "y", 500 - N.bottom), Y(s, "width", o() - a()), K(c, e);
		}, [() => Tf((i().turn.promptIsTyped && i().turn.promptItemId ? t.indexed.itemById.get(i().turn.promptItemId)?.label.replace(/^User · /, "") : i().turn.prompt) ?? "Turn start", n())]), G(e, s);
	});
	var Cs = B(Ss), ws = L(Cs);
	J(ws, 17, () => H(vr), ({ connector: e, index: t }) => e.key, (e, t) => {
		let n = () => H(t).connector, r = () => H(t).index;
		var i = Sj(), a = R(i);
		let o;
		var s = B(a), l = (e) => {
			var t = xj();
			V(() => Y(t, "d", n().path)), G(e, t);
		};
		q(s, (e) => {
			n().fromItemId === H(dr) && e(l);
		}), V(() => {
			o = rd(a, 0, "compaction-merge-emphasis svelte-13ao2q1", null, o, { emphasized: n().fromItemId === H(dr) }), Y(a, "d", n().mergePath), Y(a, "fill", `url(#${c}-${r()})`);
		}), G(e, i);
	});
	var Ts = B(ws), Es = (e) => {
		var n = Cj(), i = R(n), a = B(i);
		V((e) => {
			Y(i, "d", H(lr).path), Y(a, "d", H(lr).path), Y(a, "fill", e);
		}, [() => lm(t.indexed, H(lr).itemId, r())]), G(e, n);
	};
	q(Ts, (e) => {
		H(lr) && H(lr) !== H(ur) && e(Es);
	});
	var ec = B(Ts), tc = (e) => {
		var n = wj(), i = R(n), a = B(i);
		V((e) => {
			Y(i, "d", H(ur).path), Y(a, "d", H(ur).path), Y(a, "fill", e);
		}, [() => lm(t.indexed, H(ur).itemId, r())]), G(e, n);
	};
	q(ec, (e) => {
		H(ur) && e(tc);
	}), J(B(ec), 17, () => H(un).versionMarks, (e) => e.key, (e, t) => {
		var n = Tj();
		V(() => {
			Y(n, "x1", H(t).x), Y(n, "x2", H(t).x), Y(n, "y1", H(t).y0), Y(n, "y2", H(t).y1);
		}), G(e, n);
	}), M(Cs);
	var nc = B(Cs), rc = (e) => {
		var t = Ej();
		V(() => {
			Y(t, "x", H(ri).x), Y(t, "y", N.top), Y(t, "width", H(ri).width), Y(t, "height", H(un).innerHeight);
		}), G(e, t);
	};
	q(nc, (e) => {
		H(ri) && H(ri).width > 0 && e(rc);
	});
	var ic = B(nc), ac = (e) => {
		var t = bl();
		J(R(t), 17, () => [H(ir).start, H(ir).nextBoundary], fu, (e, t) => {
			var n = bl(), r = R(n), i = (e) => {
				var n = eM();
				V(() => {
					Y(n, "x1", H(t)), Y(n, "x2", H(t)), Y(n, "y1", N.top), Y(n, "y2", 500 - N.bottom);
				}), G(e, n);
			};
			q(r, (e) => {
				H(t) !== void 0 && e(i);
			}), G(e, n);
		}), G(e, t);
	};
	q(ic, (e) => {
		H(ir) && e(ac);
	});
	var oc = B(ic), sc = (e) => {
		let t = /* @__PURE__ */ P(() => H(sr).get(d()));
		var n = bl(), r = R(n), i = (e) => {
			var n = tM();
			V(() => {
				Y(n, "x1", H(t).x), Y(n, "x2", H(t).x), Y(n, "y1", N.top), Y(n, "y2", 500 - N.bottom);
			}), G(e, n);
		};
		q(r, (e) => {
			H(t) && e(i);
		}), G(e, n);
	};
	q(oc, (e) => {
		d() !== null && e(sc);
	});
	var cc = B(oc), lc = (e) => {
		let t = /* @__PURE__ */ P(() => H(sr).get(u()));
		var n = bl(), r = R(n), i = (e) => {
			var n = nM();
			V(() => {
				Y(n, "x1", H(t).x), Y(n, "x2", H(t).x), Y(n, "y1", N.top), Y(n, "y2", 500 - N.bottom);
			}), G(e, n);
		};
		q(r, (e) => {
			H(t) && e(i);
		}), G(e, n);
	};
	q(cc, (e) => {
		u() !== null && e(lc);
	}), M(_s), M(ts), lf(ts, (e) => O = e, () => O);
	var uc = B(ts, 2), dc = (e) => {
		var t = rM();
		let n, i;
		var a = L(t), o = z(a, !0), s = B(a, 2), c = z(s), l = z(B(s, 2));
		M(t), V((e, r, a, s, u) => {
			n = rd(t, 1, "group-hover-card svelte-13ao2q1", null, n, { flip: H(ge).flip }), i = ad(t, "", i, {
				left: `${H(ge).x}px`,
				top: `${H(ge).y}px`,
				"--group-color": e
			}), K(o, r), K(c, `${a ?? ""}
            ${H(er) ?? ""} at call ${H(ge).callIndex ?? "—" ?? ""}${s ?? ""}`), K(l, `${u ?? ""}
            ${H(ge).itemCount === 1 ? "item" : "items"}`);
		}, [
			() => cm(H(ge).kind, r()),
			() => ng(H(ge).kind),
			() => lC(H(ge).total),
			() => vi(H(ge).callIndex),
			() => H(ge).itemCount.toLocaleString()
		]), G(e, t);
	};
	q(uc, (e) => {
		H(ge) && e(dc);
	});
	var fc = B(uc, 2), pc = (e) => {
		var t = aM();
		J(B(L(t), 2), 17, () => [...new Set(H(un).ribbons.map((e) => e.groupKind).filter(Boolean))], fu, (e, t) => {
			var n = iM(), i = L(n), a = B(i, 1, !0);
			M(n), V((e, t) => {
				ad(i, e), K(a, t);
			}, [() => `background:${cm(H(t), r())}`, () => ng(H(t))]), G(e, n);
		}), M(t), G(e, t);
	};
	q(fc, (e) => {
		H(ce) === "itemTypes" && e(pc);
	});
	var mc = B(fc, 2), hc = (e) => {
		var t = fM(), n = L(t), r = (e) => {
			G(e, oM());
		};
		q(n, (e) => {
			H(xr) && e(r);
		});
		var i = B(n, 2), a = (e) => {
			var t = dM(), n = B(R(t), 2), r = (e) => {
				var t = sM();
				nm(B(L(t), 2), {
					id: "unreconciled-input-note",
					label: "About unreconciled input",
					children: (e, t) => {
						ye(), G(e, yl("The reported input minus the content estimated in the River. It can include\n                  request framing and estimation differences. It is not lost content, and it is not\n                  attributed to cost."));
					},
					$$slots: { default: !0 }
				}), M(t), G(e, t);
			};
			q(n, (e) => {
				H(Cn) && e(r);
			});
			var i = B(n, 2), a = (e) => {
				var t = cM(), n = L(t), r = B(n), i = (e) => {
					var t = yl();
					V((e) => K(t, `estimate
                  exceeds reported by ~${e ?? ""}`), [() => lC(H(wn).reconstructed - H(wn).reported)]), G(e, t);
				}, a = (e) => {
					var t = yl();
					V((e) => K(t, `unreconciled ~${e ?? ""}`), [() => lC(H(wn).gap)]), G(e, t);
				};
				q(r, (e) => {
					H(wn).reconstructed > H(wn).reported ? e(i) : e(a, -1);
				}), ye(), M(t), V((e, t, r) => K(n, `Call ${H(wn).callIndex ?? ""}${e ?? ""}:
                calculated context ${t ?? ""} · reported
                ${r ?? ""} · `), [
					() => vi(H(wn).callIndex),
					() => lC(H(wn).reconstructed),
					() => lC(H(wn).reported)
				]), G(e, t);
			}, o = (e) => {
				var t = lM(), n = z(t);
				V((e) => K(n, `Call ${u() ?? d() ?? ""}${e ?? ""}: input comparison unavailable`), [() => vi(u() ?? d())]), G(e, t);
			}, s = (e) => {
				G(e, uM());
			};
			q(i, (e) => {
				H(wn) ? e(a) : u() !== null || d() !== null ? e(o, 1) : e(s, -1);
			}), G(e, t);
		};
		q(i, (e) => {
			H(Tt).size > 0 && e(a);
		}), M(t), G(e, t);
	};
	q(mc, (e) => {
		(H(Tt).size > 0 || H(xr)) && e(hc);
	});
	var gc = B(mc, 2);
	{
		let e = /* @__PURE__ */ P(() => t.indexed.analysis.session.costSummary.apiEquivalent.calls > 0);
		vT(gc, {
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
				return H(vn);
			},
			get costCopy() {
				return H(gt);
			},
			get hasApiEquivalentCost() {
				return H(e);
			},
			onModeChange: ha,
			onCacheViewChange: function(e) {
				ee({
					...b(),
					economics: {
						...b().economics,
						cacheView: e
					}
				});
			},
			get headerElement() {
				return H(w);
			},
			set headerElement(e) {
				I(w, e, !0);
			},
			get triggerElement() {
				return H(C);
			},
			set triggerElement(e) {
				I(C, e, !0);
			}
		});
	}
	var vc = B(gc, 2), yc = (e) => {
		lf(_w(e, {
			get indexed() {
				return t.indexed;
			},
			get columns() {
				return H(un).columns;
			},
			get width() {
				return H(Ct);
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
			onMarkClick: to,
			onReadoutChange: ga,
			onEventBreakdownChange: _a,
			get scrolled() {
				return H(an);
			}
		}), (e) => I(be, e, !0), () => H(be));
	};
	q(vc, (e) => {
		H(ue) !== "off" && e(yc);
	}), M(To), lf(To, (e) => D = e, () => D), M(xo), lf(xo, (e) => j = e, () => j);
	var bc = B(xo, 2), xc = (e) => {
		{
			let t = /* @__PURE__ */ P(() => ng(H(pe).kind)), n = /* @__PURE__ */ P(() => vi(H(pe).callIndex));
			eT(e, {
				get label() {
					return H(t);
				},
				get anchor() {
					return H(pe).anchor;
				},
				get memberLabels() {
					return H(_t);
				},
				get memberCount() {
					return H(pe).memberIds.length;
				},
				get callIndex() {
					return H(pe).callIndex;
				},
				get callUsage() {
					return H(n);
				},
				onClose: () => ba(),
				onShowItems: Sa
			});
		}
	};
	q(bc, (e) => {
		H(pe) && e(xc);
	});
	var Sc = B(bc, 2), Cc = (e) => {
		Sw(e, {
			get breakdown() {
				return H(fe);
			},
			get positionStyle() {
				return H(_e);
			},
			get canZoomIn() {
				return H(ti);
			},
			onClose: () => Ta(),
			onZoom: () => mi(va),
			onInspect: eo,
			onInspectCompaction: Ea,
			get element() {
				return H(ve);
			},
			set element(e) {
				I(ve, e, !0);
			}
		});
	};
	q(Sc, (e) => {
		H(fe) && e(Cc);
	});
	var wc = B(Sc, 2), Tc = (e) => {
		var t = pM(), n = z(t, !0);
		V(() => K(n, H(de) || "Hover or focus a call to see its values.")), G(e, t);
	};
	q(wc, (e) => {
		H(ue) !== "off" && e(Tc);
	}), M(yo), V(() => {
		Y(mo, "aria-pressed", H(se) === "session"), Y(ho, "aria-pressed", H(se) === "visible"), Y(_o, "aria-pressed", H(ce) === "items"), Y(vo, "aria-pressed", H(ce) === "itemTypes"), bo = ad(yo, "", bo, { "--plot-left": `${N.left}px` }), Y(wo, "aria-label", H(nr)), ad(wo, `top:${N.top}px;height:${H(un).innerHeight}px`), K(es, `Context items flow horizontally through model calls. Tab reaches one context item and one
        call label; Up and Down arrows move between items in the stack, Home and End move to its
        bottom and top, Left and Right arrows move between calls, and Enter selects. Dashed vertical
        markers indicate compaction. Ticks under the first call of each turn mark turn starts; while
        any two in view are too close together, only the pinned call’s turn keeps its tick. A band
        under the call axis and faint lines through the River mark the pinned call’s turn. In
        individual-item view, colour-blended connections show lossy summarization, not conserved
        tokens or source contributions to the summary. ${H(tr) ?? ""}.
        ${H(Tt).size > 0 ? "The dashed reported-input reference is recorded after each call. Hatched unreconciled input is its approximate excess over the calculated context, not recovered items or cost attribution. Where a session does not record its system prompt or tools, an Unrecorded request context item is measured from the reported input at the first call and after each compaction or model change, so the hatching shows change since then. Scaling includes the reference. Missing comparisons break the line." : ""}
        ${t.indexed.analysis.displayWeightUnit === "unavailable" ? "Token geometry is unavailable; ribbon regions are structural placeholders, not measured token widths." : ""}`), ns = ad(ts, "", ns, { width: `${H(Ct)}px` }), Y(rs, "viewBox", `0 0 ${H(Ct)} 500`), Y(rs, "width", H(Ct)), Y(cs, "patternTransform", `matrix(${1 / (H(ln).scale || 1)} 0 0 ${1 / H(hn)} ${-H(ln).offset / (H(ln).scale || 1)} ${-H(gn) / H(hn)}) rotate(35)`), Y(ls, "x", N.left), Y(ls, "y", N.top), Y(ls, "width", H(un).innerWidth), Y(ls, "height", H(un).innerHeight), Y(ps, "transform", H(_n)), Y(_s, "viewBox", `0 0 ${H(Ct)} 500`), Y(_s, "width", H(Ct)), Y(Cs, "transform", H(_n));
	}), U("click", mo, () => E("session")), U("click", ho, () => E("visible")), U("click", _o, () => T("items")), U("click", vo, () => T("itemTypes")), U("pointerdown", To, function(e) {
		if (!ca(e)) return;
		let t = hS(e), n = bA(function(e, t) {
			return wA(e, t);
		}(ot.pointers, t)), r = n ? xi(n.x) : null, i = xA(ot, t, {
			spaceHeld: ct,
			scrollLeft: D.scrollLeft,
			callSpacing: H(St),
			pinchAnchor: r
		});
		ot = i.state, i.effects.some((e) => e.kind === "prevent-default") && e.preventDefault(), sa(i.effects);
	}), U("pointermove", To, function(e) {
		ca(e) && t.onHoverCall(ia(e));
	}), sl("selectstart", To, (e) => e.preventDefault()), sl("pointerleave", To, () => {
		t.onHoverCall(null), t.onHoverItem(null);
	}), U("keydown", To, function(e) {
		e.key === "Escape" ? ao(e) : e.code === "Space" && (e.target === D || e.target === ne) && (ct = !0, e.preventDefault());
	}), U("click", To, function(e) {
		if (aa(e) || !ca(e)) return;
		let n = ia(e);
		n !== null && t.onEmptyClick(n);
	}), sl("pointerleave", ts, () => t.onHoverCall(null)), G(e, uo);
	var Ec = pt(lo);
	return a(), Ec;
}
cl([
	"click",
	"pointerdown",
	"pointermove",
	"keydown",
	"mousedown"
]);
// src/lib/components/CallOverview.svelte
var _M = /* @__PURE__ */ W("<span class=\"model svelte-182syzp\"> </span> <button id=\"call-overview-details\" type=\"button\" class=\"svelte-182syzp\">Details</button>", 1), vM = /* @__PURE__ */ W("<p class=\"empty svelte-182syzp\"> </p>"), yM = /* @__PURE__ */ W("<small class=\"svelte-182syzp\"> </small>"), bM = /* @__PURE__ */ W("<p class=\"empty svelte-182syzp\">No items added or dropped.</p>"), xM = /* @__PURE__ */ W("<li class=\"svelte-182syzp\"><span class=\"change added svelte-182syzp\" aria-hidden=\"true\">+</span> <button type=\"button\" class=\"svelte-182syzp\"><span class=\"visually-hidden svelte-182syzp\">Added</span><!></button> <span class=\"size svelte-182syzp\"> </span></li>"), SM = /* @__PURE__ */ W("<li class=\"more svelte-182syzp\"> </li>"), CM = /* @__PURE__ */ W("<li class=\"svelte-182syzp\"><span class=\"change dropped svelte-182syzp\" aria-hidden=\"true\">−</span> <button type=\"button\" class=\"svelte-182syzp\"><span class=\"visually-hidden svelte-182syzp\">Dropped</span><!></button> <span class=\"size svelte-182syzp\"> </span></li>"), wM = /* @__PURE__ */ W("<ul role=\"list\" class=\"svelte-182syzp\"><!> <!> <!> <!></ul>"), TM = /* @__PURE__ */ W("<p class=\"empty svelte-182syzp\">No item estimates at this call.</p>"), EM = /* @__PURE__ */ W("<li class=\"svelte-182syzp\"><button type=\"button\" class=\"svelte-182syzp\"><!></button> <span class=\"size svelte-182syzp\"> </span></li>"), eN = /* @__PURE__ */ W("<ol role=\"list\" class=\"svelte-182syzp\"></ol> <button type=\"button\" class=\"link svelte-182syzp\">Show all in Composition</button>", 1), tN = /* @__PURE__ */ W("<span> </span>"), nN = /* @__PURE__ */ W("<div class=\"tools svelte-182syzp\"><h3 class=\"svelte-182syzp\">Tools invoked after this response</h3> <div class=\"tool-list svelte-182syzp\"></div></div>"), rN = /* @__PURE__ */ W("<dl class=\"figures svelte-182syzp\"><div><dt class=\"svelte-182syzp\">Call</dt> <dd class=\"svelte-182syzp\"> </dd></div> <div><dt class=\"svelte-182syzp\">Input</dt> <dd class=\"svelte-182syzp\"> <!></dd></div> <div><dt class=\"svelte-182syzp\">Cost</dt> <dd class=\"svelte-182syzp\"> </dd></div></dl> <div><div><h3 title=\"Highwater's token estimates; they need not match the reported change in input.\" class=\"svelte-182syzp\"> </h3> <!></div> <div><h3 class=\"svelte-182syzp\">Largest items in context</h3> <!></div></div> <!>", 1), iN = /* @__PURE__ */ W("<section class=\"panel call-overview svelte-182syzp\" aria-labelledby=\"call-overview-heading\"><div class=\"heading svelte-182syzp\"><h2 id=\"call-overview-heading\" class=\"svelte-182syzp\"> </h2> <!></div> <!></section>"), aN = {
	hash: "svelte-182syzp",
	code: ".panel.svelte-182syzp {background:var(--surface);border-radius:var(--radius);padding:var(--panel-padding);min-width:0;}.heading.svelte-182syzp {display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;}h2.svelte-182syzp {margin:0;font-size:var(--text-lg);}.model.svelte-182syzp {color:var(--secondary);font-size:var(--text-sm);overflow-wrap:anywhere;}.heading.svelte-182syzp button:where(.svelte-182syzp) {margin-left:auto;}.figures.svelte-182syzp {display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:8px 16px;margin:12px 0 0;}.figures.svelte-182syzp dt:where(.svelte-182syzp) {color:var(--secondary);font-size:var(--text-sm);}.figures.svelte-182syzp dd:where(.svelte-182syzp) {margin:0;color:var(--text-strong);font-weight:600;font-variant-numeric:tabular-nums;}.figures.svelte-182syzp small:where(.svelte-182syzp) {margin-left:4px;color:var(--secondary);font-weight:400;}.lists.svelte-182syzp {display:grid;grid-template-columns:minmax(0, 1fr);gap:12px 24px;margin-top:14px;}.lists.two-columns.svelte-182syzp {grid-template-columns:repeat(2, minmax(0, 1fr));}h3.svelte-182syzp {margin:0 0 6px;color:var(--text-strong);font-size:var(--text-sm);}ul.svelte-182syzp,\n  ol.svelte-182syzp {margin:0;padding:0;list-style:none;}li.svelte-182syzp {display:flex;align-items:baseline;gap:6px;min-width:0;padding:2px 0;}li.svelte-182syzp button:where(.svelte-182syzp) {min-width:0;padding:0;overflow:hidden;border:0;background:transparent;color:var(--text);text-align:left;text-overflow:ellipsis;white-space:nowrap;}li.svelte-182syzp button:where(.svelte-182syzp):hover {color:var(--accent);text-decoration:underline;}.change.svelte-182syzp {flex:none;width:1ch;font-weight:700;}.added.svelte-182syzp {color:var(--accent);}.dropped.svelte-182syzp {color:var(--secondary);}.size.svelte-182syzp {flex:none;margin-left:auto;color:var(--secondary);font-size:var(--text-sm);font-variant-numeric:tabular-nums;}.more.svelte-182syzp,\n  .empty.svelte-182syzp {color:var(--secondary);font-size:var(--text-sm);}.empty.svelte-182syzp {margin:8px 0 0;}.link.svelte-182syzp {margin-top:6px;padding:0;border:0;background:transparent;color:var(--accent);font-size:var(--text-sm);}.tools.svelte-182syzp {margin-top:14px;}.tool-list.svelte-182syzp {display:flex;flex-wrap:wrap;gap:6px;}.tool-chip.svelte-182syzp {padding:2px 8px;border:1px solid var(--separator);border-radius:999px;font-size:var(--text-sm);}.tool-chip.failed.svelte-182syzp {border-color:var(--error);color:var(--error);}.visually-hidden.svelte-182syzp {position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;}"
};
function oN(e, t) {
	ft(t, !0), ed(e, aN);
	let n = () => _f(a, "$threadLabels", r), [r, i] = vf(), { labels: a } = Cf(), o = (...e) => Tf(ig(...e), n()), s = X(t, "following", 3, !1), c = X(t, "twoColumns", 3, !1), l = X(t, "onSelectItem", 3, () => {}), u = X(t, "onViewDetails", 3, () => {}), d = X(t, "onShowComposition", 3, () => {}), f = /* @__PURE__ */ P(() => y3(t.indexed, t.call)), p = /* @__PURE__ */ P(() => H(f).added), m = /* @__PURE__ */ P(() => H(f).dropped), h = /* @__PURE__ */ P(() => H(m).baseline), g = /* @__PURE__ */ P(() => t.call?.reportedPromptTokens != null && H(h)?.reportedPromptTokens != null ? t.call.reportedPromptTokens - H(h).reportedPromptTokens : null), _ = /* @__PURE__ */ P(() => S3(t.call?.addedItemIds ?? [], H(p).items)), v = /* @__PURE__ */ P(() => S3(t.call?.droppedItemIds ?? [], H(m).items)), y = /* @__PURE__ */ P(() => t.call ? mg(vg(t.indexed, t.call.index)?.items ?? []).slice(0, 5) : []), b = /* @__PURE__ */ P(() => C3(t.call?.toolCallsAfter ?? []));
	function x(e) {
		return o(t.indexed.itemById.get(e), e);
	}
	function S(e, t, { total: n, complete: r }) {
		let i = `${Q(e)} ${t}`;
		return e === 0 || n === null ? i : `${i} (≈ ${Z(n)}${r ? "" : ", partial"})`;
	}
	var C = iN(), w = L(C), ee = L(w), te = z(ee, !0), T = B(ee, 2), E = (e) => {
		var n = _M(), r = R(n), i = z(r), a = B(r, 2);
		V(() => K(i, `${t.call.provider ?? "Unknown provider" ?? ""} / ${t.call.model ?? "Unknown model" ?? ""}`)), U("click", a, function(...e) {
			u()?.apply(this, e);
		}), G(e, n);
	};
	q(T, (e) => {
		t.call && e(E);
	}), M(w);
	var D = B(w, 2), ne = (e) => {
		var n = vM(), r = z(n, !0);
		V(() => K(r, t.indexed.analysis.modelCalls.length === 0 ? "No model calls yet." : "Select a call in the chart to see it here.")), G(e, n);
	}, O = (e) => {
		var r = rN(), i = R(r), a = L(i), o = z(B(L(a), 2));
		M(a);
		var s = B(a, 2), u = B(L(s), 2), f = L(u), C = B(f), w = (e) => {
			var t = yM(), n = z(t, !0);
			V((e) => {
				Y(t, "title", `Change since call ${H(h)?.index}`), K(n, e);
			}, [() => {
				var e = H(g);
				return `${e > 0 ? "+" : e < 0 ? "−" : "±"}${Z(Math.abs(e))}`;
			}]), G(e, t);
		};
		q(C, (e) => {
			H(g) !== null && !t.call.usage.placeholder && e(w);
		}), M(u), M(s);
		var ee = B(s, 2), te = z(B(L(ee), 2), !0);
		M(ee), M(i);
		var T = B(i, 2);
		let E;
		var D = L(T), ne = L(D), O = z(ne), k = B(ne, 2), re = (e) => {
			G(e, bM());
		}, ie = (e) => {
			var n = wM(), r = L(n);
			J(r, 16, () => H(_).slice(0, 5), (e) => e, (e, t) => {
				let n = /* @__PURE__ */ P(() => H(p).items.get(t));
				var r = xM(), i = B(L(r), 2), a = B(L(i));
				{
					let e = /* @__PURE__ */ P(() => x(t));
					x1(a, { get label() {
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
				var n = SM(), r = z(n);
				V((e) => K(r, `${e ?? ""} more added`), [() => Q(t.call.addedItemIds.length - 5)]), G(e, n);
			};
			q(i, (e) => {
				t.call.addedItemIds.length > 5 && e(a);
			});
			var o = B(i, 2);
			J(o, 16, () => H(v).slice(0, 5), (e) => e, (e, t) => {
				let n = /* @__PURE__ */ P(() => H(m).items.get(t));
				var r = CM(), i = B(L(r), 2), a = B(L(i));
				{
					let e = /* @__PURE__ */ P(() => x(t));
					x1(a, { get label() {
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
				var n = SM(), r = z(n);
				V((e) => K(r, `${e ?? ""} more dropped`), [() => Q(t.call.droppedItemIds.length - 5)]), G(e, n);
			};
			q(s, (e) => {
				t.call.droppedItemIds.length > 5 && e(c);
			}), M(n), G(e, n);
		};
		q(k, (e) => {
			t.call.addedItemIds.length === 0 && t.call.droppedItemIds.length === 0 ? e(re) : e(ie, -1);
		}), M(D);
		var ae = B(D, 2), oe = B(L(ae), 2), se = (e) => {
			G(e, TM());
		}, ce = (e) => {
			var t = eN(), r = R(t);
			J(r, 21, () => H(y), (e) => e.id, (e, t) => {
				var r = EM(), i = L(r), a = L(i);
				{
					let e = /* @__PURE__ */ P(() => Tf(H(t).label, n()));
					x1(a, { get label() {
						return H(e);
					} });
				}
				M(i);
				var o = z(B(i, 2));
				M(r), V((e, t) => K(o, `${e ?? ""}${t ?? ""}`), [() => Z(H(t).tokens), () => H(t).share === null ? "" : ` · ${rh(H(t).share)}`]), U("click", i, () => l()(H(t).id)), G(e, r);
			}), M(r), U("click", B(r, 2), function(...e) {
				d()?.apply(this, e);
			}), G(e, t);
		};
		q(oe, (e) => {
			H(y).length === 0 ? e(se) : e(ce, -1);
		}), M(ae), M(T);
		var le = B(T, 2), ue = (e) => {
			var t = nN(), n = B(L(t), 2);
			J(n, 21, () => H(b), (e) => e.name, (e, t) => {
				var n = tN();
				let r;
				var i = z(n);
				V(() => {
					r = rd(n, 1, "tool-chip svelte-182syzp", null, r, { failed: H(t).failed }), K(i, `${H(t).name ?? ""}${H(t).count > 1 ? ` × ${H(t).count}` : ""}${H(t).failed ? " · failed" : ""}`);
				}), G(e, n);
			}), M(n), M(t), G(e, t);
		};
		q(le, (e) => {
			H(b).length > 0 && e(ue);
		}), V((e, n, r, i, a) => {
			K(o, `${t.call.index ?? ""} of ${e ?? ""}`), K(f, `${n ?? ""} `), K(te, r), E = rd(T, 1, "lists svelte-182syzp", null, E, { "two-columns": c() }), K(O, `Context changes · ${i ?? ""} · ${a ?? ""}`);
		}, [
			() => Q(t.indexed.analysis.modelCalls.length),
			() => t.call.usage.placeholder ? "Unavailable" : Z(t.call.reportedPromptTokens),
			() => t.call.usage.placeholder ? "Unavailable" : b4(t.call.costAssessment),
			() => S(t.call.addedItemIds.length, "added", H(p)),
			() => S(t.call.droppedItemIds.length, "dropped", H(m))
		]), G(e, r);
	};
	q(D, (e) => {
		t.call ? e(O, -1) : e(ne);
	}), M(C), V((e) => K(te, e), [() => t.call && (!s() || xm(t.call)) ? `${s() ? "Latest call" : "Call"} ${t.call.index}${xm(t.call)}` : "Latest call"]), G(e, C), pt(), i();
}
cl(["click"]);
// src/lib/state/session-sections.ts
var sN = [
	"summary",
	"call",
	"chart",
	"details",
	"lifespans"
], cN = [
	"summary",
	"chart",
	"details",
	"lifespans"
], lN = [
	"summary",
	"call",
	"chart",
	"details",
	"lifespans"
];
function uN(e, t = cN) {
	let n = [];
	for (let r of e ?? t) sN.includes(r) && !n.includes(r) && n.push(r);
	return t.forEach((e, r) => {
		if (n.includes(e)) return;
		let i = t.slice(0, r).reverse().find((e) => n.includes(e));
		n.splice(i === void 0 ? 0 : n.indexOf(i) + 1, 0, e);
	}), n;
}
var dN = /* @__PURE__ */ new Set(["summary", "call"]);
function fN(e) {
	let t = /* @__PURE__ */ new Map(), n = e.indexOf("details"), r = (e) => e !== void 0 && !dN.has(e), i = n >= 0 && (r(e[n - 1]) || r(e[n + 1])), a = i ? e.filter((e) => e !== "details") : e;
	if (a.forEach((e, n) => t.set(e, {
		column: dN.has(e) || e === "details" ? "1 / -1" : "1",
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
var pN = /* @__PURE__ */ W("<div class=\"summary-section svelte-okw1rh\"><!></div>"), mN = /* @__PURE__ */ W("<div class=\"call-section svelte-okw1rh\"><!></div>"), hN = /* @__PURE__ */ W("<button type=\"button\" aria-label=\"Copy view link\" class=\"svelte-okw1rh\"><span class=\"long-label\">Copy view link</span><span class=\"short-label\">Copy link</span></button>"), gN = /* @__PURE__ */ W("<button type=\"button\" class=\"mobile-view-details svelte-okw1rh\">View call <span aria-hidden=\"true\">↓</span></button>"), _N = /* @__PURE__ */ W("<button type=\"button\" class=\"mobile-view-details svelte-okw1rh\">View item <span aria-hidden=\"true\">↓</span></button>"), vN = /* @__PURE__ */ W("<p class=\"river-pending svelte-okw1rh\" role=\"status\">Drawing the River…</p>"), yN = /* @__PURE__ */ W("<div class=\"selection-location-note svelte-okw1rh\" role=\"status\"><span>The selected item has no presence in the current River view.</span> <button type=\"button\">Reveal in River</button> <button type=\"button\">Clear item</button></div>"), bN = /* @__PURE__ */ W("<div class=\"item-hover-position svelte-okw1rh\"><!></div>"), xN = /* @__PURE__ */ W("<!> <div class=\"chart-area svelte-okw1rh\"><!> <!> <!></div>", 1), SN = /* @__PURE__ */ W("<div class=\"no-model-calls svelte-okw1rh\"><h3 class=\"svelte-okw1rh\">No model calls</h3> <p class=\"svelte-okw1rh\">This session has no completed assistant model responses on its current branch.</p> <p class=\"svelte-okw1rh\">Terminal compaction summaries, if present, remain available in Context lifespans.</p></div>"), CN = /* @__PURE__ */ W("<section class=\"panel river-panel svelte-okw1rh\"><div class=\"panel-head svelte-okw1rh\"><div class=\"svelte-okw1rh\"><h2 class=\"svelte-okw1rh\"> </h2> <!></div> <div class=\"panel-actions svelte-okw1rh\"><!> <!> <!> <button type=\"button\" class=\"clear-selection svelte-okw1rh\"><span class=\"long-label\">Clear selection</span><span class=\"short-label\">Clear</span></button></div></div> <div class=\"visualization-tabs svelte-okw1rh\" role=\"tablist\" aria-label=\"Context visualization\"><button id=\"river-tab\" type=\"button\" role=\"tab\" aria-controls=\"river-panel\" class=\"svelte-okw1rh\">River</button> <button id=\"composition-tab\" type=\"button\" role=\"tab\" aria-controls=\"composition-panel\" class=\"svelte-okw1rh\">Composition</button></div> <div id=\"river-panel\" class=\"visualization-panel svelte-okw1rh\" role=\"tabpanel\" aria-labelledby=\"river-tab\" tabindex=\"0\"><!></div> <div id=\"composition-panel\" class=\"visualization-panel svelte-okw1rh\" role=\"tabpanel\" aria-labelledby=\"composition-tab\" tabindex=\"0\"><!></div></section>"), wN = /* @__PURE__ */ W("<aside id=\"inspector\" aria-label=\"Inspector\" tabindex=\"-1\"><!></aside>"), TN = /* @__PURE__ */ W("<section class=\"panel lifespan-panel svelte-okw1rh\"><!></section>"), EN = /* @__PURE__ */ W("<div class=\"session-view\" role=\"presentation\"><div></div></div>"), eP = {
	hash: "svelte-okw1rh",
	code: ".panel.svelte-okw1rh {background:var(--surface);border:0;border-radius:var(--radius);padding:var(--panel-padding);margin-top:14px;min-width:0;}.river-panel.svelte-okw1rh {container:river-panel / inline-size;}.panel-head.svelte-okw1rh {display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 16px;align-items:start;margin-bottom:10px;min-width:0;}.panel-head.svelte-okw1rh > :where(.svelte-okw1rh) {min-width:0;}.river-panel.svelte-okw1rh > .panel-head:where(.svelte-okw1rh) > div:where(.svelte-okw1rh):first-child {display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;}h2.svelte-okw1rh {font-size:var(--text-lg);margin:0;}.panel-actions.svelte-okw1rh {display:flex;align-items:center;gap:8px;flex-wrap:wrap;}.mobile-view-details.svelte-okw1rh {display:none;}#inspector.svelte-okw1rh {scroll-margin-top:16px;}.selected-item-summary {scroll-margin:16px;}.exploration-grid.svelte-okw1rh {display:grid;min-width:0;grid-template-columns:minmax(0, 1fr);align-items:start;gap:var(--panel-gap);}.exploration-grid.svelte-okw1rh > :where(.svelte-okw1rh) {grid-column:1;min-width:0;margin-top:0;}\n  @container highwater (min-width: 1051px) {.exploration-grid.occupied.svelte-okw1rh {grid-template-columns:minmax(0, 1fr) 320px;}.exploration-grid.occupied.svelte-okw1rh > :where(.svelte-okw1rh) {grid-column:var(--wide-column);grid-row:var(--wide-row);}.exploration-grid.occupied.svelte-okw1rh > .inspector-column.beside:where(.svelte-okw1rh) {position:sticky;top:16px;max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);overflow-y:auto;overscroll-behavior:contain;scrollbar-color:var(--control-border) var(--plot);scrollbar-width:thin;}\n  }.visualization-tabs.svelte-okw1rh {display:flex;gap:6px;margin:0 0 10px;border-bottom:1px solid var(--separator);}.visualization-tabs.svelte-okw1rh button:where(.svelte-okw1rh) {background:transparent;border:0;border-bottom:2px solid transparent;border-radius:0;}.visualization-tabs.svelte-okw1rh button[aria-selected='true']:where(.svelte-okw1rh) {border-color:var(--accent);background:transparent;color:var(--accent);}.visualization-panel.svelte-okw1rh {min-width:0;}.visualization-panel[hidden].svelte-okw1rh {display:none;}.no-model-calls.svelte-okw1rh {padding:12px;border:1px solid var(--separator);border-radius:var(--radius);background:var(--plot);}.no-model-calls.svelte-okw1rh h3:where(.svelte-okw1rh) {margin:0;color:var(--text-strong);font-size:14px;}.no-model-calls.svelte-okw1rh p:where(.svelte-okw1rh) {margin:4px 0 0;color:var(--secondary);font-size:var(--text-sm);}.inspector-column.svelte-okw1rh {display:grid;align-self:start;gap:var(--panel-gap);min-width:0;}.chart-area.svelte-okw1rh {position:relative;min-width:0;}.river-pending.svelte-okw1rh {min-height:360px;margin:0;padding:24px;color:var(--text);}.selection-location-note.svelte-okw1rh {display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px;color:var(--text);font-size:var(--text-sm);}.item-hover-position.svelte-okw1rh {position:fixed;z-index:5;pointer-events:none;}\n  @container highwater (max-width: 1050px) {.clear-selection.svelte-okw1rh,\n    .panel-actions.svelte-okw1rh:has(.clear-selection:where(.svelte-okw1rh):only-child) {display:none;}.mobile-view-details.svelte-okw1rh {display:inline-block;white-space:nowrap;}.panel-actions.svelte-okw1rh button:where(.svelte-okw1rh) {padding-inline:6px;font-size:var(--text-sm);}\n  }.panel-head.svelte-okw1rh .short-label {display:none;}\n  @container river-panel (max-width: 610px) {.panel-head.svelte-okw1rh .long-label {display:none;}.panel-head.svelte-okw1rh .short-label {display:inline;}\n  }\n  @container highwater (max-width: 850px) {.item-hover-position.svelte-okw1rh {display:none;}\n  }"
};
function tP(e, t) {
	ft(t, !0), ed(e, eP);
	let n = X(t, "sessions", 19, () => []), r = X(t, "sessionReference", 3, null), i = X(t, "presentation", 31, () => Sr(ap())), a = X(t, "viewState", 15, null), o = X(t, "riverSessionId", 15, null), s = X(t, "onPreferencesChange", 3, () => {}), c = X(t, "copyDisabled", 3, !1), l = X(t, "keyboardScope", 3, "window"), u = X(t, "onStopFollowing", 3, () => {}), d = X(t, "sections", 3, cN), f = X(t, "following", 3, !1), p = X(t, "density", 3, "standard"), m = uN(_c(() => d())), h = fN(m), g = /* @__PURE__ */ P(() => f() && m.includes("call"));
	function _(e) {
		let t = h.get(e);
		return `--wide-column:${t.column};--wide-row:${t.row}`;
	}
	let v = /* @__PURE__ */ P(() => r() ?? t.indexed.analysis.session.id), y = /* @__PURE__ */ F(np()), b = /* @__PURE__ */ F(np()), x = null, S = null, C = /* @__PURE__ */ F(0), w = /* @__PURE__ */ F(0), ee = /* @__PURE__ */ F(null);
	function te(e) {
		i(e), s()(e);
	}
	let T = /* @__PURE__ */ F(fp()), E, D = /* @__PURE__ */ F("river"), ne = /* @__PURE__ */ F("cumulative"), O = /* @__PURE__ */ F(""), k = /* @__PURE__ */ F(null), re = /* @__PURE__ */ F(null), ie = 0, ae = 0, oe = /* @__PURE__ */ F(null), se = /* @__PURE__ */ F(null), ce = 0, le = () => ({
		ready: !1,
		isFitAll: !0,
		zoomFactor: 1,
		canZoomIn: !1,
		canZoomOut: !1,
		totalCallCount: 0,
		firstVisibleCallIndex: null,
		lastVisibleCallIndex: null
	}), ue = /* @__PURE__ */ F(le()), de = /* @__PURE__ */ F(null), fe = /* @__PURE__ */ F(null), pe = /* @__PURE__ */ F(null), A = /* @__PURE__ */ F(null), me = /* @__PURE__ */ F(!1), he = /* @__PURE__ */ F(!1), ge = /* @__PURE__ */ F(!1);
	function j(e) {
		let t = e > 0 && (H(me) ? e <= 540 : e <= 520);
		t !== H(me) && I(me, t, !0);
		let n = p() === "compact" ? 510 : 540;
		I(he, e > 0 && (H(he) ? e <= n + 20 : e <= n), !0);
		let r = e > 0 && (H(ge) ? e <= 780 : e <= 760);
		r !== H(ge) && I(ge, r, !0);
	}
	function _e(e) {
		e !== o() && requestAnimationFrame(() => setTimeout(() => {
			Te || (r() ?? t.indexed.analysis.session.id) !== e || o(e);
		}));
	}
	let ve = /* @__PURE__ */ P(() => H(T).pinnedCallIndex === null ? null : t.indexed?.callByIndex.get(H(T).pinnedCallIndex) ?? null), ye = /* @__PURE__ */ P(() => H(T).selectedItemId ? t.indexed?.itemById.get(H(T).selectedItemId) ?? null : null), be = /* @__PURE__ */ P(() => H(ye) !== null && H(ye).presence.length > 0 && H(fe)?.itemId === H(ye).id && !H(fe).visible), xe = /* @__PURE__ */ P(() => H(T).hoveredItemId ? t.indexed?.itemById.get(H(T).hoveredItemId) ?? null : null), Se = /* @__PURE__ */ P(() => t.indexed?.analysis.modelCalls.map((e) => e.index) ?? []), Ce = /* @__PURE__ */ P(() => H(D) === "river" ? "Context River" : "Composition");
	fa(() => {
		let e = t.indexed, n = H(v);
		_c(() => {
			let t = S;
			if (t === e) _e(n);
			else {
				if (t && t.analysis.session.id === e.analysis.session.id) {
					let n = H(T).pinnedCallIndex;
					I(T, mp(H(T), t, e)), n !== null && H(T).pinnedCallIndex === null && H(ne) === "cumulative" && I(O, "The pinned call is no longer available; cumulative scope now covers the whole session."), H(se) && !e.itemById.has(H(se).itemId) && I(se, null), H(k)?.kind === "reveal-item" && (!e.itemById.has(H(k).itemId) || H(T).selectedItemId !== H(k).itemId ? I(k, null) : I(k, {
						...H(k),
						referenceCallIndex: H(T).pinnedCallIndex
					}));
				} else t && (I(T, fp()), I(oe, null), I(y, np()), I(b, np()), I(D, "river"), I(ne, "cumulative"), I(O, ""), I(k, null), I(se, null), I(fe, null), at(), I(ee, null), I(C, 0), I(w, 0));
				S = e, _e(n);
			}
		});
	}), fa(() => {
		a({
			linkedView: {
				session: H(v),
				view: H(D),
				display: i().river.display,
				scope: H(ne),
				pin: H(T).pinnedCallIndex,
				item: H(T).selectedItemId,
				range: H(ee) ? H(ee).range : Sp(H(ue), H(Se))
			},
			navigationRevision: H(w),
			riverReady: o() === H(v),
			settled: H(D) === "composition" || H(Se).length === 0 || H(ue).ready && (!H(k) || H(C) === H(k).id)
		});
	}), fa(() => {
		t.indexed?.analysis.modelCalls.length === 0 && (H(k) !== null || H(ue).ready || !H(ue).isFitAll || H(ue).totalCallCount !== 0) && (I(k, null), at());
	}), fa(() => {
		H(T), H(D), t.indexed, H(ve), H(ye), o(), x = tp(E).activeElement;
	}), ua(() => {
		H(T), H(D), t.indexed, H(ve), H(ye), o(), _c(we);
	});
	function we() {
		!x || x.isConnected || tp(E).activeElement !== document.body && tp(E).activeElement !== null && tp(E).activeElement?.isConnected || (tp(E).getElementById("selected-item-summary") ?? tp(E).getElementById("pinned-call-summary") ?? tp(E).getElementById(H(D) === "river" ? "river-tab" : "composition-tab"))?.focus({ preventScroll: !0 });
	}
	ua(() => {
		H(de), H(xe), H(pe), _c(xt);
	});
	let Te = !1;
	bf(() => {
		l() === "window" && window.addEventListener("keydown", Et), j(E.clientWidth);
		let e = typeof ResizeObserver > "u" ? null : new ResizeObserver(([e]) => {
			let t = e.contentRect.width;
			requestAnimationFrame(() => {
				Te || j(t);
			});
		});
		return e?.observe(E), () => {
			Te = !0, e?.disconnect(), l() === "window" && window.removeEventListener("keydown", Et);
		};
	});
	function Ee() {
		I(oe, null), u()(), I(T, {
			...H(T),
			pinnedCallIndex: null
		});
	}
	function et() {
		I(oe, H(v), !0), tt();
	}
	function tt() {
		let e = H(v);
		fc().then(() => {
			if (e !== H(v)) return;
			let t = tp(E).getElementById("pinned-call-summary");
			t?.scrollIntoView({ block: "start" }), t?.focus({ preventScroll: !0 });
		});
	}
	function nt() {
		let e = tp(E).getElementById("call-overview-details");
		e && (I(oe, null), e.scrollIntoView({ block: "center" }), e.focus({ preventScroll: !0 }));
	}
	function rt() {
		I(D, "composition"), I(ne, "atCall"), fc().then(() => {
			let e = tp(E).getElementById("composition-tab");
			e?.scrollIntoView({ block: "start" }), e?.focus({ preventScroll: !0 });
		});
	}
	function it(e) {
		I(C, e, !0), e === H(k)?.id && I(ee, null);
	}
	function at() {
		I(ue, le());
	}
	function ot(e) {
		H(T).hoveredCallIndex !== e && I(T, {
			...H(T),
			hoveredCallIndex: e
		});
	}
	function st(e) {
		u()(), I(T, {
			...H(T),
			pinnedCallIndex: e
		}), I(O, "");
	}
	function ct(e) {
		I(ne, e, !0);
	}
	function lt(e) {
		H(D) === "river" && I(ue, e);
	}
	function N(e) {
		(e?.itemId !== H(fe)?.itemId || e?.visible !== H(fe)?.visible) && I(fe, e);
	}
	function ut(e) {
		t.indexed?.itemById.has(e) && H(Se).length !== 0 && (I(w, H(w) + 1), I(D, "river"), I(k, {
			id: ++ie,
			kind: "reveal-item",
			itemId: e,
			referenceCallIndex: H(T).pinnedCallIndex
		}), fc().then(() => {
			tp(E).querySelector("#river-panel .chart-area")?.scrollIntoView({ block: "nearest" });
		}));
	}
	function dt(e) {
		t.indexed?.itemById.has(e) && I(se, {
			requestId: ++ce,
			itemId: e
		});
	}
	function mt() {
		let e = H(v), n = H(ye)?.id ?? null, r = ++ae;
		if (n === null) {
			let e = tp(E).getElementById("inspector");
			if (!e) return;
			e.scrollIntoView({ block: "start" }), e.focus({ preventScroll: !0 });
		} else fc().then(() => {
			if (r !== ae || e !== H(v) || H(T).selectedItemId !== n || !t.indexed?.itemById.has(n)) return;
			let i = tp(E).getElementById("inspector"), a = tp(E).getElementById("selected-item-summary");
			if (i && a) {
				if (getComputedStyle(i).overflowY !== "visible" && i.scrollHeight > i.clientHeight) {
					let e = i.getBoundingClientRect(), t = a.getBoundingClientRect();
					t.top < e.top + 12 ? i.scrollTop -= e.top + 12 - t.top : t.bottom > e.bottom - 12 && (i.scrollTop += t.bottom - (e.bottom - 12)), a.focus({ preventScroll: !0 });
				} else a.scrollIntoView({ block: "start" }), a.focus({ preventScroll: !0 });
			}
		});
	}
	function ht(e, n = !1) {
		if (!t.indexed?.callByIndex.has(e)) return;
		let r = H(v), i = t.indexed.callByIndex.get(e)?.sourceRecordId, a = H(T).selectedItemId, o = ++ae;
		n ? vt(e) : st(e), fc().then(() => {
			if (o !== ae || r !== H(v) || H(T).selectedItemId !== a || H(ve)?.sourceRecordId !== i) return;
			let e = tp(E).getElementById("pinned-call-summary");
			e?.scrollIntoView({ block: "nearest" }), e?.focus({ preventScroll: !0 });
		});
	}
	function gt() {
		H(g) ? St(null) : (u()(), I(T, fp()), I(O, ""), I(k, null));
	}
	function _t(e) {
		(e === "fit" || e === "latest") && I(w, H(w) + 1), I(k, {
			id: ++ie,
			kind: e
		});
	}
	function vt(e) {
		st(e), I(k, {
			id: ++ie,
			kind: "ensure-call",
			callIndex: e
		});
	}
	function yt(e) {
		let t;
		if (e.key === "Home") t = "river";
		else if (e.key === "End") t = "composition";
		else if (e.key === "ArrowLeft" || e.key === "ArrowRight") t = H(D) === "river" ? "composition" : "river";
		else return;
		e.preventDefault(), I(D, t, !0);
		let n = t === "river" ? "river-tab" : "composition-tab";
		tp(E).getElementById(n)?.focus();
	}
	function bt(e, t) {
		e === null ? (I(de, null), I(A, null)) : t && I(de, {
			x: t.clientX,
			y: t.clientY
		}), H(T).hoveredItemId !== e && I(T, {
			...H(T),
			hoveredItemId: e
		});
	}
	function xt() {
		if (!H(pe) || !H(de)) return;
		let e = H(pe).getBoundingClientRect();
		if (e.width === 0 || e.height === 0) return;
		let { x: t, y: n } = H(de), r = t + 14, i = n + 14, a = r + e.width <= window.innerWidth - 12 ? r : t - 14 - e.width, o = i + e.height <= window.innerHeight - 12 ? i : n - 14 - e.height, s = {
			left: Math.round(Math.min(Math.max(12, a), Math.max(12, window.innerWidth - e.width - 12))),
			top: Math.round(Math.min(Math.max(12, o), Math.max(12, window.innerHeight - e.height - 12)))
		};
		(s.left !== H(A)?.left || s.top !== H(A)?.top) && I(A, s);
	}
	function St(e) {
		H(k)?.kind === "reveal-item" && H(k).itemId !== e && I(k, null), H(se) && H(se).itemId !== e && I(se, null), I(T, {
			...H(T),
			selectedItemId: e
		});
	}
	function Ct(e, t) {
		St(e), t !== void 0 && st(t);
	}
	function wt(e) {
		H(k)?.kind === "reveal-item" && I(k, null), u()(), I(T, {
			...H(T),
			pinnedCallIndex: e
		});
	}
	function Tt() {
		let e = tp(E).activeElement?.closest("details[open]") ?? tp(E).querySelector(".view-options[open]");
		if (e instanceof HTMLDetailsElement) return e.open = !1, e.querySelector("summary")?.focus(), !0;
		if (H(re)?.dismissEconomics()) return !0;
		if (H(T).selectedItemId !== null || H(T).pinnedCallIndex !== null && !H(g)) {
			let e = H(T).pinnedCallIndex;
			return I(T, function(e) {
				return e.selectedItemId === null ? e.pinnedCallIndex === null ? e : {
					...e,
					pinnedCallIndex: null
				} : {
					...e,
					selectedItemId: null
				};
			}(H(T))), H(T).pinnedCallIndex !== e && u()(), H(k)?.kind === "reveal-item" && H(T).selectedItemId !== H(k).itemId && I(k, null), !0;
		}
		return !H(ue).isFitAll && (_t("fit"), !0);
	}
	function Et(e) {
		if (e.key === "Escape" && !e.defaultPrevented) {
			(Tt() || l() === "window") && e.preventDefault();
			return;
		}
		if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || H(D) !== "river") return;
		let n = e.key === "ArrowLeft" || e.key === "h" || e.key === "H" ? -1 : e.key === "ArrowRight" || e.key === "l" || e.key === "L" ? 1 : null;
		if (n === null) return;
		let r = e.target;
		if (!(r instanceof Element)) return;
		let i = l() === "window" && r === document.body && document.querySelectorAll("main").length === 1, a = t.keyboardOwner ?? E;
		if (!i && !a?.contains(r) || [
			"h",
			"l",
			"H",
			"L"
		].includes(e.key) && i || r.closest(".turn-stats .table-scroll, input, textarea, select, [contenteditable]:not([contenteditable=\"false\"]), [role=\"tab\"], [role=\"slider\"], [role=\"spinbutton\"], [role=\"combobox\"], [role=\"listbox\"], [role=\"menu\"], [role=\"radio\"]")) return;
		let o = l() === "root" ? r.closest("[data-call-index]")?.getAttribute("data-call-index") : null, s = e.shiftKey || e.key === "H" || e.key === "L", c = o ? Number(o) : H(T).pinnedCallIndex, u = s ? gp(t.indexed.analysis.turns ?? [], c, H(ue), n) : hp(H(Se), c, H(ue), n);
		e.preventDefault(), u !== null && (i && E.querySelector(".river-scroll")?.focus({ preventScroll: !0 }), vt(u), l() === "root" && r.closest(".call-target") && fc().then(() => E.querySelector(`.call-target[data-call-index="${u}"]`)?.focus({ preventScroll: !0 })));
	}
	var en = {
		restoreView: function(e) {
			return e.session !== H(v) || o() !== H(v) ? !1 : (I(T, {
				...fp(),
				selectedItemId: e.item,
				pinnedCallIndex: e.pin
			}), I(D, e.view, !0), i({
				...i(),
				river: {
					...i().river,
					display: e.display
				}
			}), I(ne, e.scope, !0), I(O, ""), I(ee, { range: e.range }), I(k, t.indexed.analysis.modelCalls.length ? e.range ? {
				id: ++ie,
				kind: "range",
				startCallIndex: e.range[0],
				endCallIndex: e.range[1]
			} : {
				id: ++ie,
				kind: "fit"
			} : null), H(k) || I(ee, null), !0);
		},
		followLatest: function() {
			let e = H(Se)[H(Se).length - 1];
			e !== void 0 && m.includes("call") ? (I(T, {
				...H(T),
				pinnedCallIndex: e
			}), I(O, ""), I(w, H(w) + 1), I(k, {
				id: ++ie,
				kind: "recent",
				minCallSpacing: 4
			})) : _t("latest");
		}
	}, tn = EN();
	sl("resize", Tr, xt);
	var nn = L(tn);
	let rn;
	return J(nn, 20, () => m, (e) => e, (e, r) => {
		var a = bl(), s = R(a), d = (e) => {
			var i = pN();
			ru(L(i), () => H(v), (e) => {
				oS(e, {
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
						return H(ge);
					},
					onInspectCall: (e) => ht(e, !0)
				});
			}), M(i), V((e) => ad(i, e), [() => _(r)]), G(e, i);
		}, p = (e) => {
			var n = mN(), i = L(n);
			{
				let e = /* @__PURE__ */ P(() => !H(ge));
				oN(i, {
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
						St(e), mt();
					},
					onViewDetails: et,
					onShowComposition: rt
				});
			}
			M(n), V((e) => ad(n, e), [() => _(r)]), G(e, n);
		}, m = (e) => {
			var n = CN(), a = L(n), s = L(a), d = L(s), p = z(d, !0), m = B(d, 2), h = (e) => {
				{
					let n = /* @__PURE__ */ P(() => H(D) === "river"), r = /* @__PURE__ */ P(() => t.indexed.analysis.contextItems.some((e) => e.kind === "system" || e.kind === "toolDefinition"));
					uS(e, {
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
				H(D) === "river" && e(h);
			}), M(s);
			var y = B(s, 2), b = L(y), x = (e) => {
				var n = hN();
				V(() => n.disabled = c()), U("click", n, function(...e) {
					t.onCopyViewLink?.apply(this, e);
				}), G(e, n);
			};
			q(b, (e) => {
				t.onCopyViewLink && e(x);
			});
			var S = B(b, 2), C = (e) => {
				var t = gN();
				U("click", t, tt), G(e, t);
			};
			q(S, (e) => {
				H(ve) && e(C);
			});
			var w = B(S, 2), ee = (e) => {
				var t = _N();
				U("click", t, mt), G(e, t);
			};
			q(w, (e) => {
				H(ye) && e(ee);
			});
			var E = B(w, 2);
			M(y), M(a);
			var ie = B(a, 2), ae = L(ie), oe = B(ae, 2);
			M(ie);
			var se = B(ie, 2), ce = L(se), le = (e) => {
				var n = xN(), r = R(n);
				ru(r, () => H(v), (e) => {
					{
						let n = /* @__PURE__ */ P(() => H(D) === "river");
						v1(e, {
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
								return H(ue);
							},
							get callIndices() {
								return H(Se);
							},
							get pinnedCallIndex() {
								return H(T).pinnedCallIndex;
							},
							onSelectCall: vt,
							onFitAll: () => _t("fit"),
							onZoomIn: () => _t("zoom-in"),
							onZoomOut: () => _t("zoom-out")
						});
					}
				});
				var a = B(r, 2), s = L(a), c = (e) => {
					G(e, vN());
				}, d = (e) => {
					var n = bl();
					ru(R(n), () => H(v), (e) => {
						{
							let n = /* @__PURE__ */ P(() => H(D) === "river"), r = /* @__PURE__ */ P(() => f() ? u() : void 0), a = /* @__PURE__ */ P(() => l() === "window");
							lf(gM(e, {
								get indexed() {
									return t.indexed;
								},
								get preferences() {
									return i();
								},
								onPreferencesChange: te,
								get pinnedCallIndex() {
									return H(T).pinnedCallIndex;
								},
								get hoveredCallIndex() {
									return H(T).hoveredCallIndex;
								},
								get selectedItemId() {
									return H(T).selectedItemId;
								},
								get hoveredItemId() {
									return H(T).hoveredItemId;
								},
								get navigationCommand() {
									return H(k);
								},
								get isVisible() {
									return H(n);
								},
								onViewportChange: lt,
								get onNavigateAway() {
									return H(r);
								},
								onNavigationSettled: it,
								onSelectionVisibility: N,
								onHoverCall: ot,
								onPinCall: st,
								onHoverItem: bt,
								onSelectItem: St,
								onEmptyClick: wt,
								onEscape: Tt,
								get consumeUnhandledEscape() {
									return H(a);
								}
							}), (e) => I(re, e, !0), () => H(re));
						}
					}), G(e, n);
				};
				q(s, (e) => {
					o() === H(v) ? e(d, -1) : e(c);
				});
				var p = B(s, 2), m = (e) => {
					var t = yN(), n = B(L(t), 2), r = B(n, 2);
					M(t), U("click", n, () => ut(H(ye).id)), U("click", r, () => St(null)), G(e, t);
				};
				q(p, (e) => {
					H(be) && H(ye) && e(m);
				});
				var h = B(p, 2), g = (e) => {
					var n = bN();
					v7(L(n), {
						get item() {
							return H(xe);
						},
						get indexed() {
							return t.indexed;
						}
					}), M(n), lf(n, (e) => I(pe, e), () => H(pe)), V(() => ad(n, `left:${H(A)?.left ?? 12}px;top:${H(A)?.top ?? 12}px`)), G(e, n);
				};
				q(h, (e) => {
					H(xe) && H(T).selectedItemId !== H(T).hoveredItemId && e(g);
				}), M(a), G(e, n);
			}, de = (e) => {
				G(e, SN());
			};
			q(ce, (e) => {
				t.indexed.analysis.modelCalls.length > 0 ? e(le) : e(de, -1);
			}), M(se);
			var fe = B(se, 2);
			ru(L(fe), () => H(v), (e) => {
				{
					let n = /* @__PURE__ */ P(() => H(D) === "composition");
					a1(e, {
						get indexed() {
							return t.indexed;
						},
						get pinnedCallIndex() {
							return H(T).pinnedCallIndex;
						},
						get selectedItemId() {
							return H(T).selectedItemId;
						},
						get isVisible() {
							return H(n);
						},
						get scope() {
							return H(ne);
						},
						get endpointNotice() {
							return H(O);
						},
						onScopeChange: ct,
						onPinCall: st,
						onUnpinCall: Ee,
						onSelectItem: St,
						onRevealInRiver: ut,
						onViewDetails: mt,
						onFindInLifespans: dt,
						get compact() {
							return H(me);
						}
					});
				}
			}), M(fe), M(n), V((e) => {
				ad(n, e), K(p, H(Ce)), Y(E, "aria-label", H(g) ? "Clear selected item" : "Clear selected item and pinned call"), Y(E, "title", H(g) ? "Clears the selected item. The latest call stays pinned while following." : "Clears the selected item and pinned call"), E.disabled = H(T).selectedItemId === null && (H(g) || H(T).pinnedCallIndex === null), Y(ae, "aria-selected", H(D) === "river"), Y(ae, "tabindex", H(D) === "river" ? 0 : -1), Y(oe, "aria-selected", H(D) === "composition"), Y(oe, "tabindex", H(D) === "composition" ? 0 : -1), Y(se, "hidden", H(D) !== "river"), Y(fe, "hidden", H(D) !== "composition");
			}, [() => _(r)]), U("click", E, gt), U("click", ae, () => I(D, "river")), U("keydown", ae, yt), U("click", oe, () => I(D, "composition")), U("keydown", oe, yt), G(e, n);
		}, x = (e) => {
			var i = wN();
			let a;
			var o = L(i);
			{
				let e = /* @__PURE__ */ P(() => H(Se).length > 0), r = /* @__PURE__ */ P(() => H(oe) === H(v) ? nt : void 0), i = /* @__PURE__ */ P(() => f() ? "Back to latest call" : "Back to call overview");
				f7(o, {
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
						return H(T).pinnedCallIndex;
					},
					get hoveredCallIndex() {
						return H(T).hoveredCallIndex;
					},
					get hasCalls() {
						return H(e);
					},
					onClosePinnedCall: Ee,
					get onBackToCallOverview() {
						return H(r);
					},
					get backToCallOverviewLabel() {
						return H(i);
					},
					onCloseItem: () => St(null),
					onSelectItem: St,
					onPinCall: st,
					onInspectCall: ht,
					onRevealInRiver: ut
				});
			}
			M(i), V((e, t) => {
				a = rd(i, 1, "inspector-column svelte-okw1rh", null, a, {
					beside: e,
					empty: !H(ve) && !H(ye)
				}), ad(i, t);
			}, [() => h.get("details")?.column === "2", () => _(r)]), G(e, i);
		}, S = (e) => {
			var n = TN();
			ru(L(n), () => H(v), (e) => {
				_v(e, {
					get indexed() {
						return t.indexed;
					},
					get selectedItemId() {
						return H(T).selectedItemId;
					},
					get pinnedCallIndex() {
						return H(T).pinnedCallIndex;
					},
					onSelectItem: Ct,
					onHoverItem: bt,
					get findRequest() {
						return H(se);
					},
					get compact() {
						return H(me);
					}
				});
			}), M(n), V((e) => ad(n, e), [() => _(r)]), G(e, n);
		};
		q(s, (e) => {
			r === "summary" ? e(d) : r === "call" ? e(p, 1) : r === "chart" ? e(m, 2) : r === "details" ? e(x, 3) : r === "lifespans" && e(S, 4);
		}), G(e, a);
	}), M(nn), M(tn), lf(tn, (e) => E = e, () => E), V(() => rn = rd(nn, 1, "exploration-grid svelte-okw1rh", null, rn, { occupied: H(ye) !== null || H(ve) !== null })), U("keydown", tn, function(...e) {
		(l() === "root" ? Et : void 0)?.apply(this, e);
	}), G(e, tn), pt(en);
}
cl(["keydown", "click"]);
// src/lib/economics-validation.ts
var nP = /* @__PURE__ */ new Set([
	"piModelRates",
	"sourceModelRates",
	"providerReported",
	"unknown"
]), rP = /* @__PURE__ */ new Set([
	"complete",
	"partial",
	"missing",
	"unsupported"
]), iP = /* @__PURE__ */ new Set([
	"reported",
	"notReported",
	"notRetainedByPi",
	"unsupported"
]), aP = .25, oP = .5, sP = "adjacent-cache-read-share-v1", cP = 1e3;
function lP(e, t) {
	if (e !== null && (!Number.isFinite(e) || e < 0 || e > 1)) throw new $(`${t} is outside 0..1`);
}
function uP(e, t, n, r) {
	if (n === 0) {
		if (e !== null || t !== 0) throw new $(`${r} has an invalid zero denominator`);
		return;
	}
	let i = t / n;
	if (e === null || Math.abs(e - i) > Math.max(1e-12, i * 1e-9)) throw new $(`${r} disagrees with its reported token buckets`);
}
function dP(e) {
	let t = e.economics;
	if (!t || typeof t != "object") throw new $(`Call ${e.index} has no economics record`);
	if (!rP.has(t.usageCompleteness) || !rP.has(t.costCompleteness) || !iP.has(t.cacheWriteStatus)) throw new $(`Call ${e.index} has an unsupported economics status`);
	if (!Array.isArray(t.explanationCodes) || t.explanationCodes.some((e) => typeof e != "string")) throw new $(`Call ${e.index} has invalid economics explanations`);
	p2(t.promptTokens, `Call ${e.index} economics promptTokens`);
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
	]) p2(n, `Call ${e.index} ${t}`);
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
	]) lP(r, `Call ${e.index} economics ${n}`);
	if (fP(e), t.piPromptCost !== null && (!Number.isFinite(t.piPromptCost) || t.piPromptCost < 0)) throw new $(`Call ${e.index} has an invalid calculated prompt cost`);
	let i = t4(t.policyId);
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
	if (p2(a, `Call ${e.index} input`), p2(o, `Call ${e.index} cacheRead`), p2(s, `Call ${e.index} cacheWrite`), a === null || o === null || i.hasWriteRatio && s === null) throw new $(`Call ${e.index} has incomplete normalized prompt buckets`);
	if (BigInt(a) + BigInt(o) + BigInt(i.hasWriteRatio ? s : 0) !== BigInt(t.promptTokens)) throw new $(`Call ${e.index} prompt tokens disagree with normalized buckets`);
	if (uP(t.cacheReadRatio, o, t.promptTokens, `Call ${e.index} cacheReadRatio`), i.hasWriteRatio) uP(t.cacheWriteRatio, s, t.promptTokens, `Call ${e.index} cacheWriteRatio`);
	else if (t.cacheWriteRatio !== null) throw new $(`Call ${e.index} has an unsupported cache-write ratio`);
	if (i.hasFreshRatio) uP(t.freshRatio, a, t.promptTokens, `Call ${e.index} freshRatio`);
	else if (t.freshRatio !== null) throw new $(`Call ${e.index} has an unsupported fresh-input ratio`);
	if (t.costCompleteness === "complete" && t.usageCompleteness === "complete" && i.hasFreshRatio && t.piPromptCost === null) throw new $(`Call ${e.index} is missing a complete prompt cost`);
}
function fP(e) {
	let t = e.economics.cacheRatioDiscontinuity;
	if (t === null) return;
	if (!t || typeof t != "object" || !Number.isSafeInteger(t.previousCallIndex) || t.previousCallIndex < 0 || !["drop", "rise"].includes(t.direction) || !["notable", "large"].includes(t.magnitude) || t.method !== sP || !Number.isFinite(t.previousRatio) || !Number.isFinite(t.currentRatio) || !Number.isFinite(t.delta) || t.delta < aP || t.delta > 1 || t.compactionBefore !== null && typeof t.compactionBefore != "string") throw new $(`Call ${e.index} has invalid cache-ratio change data`);
	p2(t.previousPromptTokens, `Call ${e.index} previous prompt tokens`), p2(t.currentPromptTokens, `Call ${e.index} current prompt tokens`), lP(t.previousRatio, `Call ${e.index} previous cache-read ratio`), lP(t.currentRatio, `Call ${e.index} current cache-read ratio`);
	let n = Math.abs(t.currentRatio - t.previousRatio);
	if (Math.abs(n - t.delta) > Math.max(1e-12, n * 1e-9) || t.direction !== (t.currentRatio < t.previousRatio ? "drop" : "rise") || t.magnitude !== (t.delta >= oP ? "large" : "notable") || t.compactionBefore !== e.compactionBefore) throw new $(`Call ${e.index} has inconsistent cache-ratio change data`);
}
function pP(e) {
	let t = [...e].sort((e, t) => e.index - t.index);
	for (let e = 0; e < t.length; e += 1) {
		let n = t[e], r = n.economics.cacheRatioDiscontinuity;
		if (r === null) continue;
		let i = t[e - 1];
		if (!i || i.index + 1 !== n.index || r.previousCallIndex !== i.index || r.previousPromptTokens !== i.economics.promptTokens || r.currentPromptTokens !== n.economics.promptTokens || i.economics.usageCompleteness !== "complete" || n.economics.usageCompleteness !== "complete" || i.economics.policyId === null || i.economics.policyId !== n.economics.policyId || i.provider !== n.provider || i.model !== n.model || i.api !== n.api || i.economics.cacheReadRatio !== r.previousRatio || n.economics.cacheReadRatio !== r.currentRatio || (i.economics.promptTokens ?? 0) < cP || (n.economics.promptTokens ?? 0) < cP) throw new $(`Call ${n.index} has an ineligible cache-ratio change`);
	}
}
function mP(e, t) {
	if (!e || !nP.has(e.costBasis)) throw new $("Analysis has an unsupported economics cost basis");
	if (!Array.isArray(e.supportedPolicyIds)) throw new $("Analysis has invalid supported economics policies");
	f2(e.supportedPolicyIds, "economics policy ID");
	for (let t of e.supportedPolicyIds) if (!t4(t)) throw new $(`Analysis has an unsupported economics policy ${String(t)}`);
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
	if (p2(e.cacheReadPromptTokens, "Analysis cache-read prompt token total"), p2(e.cacheReadTokens, "Analysis cache-read token total"), lP(e.cacheReadRatio, "Analysis cache-read ratio"), !Array.isArray(e.explanationCodes) || e.explanationCodes.some((e) => typeof e != "string")) throw new $("Analysis has invalid economics explanations");
	for (let n of t) if (dP(n), n.economics.policyId !== null && !e.supportedPolicyIds.includes(n.economics.policyId)) throw new $(`Call ${n.index} economics policy is missing from the summary`);
	if (pP(t), e.cacheReadPromptTokens === null != (e.cacheReadTokens === null)) throw new $("Analysis has incomplete cache-read token totals");
	if (e.cacheReadPromptTokens !== null && e.cacheReadTokens !== null) {
		if (e.cacheReadRatio === null && e.cacheReadPromptTokens > 0) throw new $("Analysis is missing a cache-read ratio for covered tokens");
		uP(e.cacheReadRatio, e.cacheReadTokens, e.cacheReadPromptTokens, "Analysis cache-read ratio");
	} else if (e.cacheReadRatio !== null) throw new $("Analysis has a cache-read ratio without covered tokens");
}
// src/lib/timing-validation.ts
var hP = /* @__PURE__ */ new Set([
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
function gP(e, t) {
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
	o === "vscode-copilot-trace-spans" || o === "copilot-usage-duration" ? ((!Number.isSafeInteger(i) || i <= 0 || n.startedAtMs === null || n.recordedAtMs === null || n.recordedAtMs - n.startedAtMs !== i) && r(), c(s === null ? null : s * 1e3 / i)) : ((!Number.isSafeInteger(i) || i <= 0 || o !== "pi-message-timestamps" || !hP.has(e.api ?? "") || ![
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
var _P = /* @__PURE__ */ new Set([
	"recorded",
	"estimated",
	"apiEquivalent",
	"free",
	"unknown"
]), vP = /* @__PURE__ */ new Set([
	"recordedCost",
	"billingModeTable",
	"opencodeZeroWithListedPrice",
	"perTokenDefault",
	"failedAttempt",
	"missingTime",
	"noPrice",
	"missingUsage"
]), yP = /* @__PURE__ */ new Set([
	"documented",
	"firstObserved",
	"modelsDevCommit"
]), bP = (e) => typeof e == "number" && Number.isFinite(e) && e >= 0, xP = (e) => typeof e == "number" && Number.isSafeInteger(e) && e >= 0;
function SP(e) {
	let t = e.costAssessment, n = (t) => {
		throw new $(`Model call ${e.index} cost ${t}`);
	};
	t && _P.has(t.kind) || n("has an unknown kind"), vP.has(t.classificationRule) || n("has an unknown classification rule"), t.amount !== null && !bP(t.amount) && n("has an invalid amount"), t.kind === "unknown" != (t.amount === null) && n("amount disagrees with its kind"), t.amountHigh !== null && (!bP(t.amountHigh) || t.amount === null || t.amountHigh < t.amount) && n("has an invalid range"), t.recordedByHarness !== null && !bP(t.recordedByHarness) && n("has an invalid recorded value"), t.billingMode !== null && !["perToken", "subscription"].includes(t.billingMode) && n("has an unknown billing mode"), t.kind === "apiEquivalent" != (t.billingMode === "subscription" && t.amount !== null) && n("is API-equivalent without a subscription, or the reverse");
	let r = t.rate;
	r !== null && ((typeof r.provider != "string" || typeof r.model != "string" || typeof r.labEquivalent != "boolean" || typeof r.source != "string" || !yP.has(r.startBasis) || r.validFrom !== null && Number.isNaN(Date.parse(r.validFrom))) && n("has an invalid rate"), r.labEquivalent && t.kind !== "apiEquivalent" && n("uses a lab rate outside a subscription")), (t.kind === "estimated" || t.kind === "apiEquivalent") && r === null && n("is calculated without a rate");
}
function CP(e, t) {
	let n = () => {
		throw new $(`Session ${t} cost subtotal is inconsistent`);
	};
	e && xP(e.calls) || n();
	let { low: r, high: i, calls: a } = e;
	a === 0 ? (r !== null || i !== null) && n() : (r !== null || i !== null) && (!bP(r) || !bP(i) || i < r) && n();
}
function wP(e) {
	if (!e) throw new $("Session has no cost summary");
	if (CP(e.billed, "billed"), CP(e.apiEquivalent, "API-equivalent"), !xP(e.unknownCalls) || !xP(e.failedAttemptCalls)) throw new $("Session cost summary has invalid call counts");
	let t = e.priceData;
	if (!t || typeof t.modelsDevCommit != "string" || typeof t.modelsDevCommittedAt != "string" || t.amendmentsImportedFrom !== null && typeof t.amendmentsImportedFrom != "string") throw new $("Session cost summary has no price data source");
}
// src/lib/analysis-ordering.ts
function TP(e) {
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
	}, o = [...c0(e.contextItems)].sort(([, e], [, t]) => e.number - t.number);
	for (let [e, t] of o) a(e, t.previousId ?? void 0);
	let s = e.contextItems.filter((e) => e.kind === "unrecordedContext" && e.presence.length > 0).sort((e, t) => e.firstModelCall - t.firstModelCall);
	for (let [e, t] of s.entries()) a(t.id, s[e - 1]?.id);
	let c = new Map(e.contextItems.map((e) => [e.id, e])), l = (e, t) => (r.get(e.id) ?? 0) - (r.get(t.id) ?? 0) || e.id.localeCompare(t.id);
	for (let t of e.compactions) {
		let n = EP(t.sourceItemIds.flatMap((e) => c.get(e) ?? []), l), r = EP(e.contextItems.filter((e) => e.firstModelCall === t.beforeModelCall), l);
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
function EP(e, t) {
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
function eF(e, t, n) {
	let r = e.get(t);
	r ? r.push(n) : e.set(t, [n]);
}
function tF(e) {
	f2(e.contextItems.map((e) => e.id), "context item ID");
	let t = e.modelCalls.map((e) => e.index);
	if (new Set(t).size !== t.length) throw new $("Duplicate model-call index");
	let n = new Map(e.contextItems.map((e) => [e.id, e])), r = new Map(e.modelCalls.map((e) => [e.index, e])), i = new Map(e.modelCalls.map((e) => [e.index, new Set(e.contextItemIds)])), a = /* @__PURE__ */ new Map();
	for (let t of e.contextItems) a.set(t.id, new Map(t.tokenEstimates.map((e) => [e.profileId, e])));
	let { orderedItemIds: o, takesPlaceOf: s } = TP(e), c = new Map(o.map((e, t) => [e, t])), l = new Map(e.modelCalls.map((e) => [e.index, [...e.contextItemIds].sort((e, t) => (c.get(e) ?? 0) - (c.get(t) ?? 0))])), u = e.modelCalls[0]?.index ?? 0, d = e.modelCalls[e.modelCalls.length - 1]?.index ?? 0, f = d + 1, p = new Set(e.compactions.map((e) => e.summaryItemId)), m = new Set(e.compactions.filter((e) => e.beforeModelCall === f).map((e) => e.summaryItemId)), h = /* @__PURE__ */ new Map();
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
		f2(t.tokenEstimates.map((e) => e.profileId), `token estimate profile for item ${t.id}`);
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
			f2(t, `${e} item reference in call ${r.index}`);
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
		gx(t, g);
		for (let e of [...t.sourceItemIds, ...t.retainedItemIds]) if (!n.has(e)) throw new $(`Compaction ${t.id} references unknown item ${e}`);
		_.set(t.id, t), eF(v, t.summaryItemId, t);
		for (let e of t.sourceItemIds) eF(y, e, t);
		for (let e of t.retainedItemIds) eF(b, e, t);
	}
	let x = /* @__PURE__ */ new Map(), S = /* @__PURE__ */ new Map();
	for (let t of e.lineage) {
		if (!n.has(t.from) || !n.has(t.to)) throw new $(`Lineage references missing item ${t.from} → ${t.to}`);
		if (t.kind !== "frameworkCompaction") throw new $(`Unsupported lineage kind ${String(t.kind)}`);
		eF(x, t.from, t), eF(S, t.to, t);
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
		itemColorSlotById: hm(e.contextItems, o, l, s),
		versionByItemId: c0(e.contextItems)
	};
}
// src/lib/analysis.ts
var nF = /* @__PURE__ */ new Set([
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
function rF(e) {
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
function iF(e) {
	if (e.displayWeightUnit !== e.tokenAnalysis.chartUnit) throw new $("Chart unit disagrees with token-analysis metadata");
	if (![
		"calculatedTokens",
		"estimatedTokens",
		"unavailable"
	].includes(e.displayWeightUnit)) throw new $(`Unsupported chart unit ${String(e.displayWeightUnit)}`);
	if (v2(e), e.turns !== void 0) {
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
				if (aF(e.reportedUsageCoverage, "Turn usage"), wP(e.costSummary), ![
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
	if (mP(e.economics, e.modelCalls), e.modelCalls.forEach((t) => gP(t, e.session.callTimingBasis)), e.modelCalls.forEach(SP), wP(e.session.costSummary), e.session.reportedCostTotal !== null && (!Number.isFinite(e.session.reportedCostTotal) || e.session.reportedCostTotal < 0)) throw new $("Analysis has an invalid calculated session cost total");
	if (aF(e.session.reportedCostCoverage, "Session cost"), aF(e.session.reportedUsageCoverage, "Session usage"), e.session.reportedCostCoverage.recordedCalls === 0 && e.session.reportedCostTotal !== null) throw new $("Session cost subtotal has no recorded calls");
	if (e.session.reportedUsageCoverage.recordedCalls === 0 && e.session.reportedPromptTokens !== null) throw new $("Session prompt subtotal has no recorded calls");
}
function aF(e, t) {
	let n = e ? [
		e.recordedCalls,
		e.failedAttemptCalls,
		e.missingCalls
	] : [];
	if (n.length !== 3 || !n.every((e) => Number.isSafeInteger(e) && e >= 0)) throw new $(`${t} coverage is not a set of call counts`);
}
function oF(e) {
	return {
		...e,
		modelCalls: [...e.modelCalls].sort((e, t) => e.index - t.index),
		contextItems: e.contextItems.map((e) => {
			var t;
			return {
				...e,
				kind: (t = e.kind, nF.has(t) ? t : "other"),
				presence: [...e.presence],
				metadata: { ...e.metadata }
			};
		}),
		compactions: [...e.compactions].sort((e, t) => e.beforeModelCall - t.beforeModelCall || e.id.localeCompare(t.id)),
		lineage: [...e.lineage].sort((e, t) => e.to.localeCompare(t.to) || e.from.localeCompare(t.from) || e.kind.localeCompare(t.kind))
	};
}
function sF(e) {
	if (e.schemaVersion !== 1) throw new $(`Unsupported analysis schema ${String(e.schemaVersion)}`);
	let t = rF(e);
	return iF(t), tF(oF(t));
}
// src/lib/embed/analysis-controller.ts
function cF(e) {
	let t = {
		indexed: null,
		loading: !1,
		error: "",
		revision: 0,
		kind: null
	}, n = pf(t), r = null, i = null, a = !1;
	function o(e) {
		t = {
			...t,
			...e
		}, n.set(t);
	}
	return {
		...mf(n),
		refresh: async function() {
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
					let e = sF(i.analysis);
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
		},
		dispose: function() {
			a = !0, i?.abort(), i = null;
		}
	};
}
// src/lib/embed/EmbeddedSession.svelte
var lF = /* @__PURE__ */ W("<span aria-hidden=\"true\"></span> <span class=\"sr-only\"> </span>", 1), uF = /* @__PURE__ */ W("<button type=\"button\">Retry</button>"), dF = /* @__PURE__ */ W("<p role=\"alert\" class=\"svelte-11525tj\"> <!></p>"), fF = /* @__PURE__ */ W("<p>Analysing session…</p>"), pF = /* @__PURE__ */ W("<div class=\"embedded-session svelte-11525tj\"><header class=\"svelte-11525tj\"><button type=\"button\" class=\"follow svelte-11525tj\">Follow latest</button> <span role=\"status\" class=\"svelte-11525tj\"><!></span> <!> <!></header> <!> <!></div>"), mF = {
	hash: "svelte-11525tj",
	code: ".embedded-session.svelte-11525tj {min-width:0;padding:12px;}header.svelte-11525tj {display:flex;align-items:center;flex-wrap:wrap;gap:8px;}.follow[aria-pressed='true'].svelte-11525tj {border-color:var(--accent);background-color:var(--action);color:var(--active-text);}[role='status'].svelte-11525tj {display:inline-flex;align-items:center;color:var(--secondary);font-size:var(--text-sm);}[role='status'].svelte-11525tj:empty {position:absolute;}.status-dot.svelte-11525tj {width:0.5rem;height:0.5rem;border-radius:50%;background:var(--event-success);}.status-dot.updating.svelte-11525tj {background:var(--event-warning);}p[role='alert'].svelte-11525tj {color:var(--error);}"
};
function hF(e, t) {
	ft(t, !0), ed(e, mF);
	let n = () => _f(s, "$controller", r), [r, i] = vf(), a = X(t, "defaultVerticalScale", 3, "session"), o = X(t, "density", 3, "standard"), s = cF((e, n) => _c(() => t.loadAnalysis(e, n))), c = pf({});
	{
		let e = Sf, n = {
			labels: c,
			openThread: (e) => t.openThread?.(e)
		};
		N(ut, "setContext").set(e, n);
	}
	let l = /* @__PURE__ */ new Set(), u = 0;
	ua(() => {
		let e = n().indexed;
		if (!e || !t.resolveThreadLabels) return;
		let r = ep(Ef(e.analysis)).filter((e) => !l.has(e));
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
	let d = /* @__PURE__ */ F(_c(() => {
		let e = ap();
		return e.river.verticalScale = a(), lp(void 0, t.preferencesKey, e);
	})), f = /* @__PURE__ */ F(!0), p = /* @__PURE__ */ P(() => n().loading ? "Updating…" : "Live"), m = 0, h = 0, g = /* @__PURE__ */ F(void 0), _ = !1;
	function v(e) {
		up(e, void 0, t.preferencesKey);
	}
	function y() {
		I(f, !1), h += 1;
	}
	ua(() => {
		let e = n().revision;
		if (e !== m && (m = e, n().kind === "selection" && I(f, !0), H(f))) {
			let e = ++h;
			fc().then(() => {
				!_ && H(f) && e === h && H(g)?.followLatest();
			});
		}
	}), bf(() => (s.refresh(), () => {
		_ = !0, s.dispose();
	}));
	var b = { refresh: function() {
		s.refresh();
	} }, x = pF(), S = L(x), C = L(S), w = B(C, 2), ee = L(w), te = (e) => {
		G(e, yl("Update failed"));
	}, T = (e) => {
		var t = lF(), r = R(t);
		let i;
		var a = z(B(r, 2), !0);
		V(() => {
			i = rd(r, 1, "status-dot svelte-11525tj", null, i, { updating: n().loading }), Y(r, "title", H(p)), K(a, H(p));
		}), G(e, t);
	};
	q(ee, (e) => {
		n().error ? e(te) : (n().loading || H(f) && n().indexed) && e(T, 1);
	}), M(w);
	var E = B(w, 2), D = (e) => {
		var t = uF();
		U("click", t, () => s.refresh()), G(e, t);
	};
	q(E, (e) => {
		n().error && e(D);
	}), Eu(B(E, 2), () => "slot", !1, (e, t) => {
		Td(e, () => ({
			name: "header-end",
			class: ""
		}), void 0, void 0, void 0, "svelte-11525tj");
	}), M(S);
	var ne = B(S, 2), O = (e) => {
		var t = dF(), r = L(t, !0), i = B(r), a = (e) => {
			G(e, yl("Showing the previous analysis."));
		};
		q(i, (e) => {
			n().indexed && e(a);
		}), M(t), V(() => K(r, n().error)), G(e, t);
	};
	q(ne, (e) => {
		n().error && e(O);
	});
	var k = B(ne, 2), re = (e) => {
		lf(tP(e, {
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
	}, ie = (e) => {
		G(e, fF());
	};
	q(k, (e) => {
		n().indexed ? e(re) : n().loading && e(ie, 1);
	}), M(x), V(() => {
		Y(C, "aria-pressed", H(f)), Y(C, "title", H(f) ? "Following new calls. Select to stop following." : "Select to follow new calls.");
	}), U("click", C, () => H(f) ? y() : (I(f, !0), H(g)?.followLatest(), void 0)), G(e, x);
	var ae = pt(b);
	return i(), ae;
}
cl(["click"]);
// scripts/theme-html.ts
function gF(e) {
	let t = Object.entries(e.tokens).map(([e, t]) => `--${e}:${t};`), n = Object.entries(e.itemTypes).map(([e, t]) => `--item-type-${e}:${t};`), r = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='${e.tokens.secondary.replace("#", "%23")}' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")`;
	return `color-scheme:${e.colorScheme};${t.join("")}${n.join("")}--chevron:${r};`;
}
function _F(e = Object.values(rm), t = "html") {
	let n = t === "html" ? ":root" : ":host", r = t === "html" ? "html{background:var(--page)}" : "", i = (e) => t === "html" ? `html[data-theme="${e}"]` : `:host([data-theme="${e}"])`;
	return `${n}{${gF(rm.dark)}}${r}${e.map((e) => `${i(e.id)}{${gF(e)}}`).join("")}`;
}
// src/lib/styles/workspace.css?inline
var vF = ":root,:host{--text-xs:11px;--text-sm:12px;--text-md:13px;--text-lg:15px;--radius:8px;--control-radius:6px;--radius-small:2px;--space-1:4px;--space-2:8px;--space-3:12px;--space-4:16px;--space-5:24px;--space-6:32px;--control-padding:7px 9px;--control-size:32px;--toggle-height:30px;--toggle-padding:4px 9px;--panel-padding:15px;--panel-gap:14px}*{box-sizing:border-box}button,select{background-color:var(--surface);border:1px solid var(--control-border);color:var(--text);border-radius:var(--control-radius);padding:var(--control-padding)}button{cursor:pointer}button:where(:enabled):hover{background-color:var(--surface-raised)}button:disabled{cursor:default}button:disabled:not([aria-pressed=true]){color:var(--muted);border-color:var(--separator)}:focus-visible{outline:2px solid var(--accent);outline-offset:3px}summary:focus-visible{border-radius:var(--radius-small)}.sr-only{clip:rect(0, 0, 0, 0);white-space:nowrap;border:0;width:1px;height:1px;margin:-1px;padding:0;position:absolute;overflow:hidden}.toggle-group{flex-wrap:wrap;align-items:center;gap:5px;display:flex}.toggle-label{color:var(--text);margin-right:3px;font-weight:650}.toggle-group>button{min-height:var(--toggle-height);padding:var(--toggle-padding);border:1px solid var(--separator);background-color:var(--surface);color:var(--text);font:inherit}.toggle-group>button[aria-pressed=true]{border-color:var(--accent);background-color:var(--action);color:var(--active-text)}input{color:var(--text);background:var(--plot);border:1px solid var(--control-border)}summary{cursor:pointer}.disclosure{width:fit-content;color:var(--secondary);cursor:pointer;align-items:center;gap:7px;font-size:13px;list-style:none;display:inline-flex}.disclosure::-webkit-details-marker{display:none}.disclosure:before{content:\"\";border-top:4px solid #0000;border-bottom:4px solid #0000;border-left:6px solid;transition:transform .12s}details[open]>.disclosure:before,.disclosure[aria-expanded=true]:before{transform:rotate(90deg)}select{appearance:none;background-image:var(--chevron);background-position:right 12px center;background-repeat:no-repeat;background-size:12px 8px}@media (prefers-reduced-motion:reduce){*,:before,:after{scroll-behavior:auto!important}}", yF = {
	standard: cN,
	panel: lN
};
function bF(e, t) {
	return {
		label: ng(e),
		colour: rm[t].itemTypes[e]
	};
}
var xF = /* @__PURE__ */ new WeakMap();
function SF(e) {
	let { target: t } = e, n = xF.get(t) ?? t.attachShadow({ mode: "open" });
	if (n.hasChildNodes()) throw Error("Highwater is already mounted in this target");
	xF.set(t, n);
	let r = t.getAttribute("data-theme"), i = document.createElement("style");
	i.textContent = _F(void 0, ":host") + vF + "\n    :host { display:block; background:var(--page); color:var(--text);\n      font:14px/1.45 Inter,ui-sans-serif,system-ui,sans-serif; }\n    .highwater-embed-root { container-type:inline-size; container-name:highwater; min-width:0; }\n    .highwater-embed-root.compact { font-size:13px; --control-padding:4px 8px; --control-size:24px;\n      --toggle-height:24px; --toggle-padding:3px 8px; --panel-padding:12px; --panel-gap:10px; }\n    .highwater-embed-root.compact :is(button, select, input, summary) { font-size:12px; }\n  ";
	let a = document.createElement("div");
	a.className = e.density === "compact" ? "highwater-embed-root compact" : "highwater-embed-root", n.append(i, a);
	let o = !1;
	function s(e) {
		o || (t.dataset.theme = e, ym.setPalette(e));
	}
	s(e.theme);
	let c;
	try {
		c = wl(hF, {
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
			o || (o = !0, function(e, t) {
				let n = eu.get(e);
				return n ? (eu.delete(e), n(t)) : Promise.resolve();
			}(c), n.replaceChildren(), r === null ? t.removeAttribute("data-theme") : t.setAttribute("data-theme", r));
		}
	};
}
export { bF as contextItemPresentation, SF as mountHighwater, yF as sectionPresets };
