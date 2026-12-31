package vn.vigo.lich;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Typeface;
import android.os.Bundle;
import android.widget.RemoteViews;

/** Lớp nền cho ba widget; mỗi widget là một ảnh vẽ đúng kích thước ô trên màn hình chính. */
public abstract class Widgets extends AppWidgetProvider {
    public static final class Today extends Widgets { int kind() { return WidgetArt.TODAY; } }
    public static final class Month extends Widgets { int kind() { return WidgetArt.MONTH; } }
    public static final class Next extends Widgets { int kind() { return WidgetArt.NEXT; } }
    static final Class<?>[] ALL = {Today.class, Month.class, Next.class};
    private static final String MOVE = "vn.vigo.lich.MOVE";
    private static Typeface[] fonts; private static Bitmap[] icons; private static Bitmap moon;

    abstract int kind();

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { Alarms.run(c); }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { draw(c, m, id, kind()); }
    @Override public void onReceive(Context c, Intent i) {
        if (MOVE.equals(i.getAction())) {
            int id = i.getIntExtra("id", 0), by = i.getIntExtra("by", 0); String k = "off" + id;
            int v = by == 0 ? 0 : Store.prefs(c).getInt(k, 0) + by; Store.prefs(c).edit().putInt(k, v).apply();
            draw(c, AppWidgetManager.getInstance(c), id, WidgetArt.MONTH);
        } else super.onReceive(c, i);
    }
    static void updateAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c); if (m == null) return;
        for (int k = 0; k < ALL.length; k++) for (int id : m.getAppWidgetIds(new ComponentName(c, ALL[k]))) draw(c, m, id, k);
    }

    private static void draw(Context c, AppWidgetManager m, int id, int kind) {
        try {
            load(c);
            Bundle o = m.getAppWidgetOptions(id);
            int[][] def = {{155, 155}, {330, 340}, {330, 155}};
            float w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH), h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
            if (w < 40) w = def[kind][0]; if (h < 40) h = def[kind][1];
            float d = c.getResources().getDisplayMetrics().density, u = Math.min(d, (float) Math.sqrt(1100000 / (w * h)));
            Bitmap b = Bitmap.createBitmap(Math.round(w * u), Math.round(h * u), Bitmap.Config.ARGB_8888);
            int off = kind == WidgetArt.MONTH ? Store.prefs(c).getInt("off" + id, 0) : 0, jd = Store.today();
            new WidgetArt(new Canvas(b), b.getWidth(), b.getHeight(), u, Store.widgetTheme(c), Store.sunFirst(c), icons, moon, fonts[0], fonts[1], fonts[2]).draw(kind, jd, off, Store.config(c));
            RemoteViews v = new RemoteViews(c.getPackageName(), kind == WidgetArt.MONTH ? R.layout.widget_month : kind == WidgetArt.NEXT ? R.layout.widget_next : R.layout.widget);
            v.setImageViewBitmap(R.id.img, b); v.setContentDescription(R.id.img, Planner.shortDate(jd));
            v.setOnClickPendingIntent(R.id.img, PendingIntent.getActivity(c, 100 + kind, new Intent(c, MainActivity.class).setAction("widget" + kind).putExtra("jd", jd).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            if (kind == WidgetArt.MONTH) { v.setOnClickPendingIntent(R.id.prev, move(c, id, -1)); v.setOnClickPendingIntent(R.id.next, move(c, id, 1)); v.setOnClickPendingIntent(R.id.title, move(c, id, 0)); }
            if (kind != WidgetArt.TODAY) v.setOnClickPendingIntent(R.id.add, PendingIntent.getActivity(c, 90, new Intent(c, MainActivity.class).setAction("add").putExtra("add", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            m.updateAppWidget(id, v);
        } catch (RuntimeException e) { android.util.Log.e("VigoLich", "widget", e); }
    }
    private static synchronized void load(Context c) {
        if (fonts == null) fonts = new Typeface[]{Typeface.createFromAsset(c.getAssets(), "inter400.ttf"), Typeface.createFromAsset(c.getAssets(), "inter500.ttf"), Typeface.createFromAsset(c.getAssets(), "inter600.ttf")};
        if (icons == null) { Bitmap[] q = new Bitmap[Palette.ICONS]; for (int i = 0; i < q.length; i++) q[i] = asset(c, "ic/" + i + ".webp"); icons = q; } if (moon == null) moon = asset(c, "moon.webp");
    }
    /** Hình màu bên cạnh nội dung thông báo; lỗi thì thông báo vẫn hiện, chỉ thiếu hình. */
    static Bitmap note(Context c, int kind, int jd) {
        try {
            load(c); int n = Math.round(64 * Math.max(2, Math.min(4, c.getResources().getDisplayMetrics().density))); Bitmap b = Bitmap.createBitmap(n, n, Bitmap.Config.ARGB_8888);
            boolean night = kind == WidgetArt.AUTO && !WidgetArt.hasIcon(jd);
            new WidgetArt(new Canvas(b), n, n, n / 64f, night ? Palette.MOON : Store.season(c), true, icons, moon, fonts[0], fonts[1], fonts[2]).note(kind, jd); return b;
        } catch (RuntimeException e) { return null; }
    }
    private static Bitmap asset(Context c, String n) {
        try { return android.graphics.BitmapFactory.decodeStream(c.getAssets().open(n)); } catch (java.io.IOException e) { throw new RuntimeException(e); }
    }
    private static PendingIntent move(Context c, int id, int by) {
        return PendingIntent.getBroadcast(c, id * 3 + by + 1, new Intent(c, Month.class).setAction(MOVE).putExtra("id", id).putExtra("by", by), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    static boolean requestPin(Context c, int kind) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            if (!(Boolean) AppWidgetManager.class.getMethod("isRequestPinAppWidgetSupported").invoke(m)) return false;
            return (Boolean) AppWidgetManager.class.getMethod("requestPinAppWidget", ComponentName.class, Bundle.class, PendingIntent.class).invoke(m, new ComponentName(c, ALL[kind]), null, null);
        } catch (Exception e) { return false; }
    }
}
