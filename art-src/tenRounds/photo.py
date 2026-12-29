# Turns ring.py's color render into a 1950s press photo: panchromatic black-and-white, flash falloff, silver grain, a faint warm
# tone, a deckled white border. Usage: python photo.py IN.png OUT.png [border=1] [seed]
import sys, cv2, numpy as np
a=cv2.imread(sys.argv[1]).astype('f4')/255; B=int(sys.argv[3]) if len(sys.argv)>3 else 1; rng=np.random.default_rng(int(sys.argv[4]) if len(sys.argv)>4 else 3)
h,w=a.shape[:2]; c=int(w*.1); a=a[int(h*.04):h-int(h*.16),c:w-c]; h,w=a.shape[:2]   # crop in on the corner
g=a[...,2]*.3+a[...,1]*.59+a[...,0]*.11                       # panchromatic: the red satin prints dark
yy,xx=np.mgrid[0:h,0:w]; d=np.hypot((xx-w*.48)/w,(yy-h*.42)/h); g*=np.clip(1.15-d*1.1,.25,1.1)    # flash falloff
g=np.clip(g,0,1); g=1/(1+np.exp(-(g-.42)*7.5)); g=(g-g.min())/(g.max()-g.min())    # hard print contrast
gr=rng.normal(0,1,(h,w)).astype('f4'); gr=cv2.GaussianBlur(gr,(0,0),.8); g=np.clip(g+gr*.07*(1-abs(g-.5)),0,1)
g=cv2.GaussianBlur(g,(0,0),.6)
for _ in range(2):                                             # two faint short scratches
    x0=int(rng.integers(0,w)); y0=int(rng.integers(0,h//2)); sc=g.copy(); cv2.line(sc,(x0,y0),(x0+int(rng.integers(-15,15)),y0+int(h*.3)),1.0,1); g=g*.88+sc*.12
tone=np.dstack([g*.93+.02,g*.97+.01,g])                        # BGR: slight warm silver
if B:
    p=int(w*.055); out=np.ones((h+2*p,w+2*p,3),'f4')*np.array([.9,.94,.95]); out[p:p+h,p:p+w]=tone
    H,W=out.shape[:2]; m=np.ones((H,W),'f4')
    e=rng.normal(0,1,(H*2+W*2,)).cumsum(); e=(e-e.mean())/ (e.std()+1e-6)*1.2+2.5
    for i in range(W): m[:max(0,int(e[i])),i]=0; m[H-max(0,int(e[W+i])):,i]=0
    for j in range(H): m[j,:max(0,int(e[2*W+j]))]=0; m[j,W-max(0,int(e[2*W+H+j])):]=0
    out=np.dstack([out,m])
    cv2.imwrite(sys.argv[2],np.clip(out*255,0,255).astype(np.uint8))
else: cv2.imwrite(sys.argv[2],np.clip(tone*255,0,255).astype(np.uint8))
