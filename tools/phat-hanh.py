#!/usr/bin/env python3
"""Quy trình phát hành VIGO Lịch: đảm bảo APK mới cài đè được lên bản cũ mà không mất dữ liệu.

  python3 tools/phat-hanh.py kiem-tra              soát mã nguồn trước khi đóng gói (GitHub Actions chạy bước này)
  python3 tools/phat-hanh.py tang 1.3              tăng versionCode thêm 1 và đặt versionName
  python3 tools/phat-hanh.py ky vao.apk ra.apk     ký bằng khóa cố định, kiểm tra rồi ghi vào phat-hanh.json
  python3 tools/phat-hanh.py xem app.apk [cu.apk]  soát một APK đã ký, và so với bản cũ nếu có

Khóa ký đọc từ keystore.properties hoặc biến môi trường KS_FILE, KS_PASS, KS_ALIAS. Công cụ KHÔNG BAO GIỜ tự tạo khóa."""
import datetime,hashlib,json,os,pathlib,re,subprocess,sys,tempfile
R=pathlib.Path(__file__).resolve().parent.parent; J=R/'phat-hanh.json'; D=json.loads(J.read_text()); MF=R/'app/AndroidManifest.xml'
ENV={k:v for k,v in os.environ.items() if k not in('_JAVA_OPTIONS','JAVA_TOOL_OPTIONS')}
def dung(m): sys.exit('DỪNG: '+m)
def ok(m): print('  đạt  '+m)
def run(*a,**k):
    r=subprocess.run(a,capture_output=True,text=True,env={**ENV,**k})
    if r.returncode: dung(f'{a[0]} {a[1]} báo lỗi: '+(r.stderr or r.stdout).strip()[-400:])
    return r.stdout
ten=lambda v:tuple(map(int,v.split('.')))
def nguon(): s=MF.read_text(); return int(re.search(r'versionCode="(\d+)"',s)[1]),re.search(r'versionName="([^"]+)"',s)[1]
def khoa():
    p={}; f=R/'keystore.properties'
    if f.exists(): p=dict(l.split('=',1) for l in f.read_text().splitlines() if '=' in l and l[0]!='#')
    g=lambda k:os.environ.get(k) or p.get(k)
    ks=g('KS_FILE') or dung('chưa có keystore.properties. Hãy chép lại khóa gốc từ bản sao lưu, đừng tạo khóa mới.')
    ks=(R/ks).resolve()
    if not ks.exists(): dung(f'không thấy khóa ký {ks.name}. Hãy chép lại khóa gốc từ bản sao lưu, đừng tạo khóa mới.')
    return ks,g('KS_PASS') or dung('thiếu KS_PASS'),g('KS_ALIAS') or 'vigo'
def the_apk(a):
    s=run('aapt','dump','badging',str(a)); m=re.search(r"name='([^']+)' versionCode='(\d+)' versionName='([^']+)'",s)
    if 'application-debuggable' in s: dung('đây là bản debug')
    return m[1],int(m[2]),m[3]
def chu_ky(a): 
    m=re.findall(r'certificate SHA-256 digest: (\w+)',run('apksigner','verify','--print-certs','--min-sdk-version','26',str(a)))
    if len(m)!=1: dung('APK phải có đúng một chữ ký'); 
    return m[0]
def kiem_tra(moi=False):
    c,n=nguon(); L=D['releases'][-1]; g=(R/'android/build.gradle').read_text()
    if f"applicationId '{D['applicationId']}'" not in g or f"--rename-manifest-package {D['applicationId']} " not in (R/'build.sh').read_text(): dung('applicationId đã bị đổi')
    ok('applicationId giữ nguyên '+D['applicationId'])
    if f'getSharedPreferences("{D["prefs"]}"' not in (R/'app/src/vn/vigo/lich/Store.java').read_text(): dung('nơi lưu dữ liệu đã bị đổi tên, người dùng sẽ mất dữ liệu')
    ok('nơi lưu dữ liệu giữ nguyên')
    if (c,n)==(L['versionCode'],L['versionName']) and not moi: ok(f'phiên bản {n} ({c}) trùng bản đã phát hành gần nhất'); return
    if c<=L['versionCode']: dung(f"versionCode {c} phải lớn hơn {L['versionCode']}. Chạy: phat-hanh.py tang <versionName>")
    if ten(n)<=ten(L['versionName']): dung(f"versionName {n} phải lớn hơn {L['versionName']}")
    ok(f"versionCode {L['versionCode']} -> {c}, versionName {L['versionName']} -> {n}")
def tang(n):
    c=max(nguon()[0],D['releases'][-1]['versionCode'])+1
    if ten(n)<=ten(D['releases'][-1]['versionName']): dung('versionName phải lớn hơn '+D['releases'][-1]['versionName'])
    MF.write_text(re.sub(r'versionCode="\d+" android:versionName="[^"]+"',f'versionCode="{c}" android:versionName="{n}"',MF.read_text())); ok(f'đặt {n} ({c})')
def xem(a,cu=None):
    p,c,n=the_apk(a); s=chu_ky(a)
    if p!=D['applicationId']: dung(f'tên gói {p} khác {D["applicationId"]}')
    if s!=D['certSha256']: dung('chữ ký KHÔNG khớp khóa gốc, máy người dùng sẽ từ chối cập nhật')
    ok(f'{p} {n} ({c}), chữ ký khớp khóa gốc {s[:12]}…')
    if cu:
        q,d,m=the_apk(cu)
        if q!=p or chu_ky(cu)!=s or d>=c: dung(f'không cài đè được lên bản {m} ({d})')
        ok(f'cài đè được lên bản {m} ({d})')
    return c,n
def ky(vao,ra):
    kiem_tra(True); ks,pw,al=khoa(); e={'KS_PASS':pw}
    s=re.search(r'SHA256: ([\w:]+)',run('keytool','-list','-v','-keystore',str(ks),'-alias',al,'-storepass:env','KS_PASS',**e))[1].replace(':','').lower()
    if s!=D['certSha256']: dung('đây không phải khóa gốc của ứng dụng')
    ok('đúng khóa gốc'); p,c,n=the_apk(vao)
    if (c,n)!=nguon(): dung(f'APK là {n} ({c}) nhưng mã nguồn là {nguon()[1]} ({nguon()[0]}), hãy đóng gói lại')
    with tempfile.TemporaryDirectory() as t:
        z=t+'/z.apk'; run('zipalign','-f','-p','4',vao,z); run('apksigner','sign','--ks',str(ks),'--ks-key-alias',al,'--ks-pass','env:KS_PASS','--min-sdk-version','26','--v4-signing-enabled','false','--out',t+'/s.apk',z,**e)
        xem(t+'/s.apk'); run('zipalign','-c','-p','4',t+'/s.apk'); pathlib.Path(ra).write_bytes(pathlib.Path(t+'/s.apk').read_bytes())
    D['releases'].append({'versionCode':c,'versionName':n,'date':datetime.date.today().isoformat(),'commit':os.environ.get('COMMIT',''),'apkSha256':hashlib.sha256(pathlib.Path(ra).read_bytes()).hexdigest()})
    h=['  '+json.dumps(k)+': '+json.dumps(v) for k,v in D.items() if k!='releases']; J.write_text('{\n'+',\n'.join(h)+',\n  "releases": [\n'+',\n'.join('    '+json.dumps(r) for r in D['releases'])+'\n  ]\n}\n'); ok(f'đã xuất {ra}')
if __name__=='__main__':
    a=sys.argv[1:] or ['']; f={'kiem-tra':kiem_tra,'tang':tang,'ky':ky,'xem':xem}.get(a[0]); f(*a[1:]) if f else sys.exit(__doc__)
