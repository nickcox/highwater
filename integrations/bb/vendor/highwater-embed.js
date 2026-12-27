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
var h = 1 << 24, g = 2048, _ = 4096, v = 8192, y = 16384, b = 32768, x = 1 << 25, S = 65536, C = 1 << 19, w = 1 << 28, T = 1 << 20, ee = 1 << 21, E = 1 << 22, D = 1 << 23, O = 1 << 26, te = Symbol("$state"), k = Symbol("component"), A = Symbol("legacy props"), ne = Symbol("attributes"), re = Symbol("class"), ie = Symbol("style"), ae = Symbol("text"), oe = Symbol("form reset"), se = !!globalThis.document?.contentType && /* @__PURE__ */ globalThis.document.contentType.includes("xml"), ce = {}, le = Symbol("uninitialized"), ue = "http://www.w3.org/2000/svg";
function de(e) {
	console.warn("https://svelte.dev/e/hydration_mismatch");
}
function fe(e) {
	console.warn("https://svelte.dev/e/svelte_boundary_reset_noop");
}
// node_modules/svelte/src/internal/client/dom/hydration.js
var j = !1;
function pe(e) {
	j = e;
}
var me = !1;
function he(e) {
	me = e;
}
var M;
function ge(e) {
	if (e === null) throw de(), ce;
	return M = e;
}
function _e() {
	return ge(/* @__PURE__ */ ri(M));
}
function N(e) {
	if (j) {
		if (/* @__PURE__ */ ri(M) !== null) throw de(), ce;
		M = e;
	}
}
function ve(e = 1) {
	if (j) {
		for (var t = e, n = M; t--;) n = /* @__PURE__ */ ri(n);
		M = n;
	}
}
function ye(e = !0) {
	for (var t = 0, n = M;;) {
		if (ui(n) === 8) {
			var r = _i(n) ?? "";
			if (r === "]") {
				if (t === 0) return n;
				--t;
			} else (r === "[" || r === "[!" || r.startsWith("[?") || r[0] === "[" && !isNaN(Number(r.slice(1)))) && (t += 1);
		}
		var i = /* @__PURE__ */ ri(n);
		e && gi(n), n = i;
	}
}
function be(e) {
	if (!e || ui(e) !== 8) throw de(), ce;
	return _i(e) ?? "";
}
// node_modules/svelte/src/internal/client/reactivity/equality.js
function xe(e) {
	return e === this.v;
}
function Se(e, t) {
	return e == e ? e !== t || typeof e == "object" && !!e || typeof e == "function" : t == t;
}
function Ce(e) {
	return !Se(e, this.v);
}
// node_modules/svelte/src/internal/shared/errors.js
function we(e) {
	throw Error("https://svelte.dev/e/lifecycle_outside_component");
}
function Te(e) {
	throw Error("https://svelte.dev/e/effect_update_depth_exceeded");
}
function Ee(e) {
	throw Error("https://svelte.dev/e/invalid_bundler_config");
}
function et(e) {
	throw Error("https://svelte.dev/e/svelte_boundary_reset_onerror");
}
// node_modules/svelte/src/internal/client/dom/task.js
var tt = [];
function nt() {
	var e = tt;
	tt = [], function(e) {
		for (var t = 0; t < e.length; t++) e[t]();
	}(e);
}
function rt(e) {
	if (tt.length === 0 && !fn) {
		var t = tt;
		queueMicrotask(() => {
			t === tt && nt();
		});
	}
	tt.push(e);
}
function it() {
	for (; tt.length > 0;) nt();
}
// node_modules/svelte/src/internal/client/reactivity/status.js
var at = ~(g | _);
function ot(e, t) {
	e.f = e.f & at | t;
}
function st(e) {
	e.f & 512 || e.edges === null ? ot(e, 0) : ot(e, _);
}
// node_modules/svelte/src/internal/shared/context.js
function ct(e) {
	let t = e.p;
	for (; t !== null && t.c === null;) t = t.p;
	return t?.c ?? null;
}
function P(e, t) {
	return e === null && we({ name: t }), e.c ??= new Map(ct(e) || void 0);
}
// node_modules/svelte/src/internal/client/context.js
var lt = null;
function ut(e) {
	lt = e;
}
function dt(e, t = !1, n) {
	lt = {
		p: lt,
		i: !1,
		c: null,
		e: null,
		s: e,
		x: null,
		r: xo,
		l: null
	};
}
function ft(e) {
	var t = lt, n = t.e;
	if (n !== null) {
		t.e = null;
		for (var r of n) ua(r);
	}
	return e !== void 0 && (t.x = e), t.i = !0, lt = t.p, pt(e);
}
function pt(e = {}) {
	return i(e, k, { value: !0 }), e;
}
function mt() {
	return !0;
}
// node_modules/svelte/src/internal/client/custom-renderer/state.js
var ht = null;
// node_modules/svelte/src/internal/client/reactivity/async.js
function gt(e, t, n, r) {
	r(t.map(mt() ? vt : yt));
}
function _t(e) {
	for (; e.merged !== null;) e = e.merged;
	return e;
}
/*#__NO_SIDE_EFFECTS__*/
function vt(e) {
	var t = 2 | g;
	return xo !== null && (xo.f |= C), {
		ctx: lt,
		deps: null,
		dv: null,
		edges: null,
		effects: null,
		equals: xe,
		f: t,
		fn: e,
		reactions: null,
		mv: 0,
		rv: 0,
		v: le,
		wv: 0,
		parent: xo,
		ac: null
	};
}
/*#__NO_SIDE_EFFECTS__*/
function F(e) {
	let t = /* @__PURE__ */ vt(e);
	return wo(t), t;
}
/*#__NO_SIDE_EFFECTS__*/
function yt(e) {
	let t = /* @__PURE__ */ vt(e);
	return t.equals = Ce, t;
}
function bt(e) {
	var t = e.effects;
	if (t !== null) {
		e.effects = null;
		for (var n = 0; n < t.length; n += 1) Ca(t[n]);
	}
}
function xt(e) {
	var t = xo, n = e.parent;
	if (!po && n !== null && e.v !== le && n.f & 24576) return console.warn("https://svelte.dev/e/derived_inert"), st(e), e.v;
	So(n);
	try {
		return bt(e), Ts(e);
	} finally {
		So(t);
	}
}
function St(e) {
	var t = e;
	if (Ss(t)) {
		var n = un?.records, r = n?.get(t), i = r === void 0 ? null : bs(t);
		if (r !== void 0 && _s(r.deps, r.dv, i)) {
			if (xs(i)) return;
			n.delete(t), ic(t, r);
		} else xt(t);
	}
}
function Ct(e) {
	return e;
}
function wt(e) {
	if (e.effects !== null) for (let t of e.effects) t.teardown && t.fn !== null && uc(t);
}
// node_modules/svelte/src/internal/client/reactivity/batch.js
var Tt = null, Et = null, en = null, tn = null, nn = null;
function rn(e) {
	nn = e;
}
function an(e) {
	var t = nn = {
		reverted_values: new Map(nn?.reverted_values),
		derived_cache: null,
		parent: nn
	};
	for (let [n, r] of e ?? []) t.reverted_values.set(n, r);
	return t;
}
function on(e, t) {
	for (var n = nn; n !== null; n = n.parent) {
		var r = n.reverted_values;
		if (t !== void 0) {
			var i = r.get(e);
			if (i === void 0 || i.v === cn(e)) continue;
			r.set(t, {
				v: t.v,
				wv: hs(),
				e: !1,
				assigned: !1
			});
		}
		r.delete(e), n.derived_cache?.clear();
	}
}
var sn = null;
function cn(e) {
	return (sn?.get(e) ?? e).v;
}
var ln = null, un = null, dn = null, fn = !1, pn = null, mn = null, hn = 0, gn = 0;
function _n() {
	return ++gn;
}
var vn = 1, yn = null, bn = 0, xn = [], Sn = [], Cn = class e {
	id = vn++;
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
		Et === null ? Tt = Et = this : (Et.next = this, this.prev = Et), Et = this;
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
		if (en = tn = this, this.#n !== null && this.#r.length > 0) {
			for (let e of this.#r) {
				var t = this.#n.get(e) ?? 0;
				t <= 1 ? this.#n.delete(e) : this.#n.set(e, t - 1);
			}
			this.#r.length = 0;
		}
		if (nn?.derived_cache?.clear(), this.started = !0, yn = this.id, this.#a !== null) {
			for (let [e, t] of this.#a) this.#x(e, t);
			this.#a.clear();
		}
		this.activate();
		var n = pn = [], r = [], i = mn = [];
		for (bn + 1; this.#o.length > 0;) {
			hn++ > 1e3 && (this.#C(), En());
			var a = ++bn, o = this.#d(a);
			xn.push(o), Sn.push(a);
			try {
				for (let e = 0; e < o.length; e++) {
					var s = o[e];
					s.f & 16384 || this.#m(s, n, r, a);
				}
			} catch (e) {
				let t = this.#l();
				if (t) this.#y(r), this.#y(n), this.#y(this.#o), this.#y(i);
				else {
					for (let e of this.#o) ot(e, 0);
					for (let e of i) ot(e, 0);
				}
				this.#o = [];
				for (let e of o) fr(e, 0);
				throw t || this.discard(), e;
			} finally {
				xn.pop(), Sn.pop();
			}
			if (this.#o.length > 0) {
				for (let e of r) this.#o.push(e);
				for (let e of n) this.#o.push(e);
				r.length = 0, n.length = 0;
			}
		}
		if (en = null, i.length > 0) {
			var c = e.ensure();
			for (let e of i) e.f & 6144 && c.schedule(e, _);
		}
		if (mn = pn = null, this.merge_requests !== null && this.merge_requests.size > 0) {
			let e = Array.from(this.merge_requests, _t).filter((e) => e !== this && e.linked && !e.is_fork).sort((e, t) => e.id - t.id);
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
		var p = er, m = tr;
		try {
			er = !0, ar(n, ar(r));
		} finally {
			er = p, tr = m;
		}
		this.#i?.resolve();
		var h = en;
		if (this.#n?.size || this.#o.length !== 0 && h === null || this.#C(), h !== null && nn !== null) for (let [e, t] of nn.reverted_values) h.previous.get(e)?.wv !== t.wv && nn.reverted_values.delete(e);
		return h;
	}
	#m(e, t, n, r) {
		e.wv = r - 1;
		for (var i = e.first; i !== null;) {
			var a = i.f, o = !!(a & 96);
			if (!(o && i.wv < r || a & 139264 || this.#u(i)) && i.fn !== null) {
				o ? a & 64 && (i.wv = r - 1) : a & 4 ? t.push(i) : a & 1048576 ? n.push(i) : Ss(i) && uc(i);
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
			r !== 0 && (this.#v(n, n.dv === null ? _ : r), ot(n, 0));
		}
	}
	capture(e, t, n, r = !1, i = null) {
		var a = this.previous.get(e), o = or(this, e);
		a === void 0 && ((a = o?.previous.get(e)) !== void 0 || e.v === le && e.f & 4194306 || (a = {
			v: e.v,
			wv: e.wv,
			e: (e.f & D) !== 0,
			assigned: (e.f & O) !== 0
		}), a !== void 0 && this.previous.set(e, a)), po ? on(e) : a !== void 0 && (nn?.reverted_values.set(e, a), nn?.derived_cache?.clear());
		var s = {
			v: t,
			wv: n ? e.wv : hs(),
			e: r,
			assigned: !!(e.f & 2),
			async: (e.f & E) !== 0
		};
		this.current.set(e, s), er && (tr ??= /* @__PURE__ */ new Set()).add(e), sn?.set(e, s), n && ps(), ln?.delete(e), !this.is_fork && o !== null && o.previous.set(e, s), !this.is_fork && !n && o === null && sr(e, s), n || (gn++, this.mark(e, g, i));
	}
	deactivate() {
		en = tn = un = null;
	}
	flush() {
		var e = an(this.previous);
		try {
			this.#f();
		} finally {
			hn = 0, mn = pn = dn = null, nn = e.parent, this.deactivate();
		}
	}
	discard() {
		this.#b(this.#t), this.#C(), this.#i?.resolve();
	}
	commit_writes() {}
	increment(e) {}
	decrement(e) {}
	oncommit(e) {
		(this.#e ??= /* @__PURE__ */ new Map()).set(e, rr?.size ? rr : null);
	}
	ondiscard(e) {
		(this.#t ??= /* @__PURE__ */ new Map()).set(e, rr?.size ? rr : null);
	}
	#b(e) {
		e !== null && e.size !== 0 && (gc(() => {
			for (let [n, r] of e) if (r === null) n(this);
			else {
				var t = an();
				for (let [e, n] of r) t.reverted_values.has(e) && t.reverted_values.set(e, n);
				try {
					n(this);
				} finally {
					nn = t.parent;
				}
			}
		}), e.clear());
	}
	settled() {
		return (this.#i ??= p()).promise;
	}
	static ensure() {
		if (en === null) {
			let t = en = new e();
			tn === null && !fn && rt(() => {
				t.started || t.flush();
			});
		}
		return en;
	}
	activate() {
		en = this, un = this, yn !== this.id && (yn = null);
	}
	with_view(e) {
		return un === this ? e() : dr(() => (this.activate(), e()));
	}
	get_record(e) {
		return this.records?.get(e);
	}
	mark(e, t, n = null) {
		var r = e.reactions;
		if (r !== null) for (var i = mt(), a = r.length, o = 0; o < a; o++) {
			var s = r[o], c = s.f;
			if (i || s !== xo) {
				var l = (c & g) === 0;
				if (fa && c & 131072) {
					if (!this.is_fork) {
						l && ot(s, t);
						var u = s;
						cr.size === 0 && rt(lr), cr.set(u, this);
					}
				} else if (c & 2) {
					l && ot(s, t);
					var d = s;
					ln?.delete(d), d.mv !== gn && (d.mv = gn, this.mark(d, _, n));
				} else if (l) {
					var f = s;
					c & 16 && nr !== null && (ot(f, t), nr.add(f)), n === null ? this.schedule(f, t) : (ot(f, t), n.push(f));
				}
			}
		}
	}
	schedule(e, t) {
		dn = e, tn === this || !this.started && !this.is_fork && e === _o || !this.started && !this.is_fork && this.prev === null && this.next === null && un === null ? this.#x(e, t) : (e.f & 2097152 || (t = _), this.#v(e, t));
	}
	#x(e, t) {
		e.f & 2048 || ot(e, t), this.#o.push(e);
	}
	#S(e = !1) {
		var t = this.records;
		if (t !== null) {
			this.records = null;
			for (let [n, r] of t) n.f & 16386 || (e && ic(n, r), oc(n));
		}
	}
	#C() {
		if (this.linked) {
			var e = this.prev, t = this.next;
			e === null ? Tt = t : e.next = t, t === null ? Et = e : t.prev = e, this.linked = !1, this.#S();
		}
	}
};
function wn(e) {
	return Tn(e);
}
function Tn(e) {
	var t = fn, n = un === en ? null : un;
	fn = !0;
	try {
		var r;
		for (e && (Tn(), r = e());;) {
			if (it(), en === null) return r;
			en.flush();
		}
	} finally {
		fn = t, un = n;
	}
}
function En() {
	try {
		Te();
	} catch (e) {
		aa(e, dn);
	}
}
var er = !1, tr = null, nr = null, rr = null;
function ir(e) {
	if ((e.f & 32772) != 4) return !1;
	for (var t = e.b; t !== null; t = t.parent) if (t.is_pending) return t.defer_effect(e), !0;
	return !1;
}
function ar(e, t = null) {
	var n = e.length;
	if (n === 0) return t;
	for (var r = 0; r < n;) {
		var i = e[r++];
		if (!(i.f & 24576) && !en?.is_skipped(i) && !ir(i) && Ss(i)) {
			nr = /* @__PURE__ */ new Set();
			var a = ts;
			if (uc(i), i.edges === null && i.first === null && i.nodes === null && i.teardown === null && i.ac === null && Ta(i), nr?.size > 0) {
				var o = nn;
				t !== null && an(t);
				var s = rr;
				rr = new Map(t);
				try {
					for (let e of nr) {
						if (e.f & 24576 || en?.is_skipped(e)) continue;
						let t = [e], n = e.parent;
						for (; n !== null;) nr.has(n) && (nr.delete(n), t.push(n)), n = n.parent;
						for (let e = t.length - 1; e >= 0; e--) {
							let n = t[e];
							n.f & 24576 || en?.is_skipped(n) || uc(n);
						}
					}
				} finally {
					rr = s, nr?.clear(), nn = o;
				}
			}
			if (ts !== a && en !== null && tr !== null) for (let e of tr) {
				var c = en.current.get(e);
				c !== void 0 && c.wv > a && (t ??= /* @__PURE__ */ new Map()).set(e, c);
			}
		}
		tr?.clear();
	}
	return nr = null, t;
}
function or(e, t) {
	for (var n = e.next; n !== null && (n.is_fork || !n.current.has(t));) n = n.next;
	return n;
}
function sr(e, t) {
	ps(), e.v = t.v, e.wv = t.wv, e.f = t.e ? e.f | D : e.f & ~D, e.f & 2 && (e.f |= O, st(e));
}
var cr = /* @__PURE__ */ new Map();
function lr() {
	wn(() => {
		let e = cr;
		cr = /* @__PURE__ */ new Map();
		for (let [t, n] of e) {
			let e = ur.get(t);
			t.f & 16384 || !(t.f & 10240) && (t.f & 4096 || ot(t, _), Ss(t) === !1) || vr(e);
		}
	});
}
var ur = /* @__PURE__ */ new WeakMap();
function dr(e) {
	var t = un;
	un = null;
	try {
		return e();
	} finally {
		un = t;
	}
}
function fr(e, t) {
	if (!(t !== 0 && e.f & 32 && e.wv < t)) {
		ot(e, 0);
		for (var n = e.first; n !== null;) fr(n, t), n = n.next;
	}
}
function pr(e, t) {
	return {
		f: 0,
		v: e,
		reactions: null,
		equals: xe,
		rv: 0,
		wv: 0
	};
}
/*#__NO_SIDE_EFFECTS__*/
function I(e, t) {
	let n = pr(e, t);
	return wo(n), n;
}
/*#__NO_SIDE_EFFECTS__*/
function mr(e, t = !1, n = !0) {
	let r = pr(e);
	return t || (r.equals = Ce), r;
}
function hr(e) {
	if (_o !== null) {
		var t = _o.f;
		(t & 131072 || !yo && t & 4194322) && mt() && (Co === null || !Co.has(e)) && function(e) {
			throw Error("https://svelte.dev/e/state_unsafe_mutation");
		}();
	}
}
function L(e, t, n = !1) {
	return hr(e), gr(e, t, n);
}
function gr(e, t, n = !1) {
	return _r(e, n ? xr(t) : t, mn);
}
function _r(e, t, n = null) {
	var r = e.equals(t) && !(e.f & 8388608), i = sn?.get(e);
	if (!r || i !== void 0 && (i.e || !e.equals.call(i, t))) {
		var a = Cn.ensure();
		(e.f & 67110914) == 2050 && xt(e), a.capture(e, t, r, !1, n), mt() && xo !== null && !(xo.f & 6240) && function(e) {
			vo !== null && (es ??= []).push(e);
		}(e);
	} else po && on(e);
	return t;
}
function vr(e) {
	{
		let t = e, n = e.v + 1;
		hr(t), _r(t, n, mn);
	}
}
function yr(e) {
	gr(e, e.v + 1);
}
function br(e) {
	return ((po && e.wv <= mo ? nn?.reverted_values.get(e) : void 0) ?? sn?.get(e) ?? e).v;
}
function xr(t) {
	if (typeof t != "object" || !t || te in t || k in t) return t;
	let n = l(t);
	if (n !== s && n !== c) return t;
	var r = /* @__PURE__ */ new Map(), i = e(t), o = /* @__PURE__ */ I(0), f = null, p = ss, m = (e) => {
		if (ss === p) return e();
		var t = _o, n = ss;
		bo(null), cs(p);
		var r = e();
		return bo(t), cs(n), r;
	}, h = t;
	i && r.set("length", /* @__PURE__ */ I(t.length, f));
	var g = (e, t) => m(() => {
		var e = t?.writable ? t.value : le, n = /* @__PURE__ */ I(e, f);
		try {
			n.v = xr(e);
		} catch {}
		return n;
	});
	return new Proxy(h, {
		defineProperty(e, t, n) {
			"value" in n && n.configurable !== !1 && n.enumerable !== !1 && n.writable !== !1 || function(e) {
				throw Error("https://svelte.dev/e/state_descriptors_fixed");
			}(), hr(o);
			var i = r.get(t);
			return i === void 0 ? m(() => {
				var e = /* @__PURE__ */ I(n.value, f);
				return r.set(t, e), e;
			}) : gr(i, n.value, !0), !0;
		},
		deleteProperty(e, t) {
			hr(o);
			var n = r.get(t);
			if (n === void 0) {
				var i = a(e, t);
				if (i === void 0) return !0;
				n = g(t, i), r.set(t, n);
			} else if (cn(n) === le) return po && on(n, o), !0;
			return gr(n, le), yr(o), !0;
		},
		get(e, i, o) {
			if (i === te) return t;
			var s = r.get(i);
			if (s === void 0) {
				var c = i in e, l = c ? a(e, i) : void 0;
				(!c || l?.writable || !l && _o !== null) && (s = m(() => /* @__PURE__ */ I(l ? xr(e[i]) : le, f)), r.set(i, s));
			}
			if (s !== void 0) {
				var u = U(s);
				return u === le ? Reflect.get(n, i, o) : u;
			}
			return Reflect.get(e, i, o);
		},
		getOwnPropertyDescriptor(e, t) {
			this.has?.(e, t);
			var n = Reflect.getOwnPropertyDescriptor(e, t), i = r.get(t);
			if (i === void 0 && n === void 0 && _o !== null && (i = g(t, n), r.set(t, i)), i !== void 0) {
				var a = U(i);
				if (a === le) return;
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
			if (t === te) return !0;
			var i = r.get(t), o = i === void 0 && Reflect.has(e, t);
			return i !== void 0 || (xo !== null || _o !== null) && (!o || a(e, t)?.writable) ? (i === void 0 && (i = m(() => /* @__PURE__ */ I(o ? xr(e[t]) : le, f)), r.set(t, i)), U(i) !== le || t in n) : o;
		},
		set(e, t, c, l) {
			hr(o);
			var d = r.get(t), f = a(e, t), p = d === void 0 ? f !== void 0 : cn(d) !== le;
			if (!p && f === void 0 && t in e && (!(a(n, t) ?? a(s, t))?.writable || !u(e))) return !0;
			if (i && t === "length") for (var h = c; h < cn(d); h += 1) {
				var _ = r.get(h + "");
				_ === void 0 && h in e && (_ = g(h + "", a(e, h)), r.set(h + "", _)), _ !== void 0 && gr(_, le);
			}
			if (d === void 0) (!p || f?.writable) && (d = g(t, f), gr(d, xr(c)), r.set(t, d));
			else {
				var v = m(() => xr(c));
				gr(d, v);
			}
			if (f?.set && f.set.call(l, c), !p) {
				if (i && typeof t == "string") {
					var y = r.get("length"), b = Number(t);
					Number.isInteger(b) && b >= cn(y) && gr(y, b + 1);
				}
				yr(o);
			}
			return !0;
		},
		ownKeys(e) {
			U(o);
			var t = Reflect.ownKeys(e).filter((e) => {
				var t = r.get(e);
				return t === void 0 || br(t) !== le;
			});
			for (var [n, i] of r) br(i) !== le && !d.call(e, n) && t.push(n);
			return t;
		},
		setPrototypeOf() {
			(function(e) {
				throw Error("https://svelte.dev/e/state_prototype_fixed");
			})();
		}
	});
}
function Sr(e) {
	try {
		if (typeof e == "object" && e && te in e) return e[te];
	} catch {}
	return e;
}
function Cr(e, t) {
	return Object.is(Sr(e), Sr(t));
}
// node_modules/svelte/src/internal/client/dom/operations.js
var wr, Tr = Ee, Er = Ee;
function ei() {
	return document.createTextNode("");
}
function ti() {
	return document.createTextNode("");
}
/*@__NO_SIDE_EFFECTS__*/
function ni(e) {
	return Tr.call(e);
}
/*@__NO_SIDE_EFFECTS__*/
function ri(e) {
	return Er.call(e);
}
function R(e, t) {
	if (!j) return /* @__PURE__ */ ni(e);
	var n = /* @__PURE__ */ ni(M);
	if (n === null) n = mi(M, ei());
	else if (t && ui(n) !== 3) {
		var r = ei();
		return hi(n, r), ge(r), r;
	}
	return t && li(n), ge(n), n;
}
function z(e, t = !1) {
	if (!j) {
		var n = /* @__PURE__ */ ni(e);
		return n instanceof Comment && _i(n) === "" ? /* @__PURE__ */ ri(n) : n;
	}
	if (t) {
		if (ui(M) !== 3) {
			var r = ei();
			return M && hi(M, r), ge(r), r;
		}
		li(M);
	}
	return M;
}
function B(e, t = !1) {
	if (!j) return /* @__PURE__ */ ni(e);
	var n = R(e, t);
	return N(e), n;
}
function V(e, t = 1, n = !1) {
	let r = j ? M : e;
	for (var i; t--;) i = r, r = /* @__PURE__ */ ri(r);
	if (!j) return r;
	if (n) {
		if (ui(r) !== 3) {
			var a = ei();
			return r === null ? i && function(e, t) {
				e.after(t);
			}(i, a) : hi(r, a), ge(a), a;
		}
		li(r);
	}
	return ge(r), r;
}
function ii() {
	return rr !== null && (xo.f & b) !== 0;
}
function ai(e, t, n) {
	return t == null || t === "http://www.w3.org/1999/xhtml" ? n ? document.createElement(e, { is: n }) : document.createElement(e) : n ? document.createElementNS(t, e, { is: n }) : document.createElementNS(t, e);
}
function oi() {
	return document.createDocumentFragment();
}
function si(e = "") {
	return document.createComment(e);
}
function ci(e, t, n = "") {
	if (t.startsWith("xlink:")) e.setAttributeNS("http://www.w3.org/1999/xlink", t, n);
	else return e.setAttribute(t, n);
}
function li(e) {
	if (e.nodeValue.length < 65536) return;
	let t = e.nextSibling;
	for (; t !== null && ui(t) === 3;) t.remove(), e.nodeValue += t.nodeValue, t = e.nextSibling;
}
function ui(e) {
	if (e != null) return e.nodeType;
}
function di(e) {
	return e.nodeName;
}
function fi(e) {
	return e.lastChild;
}
function pi(e) {
	return e.parentNode;
}
function mi(e, t) {
	return e.appendChild(t);
}
function hi(e, t) {
	e.before(t);
}
function gi(e) {
	e.remove();
}
function _i(e) {
	return e.nodeValue;
}
function vi(e, t) {
	e.value = t ?? "";
}
function yi(e, t) {
	e.checked = t;
}
function bi(e, t) {
	let n = e.value;
	e.defaultValue = t, e.value = n;
}
function xi(e, t) {
	let n = e.checked;
	e.defaultChecked = t, e.checked = n;
}
function Si(e, t) {
	return e.getAttribute(t);
}
function Ci(e, t) {
	e.removeAttribute(t);
}
function wi(e, t) {
	return e.hasAttribute(t);
}
function Ti(e, t) {
	return document.importNode(e, t);
}
function Ei(e, t, n, r) {
	e.addEventListener(t, n, r);
}
function ea(e, t, n, r) {
	e.removeEventListener(t, n, r);
}
function ta(e, t, n, r) {
	e.style.setProperty(t, n, r);
}
function na(e, t) {
	e.style.removeProperty(t);
}
function ra(e, t, n) {
	e.classList.toggle(t, n);
}
// node_modules/svelte/src/internal/client/error-handling.js
function ia(e) {
	var t = xo;
	if (t === null) return e;
	if (!(t.f & 32768) && !(t.f & 4)) throw e;
	aa(e, t);
}
function aa(e, t) {
	if (e === ce) throw e;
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
function oa(e) {
	xo === null && (_o === null && function(e) {
		throw Error("https://svelte.dev/e/effect_orphan");
	}({ rune: e }), function(e) {
		throw Error("https://svelte.dev/e/effect_in_unowned_derived");
	}()), po && function(e) {
		throw Error("https://svelte.dev/e/effect_in_teardown");
	}({ rune: e });
}
function sa(e, t) {
	var n = xo;
	n !== null && n.f & 8192 && (e |= v);
	var r = {
		ctx: lt,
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
		r: ht
	}, i = r;
	if (e & 4) pn === null ? Cn.ensure().schedule(r, g) : pn.push(r);
	else if (t !== null) {
		try {
			uc(r);
		} catch (e) {
			throw Ca(r), e;
		}
		i.edges === null && i.teardown === null && i.nodes === null && i.first === i.last && !(i.f & 524288) && (i = i.first, e & 16 && e & 65536 && i !== null && (i.f |= S));
	}
	if (i !== null && (i.parent = n, n !== null && function(e, t) {
		var n = t.last;
		n === null ? t.last = t.first = e : (n.next = e, e.prev = n, t.last = e);
	}(i, n), _o !== null && _o.f & 2 && !(e & 64))) {
		var a = _o;
		(a.effects ??= []).push(i);
	}
	return r;
}
function ca(e) {
	let t = sa(0, null);
	return ot(t, 0), t.teardown = e, t;
}
function la(e) {
	oa("$effect");
	var t = xo.f;
	if (!_o && t & 32 && lt !== null && !lt.i) {
		var n = lt;
		(n.e ??= []).push(e);
	} else return ua(e);
}
function ua(e) {
	return sa(4, e);
}
function da(e) {
	return oa("$effect.pre"), sa(0, e);
}
var fa = !1;
function pa(e) {
	Cn.ensure();
	let t = sa(64 | C, e);
	return (e = {}) => new Promise((n) => {
		e.outro ? Ea(t, () => {
			Ca(t), n(void 0);
		}) : (Ca(t), n(void 0));
	});
}
function ma(e) {
	return sa(4, e);
}
function ha(e, t = 0) {
	return sa(t, e);
}
function H(e, t = [], n = [], r = []) {
	gt(r, t, n, (t) => {
		sa(0, () => {
			e(...t.map(U));
		});
	});
}
function ga(e, t = 0) {
	return sa(16 | t, e);
}
function _a(e, t = 0) {
	return sa(h | t, e);
}
function va(e) {
	return sa(32 | C, e);
}
function ya(e) {
	var t = e.teardown;
	if (t !== null) {
		e.teardown = null;
		let n = po, r = mo, i = nn, a = _o;
		ho(!0), bo(null);
		try {
			t.call(null);
		} catch (t) {
			aa(t, e.parent);
		} finally {
			ho(n, r), rn(i), bo(a);
		}
	}
}
function ba(e, t = !1, n = null) {
	var r = n === null ? e.first : n.next;
	for (n === null && (e.first = e.last = null); r !== null;) {
		var i = r.next;
		r.f & 64 ? (n !== null && Ta(r), Sa(r)) : Ca(r, t), r = i;
	}
}
function xa(e) {
	for (var t = e.first; t !== null;) {
		var n = t.next;
		t.f & 64 ? (Ta(t), Sa(t)) : t.f & 32 || Ca(t), t = n;
	}
}
function Sa(e) {
	e.parent = e.prev = e.next = null, function(e) {
		for (let t = Sn.length - 1; t >= 0; t--) e.wv >= Sn[t] && xn[t].push(e);
	}(e);
}
function Ca(e, t = !0) {
	var n = !1;
	try {
		t && e.nodes !== null && e.nodes.end !== null && (wa(e.nodes.start, e.nodes.end), n = !0), e.f |= x, ba(e, t && !n), lc(e);
		var r = e.nodes && e.nodes.t;
		if (r !== null) for (let e of r) e.stop();
		ya(e);
	} finally {}
	e.f ^= x, e.f |= y;
	var i = e.parent;
	i !== null && i.first !== null && Ta(e), e.next = e.prev = e.teardown = e.ctx = e.deps = e.dv = e.edges = e.fn = e.nodes = e.ac = e.b = e.r = null;
}
function wa(e, t) {
	for (; e !== null;) {
		var n = e === t ? null : /* @__PURE__ */ ri(e);
		gi(e), e = n;
	}
}
function Ta(e) {
	var t = e.parent, n = e.prev, r = e.next;
	n !== null && (n.next = r), r !== null && (r.prev = n), t !== null && (t.first === e && (t.first = r), t.last === e && (t.last = n));
}
function Ea(e, t, n = !0) {
	var r = [];
	e.f |= 256, eo(e, r, !0);
	var i = () => {
		n && Ca(e), t && t();
	}, a = r.length;
	if (a > 0) {
		var o = nn, s = () => {
			if (!--a) {
				var e = nn;
				try {
					o && (o.derived_cache?.clear(), rn(o)), i();
				} finally {
					o && rn(e);
				}
			}
		};
		for (var c of r) c.out(s);
	} else i();
}
function eo(e, t, n) {
	if (!(e.f & 8192)) {
		e.f ^= v;
		var r = e.nodes && e.nodes.t;
		if (r !== null) for (let e of r) (e.is_global || n) && t.push(e);
		for (var i = e.first; i !== null;) {
			var a = i.next;
			if (!(i.f & 268435520)) {
				var o = !!(i.f & 65536) || !!(i.f & 32) && !!(e.f & 16);
				eo(i, t, o ? n : !1);
			}
			i = a;
		}
	}
}
function to(e) {
	if (e.f & 8448) {
		var t = (e.f & w) === 0;
		t && (e.f &= -257), no(e, !0, t);
	}
}
function no(e, t, n) {
	e.f &= ~v, e.f & 6144 && Cn.ensure().schedule(e, _);
	for (var r = e.first; r !== null;) {
		var i = r.next, a = !!(r.f & 65536) || !!(r.f & 32);
		r.f & 268435776 || no(r, a ? t : !1, n), r = i;
	}
	var o = e.nodes && e.nodes.t;
	if (n && o !== null) for (let e of o) (e.is_global || t) && e.in();
}
function ro(e, t) {
	if (e.nodes) try {
		for (var n = e.nodes.start, r = e.nodes.end; n !== null;) {
			var i = n === r ? null : /* @__PURE__ */ ri(n);
			mi(t, n), n = i;
		}
	} finally {}
}
// node_modules/svelte/src/internal/client/legacy.js
var io = null;
// node_modules/svelte/src/internal/client/dom/elements/misc.js
function ao(e, t) {
	if (t) {
		let t = document.body;
		e.autofocus = !0, rt(() => {
			document.activeElement === t && e.focus();
		});
	}
}
var oo = !1;
function so() {
	oo || (oo = !0, Ei(document, "reset", (e) => {
		if (!(e.target instanceof HTMLFormElement)) return;
		let t = e.target;
		Promise.resolve().then(function n() {
			if (e.eventPhase !== Event.NONE) setTimeout(n);
			else if (!e.defaultPrevented) {
				var r = Reflect.get(HTMLFormElement.prototype, "elements", t);
				for (let e of r) e[oe]?.();
			}
		});
	}, { capture: !0 }));
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/shared.js
function co(e) {
	var t = _o, n = xo;
	bo(null), So(null);
	try {
		return e();
	} finally {
		bo(t), So(n);
	}
}
function lo(e, t, n, r = n) {
	e.addEventListener(t, () => co(n));
	let i = e[oe];
	e[oe] = i ? () => {
		i(), r(!0);
	} : () => r(!0), so();
}
function uo(e, t) {
	return typeof t == "object" && t ? e.some((e) => e === t || Sr(e) === t) : e.includes(t);
}
function fo(t, n) {
	if (e(t) && n.some((e) => typeof e == "object" && !!e)) {
		var r = /* @__PURE__ */ new Map();
		for (var i of t) {
			var a = Sr(i);
			a !== i && r.set(a, i);
		}
		for (var o = 0; o < n.length; o++) n[o] = r.get(n[o]) ?? n[o];
	}
	return xr(n);
}
// node_modules/svelte/src/internal/client/runtime.js
var po = !1, mo = 0;
function ho(e, t = ts) {
	po = e, mo = t;
}
var go = {
	v: void 0,
	wv: 0,
	e: !1,
	assigned: !1
}, _o = null, vo = null, yo = !1;
function bo(e) {
	_o = e;
}
var xo = null;
function So(e) {
	xo = e;
}
var Co = null;
function wo(e) {
	_o !== null && (_o.f & 2097152 || _o.f & 2) && (Co ??= /* @__PURE__ */ new Set()).add(e);
}
var To = null, Eo = null, es = null, ts = 1, ns = [], rs = 1, is = 1;
function as() {
	return is - rs - (To === null ? 0 : To.length);
}
var os = 0, ss = 0;
function cs(e) {
	ss = e;
}
var ls = 0, us = null, ds = 0, fs = 0;
function ps() {
	(ls !== 0 || sn !== null) && (us?.clear(), fs++, ds = _n());
}
function ms() {
	ls = 0, us = null;
}
function hs(e = !1) {
	return e || ps(), ++ts;
}
function gs(e) {
	return sn === null ? (St(e), e.wv) : e.f & 2 ? Ct(e).wv : (sn.get(e) ?? e).wv;
}
function _s(e, t, n = null) {
	if (e !== null) {
		ls !== 0 && sn !== null && (ls += t.length) > 1e5 && (us ??= /* @__PURE__ */ new Map());
		for (var r = 0; r < t.length; r++) {
			var i = gs(e[r]);
			if (xs(n)) return !0;
			if (i !== t[r]) return !1;
		}
	}
	return !0;
}
function vs(e, t, n = null, r = null) {
	if (e !== null) for (var i = 0; i < e.length; i++) {
		if (xs(n)) return !1;
		var a = e[i];
		if (a.f & 2) {
			var o = a;
			if (sn === null ? St(a) : o = Ct(a), xs(n)) return !1;
			if (o.wv > t) {
				if (o === a ? a.f & 67108864 : !("dv" in o)) return !0;
				if (r === null) r = /* @__PURE__ */ new Set();
				else if (r.has(o)) continue;
				if (vs(o.deps, t, n, r)) return !0;
				r.add(o);
			}
		} else if (gs(a) > t) return !0;
	}
	return !1;
}
function ys(e) {
	return !!(e.f & 4194320) && un?.get_record(e) || e;
}
function bs(e) {
	var t = e.f & 2 ? e.parent : e;
	return xs(t) ? null : t;
}
function xs(e) {
	return e !== null && !!(e.f & 16384);
}
function Ss(e) {
	var t = e.f;
	if (!(t & 6144)) return !1;
	if ((t & 67110912) == 2048) return !0;
	var n = bs(e);
	if (t & 67108864) {
		if (vs(e.deps, e.wv, n)) return !0;
	} else {
		var r = ys(e), i = r.deps, a = r.dv;
		if (a === null) return !0;
		if (ls !== 0 && (t & 514) == 2 && sn === null) {
			var o = e, s = ds;
			if (o.mv === s) return !1;
			if (!_s(i, a, n)) return !0;
			s === ds && !xs(n) && (o.mv = s);
		} else if (!_s(i, a, n)) return !0;
	}
	return xs(n) || t & 512 && ot(e, 0), !1;
}
function Cs(e, t, n, r = g) {
	var i = e.reactions;
	if (i !== null && !(Co !== null && Co.has(e))) for (var a = 0; a < i.length; a++) {
		var o = i[a];
		if (o.f & 2) {
			var s = o;
			if (s.mv === n) continue;
			s.mv = n, Cs(s, t, n, _);
		} else t === o && Cn.ensure().schedule(t, r);
	}
}
var ws = null;
function Ts(e) {
	var t = To, n = rs, r = Eo, i = es, a = _o, o = vo, s = Co, c = lt, l = yo, u = ss, d = e.f, f = e.deps;
	rs = is, es = Eo = To = null, _o = d & 96 ? null : e, Co = null, vo = e, ut(e.ctx), yo = !1, ss = ++os;
	var p = ws;
	ws = null;
	try {
		e.f |= ee;
		var m = (0, e.fn)();
		if (e.f |= b, ec(e, d, m, !1), es !== null && mt() && !yo && is > rs && !(e.f & 6146)) for (var h = _n(), g = 0; g < es.length; g++) Cs(es[g], e, h);
		return es !== null && a !== null && a === o && a !== e && (i === null ? i = es : i.push(...es)), m;
	} catch (t) {
		var _ = t;
		try {
			_ = ia(t);
		} finally {
			ec(e, d, _, _ === t);
		}
		return _;
	} finally {
		ws?.signal, To !== null && Es(To, To.length), f !== null && Es(f, as()), e.f ^= ee, is = rs, rs = n, To = t, Eo = r, es = i, _o = a, vo = o, Co = s, ut(c), yo = l, ss = u, ws = p;
	}
}
function Es(e, t) {
	if (rs === 1) for (let n = 0; n < t; n++) e[n].rv = 0;
	else for (let n = t - 1; n >= 0; n--) e[n].rv = ns.pop();
}
function ec(e, t, n, r) {
	var i = e.deps, a = is - rs, o = e.dv;
	if (!(e.f & 16384)) {
		if (t & 2 && po) pc(i, a, t, n, r);
		else if (t & 2 && sn === null && Tt !== null && Tt.next !== null && rc(e, t), To === null && sn === null && o !== null && a === i?.length && e.edges === i && !(t & 4194320)) {
			for (var s = 0; s < a; s++) o[s] = i[s].wv;
			o.length !== a && (o.length = a), t & 2 && tc(e, n, r);
		} else nc(e, t, a, n, r);
	}
}
function tc(e, t, n) {
	var r = e.f & ~O;
	(n || r & 8388608 || !e.equals(t)) && (e.v = t, e.wv = hs(!0), r = n ? r | D : r & ~D), e.f = r, st(e);
}
function nc(e, t, r, i, a) {
	var o = !(t & 4194304) && (t & 32784) != 32784 ? !1 : un !== null && un === en, s = e.deps, c = s, l = as();
	(To !== null || l !== s?.length) && (c = l === 0 ? To : s.slice(0, l).concat(To ?? []));
	var u = (!o && sn === null ? e.dv : Eo) ?? [];
	if (sn === null) for (var d = 0; d < r; d++) u[d] = c[d].wv;
	else for (d = 0; d < r; d++) {
		var f = c[d];
		f.f & 2 ? u[d] ??= -1 : u[d] = (sn.get(f) ?? f).wv;
	}
	if (sn !== null && t & 2) {
		var p = e, m = sn.get(p);
		for (o = m !== void 0 && m.wv !== p.wv, d = 0; !o && d < r; d++) f = c[d], o = u[d] !== f.wv || !!(f.f & 6144);
		o || rc(p, t);
	}
	u.length !== r && (u.length = r);
	var h = o || ac(e), g = _o !== null && !yo && !!(e.f & 512), _ = e.edges;
	if (o && _ !== null) {
		if (To !== null) {
			e.edges = _ = _.slice();
			for (f of To) n.call(_, f) || (_.push(f), g && (f.reactions ??= []).push(e));
		}
	} else if (!h && _ === s) {
		if (_ !== null) for (d = l; d < _.length; d++) cc(e, _[d]);
		if (g && To !== null) for (f of To) (f.reactions ??= []).push(e);
		e.edges = c;
	} else {
		var v = new Set(c);
		if (h) for (var y = Tt; y !== null; y = y.next) for (f of y.records?.get(e)?.deps ?? []) v.add(f);
		var b = h ? Array.from(v) : c;
		for (f of _ ?? []) v.delete(f) || cc(e, f);
		if (g) for (f of v) (f.reactions ??= []).push(e);
		e.edges = b;
	}
	if (o) {
		var x = un;
		(x.records ??= /* @__PURE__ */ new Map()).set(e, t & 2 ? {
			deps: c,
			dv: u,
			v: i,
			e: a,
			wv: function(e, t, n, r) {
				return e.wv;
			}(e, x, i, a),
			ac: ws
		} : {
			deps: c,
			dv: u,
			ac: ws
		});
	} else e.deps = c, e.dv = u, t & 2 && (tc(e, i, a), un?.records?.delete(e));
}
function rc(e, t) {
	var n = e.dv;
	if (!(n === null || n.length === 0 || t & 67108864)) for (var r, i = Tt; i !== null; i = i.next) i !== un && !i.records?.has(e) && (r ??= {
		deps: e.deps,
		dv: n.slice(),
		v: e.v,
		wv: e.wv,
		e: (t & D) !== 0
	}, (i.records ??= /* @__PURE__ */ new Map()).set(e, r));
}
function ic(e, t) {
	if (e.deps = t.deps, e.dv = e.f & 2 ? t.dv.slice() : t.dv, e.f & 2) {
		var n = e;
		n.v = t.v, n.wv = t.wv, n.f = (t.e ? n.f | D : n.f & ~D) & ~O, st(n);
	}
	e.ac = t.ac ?? null, t.ac = null;
}
function ac(e) {
	for (var t = Tt; t !== null; t = t.next) if (t.records?.has(e)) return !0;
	return !1;
}
function oc(e) {
	var t = e.edges, r = e.deps;
	if (!(t === r || ac(e))) {
		for (var i of t) r !== null && n.call(r, i) || cc(e, i);
		e.edges = r;
	}
}
function sc(e, t) {
	var r = e.reactions ??= [];
	n.call(r, t) || r.push(t);
}
function cc(e, r) {
	let i = r.reactions;
	if (i !== null) {
		var a = t.call(i, e);
		if (a !== -1) {
			var o = i.length - 1;
			o === 0 ? i = r.reactions = null : (i[a] = i[o], i.pop());
		}
	}
	if (i === null && r.f & 2 && (To === null || !n.call(To, r))) {
		var s = r;
		s.f & 512 && (s.f ^= 512, ln?.delete(s)), s.v !== le && st(s), function(e) {
			if (e.effects !== null) for (let t of e.effects) (t.teardown || t.f & 0x8000000) && (t.teardown?.(), t.fn !== null && (t.teardown = f), lc(t), ba(t));
		}(s), lc(s);
	}
}
function lc(e) {
	var t = e.edges;
	if (t !== null) for (var n = 0; n < t.length; n++) cc(e, t[n]);
}
function uc(e) {
	var t = e.f;
	if (!(t & 16384)) {
		ot(e, 0);
		var n = xo;
		xo = e;
		try {
			if (t & 16777232 ? xa(e) : ba(e), ya(e), e.f & 16384) return;
			var r = Ts(e);
			e.teardown = typeof r == "function" ? r : null, t & 96 || (e.wv = ts);
		} finally {
			xo = n;
		}
	}
}
async function dc() {
	await Promise.resolve(), wn();
}
function U(e) {
	var t = e.f, r = !!(t & 2), i = !1;
	io?.add(e);
	var a = null, o = !1;
	if (_o !== null && !yo && !(xo !== null && xo.f & 16384) && (Co === null || !Co.has(e))) {
		i = r && !(e.f & 512) && !!(_o.f & 512);
		var s = _o.deps;
		if (_o.f & 2097152) e.rv < rs && (rs !== 1 && ns.push(e.rv), e.rv = is++, To === null ? (s === null || s[e.rv - rs] !== e) && (To = [e]) : To.push(e)), o = !0;
		else {
			a = _o;
			var c = _o.edges;
			c !== null && n.call(c, e) || (_o.edges = c === null ? [e] : [...c, e]), sc(e, _o);
		}
	}
	if (po) {
		var l = mc(e);
		if (l !== void 0) {
			if (l.e) throw l.v;
			return l.v;
		}
	}
	var u;
	if (r) {
		var d = e, f = !(t & 32768) && d.edges === null;
		if (i && (d.f |= 512), !(t & 512) && !f) {
			var p = ls === 0;
			p && (ls = 1, ds = _n());
			try {
				sn === null ? St(d) : u = Ct(d);
			} finally {
				p && ms(), i && (wt(d), fc(d));
			}
		} else sn === null ? St(d) : u = Ct(d);
		if (u !== void 0 && o) {
			var m = e.rv - rs, h = Eo ??= Array(m + 1), g = h[m];
			g === void 0 ? h[m] = u.wv : g !== u.wv && (h[m] = -1);
		}
	} else sn !== null && (u = sn.get(e));
	if (a !== null && function(e, t, r) {
		var i = ys(e), a = i.deps;
		i.dv === null || a !== null && n.call(a, t) || (i.deps = a === null ? [t] : [...a, t], i.dv.push(r));
	}(a, e, u === void 0 ? e.wv : u.wv), u !== void 0 && u !== e) {
		if (u.e) throw u.v;
		return u.v;
	}
	if (e.f & 8388608) throw e.v;
	return e.v;
}
function fc(e) {
	if (e.f |= 512, e.edges !== null) for (let t of e.edges) sc(t, e), t.f & 2 && !(t.f & 512) && (wt(t), fc(t));
}
function pc(e, t, n, r, i) {
	for (var a = 0, o = as(), s = 0; s < t; s++) {
		var c = s < o ? e[s] : To[s - o];
		a = Math.max(a, hc(c));
	}
	go = {
		v: r,
		wv: a,
		e: i,
		assigned: (n & O) !== 0
	};
}
function mc(e) {
	var t = e.wv > mo ? void 0 : nn?.reverted_values.get(e);
	if (!(e.f & 2)) return t;
	var n = e, r = (nn ?? an()).derived_cache ??= /* @__PURE__ */ new Map(), i = r.get(n);
	if (i !== void 0) return i;
	var a = t ?? sn?.get(n), o = a === void 0 ? (n.f & O) !== 0 : a.assigned, s = a === void 0 && !o ? n.dv : null, c = n.deps ?? [], l = o || s !== null, u = s?.length ?? c.length;
	a ??= {
		v: n.v,
		wv: n.wv,
		e: (n.f & D) !== 0,
		assigned: (n.f & O) !== 0
	};
	for (var d = 0; l && d < u; d++) {
		var f = hc(c[d]);
		l = s === null ? f <= a.wv : f === s[d];
	}
	return l ? i = a : (xt(n), i = go, a.wv < i.wv && !a.e && !i.e && n.equals.call(a, i.v) && (i.wv = a.wv)), r.set(n, i), i;
}
function hc(e) {
	return (mc(e) ?? sn?.get(e) ?? e).wv;
}
function gc(e) {
	var t = yo;
	try {
		return yo = !0, e();
	} finally {
		yo = t;
	}
}
function _c(e) {
	if (!(typeof e != "object" || !e || e instanceof EventTarget)) {
		if (te in e) vc(e);
		else if (!Array.isArray(e)) for (let t in e) {
			let n = e[t];
			typeof n == "object" && n && te in n && vc(n);
		}
	}
}
function vc(e, t = /* @__PURE__ */ new Set()) {
	if (typeof e == "object" && e && !(e instanceof EventTarget) && !t.has(e)) {
		t.add(e), e instanceof Date && e.getTime();
		for (let n in e) try {
			vc(e[n], t);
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
function yc(e) {
	return e.endsWith("capture") && e !== "gotpointercapture" && e !== "lostpointercapture";
}
var bc = [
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
function xc(e) {
	return bc.includes(e);
}
var Sc = /* @__PURE__ */ "allowfullscreen.async.autofocus.autoplay.checked.controls.default.disabled.formnovalidate.indeterminate.inert.ismap.loop.multiple.muted.nomodule.novalidate.open.playsinline.readonly.required.reversed.seamless.selected.webkitdirectory.defer.disablepictureinpicture.disableremoteplayback".split("."), Cc = {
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
function wc(e) {
	return e = e.toLowerCase(), Cc[e] ?? e;
}
[...Sc];
var Tc = ["touchstart", "touchmove"];
function Ec(e) {
	return Tc.includes(e);
}
var el = [
	"textarea",
	"script",
	"style",
	"title"
], tl = Symbol("events"), nl = Symbol("propagation stopped at"), rl = /* @__PURE__ */ new Set(), il = /* @__PURE__ */ new Set();
function al(e, t, n, r = {}) {
	var i = ht != null;
	function a(...e) {
		if (i) return co(() => n?.apply(this, e));
		var a = e[0];
		if (r.capture || fl.call(t, a), r.capture || a[nl] !== t) return co(() => n?.call(this, a));
	}
	return Ei(t, e, a, r), a;
}
function ol(e, t, n, r, i) {
	var a = {
		capture: r,
		passive: i
	}, o = al(e, t, n, a);
	ht == null && (t === document.body || t === window || t === document || t instanceof HTMLMediaElement) && ca(() => {
		ea(t, e, o, a);
	});
}
function W(e, t, n) {
	(t[tl] ??= {})[e] = n;
}
function sl(e) {
	for (var t = 0; t < e.length; t++) rl.add(e[t]);
	for (var n of il) n(e);
}
var cl = /* @__PURE__ */ new Map();
function ll(e) {
	var t = /* @__PURE__ */ new Set(), n = (n) => {
		for (var r = 0; r < n.length; r++) {
			var i = n[r];
			if (!t.has(i)) {
				t.add(i);
				var a = Ec(i);
				for (let t of [e, document]) {
					var o = cl.get(t);
					o === void 0 && (o = /* @__PURE__ */ new Map(), cl.set(t, o));
					var s = o.get(i);
					s === void 0 ? (t.addEventListener(i, fl, { passive: a }), o.set(i, 1)) : o.set(i, s + 1);
				}
			}
		}
	};
	return n(r(rl)), il.add(n), () => {
		for (var r of t) for (let t of [e, document]) {
			var i = cl.get(t), a = i.get(r);
			--a == 0 ? (t.removeEventListener(r, fl), i.delete(r), i.size === 0 && cl.delete(t)) : i.set(r, a);
		}
		il.delete(n);
	};
}
var ul = null, dl = !1;
function fl(e) {
	var t = this, n = e.cancelBubble;
	if (!(n && e[nl] === t)) {
		n || delete e[nl];
		var r = t.ownerDocument, a = e.type, o = e.composedPath?.() || [], s = o[0] || e.target;
		ul = e, dl || (dl = !0, setTimeout(() => {
			dl = !1, ul = null;
		}));
		var c = 0, l = ul === e && e[tl];
		if (l) {
			var u = o.indexOf(l);
			if (u !== -1 && (t === document || t === window)) {
				e[tl] = t;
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
			var f = _o, p = xo;
			bo(null), So(null);
			try {
				for (var m, h = []; s !== null && s !== t;) {
					try {
						var g = s[tl]?.[a];
						g == null || s.disabled && e.target !== s || g.call(s, e);
					} catch (e) {
						m ? h.push(e) : m = e;
					}
					if (e.cancelBubble) {
						n || (e[nl] = t);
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
				s = null, e[tl] = t, delete e.currentTarget, bo(f), So(p);
			}
		}
	}
}
// node_modules/svelte/src/internal/client/dom/reconciler.js
var pl = globalThis?.window?.trustedTypes && /* @__PURE__ */ globalThis.window.trustedTypes.createPolicy("svelte-trusted-html", { createHTML: (e) => e });
function ml(e) {
	var t, n = ai("template");
	return function(e, t) {
		e.innerHTML = t;
	}(n, (t = e.replaceAll("<!>", "<!---->"), pl?.createHTML(t) ?? t)), n.content;
}
// node_modules/svelte/src/internal/client/dom/template.js
function hl(e, t) {
	var n = xo;
	n.nodes === null && (n.nodes = {
		start: e,
		end: t,
		a: null,
		t: null
	});
}
/*#__NO_SIDE_EFFECTS__*/
function G(e, t) {
	var n = !!(t & 1), r, i = !e.startsWith("<!>");
	return () => {
		if (j) return hl(M, null), M;
		r === void 0 && (r = ml(i ? e : "<!>" + e), n || (r = /* @__PURE__ */ ni(r)));
		var t = Ti(r, !0);
		return n ? hl(/* @__PURE__ */ ni(t), fi(t)) : hl(t, t), t;
	};
}
/*#__NO_SIDE_EFFECTS__*/
function gl(e, t, n = "svg") {
	var r = !e.startsWith("<!>"), i = !!(t & 1), a = `<${n}>${r ? e : "<!>" + e}</${n}>`, o;
	return () => {
		if (j) return hl(M, null), M;
		if (!o) {
			var e = /* @__PURE__ */ ni(ml(a));
			if (i) for (o = oi(); /* @__PURE__ */ ni(e);) mi(o, /* @__PURE__ */ ni(e));
			else o = /* @__PURE__ */ ni(e);
		}
		var t = Ti(o, !0);
		return i ? hl(/* @__PURE__ */ ni(t), fi(t)) : hl(t, t), t;
	};
}
/*#__NO_SIDE_EFFECTS__*/
function _l(e, t) {
	return /* @__PURE__ */ gl(e, t, "svg");
}
function vl(e = "") {
	if (!j) {
		var t = function(e) {
			return document.createTextNode(e);
		}(e + "");
		return hl(t, t), t;
	}
	var n = M;
	return ui(n) === 3 ? li(n) : (hi(n, n = ei()), ge(n)), hl(n, n), n;
}
function yl() {
	if (j) return hl(M, null), M;
	var e = oi(), t = si(""), n = ti();
	return mi(e, t), mi(e, n), hl(t, n), e;
}
function K(e, t) {
	if (j) {
		var n = xo;
		n.f & 32768 && n.nodes.end !== null || (n.nodes.end = M), _e();
	} else e !== null && hi(e, t);
}
function bl() {
	let e;
	if (j && M && ui(M) === 8 && (e = _i(M))?.startsWith("$")) {
		let t = e.substring(1);
		return _e(), t;
	}
	return (globalThis.__svelte ??= {}).uid ??= 1, `c${globalThis.__svelte.uid++}`;
}
// node_modules/svelte/src/internal/client/dom/blocks/boundary.js
var xl = S | C, Sl = class {
	parent;
	is_pending = !1;
	transform_error;
	#e;
	#t = j ? M : null;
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
			var t = xo;
			t.b = this, t.f |= 128, n(e);
		}, this.parent = xo.b, this.transform_error = r ?? this.parent?.transform_error ?? ((e) => e), this.#i = ga(() => {
			if (j) {
				let e = be(this.#t);
				if (_e(), e.startsWith("[?")) {
					let t = JSON.parse(e.slice(2));
					this.#d(t);
				} else this.#u();
			} else this.#m();
		}, xl), j && (this.#e = M);
	}
	#u() {
		var e = j;
		try {
			this.#a = va(() => this.#r(this.#e));
		} catch (t) {
			e && pe(!0), this.error(t);
		}
	}
	#d(e) {
		let t = this.#n.failed, { reset: n, invoke_onerror: r } = this.#f(e);
		rt(r), t && (this.#s = va(() => {
			t(this.#e, () => e, () => n);
		}));
	}
	#f(e) {
		var t = !1, n = !1;
		let r = () => {
			this.#p() || (t ? fe() : (t = !0, n && et(), this.#s !== null && Ea(this.#s, () => {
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
					aa(e, this.#i && this.#i.parent);
				}
			}
		};
	}
	#p() {
		return (this.#i.f & (y | x)) !== 0;
	}
	#m() {
		try {
			this.local_pending_count = 0, this.#a = va(() => {
				this.#r(this.#e);
			}), Cn.ensure();
		} catch (e) {
			this.error(e);
		}
	}
	defer_effect(e) {
		this.#l.push(e);
	}
	#h(e) {
		var t = xo, n = _o, r = lt;
		So(this.#i), bo(this.#i), ut(this.#i.ctx);
		try {
			return Cn.ensure().with_view(e);
		} finally {
			So(t), bo(n), ut(r);
		}
	}
	is_ready(e) {
		return e.is_boundary_ready(this.#a);
	}
	reveal() {
		if (this.is_pending = !1, this.#o && Ea(this.#o, () => {
			this.#o = null;
		}), this.#c) try {
			hi(this.#e, this.#c), this.#c = null;
		} finally {}
	}
	queue_effects(e) {
		for (let t of this.#l) ot(t, g), e.push(t);
		this.#l.length = 0;
	}
	update_effect_pending(e) {}
	error(e) {
		throw e;
	}
};
function q(e, t) {
	var n = t == null ? "" : typeof t == "object" ? `${t}` : t;
	n !== (e[ae] ??= _i(e)) && (e[ae] = n, function(e, t) {
		e.nodeValue = t;
	}(e, `${n}`));
}
function Cl(e, t) {
	return wl(e, t);
}
function wl(e, t) {
	var n = me;
	he(!1);
	try {
		return Tl(e, t);
	} finally {
		he(n);
	}
}
function Tl(e, { target: t, anchor: n, props: r = {}, events: i, context: a, intro: o = !0, transformError: s, renderer: c }) {
	var l = void 0, u = pa(() => {
		var o = n ?? mi(t, ti());
		new Sl(o, { pending: () => {} }, (t) => {
			dt({});
			var n = lt;
			if (a && (n.c = a), i && (r.$$events = i), j && hl(t, null), l = e(t, r) || pt(), j && (xo.nodes.end = M, M === null || ui(M) !== 8 || _i(M) !== "]")) throw de(), ce;
			ft();
		}, s);
		var u = c ? null : ll(t);
		return () => {
			if (u?.(), o !== n) {
				var e = pi(o);
				e && function(e, t) {
					return e.removeChild(t);
				}(e, o);
			}
		};
	});
	return El.set(l, u), l;
}
var El = /* @__PURE__ */ new WeakMap(), eu = class {
	anchor;
	#e = /* @__PURE__ */ new Map();
	#t = /* @__PURE__ */ new Map();
	#n = /* @__PURE__ */ new Map();
	#r = /* @__PURE__ */ new Set();
	#i = !0;
	#a = null;
	#o = null;
	constructor(e, t = !0) {
		this.anchor = e, this.#i = t, this.#a = ht;
	}
	#s(e, t) {
		if (this.#e.has(t)) {
			if (e && t.is_skipped(e)) ot(e, g), this.#c(t);
			else try {
				var n = this.#e.get(t), r = this.#t.get(n);
				if (r) to(r), this.#r.delete(n);
				else {
					var i = this.#n.get(n);
					i && (this.#t.set(n, i.effect), this.#n.delete(n), gi(fi(i.fragment)), hi(this.anchor, i.fragment), r = i.effect, r.f &= ~w, to(r));
				}
				this.#c(t);
				for (let [e, t] of this.#t) {
					if (e === n || this.#r.has(e)) continue;
					let i = () => {
						if (Array.from(this.#e.values()).includes(e)) {
							var n = oi();
							ro(t, n), t.f |= w, to(t), mi(n, ti()), this.#n.set(e, {
								effect: t,
								fragment: n
							});
						} else Ca(t);
						this.#r.delete(e), this.#t.delete(e);
					};
					this.#i || !r ? (this.#r.add(e), Ea(t, i, !1)) : i();
				}
			} finally {}
		}
	}
	#c = (e) => {
		for (let t of this.#e.keys()) t !== e && t.linked || this.#e.delete(t);
		let t = Array.from(this.#e.values());
		for (let [e, n] of this.#n) t.includes(e) || (Ca(n.effect), this.#n.delete(e));
	};
	ensure(e, t) {
		var n = en, r = ii();
		if (t && !this.#t.has(e) && !this.#n.has(e)) {
			if (r) {
				var i = oi(), a = ti();
				mi(i, a);
				var o = va(() => t(a));
				o.f |= w, n.unskip_new_effect(o), this.#n.set(e, {
					effect: o,
					fragment: i
				});
			} else this.#t.set(e, va(() => t(this.anchor)));
		}
		if (this.#e.set(n, e), j && (this.anchor = M), r) {
			for (let [t, r] of this.#t) t === e ? n.unskip_effect(r) : n.skip_effect(r);
			for (let [t, r] of this.#n) t === e ? n.unskip_effect(r.effect) : n.skip_effect(r.effect);
			this.#o ??= this.#s.bind(this, xo), n.oncommit(this.#o), n.ondiscard(this.#c);
		} else if (this.#s(null, n), n !== null && n.has_skipped_branches) {
			var s = this.#t.get(e);
			s !== void 0 && n.unskip_effect(s);
		}
	}
};
// node_modules/svelte/src/internal/client/dom/blocks/if.js
function J(e, t, n = !1) {
	var r;
	j && (r = M, _e());
	var i = new eu(e);
	function a(e, t) {
		if (j) {
			var n = be(r);
			if (e !== parseInt(n.substring(1))) {
				var a = ye();
				ge(a), i.anchor = a, pe(!1), i.ensure(e, t), pe(!0);
				return;
			}
		}
		i.ensure(e, t);
	}
	ga(() => {
		var e = !1;
		t((t, n = 0) => {
			e = !0, a(n, t);
		}), e || a(-1, null);
	}, n ? S : 0);
}
// node_modules/svelte/src/internal/client/dom/blocks/key.js
var tu = Symbol("NaN");
function nu(e, t, n) {
	j && _e();
	var r = new eu(e), i = !mt();
	ga(() => {
		var e = t();
		e !== e && (e = tu), i && typeof e == "object" && e && (e = {}), r.ensure(e, n);
	});
}
// node_modules/svelte/src/internal/shared/attributes.js
function ru(e) {
	return typeof e == "object" ? au(e) : e ?? "";
}
var iu = /[ \t\n\r\f\v\u00a0\ufeff]+/;
function au(t) {
	var n = [], r = /* @__PURE__ */ new Map();
	function i(e) {
		var t = n.length;
		if (n.push(e), !iu.test(e)) {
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
				else if (u === !1) for (var d of l.split(iu)) {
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
function ou(e, t) {
	for (var n = 0; (n = e.indexOf(t, n)) >= 0;) {
		var r = n + t.length;
		if ((n === 0 || iu.test(e[n - 1])) && (r === e.length || iu.test(e[r]))) {
			if (r === e.length) return e.substring(0, n - 1);
			e = e.substring(0, n) + e.substring(r + 1);
		} else n = r;
	}
	return e;
}
function su(e, t, n) {
	var r = e == null ? "" : "" + e;
	if (t && (r = r ? r + " " + t : t), n) for (var i of Object.keys(n)) n[i] ? r = r ? r + " " + i : i : r.length && (r = ou(r, i));
	return r === "" ? null : r;
}
function cu(e, t = !1) {
	var n = t ? " !important;" : ";", r = "";
	for (var i of Object.keys(e)) {
		var a = e[i];
		a != null && a !== "" && (r += " " + i + ": " + a + n);
	}
	return r;
}
function lu(e) {
	return e[0] !== "-" || e[1] !== "-" ? e.toLowerCase() : e;
}
function uu(e, t) {
	if (t) {
		var n = "", r, i;
		if (Array.isArray(t) ? (r = t[0], i = t[1]) : r = t, e) {
			e = String(e).trim();
			var a = !1, o = 0, s = [];
			r && s.push(...Object.keys(r).map(lu)), i && s.push(...Object.keys(i).map(lu));
			var c = 0, l = "", u = null;
			let t = e.length;
			for (var d = 0; d <= t; d++) {
				var f = e[d];
				if (a) a === f && (a = !1);
				else if (f === "/" && e[d + 1] === "*") {
					var p = e.indexOf("*/", d + 2);
					if (p === -1) break;
					l += e.slice(c, d), d = p + 1, c = d + 1;
				} else f === "\"" || f === "'" ? a = f : f === "(" ? o++ : f === ")" ? o-- : o === 0 && (f === ":" && u === null ? u = lu((l + e.slice(c, d)).trim()) : (f === ";" || d === t) && (u !== null && !s.includes(u) && (l += e.slice(c, d), n += " " + l.trim() + ";"), c = d + 1, l = "", u = null));
			}
		}
		return r && (n += cu(r)), i && (n += cu(i, !0)), (n = n.trim()) === "" ? null : n;
	}
	return e == null ? null : String(e);
}
// node_modules/svelte/src/internal/client/dom/blocks/each.js
function du(e, t) {
	return t;
}
function fu(e, t, n) {
	for (var i = [], a = t.length, o, s = 0; s < a; s++) {
		let n = t[s];
		Ea(n, () => {
			if (o) {
				if (o.pending.delete(n), o.done.add(n), o.pending.size === 0) {
					var t = e.outrogroups;
					mu(e, r(o.done)), t.delete(o), t.size === 0 && (e.outrogroups = null);
				}
			} else i.push(n);
		}, !1);
	}
	if (i.length === a) {
		var c = n !== null && e.pending.size === 0;
		if (c) {
			var l = n, u = pi(l);
			(function(e) {
				e.textContent = "";
			})(u), mi(u, l), e.items.clear();
		}
		mu(e, t, !c);
	} else {
		o = {
			pending: new Set(t),
			done: new Set(i)
		};
		for (let e of i) o.pending.delete(e);
		(e.outrogroups ??= /* @__PURE__ */ new Set()).add(o);
	}
}
function pu(e) {
	var t = /* @__PURE__ */ new Set();
	for (let n of e.pending.values()) for (let r of n) t.add(e.items.get(r).e);
	return t;
}
function mu(e, t, n = !0) {
	for (var r = e.pending.size > 0 ? pu(e) : void 0, i = 0; i < t.length; i++) {
		var a = t[i];
		r?.has(a) ? (a.f |= w, ro(a, oi()), to(a), a !== e.effect.last && (Cu(e, a.prev, a.next), Cu(e, e.effect.last, a), Cu(e, a, null))) : Ca(t[i], n);
	}
}
function hu(e, t) {
	if (e.outrogroups !== null) {
		for (let n of e.outrogroups) if (n.pending.has(t) || n.done.has(t)) return !0;
	}
	return !1;
}
var gu = /* @__PURE__ */ new WeakMap(), _u = {};
function vu() {
	var e = gu.get(ht ?? _u);
	if (e) return e;
	var t = ti();
	return gu.set(ht ?? _u, t), t;
}
function Y(t, n, i, a, o, s = null) {
	var c = t, l = /* @__PURE__ */ new Map();
	if (n & 4) {
		var u = t;
		c = j ? ge(/* @__PURE__ */ ni(u)) : mi(u, ti());
	}
	j && _e();
	var d = null, f = /* @__PURE__ */ yt(() => {
		var t = i();
		return e(t) ? t : t == null ? [] : r(t);
	}), p = /* @__PURE__ */ new Map(), m = 0;
	function h(e) {
		if (!(v.effect.f & 16384)) {
			try {
				if (v.pending.delete(e), m === 1) return;
				var t = U(f);
				v.fallback = d, bu(v, t, c, n, a), d !== null && (t.length === 0 ? d.f & 268435456 ? (d.f ^= w, Su(d, null, c)) : to(d) : Ea(d, () => {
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
				!(e ??= pu(v)).has(t) && !hu(v, t) && Ca(t);
			}
			t = n;
		}
	}
	var v = {
		effect: ga(() => {
			var e = ++m === 1, t = U(f), r = t.length;
			let u = !1;
			j && be(c) === "[!" != (r === 0) && (c = ye(), ge(c), pe(!1), u = !0);
			for (var _ = /* @__PURE__ */ new Set(), v = en, y = ii() || !1, b = 0; b < r; b += 1) {
				j && ui(M) === 8 && _i(M) === "]" && (c = M, u = !0, pe(!1));
				var x = t[b], S = a(x, b), C = e ? null : l.get(S);
				C ? (C.v && _r(C.v, x), C.i && _r(C.i, b), y && v.unskip_effect(C.e)) : (C = xu(l, e ? c : vu(), x, S, b, o, n, i), e || (C.e.f |= w), y && v.unskip_new_effect(C.e), l.set(S, C)), _.add(S);
			}
			if (r === 0 && s && !d && (e ? d = va(() => s(c)) : (d = va(() => s(vu())), d.f |= w, y && v.unskip_new_effect(d))), y && d !== null && (r === 0 ? v.unskip_effect(d) : v.skip_effect(d)), r > _.size && function(e) {
				throw Error("https://svelte.dev/e/each_key_duplicate");
			}({
				a: "",
				b: "",
				value: ""
			}), j && r > 0 && ge(ye()), !e || y) {
				if (p.set(v, _), y) {
					if (l.size !== _.size) for (let [e, t] of l) _.has(e) || v.skip_effect(t.e);
					v.oncommit(h), v.ondiscard(g);
				} else if (h(v), v !== null && v.has_skipped_branches) {
					for (let e of _) {
						var T = l.get(e);
						T !== void 0 && v.unskip_effect(T.e);
					}
					r === 0 && d !== null && v.unskip_effect(d);
				}
			}
			u && pe(!0), U(f);
		}),
		flags: n,
		items: l,
		pending: p,
		outrogroups: null,
		fallback: d
	};
	j && (c = M);
}
function yu(e) {
	for (; e !== null && !(e.f & 32);) e = e.next;
	return e;
}
function bu(e, t, n, i, a) {
	var o = !!(i & 8), s = t.length, c = e.items, l = yu(e.effect.first), u, d = null, f, p = [], m = [], h, g, _, v;
	if (o) for (v = 0; v < s; v += 1) h = t[v], g = a(h, v), (_ = c.get(g).e).f & 268435456 || (_.nodes?.a?.measure(), (f ??= /* @__PURE__ */ new Set()).add(_));
	for (v = 0; v < s; v += 1) {
		if (h = t[v], g = a(h, v), _ = c.get(g).e, e.outrogroups !== null) for (let t of e.outrogroups) t.pending.delete(_), t.done.delete(_);
		if (_.f & 8192 && (to(_), o && (_.nodes?.a?.unfix(), (f ??= /* @__PURE__ */ new Set()).delete(_))), _.f & 268435456) {
			if (_.f ^= w, o && _.nodes?.a?.unfix(), _ === l) Su(_, null, n), to(_);
			else {
				var y = d ? d.next : l;
				_ === e.effect.last && (e.effect.last = _.prev), _.prev && (_.prev.next = _.next), _.next && (_.next.prev = _.prev), Cu(e, d, _), Cu(e, _, y), Su(_, y, n), to(_), d = _, p = [], m = [], l = yu(d.next);
				continue;
			}
		}
		if (_ !== l) {
			if (u !== void 0 && u.has(_)) {
				if (p.length < m.length) {
					var b = m[0], x;
					d = b.prev;
					var S = p[0], C = p[p.length - 1];
					for (x = 0; x < p.length; x += 1) Su(p[x], b, n);
					for (x = 0; x < m.length; x += 1) u.delete(m[x]);
					Cu(e, S.prev, C.next), Cu(e, d, S), Cu(e, C, b), l = b, d = C, --v, p = [], m = [];
				} else u.delete(_), Su(_, l, n), Cu(e, _.prev, _.next), Cu(e, _, d === null ? e.effect.first : d.next), Cu(e, d, _), d = _;
				continue;
			}
			for (p = [], m = []; l !== null && l !== _;) (u ??= /* @__PURE__ */ new Set()).add(l), m.push(l), l = yu(l.next);
			if (l === null) continue;
		}
		_.f & 268435456 || p.push(_), d = _, l = yu(_.next);
	}
	if (e.outrogroups !== null) {
		for (let t of e.outrogroups) t.pending.size === 0 && (mu(e, r(t.done)), e.outrogroups?.delete(t));
		e.outrogroups.size === 0 && (e.outrogroups = null);
	}
	if (l !== null || u !== void 0) {
		var T = [];
		if (u !== void 0) for (_ of u) _.f & 8192 || T.push(_);
		for (; l !== null;) !(l.f & 268443648) && l !== e.fallback && T.push(l), l = yu(l.next);
		var ee = T.length;
		if (ee > 0) {
			var E = i & 4 && s === 0 ? n : null;
			if (o) {
				for (v = 0; v < ee; v += 1) {
					var D = T[v].nodes?.a;
					D?.measure(), D?.capture_size();
				}
				for (v = 0; v < ee; v += 1) T[v].nodes?.a?.set_position();
				for (v = 0; v < ee; v += 1) T[v].nodes?.a?.set_transform();
			}
			fu(e, T, E);
		}
	}
	o && rt(() => {
		if (f !== void 0) for (_ of f) _.nodes?.a?.apply();
	});
}
function xu(e, t, n, r, i, a, o, s) {
	var c = o & 1 ? o & 16 ? pr(n) : /* @__PURE__ */ mr(n, !1, !1) : null, l = o & 2 ? pr(i) : null;
	return {
		v: c,
		i: l,
		e: va(() => (a(t, c ?? n, l ?? i, s), () => {
			e.delete(r);
		}))
	};
}
function Su(e, t, n) {
	if (e.nodes) for (var r = e.nodes.start, i = e.nodes.end, a = t && !(t.f & 268435456) ? t.nodes.start : n; r !== null;) {
		var o = /* @__PURE__ */ ri(r);
		if (hi(a, r), r === i) return;
		r = o;
	}
}
function Cu(e, t, n) {
	t === null ? e.effect.first = n : t.next = n, n === null ? e.effect.last = t : n.prev = t;
}
// node_modules/svelte/src/internal/client/dom/blocks/snippet.js
function wu(e, t, ...n) {
	var r = new eu(e);
	ga(() => {
		let e = t() ?? null;
		r.ensure(e, e && ((t) => e(t, ...n)));
	}, S);
}
// node_modules/svelte/src/internal/client/dom/blocks/svelte-element.js
function Tu(e, t, n, r, i, a) {
	let o = j;
	j && _e();
	var s = null;
	j && ui(M) === 1 && (s = M, _e());
	var c = j ? M : e, l = new eu(c, !1);
	ga(() => {
		let e = t() || null;
		var a = i ? i() : n || e === "svg" ? ue : void 0;
		if (e === null) l.ensure(null, null);
		else return l.ensure(e, (t) => {
			if (e) {
				var n = j;
				if (s = j ? s : ai(e, a), hl(s, s), r) {
					var i = null;
					j && function(e) {
						return el.includes(e);
					}(e) && mi(s, i = si(""));
					var o = j ? /* @__PURE__ */ ni(s) : mi(s, ti());
					j && (o === null ? pe(!1) : ge(o)), r(s, o), i && gi(i);
				}
				xo.nodes.end = s, n || hi(t, s);
			}
			j && ge(t);
		}), () => {};
	}, S), ca(() => {}), o && (pe(!0), ge(c));
}
// node_modules/svelte/src/internal/client/dom/css.js
function Eu(e, t) {
	ma(() => {
		e = xo?.parent?.nodes?.start ?? e;
		var n = e.getRootNode(), r = n.host ? n : n.head ?? n.ownerDocument.head;
		if (!r.querySelector("#" + t.hash)) {
			let e = ai("style");
			e.id = t.hash, function(e, t) {
				e.textContent = t;
			}(e, t.code), mi(r, e);
		}
	});
}
// node_modules/svelte/src/internal/client/dom/elements/actions.js
function ed(e, t, n) {
	ma(() => {
		var r = gc(() => t(e, n?.()) || {});
		if (n && r?.update) {
			var i = !1, a = {};
			ha(() => {
				var e = n();
				_c(e), i && Se(a, e) && (a = e, r.update(e));
			}, T), i = !0;
		}
		if (r?.destroy) return () => r.destroy();
	});
}
// node_modules/svelte/src/internal/client/dom/elements/attachments.js
function td(e, t) {
	var n = void 0, r;
	_a(() => {
		n !== (n = t()) && (r &&= (Ca(r), null), n && (r = va(() => {
			ma(() => n(e));
		})));
	});
}
// node_modules/svelte/src/internal/client/dom/elements/class.js
function nd(e, t, n, r, i, a) {
	var o = e[re];
	if (j || o !== n || o === void 0) {
		var s = su(n, r, a);
		j && s === Si(e, "class") || (s == null ? Ci(e, "class") : t ? e.className = s : ci(e, "class", s)), e[re] = n;
	} else if (a && i !== a) for (var c in a) {
		var l = !!a[c];
		(i == null || l !== !!i[c]) && ra(e, c, l);
	}
	return a;
}
// node_modules/svelte/src/internal/client/dom/elements/style.js
function rd(e, t = {}, n, r) {
	for (var i in n) {
		var a = n[i];
		t[i] !== a && (n[i] == null ? na(e, i) : ta(e, i, a, r));
	}
}
function id(e, t, n, r) {
	var i = e[ie];
	if (j || i !== t) {
		var a = uu(t, r);
		j && a === Si(e, "style") || (a == null ? Ci(e, "style") : function(e, t) {
			e.style.cssText = t;
		}(e, a)), e[ie] = t;
	} else r && (Array.isArray(r) ? (rd(e, n?.[0], r[0]), rd(e, n?.[1], r[1], "important")) : rd(e, n, r));
	return r;
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/select.js
function ad(e, t) {
	t ? wi(e, "selected") || ci(e, "selected", "") : Ci(e, "selected");
}
function od(e, t) {
	var n = !("__defaultValue" in e);
	(n || e.__defaultValue !== t) && (e.__defaultValue = t, sd(e, !n || "__value" in e));
}
function sd(t, n) {
	var r = t.__defaultValue, i = t.multiple, a = i ? r ?? [] : null;
	if (!i || e(a)) {
		var o = t.selectedIndex, s = n && i ? new Set(t.selectedOptions) : null;
		for (var c of t.options) {
			var l = dd(c);
			ad(c, i ? uo(a, l) : Cr(l, r));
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
function cd(t, n, r = !1) {
	if (t.multiple) {
		if (n == null) return;
		if (!e(n)) return console.warn("https://svelte.dev/e/select_multiple_invalid_value"), void 0;
		for (var i of t.options) i.selected = uo(n, dd(i));
	} else {
		for (i of t.options) if (Cr(dd(i), n)) {
			t.size > 1 && !i.selected ? t.selectedIndex = i.index : i.selected = !0;
			return;
		}
		r && n === void 0 || (t.selectedIndex = -1);
	}
}
function ld(e) {
	var t = new MutationObserver((t) => {
		t.every(fd) || ("__defaultValue" in e && sd(e, !1), "__value" in e && cd(e, e.__value));
	});
	t.observe(e, {
		childList: !0,
		subtree: !0,
		attributes: !0,
		attributeFilter: ["value"]
	}), ca(() => {
		t.disconnect();
	});
}
function ud(t, n, r = n) {
	var i = /* @__PURE__ */ new WeakSet(), a = !0;
	lo(t, "change", (e) => {
		var n = e ? "[selected]" : ":checked", a;
		if (t.multiple) a = [].map.call(t.querySelectorAll(n), dd);
		else {
			var o = t.querySelector(n) ?? t.querySelector("option:not([disabled])");
			a = o && dd(o);
		}
		r(a), t.__value = a, en !== null && i.add(en);
	}), ma(() => {
		var o = n();
		if (t === document.activeElement && i.has(un)) {
			if (t.multiple && e(o)) for (let e = 0; e < o.length; e++) o[e];
		} else {
			if (cd(t, o, a), a && o === void 0) {
				var s = t.querySelector(":checked");
				s !== null && (o = dd(s), r(o));
			}
			t.__value = o, a = !1;
		}
	});
}
function dd(e) {
	return "__value" in e ? e.__value : e.value;
}
function fd(e) {
	if (e.target.closest("selectedcontent") !== null) return !0;
	if (e.type === "childList") {
		var t = [...e.addedNodes, ...e.removedNodes];
		return t.length > 0 && t.every((e) => e.nodeName === "SELECTEDCONTENT");
	}
	return !1;
}
// node_modules/svelte/src/internal/client/dom/elements/attributes.js
var pd = Symbol("class"), md = Symbol("style"), hd = Symbol("is custom element"), gd = Symbol("is html"), _d = se ? "link" : "LINK", vd = se ? "input" : "INPUT", yd = se ? "option" : "OPTION", bd = se ? "select" : "SELECT";
function xd(e) {
	if (j) {
		var t = !1, n = () => {
			if (!t) {
				if (t = !0, wi(e, "value")) {
					var n = e.value;
					X(e, "value", null), e.value = n;
				}
				if (wi(e, "checked")) {
					var r = e.checked;
					X(e, "checked", null), e.checked = r;
				}
			}
		};
		e[oe] = n, rt(n), so();
	}
}
function Sd(e, t) {
	var n = typeof t == "string" || !!t, r = Td(e);
	if (r.multiple !== n) {
		var i = !j && r.multiple === void 0;
		if (r.multiple = n, e.multiple !== n) {
			var a = i && !n ? e.selectedOptions : null, o = a && a.length > 1 ? a[a.length - 1] : null;
			e.multiple = n, o && !o.selected && (o.defaultSelected = !1, o.defaultSelected = !0);
		}
	}
}
function X(e, t, n, r) {
	var i = Td(e);
	if (!(j && (i[t] = Si(e, t), t === "src" || t === "srcset" || t === "href" && di(e) === _d))) {
		var a = i[t];
		a !== (i[t] = n) && (n == null ? Ci(e, t) : typeof n != "string" && ef(e).has(t) ? e[t] = n : (!j || typeof n != "number" && typeof n != "boolean" || a !== String(n)) && ci(e, t, n));
	}
}
function Cd(e, t, n, r, i = !1, a = !1) {
	j && i && di(e) === vd && ("defaultValue" in n || "defaultChecked" in n || xd(e));
	var o = Td(e), s = o[hd], c = !o[gd];
	let l = j && s;
	l && pe(!1);
	var u = t || {}, d = di(e) === yd, f = di(e) === bd;
	try {
		for (var p in t) !(p in n) && p[0] + p[1] !== "$$" && (n[p] = null);
		n.class ? n.class = ru(n.class) : (r || n[pd]) && (n.class = null), n[md] && (n.style ??= null);
		var m = ef(e);
		if (ht == null && di(e) === vd && "type" in n && ("value" in n || "__value" in n)) {
			var h = n.type;
			(h !== u.type || h === void 0 && e.hasAttribute("type")) && (u.type = h, X(e, "type", h, a));
		}
		var g;
		for (let i in n) {
			let l = n[i];
			if (d && i === "value" && l == null) e.value = e.__value = "", u[i] = l;
			else if (f && ht == null && i.toLowerCase() === "multiple") g = l;
			else if (i === "class") nd(e, ht == null && e.namespaceURI === "http://www.w3.org/1999/xhtml", l, r, t?.[pd], n[pd]), u[i] = l, u[pd] = n[pd];
			else if (i === "style") id(e, l, t?.[md], n[md]), u[i] = l, u[md] = n[md];
			else {
				var _ = u[i];
				if (l !== _ || l === void 0 && wi(e, i)) {
					u[i] = l;
					var v = i[0] + i[1];
					if (v !== "$$" && !(v !== "on" && i.length > 2 && v.toLowerCase() === "on")) {
						if (v === "on") {
							let t = {}, n = "$$" + i, r = i.slice(2);
							var y = ht == null && xc(r);
							if (yc(r) && (r = r.slice(0, -7), t.capture = !0), !y && _) {
								if (l != null) continue;
								ea(e, r, u[n], t), u[n] = null;
							}
							y ? (W(r, e, l), sl([r])) : l != null && (u[n] = al(r, e, function(...e) {
								u[i].apply(this, e);
							}, t));
						} else if (i === "style") X(e, i, l);
						else if (i === "autofocus") ht == null ? ao(e, !!l) : l ? ci(e, i, l) : Ci(e, i);
						else if (!s && (i === "__value" || i === "value" && l != null)) e.__value = l, (_ == null || ht != null || typeof l != "string" || e.value !== l) && vi(e, l);
						else if (i === "selected" && d) ad(e, l);
						else {
							var b = i;
							c || (b = wc(b));
							var x = b === "defaultValue" || b === "defaultChecked";
							if (f && b === "defaultValue") continue;
							if (l == null && !s && !x) {
								if (o[i] = null, (b === "value" || b === "checked") && ht == null) {
									let n = e, r = t === void 0;
									if (b === "value") {
										let e = n.defaultValue;
										Ci(n, b), bi(n, e), vi(n, n.__value = r ? e : null);
									} else {
										let e = n.defaultChecked;
										Ci(n, b), xi(n, e), yi(n, r ? e : !1);
									}
								} else Ci(e, i), b === "value" && (e.__value = null);
							} else x && ht != null ? (b === "defaultValue" ? bi(e, l) : xi(e, l), b in o && (o[b] = le)) : x || (s || typeof l != "string") && m.has(b) ? (e[b] = l, b in o && (o[b] = le)) : (ht != null || typeof l != "function") && X(e, b, l, a);
						}
					}
				}
			}
		}
		f && ht == null && Sd(e, g);
	} finally {
		l && pe(!0);
	}
	return u;
}
function wd(e, t, n = [], r = [], i = [], a, o = !1, s = !1) {
	gt(i, n, r, (n) => {
		var r = void 0, i = {}, c = di(e) === bd, l = !1;
		if (_a(() => {
			var u = t(...n.map(U)), d = Cd(e, r, u, a, o, s);
			if (l && c) {
				var f = e;
				"defaultValue" in u && od(f, u.defaultValue), "value" in u && cd(f, u.value);
			}
			for (let e of Object.getOwnPropertySymbols(i)) u[e] || Ca(i[e]);
			for (let t of Object.getOwnPropertySymbols(u)) {
				var p = u[t];
				t.description !== "@attach" || r && p === r[t] || (i[t] && Ca(i[t]), i[t] = va(() => td(e, () => p))), d[t] = p;
			}
			r = d;
		}), c) {
			var u = e;
			ma(() => {
				var e = r;
				"defaultValue" in e && od(u, e.defaultValue), cd(u, e.value, !0), ld(u);
			});
		}
		l = !0;
	});
}
function Td(e) {
	return e[ne] ??= {
		[hd]: di(e).includes("-"),
		[gd]: ht == null && e.namespaceURI === "http://www.w3.org/1999/xhtml"
	};
}
var Ed = /* @__PURE__ */ new Map();
function ef(e) {
	var t = Si(e, "is"), n = t || di(e), r = Ed.get(n);
	if (r) return r;
	r = /* @__PURE__ */ new Set(), customElements && (t || n.includes("-")) && !customElements.get(t || n.toLowerCase()) || Ed.set(n, r);
	for (var i, a = e, s = Element.prototype; s !== a;) {
		for (var c in i = o(a)) i[c].set && c !== "innerHTML" && c !== "textContent" && c !== "innerText" && r.add(c);
		a = l(a);
	}
	return r;
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/input.js
function tf(e, t, n = t) {
	var r = /* @__PURE__ */ new WeakSet();
	lo(e, "input", async (i) => {
		var a = i ? e.defaultValue : e.value;
		if (a = nf(e) ? rf(a) : a, n(a), en !== null && r.add(en), await dc(), a !== (a = t())) {
			var o = e.selectionStart, s = e.selectionEnd, c = e.value.length;
			if (e.value = a ?? "", s !== null) {
				var l = e.value.length;
				o === s && s === c && l > c ? (e.selectionStart = l, e.selectionEnd = l) : (e.selectionStart = o, e.selectionEnd = Math.min(s, l));
			}
		}
	}), (j && e.defaultValue !== e.value || gc(t) == null && e.value) && (n(nf(e) ? rf(e.value) : e.value), en !== null && r.add(en)), ha(() => {
		var n = t();
		e === document.activeElement && r.has(un) || nf(e) && n === rf(e.value) || (e.type !== "date" || n || e.value) && n !== e.value && (e.value = n ?? "");
	});
}
function nf(e) {
	var t = e.type;
	return t === "number" || t === "range";
}
function rf(e) {
	return e === "" ? null : +e;
}
var af = /* @__PURE__ */ new class e {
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
function of(e, t, n) {
	var r = af.observe(e, () => n(e[t]));
	ma(() => (gc(() => n(e[t])), r));
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/this.js
function sf(e, t) {
	return e === t || e?.[te] === t;
}
function cf(e = pt(), t, n, r) {
	var i = lt.r, a = xo;
	return ma(() => {
		var o, s;
		return ha(() => {
			o = s, s = r?.() || [], gc(() => {
				sf(n(...s), e) || (t(e, ...s), o && sf(n(...o), e) && t(null, ...o));
			});
		}), () => {
			let r = a;
			for (; r !== i && r.parent !== null && r.parent.f & 33554432;) r = r.parent;
			let o = () => {
				s && sf(n(...s), e) && t(null, ...s);
			}, c = r.teardown;
			r.teardown = () => {
				o(), c?.();
			};
		};
	}), e;
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/universal.js
function lf(e, t, n, r, i) {
	var a = () => {
		r(n[e]);
	};
	n.addEventListener(t, a), i ? ha(() => {
		n[e] = i();
	}) : a(), (n === document.body || n === window || n === document) && ca(() => {
		n.removeEventListener(t, a);
	});
}
// node_modules/svelte/src/store/utils.js
function uf(e, t, n) {
	if (e == null) return t(void 0), n && n(void 0), f;
	let r = gc(() => e.subscribe(t, n));
	return r.unsubscribe ? () => r.unsubscribe() : r;
}
// node_modules/svelte/src/store/shared/index.js
var df = [];
function ff(e, t = f) {
	let n = null, r = /* @__PURE__ */ new Set();
	function i(t) {
		if (Se(e, t) && (e = t, n)) {
			let t = !df.length;
			for (let t of r) t[1](), df.push(t, e);
			if (t) {
				for (let e = 0; e < df.length; e += 2) df[e][0](df[e + 1]);
				df.length = 0;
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
function pf(e) {
	return { subscribe: e.subscribe.bind(e) };
}
// node_modules/svelte/src/internal/client/reactivity/store.js
var mf = !1, hf = Symbol("unmounted");
function gf(e, t, n) {
	let r = n[t] ??= {
		store: null,
		source: /* @__PURE__ */ mr(void 0),
		unsubscribe: f
	};
	if (r.store !== e && !(hf in n)) {
		if (r.unsubscribe(), r.store = e ?? null, e == null) r.source.v = void 0, r.unsubscribe = f;
		else {
			var i = !0;
			r.unsubscribe = uf(e, (e) => {
				i ? r.source.v = e : L(r.source, e);
			}), i = !1;
		}
	}
	return e && hf in n ? function(e) {
		let t;
		return uf(e, (e) => t = e)(), t;
	}(e) : U(r.source);
}
function _f() {
	let e = {};
	return [e, function() {
		ca(() => {
			for (var t in e) e[t].unsubscribe();
			i(e, hf, {
				enumerable: !1,
				value: !0
			});
		});
	}];
}
function vf(e) {
	var t = mf;
	try {
		return mf = !1, [e(), mf];
	} finally {
		mf = t;
	}
}
// node_modules/svelte/src/internal/client/reactivity/props.js
function Z(e, t, n, r) {
	var i = !!(n & 8), o = !!(n & 16), s = r, c = !0, l = void 0, u = () => o ? (l ??= /* @__PURE__ */ vt(r), U(l)) : (c && (c = !1, s = o ? gc(r) : r), s);
	let d;
	if (i) {
		var f = te in e || A in e;
		d = a(e, t)?.set ?? (f && t in e ? (n) => e[t] = n : void 0);
	}
	var p, m = !1;
	i ? [p, m] = vf(() => e[t]) : p = e[t], p === void 0 && r !== void 0 && (p = u(), d && (function(e) {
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
	var _ = (n & 1 ? vt : yt)(h);
	i && U(_);
	var v = xo;
	return (function(e, t) {
		if (arguments.length > 0) {
			let n = t ? U(_) : i ? xr(e) : e;
			return L(_, n), s !== void 0 && (s = n), e;
		}
		return v.f & 16384 ? _.v : U(_);
	});
}
// node_modules/svelte/src/index-client.js
function yf(e) {
	lt === null && we({ name: "onMount" }), la(() => {
		let t = gc(e);
		if (typeof t == "function") return t;
	});
}
function bf(e) {
	lt === null && we({ name: "onDestroy" }), yf(() => () => gc(e));
}
// node_modules/svelte/src/internal/disclose-version.js
(function() {
	if (wr === void 0) {
		wr = window;
		var e = Element.prototype, t = Node.prototype, n = Text.prototype;
		Tr = a(t, "firstChild").get, Er = a(t, "nextSibling").get, u(e) && (e[re] = void 0, e[ne] = null, e[ie] = void 0, e.__e = void 0), u(n) && (n[ae] = void 0);
	}
})(), typeof window < "u" && ((globalThis.__svelte ??= {}).v ??= /* @__PURE__ */ new Set()).add("5");
// src/lib/thread-mentions.ts
var xf = Symbol("thread mentions");
function Sf() {
	return function(e) {
		return P(lt, "getContext").get(e);
	}(xf) ?? { labels: function(e, t) {
		return { subscribe: ff(e, t).subscribe };
	}({}) };
}
function Cf(e, t) {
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
function wf(e, t) {
	return Cf(e, t).map((e) => e.text).join("");
}
function* Tf(e) {
	for (let t of e.contextItems) yield t.label, t.preview && (yield t.preview.text, t.preview.expandedText !== void 0 && (yield t.preview.expandedText));
	for (let t of e.turns ?? []) t.prompt !== null && (yield t.prompt);
}
function Ef(e) {
	let t = /* @__PURE__ */ new Set();
	for (let n of e) for (let e of n.matchAll(/@thread:(thr_[a-zA-Z0-9_-]+)(?![a-zA-Z0-9_\-…])/g)) t.add(e[1]);
	return [...t];
}
// src/lib/dom-root.ts
function ep(e) {
	let t = e?.getRootNode();
	return t instanceof Document || t instanceof ShadowRoot ? t : e?.ownerDocument ?? document;
}
// src/lib/state/inspector-sections.ts
function tp() {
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
function np(e, t) {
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
var rp = "highwater.presentation.v1";
function ip() {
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
var ap = () => typeof window > "u" ? null : window.localStorage, op = (e) => typeof e == "object" && !!e && !Array.isArray(e);
function sp(e, t = ip()) {
	let n = {
		version: 1,
		river: { ...t.river },
		economics: { ...t.economics }
	};
	if (!e || e.length > 4096) return n;
	try {
		let t = JSON.parse(e);
		if (!op(t) || t.version !== 1) return n;
		op(t.river) && ((t.river.verticalScale === "session" || t.river.verticalScale === "visible") && (n.river.verticalScale = t.river.verticalScale), t.river.display === "items" || t.river.display === "itemTypes") && (n.river.display = t.river.display), op(t.economics) && (typeof t.economics.expanded == "boolean" && (n.economics.expanded = t.economics.expanded), (t.economics.lastMode === "cache" || t.economics.lastMode === "cost") && (n.economics.lastMode = t.economics.lastMode), t.economics.cacheView === "tokens" || t.economics.cacheView === "share") && (n.economics.cacheView = t.economics.cacheView);
	} catch {}
	return n;
}
function cp(e = ap, t = rp, n = ip()) {
	try {
		return sp(e()?.getItem(t) ?? null, n);
	} catch {
		return sp(null, n);
	}
}
function lp(e, t = ap, n = rp) {
	try {
		t()?.setItem(n, JSON.stringify(sp(JSON.stringify(e))));
	} catch {}
}
// src/lib/state/interaction.ts
var up = {
	hoveredCallIndex: null,
	pinnedCallIndex: null,
	hoveredItemId: null,
	selectedItemId: null
};
function dp() {
	return { ...up };
}
function fp(e, t, n) {
	if (e === null) return null;
	let r = t.callByIndex.get(e);
	if (!r || t.analysis.modelCalls.filter((e) => e.sourceRecordId === r.sourceRecordId).length !== 1) return null;
	let i = n.analysis.modelCalls.filter((e) => e.sourceRecordId === r.sourceRecordId);
	return i.length === 1 ? i[0].index : null;
}
function pp(e, t, n) {
	return {
		...e,
		pinnedCallIndex: fp(e.pinnedCallIndex, t, n),
		hoveredCallIndex: fp(e.hoveredCallIndex, t, n),
		hoveredItemId: e.hoveredItemId !== null && n.itemById.has(e.hoveredItemId) ? e.hoveredItemId : null,
		selectedItemId: e.selectedItemId !== null && n.itemById.has(e.selectedItemId) ? e.selectedItemId : null
	};
}
// src/lib/context-river/viewport.ts
function mp(e, t, n, r) {
	if (!n.ready || e.length === 0) return null;
	if (t === null && n.isFitAll) return r === 1 ? e[0] : null;
	let i = t ?? n.centerCallIndex, a = i == null ? -1 : e.indexOf(i);
	return a < 0 ? null : e[a + r] ?? null;
}
function hp(e, t, n, r) {
	if (!n.ready || !e.length) return null;
	if (t === null && n.isFitAll) return r === 1 ? e[0].firstCall : null;
	let i = t ?? n.centerCallIndex;
	return i == null ? null : r === 1 ? e.find((e) => e.firstCall > i)?.firstCall ?? null : [...e].reverse().find((e) => e.firstCall < i)?.firstCall ?? null;
}
function gp(e, t, n) {
	return Math.min(Math.max(0, Number.isFinite(e) ? e : 0), Math.max(0, (Number.isFinite(t) ? Math.max(0, t) : 0) - (Number.isFinite(n) ? Math.max(0, n) : 0)));
}
function _p(e, t, n, r = 0) {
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
function vp(e, t, n = 0) {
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
function yp(e, t, n, r, i = 0) {
	let a = (e.sourceRecordId ? t.find((t) => t.sourceRecordId === e.sourceRecordId) : void 0) ?? t.find((t) => t.callIndex === e.callIndex);
	if (!a || !Number.isFinite(n)) return null;
	let o = e.nextSourceRecordId ? t.find((t) => t.sourceRecordId === e.nextSourceRecordId) : e.nextCallIndex === void 0 ? void 0 : t.find((t) => t.callIndex === e.nextCallIndex), s = Number.isFinite(e.fractionToNext) ? Math.min(1, Math.max(0, e.fractionToNext)) : 0;
	return gp(i + (o && Number.isFinite(o.x) ? a.x + (o.x - a.x) * s : a.x) - e.offsetFromViewportLeft, r, n);
}
function bp(e, t) {
	if (t.length === 0 || e.trim() === "") return null;
	let n = Number(e);
	if (!Number.isFinite(n) || !Number.isInteger(n)) return null;
	let r = [...t].filter(Number.isFinite).sort((e, t) => e - t);
	if (r.length === 0) return null;
	let i = Math.min(Math.max(n, r[0]), r[r.length - 1]);
	return r.reduce((e, t) => Math.abs(t - i) < Math.abs(e - i) ? t : e);
}
// src/lib/state/view-link.ts
function xp(e, t) {
	if (!e.ready || e.isFitAll || t.length === 0) return null;
	if (e.firstVisibleCallIndex !== null && e.lastVisibleCallIndex !== null) return [e.firstVisibleCallIndex, e.lastVisibleCallIndex];
	let n = t.indexOf(e.centerCallIndex ?? -1);
	return n < 0 ? null : [t[Math.max(0, n - 1)], t[Math.min(t.length - 1, n + 1)]];
}
// src/lib/token-estimate.ts
var Sp = {
	"ctok-claude-v3": "Claude 3 to Opus 4.6",
	"ctok-claude-v4.7": "Claude Opus 4.7",
	"ctok-claude-v4.8": "Claude Opus 4.8, Sonnet 5 and Fable 5",
	"ctok-claude-v5": "Claude Opus 5 and later, Sonnet 5.5, Haiku 5.5 and Fable 5.1 and later"
};
function Cp(e) {
	if (e?.tokenizerFamily === "gemma4-gemini") return e.rule === "gemini-4-gemma4-vocabulary" ? "Gemma 4 vocabulary; Gemini 4 counts differ slightly, especially for code and whitespace" : "Gemma 4 vocabulary, which matches Gemini 3 counts closely";
	let t = e && Object.prototype.hasOwnProperty.call(Sp, e.tokenizerFamily) ? Sp[e.tokenizerFamily] : void 0;
	return !e || !t ? null : e.rule === "assumed-latest-claude-ctok" ? `Reconstructed tokenizer (ctok) for the newest measured generation, ${t}; this model has not been measured` : `Reconstructed tokenizer (ctok) for ${t}`;
}
var wp = {
	modelTokenizer: "Model tokenizer",
	apiSerializationEstimate: "Estimated API serialization",
	characterHeuristic: "Character heuristic",
	reportedUsage: "From reported usage"
};
function Tp(e, t = "Unavailable estimate method") {
	return e && Object.prototype.hasOwnProperty.call(wp, e) && wp[e] || t;
}
// src/lib/components/InfoPopover.svelte
var Ep = /* @__PURE__ */ G("<span class=\"info svelte-jsd3h9\" role=\"presentation\"><button type=\"button\" class=\"info-trigger svelte-jsd3h9\">i</button> <div role=\"note\"><!></div></span>"), em = {
	hash: "svelte-jsd3h9",
	code: ".info.svelte-jsd3h9 {display:inline-flex;vertical-align:middle;}.info-trigger.svelte-jsd3h9 {display:inline-grid;place-items:center;width:16px;height:16px;margin-left:5px;padding:0;border:1px solid var(--control-border);border-radius:50%;color:var(--secondary);background:transparent;font:italic 600 10px/1 Georgia,\n      serif;cursor:pointer;}.info-trigger.svelte-jsd3h9:hover,\n  .info-trigger[aria-expanded='true'].svelte-jsd3h9 {color:var(--text);background:var(--surface-raised);}.info-popover.svelte-jsd3h9 {position:fixed;z-index:20;left:0;top:0;box-sizing:border-box;width:min(320px, calc(100vw - 24px));padding:10px 12px;border:1px solid var(--control-border);border-radius:var(--radius);background:var(--surface);color:var(--text);box-shadow:0 10px 28px var(--shadow-strong);font-size:var(--text-sm);font-weight:normal;text-align:left;white-space:normal;}.info-popover[hidden].svelte-jsd3h9 {display:none;}.info-popover.placing.svelte-jsd3h9 {visibility:hidden;}"
};
function tm(e, t) {
	dt(t, !0), Eu(e, em);
	let n = /* @__PURE__ */ I(null), r = /* @__PURE__ */ I(null), i = /* @__PURE__ */ I(""), a = /* @__PURE__ */ I(!1), o = /* @__PURE__ */ I(!1);
	function s() {
		if (!U(a) || !U(n) || !U(r)) return;
		let e = U(r).offsetWidth, t = U(r).offsetHeight, s = U(n).getBoundingClientRect(), c = Math.max(12, Math.min(s.left - 8, window.innerWidth - e - 12)), l = s.bottom + 6, u = l + t <= window.innerHeight - 12 ? l : Math.max(12, s.top - t - 6);
		L(i, `left:${Math.round(c)}px;top:${Math.round(u)}px`), L(o, !0);
	}
	async function c() {
		L(o, !1), L(a, !0), await dc(), s();
	}
	function l(e) {
		U(a) && (L(a, !1), L(o, !1), e && U(n)?.focus());
	}
	var u = Ep();
	ol("resize", wr, s), ol("scroll", wr, s), ol("pointerdown", wr, function(e) {
		let t = e.target;
		t instanceof Node && (U(n)?.contains(t) || U(r)?.contains(t) || l(!1));
	});
	var d = R(u);
	cf(d, (e) => L(n, e), () => U(n));
	var p = V(d, 2);
	let m;
	wu(R(p), () => t.children ?? f), N(p), cf(p, (e) => L(r, e), () => U(r)), N(u), H(() => {
		X(d, "aria-label", t.label), X(d, "aria-expanded", U(a)), X(d, "aria-controls", t.id), X(p, "id", t.id), m = nd(p, 1, "info-popover svelte-jsd3h9", null, m, { placing: !U(o) }), X(p, "hidden", !U(a)), id(p, U(i));
	}), W("keydown", u, function(e) {
		e.key === "Escape" && U(a) && (e.preventDefault(), e.stopPropagation(), l(!0));
	}), W("click", d, () => U(a) ? l(!0) : c()), K(e, u), ft();
}
sl(["keydown", "click"]);
var nm = {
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
}, rm = Object.values(nm), im = rm.map((e) => e.id), am = "highwater.theme.v1";
function om(e, t) {
	if (!e || e.length > 256) return "system";
	try {
		let n = JSON.parse(e);
		return typeof n == "string" && (n === "system" || t.includes(n)) ? n : "system";
	} catch {
		return "system";
	}
}
// src/lib/context-river/colors.ts
function sm(e, t) {
	return t.itemTypes[e] ?? t.itemTypes.other;
}
function cm(e, t, n) {
	return n.items[e.itemColorSlotById.get(t) ?? 0] ?? n.items[0];
}
function lm(e) {
	return _m("#11171c", e) >= _m("#ffffff", e) ? "#11171c" : "#ffffff";
}
function um(e) {
	let t = 0x811c9dc5;
	for (let n of e) t = Math.imul(t ^ (n.codePointAt(0) ?? 0), 16777619);
	return (t >>> 0) % 10;
}
function dm(e) {
	let [t, n, r] = hm(e), i = Math.cbrt(.41222147 * t + .53633254 * n + .05144599 * r), a = Math.cbrt(.2119035 * t + .68069955 * n + .10739696 * r), o = Math.cbrt(.08830246 * t + .28171884 * n + .6299787 * r);
	return [
		.21045426 * i + .79361779 * a - .00407205 * o,
		1.9779985 * i - 2.42859221 * a + .45059371 * o,
		.02590404 * i + .78277177 * a - .80867577 * o
	];
}
var fm = .14, pm = rm[0].items.map(() => Array(10).fill(fm));
for (let e of rm) {
	let t = e.items.map(dm);
	for (let [e, n] of t.entries()) {
		for (let r = 0; r < e; r++) {
			let i = Math.hypot(...n.map((e, n) => e - t[r][n]));
			pm[e][r] = pm[r][e] = Math.min(pm[e][r], i);
		}
		pm[e][e] = 0;
	}
}
function mm(e, t, n, r) {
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
		let i = um(e), a = i, o = 1e400, l = -1;
		for (let e = 0; e < 10; e += 1) {
			let t = (i + e) % 10, r = n.get(t) ?? 0;
			if (r > o) continue;
			let s = fm;
			for (let e of n.keys()) s = Math.min(s, pm[t][e]);
			if ((r < o || s > l) && (a = t, o = r, l = s), r === 0 && s === fm) break;
		}
		c.set(e, a);
	}
	return c;
}
function hm(e) {
	return [
		1,
		3,
		5
	].map((t) => {
		let n = Number.parseInt(e.slice(t, t + 2), 16) / 255;
		return n <= .03928 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4;
	});
}
function gm(e) {
	let t = hm(e);
	return .2126 * t[0] + .7152 * t[1] + .0722 * t[2];
}
function _m(e, t) {
	let n = Math.max(gm(e), gm(t)), r = Math.min(gm(e), gm(t));
	return (n + .05) / (r + .05);
}
var vm = function() {
	let e = ff("system"), t = ff(nm.dark), n = "system", r = null, i = null;
	function a() {
		let a = function(e, t) {
			return nm[e === "system" ? t ? "dark" : "light" : e];
		}(n, r?.matches ?? !0);
		e.set(n), t.set(a), i && (i.dataset.theme = a.id);
	}
	return {
		preference: pf(e),
		palette: pf(t),
		setPreference: function(e) {
			n = om(JSON.stringify(e), im), a();
			try {
				window.localStorage.setItem(am, JSON.stringify(n));
			} catch {}
		},
		setPalette: function(e) {
			t.set(nm[e]);
		},
		start: function() {
			i = document.documentElement;
			let o = i.getAttribute("data-theme"), s = null;
			try {
				s = window.localStorage.getItem(am);
			} catch {}
			n = om(s, im);
			try {
				r = window.matchMedia("(prefers-color-scheme: dark)");
			} catch {
				r = null;
			}
			let c = () => {
				n === "system" && a();
			};
			return r?.addEventListener("change", c), a(), () => {
				r?.removeEventListener("change", c), o === null ? i?.removeAttribute("data-theme") : i?.setAttribute("data-theme", o), i = null, r = null, n = "system", e.set(n), t.set(nm.dark);
			};
		}
	};
}(), ym = vm.palette;
// src/lib/context-river/format.ts
function bm(e) {
	let t = e?.stopReason;
	return t === "cache-warm" ? " · Cache warming" : t?.startsWith("usage:") ? ` · ${t.slice(6)}` : "";
}
var xm = new Intl.NumberFormat(void 0, {
	notation: "compact",
	maximumFractionDigits: 1
}), Sm = new Intl.NumberFormat(), Cm = new Intl.NumberFormat(void 0, {
	style: "currency",
	currency: "USD",
	currencyDisplay: "narrowSymbol",
	minimumFractionDigits: 2,
	maximumFractionDigits: 4
}), wm = new Intl.NumberFormat(void 0, {
	style: "currency",
	currency: "USD",
	currencyDisplay: "narrowSymbol",
	minimumFractionDigits: 2,
	maximumFractionDigits: 2
});
function Q(e) {
	return e == null ? "Unknown" : xm.format(e);
}
function Tm(e) {
	return e.map(({ startCall: e, endCall: t }) => e === t ? `call ${e}` : `calls ${e}–${t}`).join(", ");
}
function $(e) {
	return Sm.format(e);
}
var Em = new Intl.NumberFormat(void 0, {
	style: "currency",
	currency: "USD",
	currencyDisplay: "narrowSymbol",
	maximumSignificantDigits: 2
});
function eh(e) {
	return e == null ? "Unknown" : e > 0 && e < 1e-4 ? `<${Cm.format(1e-4)}` : Cm.format(e);
}
function th(e) {
	return e == null ? "Unknown" : e > 0 && e < .01 ? `<${wm.format(.01)}` : wm.format(e);
}
function nh(e) {
	return e == null ? "Unknown" : `${(e * 100).toFixed(+(e < .1))}%`;
}
function rh(e, t) {
	let n = t === "calculatedTokens" ? "calculated tokens" : t === "estimatedTokens" ? "estimated tokens" : t === "serializedBytes" ? "serialized bytes" : t === "unavailable" ? "unknown weight" : t;
	return `${xm.format(e)} ${n}`;
}
function ih(e) {
	return e === null ? "Unknown" : `${xm.format(e)} token-turns`;
}
function ah(e, t) {
	return `${Sm.format(e)} / ${Sm.format(t)}`;
}
// src/lib/components/CopyButton.svelte
var oh = /* @__PURE__ */ G("<span class=\"copy-control svelte-1kw4msz\"><button type=\"button\" class=\"svelte-1kw4msz\">Copy</button> <span class=\"copy-status svelte-1kw4msz\" role=\"status\"> </span></span>"), sh = {
	hash: "svelte-1kw4msz",
	code: ".copy-control.svelte-1kw4msz {display:inline-flex;flex-wrap:wrap;align-items:center;gap:5px 8px;min-width:0;}button.svelte-1kw4msz {background:var(--surface);border:1px solid var(--separator);border-radius:var(--control-radius);color:var(--text);cursor:pointer;padding:3px 7px;font:inherit;font-size:var(--text-xs);}.copy-status.svelte-1kw4msz {color:var(--secondary);font-size:var(--text-xs);}"
};
function ch(e, t) {
	dt(t, !0), Eu(e, sh);
	let n = /* @__PURE__ */ I("");
	var r = oh(), i = R(r), a = B(V(i, 2), !0);
	N(r), H(() => {
		X(i, "aria-label", `Copy ${t.label}`), q(a, U(n));
	}), W("click", i, async function() {
		try {
			let e = typeof navigator > "u" ? void 0 : navigator.clipboard;
			if (!e?.writeText) {
				L(n, `Clipboard is unavailable. Select the ${t.label} text and copy it manually.`);
				return;
			}
			await e.writeText(t.value), L(n, `${t.label.charAt(0).toUpperCase()}${t.label.slice(1)} copied.`);
		} catch {
			L(n, `Could not copy ${t.label}. Select the text and copy it manually.`);
		}
	}), K(e, r), ft();
}
sl(["click"]);
// node_modules/d3-hierarchy/dist/d3-hierarchy.mjs
function lh(e) {
	var t = 0, n = e.children, r = n && n.length;
	if (!r) t = 1;
	else for (; --r >= 0;) t += n[r].value;
	e.value = t;
}
function uh(e, t) {
	if (e === t) return e;
	var n = e.ancestors(), r = t.ancestors(), i = null;
	for (e = n.pop(), t = r.pop(); e === t;) i = e, e = n.pop(), t = r.pop();
	return i;
}
function dh(e, t) {
	e instanceof Map ? (e = [void 0, e], t === void 0 && (t = ph)) : t === void 0 && (t = fh);
	for (var n = new gh(e), r, i = [n], a, o, s, c; r = i.pop();) if ((o = t(r.data)) && (c = (o = Array.from(o)).length)) for (r.children = o, s = c - 1; s >= 0; --s) i.push(a = o[s] = new gh(o[s])), a.parent = r, a.depth = r.depth + 1;
	return n.eachBefore(hh);
}
function fh(e) {
	return e.children;
}
function ph(e) {
	return Array.isArray(e) ? e[1] : null;
}
function mh(e) {
	e.data.value !== void 0 && (e.value = e.data.value), e.data = e.data.data;
}
function hh(e) {
	var t = 0;
	do
		e.height = t;
	while ((e = e.parent) && e.height < ++t);
}
function gh(e) {
	this.data = e, this.depth = this.height = 0, this.parent = null;
}
gh.prototype = dh.prototype = {
	constructor: gh,
	count: function() {
		return this.eachAfter(lh);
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
		for (var t = this, n = uh(t, e), r = [t]; t !== n;) t = t.parent, r.push(t);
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
		return dh(this).eachBefore(mh);
	},
	[Symbol.iterator]: function* () {
		var e = this, t, n = [e], r, i, a;
		do
			for (t = n.reverse(), n = []; e = t.pop();) if (yield e, r = e.children) for (i = 0, a = r.length; i < a; ++i) n.push(r[i]);
		while (n.length);
	}
};
function _h() {
	return 0;
}
function vh(e) {
	return function() {
		return e;
	};
}
function yh(e) {
	e.x0 = Math.round(e.x0), e.y0 = Math.round(e.y0), e.x1 = Math.round(e.x1), e.y1 = Math.round(e.y1);
}
function bh(e, t, n, r, i) {
	for (var a = e.children, o, s = -1, c = a.length, l = e.value && (r - t) / e.value; ++s < c;) o = a[s], o.y0 = n, o.y1 = i, o.x0 = t, o.x1 = t += o.value * l;
}
Object.create(gh.prototype);
function xh(e, t, n, r, i) {
	for (var a = e.children, o, s = -1, c = a.length, l = e.value && (i - n) / e.value; ++s < c;) o = a[s], o.x0 = t, o.x1 = r, o.y0 = n, o.y1 = n += o.value * l;
}
var Sh = (1 + Math.sqrt(5)) / 2;
function Ch(e, t, n, r, i, a) {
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
		}), c.dice ? bh(c, n, r, i, h ? r += m * g / h : a) : xh(c, n, r, h ? n += p * g / h : i, a), h -= g, u = d;
	}
	return o;
}
var wh = (function e(t) {
	function n(e, n, r, i, a) {
		Ch(t, e, n, r, i, a);
	}
	return n.ratio = function(t) {
		return e((t = +t) > 1 ? t : 1);
	}, n;
})(Sh);
function Th() {
	var e = wh, t = !1, n = 1, r = 1, i = [0], a = _h, o = _h, s = _h, c = _h, l = _h;
	function u(e) {
		return e.x0 = e.y0 = 0, e.x1 = n, e.y1 = r, e.eachBefore(d), i = [0], t && e.eachBefore(yh), e;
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
		return arguments.length ? (a = typeof e == "function" ? e : vh(+e), u) : a;
	}, u.paddingOuter = function(e) {
		return arguments.length ? u.paddingTop(e).paddingRight(e).paddingBottom(e).paddingLeft(e) : u.paddingTop();
	}, u.paddingTop = function(e) {
		return arguments.length ? (o = typeof e == "function" ? e : vh(+e), u) : o;
	}, u.paddingRight = function(e) {
		return arguments.length ? (s = typeof e == "function" ? e : vh(+e), u) : s;
	}, u.paddingBottom = function(e) {
		return arguments.length ? (c = typeof e == "function" ? e : vh(+e), u) : c;
	}, u.paddingLeft = function(e) {
		return arguments.length ? (l = typeof e == "function" ? e : vh(+e), u) : l;
	}, u;
}
(function e(t) {
	function n(e, n, r, i, a) {
		if ((o = e._squarify) && o.ratio === t) for (var o, s, c, l, u = -1, d, f = o.length, p = e.value; ++u < f;) {
			for (s = o[u], c = s.children, l = s.value = 0, d = c.length; l < d; ++l) s.value += c[l].value;
			s.dice ? bh(s, n, r, i, p ? r += (a - r) * s.value / p : a) : xh(s, n, r, p ? n += (i - n) * s.value / p : i, a), p -= s.value;
		}
		else e._squarify = o = Ch(t, e, n, r, i, a), o.ratio = t;
	}
	return n.ratio = function(t) {
		return e((t = +t) > 1 ? t : 1);
	}, n;
})(Sh);
var Eh = {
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
function eg(e) {
	return Eh[e][0];
}
function tg(e) {
	return Eh[e][1];
}
// src/lib/item-label.ts
var ng = {
	system: "System context",
	toolDefinition: "Tool definition",
	userMessage: "User message",
	assistantMessage: "Assistant message",
	toolResult: "Tool result",
	compactionSummary: "Compaction summary",
	customMessage: eg("customMessage"),
	branchSummary: "Branch summary",
	thinking: "Thinking",
	unrecordedContext: "Unrecorded request context",
	other: "Context item"
};
function rg(e, t = "Unlabelled context item") {
	let n = e?.label;
	if (e?.kind === "customMessage" && n === "Custom context message") return ng.customMessage;
	if (n && n.trim().length > 0) return n;
	let r = e?.preview?.text;
	if (r && r.trim().length > 0) return r;
	if (e) {
		let n = e.kind.trim();
		return (ng[n] ?? n.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/^\w/, (e) => e.toUpperCase())) || t;
	}
	return t;
}
function ig(e) {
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
function ag(e) {
	let t = e.map((e) => {
		let t = rg(e);
		return {
			id: e.id,
			fullLabel: t,
			source: ig(t)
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
var og = {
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
function sg(e) {
	return Object.prototype.hasOwnProperty.call(og, e) ? og[e] : null;
}
// src/lib/composition.ts
var cg = [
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
], lg = (e, t) => ({
	width: e,
	height: t,
	rectangles: [],
	groups: []
});
function ug(e) {
	return typeof e == "number" && Number.isSafeInteger(e) && e >= 0 ? e : null;
}
function dg(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		let e = sg(n) ?? {
			title: "Additional estimate limitation",
			impact: "Select this item to inspect additional diagnostics."
		};
		t.set(e.title, e);
	}
	return [...t.values()];
}
function fg(e, t) {
	return e < t ? -1 : +(e > t);
}
function pg(e) {
	return [...e].sort((e, t) => function(e, t) {
		return e.tokens === null ? t.tokens === null ? 0 : 1 : t.tokens === null ? -1 : t.tokens - e.tokens;
	}(e, t) || e.sourceOrder - t.sourceOrder || fg(e.id, t.id));
}
function mg(e, t) {
	return e === null || e > t ? null : t - e;
}
function hg({ item: e, sourceOrder: t, tokens: n, ageAtCall: r, estimateMethods: i, estimateCoverage: a, explanations: o, knownContributionCount: s, missingContributionCount: c, partialEstimateContributionCount: l, unavailableCoverageContributionCount: u, scopePresenceCount: d, overflowed: f }) {
	return {
		id: e.id,
		kind: e.kind,
		kindLabel: eg(e.kind),
		label: rg(e),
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
function gg(e) {
	let t = function(e) {
		return cg.flatMap((t) => {
			let n = pg(e.filter((e) => e.kind === t));
			return n.length === 0 ? [] : [{
				kind: t,
				label: tg(t),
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
function _g(e, t) {
	let n = e.callByIndex.get(t);
	if (!n) return null;
	let r = e.analysis.modelCalls, i = r.findIndex((e) => e.index === t), a = new Map(r.map((e, t) => [e.index, t])), o = /* @__PURE__ */ new Set(), s = 0, c = !1, l = 0, u = [];
	return n.contextItemIds.forEach((t, r) => {
		if (o.has(t)) return;
		o.add(t);
		let d = e.itemById.get(t);
		if (!d) return;
		let f = n.tokenizationProfileId ? e.itemEstimateByProfile.get(t)?.get(n.tokenizationProfileId) ?? null : null, p = ug(f?.tokens), m = p === null ? 0 : 1, h = +(p === null), g = +(f?.coverage === "partial"), _ = +(f?.coverage === "unavailable");
		p !== null && (l += 1, s > 2 ** 53 - 1 - p ? c = !0 : s += p);
		let v = a.get(d.firstModelCall) ?? null, y = f ? [f.method] : [], b = p === null ? "unavailable" : f?.coverage ?? "unavailable";
		u.push(hg({
			item: d,
			sourceOrder: r,
			tokens: p,
			ageAtCall: mg(v, i),
			estimateMethods: y,
			estimateCoverage: b,
			explanations: dg(f?.noteCodes ?? []),
			knownContributionCount: m,
			missingContributionCount: h,
			partialEstimateContributionCount: g,
			unavailableCoverageContributionCount: _,
			scopePresenceCount: 1,
			overflowed: !1
		}));
	}), {
		...gg({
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
function vg(e, t = null) {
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
			let m = ug(p?.tokens);
			p?.coverage === "partial" && (f.partialEstimateContributionCount += 1), p?.coverage === "unavailable" && (f.unavailableCoverageContributionCount += 1), m === null || !p ? f.missingContributionCount += 1 : (u += 1, f.knownContributionCount += 1, f.totalTokens > 2 ** 53 - 1 - m ? f.overflowed = !0 : f.overflowed || (f.totalTokens += m), c > 2 ** 53 - 1 - m ? l = !0 : l || (c += m));
		}
	}
	let f = [...o.values()].sort((e, t) => e.sourceOrder - t.sourceOrder || fg(e.item.id, t.item.id)).map((e) => {
		let t = e.overflowed, n = e.knownContributionCount === 0 || t ? null : e.totalTokens, i = e.knownContributionCount === 0 ? "unavailable" : e.missingContributionCount > 0 || e.partialEstimateContributionCount > 0 || e.unavailableCoverageContributionCount > 0 ? "partial" : "complete";
		return hg({
			item: e.item,
			sourceOrder: e.sourceOrder,
			tokens: n,
			ageAtCall: mg(e.firstPresencePosition, r),
			estimateMethods: [...e.methods].sort(),
			estimateCoverage: i,
			explanations: dg([...e.explanationCodes].sort()),
			knownContributionCount: e.knownContributionCount,
			missingContributionCount: e.missingContributionCount,
			partialEstimateContributionCount: e.partialEstimateContributionCount,
			unavailableCoverageContributionCount: e.unavailableCoverageContributionCount,
			scopePresenceCount: e.scopePresenceCount,
			overflowed: t
		});
	}), p = [...s].sort();
	return {
		...gg({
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
function yg() {
	let e = null, t = /* @__PURE__ */ new Map();
	return {
		get retainedEntryCount() {
			return t.size;
		},
		get(n, r, i) {
			e !== n && (t.clear(), e = n);
			let a = t.get(r);
			if (a?.endpoint === i) return a.projection;
			let o = r === "atCall" ? i === null ? null : _g(n, i) : vg(n, i);
			return t.set(r, {
				endpoint: i,
				projection: o
			}), o;
		}
	};
}
function bg(e, t, n = 10) {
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
function xg(e, t, n) {
	if (!Number.isFinite(t) || !Number.isFinite(n) || t <= 0 || n <= 0 || !e.hasPositiveWeights || e.totalOverflow) return lg(Number.isFinite(t) && t > 0 ? t : 0, Number.isFinite(n) && n > 0 ? n : 0);
	let r = dh({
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
	}).sum((e) => e.item?.tokens ?? 0), i = Th().size([t, n]).tile(wh).paddingInner(2).paddingTop((e) => e.depth === 1 ? 15 : 0).round(!1)(r), a = new Map(pg(e.items).map((e, t) => [e.id, t])), o = [], s = [];
	return i.each((e) => {
		let t = e.x1 - e.x0, n = e.y1 - e.y0;
		e.depth === 1 && e.data.kind && t > 0 && n > 0 && s.push({
			kind: e.data.kind,
			label: e.data.label,
			x: e.x0,
			y: e.y0,
			width: t,
			height: n,
			labelText: t >= 58 && n >= 17 ? bg(e.data.label, t, 9) : ""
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
			labelText: c ? bg(r.label, t, 10) : "",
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
var Sg = /* @__PURE__ */ G("<div class=\"presentation-controls svelte-8fl9lq\" role=\"group\" aria-label=\"Composition presentation\"><button type=\"button\" class=\"svelte-8fl9lq\">Treemap</button> <button type=\"button\" class=\"svelte-8fl9lq\">List</button></div>"), Cg = /* @__PURE__ */ G("<div class=\"composition-controls svelte-8fl9lq\"><div class=\"scope-controls svelte-8fl9lq\" role=\"group\" aria-label=\"Composition scope\"><button type=\"button\" class=\"svelte-8fl9lq\">At call</button> <button type=\"button\" class=\"svelte-8fl9lq\">Cumulative</button></div> <!></div>"), wg = /* @__PURE__ */ G("<div class=\"empty-state svelte-8fl9lq\"><h3 class=\"svelte-8fl9lq\">No model-call usage</h3> <p class=\"svelte-8fl9lq\">This session has no model calls. Terminal items remain available in Context lifespans.</p></div>"), Tg = /* @__PURE__ */ G("<div class=\"empty-state svelte-8fl9lq\"><p class=\"svelte-8fl9lq\">Pin a call to inspect its item estimates.</p> <button type=\"button\">Inspect latest call</button></div>"), Eg = /* @__PURE__ */ G("<div class=\"empty-state svelte-8fl9lq\"><p class=\"svelte-8fl9lq\">Preparing composition…</p></div>"), e_ = /* @__PURE__ */ G("<p class=\"endpoint-status svelte-8fl9lq\" role=\"status\"> </p>"), t_ = /* @__PURE__ */ G("<button type=\"button\">Whole session</button>"), n_ = /* @__PURE__ */ G("<div class=\"endpoint-actions svelte-8fl9lq\"><div class=\"call-stepper svelte-8fl9lq\" role=\"group\" aria-label=\"Inspect adjacent calls\"><button type=\"button\" aria-label=\"Inspect previous call\">Previous call</button> <button type=\"button\" aria-label=\"Inspect next call\">Next call</button></div> <!></div>"), r_ = /* @__PURE__ */ G("<p class=\"coverage-headline svelte-8fl9lq\"> </p>"), i_ = /* @__PURE__ */ G("<span> </span>"), a_ = /* @__PURE__ */ G("<li> <code class=\"svelte-8fl9lq\"> </code> <!></li>"), o_ = /* @__PURE__ */ G("<ul class=\"svelte-8fl9lq\"></ul>"), s_ = /* @__PURE__ */ G("<p class=\"svelte-8fl9lq\"><code class=\"svelte-8fl9lq\"> </code> <!></p>"), c_ = /* @__PURE__ */ G("<p class=\"coverage-status svelte-8fl9lq\" role=\"status\"> </p>"), l_ = /* @__PURE__ */ G("<p class=\"coverage-status svelte-8fl9lq\">All numeric item estimates are zero; no equal-area rectangles are substituted.</p>"), u_ = /* @__PURE__ */ G("<p class=\"coverage-status svelte-8fl9lq\">No numeric item estimates are available in this scope; showing the complete List.</p>"), d_ = /* @__PURE__ */ G("<p class=\"omission-note svelte-8fl9lq\" role=\"status\"> <button type=\"button\" class=\"svelte-8fl9lq\">View all in List</button></p>"), f_ = /* @__PURE__ */ _l("<clipPath><rect></rect></clipPath>"), p_ = /* @__PURE__ */ _l("<text class=\"svelte-8fl9lq\"> </text>"), m_ = /* @__PURE__ */ _l("<g class=\"kind-group svelte-8fl9lq\"><title> </title><rect class=\"svelte-8fl9lq\"></rect><rect class=\"header-hover svelte-8fl9lq\"></rect><!></g>"), h_ = /* @__PURE__ */ _l("<text class=\"tile-value svelte-8fl9lq\"> </text>"), g_ = /* @__PURE__ */ _l("<g aria-hidden=\"true\"><text class=\"svelte-8fl9lq\"> </text><!></g>"), __ = /* @__PURE__ */ _l("<g role=\"option\" tabindex=\"-1\"><title> </title><rect fill-opacity=\"1\"></rect><!></g>"), v_ = /* @__PURE__ */ G("<!> <div class=\"treemap-frame svelte-8fl9lq\"><svg class=\"composition-treemap svelte-8fl9lq\" role=\"listbox\" tabindex=\"0\"><defs><!><!></defs><!><!></svg></div>", 1), y_ = /* @__PURE__ */ G("<small class=\"svelte-8fl9lq\"> </small>"), b_ = /* @__PURE__ */ G("<small class=\"svelte-8fl9lq\"> <!></small>"), x_ = /* @__PURE__ */ G("<div role=\"option\" tabindex=\"-1\"><span class=\"kind-mark svelte-8fl9lq\" aria-hidden=\"true\"></span> <span class=\"row-label svelte-8fl9lq\"><b class=\"svelte-8fl9lq\"> </b> <small class=\"svelte-8fl9lq\"> </small> <!> <!> <!></span> <span class=\"row-measures svelte-8fl9lq\"><b class=\"svelte-8fl9lq\"> </b> <small class=\"svelte-8fl9lq\"> </small> <small class=\"svelte-8fl9lq\"> </small></span></div>"), S_ = /* @__PURE__ */ G("<div class=\"composition-list svelte-8fl9lq\" role=\"listbox\" tabindex=\"0\"></div>"), C_ = /* @__PURE__ */ G("<span class=\"svelte-8fl9lq\"> </span> <!>", 1), w_ = /* @__PURE__ */ G("<span class=\"svelte-8fl9lq\"> </span>"), T_ = /* @__PURE__ */ G("<button type=\"button\" class=\"svelte-8fl9lq\">Reveal in River</button>"), E_ = /* @__PURE__ */ G("<section class=\"selected-composition-item svelte-8fl9lq\" aria-label=\"Selected item in Composition\"><div class=\"selected-summary-copy svelte-8fl9lq\"><strong class=\"svelte-8fl9lq\"> </strong> <!></div> <div class=\"selected-item-actions svelte-8fl9lq\"><button type=\"button\" class=\"svelte-8fl9lq\">View details</button> <button type=\"button\" class=\"svelte-8fl9lq\">Find in lifespans</button> <!></div></section>"), e1 = /* @__PURE__ */ G("<details class=\"reconciliation svelte-8fl9lq\"><summary class=\"svelte-8fl9lq\">Compare with provider usage</summary> <p class=\"svelte-8fl9lq\">Comparison is informational; it does not validate request overhead or change composition\n          areas.</p> <dl class=\"svelte-8fl9lq\"><div><dt class=\"svelte-8fl9lq\">Provider prompt</dt> <dd class=\"svelte-8fl9lq\"> </dd></div> <div><dt class=\"svelte-8fl9lq\">Calculated visible context</dt> <dd class=\"svelte-8fl9lq\"> </dd></div> <div><dt class=\"svelte-8fl9lq\">Known request framing</dt> <dd class=\"svelte-8fl9lq\"> </dd></div> <div><dt class=\"svelte-8fl9lq\">Difference</dt> <dd class=\"svelte-8fl9lq\"> </dd></div></dl></details>"), t1 = /* @__PURE__ */ G("<!> <header class=\"composition-header svelte-8fl9lq\"><div class=\"scope-title svelte-8fl9lq\"><h3 class=\"svelte-8fl9lq\"> </h3> <p class=\"svelte-8fl9lq\"> </p></div> <!></header> <!> <div class=\"composition-totals svelte-8fl9lq\" aria-label=\"Composition totals and coverage\"><strong class=\"svelte-8fl9lq\"> <!></strong> <span> <!></span> <!></div> <details class=\"coverage-details svelte-8fl9lq\"><summary class=\"svelte-8fl9lq\">Diagnostics</summary> <p class=\"svelte-8fl9lq\"> </p> <!> <p class=\"svelte-8fl9lq\"> </p></details> <!> <!> <details class=\"composition-help svelte-8fl9lq\"><summary class=\"svelte-8fl9lq\">Composition help</summary> <div class=\"help-content svelte-8fl9lq\"><p class=\"svelte-8fl9lq\"><!></p> <p class=\"svelte-8fl9lq\">Areas are approximate because kind-group gutters reduce their space. Zero and unavailable\n          values are never enlarged. Item colors are stable identity cues shared with River, not\n          cache or cost states; labels, group boundaries, and selection also carry meaning.</p> <p class=\"svelte-8fl9lq\">Select a tile or use List to inspect an item; use River zoom/select to investigate its\n          call placement, and search or filter lifespans to compare persistence.</p></div></details> <!> <!> <!>", 1), n1 = /* @__PURE__ */ G("<section class=\"composition svelte-8fl9lq\" aria-label=\"Context composition\"><!> <!></section>"), r1 = {
	hash: "svelte-8fl9lq",
	code: ".composition.svelte-8fl9lq {min-width:0;container:composition / inline-size;}.composition-controls.svelte-8fl9lq,\n  .scope-controls.svelte-8fl9lq,\n  .presentation-controls.svelte-8fl9lq,\n  .composition-header.svelte-8fl9lq,\n  .endpoint-actions.svelte-8fl9lq,\n  .call-stepper.svelte-8fl9lq {display:flex;flex-wrap:wrap;align-items:center;gap:8px;}.composition-controls.svelte-8fl9lq {justify-content:space-between;gap:8px 16px;margin-bottom:10px;}.scope-controls.svelte-8fl9lq button[aria-pressed='true']:where(.svelte-8fl9lq),\n  .presentation-controls.svelte-8fl9lq button[aria-pressed='true']:where(.svelte-8fl9lq) {border-color:var(--accent);background:var(--action);color:var(--active-text);}.composition-header.svelte-8fl9lq {justify-content:space-between;margin:8px 0;}.endpoint-status.svelte-8fl9lq {margin:6px 0;color:var(--warning);font-size:var(--text-sm);}.scope-title.svelte-8fl9lq {min-width:0;}h3.svelte-8fl9lq {margin:0;color:var(--text-strong);font-size:var(--text-lg);}.composition-header.svelte-8fl9lq p:where(.svelte-8fl9lq),\n  .empty-state.svelte-8fl9lq p:where(.svelte-8fl9lq) {margin:3px 0 0;color:var(--secondary);font-size:var(--text-sm);overflow-wrap:anywhere;}.endpoint-actions.svelte-8fl9lq {justify-content:flex-end;}.composition-totals.svelte-8fl9lq {display:flex;flex-wrap:wrap;gap:5px 14px;color:var(--text);font-size:var(--text-sm);font-variant-numeric:tabular-nums;}.composition-totals.svelte-8fl9lq strong:where(.svelte-8fl9lq) {color:var(--text-strong);}.coverage-headline.svelte-8fl9lq,\n  .coverage-status.svelte-8fl9lq,\n  .omission-note.svelte-8fl9lq {margin:6px 0;color:var(--warning);font-size:var(--text-sm);}.coverage-headline.svelte-8fl9lq {color:var(--text-strong);font-weight:650;}.coverage-details.svelte-8fl9lq {margin:6px 0;color:var(--secondary);font-size:var(--text-sm);}.coverage-details.svelte-8fl9lq p:where(.svelte-8fl9lq) {max-width:75ch;margin:5px 0;}.omission-note.svelte-8fl9lq button:where(.svelte-8fl9lq) {margin-left:7px;padding:3px 7px;font-size:var(--text-xs);}.composition-help.svelte-8fl9lq,\n  .reconciliation.svelte-8fl9lq {margin:8px 0;color:var(--secondary);font-size:var(--text-sm);}summary.svelte-8fl9lq {width:fit-content;color:var(--text);cursor:pointer;}.help-content.svelte-8fl9lq {max-width:75ch;padding:4px 0 0 12px;}.help-content.svelte-8fl9lq p:where(.svelte-8fl9lq),\n  .reconciliation.svelte-8fl9lq p:where(.svelte-8fl9lq),\n  .coverage-details.svelte-8fl9lq ul:where(.svelte-8fl9lq) {display:grid;gap:5px;padding-left:20px;overflow-wrap:anywhere;}.coverage-details.svelte-8fl9lq code:where(.svelte-8fl9lq) {overflow-wrap:anywhere;}.reconciliation.svelte-8fl9lq dl:where(.svelte-8fl9lq) {display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:6px 12px;margin:7px 0 0;}dt.svelte-8fl9lq {color:var(--muted);font-size:10px;}dd.svelte-8fl9lq {margin:2px 0 0;color:var(--text);font-size:var(--text-sm);font-variant-numeric:tabular-nums;overflow-wrap:anywhere;}.treemap-frame.svelte-8fl9lq {width:100%;overflow:auto;border:1px solid var(--separator);border-radius:var(--radius);background:var(--plot);}.composition-treemap.svelte-8fl9lq {display:block;max-width:100%;background:var(--plot);}.kind-group.svelte-8fl9lq rect:where(.svelte-8fl9lq) {fill:none;stroke:var(--text);stroke-opacity:0.52;stroke-width:1;pointer-events:none;}.kind-group.svelte-8fl9lq .header-hover:where(.svelte-8fl9lq) {stroke:none;pointer-events:all;}.kind-group.svelte-8fl9lq text:where(.svelte-8fl9lq) {fill:var(--text-strong);font-size:9px;font-weight:600;pointer-events:none;}.composition-treemap.svelte-8fl9lq g[role='option']:where(.svelte-8fl9lq) {cursor:pointer;}.composition-treemap.svelte-8fl9lq g[role='option']:where(.svelte-8fl9lq) rect:where(.svelte-8fl9lq) {stroke:var(--plot);stroke-width:1;}.composition-treemap.svelte-8fl9lq:focus g[role='option'].active:where(.svelte-8fl9lq) rect:where(.svelte-8fl9lq) {stroke:var(--accent);stroke-width:2;}.composition-treemap.svelte-8fl9lq g[role='option'].selected:where(.svelte-8fl9lq) rect:where(.svelte-8fl9lq) {stroke:var(--selection);stroke-width:2;}.composition-treemap.svelte-8fl9lq g[role='option']:where(.svelte-8fl9lq) rect.partial:where(.svelte-8fl9lq) {stroke:var(--warning);stroke-dasharray:3 2;}.composition-treemap.svelte-8fl9lq g[role='option']:where(.svelte-8fl9lq) text:where(.svelte-8fl9lq) {fill:var(--text);font-size:10px;pointer-events:none;}.composition-treemap.svelte-8fl9lq g[role='option']:where(.svelte-8fl9lq) text.tile-value:where(.svelte-8fl9lq) {fill:var(--text);font-size:9px;}.composition-list.svelte-8fl9lq {display:grid;gap:3px;max-height:390px;overflow:auto;padding:3px;border:1px solid var(--separator);border-radius:var(--radius);background:var(--plot);overscroll-behavior:contain;}.composition-row.svelte-8fl9lq {display:grid;grid-template-columns:10px minmax(0, 1fr) minmax(130px, 0.55fr);align-items:center;gap:8px;min-width:0;padding:7px;border:1px solid transparent;border-radius:var(--control-radius);cursor:pointer;}.composition-list.svelte-8fl9lq:focus .composition-row.active:where(.svelte-8fl9lq) {border-color:var(--accent);background:var(--surface-raised);}.composition-row.selected.svelte-8fl9lq {border-color:var(--selection);background:var(--action);}.composition-row.unavailable.svelte-8fl9lq {color:var(--secondary);}.kind-mark.svelte-8fl9lq {width:9px;height:9px;border-radius:var(--radius-small);}.row-label.svelte-8fl9lq,\n  .row-measures.svelte-8fl9lq {display:grid;min-width:0;gap:2px;}.row-label.svelte-8fl9lq b:where(.svelte-8fl9lq) {overflow-wrap:anywhere;color:var(--text-strong);font-size:var(--text-sm);}.row-label.svelte-8fl9lq small:where(.svelte-8fl9lq),\n  .row-measures.svelte-8fl9lq small:where(.svelte-8fl9lq) {color:var(--secondary);font-size:10px;overflow-wrap:anywhere;}.row-measures.svelte-8fl9lq {text-align:right;font-variant-numeric:tabular-nums;}.row-measures.svelte-8fl9lq b:where(.svelte-8fl9lq) {color:var(--text-strong);font-size:var(--text-sm);}.selected-composition-item.svelte-8fl9lq {display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 14px;min-height:46px;margin-top:9px;padding:var(--control-padding);border:1px solid var(--separator);border-radius:var(--control-radius);background:var(--plot);}.selected-summary-copy.svelte-8fl9lq {display:grid;min-width:0;gap:2px;}.selected-summary-copy.svelte-8fl9lq strong:where(.svelte-8fl9lq),\n  .selected-summary-copy.svelte-8fl9lq span:where(.svelte-8fl9lq),\n  .selected-summary-copy.svelte-8fl9lq small:where(.svelte-8fl9lq) {overflow-wrap:anywhere;}.selected-summary-copy.svelte-8fl9lq strong:where(.svelte-8fl9lq) {color:var(--text-strong);font-size:var(--text-sm);}.selected-summary-copy.svelte-8fl9lq span:where(.svelte-8fl9lq),\n  .selected-summary-copy.svelte-8fl9lq small:where(.svelte-8fl9lq) {color:var(--secondary);font-size:var(--text-xs);}.selected-item-actions.svelte-8fl9lq {display:flex;flex-wrap:wrap;gap:6px;}.selected-item-actions.svelte-8fl9lq button:where(.svelte-8fl9lq) {padding:5px 7px;font-size:var(--text-xs);}.empty-state.svelte-8fl9lq {padding:12px;border:1px solid var(--separator);border-radius:var(--radius);background:var(--plot);}\n  @container composition (max-width: 590px) {.composition-header.svelte-8fl9lq {align-items:flex-start;}\n  }\n  @container composition (max-width: 390px) {.composition-row.svelte-8fl9lq {grid-template-columns:10px minmax(0, 1fr);}.row-measures.svelte-8fl9lq {grid-column:2;text-align:left;}\n  }"
};
function i1(e, t) {
	dt(t, !0), Eu(e, r1);
	let n = () => gf(o, "$threadLabels", i), r = () => gf(ym, "$activePalette", i), [i, a] = _f(), { labels: o } = Sf(), s = Z(t, "pinnedCallIndex", 3, null), c = Z(t, "selectedItemId", 3, null), l = Z(t, "isVisible", 3, !1), u = Z(t, "scope", 7, "cumulative"), d = Z(t, "endpointNotice", 3, ""), f = Z(t, "onScopeChange", 3, null), p = Z(t, "onUnpinCall", 3, () => {}), m = Z(t, "onRevealInRiver", 3, () => {}), h = Z(t, "onViewDetails", 3, () => {}), g = Z(t, "onFindInLifespans", 3, () => {}), _ = Z(t, "compact", 3, !1), v = /* @__PURE__ */ I(void 0), y = /* @__PURE__ */ I(null), b = /* @__PURE__ */ I(null), x = /* @__PURE__ */ I(800), S = /* @__PURE__ */ I(null), C = /* @__PURE__ */ F(() => U(S) ?? (_() ? "list" : "treemap")), w = /* @__PURE__ */ I(null), T = yg(), ee = /* @__PURE__ */ F(() => t.indexed.analysis.modelCalls), E = /* @__PURE__ */ F(() => s() === null ? -1 : U(ee).findIndex((e) => e.index === s())), D = /* @__PURE__ */ F(() => U(E) < 0 ? null : U(ee)[U(E)]), O = /* @__PURE__ */ F(() => U(E) > 0 ? U(ee)[U(E) - 1] : null), te = /* @__PURE__ */ F(() => U(E) >= 0 && U(E) < U(ee).length - 1 ? U(ee)[U(E) + 1] : null), k = /* @__PURE__ */ F(() => l() ? T.get(t.indexed, u(), s()) : null), A = /* @__PURE__ */ F(() => U(k) ? pg(U(k).items) : []), ne = /* @__PURE__ */ F(() => U(k) !== null && U(k).hasPositiveWeights && !U(k).totalOverflow), re = /* @__PURE__ */ F(() => U(k) && U(ne) ? xg(U(k), U(x), 360) : {
		width: U(x),
		height: 360,
		rectangles: [],
		groups: []
	}), ie = /* @__PURE__ */ F(() => new Set(U(re).rectangles.map(({ item: e }) => e.id))), ae = /* @__PURE__ */ F(() => U(ne) && U(re).rectangles.length > 0), oe = /* @__PURE__ */ F(() => U(ae) ? U(C) : "list"), se = /* @__PURE__ */ F(() => U(oe) === "treemap" ? U(A).filter((e) => U(ie).has(e.id)) : U(A));
	da(() => {
		U(se).length > 0 && !U(se).some((e) => e.id === U(w)) && L(w, U(se)[0].id, !0);
	});
	let ce = /* @__PURE__ */ F(() => U(se).findIndex((e) => e.id === U(w))), le = /* @__PURE__ */ F(() => U(A).findIndex((e) => e.id === U(w))), ue = /* @__PURE__ */ F(() => U(le) < 0 ? void 0 : tt(U(le))), de = /* @__PURE__ */ F(() => c() ? t.indexed.itemById.get(c()) ?? null : null), fe = /* @__PURE__ */ F(() => U(k)?.items.find((e) => e.id === c()) ?? null), j = /* @__PURE__ */ F(() => U(de) !== null && U(de).presence.length > 0), pe = /* @__PURE__ */ F(() => (U(k)?.profileIds ?? []).map((e) => {
		let n = t.indexed.analysis.tokenAnalysis.profiles.find((t) => t.id === e);
		return {
			id: e,
			description: n ? `${n.provider} / ${n.model} · ${rt(n.method)}` : "Tokenization profile unavailable"
		};
	})), me = /* @__PURE__ */ F(() => U(pe).length === 0 ? "Token estimate method unavailable" : U(pe).length === 1 ? U(pe)[0].description : `Mixed profiles across ${Q(U(pe).length)} call profiles`), he = /* @__PURE__ */ F(() => u() === "atCall" ? U(D) ? `Context composition · Call ${U(D).index}${bm(U(D))}` : "Context composition · No call selected" : U(k)?.scopeEndCallIndex === null || U(k)?.scopeEndCallIndex === void 0 || s() === null ? "Cumulative context usage · Whole session" : `Cumulative context usage · Calls ${U(k).scopeStartCallIndex}–${U(k).scopeEndCallIndex}`), M = /* @__PURE__ */ F(() => u() === "atCall" ? `${Q(U(k)?.items.length ?? 0)} ${U(k)?.items.length === 1 ? "item" : "items"} present` : `${Q(U(k)?.scopeCallCount ?? 0)} model calls included`), ge = /* @__PURE__ */ F(() => u() === "atCall" ? "Estimated tokens" : "Estimated token-turns"), _e = /* @__PURE__ */ F(() => u() === "atCall" ? "estimated item tokens" : "estimated token-turns"), ye = /* @__PURE__ */ F(() => (U(k)?.missingItemCallCount ?? 0) > 0 || (U(k)?.partialItemCallCount ?? 0) > 0 || (U(k)?.unavailableCoverageItemCallCount ?? 0) > 0), be = /* @__PURE__ */ F(() => U(k)?.numericItemCallCount ?? 0), xe = /* @__PURE__ */ F(() => U(k)?.totalItemCallCount ?? 0), Se = /* @__PURE__ */ F(() => U(k)?.items.filter((e) => e.tokens === 0).length ?? 0), Ce = /* @__PURE__ */ F(() => U(k)?.items.filter((e) => e.tokens === null && !e.overflowed).length ?? 0), we = /* @__PURE__ */ F(() => U(k)?.items.filter((e) => e.overflowed).length ?? 0), Te = /* @__PURE__ */ F(() => U(k)?.items.filter((e) => (e.tokens ?? 0) > 0).length ?? 0), Ee = /* @__PURE__ */ F(() => U(re).rectangles.length), et = /* @__PURE__ */ F(() => Math.max(0, U(Te) - U(Ee)));
	function tt(e) {
		return `composition-option-${u()}-${s() ?? "whole"}-${e}`;
	}
	function nt(e) {
		return `composition-tile-clip-${u()}-${s() ?? "whole"}-${e}`;
	}
	function rt(e) {
		return Tp(e, "Mixed or unavailable estimate method");
	}
	function it(e) {
		let t = e.tokens === null ? e.overflowed ? "safe subtotal unavailable because the sum overflowed" : "token estimate unavailable" : `${Q(e.tokens)} estimated ${u() === "atCall" ? "tokens" : "token-turns"}`, r = e.share === null ? "" : `${nh(e.share)} of ${U(ye) ? "available-estimate subset" : "numeric item estimates"}`, i = e.estimateMethods.length > 1 ? "mixed estimate methods" : rt(e.estimateMethod), a = `estimate coverage ${e.estimateCoverage}`, o = u() === "cumulative" ? `${e.knownContributionCount} of ${e.scopePresenceCount} item-call contributions have numeric estimates; ${e.missingContributionCount} unavailable` : "", s = e.explanations.map(({ title: e, impact: t }) => t ? `${e}: ${t}` : e).join("; "), c = e.ageAtCall === null ? "age unavailable" : `age ${e.ageAtCall} calls at the ${u() === "atCall" ? "inspected call" : "scope endpoint"}`;
		return `${wf(e.label, n())}, ${e.kindLabel}, ${t}, ${i}, ${a}${r ? `, ${r}` : ""}${o ? `, ${o}` : ""}${s ? `, ${s}` : ""}, ${c}`;
	}
	function at(e) {
		L(w, e.id, !0), t.onSelectItem(e.id);
	}
	async function ot() {
		if (await dc(), U(oe) !== "list" || !U(y) || !U(ue)) return;
		let e = ep(U(y)).getElementById(U(ue));
		if (!e || !U(y).contains(e)) return;
		let t = U(y).getBoundingClientRect(), n = e.getBoundingClientRect();
		n.top < t.top ? U(y).scrollTop -= Math.ceil(t.top - n.top) : n.bottom > t.bottom && (U(y).scrollTop += Math.ceil(n.bottom - t.bottom));
	}
	function st(e) {
		if (U(se).length === 0) return;
		let t = U(ce) < 0 ? 0 : U(ce);
		if (e.key === "ArrowDown" || e.key === "ArrowRight") t = Math.min(U(se).length - 1, t + 1);
		else if (e.key === "ArrowUp" || e.key === "ArrowLeft") t = Math.max(0, t - 1);
		else if (e.key === "Home") t = 0;
		else if (e.key === "End") t = U(se).length - 1;
		else if (e.key === "Enter" || e.key === " ") {
			let n = U(se)[t];
			n && at(n), e.preventDefault();
			return;
		} else return;
		e.preventDefault(), L(w, U(se)[t]?.id ?? null, !0), ot();
	}
	function ct(e) {
		L(S, e, !0);
	}
	function P(e) {
		u() !== e && (u(e), f()?.(e));
	}
	function lt(e) {
		e.key === "Escape" && U(b)?.open && (e.preventDefault(), e.stopPropagation(), U(b).open = !1, U(b).querySelector("summary")?.focus());
	}
	function ut(e) {
		return e.tokens === null ? e.overflowed ? "Subtotal exceeds safe range" : "Unavailable" : `${Q(e.tokens)} ${u() === "atCall" ? "estimated tokens" : "estimated token-turns"}`;
	}
	function pt(e) {
		return e.share === null ? "Share unavailable" : `${nh(e.share)} of ${U(ye) ? "available-estimate subset" : "numeric estimates"}`;
	}
	function mt() {
		let e = [];
		return U(Se) > 0 && e.push(`${Q(U(Se))} zero-valued items`), U(Ce) > 0 && e.push(`${Q(U(Ce))} unavailable estimates`), U(we) > 0 && e.push(`${Q(U(we))} overflowed subtotals`), U(et) > 0 && e.push(`${Q(U(et))} ${U(et) === 1 ? "item too small to show" : "items too small to show"}`), e.join("; ");
	}
	function ht() {
		if (!U(k)) return "";
		let e = [];
		return U(k).totalOverflow && e.push("The safe integer range was exceeded; shares and areas are withheld."), U(k).missingItemCallCount > 0 && e.push(`${Q(U(k).missingItemCallCount)} of ${Q(U(k).totalItemCallCount)} item-call contributions have no numeric estimate; subtotals and shares use the available-estimate subset.`), U(k).partialItemCallCount > 0 && e.push("Some estimates use only part of the item’s content."), U(k).unavailableCoverageItemCallCount > 0 && e.push(`${Q(U(k).unavailableCoverageItemCallCount)} item-call estimates have unavailable semantic coverage; any numeric contributions remain usable but qualified.`), e.join(" ");
	}
	function gt() {
		if (!U(v) || !l()) return;
		let e = U(v).clientWidth;
		e > 0 && Math.abs(e - U(x)) > .5 && L(x, e, !0);
	}
	la(() => {
		l() && gc(gt);
	}), yf(() => {
		gt();
		let e = typeof ResizeObserver > "u" ? null : new ResizeObserver((e) => {
			let t = e[0]?.contentRect.width;
			l() && t && Math.abs(t - U(x)) > .5 && L(x, t, !0);
		});
		return U(v) && e?.observe(U(v)), window.addEventListener("resize", gt), () => {
			e?.disconnect(), window.removeEventListener("resize", gt);
		};
	});
	var _t = n1(), vt = R(_t), yt = (e) => {
		var t = Cg(), n = R(t), r = R(n), i = V(r, 2);
		N(n);
		var a = V(n, 2), o = (e) => {
			var t = Sg(), n = R(t), r = V(n, 2);
			N(t), H(() => {
				X(n, "aria-pressed", U(C) === "treemap"), X(r, "aria-pressed", U(C) === "list");
			}), W("click", n, () => ct("treemap")), W("click", r, () => ct("list")), K(e, t);
		};
		J(a, (e) => {
			U(k) && (u() !== "atCall" || U(D) !== null) && e(o);
		}), N(t), H(() => {
			X(r, "aria-pressed", u() === "atCall"), X(i, "aria-pressed", u() === "cumulative");
		}), W("click", r, () => P("atCall")), W("click", i, () => P("cumulative")), K(e, t);
	};
	J(vt, (e) => {
		U(ee).length > 0 && e(yt);
	});
	var bt = V(vt, 2), xt = (e) => {
		K(e, wg());
	}, St = (e) => {
		var n = Tg(), r = V(R(n), 2);
		N(n), W("click", r, () => t.onPinCall(U(ee)[U(ee).length - 1].index)), K(e, n);
	}, Ct = (e) => {
		K(e, Eg());
	}, wt = (e) => {
		let i = /* @__PURE__ */ F(ht);
		var a = t1(), o = z(a), l = (e) => {
			var t = e_(), n = B(t, !0);
			H(() => q(n, d())), K(e, t);
		};
		J(o, (e) => {
			d() && u() === "cumulative" && s() === null && e(l);
		});
		var f = V(o, 2), _ = R(f), v = R(_), x = B(v, !0), S = B(V(v, 2));
		N(_);
		var C = V(_, 2), T = (e) => {
			var n = n_(), r = R(n), i = R(r), a = V(i, 2);
			N(r);
			var o = V(r, 2), s = (e) => {
				var t = t_();
				W("click", t, function(...e) {
					p()?.apply(this, e);
				}), K(e, t);
			};
			J(o, (e) => {
				u() === "cumulative" && e(s);
			}), N(n), H(() => {
				i.disabled = U(O) === null, a.disabled = U(te) === null;
			}), W("click", i, () => U(O) && t.onPinCall(U(O).index)), W("click", a, () => U(te) && t.onPinCall(U(te).index)), K(e, n);
		};
		J(C, (e) => {
			s() !== null && e(T);
		}), N(f);
		var ee = V(f, 2), E = (e) => {
			var t = r_(), n = B(t, !0);
			H((e) => q(n, e), [() => !U(k) || U(xe) === 0 ? "No item appearances are in this scope" : U(be) === U(xe) ? "Numeric estimates available for all item appearances in this scope" : `Numeric estimates available for ${Q(U(be))} of ${Q(U(xe))} item appearances in this scope`]), K(e, t);
		};
		J(ee, (e) => {
			(U(xe) === 0 || U(be) !== U(xe)) && e(E);
		});
		var ne = V(ee, 2), ie = R(ne), ae = R(ie), se = V(ae), ce = (e) => {
			tm(e, {
				id: "composition-totals-note",
				label: "About these totals",
				children: (e, t) => {
					ve(), K(e, vl("Totals and shares use only the item appearances with numeric estimates. Some appearances\n            have no estimate or are only partly counted, so the totals can be lower than the true\n            figure."));
				},
				$$slots: { default: !0 }
			});
		};
		J(se, (e) => {
			U(ye) && e(ce);
		}), N(ie);
		var le = V(ie, 2), Se = R(le), Ce = V(Se), we = (e) => {
			var t = vl();
			H((e) => q(t, `· ${e ?? ""} with numeric estimates`), [() => Q(U(k).measuredItemCount)]), K(e, t);
		};
		J(Ce, (e) => {
			U(k).unmeasuredItemCount > 0 && e(we);
		}), N(le);
		var Te = V(le, 2), Ee = (e) => {
			var t = i_(), n = B(t);
			H((e) => q(n, `${e ?? ""}
          ${U(k).unmeasuredItemCount === 1 ? "item" : "items"} without an estimate`), [() => Q(U(k).unmeasuredItemCount)]), K(e, t);
		};
		J(Te, (e) => {
			U(k).unmeasuredItemCount > 0 && e(Ee);
		}), N(ne);
		var et = V(ne, 2), ot = V(R(et), 2), P = B(ot), dt = V(ot, 2), ft = (e) => {
			var t = o_();
			Y(t, 21, () => U(pe), (e) => e.id, (e, t) => {
				var n = a_(), r = R(n), i = V(r), a = B(i, !0);
				ch(V(i, 2), {
					get value() {
						return U(t).id;
					},
					label: "profile ID"
				}), N(n), H(() => {
					q(r, `${U(t).description ?? ""} · `), q(a, U(t).id);
				}), K(e, n);
			}), N(t), K(e, t);
		}, gt = (e) => {
			var t = s_(), n = R(t), r = B(n, !0);
			ch(V(n, 2), {
				get value() {
					return U(D).tokenizationProfileId;
				},
				label: "profile ID"
			}), N(t), H(() => q(r, U(D).tokenizationProfileId)), K(e, t);
		};
		J(dt, (e) => {
			u() === "cumulative" && U(pe).length > 0 ? e(ft) : u() === "atCall" && U(D)?.tokenizationProfileId && e(gt, 1);
		});
		var _t = B(V(dt, 2));
		N(et);
		var vt = V(et, 2), yt = (e) => {
			var t = c_(), n = B(t, !0);
			H(() => q(n, U(i))), K(e, t);
		};
		J(vt, (e) => {
			U(i) && e(yt);
		});
		var bt = V(vt, 2), xt = (e) => {
			K(e, l_());
		}, St = (e) => {
			K(e, u_());
		};
		J(bt, (e) => {
			U(k).allMeasuredZero ? e(xt) : U(k).measuredItemCount === 0 && e(St, 1);
		});
		var Ct = V(bt, 2), wt = R(Ct), Tt = V(wt, 2), Et = R(Tt), en = R(Et), tn = (e) => {
			K(e, vl("Token-turns count an item's estimated tokens each time it appears in a model call. This\n            is input-context exposure, not unique content, provider usage, billed tokens, or cost."));
		}, nn = (e) => {
			K(e, vl("Areas use only this call's applicable item estimates. Shares use the numeric-estimate\n            subset; unknown estimates are not inferred from provider totals."));
		};
		J(en, (e) => {
			u() === "cumulative" ? e(tn) : e(nn, -1);
		}), N(Et), ve(4), N(Tt), N(Ct), cf(Ct, (e) => L(b, e), () => U(b));
		var rn = V(Ct, 2), an = (e) => {
			var i = v_(), a = z(i), o = (e) => {
				var t = d_(), n = R(t), r = V(n);
				N(t), H((e, t, r) => q(n, `Treemap shows ${e ?? ""} of ${t ?? ""}
          ${U(k).items.length === 1 ? "item" : "items"}. ${r ?? ""}. `), [
					() => Q(U(re).rectangles.length),
					() => Q(U(k).items.length),
					() => mt()
				]), W("click", r, () => ct("list")), K(e, t);
			};
			J(a, (e) => {
				U(re).rectangles.length < U(k).items.length && e(o);
			});
			var s = V(a, 2), l = R(s);
			X(l, "height", 360);
			var u = R(l), d = R(u);
			Y(d, 17, () => U(re).groups, (e) => e.kind, (e, t) => {
				var n = f_(), r = R(n);
				X(r, "height", 13), N(n), H((e) => {
					X(n, "id", `composition-group-clip-${U(t).kind}`), X(r, "x", U(t).x + 3), X(r, "y", U(t).y + 1), X(r, "width", e);
				}, [() => Math.max(0, U(t).width - 6)]), K(e, n);
			}), Y(V(d), 17, () => U(re).rectangles, (e) => e.item.id, (e, t) => {
				var n = f_(), r = B(n);
				H((e, i, a) => {
					X(n, "id", e), X(r, "x", U(t).x + 4), X(r, "y", U(t).y + 3), X(r, "width", i), X(r, "height", a);
				}, [
					() => nt(U(t).optionIndex),
					() => Math.max(0, U(t).width - 8),
					() => Math.max(0, U(t).height - 6)
				]), K(e, n);
			}), N(u);
			var f = V(u);
			Y(f, 17, () => U(re).groups, (e) => e.kind, (e, t) => {
				var n = m_(), r = R(n), i = B(r, !0), a = V(r), o = V(a), s = V(o), c = (e) => {
					var n = p_(), r = B(n, !0);
					H(() => {
						X(n, "x", U(t).x + 5), X(n, "y", U(t).y + 11), X(n, "clip-path", `url(#composition-group-clip-${U(t).kind})`), q(r, U(t).labelText);
					}), K(e, n);
				};
				J(s, (e) => {
					U(t).labelText && e(c);
				}), N(n), H((e) => {
					X(n, "aria-label", `${U(t).label} group`), q(i, U(t).label), X(a, "x", U(t).x), X(a, "y", U(t).y), X(a, "width", U(t).width), X(a, "height", U(t).height), X(o, "x", U(t).x), X(o, "y", U(t).y), X(o, "width", U(t).width), X(o, "height", e);
				}, [() => Math.min(15, U(t).height)]), K(e, n);
			}), Y(V(f), 17, () => U(re).rectangles, (e) => e.item.id, (e, i) => {
				var a = __();
				let o;
				var s = R(a), l = B(s, !0), u = V(s);
				let d;
				var f = V(u), p = (e) => {
					var a = g_(), o = R(a);
					let s;
					var c = B(o, !0), l = V(o), u = (e) => {
						var n = h_();
						let a;
						var o = B(n);
						H((e, t, r) => {
							X(n, "x", U(i).x + 5), X(n, "y", U(i).y + 31), a = id(n, "", a, { fill: e }), q(o, `${t ?? ""}${r ?? ""}`);
						}, [
							() => lm(cm(t.indexed, U(i).item.id, r())),
							() => Q(U(i).item.tokens),
							() => U(i).item.share === null ? "" : ` · ${nh(U(i).item.share)}`
						]), K(e, n);
					};
					J(l, (e) => {
						U(i).height >= 49 && e(u);
					}), N(a), H((e, t, n) => {
						X(a, "clip-path", e), X(o, "x", U(i).x + 5), X(o, "y", U(i).y + 16), s = id(o, "", s, { fill: t }), q(c, n);
					}, [
						() => `url(#${nt(U(i).optionIndex)})`,
						() => lm(cm(t.indexed, U(i).item.id, r())),
						() => wf(U(i).labelText, n())
					]), K(e, a);
				};
				J(f, (e) => {
					U(i).labelFits && U(i).labelText && e(p);
				}), N(a), H((e, t, n, r) => {
					X(a, "id", e), X(a, "aria-selected", c() === U(i).item.id), X(a, "aria-label", t), X(a, "data-composition-item", U(i).item.id), o = nd(a, 0, "svelte-8fl9lq", null, o, {
						selected: c() === U(i).item.id,
						active: U(w) === U(i).item.id
					}), q(l, n), X(u, "x", U(i).x), X(u, "y", U(i).y), X(u, "width", U(i).width), X(u, "height", U(i).height), X(u, "fill", r), d = nd(u, 0, "svelte-8fl9lq", null, d, { partial: U(i).item.estimateCoverage !== "complete" });
				}, [
					() => tt(U(i).optionIndex),
					() => it(U(i).item),
					() => it(U(i).item),
					() => cm(t.indexed, U(i).item.id, r())
				]), W("pointerup", a, () => at(U(i).item)), K(e, a);
			}), N(l), N(s), H(() => {
				X(l, "width", U(re).width), X(l, "viewBox", `0 0 ${U(re).width} 360`), X(l, "aria-label", `${U(he)} treemap; ${U(re).rectangles.length} visible ${U(re).rectangles.length === 1 ? "tile" : "tiles"} of ${U(k).items.length} ${U(k).items.length === 1 ? "item" : "items"}; use arrow keys to inspect`), X(l, "aria-activedescendant", U(ue));
			}), W("keydown", l, st), K(e, i);
		}, on = (e) => {
			var i = S_();
			Y(i, 23, () => U(A), (e) => e.id, (e, i, a) => {
				var o = x_();
				let s;
				var l = R(o), d = V(l, 2), f = R(d), p = B(f, !0), m = V(f, 2), h = B(m), g = V(m, 2), _ = (e) => {
					var t = y_(), n = B(t);
					H((e, t, r) => q(n, `${e ?? ""} of ${t ?? ""} item-call contributions numeric · ${r ?? ""} unavailable`), [
						() => Q(U(i).knownContributionCount),
						() => Q(U(i).scopePresenceCount),
						() => Q(U(i).missingContributionCount)
					]), K(e, t);
				};
				J(g, (e) => {
					u() === "cumulative" && e(_);
				});
				var v = V(g, 2), y = (e) => {
					var t = y_(), n = B(t);
					H((e, t, r) => q(n, `Known subtotal only; ${e ?? ""} missing,
                  ${t ?? ""} partial-coverage, and
                  ${r ?? ""} unavailable-semantic contributions.`), [
						() => Q(U(i).missingContributionCount),
						() => Q(U(i).partialEstimateContributionCount),
						() => Q(U(i).unavailableCoverageContributionCount)
					]), K(e, t);
				};
				J(v, (e) => {
					(U(i).missingContributionCount > 0 || U(i).partialEstimateContributionCount > 0 || U(i).unavailableCoverageContributionCount > 0) && e(y);
				}), Y(V(v, 2), 17, () => U(i).explanations, (e) => e.title, (e, t) => {
					var n = b_(), r = R(n, !0), i = V(r), a = (e) => {
						var n = vl();
						H(() => q(n, `: ${U(t).impact ?? ""}`)), K(e, n);
					};
					J(i, (e) => {
						U(t).impact && e(a);
					}), N(n), H(() => q(r, U(t).title)), K(e, n);
				}), N(d);
				var b = V(d, 2), x = R(b), S = B(x, !0), C = V(x, 2), T = B(C, !0), ee = B(V(C, 2), !0);
				N(b), N(o), H((e, t, n, r, a, d, f) => {
					X(o, "id", e), s = nd(o, 1, "composition-row svelte-8fl9lq", null, s, {
						selected: c() === U(i).id,
						active: U(w) === U(i).id,
						unavailable: U(i).tokens === null
					}), X(o, "aria-selected", c() === U(i).id), X(o, "aria-label", t), X(o, "data-composition-item", U(i).id), id(l, n), q(p, r), q(h, `${U(i).kindLabel ?? ""} · ${a ?? ""} · ${U(i).estimateCoverage ?? ""} estimate coverage`), q(S, d), q(T, f), q(ee, U(i).ageAtCall === null ? "Age unavailable" : `${U(i).ageAtCall} calls old at ${u() === "atCall" ? "this call" : "scope endpoint"}`);
				}, [
					() => tt(U(a)),
					() => it(U(i)),
					() => `background:${cm(t.indexed, U(i).id, r())}`,
					() => wf(U(i).label, n()),
					() => U(i).estimateMethods.length > 1 ? "Mixed estimate methods" : rt(U(i).estimateMethod),
					() => ut(U(i)),
					() => pt(U(i))
				]), W("pointerup", o, () => at(U(i))), K(e, o);
			}), N(i), cf(i, (e) => L(y, e), () => U(y)), H(() => {
				X(i, "aria-label", `${U(he)} items ranked by estimated contribution; ${U(A).length} ${U(A).length === 1 ? "item" : "items"}`), X(i, "aria-activedescendant", U(ue));
			}), W("keydown", i, st), K(e, i);
		};
		J(rn, (e) => {
			U(oe) === "treemap" ? e(an) : e(on, -1);
		});
		var sn = V(rn, 2), cn = (e) => {
			var t = E_(), r = R(t), i = R(r), a = B(i, !0), o = V(i, 2), s = (e) => {
				var t = C_(), n = z(t), r = B(n), i = V(n, 2), a = (e) => {
					var t = y_(), n = B(t);
					H((e, t, r) => q(n, `Known subtotal; ${e ?? ""} item-call
                estimates unavailable, ${t ?? ""} partial-coverage, and ${r ?? ""} unavailable-semantic.`), [
						() => Q(U(fe).missingContributionCount),
						() => Q(U(fe).partialEstimateContributionCount),
						() => Q(U(fe).unavailableCoverageContributionCount)
					]), K(e, t);
				};
				J(i, (e) => {
					(U(fe).missingContributionCount > 0 || U(fe).partialEstimateContributionCount > 0 || U(fe).unavailableCoverageContributionCount > 0) && e(a);
				}), H((e, t) => q(r, `${e ?? ""} · ${t ?? ""}`), [() => ut(U(fe)), () => pt(U(fe))]), K(e, t);
			}, c = (e) => {
				var t = w_(), n = B(t, !0);
				H(() => q(n, u() === "atCall" ? `Not present at call ${U(D)?.index ?? "Unknown"}.` : "No contribution within this cumulative scope.")), K(e, t);
			};
			J(o, (e) => {
				U(fe) ? e(s) : e(c, -1);
			}), N(r);
			var l = V(r, 2), d = R(l), f = V(d, 2), p = V(f, 2), _ = (e) => {
				var t = T_();
				W("click", t, () => m()(U(de).id)), K(e, t);
			};
			J(p, (e) => {
				U(j) && e(_);
			}), N(l), N(t), H((e) => q(a, e), [() => wf(U(de).label, n())]), W("click", d, function(...e) {
				h()?.apply(this, e);
			}), W("click", f, () => g()(U(de).id)), K(e, t);
		};
		J(sn, (e) => {
			c() && U(de) && e(cn);
		});
		var ln = V(sn, 2), un = (e) => {
			var t = e1(), n = V(R(t), 4), r = R(n), i = B(V(R(r), 2));
			N(r);
			var a = V(r, 2), o = B(V(R(a), 2));
			N(a);
			var s = V(a, 2), c = B(V(R(s), 2));
			N(s);
			var l = V(s, 2), u = B(V(R(l), 2), !0);
			N(l), N(n), N(t), H((e, t, n, r) => {
				q(i, `${e ?? ""} tokens`), q(o, `${t ?? ""} tokens`), q(c, `${n ?? ""} tokens`), q(u, r);
			}, [
				() => Q(U(D).reportedPromptTokens),
				() => Q(U(D).tokenAnalysis.calculatedVisibleTokens),
				() => Q(U(D).tokenAnalysis.knownFramingOverheadTokens),
				() => U(D).tokenAnalysis.residualTokens === null ? "Unknown" : `${Q(U(D).tokenAnalysis.residualTokens)} tokens`
			]), K(e, t);
		};
		J(ln, (e) => {
			u() === "atCall" && U(D) && e(un);
		}), H((e, t, n, r, i, a, o) => {
			q(x, U(he)), q(S, `${U(ge) ?? ""} · ${U(M) ?? ""}`), q(ae, `${e ?? ""}
        ${U(_e) ?? ""}`), q(Se, `${t ?? ""}
        ${U(k).items.length === 1 ? "item" : "items"} `), q(P, `Tokenizer: ${U(me) ?? ""}`), q(_t, `${n ?? ""} of ${r ?? ""} item appearances
        have numeric estimates in this ${u() === "atCall" ? "call" : "cumulative scope"}.
        ${i ?? ""} are missing, ${a ?? ""} have partial payload coverage, and ${o ?? ""} have unavailable semantic coverage.`);
		}, [
			() => Q(U(k).measuredTokenTotal),
			() => Q(U(k).items.length),
			() => Q(U(be)),
			() => Q(U(xe)),
			() => Q(U(k).missingItemCallCount),
			() => Q(U(k).partialItemCallCount),
			() => Q(U(k).unavailableCoverageItemCallCount)
		]), W("keydown", wt, lt), K(e, a);
	};
	J(bt, (e) => {
		U(ee).length === 0 ? e(xt) : u() === "atCall" && !U(D) ? e(St, 1) : U(k) ? e(wt, -1) : e(Ct, 2);
	}), N(_t), cf(_t, (e) => L(v, e), () => U(v)), K(e, _t), ft(), a();
}
sl([
	"click",
	"keydown",
	"pointerup"
]);
// src/lib/components/RiverCallJump.svelte
var a1 = /* @__PURE__ */ G("<form class=\"call-jump svelte-1gbti2\" novalidate=\"\"><label class=\"svelte-1gbti2\"><!> <input aria-label=\"Call number\" title=\"Type a call number and press Enter to pin it without changing zoom\" type=\"number\" inputmode=\"numeric\" step=\"1\" placeholder=\"–\" class=\"svelte-1gbti2\"/></label> <span class=\"total svelte-1gbti2\"> </span></form>"), o1 = {
	hash: "svelte-1gbti2",
	code: ".call-jump.svelte-1gbti2 {display:flex;align-items:center;gap:5px;min-width:0;margin:0 4px;font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap;}label.svelte-1gbti2 {display:flex;align-items:center;gap:5px;}input.svelte-1gbti2 {width:calc(max(var(--digits), 3) * 1ch + 18px);height:var(--control-size);min-width:0;padding:0 8px;font-size:inherit;font-weight:600;text-align:center;appearance:textfield;}input.svelte-1gbti2::-webkit-inner-spin-button,\n  input.svelte-1gbti2::-webkit-outer-spin-button {margin:0;appearance:none;}.total.svelte-1gbti2 {color:var(--secondary);font-weight:500;}"
};
function s1(e, t) {
	dt(t, !0), Eu(e, o1);
	let n = Z(t, "current", 3, null), r = Z(t, "ready", 3, !1), i = Z(t, "showLabel", 3, !0), a = Z(t, "message", 15, ""), o = /* @__PURE__ */ I(null), s = /* @__PURE__ */ F(() => !r() || t.callIndices.length === 0), c = /* @__PURE__ */ F(() => t.callIndices[0] ?? 1), l = /* @__PURE__ */ F(() => t.callIndices[t.callIndices.length - 1] ?? 1);
	var u = a1(), d = R(u), f = R(d), p = (e) => {
		K(e, vl("Call"));
	};
	J(f, (e) => {
		i() && e(p);
	});
	var m = V(f, 2);
	xd(m);
	let h;
	N(d);
	var g = B(V(d, 2));
	N(u), H((e) => {
		X(m, "min", U(c)), X(m, "max", U(l)), function(e, t) {
			var n = Td(e);
			n.value === (n.value = t ?? void 0) || ht == null && typeof t == "string" && e.value === t || vi(e, t);
		}(m, U(o) ?? n() ?? ""), m.disabled = U(s), h = id(m, "", h, { "--digits": e }), q(g, `/ ${t.callIndices.length ?? ""}`);
	}, [() => String(U(l)).length]), ol("submit", u, function(e) {
		e.preventDefault();
		let r = U(o) ?? (n() === null ? "" : String(n())), i = bp(r, t.callIndices);
		i === null ? a("Enter a whole-number call index.") : (a(Number(r) === i ? "" : `Call ${r} is not available; moving to call ${i}.`), L(o, null), t.onJumpToCall(i));
	}), W("input", m, (e) => L(o, e.currentTarget.value, !0)), ol("blur", m, () => L(o, null)), W("keydown", m, function(e) {
		e.key === "Escape" && (e.isComposing ? e.stopPropagation() : (e.preventDefault(), e.stopPropagation(), L(o, null), a("")));
	}), K(e, u), ft();
}
sl(["input", "keydown"]);
// src/lib/components/CompactMenu.svelte
var c1 = /* @__PURE__ */ G("<details class=\"view-options compact-menu svelte-1ilwl0u\"><summary class=\"svelte-1ilwl0u\"> </summary> <div class=\"menu-panel svelte-1ilwl0u\" role=\"group\"><!></div></details>"), l1 = {
	hash: "svelte-1ilwl0u",
	code: ".compact-menu.svelte-1ilwl0u {position:relative;}summary.svelte-1ilwl0u {display:inline-flex;align-items:center;gap:6px;min-height:var(--control-size);padding:var(--toggle-padding);border:1px solid var(--separator);border-radius:var(--control-radius);background:var(--surface);color:var(--text);list-style:none;white-space:nowrap;}summary.svelte-1ilwl0u::-webkit-details-marker {display:none;}summary.svelte-1ilwl0u::after {content:'';width:0;height:0;border-top:5px solid currentColor;border-right:4px solid transparent;border-left:4px solid transparent;}.compact-menu[open].svelte-1ilwl0u > summary:where(.svelte-1ilwl0u) {border-color:var(--accent);}.menu-panel.svelte-1ilwl0u {position:absolute;top:calc(100% + 4px);right:0;z-index:6;display:flex;flex-wrap:wrap;align-items:center;gap:8px;width:max-content;max-width:min(320px, calc(100cqw - 24px));padding:10px;border:1px solid var(--separator);border-radius:var(--radius);background:var(--surface-raised);box-shadow:0 6px 18px rgb(0 0 0 / 0.18);}"
};
function u1(e, t) {
	dt(t, !0), Eu(e, l1);
	let n = /* @__PURE__ */ I(!1), r;
	la(() => {
		if (!U(n)) return;
		let e = (e) => {
			e.composedPath().includes(r) || L(n, !1);
		};
		return document.addEventListener("pointerdown", e, !0), () => document.removeEventListener("pointerdown", e, !0);
	});
	var i = c1(), a = R(i), o = B(a, !0), s = V(a, 2);
	wu(R(s), () => t.children), N(s), N(i), cf(i, (e) => r = e, () => r), H(() => {
		q(o, t.label), X(s, "aria-label", t.label);
	}), lf("open", "toggle", i, (e) => L(n, e), () => U(n)), K(e, i), ft();
}
// src/lib/components/ContextRiverNavigation.svelte
var d1 = /* @__PURE__ */ G("<button type=\"button\" class=\"step-call svelte-i2yay7\"><svg viewBox=\"0 0 16 16\" aria-hidden=\"true\" class=\"svelte-i2yay7\"><path fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path></svg></button>"), f1 = /* @__PURE__ */ G("<span class=\"range-block svelte-i2yay7\"><span class=\"range svelte-i2yay7\" aria-live=\"polite\" data-testid=\"visible-call-range\"> </span> <span class=\"separator svelte-i2yay7\" aria-hidden=\"true\"></span></span> <span class=\"zoom-group svelte-i2yay7\"><button type=\"button\" aria-label=\"Zoom out\" title=\"Zoom out\">−</button> <span class=\"zoom-level svelte-i2yay7\" title=\"Zoom\"> </span> <button type=\"button\" aria-label=\"Zoom in\" title=\"Zoom in\">+</button> <button type=\"button\" aria-label=\"Fit all calls\" title=\"Fit all calls\">Fit all</button></span>", 1), p1 = /* @__PURE__ */ G("<div class=\"view-controls svelte-i2yay7\" role=\"group\" aria-label=\"Chart zoom\"><!></div>"), m1 = /* @__PURE__ */ G("<p class=\"jump-message svelte-i2yay7\" role=\"status\"> </p>"), h1 = /* @__PURE__ */ G("<div role=\"group\" aria-label=\"Context River navigation\"><div class=\"call-controls svelte-i2yay7\" role=\"group\" aria-label=\"Call selection\"><!> <!> <!></div> <!> <!></div>"), g1 = {
	hash: "svelte-i2yay7",
	code: ".viewport-navigation.svelte-i2yay7 {display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px;margin:8px 0 12px;min-width:0;}.call-controls.svelte-i2yay7,\n  .view-controls.svelte-i2yay7,\n  .range-block.svelte-i2yay7,\n  .zoom-group.svelte-i2yay7 {display:flex;align-items:center;gap:7px;min-width:0;}.call-controls.svelte-i2yay7 {flex:none;gap:4px;}.view-controls.svelte-i2yay7 {margin-inline-start:auto;}.range.svelte-i2yay7 {text-align:end;color:var(--secondary);font-size:var(--text-sm);font-variant-numeric:tabular-nums;white-space:nowrap;}.separator.svelte-i2yay7 {width:1px;height:20px;margin:0 4px;background:var(--separator);}.jump-message.svelte-i2yay7 {flex-basis:100%;margin:0;color:var(--secondary);font-size:var(--text-sm);}.step-call.svelte-i2yay7 {width:var(--control-size);height:var(--control-size);padding:0;flex:0 0 var(--control-size);display:grid;place-items:center;}.step-call.svelte-i2yay7 svg:where(.svelte-i2yay7) {width:calc(var(--control-size) / 2);height:calc(var(--control-size) / 2);}.zoom-level.svelte-i2yay7 {min-width:5ch;text-align:center;color:var(--secondary);font-size:var(--text-sm);font-variant-numeric:tabular-nums;}\n  /* The compact layout has no container: it would confine the Zoom menu's stacking order. */.viewport-navigation.svelte-i2yay7:not(.compact) {container-type:inline-size;}\n  /* The axis still shows the visible calls. The inline range fits up to 9,999 calls at 620px. */\n  @container (max-width: 620px) {.range-block.svelte-i2yay7 {display:none;}\n  }.compact.svelte-i2yay7 .separator:where(.svelte-i2yay7) {display:none;}"
};
function _1(e, t) {
	dt(t, !0), Eu(e, g1);
	let n = (e, t = f) => {
		let n = /* @__PURE__ */ F(() => U(_)[t()]);
		var r = d1(), i = B(R(r));
		N(r), cf(r, (e) => y[t()] = e, () => y?.[t()]), H(() => {
			X(r, "aria-label", U(n).label), X(r, "aria-keyshortcuts", U(n).keys), X(r, "title", U(n).hint ? `${U(n).label} (${U(n).hint})` : U(n).label), r.disabled = U(v)[t()], X(i, "d", U(n).icon);
		}), W("click", r, () => U(n).target !== null && o()(U(n).target)), K(e, r);
	}, r = (e) => {
		var n = f1(), r = z(n), i = R(r);
		let a;
		var o = B(i, !0);
		ve(2), N(r);
		var s = V(r, 2), c = R(s), l = V(c, 2), d = B(l), f = V(l, 2), p = V(f, 2);
		N(s), H((e) => {
			a = id(i, "", a, { "min-width": `${U(b) ?? ""}ch` }), q(o, U(x)), c.disabled = !t.viewport.ready || U(u) || !t.viewport.canZoomOut, q(d, `${e ?? ""}×`), f.disabled = !t.viewport.ready || U(u) || !t.viewport.canZoomIn, p.disabled = !t.viewport.ready || U(u) || t.viewport.isFitAll;
		}, [() => t.viewport.zoomFactor.toFixed(1)]), W("click", c, function(...e) {
			t.onZoomOut?.apply(this, e);
		}), W("click", f, function(...e) {
			t.onZoomIn?.apply(this, e);
		}), W("click", p, function(...e) {
			t.onFitAll?.apply(this, e);
		}), K(e, n);
	}, i = Z(t, "turns", 19, () => []), a = Z(t, "pinnedCallIndex", 3, null), o = Z(t, "onSelectCall", 3, () => {}), s = Z(t, "isVisible", 3, !0), c = Z(t, "compact", 3, !1), l = /* @__PURE__ */ I(""), u = /* @__PURE__ */ F(() => t.callIndices.length === 0), d = /* @__PURE__ */ F(() => t.callIndices[0] ?? null), p = /* @__PURE__ */ F(() => t.callIndices[t.callIndices.length - 1] ?? null), m = /* @__PURE__ */ F(() => t.viewport.ready ? mp(t.callIndices, a(), t.viewport, -1) : null), h = /* @__PURE__ */ F(() => t.viewport.ready ? mp(t.callIndices, a(), t.viewport, 1) : null), g = {
		first: "M2.5 3.5v9M4 8h9.5M8 4 4 8l4 4",
		previousTurn: "M8 3.5 3.5 8 8 12.5M12.5 3.5 8 8l4.5 4.5",
		previous: "M10 3.5 5.5 8l4.5 4.5",
		next: "M6 3.5 10.5 8 6 12.5",
		nextTurn: "M8 3.5 12.5 8 8 12.5M3.5 3.5 8 8l-4.5 4.5",
		latest: "M13.5 3.5v9M12 8H2.5M8 4l4 4-4 4"
	}, _ = /* @__PURE__ */ F(() => [
		{
			label: "First call",
			icon: g.first,
			target: a() === U(d) ? null : U(d)
		},
		...i().length ? [{
			label: "Previous turn",
			icon: g.previousTurn,
			target: hp(i(), a(), t.viewport, -1),
			keys: "Shift+ArrowLeft H",
			hint: "Shift+← / H"
		}] : [],
		{
			label: "Previous call",
			icon: g.previous,
			target: U(m),
			keys: "ArrowLeft h",
			hint: "← / h"
		},
		{
			label: "Next call",
			icon: g.next,
			target: U(h),
			keys: "ArrowRight l",
			hint: "→ / l"
		},
		...i().length ? [{
			label: "Next turn",
			icon: g.nextTurn,
			target: hp(i(), a(), t.viewport, 1),
			keys: "Shift+ArrowRight L",
			hint: "Shift+→ / L"
		}] : [],
		{
			label: "Latest call",
			icon: g.latest,
			target: a() === U(p) ? null : U(p)
		}
	]), v = /* @__PURE__ */ F(() => U(_).map((e) => !t.viewport.ready || !s() || e.target === null)), y = [];
	da(() => {
		let e = U(v), t = y.findIndex((e) => ep(e).activeElement === e);
		if (t < 0 || !e[t]) return;
		let n = U(_).findIndex((e) => e.label === "Next call"), r = U(_).map((e, t) => t).slice(0, n).reverse(), i = U(_).map((e, t) => t).slice(n), a = t < n ? [...r, ...i] : [...i, ...r];
		dc().then(() => a.map((e) => y[e]).find((e) => !e.disabled)?.focus());
	});
	let b = /* @__PURE__ */ F(() => `Showing ${U(p) ?? 0}–${U(p) ?? 0}`.length), x = /* @__PURE__ */ F(() => U(u) ? "No model calls" : t.viewport.ready ? t.viewport.firstVisibleCallIndex === null || t.viewport.lastVisibleCallIndex === null ? "No calls visible" : t.viewport.firstVisibleCallIndex === U(d) && t.viewport.lastVisibleCallIndex === U(p) ? "Showing all" : t.viewport.firstVisibleCallIndex === t.viewport.lastVisibleCallIndex ? `Showing call ${t.viewport.firstVisibleCallIndex}` : `Showing ${t.viewport.firstVisibleCallIndex}–${t.viewport.lastVisibleCallIndex}` : "Measuring chart viewport…");
	var S = h1();
	let C;
	var w = R(S), T = R(w);
	Y(T, 17, () => U(_).slice(0, i().length ? 3 : 2), du, (e, t, r) => {
		n(e, () => r);
	});
	var ee = V(T, 2);
	{
		let e = /* @__PURE__ */ F(() => t.viewport.ready && s()), n = /* @__PURE__ */ F(() => !c());
		s1(ee, {
			get callIndices() {
				return t.callIndices;
			},
			get current() {
				return a();
			},
			get ready() {
				return U(e);
			},
			get showLabel() {
				return U(n);
			},
			get onJumpToCall() {
				return o();
			},
			get message() {
				return U(l);
			},
			set message(e) {
				L(l, e, !0);
			}
		});
	}
	Y(V(ee, 2), 17, () => U(_).slice(i().length ? 3 : 2), du, (e, t, r) => {
		n(e, () => r + (i().length ? 3 : 2));
	}), N(w);
	var E = V(w, 2), D = (e) => {
		u1(e, {
			label: "Zoom",
			children: (e, t) => {
				r(e);
			},
			$$slots: { default: !0 }
		});
	}, O = (e) => {
		var t = p1(), n = R(t);
		r(n), N(t), K(e, t);
	};
	J(E, (e) => {
		c() ? e(D) : e(O, -1);
	});
	var te = V(E, 2), k = (e) => {
		var t = m1(), n = B(t, !0);
		H(() => q(n, U(l))), K(e, t);
	};
	J(te, (e) => {
		U(l) && e(k);
	}), N(S), H(() => C = nd(S, 1, "viewport-navigation svelte-i2yay7", null, C, { compact: c() })), K(e, S), ft();
}
sl(["click"]);
// src/lib/components/PathLabel.svelte
var v1 = /* @__PURE__ */ G("<span class=\"path-label svelte-1l5vo67\"><span class=\"directory svelte-1l5vo67\"> </span><span class=\"filename svelte-1l5vo67\"> </span></span>"), y1 = {
	hash: "svelte-1l5vo67",
	code: ".path-label.svelte-1l5vo67 {display:inline-flex;max-width:100%;vertical-align:bottom;white-space:nowrap;}.directory.svelte-1l5vo67,\n  .filename.svelte-1l5vo67 {min-width:0;overflow:hidden;text-overflow:ellipsis;}.filename.svelte-1l5vo67 {flex-shrink:0;max-width:100%;}"
};
function b1(e, t) {
	dt(t, !0), Eu(e, y1);
	let n = /* @__PURE__ */ F(() => function(e) {
		let t = ig(e)?.segments ?? [], n = t[t.length - 1];
		return !n || !e.endsWith(n) ? null : {
			leading: e.slice(0, -n.length),
			filename: n
		};
	}(t.label));
	var r = yl(), i = z(r), a = (e) => {
		var t = v1(), r = R(t), i = B(r, !0), a = B(V(r), !0);
		N(t), H(() => {
			q(i, U(n).leading), q(a, U(n).filename);
		}), K(e, t);
	}, o = (e) => {
		var n = vl();
		H(() => q(n, t.label)), K(e, n);
	};
	J(i, (e) => {
		U(n) ? e(a) : e(o, -1);
	}), K(e, r), ft();
}
// src/lib/context-river/lifespans.ts
function x1(e, t, n) {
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
function S1(e) {
	return e.presenceCallCount;
}
function C1(e) {
	return e.tokenTurns;
}
function w1(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) for (let e of n.tokenEstimates) e.tokens !== null && Number.isFinite(e.tokens) && t.set(e.profileId, (t.get(e.profileId) ?? 0) + 1);
	let n = null, r = 0;
	for (let [e, i] of t) (i > r || i === r && n !== null && a0(e, n) < 0) && (n = e, r = i);
	return n;
}
function T1(e, t) {
	return t === null ? null : e.tokenEstimates.find((e) => e.profileId === t)?.tokens ?? null;
}
function E1(e) {
	let t = e.map(C1).filter((e) => e !== null);
	return t.length === 0 ? null : t.reduce((e, t) => e + t, 0);
}
function e0(e) {
	return e.reduce((e, t) => e + S1(t), 0);
}
function t0(e, t = "tokenTurns", n = null, r = (e) => [e]) {
	let i = new Map(e.map((e, t) => [e.id, t])), a = (e) => {
		let t = r(e);
		return t[t.length - 1] ?? e;
	};
	return [...e].sort((e, o) => (t === "firstAppearance" ? function(e, t) {
		return e === null ? t === null ? 0 : 1 : t === null ? -1 : e - t;
	}(r0(e), r0(o)) : t === "presenceCount" ? e0(r(o)) - e0(r(e)) : t === "size" ? i0(T1(a(e), n), T1(a(o), n)) : i0(E1(r(e)), E1(r(o)))) || (i.get(e.id) ?? 2 ** 53 - 1) - (i.get(o.id) ?? 2 ** 53 - 1) || a0(e.id, o.id));
}
function n0(e, t = 8) {
	if (e.length <= t) return [...e];
	let n = Math.max(2, Math.floor(t)), r = /* @__PURE__ */ new Set();
	for (let t = 0; t < n; t += 1) r.add(Math.round(t * (e.length - 1) / (n - 1)));
	return [...r].map((t) => e[t]);
}
function r0(e) {
	return e.firstModelCall > 0 ? e.firstModelCall : null;
}
function i0(e, t) {
	return e === null ? t === null ? 0 : 1 : t === null ? -1 : t - e;
}
function a0(e, t) {
	return e < t ? -1 : +(e > t);
}
// src/lib/item-versions.ts
function o0(e) {
	return e.kind === "system" ? "system" : e.kind === "toolDefinition" && e.metadata.toolName ? `toolDefinition:${e.metadata.toolName}` : null;
}
function s0(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		let e = o0(n);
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
function c0(e, t, n) {
	let r = t.get(n)?.firstId ?? n, i = [];
	for (let n = r; n !== null;) {
		let r = e.get(n);
		if (!r) break;
		i.push(r), n = t.get(n)?.nextId ?? null;
	}
	return i;
}
function l0(e) {
	return [...new Set(e.map((e) => e.metadata.toolName ?? e.label))].sort();
}
function u0(e, t, n) {
	let r = e.filter((e) => e.kind === "toolDefinition"), i = r.filter((e) => e.firstModelCall === n), a = l0(i.filter((e) => t.get(e.id)?.previousId)), o = l0(i.filter((e) => !t.get(e.id)?.previousId)), s = l0(r.filter((e) => e.presence.length > 0 && e.lastModelCall === n - 1 && !t.get(e.id)?.nextId)), c = [
		o.length > 0 ? `tools added: ${o.join(", ")}` : "",
		a.length > 0 ? `tool definitions changed: ${a.join(", ")}` : "",
		s.length > 0 ? `tools removed: ${s.join(", ")}` : ""
	].filter(Boolean);
	return c.length > 0 ? c.join("; ") : "the prompt text changed";
}
// src/lib/compaction.ts
function d0(e) {
	let t = e.details.summaryCall;
	return t !== null && t === e.beforeModelCall - 1 ? t : null;
}
function f0(e, t) {
	let n = d0(t), r = n === null ? void 0 : e.contextSetByCall.get(n), i = r && !t.sourceItemIds.some((e) => r.has(e)) ? n : null;
	return {
		endCall: (i ?? t.beforeModelCall) - 1,
		separateCall: i
	};
}
function p0(e, t) {
	let n = e.compactionsBySummaryId.get(t);
	return n?.[n.length - 1] ?? null;
}
// src/lib/components/ContextLifespans.svelte
var m0 = /* @__PURE__ */ G("<span class=\"result-count svelte-1pk7niq\"> </span>"), h0 = /* @__PURE__ */ G("<option> </option>"), g0 = /* @__PURE__ */ G("<button class=\"clear-filters svelte-1pk7niq\" type=\"button\">Clear filters</button>"), _0 = /* @__PURE__ */ G("<div class=\"browse-controls svelte-1pk7niq\" role=\"group\" aria-label=\"Filter and sort context items\"><label class=\"search-field svelte-1pk7niq\" for=\"lifespan-search\"><span id=\"lifespan-search-label\">Search items</span> <input id=\"lifespan-search\" aria-labelledby=\"lifespan-search-label\" type=\"search\" placeholder=\"Label or preview\" class=\"svelte-1pk7niq\"/></label> <label class=\"browse-field kind-field svelte-1pk7niq\" for=\"lifespan-kind\"><span>Item type</span> <select id=\"lifespan-kind\" aria-label=\"Filter by item type\" class=\"svelte-1pk7niq\"><option>All item types</option><!></select></label> <label class=\"browse-field sort-field svelte-1pk7niq\" for=\"lifespan-sort\"><span>Sort by</span> <select id=\"lifespan-sort\" aria-label=\"Sort items\" class=\"svelte-1pk7niq\"><option>Token-turn exposure</option><option>Size (tokens)</option><option>First appearance</option><option>Lifetime (calls present)</option></select></label> <label class=\"browse-field scope-field svelte-1pk7niq\" for=\"lifespan-scope\"><span>Scope</span> <select id=\"lifespan-scope\" aria-label=\"Scope context items\" class=\"svelte-1pk7niq\"><option>Whole session</option><option> </option></select></label> <!></div>"), v0 = /* @__PURE__ */ G("<div class=\"compact-browse svelte-1pk7niq\"><!></div>"), y0 = /* @__PURE__ */ G("<button type=\"button\" class=\"svelte-1pk7niq\"> </button>"), b0 = /* @__PURE__ */ G("<span class=\"scope-help svelte-1pk7niq\">Pin a call in Context River to enable call-specific scope.</span>"), x0 = /* @__PURE__ */ G("<p class=\"scope-status svelte-1pk7niq\" role=\"status\"> </p>"), S0 = /* @__PURE__ */ G("<button type=\"button\" class=\"svelte-1pk7niq\">Reset filters and find item</button>"), C0 = /* @__PURE__ */ G("<p class=\"find-status svelte-1pk7niq\" role=\"status\"> <!></p>"), w0 = /* @__PURE__ */ G("<p class=\"sort-help svelte-1pk7niq\"> </p>"), T0 = /* @__PURE__ */ G("<p class=\"selection-note svelte-1pk7niq\">The selected item is hidden by these filters; its inspector remains available.</p>"), E0 = /* @__PURE__ */ G("<span class=\"axis-pin-marker svelte-1pk7niq\" aria-hidden=\"true\"><span class=\"svelte-1pk7niq\"> </span></span>"), ev = /* @__PURE__ */ G("<span> </span>"), tv = /* @__PURE__ */ G("<span class=\"axis-boundary svelte-1pk7niq\" aria-hidden=\"true\"></span>"), nv = /* @__PURE__ */ G("<p class=\"empty-state svelte-1pk7niq\">No context items in this session.</p>"), rv = /* @__PURE__ */ G("<p class=\"empty-state svelte-1pk7niq\">No items match these filters. Clear filters to see the full list.</p>"), iv = /* @__PURE__ */ G("<span class=\"pin-marker svelte-1pk7niq\" aria-hidden=\"true\"></span>"), av = /* @__PURE__ */ G("<span class=\"boundary svelte-1pk7niq\" aria-hidden=\"true\"></span>"), ov = /* @__PURE__ */ G("<button type=\"button\"></button>"), sv = /* @__PURE__ */ G("<span class=\"version-mark svelte-1pk7niq\" aria-hidden=\"true\"></span>"), cv = /* @__PURE__ */ G("<!> <!>", 1), lv = /* @__PURE__ */ G("<small class=\"svelte-1pk7niq\"> </small>"), uv = /* @__PURE__ */ G("<div tabindex=\"-1\"><div class=\"label svelte-1pk7niq\"><span class=\"swatch svelte-1pk7niq\"></span> <div class=\"label-copy svelte-1pk7niq\"><button type=\"button\"><!></button> <small class=\"svelte-1pk7niq\"> </small></div></div> <div class=\"track svelte-1pk7niq\"><!> <!> <!></div> <div class=\"meta svelte-1pk7niq\"> <!></div></div>"), dv = /* @__PURE__ */ G("<div class=\"more-rows svelte-1pk7niq\"><span> </span> <button type=\"button\"> </button></div>"), fv = /* @__PURE__ */ G("<div class=\"rows\"></div> <!>", 1), pv = /* @__PURE__ */ G("<div class=\"lifespan-content svelte-1pk7niq\"><!> <div class=\"lifespan-scope-status svelte-1pk7niq\"><span>Scope: <strong class=\"svelte-1pk7niq\"> </strong></span> <!></div> <!> <!> <!> <!> <div class=\"lifespan-legend svelte-1pk7niq\" aria-label=\"Lifespan markers\"><span class=\"svelte-1pk7niq\"><i class=\"legend-presence svelte-1pk7niq\"></i>Item presence</span> <span class=\"svelte-1pk7niq\"><i class=\"legend-pin svelte-1pk7niq\"></i>Pinned call</span> <span class=\"svelte-1pk7niq\"><i class=\"legend-compaction svelte-1pk7niq\"></i>Compaction boundary</span></div> <div class=\"axis-row svelte-1pk7niq\"><span class=\"axis-title svelte-1pk7niq\">Full-session calls</span> <div class=\"axis-track svelte-1pk7niq\" role=\"img\"><!> <!> <!></div> <span class=\"axis-note svelte-1pk7niq\">calls</span></div> <!></div>"), mv = /* @__PURE__ */ G("<section class=\"lifespans svelte-1pk7niq\" aria-label=\"Context lifespans\"><details class=\"lifespan-disclosure svelte-1pk7niq\"><summary class=\"lifespan-header svelte-1pk7niq\"><span class=\"disclosure-chevron svelte-1pk7niq\" aria-hidden=\"true\"></span> <span class=\"lifespan-heading svelte-1pk7niq\"><h2 class=\"svelte-1pk7niq\"> </h2></span> <!></summary> <!></details></section>"), hv = {
	hash: "svelte-1pk7niq",
	code: ".lifespans.svelte-1pk7niq {container:lifespans / inline-size;}.lifespan-disclosure.svelte-1pk7niq {min-width:0;}.lifespan-disclosure.svelte-1pk7niq > summary:where(.svelte-1pk7niq) {list-style:none;}.lifespan-disclosure.svelte-1pk7niq > summary:where(.svelte-1pk7niq)::-webkit-details-marker {display:none;}.lifespan-header.svelte-1pk7niq {position:sticky;top:0;z-index:4;display:grid;grid-template-columns:14px minmax(0, 1fr) auto;justify-content:space-between;gap:8px;align-items:start;margin:-2px -2px 8px;padding:6px 2px;background:var(--surface);cursor:pointer;}.disclosure-chevron.svelte-1pk7niq {width:9px;height:9px;margin:4px 0 0 2px;border-right:2px solid var(--text);border-bottom:2px solid var(--text);transform:rotate(-45deg);transition:transform 120ms ease;}.lifespan-disclosure[open].svelte-1pk7niq .disclosure-chevron:where(.svelte-1pk7niq) {transform:rotate(45deg);}.lifespan-heading.svelte-1pk7niq {display:grid;min-width:0;gap:2px;}.lifespan-content.svelte-1pk7niq {min-width:0;}h2.svelte-1pk7niq {font-size:var(--text-lg);margin:0;color:var(--text-strong);}.result-count.svelte-1pk7niq {color:var(--secondary);white-space:nowrap;}.browse-controls.svelte-1pk7niq {display:grid;grid-template-columns:minmax(180px, 1.5fr) minmax(130px, 1fr) minmax(150px, 1.1fr) minmax(165px, 1fr)\n      auto;align-items:end;gap:8px;margin:10px 0 12px;}.search-field.svelte-1pk7niq,\n  .kind-field.svelte-1pk7niq,\n  .sort-field.svelte-1pk7niq,\n  .scope-field.svelte-1pk7niq,\n  .clear-filters.svelte-1pk7niq {min-width:0;}.browse-controls.svelte-1pk7niq input:where(.svelte-1pk7niq),\n  .browse-controls.svelte-1pk7niq select:where(.svelte-1pk7niq) {box-sizing:border-box;}.search-field.svelte-1pk7niq,\n  .browse-field.svelte-1pk7niq {display:grid;gap:3px;color:var(--secondary);font-size:var(--text-sm);}.search-field.svelte-1pk7niq {grid-template-columns:1fr;}.browse-controls.svelte-1pk7niq input:where(.svelte-1pk7niq),\n  .browse-controls.svelte-1pk7niq select:where(.svelte-1pk7niq) {min-width:0;width:100%;background-color:var(--plot);border:1px solid var(--control-border);border-radius:var(--control-radius);color:var(--text-strong);padding:7px 8px;font:inherit;font-size:var(--text-sm);}.browse-controls.svelte-1pk7niq select:where(.svelte-1pk7niq) {padding-right:32px;}.browse-controls.svelte-1pk7niq button:where(.svelte-1pk7niq) {white-space:nowrap;}.sort-help.svelte-1pk7niq,\n  .scope-help.svelte-1pk7niq,\n  .scope-status.svelte-1pk7niq,\n  .selection-note.svelte-1pk7niq,\n  .find-status.svelte-1pk7niq,\n  .more-rows.svelte-1pk7niq {display:flex;align-items:center;gap:var(--space-3);margin-top:var(--space-3);color:var(--secondary);font-size:var(--text-sm);}.empty-state.svelte-1pk7niq {color:var(--secondary);font-size:var(--text-sm);margin:7px 0;}.lifespan-scope-status.svelte-1pk7niq {display:flex;flex-wrap:wrap;align-items:center;gap:7px 12px;margin:6px 0;color:var(--secondary);font-size:var(--text-sm);}.lifespan-scope-status.svelte-1pk7niq strong:where(.svelte-1pk7niq) {color:var(--text);}.lifespan-scope-status.svelte-1pk7niq button:where(.svelte-1pk7niq),\n  .find-status.svelte-1pk7niq button:where(.svelte-1pk7niq) {padding:4px 7px;font-size:var(--text-sm);}.find-status.svelte-1pk7niq button:where(.svelte-1pk7niq) {margin-left:7px;}.lifespan-legend.svelte-1pk7niq {display:flex;flex-wrap:wrap;gap:6px 16px;margin:7px 0;color:var(--secondary);font-size:var(--text-sm);}.lifespan-legend.svelte-1pk7niq span:where(.svelte-1pk7niq) {display:inline-flex;align-items:center;gap:5px;}.lifespan-legend.svelte-1pk7niq i:where(.svelte-1pk7niq) {display:inline-block;width:15px;height:8px;}.legend-presence.svelte-1pk7niq {border-radius:4px;background:var(--lifespan-version);}.legend-pin.svelte-1pk7niq {width:0 !important;border-left:2px solid var(--text-strong);}.legend-compaction.svelte-1pk7niq {height:0 !important;border-top:1px dashed var(--compaction);}.axis-row.svelte-1pk7niq,\n  .row.svelte-1pk7niq {display:grid;grid-template-columns:minmax(140px, 220px) minmax(0, 1fr) 115px;gap:10px;align-items:center;}.axis-row.svelte-1pk7niq {min-height:24px;margin:4px 0 2px;color:var(--secondary);font-size:10px;}.axis-title.svelte-1pk7niq {white-space:nowrap;}.axis-track.svelte-1pk7niq {height:22px;position:relative;min-width:0;border-bottom:1px solid var(--separator);}.axis-tick.svelte-1pk7niq {position:absolute;bottom:2px;transform:translateX(-50%);padding:0 2px;background:var(--plot);font-variant-numeric:tabular-nums;}.axis-tick.first.svelte-1pk7niq {transform:none;}.axis-tick.last.svelte-1pk7niq {transform:translateX(-100%);}.axis-tick.center.svelte-1pk7niq {transform:translateX(-50%);}.axis-pin-marker.svelte-1pk7niq,\n  .pin-marker.svelte-1pk7niq {position:absolute;z-index:3;height:100%;border-left:2px solid var(--text-strong);pointer-events:none;}.axis-pin-marker.svelte-1pk7niq,\n  .pin-marker.svelte-1pk7niq {top:0;}.axis-pin-marker.svelte-1pk7niq span:where(.svelte-1pk7niq) {position:absolute;top:0;left:2px;padding:0 2px;color:var(--text-strong);background:var(--plot);font-size:9px;white-space:nowrap;}.axis-boundary.svelte-1pk7niq,\n  .boundary.svelte-1pk7niq {position:absolute;z-index:2;height:100%;border-left:1px dashed var(--compaction);pointer-events:none;}.axis-boundary.svelte-1pk7niq {top:0;opacity:0.75;}.axis-note.svelte-1pk7niq {text-align:right;}.row.svelte-1pk7niq {scroll-margin-block:54px;padding:7px 3px;border-top:1px solid var(--chart-guide);transition:opacity 120ms ease;}.row.selected.svelte-1pk7niq {background:var(--selected-surface);box-shadow:inset 3px 0 var(--selection);}.row.svelte-1pk7niq:focus-visible {outline:2px solid var(--accent);outline-offset:-2px;}.row.selected.svelte-1pk7niq .segment:where(.svelte-1pk7niq) {outline:2px solid var(--selection);outline-offset:1px;}.label.svelte-1pk7niq {display:flex;align-items:center;gap:7px;min-width:0;}.swatch.svelte-1pk7niq {flex:0 0 9px;width:9px;height:9px;border-radius:var(--radius-small);}.label-copy.svelte-1pk7niq {display:grid;min-width:0;}.item-label.svelte-1pk7niq,\n  .terminal-item.svelte-1pk7niq {overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text);text-align:left;}.item-label.svelte-1pk7niq {min-width:0;width:100%;padding:0;border:0;border-radius:0;background:transparent;font:inherit;}.item-label.svelte-1pk7niq:hover {background:transparent;text-decoration:underline;}.item-label.svelte-1pk7niq:focus-visible {outline:2px solid var(--accent);outline-offset:1px;}.label-copy.svelte-1pk7niq small:where(.svelte-1pk7niq) {overflow:hidden;color:var(--muted);text-overflow:ellipsis;white-space:nowrap;font-size:10px;}.track.svelte-1pk7niq {height:22px;position:relative;min-width:0;background:var(--plot);border-radius:var(--control-radius);overflow:hidden;}.segment.svelte-1pk7niq {position:absolute;top:3px;height:16px;min-width:3px;padding:0;border:0;border-radius:4px;cursor:pointer;}.segment.replaced-after.svelte-1pk7niq {border-top-right-radius:0;border-bottom-right-radius:0;}.segment.replaces-before.svelte-1pk7niq {border-top-left-radius:0;border-bottom-left-radius:0;}.segment.compacted.svelte-1pk7niq {border-right:4px double var(--selection);background-image:repeating-linear-gradient(\n      135deg,\n      var(--presence-overlay) 0 3px,\n      transparent 3px 7px\n    );}.segment.svelte-1pk7niq:focus-visible {outline:2px solid var(--selection);outline-offset:1px;}.boundary.svelte-1pk7niq {top:0;}.version-mark.svelte-1pk7niq {position:absolute;z-index:3;top:3px;height:16px;border-left:1.5px solid var(--selection-focus);pointer-events:none;}.meta.svelte-1pk7niq {text-align:right;color:var(--secondary);font-size:var(--text-sm);white-space:nowrap;}.meta.svelte-1pk7niq small:where(.svelte-1pk7niq) {display:block;color:var(--muted);font-size:10px;}\n  @container lifespans (max-width: 900px) {.browse-controls.svelte-1pk7niq {grid-template-columns:minmax(0, 1.35fr) minmax(115px, 1fr) minmax(145px, 1.1fr) minmax(145px, 1fr)\n        auto;grid-template-areas:'search search kind kind .'\n        'sort sort scope scope reset';}.search-field.svelte-1pk7niq {grid-area:search;}.kind-field.svelte-1pk7niq {grid-area:kind;}.sort-field.svelte-1pk7niq {grid-area:sort;}.scope-field.svelte-1pk7niq {grid-area:scope;}.clear-filters.svelte-1pk7niq {grid-area:reset;justify-self:end;}\n  }\n  @container lifespans (max-width: 680px) {.browse-controls.svelte-1pk7niq {grid-template-columns:repeat(2, minmax(0, 1fr));grid-template-areas:'search search'\n        'kind kind'\n        'sort scope'\n        'reset reset';}.clear-filters.svelte-1pk7niq {justify-self:start;}\n  }\n  @container lifespans (max-width: 430px) {.browse-controls.svelte-1pk7niq {grid-template-columns:minmax(0, 1fr);grid-template-areas:'search'\n        'kind'\n        'sort'\n        'scope'\n        'reset';}.result-count.svelte-1pk7niq {white-space:normal;text-align:right;}\n  }\n  @container lifespans (max-width: 650px) {.axis-row.svelte-1pk7niq,\n    .row.svelte-1pk7niq {grid-template-columns:120px minmax(0, 1fr);}.axis-note.svelte-1pk7niq,\n    .meta.svelte-1pk7niq {display:none;}\n  }.compact-browse.svelte-1pk7niq {display:flex;justify-content:flex-end;margin-bottom:8px;}.compact-browse.svelte-1pk7niq .browse-controls:where(.svelte-1pk7niq) {width:min(300px, calc(100cqw - 46px));grid-template-columns:minmax(0, 1fr);grid-template-areas:'search'\n      'kind'\n      'sort'\n      'scope'\n      'reset';}\n  @container lifespans (max-width: 470px) {.axis-row.svelte-1pk7niq,\n    .row.svelte-1pk7niq {grid-template-columns:minmax(0, 1fr);}.axis-title.svelte-1pk7niq {display:none;}.row.svelte-1pk7niq .label:where(.svelte-1pk7niq) {min-width:0;}\n    /* The row tooltip and item details still show the full label. */.row.svelte-1pk7niq .item-label:where(.svelte-1pk7niq) {display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden;white-space:normal;overflow-wrap:anywhere;text-align:left;}\n  }\n  @media (prefers-reduced-motion: reduce) {.row.svelte-1pk7niq,\n    .disclosure-chevron.svelte-1pk7niq {transition:none;}\n  }"
};
function gv(e, t) {
	dt(t, !0), Eu(e, hv);
	let n = () => gf(o, "$threadLabels", i), r = () => gf(ym, "$activePalette", i), [i, a] = _f(), { labels: o } = Sf(), s = (...e) => wf(rg(...e), n()), c = Z(t, "selectedItemId", 3, null), l = Z(t, "pinnedCallIndex", 3, null), u = Z(t, "findRequest", 3, null), d = Z(t, "compact", 3, !1), f = [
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
	], p = /* @__PURE__ */ I(""), m = /* @__PURE__ */ I("all"), h = /* @__PURE__ */ I("all"), g = /* @__PURE__ */ I(""), _ = /* @__PURE__ */ I("tokenTurns"), v = /* @__PURE__ */ I(50), y = /* @__PURE__ */ I(!1), b = -1, x = /* @__PURE__ */ I(null), S = /* @__PURE__ */ I(""), C = /* @__PURE__ */ I(void 0), w = !0;
	bf(() => {
		w = !1;
	});
	let T = /* @__PURE__ */ F(() => t.indexed.analysis.contextItems), ee = /* @__PURE__ */ F(() => ag(U(T))), E = /* @__PURE__ */ F(() => w1(U(T))), D = /* @__PURE__ */ F(() => U(E) === null ? null : t.indexed.analysis.tokenAnalysis.profiles.find((e) => e.id === U(E)) ?? null), O = /* @__PURE__ */ F(() => U(D) ? `${U(D).provider}/${U(D).model} · ${U(D).method}` : U(E) ?? "unavailable"), te = /* @__PURE__ */ F(() => l() === null ? null : t.indexed.contextSetByCall.get(l()) ?? null), k = /* @__PURE__ */ F(() => U(T).filter((e) => (t.indexed.versionByItemId.get(e.id)?.number ?? 1) === 1)), A = /* @__PURE__ */ F(() => new Map(U(k).map((e) => [e.id, c0(t.indexed.itemById, t.indexed.versionByItemId, e.id)]))), ne = /* @__PURE__ */ F(() => (e) => U(A).get(e.id) ?? [e]), re = /* @__PURE__ */ F(() => t0(U(k), U(_), U(E), U(ne))), ie = /* @__PURE__ */ F(() => U(h) === "presentAtPin" && U(te) !== null ? U(re).filter((e) => U(ne)(e).some((e) => U(te).has(e.id))) : U(re)), ae = /* @__PURE__ */ F(() => U(p).trim().slice(0, 120).toLowerCase()), oe = /* @__PURE__ */ F(() => U(ie).filter((e) => {
		let t = U(m) === "all" || e.kind === U(m), n = U(ae).length === 0 || U(ne)(e).some((e) => e.label.toLowerCase().includes(U(ae)) || (e.preview?.text ?? "").toLowerCase().includes(U(ae)));
		return t && n;
	})), se = /* @__PURE__ */ F(() => U(oe).reduce((e, t) => e + U(ne)(t).length, 0)), ce = /* @__PURE__ */ F(() => U(oe).slice(0, U(v))), le = /* @__PURE__ */ F(() => U(oe).length - U(ce).length), ue = /* @__PURE__ */ F(() => f.filter((e) => U(T).some((t) => t.kind === e))), de = /* @__PURE__ */ F(() => +!!U(ae) + (U(m) === "all" ? 0 : 1) + (U(h) === "all" ? 0 : 1)), fe = /* @__PURE__ */ F(() => U(ae).length > 0 || U(m) !== "all" || U(h) !== "all"), j = /* @__PURE__ */ F(() => t.indexed.analysis.modelCalls.map((e) => e.index)), pe = /* @__PURE__ */ F(() => n0(U(j))), me = /* @__PURE__ */ F(() => U(j).length), he = /* @__PURE__ */ F(() => new Map(U(j).map((e, t) => [e, t]))), M = /* @__PURE__ */ F(() => l() === null || !U(he).has(l()) ? null : ye(l())), ge = /* @__PURE__ */ F(() => c() !== null && U(fe) && !U(oe).some((e) => we(e, c())));
	da(() => {
		U(m) !== "all" && !U(ue).includes(U(m)) && L(m, "all");
	}), da(() => {
		U(_) === "size" && U(E) === null && L(_, "tokenTurns");
	}), da(() => {
		U(h) === "presentAtPin" && l() === null && (L(h, "all"), L(g, "Pin cleared; showing all items."));
	}), da(() => {
		U(h) === "all" && l() !== null && L(g, "");
	}), da(() => {
		U(ae), U(m), U(h), U(_), L(v, 50);
	}), da(() => {
		if (u() && u().requestId !== b) {
			b = u().requestId, L(x, u().itemId, !0), L(S, ""), L(y, !0);
			let e = u().requestId;
			dc().then(() => at(e));
		}
	}), da(() => {
		!u() && U(x) && (L(x, null), L(S, ""));
	});
	function _e(e) {
		return `${$(e)} item${e === 1 ? "" : "s"}`;
	}
	function ye(e) {
		let t = U(he).get(e);
		return t === void 0 ? 0 : U(me) <= 1 ? 50 : t / (U(me) - 1) * 100;
	}
	function be(e, n, r) {
		if (e.detail === 0) {
			t.onSelectItem(n);
			return;
		}
		let i = e.currentTarget.closest(".track")?.getBoundingClientRect(), a = i && i.width > 0 ? x1(U(j), r, (e.clientX - i.left) / i.width) : null;
		a === null ? t.onSelectItem(n) : t.onSelectItem(n, a);
	}
	function xe(e, t, n = !1, r = !1) {
		let i = U(me) <= 1 ? 8 : Math.min(2.2, 35 / Math.max(1, U(me) - 1)), a = n ? Se(e.startCall) : Math.max(0, ye(e.startCall) - i), o = r ? Se(e.endCall + 1) : Math.min(100, ye(e.endCall) + i);
		return `left:${a}%;width:${Math.max(1, o - a)}%;background-color:${t}`;
	}
	function Se(e) {
		let t = U(j)[0] ?? 1;
		if (e > (U(j)[U(j).length - 1] ?? 0)) return 100;
		let n = ye(e), r = ye(e - 1);
		return e <= t ? Math.max(0, n - 1) : (n + r) / 2;
	}
	function Ce(e) {
		return s(e, "Unlabelled item");
	}
	function we(e, t) {
		return U(ne)(e).some((e) => e.id === t);
	}
	function Te(e) {
		let t = [];
		for (let n of U(ne)(e).flatMap((e) => e.presence)) {
			let e = t[t.length - 1];
			e && n.startCall === e.endCall + 1 ? t[t.length - 1] = {
				...e,
				endCall: n.endCall
			} : t.push(n);
		}
		return t;
	}
	function Ee(e) {
		let t = Te(e);
		if (t.length === 0) return "No model-call presence";
		let n = U(ne)(e).length, r = n > 1 ? ` · ${n} versions` : "";
		return `Present at ${Tm(t)}${r}`;
	}
	function et(e) {
		return U(ne)(e).reduce((e, t) => e + t.tokenTurnsCoverage.coveredCalls, 0);
	}
	function tt(e) {
		return U(ne)(e).reduce((e, t) => e + t.tokenTurnsCoverage.totalCalls, 0);
	}
	function nt(e, n) {
		return (t.indexed.compactionBySourceId.get(e) ?? []).some((e) => f0(t.indexed, e).endCall === n.endCall);
	}
	function rt() {
		return `Full-session call axis ${U(j).length === 0 ? "this session has no model calls" : `from call ${U(j)[0]} to ${U(j)[U(j).length - 1]}; ticks ${U(pe).join(", ")}`}; dashed markers show compaction boundaries${l() === null ? "" : `; solid vertical marker shows pinned call ${l()}`}; independent of chart zoom`;
	}
	function it() {
		L(p, ""), L(m, "all"), L(h, "all"), L(g, ""), L(S, "");
	}
	async function at(e = b) {
		var n;
		if (!w || e !== b || !U(x)) return;
		let r = (n = U(x), t.indexed.versionByItemId.get(n)?.firstId ?? n), i = U(oe).findIndex((e) => e.id === r);
		if (i >= U(v) && (L(v, Math.ceil((i + 1) / 50) * 50), await dc(), !w || e !== b)) return;
		let a = [...U(C)?.querySelectorAll("[data-lifespan-item-id]") ?? []].find((e) => e.dataset.lifespanItemId === r);
		a ? (a.scrollIntoView({ block: "center" }), a.focus({ preventScroll: !0 }), L(S, "")) : (L(S, "The selected item is hidden by current lifespan filters."), dc().then(() => {
			let e = U(C)?.querySelector(".find-status button");
			e?.scrollIntoView({ block: "center" }), e?.focus();
		}));
	}
	async function ot() {
		it(), await dc(), await at();
	}
	function st() {
		L(v, U(v) + 50);
	}
	var ct = mv(), P = R(ct), lt = R(P), ut = V(R(lt), 2), pt = B(R(ut));
	N(ut);
	var mt = V(ut, 2), ht = (e) => {
		var t = m0(), n = B(t);
		H((e, t) => q(n, `${e ?? ""} of ${t ?? ""}
          ${U(T).length === 1 ? "item" : "items"}`), [() => $(U(se)), () => $(U(T).length)]), K(e, t);
	};
	J(mt, (e) => {
		U(fe) && e(ht);
	}), N(lt);
	var gt = V(lt, 2), _t = (e) => {
		var i = pv();
		{
			let e = (e) => {
				var t = _0(), n = R(t), r = V(R(n), 2);
				xd(r), X(r, "maxlength", 120), N(n);
				var i = V(n, 2), a = V(R(i), 2), o = R(a);
				o.value = o.__value = "all", Y(V(o), 16, () => U(ue), (e) => e, (e, t) => {
					var n = h0(), r = B(n, !0), i = {};
					H((e) => {
						q(r, e), i !== (i = t) && (n.value = (n.__value = i) ?? "");
					}, [() => eg(t)]), K(e, n);
				}), N(a), ld(a), N(i);
				var s = V(i, 2), c = V(R(s), 2), u = R(c);
				u.value = u.__value = "tokenTurns";
				var d = V(u);
				d.value = d.__value = "size";
				var f = V(d);
				f.value = f.__value = "firstAppearance";
				var g = V(f);
				g.value = g.__value = "presenceCount", N(c), ld(c), N(s);
				var v = V(s, 2), y = V(R(v), 2), b = R(y);
				b.value = b.__value = "all";
				var x = V(b), S = B(x);
				x.value = x.__value = "presentAtPin", N(y), ld(y), N(v);
				var C = V(v, 2), w = (e) => {
					var t = g0();
					W("click", t, it), K(e, t);
				};
				J(C, (e) => {
					U(fe) && e(w);
				}), N(t), H(() => {
					d.disabled = U(E) === null, x.disabled = l() === null, q(S, `Present at call ${l() ?? "(pin a call first)" ?? ""}`);
				}), tf(r, () => U(p), (e) => L(p, e)), ud(a, () => U(m), (e) => L(m, a.multiple ? fo(U(m), e) : e)), ud(c, () => U(_), (e) => L(_, c.multiple ? fo(U(_), e) : e)), ud(y, () => U(h), (e) => L(h, y.multiple ? fo(U(h), e) : e)), K(e, t);
			};
			var a = R(i), o = (t) => {
				var n = v0(), r = R(n);
				{
					let t = /* @__PURE__ */ F(() => U(de) > 0 ? `Filter and sort (${U(de)})` : "Filter and sort");
					u1(r, {
						get label() {
							return U(t);
						},
						children: (t, n) => {
							e(t);
						},
						$$slots: { default: !0 }
					});
				}
				N(n), K(t, n);
			}, s = (t) => {
				e(t);
			};
			J(a, (e) => {
				d() ? e(o) : e(s, -1);
			});
			var u = V(a, 2), f = R(u), v = B(V(R(f)), !0);
			N(f);
			var y = V(f, 2), b = (e) => {
				var t = y0(), n = B(t);
				H(() => {
					t.disabled = U(h) === "presentAtPin", q(n, `Show items present at call ${l() ?? ""}`);
				}), W("click", t, () => L(h, "presentAtPin")), K(e, t);
			}, C = (e) => {
				K(e, b0());
			};
			J(y, (e) => {
				l() === null ? e(C, -1) : e(b);
			}), N(u);
			var w = V(u, 2), D = (e) => {
				var t = x0(), n = B(t, !0);
				H(() => q(n, U(g))), K(e, t);
			};
			J(w, (e) => {
				U(g) && e(D);
			});
			var te = V(w, 2), k = (e) => {
				var n = C0(), r = R(n), i = V(r), a = (e) => {
					var t = S0();
					W("click", t, ot), K(e, t);
				}, o = /* @__PURE__ */ F(() => U(x) && t.indexed.itemById.has(U(x)));
				J(i, (e) => {
					U(o) && e(a);
				}), N(n), H(() => q(r, `${U(S) ?? ""} `)), K(e, n);
			};
			J(te, (e) => {
				U(S) && e(k);
			});
			var A = V(te, 2), re = (e) => {
				var t = w0(), n = B(t);
				H(() => q(n, `Size uses one shared profile (${U(O) ?? ""}); items without a numeric estimate for
            it sort last.`)), K(e, t);
			};
			J(A, (e) => {
				U(_) === "size" && e(re);
			});
			var ie = V(A, 2), ae = (e) => {
				K(e, T0());
			};
			J(ie, (e) => {
				U(ge) && e(ae);
			});
			var se = V(ie, 4), j = V(R(se), 2), me = R(j), he = (e) => {
				var t = E0(), n = B(R(t), !0);
				N(t), H(() => {
					id(t, `left:${U(M)}%`), q(n, l());
				}), K(e, t);
			};
			J(me, (e) => {
				U(M) !== null && e(he);
			});
			var Te = V(me, 2);
			Y(Te, 19, () => U(pe), (e) => `tick:${e}`, (e, t, n) => {
				var r = ev();
				let i;
				var a = B(r, !0);
				H((e) => {
					i = nd(r, 1, "axis-tick svelte-1pk7niq", null, i, {
						first: U(n) === 0,
						last: U(n) === U(pe).length - 1,
						center: U(pe).length === 1
					}), id(r, e), q(a, U(t));
				}, [() => `left:${ye(U(t))}%`]), K(e, r);
			}), Y(V(Te, 2), 17, () => t.indexed.analysis.compactions, (e) => e.id, (e, t) => {
				var n = tv();
				H((e) => id(n, e), [() => `left:${Se(U(t).beforeModelCall)}%`]), K(e, n);
			}), N(j), ve(2), N(se);
			var at = V(se, 2), ct = (e) => {
				K(e, nv());
			}, P = (e) => {
				K(e, rv());
			}, lt = (e) => {
				var i = fv(), a = z(i);
				Y(a, 21, () => U(ce), (e) => e.id, (e, i) => {
					let a = /* @__PURE__ */ F(() => {
						var e = U(i);
						return wf(U(ee).get(e.id) ?? Ce(e), n());
					});
					var o = uv();
					let s;
					var l = R(o), u = R(l), d = V(u, 2), f = R(d);
					let p;
					b1(R(f), { get label() {
						return U(a);
					} }), N(f);
					var m = B(V(f, 2));
					N(d), N(l);
					var h = V(l, 2), g = R(h), _ = (e) => {
						var t = iv();
						H(() => id(t, `left:${U(M)}%`)), K(e, t);
					};
					J(g, (e) => {
						U(M) !== null && e(_);
					});
					var v = V(g, 2);
					Y(v, 17, () => t.indexed.analysis.compactions, (e) => e.id, (e, t) => {
						var n = av();
						H((e) => id(n, e), [() => `left:${Se(U(t).beforeModelCall)}%`]), K(e, n);
					}), Y(V(v, 2), 19, () => U(ne)(U(i)), (e) => e.id, (e, n, o) => {
						let s = /* @__PURE__ */ F(() => U(ne)(U(i)).length > 1 ? `${Ce(U(i))} version ${U(o) + 1}` : Ce(U(i)));
						var l = cv(), u = z(l);
						Y(u, 19, () => U(n).presence, (e, t) => `${U(n).id}:${t}`, (e, l, u) => {
							let d = /* @__PURE__ */ F(() => U(u) === U(n).presence.length - 1 && U(ne)(U(i))[U(o) + 1]?.firstModelCall === U(l).endCall + 1), f = /* @__PURE__ */ F(() => U(u) === 0 && U(o) > 0 && U(ne)(U(i))[U(o) - 1]?.lastModelCall === U(l).startCall - 1);
							var p = ov();
							let m;
							H((e, t, r) => {
								m = nd(p, 1, "segment svelte-1pk7niq", null, m, {
									compacted: e,
									"replaced-after": U(d),
									"replaces-before": U(f)
								}), X(p, "aria-label", `${U(s)}, calls ${U(l).startCall} through ${U(l).endCall}`), X(p, "aria-pressed", c() === U(n).id), X(p, "title", t), id(p, r);
							}, [
								() => nt(U(n).id, U(l)),
								() => `${U(s) === Ce(U(i)) ? U(a) : U(s)}: calls ${U(l).startCall}–${U(l).endCall}`,
								() => xe(U(l), cm(t.indexed, U(i).id, r()), U(f), U(d))
							]), ol("pointerenter", p, (e) => t.onHoverItem(U(n).id, e)), W("pointermove", p, (e) => t.onHoverItem(U(n).id, e)), ol("pointerleave", p, () => t.onHoverItem(null)), W("click", p, (e) => be(e, U(n).id, U(l))), K(e, p);
						});
						var d = V(u, 2), f = (e) => {
							var t = sv();
							H((e) => id(t, e), [() => `left:${Se(U(n).firstModelCall)}%`]), K(e, t);
						};
						J(d, (e) => {
							U(o) > 0 && e(f);
						}), K(e, l);
					}), N(h);
					var y = V(h, 2), b = R(y), x = V(b), S = (e) => {
						var t = lv(), n = B(t);
						H((e) => q(n, `${e ?? ""} calls covered`), [() => ah(et(U(i)), tt(U(i)))]), K(e, t);
					}, C = /* @__PURE__ */ F(() => et(U(i)) < tt(U(i)));
					J(x, (e) => {
						U(C) && e(S);
					}), N(y), N(o), H((e, t, n, r, a, c, d, h, g, _) => {
						X(o, "id", e), s = nd(o, 1, "row svelte-1pk7niq", null, s, { selected: t }), X(o, "aria-label", n), X(o, "data-lifespan-item-id", U(i).id), X(l, "title", r), id(u, a), p = nd(f, 1, "item-label svelte-1pk7niq", null, p, { "terminal-item": U(i).presence.length === 0 }), X(f, "aria-label", c), q(m, `${d ?? ""} · ${h ?? ""}`), X(y, "title", g), q(b, `${_ ?? ""} `);
					}, [
						() => function(e) {
							return `lifespan-item-${encodeURIComponent(e)}`;
						}(U(i).id),
						() => we(U(i), c()),
						() => `${Ce(U(i))}; ${eg(U(i).kind)}; ${Ee(U(i))}`,
						() => Ce(U(i)),
						() => `background:${cm(t.indexed, U(i).id, r())}`,
						() => `Select ${Ce(U(i))}${U(i).presence.length === 0 ? "; no model-call presence" : ""}`,
						() => eg(U(i).kind),
						() => Ee(U(i)),
						() => `${e0(U(ne)(U(i)))} calls; ${ah(et(U(i)), tt(U(i)))} tokenized`,
						() => ih(E1(U(ne)(U(i))))
					]), W("click", f, () => t.onSelectItem(U(i).id)), K(e, o);
				}), N(a);
				var o = V(a, 2), s = (e) => {
					var t = dv(), n = R(t), r = B(n), i = V(n, 2), a = B(i);
					N(t), H((e, t, n) => {
						q(r, `Showing ${e ?? ""} of ${t ?? ""}`), q(a, `Show ${n ?? ""} more`);
					}, [
						() => $(U(ce).length),
						() => _e(U(oe).length),
						() => $(Math.min(50, U(le)))
					]), W("click", i, st), K(e, t);
				};
				J(o, (e) => {
					U(le) > 0 && e(s);
				}), K(e, i);
			};
			J(at, (e) => {
				U(T).length === 0 ? e(ct) : U(oe).length === 0 ? e(P, 1) : e(lt, -1);
			}), N(i), H((e) => {
				q(v, U(h) === "all" ? "Whole session" : `Present at call ${l()}`), X(j, "aria-label", e);
			}, [() => rt()]);
		}
		K(e, i);
	};
	J(gt, (e) => {
		U(y) && e(_t);
	}), N(P), N(ct), cf(ct, (e) => L(C, e), () => U(C)), H((e) => q(pt, `Context lifespans · ${e ?? ""}`), [() => _e(U(T).length)]), lf("open", "toggle", P, (e) => L(y, e), () => U(y)), K(e, ct), ft(), a();
}
sl(["click", "pointermove"]);
// node_modules/d3-path/dist/d3-path.mjs
var _v = Math.PI, vv = 2 * _v, yv = 1e-6, bv = vv - yv;
function xv(e) {
	this._ += e[0];
	for (let t = 1, n = e.length; t < n; ++t) this._ += arguments[t] + e[t];
}
function Sv(e) {
	let t = Math.floor(e);
	if (!(t >= 0)) throw Error(`invalid digits: ${e}`);
	if (t > 15) return xv;
	let n = 10 ** t;
	return function(e) {
		this._ += e[0];
		for (let t = 1, r = e.length; t < r; ++t) this._ += Math.round(arguments[t] * n) / n + e[t];
	};
}
function Cv(e, t, n, r) {
	return e === n && t === r;
}
function wv(e) {
	let t = Math.floor(e);
	if (!(t <= 15)) return Cv;
	let n = 10 ** t, r = function(e) {
		return Math.round(e * n);
	};
	return function(e, t, n, i) {
		return r(e) === r(n) && r(t) === r(i);
	};
}
var Tv = class {
	constructor(e) {
		this._x0 = this._y0 = this._x1 = this._y1 = null, this._ = "", this._append = e == null ? xv : Sv(e), this._equal = e == null ? Cv : wv(e);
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
		else if (d > yv) {
			if (!(Math.abs(u * s - c * l) > yv) || !i) this._append`L${this._x1 = e},${this._y1 = t}`;
			else {
				let f = n - a, p = r - o, m = s * s + c * c, h = f * f + p * p, g = Math.sqrt(m), _ = Math.sqrt(d), v = i * Math.tan((_v - Math.acos((m + d - h) / (2 * g * _))) / 2), y = v / _, b = v / g;
				Math.abs(y - 1) > yv && this._append`L${e + y * l},${t + y * u}`, this._append`A${i},${i},0,0,${+(u * f > l * p)},${this._x1 = e + b * s},${this._y1 = t + b * c}`;
			}
		}
	}
	arc(e, t, n, r, i, a) {
		if (e = +e, t = +t, n = +n, a = !!a, n < 0) throw Error(`negative radius: ${n}`);
		let o = n * Math.cos(r), s = n * Math.sin(r), c = e + o, l = t + s, u = 1 ^ a, d = a ? r - i : i - r;
		if (this._x1 === null ? this._append`M${c},${l}` : (Math.abs(this._x1 - c) > yv || Math.abs(this._y1 - l) > yv) && this._append`L${c},${l}`, n) {
			if (d < 0 && (d = d % vv + vv), d > bv) this._append`A${n},${n},0,1,${u},${e - o},${t - s}A${n},${n},0,1,${u},${this._x1 = c},${this._y1 = l}`;
			else if (d > yv) {
				let a = e + n * Math.cos(i), o = t + n * Math.sin(i);
				if (d >= _v && this._equal(c, l, a, o)) {
					d /= 2;
					let i = r + d;
					this._append`A${n},${n},0,${+(d >= _v)},${u},${e + n * Math.cos(i)},${t + n * Math.sin(i)}`;
				}
				this._append`A${n},${n},0,${+(d >= _v)},${u},${this._x1 = a},${this._y1 = o}`;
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
Tv.prototype;
// node_modules/d3-shape/dist/d3-shape.mjs
function Ev(e) {
	return function() {
		return e;
	};
}
var ey = Math.cos, ty = Math.sin, ny = Math.sqrt, ry = 1e-12, iy = Math.PI;
iy / 2;
var ay = 2 * iy;
function oy(e) {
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
	}, () => new Tv(t);
}
function sy(e) {
	return typeof e == "object" && "length" in e ? e : Array.from(e);
}
function cy(e) {
	this._context = e;
}
cy.prototype = {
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
function ly(e) {
	return new cy(e);
}
function uy(e) {
	return e[0];
}
function dy(e) {
	return e[1];
}
function fy(e, t) {
	var n = Ev(!0), r = null, i = ly, a = null, o = oy(s);
	e = typeof e == "function" ? e : e === void 0 ? uy : Ev(e), t = typeof t == "function" ? t : t === void 0 ? dy : Ev(t);
	function s(s) {
		var c, l = (s = sy(s)).length, u, d = !1, f;
		for (r ?? (a = i(f = o())), c = 0; c <= l; ++c) !(c < l && n(u = s[c], c, s)) === d && ((d = !d) ? a.lineStart() : a.lineEnd()), d && a.point(+e(u, c, s), +t(u, c, s));
		if (f) return a = null, f + "" || null;
	}
	return s.x = function(t) {
		return arguments.length ? (e = typeof t == "function" ? t : Ev(+t), s) : e;
	}, s.y = function(e) {
		return arguments.length ? (t = typeof e == "function" ? e : Ev(+e), s) : t;
	}, s.defined = function(e) {
		return arguments.length ? (n = typeof e == "function" ? e : Ev(!!e), s) : n;
	}, s.curve = function(e) {
		return arguments.length ? (i = e, r != null && (a = i(r)), s) : i;
	}, s.context = function(e) {
		return arguments.length ? (e == null ? r = a = null : a = i(r = e), s) : r;
	}, s;
}
function py(e, t, n) {
	var r = null, i = Ev(!0), a = null, o = ly, s = null, c = oy(l);
	e = typeof e == "function" ? e : e === void 0 ? uy : Ev(+e), t = typeof t == "function" ? t : Ev(t === void 0 ? 0 : +t), n = typeof n == "function" ? n : n === void 0 ? dy : Ev(+n);
	function l(l) {
		var u, d, f, p = (l = sy(l)).length, m, h = !1, g, _ = Array(p), v = Array(p);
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
		return fy().defined(i).curve(o).context(a);
	}
	return l.x = function(t) {
		return arguments.length ? (e = typeof t == "function" ? t : Ev(+t), r = null, l) : e;
	}, l.x0 = function(t) {
		return arguments.length ? (e = typeof t == "function" ? t : Ev(+t), l) : e;
	}, l.x1 = function(e) {
		return arguments.length ? (r = e == null ? null : typeof e == "function" ? e : Ev(+e), l) : r;
	}, l.y = function(e) {
		return arguments.length ? (t = typeof e == "function" ? e : Ev(+e), n = null, l) : t;
	}, l.y0 = function(e) {
		return arguments.length ? (t = typeof e == "function" ? e : Ev(+e), l) : t;
	}, l.y1 = function(e) {
		return arguments.length ? (n = e == null ? null : typeof e == "function" ? e : Ev(+e), l) : n;
	}, l.lineX0 = l.lineY0 = function() {
		return u().x(e).y(t);
	}, l.lineY1 = function() {
		return u().x(e).y(n);
	}, l.lineX1 = function() {
		return u().x(r).y(t);
	}, l.defined = function(e) {
		return arguments.length ? (i = typeof e == "function" ? e : Ev(!!e), l) : i;
	}, l.curve = function(e) {
		return arguments.length ? (o = e, a != null && (s = o(a)), l) : o;
	}, l.context = function(e) {
		return arguments.length ? (e == null ? a = s = null : s = o(a = e), l) : a;
	}, l;
}
(function(e) {
	function t(t) {
		return new my(e(t));
	}
	return t._curve = e, t;
})(ly);
function my(e) {
	this._curve = e;
}
my.prototype = {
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
}, ny(3), ny(1 / 3) * 2;
var hy = ty(iy / 10) / ty(7 * iy / 10);
ty(ay / 10) * hy, -ey(ay / 10) * hy, ny(3), ny(3), ny(3) / 2, (1 / ny(12) / 2 + 1) * 3;
function gy() {}
function _y(e, t, n) {
	e._context.bezierCurveTo((2 * e._x0 + e._x1) / 3, (2 * e._y0 + e._y1) / 3, (e._x0 + 2 * e._x1) / 3, (e._y0 + 2 * e._y1) / 3, (e._x0 + 4 * e._x1 + t) / 6, (e._y0 + 4 * e._y1 + n) / 6);
}
function vy(e) {
	this._context = e;
}
vy.prototype = {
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
			case 3: _y(this, this._x1, this._y1);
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
			default: _y(this, e, t);
		}
		this._x0 = this._x1, this._x1 = e, this._y0 = this._y1, this._y1 = t;
	}
};
function yy(e, t) {
	this._basis = new vy(e), this._beta = t;
}
yy.prototype = {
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
		return t === 1 ? new vy(e) : new yy(e, t);
	}
	return n.beta = function(t) {
		return e(+t);
	}, n;
})(.85);
function by(e, t, n) {
	e._context.bezierCurveTo(e._x1 + e._k * (e._x2 - e._x0), e._y1 + e._k * (e._y2 - e._y0), e._x2 + e._k * (e._x1 - t), e._y2 + e._k * (e._y1 - n), e._x2, e._y2);
}
function xy(e, t) {
	this._context = e, this._k = (1 - t) / 6;
}
xy.prototype = {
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
			case 3: by(this, this._x1, this._y1);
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
			default: by(this, e, t);
		}
		this._x0 = this._x1, this._x1 = this._x2, this._x2 = e, this._y0 = this._y1, this._y1 = this._y2, this._y2 = t;
	}
}, (function e(t) {
	function n(e) {
		return new xy(e, t);
	}
	return n.tension = function(t) {
		return e(+t);
	}, n;
})(0);
function Sy(e, t) {
	this._context = e, this._k = (1 - t) / 6;
}
Sy.prototype = {
	areaStart: gy,
	areaEnd: gy,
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
			default: by(this, e, t);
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
			default: by(this, e, t);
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
function wy(e, t, n) {
	var r = e._x1, i = e._y1, a = e._x2, o = e._y2;
	if (e._l01_a > ry) {
		var s = 2 * e._l01_2a + 3 * e._l01_a * e._l12_a + e._l12_2a, c = 3 * e._l01_a * (e._l01_a + e._l12_a);
		r = (r * s - e._x0 * e._l12_2a + e._x2 * e._l01_2a) / c, i = (i * s - e._y0 * e._l12_2a + e._y2 * e._l01_2a) / c;
	}
	if (e._l23_a > ry) {
		var l = 2 * e._l23_2a + 3 * e._l23_a * e._l12_a + e._l12_2a, u = 3 * e._l23_a * (e._l23_a + e._l12_a);
		a = (a * l + e._x1 * e._l23_2a - t * e._l12_2a) / u, o = (o * l + e._y1 * e._l23_2a - n * e._l12_2a) / u;
	}
	e._context.bezierCurveTo(r, i, a, o, e._x2, e._y2);
}
function Ty(e, t) {
	this._context = e, this._alpha = t;
}
Ty.prototype = {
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
			default: wy(this, e, t);
		}
		this._l01_a = this._l12_a, this._l12_a = this._l23_a, this._l01_2a = this._l12_2a, this._l12_2a = this._l23_2a, this._x0 = this._x1, this._x1 = this._x2, this._x2 = e, this._y0 = this._y1, this._y1 = this._y2, this._y2 = t;
	}
}, (function e(t) {
	function n(e) {
		return t ? new Ty(e, t) : new xy(e, 0);
	}
	return n.alpha = function(t) {
		return e(+t);
	}, n;
})(.5);
function Ey(e, t) {
	this._context = e, this._alpha = t;
}
Ey.prototype = {
	areaStart: gy,
	areaEnd: gy,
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
			default: wy(this, e, t);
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
			default: wy(this, e, t);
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
function t2(e) {
	return e < 0 ? -1 : 1;
}
function n2(e, t, n) {
	var r = e._x1 - e._x0, i = t - e._x1, a = (e._y1 - e._y0) / (r || i < 0 && -0), o = (n - e._y1) / (i || r < 0 && -0), s = (a * i + o * r) / (r + i);
	return (t2(a) + t2(o)) * Math.min(Math.abs(a), Math.abs(o), .5 * Math.abs(s)) || 0;
}
function r2(e, t) {
	var n = e._x1 - e._x0;
	return n ? (3 * (e._y1 - e._y0) / n - t) / 2 : t;
}
function i2(e, t, n) {
	var r = e._x0, i = e._y0, a = e._x1, o = e._y1, s = (a - r) / 3;
	e._context.bezierCurveTo(r + s, i + s * t, a - s, o - s * n, a, o);
}
function a2(e) {
	this._context = e;
}
a2.prototype = {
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
			case 3: i2(this, this._t0, r2(this, this._t0));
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
					this._point = 3, i2(this, r2(this, n = n2(this, e, t)), n);
					break;
				default: i2(this, this._t0, n = n2(this, e, t));
			}
			this._x0 = this._x1, this._x1 = e, this._y0 = this._y1, this._y1 = t, this._t0 = n;
		}
	}
}, Object.create(a2.prototype).point = function(e, t) {
	a2.prototype.point.call(this, t, e);
};
function o2(e) {
	return new a2(e);
}
// src/lib/context-river/reported-input.ts
function s2(e, t) {
	if (e.analysis.displayWeightUnit === "unavailable" || t.stopReason?.endsWith("-aggregate") || t.reportedUsageCompleteness !== "complete") return null;
	let n = t.reportedPromptTokens, r = t.tokenAnalysis.calculatedVisibleTokens;
	return n === null || r === null || !t.tokenizationProfileId || !Number.isSafeInteger(n) || n < 0 || !Number.isSafeInteger(r) || r < 0 ? null : {
		callIndex: t.index,
		reconstructed: r,
		reported: n,
		gap: Math.max(0, n - r)
	};
}
function c2(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let r of t) {
		let t = e.callByIndex.get(r.callIndex), i = t ? s2(e, t) : null;
		!i || !Number.isSafeInteger(r.totalDisplayWeight) || r.totalDisplayWeight < 0 || r.totalDisplayWeight !== i.reconstructed || n.set(i.callIndex, i);
	}
	return n;
}
function l2(e) {
	let t = [], n = null, r = 0;
	for (let i of e.analysis.modelCalls) {
		let a = s2(e, i);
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
function u2(e, t, n, r, i = /* @__PURE__ */ new Set()) {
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
	let s = n.height - n.margin.bottom, c = Math.max(0, s - n.margin.top), l = (e) => s - c * e / Math.max(1, r), u = fy().x((e) => e.x).y((e) => l(e.reported)).curve(ly), d = py().x((e) => e.x).y0(s).y1((e) => l(e.reported)).curve(ly);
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
var d2 = class extends Error {
	constructor(e) {
		super(e), this.name = "AnalysisValidationError";
	}
};
function f2(e, t) {
	if (new Set(e).size !== e.length) throw new d2(`Duplicate ${t}`);
}
// src/lib/reconstruction.ts
var p2 = "Showing what the chat session file recorded. Per-call timing and detailed token usage are unavailable; system prompt and tool definition details may be incomplete.", m2 = {
	traceRecordsUnavailable: {
		title: "No matching call traces",
		detail: p2
	},
	traceRecordsIncomplete: {
		title: "Some calls have no matching trace",
		detail: "For those calls, the chat session file supplies what it recorded. Timing and detailed token usage are unavailable, and system prompt and tool definition details may be incomplete."
	},
	traceRecordsUnreadable: {
		title: "Could not read the VS Code Copilot Chat trace database",
		detail: p2
	}
};
function h2(e) {
	let t = e.reconstruction?.explanationCodes ?? [];
	for (let e of [
		"traceRecordsUnreadable",
		"traceRecordsUnavailable",
		"traceRecordsIncomplete"
	]) if (t.includes(e)) return {
		...m2[e],
		unreadable: e === "traceRecordsUnreadable"
	};
	return null;
}
var g2 = {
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
	traceRecordsIncomplete: m2.traceRecordsIncomplete.title + ". " + m2.traceRecordsIncomplete.detail,
	traceRecordsUnavailable: m2.traceRecordsUnavailable.title + ". Showing what the chat session file recorded. Per-call timing and detailed token usage are unavailable; system prompt and tool definition details may be incomplete.",
	traceRecordsUnreadable: m2.traceRecordsUnreadable.title + ". Showing what the chat session file recorded. Per-call timing and detailed token usage are unavailable; system prompt and tool definition details may be incomplete.",
	subagentCallsNotShown: "Subagents' model calls are recorded in the session's file but are not shown.",
	repairedCompactionLink: "A compaction marker named a later or missing record as its predecessor; the conversation was continued from the record before the marker."
};
function _2(e) {
	let t = e.reconstruction;
	if (t !== void 0 && (!t || Array.isArray(t) || t.status !== "partial" || !Array.isArray(t.explanationCodes) || t.explanationCodes.length === 0 || t.explanationCodes.length > 32 || Array.from(t.explanationCodes).some((e) => typeof e != "string" || !e.trim()) || new Set(t.explanationCodes).size !== t.explanationCodes.length)) throw new d2("Analysis has invalid source reconstruction coverage");
}
// src/lib/estimate-quality.ts
var v2 = .02, y2 = .1, b2 = {
	modelTokenizer: "Tokens are counted with the model's own tokenizer.",
	apiSerializationEstimate: "Tokens are counted with a reconstruction of the model's tokenizer, and the request format around them is estimated.",
	characterHeuristic: "Some tokens are estimated from character counts."
}, x2 = {
	tokenizationDisabled: "Token counting is turned off for this server.",
	"one-or-more-context-items-unavailable": "Some context items have no content to count."
};
function S2(e) {
	let { session: t } = e.analysis;
	if (t.reconciliationComparableCalls > 0 && t.medianAbsoluteResidualPercent !== null) {
		let e = t.medianAbsoluteResidualPercent;
		return {
			share: e,
			lead: `On median, the River's totals differ from the input the provider reported by ${nh(e)}, across ${$(t.reconciliationComparableCalls)} calls.`
		};
	}
	let n = l2(e);
	if (n.medianGapShare === null) return null;
	let r = n.maximumGap === null ? "" : ` The largest gap is ${Q(n.maximumGap)} tokens.`;
	return {
		share: n.medianGapShare,
		lead: `On median, the River's totals differ from the input the provider reported by ${nh(n.medianGapShare)}, across ${$(n.comparedCalls)} calls.${r}`
	};
}
function C2(e) {
	let [t, ...n] = e.modelCalls;
	return !t || n.length === 0 ? /* @__PURE__ */ new Set() : new Set(t.tokenAnalysis.explanationCodes.filter((e) => n.every((t) => t.tokenAnalysis.explanationCodes.includes(e))));
}
function w2(e, t) {
	return e === "heuristicTokenizer" || e === "estimatedProviderSerialization" || e === "knownFramingOverheadAvailable" ? !0 : e === "missingSystemPrompt" || e === "missingToolDefinitions" ? t.contextItems.some((e) => e.kind === "unrecordedContext") || (t.reconstruction?.explanationCodes ?? []).some((e) => e.startsWith("missingHistorical")) : !1;
}
function T2(e) {
	let { analysis: t } = e, { tokenAnalysis: n } = t, r = [...new Set((t.reconstruction?.explanationCodes ?? []).map((e) => Object.prototype.hasOwnProperty.call(g2, e) ? g2[e] : "The session was only partially reconstructed. This viewer does not recognise the reported limitation."))];
	if (t.displayWeightUnit === "unavailable") {
		let e = n.fallbackReason ?? "", t = Object.prototype.hasOwnProperty.call(x2, e) && x2[e];
		return {
			level: "unavailable",
			label: "Estimates: unavailable",
			lead: "Token sizes aren't available for this session, so the River shows every item at the same placeholder size.",
			reasons: t ? [t, ...r] : r
		};
	}
	t.contextItems.some((e) => e.kind === "unrecordedContext") && r.push("Content the agent does not record, such as the system prompt and tool definitions, is measured from reported usage as \"Unrecorded request context\".");
	let i = n.itemEstimateCoverage;
	i.partialItems > 0 && r.push(`${$(i.partialItems)} of ${$(i.totalItems)} items have only part of their content counted.`), i.unavailableItems > 0 && r.push(`${$(i.unavailableItems)} of ${$(i.totalItems)} items could not be counted.`);
	let a = Object.keys(n.tokenizerMethods);
	for (let e of a) {
		let t = Object.prototype.hasOwnProperty.call(b2, e) && b2[e];
		t && r.push(t);
	}
	for (let e of C2(t)) {
		let n = sg(e);
		n && !w2(e, t) && r.push(`${n.title}.${n.impact ? ` ${n.impact}` : ""}`);
	}
	let o = S2(e), s, c;
	if (o) s = o.share <= v2 ? "good" : o.share <= y2 ? "partial" : "rough", c = o.lead;
	else {
		let e = i.partialItems === 0 && i.unavailableItems === 0;
		s = a.includes("characterHeuristic") ? "rough" : e && a.every((e) => e === "modelTokenizer") ? "good" : "partial", c = "No call has reported input to compare against, so this is based on how the tokens were counted.";
	}
	return {
		level: s,
		label: `Estimates: ${s}`,
		lead: c,
		reasons: [...new Set(r)]
	};
}
// src/lib/economics-policy.ts
var E2 = {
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
function e4(e) {
	return typeof e == "string" && Object.prototype.hasOwnProperty.call(E2, e) ? E2[e] : void 0;
}
function t4(e, t) {
	if (!e || e.usage.placeholder || !function(e, t) {
		return e.economics.cacheReadMeasured ?? ((e.usage.cacheRead ?? 0) > 0 || t === "pi" || t === "claude-code");
	}(e, t)) return null;
	let { cacheReadRatio: n, promptTokens: r, usageCompleteness: i, policyId: a } = e.economics, o = e.usage.cacheRead;
	return !e4(a) || i !== "complete" || !r || r < 0 || n == null || !Number.isFinite(n) || o == null || o < 0 || o > r || o === 0 != (n === 0) ? null : {
		ratio: n,
		reads: o,
		prompt: r
	};
}
function n4(e, t, n) {
	let r = e?.economics.cacheRatioDiscontinuity;
	return r && t4(e, t) && t4(n.get(r.previousCallIndex), t) ? r : null;
}
function r4(e) {
	return e > 0 && e < 5e-4 ? "<0.1%" : function(e) {
		return `${(e * 100).toFixed(1)}%`;
	}(e);
}
// src/lib/cost-basis.ts
var i4 = "$0 usually means the agent had no price for the model, such as on a subscription login.", a4 = {
	piModelRates: {
		label: "Cost recorded by Pi",
		totalLabel: "Total cost recorded by Pi",
		promptLabel: "Input cost recorded by Pi",
		componentPrefix: "Pi-rate",
		basisLabel: "Configured Pi model rates",
		note: `Pi records cost using its configured model rates. ${i4}`
	},
	sourceModelRates: {
		label: "Cost recorded by the agent",
		totalLabel: "Total cost recorded by the agent",
		promptLabel: "Input cost recorded by the agent",
		componentPrefix: "Agent rate",
		basisLabel: "Model rates set by the agent",
		note: `The agent records cost using its configured model rates. ${i4}`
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
}, o4 = {
	...a4.unknown,
	basisLabel: "None: Claude Code records no cost",
	note: "Claude Code records token usage but no cost for each call, so costs are calculated from the price table."
}, s4 = {
	...a4.unknown,
	basisLabel: "None: Codex records no cost",
	note: "Codex records token usage but no cost for each call, so costs are calculated from the price table."
}, c4 = {
	...a4.unknown,
	label: "Cost recorded by VS Code Copilot Chat",
	totalLabel: "Total cost recorded by VS Code Copilot Chat",
	basisLabel: "Copilot credits, at $0.01 a credit",
	note: "VS Code Copilot Chat records what it charged for each call in credits, in its trace database, and for each request in the session file. Calls without a record are priced from the price table."
}, l4 = {
	...c4,
	label: "Cost recorded by Copilot app and CLI",
	totalLabel: "Total cost recorded by Copilot app and CLI",
	note: "Copilot app and CLI record what they charged for each call in credits, in the session file. Calls without a record are priced from the price table."
};
function u4(e) {
	return Object.prototype.hasOwnProperty.call(a4, e);
}
function d4(e, t) {
	return u4(e) ? t === "claude-code" ? o4 : t === "codex" ? s4 : t === "vscode-copilot" ? c4 : t === "copilot" ? l4 : a4[e] : a4.unknown;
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
	if (!u4(t) && e.endsWith("CostBasis")) return null;
	if (e === "unknownCostBasis" && n === "claude-code") return {
		title: "Claude Code records no cost",
		impact: d4(t, n).note
	};
	if (e === "piModelRateCostBasis" || e === "sourceModelRateCostBasis" || e === "providerReportedCostBasis" || e === "unknownCostBasis") return t === "unknown" ? { title: "Cost basis is not identified" } : t === "providerReported" ? { title: "Cost was reported by the provider" } : {
		title: `Cost basis: ${d4(t).basisLabel}`,
		impact: i4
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
	return e.amount === null ? "Unknown" : y4(e.amount, e.amountHigh, eh);
}
function x4(e) {
	return e.low === null ? "Unknown" : y4(e.low, e.high, th);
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
	if (!t || !Object.prototype.hasOwnProperty.call(C4, t.startBasis)) return null;
	let n = t.validFrom ? `from ${S4.format(new Date(t.validFrom))}` : "its first listed rate";
	return `${e.kind === "apiEquivalent" ? `${t.provider} API rate` : `${t.provider} rate`} for ${t.model}, ${n} (${C4[t.startBasis]})`;
}
function T4(e, t) {
	return e.kind === "recorded" || e.recordedByHarness === null || e.amount !== null && e.amountHigh === null && e.recordedByHarness === e.amount ? null : `Recorded by ${g4(t)}: ${eh(e.recordedByHarness)}`;
}
function E4(e) {
	return e.kind === "unknown" && ![
		"failedAttempt",
		"missingTime",
		"noPrice",
		"missingUsage"
	].includes(e.classificationRule);
}
function e3(e, t) {
	let n = g4(t);
	if (E4(e)) return "Cost classification is unavailable.";
	switch (e.classificationRule) {
		case "recordedCost": return t === "vscode-copilot" || t === "copilot" ? `Billed per token; this is what ${n} recorded charging, in credits at $0.01 each.` : `Billed per token; this is the cost ${n} recorded.`;
		case "billingModeTable": return _4(e, t) ? `At ${t === "codex" ? "OpenAI" : "Anthropic"}'s API rate.` : e.billingMode === "subscription" ? "This provider is covered by a subscription, so this is what the call would have cost at the API rate." : e.kind === "free" ? "Billed per token, and the provider listed this model as free at the time." : `Billed per token. ${n} recorded no cost, so it is estimated at the provider's rate.`;
		case "opencodeZeroWithListedPrice": return "OpenCode recorded $0 although OpenAI listed a price, which happens when OpenCode signs in with a ChatGPT plan. Treated as a subscription: this is what the call would have cost at the API rate.";
		case "perTokenDefault": return e.kind === "free" ? "The provider listed this model as free at the time." : `${n} recorded no cost, so it is estimated at the provider's rate.`;
		case "failedAttempt": return "The attempt failed; its recorded zeros are not a measurement, so no cost is shown.";
		case "missingTime": return "The call has no time to choose a price by.";
		case "noPrice": return "No price is known for this model at the time.";
		case "missingUsage": return "Token counts needed to estimate the cost were not recorded.";
		default: return "Cost classification is unavailable.";
	}
}
var t3 = "A range because the agent did not record whether its output count already includes reasoning tokens.";
function n3(e, t) {
	if (t.some(({ costAssessment: e }) => E4(e))) return {
		label: "Cost (USD)",
		help: "Cost classification is unavailable for some calls. Any total shown comes from the session summary.",
		showPrices: !1,
		estimated: !1,
		showSplit: !1
	};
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
		estimated: i,
		showSplit: !0
	};
}
function r3(e) {
	let t = e.filter((e) => e.calls > 0), n = (e) => t.length && t.every((t) => t[e] !== null) ? t.reduce((t, n) => t + n[e], 0) : null;
	return {
		low: n("low"),
		high: n("high"),
		calls: t.reduce((e, t) => e + t.calls, 0)
	};
}
function i3(e, t = !1) {
	let n = r3([e.billed, e.apiEquivalent]);
	return n.calls === 0 ? null : {
		amount: n.low,
		value: x4(n),
		note: ((e) => `${e.toLocaleString("en-AU")} call${e === 1 ? "" : "s"}`)(n.calls),
		split: e.billed.calls > 0 && e.apiEquivalent.calls > 0 ? `${x4(e.billed)} ${t ? "for per-token calls (includes estimates)" : "billed per token"} · ${x4(e.apiEquivalent)} covered by a subscription` : null
	};
}
function a3(e) {
	let t = [];
	return e.unknownCalls > 0 && t.push(`${e.unknownCalls.toLocaleString("en-AU")} call${e.unknownCalls === 1 ? "" : "s"} without a price`), e.failedAttemptCalls > 0 && t.push(`${e.failedAttemptCalls.toLocaleString("en-AU")} failed attempt${e.failedAttemptCalls === 1 ? "" : "s"} not counted`), t.length ? t.join(" · ") : null;
}
// src/lib/recorded-usage.ts
var o3 = {
	includesReasoning: "Recorded output includes reasoning",
	excludesReasoning: "Recorded output excludes reasoning",
	unknown: "Output/reasoning overlap not established"
};
function s3(e) {
	let { recordedCalls: t, failedAttemptCalls: n, missingCalls: r } = e, i = t + n + r;
	if (i === 0 || t === i) return null;
	let a = [`${$(t)} of ${$(i)} calls`];
	return n > 0 && a.push(`${$(n)} failed attempt${n === 1 ? "" : "s"} not recorded`), a.join(" · ");
}
// src/lib/components/ItemContribution.svelte
var c3 = /* @__PURE__ */ G("<span class=\"track svelte-jx5fif\" aria-hidden=\"true\"><span class=\"fill svelte-jx5fif\"></span></span>"), l3 = /* @__PURE__ */ G("<span class=\"unknown svelte-jx5fif\" aria-hidden=\"true\">Share unavailable</span>"), u3 = /* @__PURE__ */ G("<span><!> <span class=\"detail svelte-jx5fif\"> </span></span>"), d3 = {
	hash: "svelte-jx5fif",
	code: ".track.svelte-jx5fif {display:block;height:3px;margin-top:6px;overflow:hidden;border-radius:var(--radius-small);background:var(--separator);}.fill.svelte-jx5fif {display:block;height:100%;background:var(--secondary);}.unknown.svelte-jx5fif,\n  .detail.svelte-jx5fif {display:block;margin-top:5px;color:var(--secondary);font-size:var(--text-xs);font-weight:normal;}.detail.svelte-jx5fif {display:none;}button:focus .detail.svelte-jx5fif {display:block;}"
};
function f3(e, t) {
	dt(t, !0), Eu(e, d3);
	var n = u3(), r = R(n), i = (e) => {
		var n = c3(), r = R(n);
		let i;
		N(n), H(() => i = id(r, "", i, { width: `${t.value.share * 100}%` })), K(e, n);
	}, a = (e) => {
		K(e, l3());
	};
	J(r, (e) => {
		t.value.share === null ? e(a, -1) : e(i);
	});
	var o = V(r, 2), s = B(o, !0);
	N(n), H(() => {
		X(o, "id", t.descriptionId), q(s, t.value.detail);
	}), K(e, n), ft();
}
// src/lib/context-river/economics-track.ts
var p3 = {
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
}, m3 = [
	"cacheRead",
	"cacheWrite",
	"fresh",
	"uncached",
	"nonRead"
];
function h3(e, t) {
	return `Cache-read share ${e.direction === "drop" ? "dropped" : "rose"} from ${r4(e.previousRatio)} on call ${e.previousCallIndex} to ${r4(e.currentRatio)} on call ${t}`;
}
function g3(e) {
	return `${(e.delta * 100).toFixed(1)} percentage points`;
}
function _3(e, t = e.modelCalls.map((t) => v3(t, e))) {
	let n = [...new Set(e.modelCalls.map((e) => e.economics.policyId).filter((e) => e !== null && e4(e) !== void 0))], r = new Map(t.map((e) => [e.callIndex, e])), i = m3.flatMap((t) => {
		let i = n.filter((e) => {
			let n = e4(e);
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
			label: p3[t].label,
			shortLabel: p3[t].shortLabel,
			applicablePolicyIds: i,
			availability: p,
			completeCalls: s,
			applicableCalls: o,
			note: m
		}];
	}), a = [], o = e.modelCalls.filter((e) => e.economics.policyId === null || e.economics.usageCompleteness === "unsupported").length;
	n.length === 0 ? a.push("No supported provider/API cache policy is available for this session.") : o > 0 && a.push(`${o} call${o === 1 ? "" : "s"} lack a supported cache interpretation; raw call details remain available.`), n.some((e) => e4(e)?.cacheWriteStatus === "notReported") && a.push("Chat Completions does not report cache writes separately; its input series is labeled uncached."), n.some((e) => e4(e)?.cacheWriteStatus === "notRetainedByPi") && a.push(f4(e.session.source) ? "Read-only Responses policies: non-cache-read input may include writes; the audited Pi policy does not establish the write/fresh split." : "Read-only Responses policies: non-cache-read input may include writes; the source policy does not establish the write/fresh split.");
	let s = n.length > 1;
	return s && a.unshift("Categories vary by model/API."), {
		categories: i,
		applicablePolicyIds: n,
		mixedPolicy: s,
		summary: n.length === 0 ? "Cache categories unavailable under the retained provider/API policy." : s ? "Categories vary by model/API." : "Categories follow the audited provider/API policy.",
		notes: a
	};
}
function v3(e, t, n) {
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
	let c = e4(r.policyId);
	if (!c) return i("unsupported", "Cache policy unsupported; raw fields remain in call details.");
	let l = t.session.source;
	if (e.usage.placeholder || r.promptTokens !== 0 && !t4(e, l)) return i("partial", "Cache-read share unavailable. See call details for recorded usage.");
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
		label: p3[f].label,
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
		discontinuity: n ? n4(e, l, n) : null
	};
}
function y3(e) {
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
function b3(e, t) {
	let n = e.analysis.modelCalls, r = t ? n.findIndex((e) => e.index === t.index) : -1;
	return {
		added: x3(e, t?.addedItemIds ?? [], t),
		dropped: x3(e, t?.droppedItemIds ?? [], n[r - 1] ?? null)
	};
}
function x3(e, t, n) {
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
function S3({ baseline: e, items: t, total: n, complete: r, completeTotalOverflowed: i }, a) {
	return new Map(Array.from(t, ([t, { tokens: o, partial: s }]) => {
		let c = r && n !== null && n > 0 && o !== null ? o / n : null, l = o === null ? "Token estimate unknown" : `${s ? "Partial estimate" : "Estimated"} ${$(o)} tokens`, u = o === null ? "item estimate unavailable" : i ? `${a} token total exceeds supported numeric range` : r ? `${a} token total is zero` : `${a} token total incomplete or unavailable`;
		return [t, {
			share: c,
			detail: c === null ? `${l}; share unavailable${e ? ` for call ${e.index} (${u})` : " (no previous call)"}` : `${l}; ${nh(c)} of estimated ${a} tokens (call ${e.index})`
		}];
	}));
}
function C3(e, t) {
	return e.map((e, n) => ({
		id: e,
		position: n,
		tokens: t.get(e)?.tokens ?? null
	})).sort((e, t) => (t.tokens ?? -1) - (e.tokens ?? -1) || e.position - t.position).map((e) => e.id);
}
// src/lib/components/tool-summary.ts
function w3(e) {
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
var T3 = "The rate is reported output, including reasoning, over that time.";
function E3(e, t) {
	switch (e) {
		case "vscode-copilot-trace-spans": return `From when VS Code Copilot Chat sent the request to the end of the response, according to its trace. ${T3}`;
		case "copilot-usage-duration": return `From the request to the end of the response, as recorded by Copilot app and CLI. ${T3}`;
		case "pi-message-timestamps": return `From Pi starting the response to recording it, including waiting and retries. ${T3}`;
		default: return t ? "Response time and output rate require timing from the VS Code Copilot Chat trace, not the chat session file." : "Response time and output rate are unavailable for this call.";
	}
}
function e6(e) {
	if (e === null) return "Unavailable";
	if (e < 1e3) return `${e.toLocaleString()} ms`;
	if (e < 6e4) return `${(e / 1e3).toLocaleString(void 0, { maximumFractionDigits: 2 })} s`;
	let t = Math.round(e / 1e3);
	return `${Math.floor(t / 60).toLocaleString()}m ${(t % 60).toLocaleString()}s`;
}
// src/lib/components/ThreadMentionText.svelte
var t6 = /* @__PURE__ */ G("<button type=\"button\" class=\"svelte-1uh0k51\"> </button>"), n6 = {
	hash: "svelte-1uh0k51",
	code: "button.svelte-1uh0k51 {border:0;padding:0;background:none;color:var(--accent);font:inherit;cursor:pointer;text-decoration:underline;}"
};
function r6(e, t) {
	dt(t, !0), Eu(e, n6);
	let n = () => gf(a, "$labels", r), [r, i] = _f(), { labels: a, openThread: o } = Sf();
	var s = yl();
	Y(z(s), 1, () => Cf(t.text, n()), du, (e, t) => {
		var n = yl(), r = z(n), i = (e) => {
			var n = t6(), r = B(n, !0);
			H(() => {
				X(n, "title", U(t).id), q(r, U(t).text);
			}), W("click", n, () => o?.(U(t).id)), K(e, n);
		}, a = (e) => {
			var n = vl();
			H(() => q(n, U(t).text)), K(e, n);
		};
		J(r, (e) => {
			U(t).id ? e(i) : e(a, -1);
		}), K(e, n);
	}), K(e, s), ft(), i();
}
sl(["click"]);
// src/lib/components/TurnDetails.svelte
var i6 = /* @__PURE__ */ G("<span class=\"status-group svelte-1nxhbxv\"><span class=\"status svelte-1nxhbxv\"> </span> <!></span>"), a6 = /* @__PURE__ */ G("<span> </span>"), o6 = /* @__PURE__ */ G("<button class=\"toggle-prompt svelte-1nxhbxv\"> </button>"), s6 = /* @__PURE__ */ G("<button class=\"prompt svelte-1nxhbxv\" title=\"Show the message that started this turn\"><!></button> <!> <span class=\"sr-only\">Show the message that started this turn</span>", 1), c6 = /* @__PURE__ */ G("<p class=\"prompt svelte-1nxhbxv\"> </p>"), l6 = /* @__PURE__ */ G("<p class=\"preview svelte-1nxhbxv\"><!></p>"), u6 = /* @__PURE__ */ G("<p class=\"note svelte-1nxhbxv\">Some model calls are recorded together, so the exact count is unavailable.</p>"), d6 = /* @__PURE__ */ G("<div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Failed tool calls</dt> <dd class=\"svelte-1nxhbxv\"> </dd></div>"), f6 = /* @__PURE__ */ G("<p class=\"note svelte-1nxhbxv\">No calls have a recorded cost or a usable price.</p>"), p6 = /* @__PURE__ */ G("<p class=\"note svelte-1nxhbxv\"> </p>"), m6 = /* @__PURE__ */ G("<p class=\"note svelte-1nxhbxv\">Output tokens were not recorded.</p>"), h6 = /* @__PURE__ */ G("<details class=\"whole-turn svelte-1nxhbxv\"><summary class=\"svelte-1nxhbxv\"> </summary> <dl class=\"svelte-1nxhbxv\"><div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Cost</dt> <dd class=\"svelte-1nxhbxv\"> </dd></div> <div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Input</dt> <dd class=\"svelte-1nxhbxv\"> </dd></div> <div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Output tokens</dt> <dd class=\"svelte-1nxhbxv\"> </dd></div> <!></dl> <!> <!> <!> <!> <!> <!></details>"), g6 = /* @__PURE__ */ G("<span class=\"track svelte-1nxhbxv\" aria-hidden=\"true\"><span class=\"marker svelte-1nxhbxv\"></span></span>"), _6 = /* @__PURE__ */ G("<section class=\"turn svelte-1nxhbxv\" aria-label=\"Turn\"><div class=\"heading svelte-1nxhbxv\"><h4 class=\"svelte-1nxhbxv\">Turn</h4> <!></div> <!> <!> <dl class=\"svelte-1nxhbxv\"><div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Elapsed<!></dt> <dd> </dd></div> <div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\"> </dt> <dd class=\"svelte-1nxhbxv\"> </dd></div> <div class=\"svelte-1nxhbxv\"><dt class=\"svelte-1nxhbxv\">Tool calls</dt> <dd class=\"svelte-1nxhbxv\"> </dd></div></dl> <!> <!> <p class=\"position svelte-1nxhbxv\"><span class=\"position-label svelte-1nxhbxv\"> </span> <!></p></section>"), v6 = {
	hash: "svelte-1nxhbxv",
	code: ".whole-turn.svelte-1nxhbxv {margin-block-start:0.5rem;}.whole-turn.svelte-1nxhbxv > summary:where(.svelte-1nxhbxv) {cursor:pointer;font-size:0.8rem;}.whole-turn.svelte-1nxhbxv dd:where(.svelte-1nxhbxv) {overflow-wrap:anywhere;}.turn.svelte-1nxhbxv {border-block-start:1px solid var(--separator);margin-block-start:0.75rem;padding-block-start:0.75rem;}.heading.svelte-1nxhbxv {display:flex;align-items:center;justify-content:space-between;gap:0.4rem;}.status-group.svelte-1nxhbxv {display:inline-flex;align-items:center;gap:0.25rem;}h4.svelte-1nxhbxv,\n  p.svelte-1nxhbxv {margin:0;}.status.svelte-1nxhbxv,\n  .note.svelte-1nxhbxv,\n  dt.svelte-1nxhbxv {font-size:0.75rem;color:var(--muted);}.prompt.svelte-1nxhbxv {margin-block-start:0.4rem;overflow-wrap:anywhere;}.typed.svelte-1nxhbxv {display:block;white-space:pre-wrap;}.typed.collapsed.svelte-1nxhbxv {display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;line-clamp:3;overflow:hidden;}.toggle-prompt.svelte-1nxhbxv {display:block;}button.prompt.svelte-1nxhbxv {border:0;padding:0;background:none;color:inherit;font:inherit;text-align:start;cursor:pointer;}button.prompt.svelte-1nxhbxv:hover,\n  button.prompt.svelte-1nxhbxv:focus-visible {background-color:var(--surface-raised);text-decoration:underline;}button.prompt.svelte-1nxhbxv:focus-visible {outline:2px solid var(--accent);outline-offset:3px;}.preview.svelte-1nxhbxv {display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;white-space:pre-line;color:var(--muted);margin-block-start:0.4rem;}dl.svelte-1nxhbxv {display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:0.4rem;margin:0.5rem 0;}dl.svelte-1nxhbxv > div:where(.svelte-1nxhbxv) {display:flex;flex-direction:column;justify-content:space-between;}dt.svelte-1nxhbxv {display:flex;align-items:center;}dd.svelte-1nxhbxv {margin:0.15rem 0 0;font-variant-numeric:tabular-nums;font-weight:600;}.duration.svelte-1nxhbxv {white-space:nowrap;}.position.svelte-1nxhbxv {display:flex;align-items:center;gap:0.75rem;margin-block-start:0.5rem;font-size:0.75rem;color:var(--muted);}.position-label.svelte-1nxhbxv {flex:0 1 auto;}.track.svelte-1nxhbxv {flex:1 1 2rem;min-width:2rem;position:relative;height:2px;margin-inline:4px;background:var(--control-border);}.marker.svelte-1nxhbxv {position:absolute;top:50%;width:8px;height:8px;border-radius:50%;background:var(--accent);transform:translate(-50%, -50%);}"
};
function y6(e, t) {
	let n = bl();
	dt(t, !0), Eu(e, v6);
	let r = () => gf(o, "$threadLabels", i), [i, a] = _f(), { labels: o } = Sf(), s = Z(t, "onSelectItem", 3, () => {}), c = /* @__PURE__ */ I(void 0), l = /* @__PURE__ */ F(() => U(c) === t.turn), u = /* @__PURE__ */ I(void 0), d = /* @__PURE__ */ I(0), f = /* @__PURE__ */ I(0), p = /* @__PURE__ */ I(!1);
	la(() => {
		let [e, t, n] = [
			U(u),
			U(f),
			U(d)
		], r = requestAnimationFrame(() => {
			L(p, !!e && t > 0 && e.scrollHeight > n, !0);
		});
		return () => cancelAnimationFrame(r);
	});
	let m = /* @__PURE__ */ F(() => {
		if (t.turn.promptIsTyped || !t.turn.promptItemId) return "";
		let e = (t.indexed.itemById.get(t.turn.promptItemId)?.preview?.text ?? "").split(/\r?\n/).filter((e) => e.trim()), n = (t.turn.prompt ?? "").replace(/…$/, "").trim();
		for (; e.length && n;) {
			let t = e[0].trim();
			if (!n.startsWith(t) && !t.startsWith(n)) break;
			e.shift(), n = n.slice(t.length).trim();
		}
		return e.join("\n");
	}), h = /* @__PURE__ */ F(() => t.turn.status === "unfinished"), g = /* @__PURE__ */ F(() => t.turn.lastCall - t.turn.firstCall + 1), _ = /* @__PURE__ */ F(() => {
		let e = 0, n = 0, r = !0;
		for (let i = t.turn.firstCall; i <= t.turn.lastCall; i++) {
			let a = t.indexed.callByIndex.get(i);
			(!a || E4(a.costAssessment)) && (r = !1);
			for (let t of a?.toolCallsAfter ?? []) e++, t.failed && n++;
		}
		return {
			tools: e,
			failedTools: n,
			showSplit: r
		};
	}), v = /* @__PURE__ */ F(() => U(_).tools), y = /* @__PURE__ */ F(() => U(_).failedTools), b = /* @__PURE__ */ F(() => U(_).showSplit), x = /* @__PURE__ */ F(() => t.turn.summary), S = /* @__PURE__ */ F(() => U(x) ? i3(U(x).costSummary) : null), C = /* @__PURE__ */ F(() => U(x) ? a3(U(x).costSummary) : null), w = /* @__PURE__ */ F(() => U(x) ? U(x).reportedUsageCoverage.recordedCalls === 0 ? "No call in this turn has recorded usage." : s3(U(x).reportedUsageCoverage) : null), T = (e) => e === null ? "Unknown" : e.toLocaleString("en-AU"), ee = /* @__PURE__ */ F(() => t.callIndex - t.turn.firstCall + 1), E = /* @__PURE__ */ F(() => U(g) > 1 ? (U(ee) - 1) / (U(g) - 1) * 100 : 0), D = /* @__PURE__ */ F(() => t.turn.durationEstimated === !0), O = /* @__PURE__ */ F(() => U(h) ? "From the user message to the latest recorded entry in this turn, including tool work." : U(D) ? "Estimated from the user message and final assistant response timestamps, including tool work." : t.turn.durationEstimated === void 0 ? "Whole-turn elapsed time, including tool work." : t.indexed.analysis.session.source === "vscode-copilot" ? "From the saved request and completion timestamps, including tool work." : "Whole-turn time reported by the agent, including tool work."), te = {
		completed: "Completed",
		failed: "Failed",
		interrupted: "Interrupted",
		unfinished: "In progress or no end recorded"
	};
	var k = _6(), A = R(k), ne = V(R(A), 2), re = (e) => {
		var r = i6(), i = R(r), a = B(i, !0), o = V(i, 2), s = (e) => {
			{
				let t = /* @__PURE__ */ F(() => `${n}-status`);
				tm(e, {
					get id() {
						return U(t);
					},
					label: "About this turn's status",
					children: (e, t) => {
						ve(), K(e, vl("The turn may still be running. If it has stopped, the agent did not record when it\n            ended."));
					},
					$$slots: { default: !0 }
				});
			}
		};
		J(o, (e) => {
			U(h) && e(s);
		}), N(r), H(() => q(a, te[t.turn.status])), K(e, r);
	}, ie = /* @__PURE__ */ F(() => t.turn.status && Object.prototype.hasOwnProperty.call(te, t.turn.status));
	J(ne, (e) => {
		U(ie) && e(re);
	}), N(A);
	var ae = V(A, 2), oe = (e) => {
		var i = s6(), a = z(i), o = R(a), m = (e) => {
			var i = a6();
			let a;
			var o = B(i, !0);
			cf(i, (e) => L(u, e), () => U(u)), H((e) => {
				a = nd(i, 1, "typed svelte-1nxhbxv", null, a, { collapsed: !U(l) }), X(i, "id", `${n}-typed-prompt`), q(o, e);
			}, [() => wf(t.turn.prompt, r())]), of(i, "clientHeight", (e) => L(d, e)), of(i, "clientWidth", (e) => L(f, e)), K(e, i);
		}, h = (e) => {
			var n = vl();
			H((e) => q(n, e), [() => wf(t.turn.prompt ?? "Show starting message", r())]), K(e, n);
		};
		J(o, (e) => {
			t.turn.promptIsTyped && t.turn.prompt ? e(m) : e(h, -1);
		}), N(a);
		var g = V(a, 2), _ = (e) => {
			var r = o6(), i = B(r, !0);
			H(() => {
				X(r, "aria-expanded", U(l)), X(r, "aria-controls", `${n}-typed-prompt`), q(i, U(l) ? "Show less" : "Show more");
			}), W("click", r, () => L(c, U(l) ? void 0 : t.turn)), K(e, r);
		};
		J(g, (e) => {
			t.turn.promptIsTyped && (U(l) || U(p)) && e(_);
		});
		var v = V(g, 2);
		H(() => {
			X(a, "aria-label", t.turn.promptIsTyped ? "Show starting message" : void 0), X(a, "aria-describedby", `${n}-prompt-action`), X(v, "id", `${n}-prompt-action`);
		}), W("click", a, () => s()(t.turn.promptItemId)), K(e, i);
	}, se = (e) => {
		var n = c6(), i = B(n, !0);
		H((e) => q(i, e), [() => wf(t.turn.prompt, r())]), K(e, n);
	};
	J(ae, (e) => {
		t.turn.promptItemId ? e(oe) : t.turn.prompt && e(se, 1);
	});
	var ce = V(ae, 2), le = (e) => {
		var t = l6();
		r6(R(t), { get text() {
			return U(m);
		} }), N(t), K(e, t);
	};
	J(ce, (e) => {
		U(m) && e(le);
	});
	var ue = V(ce, 2), de = R(ue), fe = R(de), j = V(R(fe)), pe = (e) => {
		{
			let t = /* @__PURE__ */ F(() => `${n}-elapsed`);
			tm(e, {
				get id() {
					return U(t);
				},
				label: "What turn elapsed time measures",
				children: (e, t) => {
					ve();
					var n = vl();
					H(() => q(n, U(O))), K(e, n);
				},
				$$slots: { default: !0 }
			});
		}
	};
	J(j, (e) => {
		t.turn.durationMs !== null && e(pe);
	}), N(fe);
	var me = V(fe, 2);
	let he;
	var M = B(me);
	N(de);
	var ge = V(de, 2), _e = R(ge), ye = B(_e, !0), be = B(V(_e, 2), !0);
	N(ge);
	var xe = V(ge, 2), Se = B(V(R(xe), 2), !0);
	N(xe), N(ue);
	var Ce = V(ue, 2), we = (e) => {
		K(e, u6());
	};
	J(Ce, (e) => {
		t.turn.combinedCalls && e(we);
	});
	var Te = V(Ce, 2), Ee = (e) => {
		var t = h6(), n = R(t), r = B(n, !0), i = V(n, 2), a = R(i), o = B(V(R(a), 2), !0);
		N(a);
		var s = V(a, 2), c = B(V(R(s), 2), !0);
		N(s);
		var l = V(s, 2), u = B(V(R(l), 2), !0);
		N(l);
		var d = V(l, 2), f = (e) => {
			var t = d6(), n = B(V(R(t), 2), !0);
			N(t), H(() => q(n, U(y))), K(e, t);
		};
		J(d, (e) => {
			U(y) > 0 && e(f);
		}), N(i);
		var p = V(i, 2), m = (e) => {
			K(e, f6());
		};
		J(p, (e) => {
			U(S) || e(m);
		});
		var g = V(p, 2), _ = (e) => {
			var t = p6(), n = B(t, !0);
			H(() => q(n, U(C))), K(e, t);
		};
		J(g, (e) => {
			U(C) && e(_);
		});
		var v = V(g, 2), ee = (e) => {
			var t = p6(), n = B(t, !0);
			H(() => q(n, U(S).split)), K(e, t);
		};
		J(v, (e) => {
			U(b) && U(S)?.split && e(ee);
		});
		var E = V(v, 2), D = (e) => {
			var t = p6(), n = B(t, !0);
			H(() => q(n, U(x).firstCallInputTokens === null && U(x).lastCallInputTokens === null ? "Input was not recorded for the first or last call." : U(x).firstCallInputTokens === null ? "Input shown for the last call; first call input was not recorded." : "Input shown for the first call; last call input was not recorded.")), K(e, t);
		};
		J(E, (e) => {
			(U(x).firstCallInputTokens === null || U(x).lastCallInputTokens === null) && e(D);
		});
		var O = V(E, 2), te = (e) => {
			var t = p6(), n = B(t, !0);
			H(() => q(n, U(w))), K(e, t);
		};
		J(O, (e) => {
			U(w) && e(te);
		});
		var k = V(O, 2), A = (e) => {
			K(e, m6());
		};
		J(k, (e) => {
			U(x).reportedCompletionTokens === null && e(A);
		}), N(t), H((e, t) => {
			q(r, U(h) ? "So far" : "Whole turn"), q(o, U(S)?.value ?? "Unknown"), q(c, e), q(u, t);
		}, [() => U(x).firstCallInputTokens === null && U(x).lastCallInputTokens === null ? "Unknown" : U(x).firstCallInputTokens === null ? T(U(x).lastCallInputTokens) : U(x).lastCallInputTokens === null ? T(U(x).firstCallInputTokens) : `${T(U(x).firstCallInputTokens)} → ${T(U(x).lastCallInputTokens)}`, () => T(U(x).reportedCompletionTokens)]), K(e, t);
	};
	J(Te, (e) => {
		U(x) && e(Ee);
	});
	var et = V(Te, 2), tt = R(et), nt = B(tt), rt = V(tt, 2), it = (e) => {
		var t = g6(), n = R(t);
		let r;
		N(t), H(() => r = id(n, "", r, { left: `${U(E)}%` })), K(e, t);
	};
	J(rt, (e) => {
		U(g) > 1 && e(it);
	}), N(et), N(k), H((e) => {
		he = nd(me, 1, "svelte-1nxhbxv", null, he, { duration: t.turn.durationMs !== null }), q(M, `${t.turn.durationMs === null ? "" : U(h) ? "≥ " : U(D) ? "About " : ""}${e ?? ""}`), q(ye, t.turn.combinedCalls ? "Call entries" : "Model calls"), q(be, U(g)), q(Se, U(v)), q(nt, `${t.turn.combinedCalls ? "Entry" : "Call"}
      ${U(ee) ?? ""} of ${U(g) ?? ""}${U(h) ? " so far" : ""} in this turn`);
	}, [() => e6(t.turn.durationMs)]), K(e, k), ft(), a();
}
sl(["click"]);
// src/lib/components/CallDetails.svelte
var b6 = 0;
function x6(e, t, n) {
	let r = t(e);
	return e !== null && n ? `≈ ${r}` : r;
}
var S6 = /* @__PURE__ */ G("<span class=\"retry-note svelte-1d84xhe\">VS Code Copilot Chat recorded this call as a retry after an error.</span>"), C6 = /* @__PURE__ */ G("<button type=\"button\" class=\"svelte-1d84xhe\"> </button>"), w6 = /* @__PURE__ */ G("<small class=\"svelte-1d84xhe\">The total of several requests: this response ran web searches, so it is not compared\n              with the context.</small>"), T6 = /* @__PURE__ */ G("<small class=\"svelte-1d84xhe\">Pi repeated the previous request to keep the prompt cache from expiring.</small>"), E6 = /* @__PURE__ */ G("<small class=\"svelte-1d84xhe\">The compaction's own call, which wrote the summary that replaced the context.</small>"), eb = /* @__PURE__ */ G("<small class=\"svelte-1d84xhe\">The total of the compaction's requests, which wrote the summary that replaced the\n              context.</small>"), tb = /* @__PURE__ */ G("<div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div>"), nb = /* @__PURE__ */ G("<p class=\"svelte-1d84xhe\"> </p>"), rb = /* @__PURE__ */ G("<div class=\"cost-explanation svelte-1d84xhe\"><p class=\"svelte-1d84xhe\"> </p> <!> <!> <!></div>"), ib = /* @__PURE__ */ G("<small class=\"svelte-1d84xhe\"> </small>"), ab = /* @__PURE__ */ G("<div><dt class=\"svelte-1d84xhe\">Provider usage</dt> <dd class=\"svelte-1d84xhe\"> <!></dd></div>"), ob = /* @__PURE__ */ G("<div><dt class=\"svelte-1d84xhe\">Response time (approx.)</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Effective output rate</dt> <dd class=\"svelte-1d84xhe\"> </dd></div>", 1), sb = /* @__PURE__ */ G(" <!>", 1), cb = /* @__PURE__ */ G("<div><dt class=\"svelte-1d84xhe\">Timing</dt> <dd class=\"svelte-1d84xhe\"> <!></dd></div>"), lb = /* @__PURE__ */ G("<span class=\"timing-explanation svelte-1d84xhe\"> </span>"), ub = /* @__PURE__ */ G("<strong> </strong> <span class=\"sr-only\"> </span> <span class=\"share-value svelte-1d84xhe\" aria-hidden=\"true\"><span class=\"secondary svelte-1d84xhe\"> </span> </span> <span class=\"comparison svelte-1d84xhe\">Compared with <button type=\"button\" class=\"svelte-1d84xhe\"> </button></span>", 1), db = /* @__PURE__ */ G(" <span class=\"secondary svelte-1d84xhe\" aria-hidden=\"true\"> </span> <span class=\"sr-only\"> </span>", 1), fb = /* @__PURE__ */ G("<span class=\"secondary svelte-1d84xhe\">Cache-read share</span> <span class=\"share-value svelte-1d84xhe\"><!></span>", 1), pb = /* @__PURE__ */ G("<li class=\"svelte-1d84xhe\"><button type=\"button\" class=\"svelte-1d84xhe\"><!><!></button></li>"), mb = /* @__PURE__ */ G("<div class=\"change-list svelte-1d84xhe\"><h4 class=\"svelte-1d84xhe\"> </h4> <p class=\"change-baseline svelte-1d84xhe\">Share of estimated added tokens</p> <ul role=\"list\" class=\"svelte-1d84xhe\"></ul></div>"), hb = /* @__PURE__ */ G("<div class=\"change-list svelte-1d84xhe\"><h4 class=\"svelte-1d84xhe\"> </h4> <p class=\"change-baseline svelte-1d84xhe\"><!></p> <ul role=\"list\" class=\"svelte-1d84xhe\"></ul></div>"), gb = /* @__PURE__ */ G("<details class=\"svelte-1d84xhe\"><summary class=\"svelte-1d84xhe\"> </summary> <div><!> <!></div></details>"), _b = /* @__PURE__ */ G("<p> </p>"), vb = /* @__PURE__ */ G("<span> </span>"), yb = /* @__PURE__ */ G("<div class=\"tool-summary svelte-1d84xhe\"><b>Tools invoked after this response</b> <div class=\"tool-list svelte-1d84xhe\"></div></div>"), bb = /* @__PURE__ */ G("<p class=\"economics-note svelte-1d84xhe\">Failed or aborted attempt: recorded zeros are placeholders, not measured usage. Actual\n          token consumption and cost are unavailable; partial output does not establish usage.</p> <h4 class=\"svelte-1d84xhe\">Raw recorded placeholders</h4> <dl class=\"detail-rows svelte-1d84xhe\" aria-label=\"Raw recorded placeholders\"><!> <!></dl>", 1), xb = /* @__PURE__ */ G("<p class=\"economics-note svelte-1d84xhe\">These dollar figures do not measure GitHub Copilot subscription charges or premium\n          requests.</p>"), Sb = /* @__PURE__ */ G("<div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div>", 1), Cb = /* @__PURE__ */ G("<div><dt class=\"svelte-1d84xhe\">Reported total tokens</dt> <dd class=\"svelte-1d84xhe\"> </dd></div>"), wb = /* @__PURE__ */ G("<div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div>", 1), Tb = /* @__PURE__ */ G("<div class=\"ratio-discontinuity svelte-1d84xhe\" role=\"note\"><b> </b> <p class=\"svelte-1d84xhe\"> <!></p> <button type=\"button\" class=\"svelte-1d84xhe\"> </button></div>"), Eb = /* @__PURE__ */ G("<b> </b><!>", 1), e8 = /* @__PURE__ */ G("<b>Unrecognised cache or cost note</b>. See the code in Technical identifiers.", 1), t8 = /* @__PURE__ */ G("<li><!></li>"), n8 = /* @__PURE__ */ G("<h4 class=\"svelte-1d84xhe\">Cache and cost notes</h4> <ul class=\"economics-explanations svelte-1d84xhe\"></ul>", 1), r8 = /* @__PURE__ */ G("<div><dt class=\"svelte-1d84xhe\">Known framing</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Calculated request</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Residual</dt> <dd class=\"svelte-1d84xhe\"> </dd></div>", 1), i8 = /* @__PURE__ */ G("<div><dt class=\"svelte-1d84xhe\">Reported input minus calculated context</dt> <dd class=\"svelte-1d84xhe\"> <!></dd></div>"), a8 = /* @__PURE__ */ G("<b>Unrecognised diagnostic</b>. See the code in Technical identifiers.", 1), o8 = /* @__PURE__ */ G("<h4 class=\"svelte-1d84xhe\">Diagnostic explanations</h4> <ul class=\"diagnostics svelte-1d84xhe\"></ul>", 1), s8 = /* @__PURE__ */ G("<div><dt class=\"svelte-1d84xhe\">Cache write 1h (source detail)</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Output accounting</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Completion total (including reasoning)</dt> <dd class=\"svelte-1d84xhe\"> </dd></div>", 1), c8 = /* @__PURE__ */ G("<div><dt class=\"svelte-1d84xhe\">Reconciliation status</dt> <dd class=\"svelte-1d84xhe\"> </dd></div>"), l8 = /* @__PURE__ */ G("<small class=\"metric-note svelte-1d84xhe\"> </small>"), u8 = /* @__PURE__ */ G("<div><dt class=\"svelte-1d84xhe\">Tokenization profile ID</dt> <dd class=\"svelte-1d84xhe\"><code class=\"svelte-1d84xhe\"> </code> <!></dd></div>"), d8 = /* @__PURE__ */ G("<div><dt class=\"svelte-1d84xhe\">Economics policy ID</dt> <dd class=\"svelte-1d84xhe\"><code class=\"svelte-1d84xhe\"> </code> <!></dd></div>"), f8 = /* @__PURE__ */ G("<div><dt class=\"svelte-1d84xhe\">Compaction before this call</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Compaction ID</dt> <dd class=\"svelte-1d84xhe\"><code class=\"svelte-1d84xhe\"> </code></dd></div>", 1), p8 = /* @__PURE__ */ G("<span class=\"error-mark svelte-1d84xhe\">failed</span>"), m8 = /* @__PURE__ */ G("<li class=\"svelte-1d84xhe\"> <code class=\"svelte-1d84xhe\"> </code> <!> <!></li>"), h8 = /* @__PURE__ */ G("<h4 class=\"svelte-1d84xhe\">Tool-call IDs</h4> <ul class=\"tool-identifiers svelte-1d84xhe\"></ul>", 1), g8 = /* @__PURE__ */ G("<li><code class=\"svelte-1d84xhe\"> </code></li>"), _8 = /* @__PURE__ */ G("<h4 class=\"svelte-1d84xhe\">Raw diagnostic codes</h4> <ul class=\"svelte-1d84xhe\"></ul>", 1), v8 = /* @__PURE__ */ G("<h4 class=\"svelte-1d84xhe\">Raw economics codes</h4> <ul class=\"svelte-1d84xhe\"></ul>", 1), y8 = /* @__PURE__ */ G("<section class=\"call-details svelte-1d84xhe\"><header class=\"svelte-1d84xhe\"><div class=\"svelte-1d84xhe\"><h3 id=\"pinned-call-summary\" tabindex=\"-1\" class=\"svelte-1d84xhe\"> </h3> <span class=\"svelte-1d84xhe\"> </span> <!></div> <!></header> <dl class=\"essential-metrics svelte-1d84xhe\"><div><dt class=\"svelte-1d84xhe\">Input</dt> <dd class=\"svelte-1d84xhe\"> <!></dd></div> <!> <div><dt class=\"svelte-1d84xhe\">Cost</dt> <dd class=\"svelte-1d84xhe\"> <!><small class=\"svelte-1d84xhe\"> </small></dd></div> <!> <!></dl> <!> <div><!></div> <!> <!> <!> <!> <details class=\"usage-breakdown svelte-1d84xhe\"><summary class=\"svelte-1d84xhe\">Usage, cache and cost</summary> <!> <!> <dl class=\"detail-rows svelte-1d84xhe\"><div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Cache-read share</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Cache-write share</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\"> </dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <!> <!> <!> <!></dl> <!> <!></details> <details class=\"token-diagnostics svelte-1d84xhe\"><summary class=\"svelte-1d84xhe\">Token estimates</summary> <dl class=\"detail-rows svelte-1d84xhe\"><div><dt class=\"svelte-1d84xhe\">Visible context</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <!> <div><dt class=\"svelte-1d84xhe\">Added tokens</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Retained tokens</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Dropped tokens</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Oldest / median live age</dt> <dd class=\"svelte-1d84xhe\"> </dd></div></dl> <!></details> <details class=\"call-diagnostics svelte-1d84xhe\"><summary class=\"svelte-1d84xhe\">Diagnostics</summary> <dl class=\"detail-rows svelte-1d84xhe\"><!> <div><dt class=\"svelte-1d84xhe\">Cumulative prompt</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Cumulative completion (including reasoning)</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Cumulative reasoning</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Cumulative usage completeness</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Estimate coverage</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <!> <div><dt class=\"svelte-1d84xhe\">Model / tokenizer</dt> <dd class=\"svelte-1d84xhe\"><!></dd></div> <div><dt class=\"svelte-1d84xhe\">Token-weighted mean age</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <div><dt class=\"svelte-1d84xhe\">Items aged ≥5 / ≥10 / ≥20 calls</dt> <dd class=\"svelte-1d84xhe\"> </dd></div></dl></details> <details class=\"technical-identifiers svelte-1d84xhe\"><summary class=\"svelte-1d84xhe\">Technical identifiers</summary> <dl class=\"identifier-list svelte-1d84xhe\"><div><dt class=\"svelte-1d84xhe\">Source record ID</dt> <dd class=\"svelte-1d84xhe\"><code class=\"svelte-1d84xhe\"> </code> <!></dd></div> <!> <!></dl> <dl class=\"technical-values svelte-1d84xhe\"><div><dt class=\"svelte-1d84xhe\">Stop reason</dt> <dd class=\"svelte-1d84xhe\"> </dd></div> <!></dl> <!> <!> <!></details></section>"), b8 = {
	hash: "svelte-1d84xhe",
	code: ".call-details.svelte-1d84xhe {color:var(--text);min-width:0;max-width:100%;--detail-column-gap: 14px;--detail-column-width: min(100%, max(10rem, (100% - var(--detail-column-gap)) / 2));}header.svelte-1d84xhe {position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;gap:16px;align-items:start;margin:-2px 0 8px;padding:4px 0 7px;background:var(--surface);}header.svelte-1d84xhe div:where(.svelte-1d84xhe) {display:flex;flex-direction:column;gap:2px;}header.svelte-1d84xhe h3:where(.svelte-1d84xhe) {margin:0;overflow-wrap:anywhere;color:var(--text);font-size:var(--text-lg);}header.svelte-1d84xhe h3:where(.svelte-1d84xhe):focus {outline:2px solid var(--accent);outline-offset:2px;}header.svelte-1d84xhe span:where(.svelte-1d84xhe) {color:var(--secondary);font-size:var(--text-sm);overflow-wrap:anywhere;}header.svelte-1d84xhe .retry-note:where(.svelte-1d84xhe) {display:block;margin-top:2px;}.essential-metrics.svelte-1d84xhe,\n  .detail-rows.svelte-1d84xhe,\n  .technical-values.svelte-1d84xhe {display:grid;grid-template-columns:repeat(auto-fit, minmax(var(--detail-column-width), 1fr));gap:7px var(--detail-column-gap);margin:0;}.cache-share.svelte-1d84xhe,\n  .share-value.svelte-1d84xhe {display:flex;align-items:baseline;flex-wrap:wrap;gap:3px 8px;overflow-wrap:anywhere;}.cache-share.svelte-1d84xhe {margin-top:9px;padding-top:7px;border-top:1px solid var(--separator);color:var(--text-strong);}.share-value.svelte-1d84xhe {margin-left:auto;justify-content:flex-end;font-variant-numeric:tabular-nums;}.secondary.svelte-1d84xhe,\n  .comparison.svelte-1d84xhe {font-size:var(--text-sm);color:var(--secondary);}.cache-share.drop.svelte-1d84xhe {padding:7px 9px;border:0;border-left:3px solid var(--event-warning);border-radius:4px;background:color-mix(in srgb, var(--event-warning) 10%, transparent);}.comparison.svelte-1d84xhe {flex-basis:100%;}.comparison.svelte-1d84xhe button:where(.svelte-1d84xhe) {background:none;border:none;padding:0;color:var(--text-strong);font:inherit;text-decoration:underline;cursor:pointer;}.cost-explanation.svelte-1d84xhe p:where(.svelte-1d84xhe) {margin:0;overflow-wrap:anywhere;}.cost-explanation.svelte-1d84xhe p:where(.svelte-1d84xhe) + p:where(.svelte-1d84xhe) {margin-top:6px;}.timing-explanation.svelte-1d84xhe {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;}dt.svelte-1d84xhe {color:var(--secondary);font-size:var(--text-sm);}dd.svelte-1d84xhe {margin:1px 0 0;color:var(--text-strong);overflow-wrap:anywhere;}dd.svelte-1d84xhe small:where(.svelte-1d84xhe) {display:block;color:var(--secondary);font-size:var(--text-sm);}.change-lists.svelte-1d84xhe {display:grid;grid-template-columns:repeat(auto-fit, minmax(var(--detail-column-width), 1fr));gap:8px var(--detail-column-gap);margin-top:10px;}.change-lists.single.svelte-1d84xhe {grid-template-columns:minmax(0, 1fr);}details.svelte-1d84xhe {margin-top:10px;min-width:0;}.change-list.svelte-1d84xhe {min-width:0;}.change-lists.svelte-1d84xhe h4:where(.svelte-1d84xhe) {margin-top:0;}.change-lists.svelte-1d84xhe ul:where(.svelte-1d84xhe) {list-style:none;padding-left:0;}.change-lists.svelte-1d84xhe button:where(.svelte-1d84xhe) {width:100%;text-align:left;}.change-baseline.svelte-1d84xhe {margin:0 0 6px;color:var(--secondary);font-size:var(--text-xs);}summary.svelte-1d84xhe {color:var(--text);cursor:pointer;}.tool-summary.svelte-1d84xhe {margin-top:10px;}.tool-list.svelte-1d84xhe {display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:4px;}.tool-chip.svelte-1d84xhe {display:inline;color:var(--secondary);font-size:var(--text-sm);cursor:default;}.tool-chip.failed.svelte-1d84xhe {color:var(--error);}.detail-rows.svelte-1d84xhe,\n  .technical-values.svelte-1d84xhe {margin-top:8px;}.economics-note.svelte-1d84xhe,\n  .economics-explanations.svelte-1d84xhe {color:var(--secondary);font-size:var(--text-sm);line-height:1.4;}.economics-note.svelte-1d84xhe {margin:6px 0;}.ratio-discontinuity.svelte-1d84xhe {margin-top:9px;padding:8px 10px;border-left:3px solid var(--event-warning);border-radius:4px;background:var(--surface-raised);color:var(--text);font-size:var(--text-sm);}.ratio-discontinuity.svelte-1d84xhe p:where(.svelte-1d84xhe) {margin:4px 0 7px;color:var(--text);}h4.svelte-1d84xhe {margin:11px 0 4px;color:var(--text);font-size:var(--text-sm);}ul.svelte-1d84xhe {margin:4px 0 0;padding-left:18px;overflow-wrap:anywhere;}.diagnostics.svelte-1d84xhe {font-size:var(--text-sm);}.identifier-list.svelte-1d84xhe {display:grid;gap:7px;margin:8px 0 0;}.identifier-list.svelte-1d84xhe dd:where(.svelte-1d84xhe) {display:grid;justify-items:start;gap:4px;}.tool-identifiers.svelte-1d84xhe li:where(.svelte-1d84xhe) {margin-top:5px;}code.svelte-1d84xhe {color:var(--secondary);overflow-wrap:anywhere;user-select:all;}button.svelte-1d84xhe:not(.copy-control:where(.svelte-1d84xhe) button:where(.svelte-1d84xhe)) {max-width:100%;overflow-wrap:anywhere;}.error-mark.svelte-1d84xhe {color:var(--error);margin-left:6px;}"
};
function x8(e, t) {
	dt(t, !0), Eu(e, b8);
	let n = () => gf(a, "$threadLabels", r), [r, i] = _f(), { labels: a } = Sf(), o = (...e) => wf(rg(...e), n()), s = `call-contribution-${b6++}`, c = Z(t, "sections", 19, tp), l = Z(t, "pinned", 3, !1), u = Z(t, "onSelectItem", 3, () => {}), d = Z(t, "onPinCall", 3, () => {}), f = /* @__PURE__ */ F(() => t.call?.tokenAnalysis.metricsIncludePartialEstimates ?? !1), p = /* @__PURE__ */ F(() => t.call ? s2(t.indexed, t.call) : null), h = /* @__PURE__ */ F(() => t.call?.compactionBefore ? t.indexed.compactionById.get(t.call.compactionBefore) ?? null : null), g = /* @__PURE__ */ F(() => w3(t.call?.toolCallsAfter ?? [])), _ = /* @__PURE__ */ F(() => {
		var e, n;
		return t.call ? (e = t.call.usage, n = [{
			label: "Recorded output",
			value: e.placeholder ? "Unavailable" : e.recordedOutput === null ? "Not recorded" : Q(e.recordedOutput)
		}], (e.reasoning !== null || e.placeholder?.reasoning != null) && n.push({
			label: "Recorded reasoning",
			value: e.placeholder ? "Unavailable" : Q(e.reasoning)
		}), n) : [];
	}), v = /* @__PURE__ */ F(() => t.call?.tokenAnalysis.explanationCodes ?? []), y = /* @__PURE__ */ F(() => C2(t.indexed.analysis)), b = /* @__PURE__ */ F(() => U(v).filter((e) => !U(y).has(e))), x = /* @__PURE__ */ F(() => t.indexed.analysis.turns?.find((e) => t.call && e.firstCall <= t.call.index && t.call.index <= e.lastCall)), S = /* @__PURE__ */ F(() => t.indexed.analysis.session.callTimingBasis), C = /* @__PURE__ */ F(() => U(S) === "vscode-copilot-trace-spans" && t.call?.timing.startedAtMs == null), w = /* @__PURE__ */ F(() => t.call?.timing.durationMs != null || U(S) === "pi-message-timestamps" || U(S) === "copilot-usage-duration"), T = /* @__PURE__ */ F(() => t.call?.economics.explanationCodes ?? []), ee = /* @__PURE__ */ F(() => t.call !== null && t.call !== void 0 && t.call.stopReason !== "compaction-aggregate" && (t.call.stopReason === "compaction-call" || t.indexed.analysis.compactions.some((e) => e.details.summaryCall === t.call.index))), E = /* @__PURE__ */ F(() => t.indexed.analysis.session.source), D = /* @__PURE__ */ F(() => t.indexed.analysis.session.recordsCostComponents !== !1), O = /* @__PURE__ */ F(() => U(D) || U(E) === "opencode"), te = /* @__PURE__ */ F(() => d4(t.indexed.analysis.economics.costBasis, U(E))), k = /* @__PURE__ */ F(() => t.call?.costAssessment ?? null), A = /* @__PURE__ */ F(() => U(k) ? w4(U(k)) : null), ne = /* @__PURE__ */ F(() => E3(t.call?.timing.basis ?? null, U(C))), re = /* @__PURE__ */ F(() => U(k) ? T4(U(k), t.indexed.analysis.session.source) : null), ie = /* @__PURE__ */ F(() => t.call?.tokenizationProfileId ? t.indexed.analysis.tokenAnalysis.profiles.find((e) => e.id === t.call?.tokenizationProfileId) ?? null : null), ae = /* @__PURE__ */ F(() => b3(t.indexed, t.call)), oe = /* @__PURE__ */ F(() => U(ae).added), se = /* @__PURE__ */ F(() => U(ae).dropped), ce = /* @__PURE__ */ F(() => U(se).baseline), le = /* @__PURE__ */ F(() => S3(U(oe), "added")), ue = /* @__PURE__ */ F(() => S3(U(se), "dropped"));
	function de(e) {
		return o(t.indexed.itemById.get(e), e);
	}
	function fe(e) {
		return e === 0 ? "0%" : r4(e);
	}
	let j = /* @__PURE__ */ F(() => t4(t.call, t.indexed.analysis.session.source)), pe = /* @__PURE__ */ F(() => t.call && t.call.economics.cacheReadRatio !== null && !U(j) && t.call.usage.cacheRead === 0), me = /* @__PURE__ */ F(() => n4(t.call, t.indexed.analysis.session.source, t.indexed.callByIndex)), he = /* @__PURE__ */ F(() => U(me)?.direction === "drop" ? U(me) : null), M = /* @__PURE__ */ F(() => e4(t.call?.economics.policyId)?.inputCategory), ge = {
		fresh: "Fresh input",
		uncached: "Uncached input",
		nonRead: "Non-cache-read input (may include writes)"
	};
	function _e() {
		if (!t.call) return "Unknown";
		switch (t.call.economics.cacheWriteStatus) {
			case "reported": return Q(t.call.usage.cacheWrite);
			case "notReported": return "Not separately reported";
			case "notRetainedByPi": return f4(t.indexed.analysis.session.source) ? "Not retained by Pi" : "Not retained by the agent";
			default: return `Recorded value: ${Q(t.call.usage.cacheWrite)}`;
		}
	}
	let ye = {
		fresh: "Fresh-input share",
		uncached: "Uncached-input share",
		nonRead: "Fresh / uncached input share"
	};
	function be(e) {
		return e === null ? t.call ? t.call.economics.usageCompleteness === "unsupported" ? "Unsupported policy" : t.call.economics.usageCompleteness === "missing" ? "Provider usage missing" : t.call.economics.usageCompleteness === "partial" ? "Provider usage incomplete" : t.call.economics.promptTokens === 0 ? "No prompt tokens" : "Unavailable" : "Unknown" : nh(e);
	}
	function xe() {
		return t.call ? t.call.economics.cacheWriteStatus === "notReported" ? "Not separately reported" : t.call.economics.cacheWriteStatus === "notRetainedByPi" ? f4(t.indexed.analysis.session.source) ? "Not retained by Pi" : "Not retained by the agent" : t.call.economics.cacheWriteStatus === "unsupported" ? "Unsupported policy" : be(t.call.economics.cacheWriteRatio) : "Unknown";
	}
	var Se = yl(), Ce = z(Se), we = (e) => {
		var n = y8(), r = R(n), i = R(r), a = R(i), o = B(a), y = V(a, 2), S = B(y), k = V(y, 2), ae = (e) => {
			K(e, S6());
		};
		J(k, (e) => {
			t.call.retried && e(ae);
		}), N(i);
		var oe = V(i, 2), se = (e) => {
			var n = C6(), r = B(n, !0);
			H(() => q(r, t.backToCallOverviewLabel)), W("click", n, function(...e) {
				t.onBackToCallOverview?.apply(this, e);
			}), K(e, n);
		};
		J(oe, (e) => {
			t.onBackToCallOverview && e(se);
		}), N(r);
		var Se = V(r, 2), Ce = R(Se), we = V(R(Ce), 2), Te = R(we), Ee = V(Te), et = (e) => {
			K(e, w6());
		}, tt = (e) => {
			K(e, T6());
		}, nt = (e) => {
			K(e, E6());
		}, rt = (e) => {
			K(e, eb());
		};
		J(Ee, (e) => {
			t.call.stopReason === "web-search-aggregate" ? e(et) : t.call.stopReason === "cache-warm" ? e(tt, 1) : U(ee) ? e(nt, 2) : t.call.stopReason === "compaction-aggregate" && e(rt, 3);
		}), N(we), N(Ce);
		var it = V(Ce, 2);
		Y(it, 17, () => U(_), du, (e, t) => {
			var n = tb(), r = R(n), i = B(r, !0), a = B(V(r, 2), !0);
			N(n), H(() => {
				q(i, U(t).label), q(a, U(t).value);
			}), K(e, n);
		});
		var at = V(it, 2), ot = V(R(at), 2), st = R(ot, !0), ct = V(st);
		{
			let e = /* @__PURE__ */ F(() => `${s}-cost`);
			tm(ct, {
				get id() {
					return U(e);
				},
				label: "How this cost is worked out",
				children: (e, n) => {
					var r = rb(), i = R(r), a = B(i, !0), o = V(i, 2), s = (e) => {
						var t = nb(), n = B(t, !0);
						H(() => q(n, t3)), K(e, t);
					};
					J(o, (e) => {
						t.call.costAssessment.amountHigh !== null && e(s);
					});
					var c = V(o, 2), l = (e) => {
						var t = nb(), n = B(t);
						H(() => q(n, `Rate: ${U(A) ?? ""}.`)), K(e, t);
					};
					J(c, (e) => {
						U(A) && e(l);
					});
					var u = V(c, 2), d = (e) => {
						var t = nb(), n = B(t, !0);
						H(() => q(n, U(re))), K(e, t);
					};
					J(u, (e) => {
						U(re) && e(d);
					}), N(r), H((e) => q(a, e), [() => e3(t.call.costAssessment, t.indexed.analysis.session.source)]), K(e, r);
				},
				$$slots: { default: !0 }
			});
		}
		var P = B(V(ct), !0);
		N(ot), N(at);
		var lt = V(at, 2), ut = (e) => {
			var n = ab(), r = V(R(n), 2), i = R(r, !0), a = V(i), o = (e) => {
				var n = ib(), r = B(n);
				H(() => q(r, `Audited policy: ${t.call.economics.usageCompleteness ?? ""}`)), K(e, n);
			};
			J(a, (e) => {
				t.call.economics.usageCompleteness !== t.call.reportedUsageCompleteness && e(o);
			}), N(r), N(n), H(() => q(i, t.call.usage.placeholder ? "Unavailable" : t.call.reportedUsageCompleteness)), K(e, n);
		};
		J(lt, (e) => {
			(t.call.usage.placeholder || t.call.reportedUsageCompleteness !== "complete" || t.call.economics.usageCompleteness !== t.call.reportedUsageCompleteness) && e(ut);
		});
		var dt = V(lt, 2), ft = (e) => {
			var n = ob(), r = z(n), i = V(R(r), 2), a = B(i, !0);
			N(r);
			var o = V(r, 2), c = V(R(o), 2), l = B(c, !0);
			N(o), H((e, t) => {
				X(i, "title", U(ne)), X(i, "aria-describedby", `${s}-timing`), q(a, e), X(c, "title", U(ne)), X(c, "aria-describedby", `${s}-timing`), q(l, t);
			}, [() => e6(t.call.timing.durationMs), () => {
				var e = t.call.timing.effectiveOutputTokensPerSecond;
				return e === null ? "Unavailable" : e > 0 && e < .01 ? "<0.01 tok/s" : `${e.toLocaleString(void 0, { maximumFractionDigits: 2 })} tok/s`;
			}]), K(e, n);
		}, pt = (e) => {
			var t = cb(), n = V(R(t), 2), r = R(n, !0), i = V(r);
			{
				let e = /* @__PURE__ */ F(() => `${s}-timing`);
				tm(i, {
					get id() {
						return U(e);
					},
					label: "Why timing is not recorded",
					children: (e, t) => {
						ve();
						var n = sb(), r = z(n, !0), i = V(r), a = (e) => {
							K(e, vl("The chat session file may still record token totals and tool activity."));
						};
						J(i, (e) => {
							U(C) && e(a);
						}), H(() => q(r, U(ne))), K(e, n);
					},
					$$slots: { default: !0 }
				});
			}
			N(n), N(t), H(() => q(r, U(C) ? "Trace unavailable" : "Not recorded")), K(e, t);
		};
		J(dt, (e) => {
			U(w) ? e(ft) : e(pt, -1);
		}), N(Se);
		var mt = V(Se, 2), ht = (e) => {
			var t = lb(), n = B(t, !0);
			H(() => {
				X(t, "id", `${s}-timing`), q(n, U(ne));
			}), K(e, t);
		};
		J(mt, (e) => {
			U(w) && e(ht);
		});
		var gt = V(mt, 2);
		let _t;
		var vt = R(gt), bt = (e) => {
			var t = ub(), n = z(t), r = B(n, !0), i = V(n, 2), a = B(i), o = V(i, 2), s = R(o), c = B(s), l = V(s);
			N(o);
			var u = V(o, 2), f = V(R(u)), p = B(f);
			N(u), H((e, t, n, i) => {
				q(r, U(he).currentRatio === 0 ? "No cache reads" : "Cache-read share fell"), q(a, `From ${e ?? ""} to ${t ?? ""}`), q(c, `${n ?? ""} →`), q(l, ` ${i ?? ""}`), X(f, "aria-label", `Pin previous call ${U(he).previousCallIndex}`), q(p, `call ${U(he).previousCallIndex ?? ""}`);
			}, [
				() => fe(U(he).previousRatio),
				() => fe(U(he).currentRatio),
				() => fe(U(he).previousRatio),
				() => fe(U(he).currentRatio)
			]), W("click", f, () => d()(U(he).previousCallIndex)), K(e, t);
		}, xt = (e) => {
			var t = fb(), n = V(z(t), 2), r = R(n), i = (e) => {
				var t = db(), n = z(t), r = V(n), i = B(r), a = B(V(r, 2));
				H((e, t, r, o, s) => {
					q(n, `${e ?? ""} `), q(i, `${t ?? ""} / ${r ?? ""}`), q(a, `${o ?? ""} cache-read tokens out of ${s ?? ""} prompt
              tokens`);
				}, [
					() => fe(U(j).ratio),
					() => Q(U(j).reads),
					() => Q(U(j).prompt),
					() => $(U(j).reads),
					() => $(U(j).prompt)
				]), K(e, t);
			}, a = (e) => {
				K(e, vl("Unknown"));
			};
			J(r, (e) => {
				U(j) ? e(i) : e(a, -1);
			}), N(n), K(e, t);
		};
		J(vt, (e) => {
			U(he) ? e(bt) : e(xt, -1);
		}), N(gt);
		var St = V(gt, 2), Ct = (e) => {
			y6(e, {
				get turn() {
					return U(x);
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
		J(St, (e) => {
			U(x) && e(Ct);
		});
		var wt = V(St, 2), Tt = (e) => {
			var n = gb(), r = R(n), i = B(r), a = V(r, 2);
			let o;
			var l = R(a), d = (e) => {
				var n = mb(), r = R(n), i = B(r), a = V(r, 4);
				Y(a, 21, () => t.call.addedItemIds, du, (e, t, n) => {
					let r = /* @__PURE__ */ F(() => U(le).get(U(t)));
					var i = pb(), a = R(i), o = R(a);
					{
						let e = /* @__PURE__ */ F(() => de(U(t)));
						b1(o, { get label() {
							return U(e);
						} });
					}
					var c = V(o);
					{
						let e = /* @__PURE__ */ F(() => `${s}-added-${n}`);
						f3(c, {
							get value() {
								return U(r);
							},
							get descriptionId() {
								return U(e);
							}
						});
					}
					N(a), N(i), H((e, t) => {
						X(a, "aria-label", e), X(a, "aria-describedby", `${s}-added-${n}`), X(a, "title", t);
					}, [() => `Select added item ${de(U(t))}`, () => `${de(U(t))} — ${U(r).detail}`]), W("click", a, () => u()(U(t))), K(e, i);
				}), N(a), N(n), H((e) => q(i, `Added items (${e ?? ""})`), [() => $(t.call.addedItemIds.length)]), K(e, n);
			};
			J(l, (e) => {
				t.call.addedItemIds.length > 0 && e(d);
			});
			var f = V(l, 2), p = (e) => {
				var n = hb(), r = R(n), i = B(r), a = V(r, 2), o = R(a), c = (e) => {
					var t = vl();
					H(() => q(t, `Share of estimated dropped tokens · previous call ${U(ce).index ?? ""}`)), K(e, t);
				}, l = (e) => {
					K(e, vl("Previous\n                  call unavailable"));
				};
				J(o, (e) => {
					U(ce) ? e(c) : e(l, -1);
				}), N(a);
				var d = V(a, 2);
				Y(d, 21, () => t.call.droppedItemIds, du, (e, t, n) => {
					let r = /* @__PURE__ */ F(() => U(ue).get(U(t)));
					var i = pb(), a = R(i), o = R(a);
					{
						let e = /* @__PURE__ */ F(() => de(U(t)));
						b1(o, { get label() {
							return U(e);
						} });
					}
					var c = V(o);
					{
						let e = /* @__PURE__ */ F(() => `${s}-dropped-${n}`);
						f3(c, {
							get value() {
								return U(r);
							},
							get descriptionId() {
								return U(e);
							}
						});
					}
					N(a), N(i), H((e, t) => {
						X(a, "aria-label", e), X(a, "aria-describedby", `${s}-dropped-${n}`), X(a, "title", t);
					}, [() => `Select dropped item ${de(U(t))}`, () => `${de(U(t))} — ${U(r).detail}`]), W("click", a, () => u()(U(t))), K(e, i);
				}), N(d), N(n), H((e) => q(i, `Dropped items (${e ?? ""})`), [() => $(t.call.droppedItemIds.length)]), K(e, n);
			};
			J(f, (e) => {
				t.call.droppedItemIds.length > 0 && e(p);
			}), N(a), N(n), ed(n, (e, t) => np?.(e, t), () => ({
				state: c(),
				key: "changes"
			})), H((e, n, r) => {
				q(i, `Context changes · ${e ?? ""} added / ${n ?? ""} retained / ${r ?? ""} dropped`), o = nd(a, 1, "change-lists svelte-1d84xhe", null, o, { single: t.call.addedItemIds.length === 0 || t.call.droppedItemIds.length === 0 });
			}, [
				() => $(t.call.transitionItemCounts.added),
				() => $(t.call.transitionItemCounts.retained),
				() => $(t.call.transitionItemCounts.dropped)
			]), K(e, n);
		}, Et = (e) => {
			var n = _b(), r = B(n);
			H((e, t, n) => q(r, `Context changes · ${e ?? ""} added / ${t ?? ""} retained / ${n ?? ""} dropped`), [
				() => $(t.call.transitionItemCounts.added),
				() => $(t.call.transitionItemCounts.retained),
				() => $(t.call.transitionItemCounts.dropped)
			]), K(e, n);
		};
		J(wt, (e) => {
			t.call.addedItemIds.length > 0 || t.call.droppedItemIds.length > 0 ? e(Tt) : e(Et, -1);
		});
		var en = V(wt, 2), tn = (e) => {
			var t = _b(), n = B(t);
			H((e, t) => q(n, `Compaction · ${e ?? ""} removed / ${t ?? ""} retained`), [() => $(U(h).sourceItemIds.length), () => $(U(h).retainedItemIds.length)]), K(e, t);
		};
		J(en, (e) => {
			U(h) && e(tn);
		});
		var nn = V(en, 2), rn = (e) => {
			var t = yb(), n = V(R(t), 2);
			Y(n, 21, () => U(g), du, (e, t) => {
				var n = vb();
				let r;
				var i = B(n);
				H(() => {
					r = nd(n, 1, "tool-chip svelte-1d84xhe", null, r, { failed: U(t).failed }), q(i, `${U(t).name ?? ""}${U(t).count > 1 ? ` × ${U(t).count}` : ""}${U(t).failed ? " · failed" : ""}`);
				}), K(e, n);
			}), N(n), N(t), K(e, t);
		};
		J(nn, (e) => {
			U(g).length > 0 && e(rn);
		});
		var an = V(nn, 2), on = V(R(an), 2), sn = (e) => {
			let n = /* @__PURE__ */ F(() => t.call.usage.placeholder);
			var r = bb(), i = V(z(r), 4), a = R(i);
			Y(a, 17, () => [
				["Input", U(n).input],
				["Output", U(n).output],
				["Cache read", U(n).cacheRead],
				["Cache write", U(n).cacheWrite],
				["Cache write 1h", U(n).cacheWrite1h],
				["Reasoning", U(n).reasoning],
				["Total tokens", U(n).totalTokens]
			], du, (e, t) => {
				let n = /* @__PURE__ */ yt(() => m(U(t), 2)), r = () => U(n)[0], i = () => U(n)[1];
				var a = tb(), o = R(a), s = B(o), c = B(V(o, 2), !0);
				N(a), H((e) => {
					q(s, `${r() ?? ""} (raw placeholder)`), q(c, e);
				}, [() => Q(i())]), K(e, a);
			}), Y(V(a, 2), 17, () => [
				["Input", U(n).cost?.input],
				["Output", U(n).cost?.output],
				["Cache read", U(n).cost?.cacheRead],
				["Cache write", U(n).cost?.cacheWrite],
				["Total", U(n).cost?.total]
			], du, (e, t) => {
				let n = /* @__PURE__ */ yt(() => m(U(t), 2)), r = () => U(n)[0], i = () => U(n)[1];
				var a = tb(), o = R(a), s = B(o), c = B(V(o, 2), !0);
				N(a), H((e) => {
					q(s, `${r() ?? ""} cost (raw placeholder)`), q(c, e);
				}, [() => eh(i())]), K(e, a);
			}), N(i), K(e, r);
		};
		J(on, (e) => {
			t.call.usage.placeholder && e(sn);
		});
		var cn = V(on, 2), ln = (e) => {
			K(e, xb());
		};
		J(cn, (e) => {
			t.call.provider === "github-copilot" && e(ln);
		});
		var un = V(cn, 2), dn = R(un), fn = R(dn), pn = B(fn, !0), mn = B(V(fn, 2), !0);
		N(dn);
		var hn = V(dn, 2), gn = R(hn), _n = B(gn, !0), vn = B(V(gn, 2), !0);
		N(hn);
		var yn = V(hn, 2), bn = R(yn), xn = B(bn, !0), Sn = B(V(bn, 2), !0);
		N(yn);
		var Cn = V(yn, 2), wn = B(V(R(Cn), 2), !0);
		N(Cn);
		var Tn = V(Cn, 2), En = B(V(R(Tn), 2), !0);
		N(Tn);
		var er = V(Tn, 2), tr = R(er), nr = B(tr, !0), rr = B(V(tr, 2), !0);
		N(er);
		var ir = V(er, 2), ar = (e) => {
			var n = Sb(), r = z(n), i = R(r), a = B(i), o = B(V(i, 2), !0);
			N(r);
			var s = V(r, 2), c = R(s), l = B(c, !0), u = B(V(c, 2), !0);
			N(s), H((e) => {
				q(a, `${U(te).label ?? ""} component completeness`), q(o, t.call.economics.costCompleteness), q(l, U(te).promptLabel), q(u, e);
			}, [() => U(M) ? eh(t.call.economics.piPromptCost) : "Unsupported policy"]), K(e, n);
		};
		J(ir, (e) => {
			U(D) && U(E) !== "copilot" && e(ar);
		});
		var or = V(ir, 2), sr = (e) => {
			var n = Cb(), r = B(V(R(n), 2), !0);
			N(n), H((e) => q(r, e), [() => Q(t.call.reportedTotalTokens)]), K(e, n);
		};
		J(or, (e) => {
			U(O) && e(sr);
		});
		var cr = V(or, 2), lr = (e) => {
			var n = wb(), r = z(n), i = R(r), a = B(i), o = B(V(i, 2), !0);
			N(r);
			var s = V(r, 2), c = R(s), l = B(c), u = B(V(c, 2), !0);
			N(s);
			var d = V(s, 2), f = R(d), p = B(f), m = B(V(f, 2), !0);
			N(d);
			var h = V(d, 2), g = R(h), _ = B(g), v = B(V(g, 2), !0);
			N(h), H((e, t, n, r) => {
				q(a, `${U(te).componentPrefix ?? ""} input cost`), q(o, e), q(l, `${U(te).componentPrefix ?? ""} output cost`), q(u, t), q(p, `${U(te).componentPrefix ?? ""} cache-read cost`), q(m, n), q(_, `${U(te).componentPrefix ?? ""} cache-write cost`), q(v, r);
			}, [
				() => eh(t.call.cost?.input),
				() => eh(t.call.cost?.output),
				() => eh(t.call.cost?.cacheRead),
				() => eh(t.call.cost?.cacheWrite)
			]), K(e, n);
		};
		J(cr, (e) => {
			U(D) && e(lr);
		});
		var ur = V(cr, 2), dr = (e) => {
			var n = tb(), r = R(n), i = B(r, !0), a = B(V(r, 2), !0);
			N(n), H((e) => {
				q(i, U(te).totalLabel), q(a, e);
			}, [() => eh(t.call.cost?.total)]), K(e, n);
		};
		J(ur, (e) => {
			U(O) && e(dr);
		}), N(un);
		var fr = V(un, 2), pr = (e) => {
			var n = Tb(), r = R(n), i = B(r, !0), a = V(r, 2), o = R(a), s = V(o), c = (e) => {
				var t = vl();
				H(() => q(t, `Compaction ${U(me).compactionBefore ?? ""} is nearby context.`)), K(e, t);
			};
			J(s, (e) => {
				U(me).compactionBefore && e(c);
			}), N(a);
			var l = V(a, 2), u = B(l);
			N(n), H((e, t, n, r) => {
				q(i, e), q(o, `Adjacent-call change: ${t ?? ""} to
            ${n ?? ""} prompt tokens; change of
            ${r ?? ""} (${U(me).magnitude ?? ""}). Method:
            ${U(me).method ?? ""}. `), q(u, `Inspect previous call ${U(me).previousCallIndex ?? ""}`);
			}, [
				() => h3(U(me), t.call.index),
				() => $(U(me).previousPromptTokens),
				() => $(U(me).currentPromptTokens),
				() => g3(U(me))
			]), W("click", l, () => d()(U(me).previousCallIndex)), K(e, n);
		};
		J(fr, (e) => {
			U(me) && e(pr);
		});
		var I = V(fr, 2), mr = (e) => {
			var n = n8(), r = V(z(n), 2);
			Y(r, 20, () => U(T), (e) => e, (e, n) => {
				let r = /* @__PURE__ */ F(() => m4(n, t.indexed.analysis.economics.costBasis, t.indexed.analysis.session.source));
				var i = t8(), a = R(i), o = (e) => {
					var t = Eb(), n = z(t), i = B(n, !0), a = V(n), o = (e) => {
						var t = vl();
						H(() => q(t, `– ${U(r).impact ?? ""}`)), K(e, t);
					};
					J(a, (e) => {
						U(r).impact && e(o);
					}), H(() => q(i, U(r).title)), K(e, t);
				}, s = (e) => {
					var t = e8();
					ve(), K(e, t);
				};
				J(a, (e) => {
					U(r) ? e(o) : e(s, -1);
				}), N(i), K(e, i);
			}), N(r), K(e, n);
		};
		J(I, (e) => {
			U(T).length > 0 && e(mr);
		}), N(an), ed(an, (e, t) => np?.(e, t), () => ({
			state: c(),
			key: "usage"
		}));
		var hr = V(an, 2), L = V(R(hr), 2), gr = R(L), _r = B(V(R(gr), 2), !0);
		N(gr);
		var vr = V(gr, 2), yr = (e) => {
			var n = r8(), r = z(n), i = B(V(R(r), 2), !0);
			N(r);
			var a = V(r, 2), o = B(V(R(a), 2), !0);
			N(a);
			var s = V(a, 2), c = B(V(R(s), 2));
			N(s), H((e, t, n, r) => {
				q(i, e), q(o, t), q(c, `${n ?? ""} (${r ?? ""})`);
			}, [
				() => Q(t.call.tokenAnalysis.knownFramingOverheadTokens),
				() => Q(t.call.tokenAnalysis.calculatedRequestTokens),
				() => Q(t.call.tokenAnalysis.residualTokens),
				() => nh(t.call.tokenAnalysis.residualPercent)
			]), K(e, n);
		}, br = (e) => {
			var t = i8(), n = V(R(t), 2), r = R(n), i = V(r), a = (e) => {
				var t = vl();
				H((e) => q(t, `(${e ?? ""} of reported input)`), [() => nh((U(p).reported - U(p).reconstructed) / U(p).reported)]), K(e, t);
			};
			J(i, (e) => {
				U(p).reported > 0 && e(a);
			}), N(n), N(t), H((e) => q(r, `${e ?? ""} tokens `), [() => Q(U(p).reported - U(p).reconstructed)]), K(e, t);
		};
		J(vr, (e) => {
			t.call.tokenAnalysis.calculatedRequestTokens === null ? U(p) && e(br, 1) : e(yr);
		});
		var xr = V(vr, 2), Sr = B(V(R(xr), 2), !0);
		N(xr);
		var Cr = V(xr, 2), wr = B(V(R(Cr), 2), !0);
		N(Cr);
		var Tr = V(Cr, 2), Er = B(V(R(Tr), 2), !0);
		N(Tr);
		var ei = V(Tr, 2), ti = B(V(R(ei), 2));
		N(ei), N(L);
		var ni = V(L, 2), ri = (e) => {
			var t = o8(), n = V(z(t), 2);
			Y(n, 20, () => U(b), (e) => e, (e, t) => {
				let n = /* @__PURE__ */ F(() => sg(t));
				var r = t8(), i = R(r), a = (e) => {
					var t = Eb(), r = z(t), i = B(r, !0), a = V(r), o = (e) => {
						var t = vl();
						H(() => q(t, `– ${U(n).impact ?? ""}`)), K(e, t);
					};
					J(a, (e) => {
						U(n).impact && e(o);
					}), H(() => q(i, U(n).title)), K(e, t);
				}, o = (e) => {
					var t = a8();
					ve(), K(e, t);
				};
				J(i, (e) => {
					U(n) ? e(a) : e(o, -1);
				}), N(r), K(e, r);
			}), N(n), K(e, t);
		};
		J(ni, (e) => {
			U(b).length > 0 && e(ri);
		}), N(hr), ed(hr, (e, t) => np?.(e, t), () => ({
			state: c(),
			key: "diagnostics"
		}));
		var ii = V(hr, 2), ai = V(R(ii), 2), oi = R(ai), si = (e) => {
			var n = s8(), r = z(n), i = B(V(R(r), 2), !0);
			N(r);
			var a = V(r, 2), o = B(V(R(a), 2), !0);
			N(a);
			var s = V(a, 2), c = B(V(R(s), 2), !0);
			N(s), H((e, t, n) => {
				q(i, e), q(o, t), q(c, n);
			}, [
				() => Q(t.call.usage.cacheWrite1h),
				() => {
					var e = t.call.usage.outputReasoningRelationship;
					return Object.prototype.hasOwnProperty.call(o3, e) ? o3[e] : o3.unknown;
				},
				() => Q(t.call.reportedCompletionTokens)
			]), K(e, n);
		};
		J(oi, (e) => {
			t.call.usage.placeholder || e(si);
		});
		var ci = V(oi, 2), li = B(V(R(ci), 2), !0);
		N(ci);
		var ui = V(ci, 2), di = B(V(R(ui), 2), !0);
		N(ui);
		var fi = V(ui, 2), pi = B(V(R(fi), 2), !0);
		N(fi);
		var mi = V(fi, 2), hi = B(V(R(mi), 2), !0);
		N(mi);
		var gi = V(mi, 2), _i = B(V(R(gi), 2));
		N(gi);
		var vi = V(gi, 2), yi = (e) => {
			var n = c8(), r = B(V(R(n), 2), !0);
			N(n), H(() => q(r, t.call.tokenAnalysis.status)), K(e, n);
		};
		J(vi, (e) => {
			t.call.tokenAnalysis.status !== "unavailable" && e(yi);
		});
		var bi = V(vi, 2), xi = V(R(bi), 2), Si = R(xi), Ci = (e) => {
			var t = sb(), n = z(t), r = V(n), i = (e) => {
				var t = l8(), n = B(t, !0);
				H((e) => q(n, e), [() => Cp(U(ie))]), K(e, t);
			}, a = /* @__PURE__ */ F(() => Cp(U(ie)));
			J(r, (e) => {
				U(a) && e(i);
			}), H((e) => q(n, `${U(ie).provider ?? ""} / ${U(ie).model ?? ""} · ${e ?? ""} `), [() => Tp(U(ie).method)]), K(e, t);
		}, wi = (e) => {
			var n = vl();
			H(() => q(n, `Tokenizer profile unavailable · ${t.call.tokenizationProfileId ?? ""}`)), K(e, n);
		}, Ti = (e) => {
			K(e, vl("Unavailable"));
		};
		J(Si, (e) => {
			U(ie) ? e(Ci) : t.call.tokenizationProfileId ? e(wi, 1) : e(Ti, -1);
		}), N(xi), N(bi);
		var Ei = V(bi, 2), ea = B(V(R(Ei), 2));
		N(Ei);
		var ta = V(Ei, 2), na = B(V(R(ta), 2));
		N(ta), N(ai), N(ii), ed(ii, (e, t) => np?.(e, t), () => ({
			state: c(),
			key: "estimator"
		}));
		var ra = V(ii, 2), ia = V(R(ra), 2), aa = R(ia), oa = V(R(aa), 2), sa = R(oa), ca = B(sa, !0);
		ch(V(sa, 2), {
			get value() {
				return t.call.sourceRecordId;
			},
			label: "source record ID"
		}), N(oa), N(aa);
		var la = V(aa, 2), ua = (e) => {
			var n = u8(), r = V(R(n), 2), i = R(r), a = B(i, !0);
			ch(V(i, 2), {
				get value() {
					return t.call.tokenizationProfileId;
				},
				label: "tokenization profile ID"
			}), N(r), N(n), H(() => q(a, t.call.tokenizationProfileId)), K(e, n);
		};
		J(la, (e) => {
			t.call.tokenizationProfileId && e(ua);
		});
		var da = V(la, 2), fa = (e) => {
			var n = d8(), r = V(R(n), 2), i = R(r), a = B(i, !0);
			ch(V(i, 2), {
				get value() {
					return t.call.economics.policyId;
				},
				label: "economics policy ID"
			}), N(r), N(n), H(() => q(a, t.call.economics.policyId)), K(e, n);
		};
		J(da, (e) => {
			t.call.economics.policyId && e(fa);
		}), N(ia);
		var pa = V(ia, 2), ma = R(pa), ha = B(V(R(ma), 2), !0);
		N(ma);
		var ga = V(ma, 2), _a = (e) => {
			var t = f8(), n = z(t), r = B(V(R(n), 2));
			N(n);
			var i = V(n, 2), a = V(R(i), 2), o = B(R(a), !0);
			N(a), N(i), H((e, t) => {
				q(r, `${e ?? ""} removed ·
              ${t ?? ""} retained`), q(o, U(h).id);
			}, [() => $(U(h).sourceItemIds.length), () => $(U(h).retainedItemIds.length)]), K(e, t);
		};
		J(ga, (e) => {
			U(h) && e(_a);
		}), N(pa);
		var va = V(pa, 2), ya = (e) => {
			var n = h8(), r = V(z(n), 2);
			Y(r, 21, () => t.call.toolCallsAfter, (e) => e.id, (e, t) => {
				var n = m8(), r = R(n), i = V(r), a = B(i, !0), o = V(i, 2);
				{
					let e = /* @__PURE__ */ F(() => `${U(t).name} tool-call ID`);
					ch(o, {
						get value() {
							return U(t).id;
						},
						get label() {
							return U(e);
						}
					});
				}
				var s = V(o, 2), c = (e) => {
					K(e, p8());
				};
				J(s, (e) => {
					U(t).failed && e(c);
				}), N(n), H(() => {
					q(r, `${U(t).name ?? ""} `), q(a, U(t).id);
				}), K(e, n);
			}), N(r), K(e, n);
		};
		J(va, (e) => {
			U(g).length > 0 && e(ya);
		});
		var ba = V(va, 2), xa = (e) => {
			var t = _8(), n = V(z(t), 2);
			Y(n, 20, () => U(v), (e) => e, (e, t) => {
				var n = g8(), r = B(R(n), !0);
				N(n), H(() => q(r, t)), K(e, n);
			}), N(n), K(e, t);
		};
		J(ba, (e) => {
			U(v).length > 0 && e(xa);
		});
		var Sa = V(ba, 2), Ca = (e) => {
			var t = v8(), n = V(z(t), 2);
			Y(n, 20, () => U(T), (e) => e, (e, t) => {
				var n = g8(), r = B(R(n), !0);
				N(n), H(() => q(r, t)), K(e, n);
			}), N(n), K(e, t);
		};
		J(Sa, (e) => {
			U(T).length > 0 && e(Ca);
		}), N(ra), ed(ra, (e, t) => np?.(e, t), () => ({
			state: c(),
			key: "identifiers"
		})), N(n), H((e, r, i, a, c, u, d, f, p, m, h, g, _, v, y, b, x, C, w, T, ee, E, D, O, te, k, A) => {
			X(n, "aria-label", `${l() ? "Pinned" : "Model"} call ${t.call.index}`), q(o, `${l() ? "Pinned call" : "Call"}
          ${t.call.index ?? ""}${e ?? ""}`), q(S, `${t.call.provider ?? "Unknown provider" ?? ""} / ${t.call.model ?? "Unknown model" ?? ""}`), q(Te, `${r ?? ""} `), X(ot, "aria-describedby", `${s}-cost`), q(st, i), q(P, a), _t = nd(gt, 1, "cache-share svelte-1d84xhe", null, _t, { drop: U(he) !== null }), q(pn, U(M) ? ge[U(M)] : "Input as recorded"), q(mn, c), q(_n, U(M) ? "Cache read" : "Cache read (raw field)"), q(vn, u), q(xn, d), q(Sn, f), q(wn, p), q(En, m), q(nr, U(M) ? ye[U(M)] : "Fresh / uncached input share"), q(rr, h), q(_r, g), q(Sr, _), q(wr, v), q(Er, y), q(ti, `${b ?? ""} /
            ${x ?? ""} calls`), q(li, C), q(di, w), q(pi, T), q(hi, t.call.cumulativeReportedUsageCompleteness), q(_i, `${ee ?? ""}
            items complete · ${E ?? ""} partial
            · ${D ?? ""} unavailable`), q(ea, `${O ?? ""} calls`), q(na, `${te ?? ""} /
            ${k ?? ""} /
            ${A ?? ""}`), q(ca, t.call.sourceRecordId), q(ha, t.call.stopReason ?? "Unknown");
		}, [
			() => bm(t.call),
			() => t.call.usage.placeholder ? "Unavailable" : Q(t.call.reportedPromptTokens),
			() => t.call.usage.placeholder ? "Unavailable" : b4(t.call.costAssessment),
			() => v4(t.call.costAssessment, t.indexed.analysis.session.source),
			() => U(pe) && U(M) ? "Unknown" : Q(t.call.usage.input),
			() => U(pe) ? "Unknown" : Q(t.call.usage.cacheRead),
			() => t.call && t.call.economics.cacheWriteStatus === "unsupported" ? "Cache write (raw field)" : "Cache write",
			() => _e(),
			() => U(j) ? fe(U(j).ratio) : t.call.economics.cacheReadRatio === null ? be(null) : "Unknown",
			() => xe(),
			() => t.call ? U(M) === "nonRead" ? "Unavailable; writes may be included in non-read input" : U(pe) ? "Unknown" : be(t.call.economics.freshRatio) : "Unknown",
			() => Q(t.call.tokenAnalysis.calculatedVisibleTokens),
			() => x6(t.call.tokenAnalysis.addedTokens, Q, U(f)),
			() => x6(t.call.tokenAnalysis.retainedTokens, Q, U(f)),
			() => x6(t.call.tokenAnalysis.droppedTokens, Q, U(f)),
			() => Q(t.call.tokenAnalysis.age.oldestLiveItemAgeCalls),
			() => Q(t.call.tokenAnalysis.age.medianLiveItemAgeCalls),
			() => Q(t.call.cumulativeReportedPromptTokens),
			() => Q(t.call.cumulativeReportedCompletionTokens),
			() => Q(t.call.cumulativeReportedReasoningTokens),
			() => ah(t.call.tokenAnalysis.estimateCoverage.completeItems, t.call.tokenAnalysis.estimateCoverage.totalItems),
			() => $(t.call.tokenAnalysis.estimateCoverage.partialItems),
			() => $(t.call.tokenAnalysis.estimateCoverage.unavailableItems),
			() => x6(t.call.tokenAnalysis.age.tokenWeightedMeanAgeCalls, Q, U(f)),
			() => $(t.call.tokenAnalysis.age.itemsAtLeast5CallsOld),
			() => $(t.call.tokenAnalysis.age.itemsAtLeast10CallsOld),
			() => $(t.call.tokenAnalysis.age.itemsAtLeast20CallsOld)
		]), K(e, n);
	};
	J(Ce, (e) => {
		t.call && e(we);
	}), K(e, Se), ft(), i();
}
sl(["click"]);
// src/lib/components/ItemPreview.svelte
var S8 = /* @__PURE__ */ G("<pre class=\"svelte-cl7alh\"> </pre>"), C8 = /* @__PURE__ */ G("<p class=\"preview-note svelte-cl7alh\">Expanded preview truncated.</p>"), w8 = /* @__PURE__ */ G("<pre class=\"svelte-cl7alh\"> </pre> <!>", 1), T8 = /* @__PURE__ */ G("<p class=\"content-preview svelte-cl7alh\"><b>Content preview</b> <!></p>"), E8 = /* @__PURE__ */ G("<p class=\"preview-note svelte-cl7alh\">No content preview is available.</p>"), ex = /* @__PURE__ */ G("<p class=\"preview-note svelte-cl7alh\" role=\"status\">Loading content…</p>"), tx = /* @__PURE__ */ G("<p class=\"preview-note svelte-cl7alh\" role=\"alert\"> </p> <button type=\"button\" class=\"preview-toggle svelte-cl7alh\">Retry</button>", 1), nx = /* @__PURE__ */ G("<button type=\"button\" class=\"preview-toggle svelte-cl7alh\">Load more</button>"), rx = /* @__PURE__ */ G("<button type=\"button\" class=\"preview-toggle svelte-cl7alh\"> </button>"), ix = /* @__PURE__ */ G("<div class=\"preview-details\"><!> <!> <!> <!></div>"), ax = {
	hash: "svelte-cl7alh",
	code: ".content-preview.svelte-cl7alh {color:var(--text);white-space:pre-wrap;overflow-wrap:anywhere;}.preview-note.svelte-cl7alh {color:var(--secondary);font-size:var(--text-sm);}.preview-toggle.svelte-cl7alh {display:block;width:fit-content;margin:7px 0 0 auto;min-height:28px;padding:4px 8px;font-size:var(--text-xs);color:var(--secondary);background:transparent;border:1px solid transparent;}.preview-toggle.svelte-cl7alh:enabled:hover {text-decoration:underline;background:var(--plot);}pre.svelte-cl7alh {color:var(--text);background:var(--plot);border-radius:var(--control-radius);margin:7px 0 0;padding:8px;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;}"
};
function ox(e, t) {
	dt(t, !0), Eu(e, ax);
	let n = /* @__PURE__ */ F(() => t.preview?.expandedText), r = /* @__PURE__ */ F(() => U(n) !== void 0 && (U(n) !== t.preview?.text || t.preview?.expandedTruncated)), i = /* @__PURE__ */ F(() => !!t.loadItemContent && U(n) === void 0 && !!t.preview?.truncated && t.preview.kind !== "unavailable"), a = /* @__PURE__ */ I(!1), o = /* @__PURE__ */ I(null), s = /* @__PURE__ */ I(null), c = /* @__PURE__ */ I(null), l = /* @__PURE__ */ I("");
	async function u() {
		if (!t.loadItemContent || U(c)) return;
		L(a, !0), L(l, "");
		let e = new AbortController();
		L(c, e);
		try {
			let n = await t.loadItemContent(t.sessionId, t.itemId, U(s), e.signal);
			if (e.signal.aborted) return;
			L(o, (U(o) ?? "") + n.text), L(s, n.nextCursor, !0);
		} catch (t) {
			e.signal.aborted || L(l, t instanceof Error ? t.message : "Could not load item content.", !0);
		} finally {
			U(c) === e && L(c, null);
		}
	}
	bf(() => U(c)?.abort());
	var d = ix(), f = R(d), p = (e) => {
		var t = S8(), n = B(t, !0);
		H(() => q(n, U(o))), K(e, t);
	}, m = (e) => {
		var r = w8(), i = z(r), a = B(i, !0), o = V(i, 2), s = (e) => {
			K(e, C8());
		};
		J(o, (e) => {
			t.preview?.expandedTruncated && e(s);
		}), H(() => q(a, U(n))), K(e, r);
	}, h = (e) => {
		var n = T8();
		r6(V(R(n), 2), { get text() {
			return t.preview.text;
		} }), N(n), K(e, n);
	}, g = (e) => {
		K(e, E8());
	};
	J(f, (e) => {
		U(a) && U(o) !== null ? e(p) : U(r) && t.legacyExpanded ? e(m, 1) : t.preview?.text ? e(h, 2) : e(g, -1);
	});
	var _ = V(f, 2), v = (e) => {
		K(e, ex());
	}, y = (e) => {
		var t = tx(), n = z(t), r = B(n, !0), i = V(n, 2);
		H(() => q(r, U(l))), W("click", i, u), K(e, t);
	};
	J(_, (e) => {
		U(c) ? e(v) : U(l) && e(y, 1);
	});
	var b = V(_, 2), x = (e) => {
		var t = nx();
		H(() => t.disabled = !!U(c)), W("click", t, u), K(e, t);
	};
	J(b, (e) => {
		U(a) && U(s) !== null && !U(l) && e(x);
	});
	var S = V(b, 2), C = (e) => {
		var t = rx(), n = B(t, !0);
		H(() => {
			X(t, "aria-expanded", U(a)), q(n, U(a) ? "Show less" : "Show more");
		}), W("click", t, () => U(a) ? (U(c)?.abort(), L(c, null), L(o, null), L(s, null), L(l, ""), L(a, !1), void 0) : u()), K(e, t);
	}, w = (e) => {
		var n = rx(), r = B(n, !0);
		H(() => {
			X(n, "aria-expanded", t.legacyExpanded), q(r, t.legacyExpanded ? "Show less" : "Show more");
		}), W("click", n, function(...e) {
			t.onToggleLegacy?.apply(this, e);
		}), K(e, n);
	};
	J(S, (e) => {
		U(i) || U(a) ? e(C) : U(r) && e(w, 1);
	}), N(d), K(e, d), ft();
}
sl(["click"]);
// src/lib/components/LineageLinks.svelte
var sx = /* @__PURE__ */ G("<button type=\"button\" class=\"svelte-1tjf0x2\"> </button>"), cx = /* @__PURE__ */ G("<div class=\"relations svelte-1tjf0x2\"><!></div>"), lx = /* @__PURE__ */ G("<details class=\"svelte-1tjf0x2\"><summary class=\"svelte-1tjf0x2\"> </summary> <!></details>"), ux = /* @__PURE__ */ G("<div class=\"relations svelte-1tjf0x2\"><span class=\"svelte-1tjf0x2\"> </span><!></div>"), dx = {
	hash: "svelte-1tjf0x2",
	code: "summary.svelte-1tjf0x2 {color:var(--text);cursor:pointer;}details.svelte-1tjf0x2 .relations:where(.svelte-1tjf0x2) {margin-top:5px;}.relations.svelte-1tjf0x2 {display:flex;flex-wrap:wrap;align-items:center;gap:5px;}span.svelte-1tjf0x2 {color:var(--secondary);font-size:var(--text-sm);}button.svelte-1tjf0x2 {max-width:100%;overflow-wrap:anywhere;text-align:left;}"
};
function fx(e, t) {
	dt(t, !0), Eu(e, dx);
	let n = (e) => {
		var n = yl();
		Y(z(n), 17, () => t.ids, du, (e, n) => {
			let r = /* @__PURE__ */ F(() => t.itemLabel(U(n)));
			var i = sx(), a = B(i, !0);
			H(() => {
				X(i, "aria-label", `Select ${t.direction} ${U(r)}`), q(a, U(r));
			}), W("click", i, () => t.onSelectItem(U(n))), K(e, i);
		}), K(e, n);
	}, r = /* @__PURE__ */ I(!1);
	var i = yl(), a = z(i), o = (e) => {
		var i = lx(), a = R(i), o = B(a), s = V(a, 2), c = (e) => {
			var t = cx(), r = R(t);
			n(r), N(t), K(e, t);
		};
		J(s, (e) => {
			U(r) && e(c);
		}), N(i), H(() => q(o, `${t.label ?? ""} (${t.ids.length ?? ""})`)), lf("open", "toggle", i, (e) => L(r, e), () => U(r)), K(e, i);
	}, s = (e) => {
		var r = ux(), i = R(r), a = B(i, !0), o = V(i);
		n(o), N(r), H(() => q(a, t.label)), K(e, r);
	};
	J(a, (e) => {
		t.ids.length > 3 ? e(o) : t.ids.length && e(s, 1);
	}), K(e, i), ft();
}
sl(["click"]);
function px(e, t = null) {
	let n = new URLSearchParams({ session: e });
	return t !== null && n.set("child", t), `#${n}`;
}
// src/lib/compaction-details.ts
var mx = /* @__PURE__ */ new Set(["automatic", "manual"]), hx = [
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
		throw new d2(`Compaction ${e.id} has ${t}`);
	};
	if (!n || typeof n != "object") return r("no details");
	for (let e of [n.trigger, n.rule]) e === null || typeof e == "string" && e.trim() || r("an invalid trigger or rule");
	n.instructions !== null && typeof n.instructions != "string" && r("invalid instructions");
	for (let e of hx) {
		let t = n[e];
		t !== null && (!Number.isSafeInteger(t) || t < 0) && r(`an invalid ${e}`);
	}
	let i = n.startedBeforeModelCall;
	i !== null && (!Number.isSafeInteger(i) || i < 1 || i > e.beforeModelCall) && r("a start after it is applied"), n.summaryCall !== null && !t.has(n.summaryCall) && r("an unknown summary call");
}
var _x = (e, t, n) => `${$(e)} ${e === 1 ? t : n}`;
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
	if (r.trigger && mx.has(r.trigger) && a.push({
		label: "Started",
		value: r.trigger === "manual" ? r.instructions ? `By the user, with the focus “${r.instructions}”` : "By the user" : `Automatically by ${i}`
	}), a.push({
		label: "When",
		value: r.startedBeforeModelCall !== null && r.startedBeforeModelCall < e.beforeModelCall ? `Started before call ${r.startedBeforeModelCall} and ran in the background; applied before call ${e.beforeModelCall}` : `Before call ${e.beforeModelCall}`
	}), r.durationMs !== null && a.push({
		label: "Took",
		value: e6(r.durationMs)
	}), a.push({
		label: "Items",
		value: `${$(e.sourceItemIds.length)} removed · ${$(e.retainedItemIds.length)} kept`
	}), r.messagesBefore !== null || r.messagesRemoved !== null) {
		let e = [
			r.messagesBefore !== null && `${$(r.messagesBefore)} before`,
			r.messagesRemoved !== null && `${$(r.messagesRemoved)} removed`,
			r.messagesKept !== null && `${$(r.messagesKept)} kept`
		].filter(Boolean);
		a.push({
			label: `Messages, as ${i} counts them`,
			value: e.join(" · ")
		});
	} else r.messagesKept !== null && a.push({
		label: `Messages, as ${i} counts them`,
		value: `${$(r.messagesKept)} kept`
	});
	(e.tokensBefore !== null || r.tokensAfter !== null) && a.push({
		label: `Tokens, as ${i} counts them`,
		value: [e.tokensBefore !== null && `${$(e.tokensBefore)} before`, r.tokensAfter !== null && `${$(r.tokensAfter)} after`].filter(Boolean).join(" · ")
	});
	let o = [
		r.systemTokensAfter !== null && `${$(r.systemTokensAfter)} system prompt`,
		r.toolDefinitionTokensAfter !== null && `${$(r.toolDefinitionTokensAfter)} tool definitions`,
		r.conversationTokensAfter !== null && `${$(r.conversationTokensAfter)} conversation`
	].filter(Boolean);
	o.length > 0 && a.push({
		label: "After it, in tokens",
		value: o.join(" · ")
	});
	let s = r.summaryCall === null ? null : n.get(r.summaryCall) ?? null;
	return a.push({
		label: "Its own call",
		value: s ? `Call ${s.index} · ${Q(s.reportedPromptTokens)} input · ${eh(s.costAssessment.amount)}` : `Not recorded by ${i}`
	}), {
		rule: vx(e, t),
		rows: a,
		summaryCall: s
	};
}
// src/lib/components/ItemDetails.svelte
var bx = /* @__PURE__ */ G("<p class=\"presence-note svelte-bb734v\">This item has no model-call presence, so it has no location to reveal in Context River.</p>"), xx = /* @__PURE__ */ G("<p class=\"presence-note svelte-bb734v\"> </p>"), Sx = /* @__PURE__ */ G("<button type=\"button\">Reveal in River</button>"), Cx = /* @__PURE__ */ G("<button type=\"button\"> </button>"), wx = /* @__PURE__ */ G("<small class=\"svelte-bb734v\">Latest actual presence; not a newly pinned call.</small>"), Tx = /* @__PURE__ */ G("<small class=\"svelte-bb734v\"> </small>"), Ex = /* @__PURE__ */ G("<small class=\"svelte-bb734v\">Includes partial, heuristic or unavailable profile estimates.</small>"), e5 = /* @__PURE__ */ G("Started <a class=\"svelte-bb734v\"> </a>", 1), t5 = /* @__PURE__ */ G("<h4 class=\"svelte-bb734v\">Child session</h4> <p class=\"svelte-bb734v\"><!></p>", 1), n5 = /* @__PURE__ */ G("<p class=\"svelte-bb734v\"> </p>"), r5 = /* @__PURE__ */ G("<div><dt class=\"svelte-bb734v\"> </dt> <dd class=\"svelte-bb734v\"> </dd></div>"), i5 = /* @__PURE__ */ G("<p class=\"svelte-bb734v\"> </p> <!> <dl class=\"detail-rows compaction-rows svelte-bb734v\"></dl> <!>", 1), a5 = /* @__PURE__ */ G("<h4 class=\"svelte-bb734v\">Compaction</h4> <!> <!> <!>", 1), o5 = /* @__PURE__ */ G("<b class=\"svelte-bb734v\"> </b>"), s5 = /* @__PURE__ */ G("<li class=\"svelte-bb734v\"><!> <!></li>"), c5 = /* @__PURE__ */ G("<h4 class=\"svelte-bb734v\">Versions</h4> <ol class=\"versions svelte-bb734v\"></ol>", 1), l5 = /* @__PURE__ */ G("<!> <!>", 1), u5 = /* @__PURE__ */ G("<div class=\"lineage-actions svelte-bb734v\"><b>Lineage</b> <!></div>"), d5 = /* @__PURE__ */ G("<small class=\"metric-note\"> </small>"), f5 = /* @__PURE__ */ G(" <!>", 1), p5 = /* @__PURE__ */ G("<div><dt class=\"svelte-bb734v\">Selected estimate method</dt> <dd class=\"svelte-bb734v\"> </dd></div> <div><dt class=\"svelte-bb734v\">Selected estimate coverage</dt> <dd class=\"svelte-bb734v\"> </dd></div>", 1), m5 = /* @__PURE__ */ G("<p class=\"svelte-bb734v\">Unavailable</p>"), h5 = /* @__PURE__ */ G("<li><b> </b> </li>"), g5 = /* @__PURE__ */ G("<ul class=\"svelte-bb734v\"></ul>"), _5 = /* @__PURE__ */ G("<b> </b><!>", 1), v5 = /* @__PURE__ */ G("<b>Unrecognised diagnostic</b>. See the code in Technical identifiers.", 1), y5 = /* @__PURE__ */ G("<li><!></li>"), b5 = /* @__PURE__ */ G("<h4 class=\"svelte-bb734v\">Diagnostic explanations</h4> <ul class=\"diagnostics svelte-bb734v\"></ul>", 1), x5 = /* @__PURE__ */ G("<div><dt class=\"svelte-bb734v\">Estimate profile ID</dt> <dd class=\"svelte-bb734v\"><code class=\"svelte-bb734v\"> </code> <!></dd></div>"), S5 = /* @__PURE__ */ G("<div><dt class=\"svelte-bb734v\">Source record ID</dt> <dd class=\"svelte-bb734v\"><code class=\"svelte-bb734v\"> </code> <!></dd></div>"), C5 = /* @__PURE__ */ G("<div><dt class=\"svelte-bb734v\">Source tool-call ID</dt> <dd class=\"svelte-bb734v\"><code class=\"svelte-bb734v\"> </code> <!></dd></div>"), w5 = /* @__PURE__ */ G("<h4 class=\"svelte-bb734v\">Source metadata</h4> <ul class=\"svelte-bb734v\"></ul>", 1), T5 = /* @__PURE__ */ G("<li><code class=\"svelte-bb734v\"> </code></li>"), E5 = /* @__PURE__ */ G("<h4 class=\"svelte-bb734v\">Raw diagnostic codes</h4> <ul class=\"svelte-bb734v\"></ul>", 1), e7 = /* @__PURE__ */ G("<header class=\"item-identity svelte-bb734v\"><div class=\"svelte-bb734v\"><span class=\"svelte-bb734v\"> </span> <h3 id=\"selected-item-summary\" class=\"selected-item-summary svelte-bb734v\" tabindex=\"-1\"> </h3></div></header> <!> <!> <!> <!> <details class=\"svelte-bb734v\"><summary class=\"svelte-bb734v\">Content preview</summary> <!></details> <dl class=\"essential-metrics svelte-bb734v\"><div><dt class=\"svelte-bb734v\">Lifetime</dt> <dd class=\"svelte-bb734v\"><!></dd></div> <div><dt class=\"svelte-bb734v\"><!></dt> <dd class=\"svelte-bb734v\"> <!></dd></div> <div><dt class=\"svelte-bb734v\">Whole-session exposure<!></dt> <dd class=\"svelte-bb734v\"> <!> <!></dd></div></dl> <!> <!> <!> <!> <details class=\"item-diagnostics svelte-bb734v\"><summary class=\"svelte-bb734v\">Diagnostics</summary> <dl class=\"detail-rows svelte-bb734v\"><div><dt class=\"svelte-bb734v\">Estimate basis</dt> <dd class=\"svelte-bb734v\"><!> </dd></div> <div><dt class=\"svelte-bb734v\">Token coverage</dt> <dd class=\"svelte-bb734v\"> </dd></div> <div><dt class=\"svelte-bb734v\">Serialized diagnostic size</dt> <dd class=\"svelte-bb734v\"> </dd></div> <!></dl> <h4 class=\"svelte-bb734v\">Profile estimates</h4> <!> <!></details> <details class=\"technical-identifiers svelte-bb734v\"><summary class=\"svelte-bb734v\">Technical identifiers</summary> <dl class=\"identifier-list svelte-bb734v\"><!> <div><dt class=\"svelte-bb734v\">Context ID</dt> <dd class=\"svelte-bb734v\"><code class=\"svelte-bb734v\"> </code><!></dd></div> <!> <!></dl> <!> <!></details>", 1), t7 = /* @__PURE__ */ G("<p class=\"svelte-bb734v\">Select an item to inspect its context.</p>"), n7 = /* @__PURE__ */ G("<section class=\"item-details svelte-bb734v\" aria-live=\"polite\"><!></section>"), r7 = {
	hash: "svelte-bb734v",
	code: ".item-details.svelte-bb734v {color:var(--text);min-width:0;}.item-identity.svelte-bb734v {position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:4px 0 7px;background:var(--surface);}.item-identity.svelte-bb734v > div:where(.svelte-bb734v) {display:grid;min-width:0;gap:5px;}.item-identity.svelte-bb734v span:where(.svelte-bb734v) {display:inline-block;color:var(--text);border:1px solid var(--separator);border-radius:999px;padding:2px 7px;font-size:var(--text-sm);}h3.svelte-bb734v {color:var(--text-strong);font-size:var(--text-lg);margin:0 0 6px;overflow-wrap:anywhere;}h3.svelte-bb734v:focus {outline:2px solid var(--accent);outline-offset:2px;}a.svelte-bb734v {color:var(--accent);}h4.svelte-bb734v {margin:11px 0 4px;color:var(--text);font-size:var(--text-sm);}.presence-note.svelte-bb734v {color:var(--secondary);font-size:var(--text-sm);}details.svelte-bb734v {margin-top:10px;}summary.svelte-bb734v {color:var(--text);cursor:pointer;}.essential-metrics.svelte-bb734v,\n  .detail-rows.svelte-bb734v {display:grid;grid-template-columns:minmax(0, 1fr);gap:7px 14px;margin:10px 0 0;}dt.svelte-bb734v {color:var(--secondary);font-size:var(--text-sm);}dd.svelte-bb734v {margin:1px 0 0;overflow-wrap:anywhere;color:var(--text);}.essential-metrics.svelte-bb734v dd:where(.svelte-bb734v) small:where(.svelte-bb734v) {display:block;margin-top:2px;color:var(--secondary);font-size:var(--text-sm);}.versions.svelte-bb734v {display:grid;gap:6px;margin:0;padding:0;list-style:none;font-size:var(--text-sm);}.versions.svelte-bb734v li:where(.svelte-bb734v) {display:grid;justify-items:start;gap:2px;}.versions.svelte-bb734v b:where(.svelte-bb734v) {font-weight:600;}.versions.svelte-bb734v small:where(.svelte-bb734v) {color:var(--secondary);overflow-wrap:anywhere;}.lineage-actions.svelte-bb734v {display:grid;grid-template-columns:minmax(0, 1fr);gap:7px;margin-top:10px;}.diagnostics.svelte-bb734v,\n  .item-diagnostics.svelte-bb734v ul:where(.svelte-bb734v),\n  .technical-identifiers.svelte-bb734v ul:where(.svelte-bb734v) {margin:4px 0 0;padding-left:18px;overflow-wrap:anywhere;font-size:var(--text-sm);}.identifier-list.svelte-bb734v {display:grid;gap:7px;margin:8px 0 0;}.identifier-list.svelte-bb734v dd:where(.svelte-bb734v) {display:grid;justify-items:start;gap:4px;}code.svelte-bb734v {color:var(--secondary);overflow-wrap:anywhere;user-select:all;}.technical-identifiers.svelte-bb734v code:where(.svelte-bb734v) {display:block;}p.svelte-bb734v {margin:8px 0 0;}"
};
function i7(e, t) {
	dt(t, !0), Eu(e, r7);
	let n = () => gf(a, "$threadLabels", r), [r, i] = _f(), { labels: a } = Sf(), o = (...e) => wf(rg(...e), n()), s = Z(t, "sections", 23, tp), c = Z(t, "onInspectCall", 3, () => {}), l = Z(t, "callIndex", 3, null), u = Z(t, "pinnedCallIndex", 3, null), d = Z(t, "onSelectItem", 3, () => {}), f = Z(t, "onRevealInRiver", 3, () => {}), p = Z(t, "sessions", 19, () => []), h = /* @__PURE__ */ F(() => t.item && t.item.metadata.childSession || null), g = /* @__PURE__ */ F(() => U(h) ? p().find((e) => e.id === U(h)) : void 0), _ = /* @__PURE__ */ F(() => t.item ? t.indexed.compactionBySourceId.get(t.item.id) ?? [] : []), v = /* @__PURE__ */ F(() => t.item ? p0(t.indexed, t.item.id) : null), y = /* @__PURE__ */ F(() => U(v) ? yx(U(v), t.indexed.analysis.session.source, t.indexed.callByIndex) : null), b = /* @__PURE__ */ F(() => t.item ? t.indexed.compactionsByRetainedId.get(t.item.id) ?? [] : []), x = /* @__PURE__ */ F(() => t.item ? (t.indexed.incomingLineage.get(t.item.id) ?? []).map((e) => e.from) : []), S = /* @__PURE__ */ F(() => t.item ? (t.indexed.outgoingLineage.get(t.item.id) ?? []).map((e) => e.to) : []), C = /* @__PURE__ */ F(() => t.item ? t.indexed.versionByItemId.get(t.item.id) ?? null : null), w = /* @__PURE__ */ F(() => t.item && U(C) ? c0(t.indexed.itemById, t.indexed.versionByItemId, t.item.id) : []), T = /* @__PURE__ */ F(() => t.indexed.analysis.modelCalls.length), ee = /* @__PURE__ */ F(() => l() === null ? null : t.indexed.callByIndex.get(l()) ?? null), E = /* @__PURE__ */ F(() => u() === null ? null : t.indexed.callByIndex.get(u()) ?? null), D = /* @__PURE__ */ F(() => t.item !== null && U(E) !== null && !U(E).contextItemIds.includes(t.item.id)), O = /* @__PURE__ */ F(() => t.item?.presence.length ? t.indexed.callByIndex.get(t.item.presence[0].startCall) ?? null : null), te = /* @__PURE__ */ F(() => t.item && t.item.presence.length > 0 ? t.indexed.callByIndex.get(t.item.lastModelCall) ?? null : null), k = /* @__PURE__ */ F(() => U(ee) && U(ee).contextItemIds.includes(t.item?.id ?? "") ? U(ee) : u() === null ? U(te) : null), A = /* @__PURE__ */ F(() => U(ee) === null && U(k) !== null), ne = /* @__PURE__ */ F(() => t.item && U(k) ? t.item.tokenEstimates.find((e) => e.profileId === U(k)?.tokenizationProfileId) : void 0), re = /* @__PURE__ */ F(() => U(ne) ? t.indexed.analysis.tokenAnalysis.profiles.find((e) => e.id === U(ne).profileId) ?? null : null), ie = /* @__PURE__ */ F(() => s().expandedPreview);
	function ae() {
		L(ie, !U(ie)), s().expandedPreview = U(ie);
	}
	let oe = /* @__PURE__ */ F(() => [...new Set(t.item?.tokenEstimates.flatMap((e) => e.noteCodes) ?? [])]);
	function se(e) {
		return o(t.indexed.itemById.get(e), e);
	}
	function ce(e, n) {
		return `Version ${n} · ${Tm(e.presence)} · ${Q(function(e) {
			let n = t.indexed.callByIndex.get(e.firstModelCall)?.tokenizationProfileId ?? "";
			return t.indexed.itemEstimateByProfile.get(e.id)?.get(n)?.tokens ?? null;
		}(e))} tokens`;
	}
	var le = n7(), ue = R(le), de = (e) => {
		var n = e7(), r = z(n), i = R(r), a = R(i), l = B(a), p = B(V(a, 2), !0);
		N(i), N(r);
		var ee = V(r, 2), te = (e) => {
			K(e, bx());
		}, le = (e) => {
			var t = xx(), n = B(t);
			H(() => q(n, `This item is not present at pinned call ${U(E).index ?? ""}. Its inspector remains selected.`)), K(e, t);
		};
		J(ee, (e) => {
			t.item.presence.length === 0 ? e(te) : U(D) && U(E) && e(le, 1);
		});
		var ue = V(ee, 2), de = (e) => {
			var n = Sx();
			W("click", n, () => f()(t.item.id)), K(e, n);
		};
		J(ue, (e) => {
			t.item.presence.length > 0 && e(de);
		});
		var fe = V(ue, 2), j = (e) => {
			var t = Cx(), n = B(t);
			H(() => q(n, `Go to first appearance · ${U(O).index ?? ""}`)), W("click", t, () => c()(U(O).index)), K(e, t);
		};
		J(fe, (e) => {
			U(O) && U(O).index !== u() && e(j);
		});
		var pe = V(fe, 2), me = (e) => {
			var t = xx(), n = B(t);
			H((e) => q(n, `Estimate: ${U(ne).coverage ?? ""} · ${e ?? ""}`), [() => Tp(U(ne).method)]), K(e, t);
		};
		J(pe, (e) => {
			U(ne) && (U(ne).coverage !== "complete" || U(ne).method === "characterHeuristic") && e(me);
		});
		var he = V(pe, 2);
		nu(V(R(he), 2), () => JSON.stringify([t.sessionId ?? t.indexed.analysis.session.id, t.item.id]), (e) => {
			{
				let n = /* @__PURE__ */ F(() => t.sessionId ?? t.indexed.analysis.session.id);
				ox(e, {
					get preview() {
						return t.item.preview;
					},
					get itemId() {
						return t.item.id;
					},
					get sessionId() {
						return U(n);
					},
					get loadItemContent() {
						return t.loadItemContent;
					},
					get legacyExpanded() {
						return U(ie);
					},
					onToggleLegacy: ae
				});
			}
		}), N(he), ed(he, (e, t) => np?.(e, t), () => ({
			state: s(),
			key: "preview"
		}));
		var M = V(he, 2), ge = R(M), _e = V(R(ge), 2), ye = R(_e), be = (e) => {
			K(e, vl("No model-call presence"));
		}, xe = (e) => {
			var n = vl();
			H((e, t, r, i) => q(n, `${e ?? ""} · present in ${t ?? ""} of
            ${r ?? ""} calls (${i ?? ""} ranges)`), [
				() => Tm(t.item.presence),
				() => Q(S1(t.item)),
				() => Q(U(T)),
				() => Q(t.item.presence.length)
			]), K(e, n);
		};
		J(ye, (e) => {
			t.item.presence.length === 0 ? e(be) : e(xe, -1);
		}), N(_e), N(ge);
		var Se = V(ge, 2), Ce = R(Se), we = R(Ce), Te = (e) => {
			var t = vl();
			H(() => q(t, u() === null ? U(A) ? "Tokens at last included call" : "Tokens at call" : "Tokens at pinned call")), K(e, t);
		}, Ee = (e) => {
			K(e, vl("Tokens at pinned call · unavailable"));
		}, et = (e) => {
			K(e, vl("Tokens at last included call · unavailable"));
		};
		J(we, (e) => {
			U(k) && U(ne) ? e(Te) : u() === null ? e(et, -1) : e(Ee, 1);
		}), N(Ce);
		var tt = V(Ce, 2), nt = R(tt), rt = V(nt), it = (e) => {
			K(e, wx());
		};
		J(rt, (e) => {
			U(A) && e(it);
		}), N(tt), N(Se);
		var at = V(Se, 2), ot = R(at), st = V(R(ot));
		{
			let e = /* @__PURE__ */ F(() => `item-exposure-note-${t.item.id}`);
			tm(st, {
				get id() {
					return U(e);
				},
				label: "About whole-session exposure",
				children: (e, t) => {
					ve(), K(e, vl("Estimated tokens for this item summed across every call it appears in, in token-turns.\n            This measures context exposure, not usage or cost."));
				},
				$$slots: { default: !0 }
			});
		}
		N(ot);
		var ct = V(ot, 2), P = R(ct), lt = V(P), ut = (e) => {
			var n = Tx(), r = B(n);
			H((e) => q(r, `Partial exposure · ${e ?? ""} calls covered`), [() => ah(t.item.tokenTurnsCoverage.coveredCalls, t.item.tokenTurnsCoverage.totalCalls)]), K(e, n);
		};
		J(lt, (e) => {
			t.item.tokenTurnsCoverage.coveredCalls < t.item.tokenTurnsCoverage.totalCalls && e(ut);
		});
		var dt = V(lt, 2), ft = (e) => {
			K(e, Ex());
		}, pt = /* @__PURE__ */ F(() => t.item.tokenEstimates.some((e) => e.coverage !== "complete" || e.method === "characterHeuristic"));
		J(dt, (e) => {
			U(pt) && e(ft);
		}), N(ct), N(at), N(M);
		var mt = V(M, 2), ht = (e) => {
			var t = t5(), n = V(z(t), 2), r = R(n), i = (e) => {
				var t = e5(), n = V(z(t)), r = B(n, !0);
				H((e) => {
					X(n, "href", e), q(r, U(g).displayName);
				}, [() => px(U(g).id)]), K(e, t);
			}, a = (e) => {
				K(e, vl("Started a child session that is not listed."));
			};
			J(r, (e) => {
				U(g) ? e(i) : e(a, -1);
			}), N(n), K(e, t);
		};
		J(mt, (e) => {
			U(h) && e(ht);
		});
		var gt = V(mt, 2), _t = (e) => {
			var t = a5(), n = V(z(t), 2), r = (e) => {
				var t = n5(), n = B(t);
				H((e) => q(n, `Removed at the compaction before call ${e ?? ""}.`), [() => U(_).map((e) => e.beforeModelCall).join(", ")]), K(e, t);
			};
			J(n, (e) => {
				U(_).length > 0 && e(r);
			});
			var i = V(n, 2), a = (e) => {
				var t = n5(), n = B(t);
				H((e) => q(n, `Retained unchanged through compaction before call ${e ?? ""}.`), [() => U(b).map((e) => e.beforeModelCall).join(", ")]), K(e, t);
			};
			J(i, (e) => {
				U(b).length > 0 && e(a);
			});
			var o = V(i, 2), s = (e) => {
				var t = i5(), n = z(t), r = B(n), i = V(n, 2), a = (e) => {
					var t = n5(), n = B(t, !0);
					H(() => q(n, U(y).rule)), K(e, t);
				};
				J(i, (e) => {
					U(y).rule && e(a);
				});
				var o = V(i, 2);
				Y(o, 21, () => U(y).rows, (e) => e.label, (e, t) => {
					var n = r5(), r = R(n), i = B(r, !0), a = B(V(r, 2), !0);
					N(n), H(() => {
						q(i, U(t).label), q(a, U(t).value);
					}), K(e, n);
				}), N(o);
				var s = V(o, 2), l = (e) => {
					let t = /* @__PURE__ */ F(() => U(y).summaryCall);
					var n = Cx(), r = B(n);
					H(() => q(r, `Inspect the compaction's call (${U(t).index ?? ""})`)), W("click", n, () => c()(U(t).index)), K(e, n);
				};
				J(s, (e) => {
					U(y).summaryCall && e(l);
				}), H((e) => q(r, `Replaces ${e ?? ""}
          ${U(v).sourceItemIds.length === 1 ? "item" : "items"} removed at the compaction
          before call ${U(v).beforeModelCall ?? ""}.`), [() => Q(U(v).sourceItemIds.length)]), K(e, t);
			};
			J(o, (e) => {
				U(v) && U(y) && e(s);
			}), K(e, t);
		};
		J(gt, (e) => {
			(U(_).length > 0 || U(b).length > 0 || U(v)) && e(_t);
		});
		var vt = V(gt, 2), bt = (e) => {
			var n = c5(), r = V(z(n), 2);
			Y(r, 23, () => U(w), (e) => e.id, (e, n, r) => {
				var i = s5(), a = R(i), o = (e) => {
					var t = o5(), i = B(t);
					H((e) => q(i, `${e ?? ""} · this version`), [() => ce(U(n), U(r) + 1)]), K(e, t);
				}, s = (e) => {
					var t = Cx(), i = B(t, !0);
					H((e) => q(i, e), [() => ce(U(n), U(r) + 1)]), W("click", t, () => d()(U(n).id)), K(e, t);
				};
				J(a, (e) => {
					U(n).id === t.item.id ? e(o) : e(s, -1);
				});
				var c = V(a, 2), l = (e) => {
					var r = Tx(), i = B(r);
					H((e) => q(i, `Call ${U(n).firstModelCall ?? ""}: ${e ?? ""}`), [() => u0(t.indexed.analysis.contextItems, t.indexed.versionByItemId, U(n).firstModelCall)]), K(e, r);
				};
				J(c, (e) => {
					U(r) > 0 && t.item.kind === "system" && e(l);
				}), N(i), K(e, i);
			}), N(r), K(e, n);
		};
		J(vt, (e) => {
			U(C) && e(bt);
		});
		var xt = V(vt, 2), St = (e) => {
			var n = u5();
			nu(V(R(n), 2), () => JSON.stringify([t.sessionId ?? t.indexed.analysis.session.id, t.item.id]), (e) => {
				var t = l5(), n = z(t);
				{
					let e = /* @__PURE__ */ F(() => U(v) ? "Replaced items" : "Predecessors");
					fx(n, {
						get label() {
							return U(e);
						},
						direction: "predecessor",
						get ids() {
							return U(x);
						},
						itemLabel: se,
						get onSelectItem() {
							return d();
						}
					});
				}
				fx(V(n, 2), {
					label: "Successors",
					direction: "successor",
					get ids() {
						return U(S);
					},
					itemLabel: se,
					get onSelectItem() {
						return d();
					}
				}), K(e, t);
			}), N(n), K(e, n);
		};
		J(xt, (e) => {
			(U(x).length > 0 || U(S).length > 0) && e(St);
		});
		var Ct = V(xt, 2), wt = V(R(Ct), 2), Tt = R(wt), Et = V(R(Tt), 2), en = R(Et), tn = (e) => {
			var t = f5(), n = z(t), r = V(n), i = (e) => {
				var t = d5(), n = B(t, !0);
				H((e) => q(n, e), [() => Cp(U(re))]), K(e, t);
			}, a = /* @__PURE__ */ F(() => Cp(U(re)));
			J(r, (e) => {
				U(a) && e(i);
			}), H((e) => q(n, `${e ?? ""} · call ${U(k).index ?? ""} `), [() => U(re) ? `${U(re).provider} / ${U(re).model} · ${Tp(U(ne).method)}` : Tp(U(ne).method)]), K(e, t);
		}, nn = (e) => {
			var t = vl();
			H(() => q(t, `No applicable estimate at pinned call ${u() ?? ""}`)), K(e, t);
		}, rn = (e) => {
			K(e, vl("No applicable model-call estimate"));
		};
		J(en, (e) => {
			U(k) && U(ne) ? e(tn) : u() === null ? e(rn, -1) : e(nn, 1);
		});
		var an = V(en);
		N(Et), N(Tt);
		var on = V(Tt, 2), sn = B(V(R(on), 2));
		N(on);
		var cn = V(on, 2), ln = B(V(R(cn), 2), !0);
		N(cn);
		var un = V(cn, 2), dn = (e) => {
			var t = p5(), n = z(t), r = B(V(R(n), 2), !0);
			N(n);
			var i = V(n, 2), a = B(V(R(i), 2), !0);
			N(i), H(() => {
				q(r, U(ne).method), q(a, U(ne).coverage);
			}), K(e, t);
		};
		J(un, (e) => {
			U(ne) && e(dn);
		}), N(wt);
		var fn = V(wt, 4), pn = (e) => {
			K(e, m5());
		}, mn = (e) => {
			var n = g5();
			Y(n, 21, () => t.item.tokenEstimates, (e) => e.profileId, (e, t) => {
				var n = h5(), r = R(n), i = B(r, !0), a = V(r);
				N(n), H((e) => {
					q(i, U(t).profileId), q(a, ` · ${e ?? ""} tokens ·
              ${U(t).method ?? ""} · ${U(t).coverage ?? ""}`);
				}, [() => Q(U(t).tokens)]), K(e, n);
			}), N(n), K(e, n);
		};
		J(fn, (e) => {
			t.item.tokenEstimates.length === 0 ? e(pn) : e(mn, -1);
		});
		var hn = V(fn, 2), gn = (e) => {
			var t = b5(), n = V(z(t), 2);
			Y(n, 20, () => U(oe), (e) => e, (e, t) => {
				let n = /* @__PURE__ */ F(() => sg(t));
				var r = y5(), i = R(r), a = (e) => {
					var t = _5(), r = z(t), i = B(r, !0), a = V(r), o = (e) => {
						var t = vl();
						H(() => q(t, `– ${U(n).impact ?? ""}`)), K(e, t);
					};
					J(a, (e) => {
						U(n).impact && e(o);
					}), H(() => q(i, U(n).title)), K(e, t);
				}, o = (e) => {
					var t = v5();
					ve(), K(e, t);
				};
				J(i, (e) => {
					U(n) ? e(a) : e(o, -1);
				}), N(r), K(e, r);
			}), N(n), K(e, t);
		};
		J(hn, (e) => {
			U(oe).length > 0 && e(gn);
		}), N(Ct), ed(Ct, (e, t) => np?.(e, t), () => ({
			state: s(),
			key: "diagnostics"
		}));
		var _n = V(Ct, 2), vn = V(R(_n), 2), yn = R(vn), bn = (e) => {
			var t = x5(), n = V(R(t), 2), r = R(n), i = B(r, !0);
			ch(V(r, 2), {
				get value() {
					return U(ne).profileId;
				},
				label: "estimate profile ID"
			}), N(n), N(t), H(() => q(i, U(ne).profileId)), K(e, t);
		};
		J(yn, (e) => {
			U(ne) && e(bn);
		});
		var xn = V(yn, 2), Sn = V(R(xn), 2), Cn = R(Sn), wn = B(Cn, !0);
		ch(V(Cn), {
			get value() {
				return t.item.id;
			},
			label: "context ID"
		}), N(Sn), N(xn);
		var Tn = V(xn, 2), En = (e) => {
			var n = S5(), r = V(R(n), 2), i = R(r), a = B(i, !0);
			ch(V(i, 2), {
				get value() {
					return t.item.sourceRecordId;
				},
				label: "source record ID"
			}), N(r), N(n), H(() => q(a, t.item.sourceRecordId)), K(e, n);
		};
		J(Tn, (e) => {
			t.item.sourceRecordId && e(En);
		});
		var er = V(Tn, 2), tr = (e) => {
			var n = C5(), r = V(R(n), 2), i = R(r), a = B(i, !0);
			ch(V(i, 2), {
				get value() {
					return t.item.sourceToolCallId;
				},
				label: "source tool-call ID"
			}), N(r), N(n), H(() => q(a, t.item.sourceToolCallId)), K(e, n);
		};
		J(er, (e) => {
			t.item.sourceToolCallId && e(tr);
		}), N(vn);
		var nr = V(vn, 2), rr = (e) => {
			var n = w5(), r = V(z(n), 2);
			Y(r, 21, () => Object.entries(t.item.metadata), du, (e, t) => {
				let n = /* @__PURE__ */ yt(() => m(U(t), 2)), r = () => U(n)[0], i = () => U(n)[1];
				var a = h5(), o = R(a), s = B(o, !0), c = V(o);
				N(a), H(() => {
					q(s, r()), q(c, `: ${i() ?? ""}`);
				}), K(e, a);
			}), N(r), K(e, n);
		}, ir = /* @__PURE__ */ F(() => Object.keys(t.item.metadata).length > 0);
		J(nr, (e) => {
			U(ir) && e(rr);
		});
		var ar = V(nr, 2), or = (e) => {
			var t = E5(), n = V(z(t), 2);
			Y(n, 20, () => U(oe), (e) => e, (e, t) => {
				var n = T5(), r = B(R(n), !0);
				N(n), H(() => q(r, t)), K(e, n);
			}), N(n), K(e, t);
		};
		J(ar, (e) => {
			U(oe).length > 0 && e(or);
		}), N(_n), ed(_n, (e, t) => np?.(e, t), () => ({
			state: s(),
			key: "identifiers"
		})), H((e, n, r, i, a, o) => {
			q(l, `${e ?? ""}${U(C) ? ` · version ${U(C).number} of ${U(C).count}` : ""}`), q(p, n), q(nt, `${r ?? ""} `), q(P, `${i ?? ""} `), q(an, ` · ${U(ne)?.coverage ?? "unavailable" ?? ""}`), q(sn, `${a ?? ""}
            calls covered`), q(ln, o), q(wn, t.item.id);
		}, [
			() => eg(t.item.kind),
			() => o(t.item),
			() => U(ne) ? `${Q(U(ne).tokens)} · call ${U(k)?.index}` : "Unavailable",
			() => ih(t.item.tokenTurns),
			() => ah(t.item.tokenTurnsCoverage.coveredCalls, t.item.tokenTurnsCoverage.totalCalls),
			() => rh(t.item.displayWeight, "serializedBytes")
		]), K(e, n);
	}, fe = (e) => {
		K(e, t7());
	};
	J(ue, (e) => {
		t.item ? e(de) : e(fe, -1);
	}), N(le), K(e, le), ft(), i();
}
sl(["click"]);
// src/lib/components/Inspector.svelte
var a7 = /* @__PURE__ */ G("<section class=\"panel inspector-empty-prompt svelte-gu3dqx\"><div class=\"panel-head svelte-gu3dqx\"><div class=\"svelte-gu3dqx\"><h2 class=\"svelte-gu3dqx\">Inspect workspace details</h2></div></div> <p class=\"muted svelte-gu3dqx\">Select a call to inspect usage.</p> <p class=\"muted svelte-gu3dqx\">Select an item to inspect its context.</p></section>"), o7 = /* @__PURE__ */ G("<section class=\"panel svelte-gu3dqx\"><div class=\"panel-head svelte-gu3dqx\"><div class=\"svelte-gu3dqx\"><h2 class=\"svelte-gu3dqx\">Model call</h2></div> <button type=\"button\" class=\"panel-close svelte-gu3dqx\" aria-label=\"Close pinned call\">×</button></div> <!></section>"), s7 = /* @__PURE__ */ G("<section class=\"panel svelte-gu3dqx\"><div class=\"panel-head svelte-gu3dqx\"><div class=\"svelte-gu3dqx\"><h2 class=\"svelte-gu3dqx\">Context item</h2> <p class=\"svelte-gu3dqx\">Selected item</p></div> <button type=\"button\" class=\"panel-close svelte-gu3dqx\" aria-label=\"Close context item\">×</button></div> <!></section>"), c7 = /* @__PURE__ */ G("<p class=\"inspector-secondary-prompt muted svelte-gu3dqx\"> </p>"), l7 = /* @__PURE__ */ G("<p class=\"inspector-secondary-prompt muted svelte-gu3dqx\">Select an item to inspect its context.</p>"), u7 = /* @__PURE__ */ G("<!> <!> <!> <!>", 1), d7 = {
	hash: "svelte-gu3dqx",
	code: ".panel.svelte-gu3dqx {background:var(--surface);border:0;border-radius:var(--radius);padding:var(--panel-padding);margin-top:0;min-width:0;}.panel-head.svelte-gu3dqx {display:flex;justify-content:space-between;gap:16px;align-items:start;margin-bottom:10px;min-width:0;}.panel-head.svelte-gu3dqx > :where(.svelte-gu3dqx) {min-width:0;}.panel-head.svelte-gu3dqx p:where(.svelte-gu3dqx) {color:var(--secondary);margin:4px 0 0;font-size:var(--text-sm);}h2.svelte-gu3dqx {font-size:var(--text-lg);margin:0;}.inspector-empty-prompt.svelte-gu3dqx {display:flex;flex-wrap:wrap;gap:4px 12px;padding:0;background:transparent;}.inspector-empty-prompt.svelte-gu3dqx .panel-head:where(.svelte-gu3dqx) {display:none;}.inspector-empty-prompt.svelte-gu3dqx p:where(.svelte-gu3dqx) {margin:0;color:var(--secondary);font-size:var(--text-sm);}.panel-close.svelte-gu3dqx {flex-shrink:0;align-self:flex-start;font-size:18px;padding:1px 7px;}.inspector-secondary-prompt.svelte-gu3dqx {margin:0;padding:9px 11px;border:1px solid var(--separator);border-radius:var(--radius);background:var(--plot);font-size:var(--text-sm);}.muted.svelte-gu3dqx {color:var(--secondary);}"
};
function f7(e, t) {
	Eu(e, d7);
	let n = Z(t, "sessions", 19, () => []);
	var r = yl(), i = z(r), a = (e) => {
		K(e, a7());
	}, o = (e) => {
		var r = u7(), i = z(r), a = (e) => {
			var n = o7(), r = R(n), i = V(R(r), 2);
			N(r), x8(V(r, 2), {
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
			}), N(n), W("click", i, function(...e) {
				t.onClosePinnedCall?.apply(this, e);
			}), K(e, n);
		};
		J(i, (e) => {
			t.pinnedCall && e(a);
		});
		var o = V(i, 2), s = (e) => {
			var r = s7(), i = R(r), a = V(R(i), 2);
			N(i);
			var o = V(i, 2);
			{
				let e = /* @__PURE__ */ F(() => t.pinnedCallIndex ?? t.hoveredCallIndex);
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
						return U(e);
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
			N(r), W("click", a, function(...e) {
				t.onCloseItem?.apply(this, e);
			}), K(e, r);
		};
		J(o, (e) => {
			t.selectedItem && e(s);
		});
		var c = V(o, 2), l = (e) => {
			var n = c7(), r = B(n, !0);
			H(() => q(r, t.hasCalls ? "Select a call to inspect usage." : "No call usage is available in this session.")), K(e, n);
		};
		J(c, (e) => {
			t.pinnedCall || e(l);
		});
		var u = V(c, 2), d = (e) => {
			K(e, l7());
		};
		J(u, (e) => {
			t.selectedItem || e(d);
		}), K(e, r);
	};
	J(i, (e) => {
		!t.pinnedCall && !t.selectedItem ? e(a) : e(o, -1);
	}), K(e, r);
}
sl(["click"]);
// src/lib/components/ItemHoverCard.svelte
var p7 = /* @__PURE__ */ G("<p class=\"content-preview svelte-c2davt\"><!></p>"), m7 = /* @__PURE__ */ G("<p class=\"preview-note svelte-c2davt\">Preview truncated</p>"), h7 = /* @__PURE__ */ G("<p class=\"lineage svelte-c2davt\"> </p>"), g7 = /* @__PURE__ */ G("<section class=\"item-hover-card svelte-c2davt\"><header class=\"svelte-c2davt\"><span class=\"svelte-c2davt\"> </span><strong class=\"svelte-c2davt\"> </strong></header> <!> <!> <dl class=\"svelte-c2davt\"><div class=\"svelte-c2davt\"><dt class=\"svelte-c2davt\">Present</dt> <dd class=\"svelte-c2davt\"> </dd></div> <div class=\"svelte-c2davt\"><dt class=\"svelte-c2davt\">Lifetime</dt> <dd class=\"svelte-c2davt\"> </dd></div> <div class=\"svelte-c2davt\"><dt class=\"svelte-c2davt\">Serialized size</dt> <dd class=\"svelte-c2davt\"> </dd></div> <div class=\"svelte-c2davt\"><dt class=\"svelte-c2davt\">Calculated token-turns</dt> <dd class=\"svelte-c2davt\"> </dd></div> <div class=\"svelte-c2davt\"><dt class=\"svelte-c2davt\">Token coverage</dt> <dd class=\"svelte-c2davt\"> </dd></div></dl> <!></section>"), _7 = {
	hash: "svelte-c2davt",
	code: ".item-hover-card.svelte-c2davt {min-width:300px;max-width:360px;padding:10px;color:var(--text);background:var(--surface);border:1px solid var(--control-border);border-radius:var(--radius);box-shadow:0 10px 30px var(--shadow);}header.svelte-c2davt {display:flex;flex-direction:column;gap:4px;margin-bottom:10px;}header.svelte-c2davt span:where(.svelte-c2davt) {width:fit-content;color:var(--text);border:1px solid var(--separator);border-radius:999px;padding:2px 7px;font-size:var(--text-sm);}header.svelte-c2davt strong:where(.svelte-c2davt) {color:var(--text-strong);overflow-wrap:anywhere;}dl.svelte-c2davt {display:grid;grid-template-columns:repeat(2, minmax(120px, 1fr));gap:7px;margin:0;}dl.svelte-c2davt div:where(.svelte-c2davt) {background:var(--plot);border-radius:var(--control-radius);padding:6px 8px;}dt.svelte-c2davt {color:var(--secondary);font-size:var(--text-sm);}dd.svelte-c2davt {margin:1px 0 0;color:var(--text-strong);}p.svelte-c2davt {margin:9px 0 0;}.content-preview.svelte-c2davt {margin:0 0 9px;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--text);}.preview-note.svelte-c2davt {color:var(--secondary);font-size:var(--text-sm);}.lineage.svelte-c2davt {border-left:3px dashed var(--compaction);padding-left:8px;color:var(--compaction-text);}"
};
function v7(e, t) {
	dt(t, !0), Eu(e, _7);
	let n = () => gf(a, "$threadLabels", r), [r, i] = _f(), { labels: a } = Sf(), o = (...e) => wf(rg(...e), n()), s = /* @__PURE__ */ F(() => t.item ? t.indexed.compactionBySourceId.get(t.item.id) ?? [] : []), c = /* @__PURE__ */ F(() => t.item ? p0(t.indexed, t.item.id) : null), l = /* @__PURE__ */ F(() => U(s).length > 0 ? `Removed at the compaction before call ${U(s).map((e) => e.beforeModelCall).join(", ")}` : U(c) ? `Replaces ${$(U(c).sourceItemIds.length)} ${U(c).sourceItemIds.length === 1 ? "item" : "items"} removed at the compaction before call ${U(c).beforeModelCall}` : null);
	var u = yl(), d = z(u), f = (e) => {
		var n = g7(), r = R(n), i = R(r), a = B(i, !0), s = B(V(i), !0);
		N(r);
		var c = V(r, 2), u = (e) => {
			var n = p7();
			r6(R(n), { get text() {
				return t.item.preview.text;
			} }), N(n), K(e, n);
		};
		J(c, (e) => {
			t.item.preview?.text && e(u);
		});
		var d = V(c, 2), f = (e) => {
			K(e, m7());
		};
		J(d, (e) => {
			t.item.preview?.truncated && e(f);
		});
		var p = V(d, 2), m = R(p), h = B(V(R(m), 2));
		N(m);
		var g = V(m, 2), _ = B(V(R(g), 2));
		N(g);
		var v = V(g, 2), y = B(V(R(v), 2), !0);
		N(v);
		var b = V(v, 2), x = B(V(R(b), 2), !0);
		N(b);
		var S = V(b, 2), C = B(V(R(S), 2), !0);
		N(S), N(p);
		var w = V(p, 2), T = (e) => {
			var t = h7(), n = B(t, !0);
			H(() => q(n, U(l))), K(e, t);
		};
		J(w, (e) => {
			U(l) && e(T);
		}), N(n), H((e, r, i, o, c, l, u) => {
			X(n, "aria-label", e), q(a, r), q(s, i), q(h, `Calls ${t.item.firstModelCall ?? ""}–${t.item.lastModelCall ?? ""}`), q(_, `${o ?? ""} calls · ${t.item.presence.length ?? ""} range${t.item.presence.length === 1 ? "" : "s"}`), q(y, c), q(x, l), q(C, u);
		}, [
			() => `Context item ${o(t.item)}`,
			() => eg(t.item.kind),
			() => o(t.item),
			() => S1(t.item),
			() => rh(t.item.displayWeight, "serializedBytes"),
			() => ih(C1(t.item)),
			() => ah(t.item.tokenTurnsCoverage.coveredCalls, t.item.tokenTurnsCoverage.totalCalls)
		]), K(e, n);
	};
	J(d, (e) => {
		t.item && e(f);
	}), K(e, u), ft(), i();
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
var S7 = /* @__PURE__ */ G(": <b class=\"svelte-m8zdew\"> </b>", 1), C7 = /* @__PURE__ */ G("<span class=\"price-source svelte-m8zdew\"> <!>.</span>"), w7 = /* @__PURE__ */ G(" <!>", 1), T7 = /* @__PURE__ */ G("<b class=\"svelte-m8zdew\"> </b>"), E7 = /* @__PURE__ */ G("<small class=\"metric-note svelte-m8zdew\"> </small>"), e9 = /* @__PURE__ */ G("<div class=\"cost-metric svelte-m8zdew\"><span class=\"svelte-m8zdew\"> <!><!></span> <!> <!> <!></div>"), t9 = /* @__PURE__ */ G("<div class=\"compact-metrics svelte-m8zdew\"><span class=\"svelte-m8zdew\"> </span> <span class=\"svelte-m8zdew\"> </span> <span class=\"svelte-m8zdew\"> </span> <!></div>"), n9 = /* @__PURE__ */ G("<div class=\"primary-metrics svelte-m8zdew\"><div class=\"svelte-m8zdew\"><span class=\"svelte-m8zdew\">Model calls</span><b class=\"svelte-m8zdew\"> </b></div> <div class=\"svelte-m8zdew\"><span class=\"svelte-m8zdew\">Avg calls per user turn</span><b class=\"svelte-m8zdew\"> </b></div> <div class=\"svelte-m8zdew\"><span class=\"svelte-m8zdew\">Peak context</span> <b class=\"svelte-m8zdew\"> </b></div> <!></div>"), r9 = /* @__PURE__ */ G("<p><strong> </strong> <span class=\"svelte-m8zdew\"> </span></p>"), i9 = /* @__PURE__ */ G("<li class=\"svelte-m8zdew\"> </li>"), a9 = /* @__PURE__ */ G("<ul class=\"estimate-reasons svelte-m8zdew\"></ul>"), o9 = /* @__PURE__ */ G("<p class=\"estimate-lead svelte-m8zdew\"> </p> <!>", 1), s9 = /* @__PURE__ */ G("Not recorded<!>", 1), c9 = /* @__PURE__ */ G("<div class=\"title svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Title</dt> <dd class=\"svelte-m8zdew\"> </dd></div>"), l9 = /* @__PURE__ */ G("<span class=\"svelte-m8zdew\"> </span>"), u9 = /* @__PURE__ */ G("<button type=\"button\" class=\"maximum svelte-m8zdew\"> </button>"), d9 = /* @__PURE__ */ G("<td class=\"svelte-m8zdew\"><!></td>"), f9 = /* @__PURE__ */ G("<td class=\"svelte-m8zdew\"> </td><td class=\"svelte-m8zdew\"> </td><td class=\"svelte-m8zdew\"> </td> <!>", 1), p9 = /* @__PURE__ */ G("<td class=\"svelte-m8zdew\">Unavailable</td>"), m9 = /* @__PURE__ */ G("<th scope=\"col\" class=\"svelte-m8zdew\">Max</th>"), h9 = /* @__PURE__ */ G("Cost includes only fully priced turns and uses the low end of ranges.\n                        Subscription API equivalents are not charges. <span class=\"sample svelte-m8zdew\"> </span>", 1), g9 = /* @__PURE__ */ G("Elapsed time runs from the user request to the completed response, including\n                        tool work. Only turns with known times count. <span class=\"sample svelte-m8zdew\"> </span>", 1), _9 = /* @__PURE__ */ G("<div class=\"table-scroll svelte-m8zdew\" role=\"region\" aria-label=\"User turn statistics\" tabindex=\"0\"><table class=\"svelte-m8zdew\"><thead class=\"svelte-m8zdew\"><tr class=\"svelte-m8zdew\"><td class=\"svelte-m8zdew\"></td><th scope=\"col\" aria-label=\"Average\" class=\"svelte-m8zdew\"><span class=\"average svelte-m8zdew\">Average</span><span class=\"abbreviated svelte-m8zdew\">Avg</span></th><th scope=\"col\" class=\"svelte-m8zdew\">Median</th><th scope=\"col\" class=\"svelte-m8zdew\">P90</th><!></tr></thead><tbody class=\"svelte-m8zdew\"><tr class=\"svelte-m8zdew\"><th scope=\"row\" class=\"svelte-m8zdew\">Model calls</th><!></tr><tr class=\"svelte-m8zdew\"><th scope=\"row\" class=\"svelte-m8zdew\">Cost (USD)<!></th><!></tr><tr class=\"svelte-m8zdew\"><th scope=\"row\" class=\"svelte-m8zdew\">Elapsed time<!></th><!></tr></tbody></table></div>"), v9 = /* @__PURE__ */ G("<div><dt class=\"svelte-m8zdew\"> </dt> <dd class=\"svelte-m8zdew\"> <!></dd></div>"), y9 = /* @__PURE__ */ G("<div><dt class=\"svelte-m8zdew\"> </dt> <dd class=\"svelte-m8zdew\"> </dd></div>"), b9 = /* @__PURE__ */ G("<div><dt class=\"svelte-m8zdew\">Cache-write limits</dt> <dd class=\"svelte-m8zdew\">Some calls do not record cache writes, so a 0 for those calls may hide real writes.\n                See each call's audited policy.</dd></div>"), x9 = /* @__PURE__ */ G("<div><dt class=\"svelte-m8zdew\">Fallback code</dt> <dd class=\"svelte-m8zdew\"><code class=\"svelte-m8zdew\"> </code></dd></div>"), S9 = /* @__PURE__ */ G("<div><dt class=\"svelte-m8zdew\">Reconciliation (complete / comparable calls)</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div><dt class=\"svelte-m8zdew\">Residual median / maximum</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div><dt class=\"svelte-m8zdew\">Negative residual calls</dt> <dd class=\"svelte-m8zdew\"> </dd></div>", 1), C9 = /* @__PURE__ */ G("<div><dt class=\"svelte-m8zdew\">Calls where the estimate exceeds reported input</dt> <dd class=\"svelte-m8zdew\"> </dd></div>"), w9 = /* @__PURE__ */ G("<li> <!></li>"), T9 = /* @__PURE__ */ G("<h4 class=\"svelte-m8zdew\">Tokenization profiles</h4> <ul class=\"profiles svelte-m8zdew\"></ul>", 1), E9 = /* @__PURE__ */ G("<p class=\"svelte-m8zdew\">Child session of <a class=\"svelte-m8zdew\"> </a></p>"), eS = /* @__PURE__ */ G("<p class=\"svelte-m8zdew\">Forked from <a class=\"svelte-m8zdew\"> </a></p>"), tS = /* @__PURE__ */ G("<li><a class=\"svelte-m8zdew\"> </a></li>"), nS = /* @__PURE__ */ G("<details><summary class=\"disclosure svelte-m8zdew\"> </summary> <ul class=\"svelte-m8zdew\"></ul></details>"), rS = /* @__PURE__ */ G("<div class=\"session-relations svelte-m8zdew\"><!> <!> <!></div>"), iS = /* @__PURE__ */ G("<section class=\"summary svelte-m8zdew\" aria-label=\"Session summary\"><!> <!> <div class=\"session-status svelte-m8zdew\"><div> <!></div> <details class=\"session-details svelte-m8zdew\" id=\"session-details\"><summary class=\"disclosure svelte-m8zdew\" id=\"session-details-summary\">Session details</summary> <div class=\"detail-columns svelte-m8zdew\"><section><h3 class=\"svelte-m8zdew\">Usage breakdown</h3> <dl class=\"svelte-m8zdew\"><div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Input tokens<!></dt> <dd class=\"svelte-m8zdew\"> <!></dd></div> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Output tokens</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Reasoning tokens</dt> <dd class=\"svelte-m8zdew\"><!></dd></div> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Cache-read share<!></dt> <dd class=\"svelte-m8zdew\"><!></dd></div></dl></section> <section><h3 class=\"svelte-m8zdew\">Session metadata</h3> <dl class=\"svelte-m8zdew\"><div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Provider</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Model</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <!> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Working directory</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div class=\"svelte-m8zdew\"><dt class=\"svelte-m8zdew\">Compactions</dt> <dd class=\"svelte-m8zdew\"> </dd></div></dl></section> <section class=\"turn-stats svelte-m8zdew\"><h3 class=\"svelte-m8zdew\">Per user turn <!></h3> <!></section></div> <details class=\"diagnostics svelte-m8zdew\"><summary class=\"disclosure svelte-m8zdew\">Diagnostics</summary> <dl class=\"svelte-m8zdew\"><div><dt class=\"svelte-m8zdew\">Reported usage completeness</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div><dt class=\"svelte-m8zdew\">Usage policy coverage (complete / partial / missing / unsupported)</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <!> <!> <!> <!> <div><dt class=\"svelte-m8zdew\">Estimate coverage (complete / partial / unavailable)</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div><dt class=\"svelte-m8zdew\">Calculated token-turns</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <div><dt class=\"svelte-m8zdew\">Token-turn exposure coverage</dt> <dd class=\"svelte-m8zdew\"> </dd></div> <!> <div><dt class=\"svelte-m8zdew\">Tokenizer methods</dt> <dd class=\"svelte-m8zdew\"> </dd></div></dl> <!></details></details></div> <!></section>"), aS = {
	hash: "svelte-m8zdew",
	code: ".trace-notice.svelte-m8zdew {border-inline-start:2px solid var(--border);margin:0;padding:0.35rem 0.65rem;font-size:0.82rem;}.trace-notice.unreadable.svelte-m8zdew {border-inline-start-color:var(--warning);}.trace-notice.svelte-m8zdew span:where(.svelte-m8zdew) {display:block;}.session-relations.svelte-m8zdew {margin-top:8px;color:var(--secondary);font-size:13px;}.session-relations.svelte-m8zdew p:where(.svelte-m8zdew) {margin:0 0 4px;}.session-relations.svelte-m8zdew ul:where(.svelte-m8zdew) {margin:6px 0 0;padding-left:20px;}.session-relations.svelte-m8zdew a:where(.svelte-m8zdew) {color:var(--accent);}.summary.svelte-m8zdew {container-type:inline-size;margin-top:16px;min-width:0;}.compact-metrics.svelte-m8zdew {display:flex;flex-wrap:wrap;gap:2px 0;margin:0 0 4px;color:var(--text-strong);font-weight:600;font-variant-numeric:tabular-nums;}.cost-metric.svelte-m8zdew {overflow-wrap:anywhere;}.compact-metrics.svelte-m8zdew > span:where(.svelte-m8zdew)::after {content:'·';margin:0 6px;color:var(--secondary);font-weight:400;}.primary-metrics.svelte-m8zdew {display:grid;grid-template-columns:repeat(4, minmax(0, 1fr));gap:9px;}.primary-metrics.svelte-m8zdew > div:where(.svelte-m8zdew) {min-width:0;padding:8px 12px 8px 0;}.primary-metrics.svelte-m8zdew span:where(.svelte-m8zdew) {display:block;color:var(--secondary);font-size:var(--text-sm);}.primary-metrics.svelte-m8zdew b:where(.svelte-m8zdew) {display:block;color:var(--text-strong);margin-top:2px;overflow-wrap:anywhere;font-variant-numeric:tabular-nums;}.metric-note.svelte-m8zdew {display:block;color:var(--secondary);font-size:var(--text-sm);font-weight:normal;}.session-status.svelte-m8zdew {margin-top:8px;}.session-status.svelte-m8zdew::after {content:'';display:block;clear:both;}.estimate-level.svelte-m8zdew {float:left;display:inline-flex;align-items:center;margin:0 16px 0 0;color:var(--secondary);font-size:var(--text-md);}.estimate-level.good.svelte-m8zdew {color:var(--accent);}.estimate-level.partial.svelte-m8zdew {color:var(--warning);}.estimate-level.rough.svelte-m8zdew {color:var(--error);}.price-source.svelte-m8zdew {display:block;margin-top:6px;color:var(--secondary);}.estimate-lead.svelte-m8zdew {margin:0;}.estimate-reasons.svelte-m8zdew {margin:8px 0 0;padding-left:18px;}.estimate-reasons.svelte-m8zdew li:where(.svelte-m8zdew) + li:where(.svelte-m8zdew) {margin-top:4px;}.session-details.svelte-m8zdew {max-width:100%;color:var(--text);}.session-details.svelte-m8zdew > summary:where(.svelte-m8zdew) {float:left;}.profiles.svelte-m8zdew {color:var(--secondary);}summary.svelte-m8zdew {cursor:pointer;width:fit-content;}.turn-stats.svelte-m8zdew {grid-column:1 / -1;border-top:1px solid var(--separator);padding-top:15px;min-width:0;font-size:var(--text-sm);}.table-scroll.svelte-m8zdew {overflow-x:auto;}table.svelte-m8zdew {border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;}th.svelte-m8zdew {color:var(--secondary);font-weight:normal;}th.svelte-m8zdew,\n  td.svelte-m8zdew {text-align:left;padding:7px 3px 7px 0;white-space:nowrap;}th.svelte-m8zdew:last-child,\n  td.svelte-m8zdew:last-child {padding-right:0;}.abbreviated.svelte-m8zdew {display:none;}\n  @container (width < 40rem) {th.svelte-m8zdew,\n    td.svelte-m8zdew {padding-right:7px;}td.svelte-m8zdew,\n    .maximum.svelte-m8zdew {white-space:normal;}\n  }.maximum.svelte-m8zdew {background:none;border:0;padding:0;font:inherit;color:inherit;text-align:left;text-decoration:underline;text-underline-offset:3px;cursor:pointer;}.maximum.svelte-m8zdew:focus-visible {outline:2px solid currentColor;outline-offset:-1px;}tbody.svelte-m8zdew tr:where(.svelte-m8zdew) {border-top:1px solid var(--separator);}tbody.svelte-m8zdew tr:where(.svelte-m8zdew):last-child > :where(.svelte-m8zdew) {padding-bottom:5px;}thead.svelte-m8zdew th:where(.svelte-m8zdew) {padding-top:3px;font-weight:500;}h3.svelte-m8zdew span:where(.svelte-m8zdew) {margin-left:8px;font-weight:normal;font-size:var(--text-sm);color:var(--secondary);}.sample.svelte-m8zdew {display:block;margin-top:6px;}.detail-columns.svelte-m8zdew {clear:both;display:grid;grid-template-columns:minmax(0, 1fr);align-items:start;row-gap:18px;margin-top:10px;padding:16px;background:var(--surface);border:1px solid var(--separator);border-radius:var(--radius);}\n  @container (width < 23rem) {.detail-columns.svelte-m8zdew {padding-inline:8px;}.average.svelte-m8zdew {display:none;}.abbreviated.svelte-m8zdew {display:inline;}\n  }\n  @container (min-width: 40rem) {.detail-columns.svelte-m8zdew {grid-template-columns:repeat(2, minmax(0, 1fr));--field-spacing: 14px;}table.svelte-m8zdew {table-layout:fixed;}thead.svelte-m8zdew tr:where(.svelte-m8zdew) > :where(.svelte-m8zdew):nth-child(-n + 3) {width:25%;}th.svelte-m8zdew,\n    td.svelte-m8zdew {white-space:normal;overflow-wrap:anywhere;}\n  }.detail-columns.svelte-m8zdew dl:where(.svelte-m8zdew) {gap:12px 0;overflow-wrap:anywhere;}.detail-columns.svelte-m8zdew dl:where(.svelte-m8zdew) > div:where(.svelte-m8zdew) {padding-inline-end:var(--field-spacing, 6px);}.title.svelte-m8zdew {grid-column:1 / -1;}h3.svelte-m8zdew {margin:0 0 7px;color:var(--text);font-size:var(--text-md);}h4.svelte-m8zdew {margin:10px 0 4px;font-size:var(--text-sm);}dl.svelte-m8zdew {display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:6px 14px;margin:0;}dt.svelte-m8zdew {color:var(--secondary);font-size:var(--text-sm);}dd.svelte-m8zdew {margin:1px 0 0;overflow-wrap:anywhere;color:var(--text);}.diagnostics.svelte-m8zdew {margin-top:10px;padding:0 12px;}.diagnostics.svelte-m8zdew > dl:where(.svelte-m8zdew) {margin-top:8px;}.profiles.svelte-m8zdew {margin:0;padding-left:18px;font-size:var(--text-sm);overflow-wrap:anywhere;}code.svelte-m8zdew {overflow-wrap:anywhere;color:var(--secondary);}"
};
function oS(e, t) {
	let n = bl();
	dt(t, !0), Eu(e, aS);
	let r = (e) => {
		var t = e9(), n = R(t), r = R(n, !0), i = V(r), a = (e) => {
			var t = S7(), n = B(V(z(t)), !0);
			H(() => q(n, U(oe))), K(e, t);
		};
		J(i, (e) => {
			o() && e(a);
		}), tm(V(i), {
			id: "session-cost-note",
			label: "About session cost",
			children: (e, t) => {
				ve();
				var n = w7(), r = z(n), i = V(r), a = (e) => {
					var t = C7(), n = R(t), r = V(n), i = (e) => {
						var t = vl();
						H((e) => q(t, `, with corrections from model-prices ${e ?? ""}`), [() => U(ce).amendmentsImportedFrom.slice(0, 7)]), K(e, t);
					};
					J(r, (e) => {
						U(ce).amendmentsImportedFrom && e(i);
					}), ve(), N(t), H((e, t) => q(n, `Prices from models.dev ${e ?? ""} (${t ?? ""})`), [() => U(ce).modelsDevCommit.slice(0, 7), () => U(ce).modelsDevCommittedAt.slice(0, 10)]), K(e, t);
				};
				J(i, (e) => {
					U(ie).showPrices && e(a);
				}), H(() => q(r, `${U(ie).help ?? ""} `)), K(e, n);
			},
			$$slots: { default: !0 }
		}), N(n);
		var s = V(n, 2), c = (e) => {
			var t = T7(), n = B(t, !0);
			H(() => q(n, U(oe))), K(e, t);
		};
		J(s, (e) => {
			o() || e(c);
		});
		var l = V(s, 2), u = (e) => {
			var t = E7(), n = B(t, !0);
			H((e) => q(n, e), [() => [U(ae)?.note, U(se)].filter(Boolean).join(" · ")]), K(e, t);
		};
		J(l, (e) => {
			(U(se) || !o() && U(ae)) && e(u);
		});
		var d = V(l, 2), f = (e) => {
			var t = E7(), n = B(t, !0);
			H(() => q(n, U(ae).split)), K(e, t);
		};
		J(d, (e) => {
			U(ie).showSplit && U(ae)?.split && e(f);
		}), N(t), H(() => q(r, U(ie).label)), K(e, t);
	}, i = Z(t, "sessionId", 3, null), a = Z(t, "sessions", 19, () => []), o = Z(t, "compact", 3, !1), s = /* @__PURE__ */ F(() => a().find((e) => e.id === i())), c = /* @__PURE__ */ F(() => U(s)?.parentReference ? a().find((e) => e.id === U(s).parentReference) : void 0), l = /* @__PURE__ */ F(() => i() ? function(e, t) {
		return e.filter((e) => e.parentReference === t);
	}(a(), i()) : []), u = /* @__PURE__ */ F(() => U(s)?.forkedFromReference ? a().find((e) => e.id === U(s)?.forkedFromReference) : void 0), d = (e) => [
		e.displayName,
		e.subagentType,
		x7(e.startedAt)
	].filter(Boolean).join(" · "), p = /* @__PURE__ */ F(() => t.indexed.analysis), m = /* @__PURE__ */ F(() => U(p).session), h = /* @__PURE__ */ F(() => U(p).tokenAnalysis), g = /* @__PURE__ */ F(() => U(p).userTurnStats), _ = /* @__PURE__ */ F(() => U(g) && [
		U(g).calls,
		U(g).costUsd,
		U(g).elapsedMs
	].some((e) => e.max !== void 0)), v = /* @__PURE__ */ F(() => U(g) && `${$(U(g).calls.count)} ${U(g).calls.count === 1 ? "turn" : "turns"}`), y = (e) => e?.toLocaleString("en-AU", { maximumFractionDigits: 2 }) ?? "Unavailable", b = /* @__PURE__ */ F(() => y(U(g)?.calls.average ?? null)), x = /* @__PURE__ */ F(() => U(p).economics), S = /* @__PURE__ */ F(() => U(p).modelCalls.length - U(m).reportedUsageCoverage.failedAttemptCalls), C = /* @__PURE__ */ F(() => U(p).modelCalls.some(({ economics: e }) => e.policyId !== null && !e4(e.policyId))), w = /* @__PURE__ */ F(() => U(x).cacheReadRatio != null && U(x).cacheReadEligibleCalls < U(S)), T = /* @__PURE__ */ F(() => [...new Set(U(p).modelCalls.map((e) => e.provider).filter(Boolean))].join(", ") || "Unknown"), ee = /* @__PURE__ */ F(() => [...new Set(U(p).modelCalls.filter((e) => !e.usage.placeholder).map((e) => e.model).filter(Boolean))].join(", ") || "Unknown"), E = /* @__PURE__ */ F(() => U(h).itemEstimateCoverage), D = /* @__PURE__ */ F(() => T2(t.indexed)), O = /* @__PURE__ */ F(() => h2(U(p))), te = /* @__PURE__ */ F(() => d4(U(x).costBasis, U(m).source)), k = /* @__PURE__ */ F(() => U(p).modelCalls.some((e) => e.economics.cacheWriteStatus === "notRetainedByPi")), A = /* @__PURE__ */ F(() => U(m).reconciliationComparableCalls > 0), ne = /* @__PURE__ */ F(() => U(A) ? null : l2(t.indexed)), re = /* @__PURE__ */ F(() => U(m).costSummary), ie = /* @__PURE__ */ F(() => n3(U(m).source, U(p).modelCalls)), ae = /* @__PURE__ */ F(() => i3(U(re), U(ie).estimated)), oe = /* @__PURE__ */ F(() => function(e, t) {
		return e?.amount == null ? "Unknown" : `${e.value}${t ? " (Partial)" : ""}`;
	}(U(ae), U(re).unknownCalls > 0)), se = /* @__PURE__ */ F(() => a3(U(re))), ce = /* @__PURE__ */ F(() => U(re).priceData), le = /* @__PURE__ */ F(() => U(m).reportedCostTotal === null ? null : s3(U(m).reportedCostCoverage)), ue = /* @__PURE__ */ F(() => U(m).reportedPromptTokens === null ? null : s3(U(m).reportedUsageCoverage));
	var de = iS(), fe = R(de), j = (e) => {
		var t = t9(), n = R(t), i = B(n), a = V(n, 2), o = B(a), s = V(a, 2), c = B(s), l = V(s, 2);
		r(l), N(t), H((e, t) => {
			q(i, `${e ?? ""}
        ${U(p).modelCalls.length === 1 ? "call" : "calls"}`), q(o, `Avg calls per user turn: ${U(b) ?? ""}`), q(c, `Peak context: ${t ?? ""}`);
		}, [() => $(U(p).modelCalls.length), () => Q(U(m).peakCalculatedVisibleTokens)]), K(e, t);
	}, pe = (e) => {
		var t = n9(), n = R(t), i = B(V(R(n)), !0);
		N(n);
		var a = V(n, 2), o = B(V(R(a)), !0);
		N(a);
		var s = V(a, 2), c = B(V(R(s), 2), !0);
		N(s);
		var l = V(s, 2);
		r(l), N(t), H((e, t) => {
			q(i, e), q(o, U(b)), q(c, t);
		}, [() => $(U(p).modelCalls.length), () => U(m).peakCalculatedVisibleTokens === null ? "Unknown" : rh(U(m).peakCalculatedVisibleTokens, "calculatedTokens")]), K(e, t);
	};
	J(fe, (e) => {
		o() ? e(j) : e(pe, -1);
	});
	var me = V(fe, 2), he = (e) => {
		var t = r9();
		let n;
		var r = R(t), i = B(r, !0), a = B(V(r, 2), !0);
		N(t), H(() => {
			n = nd(t, 1, "trace-notice svelte-m8zdew", null, n, { unreadable: U(O).unreadable }), q(i, U(O).title), q(a, U(O).detail);
		}), K(e, t);
	};
	J(me, (e) => {
		U(O) && e(he);
	});
	var M = V(me, 2), ge = R(M), _e = R(ge, !0), ye = V(_e);
	{
		let e = /* @__PURE__ */ F(() => `Why are estimates ${U(D).level}?`);
		tm(ye, {
			id: "estimate-quality-note",
			get label() {
				return U(e);
			},
			children: (e, t) => {
				var n = o9(), r = z(n), i = B(r, !0), a = V(r, 2), o = (e) => {
					var t = a9();
					Y(t, 20, () => U(D).reasons, (e) => e, (e, t) => {
						var n = i9(), r = B(n, !0);
						H(() => q(r, t)), K(e, n);
					}), N(t), K(e, t);
				};
				J(a, (e) => {
					U(D).reasons.length > 0 && e(o);
				}), H(() => q(i, U(D).lead)), K(e, n);
			},
			$$slots: { default: !0 }
		});
	}
	N(ge);
	var be = V(ge, 2), xe = V(R(be), 2), Se = R(xe), Ce = V(R(Se), 2), we = R(Ce), Te = R(we);
	tm(V(R(Te)), {
		id: "input-tokens-note",
		label: "About input tokens",
		children: (e, t) => {
			ve(), K(e, vl("Input tokens summed over every call. Each call sends the whole context again, so\n                  most of these are cache reads."));
		},
		$$slots: { default: !0 }
	}), N(Te);
	var Ee = V(Te, 2), et = R(Ee), tt = V(et), nt = (e) => {
		var t = E7(), n = B(t, !0);
		H(() => q(n, U(ue))), K(e, t);
	};
	J(tt, (e) => {
		U(ue) && e(nt);
	}), N(Ee), N(we);
	var rt = V(we, 2), it = B(V(R(rt), 2), !0);
	N(rt);
	var at = V(rt, 2), ot = V(R(at), 2), st = R(ot), ct = (e) => {
		var t = s9();
		tm(V(z(t)), {
			id: "reasoning-tokens-note",
			label: "Why reasoning tokens are not recorded",
			children: (e, t) => {
				ve();
				var n = vl();
				H((e) => q(n, `${e ?? ""} does not record reasoning tokens separately for these
                    calls. Any reasoning is included in the output tokens.`), [() => g4(U(m).source)]), K(e, n);
			},
			$$slots: { default: !0 }
		}), K(e, t);
	}, P = (e) => {
		var t = vl();
		H((e) => q(t, e), [() => Q(U(m).reportedReasoningTokens)]), K(e, t);
	};
	J(st, (e) => {
		U(m).reportedReasoningTokens === null ? e(ct) : e(P, -1);
	}), N(ot), N(at);
	var lt = V(at, 2), ut = R(lt), pt = V(R(ut)), mt = (e) => {
		tm(e, {
			id: "cache-read-share-note",
			label: "About cache-read share",
			children: (e, t) => {
				ve();
				var n = w7(), r = z(n), i = V(r), a = (e) => {
					K(e, vl("Only calls with all three recorded input counters qualify."));
				}, o = (e) => {
					K(e, vl("The provider and API must also be supported."));
				}, s = (e) => {
					K(e, vl("Only matched traces record cache reads, not session totals."));
				}, c = (e) => {
					K(e, vl("Calls with positive cache writes are excluded."));
				};
				J(i, (e) => {
					U(m).source === "opencode" ? e(a) : U(m).source === "pi" ? e(o, 1) : U(m).source === "vscode-copilot" ? e(s, 2) : U(m).source === "codex" && e(c, 3);
				}), H((e) => q(r, `Cache reads as a share of input tokens, including cache writes. Calls included:
                    ${e ?? ""}. Failed
                    placeholders don’t count. Partial means some other calls lacked usable
                    measurements. `), [() => ah(U(x).cacheReadEligibleCalls, U(S))]), K(e, n);
			},
			$$slots: { default: !0 }
		});
	};
	J(pt, (e) => {
		U(C) || e(mt);
	}), N(ut);
	var ht = V(ut, 2), gt = R(ht), _t = (e) => {
		K(e, vl("Unsupported policy"));
	}, vt = (e) => {
		var t = vl();
		H((e) => q(t, `${e ?? ""}${U(w) ? " · Partial" : ""}`), [() => U(x).cacheReadRatio === 0 ? "0%" : nh(U(x).cacheReadRatio)]), K(e, t);
	};
	J(gt, (e) => {
		U(C) ? e(_t) : e(vt, -1);
	}), N(ht), N(lt), N(Ce), N(Se);
	var yt = V(Se, 2), bt = V(R(yt), 2), xt = R(bt), St = B(V(R(xt), 2));
	N(xt);
	var Ct = V(xt, 2), wt = B(V(R(Ct), 2), !0);
	N(Ct);
	var Tt = V(Ct, 2), Et = (e) => {
		var t = c9(), n = B(V(R(t), 2), !0);
		N(t), H(() => q(n, U(m).title)), K(e, t);
	};
	J(Tt, (e) => {
		U(m).title && e(Et);
	});
	var en = V(Tt, 2), tn = B(V(R(en), 2), !0);
	N(en);
	var nn = V(en, 2), rn = B(V(R(nn), 2), !0);
	N(nn), N(bt), N(yt);
	var an = V(yt, 2), on = R(an), sn = V(R(on)), cn = (e) => {
		var t = l9(), n = B(t);
		H(() => q(n, `· ${U(v) ?? ""}`)), K(e, t);
	};
	J(sn, (e) => {
		U(g) && e(cn);
	}), N(on);
	var ln = V(on, 2), un = (e) => {
		let r = (e, n = f, r = f, i = f) => {
			var a = yl(), o = z(a), s = (e) => {
				var a = f9(), o = z(a), s = B(o, !0), c = V(o), l = B(c, !0), u = V(c), d = B(u, !0), f = V(u, 2), p = (e) => {
					let a = /* @__PURE__ */ F(() => n().maxFirstCall), o = /* @__PURE__ */ F(() => Number.isFinite(n().max) ? n().max ?? null : null);
					var s = d9(), c = R(s), l = (e) => {
						var n = u9(), s = B(n, !0);
						H((e, t) => {
							X(n, "aria-label", e), q(s, t);
						}, [() => `Show turn with maximum ${i()}: ${r()(U(o))}`, () => r()(U(o))]), W("click", n, () => t.onInspectCall?.(U(a))), K(e, n);
					}, u = /* @__PURE__ */ F(() => U(o) !== null && t.onInspectCall && U(a) != null && Number.isSafeInteger(U(a)) && U(a) > 0 && t.indexed.callByIndex.has(U(a))), d = (e) => {
						var t = vl();
						H((e) => q(t, e), [() => r()(U(o))]), K(e, t);
					};
					J(c, (e) => {
						U(u) ? e(l) : e(d, -1);
					}), N(s), K(e, s);
				};
				J(f, (e) => {
					U(_) && e(p);
				}), H((e, t, n) => {
					q(s, e), q(l, t), q(d, n);
				}, [
					() => r()(n().average),
					() => r()(n().median),
					() => r()(n().p90)
				]), K(e, a);
			}, c = (e) => {
				var t = p9();
				H(() => X(t, "colspan", U(_) ? 4 : 3)), K(e, t);
			};
			J(o, (e) => {
				n().count ? e(s) : e(c, -1);
			}), K(e, a);
		};
		var i = _9(), a = R(i), o = R(a), s = R(o), c = V(R(s), 4), l = (e) => {
			K(e, m9());
		};
		J(c, (e) => {
			U(_) && e(l);
		}), N(s), N(o);
		var u = V(o), d = R(u);
		r(V(R(d)), () => U(g).calls, () => y, () => "model calls"), N(d);
		var p = V(d), m = R(p);
		tm(V(R(m)), {
			id: "turn-cost-note",
			label: "About cost per user turn",
			children: (e, t) => {
				ve();
				var n = h9(), r = B(V(z(n)));
				H((e) => q(r, `Cost available for ${e ?? ""} of ${U(v) ?? ""}.`), [() => $(U(g).costUsd.count)]), K(e, n);
			},
			$$slots: { default: !0 }
		}), N(m), r(V(m), () => U(g).costUsd, () => th, () => "cost (USD)"), N(p);
		var h = V(p), b = R(h);
		tm(V(R(b)), {
			id: "turn-time-note",
			label: "About elapsed time per user turn",
			children: (e, t) => {
				ve();
				var n = g9(), r = B(V(z(n)));
				H((e, t) => q(r, `Elapsed time available for ${e ?? ""} of ${U(v) ?? ""}
                          (${t ?? ""} estimated).`), [() => $(U(g).elapsedMs.count), () => $(U(g).estimatedTimes)]), K(e, n);
			},
			$$slots: { default: !0 }
		}), N(b), r(V(b), () => U(g).elapsedMs, () => e6, () => "elapsed time"), N(h), N(u), N(a), N(i), H(() => X(a, "aria-labelledby", n)), K(e, i);
	}, dn = (e) => {
		var t = vl();
		H(() => q(t, U(g) ? "No user-started turns." : "User turn statistics unavailable for this analysis.")), K(e, t);
	};
	J(ln, (e) => {
		U(g) && U(g).calls.count ? e(un) : e(dn, -1);
	}), N(an), N(xe);
	var fn = V(xe, 2), pn = V(R(fn), 2), mn = R(pn), hn = B(V(R(mn), 2), !0);
	N(mn);
	var gn = V(mn, 2), _n = B(V(R(gn), 2));
	N(gn);
	var vn = V(gn, 2), yn = (e) => {
		var t = v9(), n = R(t), r = B(n), i = V(n, 2), a = R(i), o = V(a), s = (e) => {
			var t = E7(), n = B(t, !0);
			H(() => q(n, U(le))), K(e, t);
		};
		J(o, (e) => {
			U(le) && e(s);
		}), N(i), N(t), H((e, t) => {
			q(r, `Cost recorded by ${e ?? ""} (USD)`), q(a, `${t ?? ""} `);
		}, [() => g4(U(m).source), () => th(U(m).reportedCostTotal)]), K(e, t);
	};
	J(vn, (e) => {
		U(m).reportedCostTotal !== null && e(yn);
	});
	var bn = V(vn, 2), xn = (e) => {
		var t = y9(), n = R(t), r = B(n), i = B(V(n, 2));
		N(t), H((e, t, n, a) => {
			q(r, `${U(te).label ?? ""} component coverage (complete / partial / missing / unsupported)`), q(i, `${e ?? ""} complete ·
                ${t ?? ""} partial ·
                ${n ?? ""} missing ·
                ${a ?? ""} unsupported`);
		}, [
			() => $(U(x).costCompleteness.complete),
			() => $(U(x).costCompleteness.partial),
			() => $(U(x).costCompleteness.missing),
			() => $(U(x).costCompleteness.unsupported)
		]), K(e, t);
	};
	J(bn, (e) => {
		U(m).recordsCostComponents !== !1 && U(m).source !== "copilot" && e(xn);
	});
	var Sn = V(bn, 2), Cn = (e) => {
		K(e, b9());
	};
	J(Sn, (e) => {
		U(k) && e(Cn);
	});
	var wn = V(Sn, 2), Tn = (e) => {
		var t = x9(), n = V(R(t), 2), r = B(R(n), !0);
		N(n), N(t), H(() => q(r, U(h).fallbackReason)), K(e, t);
	};
	J(wn, (e) => {
		U(h).fallbackReason && e(Tn);
	});
	var En = V(wn, 2), er = B(V(R(En), 2));
	N(En);
	var tr = V(En, 2), nr = B(V(R(tr), 2), !0);
	N(tr);
	var rr = V(tr, 2), ir = B(V(R(rr), 2), !0);
	N(rr);
	var ar = V(rr, 2), or = (e) => {
		var t = S9(), n = z(t), r = B(V(R(n), 2));
		N(n);
		var i = V(n, 2), a = B(V(R(i), 2));
		N(i);
		var o = V(i, 2), s = B(V(R(o), 2), !0);
		N(o), H((e, t, n, i, o) => {
			q(r, `${e ?? ""} /
                ${t ?? ""}`), q(a, `${n ?? ""} /
                ${i ?? ""}`), q(s, o);
		}, [
			() => $(U(m).reconciliationCompleteCalls),
			() => $(U(m).reconciliationComparableCalls),
			() => nh(U(m).medianAbsoluteResidualPercent),
			() => nh(U(m).maximumAbsoluteResidualPercent),
			() => $(U(m).negativeResidualCalls)
		]), K(e, t);
	}, sr = (e) => {
		var t = C9(), n = B(V(R(t), 2), !0);
		N(t), H((e) => q(n, e), [() => $(U(ne).estimateAboveReportedCalls)]), K(e, t);
	};
	J(ar, (e) => {
		U(A) ? e(or) : U(ne) && e(sr, 1);
	});
	var cr = V(ar, 2), lr = B(V(R(cr), 2), !0);
	N(cr), N(pn);
	var ur = V(pn, 2), dr = (e) => {
		var t = T9(), n = V(z(t), 2);
		Y(n, 21, () => U(h).profiles, (e) => e.id, (e, t) => {
			var n = w9(), r = R(n), i = V(r), a = (e) => {
				var n = vl();
				H(() => q(n, `· ${U(t).api ?? ""}`)), K(e, n);
			};
			J(i, (e) => {
				U(t).api && e(a);
			}), N(n), H(() => q(r, `${U(t).provider ?? ""} / ${U(t).model ?? ""} · ${U(t).method ?? ""} · ${U(t).tokenizerFamily ?? ""}
                (v${U(t).version ?? ""})`)), K(e, n);
		}), N(n), K(e, t);
	};
	J(ur, (e) => {
		U(h).profiles.length > 0 && e(dr);
	}), N(fn), N(be), N(M);
	var fr = V(M, 2), pr = (e) => {
		var t = rS(), n = R(t), r = (e) => {
			var t = E9(), n = V(R(t)), r = B(n, !0);
			N(t), H((e) => {
				X(n, "href", e), q(r, U(c).displayName);
			}, [() => px(U(c).id, i())]), K(e, t);
		};
		J(n, (e) => {
			U(c) && i() && e(r);
		});
		var a = V(n, 2), o = (e) => {
			var t = eS(), n = V(R(t)), r = B(n, !0);
			N(t), H((e) => {
				X(n, "href", e), q(r, U(u).displayName);
			}, [() => px(U(u).id)]), K(e, t);
		};
		J(a, (e) => {
			U(u) && e(o);
		});
		var s = V(a, 2), f = (e) => {
			var t = nS(), n = R(t), r = B(n), i = V(n, 2);
			Y(i, 21, () => U(l), (e) => e.id, (e, t) => {
				var n = tS(), r = R(n), i = B(r, !0);
				N(n), H((e, t) => {
					X(r, "href", e), q(i, t);
				}, [() => px(U(t).id), () => d(U(t))]), K(e, n);
			}), N(i), N(t), H((e) => q(r, `${e ?? ""}
            ${U(l).length === 1 ? "child session" : "child sessions"}`), [() => $(U(l).length)]), K(e, t);
		};
		J(s, (e) => {
			U(l).length > 0 && e(f);
		}), N(t), K(e, t);
	};
	J(fr, (e) => {
		(U(c) || U(u) || U(l).length > 0) && e(pr);
	}), N(de), H((e, t, r, i, a, o, s, c, l, u, d, f, p, h) => {
		nd(ge, 1, `estimate-level ${U(D).level}`, "svelte-m8zdew"), q(_e, U(D).label), q(et, `${e ?? ""} `), q(it, t), q(St, `${U(T) ?? ""} · recorded by ${r ?? ""}`), q(wt, U(ee)), q(tn, U(m).workingDirectory ?? "Unknown"), q(rn, i), X(on, "id", n), q(hn, U(m).reportedUsageCompleteness), q(_n, `${a ?? ""} complete ·
              ${o ?? ""} partial ·
              ${s ?? ""} missing ·
              ${c ?? ""} unsupported`), q(er, `${l ?? ""} complete ·
              ${u ?? ""} partial ·
              ${d ?? ""} unavailable`), q(nr, f), q(ir, p), q(lr, h);
	}, [
		() => Q(U(m).reportedPromptTokens),
		() => Q(U(m).reportedCompletionTokens),
		() => g4(U(m).source),
		() => $(U(p).compactions.length),
		() => $(U(x).usageCompleteness.complete),
		() => $(U(x).usageCompleteness.partial),
		() => $(U(x).usageCompleteness.missing),
		() => $(U(x).usageCompleteness.unsupported),
		() => ah(U(E).completeItems, U(E).totalItems),
		() => $(U(E).partialItems),
		() => $(U(E).unavailableItems),
		() => Q(U(m).calculatedTokenTurns),
		() => ah(U(m).calculatedTokenTurnsCoverage.coveredCalls, U(m).calculatedTokenTurnsCoverage.totalCalls),
		() => Object.entries(U(h).tokenizerMethods).map(([e, t]) => `${e}: ${$(t)}`).join(" · ") || "None"
	]), K(e, de), ft();
}
sl(["click"]);
// src/lib/components/ChartHelp.svelte
var sS = /* @__PURE__ */ G("<h4 class=\"svelte-1f7lrk7\">System and tools</h4> <p class=\"svelte-1f7lrk7\">System instructions and tool declarations can change between calls. Their estimated sizes\n        cover those items, not the whole request. Session logs can omit them even when the request\n        includes them. Provider-reported input and cost remain independent totals.</p>", 1), cS = /* @__PURE__ */ G("<div class=\"chart-help svelte-1f7lrk7\"><button type=\"button\" class=\"help-trigger svelte-1f7lrk7\" aria-label=\"Chart help\" aria-controls=\"chart-help-popover\" title=\"Chart help\"><span class=\"long-label\">Chart help</span><span class=\"short-label\">?</span></button> <div id=\"chart-help-popover\" class=\"help-popover svelte-1f7lrk7\" role=\"group\" aria-labelledby=\"chart-help-title\"><div class=\"help-heading svelte-1f7lrk7\"><h3 id=\"chart-help-title\" class=\"svelte-1f7lrk7\">Chart help</h3> <button type=\"button\" class=\"help-close svelte-1f7lrk7\" aria-label=\"Close help\" title=\"Close (Esc)\">×</button></div> <h4 class=\"svelte-1f7lrk7\">Navigate the river</h4> <ul class=\"svelte-1f7lrk7\"><li class=\"svelte-1f7lrk7\">Drag across a range to zoom; scroll horizontally or Shift-drag to pan.</li> <li class=\"svelte-1f7lrk7\">Use pinch or modifier-wheel zoom; ordinary page scrolling remains available.</li> <li class=\"svelte-1f7lrk7\">Type a call number between the call buttons and press Enter to pin it without changing zoom.\n        Use <strong>Previous call</strong> and <strong>Next call</strong> to step one call at a\n        time, or <strong>First call</strong> and <strong>Latest call</strong> to jump to either end.\n        Use <strong>Previous turn</strong> and <strong>Next turn</strong>, Shift+← / Shift+→ or H /\n        L to move between recognised turns. Previous turn goes to the current turn’s start first.</li> <li class=\"svelte-1f7lrk7\">The lifespan list spans the full session; filter or search it to locate an item.</li> <li class=\"svelte-1f7lrk7\">Use Find in lifespans from Composition to open and focus a selected item's row.</li> <li class=\"svelte-1f7lrk7\">Escape closes this help first, then clears the selected item, the pin, and Fit all.</li></ul> <!> <p class=\"svelte-1f7lrk7\">Ticks on the call axis mark the first call of each recognised turn. Hover a tick for its\n      prompt. While any two ticks in view are too close together, only the pinned call’s turn keeps\n      its tick; zoom in to show the rest. A band under the call axis and faint lines through the\n      River mark the pinned call’s turn.</p> <h4 class=\"svelte-1f7lrk7\">Read the scale</h4> <p class=\"svelte-1f7lrk7\">Session scale keeps ribbon heights comparable across calls. Visible calls mode rescales to\n      visible columns and interpolated viewport edges, so heights can change while panning or\n      zooming. Cached tokens still occupy context capacity.</p></div></div>"), lS = {
	hash: "svelte-1f7lrk7",
	code: ".chart-help.svelte-1f7lrk7 {display:flex;align-items:center;gap:6px 12px;min-height:var(--toggle-height);color:var(--secondary);font-size:var(--text-sm);}.help-trigger.svelte-1f7lrk7 {cursor:pointer;padding:5px 8px;white-space:nowrap;border:1px solid var(--separator);border-radius:var(--control-radius);color:var(--text);background:var(--surface);font:inherit;}.help-trigger.svelte-1f7lrk7:hover {background:var(--surface-raised);}.help-heading.svelte-1f7lrk7 {display:flex;align-items:center;justify-content:space-between;gap:12px;}.help-heading.svelte-1f7lrk7 h3:where(.svelte-1f7lrk7) {margin:0;}.help-close.svelte-1f7lrk7 {display:inline-flex;align-items:center;justify-content:center;width:var(--control-size);height:var(--control-size);padding:0;font-size:18px;line-height:1;}.help-popover.svelte-1f7lrk7 {position:fixed;z-index:20;left:12px;top:12px;width:min(30rem, calc(100vw - 24px));max-height:min(70vh, calc(100vh - 24px));overflow:auto;overscroll-behavior:contain;padding:14px 16px;border:1px solid var(--control-border);border-radius:var(--radius);background:var(--surface);color:var(--text);box-shadow:0 12px 32px var(--shadow-strong);font-size:var(--text-md);}h3.svelte-1f7lrk7,\n  h4.svelte-1f7lrk7 {margin:0 0 6px;color:var(--text-strong);}h3.svelte-1f7lrk7 {font-size:var(--text-lg);}h4.svelte-1f7lrk7 {margin-top:12px;font-size:var(--text-sm);}p.svelte-1f7lrk7 {margin:5px 0;}ul.svelte-1f7lrk7 {margin:5px 0;padding-left:20px;}li.svelte-1f7lrk7 + li:where(.svelte-1f7lrk7) {margin-top:4px;}"
};
function uS(e, t) {
	dt(t, !0), Eu(e, lS);
	let n = Z(t, "isVisible", 3, !0), r = null, i = /* @__PURE__ */ I(null), a = /* @__PURE__ */ I(null), o = /* @__PURE__ */ I(null), s = /* @__PURE__ */ I(""), c = /* @__PURE__ */ I(!1);
	la(() => {
		n() || gc(() => u(!1));
	}), la(() => {
		t.hasSystemOrTools, l();
	});
	function l() {
		if (!U(c) || !U(i) || !U(a)) return;
		let e = U(i).closest(".session-view")?.getBoundingClientRect(), t = Math.max(0, e?.left ?? 0) + 12, n = Math.min(window.innerWidth, e?.right ?? window.innerWidth) - 12, r = Math.min(480, Math.max(0, n - t)), o = Math.min(U(a).scrollHeight, Math.max(0, window.innerHeight - 24)), l = U(i).getBoundingClientRect(), u = Math.max(t, Math.min(l.right - r, n - r)), d = l.bottom + 8, f = d + o <= window.innerHeight - 12 ? d : Math.max(12, l.top - o - 8);
		L(s, `left:${Math.round(u)}px;top:${Math.round(f)}px;width:${Math.round(r)}px;max-height:${Math.round(o)}px`);
	}
	function u(e = !0) {
		U(c) && (L(c, !1), e && U(i)?.focus());
	}
	la(() => {
		if (!U(c)) return;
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
	ol("resize", wr, l), ol("scroll", wr, l);
	var f = R(d);
	cf(f, (e) => L(i, e), () => U(i));
	var p = V(f, 2), m = R(p), h = V(R(m), 2);
	cf(h, (e) => L(o, e), () => U(o)), N(m);
	var g = V(m, 6), _ = (e) => {
		var t = sS();
		ve(2), K(e, t);
	};
	J(g, (e) => {
		t.hasSystemOrTools && e(_);
	}), ve(6), N(p), cf(p, (e) => L(a, e), () => U(a)), N(d), cf(d, (e) => r = e, () => r), H(() => {
		X(f, "aria-expanded", U(c)), X(p, "aria-hidden", !U(c)), X(p, "hidden", !U(c)), id(p, U(s));
	}), W("click", f, function() {
		U(c) ? u() : (L(c, !0), dc().then(() => U(o)?.focus({ preventScroll: !0 })));
	}), W("click", h, () => u()), K(e, d), ft();
}
sl(["click"]);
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
	let n = !1, r = ep(e), i = () => {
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
function vS(e = dc) {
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
var pC = /* @__PURE__ */ _l("<rect x=\"1\" y=\"1\" rx=\"4\" class=\"glyph-compaction svelte-1kmdkag\"></rect><text text-anchor=\"middle\" class=\"svelte-1kmdkag\">C</text>", 1), mC = /* @__PURE__ */ _l("<path class=\"glyph-target svelte-1kmdkag\"></path><text text-anchor=\"middle\" class=\"svelte-1kmdkag\">M</text>", 1), hC = /* @__PURE__ */ _l("<circle class=\"glyph-ratio svelte-1kmdkag\"></circle><text text-anchor=\"middle\" class=\"svelte-1kmdkag\"> </text>", 1), gC = /* @__PURE__ */ _l("<g><!></g>"), _C = /* @__PURE__ */ _l("<svg><!></svg>"), vC = {
	hash: "svelte-1kmdkag",
	code: ".event-glyph-svg.svelte-1kmdkag {display:inline-block;flex:0 0 auto;overflow:visible;vertical-align:middle;}.event-glyph-svg.svelte-1kmdkag text:where(.svelte-1kmdkag) {fill:var(--active-text);font:750 9px ui-sans-serif,\n      system-ui,\n      sans-serif;pointer-events:none;}.event-glyph-svg-compaction.svelte-1kmdkag text:where(.svelte-1kmdkag) {fill:var(--event-compaction-text);}.event-glyph-svg-ratioChange.svelte-1kmdkag text:where(.svelte-1kmdkag) {fill:var(--event-warning-text);}.event-glyph-svg.rise.svelte-1kmdkag text:where(.svelte-1kmdkag) {fill:var(--event-success-text);}.glyph-compaction.svelte-1kmdkag {fill:var(--event-compaction-fill);stroke:var(--compaction);stroke-width:1.25;}.glyph-target.svelte-1kmdkag {fill:var(--action);stroke:var(--event-target);stroke-width:1.25;}.glyph-ratio.svelte-1kmdkag {fill:var(--event-warning);stroke:var(--page);stroke-width:1.25;}.event-glyph-svg.rise.svelte-1kmdkag .glyph-ratio:where(.svelte-1kmdkag) {fill:var(--event-success);}"
};
function yC(e, t) {
	Eu(e, vC);
	let n = Z(t, "direction", 3, void 0), r = Z(t, "size", 3, 22), i = Z(t, "label", 3, void 0), a = Z(t, "svg", 3, !1), o = Z(t, "x", 3, void 0), s = Z(t, "y", 3, void 0);
	var c = yl(), l = z(c), u = (e) => {
		var a = gC(), c = R(a), l = (e) => {
			var t = pC(), n = z(t), i = V(n);
			H(() => {
				X(n, "width", r() - 2), X(n, "height", r() - 2), X(i, "x", r() / 2), X(i, "y", r() / 2 + 4);
			}), K(e, t);
		}, u = (e) => {
			var t = mC(), n = z(t), i = V(n);
			H(() => {
				X(n, "d", `M ${r() / 2} 1 l ${r() / 2 - 1} ${r() / 2 - 1} l -${r() / 2 - 1} ${r() / 2 - 1} l -${r() / 2 - 1} -${r() / 2 - 1} Z`), X(i, "x", r() / 2), X(i, "y", r() / 2 + 4);
			}), K(e, t);
		}, d = (e) => {
			var t = hC(), i = z(t), a = V(i), o = B(a, !0);
			H(() => {
				X(i, "cx", r() / 2), X(i, "cy", r() / 2), X(i, "r", r() / 2 - 2), X(a, "x", r() / 2), X(a, "y", r() / 2 + 4), q(o, n() === "drop" ? "↓" : "↑");
			}), K(e, t);
		};
		J(c, (e) => {
			t.kind === "compaction" ? e(l) : t.kind === "targetChange" ? e(u, 1) : e(d, -1);
		}), N(a), H(() => {
			nd(a, 0, `event-glyph-svg event-glyph-svg-${t.kind} ${n() ?? ""}`, "svelte-1kmdkag"), X(a, "transform", `translate(${o() ?? 0} ${s() ?? 0})`), X(a, "aria-label", i());
		}), K(e, a);
	}, d = (e) => {
		var a = _C(), o = R(a), s = (e) => {
			var t = pC(), n = z(t), i = V(n);
			H(() => {
				X(n, "width", r() - 2), X(n, "height", r() - 2), X(i, "x", r() / 2), X(i, "y", r() / 2 + 4);
			}), K(e, t);
		}, c = (e) => {
			var t = mC(), n = z(t), i = V(n);
			H(() => {
				X(n, "d", `M ${r() / 2} 1 l ${r() / 2 - 1} ${r() / 2 - 1} l -${r() / 2 - 1} ${r() / 2 - 1} l -${r() / 2 - 1} -${r() / 2 - 1} Z`), X(i, "x", r() / 2), X(i, "y", r() / 2 + 4);
			}), K(e, t);
		}, l = (e) => {
			var t = hC(), i = z(t), a = V(i), o = B(a, !0);
			H(() => {
				X(i, "cx", r() / 2), X(i, "cy", r() / 2), X(i, "r", r() / 2 - 2), X(a, "x", r() / 2), X(a, "y", r() / 2 + 4), q(o, n() === "drop" ? "↓" : "↑");
			}), K(e, t);
		};
		J(o, (e) => {
			t.kind === "compaction" ? e(s) : t.kind === "targetChange" ? e(c, 1) : e(l, -1);
		}), N(a), H(() => {
			nd(a, 0, `event-glyph-svg event-glyph-svg-${t.kind} ${n() ?? ""}`, "svelte-1kmdkag"), X(a, "width", r()), X(a, "height", r()), X(a, "viewBox", `0 0 ${r()} ${r()}`), X(a, "aria-label", i()), X(a, "aria-hidden", i() ? void 0 : "true"), X(a, "role", i() ? "img" : void 0);
		}), K(e, a);
	};
	J(l, (e) => {
		a() ? e(u) : e(d, -1);
	}), K(e, c);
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
var EC = /* @__PURE__ */ G("<span class=\"track-y-label svelte-18b1ucv\"> </span>"), ew = /* @__PURE__ */ _l("<line class=\"track-gridline svelte-18b1ucv\"></line>"), tw = /* @__PURE__ */ _l("<line class=\"compaction-span svelte-18b1ucv\"><title> </title></line>"), nw = /* @__PURE__ */ _l("<rect class=\"event-count-badge svelte-18b1ucv\" rx=\"5\"></rect><text class=\"event-count svelte-18b1ucv\" text-anchor=\"middle\"> </text>", 1), rw = /* @__PURE__ */ _l("<g role=\"button\" tabindex=\"0\"><title> </title><rect class=\"event-hit svelte-18b1ucv\" rx=\"5\"></rect><!></g>"), iw = /* @__PURE__ */ _l("<rect></rect>"), aw = /* @__PURE__ */ _l("<circle class=\"zero-mark svelte-18b1ucv\" r=\"3\"></circle>"), ow = /* @__PURE__ */ _l("<rect class=\"missing-mark svelte-18b1ucv\" width=\"8\" height=\"8\"></rect>"), sw = /* @__PURE__ */ _l("<path class=\"uncertain-mark svelte-18b1ucv\"></path>"), cw = /* @__PURE__ */ _l("<line class=\"track-pin svelte-18b1ucv\"></line>"), lw = /* @__PURE__ */ _l("<line class=\"track-hover svelte-18b1ucv\"></line>"), uw = /* @__PURE__ */ _l("<g role=\"button\"><title> </title><!><!><!></g>"), dw = /* @__PURE__ */ _l("<line class=\"cost-range svelte-18b1ucv\"></line>"), fw = /* @__PURE__ */ _l("<line></line><circle r=\"3.5\"></circle>", 1), pw = /* @__PURE__ */ _l("<circle r=\"3.5\"></circle>"), mw = /* @__PURE__ */ _l("<g role=\"button\"><title> </title><!><!><!><!></g>"), hw = /* @__PURE__ */ G("<div class=\"track-shell svelte-18b1ucv\" role=\"presentation\"><div></div> <svg class=\"economics-track-svg svelte-18b1ucv\" role=\"group\"><defs><pattern id=\"economics-write-pattern\" width=\"6\" height=\"6\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><rect width=\"6\" height=\"6\" fill=\"var(--cache-write)\"></rect><path d=\"M0 0V6\" stroke=\"var(--cache-write-mark)\" stroke-width=\"1.5\" opacity=\".7\"></path></pattern><pattern id=\"economics-fresh-pattern\" width=\"6\" height=\"6\" patternUnits=\"userSpaceOnUse\"><rect width=\"6\" height=\"6\" fill=\"var(--cache-fresh)\"></rect><circle cx=\"2\" cy=\"2\" r=\"1\" fill=\"var(--cache-fresh-mark)\"></circle></pattern><pattern id=\"economics-nonread-pattern\" width=\"7\" height=\"7\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><rect width=\"7\" height=\"7\" fill=\"var(--cache-nonread)\"></rect><path d=\"M0 0V7\" stroke=\"var(--cache-nonread-mark)\" stroke-width=\"1.5\" opacity=\".8\"></path></pattern></defs><rect class=\"track-background svelte-18b1ucv\" x=\"0\" y=\"0\"></rect><rect class=\"track-plot svelte-18b1ucv\"></rect><!><g class=\"track-event-header svelte-18b1ucv\" aria-label=\"Cache &amp; cost events\"><text class=\"svelte-18b1ucv\">Events</text></g><g class=\"track-event-lane svelte-18b1ucv\" aria-label=\"Event markers\"><rect class=\"svelte-18b1ucv\"></rect><!><!></g><!></svg></div>"), gw = {
	hash: "svelte-18b1ucv",
	code: ".track-shell.svelte-18b1ucv {position:relative;min-width:0;}.economics-track-svg.svelte-18b1ucv {display:block;max-width:none;background:var(--plot);touch-action:pan-y;}.track-background.svelte-18b1ucv {fill:var(--plot);pointer-events:none;}.track-plot.svelte-18b1ucv {fill:var(--plot);pointer-events:none;}.track-gridline.svelte-18b1ucv {stroke:var(--separator);stroke-width:0.75;opacity:0.7;pointer-events:none;}.track-event-header.svelte-18b1ucv {fill:var(--muted);font-size:var(--text-xs);pointer-events:none;}.track-event-header.svelte-18b1ucv text:where(.svelte-18b1ucv):first-child {fill:var(--text);font-weight:750;}.track-event-lane.svelte-18b1ucv {pointer-events:all;}.track-event-lane.svelte-18b1ucv > rect:where(.svelte-18b1ucv) {fill:none;stroke:none;pointer-events:none;}.track-event-trigger.svelte-18b1ucv {cursor:pointer;pointer-events:all;outline:none;}.event-hit.svelte-18b1ucv {fill:transparent;stroke:transparent;stroke-width:2;pointer-events:all;}.event-count-badge.svelte-18b1ucv {stroke-width:1.25;fill:var(--action);stroke:var(--text);}.event-count.svelte-18b1ucv {fill:var(--active-text);font-size:var(--text-xs);font-weight:750;pointer-events:none;}.track-event-trigger.svelte-18b1ucv:focus-visible .event-hit:where(.svelte-18b1ucv) {fill:var(--action);fill-opacity:0.35;stroke:var(--selection);stroke-width:2.5;}.track-y-axis.svelte-18b1ucv {position:sticky;z-index:1;left:0;pointer-events:none;}.track-y-axis.scrolled.svelte-18b1ucv {background:var(--plot);}.track-y-label.svelte-18b1ucv {position:absolute;right:5px;color:var(--text);font-size:9px;line-height:1;white-space:nowrap;transform:translateY(-50%);}.economics-mark.svelte-18b1ucv {cursor:pointer;outline:none;}.cache-segment.svelte-18b1ucv {stroke:var(--plot);stroke-width:0.6;}.cache-segment.cacheRead.svelte-18b1ucv {fill:var(--cache-read);}.cache-segment.cacheWrite.svelte-18b1ucv {fill:url(#economics-write-pattern);}.cache-segment.fresh.svelte-18b1ucv,\n  .cache-segment.uncached.svelte-18b1ucv {fill:url(#economics-fresh-pattern);}.cache-segment.nonRead.svelte-18b1ucv {fill:url(#economics-nonread-pattern);}.economics-mark.zero.svelte-18b1ucv .zero-mark:where(.svelte-18b1ucv) {fill:var(--plot);stroke:var(--text);stroke-width:1.5;}.uncertain-mark.svelte-18b1ucv {fill:var(--surface-raised);stroke:var(--warning);stroke-width:1.5;}.economics-mark.partial.svelte-18b1ucv .uncertain-mark:where(.svelte-18b1ucv) {fill:var(--surface-raised);stroke:var(--warning);}.economics-mark.unsupported.svelte-18b1ucv .uncertain-mark:where(.svelte-18b1ucv) {fill:var(--error-surface);stroke:var(--error);stroke-dasharray:2 1;}.missing-mark.svelte-18b1ucv {fill:none;stroke:var(--cache-nonread-mark);stroke-dasharray:2 1;stroke-width:1.5;}.cost-stem.svelte-18b1ucv {stroke:var(--cost);stroke-width:1.5;}.cost-stem.partial.svelte-18b1ucv {stroke:var(--warning);stroke-dasharray:3 2;}.cost-dot.svelte-18b1ucv {fill:var(--cost);stroke:var(--plot);stroke-width:1;}.cost-dot.partial.svelte-18b1ucv {stroke:var(--warning);stroke-width:2;}.cost-zero.svelte-18b1ucv {fill:var(--plot);stroke:var(--cost);stroke-width:1.5;}.cost-zero.partial.svelte-18b1ucv {stroke:var(--warning);stroke-dasharray:2 1;}.api-equivalent.svelte-18b1ucv .cost-stem:where(.svelte-18b1ucv) {stroke:var(--api-cost);stroke-dasharray:3 2;}.api-equivalent.svelte-18b1ucv .cost-dot:where(.svelte-18b1ucv) {fill:var(--plot);stroke:var(--api-cost);stroke-width:1.5;}.api-equivalent.svelte-18b1ucv .cost-zero:where(.svelte-18b1ucv) {stroke:var(--api-cost);}.cost-range.svelte-18b1ucv {stroke:var(--cost);stroke-width:4;stroke-linecap:round;opacity:0.45;}.api-equivalent.svelte-18b1ucv .cost-range:where(.svelte-18b1ucv) {stroke:var(--api-cost);}.track-pin.svelte-18b1ucv {stroke:var(--selection);stroke-width:1.5;pointer-events:none;}.track-hover.svelte-18b1ucv {stroke:var(--secondary);stroke-width:1;stroke-dasharray:3 3;pointer-events:none;}.economics-mark.svelte-18b1ucv:focus-visible .cache-segment:where(.svelte-18b1ucv),\n  .economics-mark.svelte-18b1ucv:focus-visible .cost-dot:where(.svelte-18b1ucv),\n  .economics-mark.svelte-18b1ucv:focus-visible .cost-zero:where(.svelte-18b1ucv),\n  .economics-mark.svelte-18b1ucv:focus-visible .zero-mark:where(.svelte-18b1ucv),\n  .economics-mark.svelte-18b1ucv:focus-visible .uncertain-mark:where(.svelte-18b1ucv) {stroke:var(--selection);stroke-width:2.5;}.compaction-span.svelte-18b1ucv {stroke:var(--compaction);stroke-width:2;stroke-dasharray:4 3;stroke-linecap:round;}"
};
function _w(e, t) {
	let n = bl();
	dt(t, !0), Eu(e, gw);
	let r, i = `${n}-event-close`, a = (e) => `${n}-event-trigger-${e}`, o = Z(t, "cacheView", 3, "tokens"), s = Z(t, "onReadoutChange", 3, () => {}), c = Z(t, "onEventBreakdownChange", 3, () => {}), l = Z(t, "scrolled", 3, !1), u = vS();
	da(() => u.observeIdentity(t.indexed)), bf(() => u.dispose());
	let d = /* @__PURE__ */ F(() => t.mode === "cost" ? 190 : 262), f = /* @__PURE__ */ F(() => t.mode === "cost" ? 116 : 188), p = /* @__PURE__ */ F(() => U(f) + 16 + 2), m = /* @__PURE__ */ F(() => Math.max(44, U(d) - U(p) - 10)), h = /* @__PURE__ */ F(() => U(p) + U(m) / 2), g = {
		top: 14,
		right: 24,
		bottom: 62,
		left: 42
	}, _ = /* @__PURE__ */ F(() => t.mode === "cache" ? 180 : 108), v = /* @__PURE__ */ F(() => U(_) - g.top), y = /* @__PURE__ */ I(null), b = "", x = "", S = /* @__PURE__ */ F(() => t.mode === "cache" ? function(e) {
		let t = new Map(e.modelCalls.map((e) => [e.index, e])), n = e.modelCalls.map((n) => v3(n, e, t));
		return {
			points: n,
			maximum: n.reduce((e, t) => t.status === "complete" || t.status === "zero" ? Math.max(e, t.promptTokens ?? 0) : e, 0),
			presentation: _3(e, n)
		};
	}(t.indexed.analysis) : null), C = /* @__PURE__ */ F(() => t.mode === "cost" ? function(e) {
		let t = e.modelCalls.map(y3);
		return {
			points: t,
			maximum: t.reduce((e, t) => t.status === "known" || t.status === "zero" ? Math.max(e, t.high ?? t.total ?? 0) : e, 0)
		};
	}(t.indexed.analysis) : null), w = /* @__PURE__ */ F(() => new Map(U(S)?.points.map((e) => [e.callIndex, e]) ?? [])), T = /* @__PURE__ */ F(() => U(S)?.maximum ?? U(C)?.maximum ?? 0), ee = /* @__PURE__ */ F(() => t.mode === "cost" ? U(T) > 0 ? U(T) : 1 : o() === "share" ? 100 : Math.max(1, U(T))), E = /* @__PURE__ */ F(() => new Map(t.columns.map((e) => [e.callIndex, e]))), D = /* @__PURE__ */ F(() => de(t.indexed.analysis.compactions, t.columns, t.compactionMarkers)), O = /* @__PURE__ */ F(() => fe(t.indexed.analysis.modelCalls, t.columns)), te = /* @__PURE__ */ F(() => new Map(U(O).map((e) => [e.callIndex, e]))), k = /* @__PURE__ */ F(() => t.columns.length < 2 ? 14 : t.columns.reduce((e, n, r) => r === 0 ? e : Math.min(e, n.x - t.columns[r - 1].x), 1e400)), A = /* @__PURE__ */ F(() => Math.max(1.5, Math.min(12, U(k) * .68))), ne = /* @__PURE__ */ F(() => aC(t.mode === "cache" && o() === "share" ? 100 : U(T), 3, .25)), re = /* @__PURE__ */ F(() => U(ne).map((e) => ({
		value: e,
		y: g.top + U(v) * (1 - e / U(ee))
	}))), ie = /* @__PURE__ */ F(() => U(S) ? function(e, t, n) {
		return e.points.flatMap((e) => {
			let r = t.get(e.callIndex)?.x;
			return r === void 0 ? [] : [ge(e, r, n)];
		});
	}(U(S), U(E), {
		cacheView: o(),
		domainMaximum: U(ee),
		baseline: U(_),
		innerHeight: U(v),
		targetChangesByCall: U(te)
	}) : []), ae = /* @__PURE__ */ F(() => U(C) ? function(e, t, n) {
		return e.points.flatMap((e) => {
			let r = t.get(e.callIndex)?.x;
			return r === void 0 ? [] : [ve(e, r, n)];
		});
	}(U(C), U(E), {
		domainMaximum: U(ee),
		baseline: U(_),
		innerHeight: U(v),
		targetChangesByCall: U(te)
	}) : []), oe = /* @__PURE__ */ F(() => j(t.compactionMarkers, U(O), U(S), U(E))), se = /* @__PURE__ */ F(() => TC(U(oe), {
		chartWidth: t.width,
		left: g.left,
		right: g.right,
		markerSize: 22,
		collisionGap: 6
	})), ce = /* @__PURE__ */ F(() => U(se).find((e) => e.id === U(y)) ?? null);
	da(() => {
		if (U(ce)) {
			let e = JSON.stringify({
				id: U(ce).id,
				x: U(ce).x,
				events: U(ce).events.map((e) => ({
					id: e.id,
					kind: e.kind,
					callIndex: e.callIndex,
					x: e.x,
					label: e.label,
					direction: e.direction,
					magnitude: e.magnitude
				}))
			});
			if (e === x) return;
			x = e;
			let t = {
				closeButtonId: i,
				events: U(ce).events,
				callIndices: [...new Set(U(ce).events.map((e) => e.callIndex))].sort((e, t) => e - t),
				anchorX: U(ce).x,
				anchorY: U(h),
				laneTop: U(p),
				laneHeight: U(m)
			};
			gc(() => c()(t));
		} else x !== "" && (x = "", gc(() => c()(null)));
	});
	let le = /* @__PURE__ */ F(() => t.hoveredCallIndex ?? t.pinnedCallIndex), ue = /* @__PURE__ */ F(() => U(le) === null ? "" : M(U(le)));
	da(() => {
		if (U(ue) === b) return;
		b = U(ue);
		let e = U(ue);
		gc(() => s()(e));
	});
	function de(e, t, n) {
		let r = new Map(t.map((e) => [e.callIndex, e.x])), i = new Map(n.map((e) => [e.compactionId, e.x]));
		return e.flatMap((e) => {
			let t = e.details.startedBeforeModelCall, n = i.get(e.id);
			if (t === null || t >= e.beforeModelCall || n === void 0) return [];
			let a = r.get(t), o = r.get(t - 1);
			if (a === void 0) return [];
			let s = o === void 0 ? a : (o + a) / 2;
			return [{
				compactionId: e.id,
				startX: s,
				endX: n,
				label: `Compaction ran in the background from before call ${t} to before call ${e.beforeModelCall}`
			}];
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
	function j(e, n, r, i) {
		let a = [], o = /* @__PURE__ */ new Map();
		for (let { beforeModelCall: t } of e) o.set(t, (o.get(t) ?? 0) + 1);
		for (let { compactionId: n, beforeModelCall: r, x: i } of e) {
			let e = `Compaction before call ${r}`;
			if (o.get(r) > 1) {
				let r = t.indexed.compactionById.get(n), i = t.indexed.itemById.get(r.summaryItemId)?.metadata.sourceSequence;
				e += i ? ` (source sequence ${i})` : ` (ID ${n})`;
			}
			a.push({
				id: `compaction-${n}`,
				compactionId: n,
				kind: "compaction",
				callIndex: r,
				x: i,
				label: e
			});
		}
		for (let e of n) a.push({
			id: `target-${e.callIndex}`,
			kind: "targetChange",
			callIndex: e.callIndex,
			x: e.x,
			label: `${e.label} at call ${e.callIndex}`
		});
		if (r) for (let e of r.points) {
			let t = e.discontinuity, n = i.get(e.callIndex)?.x;
			t && n !== void 0 && a.push({
				id: `ratio-${e.callIndex}`,
				kind: "ratioChange",
				callIndex: e.callIndex,
				x: n,
				direction: t.direction,
				magnitude: t.magnitude,
				label: h3(t, e.callIndex)
			});
		}
		return a.sort((e, t) => e.x - t.x || e.id.localeCompare(t.id));
	}
	function pe(e) {
		return `${e.label} · call ${e.callIndex}`;
	}
	la(() => {
		if (U(y) !== null && !U(se).some((e) => e.id === U(y))) {
			let e = U(y);
			L(y, null), u.focusAfterUpdate(() => he(e), () => U(y) === null);
		}
	});
	function me(e) {
		let t = e.id;
		L(y, t, !0), u.focusAfterUpdate(() => ep(r).getElementById(i), () => U(y) === t);
	}
	function he(e) {
		return ep(r).getElementById(a(e)) ?? ep(r).querySelector(".economics-track-header button");
	}
	function M(e) {
		let n = t.indexed.callByIndex.get(e);
		if (!n) return "";
		let r = `Call ${e}${bm(n)}`;
		if (t.mode === "cache") {
			let i = U(w).get(e), a = n.costAssessment.amount === null ? "" : ` · Cost ${b4(n.costAssessment)} USD (${v4(n.costAssessment, t.indexed.analysis.session.source)})`, s = t.pinnedCallIndex === e && t.hoveredCallIndex !== e ? " · pinned" : "";
			if (!i || i.status !== "complete" && i.status !== "zero") return `${r}${s} · ${i?.note ?? "Cache data unavailable"}${a}`;
			let c = i.segments.map((e) => `${e.label} ${$(e.value)}`).join(" · "), l = ye(i), u = n.economics.promptTokens, d = n.economics.cacheReadRatio, f = u === null || u <= 0 ? "Cache-read share unavailable: no input tokens or no recorded total" : d === null ? `cache-read share unavailable of ${$(u)} input tokens` : `cache-read share ${r4(d)} of ${$(u)} input tokens`;
			return `${r}${s} · ${c} · ${o() === "share" ? `${l} · ` : ""}${f}${a}`;
		}
		return n.costAssessment.amount === null ? `${r} · cost unavailable` : `${r} · Cost ${b4(n.costAssessment)} USD (${v4(n.costAssessment, t.indexed.analysis.session.source)})`;
	}
	function ge(e, n, { cacheView: r, domainMaximum: i, baseline: a, innerHeight: o, targetChangesByCall: s }) {
		let c = a, l = (r === "share" ? e.shareSegments : e.segments).map((e) => {
			let t = r === "share" && "percentage" in e ? e.percentage : e.value, n = t / i * o, a = c - n;
			return c = a, {
				...e,
				displayValue: t,
				y: a,
				height: n
			};
		}), u = t.indexed.callByIndex.get(e.callIndex), d = e.segments.map((e) => `${e.label} ${$(e.value)}`).join(" · "), f = ye(e), p = u?.economics.cacheReadRatio == null ? "Unknown" : r4(u.economics.cacheReadRatio), m = e.discontinuity, h = s.get(e.callIndex)?.label, g = h ? ` · ${h}.` : "", _ = m ? ` · ${h3(m, e.callIndex)} (${g3(m)}, ${m.magnitude})` : "", v = r === "share" ? ` · ${f}` : "", y = e.status === "complete" || e.status === "zero";
		return {
			point: e,
			x: n,
			segments: l,
			labelDetail: y ? ` · ${$(e.promptTokens ?? 0)} input tokens · ${d}${v} · cache-read share ${p}${e.note ? ` · ${e.note}` : ""}${g}${_}` : ` · ${e.note}${g}`,
			showsPin: y
		};
	}
	function _e(e, n, r) {
		let i = e.point.callIndex, a = e.showsPin && n === i && r !== i;
		return `Call ${i}${bm(t.indexed.callByIndex.get(i))}${a ? " · pinned" : ""}${e.labelDetail}`;
	}
	function ve(e, n, { domainMaximum: r, baseline: i, innerHeight: a, targetChangesByCall: o }) {
		let s = (e) => e === null ? i : i - e / r * a, c = s(e.total), l = e.high === null ? null : s(e.high), u = o.get(e.callIndex)?.label, d = u ? ` · ${u}.` : "", f = t.indexed.callByIndex.get(e.callIndex), p = `Call ${e.callIndex}${bm(f)}`, m = f?.costAssessment, h = e.kind === "recorded" ? ` · cost components ${e.componentStatus}` : "";
		return {
			point: e,
			x: n,
			y: c,
			yHigh: l,
			ariaLabel: (e.status === "known" || e.status === "zero") && m ? `${p} · Cost ${b4(m)} USD (${v4(m, t.indexed.analysis.session.source)})${h}${d}` : e.status === "partial" ? `${p} · cost unavailable · some recorded cost components are present` : `${p} · cost unavailable`
		};
	}
	function ye(e) {
		return e.shareStatus === "complete" ? e.shareSegments.map((e) => `${e.label} ${r4(e.percentage / 100)}`).join(" · ") : e.shareStatus === "zeroPrompt" ? "share undefined: zero prompt tokens" : "share unavailable: incomplete or unsupported usage";
	}
	function be(e, n) {
		if (e.key === "Enter" || e.key === " ") {
			e.preventDefault(), t.onPinCall(n);
			return;
		}
		let i = t.indexed.analysis.modelCalls, a = i.findIndex((e) => e.index === n), o = a;
		if (e.key === "ArrowLeft") o = Math.max(0, a - 1);
		else if (e.key === "ArrowRight") o = Math.min(i.length - 1, a + 1);
		else if (e.key === "Home") o = 0;
		else if (e.key === "End") o = i.length - 1;
		else return;
		e.preventDefault();
		let s = i[o];
		s && (L(xe, s.index), t.onHoverCall(s.index), function(e) {
			ep(r).getElementById(`economics-call-${e}`)?.focus();
		}(s.index));
	}
	let xe = /* @__PURE__ */ F(() => t.pinnedCallIndex ?? t.indexed.analysis.modelCalls[0]?.index ?? null);
	var Se = { closeEventBreakdown: function(e = !0) {
		let t = U(y);
		L(y, null), u.cancel(), e && t && u.focusAfterUpdate(() => he(t), () => U(y) === null);
	} }, Ce = hw(), we = R(Ce);
	let Te, Ee;
	Y(we, 21, () => U(re), du, (e, n) => {
		var r = EC();
		let i;
		var a = B(r, !0);
		H((e) => {
			i = id(r, "", i, { top: `${U(n).y}px` }), q(a, e);
		}, [() => {
			var e;
			return t.mode === "cache" ? (e = U(n).value, o() === "share" ? `${e.toFixed(0)}%` : lC(e)) : function(e) {
				return function(e) {
					return Em.format(e);
				}(e);
			}(U(n).value);
		}]), K(e, r);
	}), N(we);
	var et = V(we, 2), tt = V(R(et)), nt = V(tt), rt = V(nt);
	Y(rt, 17, () => U(re), du, (e, n) => {
		var r = ew();
		H(() => {
			X(r, "x1", g.left), X(r, "x2", t.width - g.right), X(r, "y1", U(n).y), X(r, "y2", U(n).y);
		}), K(e, r);
	});
	var it = V(rt), at = B(it), ot = V(it), st = R(ot), ct = V(st);
	Y(ct, 17, () => U(D), (e) => e.compactionId, (e, t) => {
		var n = tw(), r = B(R(n), !0);
		N(n), H(() => {
			X(n, "x1", U(t).startX), X(n, "x2", U(t).endX), X(n, "y1", U(h)), X(n, "y2", U(h)), q(r, U(t).label);
		}), K(e, n);
	}), Y(V(ct), 17, () => U(se), (e) => e.id, (e, t) => {
		let n = /* @__PURE__ */ F(() => U(t).events[0]);
		var r = rw();
		let i;
		var o = R(r), s = B(o), c = V(o), l = V(c), u = (e) => {
			{
				let r = /* @__PURE__ */ F(() => U(t).x - 11), i = /* @__PURE__ */ F(() => U(h) - 11), a = /* @__PURE__ */ F(() => U(n).kind === "compaction" ? "Compaction" : U(n).kind === "targetChange" ? "Model / provider change" : `Cache-share ${U(n).direction === "drop" ? "drop" : "rise"}`);
				yC(e, {
					svg: !0,
					get kind() {
						return U(n).kind;
					},
					get direction() {
						return U(n).direction;
					},
					size: 22,
					get x() {
						return U(r);
					},
					get y() {
						return U(i);
					},
					get label() {
						return U(a);
					}
				});
			}
		}, d = (e) => {
			var n = nw(), r = z(n);
			X(r, "height", 22);
			var i = V(r), a = B(i, !0);
			H(() => {
				X(r, "x", U(t).x - U(t).badgeWidth / 2), X(r, "y", U(h) - 11), X(r, "width", U(t).badgeWidth), X(i, "x", U(t).x), X(i, "y", U(h) + 4), q(a, U(t).badgeLabel);
			}), K(e, n);
		};
		J(l, (e) => {
			U(t).events.length === 1 ? e(u) : e(d, -1);
		}), N(r), H((e, a, o) => {
			X(r, "id", e), i = nd(r, 0, `track-event-trigger ${U(t).events.length === 1 ? "track-event-singleton" : "track-event-cluster"} track-${U(n)?.kind ?? "cluster"} ${U(n)?.kind === "compaction" ? "track-compaction-marker" : U(n)?.kind === "targetChange" ? "track-target-change" : U(n)?.kind === "ratioChange" ? "track-ratioChange ratio-change-marker" : ""}`, "svelte-18b1ucv", i, {
				rise: U(n)?.direction === "rise",
				large: U(n)?.magnitude === "large"
			}), X(r, "aria-label", a), q(s, `${U(t).compositionLabel ?? ""} at calls ${U(t).callRanges ?? ""} ·
            ${o ?? ""}`), X(c, "x", U(t).x - U(t).hitWidth / 2), X(c, "y", U(p) + 6), X(c, "width", U(t).hitWidth), X(c, "height", U(m) - 12);
		}, [
			() => a(U(t).id),
			() => U(t).events.length === 1 ? `${pe(U(n))}; activate for details` : `${U(t).compositionLabel} at calls ${U(t).callRanges}; activate for breakdown`,
			() => U(t).events.map((e) => pe(e)).join("; ")
		]), W("click", r, (e) => {
			e.stopPropagation(), me(U(t));
		}), W("keydown", r, (e) => function(e, t) {
			(e.key === "Enter" || e.key === " ") && (e.preventDefault(), me(t));
		}(e, U(t))), K(e, r);
	}), N(ot);
	var P = V(ot), lt = (e) => {
		var n = yl();
		Y(z(n), 17, () => U(ie), (e) => e.point.callIndex, (e, n) => {
			var r = uw();
			let i;
			var a = R(r), o = B(a, !0), s = V(a), c = (e) => {
				var t = yl();
				Y(z(t), 19, () => U(n).segments, (e, t) => `${e.kind}-${t}`, (e, t) => {
					var r = yl(), i = z(r), a = (e) => {
						var r = iw();
						H(() => {
							nd(r, 0, `cache-segment ${U(t).kind}`, "svelte-18b1ucv"), X(r, "x", U(n).x - U(A) / 2), X(r, "y", U(t).y), X(r, "width", U(A)), X(r, "height", U(t).height);
						}), K(e, r);
					};
					J(i, (e) => {
						U(t).height > 0 && e(a);
					}), K(e, r);
				}), K(e, t);
			}, l = (e) => {
				var t = aw();
				H(() => {
					X(t, "cx", U(n).x), X(t, "cy", U(_) - 2);
				}), K(e, t);
			}, u = (e) => {
				var t = ow();
				H(() => {
					X(t, "x", U(n).x - 4), X(t, "y", U(_) - 7);
				}), K(e, t);
			}, d = (e) => {
				var t = sw();
				H(() => X(t, "d", `M ${U(n).x} ${U(_) - 8} l 5 5 l -5 5 l -5 -5 Z`)), K(e, t);
			};
			J(s, (e) => {
				U(n).point.status === "complete" ? e(c) : U(n).point.status === "zero" ? e(l, 1) : U(n).point.status === "missing" ? e(u, 2) : e(d, -1);
			});
			var f = V(s), p = (e) => {
				var t = cw();
				H(() => {
					X(t, "x1", U(n).x), X(t, "x2", U(n).x), X(t, "y1", g.top), X(t, "y2", U(_));
				}), K(e, t);
			};
			J(f, (e) => {
				t.pinnedCallIndex === U(n).point.callIndex && e(p);
			});
			var m = V(f), h = (e) => {
				var t = lw();
				H(() => {
					X(t, "x1", U(n).x), X(t, "x2", U(n).x), X(t, "y1", g.top), X(t, "y2", U(_));
				}), K(e, t);
			};
			J(m, (e) => {
				t.hoveredCallIndex === U(n).point.callIndex && e(h);
			}), N(r), H((e, a) => {
				X(r, "id", `economics-call-${U(n).point.callIndex}`), i = nd(r, 0, "economics-mark cache-mark svelte-18b1ucv", null, i, {
					partial: U(n).point.status === "partial",
					missing: U(n).point.status === "missing",
					unsupported: U(n).point.status === "unsupported",
					zero: U(n).point.status === "zero",
					pinned: t.pinnedCallIndex === U(n).point.callIndex,
					hovered: t.hoveredCallIndex === U(n).point.callIndex
				}), X(r, "tabindex", U(xe) === U(n).point.callIndex ? 0 : -1), X(r, "aria-label", e), X(r, "aria-current", t.pinnedCallIndex === U(n).point.callIndex ? "true" : void 0), q(o, a);
			}, [() => _e(U(n), t.pinnedCallIndex, t.hoveredCallIndex), () => _e(U(n), t.pinnedCallIndex, t.hoveredCallIndex)]), ol("pointerenter", r, () => t.onHoverCall(U(n).point.callIndex)), ol("pointerleave", r, () => t.onHoverCall(null)), ol("focus", r, () => t.onHoverCall(U(n).point.callIndex)), W("keydown", r, (e) => be(e, U(n).point.callIndex)), W("click", r, (e) => t.onMarkClick(e, U(n).point.callIndex)), K(e, r);
		}), K(e, n);
	}, ut = (e) => {
		var n = yl();
		Y(z(n), 17, () => U(ae), (e) => e.point.callIndex, (e, n) => {
			var r = mw();
			let i;
			var a = R(r), o = B(a, !0), s = V(a), c = (e) => {
				var t = dw();
				H(() => {
					X(t, "x1", U(n).x), X(t, "x2", U(n).x), X(t, "y1", U(n).y), X(t, "y2", U(n).yHigh);
				}), K(e, t);
			};
			J(s, (e) => {
				U(n).point.status === "known" && U(n).yHigh !== null && e(c);
			});
			var l = V(s), u = (e) => {
				var t = fw(), r = z(t);
				let i;
				var a = V(r);
				let o;
				H(() => {
					i = nd(r, 0, "cost-stem svelte-18b1ucv", null, i, { partial: U(n).point.componentStatus === "partial" }), X(r, "x1", U(n).x), X(r, "x2", U(n).x), X(r, "y1", U(_)), X(r, "y2", U(n).y), o = nd(a, 0, "cost-dot svelte-18b1ucv", null, o, { partial: U(n).point.componentStatus === "partial" }), X(a, "cx", U(n).x), X(a, "cy", U(n).y);
				}), K(e, t);
			}, d = (e) => {
				var t = pw();
				let r;
				H(() => {
					r = nd(t, 0, "cost-zero svelte-18b1ucv", null, r, { partial: U(n).point.componentStatus === "partial" }), X(t, "cx", U(n).x), X(t, "cy", U(_) - 2);
				}), K(e, t);
			}, f = (e) => {
				var t = sw();
				H(() => X(t, "d", `M ${U(n).x} ${U(_) - 8} l 5 5 l -5 5 l -5 -5 Z`)), K(e, t);
			}, p = (e) => {
				var t = ow();
				H(() => {
					X(t, "x", U(n).x - 4), X(t, "y", U(_) - 7);
				}), K(e, t);
			};
			J(l, (e) => {
				U(n).point.status === "known" ? e(u) : U(n).point.status === "zero" ? e(d, 1) : U(n).point.status === "partial" ? e(f, 2) : e(p, -1);
			});
			var m = V(l), h = (e) => {
				var t = cw();
				H(() => {
					X(t, "x1", U(n).x), X(t, "x2", U(n).x), X(t, "y1", g.top), X(t, "y2", U(_));
				}), K(e, t);
			};
			J(m, (e) => {
				t.pinnedCallIndex === U(n).point.callIndex && e(h);
			});
			var v = V(m), y = (e) => {
				var t = lw();
				H(() => {
					X(t, "x1", U(n).x), X(t, "x2", U(n).x), X(t, "y1", g.top), X(t, "y2", U(_));
				}), K(e, t);
			};
			J(v, (e) => {
				t.hoveredCallIndex === U(n).point.callIndex && e(y);
			}), N(r), H(() => {
				X(r, "id", `economics-call-${U(n).point.callIndex}`), i = nd(r, 0, "economics-mark cost-mark svelte-18b1ucv", null, i, {
					partial: U(n).point.status === "partial" || U(n).point.componentStatus === "partial",
					missing: U(n).point.status === "missing",
					zero: U(n).point.status === "zero",
					"api-equivalent": U(n).point.kind === "apiEquivalent",
					pinned: t.pinnedCallIndex === U(n).point.callIndex,
					hovered: t.hoveredCallIndex === U(n).point.callIndex
				}), X(r, "tabindex", U(xe) === U(n).point.callIndex ? 0 : -1), X(r, "aria-label", U(n).ariaLabel), X(r, "aria-current", t.pinnedCallIndex === U(n).point.callIndex ? "true" : void 0), q(o, U(n).ariaLabel);
			}), ol("pointerenter", r, () => t.onHoverCall(U(n).point.callIndex)), ol("focus", r, () => t.onHoverCall(U(n).point.callIndex)), W("keydown", r, (e) => be(e, U(n).point.callIndex)), W("click", r, (e) => t.onMarkClick(e, U(n).point.callIndex)), K(e, r);
		}), K(e, n);
	};
	return J(P, (e) => {
		t.mode === "cache" ? e(lt) : e(ut, -1);
	}), N(et), N(Ce), cf(Ce, (e) => r = e, () => r), H((e, n) => {
		id(Ce, `width:${t.width}px`), Te = nd(we, 1, "track-y-axis svelte-18b1ucv", null, Te, { scrolled: l() }), Ee = id(we, "", Ee, {
			width: `${g.left}px`,
			height: `${U(d)}px`,
			"margin-bottom": `${-U(d)}px`
		}), X(et, "viewBox", `0 0 ${t.width} ${U(d)}`), X(et, "width", t.width), X(et, "height", U(d)), X(et, "aria-label", t.mode === "cache" ? "Cache usage track. One keyboard stop; use left and right arrows to inspect calls." : "Cost track. One keyboard stop; use left and right arrows to inspect calls."), X(tt, "width", t.width), X(tt, "height", U(d)), X(nt, "x", g.left), X(nt, "y", g.top), X(nt, "width", e), X(nt, "height", U(v)), X(at, "x", g.left + 4), X(at, "y", U(f) + 12), X(st, "x", g.left), X(st, "y", U(p)), X(st, "width", n), X(st, "height", U(m));
	}, [() => Math.max(0, t.width - g.left - g.right), () => Math.max(0, t.width - g.left - g.right)]), ol("pointerleave", Ce, () => t.onHoverCall(null)), K(e, Ce), ft(Se);
}
sl(["click", "keydown"]);
// src/lib/context-river/EconomicsBreakdown.svelte
var vw = /* @__PURE__ */ G("<button type=\"button\" class=\"svelte-51gj1f\">Compaction details</button>"), yw = /* @__PURE__ */ G("<li class=\"svelte-51gj1f\"><span class=\"event-list-label svelte-51gj1f\"><!> <span> </span></span> <span class=\"event-actions svelte-51gj1f\"><!> <button type=\"button\" class=\"svelte-51gj1f\"> </button></span></li>"), bw = /* @__PURE__ */ G("<div class=\"event-breakdown svelte-51gj1f\" role=\"dialog\" tabindex=\"-1\" aria-label=\"Cache &amp; cost event breakdown\"><div class=\"event-breakdown-header svelte-51gj1f\"><strong> </strong> <button type=\"button\" aria-label=\"Close event breakdown\" class=\"svelte-51gj1f\">×</button></div> <button type=\"button\" class=\"zoom-events-button\">Zoom to these calls</button> <ul class=\"svelte-51gj1f\"></ul></div>"), xw = {
	hash: "svelte-51gj1f",
	code: ".event-breakdown.svelte-51gj1f {position:fixed;z-index:6;width:min(300px, calc(100vw - 16px));max-height:min(220px, calc(100vh - 16px));overflow:auto;padding:8px;color:var(--text);background:var(--surface);border:1px solid var(--control-border);border-radius:var(--control-radius);box-shadow:0 8px 24px var(--shadow);}.event-breakdown-header.svelte-51gj1f,\n  li.svelte-51gj1f {display:flex;align-items:start;justify-content:space-between;gap:8px;}.event-breakdown-header.svelte-51gj1f {color:var(--text-strong);font-size:var(--text-sm);}.event-breakdown-header.svelte-51gj1f button:where(.svelte-51gj1f) {padding:1px 6px;font-size:var(--text-lg);line-height:1.1;}ul.svelte-51gj1f {display:grid;gap:7px;margin:7px 0 0;padding:0;list-style:none;font-size:var(--text-xs);}li.svelte-51gj1f > span:where(.svelte-51gj1f) {min-width:0;overflow-wrap:anywhere;}.event-list-label.svelte-51gj1f {display:grid;grid-template-columns:auto minmax(0, 1fr);align-items:center;gap:4px;}li.svelte-51gj1f button:where(.svelte-51gj1f) {max-width:100%;padding:3px 6px;font-size:10px;overflow-wrap:anywhere;}\n  @container river-chart (max-width: 570px) {.event-breakdown.svelte-51gj1f {position:static;width:100%;max-height:180px;margin:8px 0 0;}\n  }.event-actions.svelte-51gj1f {display:flex;flex:0 0 auto;max-width:50%;flex-wrap:wrap;justify-content:flex-end;gap:4px;}"
};
function Sw(e, t) {
	dt(t, !0), Eu(e, xw);
	let n = Z(t, "element", 15, null), r = Z(t, "positionStyle", 3, ""), i = Z(t, "onInspectCompaction", 3, () => {});
	var a = bw(), o = R(a), s = R(o), c = B(s), l = V(s, 2);
	N(o);
	var u = V(o, 2), d = V(u, 2);
	Y(d, 21, () => t.breakdown.events, (e) => e.id, (e, n) => {
		var r = yw(), a = R(r), o = R(a);
		yC(o, {
			get kind() {
				return U(n).kind;
			},
			get direction() {
				return U(n).direction;
			},
			size: 18
		});
		var s = B(V(o, 2));
		N(a);
		var c = V(a, 2), l = R(c), u = (e) => {
			var t = vw();
			W("click", t, () => i()(U(n).compactionId)), K(e, t);
		};
		J(l, (e) => {
			U(n).kind === "compaction" && e(u);
		});
		var d = V(l, 2), f = B(d);
		N(c), N(r), H(() => {
			q(s, `${U(n).label ?? ""} · call ${U(n).callIndex ?? ""}`), q(f, `Inspect call ${U(n).callIndex ?? ""}`);
		}), W("click", d, () => t.onInspect(U(n).callIndex)), K(e, r);
	}), N(d), N(a), cf(a, (e) => n(e), () => n()), H((e) => {
		id(a, r()), q(c, `${t.breakdown.events.length ?? ""}
      ${t.breakdown.events.length === 1 ? "event" : "events"} · calls ${e ?? ""}`), X(l, "id", t.breakdown.closeButtonId), u.disabled = !t.canZoomIn;
	}, [() => t.breakdown.callIndices.join(", ")]), W("keydown", a, function(e) {
		e.key === "Escape" && (e.preventDefault(), e.stopPropagation(), t.onClose());
	}), W("click", l, function(...e) {
		t.onClose?.apply(this, e);
	}), W("click", u, function(...e) {
		t.onZoom?.apply(this, e);
	}), K(e, a), ft();
}
sl(["keydown", "click"]);
// src/lib/context-river/GroupBreakdown.svelte
var Cw = /* @__PURE__ */ G("<li> </li>"), ww = /* @__PURE__ */ G("<p class=\"svelte-17hzezc\">Showing the first 12 members.</p>"), Tw = /* @__PURE__ */ G("<div class=\"group-breakdown svelte-17hzezc\" role=\"dialog\" tabindex=\"-1\"><div class=\"event-breakdown-header svelte-17hzezc\"><strong> </strong> <button id=\"group-breakdown-close\" type=\"button\" aria-label=\"Close item type breakdown\" class=\"svelte-17hzezc\">×</button></div> <p class=\"svelte-17hzezc\"> </p> <ul class=\"svelte-17hzezc\"></ul> <!> <button type=\"button\">Show items here</button></div>"), Ew = {
	hash: "svelte-17hzezc",
	code: ".group-breakdown.svelte-17hzezc {position:fixed;box-sizing:border-box;z-index:6;width:min(340px, calc(100vw - 16px));max-height:min(220px, calc(100vh - 16px));overflow:auto;padding:9px;color:var(--text);background:var(--surface);border:1px solid var(--control-border);border-radius:var(--control-radius);box-shadow:0 8px 24px var(--shadow);}.event-breakdown-header.svelte-17hzezc {display:flex;align-items:start;justify-content:space-between;gap:8px;color:var(--text-strong);font-size:var(--text-sm);}.event-breakdown-header.svelte-17hzezc button:where(.svelte-17hzezc) {padding:1px 6px;font-size:var(--text-lg);line-height:1.1;}p.svelte-17hzezc {margin:7px 0;color:var(--text);font-size:var(--text-xs);}ul.svelte-17hzezc {max-height:150px;overflow:auto;margin:7px 0;padding-left:18px;color:var(--text);font-size:var(--text-xs);}"
};
function eT(e, t) {
	dt(t, !0), Eu(e, Ew);
	let n = Z(t, "callUsage", 3, ""), r, i = /* @__PURE__ */ I(340), a = /* @__PURE__ */ I(220), o = /* @__PURE__ */ I(1280), s = /* @__PURE__ */ I(800), c = /* @__PURE__ */ F(() => Math.max(8, Math.min(t.anchor.x + 8, U(o) - U(i) - 8))), l = /* @__PURE__ */ F(() => Math.max(8, Math.min(t.anchor.y + 8, U(s) - U(a) - 8)));
	yf(() => {
		let e = () => {
			L(o, window.innerWidth, !0), L(s, window.innerHeight, !0);
			let e = r.getBoundingClientRect();
			L(i, e.width, !0), L(a, e.height, !0);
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
	var f = R(u), p = R(f), m = B(p), h = V(p, 2);
	N(f);
	var g = V(f, 2), _ = B(g), v = V(g, 2);
	Y(v, 21, () => t.memberLabels, du, (e, t, n, r) => {
		var i = Cw(), a = B(i, !0);
		H(() => q(a, U(t))), K(e, i);
	}), N(v);
	var y = V(v, 2), b = (e) => {
		K(e, ww());
	};
	J(y, (e) => {
		t.memberCount > 12 && e(b);
	});
	var x = V(y, 2);
	N(u), cf(u, (e) => r = e, () => r), H(() => {
		X(u, "aria-label", `Item type ${t.label} breakdown`), d = id(u, "", d, {
			left: `${U(c)}px`,
			top: `${U(l)}px`
		}), q(m, `Item type: ${t.label ?? ""}`), q(_, `${t.memberCount ?? ""}
    ${t.memberCount === 1 ? "member" : "members"}${t.callIndex === null ? "" : ` at call ${t.callIndex}${n()}`}.`);
	}), W("keydown", u, function(e) {
		e.key === "Escape" && (e.preventDefault(), e.stopPropagation(), t.onClose());
	}), W("click", h, function(...e) {
		t.onClose?.apply(this, e);
	}), W("click", x, function(...e) {
		t.onShowItems?.apply(this, e);
	}), K(e, u), ft();
}
sl(["keydown", "click"]);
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
var aT = /* @__PURE__ */ G("<div class=\"toggle-group cache-view-toggle\" role=\"group\" aria-label=\"Cache view\"><span class=\"toggle-label\">Cache view</span> <button type=\"button\">Tokens</button> <button type=\"button\">Share (%)</button><!></div>"), oT = /* @__PURE__ */ G("<div class=\"economics-track-controls svelte-1x8cxwu\"><div class=\"toggle-group\" role=\"group\" aria-label=\"Cache &amp; cost track\"><button type=\"button\">Cache</button> <button type=\"button\">Cost</button></div> <!> <span class=\"track-title svelte-1x8cxwu\"> </span></div>"), sT = /* @__PURE__ */ G("<span class=\"svelte-1x8cxwu\"><i></i> </span>"), cT = /* @__PURE__ */ G("<span class=\"legend-muted svelte-1x8cxwu\">No supported numeric cache categories</span>"), lT = /* @__PURE__ */ G("<span class=\"inline-availability svelte-1x8cxwu\"> </span>"), uT = /* @__PURE__ */ G("<div class=\"track-legend-group svelte-1x8cxwu\" aria-label=\"Token categories\"><span class=\"legend-group-title svelte-1x8cxwu\">Token categories</span> <div class=\"track-legend svelte-1x8cxwu\"></div></div> <!>", 1), dT = /* @__PURE__ */ G("<span class=\"svelte-1x8cxwu\"><i class=\"swatch api-equivalent svelte-1x8cxwu\"></i>Subscription · USD</span>"), fT = /* @__PURE__ */ G("<div class=\"track-legend-group svelte-1x8cxwu\" aria-label=\"Cost values\"><span class=\"legend-group-title svelte-1x8cxwu\">Cost values</span> <div class=\"track-legend svelte-1x8cxwu\"><span class=\"svelte-1x8cxwu\"><i class=\"swatch cost svelte-1x8cxwu\"></i>Billed · USD</span> <!></div></div>"), pT = /* @__PURE__ */ G("<span class=\"svelte-1x8cxwu\"><!>Share rise/drop</span>"), mT = /* @__PURE__ */ G("<p class=\"availability-summary svelte-1x8cxwu\"> </p>"), hT = /* @__PURE__ */ G("<div class=\"track-legend-groups essential-legend svelte-1x8cxwu\"><!></div> <details class=\"economics-legend svelte-1x8cxwu\"><summary class=\"disclosure svelte-1x8cxwu\">Key</summary> <div class=\"track-legend-group svelte-1x8cxwu\" aria-label=\"Events\"><span class=\"legend-group-title svelte-1x8cxwu\">Events</span> <div class=\"track-legend svelte-1x8cxwu\"><!> <span class=\"svelte-1x8cxwu\"><!>Compaction</span> <span class=\"svelte-1x8cxwu\"><!>Model / provider change</span></div></div> <div class=\"track-legend-group svelte-1x8cxwu\" aria-label=\"Data quality\"><span class=\"legend-group-title svelte-1x8cxwu\">Data quality</span> <div class=\"track-legend svelte-1x8cxwu\"><span class=\"svelte-1x8cxwu\"><i class=\"swatch uncertain svelte-1x8cxwu\"></i>Partial / unsupported</span> <span class=\"svelte-1x8cxwu\"><i class=\"swatch missing svelte-1x8cxwu\"></i>Missing</span> <span class=\"svelte-1x8cxwu\"><i class=\"swatch zero svelte-1x8cxwu\"></i>Measured zero</span></div></div> <!></details>", 1), gT = /* @__PURE__ */ G("<div class=\"economics-track-header svelte-1x8cxwu\" role=\"group\" aria-label=\"Cache &amp; cost controls and legend\"><button class=\"economics-disclosure disclosure svelte-1x8cxwu\" type=\"button\" aria-controls=\"economics-expanded\"><span>Cache &amp; cost</span></button> <div id=\"economics-expanded\"><!> <!></div></div>"), _T = {
	hash: "svelte-1x8cxwu",
	code: ".economics-disclosure.svelte-1x8cxwu {justify-self:start;display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:4px 0;border:0;border-radius:0;background:transparent;color:var(--secondary);font:inherit;font-size:var(--text-md);}.economics-disclosure.svelte-1x8cxwu:hover {background:transparent;color:var(--text);}.economics-track-header.svelte-1x8cxwu {position:sticky;left:0;z-index:3;display:grid;width:100%;gap:6px;margin:0 0 8px;padding:8px 0;border:0;border-top:1px solid var(--separator);border-radius:0;background:var(--surface);}.economics-track-controls.svelte-1x8cxwu {display:flex;flex-wrap:wrap;align-items:center;gap:7px 14px;color:var(--text);font-size:var(--text-sm);}.economics-legend.svelte-1x8cxwu {min-width:0;color:var(--text);font-size:var(--text-xs);}.economics-legend[open].svelte-1x8cxwu {padding-top:2px;}.economics-legend.svelte-1x8cxwu summary:where(.svelte-1x8cxwu) {width:fit-content;color:var(--secondary);cursor:pointer;}.track-legend-groups.svelte-1x8cxwu {display:flex;flex-wrap:wrap;align-items:start;gap:8px 18px;padding-top:6px;color:var(--text);font-size:var(--text-sm);}.essential-legend.svelte-1x8cxwu {padding:2px 0 0;}.legend-muted.svelte-1x8cxwu,\n  .availability-summary.svelte-1x8cxwu {color:var(--secondary);}.inline-availability.svelte-1x8cxwu {align-self:center;max-width:38rem;color:var(--warning);line-height:1.35;}.availability-summary.svelte-1x8cxwu {margin:6px 0;line-height:1.4;}.track-title.svelte-1x8cxwu {min-width:0;color:var(--text);font-weight:650;overflow-wrap:anywhere;}.track-legend-group.svelte-1x8cxwu {display:flex;flex-wrap:wrap;align-items:center;gap:5px 12px;min-width:0;}.legend-group-title.svelte-1x8cxwu {color:var(--text-strong);font-weight:650;}.track-legend.svelte-1x8cxwu {display:flex;flex-wrap:wrap;gap:5px 12px;align-items:center;}.track-legend.svelte-1x8cxwu span:where(.svelte-1x8cxwu) {display:inline-flex;align-items:center;gap:4px;max-width:100%;overflow-wrap:anywhere;}.swatch.svelte-1x8cxwu {display:inline-block;width:10px;height:10px;border:1px solid var(--text);border-radius:var(--radius-small);flex:0 0 auto;}.swatch.read.svelte-1x8cxwu,\n  .swatch.cacheRead.svelte-1x8cxwu {background:var(--cache-read);}.swatch.write.svelte-1x8cxwu,\n  .swatch.cacheWrite.svelte-1x8cxwu {background:repeating-linear-gradient(\n      135deg,\n      var(--cache-write) 0 3px,\n      var(--cache-write-mark) 3px 4px\n    );}.swatch.fresh.svelte-1x8cxwu {background:radial-gradient(circle, var(--cache-fresh-mark) 1px, var(--cache-fresh) 1.5px);}.swatch.nonread.svelte-1x8cxwu,\n  .swatch.nonRead.svelte-1x8cxwu {background:repeating-linear-gradient(\n      135deg,\n      var(--cache-nonread) 0 3px,\n      var(--cache-nonread-mark) 3px 4px\n    );}.swatch.uncached.svelte-1x8cxwu {background:radial-gradient(circle, var(--cache-fresh-mark) 1px, var(--cache-fresh) 1.5px);}.swatch.uncertain.svelte-1x8cxwu {background:transparent;border-color:var(--warning);transform:rotate(45deg) scale(0.78);}.swatch.change-rise.svelte-1x8cxwu,\n  .swatch.change-drop.svelte-1x8cxwu {display:inline-flex;align-items:center;justify-content:center;width:14px;border:0;color:var(--event-warning-text);background:var(--event-warning);font-size:10px;font-style:normal;font-weight:800;line-height:1;}.swatch.change-drop.svelte-1x8cxwu {margin-left:-4px;}.swatch.compaction.svelte-1x8cxwu,\n  .swatch.target.svelte-1x8cxwu {display:inline-flex;width:16px;justify-content:center;border-color:var(--accent);background:var(--action);color:var(--active-text);font-size:7px;font-style:normal;font-weight:750;}.swatch.target.svelte-1x8cxwu {border-radius:0;transform:rotate(45deg) scale(0.8);}.swatch.missing.svelte-1x8cxwu {background:transparent;border-style:dashed;}.swatch.zero.svelte-1x8cxwu {border-radius:50%;background:transparent;}.swatch.cost.svelte-1x8cxwu {border-radius:50%;background:var(--cost);}.swatch.api-equivalent.svelte-1x8cxwu {border-radius:50%;background:transparent;border-color:var(--api-cost);}\n  @container river-chart (max-width: 570px) {.economics-track-controls.svelte-1x8cxwu {align-items:start;}.track-legend.svelte-1x8cxwu {gap:5px 9px;}\n  }"
};
function vT(e, t) {
	dt(t, !0), Eu(e, _T);
	let n = Z(t, "hasApiEquivalentCost", 3, !1), r = Z(t, "headerElement", 15), i = Z(t, "triggerElement", 15);
	var a = gT(), o = R(a);
	cf(o, (e) => i(e), () => i());
	var s = V(o, 2), c = R(s), l = (e) => {
		var n = oT(), r = R(n), i = R(r), a = V(i, 2);
		N(r);
		var o = V(r, 2), s = (e) => {
			var n = aT(), r = V(R(n), 2), i = V(r, 2);
			tm(V(i), {
				id: "cache-share-note",
				label: "About Share (%)",
				children: (e, t) => {
					ve(), K(e, vl("Shows cache reads, cache writes and fresh input as shares of each call's input tokens.\n              Calls with missing, partial or zero input are marked, not drawn as zero."));
				},
				$$slots: { default: !0 }
			}), N(n), H(() => {
				X(r, "aria-pressed", t.cacheView === "tokens"), X(i, "aria-pressed", t.cacheView === "share");
			}), W("click", r, () => t.onCacheViewChange("tokens")), W("click", i, () => t.onCacheViewChange("share")), K(e, n);
		};
		J(o, (e) => {
			t.mode === "cache" && e(s);
		});
		var c = B(V(o, 2), !0);
		N(n), H(() => {
			X(i, "aria-pressed", t.mode === "cache"), X(a, "aria-pressed", t.mode === "cost"), q(c, t.mode === "cache" ? t.cacheView === "share" ? "Cache share per call · share of each call's input · fixed 0–100% axis" : "Prompt tokens per call · session-wide scale" : "Cost per call · USD · session-wide scale");
		}), W("click", i, () => t.onModeChange("cache")), W("click", a, () => t.onModeChange("cost")), K(e, n);
	};
	J(c, (e) => {
		t.mode !== "off" && e(l);
	});
	var u = V(c, 2), d = (e) => {
		var r = hT(), i = z(r), a = R(i), o = (e) => {
			var n = uT(), r = z(n), i = V(R(r), 2);
			Y(i, 21, () => t.cachePresentation.categories, (e) => e.kind, (e, t) => {
				var n = sT(), r = R(n), i = V(r);
				N(n), H(() => {
					nd(r, 1, `swatch ${U(t).kind}`, "svelte-1x8cxwu"), q(i, `${U(t).label ?? ""}${U(t).availability === "measuredZero" ? " · 0 in this session" : ""}`);
				}), K(e, n);
			}, (e) => {
				K(e, cT());
			}), N(i), N(r), Y(V(r, 2), 17, () => t.cachePresentation.notes, du, (e, t) => {
				var n = lT(), r = B(n, !0);
				H(() => q(r, U(t))), K(e, n);
			}), K(e, n);
		}, s = (e) => {
			var t = fT(), r = V(R(t), 2), i = V(R(r), 2), a = (e) => {
				K(e, dT());
			};
			J(i, (e) => {
				n() && e(a);
			}), N(r), N(t), K(e, t);
		};
		J(a, (e) => {
			t.mode === "cache" ? e(o) : e(s, -1);
		}), N(i);
		var c = V(i, 2), l = V(R(c), 2), u = V(R(l), 2), d = R(u), f = (e) => {
			var t = pT();
			yC(R(t), {
				kind: "ratioChange",
				direction: "rise",
				size: 16
			}), ve(), N(t), K(e, t);
		};
		J(d, (e) => {
			t.mode === "cache" && e(f);
		});
		var p = V(d, 2);
		yC(R(p), {
			kind: "compaction",
			size: 16
		}), ve(), N(p);
		var m = V(p, 2);
		yC(R(m), {
			kind: "targetChange",
			size: 16
		}), ve(), N(m), N(u), N(l);
		var h = V(l, 4), g = (e) => {
			var n = mT(), r = B(n);
			H(() => q(r, `Billed calls show the cost the agent recorded, or an estimate at the provider's rate
            when it recorded none. Subscription calls show what they would have cost at the lab's
            API rate. A shaded bar marks a range. ${t.costCopy.note ?? ""}`)), K(e, n);
		};
		J(h, (e) => {
			t.mode === "cost" && e(g);
		}), N(c), K(e, r);
	};
	J(u, (e) => {
		t.mode !== "off" && e(d);
	}), N(s), N(a), cf(a, (e) => r(e), () => r()), H(() => {
		X(o, "aria-expanded", t.mode !== "off"), X(s, "hidden", t.mode === "off");
	}), W("pointerdown", a, (e) => e.stopPropagation()), W("click", a, (e) => e.stopPropagation()), W("click", o, () => t.onModeChange(t.mode === "off" ? t.lastMode : "off")), K(e, a), ft();
}
sl(["pointerdown", "click"]);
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
			var T = n.length + e.length + r.length, ee = T < h ? Array(h - T + 1).join(u) : "";
			switch (g && m && (e = t(ee + e, ee.length ? h - r.length : 1e400), ee = ""), d) {
				case "<":
					e = n + e + r + ee;
					break;
				case "=":
					e = n + ee + e + r;
					break;
				case "^":
					e = ee.slice(0, T = ee.length >> 1) + n + e + r + ee.slice(T);
					break;
				default: e = ee + n + e + r;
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
	let { endCall: r, separateCall: i } = f0(e, t);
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
function rA(e, t, n) {
	return (r) => {
		let i = e.get(r), a = e.get(r - 1);
		return i !== void 0 && a !== void 0 ? (a + i) / 2 : i === void 0 ? n : i - Math.min(t / 2, 16);
	};
}
function iA(e, t) {
	return py().x((e) => e.x).y0((e) => e.y0).y1((e) => e.y1).curve(t ? ly : o2)(aA(e)) ?? "";
}
function aA(e) {
	if (e.length < 3) return e;
	let t = [e[0]];
	for (let n = 1; n < e.length - 1; n += 1) {
		let r = e[n - 1], i = e[n], a = e[n + 1];
		(r.y0 !== i.y0 || i.y0 !== a.y0 || r.y1 !== i.y1 || i.y1 !== a.y1) && t.push(i);
	}
	return t.push(e[e.length - 1]), t;
}
function oA(e) {
	return (e.y0 + e.y1) / 2;
}
function sA(e) {
	let t = [...new Set(e)].sort((e, t) => e - t), n = [];
	for (let e of t) {
		let t = n[n.length - 1];
		t && e === t[t.length - 1] + 1 ? t.push(e) : n.push([e]);
	}
	return n;
}
function cA(e, t, n) {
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
function lA(e, t, n) {
	return e.itemById.has(n) ? e.analysis.displayWeightUnit === "calculatedTokens" || e.analysis.displayWeightUnit === "estimatedTokens" ? e.itemEstimateByProfile.get(n)?.get(t.tokenizationProfileId ?? "")?.tokens ?? 0 : 1 : 0;
}
function uA(e, t, n) {
	let r = e.analysis.modelCalls, i = Math.max(0, t - n.left - n.right);
	if (r.length === 0 || i === 0) return [];
	let a = r.length > 1 ? i / (r.length - 1) : i;
	return r.map((t, o) => ({
		callIndex: t.index,
		x: r.length > 1 ? n.left + o * a : n.left + i / 2,
		totalDisplayWeight: t.contextItemIds.reduce((n, r) => n + lA(e, t, r), 0)
	}));
}
function dA(e) {
	return e.reduce((e, t) => t.y1 > t.y0 ? Math.min(e, t.y1 - t.y0) : e, 1e400);
}
function fA(e, t, n) {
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
	let u = n ? [...n] : uA(e, t.width, t.margin), d = s > 1 ? a / (s - 1) : a, f = new Map(u.map((e) => [e.callIndex, e.x])), p = Math.max(0, ...u.map((e) => e.totalDisplayWeight)), m = t.verticalDomainMax ?? p, h = Number.isFinite(m) && m >= 0 ? m : p, g = eA().domain([0, Math.max(1, h)]).range([t.margin.top + o, t.margin.top]), _ = /* @__PURE__ */ new Map(), v = /* @__PURE__ */ new Map();
	for (let n of r.modelCalls) {
		let r = 0, i = c ? [...l.entries()].map(([e, t]) => ({
			key: `kind:${e}`,
			memberItemIds: t
		})) : (e.orderedItemIdsByCall.get(n.index) ?? []).map((e) => ({
			key: e,
			memberItemIds: [e]
		}));
		for (let a of i) {
			let i = a.memberItemIds.reduce((t, r) => t + (e.contextSetByCall.get(n.index)?.has(r) ? lA(e, n, r) : 0), 0);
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
	let y = rA(f, d, t.margin.left + a), b = r.compactions.map((e) => {
		let t = d0(e), n = t === null ? void 0 : f.get(t);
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
	let T = [], ee = [];
	if (c) for (let [n, i] of l) {
		let a = sA(r.modelCalls.filter((t) => i.some((n) => e.contextSetByCall.get(t.index)?.has(n))).map((e) => e.index));
		for (let [e, r] of a.entries()) {
			let a = r.flatMap((e) => {
				let t = _.get(`kind:${n}`)?.get(e);
				return t ? [t] : [];
			});
			if (a.length === 0) continue;
			let o = cA(a, d, t), s = dA(o), c = s < t.minimumVisibleThickness, l = iA(o, !1);
			T.push({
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
			let e = oA(o[o.length - 1]);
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
		g && h && (o = [...o, g], n.kind === "system" && ee.push({
			key: `${h}:version`,
			itemId: h,
			callIndex: g.callIndex,
			x: g.x,
			y0: g.y0,
			y1: g.y1
		})), o = o.length === 1 && (p || l) ? [cA(o, d, t)[0], o[0]] : cA(o, d, t);
		let v = dA(o), b = v < t.minimumVisibleThickness, C = iA(o, s);
		T.push({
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
	let E = Math.max(8, Math.min(d * .25, 24)), D = (e, t, n, r, i, a, o = "removed") => {
		let s = y(a);
		return {
			key: JSON.stringify([
				e.id,
				o,
				t,
				r
			]),
			fromItemId: t,
			toItemId: r,
			compactionId: e.id,
			summaryItemId: e.summaryItemId,
			kind: o,
			targetBeforeModelCall: a,
			sourceX: n.x,
			sourceY: oA(n),
			sourceY0: n.y0,
			sourceY1: n.y1,
			targetX: s,
			summaryY: oA(i),
			summaryY0: i.y0,
			summaryY1: i.y1,
			...tA(n.x, n.y0, n.y1, s, i.y0, i.y1, E)
		};
	}, O = c ? [] : r.compactions.flatMap((t) => {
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
		}), s = i ? [D(t, i.itemId, i.point, t.summaryItemId, n, t.beforeModelCall, "input")] : [], c = C.filter((e) => e.compaction === t).map((e) => D(t, e.itemId, e.source, e.itemId, e.target, t.beforeModelCall, "kept"));
		return [
			...o,
			...s,
			...c
		];
	});
	return {
		chartUnit: r.displayWeightUnit,
		columns: u,
		ribbons: T,
		compactions: b,
		lineageConnectors: O,
		versionMarks: ee,
		innerWidth: a,
		innerHeight: o,
		maxTotalDisplayWeight: p
	};
}
// src/lib/context-river/horizontal-projection.ts
function pA(e, t, n, r) {
	let i = t - r.left - r.right, a = Math.max(0, n - r.left - r.right);
	if (a === 0 || i <= 0) return [];
	let o = a / i;
	return e.map((e) => ({
		...e,
		x: r.left + (e.x - r.left) * o
	}));
}
function mA(e, t, n, r) {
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
	let c = pA(e.columns, t, n, r), l = new Map(c.map((e) => [e.callIndex, e.x])), u = c.length > 1 ? i / (c.length - 1) : i, d = rA(l, u, r.left + i), f = (e) => {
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
		let i = iA(r, e.linear === !0);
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
function hA(e, t, n) {
	return !Number.isFinite(n.left) || !Number.isFinite(n.right) || n.right < n.left ? !1 : t.some((t) => {
		if (t.itemId !== e || t.points.length === 0) return !1;
		let r = 1e400, i = -1e400;
		for (let e of t.points) Number.isFinite(e.x) && (r = Math.min(r, e.x), i = Math.max(i, e.x));
		return i >= n.left && r <= n.right;
	});
}
function gA(e, t) {
	return e.some((e) => e.startCall <= t && t <= e.endCall);
}
function _A(e, t, n, r = null) {
	if (r !== null && gA(e, r)) return t.some((e) => e.callIndex === r) ? r : null;
	if (e.length === 0 || t.length === 0) return null;
	let i = Number.isFinite(n) ? n : r === null ? NaN : t.find((e) => e.callIndex === r)?.x ?? NaN;
	if (!Number.isFinite(i)) return null;
	let a = null;
	for (let n of t) {
		if (!gA(e, n.callIndex) || !Number.isFinite(n.x)) continue;
		let t = Math.abs(n.x - i);
		(a === null || t < a.distance) && (a = {
			...n,
			distance: t
		});
	}
	return a ? a.callIndex : null;
}
function vA(e) {
	return e ** 1.7;
}
function yA() {
	return {
		pointers: [],
		gesture: null,
		suppressClick: !1
	};
}
function bA(e, t) {
	return e.filter((e) => e.pointerId !== t);
}
function xA(e, t) {
	let n = t ? t.map((t) => e.find((e) => e.pointerId === t)) : e.slice(0, 2);
	if (n.length < 2 || n.some((e) => e === void 0)) return null;
	let r = n[0], i = n[1];
	return {
		x: (r.x + i.x) / 2,
		y: (r.y + i.y) / 2
	};
}
function SA(e, t, n) {
	if (t.pointerType === "mouse" && t.button !== 0 && t.button !== 1) return {
		state: e,
		effects: []
	};
	let r = TA(e.pointers, t), i = {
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
			startDistance: Math.max(1, EA(e, t)),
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
function CA(e, t, n) {
	if (!e.pointers.some((e) => e.pointerId === t.pointerId)) return {
		state: e,
		effects: []
	};
	let r = TA(e.pointers, t), i = {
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
		let o = xA(r, a.pointerIds);
		return o ? {
			state: i,
			effects: [{
				kind: "pinch-zoom",
				centerX: o.x,
				distance: Math.max(1, EA(e, n)),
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
function wA(e, t, n) {
	if (!e.pointers.some((e) => e.pointerId === t)) return {
		state: e,
		effects: []
	};
	let r = bA(e.pointers, t), i = [{ kind: "clear-selection" }], a = e.gesture, o = a, s = e.suppressClick;
	if (a?.kind === "pinch") {
		if (s = !0, i.push({ kind: "suppress-click" }), a.pointerIds.includes(t)) {
			let e = xA(r);
			o = r.length >= 2 && e && n.pinchAnchor ? {
				kind: "pinch",
				pointerIds: [r[0].pointerId, r[1].pointerId],
				startDistance: Math.max(1, EA(r[0], r[1])),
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
function TA(e, t) {
	let n = e.findIndex((e) => e.pointerId === t.pointerId);
	return n < 0 ? [...e, t] : e.map((e, r) => r === n ? t : e);
}
function EA(e, t) {
	return Math.hypot(t.x - e.x, t.y - e.y);
}
// src/lib/context-river/ContextRiver.svelte
var ej = 0, tj = /* @__PURE__ */ G("<div class=\"vertical-axis-margin-cover svelte-13ao2q1\"></div>"), nj = /* @__PURE__ */ G("<span> </span>"), rj = /* @__PURE__ */ _l("<path fill=\"black\" vector-effect=\"non-scaling-stroke\"></path>"), ij = /* @__PURE__ */ _l("<path fill=\"black\"></path>"), aj = /* @__PURE__ */ _l("<pattern width=\"8\" height=\"8\" patternUnits=\"userSpaceOnUse\"><rect width=\"8\" height=\"8\" fill=\"var(--input-gap-base)\" opacity=\".08\"></rect><path d=\"M-2 2L2-2M0 8L8 0M6 10L10 6\" stroke=\"var(--input-gap)\" stroke-width=\"1\" opacity=\".45\"></path></pattern><mask maskUnits=\"userSpaceOnUse\" style=\"mask-type:luminance\"><rect fill=\"white\"></rect><g><!><!></g></mask>", 1), oj = /* @__PURE__ */ _l("<linearGradient gradientUnits=\"userSpaceOnUse\"><stop offset=\"0%\"></stop><stop offset=\"100%\"></stop></linearGradient>"), sj = /* @__PURE__ */ _l("<line class=\"weight-gridline svelte-13ao2q1\"></line>"), cj = /* @__PURE__ */ _l("<line class=\"column-guide svelte-13ao2q1\"></line>"), lj = /* @__PURE__ */ _l("<g class=\"compaction-marker svelte-13ao2q1\"><title> </title><line class=\"svelte-13ao2q1\"></line><text class=\"svelte-13ao2q1\"> </text></g>"), uj = /* @__PURE__ */ _l("<path class=\"compaction-merge svelte-13ao2q1\" aria-hidden=\"true\"></path>"), dj = /* @__PURE__ */ _l("<title> </title>"), fj = /* @__PURE__ */ _l("<g><path vector-effect=\"non-scaling-stroke\"></path><path class=\"ribbon-hit svelte-13ao2q1\" vector-effect=\"non-scaling-stroke\" pointer-events=\"fill\" role=\"button\"><!></path></g>"), pj = /* @__PURE__ */ _l("<path class=\"unreconciled-input\"></path>"), mj = /* @__PURE__ */ _l("<!><path class=\"reported-input-line svelte-13ao2q1\"></path>", 1), hj = /* @__PURE__ */ _l("<g class=\"reported-input-overlay svelte-13ao2q1\" aria-hidden=\"true\" data-testid=\"reported-input-overlay\"></g>"), gj = /* @__PURE__ */ _l("<rect class=\"turn-shading svelte-13ao2q1\"></rect>"), _j = /* @__PURE__ */ _l("<line class=\"turn-boundary svelte-13ao2q1\"></line>"), vj = /* @__PURE__ */ _l("<path class=\"warming-mark svelte-13ao2q1\" aria-hidden=\"true\" d=\"M0 -5 4 0 0 5 -4 0Z\"></path>"), yj = /* @__PURE__ */ _l("<g role=\"button\"><!><rect width=\"44\" height=\"38\" class=\"svelte-13ao2q1\"></rect><text text-anchor=\"middle\" class=\"svelte-13ao2q1\"> </text></g>"), bj = /* @__PURE__ */ _l("<!><!>", 1), xj = /* @__PURE__ */ _l("<rect class=\"turn-boundary-hit svelte-13ao2q1\" height=\"10\"><title> </title></rect>"), Sj = /* @__PURE__ */ _l("<path class=\"lineage-connector visible svelte-13ao2q1\" vector-effect=\"non-scaling-stroke\"></path>"), Cj = /* @__PURE__ */ _l("<path></path><!>", 1), wj = /* @__PURE__ */ _l("<path class=\"emphasis-edge svelte-13ao2q1\" stroke-width=\"3.5\" vector-effect=\"non-scaling-stroke\"></path><path class=\"ribbon-emphasis hovered svelte-13ao2q1\" vector-effect=\"non-scaling-stroke\"></path>", 1), Tj = /* @__PURE__ */ _l("<path class=\"emphasis-edge svelte-13ao2q1\" stroke-width=\"4.5\" vector-effect=\"non-scaling-stroke\"></path><path class=\"ribbon-emphasis selected svelte-13ao2q1\" vector-effect=\"non-scaling-stroke\"></path>", 1), Ej = /* @__PURE__ */ _l("<line class=\"version-mark svelte-13ao2q1\" vector-effect=\"non-scaling-stroke\"></line>"), eM = /* @__PURE__ */ _l("<rect class=\"zoom-selection svelte-13ao2q1\"></rect>"), tM = /* @__PURE__ */ _l("<line class=\"turn-edge svelte-13ao2q1\"></line>"), nM = /* @__PURE__ */ _l("<line class=\"crosshair svelte-13ao2q1\"></line>"), rM = /* @__PURE__ */ _l("<line class=\"pin-line svelte-13ao2q1\"></line>"), iM = /* @__PURE__ */ G("<div role=\"status\"><strong class=\"svelte-13ao2q1\"> </strong> <span> </span> <span> </span></div>"), aM = /* @__PURE__ */ G("<span class=\"svelte-13ao2q1\"><i class=\"svelte-13ao2q1\"></i> </span>"), oM = /* @__PURE__ */ G("<div class=\"group-type-legend svelte-13ao2q1\" role=\"group\" aria-label=\"Item type legend\"><strong class=\"svelte-13ao2q1\">Item types</strong> <!></div>"), sM = /* @__PURE__ */ G("<span class=\"svelte-13ao2q1\"><svg width=\"8\" height=\"10\" aria-hidden=\"true\" class=\"svelte-13ao2q1\"><path class=\"warming-mark svelte-13ao2q1\" d=\"M4 0 8 5 4 10 0 5Z\"></path></svg>Cache warming</span>"), cM = /* @__PURE__ */ G("<span class=\"svelte-13ao2q1\"><i class=\"input-gap-key svelte-13ao2q1\"></i>Unreconciled input<!></span>"), lM = /* @__PURE__ */ G("<span class=\"input-comparison-readout svelte-13ao2q1\"> <!> tokens</span>"), uM = /* @__PURE__ */ G("<span class=\"input-comparison-readout svelte-13ao2q1\"> </span>"), dM = /* @__PURE__ */ G("<span class=\"input-comparison-readout svelte-13ao2q1\">Hover or pin a call to compare its estimated and reported input.</span>"), fM = /* @__PURE__ */ G("<span class=\"svelte-13ao2q1\"><i class=\"input-reference-key svelte-13ao2q1\"></i>Reported input</span> <!> <!>", 1), pM = /* @__PURE__ */ G("<div class=\"input-reference-legend svelte-13ao2q1\" role=\"group\" aria-label=\"Input reference legend\"><!> <!></div>"), mM = /* @__PURE__ */ G("<div class=\"economics-readout svelte-13ao2q1\" aria-label=\"Cache &amp; cost call readout\"> </div>"), hM = /* @__PURE__ */ G("<div class=\"vertical-scale-controls svelte-13ao2q1\"><div class=\"toggle-group svelte-13ao2q1\" role=\"group\" aria-label=\"Vertical scale\"><span class=\"toggle-label\">Vertical scale</span> <button type=\"button\">Session scale</button> <button type=\"button\">Visible calls</button></div> <div class=\"toggle-group svelte-13ao2q1\" role=\"group\" aria-label=\"River display\"><span class=\"toggle-label\">Display</span> <button type=\"button\">Items</button> <button type=\"button\">Item types</button></div></div> <div class=\"chart-frame svelte-13ao2q1\"><div class=\"chart-plot svelte-13ao2q1\"><!> <div class=\"vertical-axis-overlay svelte-13ao2q1\" role=\"img\"></div> <div class=\"river-scroll svelte-13ao2q1\" data-testid=\"river-host\" role=\"application\" tabindex=\"0\" aria-label=\"Context River\" aria-describedby=\"context-river-description\"><span id=\"context-river-description\" class=\"sr-only\"> </span> <div class=\"river-canvas svelte-13ao2q1\"><svg class=\"river-plot svelte-13ao2q1\"><defs><!><!><pattern id=\"unknown-geometry\" width=\"8\" height=\"8\" patternUnits=\"userSpaceOnUse\"><rect width=\"8\" height=\"8\" fill=\"var(--unknown-fill)\"></rect><path d=\"M0 0V8\" stroke=\"var(--unknown-mark)\" stroke-width=\"2\" opacity=\".65\"></path></pattern></defs><rect class=\"plot-background svelte-13ao2q1\"></rect><!><!><!><g data-testid=\"river-ribbon-geometry\"><!><!></g><!></svg> <svg class=\"river-overlay svelte-13ao2q1\"><!><!><!><!><g aria-hidden=\"true\"><!><!><!><!></g><!><!><!><!></svg></div> <!> <!> <!> <!> <!></div></div> <!> <!> <!></div>", 1), gM = {
	hash: "svelte-13ao2q1",
	code: ".vertical-scale-controls.svelte-13ao2q1 {display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:6px 0 10px;color:var(--secondary);font-size:var(--text-md);}.vertical-scale-controls.svelte-13ao2q1 > .toggle-group:where(.svelte-13ao2q1) {white-space:nowrap;}.chart-frame.svelte-13ao2q1 {position:relative;max-width:100%;container:river-chart / inline-size;}.group-type-legend.svelte-13ao2q1 {position:sticky;left:0;display:flex;flex-wrap:wrap;align-items:center;gap:5px 12px;width:100%;margin:6px 0 0;padding-left:var(--plot-left);color:var(--text);font-size:var(--text-sm);}.group-type-legend.svelte-13ao2q1 strong:where(.svelte-13ao2q1) {color:var(--text-strong);}.group-type-legend.svelte-13ao2q1 span:where(.svelte-13ao2q1) {display:inline-flex;align-items:center;gap:4px;}.group-type-legend.svelte-13ao2q1 i:where(.svelte-13ao2q1) {width:10px;height:10px;border-radius:var(--radius-small);border:1px solid var(--swatch-border);}.group-hover-card.svelte-13ao2q1 {position:absolute;z-index:4;display:grid;gap:2px;width:max-content;max-width:240px;padding:6px 9px;border:1px solid var(--separator);border-left:3px solid var(--group-color);border-radius:var(--control-radius);background:var(--plot);color:var(--text);font-size:var(--text-sm);box-shadow:0 6px 18px var(--shadow);pointer-events:none;transform:translate(14px, 14px);}.group-hover-card.flip.svelte-13ao2q1 {transform:translate(calc(-100% - 14px), 14px);}.group-hover-card.svelte-13ao2q1 strong:where(.svelte-13ao2q1) {color:var(--text-strong);}.chart-plot.svelte-13ao2q1 {position:relative;min-width:0;max-width:100%;}.economics-readout.svelte-13ao2q1 {min-height:28px;padding:0.45rem 0 0 var(--plot-left);color:var(--secondary);font-size:var(--text-sm);font-variant-numeric:tabular-nums;overflow-wrap:anywhere;}.vertical-axis-overlay.svelte-13ao2q1 {position:absolute;z-index:2;left:0;width:var(--plot-left);border-right:1px solid var(--control-border);background:var(--plot);pointer-events:none;}.vertical-axis-margin-cover.svelte-13ao2q1 {position:absolute;z-index:2;top:0;left:0;width:var(--plot-left);border-radius:var(--radius) 0 0 var(--radius);background:var(--plot);pointer-events:none;}.vertical-axis-tick.svelte-13ao2q1 {position:absolute;right:5px;color:var(--text);font-size:10px;line-height:1;white-space:nowrap;transform:translateY(-50%);}.vertical-axis-tick.top.svelte-13ao2q1 {transform:none;}.vertical-axis-tick.bottom.svelte-13ao2q1 {transform:translateY(-100%);}.river-scroll.svelte-13ao2q1 {overflow-x:auto;max-width:100%;overscroll-behavior-x:contain;scrollbar-color:var(--control-border) var(--plot);scrollbar-width:thin;outline:none;user-select:none;-webkit-user-select:none;}.river-scroll.svelte-13ao2q1:focus-visible {outline:2px solid var(--accent);outline-offset:2px;}.river-scroll.svelte-13ao2q1::-webkit-scrollbar {height:9px;}.river-scroll.svelte-13ao2q1::-webkit-scrollbar-track {background:var(--plot);border-radius:var(--control-radius);}.river-scroll.svelte-13ao2q1::-webkit-scrollbar-thumb {background:var(--control-border);border:2px solid var(--plot);border-radius:var(--control-radius);}svg.svelte-13ao2q1 {display:block;background:var(--plot);border-radius:var(--radius);touch-action:pan-y;}.plot-background.svelte-13ao2q1 {fill:var(--plot);}.weight-gridline.svelte-13ao2q1 {stroke:var(--separator);stroke-width:0.75;opacity:0.72;pointer-events:none;}.column-guide.svelte-13ao2q1 {stroke:var(--chart-guide);stroke-width:1;pointer-events:none;}.river-overlay.svelte-13ao2q1 .call-target:where(.svelte-13ao2q1) {pointer-events:all;}.turn-shading.svelte-13ao2q1 {fill:var(--selected-surface);}.turn-boundary.svelte-13ao2q1 {stroke:var(--secondary);stroke-width:1;opacity:0.75;}.turn-boundary-hit.svelte-13ao2q1 {fill:transparent;pointer-events:all;}.call-target.svelte-13ao2q1 {cursor:pointer;color:var(--secondary);}.input-reference-legend.svelte-13ao2q1 svg:where(.svelte-13ao2q1) {background:none;border-radius:0;}.warming-mark.svelte-13ao2q1 {fill:var(--text-strong);pointer-events:none;}.call-target.svelte-13ao2q1 rect:where(.svelte-13ao2q1) {fill:transparent;}.call-target.svelte-13ao2q1 text:where(.svelte-13ao2q1) {fill:currentColor;font-size:var(--text-sm);}.call-target.svelte-13ao2q1:hover,\n  .call-target.svelte-13ao2q1:focus-visible,\n  .call-target.pinned.svelte-13ao2q1 {color:var(--text-strong);outline:none;}.call-target.svelte-13ao2q1:focus-visible rect:where(.svelte-13ao2q1) {stroke:var(--selection);stroke-width:2;}.call-target.condensed.svelte-13ao2q1 {pointer-events:none;}.call-target.condensed.svelte-13ao2q1:focus-visible {pointer-events:all;}.compaction-marker.svelte-13ao2q1 {pointer-events:none;}.compaction-marker.svelte-13ao2q1 line:where(.svelte-13ao2q1) {stroke:var(--compaction);stroke-width:1.5;stroke-dasharray:6 5;}.compaction-marker.svelte-13ao2q1 text:where(.svelte-13ao2q1) {fill:var(--compaction-text);font-size:10px;font-weight:700;letter-spacing:0.08em;}.reported-input-overlay.svelte-13ao2q1 {pointer-events:none;}.reported-input-line.svelte-13ao2q1 {fill:none;stroke:var(--secondary);stroke-width:1.5;stroke-dasharray:5 4;pointer-events:none;}.input-reference-legend.svelte-13ao2q1 {position:sticky;left:0;width:100%;display:flex;flex-wrap:wrap;align-items:center;gap:0.35rem 1rem;padding:0.45rem 0 0.45rem var(--plot-left);color:var(--secondary);font-size:var(--text-sm);}.input-reference-legend.svelte-13ao2q1 span:where(.svelte-13ao2q1) {display:inline-flex;align-items:center;gap:0.4rem;}.input-reference-legend.svelte-13ao2q1 i:where(.svelte-13ao2q1) {display:inline-block;width:18px;height:10px;flex-shrink:0;}.input-reference-key.svelte-13ao2q1 {border-top:2px dashed var(--secondary);margin-top:8px;}.input-gap-key.svelte-13ao2q1 {background:repeating-linear-gradient(\n      135deg,\n      transparent 0 4px,\n      color-mix(in srgb, var(--input-gap) 46%, transparent) 4px 5px\n    );border:1px solid color-mix(in srgb, var(--input-gap-base) 34%, transparent);}.input-comparison-readout.svelte-13ao2q1 {flex-basis:100%;}\n\n  /* Hover and selection never restyle ribbons: that would re-rasterise every\n     ribbon. Emphasis is drawn in .river-overlay instead. */.river-canvas.svelte-13ao2q1 {position:relative;}\n  /* Composite the overlay, not the ribbon SVG: promoting the ribbon SVG changes\n     how Chrome hit-tests sub-pixel ribbons. */.river-overlay.svelte-13ao2q1 {position:absolute;top:0;left:0;background:none;pointer-events:none;will-change:transform;}.ribbon.svelte-13ao2q1 {pointer-events:none;fill-opacity:0.88;stroke-opacity:0.88;}.ribbon-group.unknown.svelte-13ao2q1 .ribbon:where(.svelte-13ao2q1) {fill-opacity:0.92;}.emphasis-edge.svelte-13ao2q1 {fill:none;stroke:var(--plot);}.ribbon-emphasis.svelte-13ao2q1 {fill-opacity:1;}.ribbon-emphasis.hovered.svelte-13ao2q1 {stroke:var(--selection-soft);stroke-width:1.5;}.ribbon-emphasis.selected.svelte-13ao2q1 {stroke:var(--selection);stroke-width:2.5;}.ribbon.subpixel.svelte-13ao2q1 {paint-order:stroke;}.ribbon-hit.svelte-13ao2q1 {fill:transparent;stroke:transparent;stroke-width:0;cursor:pointer;pointer-events:fill;\n    /* The browser draws its focus ring around the path before the horizontal zoom\n       scales it, which stretches the ring's rounded ends far past the ribbon. The\n       :focus-visible stroke below marks keyboard focus instead. */outline:none;}.ribbon-hit.svelte-13ao2q1:focus-visible {stroke:var(--selection-focus);stroke-width:3;outline:none;}.compaction-merge.svelte-13ao2q1 {opacity:0.4;pointer-events:none;}\n  /* This overlays a 0.4 base merge, giving about 0.5 combined opacity for the summary and 0.8 for a source. */.compaction-merge-emphasis.svelte-13ao2q1 {opacity:0.15;}.compaction-merge-emphasis.emphasized.svelte-13ao2q1 {opacity:0.65;}.version-mark.svelte-13ao2q1 {stroke:var(--selection);stroke-width:1.5;opacity:0.8;}.lineage-connector.svelte-13ao2q1 {fill:none;stroke:var(--selection);stroke-width:1.5;stroke-dasharray:4 4;opacity:0.88;}.turn-edge.svelte-13ao2q1 {stroke:var(--secondary);stroke-width:1;opacity:0.45;pointer-events:none;}.crosshair.svelte-13ao2q1 {stroke:var(--secondary);stroke-width:1;stroke-dasharray:4 4;pointer-events:none;}.pin-line.svelte-13ao2q1 {stroke:var(--selection);stroke-width:2;pointer-events:none;}.zoom-selection.svelte-13ao2q1 {fill:color-mix(in srgb, var(--accent) 20%, transparent);stroke:var(--accent);stroke-width:1.5;stroke-dasharray:4 3;pointer-events:none;}"
};
function _M(e, t) {
	dt(t, !0), Eu(e, gM);
	let n = () => gf(o, "$threadLabels", i), r = () => gf(ym, "$activePalette", i), [i, a] = _f(), { labels: o } = Sf(), s = (...e) => wf(rg(...e), n()), c = `compaction-merge-${ej++}`, l = 0, u = Z(t, "pinnedCallIndex", 3, null), d = Z(t, "hoveredCallIndex", 3, null), f = Z(t, "selectedItemId", 3, null), p = Z(t, "hoveredItemId", 3, null), m = Z(t, "navigationCommand", 3, null), h = Z(t, "isVisible", 3, !0), g = Z(t, "onViewportChange", 3, () => {}), _ = Z(t, "onNavigationSettled", 3, () => {}), v = Z(t, "onSelectionVisibility", 3, () => {}), y = Z(t, "consumeUnhandledEscape", 3, !0), b = Z(t, "preferences", 23, ip), x = Z(t, "onPreferencesChange", 3, () => {}), S = null, C = /* @__PURE__ */ I(void 0), w = /* @__PURE__ */ I(void 0);
	function T(e) {
		b(e), x()(e);
	}
	function ee(e) {
		(function(e) {
			L(oe, e, !0), e === "visible" && O && (L(re, O.scrollLeft, !0), L(ae, ui(), !0));
		})(e.river.verticalScale), U(se) !== e.river.display && ba(!1), L(se, e.river.display, !0);
		let t = e.economics.expanded ? e.economics.lastMode : "off";
		if (t === "off" && U(le) !== "off") {
			let e = ep(O).activeElement, t = e instanceof Node && (U(w)?.contains(e) || O?.querySelector(".economics-track-svg")?.contains(e) || U(_e)?.contains(e));
			Ta(!1), me.cancel(), L(ue, ""), L(de, null), L(ge, ""), t && U(C)?.focus();
		}
		L(ce, e.economics.cacheView, !0), L(le, t, !0);
	}
	function E(e) {
		T({
			...b(),
			river: {
				...b().river,
				display: e
			}
		});
	}
	function D(e) {
		T({
			...b(),
			river: {
				...b().river,
				verticalScale: e
			}
		});
	}
	let O, te, k, A = /* @__PURE__ */ I(960), ne = /* @__PURE__ */ I(!1), re = /* @__PURE__ */ I(0), ie = /* @__PURE__ */ I(0), ae = /* @__PURE__ */ I(0), oe = /* @__PURE__ */ I("session"), se = /* @__PURE__ */ I("items"), ce = /* @__PURE__ */ I("tokens"), le = /* @__PURE__ */ I("off"), ue = /* @__PURE__ */ I(""), de = /* @__PURE__ */ I(null), fe = /* @__PURE__ */ I(null), j = null, pe = vS(), me = vS(), he = /* @__PURE__ */ I(null), M, ge = /* @__PURE__ */ I(""), _e = /* @__PURE__ */ I(null), ye = /* @__PURE__ */ I(null), be = /* @__PURE__ */ I(null), xe = /* @__PURE__ */ I(null), Se = /* @__PURE__ */ I(null), Ce = "", we = 960, Te = null, Ee = "", et = "", tt = [], nt = /* @__PURE__ */ I(null), rt = null, it = /* @__PURE__ */ I(null), at = yA(), ot = null, st = !1, ct = !0, P = {
		top: 36,
		right: 24,
		bottom: 54,
		left: 42
	}, lt = 1.5, ut = {
		maxWeight: 0,
		visibleCallCount: 0,
		usesInterpolatedEdge: !1
	};
	function pt() {
		rt = null, h() ? O && O.clientWidth > 0 && (L(A, O.clientWidth, !0), L(ne, !0), di()) : (pe.cancel(), me.cancel(), pa(), t.onHoverCall(null), t.onHoverItem(null), U(de) && Ta(!1));
	}
	let mt = /* @__PURE__ */ I(null), ht = /* @__PURE__ */ F(() => d4(t.indexed.analysis.economics.costBasis, t.indexed.analysis.session.source)), gt = /* @__PURE__ */ F(() => U(fe) ? U(fe).memberIds.slice(0, 12).map((e) => s(t.indexed.itemById.get(e), e)) : []), _t = /* @__PURE__ */ F(() => JSON.stringify(t.indexed.analysis.modelCalls.map((e) => [e.index, e.sourceRecordId]))), vt = /* @__PURE__ */ F(() => t.indexed.analysis.modelCalls.length), yt = /* @__PURE__ */ F(() => Math.max(1, U(A) - P.left - P.right)), bt = /* @__PURE__ */ F(() => U(vt) > 1 ? U(yt) / (U(vt) - 1) : 0), xt = /* @__PURE__ */ F(() => Math.max(U(be) ?? U(bt), U(bt))), St = /* @__PURE__ */ F(() => U(vt) > 1 && U(be) !== null ? Math.max(U(A), P.left + P.right + (U(vt) - 1) * U(be)) : Math.max(1, U(A))), Ct = /* @__PURE__ */ F(() => uA(t.indexed, 960, P)), wt = /* @__PURE__ */ F(() => c2(t.indexed, U(Ct))), Tt = /* @__PURE__ */ F(() => function(e, t) {
		return e.map((e) => ({
			...e,
			totalDisplayWeight: Math.max(e.totalDisplayWeight, t.get(e.callIndex)?.reported ?? 0)
		}));
	}(U(Ct), U(wt))), Et = /* @__PURE__ */ F(() => Math.max(0, ...U(Tt).map((e) => e.totalDisplayWeight))), en = /* @__PURE__ */ F(() => pA(U(Tt), 960, U(St), P)), tn = /* @__PURE__ */ F(() => Math.max(P.left, U(re) - U(ae))), nn = /* @__PURE__ */ F(() => Math.min(U(St) - P.right, U(re) - U(ae) + U(A))), rn = /* @__PURE__ */ F(() => U(ie) - U(ae) > 0), an = /* @__PURE__ */ F(() => Math.max(P.left, U(ie) - U(ae))), on = /* @__PURE__ */ F(() => Math.min(U(St) - P.right, U(ie) - U(ae) + U(A))), sn = /* @__PURE__ */ F(() => fA(t.indexed, {
		width: 960,
		height: 500,
		margin: P,
		minimumVisibleThickness: 1,
		verticalDomainMax: U(wt).size > 0 ? U(Et) : void 0,
		groupByKind: U(se) === "itemTypes"
	}, U(Ct))), cn = /* @__PURE__ */ F(() => mA(U(sn), 960, U(St), P)), ln = /* @__PURE__ */ F(() => U(cn).layout), un = /* @__PURE__ */ F(() => f() === null || !U(ne) || !h() ? null : {
		itemId: f(),
		visible: co(f(), U(se), U(ln).ribbons, {
			left: (U(an) - U(cn).offset) / (U(cn).scale || 1),
			right: (U(on) - U(cn).offset) / (U(cn).scale || 1)
		})
	}), dn = /* @__PURE__ */ F(() => JSON.stringify(U(un))), fn = /* @__PURE__ */ F(() => U(oe) === "visible" ? iC(U(en), U(tn), U(nn)) : ut), pn = /* @__PURE__ */ F(() => Math.max(1, U(wt).size > 0 ? U(Et) : U(sn).maxTotalDisplayWeight)), mn = /* @__PURE__ */ F(() => U(oe) === "visible" ? U(pn) / Math.max(1, U(fn).maxWeight) : 1), hn = /* @__PURE__ */ F(() => (500 - P.bottom) * (1 - U(mn))), gn = /* @__PURE__ */ F(() => U(mn) === 1 ? U(cn).transform : `${U(cn).transform} matrix(1 0 0 ${U(mn)} 0 ${U(hn)})`), _n = /* @__PURE__ */ F(() => _3(t.indexed.analysis)), vn = /* @__PURE__ */ F(() => U(oe) === "visible" ? U(fn).maxWeight : U(Et)), yn = /* @__PURE__ */ F(() => Math.max(1, U(vn))), bn = /* @__PURE__ */ F(() => function(e) {
		return new Set(e.analysis.compactions.flatMap((t) => {
			let { separateCall: n } = f0(e, t);
			return n === null ? [t.beforeModelCall] : [n, t.beforeModelCall];
		}));
	}(t.indexed)), xn = /* @__PURE__ */ F(() => u2(U(ln).columns, U(wt), {
		width: U(St),
		height: 500,
		margin: P,
		minimumVisibleThickness: 1
	}, U(yn), U(bn))), Sn = /* @__PURE__ */ F(() => [...U(wt).values()].some((e) => e.gap > 0)), Cn = /* @__PURE__ */ F(() => U(wt).get(u() ?? d() ?? -1)), wn = /* @__PURE__ */ F(() => aC(U(vn))), Tn = /* @__PURE__ */ F(() => U(wn).map((e, t) => ({
		value: e,
		position: t,
		y: P.top + U(ln).innerHeight * (1 - e / U(yn)),
		percent: Math.max(0, Math.min(100, 100 * (1 - e / U(yn))))
	}))), En = /* @__PURE__ */ F(() => {
		var e;
		return t.indexed.analysis.displayWeightUnit === "unavailable" ? "structural placeholder stack weight (token geometry unavailable)" : (e = t.indexed.analysis.displayWeightUnit) === "calculatedTokens" ? "calculated tokens" : e === "estimatedTokens" ? "estimated tokens" : e === "unavailable" ? "token geometry unavailable" : e;
	}), er = /* @__PURE__ */ F(() => U(oe) === "session" ? `Session-wide scale in ${U(En)}. Ribbon heights remain comparable across the session.` : `${U(fn).visibleCallCount} visible call markers in ${U(En)}. Viewport edges are interpolated where needed; ribbon heights change as you pan or zoom.`), tr = /* @__PURE__ */ F(() => `Vertical axis. ${U(er)} Tick values: ${U(wn).map(lC).join(", ")}.`), nr = /* @__PURE__ */ F(() => (t.indexed.analysis.turns ?? []).flatMap((e) => {
		let t = U(ln).columns.findIndex((t) => t.callIndex === e.firstCall), n = U(ln).columns.findIndex((t) => t.callIndex === e.lastCall);
		if (t < 0 || n < 0) return [];
		let r = U(ln).columns[t].x, i = U(ln).columns[n].x, a = U(ln).columns[n + 1]?.x;
		return [{
			turn: e,
			start: r,
			shadeEnd: a ?? Math.max(i, r + 12),
			nextBoundary: a
		}];
	})), rr = /* @__PURE__ */ F(() => u() === null ? null : U(nr).find(({ turn: e }) => u() >= e.firstCall && u() <= e.lastCall) ?? null), ir = /* @__PURE__ */ F(() => function(e, t, n, r) {
		let i = e.filter((e) => e >= t && e <= n).sort((e, t) => e - t);
		return i.every((e, t) => t === 0 || e - i[t - 1] >= r);
	}(U(nr).map((e) => e.start), U(an), U(on), 3) ? U(nr) : U(rr) ? [U(rr)] : []), ar = /* @__PURE__ */ F(() => U(ir).map((e, t) => {
		let n = U(ir)[t - 1], r = U(ir)[t + 1];
		return {
			region: e,
			left: n ? Math.max(e.start - 5, (n.start + e.start) / 2) : e.start - 5,
			right: r ? Math.min(e.start + 5, (e.start + r.start) / 2) : e.start + 5
		};
	})), or = /* @__PURE__ */ F(() => new Map(U(ln).columns.map((e) => [e.callIndex, e]))), sr = /* @__PURE__ */ F(() => new Map(U(ln).ribbons.filter((e) => e.groupKind === void 0).map((e) => [e.itemId, e]))), cr = /* @__PURE__ */ F(() => p() === null ? null : U(sr).get(p()) ?? null), lr = /* @__PURE__ */ F(() => f() === null ? null : U(sr).get(f()) ?? null), ur = /* @__PURE__ */ F(() => f() ?? p()), dr = /* @__PURE__ */ F(() => new Map(U(ln).ribbons.map((e) => [e.key, e]))), fr = /* @__PURE__ */ F(() => U(ln).ribbons.reduce((e, t) => {
		let n = e.get(t.itemId);
		return n ? n.push(t) : e.set(t.itemId, [t]), e;
	}, /* @__PURE__ */ new Map())), pr = /* @__PURE__ */ F(() => U(mt) !== null && U(dr).has(U(mt)) ? U(mt) : U(lr)?.key ?? U(ln).ribbons[0]?.key ?? null), mr = /* @__PURE__ */ F(() => ST(U(ln).columns, 52, u())), hr = /* @__PURE__ */ F(() => [...U(mr)].map((e) => U(ln).columns[e]?.callIndex)), gr = /* @__PURE__ */ F(() => u() !== null && U(hr).includes(u()) ? u() : U(hr)[0] ?? null), _r = /* @__PURE__ */ F(() => U(ur) === null ? [] : U(ln).lineageConnectors.map((e, t) => ({
		connector: e,
		index: t
	})).filter(({ connector: e }) => e.fromItemId === U(ur) || e.toItemId === U(ur) || e.kind !== "kept" && e.summaryItemId === U(ur) || e.kind === "input" && (t.indexed.compactionBySourceId.get(U(ur)) ?? []).some((t) => t.id === e.compactionId))), vr = /* @__PURE__ */ F(() => U(ln).columns.map((e) => ({
		callIndex: e.callIndex,
		x: e.x,
		sourceRecordId: t.indexed.callByIndex.get(e.callIndex)?.sourceRecordId ?? null
	}))), yr = /* @__PURE__ */ F(() => U(vr).length < 2 ? 1e400 : U(vr).reduce((e, t, n) => n === 0 ? e : Math.min(e, t.x - U(vr)[n - 1].x), 1e400)), br = /* @__PURE__ */ F(() => t.indexed.analysis.modelCalls.some((e) => e.stopReason === "cache-warm")), xr = /* @__PURE__ */ F(() => Math.max(2, Math.min(8, U(yr) * .85))), Sr = /* @__PURE__ */ F(() => U(yr) < 52 ? Math.ceil(52 / Math.max(1, U(yr))) : 1), Cr = /* @__PURE__ */ F(() => ST(U(ln).columns, 52, null)), wr = /* @__PURE__ */ F(() => U(bt) > 0 ? Math.max(1, U(xt) / U(bt)) : 1), Tr = /* @__PURE__ */ F(() => U(be) === null || U(St) <= U(A) + 1), Er = /* @__PURE__ */ F(() => U(bt) * Math.min(256, Math.max(1, U(vt) - 1))), ei = /* @__PURE__ */ F(() => U(vt) > 1 && U(xt) < U(Er) - .5), ti = /* @__PURE__ */ F(() => U(vt) > 1 && !U(Tr) && U(wr) > 1.01), ni = /* @__PURE__ */ F(() => U(it) ? {
		x: Math.min(ta(U(it).startClientX), ta(U(it).currentClientX)),
		width: Math.abs(ta(U(it).currentClientX) - ta(U(it).startClientX))
	} : null);
	da(() => {
		let e = b();
		e !== S && (S = e, gc(() => ee(e)));
	}), da(() => pe.observeIdentity(t.indexed)), da(() => me.observeIdentity(t.indexed)), da(() => {
		if (U(dn) === et) return;
		et = U(dn);
		let e = U(un);
		gc(() => v()(e));
	}), da(() => {
		ct !== h() && (ct = h(), gc(pt));
	}), da(() => {
		U(_t), U(A), U(be), U(xe), gc(ri);
	}), la(() => {
		m(), h(), U(St), U(ln), U(_t), U(A), U(ne), U(be), U(nt), U(Se), U(de), U(_e), gc(ii);
	});
	function ri() {
		if (O) {
			if (U(xe) && U(be) !== null && U(A) !== we) L(Se, U(xe), !0);
			else if (!U(nt) && U(be) !== null && (U(_t) !== Ce || U(A) !== we)) {
				let e = U(A) === we ? vp(tt, O.scrollLeft, ui()) : pS(tt, O.scrollLeft + we / 2 - U(ae), U(A) / 2);
				e && L(nt, {
					kind: "anchor",
					anchor: e
				}, !0);
			}
		}
	}
	function ii() {
		if (!O) return;
		j && !j.isConnected && (j = null);
		let e = rt !== null && rt === U(nt) && U(_t) === Ce && U(A) === we;
		if (rt = null, gi(), m() && m().id !== Te && li() && (Te = m().id, ea(m())), U(Se)) {
			let e = U(Se);
			if (L(Se, null), U(xe) === e && U(be) !== null) {
				let t = yi(e.startCallIndex, e.endCallIndex, si() / 2);
				if (t) {
					let e = function(e, t, n) {
						return e === 0 ? t / (Math.min(15, n) - 1) : t / e;
					}(t.intervalCount, U(yt), U(vt));
					xi(Math.min(U(Er), e), t.anchor);
				} else L(xe, null);
			}
		}
		if (di(), Ce = U(_t), we = U(A), tt = U(vr), mi(e), U(de) && U(_e)) {
			let e = wa();
			e !== U(ge) && L(ge, e, !0);
		}
	}
	let ai = null;
	function oi() {
		ai === null && (ai = requestAnimationFrame(() => {
			ai = null;
			let e = O.scrollLeft !== U(ie);
			di(), mi(e), Ca();
		}));
	}
	yf(() => {
		let e = mS(O, {
			onScroll: oi,
			onDocumentScroll: Ca,
			onWheel: (e) => {
				!(e.metaKey || e.ctrlKey) || U(vt) < 2 || (e.preventDefault(), e.deltaY !== 0 && pi(() => Si(e.clientX, function(e, t) {
					let n = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 16 : e.deltaMode === WheelEvent.DOM_DELTA_PAGE ? e.deltaY * Math.max(1, t) : e.deltaY;
					return Math.exp(-n * .0035);
				}(e, O.clientHeight))));
			},
			onPointerMove: ca,
			onPointerUp: ua,
			onPointerCancel: fa,
			onKeyUp: (e) => {
				e.code === "Space" && (st = !1);
			},
			onBlur: () => {
				st = !1, pa();
			},
			onResize: (e, t) => {
				if (U(A) !== e) {
					let t = at.pointers.length > 0;
					pa(), t && (at = {
						...at,
						suppressClick: !0
					}), L(A, e, !0);
				}
				L(ne, !0), di(), t === "element" && (mi(), Ca());
			}
		});
		return () => {
			pe.dispose(), me.dispose(), pa(), ot !== null && window.clearTimeout(ot), ai !== null && cancelAnimationFrame(ai), e();
		};
	});
	function si() {
		return O?.clientWidth > 0 ? O.clientWidth : U(ne) ? U(A) : 0;
	}
	function ci() {
		return Math.max(O?.scrollWidth ?? 0, U(St));
	}
	function li() {
		return !h() || !O || O.clientWidth <= 0 ? !1 : Math.abs(O.clientWidth - U(A)) > .5 ? (L(A, O.clientWidth, !0), L(ne, !0), !1) : !0;
	}
	function ui() {
		if (!O || !te) return 0;
		let e = O.getBoundingClientRect(), t = te.getBoundingClientRect();
		return !Number.isFinite(e.left) || !Number.isFinite(t.left) ? 0 : t.left - e.left + O.scrollLeft - O.clientLeft;
	}
	function di() {
		if (!O) return;
		U(ie) !== O.scrollLeft && L(ie, O.scrollLeft, !0);
		let e = ui();
		Math.abs(U(ae) - e) > .01 && L(ae, e, !0), U(oe) === "visible" && U(re) !== O.scrollLeft && L(re, O.scrollLeft, !0);
	}
	function fi() {
		let e = si(), t = U(ne) || e > 0, n = U(ae), r = t ? _p(U(vr), O.scrollLeft, e, n) : {
			firstVisibleCallIndex: null,
			lastVisibleCallIndex: null
		};
		return {
			ready: t,
			isFitAll: U(Tr),
			zoomFactor: U(wr),
			canZoomIn: U(ei),
			canZoomOut: U(ti),
			totalCallCount: U(vt),
			centerCallIndex: t ? yT(O.scrollLeft + e / 2 - n, U(ln).columns) : null,
			...r
		};
	}
	function pi(e) {
		if (!t.onNavigateAway) return e();
		let n = O.scrollLeft, r = U(nt);
		e(), U(nt) === r ? n !== O.scrollLeft && mi(!0) : rt = U(nt);
	}
	function mi(e = !1) {
		if (!O) return;
		let n = fi();
		e && t.onNavigateAway && h() && O.clientWidth > 0 && Math.abs(O.clientWidth - U(A)) <= .5 && !U(nt) && !U(Se) && U(vt) > 0 && n.lastVisibleCallIndex !== t.indexed.analysis.modelCalls[U(vt) - 1].index && t.onNavigateAway();
		let r = JSON.stringify(n);
		r !== Ee && (Ee = r, g()(n)), n.ready && Te !== null && !U(nt) && !U(Se) && Te !== l && (l = Te, _()(Te));
	}
	function hi(e, t = !1) {
		let n = O.scrollLeft;
		O.scrollLeft = gp(e, ci(), si()), di(), mi(t && n !== O.scrollLeft);
	}
	function gi() {
		if (!U(nt)) return;
		let e = U(nt);
		if (L(nt, null), e === "fit") {
			O.scrollLeft = 0, di();
			return;
		}
		let t = yp(e.anchor, U(vr), si(), ci(), ui());
		O.scrollLeft = t ?? gp(O.scrollLeft, ci(), si()), di();
	}
	function _i(e) {
		return bm(t.indexed.callByIndex.get(e ?? -1));
	}
	function vi(e, t) {
		return dS(U(vr), e, t);
	}
	function yi(e, t, n) {
		return fS(U(vr), e, t, n);
	}
	function bi(e) {
		let t = Math.min(U(St) - P.right, Math.max(P.left, ta(e))), n = O.getBoundingClientRect();
		return pS(U(vr), t, e - n.left - O.clientLeft);
	}
	function xi(e, t = null) {
		let n = U(be), r = function(e, t, n, r, i) {
			let a = t === null || n <= 0 || t <= n * 1.005 ? null : Math.min(r, Math.max(n, t));
			return {
				spacing: a,
				adjustment: a === null ? "fit" : i && e !== a ? {
					kind: "anchor",
					anchor: i
				} : null,
				immediateAnchor: a !== null && e === a ? i : null
			};
		}(U(be), e, U(bt), U(Er), t);
		if (L(be, r.spacing, !0), r.adjustment && (L(nt, r.adjustment, !0), U(be) === n && gi()), r.immediateAnchor) {
			let e = yp(r.immediateAnchor, U(vr), si(), ci(), ui());
			e !== null && hi(e);
		}
	}
	function Si(e, t) {
		if (U(vt) < 2 || !Number.isFinite(t) || t <= 0) return;
		L(xe, null);
		let n = bi(e);
		xi(Math.min(U(Er), Math.max(U(bt), U(xt) * t)), n);
	}
	function Ci(e, t = !1) {
		if (t || L(xe, null), U(vt) < 2) return;
		let n = U(xt);
		if (U(be) === null) {
			let e = Math.min(15, U(vt));
			e > 1 && (n = U(yt) / (e - 1));
		}
		let r = vi(e, si() / 2);
		xi(n, r);
	}
	function wi(e, t) {
		let n = na(e, !0), r = na(t, !0);
		n !== null && r !== null && Ti(n, r);
	}
	function Ti(e, t) {
		let n = yi(e, t, si() / 2);
		n && (L(xe, {
			startCallIndex: e,
			endCallIndex: t
		}, !0), n.intervalCount === 0 ? Ci(e, !0) : xi(Math.min(U(Er), U(yt) / n.intervalCount), n.anchor));
	}
	function Ei(e, n) {
		let r = t.indexed.itemById.get(e);
		if (!r || r.presence.length === 0) return;
		E("items"), L(se, "items");
		let i = U(on) > U(an) ? (U(an) + U(on)) / 2 : NaN, a = n === null ? NaN : U(or).get(n)?.x ?? NaN, o = _A(r.presence, U(ln).columns, Number.isFinite(i) ? i : a, u());
		if (o === null) return;
		let s = vi(o, si() / 2);
		if (!s) return;
		let c = yp(s, U(vr), si(), ci(), ui());
		c !== null && hi(c);
	}
	function ea(e) {
		if (e.kind === "reveal-item") Ei(e.itemId, e.referenceCallIndex);
		else if (e.kind === "fit") L(xe, null), xi(null);
		else if (e.kind === "zoom-in" || e.kind === "zoom-out") pi(() => function(e) {
			Si(O.getBoundingClientRect().left + si() / 2, e === "in" ? lt : 1 / lt);
		}(e.kind === "zoom-in" ? "in" : "out"));
		else if (e.kind === "latest") L(xe, null), hi(function(e, t) {
			return gp(e, e, t);
		}(ci(), si()));
		else if (e.kind === "ensure-call") {
			let t = U(vr).find((t) => t.callIndex === e.callIndex);
			if (!t) return;
			let n = function(e, t, n, r) {
				let i = n * .15, a = e - t;
				return gp(a < i ? e - i : a > n - i ? e - n + i : t, r, n);
			}(t.x + ui(), O.scrollLeft, si(), ci());
			Math.abs(n - O.scrollLeft) > .5 && L(xe, null), hi(n);
		} else if (e.kind === "range") Ti(e.startCallIndex, e.endCallIndex);
		else if (e.kind === "recent") {
			let n = t.indexed.analysis.modelCalls, r = Math.max(2, Math.floor(U(yt) / e.minCallSpacing) + 1);
			if (n.length <= r) {
				L(xe, null), xi(null);
				return;
			}
			Ti(n[n.length - r].index, n[n.length - 1].index);
		}
	}
	function ta(e) {
		let t = te.getBoundingClientRect();
		return function(e, t, n, r) {
			return n <= 0 ? 0 : (e - t) / n * r;
		}(e, t.left, t.width, U(St));
	}
	function na(e, t = !1) {
		let n = ta(e);
		if (t) n = Math.min(U(St) - P.right, Math.max(P.left, n));
		else if (n < P.left || n > U(St) - P.right) return null;
		return yT(n, U(ln).columns);
	}
	function ra(e) {
		return na(e.clientX);
	}
	function ia(e) {
		var t = at;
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
		return at = n.state, n.suppressed ? (ot !== null && window.clearTimeout(ot), ot = null, e.preventDefault(), e.stopPropagation(), !0) : !1;
	}
	function aa() {
		ot !== null && window.clearTimeout(ot), ot = window.setTimeout(() => {
			var e;
			at = (e = at).suppressClick ? {
				...e,
				suppressClick: !1
			} : e, ot = null;
		}, 0);
	}
	function oa(e) {
		for (let t of e) switch (t.kind) {
			case "capture":
				t.pointerIds.forEach((e) => gS(O, e));
				break;
			case "release":
				t.pointerIds.forEach((e) => _S(O, e));
				break;
			case "clear-selection":
				L(it, null);
				break;
			case "clear-requested-range":
				L(xe, null);
				break;
			case "selection":
				L(it, {
					startClientX: t.startX,
					currentClientX: t.currentX
				});
				break;
			case "scroll":
				hi(t.scrollLeft, !0);
				break;
			case "zoom-range":
				pi(() => wi(t.startX, t.endX));
				break;
			case "pinch-zoom": {
				let e = O.getBoundingClientRect(), n = {
					...t.anchor,
					offsetFromViewportLeft: t.centerX - e.left - O.clientLeft
				}, r = t.distance / t.startDistance, i = t.startSpacing * vA(r);
				pi(() => xi(i, n));
				break;
			}
			case "suppress-click": aa();
		}
	}
	function sa(e) {
		return e.target instanceof Node && k !== void 0 && k.contains(e.target);
	}
	function ca(e) {
		if (!at.pointers.some((t) => t.pointerId === e.pointerId)) return;
		let t = CA(at, hS(e), { dragThreshold: 7 });
		at = t.state, oa(t.effects);
	}
	function ua(e) {
		let t = xA(bA(at.pointers, e.pointerId)), n = t ? bi(t.x) : null, r = wA(at, e.pointerId, {
			clientX: e.clientX,
			callSpacing: U(xt),
			pinchAnchor: n
		});
		at = r.state, oa(r.effects);
	}
	function fa(e) {
		let t = function(e, t) {
			return e.pointers.some((e) => e.pointerId === t) ? {
				state: yA(),
				effects: [{ kind: "clear-selection" }, {
					kind: "release",
					pointerIds: e.pointers.map((e) => e.pointerId)
				}]
			} : {
				state: e,
				effects: []
			};
		}(at, e.pointerId);
		at = t.state, oa(t.effects);
	}
	function pa() {
		var e = at;
		let t = e.pointers.length === 0 && e.gesture === null ? {
			state: yA(),
			effects: []
		} : {
			state: yA(),
			effects: [{ kind: "clear-selection" }, {
				kind: "release",
				pointerIds: e.pointers.map((e) => e.pointerId)
			}]
		};
		at = t.state, oa(t.effects), ot !== null && window.clearTimeout(ot), ot = null;
	}
	function ma(e) {
		T({
			...b(),
			economics: {
				...b().economics,
				expanded: e !== "off",
				lastMode: e === "off" ? b().economics.lastMode : e
			}
		});
	}
	function ha(e) {
		L(ue, e, !0);
	}
	function ga(e) {
		L(de, e, !0), e === null && L(ge, "");
	}
	let _a = /* @__PURE__ */ F(() => U(de)?.callIndices.filter((e) => t.indexed.callByIndex.has(e)) ?? []);
	function va() {
		let e = U(_a);
		if (e.length === 0) return;
		let t = Math.min(...e), n = Math.max(...e);
		t === n ? Ci(t) : Ti(t, n);
	}
	function ya(e, t, n, r = null, i) {
		U(fe) === null && (j = r ?? (ep(O).activeElement instanceof HTMLElement ? ep(O).activeElement : null));
		let a = r?.getBoundingClientRect(), o = {
			kind: e,
			memberIds: t,
			callIndex: n,
			anchor: i ?? {
				x: a ? (Math.max(8, a.left) + Math.min(window.innerWidth - 8, a.right)) / 2 : 8,
				y: a ? (Math.max(8, a.top) + Math.min(window.innerHeight - 8, a.bottom)) / 2 : 8
			}
		};
		L(fe, o), pe.focusAfterUpdate(() => ep(O).getElementById("group-breakdown-close"), () => U(fe) !== null && h(), { preventScroll: !0 });
	}
	function ba(e = !0) {
		let t = j;
		L(fe, null), j = null, pe.cancel(), e && t?.isConnected && pe.focusAfterUpdate(() => t, () => U(fe) === null && h(), { preventScroll: !0 });
	}
	function xa(e, t, n, r) {
		let i = na(r.clientX, !0), a = M.getBoundingClientRect(), o = r.clientX - a.left;
		L(he, {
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
		E("items"), ba(!1);
	}
	function Ca() {
		U(de) && (L(ge, wa(), !0), O && !rT(O, U(de)) && Ta(!1));
	}
	function wa() {
		return O ? iT(O, U(_e), U(de)) : "";
	}
	function Ta(e = !0) {
		U(ye)?.closeEventBreakdown(e);
	}
	function Ea(e) {
		let n = t.indexed.compactionById.get(e);
		n && (Ta(!1), t.onSelectItem(n.summaryItemId), t.indexed.callByIndex.has(n.beforeModelCall) && t.onPinCall(n.beforeModelCall));
	}
	function eo(e) {
		Ta(!1), t.onPinCall(e), me.focusAfterUpdate(() => ep(O).getElementById(`economics-call-${e}`), () => h() && t.indexed.callByIndex.has(e));
	}
	function to(e, n) {
		ia(e) || (e.stopPropagation(), t.onPinCall(n));
	}
	function no(e, n = null) {
		t.onSelectItem(e);
		let r = n ?? t.indexed.itemById.get(e)?.presence[0]?.startCall;
		r !== void 0 && t.indexed.callByIndex.has(r) && t.onPinCall(r);
	}
	function ro(e, n, r) {
		if (ia(e)) return;
		e.stopPropagation();
		let i = na(e.clientX, !0);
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
		if (n.groupKind !== void 0) r = U(ln).ribbons;
		else {
			let e = u() !== null && u() >= n.startCall && u() <= n.endCall ? u() : n.startCall;
			r = (t.indexed.orderedItemIdsByCall.get(e) ?? []).flatMap((t) => U(fr).get(t)?.filter((t) => t.startCall <= e && e <= t.endCall) ?? []);
		}
		let i = r.findIndex((e) => e.key === n.key), a = e.key === "Home" ? r[0] : e.key === "End" ? r[r.length - 1] : r[i + (e.key === "ArrowUp" ? 1 : -1)];
		return a && (L(mt, a.key, !0), O?.querySelector(`[data-ribbon-key="${CSS.escape(a.key)}"]`)?.focus({ preventScroll: !0 })), !0;
	}
	function so(e) {
		return e.thinnest * U(mn) < 1;
	}
	function co(e, n, r, i) {
		if (n === "items") return hA(e, r, i);
		let a = t.indexed.itemById.get(e);
		return a ? r.some((t) => t.memberItemIds?.includes(e) && t.points.some((e) => gA(a.presence, e.callIndex) && e.x >= i.left && e.x <= i.right)) : !1;
	}
	var lo = { dismissEconomics: function() {
		return !h() || U(le) === "off" ? !1 : U(de) ? (Ta(), !0) : (ma("off"), U(C)?.focus({ preventScroll: !0 }), !0);
	} }, uo = hM(), fo = z(uo), po = R(fo), mo = V(R(po), 2), ho = V(mo, 2);
	N(po);
	var go = V(po, 2), _o = V(R(go), 2), vo = V(_o, 2);
	N(go), N(fo);
	var yo = V(fo, 2);
	let bo;
	var xo = R(yo), So = R(xo), Co = (e) => {
		var t = tj();
		id(t, "", {}, { height: "500px" }), K(e, t);
	};
	J(So, (e) => {
		U(rn) && e(Co);
	});
	var wo = V(So, 2);
	Y(wo, 21, () => U(Tn), (e) => e.value, (e, t) => {
		var n = nj();
		let r, i;
		var a = B(n, !0);
		H((e) => {
			r = nd(n, 1, "vertical-axis-tick svelte-13ao2q1", null, r, {
				top: U(t).position === U(Tn).length - 1,
				bottom: U(t).position === 0
			}), i = id(n, "", i, { top: `${U(t).percent}%` }), q(a, e);
		}, [() => lC(U(t).value)]), K(e, n);
	}), N(wo);
	var To = V(wo, 2), Eo = R(To), es = B(Eo), ts = V(Eo, 2);
	let ns;
	var rs = R(ts);
	X(rs, "height", 500);
	var is = R(rs), as = R(is), os = (e) => {
		var t = aj(), n = z(t), r = V(n), i = R(r), a = V(i), o = R(a);
		Y(o, 17, () => U(ln).ribbons, (e) => e.key, (e, t) => {
			var n = rj();
			H((e, r) => {
				X(n, "d", U(t).path), X(n, "stroke", e), X(n, "stroke-width", r);
			}, [() => so(U(t)) ? "black" : "none", () => so(U(t)) ? 1.25 : 0]), K(e, n);
		}), Y(V(o), 17, () => U(ln).lineageConnectors, (e) => e.key, (e, t) => {
			var n = ij();
			H(() => X(n, "d", U(t).mergePath)), K(e, n);
		}), N(a), N(r), H(() => {
			X(n, "id", `${c}-input-hatch`), X(r, "id", `${c}-input-mask`), X(r, "x", P.left), X(r, "y", P.top), X(r, "width", U(ln).innerWidth), X(r, "height", U(ln).innerHeight), X(i, "x", P.left), X(i, "y", P.top), X(i, "width", U(ln).innerWidth), X(i, "height", U(ln).innerHeight), X(a, "transform", U(gn));
		}), K(e, t);
	};
	J(as, (e) => {
		U(Sn) && e(os);
	});
	var ss = V(as);
	Y(ss, 19, () => U(ln).lineageConnectors, (e) => e.key, (e, n, i) => {
		var a = oj(), o = R(a), s = V(o);
		N(a), H((e, t) => {
			X(a, "id", `${c}-${U(i)}`), X(a, "x1", U(n).sourceX), X(a, "y1", U(n).sourceY), X(a, "x2", U(n).targetX), X(a, "y2", U(n).sourceY), X(o, "stop-color", e), X(s, "stop-color", t);
		}, [() => cm(t.indexed, U(n).fromItemId, r()), () => cm(t.indexed, U(n).toItemId, r())]), K(e, a);
	});
	var cs = V(ss);
	N(is);
	var ls = V(is), us = V(ls);
	Y(us, 17, () => U(Tn), (e) => e.value, (e, t) => {
		var n = sj();
		H(() => {
			X(n, "x1", P.left), X(n, "x2", U(St) - P.right), X(n, "y1", U(t).y), X(n, "y2", U(t).y);
		}), K(e, n);
	});
	var ds = V(us);
	Y(ds, 19, () => U(ln).columns, (e) => e.callIndex, (e, t, n) => {
		var r = yl(), i = z(r), a = (e) => {
			var n = cj();
			H(() => {
				X(n, "x1", U(t).x), X(n, "x2", U(t).x), X(n, "y1", P.top), X(n, "y2", 500 - P.bottom);
			}), K(e, n);
		}, o = /* @__PURE__ */ F(() => U(Cr).has(U(n)));
		J(i, (e) => {
			U(o) && e(a);
		}), K(e, r);
	});
	var fs = V(ds);
	Y(fs, 17, () => U(ln).compactions, (e) => e.compactionId, (e, t) => {
		var n = lj(), r = R(n), i = B(r), a = V(r), o = V(a), s = B(o, !0);
		N(n), H(() => {
			X(n, "aria-label", `Compaction before call ${U(t).beforeModelCall}`), q(i, `Compaction before call ${U(t).beforeModelCall ?? ""}`), X(a, "x1", U(t).x), X(a, "x2", U(t).x), X(a, "y1", P.top - 8), X(a, "y2", 500 - P.bottom), X(o, "x", U(t).x + 5), X(o, "y", P.top - 13), q(s, U(yr) < 64 ? "C" : "COMPACT");
		}), K(e, n);
	});
	var ps = V(fs), ms = R(ps);
	Y(ms, 19, () => U(ln).lineageConnectors, (e) => e.key, (e, t, n) => {
		var r = uj();
		H(() => {
			X(r, "d", U(t).mergePath), X(r, "fill", `url(#${c}-${U(n)})`);
		}), K(e, r);
	}), Y(V(ms), 17, () => U(ln).ribbons, (e) => e.key, (e, n) => {
		let i = /* @__PURE__ */ F(() => U(n).groupKind !== void 0), a = /* @__PURE__ */ F(() => U(n).groupKind ? sm(U(n).groupKind, r()) : cm(t.indexed, U(n).itemId, r())), o = /* @__PURE__ */ F(() => {
			var e;
			return U(i) ? `Item type ${tg(U(n).groupKind)} · ${U(n).memberItemIds?.length ?? 0} ${U(n).memberItemIds?.length === 1 ? "item" : "items"}` : (e = U(n).itemId, s(t.indexed.itemById.get(e), e));
		});
		var c = fj();
		let l;
		var u = R(c);
		let d;
		var p = V(u), m = R(p), h = (e) => {
			var t = dj(), n = B(t, !0);
			H(() => q(n, U(o))), K(e, t);
		};
		J(m, (e) => {
			U(i) || e(h);
		}), N(p), N(c), H((e, r, s) => {
			l = nd(c, 0, "ribbon-group svelte-13ao2q1", null, l, {
				"group-ribbon": U(i),
				selected: !U(i) && f() === U(n).itemId,
				unknown: t.indexed.analysis.displayWeightUnit === "unavailable"
			}), d = nd(u, 0, "ribbon svelte-13ao2q1", null, d, { subpixel: e }), X(u, "d", U(n).path), X(u, "fill", t.indexed.analysis.displayWeightUnit === "unavailable" ? "url(#unknown-geometry)" : U(a)), X(u, "stroke", r), X(u, "stroke-width", s), X(p, "d", U(n).hitPath), X(p, "tabindex", U(n).key === U(pr) ? 0 : -1), X(p, "data-ribbon-key", U(n).key), X(p, "aria-label", U(o)), X(p, "aria-pressed", !U(i) && f() === U(n).itemId);
		}, [
			() => so(U(n)),
			() => so(U(n)) ? U(a) : "none",
			() => so(U(n)) ? 1.25 : 0
		]), ol("pointerenter", p, (e) => U(i) ? xa(U(n).groupKind, U(n).valueByCall, U(n).memberItemIds?.length ?? 0, e) : t.onHoverItem(U(n).itemId, e)), W("pointermove", p, (e) => U(i) ? xa(U(n).groupKind, U(n).valueByCall, U(n).memberItemIds?.length ?? 0, e) : t.onHoverItem(U(n).itemId, e)), ol("pointerleave", p, () => {
			U(i) ? L(he, null) : t.onHoverItem(null);
		}), W("mousedown", p, (e) => {
			U(i) && e.preventDefault();
		}), W("click", p, (e) => U(i) ? ro(e, U(n).groupKind, U(n).memberItemIds ?? []) : function(e, t) {
			ia(e) || (e.stopPropagation(), no(t, e.detail > 0 ? na(e.clientX, !0) : null));
		}(e, U(n).itemId)), ol("focus", p, () => L(mt, U(n).key, !0)), W("keydown", p, (e) => {
			oo(e, U(n)) || (U(i) ? io(e, U(n).groupKind, U(n).memberItemIds ?? []) : function(e, t) {
				e.key === "Enter" || e.key === " " ? (e.preventDefault(), no(t)) : e.key === "Escape" && ao(e);
			}(e, U(n).itemId));
		}), K(e, c);
	}), N(ps);
	var hs = V(ps), gs = (e) => {
		var t = hj();
		Y(t, 21, () => U(xn), du, (e, t) => {
			var n = mj(), r = z(n), i = (e) => {
				var n = pj();
				H(() => {
					X(n, "d", U(t).fill), X(n, "fill", `url(#${c}-input-hatch)`), X(n, "mask", `url(#${c}-input-mask)`);
				}), K(e, n);
			};
			J(r, (e) => {
				U(Sn) && U(t).fill && e(i);
			});
			var a = V(r);
			H(() => X(a, "d", U(t).line)), K(e, n);
		}), N(t), K(e, t);
	};
	J(hs, (e) => {
		U(wt).size > 0 && e(gs);
	}), N(rs), cf(rs, (e) => te = e, () => te);
	var _s = V(rs, 2);
	X(_s, "height", 500);
	var vs = R(_s), ys = (e) => {
		var t = gj();
		H(() => {
			X(t, "x", U(rr).start), X(t, "y", 500 - P.bottom), X(t, "width", U(rr).shadeEnd - U(rr).start), X(t, "height", P.bottom - 11);
		}), K(e, t);
	};
	J(vs, (e) => {
		U(rr) && e(ys);
	});
	var bs = V(vs);
	Y(bs, 17, () => U(ir), du, (e, t) => {
		var n = _j();
		H(() => {
			X(n, "x1", U(t).start), X(n, "x2", U(t).start), X(n, "y1", 500 - P.bottom), X(n, "y2", 500 - P.bottom + 6);
		}), K(e, n);
	});
	var xs = V(bs);
	Y(xs, 19, () => U(ln).columns, (e) => e.callIndex, (e, n, r) => {
		var i = bj(), a = z(i), o = (e) => {
			var t = vj();
			H(() => {
				X(t, "data-call-index", U(n).callIndex), X(t, "transform", `translate(${U(n).x} ${500 - P.bottom + 15}) scale(${U(xr) / 8} 1)`);
			}), K(e, t);
		}, s = /* @__PURE__ */ F(() => U(br) && t.indexed.callByIndex.get(U(n).callIndex)?.stopReason === "cache-warm");
		J(a, (e) => {
			U(s) && e(o);
		});
		var c = V(a), l = (e) => {
			var r = yj();
			let i;
			var a = R(r), o = (e) => {
				var t = dj(), r = B(t);
				H((e) => q(r, `Call ${U(n).callIndex ?? ""}${e ?? ""}`), [() => _i(U(n).callIndex)]), K(e, t);
			}, s = /* @__PURE__ */ F(() => _i(U(n).callIndex));
			J(a, (e) => {
				U(s) && e(o);
			});
			var c = V(a), l = V(c);
			X(l, "y", 483);
			var d = B(l, !0);
			N(r), H((e) => {
				i = nd(r, 0, "call-target svelte-13ao2q1", null, i, {
					condensed: U(Sr) > 1,
					pinned: u() === U(n).callIndex
				}), X(r, "data-call-index", U(n).callIndex), X(r, "tabindex", U(n).callIndex === U(gr) ? 0 : -1), X(r, "aria-label", e), X(c, "x", U(n).x - 22), X(c, "y", 500 - P.bottom + 5), X(l, "x", U(n).x), q(d, U(n).callIndex);
			}, [() => `Pin model call ${U(n).callIndex}${_i(U(n).callIndex)}`]), W("keydown", r, (e) => function(e, n) {
				e.key === "Enter" || e.key === " " ? (e.preventDefault(), t.onPinCall(n)) : e.key === "Escape" && ao(e);
			}(e, U(n).callIndex)), W("click", r, (e) => {
				ia(e) || (e.stopPropagation(), t.onPinCall(U(n).callIndex));
			}), K(e, r);
		}, d = /* @__PURE__ */ F(() => U(mr).has(U(r)));
		J(c, (e) => {
			U(d) && e(l);
		}), K(e, i);
	});
	var Ss = V(xs);
	Y(Ss, 17, () => U(ar), du, (e, r) => {
		let i = () => U(r).region, a = () => U(r).left, o = () => U(r).right;
		var s = xj(), c = B(R(s), !0);
		N(s), H((e) => {
			X(s, "x", a()), X(s, "y", 500 - P.bottom), X(s, "width", o() - a()), q(c, e);
		}, [() => wf((i().turn.promptIsTyped && i().turn.promptItemId ? t.indexed.itemById.get(i().turn.promptItemId)?.label.replace(/^User · /, "") : i().turn.prompt) ?? "Turn start", n())]), K(e, s);
	});
	var Cs = V(Ss), ws = R(Cs);
	Y(ws, 17, () => U(_r), ({ connector: e, index: t }) => e.key, (e, t) => {
		let n = () => U(t).connector, r = () => U(t).index;
		var i = Cj(), a = z(i);
		let o;
		var s = V(a), l = (e) => {
			var t = Sj();
			H(() => X(t, "d", n().path)), K(e, t);
		};
		J(s, (e) => {
			n().fromItemId === U(ur) && e(l);
		}), H(() => {
			o = nd(a, 0, "compaction-merge-emphasis svelte-13ao2q1", null, o, { emphasized: n().fromItemId === U(ur) }), X(a, "d", n().mergePath), X(a, "fill", `url(#${c}-${r()})`);
		}), K(e, i);
	});
	var Ts = V(ws), Es = (e) => {
		var n = wj(), i = z(n), a = V(i);
		H((e) => {
			X(i, "d", U(cr).path), X(a, "d", U(cr).path), X(a, "fill", e);
		}, [() => cm(t.indexed, U(cr).itemId, r())]), K(e, n);
	};
	J(Ts, (e) => {
		U(cr) && U(cr) !== U(lr) && e(Es);
	});
	var ec = V(Ts), tc = (e) => {
		var n = Tj(), i = z(n), a = V(i);
		H((e) => {
			X(i, "d", U(lr).path), X(a, "d", U(lr).path), X(a, "fill", e);
		}, [() => cm(t.indexed, U(lr).itemId, r())]), K(e, n);
	};
	J(ec, (e) => {
		U(lr) && e(tc);
	}), Y(V(ec), 17, () => U(ln).versionMarks, (e) => e.key, (e, t) => {
		var n = Ej();
		H(() => {
			X(n, "x1", U(t).x), X(n, "x2", U(t).x), X(n, "y1", U(t).y0), X(n, "y2", U(t).y1);
		}), K(e, n);
	}), N(Cs);
	var nc = V(Cs), rc = (e) => {
		var t = eM();
		H(() => {
			X(t, "x", U(ni).x), X(t, "y", P.top), X(t, "width", U(ni).width), X(t, "height", U(ln).innerHeight);
		}), K(e, t);
	};
	J(nc, (e) => {
		U(ni) && U(ni).width > 0 && e(rc);
	});
	var ic = V(nc), ac = (e) => {
		var t = yl();
		Y(z(t), 17, () => [U(rr).start, U(rr).nextBoundary], du, (e, t) => {
			var n = yl(), r = z(n), i = (e) => {
				var n = tM();
				H(() => {
					X(n, "x1", U(t)), X(n, "x2", U(t)), X(n, "y1", P.top), X(n, "y2", 500 - P.bottom);
				}), K(e, n);
			};
			J(r, (e) => {
				U(t) !== void 0 && e(i);
			}), K(e, n);
		}), K(e, t);
	};
	J(ic, (e) => {
		U(rr) && e(ac);
	});
	var oc = V(ic), sc = (e) => {
		let t = /* @__PURE__ */ F(() => U(or).get(d()));
		var n = yl(), r = z(n), i = (e) => {
			var n = nM();
			H(() => {
				X(n, "x1", U(t).x), X(n, "x2", U(t).x), X(n, "y1", P.top), X(n, "y2", 500 - P.bottom);
			}), K(e, n);
		};
		J(r, (e) => {
			U(t) && e(i);
		}), K(e, n);
	};
	J(oc, (e) => {
		d() !== null && e(sc);
	});
	var cc = V(oc), lc = (e) => {
		let t = /* @__PURE__ */ F(() => U(or).get(u()));
		var n = yl(), r = z(n), i = (e) => {
			var n = rM();
			H(() => {
				X(n, "x1", U(t).x), X(n, "x2", U(t).x), X(n, "y1", P.top), X(n, "y2", 500 - P.bottom);
			}), K(e, n);
		};
		J(r, (e) => {
			U(t) && e(i);
		}), K(e, n);
	};
	J(cc, (e) => {
		u() !== null && e(lc);
	}), N(_s), N(ts), cf(ts, (e) => k = e, () => k);
	var uc = V(ts, 2), dc = (e) => {
		var t = iM();
		let n, i;
		var a = R(t), o = B(a, !0), s = V(a, 2), c = B(s), l = B(V(s, 2));
		N(t), H((e, r, a, s, u) => {
			n = nd(t, 1, "group-hover-card svelte-13ao2q1", null, n, { flip: U(he).flip }), i = id(t, "", i, {
				left: `${U(he).x}px`,
				top: `${U(he).y}px`,
				"--group-color": e
			}), q(o, r), q(c, `${a ?? ""}
            ${U(En) ?? ""} at call ${U(he).callIndex ?? "—" ?? ""}${s ?? ""}`), q(l, `${u ?? ""}
            ${U(he).itemCount === 1 ? "item" : "items"}`);
		}, [
			() => sm(U(he).kind, r()),
			() => tg(U(he).kind),
			() => lC(U(he).total),
			() => _i(U(he).callIndex),
			() => U(he).itemCount.toLocaleString()
		]), K(e, t);
	};
	J(uc, (e) => {
		U(he) && e(dc);
	});
	var fc = V(uc, 2), pc = (e) => {
		var t = oM();
		Y(V(R(t), 2), 17, () => [...new Set(U(ln).ribbons.map((e) => e.groupKind).filter(Boolean))], du, (e, t) => {
			var n = aM(), i = R(n), a = V(i, 1, !0);
			N(n), H((e, t) => {
				id(i, e), q(a, t);
			}, [() => `background:${sm(U(t), r())}`, () => tg(U(t))]), K(e, n);
		}), N(t), K(e, t);
	};
	J(fc, (e) => {
		U(se) === "itemTypes" && e(pc);
	});
	var mc = V(fc, 2), hc = (e) => {
		var t = pM(), n = R(t), r = (e) => {
			K(e, sM());
		};
		J(n, (e) => {
			U(br) && e(r);
		});
		var i = V(n, 2), a = (e) => {
			var t = fM(), n = V(z(t), 2), r = (e) => {
				var t = cM();
				tm(V(R(t), 2), {
					id: "unreconciled-input-note",
					label: "About unreconciled input",
					children: (e, t) => {
						ve(), K(e, vl("The reported input minus the content estimated in the River. It can include\n                  request framing and estimation differences. It is not lost content, and it is not\n                  attributed to cost."));
					},
					$$slots: { default: !0 }
				}), N(t), K(e, t);
			};
			J(n, (e) => {
				U(Sn) && e(r);
			});
			var i = V(n, 2), a = (e) => {
				var t = lM(), n = R(t), r = V(n), i = (e) => {
					var t = vl();
					H((e) => q(t, `estimate
                  exceeds reported by ~${e ?? ""}`), [() => lC(U(Cn).reconstructed - U(Cn).reported)]), K(e, t);
				}, a = (e) => {
					var t = vl();
					H((e) => q(t, `unreconciled ~${e ?? ""}`), [() => lC(U(Cn).gap)]), K(e, t);
				};
				J(r, (e) => {
					U(Cn).reconstructed > U(Cn).reported ? e(i) : e(a, -1);
				}), ve(), N(t), H((e, t, r) => q(n, `Call ${U(Cn).callIndex ?? ""}${e ?? ""}:
                calculated context ${t ?? ""} · reported
                ${r ?? ""} · `), [
					() => _i(U(Cn).callIndex),
					() => lC(U(Cn).reconstructed),
					() => lC(U(Cn).reported)
				]), K(e, t);
			}, o = (e) => {
				var t = uM(), n = B(t);
				H((e) => q(n, `Call ${u() ?? d() ?? ""}${e ?? ""}: input comparison unavailable`), [() => _i(u() ?? d())]), K(e, t);
			}, s = (e) => {
				K(e, dM());
			};
			J(i, (e) => {
				U(Cn) ? e(a) : u() !== null || d() !== null ? e(o, 1) : e(s, -1);
			}), K(e, t);
		};
		J(i, (e) => {
			U(wt).size > 0 && e(a);
		}), N(t), K(e, t);
	};
	J(mc, (e) => {
		(U(wt).size > 0 || U(br)) && e(hc);
	});
	var _c = V(mc, 2);
	{
		let e = /* @__PURE__ */ F(() => t.indexed.analysis.session.costSummary.apiEquivalent.calls > 0);
		vT(_c, {
			get mode() {
				return U(le);
			},
			get lastMode() {
				return b().economics.lastMode;
			},
			get cacheView() {
				return U(ce);
			},
			get cachePresentation() {
				return U(_n);
			},
			get costCopy() {
				return U(ht);
			},
			get hasApiEquivalentCost() {
				return U(e);
			},
			onModeChange: ma,
			onCacheViewChange: function(e) {
				T({
					...b(),
					economics: {
						...b().economics,
						cacheView: e
					}
				});
			},
			get headerElement() {
				return U(w);
			},
			set headerElement(e) {
				L(w, e, !0);
			},
			get triggerElement() {
				return U(C);
			},
			set triggerElement(e) {
				L(C, e, !0);
			}
		});
	}
	var vc = V(_c, 2), yc = (e) => {
		cf(_w(e, {
			get indexed() {
				return t.indexed;
			},
			get columns() {
				return U(ln).columns;
			},
			get compactionMarkers() {
				return U(ln).compactions;
			},
			get width() {
				return U(St);
			},
			get mode() {
				return U(le);
			},
			get cacheView() {
				return U(ce);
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
			onReadoutChange: ha,
			onEventBreakdownChange: ga,
			get scrolled() {
				return U(rn);
			}
		}), (e) => L(ye, e, !0), () => U(ye));
	};
	J(vc, (e) => {
		U(le) !== "off" && e(yc);
	}), N(To), cf(To, (e) => O = e, () => O), N(xo), cf(xo, (e) => M = e, () => M);
	var bc = V(xo, 2), xc = (e) => {
		{
			let t = /* @__PURE__ */ F(() => tg(U(fe).kind)), n = /* @__PURE__ */ F(() => _i(U(fe).callIndex));
			eT(e, {
				get label() {
					return U(t);
				},
				get anchor() {
					return U(fe).anchor;
				},
				get memberLabels() {
					return U(gt);
				},
				get memberCount() {
					return U(fe).memberIds.length;
				},
				get callIndex() {
					return U(fe).callIndex;
				},
				get callUsage() {
					return U(n);
				},
				onClose: () => ba(),
				onShowItems: Sa
			});
		}
	};
	J(bc, (e) => {
		U(fe) && e(xc);
	});
	var Sc = V(bc, 2), Cc = (e) => {
		{
			let t = /* @__PURE__ */ F(() => U(ei) && U(_a).length > 0);
			Sw(e, {
				get breakdown() {
					return U(de);
				},
				get positionStyle() {
					return U(ge);
				},
				get canZoomIn() {
					return U(t);
				},
				onClose: () => Ta(),
				onZoom: () => pi(va),
				onInspect: eo,
				onInspectCompaction: Ea,
				get element() {
					return U(_e);
				},
				set element(e) {
					L(_e, e, !0);
				}
			});
		}
	};
	J(Sc, (e) => {
		U(de) && e(Cc);
	});
	var wc = V(Sc, 2), Tc = (e) => {
		var t = mM(), n = B(t, !0);
		H(() => q(n, U(ue) || "Hover or focus a call to see its values.")), K(e, t);
	};
	J(wc, (e) => {
		U(le) !== "off" && e(Tc);
	}), N(yo), H(() => {
		X(mo, "aria-pressed", U(oe) === "session"), X(ho, "aria-pressed", U(oe) === "visible"), X(_o, "aria-pressed", U(se) === "items"), X(vo, "aria-pressed", U(se) === "itemTypes"), bo = id(yo, "", bo, { "--plot-left": `${P.left}px` }), X(wo, "aria-label", U(tr)), id(wo, `top:${P.top}px;height:${U(ln).innerHeight}px`), q(es, `Context items flow horizontally through model calls. Tab reaches one context item and one
        call label; Up and Down arrows move between items in the stack, Home and End move to its
        bottom and top, Left and Right arrows move between calls, and Enter selects. Dashed vertical
        markers indicate compaction. Ticks under the first call of each turn mark turn starts; while
        any two in view are too close together, only the pinned call’s turn keeps its tick. A band
        under the call axis and faint lines through the River mark the pinned call’s turn. In
        individual-item view, colour-blended connections show lossy summarization, not conserved
        tokens or source contributions to the summary. ${U(er) ?? ""}.
        ${U(wt).size > 0 ? "The dashed reported-input reference is recorded after each call. Hatched unreconciled input is its approximate excess over the calculated context, not recovered items or cost attribution. Where a session does not record its system prompt or tools, an Unrecorded request context item is measured from the reported input at the first call and after each compaction or model change, so the hatching shows change since then. Scaling includes the reference. Missing comparisons break the line." : ""}
        ${t.indexed.analysis.displayWeightUnit === "unavailable" ? "Token geometry is unavailable; ribbon regions are structural placeholders, not measured token widths." : ""}`), ns = id(ts, "", ns, { width: `${U(St)}px` }), X(rs, "viewBox", `0 0 ${U(St)} 500`), X(rs, "width", U(St)), X(cs, "patternTransform", `matrix(${1 / (U(cn).scale || 1)} 0 0 ${1 / U(mn)} ${-U(cn).offset / (U(cn).scale || 1)} ${-U(hn) / U(mn)}) rotate(35)`), X(ls, "x", P.left), X(ls, "y", P.top), X(ls, "width", U(ln).innerWidth), X(ls, "height", U(ln).innerHeight), X(ps, "transform", U(gn)), X(_s, "viewBox", `0 0 ${U(St)} 500`), X(_s, "width", U(St)), X(Cs, "transform", U(gn));
	}), W("click", mo, () => D("session")), W("click", ho, () => D("visible")), W("click", _o, () => E("items")), W("click", vo, () => E("itemTypes")), W("pointerdown", To, function(e) {
		if (!sa(e)) return;
		let t = hS(e), n = xA(function(e, t) {
			return TA(e, t);
		}(at.pointers, t)), r = n ? bi(n.x) : null, i = SA(at, t, {
			spaceHeld: st,
			scrollLeft: O.scrollLeft,
			callSpacing: U(xt),
			pinchAnchor: r
		});
		at = i.state, i.effects.some((e) => e.kind === "prevent-default") && e.preventDefault(), oa(i.effects);
	}), W("pointermove", To, function(e) {
		sa(e) && t.onHoverCall(ra(e));
	}), ol("selectstart", To, (e) => e.preventDefault()), ol("pointerleave", To, () => {
		t.onHoverCall(null), t.onHoverItem(null);
	}), W("keydown", To, function(e) {
		e.key === "Escape" ? ao(e) : e.code === "Space" && (e.target === O || e.target === te) && (st = !0, e.preventDefault());
	}), W("click", To, function(e) {
		if (ia(e) || !sa(e)) return;
		let n = ra(e);
		n !== null && t.onEmptyClick(n);
	}), ol("pointerleave", ts, () => t.onHoverCall(null)), K(e, uo);
	var Ec = ft(lo);
	return a(), Ec;
}
sl([
	"click",
	"pointerdown",
	"pointermove",
	"keydown",
	"mousedown"
]);
// src/lib/components/CallOverview.svelte
var vM = /* @__PURE__ */ G("<span class=\"model svelte-182syzp\"> </span> <button id=\"call-overview-details\" type=\"button\" class=\"svelte-182syzp\">Details</button>", 1), yM = /* @__PURE__ */ G("<p class=\"empty svelte-182syzp\"> </p>"), bM = /* @__PURE__ */ G("<small class=\"svelte-182syzp\"> </small>"), xM = /* @__PURE__ */ G("<p class=\"empty svelte-182syzp\">No items added or dropped.</p>"), SM = /* @__PURE__ */ G("<li class=\"svelte-182syzp\"><span class=\"change added svelte-182syzp\" aria-hidden=\"true\">+</span> <button type=\"button\" class=\"svelte-182syzp\"><span class=\"visually-hidden svelte-182syzp\">Added</span><!></button> <span class=\"size svelte-182syzp\"> </span></li>"), CM = /* @__PURE__ */ G("<li class=\"more svelte-182syzp\"> </li>"), wM = /* @__PURE__ */ G("<li class=\"svelte-182syzp\"><span class=\"change dropped svelte-182syzp\" aria-hidden=\"true\">−</span> <button type=\"button\" class=\"svelte-182syzp\"><span class=\"visually-hidden svelte-182syzp\">Dropped</span><!></button> <span class=\"size svelte-182syzp\"> </span></li>"), TM = /* @__PURE__ */ G("<ul role=\"list\" class=\"svelte-182syzp\"><!> <!> <!> <!></ul>"), EM = /* @__PURE__ */ G("<p class=\"empty svelte-182syzp\">No item estimates at this call.</p>"), eN = /* @__PURE__ */ G("<li class=\"svelte-182syzp\"><button type=\"button\" class=\"svelte-182syzp\"><!></button> <span class=\"size svelte-182syzp\"> </span></li>"), tN = /* @__PURE__ */ G("<ol role=\"list\" class=\"svelte-182syzp\"></ol> <button type=\"button\" class=\"link svelte-182syzp\">Show all in Composition</button>", 1), nN = /* @__PURE__ */ G("<span> </span>"), rN = /* @__PURE__ */ G("<div class=\"tools svelte-182syzp\"><h3 class=\"svelte-182syzp\">Tools invoked after this response</h3> <div class=\"tool-list svelte-182syzp\"></div></div>"), iN = /* @__PURE__ */ G("<dl class=\"figures svelte-182syzp\"><div><dt class=\"svelte-182syzp\">Call</dt> <dd class=\"svelte-182syzp\"> </dd></div> <div><dt class=\"svelte-182syzp\">Input</dt> <dd class=\"svelte-182syzp\"> <!></dd></div> <div><dt class=\"svelte-182syzp\">Cost</dt> <dd class=\"svelte-182syzp\"> </dd></div></dl> <div><div><h3 title=\"Highwater's token estimates; they need not match the reported change in input.\" class=\"svelte-182syzp\"> </h3> <!></div> <div><h3 class=\"svelte-182syzp\">Largest items in context</h3> <!></div></div> <!>", 1), aN = /* @__PURE__ */ G("<section class=\"panel call-overview svelte-182syzp\" aria-labelledby=\"call-overview-heading\"><div class=\"heading svelte-182syzp\"><h2 id=\"call-overview-heading\" class=\"svelte-182syzp\"> </h2> <!></div> <!></section>"), oN = {
	hash: "svelte-182syzp",
	code: ".panel.svelte-182syzp {background:var(--surface);border-radius:var(--radius);padding:var(--panel-padding);min-width:0;}.heading.svelte-182syzp {display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;}h2.svelte-182syzp {margin:0;font-size:var(--text-lg);}.model.svelte-182syzp {color:var(--secondary);font-size:var(--text-sm);overflow-wrap:anywhere;}.heading.svelte-182syzp button:where(.svelte-182syzp) {margin-left:auto;}.figures.svelte-182syzp {display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:8px 16px;margin:12px 0 0;}.figures.svelte-182syzp dt:where(.svelte-182syzp) {color:var(--secondary);font-size:var(--text-sm);}.figures.svelte-182syzp dd:where(.svelte-182syzp) {margin:0;color:var(--text-strong);font-weight:600;font-variant-numeric:tabular-nums;}.figures.svelte-182syzp small:where(.svelte-182syzp) {margin-left:4px;color:var(--secondary);font-weight:400;}.lists.svelte-182syzp {display:grid;grid-template-columns:minmax(0, 1fr);gap:12px 24px;margin-top:14px;}.lists.two-columns.svelte-182syzp {grid-template-columns:repeat(2, minmax(0, 1fr));}h3.svelte-182syzp {margin:0 0 6px;color:var(--text-strong);font-size:var(--text-sm);}ul.svelte-182syzp,\n  ol.svelte-182syzp {margin:0;padding:0;list-style:none;}li.svelte-182syzp {display:flex;align-items:baseline;gap:6px;min-width:0;padding:2px 0;}li.svelte-182syzp button:where(.svelte-182syzp) {min-width:0;padding:0;overflow:hidden;border:0;background:transparent;color:var(--text);text-align:left;text-overflow:ellipsis;white-space:nowrap;}li.svelte-182syzp button:where(.svelte-182syzp):hover {color:var(--accent);text-decoration:underline;}.change.svelte-182syzp {flex:none;width:1ch;font-weight:700;}.added.svelte-182syzp {color:var(--accent);}.dropped.svelte-182syzp {color:var(--secondary);}.size.svelte-182syzp {flex:none;margin-left:auto;color:var(--secondary);font-size:var(--text-sm);font-variant-numeric:tabular-nums;}.more.svelte-182syzp,\n  .empty.svelte-182syzp {color:var(--secondary);font-size:var(--text-sm);}.empty.svelte-182syzp {margin:8px 0 0;}.link.svelte-182syzp {margin-top:6px;padding:0;border:0;background:transparent;color:var(--accent);font-size:var(--text-sm);}.tools.svelte-182syzp {margin-top:14px;}.tool-list.svelte-182syzp {display:flex;flex-wrap:wrap;gap:6px;}.tool-chip.svelte-182syzp {padding:2px 8px;border:1px solid var(--separator);border-radius:999px;font-size:var(--text-sm);}.tool-chip.failed.svelte-182syzp {border-color:var(--error);color:var(--error);}.visually-hidden.svelte-182syzp {position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;}"
};
function sN(e, t) {
	dt(t, !0), Eu(e, oN);
	let n = () => gf(a, "$threadLabels", r), [r, i] = _f(), { labels: a } = Sf(), o = (...e) => wf(rg(...e), n()), s = Z(t, "following", 3, !1), c = Z(t, "twoColumns", 3, !1), l = Z(t, "onSelectItem", 3, () => {}), u = Z(t, "onViewDetails", 3, () => {}), d = Z(t, "onShowComposition", 3, () => {}), f = /* @__PURE__ */ F(() => b3(t.indexed, t.call)), p = /* @__PURE__ */ F(() => U(f).added), m = /* @__PURE__ */ F(() => U(f).dropped), h = /* @__PURE__ */ F(() => U(m).baseline), g = /* @__PURE__ */ F(() => t.call?.reportedPromptTokens != null && U(h)?.reportedPromptTokens != null ? t.call.reportedPromptTokens - U(h).reportedPromptTokens : null), _ = /* @__PURE__ */ F(() => C3(t.call?.addedItemIds ?? [], U(p).items)), v = /* @__PURE__ */ F(() => C3(t.call?.droppedItemIds ?? [], U(m).items)), y = /* @__PURE__ */ F(() => t.call ? pg(_g(t.indexed, t.call.index)?.items ?? []).slice(0, 5) : []), b = /* @__PURE__ */ F(() => w3(t.call?.toolCallsAfter ?? []));
	function x(e) {
		return o(t.indexed.itemById.get(e), e);
	}
	function S(e, t, { total: n, complete: r }) {
		let i = `${$(e)} ${t}`;
		return e === 0 || n === null ? i : `${i} (≈ ${Q(n)}${r ? "" : ", partial"})`;
	}
	var C = aN(), w = R(C), T = R(w), ee = B(T, !0), E = V(T, 2), D = (e) => {
		var n = vM(), r = z(n), i = B(r), a = V(r, 2);
		H(() => q(i, `${t.call.provider ?? "Unknown provider" ?? ""} / ${t.call.model ?? "Unknown model" ?? ""}`)), W("click", a, function(...e) {
			u()?.apply(this, e);
		}), K(e, n);
	};
	J(E, (e) => {
		t.call && e(D);
	}), N(w);
	var O = V(w, 2), te = (e) => {
		var n = yM(), r = B(n, !0);
		H(() => q(r, t.indexed.analysis.modelCalls.length === 0 ? "No model calls yet." : "Select a call in the chart to see it here.")), K(e, n);
	}, k = (e) => {
		var r = iN(), i = z(r), a = R(i), o = B(V(R(a), 2));
		N(a);
		var s = V(a, 2), u = V(R(s), 2), f = R(u), C = V(f), w = (e) => {
			var t = bM(), n = B(t, !0);
			H((e) => {
				X(t, "title", `Change since call ${U(h)?.index}`), q(n, e);
			}, [() => {
				var e = U(g);
				return `${e > 0 ? "+" : e < 0 ? "−" : "±"}${Q(Math.abs(e))}`;
			}]), K(e, t);
		};
		J(C, (e) => {
			U(g) !== null && !t.call.usage.placeholder && e(w);
		}), N(u), N(s);
		var T = V(s, 2), ee = B(V(R(T), 2), !0);
		N(T), N(i);
		var E = V(i, 2);
		let D;
		var O = R(E), te = R(O), k = B(te), A = V(te, 2), ne = (e) => {
			K(e, xM());
		}, re = (e) => {
			var n = TM(), r = R(n);
			Y(r, 16, () => U(_).slice(0, 5), (e) => e, (e, t) => {
				let n = /* @__PURE__ */ F(() => U(p).items.get(t));
				var r = SM(), i = V(R(r), 2), a = V(R(i));
				{
					let e = /* @__PURE__ */ F(() => x(t));
					b1(a, { get label() {
						return U(e);
					} });
				}
				N(i);
				var o = V(i, 2), s = B(o, !0);
				N(r), H((e) => {
					X(o, "title", U(n)?.partial ? "Partial or missing estimate" : void 0), q(s, e);
				}, [() => U(n)?.tokens == null ? "Unknown" : Q(U(n).tokens)]), W("click", i, () => l()(t)), K(e, r);
			});
			var i = V(r, 2), a = (e) => {
				var n = CM(), r = B(n);
				H((e) => q(r, `${e ?? ""} more added`), [() => $(t.call.addedItemIds.length - 5)]), K(e, n);
			};
			J(i, (e) => {
				t.call.addedItemIds.length > 5 && e(a);
			});
			var o = V(i, 2);
			Y(o, 16, () => U(v).slice(0, 5), (e) => e, (e, t) => {
				let n = /* @__PURE__ */ F(() => U(m).items.get(t));
				var r = wM(), i = V(R(r), 2), a = V(R(i));
				{
					let e = /* @__PURE__ */ F(() => x(t));
					b1(a, { get label() {
						return U(e);
					} });
				}
				N(i);
				var o = V(i, 2), s = B(o, !0);
				N(r), H((e) => {
					X(o, "title", U(n)?.partial ? "Partial or missing estimate" : void 0), q(s, e);
				}, [() => U(n)?.tokens == null ? "Unknown" : Q(U(n).tokens)]), W("click", i, () => l()(t)), K(e, r);
			});
			var s = V(o, 2), c = (e) => {
				var n = CM(), r = B(n);
				H((e) => q(r, `${e ?? ""} more dropped`), [() => $(t.call.droppedItemIds.length - 5)]), K(e, n);
			};
			J(s, (e) => {
				t.call.droppedItemIds.length > 5 && e(c);
			}), N(n), K(e, n);
		};
		J(A, (e) => {
			t.call.addedItemIds.length === 0 && t.call.droppedItemIds.length === 0 ? e(ne) : e(re, -1);
		}), N(O);
		var ie = V(O, 2), ae = V(R(ie), 2), oe = (e) => {
			K(e, EM());
		}, se = (e) => {
			var t = tN(), r = z(t);
			Y(r, 21, () => U(y), (e) => e.id, (e, t) => {
				var r = eN(), i = R(r), a = R(i);
				{
					let e = /* @__PURE__ */ F(() => wf(U(t).label, n()));
					b1(a, { get label() {
						return U(e);
					} });
				}
				N(i);
				var o = B(V(i, 2));
				N(r), H((e, t) => q(o, `${e ?? ""}${t ?? ""}`), [() => Q(U(t).tokens), () => U(t).share === null ? "" : ` · ${nh(U(t).share)}`]), W("click", i, () => l()(U(t).id)), K(e, r);
			}), N(r), W("click", V(r, 2), function(...e) {
				d()?.apply(this, e);
			}), K(e, t);
		};
		J(ae, (e) => {
			U(y).length === 0 ? e(oe) : e(se, -1);
		}), N(ie), N(E);
		var ce = V(E, 2), le = (e) => {
			var t = rN(), n = V(R(t), 2);
			Y(n, 21, () => U(b), (e) => e.name, (e, t) => {
				var n = nN();
				let r;
				var i = B(n);
				H(() => {
					r = nd(n, 1, "tool-chip svelte-182syzp", null, r, { failed: U(t).failed }), q(i, `${U(t).name ?? ""}${U(t).count > 1 ? ` × ${U(t).count}` : ""}${U(t).failed ? " · failed" : ""}`);
				}), K(e, n);
			}), N(n), N(t), K(e, t);
		};
		J(ce, (e) => {
			U(b).length > 0 && e(le);
		}), H((e, n, r, i, a) => {
			q(o, `${t.call.index ?? ""} of ${e ?? ""}`), q(f, `${n ?? ""} `), q(ee, r), D = nd(E, 1, "lists svelte-182syzp", null, D, { "two-columns": c() }), q(k, `Context changes · ${i ?? ""} · ${a ?? ""}`);
		}, [
			() => $(t.indexed.analysis.modelCalls.length),
			() => t.call.usage.placeholder ? "Unavailable" : Q(t.call.reportedPromptTokens),
			() => t.call.usage.placeholder ? "Unavailable" : b4(t.call.costAssessment),
			() => S(t.call.addedItemIds.length, "added", U(p)),
			() => S(t.call.droppedItemIds.length, "dropped", U(m))
		]), K(e, r);
	};
	J(O, (e) => {
		t.call ? e(k, -1) : e(te);
	}), N(C), H((e) => q(ee, e), [() => t.call && (!s() || bm(t.call)) ? `${s() ? "Latest call" : "Call"} ${t.call.index}${bm(t.call)}` : "Latest call"]), K(e, C), ft(), i();
}
sl(["click"]);
// src/lib/state/session-sections.ts
var cN = [
	"summary",
	"call",
	"chart",
	"details",
	"lifespans"
], lN = [
	"summary",
	"chart",
	"details",
	"lifespans"
], uN = [
	"summary",
	"call",
	"chart",
	"details",
	"lifespans"
];
function dN(e, t = lN) {
	let n = [];
	for (let r of e ?? t) cN.includes(r) && !n.includes(r) && n.push(r);
	return t.forEach((e, r) => {
		if (n.includes(e)) return;
		let i = t.slice(0, r).reverse().find((e) => n.includes(e));
		n.splice(i === void 0 ? 0 : n.indexOf(i) + 1, 0, e);
	}), n;
}
var fN = /* @__PURE__ */ new Set(["summary", "call"]);
function pN(e) {
	let t = /* @__PURE__ */ new Map(), n = e.indexOf("details"), r = (e) => e !== void 0 && !fN.has(e), i = n >= 0 && (r(e[n - 1]) || r(e[n + 1])), a = i ? e.filter((e) => e !== "details") : e;
	if (a.forEach((e, n) => t.set(e, {
		column: fN.has(e) || e === "details" ? "1 / -1" : "1",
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
var mN = /* @__PURE__ */ G("<div class=\"summary-section svelte-okw1rh\"><!></div>"), hN = /* @__PURE__ */ G("<div class=\"call-section svelte-okw1rh\"><!></div>"), gN = /* @__PURE__ */ G("<button type=\"button\" aria-label=\"Copy view link\" class=\"svelte-okw1rh\"><span class=\"long-label\">Copy view link</span><span class=\"short-label\">Copy link</span></button>"), _N = /* @__PURE__ */ G("<button type=\"button\" class=\"mobile-view-details svelte-okw1rh\">View call <span aria-hidden=\"true\">↓</span></button>"), vN = /* @__PURE__ */ G("<button type=\"button\" class=\"mobile-view-details svelte-okw1rh\">View item <span aria-hidden=\"true\">↓</span></button>"), yN = /* @__PURE__ */ G("<p class=\"river-pending svelte-okw1rh\" role=\"status\">Drawing the River…</p>"), bN = /* @__PURE__ */ G("<div class=\"selection-location-note svelte-okw1rh\" role=\"status\"><span>The selected item has no presence in the current River view.</span> <button type=\"button\">Reveal in River</button> <button type=\"button\">Clear item</button></div>"), xN = /* @__PURE__ */ G("<div class=\"item-hover-position svelte-okw1rh\"><!></div>"), SN = /* @__PURE__ */ G("<!> <div class=\"chart-area svelte-okw1rh\"><!> <!> <!></div>", 1), CN = /* @__PURE__ */ G("<div class=\"no-model-calls svelte-okw1rh\"><h3 class=\"svelte-okw1rh\">No model calls</h3> <p class=\"svelte-okw1rh\">This session has no completed assistant model responses on its current branch.</p> <p class=\"svelte-okw1rh\">Terminal compaction summaries, if present, remain available in Context lifespans.</p></div>"), wN = /* @__PURE__ */ G("<section class=\"panel river-panel svelte-okw1rh\"><div class=\"panel-head svelte-okw1rh\"><div class=\"svelte-okw1rh\"><h2 class=\"svelte-okw1rh\"> </h2> <!></div> <div class=\"panel-actions svelte-okw1rh\"><!> <!> <!> <button type=\"button\" class=\"clear-selection svelte-okw1rh\"><span class=\"long-label\">Clear selection</span><span class=\"short-label\">Clear</span></button></div></div> <div class=\"visualization-tabs svelte-okw1rh\" role=\"tablist\" aria-label=\"Context visualization\"><button id=\"river-tab\" type=\"button\" role=\"tab\" aria-controls=\"river-panel\" class=\"svelte-okw1rh\">River</button> <button id=\"composition-tab\" type=\"button\" role=\"tab\" aria-controls=\"composition-panel\" class=\"svelte-okw1rh\">Composition</button></div> <div id=\"river-panel\" class=\"visualization-panel svelte-okw1rh\" role=\"tabpanel\" aria-labelledby=\"river-tab\" tabindex=\"0\"><!></div> <div id=\"composition-panel\" class=\"visualization-panel svelte-okw1rh\" role=\"tabpanel\" aria-labelledby=\"composition-tab\" tabindex=\"0\"><!></div></section>"), TN = /* @__PURE__ */ G("<aside id=\"inspector\" aria-label=\"Inspector\" tabindex=\"-1\"><!></aside>"), EN = /* @__PURE__ */ G("<section class=\"panel lifespan-panel svelte-okw1rh\"><!></section>"), eP = /* @__PURE__ */ G("<div class=\"session-view\" role=\"presentation\"><div></div></div>"), tP = {
	hash: "svelte-okw1rh",
	code: ".panel.svelte-okw1rh {background:var(--surface);border:0;border-radius:var(--radius);padding:var(--panel-padding);margin-top:14px;min-width:0;}.river-panel.svelte-okw1rh {container:river-panel / inline-size;}.panel-head.svelte-okw1rh {display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 16px;align-items:start;margin-bottom:10px;min-width:0;}.panel-head.svelte-okw1rh > :where(.svelte-okw1rh) {min-width:0;}.river-panel.svelte-okw1rh > .panel-head:where(.svelte-okw1rh) > div:where(.svelte-okw1rh):first-child {display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;}h2.svelte-okw1rh {font-size:var(--text-lg);margin:0;}.panel-actions.svelte-okw1rh {display:flex;align-items:center;gap:8px;flex-wrap:wrap;}.mobile-view-details.svelte-okw1rh {display:none;}#inspector.svelte-okw1rh {scroll-margin-top:16px;}.selected-item-summary {scroll-margin:16px;}.exploration-grid.svelte-okw1rh {display:grid;min-width:0;grid-template-columns:minmax(0, 1fr);align-items:start;gap:var(--panel-gap);}.exploration-grid.svelte-okw1rh > :where(.svelte-okw1rh) {grid-column:1;min-width:0;margin-top:0;}\n  @container highwater (min-width: 1051px) {.exploration-grid.occupied.svelte-okw1rh {grid-template-columns:minmax(0, 1fr) 320px;}.exploration-grid.occupied.svelte-okw1rh > :where(.svelte-okw1rh) {grid-column:var(--wide-column);grid-row:var(--wide-row);}.exploration-grid.occupied.svelte-okw1rh > .inspector-column.beside:where(.svelte-okw1rh) {position:sticky;top:16px;max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);overflow-y:auto;overscroll-behavior:contain;scrollbar-color:var(--control-border) var(--plot);scrollbar-width:thin;}\n  }.visualization-tabs.svelte-okw1rh {display:flex;gap:6px;margin:0 0 10px;border-bottom:1px solid var(--separator);}.visualization-tabs.svelte-okw1rh button:where(.svelte-okw1rh) {background:transparent;border:0;border-bottom:2px solid transparent;border-radius:0;}.visualization-tabs.svelte-okw1rh button[aria-selected='true']:where(.svelte-okw1rh) {border-color:var(--accent);background:transparent;color:var(--accent);}.visualization-panel.svelte-okw1rh {min-width:0;}.visualization-panel[hidden].svelte-okw1rh {display:none;}.no-model-calls.svelte-okw1rh {padding:12px;border:1px solid var(--separator);border-radius:var(--radius);background:var(--plot);}.no-model-calls.svelte-okw1rh h3:where(.svelte-okw1rh) {margin:0;color:var(--text-strong);font-size:14px;}.no-model-calls.svelte-okw1rh p:where(.svelte-okw1rh) {margin:4px 0 0;color:var(--secondary);font-size:var(--text-sm);}.inspector-column.svelte-okw1rh {display:grid;align-self:start;gap:var(--panel-gap);min-width:0;}.chart-area.svelte-okw1rh {position:relative;min-width:0;}.river-pending.svelte-okw1rh {min-height:360px;margin:0;padding:24px;color:var(--text);}.selection-location-note.svelte-okw1rh {display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px;color:var(--text);font-size:var(--text-sm);}.item-hover-position.svelte-okw1rh {position:fixed;z-index:5;pointer-events:none;}\n  @container highwater (max-width: 1050px) {.clear-selection.svelte-okw1rh,\n    .panel-actions.svelte-okw1rh:has(.clear-selection:where(.svelte-okw1rh):only-child) {display:none;}.mobile-view-details.svelte-okw1rh {display:inline-block;white-space:nowrap;}.panel-actions.svelte-okw1rh button:where(.svelte-okw1rh) {padding-inline:6px;font-size:var(--text-sm);}\n  }.panel-head.svelte-okw1rh .short-label {display:none;}\n  @container river-panel (max-width: 610px) {.panel-head.svelte-okw1rh .long-label {display:none;}.panel-head.svelte-okw1rh .short-label {display:inline;}\n  }\n  @container highwater (max-width: 850px) {.item-hover-position.svelte-okw1rh {display:none;}\n  }"
};
function nP(e, t) {
	dt(t, !0), Eu(e, tP);
	let n = Z(t, "sessions", 19, () => []), r = Z(t, "sessionReference", 3, null), i = Z(t, "presentation", 31, () => xr(ip())), a = Z(t, "viewState", 15, null), o = Z(t, "riverSessionId", 15, null), s = Z(t, "onPreferencesChange", 3, () => {}), c = Z(t, "copyDisabled", 3, !1), l = Z(t, "keyboardScope", 3, "window"), u = Z(t, "onStopFollowing", 3, () => {}), d = Z(t, "sections", 3, lN), f = Z(t, "following", 3, !1), p = Z(t, "density", 3, "standard"), m = dN(gc(() => d())), h = pN(m), g = /* @__PURE__ */ F(() => f() && m.includes("call"));
	function _(e) {
		let t = h.get(e);
		return `--wide-column:${t.column};--wide-row:${t.row}`;
	}
	let v = /* @__PURE__ */ F(() => r() ?? t.indexed.analysis.session.id), y = /* @__PURE__ */ I(tp()), b = /* @__PURE__ */ I(tp()), x = null, S = null, C = /* @__PURE__ */ I(0), w = /* @__PURE__ */ I(0), T = /* @__PURE__ */ I(null);
	function ee(e) {
		i(e), s()(e);
	}
	let E = /* @__PURE__ */ I(dp()), D, O = /* @__PURE__ */ I("river"), te = /* @__PURE__ */ I("cumulative"), k = /* @__PURE__ */ I(""), A = /* @__PURE__ */ I(null), ne = /* @__PURE__ */ I(null), re = 0, ie = 0, ae = /* @__PURE__ */ I(null), oe = /* @__PURE__ */ I(null), se = 0, ce = () => ({
		ready: !1,
		isFitAll: !0,
		zoomFactor: 1,
		canZoomIn: !1,
		canZoomOut: !1,
		totalCallCount: 0,
		firstVisibleCallIndex: null,
		lastVisibleCallIndex: null
	}), le = /* @__PURE__ */ I(ce()), ue = /* @__PURE__ */ I(null), de = /* @__PURE__ */ I(null), fe = /* @__PURE__ */ I(null), j = /* @__PURE__ */ I(null), pe = /* @__PURE__ */ I(!1), me = /* @__PURE__ */ I(!1), he = /* @__PURE__ */ I(!1);
	function M(e) {
		let t = e > 0 && (U(pe) ? e <= 540 : e <= 520);
		t !== U(pe) && L(pe, t, !0);
		let n = p() === "compact" ? 510 : 540;
		L(me, e > 0 && (U(me) ? e <= n + 20 : e <= n), !0);
		let r = e > 0 && (U(he) ? e <= 780 : e <= 760);
		r !== U(he) && L(he, r, !0);
	}
	function ge(e) {
		e !== o() && requestAnimationFrame(() => setTimeout(() => {
			we || (r() ?? t.indexed.analysis.session.id) !== e || o(e);
		}));
	}
	let _e = /* @__PURE__ */ F(() => U(E).pinnedCallIndex === null ? null : t.indexed?.callByIndex.get(U(E).pinnedCallIndex) ?? null), ve = /* @__PURE__ */ F(() => U(E).selectedItemId ? t.indexed?.itemById.get(U(E).selectedItemId) ?? null : null), ye = /* @__PURE__ */ F(() => U(ve) !== null && U(ve).presence.length > 0 && U(de)?.itemId === U(ve).id && !U(de).visible), be = /* @__PURE__ */ F(() => U(E).hoveredItemId ? t.indexed?.itemById.get(U(E).hoveredItemId) ?? null : null), xe = /* @__PURE__ */ F(() => t.indexed?.analysis.modelCalls.map((e) => e.index) ?? []), Se = /* @__PURE__ */ F(() => U(O) === "river" ? "Context River" : "Composition");
	da(() => {
		let e = t.indexed, n = U(v);
		gc(() => {
			let t = S;
			if (t === e) ge(n);
			else {
				if (t && t.analysis.session.id === e.analysis.session.id) {
					let n = U(E).pinnedCallIndex;
					L(E, pp(U(E), t, e)), n !== null && U(E).pinnedCallIndex === null && U(te) === "cumulative" && L(k, "The pinned call is no longer available; cumulative scope now covers the whole session."), U(oe) && !e.itemById.has(U(oe).itemId) && L(oe, null), U(A)?.kind === "reveal-item" && (!e.itemById.has(U(A).itemId) || U(E).selectedItemId !== U(A).itemId ? L(A, null) : L(A, {
						...U(A),
						referenceCallIndex: U(E).pinnedCallIndex
					}));
				} else t && (L(E, dp()), L(ae, null), L(y, tp()), L(b, tp()), L(O, "river"), L(te, "cumulative"), L(k, ""), L(A, null), L(oe, null), L(de, null), it(), L(T, null), L(C, 0), L(w, 0));
				S = e, ge(n);
			}
		});
	}), da(() => {
		a({
			linkedView: {
				session: U(v),
				view: U(O),
				display: i().river.display,
				scope: U(te),
				pin: U(E).pinnedCallIndex,
				item: U(E).selectedItemId,
				range: U(T) ? U(T).range : xp(U(le), U(xe))
			},
			navigationRevision: U(w),
			riverReady: o() === U(v),
			settled: U(O) === "composition" || U(xe).length === 0 || U(le).ready && (!U(A) || U(C) === U(A).id)
		});
	}), da(() => {
		t.indexed?.analysis.modelCalls.length === 0 && (U(A) !== null || U(le).ready || !U(le).isFitAll || U(le).totalCallCount !== 0) && (L(A, null), it());
	}), da(() => {
		U(E), U(O), t.indexed, U(_e), U(ve), o(), x = ep(D).activeElement;
	}), la(() => {
		U(E), U(O), t.indexed, U(_e), U(ve), o(), gc(Ce);
	});
	function Ce() {
		!x || x.isConnected || ep(D).activeElement !== document.body && ep(D).activeElement !== null && ep(D).activeElement?.isConnected || (ep(D).getElementById("selected-item-summary") ?? ep(D).getElementById("pinned-call-summary") ?? ep(D).getElementById(U(O) === "river" ? "river-tab" : "composition-tab"))?.focus({ preventScroll: !0 });
	}
	la(() => {
		U(ue), U(be), U(fe), gc(bt);
	});
	let we = !1;
	yf(() => {
		l() === "window" && window.addEventListener("keydown", Tt), M(D.clientWidth);
		let e = typeof ResizeObserver > "u" ? null : new ResizeObserver(([e]) => {
			let t = e.contentRect.width;
			requestAnimationFrame(() => {
				we || M(t);
			});
		});
		return e?.observe(D), () => {
			we = !0, e?.disconnect(), l() === "window" && window.removeEventListener("keydown", Tt);
		};
	});
	function Te() {
		L(ae, null), u()(), L(E, {
			...U(E),
			pinnedCallIndex: null
		});
	}
	function Ee() {
		L(ae, U(v), !0), et();
	}
	function et() {
		let e = U(v);
		dc().then(() => {
			if (e !== U(v)) return;
			let t = ep(D).getElementById("pinned-call-summary");
			t?.scrollIntoView({ block: "start" }), t?.focus({ preventScroll: !0 });
		});
	}
	function tt() {
		let e = ep(D).getElementById("call-overview-details");
		e && (L(ae, null), e.scrollIntoView({ block: "center" }), e.focus({ preventScroll: !0 }));
	}
	function nt() {
		L(O, "composition"), L(te, "atCall"), dc().then(() => {
			let e = ep(D).getElementById("composition-tab");
			e?.scrollIntoView({ block: "start" }), e?.focus({ preventScroll: !0 });
		});
	}
	function rt(e) {
		L(C, e, !0), e === U(A)?.id && L(T, null);
	}
	function it() {
		L(le, ce());
	}
	function at(e) {
		U(E).hoveredCallIndex !== e && L(E, {
			...U(E),
			hoveredCallIndex: e
		});
	}
	function ot(e) {
		u()(), L(E, {
			...U(E),
			pinnedCallIndex: e
		}), L(k, "");
	}
	function st(e) {
		L(te, e, !0);
	}
	function ct(e) {
		U(O) === "river" && L(le, e);
	}
	function P(e) {
		(e?.itemId !== U(de)?.itemId || e?.visible !== U(de)?.visible) && L(de, e);
	}
	function lt(e) {
		t.indexed?.itemById.has(e) && U(xe).length !== 0 && (L(w, U(w) + 1), L(O, "river"), L(A, {
			id: ++re,
			kind: "reveal-item",
			itemId: e,
			referenceCallIndex: U(E).pinnedCallIndex
		}), dc().then(() => {
			ep(D).querySelector("#river-panel .chart-area")?.scrollIntoView({ block: "nearest" });
		}));
	}
	function ut(e) {
		t.indexed?.itemById.has(e) && L(oe, {
			requestId: ++se,
			itemId: e
		});
	}
	function pt() {
		let e = U(v), n = U(ve)?.id ?? null, r = ++ie;
		if (n === null) {
			let e = ep(D).getElementById("inspector");
			if (!e) return;
			e.scrollIntoView({ block: "start" }), e.focus({ preventScroll: !0 });
		} else dc().then(() => {
			if (r !== ie || e !== U(v) || U(E).selectedItemId !== n || !t.indexed?.itemById.has(n)) return;
			let i = ep(D).getElementById("inspector"), a = ep(D).getElementById("selected-item-summary");
			if (i && a) {
				if (getComputedStyle(i).overflowY !== "visible" && i.scrollHeight > i.clientHeight) {
					let e = i.getBoundingClientRect(), t = a.getBoundingClientRect();
					t.top < e.top + 12 ? i.scrollTop -= e.top + 12 - t.top : t.bottom > e.bottom - 12 && (i.scrollTop += t.bottom - (e.bottom - 12)), a.focus({ preventScroll: !0 });
				} else a.scrollIntoView({ block: "start" }), a.focus({ preventScroll: !0 });
			}
		});
	}
	function mt(e, n = !1) {
		if (!t.indexed?.callByIndex.has(e)) return;
		let r = U(v), i = t.indexed.callByIndex.get(e)?.sourceRecordId, a = U(E).selectedItemId, o = ++ie;
		n ? _t(e) : ot(e), dc().then(() => {
			if (o !== ie || r !== U(v) || U(E).selectedItemId !== a || U(_e)?.sourceRecordId !== i) return;
			let e = ep(D).getElementById("pinned-call-summary");
			e?.scrollIntoView({ block: "nearest" }), e?.focus({ preventScroll: !0 });
		});
	}
	function ht() {
		U(g) ? xt(null) : (u()(), L(E, dp()), L(k, ""), L(A, null));
	}
	function gt(e) {
		(e === "fit" || e === "latest") && L(w, U(w) + 1), L(A, {
			id: ++re,
			kind: e
		});
	}
	function _t(e) {
		ot(e), L(A, {
			id: ++re,
			kind: "ensure-call",
			callIndex: e
		});
	}
	function vt(e) {
		let t;
		if (e.key === "Home") t = "river";
		else if (e.key === "End") t = "composition";
		else if (e.key === "ArrowLeft" || e.key === "ArrowRight") t = U(O) === "river" ? "composition" : "river";
		else return;
		e.preventDefault(), L(O, t, !0);
		let n = t === "river" ? "river-tab" : "composition-tab";
		ep(D).getElementById(n)?.focus();
	}
	function yt(e, t) {
		e === null ? (L(ue, null), L(j, null)) : t && L(ue, {
			x: t.clientX,
			y: t.clientY
		}), U(E).hoveredItemId !== e && L(E, {
			...U(E),
			hoveredItemId: e
		});
	}
	function bt() {
		if (!U(fe) || !U(ue)) return;
		let e = U(fe).getBoundingClientRect();
		if (e.width === 0 || e.height === 0) return;
		let { x: t, y: n } = U(ue), r = t + 14, i = n + 14, a = r + e.width <= window.innerWidth - 12 ? r : t - 14 - e.width, o = i + e.height <= window.innerHeight - 12 ? i : n - 14 - e.height, s = {
			left: Math.round(Math.min(Math.max(12, a), Math.max(12, window.innerWidth - e.width - 12))),
			top: Math.round(Math.min(Math.max(12, o), Math.max(12, window.innerHeight - e.height - 12)))
		};
		(s.left !== U(j)?.left || s.top !== U(j)?.top) && L(j, s);
	}
	function xt(e) {
		U(A)?.kind === "reveal-item" && U(A).itemId !== e && L(A, null), U(oe) && U(oe).itemId !== e && L(oe, null), L(E, {
			...U(E),
			selectedItemId: e
		});
	}
	function St(e, t) {
		xt(e), t !== void 0 && ot(t);
	}
	function Ct(e) {
		U(A)?.kind === "reveal-item" && L(A, null), u()(), L(E, {
			...U(E),
			pinnedCallIndex: e
		});
	}
	function wt() {
		let e = ep(D).activeElement?.closest("details[open]") ?? ep(D).querySelector(".view-options[open]");
		if (e instanceof HTMLDetailsElement) return e.open = !1, e.querySelector("summary")?.focus(), !0;
		if (U(ne)?.dismissEconomics()) return !0;
		if (U(E).selectedItemId !== null || U(E).pinnedCallIndex !== null && !U(g)) {
			let e = U(E).pinnedCallIndex;
			return L(E, function(e) {
				return e.selectedItemId === null ? e.pinnedCallIndex === null ? e : {
					...e,
					pinnedCallIndex: null
				} : {
					...e,
					selectedItemId: null
				};
			}(U(E))), U(E).pinnedCallIndex !== e && u()(), U(A)?.kind === "reveal-item" && U(E).selectedItemId !== U(A).itemId && L(A, null), !0;
		}
		return !U(le).isFitAll && (gt("fit"), !0);
	}
	function Tt(e) {
		if (e.key === "Escape" && !e.defaultPrevented) {
			(wt() || l() === "window") && e.preventDefault();
			return;
		}
		if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || U(O) !== "river") return;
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
		let o = l() === "root" ? r.closest("[data-call-index]")?.getAttribute("data-call-index") : null, s = e.shiftKey || e.key === "H" || e.key === "L", c = o ? Number(o) : U(E).pinnedCallIndex, u = s ? hp(t.indexed.analysis.turns ?? [], c, U(le), n) : mp(U(xe), c, U(le), n);
		e.preventDefault(), u !== null && (i && D.querySelector(".river-scroll")?.focus({ preventScroll: !0 }), _t(u), l() === "root" && r.closest(".call-target") && dc().then(() => D.querySelector(`.call-target[data-call-index="${u}"]`)?.focus({ preventScroll: !0 })));
	}
	var Et = {
		restoreView: function(e) {
			return e.session !== U(v) || o() !== U(v) ? !1 : (L(E, {
				...dp(),
				selectedItemId: e.item,
				pinnedCallIndex: e.pin
			}), L(O, e.view, !0), i({
				...i(),
				river: {
					...i().river,
					display: e.display
				}
			}), L(te, e.scope, !0), L(k, ""), L(T, { range: e.range }), L(A, t.indexed.analysis.modelCalls.length ? e.range ? {
				id: ++re,
				kind: "range",
				startCallIndex: e.range[0],
				endCallIndex: e.range[1]
			} : {
				id: ++re,
				kind: "fit"
			} : null), U(A) || L(T, null), !0);
		},
		followLatest: function() {
			let e = U(xe)[U(xe).length - 1];
			e !== void 0 && m.includes("call") ? (L(E, {
				...U(E),
				pinnedCallIndex: e
			}), L(k, ""), L(w, U(w) + 1), L(A, {
				id: ++re,
				kind: "recent",
				minCallSpacing: 4
			})) : gt("latest");
		}
	}, en = eP();
	ol("resize", wr, bt);
	var tn = R(en);
	let nn;
	return Y(tn, 20, () => m, (e) => e, (e, r) => {
		var a = yl(), s = z(a), d = (e) => {
			var i = mN();
			nu(R(i), () => U(v), (e) => {
				oS(e, {
					get indexed() {
						return t.indexed;
					},
					get sessionId() {
						return U(v);
					},
					get sessions() {
						return n();
					},
					get compact() {
						return U(he);
					},
					onInspectCall: (e) => mt(e, !0)
				});
			}), N(i), H((e) => id(i, e), [() => _(r)]), K(e, i);
		}, p = (e) => {
			var n = hN(), i = R(n);
			{
				let e = /* @__PURE__ */ F(() => !U(he));
				sN(i, {
					get indexed() {
						return t.indexed;
					},
					get call() {
						return U(_e);
					},
					get following() {
						return f();
					},
					get twoColumns() {
						return U(e);
					},
					onSelectItem: (e) => {
						xt(e), pt();
					},
					onViewDetails: Ee,
					onShowComposition: nt
				});
			}
			N(n), H((e) => id(n, e), [() => _(r)]), K(e, n);
		}, m = (e) => {
			var n = wN(), a = R(n), s = R(a), d = R(s), p = B(d, !0), m = V(d, 2), h = (e) => {
				{
					let n = /* @__PURE__ */ F(() => U(O) === "river"), r = /* @__PURE__ */ F(() => t.indexed.analysis.contextItems.some((e) => e.kind === "system" || e.kind === "toolDefinition"));
					uS(e, {
						get isVisible() {
							return U(n);
						},
						get hasSystemOrTools() {
							return U(r);
						}
					});
				}
			};
			J(m, (e) => {
				U(O) === "river" && e(h);
			}), N(s);
			var y = V(s, 2), b = R(y), x = (e) => {
				var n = gN();
				H(() => n.disabled = c()), W("click", n, function(...e) {
					t.onCopyViewLink?.apply(this, e);
				}), K(e, n);
			};
			J(b, (e) => {
				t.onCopyViewLink && e(x);
			});
			var S = V(b, 2), C = (e) => {
				var t = _N();
				W("click", t, et), K(e, t);
			};
			J(S, (e) => {
				U(_e) && e(C);
			});
			var w = V(S, 2), T = (e) => {
				var t = vN();
				W("click", t, pt), K(e, t);
			};
			J(w, (e) => {
				U(ve) && e(T);
			});
			var D = V(w, 2);
			N(y), N(a);
			var re = V(a, 2), ie = R(re), ae = V(ie, 2);
			N(re);
			var oe = V(re, 2), se = R(oe), ce = (e) => {
				var n = SN(), r = z(n);
				nu(r, () => U(v), (e) => {
					{
						let n = /* @__PURE__ */ F(() => U(O) === "river");
						_1(e, {
							get turns() {
								return t.indexed.analysis.turns;
							},
							get compact() {
								return U(me);
							},
							get isVisible() {
								return U(n);
							},
							get viewport() {
								return U(le);
							},
							get callIndices() {
								return U(xe);
							},
							get pinnedCallIndex() {
								return U(E).pinnedCallIndex;
							},
							onSelectCall: _t,
							onFitAll: () => gt("fit"),
							onZoomIn: () => gt("zoom-in"),
							onZoomOut: () => gt("zoom-out")
						});
					}
				});
				var a = V(r, 2), s = R(a), c = (e) => {
					K(e, yN());
				}, d = (e) => {
					var n = yl();
					nu(z(n), () => U(v), (e) => {
						{
							let n = /* @__PURE__ */ F(() => U(O) === "river"), r = /* @__PURE__ */ F(() => f() ? u() : void 0), a = /* @__PURE__ */ F(() => l() === "window");
							cf(_M(e, {
								get indexed() {
									return t.indexed;
								},
								get preferences() {
									return i();
								},
								onPreferencesChange: ee,
								get pinnedCallIndex() {
									return U(E).pinnedCallIndex;
								},
								get hoveredCallIndex() {
									return U(E).hoveredCallIndex;
								},
								get selectedItemId() {
									return U(E).selectedItemId;
								},
								get hoveredItemId() {
									return U(E).hoveredItemId;
								},
								get navigationCommand() {
									return U(A);
								},
								get isVisible() {
									return U(n);
								},
								onViewportChange: ct,
								get onNavigateAway() {
									return U(r);
								},
								onNavigationSettled: rt,
								onSelectionVisibility: P,
								onHoverCall: at,
								onPinCall: ot,
								onHoverItem: yt,
								onSelectItem: xt,
								onEmptyClick: Ct,
								onEscape: wt,
								get consumeUnhandledEscape() {
									return U(a);
								}
							}), (e) => L(ne, e, !0), () => U(ne));
						}
					}), K(e, n);
				};
				J(s, (e) => {
					o() === U(v) ? e(d, -1) : e(c);
				});
				var p = V(s, 2), m = (e) => {
					var t = bN(), n = V(R(t), 2), r = V(n, 2);
					N(t), W("click", n, () => lt(U(ve).id)), W("click", r, () => xt(null)), K(e, t);
				};
				J(p, (e) => {
					U(ye) && U(ve) && e(m);
				});
				var h = V(p, 2), g = (e) => {
					var n = xN();
					v7(R(n), {
						get item() {
							return U(be);
						},
						get indexed() {
							return t.indexed;
						}
					}), N(n), cf(n, (e) => L(fe, e), () => U(fe)), H(() => id(n, `left:${U(j)?.left ?? 12}px;top:${U(j)?.top ?? 12}px`)), K(e, n);
				};
				J(h, (e) => {
					U(be) && U(E).selectedItemId !== U(E).hoveredItemId && e(g);
				}), N(a), K(e, n);
			}, ue = (e) => {
				K(e, CN());
			};
			J(se, (e) => {
				t.indexed.analysis.modelCalls.length > 0 ? e(ce) : e(ue, -1);
			}), N(oe);
			var de = V(oe, 2);
			nu(R(de), () => U(v), (e) => {
				{
					let n = /* @__PURE__ */ F(() => U(O) === "composition");
					i1(e, {
						get indexed() {
							return t.indexed;
						},
						get pinnedCallIndex() {
							return U(E).pinnedCallIndex;
						},
						get selectedItemId() {
							return U(E).selectedItemId;
						},
						get isVisible() {
							return U(n);
						},
						get scope() {
							return U(te);
						},
						get endpointNotice() {
							return U(k);
						},
						onScopeChange: st,
						onPinCall: ot,
						onUnpinCall: Te,
						onSelectItem: xt,
						onRevealInRiver: lt,
						onViewDetails: pt,
						onFindInLifespans: ut,
						get compact() {
							return U(pe);
						}
					});
				}
			}), N(de), N(n), H((e) => {
				id(n, e), q(p, U(Se)), X(D, "aria-label", U(g) ? "Clear selected item" : "Clear selected item and pinned call"), X(D, "title", U(g) ? "Clears the selected item. The latest call stays pinned while following." : "Clears the selected item and pinned call"), D.disabled = U(E).selectedItemId === null && (U(g) || U(E).pinnedCallIndex === null), X(ie, "aria-selected", U(O) === "river"), X(ie, "tabindex", U(O) === "river" ? 0 : -1), X(ae, "aria-selected", U(O) === "composition"), X(ae, "tabindex", U(O) === "composition" ? 0 : -1), X(oe, "hidden", U(O) !== "river"), X(de, "hidden", U(O) !== "composition");
			}, [() => _(r)]), W("click", D, ht), W("click", ie, () => L(O, "river")), W("keydown", ie, vt), W("click", ae, () => L(O, "composition")), W("keydown", ae, vt), K(e, n);
		}, x = (e) => {
			var i = TN();
			let a;
			var o = R(i);
			{
				let e = /* @__PURE__ */ F(() => U(xe).length > 0), r = /* @__PURE__ */ F(() => U(ae) === U(v) ? tt : void 0), i = /* @__PURE__ */ F(() => f() ? "Back to latest call" : "Back to call overview");
				f7(o, {
					get indexed() {
						return t.indexed;
					},
					get sessionId() {
						return U(v);
					},
					get loadItemContent() {
						return t.loadItemContent;
					},
					get sessions() {
						return n();
					},
					get pinnedCall() {
						return U(_e);
					},
					get selectedItem() {
						return U(ve);
					},
					get callSections() {
						return U(b);
					},
					get itemSections() {
						return U(y);
					},
					get pinnedCallIndex() {
						return U(E).pinnedCallIndex;
					},
					get hoveredCallIndex() {
						return U(E).hoveredCallIndex;
					},
					get hasCalls() {
						return U(e);
					},
					onClosePinnedCall: Te,
					get onBackToCallOverview() {
						return U(r);
					},
					get backToCallOverviewLabel() {
						return U(i);
					},
					onCloseItem: () => xt(null),
					onSelectItem: xt,
					onPinCall: ot,
					onInspectCall: mt,
					onRevealInRiver: lt
				});
			}
			N(i), H((e, t) => {
				a = nd(i, 1, "inspector-column svelte-okw1rh", null, a, {
					beside: e,
					empty: !U(_e) && !U(ve)
				}), id(i, t);
			}, [() => h.get("details")?.column === "2", () => _(r)]), K(e, i);
		}, S = (e) => {
			var n = EN();
			nu(R(n), () => U(v), (e) => {
				gv(e, {
					get indexed() {
						return t.indexed;
					},
					get selectedItemId() {
						return U(E).selectedItemId;
					},
					get pinnedCallIndex() {
						return U(E).pinnedCallIndex;
					},
					onSelectItem: St,
					onHoverItem: yt,
					get findRequest() {
						return U(oe);
					},
					get compact() {
						return U(pe);
					}
				});
			}), N(n), H((e) => id(n, e), [() => _(r)]), K(e, n);
		};
		J(s, (e) => {
			r === "summary" ? e(d) : r === "call" ? e(p, 1) : r === "chart" ? e(m, 2) : r === "details" ? e(x, 3) : r === "lifespans" && e(S, 4);
		}), K(e, a);
	}), N(tn), N(en), cf(en, (e) => D = e, () => D), H(() => nn = nd(tn, 1, "exploration-grid svelte-okw1rh", null, nn, { occupied: U(ve) !== null || U(_e) !== null })), W("keydown", en, function(...e) {
		(l() === "root" ? Tt : void 0)?.apply(this, e);
	}), K(e, en), ft(Et);
}
sl(["keydown", "click"]);
// src/lib/analysis-shape.ts
var rP = (e) => typeof e == "string", iP = (e) => typeof e == "string" && e.trim().length > 0 && !/[\uD800-\uDFFF]/u.test(e), aP = (e) => typeof e == "boolean", oP = Number.isFinite, sP = Number.isSafeInteger, cP = (e) => typeof e == "number" && sP(e) && e >= 0, lP = (e) => typeof e == "number" && oP(e) && e >= 0, uP = (e) => typeof e == "number" && lP(e) && e <= 1, dP = (e) => (t) => t === null || e(t), fP = (e) => (t) => t === void 0 || e(t), pP = dP(cP), mP = dP(rP), hP = (e) => typeof e == "object" && !!e && !Array.isArray(e), gP = (e) => {
	let t = Object.entries(e);
	return (e) => {
		if (!hP(e)) return !1;
		for (let [n, r] of t) try {
			if (!r(e[n])) throw new d2("Invalid value");
		} catch (e) {
			throw e instanceof d2 ? new d2(`${n}: ${e.message}`) : e;
		}
		return !0;
	};
}, _P = (e) => (t) => {
	if (!Array.isArray(t)) return !1;
	for (let n of t) if (!e(n)) return !1;
	return !0;
}, vP = _P(iP), yP = (e) => Array.isArray(e) && vP(e) && new Set(e).size === e.length, bP = gP({
	completeItems: cP,
	partialItems: cP,
	unavailableItems: cP,
	totalItems: cP,
	coveredCalls: cP,
	totalCalls: cP
}), xP = gP({
	recordedCalls: cP,
	failedAttemptCalls: cP,
	missingCalls: cP
}), SP = gP({
	complete: cP,
	partial: cP,
	missing: cP,
	unsupported: cP
}), CP = gP({
	count: cP,
	average: dP(lP),
	median: dP(lP),
	p90: dP(lP),
	max: fP(dP(lP)),
	maxFirstCall: fP(pP)
}), wP = dP((e) => typeof e == "number" && sP(e) && oP(new Date(e).getTime())), TP = (e) => gP({
	input: e,
	output: e,
	cacheRead: e,
	cacheWrite: e,
	total: e
}), EP = (e) => e === 0, eF = gP({
	input: pP,
	output: pP,
	cacheRead: pP,
	cacheWrite: pP,
	cacheWrite1h: pP,
	reasoning: pP,
	totalTokens: pP,
	recordedOutput: pP,
	outputReasoningRelationship: iP,
	placeholder: dP(gP({
		reason: (e) => e === "failedAttempt",
		input: EP,
		output: EP,
		cacheRead: EP,
		cacheWrite: EP,
		totalTokens: EP,
		reasoning: dP(EP),
		cacheWrite1h: dP(EP),
		cost: dP(TP(dP(EP)))
	}))
}), tF = {
	reportedPromptTokens: pP,
	reportedCompletionTokens: pP,
	reportedTotalTokens: pP,
	reportedUsageCompleteness: iP
}, nF = gP({
	previousCallIndex: cP,
	previousRatio: uP,
	currentRatio: uP,
	delta: uP,
	direction: iP,
	method: iP,
	magnitude: iP,
	previousPromptTokens: cP,
	currentPromptTokens: cP,
	compactionBefore: dP(iP)
}), rF = gP({
	index: cP,
	sourceRecordId: rP,
	provider: mP,
	model: mP,
	api: mP,
	stopReason: mP,
	retried: fP(aP),
	compactionBefore: dP(iP),
	tokenizationProfileId: dP(iP),
	usage: eF,
	...tF,
	cumulativeReportedPromptTokens: pP,
	cumulativeReportedCompletionTokens: pP,
	cumulativeReportedReasoningTokens: pP,
	cumulativeReportedUsageCompleteness: iP,
	cost: dP(TP(dP(oP))),
	timing: gP({
		startedAtMs: wP,
		recordedAtMs: wP,
		durationMs: dP((e) => cP(e) && e !== 0),
		effectiveOutputTokensPerSecond: dP(lP),
		basis: dP(iP)
	}),
	transitionItemCounts: gP({
		added: cP,
		retained: cP,
		dropped: cP
	}),
	toolCallsAfter: _P(gP({
		id: iP,
		name: rP,
		failed: aP
	})),
	tokenAnalysis: gP({
		...tF,
		calculatedVisibleTokens: pP,
		knownFramingOverheadTokens: pP,
		calculatedRequestTokens: pP,
		residualTokens: dP(sP),
		residualPercent: dP(oP),
		status: iP,
		explanationCodes: yP,
		estimateCoverage: bP,
		addedTokens: pP,
		retainedTokens: pP,
		droppedTokens: pP,
		metricsIncludePartialEstimates: aP,
		age: gP({
			oldestLiveItemAgeCalls: pP,
			medianLiveItemAgeCalls: dP(lP),
			tokenWeightedMeanAgeCalls: dP(lP),
			itemsAtLeast5CallsOld: cP,
			itemsAtLeast10CallsOld: cP,
			itemsAtLeast20CallsOld: cP
		})
	}),
	economics: gP({
		policyId: fP(dP(iP)),
		usageCompleteness: iP,
		costCompleteness: iP,
		cacheWriteStatus: iP,
		promptTokens: pP,
		cacheReadMeasured: fP(aP),
		cacheReadRatio: dP(uP),
		cacheWriteRatio: dP(uP),
		freshRatio: dP(uP),
		piPromptCost: dP(lP),
		cacheRatioDiscontinuity: dP(nF),
		explanationCodes: yP
	})
}), iF = gP({
	id: iP,
	kind: iP,
	label: rP,
	preview: dP(gP({
		kind: iP,
		text: rP,
		truncated: aP,
		expandedText: fP(rP),
		expandedTruncated: fP(aP)
	})),
	sourceRecordId: mP,
	sourceToolCallId: mP,
	firstModelCall: cP,
	lastModelCall: cP,
	displayWeight: lP,
	ageAtFinalModelCall: fP(pP),
	presence: _P(gP({
		startCall: cP,
		endCall: cP
	})),
	presenceCallCount: cP,
	metadata: (e) => hP(e) && Object.values(e).every(rP),
	tokenTurns: pP,
	tokenTurnsCoverage: bP,
	tokenEstimates: _P(gP({
		profileId: iP,
		tokens: pP,
		method: iP,
		coverage: iP,
		noteCodes: yP
	}))
}), aF = {
	reportedPromptTokens: pP,
	reportedCompletionTokens: pP,
	reportedReasoningTokens: pP,
	reportedUsageCoverage: xP
}, oF = gP({
	session: gP({
		id: iP,
		source: iP,
		title: mP,
		workingDirectory: mP,
		recordsCostComponents: fP(aP),
		callTimingBasis: fP(iP),
		...aF,
		reportedUsageCompleteness: iP,
		reportedCostCoverage: xP,
		reportedCostTotal: dP(lP),
		calculatedTokenTurns: pP,
		calculatedTokenTurnsCoverage: bP,
		peakCalculatedVisibleTokens: pP,
		reconciliationCompleteCalls: cP,
		reconciliationComparableCalls: cP,
		medianAbsoluteResidualPercent: dP(lP),
		maximumAbsoluteResidualPercent: dP(lP),
		negativeResidualCalls: cP
	}),
	displayWeightUnit: iP,
	tokenAnalysis: gP({
		chartUnit: iP,
		policy: iP,
		fallbackReason: mP,
		profiles: _P(gP({
			id: iP,
			provider: rP,
			model: rP,
			api: mP,
			tokenizerFamily: rP,
			method: iP,
			version: cP,
			rule: rP
		})),
		itemEstimateCoverage: bP,
		tokenizerMethods: (e) => hP(e) && Object.values(e).every(cP)
	}),
	economics: gP({
		costBasis: iP,
		supportedPolicyIds: fP(yP),
		cacheReadPromptTokens: fP(pP),
		usageCompleteness: SP,
		costCompleteness: SP,
		cacheReadEligibleCalls: cP,
		cacheReadTokens: pP,
		cacheReadRatio: dP(uP),
		explanationCodes: yP
	}),
	userTurnStats: fP(gP({
		calls: CP,
		costUsd: CP,
		elapsedMs: CP,
		estimatedTimes: cP
	})),
	turns: fP(_P(gP({
		firstCall: cP,
		lastCall: cP,
		prompt: mP,
		promptItemId: fP(dP(iP)),
		promptIsTyped: fP(aP),
		durationMs: pP,
		durationEstimated: fP(aP),
		status: dP(iP),
		combinedCalls: aP,
		summary: fP(gP({
			...aF,
			firstCallInputTokens: pP,
			lastCallInputTokens: pP
		}))
	}))),
	modelCalls: _P(rF),
	contextItems: _P(iF),
	compactions: _P(gP({
		id: iP,
		beforeModelCall: cP,
		summaryItemId: iP,
		sourceItemIds: yP,
		retainedItemIds: yP,
		tokensBefore: pP,
		details: hP
	})),
	lineage: _P(gP({
		from: iP,
		to: iP,
		kind: iP
	}))
});
function sF(e) {
	if (!oF(e)) throw new d2("Invalid analysis");
	let t = e.tokenAnalysis.profiles.map((e) => e.id);
	f2(t, "profile ID");
	let n = new Set(t), r = (t) => t >= 1 && t <= e.modelCalls.length;
	for (let t of e.contextItems) for (let e of t.tokenEstimates) if (!n.has(e.profileId)) throw new d2("Unknown estimate profile");
	let i = new Set(e.compactions.map((e) => e.id));
	for (let t of e.modelCalls) {
		if (!r(t.index)) throw new d2("Invalid model-call index");
		if (t.tokenizationProfileId !== null && !n.has(t.tokenizationProfileId)) throw new d2("Unknown call profile");
		f2(t.toolCallsAfter.map((e) => e.id), "tool call ID");
		let e = t.economics.cacheRatioDiscontinuity;
		if (e && !r(e.previousCallIndex)) throw new d2("Missing previous call");
		for (let n of [t.compactionBefore, e?.compactionBefore]) if (n != null && !i.has(n)) throw new d2("Missing compaction");
		let { usage: a } = t;
		if (a.placeholder && [
			a.input,
			a.output,
			a.recordedOutput,
			a.cacheRead,
			a.cacheWrite,
			a.cacheWrite1h,
			a.reasoning,
			a.totalTokens,
			t.reportedPromptTokens,
			t.reportedCompletionTokens,
			t.reportedTotalTokens,
			t.tokenAnalysis.reportedPromptTokens,
			t.tokenAnalysis.reportedCompletionTokens,
			t.tokenAnalysis.reportedTotalTokens,
			t.cost,
			t.economics.promptTokens,
			t.economics.cacheReadRatio,
			t.economics.cacheWriteRatio,
			t.economics.freshRatio,
			t.economics.piPromptCost,
			e,
			t.costAssessment?.amount,
			t.timing.effectiveOutputTokensPerSecond
		].some((e) => e !== null)) throw new d2("Failed attempt placeholder has measured usage");
	}
	if (e.userTurnStats) {
		for (let t of [
			e.userTurnStats.calls,
			e.userTurnStats.costUsd,
			e.userTurnStats.elapsedMs
		]) if (t.maxFirstCall != null && !r(t.maxFirstCall)) throw new d2("Unknown statistics call");
	}
}
// src/lib/cost-validation.ts
var cF = /* @__PURE__ */ new Set([
	"recorded",
	"estimated",
	"apiEquivalent",
	"free",
	"unknown"
]), lF = /* @__PURE__ */ new Set([
	"recordedCost",
	"billingModeTable",
	"opencodeZeroWithListedPrice",
	"perTokenDefault",
	"failedAttempt",
	"missingTime",
	"noPrice",
	"missingUsage"
]), uF = /* @__PURE__ */ new Set([
	"documented",
	"firstObserved",
	"modelsDevCommit"
]), dF = (e) => typeof e == "string" && e.trim() !== "", fF = (e) => e === null || Number.isFinite(e) && e >= 0, pF = (e) => Number.isSafeInteger(e) && e >= 0, mF = (e) => typeof e == "string" && Number.isFinite(Date.parse(e));
function hF(e) {
	if (!hP(e) || !dF(e.kind) || !dF(e.classificationRule) || e.billingMode !== null && !dF(e.billingMode) || !fF(e.amount) || !fF(e.recordedByHarness) || !fF(e.amountHigh) || e.amountHigh !== null && (e.amount === null || e.amountHigh < e.amount) || cF.has(e.kind) && e.kind === "unknown" != (e.amount === null)) throw new d2("Invalid cost assessment");
	let { rate: t } = e;
	if (t !== null && (!hP(t) || typeof t.provider != "string" || typeof t.model != "string" || typeof t.source != "string" || typeof t.labEquivalent != "boolean" || !dF(t.startBasis) || t.validFrom !== null && !mF(t.validFrom))) throw new d2("Invalid cost rate");
	return !cF.has(e.kind) || !lF.has(e.classificationRule) || e.billingMode !== null && !["subscription", "perToken"].includes(e.billingMode) ? {
		...e,
		kind: "unknown",
		amount: null,
		amountHigh: null,
		billingMode: null,
		rate: null
	} : t && !uF.has(t.startBasis) ? {
		...e,
		rate: null
	} : e;
}
function gF(e, t) {
	if (!hP(e) || !pF(e.calls) || !fF(e.low) || !fF(e.high) || e.low === null != (e.high === null) || e.low !== null && (e.calls === 0 || e.high < e.low)) throw new d2(`Invalid ${t} cost subtotal`);
}
function _F(e) {
	if (!hP(e)) throw new d2("Session has no cost summary");
	gF(e.billed, "billed"), gF(e.apiEquivalent, "API-equivalent");
	let t = e.priceData;
	if (!pF(e.unknownCalls) || !pF(e.failedAttemptCalls) || !hP(t) || typeof t.modelsDevCommit != "string" || !mF(t.modelsDevCommittedAt) || t.amendmentsImportedFrom !== null && typeof t.amendmentsImportedFrom != "string") throw new d2("Invalid cost summary");
}
// src/lib/analysis-ordering.ts
function vF(e) {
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
	}, o = [...s0(e.contextItems)].sort(([, e], [, t]) => e.number - t.number);
	for (let [e, t] of o) a(e, t.previousId ?? void 0);
	let s = e.contextItems.filter((e) => e.kind === "unrecordedContext" && e.presence.length > 0).sort((e, t) => e.firstModelCall - t.firstModelCall);
	for (let [e, t] of s.entries()) a(t.id, s[e - 1]?.id);
	let c = new Map(e.contextItems.map((e) => [e.id, e])), l = (e, t) => (r.get(e.id) ?? 0) - (r.get(t.id) ?? 0) || e.id.localeCompare(t.id);
	for (let t of e.compactions) {
		let n = yF(t.sourceItemIds.flatMap((e) => c.get(e) ?? []), l), r = yF(e.contextItems.filter((e) => e.firstModelCall === t.beforeModelCall), l);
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
function yF(e, t) {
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
function bF(e, t, n) {
	let r = e.get(t);
	r ? r.push(n) : e.set(t, [n]);
}
function xF(e, t, n, r) {
	let { preview: i } = e;
	if (i && ([...i.text].length > 160 || i.expandedText !== void 0 && (i.expandedTruncated === void 0 || [...i.expandedText].length > 640))) throw new d2(`Item ${e.id} has an invalid preview`);
	if (f2(e.tokenEstimates.map((e) => e.profileId), `token estimate profile for item ${e.id}`), !e.presence.length) {
		if (!n || e.firstModelCall !== 0 || e.lastModelCall !== 0) throw new d2(`Item ${e.id} has no presence ranges`);
		return;
	}
	if (r || e.firstModelCall < 1 || e.lastModelCall < e.firstModelCall || e.lastModelCall > t) throw new d2(`Item ${e.id} has an invalid lifetime`);
	let a = 0;
	for (let n of e.presence) {
		if (n.startCall <= a || n.startCall > n.endCall || n.endCall > t) throw new d2(`Item ${e.id} has an invalid presence range`);
		a = n.endCall;
	}
}
function SF(e) {
	let t = new Map(e.contextItems.map((e) => [e.id, e])), n = new Map(e.modelCalls.map((e) => [e.index, e])), r = e.modelCalls.length;
	if (n.size !== r) throw new d2("Duplicate model-call index");
	let i = r + 1, a = new Set(n.keys()), o = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map(), c = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map();
	for (let n of e.compactions) {
		if (o.has(n.id)) throw new d2(`Duplicate compaction ID ${n.id}`);
		if (n.beforeModelCall < 1 || n.beforeModelCall > i) throw new d2(`Compaction ${n.id} has an invalid call boundary`);
		gx(n, a);
		for (let e of [
			n.summaryItemId,
			...n.sourceItemIds,
			...n.retainedItemIds
		]) if (!t.has(e)) throw new d2(`Compaction ${n.id} references unknown item ${e}`);
		o.set(n.id, n), bF(s, n.summaryItemId, n);
		for (let e of n.sourceItemIds) bF(c, e, n);
		for (let e of n.retainedItemIds) bF(l, e, n);
	}
	f2(e.lineage.map(({ from: e, to: t }) => JSON.stringify([e, t])), "lineage edge");
	let u = /* @__PURE__ */ new Map(), d = /* @__PURE__ */ new Map();
	for (let n of e.lineage) {
		if (!t.has(n.from) || !t.has(n.to)) throw new d2(`Lineage references missing item ${n.from} → ${n.to}`);
		bF(u, n.from, n), bF(d, n.to, n);
	}
	let f = /* @__PURE__ */ new Map();
	for (let t of e.contextItems) {
		let e = s.get(t.id) ?? [];
		xF(t, r, e.length > 0, e.some((e) => e.beforeModelCall === i)), f.set(t.id, new Map(t.tokenEstimates.map((e) => [e.profileId, e])));
	}
	let p = /* @__PURE__ */ new Map();
	for (let t of e.modelCalls) if (p.set(t.index, new Set(t.contextItemIds)), e.displayWeightUnit !== "unavailable") {
		if (t.tokenizationProfileId === null) throw new d2(`Call ${t.index} has no tokenization profile`);
		for (let e of t.contextItemIds) if (f.get(e)?.get(t.tokenizationProfileId)?.tokens == null) throw new d2(`Call ${t.index} is missing a token weight for ${e}`);
	}
	let { orderedItemIds: m, takesPlaceOf: h } = vF(e), g = new Map(m.map((e, t) => [e, t])), _ = new Map(e.modelCalls.map((e) => [e.index, [...e.contextItemIds].sort((e, t) => (g.get(e) ?? 0) - (g.get(t) ?? 0))]));
	return {
		analysis: e,
		itemById: t,
		callByIndex: n,
		outgoingLineage: u,
		incomingLineage: d,
		compactionById: o,
		compactionsBySummaryId: s,
		compactionBySourceId: c,
		compactionsByRetainedId: l,
		itemEstimateByProfile: f,
		contextSetByCall: p,
		orderedItemIdsByCall: _,
		itemColorSlotById: mm(e.contextItems, m, _, h),
		versionByItemId: s0(e.contextItems)
	};
}
var CF = /* @__PURE__ */ new Set([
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
]), wF = /* @__PURE__ */ new Set([
	"pi-message-timestamps",
	"vscode-copilot-trace-spans",
	"copilot-usage-duration"
]);
function TF(e) {
	if (e.basis !== null && !wF.has(e.basis)) return {
		...e,
		basis: null,
		durationMs: null,
		effectiveOutputTokensPerSecond: null
	};
	if (e.durationMs === null != (e.basis === null) || e.durationMs === null && e.effectiveOutputTokensPerSecond !== null || e.durationMs !== null && (e.startedAtMs === null || e.recordedAtMs === null)) throw new d2("Invalid response timing");
	return e;
}
function EF(e) {
	let t = e.cacheRatioDiscontinuity;
	return e4(e.policyId) ? t && (!["drop", "rise"].includes(t.direction) || !["large", "notable"].includes(t.magnitude) || t.method !== "adjacent-cache-read-share-v1") ? {
		...e,
		cacheRatioDiscontinuity: null
	} : e : {
		...e,
		policyId: e.policyId ?? null,
		...e.cacheReadMeasured === void 0 ? {} : { cacheReadMeasured: !1 },
		usageCompleteness: "unsupported",
		costCompleteness: "unsupported",
		cacheWriteStatus: "unsupported",
		promptTokens: null,
		cacheReadRatio: null,
		cacheWriteRatio: null,
		freshRatio: null,
		piPromptCost: null,
		cacheRatioDiscontinuity: null,
		explanationCodes: e.policyId === null && e.usageCompleteness === "unsupported" && e.costCompleteness === "unsupported" ? e.explanationCodes : ["unsupportedEconomicsPolicy"]
	};
}
function eI(e) {
	if (e.displayWeightUnit !== e.tokenAnalysis.chartUnit || ![
		"calculatedTokens",
		"estimatedTokens",
		"unavailable"
	].includes(e.displayWeightUnit)) throw new d2("Invalid chart unit");
	_F(e.session.costSummary);
	let t = e.contextItems.map((e) => e.id);
	f2(t, "context item ID");
	let n = new Set(t), r = 0;
	for (let t of e.turns ?? []) {
		if (t.firstCall <= r || t.lastCall < t.firstCall || t.lastCall > e.modelCalls.length || t.promptItemId != null && !n.has(t.promptItemId) || t.promptIsTyped && t.prompt === null) throw new d2("Invalid turn details");
		t.summary && _F(t.summary.costSummary), r = t.lastCall;
	}
	let i = (e, n, r) => {
		if (!Array.isArray(e)) throw new d2(`Model call ${n} has no ${r} list`);
		let i = Array.from(e, (e) => {
			if (!Number.isSafeInteger(e) || e < 0 || e >= t.length) throw new d2(`Model call ${n} ${r} references an unknown item position`);
			return t[e];
		});
		return f2(i, `${r} item reference in call ${n}`), i;
	}, a = e.modelCalls.map(({ contextItemIndexes: e, addedItemIndexes: t, droppedItemIndexes: n, ...r }) => ({
		...r,
		contextItemIds: i(e, r.index, "contextItemIndexes"),
		addedItemIds: i(t, r.index, "addedItemIndexes"),
		droppedItemIds: i(n, r.index, "droppedItemIndexes"),
		timing: TF(r.timing),
		costAssessment: hF(r.costAssessment),
		economics: EF(r.economics)
	})).sort((e, t) => e.index - t.index), o = { ...e.session };
	return o.callTimingBasis && !wF.has(o.callTimingBasis) && delete o.callTimingBasis, {
		...e,
		session: o,
		modelCalls: a,
		contextItems: e.contextItems.map((e) => ({
			...e,
			kind: CF.has(e.kind) ? e.kind : "other",
			presence: [...e.presence],
			metadata: { ...e.metadata },
			tokenEstimates: e.tokenEstimates.map((e) => [
				"complete",
				"partial",
				"unavailable"
			].includes(e.coverage) ? e : {
				...e,
				coverage: "unavailable"
			})
		})),
		compactions: [...e.compactions].sort((e, t) => e.beforeModelCall - t.beforeModelCall || e.id.localeCompare(t.id)),
		lineage: e.lineage.filter((e) => e.kind === "frameworkCompaction").sort((e, t) => e.to.localeCompare(t.to) || e.from.localeCompare(t.from))
	};
}
function tI(e) {
	if (!hP(e)) throw new d2("Expected an analysis object");
	if (e.schemaVersion !== 1) throw new d2(`Unsupported analysis schema ${typeof e.schemaVersion == "number" ? e.schemaVersion : "(invalid)"}`);
	sF(e);
	let t = eI(e);
	return _2(t), SF(t);
}
// src/lib/embed/analysis-controller.ts
function nI(e) {
	let t = {
		indexed: null,
		loading: !1,
		error: "",
		revision: 0,
		kind: null
	}, n = ff(t), r = null, i = null, a = !1;
	function o(e) {
		t = {
			...t,
			...e
		}, n.set(t);
	}
	return {
		...pf(n),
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
					let e = tI(i.analysis);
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
				o({ error: e instanceof d2 ? `Analysis is inconsistent: ${e.message}` : e instanceof Error ? e.message : String(e) });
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
var rI = /* @__PURE__ */ G("<span aria-hidden=\"true\"></span> <span class=\"sr-only\"> </span>", 1), iI = /* @__PURE__ */ G("<button type=\"button\">Retry</button>"), aI = /* @__PURE__ */ G("<p role=\"alert\" class=\"svelte-11525tj\"> <!></p>"), oI = /* @__PURE__ */ G("<p>Analysing session…</p>"), sI = /* @__PURE__ */ G("<div class=\"embedded-session svelte-11525tj\"><header class=\"svelte-11525tj\"><button type=\"button\" class=\"follow svelte-11525tj\">Follow latest</button> <span role=\"status\" class=\"svelte-11525tj\"><!></span> <!> <!></header> <!> <!></div>"), cI = {
	hash: "svelte-11525tj",
	code: ".embedded-session.svelte-11525tj {min-width:0;padding:12px;}header.svelte-11525tj {display:flex;align-items:center;flex-wrap:wrap;gap:8px;}.follow[aria-pressed='true'].svelte-11525tj {border-color:var(--accent);background-color:var(--action);color:var(--active-text);}[role='status'].svelte-11525tj {display:inline-flex;align-items:center;color:var(--secondary);font-size:var(--text-sm);}[role='status'].svelte-11525tj:empty {position:absolute;}.status-dot.svelte-11525tj {width:0.5rem;height:0.5rem;border-radius:50%;background:var(--event-success);}.status-dot.updating.svelte-11525tj {background:var(--event-warning);}p[role='alert'].svelte-11525tj {color:var(--error);}"
};
function lI(e, t) {
	dt(t, !0), Eu(e, cI);
	let n = () => gf(s, "$controller", r), [r, i] = _f(), a = Z(t, "defaultVerticalScale", 3, "session"), o = Z(t, "density", 3, "standard"), s = nI((e, n) => gc(() => t.loadAnalysis(e, n))), c = ff({});
	{
		let e = xf, n = {
			labels: c,
			openThread: (e) => t.openThread?.(e)
		};
		P(lt, "setContext").set(e, n);
	}
	let l = /* @__PURE__ */ new Set(), u = 0;
	la(() => {
		let e = n().indexed;
		if (!e || !t.resolveThreadLabels) return;
		let r = Ef(Tf(e.analysis)).filter((e) => !l.has(e));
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
	let d = /* @__PURE__ */ I(gc(() => {
		let e = ip();
		return e.river.verticalScale = a(), cp(void 0, t.preferencesKey, e);
	})), f = /* @__PURE__ */ I(!0), p = /* @__PURE__ */ F(() => n().loading ? "Updating…" : "Live"), m = 0, h = 0, g = /* @__PURE__ */ I(void 0), _ = !1;
	function v(e) {
		lp(e, void 0, t.preferencesKey);
	}
	function y() {
		L(f, !1), h += 1;
	}
	la(() => {
		let e = n().revision;
		if (e !== m && (m = e, n().kind === "selection" && L(f, !0), U(f))) {
			let e = ++h;
			dc().then(() => {
				!_ && U(f) && e === h && U(g)?.followLatest();
			});
		}
	}), yf(() => (s.refresh(), () => {
		_ = !0, s.dispose();
	}));
	var b = { refresh: function() {
		s.refresh();
	} }, x = sI(), S = R(x), C = R(S), w = V(C, 2), T = R(w), ee = (e) => {
		K(e, vl("Update failed"));
	}, E = (e) => {
		var t = rI(), r = z(t);
		let i;
		var a = B(V(r, 2), !0);
		H(() => {
			i = nd(r, 1, "status-dot svelte-11525tj", null, i, { updating: n().loading }), X(r, "title", U(p)), q(a, U(p));
		}), K(e, t);
	};
	J(T, (e) => {
		n().error ? e(ee) : (n().loading || U(f) && n().indexed) && e(E, 1);
	}), N(w);
	var D = V(w, 2), O = (e) => {
		var t = iI();
		W("click", t, () => s.refresh()), K(e, t);
	};
	J(D, (e) => {
		n().error && e(O);
	}), Tu(V(D, 2), () => "slot", !1, (e, t) => {
		wd(e, () => ({
			name: "header-end",
			class: ""
		}), void 0, void 0, void 0, "svelte-11525tj");
	}), N(S);
	var te = V(S, 2), k = (e) => {
		var t = aI(), r = R(t, !0), i = V(r), a = (e) => {
			K(e, vl("Showing the previous analysis."));
		};
		J(i, (e) => {
			n().indexed && e(a);
		}), N(t), H(() => q(r, n().error)), K(e, t);
	};
	J(te, (e) => {
		n().error && e(k);
	});
	var A = V(te, 2), ne = (e) => {
		cf(nP(e, {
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
				return U(f);
			},
			get density() {
				return o();
			},
			get presentation() {
				return U(d);
			},
			set presentation(e) {
				L(d, e);
			}
		}), (e) => L(g, e, !0), () => U(g));
	}, re = (e) => {
		K(e, oI());
	};
	J(A, (e) => {
		n().indexed ? e(ne) : n().loading && e(re, 1);
	}), N(x), H(() => {
		X(C, "aria-pressed", U(f)), X(C, "title", U(f) ? "Following new calls. Select to stop following." : "Select to follow new calls.");
	}), W("click", C, () => U(f) ? y() : (L(f, !0), U(g)?.followLatest(), void 0)), K(e, x);
	var ie = ft(b);
	return i(), ie;
}
sl(["click"]);
// scripts/theme-html.ts
function uI(e) {
	let t = Object.entries(e.tokens).map(([e, t]) => `--${e}:${t};`), n = Object.entries(e.itemTypes).map(([e, t]) => `--item-type-${e}:${t};`), r = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='${e.tokens.secondary.replace("#", "%23")}' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")`;
	return `color-scheme:${e.colorScheme};${t.join("")}${n.join("")}--chevron:${r};`;
}
function dI(e = Object.values(nm), t = "html") {
	let n = t === "html" ? ":root" : ":host", r = t === "html" ? "html{background:var(--page)}" : "", i = (e) => t === "html" ? `html[data-theme="${e}"]` : `:host([data-theme="${e}"])`;
	return `${n}{${uI(nm.dark)}}${r}${e.map((e) => `${i(e.id)}{${uI(e)}}`).join("")}`;
}
// src/lib/styles/workspace.css?inline
var fI = ":root,:host{--text-xs:11px;--text-sm:12px;--text-md:13px;--text-lg:15px;--radius:8px;--control-radius:6px;--radius-small:2px;--space-1:4px;--space-2:8px;--space-3:12px;--space-4:16px;--space-5:24px;--space-6:32px;--control-padding:7px 9px;--control-size:32px;--toggle-height:30px;--toggle-padding:4px 9px;--panel-padding:15px;--panel-gap:14px}*{box-sizing:border-box}button,select{background-color:var(--surface);border:1px solid var(--control-border);color:var(--text);border-radius:var(--control-radius);padding:var(--control-padding)}button{cursor:pointer}button:where(:enabled):hover{background-color:var(--surface-raised)}button:disabled{cursor:default}button:disabled:not([aria-pressed=true]){color:var(--muted);border-color:var(--separator)}:focus-visible{outline:2px solid var(--accent);outline-offset:3px}summary:focus-visible{border-radius:var(--radius-small)}.sr-only{clip:rect(0, 0, 0, 0);white-space:nowrap;border:0;width:1px;height:1px;margin:-1px;padding:0;position:absolute;overflow:hidden}.toggle-group{flex-wrap:wrap;align-items:center;gap:5px;display:flex}.toggle-label{color:var(--text);margin-right:3px;font-weight:650}.toggle-group>button{min-height:var(--toggle-height);padding:var(--toggle-padding);border:1px solid var(--separator);background-color:var(--surface);color:var(--text);font:inherit}.toggle-group>button[aria-pressed=true]{border-color:var(--accent);background-color:var(--action);color:var(--active-text)}input{color:var(--text);background:var(--plot);border:1px solid var(--control-border)}summary{cursor:pointer}.disclosure{width:fit-content;color:var(--secondary);cursor:pointer;align-items:center;gap:7px;font-size:13px;list-style:none;display:inline-flex}.disclosure::-webkit-details-marker{display:none}.disclosure:before{content:\"\";border-top:4px solid #0000;border-bottom:4px solid #0000;border-left:6px solid;transition:transform .12s}details[open]>.disclosure:before,.disclosure[aria-expanded=true]:before{transform:rotate(90deg)}select{appearance:none;background-image:var(--chevron);background-position:right 12px center;background-repeat:no-repeat;background-size:12px 8px}@media (prefers-reduced-motion:reduce){*,:before,:after{scroll-behavior:auto!important}}", pI = {
	standard: lN,
	panel: uN
};
function mI(e, t) {
	return {
		label: tg(e),
		colour: nm[t].itemTypes[e]
	};
}
var hI = /* @__PURE__ */ new WeakMap();
function gI(e) {
	let { target: t } = e, n = hI.get(t) ?? t.attachShadow({ mode: "open" });
	if (n.hasChildNodes()) throw Error("Highwater is already mounted in this target");
	hI.set(t, n);
	let r = t.getAttribute("data-theme"), i = document.createElement("style");
	i.textContent = dI(void 0, ":host") + fI + "\n    :host { display:block; background:var(--page); color:var(--text);\n      font:14px/1.45 Inter,ui-sans-serif,system-ui,sans-serif; }\n    .highwater-embed-root { container-type:inline-size; container-name:highwater; min-width:0; }\n    .highwater-embed-root.compact { font-size:13px; --control-padding:4px 8px; --control-size:24px;\n      --toggle-height:24px; --toggle-padding:3px 8px; --panel-padding:12px; --panel-gap:10px; }\n    .highwater-embed-root.compact :is(button, select, input, summary) { font-size:12px; }\n  ";
	let a = document.createElement("div");
	a.className = e.density === "compact" ? "highwater-embed-root compact" : "highwater-embed-root", n.append(i, a);
	let o = !1;
	function s(e) {
		o || (t.dataset.theme = e, vm.setPalette(e));
	}
	s(e.theme);
	let c;
	try {
		c = Cl(lI, {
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
				let n = El.get(e);
				return n ? (El.delete(e), n(t)) : Promise.resolve();
			}(c), n.replaceChildren(), r === null ? t.removeAttribute("data-theme") : t.setAttribute("data-theme", r));
		}
	};
}
export { mI as contextItemPresentation, gI as mountHighwater, pI as sectionPresets };
