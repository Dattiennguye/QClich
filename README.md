# VIGO Lịch B
Bản cải thiện của VIGO Lịch (bản A 1.3.4). Tên gói `vn.vigo.lich.b` nên cài song song với A, dữ liệu tách riêng.
Lịch âm dương Việt Nam cho Android 8.0 trở lên. Không cần mạng.

- `web/`: giao diện và lõi lịch (`core.js`)
- `app/`: phần Android (thông báo, 3 widget, cầu nối)
- `test/`: kiểm thử và bộ giả lập đồ họa để xem trước widget
- `build.sh`: đóng gói APK trên Ubuntu, không cần Android Studio

`vigo-lich.keystore` là khóa ký. Bản cập nhật phải ký cùng khóa này mới cài đè được. Giữ riêng, không đẩy lên GitHub công khai.
Phông chữ Inter theo giấy phép SIL OFL 1.1.

## Khác bản A
- Bảng chi tiết ngày kéo lên, thu gọn; chữ menu 12,5 đến 13px
- Mặt trăng tô sáng theo bề mặt; mỗi icon một ảnh riêng trên widget; tùy chọn giữ màu theo mùa khi xem Âm
- Sự kiện: nút "…", nhấn giữ, hoàn tác xóa, nhiều mức nhắc
- Xem tuần, năm; tìm kiếm; chia sẻ ngày; đánh giá ngày theo hoàng đạo, 12 trực, 28 sao và ngày kỵ
- Phông Inter thành file riêng; hướng dẫn thông báo theo hãng máy; nền widget sáng, tối và nút thêm sự kiện
- 1.1: ngày giỗ (âm hoặc dương, hằng năm hoặc hằng tháng), danh sách người mời, gọi và ghi kết quả, nhắn tin SMS hàng loạt
- 1.2: quảng cáo mở ứng dụng (AdMob)
- 1.2.2: hướng dẫn mở quyền SMS bị Android khóa, chọn SIM, gửi lần lượt qua Tin nhắn
- 1.2.1: âm thông báo chọn được trong Cài đặt; `am_1` đến `am_3` tự tổng hợp bằng `tools/am-thanh.py`, `am_4` là âm của Universfield

## Đóng gói
Mỗi lần đẩy lên nhánh `main`, GitHub Actions đóng gói APK chưa ký và chạy thử trên Android ảo, kết quả nằm ở nhánh `apk`. Khóa ký không nằm trong repo.

Mã AdMob nằm trong `gradle.properties`, hiện là mã thử của Google.

## Phát hành bản mới (cài đè, không gỡ bản cũ)
1. `python3 tools/phat-hanh.py tang 1.3` tăng `versionCode` thêm 1 và đặt `versionName`.
2. Đẩy lên `main`. GitHub soát tên gói, phiên bản, nơi lưu dữ liệu, rồi thử cập nhật đè từ bản đã phát hành gần nhất trên Android ảo.
3. `python3 tools/phat-hanh.py ky android-release-unsigned.apk VIGO-Lich-B.apk` ký bằng khóa cố định, kiểm tra chữ ký và ghi vào `phat-hanh.json`.

Không đổi `applicationId`, tên vùng dữ liệu `lich` và khóa ký. Mất khóa là không cập nhật được cho người dùng cũ nữa, hãy sao lưu file `.keystore` ở ít nhất hai nơi. Công cụ không tự tạo khóa mới; thiếu khóa thì dừng.

Muốn GitHub tự ký thì đặt `KS_FILE`, `KS_PASS`, `KS_ALIAS` làm biến môi trường lấy từ Secrets.
