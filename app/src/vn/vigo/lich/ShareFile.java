package vn.vigo.lich;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;

/** Chỉ cho ứng dụng người dùng chọn đọc đúng một ảnh vừa chia sẻ. */
public final class ShareFile extends ContentProvider {
    private static File file(Context c) { return new File(c.getCacheDir(), "share.png"); }
    static void write(Context c, byte[] b) throws IOException { FileOutputStream o = new FileOutputStream(file(c)); try { o.write(b); } finally { o.close(); } }
    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return "image/png"; }
    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        if (!"r".equals(mode)) throw new FileNotFoundException("chỉ đọc"); return ParcelFileDescriptor.open(file(getContext()), ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
        MatrixCursor c = new MatrixCursor(new String[]{"_display_name", "_size"}); c.addRow(new Object[]{"VIGO-Lich.png", file(getContext()).length()}); return c;
    }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
