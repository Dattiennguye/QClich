"""Ghép giao diện vào app/assets: mỗi thành phần một file, phông chữ tách riêng."""
import base64,pathlib,shutil
R=pathlib.Path(__file__).resolve().parent.parent; W=R/'web'; A=R/'app/assets'; A.mkdir(parents=True,exist_ok=True)
b64=lambda p:base64.b64encode((R/p).read_bytes()).decode()
U={'latin':'U+0000-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122','vietnamese':'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB'}
f=''.join(f"@font-face{{font-family:Inter;font-weight:100 900;src:url(inter-{s}.woff2) format('woff2');unicode-range:{u}}}\n" for s,u in U.items())
for s in U: shutil.copy(R/f'fonts/inter-{s}.woff2',A)
(A/'style.css').write_text(f+(W/'themes.css').read_text()+(W/'style.css').read_text())
import cv2; cv2.imwrite(str(W/'logo.webp'),cv2.resize(cv2.imread(str(W/'logo.png'),-1),(192,192),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,92])
VER=__import__('re').search(r'versionName="([^"]+)',(R/'app/AndroidManifest.xml').read_text()).group(1)
(A/'moon.js').write_text(f"window.MOON='data:image/webp;base64,{b64('app/assets/moon.webp')}';\nwindow.RELIEF='data:image/webp;base64,{b64('web/relief.webp')}';\nwindow.LOGO='data:image/webp;base64,{b64('web/logo.webp')}';\n")
(A/'icons.js').write_text('window.ICONS='+(W/'icons.json').read_text()+';\n')
shutil.copy(W/'core.js',A); (A/'app.js').write_text((W/'app.js').read_text().replace('%VER%',VER)); shutil.copy(W/'logo.webp',A)
(A/'index.html').write_text((W/'index.src.html').read_text()); print({p.name:p.stat().st_size for p in A.iterdir() if p.is_file()})
