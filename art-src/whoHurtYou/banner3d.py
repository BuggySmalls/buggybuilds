# Banner, 3D redo (Nick, Dec 22 2026): the cereal box's red stock IS the banner; a fist has punched out through the right end.
# Steps: python box_print.py (not needed) ; make the 2:1 panel print (red + cream bands at the banner's proportions) ;
#   BANNER=1 python render.py PANEL.png SIDE.png RENDER.png 1056 96 ; python banner3d.py RENDER.png BG.jpg RIGHT.png
# The background is the render's own plain-stock column stretched across, so its colors match the layer exactly.
import sys, cv2, numpy as np
a=cv2.imread(sys.argv[1],-1); h,w=a.shape[:2]
col=a[:,8:40,:3].mean(axis=1).astype('f4')                       # the lit stock, top to bottom
bg=np.repeat(cv2.resize(col[:,None,:],(1,264),interpolation=cv2.INTER_AREA),1440,axis=1)
r=np.random.default_rng(2); n=cv2.GaussianBlur(r.normal(0,1,(264,1440)).astype('f4'),(0,0),.7)*2.2
bg=np.clip(bg+n[...,None],0,255).astype(np.uint8); cv2.imwrite(sys.argv[2],bg,[cv2.IMWRITE_JPEG_QUALITY,90])
# the punch: crop around the hole, feather the left and right edges into the stock
cx=w//2; half=int(h*.47); L=a[:,cx-half:cx+half].astype('f4'); ww=L.shape[1]
f=np.ones(ww,'f4'); e=int(ww*.16); f[:e]=np.linspace(0,1,e)**1.5; f[-e:]=np.linspace(1,0,e)**1.5
L[...,3]*=f[None,:]; L=cv2.resize(L,(int(ww*200/h),200),interpolation=cv2.INTER_AREA)
cv2.imwrite(sys.argv[3],np.clip(L,0,255).astype(np.uint8))
