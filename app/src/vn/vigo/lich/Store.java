package vn.vigo.lich;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import java.util.Calendar;
import org.json.JSONArray;
import org.json.JSONObject;

/** Dữ liệu dùng chung giữa giao diện, thông báo và widget. */
final class Store {
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("lich", Context.MODE_PRIVATE); }
    static String json(Context c) { return prefs(c).getString("json", ""); }
    private static JSONObject cfg(Context c) {
        try { JSONObject o = new JSONObject(json(c)).optJSONObject("cfg"); return o == null ? new JSONObject() : o; } catch (Exception e) { return new JSONObject(); }
    }
    static Planner.Config config(Context c) {
        Planner.Config r = new Planner.Config(); JSONObject o = cfg(c);
        r.daily = o.optBoolean("daily", true); r.ram = o.optBoolean("ram", true); r.holiday = o.optBoolean("holiday", true); r.dailyMin = o.optInt("dailyMin", 420);
        try {
            JSONArray a = new JSONObject(json(c)).optJSONArray("events");
            for (int i = 0; a != null && i < a.length(); i++) {
                JSONObject x = a.optJSONObject(i); if (x == null || x.optInt("jd") == 0) continue;
                Planner.Event e = new Planner.Event();
                e.id = x.optString("id"); e.title = x.optString("title"); e.note = x.optString("note"); e.lunar = "l".equals(x.optString("cal"));
                e.rep = (x.optString("rep", "n") + "n").charAt(0); e.jd = x.optInt("jd"); e.min = x.optInt("min", -1); JSONArray q = x.optJSONArray("leads"); int n = q == null ? (x.optInt("lead", 0) < 0 ? 0 : 1) : q.length();
                e.leads = new int[n]; for (int k = 0; k < n; k++) e.leads[k] = q == null ? x.optInt("lead", 0) : q.optInt(k);
                e.gio = "g".equals(x.optString("kind")); e.noYear = x.optJSONArray("dm") != null;
                JSONArray g = x.optJSONArray("guests"); JSONObject v = x.optJSONObject("inv"); e.guests = g == null ? 0 : g.length();
                if (v != null && g != null) for (java.util.Iterator<String> it = v.keys(); it.hasNext(); ) {
                    String day = it.next(); JSONObject m = v.optJSONObject(day); int ok = 0;
                    for (int k = 0; m != null && k < g.length(); k++) { JSONObject s = m.optJSONObject(g.getJSONObject(k).optString("id")); int st = s == null ? 0 : s.optInt("s"); if (st == 1 || st == 3 || st == 4 || s != null && s.optInt("m") == 1) ok++; }
                    e.done.put(Integer.parseInt(day), ok);
                }
                r.events.add(e);
            }
        } catch (Exception ignored) { }
        return r;
    }
    static boolean pinned(Context c) { return cfg(c).optBoolean("pin", false); }
    static boolean sunFirst(Context c) { return cfg(c).optBoolean("sun", false); }
    static boolean dark(Context c) {
        JSONObject o = cfg(c);
        if (!o.optBoolean("v2", false)) return false;
        if (o.optBoolean("auto", false)) return (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        return "dark".equals(o.optString("theme"));
    }
    /** Chỉ số bảng màu: 0-3 là xuân hạ thu đông, 4-7 là bản nền tối, 8 là mặt trăng khi xem lịch âm. */
    static int theme(Context c) {
        JSONObject o = cfg(c); return o.optInt("mode", 0) == 1 && !o.optBoolean("keep", false) ? Palette.MOON : season(o) + (dark(c) ? 4 : 0);
    }
    /** Sau mỗi lần cập nhật ứng dụng, giữ một bản sao dữ liệu của phiên bản trước để phòng hờ. */
    static void upgraded(Context c) {
        try { int v = c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionCode; SharedPreferences p = prefs(c); if (p.getInt("ver", 0) == v) return; String j = p.getString("json", null); SharedPreferences.Editor e = p.edit().putInt("ver", v); if (j != null) e.putString("json_cu", j); e.commit(); } catch (Exception ignored) { }
    }
    /** Âm thông báo: 4 trong trẻo (âm Dat chọn, mặc định), 1 pha lê, 2 đàn tranh, 3 chuông ngân, 0 âm mặc định của máy. */
    static int sound(Context c) { int s = cfg(c).optInt("snd", 4); return s < 0 || s > 4 ? 4 : s; }
    static int season(Context c) { return season(cfg(c)); }
    private static int season(JSONObject o) { int s = o.optInt("season", 0); return s > 0 && s < 5 ? s - 1 : (Lunar.solar(today())[1] + 10) % 12 / 3; }
    /** Bảng màu riêng của widget. wtheme 0: theo ứng dụng, 1: luôn sáng, 2: luôn tối, 3: theo hệ thống. */
    static int widgetTheme(Context c) {
        JSONObject o = cfg(c); int w = o.optInt("wtheme", 0); if (w == 0) return theme(c);
        boolean d = w == 2 || w == 3 && (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        return d && theme(c) == Palette.MOON ? Palette.MOON : season(o) + (d ? 4 : 0);
    }
    static int today() { Calendar k = Calendar.getInstance(); return Lunar.jdn(k.get(Calendar.DAY_OF_MONTH), k.get(Calendar.MONTH) + 1, k.get(Calendar.YEAR)); }
    /** Phút tuyệt đối theo giờ địa phương. */
    static long now() { Calendar k = Calendar.getInstance(); return (long) today() * 1440 + k.get(Calendar.HOUR_OF_DAY) * 60 + k.get(Calendar.MINUTE); }
    static long millis(long abs) {
        int[] s = Lunar.solar((int) (abs / 1440)); int m = (int) (abs % 1440);
        Calendar k = Calendar.getInstance(); k.clear(); k.set(s[2], s[1] - 1, s[0], m / 60, m % 60, 0); return k.getTimeInMillis();
    }
}
