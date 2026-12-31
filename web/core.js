/* Lõi lịch: âm dương lịch Việt Nam (múi giờ 7), theo thuật toán của Hồ Ngọc Đức. */
const Core = (() => {
  const TZ = 7, D = Math.PI / 180, F = Math.floor;
  const CAN = ['Giáp','Ất','Bính','Đinh','Mậu','Kỷ','Canh','Tân','Nhâm','Quý'];
  const CHI = ['Tý','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi','Thân','Dậu','Tuất','Hợi'];
  const THU = ['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'];
  const THANG = ['Giêng','Hai','Ba','Tư','Năm','Sáu','Bảy','Tám','Chín','Mười','Mười một','Chạp'];
  const TIET = ['Xuân phân','Thanh minh','Cốc vũ','Lập hạ','Tiểu mãn','Mang chủng','Hạ chí','Tiểu thử','Đại thử','Lập thu','Xử thử','Bạch lộ','Thu phân','Hàn lộ','Sương giáng','Lập đông','Tiểu tuyết','Đại tuyết','Đông chí','Tiểu hàn','Đại hàn','Lập xuân','Vũ thủy','Kinh trập'];
  const GIO = ['110100101100','001101001011','110011010010','101100110100','001011001101','010010110011'];

  function jdn(d, m, y) {
    const a = F((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + F((153 * mm + 2) / 5) + 365 * yy + F(yy / 4) - F(yy / 100) + F(yy / 400) - 32045;
  }
  function solar(jd) {
    const a = jd + 32044, b = F((4 * a + 3) / 146097), c = a - F(b * 146097 / 4);
    const d = F((4 * c + 3) / 1461), e = c - F(1461 * d / 4), m = F((5 * e + 2) / 153);
    return { d: e - F((153 * m + 2) / 5) + 1, m: m + 3 - 12 * F(m / 10), y: b * 100 + d - 4800 + F(m / 10) };
  }
  const nmCache = new Map();
  function newMoon(k) {
    let v = nmCache.get(k); if (v !== undefined) return v;
    const T = k / 1236.85, T2 = T * T, T3 = T2 * T;
    let J = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
    J += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * D);
    const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    const P = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
    const N = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    let C = (0.1734 - 0.000393 * T) * Math.sin(M * D) + 0.0021 * Math.sin(2 * D * M);
    C += -0.4068 * Math.sin(P * D) + 0.0161 * Math.sin(D * 2 * P) - 0.0004 * Math.sin(D * 3 * P);
    C += 0.0104 * Math.sin(D * 2 * N) - 0.0051 * Math.sin(D * (M + P)) - 0.0074 * Math.sin(D * (M - P));
    C += 0.0004 * Math.sin(D * (2 * N + M)) - 0.0004 * Math.sin(D * (2 * N - M)) - 0.0006 * Math.sin(D * (2 * N + P));
    C += 0.0010 * Math.sin(D * (2 * N - P)) + 0.0005 * Math.sin(D * (2 * P + M));
    const dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
                       : -0.000278 + 0.000265 * T + 0.000262 * T2;
    v = F(J + C - dt + 0.5 + TZ / 24); nmCache.set(k, v); return v;
  }
  /* Kinh độ mặt trời (độ) lúc 0 giờ sáng ngày jd, giờ Việt Nam. */
  function sunLon(jd) {
    const T = (jd - 2451545.5 - TZ / 24) / 36525, T2 = T * T;
    const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
    let L = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    L += (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(D * M);
    L += (0.019993 - 0.000101 * T) * Math.sin(D * 2 * M) + 0.000290 * Math.sin(D * 3 * M);
    const o = 125.04 - 1934.136 * T; L = L - 0.00569 - 0.00478 * Math.sin(o * D);
    return L - 360 * F(L / 360);
  }
  const sec = jd => F(sunLon(jd) / 30);
  const m11 = new Map();
  function month11(y) {
    let v = m11.get(y); if (v !== undefined) return v;
    const k = F((jdn(31, 12, y) - 2415021) / 29.530588853);
    v = newMoon(k); if (sec(v) >= 9) v = newMoon(k - 1);
    m11.set(y, v); return v;
  }
  function leapOff(a11) {
    const k = F((a11 - 2415021.076998695) / 29.530588853 + 0.5);
    let i = 1, last, arc = sec(newMoon(k + 1));
    do { last = arc; i++; arc = sec(newMoon(k + i)); } while (arc !== last && i < 14);
    return i - 1;
  }
  const lc = new Map();
  function lunar(jd) {
    let r = lc.get(jd); if (r) return r;
    const y = solar(jd).y, k = F((jd - 2415021.076998695) / 29.530588853);
    let s = newMoon(k + 1), len; if (s > jd) { len = s - newMoon(k); s = newMoon(k); } else len = newMoon(k + 2) - s;
    if (s > jd) { len = s - newMoon(k - 1); s = newMoon(k - 1); }
    let a = month11(y), b = a, ly;
    if (a >= s) { ly = y; a = month11(y - 1); } else { ly = y + 1; b = month11(y + 1); }
    const diff = F((s - a) / 29); let leap = 0, m = diff + 11;
    if (b - a > 365) { const o = leapOff(a); if (diff >= o) { m = diff + 10; if (diff === o) leap = 1; } }
    if (m > 12) m -= 12; if (m >= 11 && diff < 4) ly--;
    r = { d: jd - s + 1, m, y: ly, leap, len }; if (lc.size > 9000) lc.clear(); lc.set(jd, r); return r;
  }
  /* Trả về số ngày Julius, hoặc 0 nếu ngày âm không tồn tại. */
  function fromLunar(d, m, y, leap) {
    const a = m < 11 ? month11(y - 1) : month11(y), b = m < 11 ? month11(y) : month11(y + 1);
    let off = m - 11; if (off < 0) off += 12;
    if (b - a > 365) { const o = leapOff(a); let lm = o - 2; if (lm < 0) lm += 12; if (leap && m !== lm) return 0; if (leap || off >= o) off++; }
    else if (leap) return 0;
    const k = F(0.5 + (a - 2415021.076998695) / 29.530588853), s = newMoon(k + off);
    return d > newMoon(k + off + 1) - s || d < 1 ? 0 : s + d - 1;
  }
  function leapMonth(y) { for (let m = 1; m <= 12; m++) if (fromLunar(1, m, y, 1)) return m; return 0; }

  const canChiDay = jd => CAN[(jd + 9) % 10] + ' ' + CHI[(jd + 1) % 12];
  const canChiMonth = l => CAN[(l.y * 12 + l.m + 3) % 10] + ' ' + CHI[(l.m + 1) % 12];
  const canChiYear = y => CAN[(y + 6) % 10] + ' ' + CHI[(y + 8) % 12];
  const termAt = jd => F(sunLon(jd + 1) / 15);
  /* {name, start}: tiết khí của ngày, start = đúng ngày bắt đầu */
  const term = jd => { const t = termAt(jd); return { name: TIET[t], start: t !== termAt(jd - 1) }; };
  function goodHours(jd) {
    const c = (jd + 1) % 12, p = GIO[c % 6], r = [];
    for (let i = 0; i < 12; i++) if (p[i] === '1') r.push({ chi: CHI[i], from: (i * 2 + 23) % 24, to: (i * 2 + 1) % 24 });
    return r;
  }
  function goodDay(jd) { const l = lunar(jd), c = (jd + 1) % 12, s = ((l.m - 1) % 6) * 2; return '110011010010'[(c - s + 12) % 12] === '1'; }

  /* Đánh giá ngày theo lịch dân gian, tổng hợp nhiều tiêu chí. Trực và sao đã đối chiếu với lịch vạn niên (2/2024). */
  const TRUC = ['Kiến','Trừ','Mãn','Bình','Định','Chấp','Phá','Nguy','Thành','Thu','Khai','Bế'], TRUC_D = [0,1,0,0,1,1,-2,0,2,0,2,-1];
  const SAO = ['Giác','Cang','Đê','Phòng','Tâm','Vĩ','Cơ','Đẩu','Ngưu','Nữ','Hư','Nguy','Thất','Bích','Khuê','Lâu','Vị','Mão','Tất','Chủy','Sâm','Tỉnh','Quỷ','Liễu','Tinh','Trương','Dực','Chẩn'], SAO_D = '1001011100001101101011000101';
  function judge(jd) {
    const l = lunar(jd), dc = (jd + 1) % 12, mc = (Math.floor(((termAt(jd) + 3) % 24) / 2) + 2) % 12, t = (dc - mc + 12) % 12, x = (jd + 11) % 28, g = goodDay(jd), L = [];
    L.push([g ? 1 : -1, g ? 'Ngày hoàng đạo' : 'Ngày hắc đạo']); L.push([Math.sign(TRUC_D[t]), 'Trực ' + TRUC[t]]); L.push([SAO_D[x] === '1' ? 1 : -1, 'Sao ' + SAO[x]]);
    let n = (g ? 2 : -1) + TRUC_D[t] + (SAO_D[x] === '1' ? 1 : -1);
    if ([5, 14, 23].includes(l.d)) { n -= 2; L.push([-1, 'Ngày Nguyệt kỵ']); }
    if ([3, 7, 13, 18, 22, 27].includes(l.d)) { n -= 2; L.push([-1, 'Ngày Tam nương']); }
    return { score: n, level: n >= 3 ? 2 : n >= 1 ? 1 : n >= -2 ? 0 : -1, list: L, truc: TRUC[t], sao: SAO[x], xung: CHI[(dc + 6) % 12] };
  }
  const LEVEL = { 2: 'Ngày tốt', 1: 'Ngày khá', 0: 'Bình thường', '-1': 'Ngày xấu' };

  /* [ngày, tháng, tên, nghỉ lễ, từ năm] */
  const SOL = [[1,1,'Tết Dương lịch',1],[3,2,'Thành lập Đảng'],[14,2,'Lễ Tình nhân'],[27,2,'Thầy thuốc Việt Nam'],[8,3,'Quốc tế Phụ nữ'],[26,3,'Thành lập Đoàn'],[30,4,'Giải phóng miền Nam',1],[1,5,'Quốc tế Lao động',1],[7,5,'Chiến thắng Điện Biên Phủ'],[19,5,'Sinh nhật Bác Hồ'],[1,6,'Quốc tế Thiếu nhi'],[21,6,'Báo chí Việt Nam'],[28,6,'Gia đình Việt Nam'],[27,7,'Thương binh Liệt sĩ'],[19,8,'Cách mạng tháng Tám'],[2,9,'Quốc khánh',1],[10,10,'Giải phóng Thủ đô'],[13,10,'Doanh nhân Việt Nam'],[20,10,'Phụ nữ Việt Nam'],[20,11,'Nhà giáo Việt Nam'],[24,11,'Văn hóa Việt Nam',1,2026],[22,12,'Thành lập Quân đội'],[24,12,'Đêm Giáng sinh'],[25,12,'Giáng sinh']];
  const LUN = [[1,1,'Mùng một Tết',1],[2,1,'Mùng hai Tết',1],[3,1,'Mùng ba Tết',1],[15,1,'Rằm tháng Giêng'],[3,3,'Tết Hàn thực'],[10,3,'Giỗ Tổ Hùng Vương',1],[15,4,'Lễ Phật đản'],[5,5,'Tết Đoan ngọ'],[15,7,'Lễ Vu lan'],[15,8,'Tết Trung thu'],[23,12,'Ông Công Ông Táo']];
  function holidays(jd) {
    const s = solar(jd), l = lunar(jd), r = [];
    for (const h of LUN) if (h[0] === l.d && h[1] === l.m && !l.leap) r.push({ name: h[2], off: !!h[3] });
    if (l.m === 12 && l.d >= 29) { const n = lunar(jd + 1); if (n.d === 1 && n.m === 1) r.push({ name: 'Giao thừa', off: true }); }
    for (const h of SOL) if (h[0] === s.d && h[1] === s.m && (!h[4] || s.y >= h[4])) r.push({ name: h[2], off: !!h[3] });
    return r;
  }
  const mdays = (m, y) => jdn(1, m % 12 + 1, y + (m === 12)) - jdn(1, m, y);
  /* Sự kiện e = {jd, cal:'s'|'l', rep:'n'|'d'|'w'|'m'|'y'} có rơi vào ngày jd không */
  function occurs(e, jd) {
    if (jd < e.jd) return false; if (jd === e.jd) return e.kind !== 'g';
    if (e.rep === 'n') return false; if (e.rep === 'd') return true; if (e.rep === 'w') return (jd - e.jd) % 7 === 0;
    if (e.cal === 'l') { const a = lunar(e.jd), b = lunar(jd); if (b.leap) return false;
      return Math.min(a.d, b.len) === b.d && (e.rep === 'm' || a.m === b.m); }
    const a = solar(e.jd), b = solar(jd); if (e.rep === 'y' && a.m !== b.m) return false;
    return Math.min(a.d, mdays(b.m, b.y)) === b.d;
  }
  function nextOccur(e, from) { for (let j = Math.max(from, e.jd), n = j + 800; j < n; j++) { if (occurs(e, j)) return j; if (e.rep === 'n') break; } return 0; }
  const today = () => { const n = new Date(); return jdn(n.getDate(), n.getMonth() + 1, n.getFullYear()); };
  return { CAN, CHI, THU, THANG, TIET, jdn, solar, lunar, fromLunar, leapMonth, canChiDay, canChiMonth, canChiYear, term, goodHours, goodDay, judge, LEVEL, holidays, occurs, nextOccur, mdays, today, dow: jd => (jd + 1) % 7 };
})();
if (typeof module !== 'undefined') module.exports = Core;
