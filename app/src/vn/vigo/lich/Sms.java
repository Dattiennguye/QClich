package vn.vigo.lich;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.telephony.SmsManager;
import java.util.ArrayDeque;
import java.util.ArrayList;

/** Gửi lần lượt từng tin SMS, xong tin này mới tới tin sau. Mọi việc chạy trên luồng chính. */
public final class Sms extends BroadcastReceiver {
    interface Listener { void sent(String id, boolean ok); }
    static final class Msg { final String id, phone, text; Msg(String id, String phone, String text) { this.id = id; this.phone = phone; this.text = text; } }
    private static final int WAIT = 60000; // mạng không trả lời sau 1 phút thì coi là không gửi được
    private static final Handler H = new Handler(Looper.getMainLooper());
    private static final ArrayDeque<Msg> Q = new ArrayDeque<Msg>();
    private static Msg now; private static int left, seq; private static boolean ok;
    static Listener listener;

    /** Mã SIM ở một khe, -1 nếu trống. Android 14 trở lên đọc được mà không cần thêm quyền. */
    private static int slot(int i) { try { return (Integer) Class.forName("android.telephony.SubscriptionManager").getMethod("getSubscriptionId", int.class).invoke(null, i); } catch (Exception e) { return -1; } }
    private static int preset(String m) { try { return (Integer) Class.forName("android.telephony.SubscriptionManager").getMethod(m).invoke(null); } catch (Exception e) { return -1; } }
    static String sims() {
        StringBuilder b = new StringBuilder("{\"sims\":["); int n = 0; for (int i = 0; i < 2; i++) { int s = slot(i); if (s >= 0 && s < Integer.MAX_VALUE) b.append(n++ > 0 ? "," : "").append("[").append(i + 1).append(",").append(s).append("]"); }
        return b.append("],\"def\":").append(preset("getDefaultSmsSubscriptionId")).append("}").toString();
    }
    /** Máy hai SIM để "luôn hỏi" thì không có SIM nhắn tin mặc định, phải tự chỉ định, nếu không tin sẽ lỗi. */
    private static SmsManager manager() {
        int s = sub; if (s < 0) s = preset("getDefaultSmsSubscriptionId"); if (s < 0) s = slot(0); if (s < 0) s = slot(1); if (s < 0) s = preset("getDefaultSubscriptionId");
        return s < 0 || s == Integer.MAX_VALUE ? SmsManager.getDefault() : SmsManager.getSmsManagerForSubscriptionId(s);
    }
    private static int sub = -1;
    static void send(Context c, ArrayList<Msg> list, int subId) { sub = subId; Q.addAll(list); if (now == null) next(c.getApplicationContext()); }

    private static void next(final Context c) {
        now = Q.poll(); if (now == null) return;
        final int n = ++seq; ok = true; left = 1;
        try {
            SmsManager m = manager(); ArrayList<String> parts = m.divideMessage(now.text); ArrayList<PendingIntent> back = new ArrayList<PendingIntent>(); left = parts.size();
            for (int i = 0; i < parts.size(); i++) back.add(PendingIntent.getBroadcast(c, i, new Intent(c, Sms.class).setData(Uri.parse("vigo:" + System.nanoTime() + "/" + i)).putExtra("n", n), PendingIntent.FLAG_ONE_SHOT | PendingIntent.FLAG_IMMUTABLE));
            if (parts.size() == 1) m.sendTextMessage(now.phone, null, now.text, back.get(0), null); else m.sendMultipartTextMessage(now.phone, null, parts, back, null);
            H.postDelayed(new Runnable() { public void run() { if (now != null && seq == n) finish(c, false); } }, WAIT);
        } catch (RuntimeException e) { H.post(new Runnable() { public void run() { if (now != null && seq == n) finish(c, false); } }); }
    }
    private static void finish(final Context c, boolean good) {
        Msg m = now; now = null; seq++; if (listener != null) listener.sent(m.id, good);
        H.postDelayed(new Runnable() { public void run() { if (now == null) next(c); } }, 700);
    }
    @Override public void onReceive(Context c, Intent i) {
        if (now == null || i.getIntExtra("n", -1) != seq) return;
        ok &= getResultCode() == Activity.RESULT_OK; if (--left <= 0) finish(c.getApplicationContext(), ok);
    }
}
