package vn.vigo.lich;

import java.util.ArrayList;
import java.util.List;

/** Tính các mốc nhắc. Thuần Java, không phụ thuộc Android, để kiểm thử được. */
final class Planner {
    static final class Event {
        String id = "", title = "", note = "";
        boolean lunar, gio, noYear; char rep = 'n';
        int guests; java.util.Map<Integer, Integer> done = new java.util.HashMap<Integer, Integer>(); // số người cần mời; số đã liên hệ theo ngày tổ chức
        int jd, min = -1; int[] leads = {}; // min < 0: cả ngày; leads: các mức nhắc trước, đơn vị phút
    }
    static final class Config {
        boolean daily = true, ram = true, holiday = true;
        int dailyMin = 7 * 60, eveMin = 18 * 60;
        List<Event> events = new ArrayList<Event>();
    }
    static final class Hit {
        final long at; final String key, title, text; final int jd; final boolean event;
        Hit(long at, String key, String title, String text, int jd, boolean event) { this.at = at; this.key = key; this.title = title; this.text = text; this.jd = jd; this.event = event; }
    }
    static final int ALLDAY = 8 * 60, DAY = 1440;

    static boolean occurs(Event e, int jd) {
        if (jd < e.jd) return false;
        if (jd == e.jd) return !e.gio;
        if (e.rep == 'n') return false;
        if (e.rep == 'd') return true;
        if (e.rep == 'w') return (jd - e.jd) % 7 == 0;
        if (e.lunar) {
            Lunar a = Lunar.of(e.jd), b = Lunar.of(jd);
            return b.leap == 0 && Math.min(a.d, b.len) == b.d && (e.rep == 'm' || a.m == b.m);
        }
        int[] a = Lunar.solar(e.jd), b = Lunar.solar(jd);
        return (e.rep != 'y' || a[1] == b[1]) && Math.min(a[0], Lunar.mdays(b[1], b[2])) == b[0];
    }

    /** Các mốc nhắc nằm trong (from, to], tính bằng "phút tuyệt đối" = jd * 1440 + phút trong ngày. */
    static List<Hit> between(Config c, long from, long to) {
        List<Hit> r = new ArrayList<Hit>();
        int a = (int) (from / DAY), b = (int) (to / DAY);
        for (int jd = a; jd <= b; jd++) {
            if (c.daily) add(r, from, to, (long) jd * DAY + c.dailyMin, "daily", dayTitle(jd), dayText(c, jd), jd, false);
            if (c.ram) {
                Lunar t = Lunar.of(jd + 1);
                if (t.d == 1 || t.d == 15) add(r, from, to, (long) jd * DAY + c.eveMin, "ram",
                        t.d == 1 ? "Ngày mai là mùng một tháng " + t.monthName() : "Ngày mai là rằm tháng " + t.monthName(),
                        shortDate(jd + 1), jd + 1, false);
            }
            if (c.holiday) {
                List<String> h = Lunar.holidays(jd + 1);
                if (!h.isEmpty()) add(r, from, to, (long) jd * DAY + c.eveMin, "holiday", "Ngày mai: " + h.get(0).replace("*", ""),
                        shortDate(jd + 1) + (h.get(0).startsWith("*") ? ". Ngày nghỉ lễ." : ""), jd + 1, false);
            }
        }
        for (Event e : c.events) {
            int m = e.min < 0 ? ALLDAY : e.min;
            for (int lead : e.leads) {
                int j0 = Math.max(e.jd, (int) ((from + lead - m) / DAY)), j1 = (int) ((to + lead - m) / DAY);
                for (int jd = j0; jd <= j1; jd++) if (occurs(e, jd))
                    add(r, from, to, (long) jd * DAY + m - lead, "ev:" + e.id, e.title, ahead(lead) + eventText(e, jd) + invites(e, jd), jd, true);
            }
        }
        return r;
    }
    private static void add(List<Hit> r, long from, long to, long at, String key, String t, String x, int jd, boolean ev) {
        if (at > from && at <= to) r.add(new Hit(at, key, t, x, jd, ev));
    }
    /** Mốc kế tiếp sau from (luôn có, vì nửa đêm nào cũng cần làm mới widget). */
    static long next(Config c, long from) {
        long mid = (from / DAY + 1) * DAY, best = mid;
        for (Hit h : between(c, from, mid)) best = Math.min(best, h.at);
        return best;
    }
    static String hm(int min) { return String.format("%02d:%02d", min / 60, min % 60); }
    static String shortDate(int jd) {
        int[] s = Lunar.solar(jd); Lunar l = Lunar.of(jd);
        return Lunar.THU[Lunar.dow(jd)] + " " + s[0] + "/" + s[1] + ", âm lịch " + l.d + "/" + l.m + (l.leap == 1 ? " nhuận" : "");
    }
    static String dayTitle(int jd) { int[] s = Lunar.solar(jd); return Lunar.THU[Lunar.dow(jd)] + ", " + s[0] + " tháng " + s[1]; }
    static String dayText(Config c, int jd) {
        Lunar l = Lunar.of(jd);
        StringBuilder b = new StringBuilder("Âm lịch: " + l.d + " tháng " + l.monthName() + ", ngày " + Lunar.dayName(jd));
        for (String h : Lunar.holidays(jd)) b.append("\n").append(h.replace("*", ""));
        for (Event e : c.events) if (occurs(e, jd)) b.append("\n").append(e.min < 0 ? "" : hm(e.min) + "  ").append(e.title);
        return b.toString();
    }
    private static String ahead(int m) { return m == 0 ? "" : "Còn " + (m % 10080 == 0 ? m / 10080 + " tuần" : m % DAY == 0 ? m / DAY + " ngày" : m % 60 == 0 ? m / 60 + " giờ" : m + " phút") + ". "; }
    private static String invites(Event e, int jd) {
        if (e.guests == 0) return ""; Integer d = e.done.get(jd); int left = e.guests - (d == null ? 0 : d);
        return left > 0 ? "\nCòn " + left + " trong " + e.guests + " người cần gọi mời." : "\nĐã liên hệ đủ " + e.guests + " người.";
    }
    /** Lần giỗ thứ mấy, rỗng nếu không biết năm mất. */
    static String nth(Event e, int jd) {
        if (!e.gio || e.noYear || e.rep != 'y') return "";
        int n = e.lunar ? Lunar.of(jd).y - Lunar.of(e.jd).y : Lunar.solar(jd)[2] - Lunar.solar(e.jd)[2];
        return n < 1 ? "" : n == 1 ? ", giỗ đầu" : n == 2 ? ", giỗ hết" : ", giỗ lần thứ " + n;
    }
    static String eventText(Event e, int jd) {
        return (e.min < 0 ? "" : hm(e.min) + ", ") + shortDate(jd) + nth(e, jd) + (e.note.length() > 0 ? "\n" + e.note : "");
    }
}
