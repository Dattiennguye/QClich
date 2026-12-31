"""Tạo android/AndroidManifest.xml cho Gradle từ app/AndroidManifest.xml, thêm mã AdMob."""
import re,pathlib
R=pathlib.Path(__file__).resolve().parent.parent; s=(R/'app/AndroidManifest.xml').read_text()
s=re.sub(r' (package|android:versionCode|android:versionName)="[^"]*"','',s); s=re.sub(r'\s*<uses-sdk[^>]*/>','',s)
s=s.replace('  </application>','    <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="${adApp}"/>\n  </application>')
(R/'android/AndroidManifest.xml').write_text(s)
