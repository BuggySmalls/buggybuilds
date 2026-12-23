# Banner "Golden Parachute": dusk over a downtown skyline, the gold canopy drifting down at the right end with a pin hanging.
# Sky + skyline stretch (bg); the parachute is a transparent layer pinned right. Usage: python banner.py CHUTE.png BG.jpg RIGHT.png
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..'))
from banner_kit import *
CH,BG,RIGHT=sys.argv[1:4]
s,c=new()
g=cairo.LinearGradient(0,0,0,H)
for t,col in((0,'0E1433'),(.45,'2E2C5C'),(.75,'B3546A'),(.92,'F09A5A'),(1,'F7C47A')): g.add_color_stop_rgb(t,*rgb(col))
c.set_source(g); c.paint()
r=random.Random(7)
# skyline: two rows of towers, the far row hazy
for row,(col,hmin,hmax,wmin,wmax) in enumerate((('6A4468',26,62,30,70),('15122A',14,44,22,58))):
    x=-10
    while x<W+10:
        w=r.randint(wmin,wmax); h=r.randint(hmin,hmax); c.rectangle(x,H-h,w,h); c.set_source_rgb(*rgb(col)); c.fill()
        if row==1:
            if r.random()<.25: c.rectangle(x+w/2-1.5,H-h-14,3,14); c.fill()     # antenna
            for wy in range(int(H-h+6),H-4,9):
                for wx in range(int(x+4),int(x+w-4),7):
                    if r.random()<.16: c.rectangle(wx,wy,3,4); c.set_source_rgba(*rgb('FFD27A'),.85); c.fill()
            c.set_source_rgb(*rgb(col))
        x+=w+r.randint(0,6)
img=arr(s).astype('f4')
# atmosphere: haze over the far towers, bloom on the lit windows, a warm glow on the horizon
bright=np.clip(img-200,0,255); img+=cv2.GaussianBlur(bright,(0,0),3)*1.2
yy=np.arange(H)[:,None,None]; img+=np.exp(-((yy-H*.86)/(H*.09))**2)*np.array([40,70,110],'f4')*.55
img=tex(np.clip(img,0,255).astype(np.uint8),3,1,2)
save(img,BG)
# the parachute: crop the render, fit it in the banner's height with a little air above, nothing below the skyline
a=cv2.imread(CH,-1); ys,xs=np.where(a[...,3]>8); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]
h=int(H*.86); a=cv2.resize(a,(int(a.shape[1]*h/a.shape[0]),h),interpolation=cv2.INTER_AREA)
lay=np.zeros((H,a.shape[1]+40,4),np.uint8); lay[8:8+h,20:20+a.shape[1]]=a
cv2.imwrite(RIGHT,cv2.resize(lay,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
f=img.copy().astype('f4'); x0=W-lay.shape[1]; al=lay[...,3:].astype('f4')/255; f[:,x0:]=f[:,x0:]*(1-al)+lay[...,:3]*al
cv2.imwrite('/tmp/claude-0/art/chute_banner_full.png',f.astype(np.uint8))
