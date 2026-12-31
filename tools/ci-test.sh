#!/bin/bash
# Thử đúng bản phát hành trên máy ảo (ký bằng khóa tạm)
P=vn.vigo.lich.b; A=$P/vn.vigo.lich.MainActivity; mkdir -p kt; shot(){ adb exec-out screencap -p > kt/$1.png; }
n(){ adb logcat -d -s VigoAds | grep -c "$1"; }; cho(){ w=$(n "$1"); for i in $(seq $2); do [ "$(n "$1")" -gt "$3" ] && break; sleep 1; done; }
mo(){ adb shell am start -W -n $A | grep -E "TotalTime|LaunchState" >> kt/mo.txt; }
BT=$(ls -d $ANDROID_HOME/build-tools/* | tail -1); $BT/zipalign -f -p 4 android/build/outputs/apk/release/android-release-unsigned.apk /tmp/r0.apk; keytool -genkeypair -keystore /tmp/t.jks -storepass android -keypass android -alias t -keyalg RSA -keysize 2048 -validity 30 -dname CN=test 2>/dev/null; $BT/apksigner sign --ks /tmp/t.jks --ks-pass pass:android --out /tmp/r.apk /tmp/r0.apk
adb logcat -G 8M; adb logcat -c; adb install -r /tmp/r.apk; adb shell pm grant $P android.permission.POST_NOTIFICATIONS
dong(){ adb shell input tap $(( $(adb shell wm size | grep -oE "[0-9]+x" | tr -d x) * 88 / 100 )) 195; sleep 4; } # nút "Continue to app"
mo; sleep 40; shot 1-lan-dau
for k in 1 2 3 4; do s=$(n shown); adb shell am force-stop $P; mo; sleep 2; shot 2-mo-$k; cho shown 9 $s; sleep 3; shot 3-sau-cho-$k; [ "$(n shown)" -gt "$s" ] && { dong; shot 4-dong-$k; }; sleep 6; done
sleep 34; s=$(n shown); adb shell input keyevent HOME; sleep 4; mo; cho shown 8 $s; sleep 3; shot 5-quay-lai; dong; shot 6-dong
adb logcat -d | grep -E "lowmemorykiller|lmkd|F DEBUG|am_kill|am_crash|has died|Force stopping|Killing" | cut -c1-260 | tail -200 > kt/he-thong.txt; adb shell cat /proc/meminfo | head -3 >> kt/he-thong.txt
adb logcat -d | grep -E "VigoAds|AndroidRuntime|FATAL|VigoLich" | tail -150 > kt/log.txt; exit 0
