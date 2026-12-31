#!/bin/bash
# Chạy trên máy ảo: lần mở đầu không quảng cáo, mở nguội có quảng cáo, quay lại ứng dụng có quảng cáo
P=vn.vigo.lich.b; A=$P/vn.vigo.lich.MainActivity; mkdir -p kt; shot(){ adb exec-out screencap -p > kt/$1.png; }
adb install -r android/build/outputs/apk/debug/android-debug.apk; adb shell pm grant $P android.permission.POST_NOTIFICATIONS; adb logcat -c
adb shell am start -n $A; sleep 25; shot 1-lan-dau
adb shell am force-stop $P; adb shell am start -n $A; for i in 1 2 3 4 5; do sleep 1.5; shot 2-mo-nguoi-$i; done; sleep 5; shot 3-quang-cao
adb shell input keyevent BACK; sleep 3; shot 4-dong-quang-cao
sleep 32; adb shell input keyevent HOME; sleep 3; adb shell am start -n $A; sleep 4; shot 5-quay-lai
adb shell input keyevent BACK; sleep 2; shot 6-sau-quang-cao
adb shell svc wifi disable; adb shell svc data disable; sleep 3; adb shell am force-stop $P; adb shell am start -n $A; sleep 7; shot 7-khong-mang
adb logcat -d | grep -E "VigoAds|AndroidRuntime|FATAL|VigoLich" | tail -150 > kt/log.txt; exit 0
