package vn.vigo.lich;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Display;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public final class MainActivity extends Activity {
    private WebView web; private int pending; private volatile boolean ready, add; private volatile String event, dial; private java.util.ArrayList<Sms.Msg> outbox; private int sim = -1;

    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        fastestDisplay(); int k = Store.theme(this); bars(k >= 4, Palette.T[k][0], Palette.T[k][2]); getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Palette.T[k][1]));
        pending = s == null ? getIntent().getIntExtra("jd", 0) : 0; event = s == null ? getIntent().getStringExtra("ev") : null; if (event != null) pending = 0; add = s == null && getIntent().getBooleanExtra("add", false);
        Store.upgraded(this); coldAd = s == null && Ads.ON && Store.prefs(this).contains("json"); if (Ads.ON) Ads.init(this); // lần cài đầu tiên chưa hiện quảng cáo
        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true); // chỉ bản debug, để thử tự động
        web = new WebView(this); web.setBackgroundColor(0); web.setOverScrollMode(View.OVER_SCROLL_NEVER); web.setHapticFeedbackEnabled(true);
        web.setVerticalScrollBarEnabled(false); web.setHorizontalScrollBarEnabled(false);
        WebSettings o = web.getSettings(); o.setJavaScriptEnabled(true); o.setTextZoom(100); o.setAllowContentAccess(false); o.setBlockNetworkLoads(true);
        web.setWebViewClient(new WebViewClient() { @Override @SuppressWarnings("deprecation") public boolean shouldOverrideUrlLoading(WebView v, String u) { return true; } });
        web.addJavascriptInterface(new Bridge(), "VigoLich");
        Sms.listener = sent; setContentView(web);
        web.addOnLayoutChangeListener(new View.OnLayoutChangeListener() { public void onLayoutChange(View v, int l, int t, int r, int b, int ol, int ot, int or, int ob) {
            if (r - l <= 0 || b - t <= 0) return; web.removeOnLayoutChangeListener(this); web.post(new Runnable() { public void run() { web.loadUrl("file:///android_asset/index.html"); } }); // tải trang khi đã có kích thước
        } });
    }
    /** Chọn tần số quét cao nhất (90, 120 Hz) ở cùng độ phân giải. */
    private void fastestDisplay() {
        Display d = getWindowManager().getDefaultDisplay(); Display.Mode now = d.getMode(), best = now;
        for (Display.Mode m : d.getSupportedModes()) if (m.getPhysicalWidth() == now.getPhysicalWidth() && m.getPhysicalHeight() == now.getPhysicalHeight() && m.getRefreshRate() > best.getRefreshRate()) best = m;
        WindowManager.LayoutParams p = getWindow().getAttributes(); p.preferredDisplayModeId = best.getModeId(); getWindow().setAttributes(p);
    }
    private void bars(boolean dark, int top, int bottom) {
        Window w = getWindow(); w.setStatusBarColor(top); w.setNavigationBarColor(bottom);
        w.getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | 0x10 /* LIGHT_NAVIGATION_BAR */);
    }
    /** Quảng cáo khi quay lại ứng dụng. Bỏ qua nếu vừa rời đi vì chính ứng dụng mở cuộc gọi, tin nhắn, danh bạ..., hoặc chỉ tắt rồi bật màn hình. */
    private android.media.Ringtone tone;
    private boolean coldAd, left, away; private final long born = android.os.SystemClock.elapsedRealtime();
    @Override public void startActivityForResult(Intent i, int q, Bundle o) { away = true; super.startActivityForResult(i, q, o); }
    @Override protected void onStop() { super.onStop(); left = !away && ((android.os.PowerManager) getSystemService(POWER_SERVICE)).isInteractive(); }
    private void backAd() {
        boolean back = left && ready; left = false; if (!Ads.ON || !back || Ads.recent()) return;
        if (Ads.ready()) Ads.show(this, new Runnable() { public void run() { } }); else Ads.init(this);
    }
    private void js(String code) { if (ready) web.evaluateJavascript(code, null); }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); if (i.getBooleanExtra("add", false)) { if (ready) js("vigoAdd()"); else add = true; return; } String ev = i.getStringExtra("ev"); if (ev != null) { if (ready) js("vigoEvent(" + org.json.JSONObject.quote(ev) + ")"); else event = ev; return; } int j = i.getIntExtra("jd", 0); if (j == 0) return; /* mở lại bằng biểu tượng: giữ nguyên trang đang xem */ if (ready) js("vigoDay(" + j + ")"); else pending = j; }
    @Override protected void onResume() { super.onResume(); away = false; Ads.front = true; backAd(); web.onResume(); js("vigoWake()"); Alarms.later(getApplicationContext(), null); }
    @Override protected void onPause() { Ads.front = false; web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { if (Sms.listener == sent) Sms.listener = null; web.destroy(); super.onDestroy(); }
    @Override @SuppressWarnings("deprecation") public void onBackPressed() {
        if (!ready) { super.onBackPressed(); return; }
        web.evaluateJavascript("vigoBack()", new android.webkit.ValueCallback<String>() { public void onReceiveValue(String v) { if (!"1".equals(v)) moveTaskToBack(true); } });
    }
    @Override public void onRequestPermissionsResult(int q, String[] p, int[] r) { if (q == 5) { js("vigoSms(" + (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) + ")"); return; } if (q == 4) { deliver(r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED); return; } if (q == 2) { place(r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED); return; } if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) Alarms.later(getApplicationContext(), null); }

    private final Sms.Listener sent = new Sms.Listener() { public void sent(String id, boolean ok) { js("vigoSent(" + org.json.JSONObject.quote(id) + "," + ok + ")"); } };
    /** Gửi hàng loạt; không có quyền thì báo lại để giao diện hướng dẫn mở quyền hoặc gửi lần lượt. */
    private void deliver(boolean allowed) {
        java.util.ArrayList<Sms.Msg> L = outbox; outbox = null; if (L == null) return;
        if (allowed) { Sms.send(this, L, sim); return; }
        js("vigoSent('',false)");
    }
    /** Gọi thẳng nếu đã cho quyền, nếu không thì mở bàn phím gọi đã điền sẵn số. */
    private void place(boolean direct) {
        String n = dial; dial = null; if (n == null) return; Uri u = Uri.fromParts("tel", n, null); boolean ok = false;
        if (direct) try { startActivity(new Intent(Intent.ACTION_CALL, u)); ok = true; } catch (RuntimeException ignored) { }
        if (!ok) try { startActivity(new Intent(Intent.ACTION_DIAL, u)); ok = true; } catch (RuntimeException ignored) { }
        js("vigoCalled(" + ok + ")");
    }
    @Override protected void onActivityResult(int q, int r, Intent d) {
        super.onActivityResult(q, r, d); if (q != 3 || r != RESULT_OK || d == null || d.getData() == null) return;
        android.database.Cursor c = null;
        try {
            c = getContentResolver().query(d.getData(), new String[]{"display_name", "data1"}, null, null, null);
            if (c != null && c.moveToFirst()) js("vigoContact(" + org.json.JSONObject.quote(String.valueOf(c.getString(0))) + "," + org.json.JSONObject.quote(String.valueOf(c.getString(1))) + ")");
        } catch (RuntimeException ignored) { } finally { if (c != null) c.close(); }
    }
    private void notificationSettings() {
        try { startActivity(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE", getPackageName())); } catch (RuntimeException e) { appSettings(); }
    }
    private void appSettings() { try { startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); } catch (RuntimeException ignored) { } }

    /** Hàm giao diện gọi được: window.VigoLich.* */
    private final class Bridge {
        @JavascriptInterface public String load() { return Store.json(MainActivity.this); }
        @JavascriptInterface public void save(String json) { Alarms.later(getApplicationContext(), json); }
        @JavascriptInterface public int ready() { ready = true; int j = pending; pending = 0; return j; }
        /** Rung cảm ứng của hệ thống, cùng cấu hình đã chạy tốt ở VIGO Remote. 0: tích nhẹ, 1: chạm, 2: nhấn mạnh. */
        @JavascriptInterface public void haptic(final int k) {
            runOnUiThread(new Runnable() { @SuppressWarnings("deprecation") public void run() {
                int c = k == 0 ? HapticFeedbackConstants.CLOCK_TICK : k == 2 ? HapticFeedbackConstants.LONG_PRESS : HapticFeedbackConstants.VIRTUAL_KEY, f = HapticFeedbackConstants.FLAG_IGNORE_GLOBAL_SETTING;
                if (!web.performHapticFeedback(c, f) && c != HapticFeedbackConstants.VIRTUAL_KEY) web.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY, f);
            } });
        }
        /** true nếu người dùng đã tắt rung khi chạm trong cài đặt máy. */
        @JavascriptInterface public boolean hapticOff() { return android.provider.Settings.System.getInt(getContentResolver(), android.provider.Settings.System.HAPTIC_FEEDBACK_ENABLED, 1) == 0; }
        @JavascriptInterface public void bars(final boolean dark, String a, String b) {
            final int top, bottom; try { top = android.graphics.Color.parseColor(a); bottom = android.graphics.Color.parseColor(b); } catch (RuntimeException e) { return; }
            runOnUiThread(new Runnable() { public void run() { MainActivity.this.bars(dark, top, bottom); } });
        }
        /** Màn mở có cần giữ logo để chờ quảng cáo không. */
        @JavascriptInterface public boolean adHold() { return coldAd; }
        @JavascriptInterface public void adGo() { runOnUiThread(new Runnable() { public void run() {
            if (!coldAd) { js("vigoAdDone()"); return; } coldAd = false;
            Ads.await(MainActivity.this, Math.max(Ads.WAIT, 4000 - (android.os.SystemClock.elapsedRealtime() - born)), new Runnable() { public void run() { js("vigoAdDone()"); } });
        } }); }
        @JavascriptInterface public boolean wantAdd() { boolean a = add; add = false; return a; }
        /** Dữ liệu trước lần cập nhật gần nhất, chỉ dùng khi dữ liệu hiện tại không đọc được. */
        @JavascriptInterface public String backup() { return Store.prefs(MainActivity.this).getString("json_cu", ""); }
        @JavascriptInterface public String wantEvent() { String e = event; event = null; return e == null ? "" : e; }
        @JavascriptInterface public void call(final String n) { runOnUiThread(new Runnable() { public void run() {
            dial = n; if (checkSelfPermission("android.permission.CALL_PHONE") == PackageManager.PERMISSION_GRANTED) place(true); else requestPermissions(new String[]{"android.permission.CALL_PHONE"}, 2);
        } }); }
        /** Chọn một số trong danh bạ. Hệ thống chỉ trao đúng số được chọn nên không cần quyền đọc danh bạ. */
        @JavascriptInterface public void pickContact() { runOnUiThread(new Runnable() { public void run() {
            try { startActivityForResult(new Intent(Intent.ACTION_PICK, android.provider.ContactsContract.CommonDataKinds.Phone.CONTENT_URI), 3); } catch (RuntimeException e) { js("vigoSay('Máy này không mở được danh bạ')"); }
        } }); }
        @JavascriptInterface public void sms(final String n, final String t) { runOnUiThread(new Runnable() { public void run() {
            try { startActivity(new Intent(Intent.ACTION_SENDTO, Uri.fromParts("smsto", n, null)).putExtra("sms_body", t)); } catch (RuntimeException e) { js("vigoSay('Máy này không mở được tin nhắn')"); }
        } }); }
        @JavascriptInterface public void askSms() { runOnUiThread(new Runnable() { public void run() { requestPermissions(new String[]{"android.permission.SEND_SMS"}, 5); } }); }
        @JavascriptInterface public boolean canSms() { return checkSelfPermission("android.permission.SEND_SMS") == PackageManager.PERMISSION_GRANTED; }
        /** Các SIM đang lắp: [[khe, mã SIM]...], và SIM mặc định để nhắn tin. */
        @JavascriptInterface public String sims() { return Sms.sims(); }
        @JavascriptInterface public void sendSms(String json, final int subId) {
            final java.util.ArrayList<Sms.Msg> L = new java.util.ArrayList<Sms.Msg>();
            try { org.json.JSONArray a = new org.json.JSONArray(json); for (int i = 0; i < a.length(); i++) { org.json.JSONObject o = a.getJSONObject(i); L.add(new Sms.Msg(o.getString("id"), o.getString("phone"), o.getString("text"))); } } catch (org.json.JSONException e) { return; }
            runOnUiThread(new Runnable() { public void run() {
                outbox = L; sim = subId; if (checkSelfPermission("android.permission.SEND_SMS") == PackageManager.PERMISSION_GRANTED) deliver(true); else requestPermissions(new String[]{"android.permission.SEND_SMS"}, 4);
            } });
        }
        @JavascriptInterface public void zalo(final String n, final String t) { runOnUiThread(new Runnable() { public void run() {
            ((android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(android.content.ClipData.newPlainText("Lời mời", t));
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://zalo.me/" + n))); } catch (RuntimeException e) { js("vigoSay('Không mở được Zalo')"); }
        } }); }
        @JavascriptInterface public void shareText(String t) { send(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t)); }
        @JavascriptInterface public void shareImage(String png, String t) {
            try {
                ShareFile.write(MainActivity.this, android.util.Base64.decode(png, 0)); Uri u = Uri.parse("content://" + getPackageName() + ".share/VIGO-Lich.png?" + System.currentTimeMillis());
                Intent i = new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, u).putExtra(Intent.EXTRA_TEXT, t).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(android.content.ClipData.newRawUri("VIGO Lịch", u)); send(i);
            } catch (Exception e) { shareText(t); }
        }
        private void send(final Intent i) { runOnUiThread(new Runnable() { public void run() { try { startActivity(Intent.createChooser(i, "Chia sẻ")); } catch (RuntimeException ignored) { } } }); }
        /** Lưu ảnh vào thư viện (Android 10 trở lên, không cần quyền). */
        @JavascriptInterface public boolean saveImage(String png) {
            if (Build.VERSION.SDK_INT < 29) return false;
            try {
                android.content.ContentValues v = new android.content.ContentValues(); v.put("_display_name", "VIGO-Lich-" + System.currentTimeMillis() + ".png"); v.put("mime_type", "image/png"); v.put("relative_path", "Pictures/VIGO Lịch");
                Uri u = getContentResolver().insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v); java.io.OutputStream o = getContentResolver().openOutputStream(u); o.write(android.util.Base64.decode(png, 0)); o.close(); return true;
            } catch (Exception e) { return false; }
        }
        /** Trạng thái ảnh hưởng tới thông báo, để hướng dẫn đúng máy. */
        @JavascriptInterface public String status() {
            boolean exact = true; if (Build.VERSION.SDK_INT >= 31) try { exact = (Boolean) android.app.AlarmManager.class.getMethod("canScheduleExactAlarms").invoke(getSystemService(ALARM_SERVICE)); } catch (Exception ignored) { }
            boolean battery = ((android.os.PowerManager) getSystemService(POWER_SERVICE)).isIgnoringBatteryOptimizations(getPackageName());
            return "{\"maker\":" + org.json.JSONObject.quote(Build.MANUFACTURER + " " + Build.BRAND) + ",\"notify\":" + canNotify() + ",\"exact\":" + exact + ",\"battery\":" + battery + "}";
        }
        @JavascriptInterface public void open(final String what) { runOnUiThread(new Runnable() { public void run() {
            if ("notify".equals(what)) { askNotify(); return; }
            String[][] a = "auto".equals(what) ? new String[][]{{"com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"}, {"com.coloros.safecenter", "com.coloros.safecenter.startupapp.StartupAppListActivity"}, {"com.oplus.safecenter", "com.oplus.safecenter.startupapp.view.StartupAppListActivity"}, {"com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"}, {"com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.BgStartUpManager"}} : new String[0][];
            for (String[] x : a) try { startActivity(new Intent().setClassName(x[0], x[1])); return; } catch (RuntimeException ignored) { }
            if ("battery".equals(what)) try { startActivity(new Intent("miui.intent.action.POWER_HIDE_MODE_APP_LIST")); return; } catch (RuntimeException e) { try { startActivity(new Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); return; } catch (RuntimeException ignored) { } }
            appSettings();
        } }); }
        @JavascriptInterface public boolean canNotify() { return Alarms.allowed(MainActivity.this); }
        @JavascriptInterface public void askNotify() { runOnUiThread(new Runnable() { public void run() {
            boolean asked = Store.prefs(MainActivity.this).getBoolean("asked", false);
            if (Build.VERSION.SDK_INT >= 33 && !asked) { Store.prefs(MainActivity.this).edit().putBoolean("asked", true).apply(); requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1); } else notificationSettings();
        } }); }
        /** Nghe thử âm thông báo, theo đúng mức âm lượng thông báo của máy. Trả về false nếu máy đang im lặng. */
        @JavascriptInterface public boolean play(final int s) {
            runOnUiThread(new Runnable() { public void run() { try { if (tone != null) tone.stop(); tone = android.media.RingtoneManager.getRingtone(getApplicationContext(), Alarms.sound(MainActivity.this, s)); tone.play(); } catch (RuntimeException ignored) { } } });
            android.media.AudioManager m = (android.media.AudioManager) getSystemService(AUDIO_SERVICE); return m.getRingerMode() == android.media.AudioManager.RINGER_MODE_NORMAL && m.getStreamVolume(android.media.AudioManager.STREAM_NOTIFICATION) > 0;
        }
        @JavascriptInterface public void testNotify() { int j = Store.today(); Alarms.post(getApplicationContext(), 9, Alarms.CH_EVENT, Planner.dayTitle(j), Planner.dayText(Store.config(MainActivity.this), j), j, false); }
        @JavascriptInterface public boolean pinWidget(int kind) { return kind >= 0 && kind < 3 && Widgets.requestPin(MainActivity.this, kind); }
        @JavascriptInterface public void openSettings() { runOnUiThread(new Runnable() { public void run() { appSettings(); } }); }
    }
}
