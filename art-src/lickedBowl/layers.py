# Banner layers for "Licked the Bowl": BG = the painted ledge with no bowl (stretches), RIGHT = the right end of the painting, feathered on its left edge.
# Usage: python banner.py LOT.png LOTBG.png BG.jpg RIGHT.png [x0]
import sys, cv2, numpy as np
full=cv2.imread(sys.argv[1]); bg=cv2.imread(sys.argv[2]); x0=int(sys.argv[5]) if len(sys.argv)>5 else 860
cv2.imwrite(sys.argv[3],bg,[cv2.IMWRITE_JPEG_QUALITY,90])
r=full[:,x0:]; h,w=r.shape[:2]; a=np.full((h,w),255,np.float32); F=110; a[:,:F]*=np.linspace(0,1,F)[None,:]**1.5
out=np.dstack([r,a.astype(np.uint8)]); cv2.imwrite(sys.argv[4],cv2.resize(out,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
