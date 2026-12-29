# Turns bowl.py's render into an old-master oil painting: brushy oil filter, warm aged varnish, dark vignette, canvas weave,
# fine craquelure; frame=1 adds a narrow carved gilt frame (the emblem). Usage: python paint.py IN.png OUT.png [frame] [seed]
import sys, cv2, numpy as np
im=cv2.imread(sys.argv[1]); FR=int(sys.argv[3]) if len(sys.argv)>3 else 0; rng=np.random.default_rng(int(sys.argv[4]) if len(sys.argv)>4 else 2)
h,w=im.shape[:2]
p=cv2.xphoto.oilPainting(im,max(3,min(w,h)//150),1).astype('f4')/255
p=cv2.addWeighted(p,.75,im.astype('f4')/255,.25,0)                      # keep some of the drawing under the paint
yy,xx=np.mgrid[0:h,0:w]; d=np.hypot((xx-w*.42)/max(w,h),(yy-h*.4)/h); p*=np.clip(1.12-d*1.05,.3,1)[...,None]
p=p**np.array([1.05,1.0,.94])                                           # varnish: blues sink, warms rise (BGR)
p=p*np.array([.86,.95,1.0])
wv=(np.sin(xx*1.9)*np.sin(yy*1.9)).astype('f4'); p*=(1+wv*.025)[...,None]
# craquelure: a faint network of fine dark cracks
n=cv2.resize(rng.normal(0,1,(max(2,h//18),max(2,w//18))).astype('f4'),(w,h)); n2=cv2.resize(rng.normal(0,1,(h//7,w//7)).astype('f4'),(w,h))
cr=np.abs(cv2.Laplacian(np.sign(n+n2*.5).astype('f4'),cv2.CV_32F)); cr=cv2.GaussianBlur(np.clip(cr,0,1),(0,0),.5); p*=(1-cr*.07)[...,None]
p=np.clip(p,0,1)
if FR:
    f=int(w*.045); H,W=h+2*f,w+2*f; out=np.zeros((H,W,3),'f4'); out[f:f+h,f:f+w]=p
    Y,X=np.mgrid[0:H,0:W]; dd=np.minimum(np.minimum(X,W-1-X),np.minimum(Y,H-1-Y)).astype('f4')/f   # 0 outer edge .. 1 inner edge
    prof=.55+.35*np.cos(dd*np.pi*2.2)+.15*np.cos(dd*np.pi*7)                                       # carved moulding: beads + coves
    lit=np.where((X<Y)&(X<W-Y),1.12,np.where((Y<X)&(Y<H-X),1.08,np.where(X>W-1-Y,.72,.8)))          # light from the upper left
    gold=np.dstack([.05+.16*prof,.22+.32*prof,.38+.4*prof])*lit[...,None]
    gold*=(1+cv2.resize(rng.normal(0,1,(H//6,W//6)).astype('f4'),(W,H))[...,None]*.06)
    mask=(dd<1)[...,None]; out=np.where(mask,np.clip(gold,0,1),out); p=out
cv2.imwrite(sys.argv[2],np.clip(p*255,0,255).astype(np.uint8))
