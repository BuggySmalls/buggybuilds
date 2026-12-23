# Banner worlds for the Dec 23 run 5 titles: one painted background per joke (stretches) + the emblem render as the right layer.
# Usage: python worlds.py KIND RENDER.png BG.jpg RIGHT.png      KIND = ice | deli | spa | infield | battery
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from banner_kit import *
KIND,REN,BG,RIGHT=sys.argv[1:5]
r=np.random.default_rng(7)
def noise(k,amt): return cv2.resize(r.normal(0,1,(max(2,H//k),max(2,W//k))).astype('f4'),(W,H),interpolation=cv2.INTER_CUBIC)*amt
s,c=new()
if KIND=='ice':   # a frosted-over freezer window: deep blue glass, frost creeping in from top and bottom
    g=cairo.LinearGradient(0,0,0,H); [g.add_color_stop_rgb(t,*rgb(col)) for t,col in((0,'0B1F4A'),(.5,'123873'),(1,'0B1F4A'))]; c.set_source(g); c.paint()
    img=arr(s).astype('f4'); yy=np.arange(H)[:,None]
    edge=np.clip(1-np.minimum(yy,H-yy)/80,0,1)**1.4
    edge=np.clip(1-np.minimum(yy,H-yy)/46,0,1)**1.6
    fr=np.clip(edge*(1+noise(8,.5))+noise(40,.08),0,1)
    crys=(np.abs(noise(2,1))<.06).astype('f4')*edge
    img=img*(1-fr[...,None]*.85)+np.array([255,240,225])*fr[...,None]*.85; img=np.clip(img+crys[...,None]*90,0,255)
elif KIND=='deli':   # red-and-white checkered deli paper, a little grease-translucent here and there, creases
    sq=44
    for y in range(0,H,sq):
        for x in range(0,W,sq):
            c.rectangle(x,y,sq,sq); c.set_source_rgb(*(rgb('B5141A') if (x//sq+y//sq)%2 else rgb('F1EBE0'))); c.fill()
    img=arr(s).astype('f4'); img=img*.82+np.array([200,205,215])*.18; img+=noise(2,5)[...,None]; grease=np.clip(noise(40,1)-.6,0,1)[...,None]; img=img*(1-grease*.25)+np.array([120,170,200])*grease*.25
    for x in(380,760): img[:,x-1:x+1]*=.85
elif KIND=='spa':   # dark warm spa wall: honed slate tiles, soft candle glow
    c.set_source_rgb(*rgb('1C1512')); c.paint()
    img=arr(s).astype('f4')+noise(30,6)[...,None]+noise(3,3)[...,None]
    for x in range(0,W,180): img[:,x:x+2]*=.55
    img[86:88]*=.55; img[176:178]*=.55
    yy,xx=np.mgrid[0:H,0:W]; glow=np.exp(-(((xx-120)/260)**2+((yy-180)/150)**2)); img+=glow[...,None]*np.array([20,70,140])
elif KIND=='infield':   # infield dirt raked smooth, a chalk line along the bottom, grass along the top
    g=cairo.LinearGradient(0,0,0,H); [g.add_color_stop_rgb(t,*rgb(col)) for t,col in((0,'6A3618'),(1,'51290F'))]; c.set_source(g); c.paint()
    img=arr(s).astype('f4')+noise(2,9)[...,None]+noise(15,6)[...,None]
    rake=np.sin(np.arange(W)/5.0)[None,:]*4; img+=rake[...,None]
    img[:30]=np.array([25,70,22])+noise(1,14)[:30,:,None]; img[30:33]=img[30:33]*.6
    img[H-34:H-26]=np.array([228,232,232])+noise(1,6)[H-34:H-26,:,None]
elif KIND=='battery':   # the battery's own label: yellow with heavy black bands, embossed warning text strip
    c.set_source_rgb(*rgb('F2B705')); c.paint(); c.set_source_rgb(*rgb('111111')); c.rectangle(0,0,W,30); c.fill(); c.rectangle(0,H-30,W,30); c.fill()
    c.select_font_face('DejaVu Sans',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD); c.set_font_size(15); c.set_source_rgb(*rgb('F2B705'))
    t='HIGH OUTPUT  ·  MAINTENANCE FREE  ·  12 VOLT  ·  DO NOT TIP  ·  '; x=10
    while x<W: c.move_to(x,H-10); c.show_text(t); x+=c.text_extents(t)[4]
    img=arr(s).astype('f4')+noise(2,4)[...,None]
img=np.clip(img,0,255).astype(np.uint8); save(img,BG)
a=cv2.imread(REN,-1); a[...,3]=np.where(a[...,3]<170,0,a[...,3]); ys,xs=np.where(a[...,3]>150); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]
h=int(H*(.82 if KIND!='battery' else .78)); w=int(a.shape[1]*h/a.shape[0])
if w>420: w=420; h=int(a.shape[0]*w/a.shape[1])
a=cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA)
LW=w+90; x0=W-LW; lay=img[:,x0:].astype('f4').copy(); oy=(H-h)//2+6; ox=LW-w-30
al=a[...,3:].astype('f4')/255
lay[oy:oy+h,ox:ox+w]=lay[oy:oy+h,ox:ox+w]*(1-al)+a[...,:3]*al
alpha=np.ones((H,LW),'f4'); alpha[:,:40]*=np.linspace(0,1,40)
cv2.imwrite(RIGHT,cv2.resize(np.dstack([np.clip(lay,0,255).astype(np.uint8),(alpha*255).astype(np.uint8)]),None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
full=img.copy(); full[:,x0:]=np.clip(lay,0,255).astype(np.uint8); cv2.imwrite('/tmp/claude-0/art/w_'+KIND+'.png',full)
