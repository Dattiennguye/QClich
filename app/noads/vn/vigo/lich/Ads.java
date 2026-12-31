package vn.vigo.lich;

import android.app.Activity;
import android.content.Context;

/** Bản không quảng cáo, dùng khi đóng gói nhanh bằng build.sh. Bản thật ở android/src. */
final class Ads {
    static final boolean ON = false; static final long WAIT = 0; static boolean front;
    static void init(Context c) { }
    static boolean ready() { return false; }
    static boolean recent() { return false; }
    static void show(Activity a, Runnable done) { done.run(); }
    static void await(Activity a, long ms, Runnable done) { done.run(); }
}
