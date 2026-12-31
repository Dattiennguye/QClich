#!/bin/bash
# Build APK bằng công cụ của Ubuntu: apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java android-sdk-platform-23 openjdk-21-jdk
set -e; cd "$(dirname "$0")"; AJ=/usr/lib/android-sdk/platforms/android-23/android.jar; O=out; rm -rf $O; mkdir -p $O/gen $O/cls $O/art $O/shim
python3 tools/icons.py >/dev/null; python3 tools/themes.py; python3 tools/moon.py; NODE_PATH=$(npm root -g) node tools/icon.js; NODE_PATH=$(npm root -g) node tools/icons-png.js; rm -rf app/assets/ic; mkdir -p app/assets/ic; python3 -c "import cv2,glob,os;[cv2.imwrite('app/assets/ic/'+os.path.basename(f)[:-3]+'webp',cv2.imread(f,-1),[cv2.IMWRITE_WEBP_QUALITY,101]) for f in glob.glob('out/ic/*.png')]"; python3 tools/build-web.py; rm -f app/assets/*.ttf; cp fonts/inter{400,500,600}.ttf app/assets/
S=test/shim/android/graphics; javac -encoding UTF-8 -d $O/shim $S/*.java app/src/vn/vigo/lich/{Lunar,Planner,Palette,WidgetArt}.java test/Art.java
java -Djava.awt.headless=true -cp $O/shim vn.vigo.lich.Art $O/art 25; for x in 0:today 1:month 2:next; do cp $O/art/w3${x%%:*}.png app/res/drawable-nodpi/p_${x##*:}.png; done
aapt package -f -m -J $O/gen -M app/AndroidManifest.xml -S app/res -I $AJ
javac -encoding UTF-8 --release 8 -Xlint:-options -cp $AJ -d $O/cls $(find app/src app/noads $O/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output=$O/classes.dex $O/cls
aapt package -f -0 arsc -0 ogg --rename-manifest-package vn.vigo.lich.b -M app/AndroidManifest.xml -S app/res -A app/assets -I $AJ -F $O/u.apk; (cd $O && aapt add u.apk classes.dex >/dev/null)
zipalign -f -p 4 $O/u.apk $O/a.apk
# Chỉ là bản dựng nhanh để thử (không quảng cáo). Bản phát hành ký bằng tools/phat-hanh.py. Không bao giờ tự tạo khóa.
[ -f keystore.properties ] || { echo "Chưa có keystore.properties, để APK chưa ký ở $O/a.apk"; exit 0; }
. ./keystore.properties; export KS_PASS; apksigner sign --ks "$KS_FILE" --ks-key-alias "$KS_ALIAS" --ks-pass env:KS_PASS --min-sdk-version 26 --out $O/thu.apk $O/a.apk
apksigner verify --verbose --min-sdk-version 26 $O/thu.apk | head -2; ls -la $O/thu.apk
