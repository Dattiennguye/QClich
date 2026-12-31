package vn.vigo.lich;

import java.util.ArrayList;
import java.util.List;

/** Âm dương lịch Việt Nam (múi giờ 7), bản Java khớp với web/core.js. */
final class Lunar {
    static final String[] CAN = {"Giáp","Ất","Bính","Đinh","Mậu","Kỷ","Canh","Tân","Nhâm","Quý"};
    static final String[] CHI = {"Tý","Sửu","Dần","Mão","Thìn","Tỵ","Ngọ","Mùi","Thân","Dậu","Tuất","Hợi"};
    static final String[] THU = {"Chủ nhật","Thứ hai","Thứ ba","Thứ tư","Thứ năm","Thứ sáu","Thứ bảy"};
    static final String[] THANG = {"Giêng","Hai","Ba","Tư","Năm","Sáu","Bảy","Tám","Chín","Mười","Mười một","Chạp"};
    private static final double D = Math.PI / 180;
    final int d, m, y, leap, len;

    private Lunar(int d, int m, int y, int leap, int len) { this.d = d; this.m = m; this.y = y; this.leap = leap; this.len = len; }

    static int jdn(int d, int m, int y) {
        int a = (14 - m) / 12, yy = y + 4800 - a, mm = m + 12 * a - 3;
        return d + (153 * mm + 2) / 5 + 365 * yy + yy / 4 - yy / 100 + yy / 400 - 32045;
    }
    /** {ngày, tháng, năm} */
    static int[] solar(int jd) {
        int a = jd + 32044, b = (4 * a + 3) / 146097, c = a - b * 146097 / 4;
        int d = (4 * c + 3) / 1461, e = c - 1461 * d / 4, m = (5 * e + 2) / 153;
        return new int[]{e - (153 * m + 2) / 5 + 1, m + 3 - 12 * (m / 10), b * 100 + d - 4800 + m / 10};
    }
    static int dow(int jd) { return (jd + 1) % 7; }
    static int mdays(int m, int y) { return m == 12 ? 31 : jdn(1, m + 1, y) - jdn(1, m, y); }

    private static int newMoon(int k) {
        double T = k / 1236.85, T2 = T * T, T3 = T2 * T;
        double J = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
        J += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * D);
        double M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
        double P = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
        double N = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
        double C = (0.1734 - 0.000393 * T) * Math.sin(M * D) + 0.0021 * Math.sin(2 * D * M);
        C += -0.4068 * Math.sin(P * D) + 0.0161 * Math.sin(D * 2 * P) - 0.0004 * Math.sin(D * 3 * P);
        C += 0.0104 * Math.sin(D * 2 * N) - 0.0051 * Math.sin(D * (M + P)) - 0.0074 * Math.sin(D * (M - P));
        C += 0.0004 * Math.sin(D * (2 * N + M)) - 0.0004 * Math.sin(D * (2 * N - M)) - 0.0006 * Math.sin(D * (2 * N + P));
        C += 0.0010 * Math.sin(D * (2 * N - P)) + 0.0005 * Math.sin(D * (2 * P + M));
        double dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
                            : -0.000278 + 0.000265 * T + 0.000262 * T2;
        return (int) Math.floor(J + C - dt + 0.5 + 7 / 24.0);
    }
    private static int sec(int jd) {
        double T = (jd - 2451545.5 - 7 / 24.0) / 36525, T2 = T * T;
        double M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
        double L = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
        L += (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(D * M);
        L += (0.019993 - 0.000101 * T) * Math.sin(D * 2 * M) + 0.000290 * Math.sin(D * 3 * M);
        double o = 125.04 - 1934.136 * T;
        L = L - 0.00569 - 0.00478 * Math.sin(o * D);
        L -= 360 * Math.floor(L / 360);
        return (int) Math.floor(L / 30);
    }
    private static int month11(int y) {
        int k = (int) Math.floor((jdn(31, 12, y) - 2415021) / 29.530588853);
        int v = newMoon(k);
        return sec(v) >= 9 ? newMoon(k - 1) : v;
    }
    private static int leapOff(int a11) {
        int k = (int) Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5), i = 1, last, arc = sec(newMoon(k + 1));
        do { last = arc; i++; arc = sec(newMoon(k + i)); } while (arc != last && i < 14);
        return i - 1;
    }
    static Lunar of(int jd) {
        int y = solar(jd)[2], k = (int) Math.floor((jd - 2415021.076998695) / 29.530588853);
        int s = newMoon(k + 1), len;
        if (s > jd) { len = s - newMoon(k); s = newMoon(k); } else len = newMoon(k + 2) - s;
        if (s > jd) { len = s - newMoon(k - 1); s = newMoon(k - 1); }
        int a = month11(y), b = a, ly;
        if (a >= s) { ly = y; a = month11(y - 1); } else { ly = y + 1; b = month11(y + 1); }
        int diff = (s - a) / 29, leap = 0, m = diff + 11;
        if (b - a > 365) { int o = leapOff(a); if (diff >= o) { m = diff + 10; if (diff == o) leap = 1; } }
        if (m > 12) m -= 12;
        if (m >= 11 && diff < 4) ly--;
        return new Lunar(jd - s + 1, m, ly, leap, len);
    }
    String monthName() { return THANG[m - 1] + (leap == 1 ? " nhuận" : ""); }
    String yearName() { return CAN[(y + 6) % 10] + " " + CHI[(y + 8) % 12]; }
    static String dayName(int jd) { return CAN[(jd + 9) % 10] + " " + CHI[(jd + 1) % 12]; }

    private static final Object[][] SOL = {{1,1,"Tết Dương lịch",1},{3,2,"Thành lập Đảng",0},{14,2,"Lễ Tình nhân",0},{27,2,"Thầy thuốc Việt Nam",0},{8,3,"Quốc tế Phụ nữ",0},{26,3,"Thành lập Đoàn",0},{30,4,"Giải phóng miền Nam",1},{1,5,"Quốc tế Lao động",1},{7,5,"Chiến thắng Điện Biên Phủ",0},{19,5,"Sinh nhật Bác Hồ",0},{1,6,"Quốc tế Thiếu nhi",0},{21,6,"Báo chí Việt Nam",0},{28,6,"Gia đình Việt Nam",0},{27,7,"Thương binh Liệt sĩ",0},{19,8,"Cách mạng tháng Tám",0},{2,9,"Quốc khánh",1},{10,10,"Giải phóng Thủ đô",0},{13,10,"Doanh nhân Việt Nam",0},{20,10,"Phụ nữ Việt Nam",0},{20,11,"Nhà giáo Việt Nam",0},{24,11,"Văn hóa Việt Nam",1},{22,12,"Thành lập Quân đội",0},{24,12,"Đêm Giáng sinh",0},{25,12,"Giáng sinh",0}};
    private static final Object[][] LUN = {{1,1,"Mùng một Tết",1},{2,1,"Mùng hai Tết",1},{3,1,"Mùng ba Tết",1},{15,1,"Rằm tháng Giêng",0},{3,3,"Tết Hàn thực",0},{10,3,"Giỗ Tổ Hùng Vương",1},{15,4,"Lễ Phật đản",0},{5,5,"Tết Đoan ngọ",0},{15,7,"Lễ Vu lan",0},{15,8,"Tết Trung thu",0},{23,12,"Ông Công Ông Táo",0}};

    /** Tên ngày lễ; ngày được nghỉ có dấu '*' ở đầu. */
    static List<String> holidays(int jd) {
        List<String> r = new ArrayList<String>();
        int[] s = solar(jd); Lunar l = of(jd);
        for (Object[] h : LUN) if ((Integer) h[0] == l.d && (Integer) h[1] == l.m && l.leap == 0) r.add(((Integer) h[3] == 1 ? "*" : "") + h[2]);
        if (l.m == 12 && l.d >= 29) { Lunar n = of(jd + 1); if (n.d == 1 && n.m == 1) r.add("*Giao thừa"); }
        for (Object[] h : SOL) if ((Integer) h[0] == s[0] && (Integer) h[1] == s[1]) {
            if (s[0] == 24 && s[1] == 11 && s[2] < 2026) continue;
            r.add(((Integer) h[3] == 1 ? "*" : "") + h[2]);
        }
        return r;
    }
}
