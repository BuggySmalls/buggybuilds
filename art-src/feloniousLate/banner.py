# Banner "Fashionably Felonious": a Dali dusk. Deep blue sky to apricot at a low horizon, a flat ochre plain with a far
# mesa and a bare dead branch at the left; the melted-clock pin lies at the right end (the emblem render, as a layer).
# Usage: python banner.py CLOCK_RENDER.png BG.jpg LEFT.png RIGHT.png
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..'))
from banner_kit import *
REN,BG,LEFT,RIGHT=sys.argv[1:5]
HZ=168
def scene(c,x0,x1):
    g=cairo.LinearGradient(0,0,0,HZ)
    for t,col in((0,'1B2A5C'),(.55,'4E5A8A'),(.85,'D99A6C'),(1,'F2C690')): g.add_color_stop_rgb(t,*rgb(col))
    c.set_source(g); c.rectangle(x0,0,x1-x0,HZ); c.fill()
    g=cairo.LinearGradient(0,HZ,0,H)
    for t,col in((0,'A8743F'),(.35,'8E5C2E'),(1,'5E3A1A')): g.add_color_stop_rgb(t,*rgb(col))
    c.set_source(g); c.rectangle(x0,HZ,x1-x0,H-HZ); c.fill()
s,c=new(); scene(c,0,W); bg=tex(arr(s),1.8,1,3); save(bg,BG); NZ=bg.astype('f4')-arr(s).astype('f4')
# left layer: a far mesa on the horizon + a dead branch rising from the ground
s,c=new(); scene(c,0,260)
c.move_to(0,HZ); c.line_to(18,HZ-26); c.line_to(80,HZ-28); c.line_to(104,HZ-14); c.line_to(140,HZ-12); c.line_to(156,HZ); c.close_path(); c.set_source_rgba(*rgb('6A5A7A'),.75); c.fill()
c.set_source_rgb(*rgb('2A1A10')); c.set_line_cap(cairo.LINE_CAP_ROUND)
for (pts,w) in(([(196,H),(194,200),(186,150),(170,96),(160,60)],9),([(188,160),(214,128),(236,118)],5),([(176,112),(150,92),(138,96)],4),([(165,78),(178,52)],3)):
    c.set_line_width(w); c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.stroke()
c.set_source_rgba(0,0,0,.22); c.move_to(196,H-2); c.line_to(258,H-12); c.line_to(258,H-4); c.close_path(); c.fill()
l=np.clip(arr(s)[:,:260].astype('f4')+NZ[:,:260],0,255).astype(np.uint8); a=np.ones((H,260),'f4'); a[:,-50:]*=np.linspace(1,0,50)
cv2.imwrite(LEFT,cv2.resize(np.dstack([l,(a*255).astype(np.uint8)]),None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
# right layer: the clock-pin standing on the plain, with a long shadow stretching left
r=cv2.imread(REN,-1); ys,xs=np.where(r[...,3]>200); r=r[ys.min():ys.max()+1,xs.min():xs.max()+1]   # solid object only, no soft shadow
h=150; r=cv2.resize(r,(int(r.shape[1]*h/r.shape[0]),h),interpolation=cv2.INTER_AREA)
LW=r.shape[1]+150; x0=W-LW; lay=bg[:,x0:].astype('f4').copy()
base=H-34; ox=LW-r.shape[1]-24; oy=base-h
sh=np.zeros((H,LW),'f4')   # a long soft ellipse of shadow running left from the pin's base
cv2.ellipse(sh,(ox+r.shape[1]//2-50,base-6),(r.shape[1]//2+60,8),0,0,360,1,-1)
sh=cv2.GaussianBlur(sh,(0,0),5)*.45; lay*=1-sh[...,None]
al=r[...,3:].astype('f4')/255; lay[oy:oy+h,ox:ox+r.shape[1]]=lay[oy:oy+h,ox:ox+r.shape[1]]*(1-al)+r[...,:3]*al
a=np.ones((H,LW),'f4'); a[:,:50]*=np.linspace(0,1,50)
cv2.imwrite(RIGHT,cv2.resize(np.dstack([np.clip(lay,0,255).astype(np.uint8),(a*255).astype(np.uint8)]),None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
full=bg.copy(); full[:,:260]=l; full[:,x0:]=np.clip(lay,0,255).astype(np.uint8); cv2.imwrite('/tmp/claude-0/art/desert_full.png',full)
