# Banner "Sleeping on the Couch": what's on the TV at 3 a.m. after the station signs off. Color bars on a warm old CRT:
# seven bars on top, a black band through the middle for the title, the reversed bars and the black/white strip at the bottom.
# Phosphor glow, faint scanlines, a little snow, the tube's dark corners. Stretches sideways (no layers). Usage: python banner.py OUT.jpg
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..'))
from banner_kit import *
s,c=new(); c.set_source_rgb(0,0,0); c.paint()
TOP=[(191,191,191),(191,191,0),(0,191,191),(0,191,0),(191,0,191),(191,0,0),(0,0,191)]
REV=[(0,0,191),(19,19,19),(191,0,191),(19,19,19),(0,191,191),(19,19,19),(191,191,191)]
bw=W/7; y1=int(H*.27); y2=int(H*.73); y3=int(H*.80)
for i,col in enumerate(TOP): c.rectangle(i*bw,0,bw+1,y1); c.set_source_rgb(*[v/255 for v in col]); c.fill()
for i,col in enumerate(REV): c.rectangle(i*bw,y2,bw+1,y3-y2); c.set_source_rgb(*[v/255 for v in col]); c.fill()
# bottom strip: -I, white, +Q, then black and the three PLUGE steps
q=W*5/28
for x0,x1,col in((0,q,(0,33,76)),(q,2*q,(235,235,235)),(2*q,3*q,(50,0,106)),(3*q,5*bw,(19,19,19)),(5*bw,5*bw+bw/3,(9,9,9)),(5*bw+bw/3,5*bw+2*bw/3,(19,19,19)),(5*bw+2*bw/3,6*bw,(29,29,29)),(6*bw,W,(19,19,19))):
    c.rectangle(x0,y3,x1-x0+1,H-y3); c.set_source_rgb(*[v/255 for v in col]); c.fill()
img=arr(s).astype('f4')   # BGR (cairo stores BGRA)
# the tube: warm cast, phosphor bloom, chromatic fringe, scanlines, snow, darker corners
img=img*np.array([.92,.98,1.04])
glow=cv2.GaussianBlur(img,(0,0),9); img=img*.86+glow*.42
b,g,r=cv2.split(img); M=np.float32([[1,0,1.6],[0,1,0]]); r=cv2.warpAffine(r,M,(W,H),borderMode=cv2.BORDER_REFLECT); M[0,2]=-1.6; b=cv2.warpAffine(b,M,(W,H),borderMode=cv2.BORDER_REFLECT); img=cv2.merge([b,g,r])
sl=(1-.13*(np.arange(H)%3==2))[:,None,None]; img*=sl
rng=np.random.default_rng(3); img+=rng.normal(0,7,(H,W,1)).astype('f4')
yy,xx=np.mgrid[0:H,0:W].astype('f4'); u=(xx/W-.5)*2; v=(yy/H-.5)*2
vig=np.clip(1-.18*u**4-.5*v**6-.25*(u**2*v**2),0,1); img*=vig[...,None]
save(np.clip(img,0,255).astype(np.uint8),sys.argv[1])
