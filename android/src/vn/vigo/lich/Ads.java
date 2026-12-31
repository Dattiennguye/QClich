package vn.vigo.lich;

import android.app.Activity;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Log;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.appopen.AppOpenAd;

/** Quảng cáo mở ứng dụng (AdMob). Mã quảng cáo nằm trong gradle.properties. Mọi hàm gọi từ luồng chính. */
final class Ads {
    static final boolean ON = true; static final long WAIT = BuildConfig.AD_WAIT;
    private static final String TAG = "VigoAds";
    private static final long LIFE = 4 * 3600000L - 60000, GAP = 30000; // quảng cáo hết hạn sau 4 giờ; không hiện lại trong 30 giây
    private static final Handler H = new Handler(Looper.getMainLooper());
    private static AppOpenAd ad; private static long at, closed = -GAP; private static boolean started, sdk, loading, showing;
    private static Runnable waiter;
    static boolean front; // ứng dụng đang ở trước mặt người dùng

    static void init(Context c) {
        final Context app = c.getApplicationContext(); if (started) { load(app); return; } started = true;
        new Thread(new Runnable() { public void run() {
            try { MobileAds.initialize(app); } catch (RuntimeException e) { Log.w(TAG, "init", e); }
            H.post(new Runnable() { public void run() { sdk = true; load(app); } });
        } }).start();
    }
    static boolean ready() { return ad != null && SystemClock.elapsedRealtime() - at < LIFE; }
    /** Vừa đóng quảng cáo, hoặc đang hiện. */
    static boolean recent() { return showing || SystemClock.elapsedRealtime() - closed < GAP; }

    private static void load(Context c) {
        if (!sdk || loading || showing || ready()) return; loading = true; ad = null;
        AppOpenAd.load(c, BuildConfig.AD_OPEN, new AdRequest.Builder().build(), new AppOpenAd.AppOpenAdLoadCallback() {
            @Override public void onAdLoaded(AppOpenAd a) { loading = false; ad = a; at = SystemClock.elapsedRealtime(); Log.i(TAG, "loaded"); wake(); }
            @Override public void onAdFailedToLoad(LoadAdError e) { loading = false; Log.i(TAG, "no ad: " + e.getCode() + " " + e.getMessage()); wake(); }
        });
    }
    private static void wake() { Runnable w = waiter; waiter = null; if (w != null) w.run(); }

    /** Chờ quảng cáo tối đa ms rồi hiện; quá giờ hoặc không có mạng thì chạy done ngay, quảng cáo tới muộn để dành cho lần mở sau. */
    static void await(final Activity a, long ms, final Runnable done) {
        if (ready()) { show(a, done); return; }
        final Runnable w = new Runnable() { public void run() { if (ready()) show(a, done); else done.run(); } }; waiter = w;
        H.postDelayed(new Runnable() { public void run() { if (waiter == w) { waiter = null; Log.i(TAG, "timeout"); done.run(); } } }, Math.max(0, ms));
        if (sdk && !loading) load(a.getApplicationContext());
    }
    static void show(Activity a, final Runnable done) {
        final Context app = a.getApplicationContext(); if (showing || !ready() || !front || a.isFinishing()) { done.run(); return; }
        final AppOpenAd x = ad; ad = null; showing = true;
        x.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override public void onAdShowedFullScreenContent() { Log.i(TAG, "shown"); }
            @Override public void onAdDismissedFullScreenContent() { end(); }
            @Override public void onAdFailedToShowFullScreenContent(AdError e) { Log.w(TAG, "show: " + e.getMessage()); end(); }
            private void end() { showing = false; closed = SystemClock.elapsedRealtime(); Log.i(TAG, "closed"); done.run(); load(app); }
        });
        x.show(a);
    }
}
