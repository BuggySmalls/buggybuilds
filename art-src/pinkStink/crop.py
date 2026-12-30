# Circle-crop the grip render into the emblem, with a thin gunmetal bezel. python crop.py IN OUT
import sys,cv2,numpy as np
a=cv2.imread(sys.argv[1]).astype('f4')/255; S=a.shape[0]; c=S/2; r=S*.47
y,x=np.mgrid[:S,:S]; d=np.hypot(x-c+.5,y-c+.5)
al=np.clip(r+1-d,0,1)
bez=np.clip(np.minimum(d-(r-S*.018),r+1-d),0,1)              # ring
sh=np.clip(1-np.abs(d-(r-S*.009))/(S*.009),0,1)               # bevel highlight
ring=np.dstack([.16+.5*sh*(1-(y/S))]*3)
img=a*(1-bez[...,None])+ring*bez[...,None]
out=np.dstack([img,al]); out=cv2.resize(out,(256,256),interpolation=cv2.INTER_AREA)
cv2.imwrite(sys.argv[2],np.clip(out*255,0,255).astype(np.uint8))
