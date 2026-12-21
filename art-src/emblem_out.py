# Crop a transparent render, add the dark sticker outline, save 256px. python emblem_out.py IN OUT [outline]
import sys,cv2,numpy as np
a=cv2.imread(sys.argv[1],-1); o=int(sys.argv[3]) if len(sys.argv)>3 else 0
ys,xs=np.where(a[...,3]>10); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]; h,w=a.shape[:2]; S=max(h,w)+2*o+8
q=np.zeros((S,S,4),np.uint8); y,x=(S-h)//2,(S-w)//2; q[y:y+h,x:x+w]=a; f=q.astype('f4')/255; al=f[...,3:]
if o:
    m=cv2.GaussianBlur(cv2.dilate(q[...,3],cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*o+1,)*2)),(0,0),1.2).astype('f4')[...,None]/255
    out=al+m*(1-al); col=(f[...,:3]*al+np.array([.13,.05,.06])*m*(1-al))/np.maximum(out,1e-4); f=np.dstack([col,out])
p=np.dstack([f[...,:3]*f[...,3:],f[...,3:]]); p=cv2.resize(p,(256,256),interpolation=cv2.INTER_AREA); p[...,:3]/=np.maximum(p[...,3:],1e-4)
cv2.imwrite(sys.argv[2],np.clip(p*255,0,255).astype(np.uint8))
