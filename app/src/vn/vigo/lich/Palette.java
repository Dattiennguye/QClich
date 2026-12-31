package vn.vigo.lich;

/** Tự sinh từ tools/themes.py, không sửa tay. Cột: b1 b2 b3 ink mut t1 t2 red hot1 hot2 l1 l2 l3 acc p0 p1 p2 */
final class Palette {
    static final int MOON = 8;
    static final int[][] T = {
        {0xfffdf4f6,0xfffdf4f6,0xfff6e0e6,0xff22161a,0xff75636a,0xfffffefe,0xfffbdde5,0xffb0285a,0xffd63f74,0xfff59bb6,0xfffde8ee,0xfffad5df,0xfffff9fb,0xffe8779a,0xfffbd0da,0xffe79ab0,0xff6f8f5e}, // xuan
        {0xfff1f9f8,0xffeff8f7,0xffd8ecea,0xff10211f,0xff566c69,0xfffdffff,0xffcdeae6,0xffad3d0a,0xff0f8c82,0xff4cc7b4,0xffe2f5f2,0xffc8e8e3,0xfff8fefd,0xff2aa79d,0xffffe2a4,0xff5dbab1,0xff1c6d73}, // ha
        {0xfffaf3f0,0xfffaf3f0,0xfff3e7e2,0xff1e1a18,0xff6b615c,0xfffffefd,0xfff9e4d8,0xffb8410f,0xffd9591f,0xfff09a63,0xfffdebe1,0xfffbdfd0,0xfffffaf7,0xffe8834f,0xfff7c9b0,0xffe8834f,0xff7a3e2b}, // thu
        {0xfff3f6fc,0xfff1f5fb,0xffdce5f3,0xff131a27,0xff566175,0xfffefeff,0xffd5e1f7,0xffbb2f45,0xff3464c0,0xff7fa6ee,0xffe7effd,0xffd1def8,0xfffafcff,0xff5b86d8,0xffd3dff6,0xff8ea8d8,0xff3f5380}, // dong
        {0xff261a1e,0xff201619,0xff170f12,0xfffbf2f4,0xffc5afb6,0xff5a3a44,0xff39262c,0xffff9fbd,0xfff4719a,0xfff9b8cc,0xff68404c,0xff492f37,0xffa85770,0xffe8779a,0xffe79ab0,0xff8f5f6d,0xff435638}, // xuan-d
        {0xff1a2625,0xff16201f,0xff0f1716,0xfff2fbfa,0xffafc5c3,0xff3a5a58,0xff263937,0xffff9f86,0xff71f4e9,0xffb8f9f4,0xff406865,0xff2f4947,0xff57a8a2,0xff2aa79d,0xff5dbab1,0xff3a736e,0xff114145}, // ha-d
        {0xff261e1a,0xff201916,0xff17120f,0xfffbf5f2,0xffc5b7af,0xff5a453a,0xff392c26,0xffff9f86,0xfff49e71,0xfff9ceb8,0xff684e40,0xff49382f,0xffa87257,0xffe8834f,0xffe8834f,0xff905131,0xff49251a}, // thu-d
        {0xff1a1e26,0xff161920,0xff0f1217,0xfff2f5fb,0xffafb7c5,0xff3a455a,0xff262c39,0xffff9f86,0xff719ef4,0xffb8cff9,0xff404e68,0xff2f3849,0xff5773a8,0xff5b86d8,0xff8ea8d8,0xff586886,0xff26324d}, // dong-d
        {0xff28305a,0xff1a2044,0xff0c1026,0xfff3f5fd,0xffb6bedb,0xff4e598c,0xff2b335e,0xffffb0a2,0xffffe9b8,0xfff0cf86,0xff5c679a,0xff3d4678,0xffb4bee4,0xfff0d9a0,0xff4a5595,0xff323c74,0xff171d40}, // moon
    };
    private static final String[] N = {"Tết Dương lịch","Giao thừa","Mùng một Tết","Mùng hai Tết","Mùng ba Tết","Rằm tháng Giêng","Tết Hàn thực","Giỗ Tổ Hùng Vương","Lễ Phật đản","Tết Đoan ngọ","Lễ Vu lan","Tết Trung thu","Ông Công Ông Táo","Thành lập Đảng","Lễ Tình nhân","Thầy thuốc Việt Nam","Quốc tế Phụ nữ","Phụ nữ Việt Nam","Thành lập Đoàn","Giải phóng miền Nam","Quốc tế Lao động","Chiến thắng Điện Biên Phủ","Sinh nhật Bác Hồ","Quốc tế Thiếu nhi","Báo chí Việt Nam","Gia đình Việt Nam","Thương binh Liệt sĩ","Cách mạng tháng Tám","Quốc khánh","Giải phóng Thủ đô","Doanh nhân Việt Nam","Nhà giáo Việt Nam","Văn hóa Việt Nam","Thành lập Quân đội","Đêm Giáng sinh","Giáng sinh"};
    private static final int[] I = {1,1,2,3,4,5,6,7,8,9,10,11,12,0,13,14,15,15,17,0,16,17,8,18,19,20,21,0,0,22,23,24,25,17,26,27};
    static final int ICONS = 28;
    /** Vị trí icon của ngày lễ trong icons.png, hoặc -1. */
    static int icon(String name) { for (int i = 0; i < N.length; i++) if (N[i].equals(name)) return I[i]; return -1; }
}
