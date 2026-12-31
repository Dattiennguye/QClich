"""Nguồn màu duy nhất: sinh web/themes.css và Palette.java cho widget."""
import json, colorsys, pathlib
S={ # mùa: màu nền, chữ, nhấn, thanh, kính, phong cảnh
'xuan':dict(b1='#fdf4f6',b2='#fdf4f6',b3='#f6e0e6',card='#fffcfd',ink='#22161a',mut='#75636a',t1='#fffefe',t2='#fbdde5',l1='#fde8ee',l2='#fad5df',l3='#fff9fb',acc='#e8779a',link='#b0285a',red='#b0285a',hot1='#d63f74',hot2='#f59bb6',today='#f9c4d3',line='#f1dfe4',p0='#fbd0da',p1='#e79ab0',p2='#6f8f5e',sd='#5a2a3c'),
'ha':dict(b1='#f1f9f8',b2='#eff8f7',b3='#d8ecea',card='#fbfefe',ink='#10211f',mut='#566c69',t1='#fdffff',t2='#cdeae6',l1='#e2f5f2',l2='#c8e8e3',l3='#f8fefd',acc='#2aa79d',link='#0b6b64',red='#ad3d0a',hot1='#0f8c82',hot2='#4cc7b4',today='#afe0da',line='#d6e7e5',p0='#ffe2a4',p1='#5dbab1',p2='#1c6d73',sd='#0d3b40'),
'thu':dict(b1='#faf3f0',b2='#faf3f0',b3='#f3e7e2',card='#fffcfb',ink='#1e1a18',mut='#6b615c',t1='#fffefd',t2='#f9e4d8',l1='#fdebe1',l2='#fbdfd0',l3='#fffaf7',acc='#e8834f',link='#b8410f',red='#b8410f',hot1='#d9591f',hot2='#f09a63',today='#f7c9b0',line='#ede2dd',p0='#f7c9b0',p1='#e8834f',p2='#7a3e2b',sd='#4a2114'),
'dong':dict(b1='#f3f6fc',b2='#f1f5fb',b3='#dce5f3',card='#fcfdff',ink='#131a27',mut='#566175',t1='#fefeff',t2='#d5e1f7',l1='#e7effd',l2='#d1def8',l3='#fafcff',acc='#5b86d8',link='#2c529f',red='#bb2f45',hot1='#3464c0',hot2='#7fa6ee',today='#c0d3f7',line='#dbe3f0',p0='#d3dff6',p1='#8ea8d8',p2='#3f5380',sd='#1c2a4a'),
}
def rgb(h): return tuple(int(h[i:i+2],16) for i in(1,3,5))
def hx(c): return '#%02x%02x%02x'%tuple(round(max(0,min(255,v))) for v in c)
def hsl(h,s,l): return hx(tuple(v*255 for v in colorsys.hls_to_rgb(h,l,s)))
def dark(t):
    r,g,b=[v/255 for v in rgb(t['acc'])]; h=colorsys.rgb_to_hls(r,g,b)[0]
    return dict(b1=hsl(h,.18,.125),b2=hsl(h,.18,.105),b3=hsl(h,.2,.075),card=hsl(h,.17,.165),ink=hsl(h,.5,.965),mut=hsl(h,.16,.73),t1=hsl(h,.22,.29),t2=hsl(h,.2,.185),l1=hsl(h,.24,.33),l2=hsl(h,.22,.235),l3=hsl(h,.32,.5),
      acc=t['acc'],link=hsl(h,.85,.77),red='#ff9f86' if t is not S['xuan'] else '#ff9fbd',hot1=hsl(h,.85,.7),hot2=hsl(h,.85,.85),today=hsl(h,.38,.34),line=None,p0=t['p1'],p1=hx([v*.62 for v in rgb(t['p1'])]),p2=hx([v*.6 for v in rgb(t['p2'])]),sd='#0a0808')
T=dict(S)
for k in S: T[k+'-d']=dark(S[k])
T['moon']=dict(b1='#28305a',b2='#1a2044',b3='#0c1026',card='#262e58',ink='#f3f5fd',mut='#b6bedb',t1='#4e598c',t2='#2b335e',l1='#5c679a',l2='#3d4678',l3='#b4bee4',acc='#f0d9a0',link='#f5dfae',red='#ffb0a2',hot1='#ffe9b8',hot2='#f0cf86',today='#59639c',line=None,p0='#4a5595',p1='#323c74',p2='#171d40',sd='#080b1c')
def lum(h):
    f=lambda v:v/12.92 if v<=.03928 else((v+.055)/1.055)**2.4
    r,g,b=[f(v/255) for v in rgb(h)]; return .2126*r+.7152*g+.0722*b
def cr(a,b): x,y=sorted((lum(a),lum(b)),reverse=True); return (x+.05)/(y+.05)
css=''
for k,t in T.items():
    d=k.endswith('-d') or k=='moon'; a=','.join(map(str,rgb(t['acc']))); g=','.join(map(str,rgb(t['l3'])))
    bad=[(n,round(cr(t[n],t[q]),1)) for n in('ink','mut','link','red') for q in('b1','b3','card','t2') if cr(t[n],t[q])<4.3]
    if bad: print('tương phản thấp',k,bad)
    v={n:t[n] for n in('b1','b2','b3','card','ink','mut','t1','t2','red','today','link','p0','p1','p2','sd')}; v['peach']=t['acc']; v['line']=t['line'] or f'rgba({g},.16)'; v['sheet']=t['b1']
    v['hot']=f"linear-gradient(135deg,{t['hot1']},{t['hot2']})"; v['lens']=f"linear-gradient(180deg,{t['l1']},{t['l2']} 46%,{t['l3']})"
    if d: v.update(edge=f'rgba({g},.62)',under='rgba(0,0,0,.45)',halo=f'0 0 26px 4px rgba({g},.13),0 8px 16px rgba({g},.13),0 22px 32px -4px rgba(0,0,0,.55)',rim=f'rgba({g},.62)',glow=f'rgba({g},.26)',drop='rgba(0,0,0,.52)',hair='transparent',shd='rgba(0,0,0,.42)')
    else: v.update(edge='#fff',under=f'rgba({a},.38)',halo=f'0 0 22px 3px rgba(255,255,255,.95),0 6px 14px rgba(255,255,255,.9),0 18px 30px -4px rgba({a},.4)',rim='rgba(255,255,255,.95)',glow='rgba(255,255,255,.8)',drop=f'rgba({a},.44)',hair=f'rgba({a},.34)',shd=f'rgba({a},.36)')
    css+=f"[data-t={k}]{{"+';'.join(f'--{n}:{x}' for n,x in v.items())+f";color-scheme:{'dark' if d else 'light'}}}\n"
pathlib.Path('web/themes.css').write_text(css)
O=['xuan','ha','thu','dong','xuan-d','ha-d','thu-d','dong-d','moon']; F=['b1','b2','b3','ink','mut','t1','t2','red','hot1','hot2','l1','l2','l3','acc','p0','p1','p2']
J=json.load(open('web/icons.json')); K=list(J['icons'])
j='package vn.vigo.lich;\n\n/** Tự sinh từ tools/themes.py, không sửa tay. Cột: '+' '.join(F)+' */\nfinal class Palette {\n    static final int MOON = 8;\n    static final int[][] T = {\n'
j+=''.join('        {'+','.join('0xff'+T[k][f][1:] for f in F)+'}, // '+k+'\n' for k in O)+'    };\n    private static final String[] N = {'+','.join(f'"{n}"' for n in J['names'])+'};\n    private static final int[] I = {'+','.join(str(K.index(v)) for v in J['names'].values())+'};\n'
j+='    static final int ICONS = %d;\n    /** Vị trí icon của ngày lễ trong icons.png, hoặc -1. */\n    static int icon(String name) { for (int i = 0; i < N.length; i++) if (N[i].equals(name)) return I[i]; return -1; }\n}\n'%len(K)
pathlib.Path('app/src/vn/vigo/lich/Palette.java').write_text(j)
