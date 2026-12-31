"""Mặt trăng bản B: ảnh màu bề mặt 512px và bản đồ địa hình 256px (để hố trăng đổ bóng theo hướng nắng)."""
import numpy as np, cv2, sys
S=512; rng=np.random.default_rng(7)
y,x=np.mgrid[0:S,0:S].astype(np.float32); X=(x-S/2+.5)/(S/2-1.5); Y=(y-S/2+.5)/(S/2-1.5); R=np.sqrt(X*X+Y*Y); k=np.where(R>1,1/np.maximum(R,1e-6),1); Xs,Ys=X*k,Y*k; Z=np.sqrt(np.clip(1-Xs*Xs-Ys*Ys,0,1))
def noise(f,s):
    r=np.random.default_rng(s).random((f+3,f+3)).astype(np.float32); return cv2.resize(r,(S,S),interpolation=cv2.INTER_CUBIC)
def fbm(f,s,o=5,g=.55): return sum(noise(int(f*2**i),s+i)*g**i for i in range(o))/sum(g**i for i in range(o))
wx=(fbm(4,3)-.5)*.42+(fbm(14,8)-.5)*.13; wy=(fbm(4,30)-.5)*.42+(fbm(14,38)-.5)*.13
mare=np.zeros((S,S),np.float32)
for cx,cy,rx,ry,d in[(-.30,-.44,.33,.26,1),(.17,-.40,.21,.18,1),(.37,-.13,.25,.21,1.05),(.64,-.30,.11,.14,1),(-.60,-.05,.27,.40,.85),(-.20,.34,.24,.16,.85),(-.50,.40,.13,.12,1),(.53,.09,.15,.20,.85),(.39,.17,.10,.12,.8),(-.08,-.69,.36,.045,.5),(-.02,-.15,.16,.13,.55)]:
    q=np.sqrt(((X+wx-cx)/rx)**2+((Y+wy-cy)/ry)**2); mare=np.maximum(mare,d*np.clip((1.12-q)/.34,0,1))
mare=mare*mare*(3-2*mare); mare=np.clip(mare,0,1.05)
A=.80+(fbm(9,50)-.5)*.30+(fbm(40,77,3)-.5)*.12
A=A*(1-mare)+(.40+(fbm(8,91)-.5)*.22+(fbm(36,99,3)-.5)*.07)*mare
H=(fbm(22,70)-.5)*.010*(1-.75*mare)+(fbm(60,71,3)-.5)*.0035*(1-.6*mare)
def crater(cx,cy,r,dep,fresh=0.):
    global H,A
    cz=np.sqrt(max(0,1-cx*cx-cy*cy)); m=int(r*3.2*S/2)+3; px,py=int((cx+1)*S/2),int((cy+1)*S/2); a=slice(max(0,py-m),min(S,py+m)),slice(max(0,px-m),min(S,px+m))
    d=np.sqrt(np.clip(2-2*(Xs[a]*cx+Ys[a]*cy+Z[a]*cz),0,None))/r; n=1+.10*(noise(9,int(abs(cx*999+cy*77)))[a]-.5); d=d*n
    bowl=np.where(d<1,np.maximum(d**2.4-1,-.86),0); rim=np.where(d<1,np.exp(-((1-d)/.16)**2),np.exp(-((d-1)/.42)**2))*.34; peak=.22*np.exp(-(d/.17)**2)*(r>.035)
    H[a]+=dep*r*(bowl+rim+peak); A[a]+=fresh*np.exp(-(d/1.5)**2)-.045*np.exp(-(d/.75)**2)*(fresh<.05)+.05*np.exp(-((d-1.02)/.13)**2)
for _ in range(1500):
    a=rng.random()*6.2832; q=np.sqrt(rng.random())*.985; cx,cy=q*np.cos(a),q*np.sin(a); i=min(S-1,int((cy+1)*S/2)),min(S-1,int((cx+1)*S/2))
    r=min(.085,.0085*rng.random()**-.52)
    if mare[i]>.4 and rng.random()<.80: continue
    if r>.045 and cy<.15 and rng.random()<.8: continue
    crater(cx,cy,r,.17*rng.uniform(.5,1),.09 if rng.random()<.05 else 0)
for cx,cy,r,n,L,g in[(-.12,.70,.050,22,1.0,.20),(-.34,-.14,.046,15,.36,.17),(-.62,-.11,.026,11,.22,.16),(-.66,-.38,.022,9,.16,.2),(.78,.02,.02,8,.2,.12)]:
    crater(cx,cy,r,.22,.10); an=np.arctan2(Y-cy,X-cx); d=np.hypot(X-cx,Y-cy); ray=np.zeros_like(A)
    for _ in range(n):
        t=rng.random()*6.283; w=rng.uniform(.007,.02); e=rng.uniform(.45,1.25); ray=np.maximum(ray,np.exp(-(((an-t+np.pi)%(2*np.pi)-np.pi)*d/w)**2)*np.exp(-(d/(L*e))**1.4)*rng.uniform(.4,1))
    A+=g*ray*(d>r*.9)*(.55+.9*fbm(26,120))*np.clip(d/(r*2),.3,1)+g*.6*np.exp(-(d/(r*2.4))**2)*(d>r)
gy,gx=np.gradient(cv2.GaussianBlur(H,(0,0),.7)); gx*=S/2; gy*=S/2
sh=1+np.clip(-gx*.55-gy*.45,-.42,.42)*.62
I=A*sh*(.70+.30*np.clip(Z,0,1)**.5); I=np.clip((I-.17)/.80,0,1)**1.02
c=np.stack([I*252+2,I*246+2,I*233+4],-1); al=np.clip((1-R)*(S/2)+.8,0,1)*255
o=np.dstack([c[...,::-1],al]).clip(0,255).astype(np.uint8); cv2.imwrite('app/assets/moon.webp',o,[cv2.IMWRITE_WEBP_QUALITY,84]); cv2.imwrite('test/moon.png',o)
f=lambda g: cv2.resize(np.clip(128-g*150,0,255).astype(np.float32),(256,256),interpolation=cv2.INTER_AREA)
rel=np.dstack([np.full((256,256),128.),f(gy),f(gx)]).clip(0,255).astype(np.uint8); cv2.imwrite('web/relief.webp',rel,[cv2.IMWRITE_WEBP_QUALITY,88]); cv2.imwrite('/tmp/relief.png',rel)
if len(sys.argv)>1:
    B=cv2.imread('/tmp/relief.png').astype(np.float32); B=cv2.resize(B,(S,S)); bx=(B[...,2]-128)/150; out=[]
    for p in(.12,.24,.36,.5,.62,.8):
        a=2*np.pi*p; s,K=np.sin(a),np.cos(a); w=.05+.42*abs(s); of=.03-np.sign(K)*max(0,.3-abs(s)); b=Xs*s-Z*K; t=np.clip((b+bx*s*1.5*np.clip(1-abs(b)*1.6,0,1)+of)/w,0,1); t=t*t*(3-2*t); q=.94*(1-t)
        im=o[...,:3]*(1-q[...,None])+np.array([29,13,10])*q[...,None]; out.append((im*(al/255)[...,None]+np.array([90,45,35])*(1-al/255)[...,None]).astype(np.uint8))
    cv2.imwrite('/tmp/moonB.png',np.vstack([np.hstack(out[:3]),np.hstack(out[3:])]))
