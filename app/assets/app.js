{
const $ = s => document.querySelector(s), N = window.VigoLich || null;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

let tab = 0; const pgs = [...document.querySelectorAll('.pg')];
document.head.append(Object.assign(document.createElement('style'), { textContent: `.mpic{background:url(${window.MOON}) center/100% 100%}` }));

/* ---------- Lưu trữ ---------- */
const DEF = { theme: 'light', auto: false, daily: true, dailyMin: 420, ram: true, holiday: true, pin: false, hap: true, sun: false, mode: 0, season: 0, bg: true, keep: false, view: 0, wtheme: 0, snd: 4 };
let cfg = { ...DEF }, events = [];
const use = t => { const s = JSON.parse(t || 'null'); if (s) { cfg = { ...DEF, ...s.cfg }; events = s.events || []; if (!cfg.v2) { cfg.auto = false; cfg.theme = 'light'; } } };
try { use(N ? N.load() : localStorage.getItem('vigo-lich-b')); } catch (e) { try { if (N) use(N.backup()); } catch (e) {} } // dữ liệu hỏng thì lấy bản sao trước lần cập nhật
const fresh = !cfg.v2; cfg.v2 = true;
for (const e of events) if (!e.leads) e.leads = e.lead >= 0 ? [e.lead] : [];
const save = () => { const s = JSON.stringify({ cfg, events }); try { N ? N.save(s) : localStorage.setItem('vigo-lich-b', s); } catch (e) {} };
/* Rung khi chạm. 0: tích nhẹ (cuộn, rê), 1: chạm, 2: nhấn mạnh. Hai lần gọi sát nhau chỉ rung một. */
let hapT = 0;
const hap = (k = 0) => { if (!cfg.hap) return; const t = performance.now(); if (t - hapT < (k ? 45 : 24)) return; hapT = t; if (N) N.haptic(k); else if (navigator.vibrate) try { navigator.vibrate([6, 14, 24][k]); } catch (e) {} };
document.addEventListener('click', e => { if (e.target.closest('button')) hap(1); }, true);
const plain = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

/* ---------- Lò xo chạy trên GPU ----------
   Khi thả tay, cả đường đi của lò xo được tính trước rồi giao cho trình duyệt chạy bằng luồng dựng hình,
   nên nút vẫn trượt đều dù trang đang bận vẽ lại. Khi ngón tay đang kéo thì bám trực tiếp theo tay. */
let REC = null;
const put = (e, k, v) => { if (!REC) { e.style[k] = v; return; } let m = REC.get(e); if (!m) REC.set(e, m = {}); (m[k] || (m[k] = [])).push(v); };
const HZ = 90;
class Spring {
  constructor(x, k, z, draw, js) { this.n = Array.isArray(x); this.p = [].concat(x); this.q = this.p.map(() => 0); this.k = k; this.c = 2 * z * Math.sqrt(k); this.draw = draw; this.js = js; this.u = 100; this.A = []; }
  get x() { this.sync(); return this.n ? this.p : this.p[0]; }
  paint(p, q) { this.n ? this.draw(p, q) : this.draw(p[0], q[0]); }
  sync() { if (!this.S) return; const f = Math.min((performance.now() - this.t0) / 1000 * HZ, this.S.length - 1), i = Math.floor(f), a = this.S[i], b = this.S[Math.min(i + 1, this.S.length - 1)], w = f - i; this.p = a[0].map((v, j) => v + (b[0][j] - v) * w); this.q = a[1]; }
  stop() { this.sync(); this.S = null; cancelAnimationFrame(this.raf); for (const a of this.A) { a.onfinish = null; a.cancel(); } this.A = []; }
  go(to, v, rest) {
    this.stop(); const T = [].concat(to); if (v != null) this.q = [].concat(v); this.rest = rest; if (calm) return this.set(to);
    const p = this.p.slice(), q = this.q.slice(), S = [[p.slice(), q.slice()]], n = 6, h = 1 / HZ / n, e = this.u * .0015, ev = this.u * .03;
    for (let i = 0; i < HZ * 3; i++) { for (let k = 0; k < n; k++) for (let j = 0; j < p.length; j++) { q[j] += (this.k * (T[j] - p[j]) - this.c * q[j]) * h; p[j] += q[j] * h; } if (p.every((x, j) => Math.abs(T[j] - x) < e && Math.abs(q[j]) < ev)) break; S.push([p.slice(), q.slice()]); }
    S.push([T, T.map(() => 0)]); this.S = S; this.t0 = performance.now(); const ms = (S.length - 1) / HZ * 1000, end = () => { this.stop(); this.p = T; this.q = T.map(() => 0); this.paint(T, this.q); const r = this.rest; this.rest = null; if (r) r(); };
    if (this.js) { const f = () => { if (performance.now() - this.t0 >= ms) return end(); this.sync(); this.paint(this.p, this.q); this.raf = requestAnimationFrame(f); }; this.raf = requestAnimationFrame(f); return; }
    const R = REC = new Map(); try { for (const s of S) this.paint(s[0], s[1]); } finally { REC = null; }
    this.paint(T, T.map(() => 0));
    for (const [el, m] of R) for (const k in m) if (m[k].some(x => x !== m[k][0])) this.A.push(el.animate({ [k]: m[k] }, { duration: ms, easing: 'linear' }));
    if (this.A.length) this.A[this.A.length - 1].onfinish = end; else end();
  }
  set(x) { this.stop(); this.p = [].concat(x); this.q = this.p.map(() => 0); this.paint(this.p, this.q); const r = this.rest; this.rest = null; if (r) r(); }
  hold(x) { this.stop(); this.p = [].concat(x); this.q = this.p.map(() => 0); this.paint(this.p, this.q); }
}

/* ---------- Biểu tượng ---------- */
const ic = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I = {
  chat: ic('<path d="M12 4c5 0 8.500 3.100 8.500 7.200s-3.500 7.200-8.500 7.200c-1 0-2-.1-2.900-.4L4.800 20l.9-3.500c-1.400-1.300-2.200-3.100-2.200-5.300C3.500 7.100 7 4 12 4z"/>'),
  phone: ic('<path d="M7.200 3.800l2.300 4.300-1.900 1.900c1.200 2.700 3.200 4.700 6 6l1.900-1.900 4.300 2.200c.2 2.200-1.600 4.200-3.900 4C9.500 19.600 4.300 14.400 3.500 7.900 3.300 5.600 5 3.700 7.200 3.800z"/>'),
  user: ic('<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.6-4 3.700-6 7.500-6s6.900 2 7.500 6"/>'),
  tick: ic('<path d="M6 12.500l4.200 4L18 8"/>'),
  sun: ic('<circle cx="12" cy="12" r="4.4" fill="currentColor"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>'),
  moon: ic('<path d="M20 14.5A8.3 8.3 0 0 1 9.5 4a8.3 8.3 0 1 0 10.500 10.500z" fill="currentColor"/>'),
  cal: ic('<rect x="3.500" y="5" width="17" height="15.500" rx="4"/><path d="M3.500 10h17M8 2.800v4M16 2.800v4"/>'),
  bell: ic('<path d="M6 10a6 6 0 0 1 12 0c0 5 2 6.500 2 6.500H4S6 15 6 10zM10 20a2.200 2.200 0 0 0 4 0"/>'),
  swap: ic('<path d="M4 8.500h15l-4-4M20 15.500H5l4 4"/>'),
  set: ic('<path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="15" cy="7" r="2.700"/><circle cx="9" cy="17" r="2.700"/>'),
  auto: ic('<path d="M20 11a8 8 0 0 0-14.500-3.500M4 13a8 8 0 0 0 14.500 3.500M5 3.500v4.500h4.500M19 20.500V16h-4.500"/>'), bud: ic('<circle cx="12" cy="12" r="2.300"/><path d="M12 9.700C9.500 7 10.500 3.500 12 3.500S14.500 7 12 9.700zM14.200 11.300c.900-3.500 4.500-4 5.300-2.600s-1.600 3.700-5.300 2.600zM13.400 13.900c3.500.400 5.100 3.700 3.900 4.900s-4.300-1.200-3.900-4.900zM10.600 13.900c.4 3.700-2.700 6.100-3.900 4.900s.4-4.500 3.900-4.900zM9.800 11.300C6.100 12.400 3.700 10.100 4.500 8.700s4.400-.900 5.300 2.600z"/>'),
  leaf: ic('<path d="M5 19C4 10 9 4 20 4c0 11-6 16-15 15zM5 19l8-8"/>'), snow: ic('<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500"/>'),
  week: ic('<path d="M4 6.500h16M4 12h16M4 17.500h16"/>'), year: ic('<rect x="4" y="4" width="6.500" height="6.500" rx="2"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="2"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="2"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="2"/>'),
  find: ic('<circle cx="10.800" cy="10.800" r="6.300"/><path d="M15.600 15.600L20 20"/>'), share: ic('<path d="M12 15V4M8 7.500L12 3.500l4 4M6 11.500H5v9h14v-9h-1"/>'), dots: ic('<circle cx="5.500" cy="12" r="1.200" fill="currentColor"/><circle cx="12" cy="12" r="1.200" fill="currentColor"/><circle cx="18.500" cy="12" r="1.200" fill="currentColor"/>'),
  pen: ic('<path d="M14.500 5.500l4 4L9 19l-5 1 1-5z"/>'), copy: ic('<rect x="8.500" y="8.500" width="11.500" height="11.500" rx="3"/><path d="M15.500 5.500A2 2 0 0 0 13.500 4H6.500A2.500 2.500 0 0 0 4 6.500v7a2 2 0 0 0 1.500 2"/>'), bin: ic('<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13M10 11v5M14 11v5"/>'), up: ic('<path d="M5 15l7-7 7 7"/>'), save: ic('<path d="M12 4v11M8 11.500l4 4 4-4M5 20h14"/>'),
  plus: ic('<path d="M12 5v14M5 12h14"/>'), down: ic('<path d="M5 9l7 7 7-7"/>'), back: ic('<path d="M4 12a8 8 0 1 0 2.500-5.800M4 4v4.500h4.500"/>')
};

function flares(ln, R, lh, hh) {
  const dy = Math.max(0, hh - (lh / 2 - R)), bx = Math.sqrt(Math.max(0, R * R - dy * dy)), r = Math.max(5, Math.min(R * .42, lh / 2 - hh)), f = { l: el('div', 'fs'), r: el('div', 'fs') }; ln.append(f.l, f.r);
  for (const k of ['tr1', 'br1', 'tl1', 'bl1']) { const e = f[k] = el('i', 'fl ' + k), rt = k[1] === 'r', w = r + 4;
    e.style.cssText = `--r:${r}px;width:${w}px;height:${w - 1}px;left:${rt ? R + bx - r + 1 : R - bx - 5}px;top:${k[0] === 't' ? lh / 2 - hh - r + .6 : lh / 2 + hh - 3.600}px`; f[rt ? 'r' : 'l'].append(e); }
  return f;
}
/* ---------- Nút thấu kính ----------
   Bên trong kính là bản sao của thanh, dịch ngược chiều nên nhìn như ánh sáng đi xuyên qua. */
function lens(host, o) {
  const { w, h, lw, lh, track, inside } = o, n = track.length, pad = o.pad == null ? h / 2 : o.pad, step = n > 1 ? (w - pad * 2) / (n - 1) : 0;
  const cx = i => pad + step * i, S = o.zoom || 1;
  host.classList.add('lt'); host.style.cssText += `width:${w}px;height:${h}px`;
  const tr = el('div', 'tr'), slots = track.map((t, i) => { const e = el('div', 'sl', t); const two = n === 2; if (!two && o.names) { e.setAttribute('role', 'tab'); e.setAttribute('aria-label', o.names[i]); e.addEventListener('click', ev => { if (!ev.detail) pick(i); }); }
    e.style.cssText = two ? (i ? `left:${pad * .5}px;right:${pad + lw / 2 - 4}px` : `left:${pad + lw / 2 - 4}px;right:${pad * .5}px`) : `left:${cx(i) - step / 2}px;width:${step}px`; tr.append(e); return e; });
  const sh = el('div', 'ls'), ln = el('div', 'ln'), wd = el('div', 'wd');
  for (const e of [sh, ln]) e.style.cssText = `width:${lw}px;height:${lh}px;border-radius:${lw / 2}px`;
  wd.style.cssText = `width:${w}px;height:${h}px`; const t2 = el('div', 'tr'); ln.setAttribute('aria-hidden', 'true');
  inside.forEach((t, i) => { const e = el('div', 'sl', t); e.style.cssText = `left:${cx(i) - lw / 2}px;width:${lw}px`; t2.append(e); }); wd.append(t2); ln.append(wd);
  const f = flares(ln, lw / 2, lh, h * S / 2);
  ln.append(el('b', 'gl')); host.append(tr, sh, ln);
  const y = (h - lh) / 2, a = cx(0), b = cx(n - 1);
  const sp = new Spring(cx(o.at || 0), o.k || 260, .74, (x, v) => {
    const q = clamp(Math.abs(v) / 2600, 0, .16), T = `translate3d(${x - lw / 2}px,${y}px,0) scale(${1 + q},${1 - q * .7})`;
    put(ln, 'transform', T); put(sh, 'transform', T);
    put(wd, 'transform', `translate3d(${lw / 2 - x * S}px,${lh / 2 - h * S / 2}px,0) scale(${S})`);
    const L = clamp((x - a) / 18, 0, 1), Rr = clamp((b - x) / 18, 0, 1);
    put(f.r, 'opacity', Rr); put(f.l, 'opacity', L);
    if (n === 2) { const p = (x - a) / (b - a || 1); put(slots[0], 'opacity', clamp(1 - p * 2.2, 0, 1)); put(slots[1], 'opacity', clamp(p * 2.2 - 1.2, 0, 1)); }
    else for (let i = 0; i < n; i++) put(slots[i], 'opacity', clamp((Math.abs(x - cx(i)) - lw * .3) / (lw * .3), 0, 1));
  });
  sp.u = 40; sp.draw(sp.x, 0);
  let at = o.at || 0, d = null;
  const pick = (i, v) => { const c = i !== at; at = i; sp.go(cx(i), v); aria(); if (c) { hap(1); o.on(i); } };
  const aria = () => { if (n === 2) { host.setAttribute('role', 'switch'); host.setAttribute('aria-checked', !!at); } else slots.forEach((e, i) => e.setAttribute('aria-selected', i === at)); };
  if (n > 2) host.setAttribute('role', 'tablist'); else host.addEventListener('click', e => { if (!e.detail) pick(1 - at); });
  host.tabIndex = 0; if (o.label) host.setAttribute('aria-label', o.label); aria();
  host.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) pick(clamp(at + k, 0, n - 1)); else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); pick((at + 1) % n); } });
  host.addEventListener('pointerdown', e => { const r = host.getBoundingClientRect(); d = { x: e.clientX, l: r.left, s: sp.x, px: e.clientX, pt: e.timeStamp, v: 0, mv: 0 }; try { host.setPointerCapture(e.pointerId); } catch (x) {} });
  host.addEventListener('pointermove', e => { if (!d) return; const m = e.clientX - d.x; if (!d.mv && Math.abs(m) < 5) return; d.mv = 1;
    const dt = Math.max(1, e.timeStamp - d.pt); d.v = d.v * .5 + (e.clientX - d.px) / dt * 500; d.px = e.clientX; d.pt = e.timeStamp; sp.hold(clamp(d.s + m, a - 6, b + 6)); });
  const up = e => { if (!d) return; const D = d; d = null; if (e.type === 'pointercancel') return pick(at);
    if (D.mv) return pick(step ? clamp(Math.round((sp.x + D.v * .08 - pad) / step), 0, n - 1) : 0, D.v);
    pick(n === 2 ? 1 - at : clamp(Math.floor((e.clientX - D.l - pad + step / 2) / step), 0, n - 1)); };
  host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  return { set(i, quiet) { at = i; aria(); quiet ? sp.set(cx(i)) : sp.go(cx(i)); }, get at() { return at; } };
}
const toggle = (host, on, cb, label) => lens(host, { w: 66, h: 30, lw: 36, lh: 44, pad: 17, k: 330, at: on ? 1 : 0, label, track: ['', ''],
  inside: ['<span style="width:9px;height:9px;border-radius:9px;box-shadow:inset 0 0 0 2px var(--mut)"></span>', '<span style="width:12px;height:12px;border-radius:9px;background:var(--hot);box-shadow:0 0 10px var(--peach)"></span>'], on: i => cb(!!i) });

/* ---------- Bánh xe chọn ---------- */
function wheel(host, cols, on) {
  host.className = 'wh'; host.innerHTML = '<div class="bar"></div>';
  const cs = cols.map((c, k) => { const e = el('div', 'wc'); if (c.fx) e.style.flex = c.fx; host.append(e); let items = [], i = 0, t = 0, quiet = 0, z = 0;
    const o = { fill(list, v) { items = list; e.innerHTML = list.map(x => `<div>${x[1]}</div>`).join(''); o.to(v); },
      to(v) { let j = items.findIndex(x => x[0] === v); if (j < 0) j = items.length - 1; i = j; quiet = 1; e.scrollTop = j * 40; clearTimeout(z); z = setTimeout(() => quiet = 0, 200); }, get v() { return items[i][0]; } };
    e.addEventListener('pointerdown', () => { quiet = 0; }); // tay chạm vào là luôn tính, kể cả ngay sau khi cột vừa được nạp lại
    e.addEventListener('scroll', () => { const j = clamp(Math.round(e.scrollTop / 40), 0, items.length - 1); if (j !== i) { i = j; if (!quiet) hap(0); }
      clearTimeout(t); t = setTimeout(() => { if (!quiet) on(k); quiet = 0; }, 110); }, { passive: true });
    e.addEventListener('click', ev => { const j = [...e.children].indexOf(ev.target); if (j >= 0) e.scrollTo({ top: j * 40, behavior: 'smooth' }); });
    return o; });
  return cs;
}
const range = (a, b, f) => { const r = []; for (let i = a; i <= b; i++) r.push([i, f ? f(i) : i]); return r; };
const Y0 = 1901, Y1 = 2099;
/* Chọn ngày dương hoặc âm; trả về số ngày Julius. */
function dateWheel(host, jd, lunar, on) {
  let cur = jd, lu = lunar;
  const w = wheel(host, [{}, { fx: 1.7 }, { fx: 1.3 }], k => { if (k) sync(k); read(); on(cur); });
  const months = y => { const r = range(1, 12, m => 'Tháng ' + (lu ? Core.THANG[m - 1].toLowerCase() : m)); if (lu) { const p = Core.leapMonth(y); if (p) r.splice(p, 0, [p + .5, 'Tháng ' + p + ' nhuận']); } return r; };
  const dn = (m, y) => lu ? (Core.fromLunar(30, Math.floor(m), y, m % 1 ? 1 : 0) ? 30 : 29) : Core.mdays(m, y);
  const sync = k => { const y = w[2].v; let m = w[1].v; if (k === 2 && lu) { const L = months(y); if (!L.some(x => x[0] === m)) m = Math.floor(m); w[1].fill(L, m); m = w[1].v; } const d = Math.min(w[0].v, dn(m, y)); w[0].fill(range(1, dn(m, y)), d); };
  const read = () => { const d = w[0].v, m = w[1].v, y = w[2].v; cur = lu ? Core.fromLunar(d, Math.floor(m), y, m % 1 ? 1 : 0) : Core.jdn(d, m, y); };
  const show = j => { cur = j; const s = lu ? Core.lunar(j) : Core.solar(j), m = s.m + (s.leap ? .5 : 0); w[2].fill(range(Y0, Y1), s.y); w[1].fill(months(s.y), m); w[0].fill(range(1, dn(m, s.y)), s.d); };
  show(jd); return { set: show, mode(l) { lu = l; show(cur); }, get jd() { return cur; } };
}

/* ---------- Câu chữ ---------- */
const p2 = n => String(n).padStart(2, '0'), hm = m => p2(Math.floor(m / 60)) + ':' + p2(m % 60);
const lm = l => Core.THANG[l.m - 1] + (l.leap ? ' nhuận' : '');
const sDate = j => { const s = Core.solar(j); return `${Core.THU[Core.dow(j)]}, ${s.d}/${s.m}/${s.y}`; };
const lDate = j => { const l = Core.lunar(j); return `${l.d} tháng ${lm(l)}, năm ${Core.canChiYear(l.y)}`; };
const left = n => n === 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : n > 0 ? `Còn ${n} ngày` : `${-n} ngày trước`;
const REP = { n: 'Không lặp', d: 'Hằng ngày', w: 'Hằng tuần', m: 'Hằng tháng', y: 'Hằng năm' };
const LEAD = [[0, 'Đúng giờ'], [10, '10 phút'], [30, '30 phút'], [60, '1 giờ'], [120, '2 giờ'], [1440, '1 ngày'], [2880, '2 ngày'], [4320, '3 ngày'], [10080, '1 tuần']];

/* ---------- Icon ngày lễ ---------- */
const IC = window.ICONS;
document.body.append(el('div', '', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(IC.icons).map(([k, v]) => `<symbol id="ic-${k}" viewBox="0 0 32 32">${v}</symbol>`).join('')}</svg>`));
const icn = (k, c) => `<svg class="${c || ''}" viewBox="0 0 32 32" aria-hidden="true"><use href="#ic-${k}"/></svg>`;
const hic = (n, c) => IC.names[n] ? `<svg class="${c || ''}" viewBox="0 0 32 32" aria-hidden="true"><use href="#ic-${IC.names[n]}"/></svg>` : '';

/* ---------- Lịch tháng ---------- */
let today = Core.today(), sel = today, mode = cfg.mode;
const ymOf = j => { const s = Core.solar(j); return s.y * 12 + s.m - 1; };
let cur = ymOf(today), base = cur, G = {};
const evOn = j => events.filter(e => Core.occurs(e, j)).sort((a, b) => a.min - b.min);
const first = ym => { const j = Core.jdn(1, ym % 12 + 1, Math.floor(ym / 12)), d = Core.dow(j); return j - (cfg.sun ? d : (d + 6) % 7); };
function panel(ym) {
  let h = ''; const f = first(ym);
  for (let i = 0; i < 42; i++) {
    const j = f + i, s = Core.solar(j), l = Core.lunar(j), out = s.y * 12 + s.m - 1 !== ym, big = l.d === 1 || l.d === 15, hs = Core.holidays(j), hol = hs.some(x => x.off) || Core.dow(j) === 0;
    const E = evOn(j), L = l.d === 1 ? `1/${l.m}` : l.d, A = s.d === 1 ? `1/${s.m}` : s.d;
    h += `<div role="button" data-j="${j}" aria-label="${Core.THU[Core.dow(j)]} ${s.d} tháng ${s.m}, âm lịch ${l.d} tháng ${l.m}${hs.length ? ', ' + hs[0].name : ''}" class="c${out ? ' o' : ''}${hol ? ' h' : ''}${big ? ' m1' : ''}${j === today ? ' t' : ''}${E.length ? ' e' : ''}">${hs.length && IC.names[hs[0].name] ? hic(hs[0].name, 'hi') : E.some(x => x.kind === 'g') ? icn('nen', 'hi') : ''}<b>${mode ? l.d : s.d}</b><i>${mode ? A : L}</i></div>`;
  }
  return h;
}
const gr = $('#gr'), Z = 1.14, NAV = 106, PEEK = 66;
let RH = 50, PH = 42, HE = 196, SLV = 134, view = cfg.view;
/* Chia chiều cao màn hình sao cho lịch, thanh tóm tắt ngày và menu không bao giờ đè lên nhau */
function layout() {
  const H = pgs[0].clientHeight - NAV - PEEK - $('.hd').offsetHeight - 14 - 36; HE = Math.round(clamp(H - 6 * 50, 148, 196)); SLV = Math.round(clamp(HE - 32, 116, 134)); RH = Math.round(clamp((H - HE) / 6, 40, 56)); PH = RH - 8;
  $('#he').style.height = HE + 'px'; $('#he').style.setProperty('--cut', HE < 190 ? `inset(-60px -90px ${200 - HE}px)` : 'none'); gr.style.height = RH * 6 + 'px'; gr.style.setProperty('--td', Math.min(42, RH - 6) + 'px'); $('#wv').style.height = RH * 6 + 34 + 'px';
}
function buildGrid() {
  const W = gr.clientWidth, cw = W / 7, LW = Math.round(cw + 10), LH = RH + 23;
  G = { W, cw, LW, LH, P: W + 24 }; const world = () => { const w = el('div'), p = el('div', 'gp'), s = el('div', 'st'); p.style.cssText = `width:${W}px;height:${PH}px`; s.panels = [0, 1, 2].map(() => { const n = el('div', 'pn'); n.style.cssText = `width:${W}px;grid-template-columns:repeat(7,1fr);grid-auto-rows:${RH}px`; s.append(n); return n; }); w.append(p, s); w.p = p; w.s = s; return w; };
  gr.innerHTML = '<div id="gv"><div id="gw"></div></div><div class="ls" id="gs"></div><div class="ln" id="gl"></div>';
  const m = world(), c = world(); m.p.classList.add('main'); $('#gw').append(m); c.className = 'wd'; $('#gl').setAttribute('aria-hidden', 'true'); $('#gl').append(c);
  for (const e of [$('#gs'), $('#gl')]) { e.style.width = LW + 'px'; e.style.height = LH + 'px'; }
  G.f = flares($('#gl'), LW / 2, LH, PH * Z / 2);
  $('#gl').append(el('b', 'gl')); G.c = c; G.l = $('#gl'); G.s = $('#gs'); G.p = [m.p, c.p]; G.st = [m.s, c.s]; G.ym = [];
  fill(); drawPan(-(cur - base) * G.P); gs.set(at(sel));
}
function fill() { for (let y = cur - 1; y <= cur + 1; y++) { const k = y % 3; if (G.ym[k] === y) continue; G.ym[k] = y; const h = panel(y); for (const s of G.st) { s.panels[k].innerHTML = h; s.panels[k].style.transform = `translate3d(${(y - base) * G.P}px,0,0)`; } } }
const refill = () => { G.ym = []; fill(); if (view) weekDraw(); };
const at = j => { const i = j - first(cur); return [(i % 7 + .5) * G.cw, (Math.floor(i / 7) + .5) * RH]; };
function drawLens([lx, ly], [vx, vy]) {
  const { LW, LH } = G, q = clamp((Math.abs(vx) + Math.abs(vy)) / 4200, 0, .13), h = Math.abs(vx) >= Math.abs(vy), T = `translate3d(${lx - LW / 2}px,${ly - LH / 2}px,0) scale(${1 + (h ? q : -q * .6)},${1 + (h ? -q * .6 : q)})`;
  put(G.l, 'transform', T); put(G.s, 'transform', T); put(G.c, 'transform', `translate3d(${LW / 2 - lx * Z}px,${LH / 2 - ly * Z}px,0) scale(${Z})`);
  const P = `translate3d(0,${ly - PH / 2}px,0)`; put(G.p[0], 'transform', P); put(G.p[1], 'transform', P);
  const a = clamp((lx - G.cw * .55) / 14, 0, 1), b = clamp((G.W - G.cw * .55 - lx) / 14, 0, 1); put(G.f.l, 'opacity', a); put(G.f.r, 'opacity', b);
}
const gs = new Spring([0, 0], 230, .78, drawLens);
const drawPan = x => { const t = `translate3d(${x}px,0,0)`; for (const s of G.st) put(s, 'transform', t); };
const pan = new Spring(0, 190, 1, drawPan);
function toSel() { gs.go(at(sel)); }
const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 500 }) : setTimeout(f, 60);
function title() { $('#mt').textContent = 'Tháng ' + (cur % 12 + 1); $('#yt span').textContent = Math.floor(cur / 12) + ', ' + Core.canChiYear(Math.floor(cur / 12)); }
function select(j, quiet) {
  const y = ymOf(j); sel = j;
  if (view) { const c = y !== cur; cur = y; title(); weekDraw(); dayInfo(); if (!quiet) hap(1); if (c) theme('fade'); return; }
  if (y !== cur) return goMonth(y, null, true);
  toSel(); if (!quiet) hap(1); dayInfo();
}
function goMonth(y, v, keep) {
  y = clamp(y, Y0 * 12, Y1 * 12 + 11); const far = Math.abs(y - cur) > 1; if (ymOf(sel) !== y) keep = false;
  if (!keep) { const d = Core.solar(sel).d, m = y % 12 + 1, yy = Math.floor(y / 12); sel = y === ymOf(today) ? today : Core.jdn(Math.min(d, Core.mdays(m, yy)), m, yy); }
  if (view) return select(sel);
  hap(1); cur = y; title();
  if (far) { fadeGrid(() => { base = cur; refill(); pan.set(0); theme('fade'); }); toSel(); }
  else { if (G.ym[y % 3] !== y) fill(); pan.go(-(y - base) * G.P, v, () => idle(() => { fill(); theme('fade'); })); toSel(); }
  dayInfo();
}
function fadeGrid(mid) { if (view) { const w = $('#wv'); w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm ? 1 : 110 }).onfinish = () => { mid(); w.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calm ? 1 : 240 }); }; return; } for (const s of G.st) { const a = s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm ? 1 : 110, fill: 'forwards' }); a.onfinish = () => { if (s === G.st[0]) mid(); a.cancel(); s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calm ? 1 : 260, easing: 'ease-out' }); }; } }

let gd = null;
const gDown = e => { const r = gr.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; gd = { x0: e.clientX, y0: e.clientY, x, y, r, on: e.target.closest('#gl') && 1, px: e.clientX, py: e.clientY, t: e.timeStamp, vx: 0, vy: 0, m: 0, p0: pan.x, lx: gs.x[0], ly: gs.p[1] }; if (gd.on) { const g = gd; setTimeout(() => { if (gd === g && !g.m) { g.on = 2; hap(2); G.l.animate([{ scale: 1 }, { scale: 1.12 }, { scale: 1 }], { duration: 320, easing: 'ease-out' }); } }, 180); } };
const gMove = e => {
  if (!gd) return; const dx = e.clientX - gd.x0, dy = e.clientY - gd.y0;
  if (!gd.m) { if (Math.hypot(dx, dy) < 7) return; if (gd.on === 1 && Math.abs(dx) > Math.abs(dy)) gd.on = 0; if (!gd.on && Math.abs(dy) > Math.abs(dx)) return gd = null; gd.m = 1; gd.p0 = pan.x - dx; try { gr.setPointerCapture(e.pointerId); } catch (x) {} }
  const dt = Math.max(1, e.timeStamp - gd.t); gd.vx = gd.vx * .5 + (e.clientX - gd.px) / dt * 500; gd.vy = gd.vy * .5 + (e.clientY - gd.py) / dt * 500; gd.px = e.clientX; gd.py = e.clientY; gd.t = e.timeStamp;
  if (gd.on) { const nx = clamp(gd.lx + dx, 0, G.W), ny = clamp(gd.ly + dy, RH * .3, RH * 5.7); gs.hold([nx, ny]); const i = cell(nx, ny); if (i !== gd.i) { if (gd.i != null) hap(0); gd.i = i; } }
  else pan.hold(gd.p0 + dx);
};
gr.addEventListener('pointerdown', gDown); gr.addEventListener('pointermove', gMove);
const cell = (x, y) => clamp(Math.floor(y / RH), 0, 5) * 7 + clamp(Math.floor(x / G.cw), 0, 6);
const gUp = e => {
  if (!gd) return; const g = gd; gd = null;
  if (!g.m) { if (e.type === 'pointerup') select(first(cur) + cell(g.x, g.y)); return; }
  if (g.on) return select(first(cur) + cell(clamp(g.lx + g.px - g.x0, 0, G.W), g.ly + g.py - g.y0));
  const dx = pan.x + (cur - base) * G.P, k = g.vx < -260 || dx < -G.W * .32 ? 1 : g.vx > 260 || dx > G.W * .32 ? -1 : 0;
  k && k * dx < 0 ? goMonth(cur + k, g.vx) : pan.go(-(cur - base) * G.P, g.vx);
};
gr.addEventListener('click', e => { const c = e.target.closest('.c'); if (!e.detail && c) select(+c.dataset.j); }); // trình đọc màn hình
gr.addEventListener('pointerup', gUp); gr.addEventListener('pointercancel', gUp);
document.addEventListener('keydown', e => { if (tab || sheetOn || e.target.closest('.lt,input,textarea')) return; const k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (k) { e.preventDefault(); select(sel + k); } });

/* ---------- Xem theo tuần ---------- */
const weekOf = j => { const d = Core.dow(j); return j - (cfg.sun ? d : (d + 6) % 7); };
function weekDraw(dir) {
  const f = weekOf(sel), W = $('#wv'); W.innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => { const j = f + i, s = Core.solar(j), l = Core.lunar(j), h = Core.holidays(j), ev = evOn(j), red = Core.dow(j) === 0 || h.some(x => x.off);
    const t = [...ev.map(e => (e.min < 0 ? '' : hm(e.min) + ' ') + e.title), ...h.map(x => x.name)], A = `${s.d}/${s.m}`, B = `${l.d}/${l.m}`;
    return `<button class="wr${j === sel ? ' on' : ''}${red ? ' h' : ''}${j === today ? ' t' : ''}" data-j="${j}"><span class="wd1">${Core.dow(j) ? 'T' + (Core.dow(j) + 1) : 'CN'}</span><b>${mode ? l.d : s.d}</b><span class="wl">${mode ? A : B}</span>${h.length ? hic(h[0].name) : ''}<span class="g">${t.length ? esc(t[0]) + (t.length > 1 ? `, thêm ${t.length - 1}` : '') : ''}</span>${ev.length ? '<i class="dot"></i>' : ''}</button>`; }).join('');
  if (dir && !calm) W.animate([{ transform: `translate3d(${dir * 60}px,0,0)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: 'cubic-bezier(.16,1,.3,1)' });
}
{ let d = null; const W = $('#wv'); W.addEventListener('pointerdown', e => d = { x: e.clientX, y: e.clientY });
  W.addEventListener('pointerup', e => { if (!d) return; const m = e.clientX - d.x; if (Math.abs(m) > 46 && Math.abs(m) > Math.abs(e.clientY - d.y)) { const k = m < 0 ? 1 : -1; d.sw = 1; W.sw = performance.now(); select(sel + 7 * k); weekDraw(k); } d = null; }); W.addEventListener('pointercancel', () => d = null);
  W.addEventListener('click', e => { const b = e.target.closest('.wr'); if (b && performance.now() - (W.sw || 0) > 250) select(+b.dataset.j); }); }
function setView(v) {
  view = cfg.view = v; save(); const a = [$('#wk'), gr], w = $('#wv'); for (const e of a) e.style.display = v ? 'none' : ''; w.style.display = v ? '' : 'none';
  if (v) weekDraw(); else { base = cur; buildGrid(); } const e = v ? w : gr; if (!calm) e.animate([{ opacity: 0, transform: 'translate3d(0,18px,0)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.16,1,.3,1)' });
}
/* ---------- Xem cả năm ---------- */
function yearSheet(y = Math.floor(cur / 12)) {
  const draw = () => { $('#yn').innerHTML = `<b>${y}</b><span>${Core.canChiYear(y)}</span>`; const t = Core.solar(today);
    $('#yg').innerHTML = range(1, 12).map(([m]) => { const f = Core.jdn(1, m, y), o = f - weekOf(f), n = Core.mdays(m, y); let h = ''; for (let i = 0; i < o; i++) h += '<i></i>'; for (let d = 1; d <= n; d++) { const j = f + d - 1; h += `<i class="${j === today ? 't' : ''}${Core.dow(j) === 0 || Core.holidays(j).some(x => x.off) ? ' h' : ''}">${mode ? Core.lunar(j).d : d}</i>`; }
      return `<button data-m="${m}" class="${m === t.m && y === t.y ? 'now' : ''}" aria-label="Tháng ${m} năm ${y}"><b>Tháng ${m}</b><span class="ym">${h}</span></button>`; }).join(''); };
  sheet(`<div class="yh"><button class="bt ib" id="y0" aria-label="Năm trước">${I.up}</button><div id="yn"></div><button class="bt ib" id="y1" aria-label="Năm sau">${I.up}</button></div><div id="yg"></div>`, () => { draw();
    const go = k => { y = clamp(y + k, Y0, Y1); draw(); $('#yg').animate([{ opacity: 0, transform: `translate3d(${40 * k}px,0,0)` }, { opacity: 1, transform: 'none' }], { duration: calm ? 1 : 300, easing: 'cubic-bezier(.16,1,.3,1)' }); };
    $('#y0').onclick = () => go(-1); $('#y1').onclick = () => go(1); $('#yg').onclick = e => { const b = e.target.closest('button'); if (!b) return; closeSheet(); goMonth(y * 12 + +b.dataset.m - 1); }; });
}
const viewSheet = () => sheet(`<h2>Kiểu xem lịch</h2><div class="vs">${[[I.cal, 'Tháng'], [I.week, 'Tuần'], [I.year, 'Năm']].map((x, i) => `<button data-v="${i}" class="${i === view ? 'on' : ''}">${x[0]}<span>${x[1]}</span></button>`).join('')}</div>`, () => { $('.vs').onclick = e => { const b = e.target.closest('button'); if (!b) return; const v = +b.dataset.v; if (v === 2) return yearSheet(); closeSheet(); if (v !== view) setView(v); }; });

/* ---------- Tìm kiếm ---------- */
function findSheet() {
  const L = [], seen = new Set(); for (let j = today; j < today + 400; j++) { for (const h of Core.holidays(j)) if (!seen.has(h.name)) { seen.add(h.name); L.push({ n: h.name, j, i: hic(h.name), k: 'Ngày lễ' }); } const t = Core.term(j), l = Core.lunar(j); if (t.start && !seen.has(t.name)) { seen.add(t.name); L.push({ n: t.name, j, k: 'Tiết khí' }); } if (l.d === 15 && j < today + 90) L.push({ n: 'Rằm tháng ' + lm(l), j, k: 'Âm lịch' }); if (l.d === 1 && j < today + 90) L.push({ n: 'Mùng một tháng ' + lm(l), j, k: 'Âm lịch' }); }
  for (const e of events) L.unshift({ n: e.title, j: Core.nextOccur(e, today) || e.jd, k: 'Sự kiện', x: e.note });
  const byDate = q => { const m = q.match(/^(\d{1,2})\s*[\/\-. ]\s*(\d{1,2})(?:\s*[\/\-. ]\s*(\d{4}))?/); if (!m) return []; const d = +m[1], t = +m[2], y0 = Core.solar(today).y, R = []; if (t < 1 || t > 12 || d < 1 || d > 31) return R;
    for (let y = m[3] ? +m[3] : y0; y <= (m[3] ? +m[3] : y0 + 1); y++) { if (y < Y0 || y > Y1) break; const j = Core.jdn(d, t, y); if (d <= Core.mdays(t, y) && (m[3] || j >= today)) { R.push({ n: `${d}/${t}/${y} dương lịch`, j, k: 'Ngày' }); break; } }
    for (let y = m[3] ? +m[3] : y0 - 1; y <= (m[3] ? +m[3] : y0 + 1); y++) { if (y < Y0 || y > Y1) break; const j = Core.fromLunar(d, t, y, 0); if (j && (m[3] || j >= today)) { R.push({ n: `${d}/${t}/${y} âm lịch`, j, k: 'Ngày' }); break; } } return R; };
  const show1 = () => { const q = plain($('#fq').value.trim()), w = q.split(/\s+/), R = q ? [...byDate(q), ...L.filter(x => { const t = plain(x.n + ' ' + (x.x || '')); return w.every(k => t.includes(k)); })] : L.filter(x => x.k === 'Sự kiện' || x.k === 'Ngày lễ').sort((a, b) => a.j - b.j);
    $('#fr').innerHTML = R.length ? '<div class="cd2">' + R.slice(0, 40).map(x => { const s = Core.solar(x.j), l = Core.lunar(x.j); return `<button class="ev" data-j="${x.j}"><span class="dt"><b>${s.d}</b><span>thg ${s.m}</span></span>${x.i || ''}<span class="g"><b>${esc(x.n)}</b><span>${x.k}, âm ${l.d}/${l.m}</span></span><span class="cd">${left(x.j - today)}</span></button>`; }).join('') + '</div>' : '<p class="none">Không thấy kết quả. Thử tên ngày lễ, tên sự kiện, hoặc một ngày như 15/8.</p>'; };
  sheet(`<h2>Tìm kiếm</h2><input class="in" id="fq" type="search" enterkeyhint="search" aria-label="Tìm ngày lễ, sự kiện, tiết khí hoặc ngày" placeholder="Ngày lễ, sự kiện, tiết khí, 15/8" autocomplete="off"><div id="fr" style="margin-top:16px;min-height:56vh"></div>`, () => { show1(); $('#fq').oninput = show1; $('#fr').onclick = e => { const b = e.target.closest('[data-j]'); if (b) { closeSheet(); if (tab) { nav.set(0); show(0); } select(+b.dataset.j); } }; });
}

/* ---------- Bìa đĩa: mặt trời, nhật thực, mặt trăng ---------- */
const arc = p => { p = (p % 1 + 1) % 1; const a = Math.cos(2 * Math.PI * p), wax = p < .5, rx = Math.abs(a) * 100; return `M100 0A100 100 0 0 ${wax ? 1 : 0} 100 200A${rx} 100 0 0 ${(a > 0) === wax ? 0 : 1} 100 0Z`; };
/* Ánh sáng trên mặt cầu: tính độ sáng từng điểm theo hướng mặt trời, nên ranh giới sáng tối chuyển dần, không có nấc */
const MN = 256, MI = [], MX = [], MZ = [], BX = new Float32Array(MN * MN);
for (let i = 0; i < MN * MN; i++) { let x = (i % MN + .5) / MN * 2 - 1, y = (Math.floor(i / MN) + .5) / MN * 2 - 1; const r = Math.hypot(x, y); if (r > 1.02) continue; if (r > 1) { x /= r; y /= r; } MI.push(i); MX.push(x); MZ.push(Math.sqrt(Math.max(0, 1 - x * x - y * y))); }
{ const m = new Image(); m.onload = () => { const c = el('canvas'); c.width = c.height = MN; const g = c.getContext('2d'); g.drawImage(m, 0, 0, MN, MN); const D = g.getImageData(0, 0, MN, MN).data; for (let i = 0; i < BX.length; i++) BX[i] = (D[i * 4] - 128) / 150; if (!busy) sh(ph.x); }; m.src = window.RELIEF; }
/* BX: độ dốc bề mặt. Gần ranh giới sáng tối, sườn hố quay về phía nắng thì sáng, quay đi thì chìm vào bóng. */
function moonLight(c, p) {
  if (!c) return; if (c.width !== MN) { c.width = c.height = MN; c.g = c.getContext('2d'); c.im = c.g.createImageData(MN, MN); for (let j = 0; j < c.im.data.length; j += 4) { c.im.data[j] = 9; c.im.data[j + 1] = 12; c.im.data[j + 2] = 28; } }
  const D = c.im.data, a = 2 * Math.PI * p, S = Math.sin(a), K = Math.cos(a), w = .06 + .46 * Math.abs(S), o = .03 - Math.sign(K) * Math.max(0, .3 - Math.abs(S)), n = MI.length;
  for (let q = 0; q < n; q++) { const i = MI[q], b = MX[q] * S - MZ[q] * K, f = 1 - Math.abs(b) * 1.5, t = (b + (f > 0 ? BX[i] * S * 1.05 * f : 0) + o) / w, k = t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); D[i * 4 + 3] = 240 * (1 - k); }
  c.g.putImageData(c.im, 0, 0);
}
const phase = l => (l.d - .5) / l.len, shade = p => arc(p + .5);
const mini = l => `<span class="mm mpic"><svg viewBox="0 0 200 200"><path d="${shade(phase(l))}" fill="#0b0e20" opacity=".82"/></svg></span>`;
function hero() {
  const H = $('#he'), W = H.clientWidth, h = SLV, rings = []; for (let r = 95, i = 0; r > 30; r -= 5, i++) rings.push(`<circle cx="100" cy="100" r="${r}" stroke-opacity="${i % 3 ? .1 : .24}"/>`);
  const n = 30, S = `M0 ${n}Q0 0 ${n} 0H${W * .2}C${W * .3} 0 ${W * .33} 38 ${W * .5} 38S${W * .7} 0 ${W * .8} 0H${W - n}Q${W} 0 ${W} ${n}V${h - n}Q${W} ${h} ${W - n} ${h}H${n}Q0 ${h} 0 ${h - n}Z`;
  const M = a => 'M' + a.map(([x, y]) => `${x * W} ${y * h}`).join('L') + `V${h}H0Z`;
  const pine = (x, y, k) => `<path d="M${x * W} ${y * h - 17 * k}l${5 * k} ${7 * k}h${-2.500 * k}l${4.500 * k} ${6 * k}h${-2.500 * k}l${4 * k} ${6 * k}h${-17 * k}l${4 * k} ${-6 * k}h${-2.500 * k}l${4.500 * k} ${-6 * k}h${-2.500 * k}z"/>`;
  const bloom = (x, y, k) => `<use href="#ic-dao" x="${x - 8 * k}" y="${y - 8 * k}" width="${16 * k}" height="${16 * k}"/>`;
  const star = (x, y, r) => `<circle cx="${x * W}" cy="${y * h}" r="${r}"/>`, T = [[.05, .8, .9], [.1, .76, .7], [.15, .72, 1], [.57, .7, .8], [.62, .66, 1.100], [.67, .69, .8], [.73, .73, 1]];
  H.innerHTML = `<div id="dk"><div class="ha"></div><div class="co"></div><div class="ds"><div id="su"><svg viewBox="0 0 200 200"><defs><radialGradient id="sug" cx=".38" cy=".3" r=".85"><stop stop-color="#fff9e2"/><stop offset=".45" stop-color="#ffdf94"/><stop offset="1" stop-color="#f7a048"/></radialGradient></defs><circle cx="100" cy="100" r="101" fill="url(#sug)"/><g fill="none" stroke="#fff">${rings.join('')}</g></svg></div>
  <div id="mo" style="will-change:transform"><div class="mpic" style="position:absolute;inset:0"></div><canvas id="shp" class="mc"></canvas></div></div><div class="tag" style="display:none"></div></div>
  <div id="sv"><svg viewBox="0 0 ${W} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><clipPath id="sc"><path d="${S}"/></clipPath><linearGradient id="sg" x2="0" y2="1"><stop id="g0"/><stop id="g1" offset="1"/></linearGradient><linearGradient id="hsh" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".4"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="sd" x2="0" y2="1"><stop class="d0" offset=".12" stop-opacity="0"/><stop class="d0" offset="1" stop-opacity=".7"/></linearGradient></defs>
  <g clip-path="url(#sc)"><path d="M0 0H${W}V${h}H0Z" fill="url(#sg)"/><g class="orn o5" fill="#fff">${[[.06, .2, 1], [.13, .4, .7], [.2, .14, .8], [.27, .38, 1.100], [.72, .42, .8], [.79, .16, 1.100], [.86, .34, .7], [.93, .18, 1], [.35, .5, .6], [.65, .54, .7]].map(x => star(...x)).join('')}</g>
  <path id="m1" opacity=".75" d="${M([[0, .66], [.1, .54], [.18, .5], [.24, .56], [.3, .6], [.4, .52], [.48, .42], [.54, .5], [.62, .58], [.7, .52], [.78, .44], [.88, .56], [1, .6]])}"/>
  <g class="orn o4" fill="#fff" opacity=".9"><path d="M${.18 * W} ${.5 * h}l${-.05 * W} ${.055 * h}l${.02 * W} ${-.005 * h}l${.02 * W} ${.03 * h}l${.02 * W} ${-.03 * h}l${.025 * W} ${.01 * h}zM${.48 * W} ${.42 * h}l${-.045 * W} ${.06 * h}l${.02 * W} ${-.005 * h}l${.022 * W} ${.04 * h}l${.018 * W} ${-.035 * h}l${.022 * W} ${.01 * h}zM${.78 * W} ${.44 * h}l${-.045 * W} ${.048 * h}l${.022 * W} 0l${.02 * W} ${.035 * h}l${.02 * W} ${-.03 * h}l${.025 * W} ${.006 * h}z"/></g>
  <path id="m2" opacity=".85" d="${M([[0, .84], [.12, .72], [.22, .66], [.3, .74], [.4, .8], [.52, .7], [.62, .62], [.72, .7], [.85, .78], [1, .7]])}"/>
  <g class="orn o3" fill="#7a3e2b">${T.map(x => pine(...x)).join('')}</g><g class="orn o4" fill="#33466f">${T.map(x => pine(...x)).join('')}</g>
  <g class="orn o2" stroke="#fff" stroke-opacity=".5" stroke-width="1.500" fill="none" stroke-linecap="round"><path d="M${.4 * W} ${.86 * h}q8 -5 16 0t16 0t16 0M${.52 * W} ${.94 * h}q8 -5 16 0t16 0M${.1 * W} ${.24 * h}q5 -6 9 0q4 -6 9 0M${.18 * W} ${.36 * h}q4 -5 7 0q3 -5 7 0"/></g>
  <path d="M0 0H${W}V${h}H0Z" fill="url(#sd)"/><path d="M0 0H${W}V${h}H0Z" fill="url(#hsh)"/>
  <g class="orn o1"><g transform="translate(-50 10)"><path d="M${W + 52} 4L${W} 14C${W - 26} 18 ${W - 48} 30 ${W - 82} 32M${W - 34} 22C${W - 42} 34 ${W - 50} 42 ${W - 56} 50" fill="none" stroke="#7a4a3c" stroke-width="2.600" stroke-linecap="round"/>${bloom(W - 20, 16, 1.300)}${bloom(W - 46, 29, 1.100)}${bloom(W - 76, 31, 1)}${bloom(W - 55, 50, .9)}${bloom(W - 30, 34, .75)}</g></g></g><path d="${S}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.500"/></svg>
  <button class="rd vb" data-a="view" aria-label="Kiểu xem: tháng, tuần, năm"><i></i><span>${I.year}</span></button><button class="rd fb" data-a="find" aria-label="Tìm kiếm"><i></i><span>${I.find}</span></button><div id="hx"><div class="g"><p></p><h2></h2></div><button class="rd tx" data-a="now" aria-label="Về hôm nay" style="visibility:hidden"><i></i><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round"><path d="M7.500 2.800v3M16.500 2.800v3"/><rect x="3.200" y="4.500" width="17.600" height="16.700" rx="5"/></svg><b></b></span></button><button class="rd pl" data-a="add" aria-label="Thêm sự kiện"><i></i><span>${I.plus}</span></button></div></div>`;
  $('#sv').style.height = SLV + 'px'; hs = -1; heroSet(); restDisc();
}
let hs = -1, busy = false;
const OUT = 'translate3d(102%,-14%,0)', OUT2 = 'translate3d(-102%,14%,0)', sh = p => moonLight($('#shp'), p);
const restDisc = () => { $('#mo').style.transform = mode ? 'none' : OUT; $('#su').style.opacity = mode ? 0 : 1; $('.co').style.opacity = 0; sh(ph.x); };
const ph = new Spring(.5, 60, 1, p => { if (mode && !busy) sh(p); }, true); ph.u = 1;
const tag = new Spring(1, 210, .5, k => { const d = $('.tag'); if (d) put(d, 'transform', `rotate(${8 + (1 - k) * 40}deg) scale(${Math.max(0, k)})`); }); tag.u = 1;
function heroText() {
  const s = Core.solar(sel), l = Core.lunar(sel);
  $('#hx p').textContent = mode ? `${Core.THU[Core.dow(sel)]}, dương ${s.d}/${s.m}` : `${Core.THU[Core.dow(sel)]}, âm ${l.d}/${l.m}${l.leap ? ' nhuận' : ''}`;
  $('#hx h2').textContent = mode ? `${l.d} tháng ${lm(l).toLowerCase()}` : `${s.d} tháng ${s.m}`;
  $('#hx .tx b').textContent = mode ? Core.lunar(today).d : Core.solar(today).d; fitText();
}
/* Chữ luôn nằm gọn bên trái hai nút, tên tháng dài thì tự thu nhỏ vừa đủ */
function fitText() {
  const g = $('#hx .g'), room = $('#hx').clientWidth - (sel === today ? 46 : 96) - 10; g.style.maxWidth = room + 'px';
  const fit = (e, z) => { let f = z; for (let i = 0; i < 6; i++) { e.style.fontSize = f + 'px'; const w = e.scrollWidth; if (w <= room) break; f = Math.floor(f * room / w * 10 - 2) / 10; } return f; };
  fit($('#hx p'), 14); const h = $('#hx h2');
  if (fit(h, 27) < 20 && mode) { const l = Core.lunar(sel); h.textContent = `${l.d} tháng ${l.m}${l.leap ? ' nhuận' : ''}`; fit(h, 27); }
}
document.fonts.ready.then(() => { if ($('#hx h2')) fitText(); });
/* Nút Hôm nay nảy ra khi rời ngày hôm nay, thu lại khi đã về */
let nowOn = false;
function nowBtn(on) {
  const b = $('#hx .tx'); if (on === nowOn && (b.style.visibility === 'visible') === on) return; nowOn = on; b.getAnimations().forEach(a => a.cancel()); b.style.visibility = 'visible';
  if (on) return void b.animate([{ transform: 'translate3d(50px,0,0) scale(.3) rotate(90deg)', opacity: 0 }, { transform: 'translate3d(-5px,0,0) scale(1.08) rotate(-6deg)', opacity: 1, offset: .55 }, { transform: 'translate3d(1px,0,0) scale(.98) rotate(2deg)', offset: .78 }, { transform: 'none', opacity: 1 }], { duration: calm ? 1 : 520, easing: 'ease-out' });
  b.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate3d(50px,0,0) scale(.3) rotate(90deg)', opacity: 0 }], { duration: calm ? 1 : 260, delay: calm ? 0 : 160, easing: 'cubic-bezier(.5,0,.8,.4)' }).onfinish = () => { if (!nowOn) b.style.visibility = 'hidden'; };
}
/* Chạm: vòng sáng lan ra, dấu cộng xoay một vòng, tờ lịch lật */
function tapFx(b) {
  if (calm) return; b.querySelector('i').animate([{ transform: 'scale(.9)', opacity: .9 }, { transform: 'scale(1.75)', opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.16,1,.3,1)' });
  if (b.matches('.vb,.fb')) return void b.querySelector('svg').animate([{ transform: 'scale(1)' }, { transform: 'scale(.7) rotate(-14deg)', offset: .35 }, { transform: 'scale(1.12)', offset: .7 }, { transform: 'none' }], { duration: 440, easing: 'ease-out' });
  if (b.matches('.pl')) b.querySelector('svg').animate([{ transform: 'rotate(0)' }, { transform: 'rotate(200deg)', offset: .6 }, { transform: 'rotate(180deg)' }], { duration: 520, easing: 'ease-out' });
  else b.querySelector('b').animate([{ transform: 'none', opacity: 1 }, { transform: 'translate3d(0,-9px,0)', opacity: 0, offset: .4 }, { transform: 'translate3d(0,9px,0)', opacity: 0, offset: .41 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'ease-out' });
}
function heroSet() {
  if (hs === sel) return; hs = sel; heroText(); const l = Core.lunar(sel), h = Core.holidays(sel).find(x => IC.names[x.name]), g = $('.tag');
  nowBtn(sel !== today); ph.go(phase(l));
  g.style.display = h ? '' : 'none'; if (h) { g.innerHTML = hic(h.name); tag.hold(0); tag.go(1); }
}

/* ---------- Nền động theo mùa: chỉ transform và opacity, chạy trên GPU ---------- */
const SP = {
  petal: c => `<svg viewBox="0 0 20 20"><path d="M10 1C16 4 18 11 11 19L10 17L8.500 19C2 12 4 4 10 1Z" fill="${c}"/></svg>`,
  leaf: c => `<svg viewBox="0 0 24 24"><path d="M12 1L14.500 6L19 4.500L18 9.500L23 11L18.500 14L20 18L14 16.500L13 23H11L10 16.500L4 18L5.500 14L1 11L6 9.500L5 4.500L9.500 6Z" fill="${c}"/></svg>`,
  oval: c => `<svg viewBox="0 0 20 20"><path d="M2 18C2 8 8 2 18 2C18 12 12 18 2 18Z" fill="${c}"/><path d="M2 18L13 7" stroke="#fff" stroke-opacity=".5"/></svg>`,
  flake: c => `<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.700" stroke-linecap="round"><path d="M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17M9 3.500l3 3 3-3M9 20.500l3-3 3 3M3.500 11l4-1.200-1-4M20.500 13l-4 1.200 1 4M20.500 11l-4-1.200 1-4M3.500 13l4 1.200-1 4"/></svg>`,
  dot: c => `<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="${c}"/></svg>`
};
const rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
let bk = '';
function scene(s) {
  const B = $('#bg'), k = cfg.bg && !calm ? s : ''; if (k === bk) return; bk = k; B.innerHTML = ''; if (!k) return; const W = B.clientWidth, H = B.clientHeight;
  const put = (w, html, frames, o) => { const e = el('div', '', html); e.style.cssText = `width:${w}px;height:${w}px`; B.append(e); e.animate(frames, { duration: 9e3, iterations: Infinity, fill: 'both', delay: -rnd(0, 3e4), ...o }); return e; };
  for (let i = 0; i < 2; i++) { const x = i ? W - 190 : -170, y = i ? H * .5 : -90; put(380, '', [{ transform: `translate3d(${x}px,${y}px,0) scale(1)` }, { transform: `translate3d(${x + (i ? -70 : 80)}px,${y + 70}px,0) scale(1.25)` }], { duration: 13e3 + i * 4e3, direction: 'alternate', easing: 'ease-in-out' }).className = 'bl'; }
  if (k === 'moon') {
    for (let i = 0; i < 26; i++) { const x = rnd(0, W), y = rnd(0, H * .9), a = rnd(.45, .95); put(rnd(1.500, 3.600), SP.dot('#fff'), [{ transform: `translate3d(${x}px,${y}px,0) scale(1)`, opacity: a }, { transform: `translate3d(${x}px,${y}px,0) scale(.5)`, opacity: a * .15 }], { duration: rnd(1600, 4200), direction: 'alternate', easing: 'ease-in-out' }); }
    const m = put(110, '<div style="margin-top:54px;height:1.500px;border-radius:9px;background:linear-gradient(90deg,transparent,#fff)"></div>', [{ transform: `translate3d(-130px,${H * .05}px,0) rotate(24deg)`, opacity: 0 }, { opacity: .9, offset: .02 }, { transform: `translate3d(${W * 1.100}px,${H * .05 + W * .55}px,0) rotate(24deg)`, opacity: 0, offset: .09 }, { transform: `translate3d(${W * 1.100}px,${H * .05 + W * .55}px,0) rotate(24deg)`, opacity: 0 }], { duration: 13e3, delay: 2500 }); return m;
  }
  const C = { xuan: ['#f7a9bf', '#fbc9d6', '#ef8dab'], ha: ['#ffdc8a', '#fff0c0', '#a9e2da'], thu: ['#e8834f', '#f0a85e', '#d9693a', '#f3c178'], dong: ['#ffffff', '#c3d6f8', '#a9c3f1'] }[k];
  for (let i = 0; i < 15; i++) {
    const up = k === 'ha', w = up ? rnd(8, 26) : k === 'dong' ? (i % 3 ? rnd(4, 8) : rnd(12, 18)) : rnd(11, 19), x = rnd(-10, W), sw = rnd(18, 46) * any([1, -1]), r0 = rnd(0, 360), r1 = k === 'dong' ? 90 : rnd(200, 520) * any([1, -1]), a = up ? rnd(.25, .55) : rnd(.4, .75), c = any(C);
    const html = k === 'xuan' ? SP.petal(c) : k === 'thu' ? (i % 2 ? SP.leaf(c) : SP.oval(c)) : k === 'dong' && i % 3 === 0 ? SP.flake('#9dbaf0') : SP.dot(c), f = [];
    for (let j = 0; j <= 8; j++) { const t = j / 8; f.push({ transform: `translate3d(${x + Math.sin(t * Math.PI * 3) * sw + t * (up ? 0 : 40)}px,${up ? H + 30 - t * (H + 70) : -30 + t * (H + 60)}px,0) rotate(${up ? 0 : r0 + r1 * t}deg)`, opacity: j === 0 || j === 8 ? 0 : a }); }
    put(w, html, f, { duration: rnd(12e3, 23e3) });
  }
}
const evRow = (e, j, cd) => { const s = Core.solar(j), l = Core.lunar(j); return `<div class="ev"><button class="em" data-e="${esc(e.id)}"><span class="dt">${cd ? `<b>${s.d}</b><span>thg ${s.m}</span>` : `<b style="font-size:17px">${e.min < 0 ? 'Cả' : hm(e.min)}</b>${e.min < 0 ? '<span>ngày</span>' : ''}`}</span>${isGio(e) ? icn('nen') : ''}<span class="g"><b>${esc(e.title)}</b>${cd ? `<span class="cl">${left(j - today)}</span>` : ''}<span>${cd ? (e.min < 0 ? '' : hm(e.min) + ', ') + `âm ${l.d}/${l.m}` + (nth(e, j) ? ', ' + low(nth(e, j)) : e.rep === 'n' ? '' : ', ' + REP[e.rep].toLowerCase()) : esc(e.note || nth(e, j) || REP[e.rep])}${guests(e).length ? `, mời ${guests(e).length} người` : ''}</span></span></button><button class="mo" data-m="${esc(e.id)}" aria-label="Sửa, nhân bản, chia sẻ hoặc xóa ${esc(e.title)}">${I.dots}</button></div>`; };
let di = 0;
function dayInfo() { cancelAnimationFrame(di); di = requestAnimationFrame(() => {
  const s = Core.solar(sel), l = Core.lunar(sel), t = Core.term(sel), h = Core.holidays(sel), ev = evOn(sel);
  heroSet();
  const J = Core.judge(sel), q = ev.length ? (ev.length > 1 ? ev.length + ' sự kiện: ' : '') + ev[0].title : h.length ? h[0].name : `Ngày ${Core.canChiDay(sel)}, ${t.name}`;
  $('#pk .pi').innerHTML = mini(l); $('#pk b').textContent = mode ? sDate(sel) : `${l.d} tháng ${lm(l)}`; $('#pk p').textContent = q; $('#pk .lv').textContent = Core.LEVEL[J.level]; $('#pk .lv').dataset.l = J.level;
  $('#dy').innerHTML = `${h.length || ev.length ? `<div class="cd2">${h.map(x => `<p class="hol">${hic(x.name)}<span>${x.name + (x.off ? ' (nghỉ lễ)' : '')}</span></p>`).join('')}${ev.map(e => evRow(e, sel)).join('')}</div>` : ''}
  <div class="cd2"><div class="rw"><span class="k">Dương lịch</span><span class="v">${sDate(sel)}</span></div>
  <div class="rw"><span class="k">Âm lịch</span><span class="v">${l.d} tháng ${lm(l)}<small>Năm ${Core.canChiYear(l.y)}, tháng ${l.len === 30 ? 'đủ 30 ngày' : 'thiếu 29 ngày'}</small></span></div>
  <div class="rw"><span class="k">Can chi</span><span class="v">Ngày ${Core.canChiDay(sel)}<small>Tháng ${Core.canChiMonth(l)}</small></span></div>
  <div class="rw"><span class="k">Tiết khí</span><span class="v">${t.name}${t.start ? '<small>Bắt đầu hôm nay</small>' : ''}</span></div></div>
  <div class="cd2 jg"><div class="jh"><b data-l="${J.level}">${Core.LEVEL[J.level]}</b><span>Tuổi xung: ${J.xung}</span></div><div class="jl">${J.list.map(x => `<span data-l="${x[0]}">${x[1]}</span>`).join('')}</div><p class="nt">Tổng hợp theo lịch dân gian, chỉ để tham khảo.</p></div>
  <div class="cd2"><p class="gh">Giờ hoàng đạo</p><div class="hrs">${Core.goodHours(sel).map(g => `<div><b>${g.chi}</b><span>${g.from}h đến ${g.to}h</span></div>`).join('')}</div></div>
  <div class="act"><button class="bt w" data-a="share">${I.share}Chia sẻ</button><button class="bt go w" data-a="add">${I.plus}Thêm sự kiện</button></div>`;
}); }
/* Bảng chi tiết: thu gọn là thanh tóm tắt nằm trên menu, kéo hoặc chạm để mở */
const ds = $('#ds'), dd = $('#dd'), dyE = $('#dy'); let dOpen = false, DT = 84;
const dMax = () => pgs[0].clientHeight - NAV - PEEK - DT;
const dS = new Spring(0, 240, .9, y => { const m = ds.M || 1, k = clamp(1 - y / m, 0, 1); put(ds, 'transform', `translate3d(0,${Math.max(-8, y)}px,0)`); put(dd, 'opacity', k); put($('#pk .ch'), 'transform', `rotate(${180 * k}deg)`); put(dyE, 'opacity', clamp(k * 4, 0, 1)); });
function dayOpen(o, v) { dOpen = o; dyE.inert = !o; $('#pk').setAttribute('aria-expanded', o); dd.style.pointerEvents = o ? 'auto' : 'none'; if (!o) setTimeout(() => { if (!dOpen) dyE.scrollTop = 0; }, 250); dS.go(o ? 0 : ds.M, v); }
function dayFit() { ds.style.top = DT + 'px'; ds.M = dMax(); dS.set(dOpen ? 0 : ds.M); }
{ let d = null; const k = $('#pk'); k.addEventListener('pointerdown', e => { d = { y: e.clientY, s: dS.x, p: e.clientY, t: e.timeStamp, v: 0, m: 0 }; try { k.setPointerCapture(e.pointerId); } catch (x) {} });
  k.addEventListener('pointermove', e => { if (!d) return; if (!d.m && Math.abs(e.clientY - d.y) < 6) return; d.m = 1; d.v = d.v * .5 + (e.clientY - d.p) / Math.max(1, e.timeStamp - d.t) * 500; d.p = e.clientY; d.t = e.timeStamp; dS.hold(clamp(d.s + e.clientY - d.y, -6, ds.M + 10)); });
  const u = e => { if (!d) return; const q = d; d = null; if (!q.m) { if (e.type === 'pointerup') { hap(1); dayOpen(!dOpen); } return; } const y = dS.x; hap(1); dayOpen(Math.abs(q.v) > 300 ? q.v < 0 : y < ds.M / 2, q.v); }; k.addEventListener('pointerup', u); k.addEventListener('pointercancel', u);
  k.addEventListener('click', e => { if (!e.detail) dayOpen(!dOpen); }); k.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dayOpen(!dOpen); } }); dd.onclick = () => dayOpen(false); }
for (const q of ['#dy', '#he']) $(q).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.matches('.rd')) tapFx(b); if (b.dataset.a === 'add') editor(); else if (b.dataset.a === 'now') { hap(1); select(today, 1); } else if (b.dataset.a === 'view') viewSheet(); else if (b.dataset.a === 'find') findSheet(); else if (b.dataset.a === 'share') shareSheet(sel); else evTap(b); });
$('#ym').onclick = () => { hap(0); let w; sheet(`<h2>Chuyển tới tháng</h2><div id="w1"></div><button class="bt go w" style="width:100%;margin-top:22px" id="ok">Mở tháng này</button><button class="bt w" style="width:100%;margin-top:12px" id="oy">${I.year}Xem cả năm</button>`, () => {
  w = wheel($('#w1'), [{}, {}], () => {}); w[0].fill(range(1, 12, m => 'Tháng ' + m), cur % 12 + 1); w[1].fill(range(Y0, Y1), Math.floor(cur / 12)); $('#ok').onclick = () => { closeSheet(); goMonth(w[1].v * 12 + w[0].v - 1); }; $('#oy').onclick = () => yearSheet(w[1].v); }); };

/* ---------- Sự kiện ---------- */
const byId = id => events.find(x => x.id === id), evTap = b => { if (b.dataset.m) actions(byId(b.dataset.m)); else if (b.dataset.e && !held) { const e = byId(b.dataset.e); if (e) isGio(e) || guests(e).length ? evSheet(e) : editor(e); } };
/* Nhấn giữ một sự kiện cũng mở bảng thao tác nhanh */
let held = false, ht = 0;
// Nhấc tay sau khi nhấn giữ không được tính là một lần chạm
document.addEventListener('click', e => { if (held) { held = false; e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('pointerdown', e => { const b = e.target.closest('.em[data-e]'); held = false; clearTimeout(ht); if (!b) return; const x = e.clientX, y = e.clientY, off = ev => { if (ev.type !== 'pointermove' || Math.hypot(ev.clientX - x, ev.clientY - y) > 8) { clearTimeout(ht); for (const t of ['pointermove', 'pointerup', 'pointercancel']) document.removeEventListener(t, off); } }; for (const t of ['pointermove', 'pointerup', 'pointercancel']) document.addEventListener(t, off); ht = setTimeout(() => { held = true; hapT = 0; hap(2); actions(byId(b.dataset.e)); }, 460); });
document.addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea,img')) e.preventDefault(); });
function remove(ev) { const i = events.indexOf(ev); events = events.filter(x => x !== ev); commit(); hapT = 0; hap(2); toast('Đã xóa sự kiện', 'Hoàn tác', () => { events.splice(Math.max(0, i), 0, ev); commit(); }); }
function actions(ev) {
  if (!ev) return; const j = Core.nextOccur(ev, today) || ev.jd;
  sheet(`<h2>${esc(ev.title)}</h2><p class="nt" style="padding:0 0 14px">${sDate(j)}, âm lịch ${lDate(j)}</p><div class="cd2 al">${[['user', 'Người cần mời' + (guests(ev).length ? ` (${guests(ev).length})` : '')], ['pen', 'Sửa'], ['copy', 'Nhân bản'], ['share', 'Chia sẻ'], ['bin', 'Xóa']].map(x => `<button class="rw" data-k="${x[0]}">${I[x[0]]}<span class="g">${x[1]}</span></button>`).join('')}</div>`, () => { $('.al').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k;
    if (k === 'user') return evSheet(ev); if (k === 'pen') return edit(ev); if (k === 'share') return shareSheet(j, ev); closeSheet(); if (k === 'bin') remove(ev); else { const c = JSON.parse(JSON.stringify(ev)); events.push({ ...c, id: uid(), inv: {}, title: ev.title + ' (bản sao)', ...(c.who ? { who: c.who + ' (bản sao)' } : {}) }); commit(); toast('Đã nhân bản sự kiện'); } }; });
}
function eventList() {
  const L = events.map(e => [e, Core.nextOccur(e, today)]).filter(x => x[1]).sort((a, b) => a[1] - b[1] || a[0].min - b[0].min), past = events.filter(e => !Core.nextOccur(e, today)), H = [];
  for (let j = today; H.length < 8 && j < today + 400; j++) for (const h of Core.holidays(j)) if (H.length < 8) H.push([h, j]);
  $('#el').innerHTML = `<div class="act" style="margin:4px 0 20px"><button class="bt go w" id="ea">${I.plus}Thêm sự kiện</button><button class="bt ib" id="ef" aria-label="Tìm kiếm">${I.find}</button></div><button class="bt" id="eg" style="width:100%;margin:-6px 0 20px">${icn('nen')}Thêm ngày giỗ</button>` + (L.length ? '<div class="cd2">' + L.map(x => evRow(x[0], x[1], 1)).join('') + '</div>' : '<p class="none">Chưa có sự kiện nào. Thêm sinh nhật, lịch hẹn hay việc hằng tháng, theo dương hoặc âm lịch đều được. Ngày giỗ có mục riêng, kèm danh sách người mời.</p>') +
   (past.length ? '<p class="h3">Đã qua</p>' + '<div class="cd2">' + past.map(e => evRow(e, e.jd, 1)).join('') + '</div>' : '') +
   '<p class="h3">Ngày lễ sắp tới</p><div class="cd2">' + H.map(([h, j]) => { const s = Core.solar(j), l = Core.lunar(j); return `<button class="ev" data-j="${j}"><span class="dt"><b>${s.d}</b><span>thg ${s.m}</span></span>${hic(h.name)}<span class="g"><b>${h.name}</b><span>âm ${l.d}/${l.m}${h.off ? ', nghỉ lễ' : ''}</span></span><span class="cd">${left(j - today)}</span></button>`; }).join('') + '</div>';
}
$('#el').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'ea') editor(); else if (b.id === 'eg') gioEditor(); else if (b.id === 'ef') findSheet(); else if (b.dataset.j) { nav.set(0); show(0); select(+b.dataset.j); } else evTap(b); });
const chips = (id, L, v) => `<div class="ch" id="${id}">${L.map(x => `<button data-v="${x[0]}" class="${x[0] == v ? 'on' : ''}">${x[1]}</button>`).join('')}</div>`;
function editor(ev) {
  hap(0); const e = ev ? { ...ev, leads: [...ev.leads] } : { id: Date.now().toString(36), title: '', note: '', cal: mode ? 'l' : 's', rep: 'n', jd: tab ? today : sel, min: -1, leads: [0] };
  sheet(`<h2>${ev ? 'Sửa sự kiện' : 'Sự kiện mới'}</h2><input class="in" id="et" maxlength="80" aria-label="Tên sự kiện" placeholder="Tên sự kiện" value="${esc(e.title)}" autocomplete="off">
  <div class="mid"><div id="ec"></div></div><div id="ew"></div><p class="nt" style="text-align:center" id="eo"></p>
  <div class="rw"><span class="g">Cả ngày</span><div id="ed"></div></div><div id="eh"></div>
  <p class="lb">Lặp lại</p>${chips('er', Object.entries(REP), e.rep)}<p class="lb">Nhắc trước, chọn được nhiều mức</p><div class="ch" id="en">${LEAD.map(x => `<button data-v="${x[0]}" aria-pressed="${e.leads.includes(x[0])}" class="${e.leads.includes(x[0]) ? 'on' : ''}">${x[1]}</button>`).join('')}</div><p class="nt" id="ei"></p>
  <p class="lb">Ghi chú</p><textarea class="in" id="ex" aria-label="Ghi chú" rows="2" maxlength="300">${esc(e.note)}</textarea>
  <div class="act" style="margin-bottom:0">${ev ? '<button class="bt" id="ek">Xóa</button>' : ''}<button class="bt go w" id="es">Lưu sự kiện</button></div>`, () => {
    const info = () => $('#eo').textContent = e.cal === 'l' ? sDate(e.jd) : `${Core.THU[Core.dow(e.jd)]}, âm lịch ${lDate(e.jd)}`;
    const dw = dateWheel($('#ew'), e.jd, e.cal === 'l', j => { e.jd = j; info(); }); info();
    lens($('#ec'), { ...DUAL, at: e.cal === 'l' ? 1 : 0, label: 'Ngày âm lịch', on: i => { e.cal = i ? 'l' : 's'; dw.mode(!!i); info(); } });
    let tw; const time = () => { const h = $('#eh'); h.innerHTML = ''; if (e.min < 0) return; const d = el('div'); h.append(d); tw = wheel(d, [{}, {}], () => e.min = tw[0].v * 60 + tw[1].v); tw[0].fill(range(0, 23, p2), Math.floor(e.min / 60)); tw[1].fill(range(0, 59, p2), e.min % 60); };
    let li = () => {}; toggle($('#ed'), e.min < 0, v => { e.min = v ? -1 : 540; time(); li(); }, 'Cả ngày'); time();
    const ch = (id, f) => $(id).onclick = c => { const b = c.target.closest('button'); if (!b) return; hap(0); $(id).querySelector('.on')?.classList.remove('on'); b.classList.add('on'); f(b.dataset.v); };
    ch('#er', v => e.rep = v);
    li = () => $('#ei').textContent = e.leads.length ? (e.min < 0 ? 'Sự kiện cả ngày được tính từ 8 giờ sáng.' : '') : 'Chưa chọn mức nào, sự kiện này sẽ không nhắc.'; li();
    $('#en').onclick = c => { const b = c.target.closest('button'); if (!b) return; const v = +b.dataset.v, on = !e.leads.includes(v); e.leads = on ? [...e.leads, v].sort((a, b) => a - b) : e.leads.filter(x => x !== v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); li(); };
    $('#es').onclick = () => { e.title = $('#et').value.trim(); e.note = $('#ex').value.trim(); if (!e.title) { $('#et').focus(); return toast('Hãy nhập tên sự kiện'); }
      events = events.filter(x => x.id !== e.id).concat(e); commit(); closeSheet(); hap(1); toast('Đã lưu sự kiện'); if (N && e.leads.length && !N.canNotify()) N.askNotify(); };
    if (ev) $('#ek').onclick = () => { closeSheet(); remove(ev); };
  });
}
/* ---------- Ngày giỗ và khách mời ----------
   Ngày giỗ là sự kiện kind 'g': e.jd là ngày mất, e.cal là lịch dùng để cúng, e.ent là lịch lúc nhập, e.dm = [ngày, tháng] khi không nhớ năm.
   Kết quả liên hệ lưu theo từng lần tổ chức: e.inv[ngày][mã khách] = { s, t }, nên năm sau tự về "Chưa gọi". */
const ST = ['Chưa gọi', 'Đã gọi', 'Chưa liên lạc được', 'Sẽ đến', 'Không đến được', 'Khác'], done = s => s === 1 || s === 3 || s === 4, con = v => done(v.s) || !!v.m, stText = v => esc(v.s === 5 && v.t ? v.t : !v.s && v.m ? 'Đã nhắn tin' : ST[v.s]);
const evAt = e => Core.nextOccur(e, today) || e.jd, isGio = e => e.kind === 'g', guests = e => e.guests || [], low = t => t.charAt(0).toLowerCase() + t.slice(1), uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const nth = (e, j) => { if (!isGio(e) || e.dm || e.rep !== 'y') return ''; const n = e.cal === 'l' ? Core.lunar(j).y - Core.lunar(e.jd).y : Core.solar(j).y - Core.solar(e.jd).y; return n < 1 ? '' : n === 1 ? 'Giỗ đầu' : n === 2 ? 'Giỗ hết, lần thứ 2' : 'Giỗ lần thứ ' + n; };
const inv = (e, g) => (e.inv || {})[evAt(e)]?.[g.id] || { s: 0 };
const setInv = (e, g, v) => { const j = evAt(e), a = e.inv = e.inv || {}; for (const k in a) if (+k < today - 400) delete a[k]; const m = (a[j] = a[j] || {})[g.id]?.m; a[j][g.id] = m ? { m, ...v } : v; save(); eventList(); };
const sumG = e => { const L = guests(e), c = [0, 0, 0, 0, 0, 0]; let n = 0, k = 0, w = 0; for (const g of L) { const v = inv(e, g), s = v.s; if (!con(v)) w++; c[s]++; n += g.n || 1; if (s === 3) k += g.n || 1; } return { c, n, k, left: w }; };
const noPhone = p => String(p || '').replace(/[^\d+]/g, '').replace(/^(\+|00)84/, '0'), fmtPhone = p => { const d = noPhone(p); return /^0\d{9}$/.test(d) ? d.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3') : d; };
const go = u => { const a = el('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); };
let calling = null, shown = null;
const callGuest = (e, g) => { calling = { e: e.id, g: g.id, on: !N }; if (N) N.call(noPhone(g.phone)); else go('tel:' + noPhone(g.phone)); };
window.vigoCalled = ok => { if (calling) { if (ok) calling.on = true; else calling = null; } };
const afterCall = () => { if (!calling || !calling.on) return; const c = calling, e = byId(c.e), g = e && guests(e).find(x => x.id === c.g); calling = null; if (g) guestSheet(e, g, 1); };
const tpl = e => e.msg || `Gia đình tôi kính mời {tên} đến dự ${isGio(e) ? low(e.title) : e.title} vào {ngày}${e.place ? ', tại ' + e.place : ''}. Rất mong {tên} sắp xếp thời gian đến dự.`;
const invite = (e, g, t) => { const j = evAt(e), l = Core.lunar(j); return (t || tpl(e)).replace(/\{tên\}/g, g ? g.name : 'mọi người').replace(/\{ngày\}/g, `${e.min < 0 ? '' : hm(e.min) + ' '}${low(sDate(j))} (${l.d} tháng ${lm(l)} âm lịch)`); };

/* Danh sách khách của một sự kiện */
function guestRows(e) {
  const S = sumG(e), L = guests(e);
  $('#gsum').textContent = L.length ? `${L.length} người trong danh sách, dự kiến ${S.n} khách. ` + (S.left ? `Còn ${S.left} người chưa liên hệ được.` : 'Đã liên hệ hết.') + (S.k ? ` ${S.k} khách sẽ đến.` : '') : 'Chưa có ai. Thêm người cần mời để gọi ngay từ đây.';
  $('#gu').innerHTML = L.map(g => { const v = inv(e, g), t = done(v.s); return `<div class="ev"><button class="ck${t ? ' on' : ''}" data-k="${esc(g.id)}" role="checkbox" aria-checked="${t}" aria-label="Đã gọi ${esc(g.name)}">${I.tick}</button><button class="em" data-g="${esc(g.id)}"><span class="g"><b>${esc(g.name)}</b><span>${[fmtPhone(g.phone) || 'Chưa có số', g.n > 1 ? g.n + ' người' : ''].filter(Boolean).join(', ')}</span></span><span class="gs" data-s="${v.s}">${stText(v)}</span></button>${g.phone ? `<button class="cb" data-c="${esc(g.id)}" aria-label="Gọi ${esc(g.name)}">${I.phone}</button>` : ''}</div>`; }).join('');
  $('#gu').style.display = L.length ? '' : 'none'; const nx = [0, 2, 5].map(s => L.find(g => inv(e, g).s === s && g.phone)).find(Boolean); $('#gn').style.display = nx ? '' : 'none'; $('#gb').style.display = L.some(g => g.phone) ? '' : 'none'; $('#gn').onclick = () => callGuest(e, nx);
}
function evSheet(e) {
  if (!e) return; const j = evAt(e), other = events.filter(x => x !== e && guests(x).some(g => !guests(e).some(h => same(g, h))));
  sheet(`<h2>${esc(e.title)}</h2><p class="nt" style="padding-top:0">${sDate(j)}, âm lịch ${lDate(j)}<br>${[nth(e, j), nth(e, j) ? low(left(j - today)) : left(j - today), e.min < 0 ? '' : hm(e.min), esc(e.place || '')].filter(Boolean).join(', ')}</p>
  <div class="act" style="margin:4px 0 0"><button class="bt w" id="v1">${I.pen}Sửa</button><button class="bt w" id="v2">${I.share}Chia sẻ</button></div>
  <p class="h3" style="padding-bottom:4px">Người cần mời</p><p class="nt" id="gsum" style="padding-top:0"></p>
  <div class="cd2" id="gu"></div><button class="bt go" id="gn" style="width:100%;margin:18px 0 0">${I.phone}Gọi người tiếp theo</button><button class="bt" id="gb" style="width:100%;margin:14px 0 0">${I.chat}Nhắn tin hàng loạt</button>
  <div class="act" style="margin:14px 0 0"><button class="bt w" id="ga">${I.plus}Thêm người</button>${N ? `<button class="bt w" id="gp">${I.user}Danh bạ</button>` : ''}</div>
  ${other.length ? `<p class="lb">Lấy danh sách từ sự kiện khác</p><div class="ch" id="go">${other.map(x => `<button data-v="${esc(x.id)}">${esc(x.title)}</button>`).join('')}</div>` : ''}
  <p class="lb">Lời mời khi nhắn riêng từng người</p><textarea class="in" id="gm" rows="4" maxlength="500" aria-label="Lời mời khi nhắn tin">${esc(tpl(e))}</textarea><p class="nt">{tên} và {ngày} được điền tự động cho từng người.</p>`, () => {
    shown = e.id; guestRows(e);
    $('#v1').onclick = () => edit(e); $('#v2').onclick = () => shareSheet(j, e); $('#ga').onclick = () => guestSheet(e); if (N) $('#gp').onclick = () => N.pickContact(); $('#gb').onclick = () => bulkSheet(e);
    if (other.length) $('#go').onclick = c => { const x = byId(c.target.closest('button')?.dataset.v); if (!x) return; const A = guests(x).filter(g => !guests(e).some(h => same(g, h))); e.guests = guests(e).concat(A.map(g => ({ ...g, id: uid() }))); save(); eventList(); guestRows(e); toast(`Đã thêm ${A.length} người`); c.target.closest('button').remove(); };
    $('#gm').onchange = () => { const t = $('#gm').value.trim(); delete e.msg; if (t && t !== tpl(e)) e.msg = t; save(); if (!t) $('#gm').value = tpl(e); };
    $('#gu').onclick = c => { const b = c.target.closest('button'); if (!b) return; const g = guests(e).find(x => x.id === (b.dataset.k || b.dataset.g || b.dataset.c)); if (!g) return; if (b.dataset.c) return callGuest(e, g); if (b.dataset.g) return guestSheet(e, g); setInv(e, g, { s: done(inv(e, g).s) ? 0 : 1 }); guestRows(e); };
  });
}
const same = (a, b) => noPhone(a.phone) ? noPhone(a.phone) === noPhone(b.phone) : plain(a.name) === plain(b.name);
/* Một người: gọi, nhắn, ghi kết quả. ask = 1 khi vừa gọi xong. */
function guestSheet(e, g, ask) {
  const nw = !g, q = g || { name: '', phone: '', n: 1 }; let n = q.n || 1, v = nw ? { s: 0 } : { ...inv(e, g) };
  sheet(`<h2>${nw ? 'Thêm người cần mời' : ask ? `Cuộc gọi với ${esc(q.name)} thế nào?` : esc(q.name)}</h2>
  ${nw ? '' : `${q.phone && !ask ? `<div class="act" style="margin:0 0 6px"><button class="bt go w" id="u1">${I.phone}Gọi</button><button class="bt w" id="u2">Nhắn tin</button><button class="bt w" id="u3">Zalo</button></div>` : ''}
  <p class="lb"${ask ? ' style="padding-top:0"' : ''}>Kết quả liên hệ</p><div class="ch" id="gk">${ST.map((t, i) => `<button data-v="${i}" class="${i === v.s ? 'on' : ''}" aria-pressed="${i === v.s}">${t}</button>`).join('')}</div>
  <input class="in" id="gt" style="margin-top:12px" maxlength="60" aria-label="Ghi rõ kết quả khác" placeholder="Ghi rõ, ví dụ: gọi lại buổi tối" value="${esc(v.t || '')}">`}
  ${ask ? '' : `<p class="lb"${nw ? ' style="padding-top:0"' : ''}>Tên</p><input class="in" id="u4" maxlength="60" aria-label="Tên người cần mời" placeholder="Ví dụ: cô Lan" value="${esc(q.name)}" autocomplete="off">
  <p class="lb">Số điện thoại</p><input class="in" id="u5" type="tel" inputmode="tel" maxlength="20" aria-label="Số điện thoại" placeholder="09xx xxx xxx" value="${esc(fmtPhone(q.phone))}" autocomplete="off">
  <div class="rw" style="border:0;margin-top:12px"><span class="g">Số người đi cùng nhà</span><span class="stp"><button id="u6" aria-label="Bớt một người">−</button><b id="u7" aria-live="polite">${n}</b><button id="u8" aria-label="Thêm một người">+</button></span></div>`}
  <div class="act" style="margin-bottom:0">${nw || ask ? '' : '<button class="bt" id="u9">Xóa</button>'}<button class="bt go w" id="u0">${ask ? 'Lưu kết quả' : nw ? 'Thêm vào danh sách' : 'Lưu'}</button></div>`, () => {
    shBack = () => evSheet(e); const note = () => { const t = $('#gt'); if (t) t.style.display = v.s === 5 ? '' : 'none'; }; note();
    if ($('#u1')) { $('#u1').onclick = () => callGuest(e, g); $('#u2').onclick = () => N ? N.sms(noPhone(g.phone), invite(e, g)) : go(`sms:${noPhone(g.phone)}?body=${encodeURIComponent(invite(e, g))}`);
      $('#u3').onclick = () => { const p = noPhone(g.phone).replace(/^\+/, ''); if (N) N.zalo(p, invite(e, g)); else { navigator.clipboard?.writeText(invite(e, g)).catch(() => {}); go('https://zalo.me/' + p); } toast('Đã chép lời mời, vào Zalo nhấn giữ để dán'); }; }
    if (!nw) $('#gk').onclick = c => { const b = c.target.closest('button'); if (!b) return; for (const x of $('#gk').children) { const o = x === b; x.classList.toggle('on', o); x.setAttribute('aria-pressed', o); } v = { s: +b.dataset.v }; note(); if (v.s === 5) $('#gt').focus(); };
    if (!ask) { const st = d => { n = clamp(n + d, 1, 50); $('#u7').textContent = n; }; $('#u6').onclick = () => st(-1); $('#u8').onclick = () => st(1); }
    if ($('#u9')) $('#u9').onclick = () => { e.guests = guests(e).filter(x => x !== g); save(); eventList(); evSheet(e); toast('Đã xóa khỏi danh sách', 'Hoàn tác', () => { e.guests.push(g); save(); eventList(); if (shown === e.id && $('#gu')) guestRows(e); }); };
    $('#u0').onclick = () => {
      if (!ask) { const name = $('#u4').value.trim(), phone = noPhone($('#u5').value); if (!name) { $('#u4').focus(); return toast('Hãy nhập tên'); } if (phone && phone.length < 8) { $('#u5').focus(); return toast('Số điện thoại chưa đúng'); }
        if (nw && guests(e).some(x => same(x, { name, phone }))) return toast('Người này đã có trong danh sách');
        if (nw) (e.guests = guests(e)).push({ id: uid(), name, phone, n }); else Object.assign(g, { name, phone, n }); }
      if (!nw) { if (v.s === 5) v.t = $('#gt').value.trim(); setInv(e, g, v); } save(); eventList(); hap(1); evSheet(e); };
  });
}
window.vigoContact = (name, phone) => { const e = byId(shown); if (!e) return; const g = { id: uid(), name: name || phone, phone: noPhone(phone), n: 1 }; if (guests(e).some(x => same(x, g))) return toast('Người này đã có trong danh sách'); (e.guests = guests(e)).push(g); save(); eventList(); if ($('#gu')) guestRows(e); toast('Đã thêm ' + esc(g.name)); };

/* ---------- Nhắn tin hàng loạt ----------
   Máy gửi từng tin SMS riêng cho mỗi người bằng SIM, kết quả từng số trả về qua vigoSent. */
const bare = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D'), smsN = t => { const a = /^[\x20-\x7e\n]*$/.test(t), n = t.length; return n <= (a ? 160 : 70) ? 1 : Math.ceil(n / (a ? 153 : 67)); };
let sending = null;
function bulkSheet(e) {
  const L = guests(e).filter(g => g.phone); let pick = new Set(L.filter(g => !con(inv(e, g))).map(g => g.id)); if (!pick.size) pick = new Set(L.map(g => g.id));
  sheet(`<h2>Nhắn tin hàng loạt</h2><div class="bh"><span id="bc"></span><button id="ba"></button></div><div class="cd2" id="bl"></div>
  <p class="lb">Nội dung</p><textarea class="in" id="bm" rows="6" maxlength="600" aria-label="Nội dung tin nhắn" placeholder="Soạn tin nhắn của bạn">${esc(e.sms != null ? e.sms : tpl(e))}</textarea>
  <div class="ch" id="bt" style="margin-top:10px"><button data-v="{tên}">Chèn tên người nhận</button><button data-v="{ngày}">Chèn ngày giờ</button><button data-v="">Xóa hết để soạn mới</button></div>
  <div class="rw" style="border:0;margin-top:10px"><span class="g">Gửi không dấu cho đỡ tốn tin</span><div id="bd"></div></div>
  <p class="lb" id="bq">Xem trước</p><div class="cd2 bv" id="bp"></div><p class="nt" id="bn"></p>
  <div id="bz"></div><button class="bt go" id="bs" style="width:100%;margin-top:6px"></button>
  ${N ? '<button class="bt" id="bo" style="width:100%;margin-top:14px">Gửi lần lượt qua Tin nhắn</button><p class="nt">Cách này không cần cấp quyền: mỗi người được soạn sẵn một tin, bạn chỉ bấm gửi.</p>' : ''}`, () => {
    helping = null; let S = { sims: [], def: -1 }; try { S = JSON.parse(N.sims()); } catch (e) {}
    if (S.sims.length > 1) { if (!S.sims.some(x => x[1] === cfg.sim)) cfg.sim = S.sims.some(x => x[1] === S.def) ? S.def : S.sims[0][1]; $('#bz').innerHTML = `<p class="lb">Gửi bằng</p>${chips('bk', S.sims.map(x => [x[1], 'SIM ' + x[0]]), cfg.sim)}`; $('#bk').onclick = c => { const b = c.target.closest('button'); if (!b) return; $('#bk .on')?.classList.remove('on'); b.classList.add('on'); cfg.sim = +b.dataset.v; save(); }; }
    shBack = () => evSheet(e); const txt = g => { const t = invite(e, g, $('#bm').value.trim()).normalize('NFC'); return e.flat ? bare(t) : t; };
    const rows = () => { if (sending && sending.end === 1) { sending.end = 2; pick = new Set(Object.keys(sending.r).filter(k => sending.r[k] === 'err')); } // gửi xong chỉ giữ lại số bị lỗi, tránh gửi trùng
      $('#bl').innerHTML = L.map(g => { const s = sending && sending.r[g.id], v = inv(e, g); return `<button class="ev" data-g="${esc(g.id)}" role="checkbox" aria-checked="${pick.has(g.id)}"><span class="ck${pick.has(g.id) ? ' on' : ''}">${I.tick}</span><span class="g"><b>${esc(g.name)}</b><span>${fmtPhone(g.phone)}</span></span><span class="gs" data-s="${s === 'err' ? 2 : s ? 1 : v.s}">${s ? { wait: 'Đang gửi', ok: 'Đã gửi', err: 'Không gửi được' }[s] : stText(v)}</span></button>`; }).join(''); upd(); };
    const upd = () => { const A = L.filter(g => pick.has(g.id)), f = A[0] || L[0], t = $('#bm').value.trim(), n = A.reduce((s, g) => s + smsN(txt(g)), 0), busy = sending && !sending.end;
      $('#bc').textContent = `Đã chọn ${A.length} trong ${L.length} người`; $('#ba').textContent = A.length === L.length ? 'Bỏ chọn hết' : 'Chọn tất cả'; $('#bq').textContent = 'Xem trước, gửi cho ' + f.name; $('#bp').textContent = t ? txt(f) : 'Chưa có nội dung.';
      $('#bn').textContent = A.length && t ? `Khoảng ${n} tin SMS, tính theo cước SIM của bạn.` + (e.flat ? '' : ' Tin có dấu dài hơn 70 ký tự được tính thành nhiều tin.') : ''; const b = $('#bs'); b.disabled = busy || !A.length || !t; b.style.opacity = b.disabled ? .5 : 1; b.textContent = busy ? `Đang gửi ${Object.values(sending.r).filter(x => x !== 'wait').length}/${Object.keys(sending.r).length}` : A.length ? `${sending && sending.end ? 'Gửi lại' : 'Gửi'} cho ${A.length} người` : 'Hãy chọn người nhận'; };
    sendDraw = rows; if (sending && (sending.end || sending.e !== e.id)) sending = null; rows();
    $('#bl').onclick = c => { const b = c.target.closest('[data-g]'); if (!b || sending && !sending.end) return; sending = null; const k = b.dataset.g; pick.has(k) ? pick.delete(k) : pick.add(k); rows(); };
    $('#ba').onclick = () => { if (sending && !sending.end) return; sending = null; pick = pick.size === L.length ? new Set() : new Set(L.map(g => g.id)); rows(); };
    const keep = () => { e.sms = $('#bm').value; save(); }; $('#bm').oninput = upd; $('#bm').onchange = keep;
    $('#bt').onclick = c => { const b = c.target.closest('button'); if (!b) return; const m = $('#bm'), v = b.dataset.v; if (!v) m.value = ''; else m.setRangeText(v, m.selectionStart, m.selectionEnd, 'end'); m.focus(); keep(); upd(); };
    toggle($('#bd'), !!e.flat, x => { e.flat = !!x; save(); upd(); }, 'Gửi không dấu');
    $('#bs').onclick = () => { const A = L.filter(g => pick.has(g.id)); if (!A.length || sending && !sending.end) return; keep();
      if (!N) return go(`sms:${A.map(g => noPhone(g.phone)).join(',')}?body=${encodeURIComponent(e.flat ? bare(invite(e, null, e.sms)) : invite(e, null, e.sms))}`);
      sending = { e: e.id, r: Object.fromEntries(A.map(g => [g.id, 'wait'])) }; rows(); N.sendSms(JSON.stringify(A.map(g => ({ id: g.id, phone: noPhone(g.phone), text: txt(g) }))), S.sims.length > 1 ? cfg.sim : -1); };
    if (N) $('#bo').onclick = () => { const A = L.filter(g => pick.has(g.id)); if (!A.length) return toast('Hãy chọn người nhận'); if (!$('#bm').value.trim()) return toast('Hãy soạn nội dung'); keep(); oneByOne(e, A, txt); };
  });
}
let sendDraw = null;
/* Android khóa quyền SMS với ứng dụng cài từ file APK; chỉ chủ máy mở được trong Thông tin ứng dụng */
let helping = null;
function smsHelp(e) {
  sheet(`<h2>Mở quyền gửi tin nhắn</h2><p class="nt" style="padding-top:0">Android chặn quyền SMS với ứng dụng cài từ file APK để bảo vệ bạn. Chỉ bạn mở được, và chỉ cần làm một lần.</p>
  <ol class="ol"><li>Bấm "Mở Thông tin ứng dụng" ở dưới.</li><li>Bấm dấu ba chấm ở góc trên bên phải, chọn "Cho phép chế độ cài đặt bị hạn chế", rồi xác nhận bằng vân tay hoặc mã khóa máy. Một số máy Xiaomi để mục này ở cuối trang.</li><li>Vào Quyền, chọn SMS, chọn Cho phép.</li><li>Quay lại đây, ứng dụng tự nhận ra.</li></ol>
  <button class="bt go" id="h1" style="width:100%;margin-top:14px">Mở Thông tin ứng dụng</button><button class="bt" id="h2" style="width:100%;margin-top:14px">Hỏi lại quyền SMS</button>
  <p class="nt">Không thấy mục ở bước 2? Bấm "Hỏi lại quyền SMS" một lần cho máy hiện thông báo chặn, rồi mở lại Thông tin ứng dụng. Nếu không muốn cấp quyền, quay lại và chọn "Gửi lần lượt qua Tin nhắn".</p>`, () => { helping = e.id; cfg.help = [e.id, Date.now()]; save(); shBack = () => bulkSheet(e); $('#h1').onclick = () => N.openSettings(); $('#h2').onclick = () => N.askSms(); });
}
const smsWake = () => { if (!helping || !$('#h1') || !sheetOn) return; const e = byId(helping); if (!e || N.canSms() !== true) return; backToBulk(e); };
const backToBulk = e => { helping = null; delete cfg.help; save(); bulkSheet(e); toast('Đã có quyền, bấm Gửi để gửi hàng loạt'); };
window.vigoSms = ok => { if (ok) smsWake(); else toast('Máy vẫn đang chặn, hãy làm theo các bước trên'); };
/* Không cần quyền: mở ứng dụng Tin nhắn với từng người, tin đã soạn sẵn */
function oneByOne(e, A, txt) {
  const T = A.map(txt); let i = 0;
  const step = () => { if (i >= A.length) { bulkSheet(e); return toast('Đã đi hết danh sách'); } const g = A[i];
    sheet(`<h2>Người ${i + 1} trong ${A.length}: ${esc(g.name)}</h2><p class="nt" style="padding-top:0">${fmtPhone(g.phone)}</p><div class="cd2 bv">${esc(T[i])}</div>
    <button class="bt go" id="k1" style="width:100%;margin-top:18px">${I.chat}Mở Tin nhắn</button><div class="act" style="margin:14px 0 0"><button class="bt w" id="k3">Bỏ qua</button><button class="bt w" id="k2">Đã gửi, tiếp</button></div>`, () => { shBack = () => bulkSheet(e);
      $('#k1').onclick = () => N.sms(noPhone(g.phone), T[i]); $('#k3').onclick = () => { i++; step(); }; $('#k2').onclick = () => { setInv(e, g, { ...inv(e, g), m: 1 }); i++; step(); }; }); };
  step();
}
/* id rỗng: chưa có quyền gửi */
window.vigoSent = (id, ok) => { if (!sending) return; if (!id) { const e = byId(sending.e); sending = null; if (e) smsHelp(e); return; }
  sending.r[id] = ok ? 'ok' : 'err'; const e = byId(sending.e), g = e && guests(e).find(x => x.id === id); if (ok && g) setInv(e, g, { ...inv(e, g), m: 1 });
  const R = Object.values(sending.r); if (!R.includes('wait')) { sending.end = 1; const k = R.filter(x => x === 'ok').length; hapT = 0; hap(2); toast(k === R.length ? `Đã gửi xong ${k} người` : `Đã gửi ${k}, không gửi được ${R.length - k}`); } if ($('#bl')) sendDraw(); };

/* Không nhớ năm: lấy lần gần nhất đã qua có đủ ngày đó làm mốc */
const lastDay = (d, m, lu) => { for (let y = Core.solar(today).y, n = 0; n < 40; n++, y--) { const j = lu ? Core.fromLunar(d, m, y, 0) : d <= Core.mdays(m, y) ? Core.jdn(d, m, y) : 0; if (j && j < today) return j; } return 0; };
function gioEditor(ev) {
  const e = ev ? JSON.parse(JSON.stringify(ev)) : { id: uid(), kind: 'g', who: '', title: '', note: '', place: '', ent: 'l', cal: 'l', rep: 'y', jd: today - 1, min: -1, leads: [0, 1440, 10080], guests: [], inv: {} };
  let ny = !!e.dm; const l0 = Core.lunar(e.jd), s0 = Core.solar(e.jd); let dm = e.dm || (e.ent === 'l' ? [l0.d, l0.m] : [s0.d, s0.m]);
  sheet(`<h2>${ev ? 'Sửa ngày giỗ' : 'Ngày giỗ mới'}</h2><input class="in" id="et" maxlength="60" aria-label="Người đã mất" placeholder="Giỗ ai, ví dụ: ông A" value="${esc(e.who)}" autocomplete="off">
  <p class="lb">Ngày mất, nhập theo lịch</p><div class="mid" style="padding:18px 0 24px"><div id="ec"></div></div><div id="ew"></div><p class="nt" style="text-align:center" id="eo"></p>
  <div class="rw"><span class="g">Không nhớ năm mất</span><div id="ey"></div></div>
  <div id="ez"><p class="lb">Cúng giỗ hằng năm theo</p>${chips('eq', [['l', 'Lịch âm'], ['s', 'Lịch dương']], e.cal)}</div>
  <p class="lb">Lặp lại</p>${chips('er', [['y', 'Hằng năm'], ['m', 'Hằng tháng']], e.rep)}
  <div class="cd2" style="margin:20px 0 4px;padding:14px 18px"><b style="font-weight:600">Các lần tới</b><div id="ev3"></div></div>
  <p class="lb">Nhắc trước, chọn được nhiều mức</p><div class="ch" id="en">${LEAD.filter(x => !x[0] || x[0] >= 60).concat([[20160, '2 tuần']]).map(x => `<button data-v="${x[0]}" aria-pressed="${e.leads.includes(x[0])}" class="${e.leads.includes(x[0]) ? 'on' : ''}">${x[1]}</button>`).join('')}</div><p class="nt" id="ei"></p>
  <div class="rw"><span class="g">Đặt giờ mời khách</span><div id="ed"></div></div><div id="eh"></div>
  <p class="lb">Nơi làm giỗ</p><input class="in" id="ep" maxlength="100" aria-label="Nơi làm giỗ" placeholder="Ví dụ: nhà bác Hai" value="${esc(e.place || '')}" autocomplete="off">
  <p class="lb">Ghi chú, việc cần chuẩn bị</p><textarea class="in" id="ex" aria-label="Ghi chú" rows="2" maxlength="300">${esc(e.note)}</textarea>
  <div class="act" style="margin-bottom:0">${ev ? '<button class="bt" id="ek">Xóa</button>' : ''}<button class="bt go w" id="es">${ev ? 'Lưu ngày giỗ' : 'Lưu và thêm người mời'}</button></div>`, () => {
    if (ev) shBack = () => evSheet(ev);
    let j0 = e.jd, dw, w2; const lu = () => e.ent === 'l';
    const base = () => { if (ny) { e.dm = dm; e.cal = e.ent; e.jd = lastDay(dm[0], dm[1], lu()); } else { delete e.dm; e.jd = j0; } };
    const info = () => { base(); $('#ez').style.display = ny ? 'none' : ''; $('#eo').textContent = ny ? (lu() ? 'Tháng thiếu không có ngày 30 thì cúng ngày 29.' : '') : lu() ? sDate(j0) : `${Core.THU[Core.dow(j0)]}, âm lịch ${lDate(j0)}`;
      let h = '', j = today; for (let i = 0; i < 3; i++) { j = Core.nextOccur(e, j); if (!j) break; const l = Core.lunar(j), t = nth(e, j); h += `<p class="occ"><span>${sDate(j)}</span><span>${t || `âm ${l.d}/${l.m}`}</span></p>`; j++; } $('#ev3').innerHTML = h || '<p class="nt">Ngày mất phải trước hôm nay.</p>'; };
    const draw = () => { const h = $('#ew'); h.innerHTML = ''; const d = el('div'); h.append(d); if (!ny) { dw = dateWheel(d, j0, lu(), j => { j0 = j; info(); }); return; }
      const mx = m => lu() ? 30 : Core.mdays(m, 2024); w2 = wheel(d, [{}, { fx: 1.7 }], () => { const m = w2[1].v, x = Math.min(w2[0].v, mx(m)); if (mx(m) !== mx(dm[1])) w2[0].fill(range(1, mx(m)), x); dm = [x, m]; info(); }); dm = [Math.min(dm[0], mx(dm[1])), dm[1]]; w2[0].fill(range(1, mx(dm[1])), dm[0]); w2[1].fill(range(1, 12, m => 'Tháng ' + (lu() ? Core.THANG[m - 1].toLowerCase() : m)), dm[1]); };
    lens($('#ec'), { ...DUAL, at: lu() ? 1 : 0, label: 'Nhập ngày mất theo âm lịch', on: i => { e.ent = i ? 'l' : 's'; ny ? draw() : dw.mode(!!i); info(); } });
    toggle($('#ey'), ny, x => { if (x && !ny) { const a = lu() ? Core.lunar(j0) : Core.solar(j0); dm = [a.d, a.m]; } ny = !!x; draw(); info(); }, 'Không nhớ năm mất');
    const ch = (id, f) => $(id).onclick = c => { const b = c.target.closest('button'); if (!b) return; $(id).querySelector('.on')?.classList.remove('on'); b.classList.add('on'); f(b.dataset.v); info(); };
    ch('#eq', x => e.cal = x); ch('#er', x => e.rep = x); draw(); info();
    let tw; const time = () => { const h = $('#eh'); h.innerHTML = ''; if (e.min < 0) return; const d = el('div'); h.append(d); tw = wheel(d, [{}, {}], () => e.min = tw[0].v * 60 + tw[1].v); tw[0].fill(range(0, 23, p2), Math.floor(e.min / 60)); tw[1].fill(range(0, 59, p2), e.min % 60); };
    const li = () => $('#ei').textContent = !e.leads.length ? 'Chưa chọn mức nào, ngày giỗ này sẽ không nhắc.' : e.min < 0 ? 'Nhắc lúc 8 giờ sáng.' : 'Mức nhắc tính từ giờ mời khách.'; li();
    toggle($('#ed'), e.min >= 0, x => { e.min = x ? 660 : -1; time(); li(); }, 'Đặt giờ mời khách'); time();
    $('#en').onclick = c => { const b = c.target.closest('button'); if (!b) return; const x = +b.dataset.v, on = !e.leads.includes(x); e.leads = on ? [...e.leads, x].sort((a, b) => a - b) : e.leads.filter(y => y !== x); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); li(); };
    $('#es').onclick = () => { e.who = $('#et').value.trim().replace(/^giỗ\s+/i, ''); if (!e.who) { $('#et').focus(); return toast('Hãy nhập tên người đã mất'); } base(); if (!e.jd || e.jd > today) return toast('Ngày mất phải trước hôm nay');
      e.title = 'Giỗ ' + e.who; e.place = $('#ep').value.trim(); e.note = $('#ex').value.trim(); events = events.filter(x => x.id !== e.id).concat(e); commit(); hap(1); evSheet(e); toast('Đã lưu ngày giỗ'); if (N && e.leads.length && !N.canNotify()) N.askNotify(); };
    if (ev) $('#ek').onclick = () => { closeSheet(); remove(ev); };
  });
}
const edit = e => isGio(e) ? gioEditor(e) : editor(e);
window.vigoEvent = id => { const e = byId(id); if (!e) return; if (dOpen) dayOpen(false); if (tab !== 1) { nav.set(1); show(1); } evSheet(e); };
/* ---------- Chia sẻ ngày ---------- */
const svgImg = h => new Promise(f => { const m = new Image(); m.onload = () => f(m); m.onerror = () => f(null); m.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(h); }), loadImg = u => new Promise(f => { const m = new Image(); m.onload = () => f(m); m.src = u; });
const dayText = (j, ev) => { const h = Core.holidays(j), t = Core.term(j), J = Core.judge(j); return [ev ? ev.title + (ev.min < 0 ? '' : ', ' + hm(ev.min)) : '', sDate(j), 'Âm lịch: ' + lDate(j), `Ngày ${Core.canChiDay(j)}, tiết ${t.name}`, ...h.map(x => x.name), 'Giờ hoàng đạo: ' + Core.goodHours(j).map(g => `${g.chi} (${g.from}h-${g.to}h)`).join(', '), Core.LEVEL[J.level] + ' theo lịch dân gian', 'VIGO Lịch'].filter(Boolean).join('\n'); };
async function dayCard(j, ev) {
  await document.fonts.ready; const c = el('canvas'), W = c.width = 1080, H = c.height = 1350, g = c.getContext('2d'), V = getComputedStyle(root), v = k => V.getPropertyValue('--' + k).trim(), s = Core.solar(j), l = Core.lunar(j), h = Core.holidays(j).find(x => IC.names[x.name]), moonM = mode === 1;
  const lin = (y0, y1, ...st) => { const q = g.createLinearGradient(0, y0, 0, y1); st.forEach(([o, k]) => q.addColorStop(o, k)); return q; }, T = (t, x, y, z, w, f, a = 'left', max = 940) => { g.textAlign = a; g.fillStyle = f; do { g.font = `${w} ${z}px Inter, sans-serif`; z -= 2; } while (g.measureText(t).width > max && z > 20); g.fillText(t, x, y); };
  g.fillStyle = lin(0, H, [0, v('b1')], [.56, v('b2')], [1, v('b3')]); g.fillRect(0, 0, W, H);
  const cx = 540, cy = 372, R = 262, gl = g.createRadialGradient(cx, cy, R * .9, cx, cy, R * 1.5); gl.addColorStop(0, moonM ? 'rgba(190,200,255,.7)' : 'rgba(255,214,130,.9)'); gl.addColorStop(1, moonM ? 'rgba(190,200,255,0)' : 'rgba(255,214,130,0)'); g.globalAlpha = .6; g.fillStyle = gl; g.fillRect(0, 0, W, 900); g.globalAlpha = 1;
  g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); if (moonM) { g.drawImage(await loadImg(window.MOON), cx - R, cy - R, R * 2, R * 2); const k = el('canvas'); moonLight(k, phase(l)); g.drawImage(k, cx - R, cy - R, R * 2, R * 2); } else { const q = g.createRadialGradient(cx - 70, cy - 110, 10, cx, cy, R * 1.5); q.addColorStop(0, '#fff9e2'); q.addColorStop(.45, '#ffdf94'); q.addColorStop(1, '#f7a048'); g.fillStyle = q; g.fillRect(0, 0, W, 900); } g.restore();
  const X = 60, Y = 410, w = 960, hh = 500, n = 80; const S = () => { g.beginPath(); g.moveTo(X, Y + n); g.quadraticCurveTo(X, Y, X + n, Y); g.lineTo(X + w * .2, Y); g.bezierCurveTo(X + w * .3, Y, X + w * .33, Y + 118, X + w / 2, Y + 118); g.bezierCurveTo(X + w * .67, Y + 118, X + w * .7, Y, X + w * .8, Y); g.lineTo(X + w - n, Y); g.quadraticCurveTo(X + w, Y, X + w, Y + n); g.lineTo(X + w, Y + hh - n); g.quadraticCurveTo(X + w, Y + hh, X + w - n, Y + hh); g.lineTo(X + n, Y + hh); g.quadraticCurveTo(X, Y + hh, X, Y + hh - n); g.closePath(); };
  g.save(); g.shadowColor = v('shd'); g.shadowBlur = 60; g.shadowOffsetY = 30; S(); g.fillStyle = v('p1'); g.fill(); g.restore(); g.save(); S(); g.clip(); g.fillStyle = lin(Y, Y + hh, [0, v('p0')], [1, v('p1')]); g.fillRect(X, Y, w, hh);
  const hill = (a, f, o) => { g.globalAlpha = o; g.fillStyle = f; g.beginPath(); g.moveTo(X, Y + hh); a.forEach(([p, q]) => g.lineTo(X + p * w, Y + q * hh)); g.lineTo(X + w, Y + hh); g.fill(); g.globalAlpha = 1; }; hill([[0, .6], [.18, .46], [.3, .56], [.48, .4], [.62, .54], [.78, .42], [1, .56]], v('p1'), .75); hill([[0, .8], [.22, .62], [.4, .76], [.62, .58], [.85, .74], [1, .66]], v('p2'), .85);
  g.fillStyle = lin(Y + 60, Y + hh, [0, 'transparent'], [1, v('sd')]); g.globalAlpha = .75; g.fillRect(X, Y, w, hh); g.globalAlpha = 1; g.restore(); S(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; g.stroke();
  T(moonM ? `${l.d} tháng ${lm(l).toLowerCase()}` : `${s.d} tháng ${s.m}`, 116, Y + hh - 60, 104, 700, '#fff', 'left', 848); T(moonM ? sDate(j) : `${Core.THU[Core.dow(j)]}, ${s.y}`, 120, Y + hh - 190, 44, 500, '#fff');
  if (h) { const m = await svgImg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="300" height="300">${IC.icons[IC.names[h.name]]}</svg>`); if (m) { g.save(); g.translate(800, 250); g.rotate(.14); g.shadowColor = 'rgba(30,16,10,.35)'; g.shadowBlur = 40; g.shadowOffsetY = 20; g.fillStyle = '#fffaf5'; g.beginPath(); g.roundRect(-85, -98, 170, 196, 44); g.fill(); g.shadowColor = 'transparent'; g.drawImage(m, -60, -60, 120, 120); g.restore(); } }
  const nm = Core.holidays(j).map(x => x.name)[0], tt = ev ? ev.title : nm; let y = 1005; if (tt) { T(tt, 80, y, 50, 700, v('link')); y += 74; }
  T(`${moonM ? 'Dương lịch ' + s.d + '/' + s.m + '/' + s.y : 'Âm lịch ' + l.d + ' tháng ' + lm(l) + ', năm ' + Core.canChiYear(l.y)}`, 80, y, 42, 600, v('ink')); T(`Ngày ${Core.canChiDay(j)}, tháng ${Core.canChiMonth(l)}, tiết ${Core.term(j).name}`, 80, y + 62, 34, 400, v('mut')); T('Giờ hoàng đạo: ' + Core.goodHours(j).map(q => q.chi).join(', '), 80, y + 116, 34, 400, v('mut'));
  T('VIGO Lịch', 1000, 1290, 32, 700, v('mut'), 'right'); const lw = g.measureText('VIGO Lịch').width; g.drawImage(await loadImg(window.LOGO), 1000 - lw - 76, 1250, 60, 60); return c;
}
function shareSheet(j, ev) {
  const t = dayText(j, ev); sheet(`<h2>Chia sẻ ngày này</h2><img id="si" alt="Ảnh chia sẻ ${esc(sDate(j))}"><div class="act" style="margin:16px 0 0">${N ? `<button class="bt go w" id="s0">${I.share}Gửi ảnh</button><button class="bt w" id="s1b">${I.save}Lưu ảnh</button>` : ''}</div><div class="act" style="margin:12px 0 0;flex-direction:column;align-items:stretch"><button class="bt" id="s2b">${N ? I.share + 'Gửi chữ' : I.copy + 'Sao chép chữ'}</button></div>${N ? '' : '<p class="nt">Nhấn giữ vào ảnh để lưu hoặc gửi đi.</p>'}`, () => {
    let d = ''; dayCard(j, ev).then(c => { d = c.toDataURL('image/png'); if ($('#si')) $('#si').src = d; });
    if (N) { $('#s0').onclick = () => d && N.shareImage(d.split(',')[1], t); $('#s1b').onclick = () => { if (d) toast(N.saveImage(d.split(',')[1]) ? 'Đã lưu vào Ảnh, thư mục VIGO Lịch' : 'Máy này không lưu được ảnh, hãy dùng Gửi ảnh'); }; $('#s2b').onclick = () => N.shareText(t); }
    else $('#s2b').onclick = () => navigator.clipboard.writeText(t).then(() => toast('Đã sao chép'), () => toast('Trình duyệt không cho sao chép')); });
}
function commit() { save(); refill(); dayInfo(); eventList(); }

/* ---------- Đổi ngày ---------- */
let cv, cvm = 0;
function result(j) { const s = Core.solar(j), l = Core.lunar(j); $('#cr').innerHTML = `<b>${cvm ? `${s.d}/${s.m}/${s.y}` : `${l.d}/${l.m}${l.leap ? ' nhuận' : ''}/${l.y}`}</b><p>${cvm ? Core.THU[Core.dow(j)] + ', dương lịch' : lDate(j)}</p><p>${cvm ? '' : Core.THU[Core.dow(j)] + ', '}${left(j - today).replace(/^./, c => cvm ? c : c.toLowerCase())}</p>`; }

/* ---------- Bảng trượt ---------- */
let ta, sheetOn = false; const shE = $('#sh'), dim = $('#dim');
const shS = new Spring(0, 260, 1, y => { put(shE, 'transform', `translate3d(0,${Math.max(-6, y)}px,0)`); put(dim, 'opacity', clamp(1 - y / (shE.H || 600), 0, 1)); });
let shBack = null;
function sheet(html, init) { shBack = null; shE.onclick = null; shE.scrollTop = 0; if (ta) { ta.cancel(); $('#ts').classList.remove('ac'); } shE.innerHTML = '<div class="gb"></div><div class="sb">' + html + '</div>'; shE.style.visibility = dim.style.visibility = 'visible'; dim.style.pointerEvents = shE.style.pointerEvents = ''; init(); shE.H = shE.offsetHeight; shS.hold(shE.H); sheetOn = true; requestAnimationFrame(() => shS.go(0)); }
function closeSheet(v) { if (!sheetOn) return; sheetOn = false; dim.style.pointerEvents = shE.style.pointerEvents = 'none'; if (document.activeElement) document.activeElement.blur(); shS.go(shE.H + 20, v, () => { shE.style.visibility = dim.style.visibility = 'hidden'; shE.innerHTML = ''; }); }
dim.onclick = () => closeSheet();
{ let d = null; shE.addEventListener('pointerdown', e => { if (e.target.closest('.gb')) { d = { y: e.clientY, p: e.clientY, t: e.timeStamp, v: 0 }; shE.setPointerCapture(e.pointerId); } });
  shE.addEventListener('pointermove', e => { if (!d) return; d.v = d.v * .5 + (e.clientY - d.p) / Math.max(1, e.timeStamp - d.t) * 500; d.p = e.clientY; d.t = e.timeStamp; shS.hold(Math.max(0, e.clientY - d.y)); });
  const u = () => { if (!d) return; const q = d; d = null; q.v > 500 || shS.x > shE.H * .35 ? closeSheet(q.v) : shS.go(0, q.v); }; shE.addEventListener('pointerup', u); shE.addEventListener('pointercancel', u); }
function toast(t, label, fn) { const e = $('#ts'); e.innerHTML = `<span>${t}${label ? `<button>${label}</button>` : ''}</span>`; if (ta) ta.cancel(); e.classList.toggle('ac', !!label); const b = e.querySelector('button'), end = () => { e.classList.remove('ac'); }; if (b) b.onclick = () => { ta.cancel(); end(); fn(); }; ta = e.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none', offset: .06 }, { opacity: 1, transform: 'none', offset: .93 }, { opacity: 0, transform: 'translateY(8px)' }], { duration: label ? 5200 : 2400, easing: 'ease-out' }); ta.onfinish = end; }

/* ---------- Giao diện sáng tối ---------- */
const SS = ['xuan', 'ha', 'thu', 'dong'], root = document.documentElement;
const sys = matchMedia('(prefers-color-scheme:dark)'), isDark = () => cfg.auto ? sys.matches : cfg.theme === 'dark';
const season = () => SS[cfg.season ? cfg.season - 1 : Math.floor((cur % 12 + 11) % 12 / 3)];
const look = () => { const s = cfg.mode && !cfg.keep ? 'moon' : season(), d = isDark() || s === 'moon'; return { s, d, t: s === 'moon' ? s : s + (d ? '-d' : '') }; };
const raf2 = () => new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f))), end = a => a.finished.catch(() => {});
const [ba, bb] = document.querySelectorAll('.bk');
function paint(o) { root.dataset.t = o.t; root.dataset.s = o.s; root.toggleAttribute('data-d', o.d); scene(o.s); if (N) { const c = getComputedStyle(root); N.bars(o.d, c.getPropertyValue('--b1').trim(), c.getPropertyValue('--b3').trim()); } }
/* Bản sao màu cũ nằm đè lên rồi mờ đi, để nút không đổi màu đột ngột */
function ghost(e, t) { const c = e.cloneNode(true); c.dataset.t = t; c.classList.add('gho'); if (e.id === 'md') c.style.cssText += `;position:absolute;left:${e.offsetLeft}px;top:${e.offsetTop}px`; e.after(c); c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease-out', fill: 'forwards' }).onfinish = () => c.remove(); }
let turn = 0;
async function theme(kind) {
  if (busy) return; const o = look(), old = root.dataset.t; if (old === o.t) return; const me = ++turn, dk = root.hasAttribute('data-d') !== o.d;
  for (const b of [bb, $('#va')]) b.getAnimations().forEach(a => a.cancel());
  if (!kind || calm || document.hidden) { ba.dataset.t = o.t; return paint(o); }
  if (dk) { const v = $('#va'); v.dataset.t = o.t; await end(v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-in', fill: 'forwards' })); if (me !== turn) return; ba.dataset.t = o.t; paint(o); await raf2(); if (me !== turn) return; const a = v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 360, easing: 'ease-out' }); v.getAnimations().forEach(x => x !== a && x.cancel()); return; }
  bb.dataset.t = o.t; const f = bb.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 480, easing: 'ease-in-out', fill: 'forwards' });
  await new Promise(x => setTimeout(x, 160)); if (me !== turn) return; ghost($('#nav'), old); if (!tab) { ghost($('#md'), old); ghost($('#dw'), old); } paint(o);
  await end(f); if (me !== turn) return; ba.dataset.t = o.t; await raf2(); if (me === turn) f.cancel();
}
const sweep = (a, b, ms) => new Promise(f => { const t0 = performance.now(), g = () => { const t = Math.min(1, (performance.now() - t0) / ms), e = t * t * (3 - 2 * t); sh(a + (b - a) * e); t < 1 ? requestAnimationFrame(g) : f(); }; g(); });
/* Nhật thực: trăng che kín mặt trời, màn đêm lan ra từ đĩa. Mọi việc nặng dồn vào đúng lúc che kín, khi màn hình đang đứng yên. */
async function eclipse() {
  if (busy || cfg.mode === mode) return; if (dOpen) dayOpen(false); busy = true; turn++; const to = cfg.mode, o = look(), old = root.dataset.t, same = o.t === old;
  const swap = () => { mode = to; if (!same) { ba.dataset.t = o.t; bb.getAnimations().forEach(a => a.cancel()); paint(o); refill(); } else fadeGrid(refill); heroText(); dayInfo(); note(); };
  if (calm || document.hidden || tab) { swap(); restDisc(); busy = false; return; }
  const P = pgs[0], H = $('#he'), vw = $('#vw'), ve = $('#ve'), nav = $('#nav'), dw = $('#dw'), tx = $('#hx .g'), co = $('.co'), mo = $('#mo'), F = 'forwards', K = [];
  const go = (e, k, delay, duration, easing) => { const a = e.animate(k, { delay, duration, easing, fill: F }); K.push(a); return a; };
  const x = P.clientWidth / 2, y = H.getBoundingClientRect().top - P.getBoundingClientRect().top + 88, h = P.clientHeight, D = Math.ceil(Math.hypot(x, Math.max(y, h - y)) * 2.360);
  ve.dataset.t = o.t; ve.style.cssText = `width:${D}px;height:${D}px;left:${x - D / 2}px;top:${y - D / 2}px;opacity:0`; if (!same) { vw.style.visibility = 'visible'; for (const e of [nav, dw]) go(e, [{ transform: 'none', opacity: 1 }, { transform: 'translate3d(0,46px,0)', opacity: 0 }], 0, 230, 'ease-in'); } go(tx, [{ opacity: 1 }, { opacity: 0 }], 290, 150, 'linear');
  go(co, [{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], 220, 230, 'ease-out');
  const veil = go(ve, [{ transform: `scale(${150 / D})`, opacity: 0 }, { opacity: 1, offset: .1 }, { transform: 'none', opacity: 1 }], to ? 20 : 60, 440, 'cubic-bezier(.45,0,.55,1)');
  let slide; if (to) { sh(0); slide = go(mo, [{ transform: OUT }, { transform: 'none' }], 0, 460, 'cubic-bezier(.4,0,.4,1)'); }
  await Promise.all([end(veil), to ? end(slide) : sweep(ph.x, 0, 380)]);
  if (!same) ghost($('#md'), old); swap(); $('#su').style.opacity = to ? 0 : 1; await raf2();
  go(ve, [{ opacity: 1 }, { opacity: 0 }], 0, 360, 'ease-out'); go(co, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.1)' }], 0, 460, 'ease-out');
  if (!same) for (const e of [nav, dw]) go(e, [{ transform: 'translate3d(0,46px,0)', opacity: 0 }, { transform: 'none', opacity: 1 }], 60, 480, 'cubic-bezier(.16,1,.3,1)'); go(tx, [{ opacity: 0 }, { opacity: 1 }], 60, 260, 'linear');
  if (to) await sweep(0, ph.x, 760); else await end(go(mo, [{ transform: 'none' }, { transform: OUT2 }], 0, 600, 'cubic-bezier(.5,0,.4,1)'));
  restDisc(); vw.style.visibility = 'hidden'; K.forEach(a => a.cancel()); busy = false; if (cfg.mode !== mode) eclipse(); else theme('fade');
}

/* ---------- Các trang ---------- */
function show(i) {
  if (i === tab) return; const a = pgs[tab], b = pgs[i], d = i > tab ? 1 : -1; tab = i; if (dOpen) dayOpen(false); if (i === 1) eventList();
  b.scrollTop = 0; b.classList.add('on'); a.classList.remove('on'); a.style.visibility = 'visible';
  const o = { duration: calm ? 1 : 110, easing: 'ease-in', fill: 'none' };
  a.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translate3d(${-26 * d}px,0,0)` }], o).onfinish = () => a.style.visibility = '';
  b.animate([{ opacity: 0, transform: `translate3d(${46 * d}px,0,0)` }, { opacity: 1, transform: 'none' }], { duration: calm ? 1 : 420, delay: calm ? 0 : 90, fill: 'backwards', easing: 'cubic-bezier(.16,1,.3,1)' });
}
const DUAL = { w: 150, h: 44, lw: 60, lh: 72, pad: 27, track: ['Dương', 'Âm'], inside: [I.sun, I.moon] };

/* ---------- Khởi động ---------- */
title(); layout(); hero(); theme();
const ws = () => $('#wk').innerHTML = (cfg.sun ? ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] : ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']).map(x => `<span>${x}</span>`).join(''); ws();
buildGrid(); if (view) setView(view); dayFit(); dyE.inert = true; dayInfo(); if (fresh) save();
lens($('#md'), { ...DUAL, at: mode, label: 'Hiện âm lịch', on: i => { cfg.mode = i; save(); eclipse(); } });
const NL = [[I.cal, 'Lịch'], [I.bell, 'Sự kiện'], [I.swap, 'Đổi ngày'], [I.set, 'Cài đặt']], nl = x => `<span class="nl">${x[0]}${x[1]}</span>`;
const nav = lens($('#nv'), { w: Math.min(370, innerWidth - 20), h: 64, lw: 84, lh: 90, pad: 45, k: 230, label: 'Chuyển trang', names: NL.map(x => x[1]), track: NL.map(nl),
  inside: NL.map(nl), on: show });
lens($('#cm'), { ...DUAL, w: 236, label: 'Đổi từ âm sang dương', track: ['Dương sang âm', 'Âm sang dương'], on: i => { cvm = i; cv.mode(!!i); result(cv.jd); } });
cv = dateWheel($('#cw'), today, false, result); result(today);
$('#cg').onclick = () => { nav.set(0); show(0); select(cv.jd); };

const st = lens($('#sw'), { w: 214, h: 62, lw: 84, lh: 102, pad: 38, zoom: 1, label: 'Nền tối', at: isDark() ? 1 : 0, track: ['<span style="font-size:20px;font-weight:500">Sáng</span>', '<span style="font-size:20px;font-weight:500">Tối</span>'],
  inside: [I.sun, I.moon].map(x => `<span style="transform:scale(1.4);display:flex;filter:drop-shadow(0 0 5px var(--glow))">${x}</span>`), on: i => { cfg.auto = false; au.set(0); cfg.theme = i ? 'dark' : 'light'; save(); theme('fade'); } });
const note = () => $('#mn').textContent = cfg.mode && !cfg.keep ? 'Đang xem lịch âm nên giao diện dùng tông mặt trăng. Bật “Giữ màu theo mùa khi xem Âm” ở dưới nếu bạn thích màu theo mùa hơn.' : 'Tự động đổi màu theo mùa của tháng đang xem.';
lens($('#ss'), { w: Math.min(330, innerWidth - 40), h: 56, lw: 70, lh: 84, pad: 38, k: 230, at: cfg.season, label: 'Màu theo mùa', names: ['Tự động', 'Xuân', 'Hạ', 'Thu', 'Đông'], track: [I.auto, I.bud, I.sun, I.leaf, I.snow],
  inside: [[I.auto, 'Tự động'], [I.bud, 'Xuân'], [I.sun, 'Hạ'], [I.leaf, 'Thu'], [I.snow, 'Đông']].map(x => `<span style="text-align:center;font-size:12.500px;font-weight:600;line-height:1.1">${x[0]}<br>${x[1]}</span>`), on: i => { cfg.season = i; save(); theme('fade'); } }); note(); $('#vr').innerHTML = `<img class="lg" src="${window.LOGO}" alt="" width="72" height="72">VIGO Lịch bản B, 1.2.2`;
const row = (box, t, s, on, cb) => { const r = el('div', 'rw', `<span class="g">${t}${s ? `<small>${s}</small>` : ''}</span><div></div>`); $(box).append(r); return toggle(r.lastChild, on, cb, t.replace(/<.*/, '')); };
const au = row('#s1', 'Theo hệ thống', '', cfg.auto, v => { cfg.auto = v; if (!v) cfg.theme = isDark() || sys.matches ? 'dark' : 'light'; save(); theme('fade'); st.set(isDark() ? 1 : 0); });
row('#s1', 'Giữ màu theo mùa khi xem Âm', 'Lịch âm vẫn có mặt trăng, nhưng giao diện theo màu mùa', cfg.keep, v => { cfg.keep = v; save(); note(); theme('fade'); });
row('#s1', 'Nền động theo mùa', '', cfg.bg, v => { cfg.bg = v; save(); scene(root.dataset.s); });
row('#s1', 'Tuần bắt đầu từ Chủ nhật', '', cfg.sun, v => { cfg.sun = v; save(); ws(); refill(); if (!view) toSel(); });
row('#s1', 'Rung khi chạm', N ? 'Dùng rung cảm ứng của máy' : 'Rung trong ứng dụng đã cài trên máy', cfg.hap, v => { cfg.hap = v; save(); if (!v) return; hapT = 0; hap(1); if (N && N.hapticOff()) toast('Máy đang tắt rung khi chạm. Hãy bật trong Cài đặt máy, mục Âm thanh và rung.'); });
sys.addEventListener('change', () => { if (cfg.auto) { theme('fade'); st.set(isDark() ? 1 : 0); } });
const perm = () => { if (N && !N.canNotify()) N.askNotify(); };
const nf = (k, t, s) => row('#s2', t, s, cfg[k], v => { cfg[k] = v; save(); if (v) perm(); });
if (N) {
  nf('daily', 'Lịch hôm nay mỗi sáng', 'Ngày âm, ngày lễ và sự kiện trong ngày');
  const tb = el('button', 'rw', `<span class="g">Giờ gửi mỗi sáng</span><span id="dm">${hm(cfg.dailyMin)}</span>`); $('#s2').append(tb);
  tb.onclick = () => { let w; sheet('<h2>Giờ gửi mỗi sáng</h2><div id="w2"></div><button class="bt go" style="width:100%;margin-top:22px" id="ok">Lưu giờ</button>', () => { w = wheel($('#w2'), [{}, {}], () => {}); w[0].fill(range(0, 23, p2), Math.floor(cfg.dailyMin / 60)); w[1].fill(range(0, 59, p2), cfg.dailyMin % 60); $('#ok').onclick = () => { cfg.dailyMin = w[0].v * 60 + w[1].v; $('#dm').textContent = hm(cfg.dailyMin); save(); closeSheet(); }; }); };
  nf('ram', 'Nhắc rằm và mùng một', '18:00 tối hôm trước'); nf('holiday', 'Nhắc ngày lễ', '18:00 tối hôm trước'); nf('pin', 'Ghim ngày âm trên thanh thông báo', 'Luôn thấy khi kéo thông báo xuống');
  const sd = el('div'); sd.innerHTML = `<p class="lb">Âm thông báo, chạm để nghe</p>${chips('sn', [[4, 'Trong trẻo'], [1, 'Pha lê'], [2, 'Đàn tranh'], [3, 'Chuông ngân'], [0, 'Âm của máy']], cfg.snd)}`; $('#s4').append(sd);
  $('#sn').onclick = e => { const x = e.target.closest('button'); if (!x) return; $('#sn .on')?.classList.remove('on'); x.classList.add('on'); cfg.snd = +x.dataset.v; save(); if (N.play(cfg.snd) === false) toast('Máy đang tắt tiếng thông báo, hãy tăng âm lượng'); };
  const b = el('button', 'bt', I.bell + 'Gửi thử một thông báo'); b.style.cssText = 'width:100%;margin:16px 0 4px'; b.onclick = () => { hap(1); if (!N.canNotify()) return N.askNotify(); N.testNotify(); }; $('#s4').append(b);
  const gb = el('button', 'bt', I.set + 'Thông báo không đúng giờ?'); gb.style.cssText = 'width:100%;margin:12px 0 4px'; gb.onclick = guide; $('#s4').append(gb);
  const V = [['Hôm nay', '2 x 2 ô: ngày dương, ngày âm', '<rect x="6" y="6" width="46" height="46" rx="13"/><circle cx="37" cy="37" r="12"/>'], ['Tháng', '4 x 4 ô: cả tháng, có ngày âm', '<rect x="4" y="6" width="50" height="46" rx="11"/><path d="M12 21h34M12 31h34M12 41h34" stroke-dasharray="1 7.200"/>'], ['Sắp tới', '4 x 2 ô: hôm nay và sự kiện kế tiếp', '<rect x="3" y="15" width="52" height="28" rx="11"/><path d="M29 24h18M29 34h12"/><circle cx="16" cy="29" r="7"/>']];
  $('#s3').innerHTML = '<p class="h3">Tiện ích màn hình chính</p><div class="cd2">' + V.map((v, i) => `<div class="wp"><svg viewBox="0 0 58 58" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round">${v[2]}</svg><span class="g">${v[0]}<small style="display:block;color:var(--mut);font-size:13.500px">${v[1]}</small></span><button class="bt sm" data-w="${i}">Thêm</button></div>`).join('') + '</div><p class="nt">Nếu bấm Thêm mà máy không hỏi gì, hãy nhấn giữ màn hình chính, chọn Tiện ích rồi tìm VIGO Lịch B.</p><p class="lb" style="padding-top:6px">Nền của tiện ích</p>' + chips('wt', [[0, 'Theo ứng dụng'], [1, 'Luôn sáng'], [2, 'Luôn tối'], [3, 'Theo hệ thống']], cfg.wtheme);
  $('#wt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('#wt .on')?.classList.remove('on'); b.classList.add('on'); cfg.wtheme = +b.dataset.v; save(); });
  $('#s3').onclick = e => { const b = e.target.closest('[data-w]'); if (b) { hap(1); if (!N.pinWidget(+b.dataset.w)) toast('Máy này cần thêm tiện ích từ màn hình chính'); } };
} else $('#s2').innerHTML = '<p class="nt">Thông báo và tiện ích màn hình chính hoạt động trong ứng dụng Android. Bản xem thử này chỉ để trải nghiệm giao diện.</p>';

/* Hướng dẫn theo từng hãng máy, kèm trạng thái đọc từ hệ thống */
const BR = { xiaomi: ['Xiaomi, Redmi, POCO', ['Bấm “Mở mục tự khởi động”, bật cho VIGO Lịch B.', 'Bấm “Mở mục pin”, chọn Không giới hạn.', 'Mở đa nhiệm, nhấn giữ VIGO Lịch B rồi chọn ổ khóa.']], oppo: ['OPPO, realme, OnePlus', ['Bấm “Mở mục tự khởi động”, cho phép VIGO Lịch B tự khởi chạy.', 'Vào Thông tin ứng dụng, Sử dụng pin, bật Cho phép hoạt động nền.', 'Mở đa nhiệm, bấm dấu ba chấm trên VIGO Lịch B rồi chọn Khóa.']], vivo: ['vivo, iQOO', ['Bấm “Mở mục tự khởi động”, bật Tự khởi động cho VIGO Lịch B.', 'Vào Pin, Tiêu thụ điện nền, chọn Cho phép tiêu thụ cao.']], samsung: ['Samsung', ['Vào Pin, Giới hạn sử dụng nền, thêm VIGO Lịch B vào Ứng dụng không bao giờ ngủ.', 'Bấm “Mở mục pin”, chọn Không hạn chế.']], other: ['Máy khác', ['Bấm “Mở mục pin”, chọn Không hạn chế.', 'Nếu có mục Tự khởi động, hãy bật cho VIGO Lịch B.']] };
function guide() {
  let st = {}; try { st = JSON.parse(N.status()); } catch (e) {} const m = plain(st.maker || ''), k = /xiaomi|redmi|poco/.test(m) ? 'xiaomi' : /oppo|realme|oneplus/.test(m) ? 'oppo' : /vivo|iqoo/.test(m) ? 'vivo' : /samsung/.test(m) ? 'samsung' : 'other', ok = (v, t, f) => `<div class="rw"><span class="g">${t}</span><span class="v" style="color:var(${v ? '--mut' : '--red'})">${v ? 'Đã bật' : f}</span></div>`;
  const steps = q => `<ol class="ol">${BR[q][1].map(x => `<li>${x}</li>`).join('')}</ol>`;
  sheet(`<h2>Để thông báo luôn đúng giờ</h2><div class="cd2">${ok(st.notify, 'Quyền gửi thông báo', 'Đang tắt')}${ok(st.exact, 'Báo đúng từng phút', 'Đang tắt')}${ok(st.battery, 'Không bị tiết kiệm pin chặn', 'Đang bị giới hạn')}</div>
  <p class="h3" style="padding-top:14px">${BR[k][0]}</p>${steps(k)}<div class="act" style="flex-direction:column;align-items:stretch;gap:12px;margin:16px 0 8px"><button class="bt go" data-g="auto">Mở mục tự khởi động</button><button class="bt" data-g="battery">Mở mục pin</button><button class="bt" data-g="notify">Quyền thông báo</button></div>
  <p class="h3">Hãng khác</p>${Object.keys(BR).filter(q => q !== k).map(q => `<details><summary>${BR[q][0]}</summary>${steps(q)}</details>`).join('')}`, () => shE.onclick = e => { const b = e.target.closest('[data-g]'); if (b) N.open(b.dataset.g); });
}

/* Cầu nối với Android */
window.vigoSay = t => toast(t);
window.vigoAdd = () => { if (tab) { nav.set(0); show(0); } sel = today; editor(); };
window.vigoBack = () => { if (sheetOn) { if (shBack) shBack(); else closeSheet(); return 1; } if (dOpen) { dayOpen(false); return 1; } if (tab) { nav.set(0); show(0); return 1; } return 0; };
window.vigoDay = j => { closeSheet(); if (dOpen) dayOpen(false); if (tab) { nav.set(0); show(0); } if (j) select(j, 1); };
window.vigoWake = () => { afterCall(); smsWake(); const t = Core.today(); if (t !== today) { const was = sel === today; today = t; refill(); hs = -1; was ? select(t, 1) : dayInfo(); if (tab === 1) eventList(); } };
document.addEventListener('visibilitychange', () => document.hidden || vigoWake());
let rw = innerWidth, rh = innerHeight; addEventListener('resize', () => { const typing = document.activeElement && document.activeElement.matches('input,textarea'); if (innerWidth === rw && (typing || innerHeight === rh)) return; const wc = innerWidth !== rw; rw = innerWidth; rh = innerHeight; base = cur; pan.hold(0); layout(); if (wc) { bk = ''; scene(root.dataset.s); } hero(); buildGrid(); dayFit(); });

/* Màn mở, 1,35 giây: mặt trăng lướt qua mặt trời, chữ VIGO Lịch trồi lên, rồi đĩa bay về đúng chỗ trên bìa.
   Tất cả là hoạt ảnh transform và opacity do GPU chạy, không phụ thuộc JavaScript. */
document.body.classList.remove('ld');
const it = $('#it'), hold = !!(N && N.adHold && N.adHold() === true); let adDone = null;
/* Có quảng cáo: logo đứng yên cho tới khi quảng cáo đóng (hoặc không có), rồi màn mở chạy tiếp. */
window.vigoAdDone = () => { if (adDone) { const f = adDone; adDone = null; f(); } };
if (calm || document.hidden) { if (hold) { it.style.background = 'var(--b1)'; it.innerHTML = '<h2>VIGO Lịch</h2>'; adDone = () => it.remove(); N.adGo(); } else it.remove(); } else {
  const l = Core.lunar(sel), to = $('#he').getBoundingClientRect(), ap = $('#app').getBoundingClientRect(), A = [], T = 880;
  const go = (e, k, delay, duration, easing) => { const a = e.animate(k, { delay, duration, easing, fill: 'both' }); A.push(a); return a; };
  it.innerHTML = `<hr><div class="iw"><div class="ha" style="animation:none"></div><div class="co"></div><div class="ds"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="101" fill="url(#sug)"/></svg><div class="im" style="will-change:transform"><div class="mpic" style="position:absolute;inset:0"></div><canvas class="mc"></canvas><div class="dk2" style="position:absolute;inset:0;border-radius:50%;background:#0a0d1d"></div></div></div></div><h2 aria-label="VIGO Lịch">${[...'VIGO Lịch'].map((c, i) => `<i><span class="${i > 4 ? 'li' : ''}">${c}</span></i>`).join('')}</h2>`;
  moonLight(it.querySelector('.mc'), phase(l));
  const w = it.querySelector('.iw'), out = 'cubic-bezier(.16,1,.3,1)', io = 'cubic-bezier(.6,0,.2,1)';
  const cx = ap.left + ap.width / 2, dy = to.top + 88 - (ap.top + ap.height / 2 - 62);
  go(w, [{ transform: 'translate3d(0,46px,0) scale(.62)', opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], 0, 620, out);
  go(it.querySelector('hr'), [{ opacity: 0, transform: 'scaleX(.4)' }, { opacity: 1, transform: 'none' }], 60, 560, out); go(it.querySelector('hr'), [{ opacity: 1 }, { opacity: 0 }], T, 200, 'linear');
  go(it.querySelector('.im'), cfg.mode ? [{ transform: 'translate3d(104%,-14%,0)' }, { transform: 'none' }] : [{ transform: 'translate3d(104%,-14%,0)' }, { transform: 'none', offset: .5 }, { transform: 'translate3d(-104%,14%,0)' }], 60, cfg.mode ? 460 : 820, cfg.mode ? io : 'ease-in-out');
  if (cfg.mode) go(it.querySelector('.dk2'), [{ opacity: 1 }, { opacity: 0 }], 500, 340, 'ease-out');
  go(it.querySelector('.co'), [{ opacity: 0, transform: 'scale(.86)' }, { opacity: 1, transform: 'scale(1)', offset: .5 }, { opacity: 0, transform: 'scale(1.16)' }], 210, 540, 'ease-in-out');
  it.querySelectorAll('h2 span').forEach((e, i) => { go(e, [{ transform: 'translate3d(0,105%,0)', opacity: 0 }, { transform: 'none', opacity: 1 }], 170 + i * 26, 460, out); });
  go(it.querySelector('h2'), [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(0,-22px,0)' }], T, 210, 'ease-in');
  const fly = w.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .62 }, { transform: `translate3d(${to.left + to.width / 2 - cx}px,${dy}px,0)`, opacity: 0 }], { delay: T, duration: 470, easing: 'cubic-bezier(.45,0,.1,1)', fill: 'forwards' }); A.push(fly);
  const rise = (e, i, y) => go(e, [{ opacity: 0, transform: `translate3d(0,${y}px,0)` }, { opacity: 1, transform: 'none' }], T + 60 + i * 38, 460, out).onfinish = ev => ev.target.cancel();
  rise($('.hd'), 0, -18); rise($('#sv'), 1, 40); rise($('#wk'), 2, 30); rise(view ? $('#wv') : gr, 3, 34); rise($('#dw'), 4, 34); rise($('#nav'), 4, 50);
  A.push($('#dk').animate([{ opacity: 0 }, { opacity: 1 }], { delay: T + 290, duration: 180, fill: 'backwards' }));
  fly.onfinish = () => it.remove(); it.onclick = () => !hold && A.forEach(a => { try { a.finish(); } catch (e) {} });
  if (hold) setTimeout(() => { const P = A.filter(a => a.playState === 'running'); P.forEach(a => { a.pause(); a.currentTime = Math.min(a.currentTime, T); }); adDone = () => P.forEach(a => a.play()); N.adGo(); }, T);
}
if (N && !cfg.asked) setTimeout(() => { cfg.asked = true; save(); if (!N.canNotify()) N.askNotify(); }, 2400);
if (N && N.ready) { const j = N.ready(); if (j) vigoDay(j); if (N.wantAdd()) setTimeout(vigoAdd, 300); const hp = cfg.help; if (hp && Date.now() - hp[1] < 18e5 && N.canSms() === true && byId(hp[0])) setTimeout(() => { vigoEvent(hp[0]); backToBulk(byId(hp[0])); }, 300); /* Android đã tắt ứng dụng trong lúc mở quyền */ const q = N.wantEvent(); if (q) setTimeout(() => vigoEvent(q), 300); }
}
