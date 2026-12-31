package vn.vigo.lich;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

/** Vẽ mặt widget cùng chất liệu kính với ứng dụng. u = số pixel cho 1dp. */
final class WidgetArt {
    static final int TODAY = 0, MONTH = 1, NEXT = 2;
    private final Canvas c; private final float w, h, u; private final boolean dark, sunFirst; private final Typeface reg, med, bold;
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final int[] hill; private final Bitmap[] icons; private final Bitmap moonPic;
    private final int accent, b1, b2, b3, ink, mut, t1, t2, red, hot1, hot2, l1, l2, l3;

    WidgetArt(Canvas c, float w, float h, float u, int theme, boolean sunFirst, Bitmap[] icons, Bitmap moonPic, Typeface reg, Typeface med, Typeface bold) {
        this.c = c; this.w = w; this.h = h; this.u = u; this.dark = theme >= 4; this.icons = icons; this.moonPic = moonPic; this.sunFirst = sunFirst; this.reg = reg; this.med = med; this.bold = bold;
        int[] q = Palette.T[theme];
        b1 = q[0]; b2 = q[1]; b3 = q[2]; ink = q[3]; mut = q[4]; t1 = q[5]; t2 = q[6]; red = q[7]; hot1 = q[8]; hot2 = q[9]; l1 = q[10]; l2 = q[11]; l3 = q[12]; accent = q[13]; hill = new int[]{q[14], q[15], q[16]};
    }

    private static int alpha(int color, float a) { return (color & 0xffffff) | (Math.round(255 * a) << 24); }
    private void fill(int color) { p.setShader(null); p.setStyle(Paint.Style.FILL); p.setColor(color); }
    private void grad(float y0, float y1, int[] col, float[] pos) { fill(0xff000000); p.setShader(new LinearGradient(0, y0, 0, y1, col, pos, Shader.TileMode.CLAMP)); }
    private void round(RectF r, float rad) { c.drawRoundRect(r, rad, rad, p); }
    /** Quầng mềm: nhiều lớp mỏng chồng nhau. */
    private void soft(RectF r, float rad, float spread, float dy, int color, float a) {
        int n = 14; fill(alpha(color, a / n));
        for (int i = 0; i < n; i++) { float e = spread * (i + .5f) / n; round(new RectF(r.left - e, r.top - e + dy, r.right + e, r.bottom + e + dy), rad + e); }
    }
    private void stroke(RectF r, float rad, float sw, int top, int bottom) {
        p.setShader(new LinearGradient(0, r.top, 0, r.bottom, new int[]{top, alpha(top, .12f), bottom}, new float[]{0, .5f, 1}, Shader.TileMode.CLAMP));
        p.setColor(0xff000000); p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(sw);
        round(new RectF(r.left + sw / 2, r.top + sw / 2, r.right - sw / 2, r.bottom - sw / 2), rad - sw / 2); fill(ink);
    }
    private float text(String s, float x, float y, float size, Typeface f, int color, int align) {
        fill(color); p.setTypeface(f); p.setTextSize(size); float tw = p.measureText(s);
        c.drawText(s, align == 0 ? x : align == 1 ? x - tw / 2 : x - tw, y, p); return tw;
    }
    private void hot(String s, float x, float y, float size, int align) {
        fill(0xff000000); p.setTypeface(bold); p.setTextSize(size); float tw = p.measureText(s), l = align == 0 ? x : x - tw / 2;
        p.setShader(new LinearGradient(l, y - size * .75f, l + tw, y, hot1, hot2, Shader.TileMode.CLAMP)); c.drawText(s, l, y, p); p.setShader(null);
    }
    private String fit(String s, float max, float size, Typeface f) {
        p.setTypeface(f); p.setTextSize(size); if (p.measureText(s) <= max) return s;
        int n = s.length(); while (n > 1 && p.measureText(s.substring(0, n) + "…") > max) n--; return s.substring(0, n).trim() + "…";
    }
    private void base() {
        RectF r = new RectF(0, 0, w, h); float rad = 24 * u;
        grad(0, h, new int[]{b1, b2, b3}, new float[]{0, .55f, 1}); round(r, rad); stroke(r, rad, 1.2f * u, alpha(0xffffffff, dark ? .4f : .95f), alpha(0xffffffff, .1f));
    }
    private void track(RectF r) {
        float rad = r.height() / 2;
        soft(r, rad, 13 * u, 9 * u, dark ? 0xff0c0706 : accent, dark ? .5f : .42f); soft(r, rad, 9 * u, 1.5f * u, 0xffffffff, dark ? .16f : .8f);
        grad(r.top, r.bottom, new int[]{t1, t2}, null); round(r, rad); stroke(r, rad, 1.3f * u, alpha(0xffffffff, dark ? .6f : 1), dark ? 0x70000000 : alpha(accent, .36f));
    }
    /** Thấu kính tại (x, y); thanh r nhìn xuyên qua kính, loe ra ở phía còn thanh. */
    private void lens(float x, float y, float lw, float lh, RectF r, boolean left, boolean right) {
        RectF o = new RectF(x - lw / 2, y - lh / 2, x + lw / 2, y + lh / 2); float rad = lw / 2;
        soft(o, rad, 9 * u, 8 * u, dark ? 0xff0c0706 : accent, dark ? .5f : .46f);
        grad(o.top, o.bottom, new int[]{l1, l2, l3}, new float[]{0, .46f, 1}); round(o, rad);
        c.save(); Path clip = new Path(); clip.addRoundRect(o, rad, rad, Path.Direction.CW); c.clipPath(clip);
        grad(r.top, r.bottom, new int[]{t1, t2}, null); round(r, r.height() / 2);
        float hh = r.height() / 2, dy = Math.max(0, hh - (lh / 2 - rad)), bx = (float) Math.sqrt(Math.max(0, rad * rad - dy * dy)), q = Math.min(rad * .42f, lh / 2 - hh);
        stroke(r, r.height() / 2, 1.1f * u, alpha(0xffffffff, dark ? .5f : .95f), dark ? 0x60000000 : alpha(accent, .3f));
        if (right) { flare(x + bx + u, r.top, q, 1, -1, t1, 0xffffa45c); flare(x + bx + u, r.bottom, q, 1, 1, t2, 0xff6fb4ff); }
        if (left) { flare(x - bx - u, r.top, q, -1, -1, t1, 0xff6fb4ff); flare(x - bx - u, r.bottom, q, -1, 1, t2, 0xffffa45c); }
        c.restore(); if (!dark) { p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(.8f * u); p.setColor(alpha(accent, .4f)); round(o, rad); fill(ink); } stroke(o, rad, 1.3f * u, alpha(0xffffffff, dark ? .55f : .95f), alpha(0xffffffff, dark ? .5f : .95f));
    }
    private void flare(float x, float y, float q, int sx, int sy, int col, int tint) {
        float cx = x - sx * q, cy = y + sy * q; Path f = new Path(); RectF a = new RectF(cx - q, cy - q, cx + q, cy + q);
        float s0 = sy < 0 ? 90 : 270, sw = sx * -sy > 0 ? -90 : 90;
        f.moveTo(cx, y - sy * 3 * u); f.lineTo(cx, y); f.arcTo(a, s0, sw); f.lineTo(x + sx * 6 * u, cy); f.lineTo(x + sx * 6 * u, y - sy * 3 * u); f.close();
        fill(col); c.drawPath(f, p); p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(1.1f * u); p.setColor(alpha(0xffffffff, dark ? .5f : 1)); c.drawArc(a, s0, sw, false, p);
        p.setStrokeWidth(.8f * u); p.setColor(alpha(tint, .85f)); a = new RectF(a.left + u, a.top + u, a.right - u, a.bottom - u); c.drawArc(a, s0 + sw * .45f, sw * .5f, false, p); fill(ink);
    }
    private void moon(float x, float y, float r, Lunar l) {
        // Tô sáng từng điểm theo hướng nắng, ranh giới sáng tối chuyển dần
        int n = Math.max(64, Math.min(200, Math.round(r * 2))); double a = 2 * Math.PI * (l.d - .5) / l.len, S = Math.sin(a), K = Math.cos(a), w = .06 + .46 * Math.abs(S), o = .03 - Math.signum(K) * Math.max(0, .3 - Math.abs(S));
        Bitmap s = Bitmap.createScaledBitmap(moonPic, n, n, true); int[] q = new int[n * n]; s.getPixels(q, 0, n, 0, 0, n, n);
        for (int i = 0; i < q.length; i++) {
            double px = (i % n + .5) / n * 2 - 1, py = (i / n + .5) / n * 2 - 1, d = Math.sqrt(px * px + py * py); if (d > 1) { px /= d; py /= d; }
            double z = Math.sqrt(Math.max(0, 1 - px * px - py * py)), t = Math.max(0, Math.min(1, (px * S - z * K + o) / w)); t = .06 + .94 * t * t * (3 - 2 * t); int v = q[i];
            q[i] = v & 0xff000000 | (int) (9 + ((v >> 16 & 255) - 9) * t) << 16 | (int) (12 + ((v >> 8 & 255) - 12) * t) << 8 | (int) (28 + ((v & 255) - 28) * t);
        }
        fill(0xff000000); p.setFilterBitmap(true); c.drawBitmap(Bitmap.createBitmap(q, n, n, Bitmap.Config.ARGB_8888), new Rect(0, 0, n, n), new RectF(x - r, y - r, x + r, y + r), p);
        p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(.8f * u); p.setColor(0x88ffffff); c.drawCircle(x, y, r, p); fill(ink);
    }

    void draw(int kind, int today, int offset, Planner.Config cfg) {
        base(); Path edge = new Path(); edge.addRoundRect(new RectF(u, u, w - u, h - u), 23 * u, 23 * u, Path.Direction.CW); c.clipPath(edge);
        if (kind == TODAY) today(today); else if (kind == MONTH) month(today, offset, cfg); else next(today, cfg);
    }
    static final int AUTO = 0, GIO = 1, EVENT = 2;
    /** Hình màu trong thông báo: nến cho ngày giỗ, tờ lịch cho sự kiện, còn lại là icon ngày lễ hoặc trăng của ngày đó. */
    void note(int kind, int jd) {
        int ic = kind == GIO ? 21 : kind == EVENT ? -1 : iconOf(jd); RectF r = new RectF(0, 0, w, h); float rad = w * .26f;
        grad(0, h, new int[]{b1, dark ? b2 : t2, dark ? b3 : l2}, new float[]{0, .55f, 1}); round(r, rad); stroke(r, rad, w * .014f, alpha(0xffffffff, dark ? .5f : .95f), alpha(accent, .4f));
        if (ic >= 0) { float s = w * (kind == GIO ? .82f : .68f); icon(ic, (w - s) / 2, (h - s) / 2, s, 1); return; }
        if (kind != EVENT) { moon(w / 2, h / 2, w * .32f, Lunar.of(jd)); return; }
        RectF o = new RectF(w * .19f, h * .2f, w * .81f, h * .83f); soft(o, w * .14f, w * .06f, w * .035f, accent, .5f);
        Path clip = new Path(); clip.addRoundRect(o, w * .14f, w * .14f, Path.Direction.CW); c.save(); c.clipPath(clip); fill(0xffffffff); round(o, 0); grad(o.top, o.top + h * .17f, new int[]{hot2, hot1}, null); round(new RectF(o.left, o.top, o.right, o.top + h * .17f), 0); c.restore();
        hot(String.valueOf(Lunar.solar(jd)[0]), w / 2, h * .725f, w * .36f, 1);
    }
    /** Icon ngày lễ, mỗi icon một ảnh riêng nên nét ở mọi cỡ. */
    private void icon(int i, float x, float y, float size, float a) {
        Bitmap b = icons[i]; p.setShader(null); p.setStyle(Paint.Style.FILL); p.setColor(alpha(0xff000000, a)); p.setFilterBitmap(true);
        c.drawBitmap(b, new Rect(0, 0, b.getWidth(), b.getHeight()), new RectF(x, y, x + size, y + size), p);
    }
    /** Nút thêm sự kiện. */
    private void plus(float x, float y, float r) {
        RectF o = new RectF(x - r, y - r, x + r, y + r); grad(o.top, o.bottom, new int[]{l1, l2, l3}, new float[]{0, .46f, 1}); round(o, r); stroke(o, r, 1.2f * u, alpha(0xffffffff, dark ? .55f : .95f), alpha(accent, .5f));
        Path a = new Path(); a.moveTo(x - r * .42f, y); a.lineTo(x + r * .42f, y); a.moveTo(x, y - r * .42f); a.lineTo(x, y + r * .42f);
        p.setShader(null); p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeWidth(2 * u); p.setColor(ink); c.drawPath(a, p); fill(ink);
    }
    static boolean hasIcon(int jd) { return iconOf(jd) >= 0; }
    private static int iconOf(int jd) { for (String n : Lunar.holidays(jd)) { int i = Palette.icon(n.replace("*", "")); if (i >= 0) return i; } return -1; }
    /** Dãy núi trên bìa đĩa của VIGO Music, theo màu mùa. */
    private void hills() {
        float[][] a = {{0, .70f, .18f, .58f, .30f, .65f, .48f, .52f, .62f, .62f, .78f, .54f, 1, .66f}, {0, .84f, .22f, .72f, .40f, .82f, .62f, .68f, .85f, .80f, 1, .75f}};
        int[] col = {alpha(hill[1], dark ? .55f : .34f), alpha(dark ? hill[2] : hill[1], dark ? .8f : .5f)};
        for (int i = 0; i < 2; i++) { Path m = new Path(); m.moveTo(0, h); for (int k = 0; k < a[i].length; k += 2) m.lineTo(a[i][k] * w, a[i][k + 1] * h); m.lineTo(w, h); m.close(); fill(col[i]); c.drawPath(m, p); }
    }
    private void today(int jd) {
        hills();
        int[] s = Lunar.solar(jd); Lunar l = Lunar.of(jd); float k = Math.min(w, h) / 150, x = 18 * k;
        text(Lunar.THU[Lunar.dow(jd)], x, 31 * k, 15 * k, med, Lunar.dow(jd) == 0 ? red : ink, 0);
        float top = 31 * k, bot = h - 66 * k, size = Math.min(62 * k, (bot - top) * 1.25f);
        hot(String.valueOf(s[0]), x - 2 * k, bot + size * .06f, size, 0); p.setTypeface(bold); p.setTextSize(size); float nw = p.measureText(String.valueOf(s[0]));
        text("Tháng", x + nw + 7 * k, bot - 14 * k, 12.500f * k, reg, mut, 0); text(String.valueOf(s[1]), x + nw + 7 * k, bot + size * .04f, 16 * k, bold, ink, 0);
        RectF r = new RectF(14 * k, h - 50 * k, w - 14 * k, h - 16 * k); track(r); float lx = r.right - 19 * k, y = (r.top + r.bottom) / 2;
        text(l.d + "/" + l.m + (l.leap == 1 ? "n" : "") + " âm", r.left + (lx - 23 * k - r.left) / 2 + 3 * k, y + 4.800f * k, 13.500f * k, med, ink, 1);
        lens(lx, y, 45 * k, 54 * k, r, true, false); moon(lx, y, 11.500f * k, l);
    }
    private void month(int jd, int off, Planner.Config cfg) {
        int[] s = Lunar.solar(jd); int ym = s[2] * 12 + s[1] - 1 + off, m = ym % 12 + 1, y = ym / 12, f = Lunar.jdn(1, m, y), d = Lunar.dow(f), first = f - (sunFirst ? d : (d + 6) % 7);
        float x0 = 13 * u, cw = (w - 26 * u) / 7, k = Math.min(1.25f, Math.min(w / (300 * u), h / (300 * u))) * u;
        float tw = text("Tháng " + m, 19 * u, 34 * k, 21 * k, bold, ink, 0); if (19 * u + tw + 44 * k < w - 124 * u) text(y + "", 19 * u + tw + 8 * k, 34 * k, 14 * k, reg, mut, 0);
        plus(w - 107 * u, 27 * k, 13 * u);
        for (int i = 0; i < 2; i++) { float ax = w - (i == 0 ? 66 : 28) * u, ay = 27 * k; Path a = new Path(); int g = i == 0 ? 1 : -1; a.moveTo(ax + g * 3.500f * u, ay - 7 * u); a.lineTo(ax - g * 3.500f * u, ay); a.lineTo(ax + g * 3.500f * u, ay + 7 * u); p.setShader(null); p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeWidth(2.200f * u); p.setColor(ink); c.drawPath(a, p); fill(ink); }
        String[] wd = sunFirst ? new String[]{"CN", "T2", "T3", "T4", "T5", "T6", "T7"} : new String[]{"T2", "T3", "T4", "T5", "T6", "T7", "CN"};
        for (int i = 0; i < 7; i++) text(wd[i], x0 + cw * (i + .5f), 57 * k, 11 * k, reg, mut, 1);
        int rows = (f + Lunar.mdays(m, y) - 1 - first) / 7 + 1; float gy = 66 * k, rh = (h - gy - 17 * u) / rows; int ti = jd - first; boolean has = off == 0;
        float sz = Math.min(rh * .42f, 17 * k), ss = Math.min(rh * .26f, 10.500f * k); RectF r = null;
        if (has) { float cy = gy + rh * (ti / 7 + .5f); r = new RectF(x0, cy - rh * .43f, x0 + cw * 7, cy + rh * .43f); track(r); }
        for (int pass = 0; pass < (has ? 2 : 1); pass++) for (int i = 0; i < rows * 7; i++) {
            boolean me = has && i == ti; if ((pass == 1) != me) continue;
            int j = first + i; int[] q = Lunar.solar(j); boolean out = q[1] != m; Lunar l = Lunar.of(j); float cx = x0 + cw * (i % 7 + .5f), cy = gy + rh * (i / 7 + .5f), g = me ? 1.14f : 1;
            if (me) lens(cx, cy, Math.min(cw + 8 * u, rh * 1.35f), rh * 1.34f, r, i % 7 > 0, i % 7 < 6);
            boolean offd = Lunar.dow(j) == 0; for (String n : Lunar.holidays(j)) if (n.startsWith("*")) offd = true; boolean big = l.d == 1 || l.d == 15; float al = out ? .36f : 1;
            float base = cy + sz * .12f * g;
            if (me) hot(q[0] + "", cx, base, sz * g, 1); else text(q[0] + "", cx, base, sz, med, alpha(offd ? red : ink, al), 1);
            text(l.d == 1 ? l.d + "/" + l.m : l.d + "", cx, base + ss * 1.32f * g, ss * g, big ? med : reg, alpha(offd || big ? red : mut, al), 1);
            int ic = iconOf(j); if (ic >= 0) icon(ic, cx + sz * .34f, cy - sz * .98f * g, sz * .98f * g, al);
            boolean ev = false; for (Planner.Event e : cfg.events) if (Planner.occurs(e, j)) { ev = true; break; }
            if (ev && !out) { fill(hot2); c.drawCircle(cx - cw * .33f, cy - rh * .2f, 2.200f * u, p); }
        }
    }
    private static final class Item { int jd, min, ic = -1; String t; boolean ev; }
    private void next(final int jd, Planner.Config cfg) {
        int[] s = Lunar.solar(jd); Lunar l = Lunar.of(jd); float k = Math.min(1.15f * u, Math.min(h / 125, w / 290));
        RectF r = new RectF(15 * k, 20 * k, w - 15 * k, 58 * k); track(r); float lx = r.left + 21 * k, y = 39 * k;
        text(fit(Lunar.THU[Lunar.dow(jd)] + ", âm lịch " + l.d + "/" + l.m, r.right - lx - 74 * k, 14.500f * k, med), lx + 34 * k, y + 5.200f * k, 14.500f * k, med, ink, 0);
        lens(lx, y, 52 * k, 60 * k, r, false, true); hot(s[0] + "", lx, y + 8.400f * k, 24 * k, 1); plus(r.right - 19 * k, y, 14 * k);
        List<Item> L = new ArrayList<Item>(); float gap = 27 * k; int room = Math.max(1, (int) ((h - 74 * k) / gap));
        for (int j = jd; j < jd + 400 && L.size() < 24; j++) {
            for (Planner.Event e : cfg.events) if ((e.rep != 'd' || j == jd) && Planner.occurs(e, j)) { Item i = new Item(); i.jd = j; i.min = e.min; i.t = e.title; i.ev = true; L.add(i); }
            List<String> hs = Lunar.holidays(j); if (!hs.isEmpty()) { Item i = new Item(); i.jd = j; i.min = -1; i.t = hs.get(0).replace("*", ""); i.ic = Palette.icon(i.t); L.add(i); }
        }
        Collections.sort(L, new Comparator<Item>() { public int compare(Item a, Item b) { return a.jd != b.jd ? a.jd - b.jd : a.min - b.min; } });
        for (int i = 0; i < room && i < L.size(); i++) {
            Item t = L.get(i); float by = 87 * k + gap * i, n = t.jd - jd; String cd = n == 0 ? (t.min < 0 ? "Hôm nay" : Planner.hm(t.min)) : n == 1 ? "Ngày mai" : "Còn " + (int) n + " ngày"; int[] q = Lunar.solar(t.jd);
            text(q[0] + "/" + q[1], 20 * k, by, 13 * k, med, t.ev ? red : mut, 0); float cwid = text(cd, w - 20 * k, by, 12.500f * k, reg, mut, 2);
            float ix = t.ic < 0 ? 0 : 24 * k; if (t.ic >= 0) icon(t.ic, 64 * k, by - 15 * k, 19 * k, 1); text(fit(t.t, w - 20 * k - cwid - 80 * k - ix, 14 * k, med), 66 * k + ix, by, 14 * k, med, ink, 0);
        }
    }
}
