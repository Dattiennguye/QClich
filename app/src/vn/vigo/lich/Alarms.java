package vn.vigo.lich;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import java.util.List;

/** Một báo thức duy nhất cho mốc kế tiếp; khi reo thì gửi mọi nhắc đã tới hạn rồi hẹn mốc sau. */
public final class Alarms extends BroadcastReceiver {
    static final String TICK = "vn.vigo.lich.TICK", CH_DAY = "day", CH_EVENT = "event", CH_PIN = "pin";
    private static final int LATE = 720; // máy tắt nguồn vẫn báo bù trong 12 giờ

    @Override public void onReceive(Context c, Intent i) {
        String a = i == null ? null : i.getAction();
        if (Intent.ACTION_TIME_CHANGED.equals(a) || Intent.ACTION_TIMEZONE_CHANGED.equals(a)) Store.prefs(c).edit().putLong("last", Store.now()).apply();
        run(c);
    }

    private static final java.util.concurrent.ExecutorService BG = java.util.concurrent.Executors.newSingleThreadExecutor();
    /** Chạy ngoài luồng giao diện để không làm khựng chuyển động. json khác null: lưu dữ liệu mới. */
    static void later(final Context c, final String json) {
        BG.execute(new Runnable() { public void run() {
            Alarms.run(c); if (json == null) return;
            // Mốc hiện tại đã chốt ở trên, nên sự kiện mới không báo bù cho giờ đã qua.
            Store.prefs(c).edit().putString("json", json).putLong("last", Store.now()).commit(); Alarms.run(c);
        } });
    }

    static synchronized void run(Context c) {
        long now = Store.now(), last = Store.prefs(c).getLong("last", now);
        if (last > now) last = now;
        Planner.Config cfg = Store.config(c);
        if (last < now) for (Planner.Hit h : Planner.between(cfg, Math.max(last, now - LATE), now)) {
            if (h.key.equals("daily") && h.jd != now / 1440) continue;
            post(c, h.key.hashCode(), h.event ? CH_EVENT : CH_DAY, h.title, h.text, h.jd, false, h.event ? h.key.substring(3) : null, !h.event ? WidgetArt.AUTO : gio(cfg, h.key.substring(3)) ? WidgetArt.GIO : WidgetArt.EVENT);
        }
        Store.prefs(c).edit().putLong("last", now).apply();
        pin(c); Widgets.updateAll(c); schedule(c, Planner.next(cfg, now));
    }

    static void pin(Context c) {
        int id = 7;
        if (!Store.pinned(c)) { manager(c).cancel(id); return; }
        int jd = Store.today(); Lunar l = Lunar.of(jd); List<String> h = Lunar.holidays(jd);
        post(c, id, CH_PIN, "Âm lịch " + l.d + " tháng " + l.monthName() + ", năm " + l.yearName(),
                Planner.dayTitle(jd) + ", ngày " + Lunar.dayName(jd) + (h.isEmpty() ? "" : "\n" + h.get(0).replace("*", "")), jd, true);
    }

    private static void schedule(Context c, long at) {
        AlarmManager m = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent p = PendingIntent.getBroadcast(c, 1, new Intent(c, Alarms.class).setAction(TICK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        long t = Store.millis(at);
        try { m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p); }
        catch (SecurityException e) { m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p); }
    }

    static NotificationManager manager(Context c) { return (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE); }

    static void post(Context c, int id, String channel, String title, String text, int jd, boolean ongoing) { post(c, id, channel, title, text, jd, ongoing, null, WidgetArt.AUTO); }
    private static boolean gio(Planner.Config cfg, String id) { for (Planner.Event e : cfg.events) if (e.id.equals(id)) return e.gio; return false; }
    static void post(Context c, int id, String channel, String title, String text, int jd, boolean ongoing, String ev, int art) {
        channels(c);
        Intent i = new Intent(c, MainActivity.class).setAction(ev == null ? "day" + jd : "ev" + ev).putExtra("jd", jd).putExtra("ev", ev).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        String line = text.indexOf('\n') < 0 ? text : text.substring(0, text.indexOf('\n'));
        Notification.Builder b = new Notification.Builder(c).setSmallIcon(art == WidgetArt.GIO ? R.drawable.ic_candle : art == WidgetArt.EVENT ? R.drawable.ic_bell : R.drawable.ic_note).setContentTitle(title).setContentText(line)
                .setStyle(new Notification.BigTextStyle().bigText(text)).setLargeIcon(Widgets.note(c, art, jd)).setColor(Palette.T[Store.season(c)][13]).setAutoCancel(!ongoing).setOngoing(ongoing).setOnlyAlertOnce(ongoing).setShowWhen(!ongoing)
                .setCategory(ongoing ? Notification.CATEGORY_STATUS : Notification.CATEGORY_REMINDER)
                .setContentIntent(PendingIntent.getActivity(c, 2, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        try {
            if (Build.VERSION.SDK_INT >= 26) Notification.Builder.class.getMethod("setChannelId", String.class).invoke(b, channel.equals(CH_PIN) ? CH_PIN : channel + "_s" + Store.sound(c));
            manager(c).notify(id, b.build());
        } catch (Exception ignored) { }
    }

    /* Kênh thông báo có từ API 26, gọi qua reflection vì thư viện biên dịch là API 23. */
    private static void channels(Context c) { ringing(c, CH_EVENT, "Nhắc sự kiện", 4); ringing(c, CH_DAY, "Lịch hằng ngày, rằm và ngày lễ", 3); channel(c, CH_PIN, "Ngày âm trên thanh thông báo", 2); }
    static android.net.Uri sound(Context c, int s) {
        return s == 0 ? android.provider.Settings.System.DEFAULT_NOTIFICATION_URI : android.net.Uri.parse("android.resource://" + c.getPackageName() + "/" + (s == 1 ? R.raw.am_1 : s == 2 ? R.raw.am_2 : s == 3 ? R.raw.am_3 : R.raw.am_4));
    }
    /** Android khóa âm của kênh sau khi tạo, nên mỗi âm là một kênh riêng; kênh cũ bị xóa, mức ưu tiên người dùng đã chỉnh được giữ lại. */
    private static void ringing(Context c, String base, String name, int level) {
        if (Build.VERSION.SDK_INT < 26) return; int s = Store.sound(c); String id = base + "_s" + s; NotificationManager m = manager(c);
        try {
            Class<?> k = Class.forName("android.app.NotificationChannel"); java.lang.reflect.Method get = NotificationManager.class.getMethod("getNotificationChannel", String.class), del = NotificationManager.class.getMethod("deleteNotificationChannel", String.class);
            if (get.invoke(m, id) != null) return;
            String[] old = {base, base + "_s0", base + "_s1", base + "_s2", base + "_s3", base + "_s4"}; int keep = level;
            for (String o : old) { Object q = o.equals(id) ? null : get.invoke(m, o); if (q != null) { keep = Math.min(level, (Integer) k.getMethod("getImportance").invoke(q)); del.invoke(m, o); } }
            Object o = k.getConstructor(String.class, CharSequence.class, int.class).newInstance(id, name, keep);
            k.getMethod("setSound", android.net.Uri.class, android.media.AudioAttributes.class).invoke(o, sound(c, s), new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION).setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
            k.getMethod("enableVibration", boolean.class).invoke(o, true); k.getMethod("setVibrationPattern", long[].class).invoke(o, new Object[]{new long[]{0, 35, 110, 55}});
            NotificationManager.class.getMethod("createNotificationChannel", k).invoke(m, o);
        } catch (Exception ignored) { }
    }
    private static void channel(Context c, String id, String name, int level) {
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            Class<?> k = Class.forName("android.app.NotificationChannel");
            Object o = k.getConstructor(String.class, CharSequence.class, int.class).newInstance(id, name, level);
            if (level == 2) k.getMethod("setShowBadge", boolean.class).invoke(o, false);
            NotificationManager.class.getMethod("createNotificationChannel", k).invoke(manager(c), o);
        } catch (Exception ignored) { }
    }
    static boolean allowed(Context c) {
        try { return (Boolean) NotificationManager.class.getMethod("areNotificationsEnabled").invoke(manager(c)); } catch (Exception e) { return true; }
    }
}
