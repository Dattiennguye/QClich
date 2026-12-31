#!/bin/bash
# Chạy trên máy ảo: lần mở đầu không quảng cáo, mở nguội có quảng cáo, quay lại ứng dụng có quảng cáo
P=vn.vigo.lich.b; A=$P/vn.vigo.lich.MainActivity; mkdir -p kt; shot(){ adb exec-out screencap -p > kt/$1.png; }
n(){ adb logcat -d -s VigoAds | grep -c "$1"; }; cho(){ w=$(n "$1"); for i in $(seq $2); do [ "$(n "$1")" -gt "$3" ] && break; sleep 1; done; }
mo(){ adb shell am start -W -n $A | grep -E "TotalTime|LaunchState" >> kt/mo.txt; }
adb install -r android/build/outputs/apk/debug/android-debug.apk; adb shell pm grant $P android.permission.POST_NOTIFICATIONS; adb logcat -G 8M; adb logcat -c
mo; sleep 25; shot 1-lan-dau
for k in 1 2; do s=$(n shown); adb shell am force-stop $P; mo; sleep 5; shot 2-mo-nguoi-$k; cho shown 30 $s; sleep 3; shot 3-sau-cho-$k; [ "$(n shown)" -gt "$s" ] && { adb shell input keyevent BACK; sleep 4; shot 4-dong-$k; }; sleep 8; done
dong(){ adb shell input tap $(( $(adb shell wm size | grep -oE "[0-9]+x" | tr -d x) * 88 / 100 )) 195; sleep 4; } # nút "Continue to app"
dong; shot 4-dong-nut; sleep 34; s=$(n shown); adb shell input keyevent HOME; sleep 4; mo; cho shown 8 $s; sleep 3; shot 5-quay-lai; dong; shot 6-dong-quay-lai
adb shell svc wifi disable; adb shell svc data disable; sleep 3; adb shell am force-stop $P; mo; sleep 12; shot 7-khong-mang
adb shell svc wifi enable; adb shell svc data enable; sleep 6
BT=$(ls -d $ANDROID_HOME/build-tools/* | tail -1); $BT/zipalign -f -p 4 android/build/outputs/apk/release/android-release-unsigned.apk /tmp/r0.apk; $BT/apksigner sign --ks ~/.android/debug.keystore --ks-pass pass:android --out /tmp/r.apk /tmp/r0.apk
adb install -r /tmp/r.apk; mo; sleep 15; shot 8-ban-phat-hanh; dong; shot 9-ban-phat-hanh-dong; sleep 34; s=$(n shown); adb shell input keyevent HOME; sleep 4; mo; cho shown 8 $s; sleep 3; shot 9b-phat-hanh-quay-lai
adb logcat -d | grep -E "lowmemorykiller|lmkd|F DEBUG|am_kill|am_crash|has died|Force stopping|Killing" | cut -c1-260 | tail -200 > kt/he-thong.txt; adb shell cat /proc/meminfo | head -3 >> kt/he-thong.txt
adb logcat -d | grep -E "VigoAds|AndroidRuntime|FATAL|VigoLich" | tail -150 > kt/log.txt; exit 0
