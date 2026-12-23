# Emblem "Golden Parachute" (#36): the artist's Ripped Parachute emblem with the canopy turned to polished gold leaf.
# Same pin, same rips and patches, now gilded: luminance mapped onto a gold ramp, black ink kept, a few hard glints.
# Usage: python gold.py IN.png OUT.png   (IN = public/img/emblems/parachute.png)
import sys,cv2,numpy as np
a=cv2.imread(sys.argv[1],-1).astype('f4'); S=a.shape[0]
bgr=a[...,:3]; al=a[...,3]; hsv=cv2.cvtColor(bgr.astype(np.uint8),cv2.COLOR_BGR2HSV).astype('f4')
lum=(.11*bgr[...,0]+.59*bgr[...,1]+.3*bgr[...,2])/255
yy,xx=np.mgrid[0:S,0:S]
# the canopy: everything above the strings' anchor line, minus the pin's head (white-ish, round, low in the canopy area)
canopy=(yy<int(.5*S))&(al>10)
head=cv2.ellipse(np.zeros((S,S),np.uint8),(int(.47*S),int(.6*S)),(int(.17*S),int(.17*S)),0,0,360,1,-1).astype(bool)
m=(canopy&~head).astype('f4'); m=cv2.GaussianBlur(m,(0,0),1.2)
ink=np.clip((.22-lum)/.12,0,1)                        # keep the black outlines black
t=np.clip((lum-.15)/.8,0,1)**.9
ramp=np.array([[10,28,55],[25,105,190],[70,190,245],[200,245,255]],'f4')   # BGR: deep gold -> bright -> pale highlight
pos=np.array([0,.35,.7,1]); gold=np.stack([np.interp(t,pos,ramp[:,k]) for k in range(3)],-1)
# soft sheen band across the dome + a couple of sharp glints
sheen=np.exp(-((xx-yy*.9-.08*S)/(.07*S))**2)[...,None]*80
gold=np.clip(gold+sheen,0,255)
gold=gold*(1-ink[...,None])+np.array([10,22,40],'f4')*ink[...,None]
out=bgr*(1-m[...,None])+gold*m[...,None]
for gx,gy,r in((.30,.16,.035),(.62,.10,.022)):
    c=(int(gx*S),int(gy*S)); g=np.zeros((S,S),'f4'); cv2.line(g,(c[0]-int(r*S),c[1]),(c[0]+int(r*S),c[1]),1,2); cv2.line(g,(c[0],c[1]-int(r*S)),(c[0],c[1]+int(r*S)),1,2)
    g=cv2.GaussianBlur(g,(0,0),.8)*m; out=out*(1-g[...,None])+255*g[...,None]
cv2.imwrite(sys.argv[2],np.dstack([np.clip(out,0,255),al]).astype(np.uint8))
