"""Tổng hợp âm thông báo của VIGO Lịch. Toàn bộ âm được tính bằng công thức, không dùng mẫu thu sẵn.
python3 tools/am-thanh.py  ->  app/res/raw/am_1..3.ogg và out/am/*.mp3 để nghe thử"""
import numpy as np, subprocess, pathlib
from scipy.signal import fftconvolve, butter, sosfilt
R=pathlib.Path(__file__).resolve().parent.parent; SR=48000; rng=np.random.default_rng(7)
def t(d): return np.arange(int(SR*d))/SR
def tone(f,d,parts,att=.004):
    """Một nốt: các bội âm (tỉ lệ, độ lớn, thời gian tắt), vào mềm để không có tiếng lách cách."""
    x=t(d); y=sum(a*np.sin(2*np.pi*f*r*x+p)*np.exp(-x/k) for (r,a,k),p in zip(parts,rng.uniform(0,.6,len(parts))))
    return y*np.minimum(1,x/att)**1.5
def pluck(f,d,bend=0):
    """Dây gảy: bội âm cao tắt nhanh hơn, có chút nhấn dây kiểu đàn tranh."""
    x=t(d); v=1+bend*np.sin(2*np.pi*5.2*x)*np.clip((x-.12)/.25,0,1)*np.exp(-x/.9); ph=2*np.pi*f*np.cumsum(v)/SR; y=0
    for n in range(1,11):
        if f*n<9000: y=y+np.sin(ph*n*np.sqrt(1+.00012*n*n))*np.sin(np.pi*n*.19)/n**1.25*np.exp(-x*(1.5+.85*n))
    return y*np.minimum(1,x/.0025)
def mix(L,d):
    """L: (thời điểm, độ lớn, trái phải -1..1, sóng)"""
    o=np.zeros((int(SR*d),2))
    for at,g,pan,y in L:
        i=int(at*SR); n=min(len(y),len(o)-i); a=(pan+1)*np.pi/4; o[i:i+n,0]+=y[:n]*g*np.cos(a); o[i:i+n,1]+=y[:n]*g*np.sin(a)
    return o
def room(y,wet,rt,bright):
    n=int(SR*rt*1.3); e=np.exp(-6.9*np.arange(n)/SR/rt)*np.minimum(1,np.arange(n)/(SR*.012)); s=butter(2,[320,bright],'band',fs=SR,output='sos')
    h=np.stack([sosfilt(s,rng.standard_normal(n)*e) for _ in 'LR'],1); h/=np.sqrt((h**2).sum(0)); w=np.stack([fftconvolve(y[:,c],h[:,c])[:len(y)] for c in (0,1)],1); return y+wet*w
def save(name,y,rms):
    y=sosfilt(butter(2,220,'high',fs=SR,output='sos'),y,axis=0); y=sosfilt(butter(2,8500,'low',fs=SR,output='sos'),y,axis=0)
    n=len(y); k=int(SR*.6); y[-k:]*=(np.cos(np.linspace(0,np.pi,k))[:,None]+1)/2
    w=int(.4*SR); lo=np.sqrt(np.convolve((y**2).mean(1),np.ones(w)/w,'valid').max()); y*=10**(rms/20)/lo; p=np.abs(y).max(); lim=10**(-1.5/20)
    if p>lim: y*=lim/p
    (R/'app/res/raw').mkdir(exist_ok=True); (R/'out/am').mkdir(parents=True,exist_ok=True); raw=(y*32767).astype('<i2').tobytes()
    for out,a in((R/f'app/res/raw/{name}.ogg',['-c:a','libvorbis','-q:a','5']),(R/f'out/am/{name}.mp3',['-c:a','libmp3lame','-q:a','3'])):
        subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','2','-i','-',*a,str(out)],input=raw,check=True)
    print(name,f'{n/SR:.1f}s đỉnh {20*np.log10(np.abs(y).max()):.1f} dB')
N=lambda m:440*2**((m-69)/12)
glass=[(1,1,.95),(2,.22,.6),(3,.10,.3),(4.02,.07,.16),(6.8,.025,.07)]; warm=[(1,1,.7),(2,.12,.4)]
# 1. Ngọc: ba nốt pha lê đi lên D, A, F thăng rồi một nốt ngân cao, nền ấm phía dưới
save('am_1',room(mix([(0,.75,-.25,tone(N(74),2.6,glass)),(.13,.8,.2,tone(N(81),2.4,glass)),(.27,.85,-.05,tone(N(78),2.4,glass)),(.46,.42,.3,tone(N(86),2.2,glass)),(0,.22,0,tone(N(62),2.4,warm,.05))],2.9),.42,1.5,5200),-14.5)
# 2. Đàn tranh: vuốt nhẹ ngũ cung, nốt cuối nhấn dây
save('am_2',room(mix([(0,.6,-.3,pluck(N(69),2)),(.10,.65,-.1,pluck(N(71),2)),(.20,.7,.1,pluck(N(74),2)),(.32,.75,.25,pluck(N(76),2.2)),(.52,1,0,pluck(N(81),2.4,.007))],3),.30,1.2,5000),-17)
# 3. Chuông ngân: một tiếng chuông trầm ấm, hai phách lệch nhẹ tạo độ ngân
bowl=[(1,1,1.3),(1.003,.7,1.4),(2,.3,.9),(3.002,.34,.8),(3.009,.24,.8),(5.02,.08,.3)]
save('am_3',room(mix([(0,1,0,tone(N(72),3.6,bowl,.010)),(.02,.10,.2,tone(N(84),2.2,glass,.03))],3.6),.35,2.0,4600),-15.5)
