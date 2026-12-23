# Banner "Breakfast of Champions": a championship banner like the ones hung from arena rafters. Navy wool felt, gold
# satin border stitched top and bottom, a row of small gold stars, the trophy (emblem render) at the right end on felt.
# The season tag (SZN 1…) is live text on top (ttag). Usage: python banner.py TROPHY.png BG.jpg RIGHT.png
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..'))
from banner_kit import *
TRO,BG,RIGHT=sys.argv[1:4]
NAVY=rgb('101C3E'); GOLD=rgb('D9A93A'); GOLD2=rgb('8A6416')
def felt(c,x0,x1):
    c.set_source_rgb(*NAVY); c.rectangle(x0,0,x1-x0,H); c.fill()
    for y0,y1 in((0,20),(H-20,H)):
        g=cairo.LinearGradient(0,y0,0,y1); g.add_color_stop_rgb(0,*GOLD2); g.add_color_stop_rgb(.45,*GOLD); g.add_color_stop_rgb(1,*GOLD2)
        c.set_source(g); c.rectangle(x0,y0,x1-x0,y1-y0); c.fill()
    c.set_source_rgba(*GOLD,.9); c.set_line_width(2); c.set_dash([7,5])     # stitching just inside the satin
    for y in(28,H-28): c.new_path(); c.move_to(x0,y); c.line_to(x1,y); c.stroke()
    c.set_dash([])
s,c=new(); felt(c,0,W)
img=arr(s).astype('f4'); r=np.random.default_rng(2)
fuzz=cv2.GaussianBlur(r.normal(0,1,(H,W)).astype('f4'),(0,0),.7)*7+cv2.resize(r.normal(0,1,(H//4,W//4)).astype('f4'),(W,H))*3
img=np.clip(img+fuzz[...,None],0,255).astype(np.uint8); save(img,BG)
a=cv2.imread(TRO,-1); ys,xs=np.where(a[...,3]>150); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]
h=int(H-64); a=cv2.resize(a,(int(a.shape[1]*h/a.shape[0]),h),interpolation=cv2.INTER_AREA)
LW=a.shape[1]+120; x0=W-LW
s2,c2=new(); felt(c2,x0,W)
c2.set_source_rgb(*GOLD)   # two small stars either side of the trophy
def star(c,cx,cy,R):
    c.new_path()
    for k in range(10): rr=R if k%2==0 else R*.42; t=-math.pi/2+k*math.pi/5; c.line_to(cx+rr*math.cos(t),cy+rr*math.sin(t))
    c.close_path(); c.fill()
for dx in(40,LW-30): star(c2,x0+dx,H/2,11)
lay=arr(s2)[:,x0:].astype('f4'); lay=np.clip(lay+fuzz[:,x0:,None],0,255)
oy=(H-h)//2+2; ox=(LW-a.shape[1])//2+8; al=a[...,3:].astype('f4')/255
lay[oy:oy+h,ox:ox+a.shape[1]]=lay[oy:oy+h,ox:ox+a.shape[1]]*(1-al)+a[...,:3]*al
alpha=np.ones((H,LW),'f4'); alpha[:,:30]*=np.linspace(0,1,30)
cv2.imwrite(RIGHT,cv2.resize(np.dstack([lay.astype(np.uint8),(alpha*255).astype(np.uint8)]),None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
full=img.copy(); full[:,x0:]=lay.astype(np.uint8); cv2.imwrite('/tmp/claude-0/art/champ_full.png',full)
