#!/bin/bash
# Thử đúng bản phát hành trên máy ảo (ký bằng khóa tạm)
P=vn.vigo.lich.b; A=$P/vn.vigo.lich.MainActivity; mkdir -p kt; shot(){ adb exec-out screencap -p > kt/$1.png; }
n(){ adb logcat -d -s VigoAds | grep -c "$1"; }; cho(){ w=$(n "$1"); for i in $(seq $2); do [ "$(n "$1")" -gt "$3" ] && break; sleep 1; done; }
mo(){ adb shell am start -W -n $A | grep -E "TotalTime|LaunchState" >> kt/mo.txt; }
BT=$(ls -d $ANDROID_HOME/build-tools/* | tail -1); $BT/zipalign -f -p 4 android/build/outputs/apk/release/android-release-unsigned.apk /tmp/r0.apk; keytool -genkeypair -keystore /tmp/t.jks -storepass android -keypass android -alias t -keyalg RSA -keysize 2048 -validity 30 -dname CN=test 2>/dev/null; $BT/apksigner sign --ks /tmp/t.jks --ks-pass pass:android --out /tmp/r.apk /tmp/r0.apk
adb logcat -G 8M; adb logcat -c; adb install -r /tmp/r.apk; adb shell pm grant $P android.permission.POST_NOTIFICATIONS
dong(){ adb shell input tap $(( $(adb shell wm size | grep -oE "[0-9]+x" | tr -d x) * 88 / 100 )) 195; sleep 4; } # nút "Continue to app"
cham(){ adb shell uiautomator dump /sdcard/u.xml >/dev/null; adb pull /sdcard/u.xml /tmp/u.xml >/dev/null; xy=$(python3 -c "
import re,sys
for n in re.findall(r'<node[^>]*>',open('/tmp/u.xml').read()):
    if re.search(r'(text|content-desc)=\"'+sys.argv[1]+r'\"',n): a=list(map(int,re.findall(r'\d+',re.search(r'bounds=\"([^\"]+)',n).group(1)))); print((a[0]+a[2])//2,(a[1]+a[3])//2); break" "$1"); echo "cham $1: $xy" >> kt/am.txt; [ -n "$xy" ] && adb shell input tap $xy; }
kenh(){ echo "== $1" >> kt/am.txt; adb shell dumpsys notification --noredact | grep -E "NotificationChannel.*(event|day|pin)" | grep -oE "mId='[^']*'|mImportance=[0-9]|mSound=[^,]*|mVibrationPattern=[^,]*\]|mDeleted=[a-z]*" | paste -sd' ' | sed 's/mId/\n&/g' >> kt/am.txt; }
keu(){ adb logcat -d | grep -iE "NotificationService.*(sound|buzz)|notification_alert|MediaPlayer|RingtonePlayer|am_[1-4]|Ringtone" | tail -8 | cut -c1-220 >> kt/am.txt; }
mo; sleep 35; shot 1-lan-dau; cham "Cài đặt"; sleep 3; for i in 1 2; do adb shell input swipe 540 1700 540 700 400; sleep 2; done; shot 2-cai-dat
cham "Pha lê"; sleep 4; keu; cham "Gửi thử một thông báo"; sleep 5; kenh "Pha lê"; keu; adb shell cmd statusbar expand-notifications; sleep 3; shot 3-thong-bao; adb shell cmd statusbar collapse; sleep 2
cham "Trong trẻo"; sleep 4; cham "Gửi thử một thông báo"; sleep 5; kenh "Trong trẻo"; keu; shot 4-sau
adb root; sleep 4; adb shell settings put global auto_time 0; adb shell "date 010406592027.45"; adb shell am broadcast -a android.intent.action.TIME_SET >/dev/null; sleep 40; adb shell cmd statusbar expand-notifications; sleep 3; shot 5-nhac-7-gio
adb logcat -d | grep -E "lowmemorykiller|lmkd|F DEBUG|am_kill|am_crash|has died|Force stopping|Killing" | cut -c1-260 | tail -200 > kt/he-thong.txt; adb shell cat /proc/meminfo | head -3 >> kt/he-thong.txt
adb logcat -d | grep -E "VigoAds|AndroidRuntime|FATAL|VigoLich" | tail -150 > kt/log.txt; exit 0
