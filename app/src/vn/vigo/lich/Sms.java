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

    static void send(Context c, ArrayList<Msg> list) { Q.addAll(list); if (now == null) next(c.getApplicationContext()); }

    private static void next(final Context c) {
        now = Q.poll(); if (now == null) return;
        final int n = ++seq; ok = true; left = 1;
        try {
            SmsManager m = SmsManager.getDefault(); ArrayList<String> parts = m.divideMessage(now.text); ArrayList<PendingIntent> back = new ArrayList<PendingIntent>(); left = parts.size();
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
