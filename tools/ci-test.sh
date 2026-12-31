#!/bin/bash
# Cài bản đã phát hành gần nhất, tạo dữ liệu, cập nhật đè lên bản mới rồi kiểm tra dữ liệu, lời nhắc và âm báo (khóa tạm, cùng một khóa cho cả hai)
P=vn.vigo.lich.b; A=$P/vn.vigo.lich.MainActivity; mkdir -p kt; K=kt/cap-nhat.txt; shot(){ adb exec-out screencap -p > kt/$1.png; }
BT=$(ls -d $ANDROID_HOME/build-tools/* | tail -1); khoa(){ keytool -genkeypair -keystore $1 -storepass android -keypass android -alias t -keyalg RSA -keysize 2048 -validity 30 -dname CN=$2 2>/dev/null; }
ky(){ $BT/zipalign -f -p 4 $2 /tmp/z.apk; $BT/apksigner sign --ks $1 --ks-pass pass:android --out $3 /tmp/z.apk; }
khoa /tmp/goc.jks goc; khoa /tmp/la.jks la; MOI=android/build/outputs/apk/release/android-release-unsigned.apk
ky /tmp/goc.jks /tmp/cu/$MOI /tmp/cu.apk; ky /tmp/goc.jks $MOI /tmp/moi.apk; ky /tmp/la.jks $MOI /tmp/la.apk
F=/data/data/$P/shared_prefs/lich.xml; ver(){ adb shell dumpsys package $P | grep -E "versionCode|versionName|firstInstallTime|lastUpdateTime" | tr -s ' ' | tr '\n' ' '; echo; }
adb root; sleep 4; adb logcat -G 8M; adb shell settings put global auto_time 0; adb shell "date 010406002027.00"
echo "== cài bản cũ" > $K; adb install /tmp/cu.apk >> $K 2>&1; adb shell pm grant $P android.permission.POST_NOTIFICATIONS; ver >> $K
adb shell am start -W -n $A >/dev/null; sleep 25; adb shell am force-stop $P; sleep 2
python3 - > /tmp/lich.xml <<'X'
import json,datetime
from xml.sax.saxutils import escape
jd=(datetime.date(2027,1,4)-datetime.date(2000,1,1)).days+2451545
d={"cfg":{"v2":True,"asked":True,"theme":"light","mode":1,"dailyMin":420,"daily":True,"ram":True,"holiday":True,"hap":True},"events":[
 {"id":"hop1","title":"Họp thử cập nhật","note":"","cal":"s","rep":"n","jd":jd,"min":480,"leads":[0]},
 {"id":"gio1","kind":"g","who":"ông A","title":"Giỗ ông A","note":"","place":"nhà bác Hai","ent":"l","cal":"l","rep":"y","jd":2459054,"min":-1,"leads":[0,1440,10080],"guests":[{"id":"k1","name":"Cô Lan","phone":"0900000001","n":3},{"id":"k2","name":"Chú Bình","phone":"0900000002","n":1}],"inv":{}}]}
print("<?xml version='1.0' encoding='utf-8' standalone='yes' ?>\n<map>\n<string name=\"json\">"+escape(json.dumps(d,ensure_ascii=False,separators=(',',':')),{'"':'&quot;'})+"</string>\n</map>")
X
U=$(adb shell stat -c %U /data/data/$P); adb push /tmp/lich.xml /data/local/tmp/l.xml >/dev/null; adb shell "cp /data/local/tmp/l.xml $F && chown $U:$U $F && chmod 660 $F && restorecon $F"
adb shell am start -W -n $A >/dev/null; sleep 20; shot 1-ban-cu; adb shell input keyevent HOME; sleep 2; adb pull $F /tmp/truoc.xml >/dev/null
echo "== khóa lạ (phải bị từ chối)" >> $K; adb install -r /tmp/la.apk >> $K 2>&1
echo "== cập nhật đè, không gỡ" >> $K; adb install -r /tmp/moi.apk >> $K 2>&1; ver >> $K; sleep 5
echo "== lời nhắc còn hẹn ngay sau cập nhật, chưa mở ứng dụng:" >> $K; adb shell dumpsys alarm | grep -c "vn.vigo.lich.TICK" >> $K
adb pull $F /tmp/sau.xml >/dev/null; adb shell am start -W -n $A >/dev/null; sleep 22; shot 2-ban-moi; adb pull $F /tmp/sau2.xml >/dev/null
python3 - >> $K <<'X'
import re,json,html
def g(f,k='json'):
    m=re.search(r'name="'+k+'">(.*?)</string>',open(f,encoding='utf-8').read(),re.S); return json.loads(html.unescape(m[1])) if m else None
a,b,c=g('/tmp/truoc.xml'),g('/tmp/sau.xml'),g('/tmp/sau2.xml'); print('== dữ liệu ngay sau cập nhật giống hệt:',a==b); print('   sau khi mở bản mới, sự kiện và khách giống hệt:',a['events']==c['events'],'| cài đặt cũ giữ nguyên:',all(c['cfg'].get(k)==v for k,v in a['cfg'].items())); print('   có bản sao dữ liệu trước cập nhật:',g('/tmp/sau2.xml','json_cu')==a)
X
kenh(){ echo "== kênh thông báo" >> $K; adb shell dumpsys notification | grep -oE "mId='(event|day)[^']*'|mSound=[^ ,]*" | paste -sd' ' | sed "s/mId/\n&/g" | sort -u >> $K; }
adb shell "date 010406592027.45"; adb shell am broadcast -a android.intent.action.TIME_SET >/dev/null; sleep 35; adb shell "date 010407592027.45"; sleep 45; adb shell cmd statusbar expand-notifications; sleep 3; shot 3-nhac-sau-cap-nhat; kenh; adb shell cmd statusbar collapse; sleep 1
adb shell input tap 906 2170; sleep 3; for i in 1 2; do adb shell input swipe 540 1700 540 800 500; sleep 2; done; shot 4-cai-dat
adb logcat -d | grep -E "AndroidRuntime.*(FATAL|Exception|Error)|FATAL" | tail -20 > kt/log.txt; cat $K; exit 0
