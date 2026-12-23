# Banner "Identical Triplets, Separate Lawyers": a police lineup. Grey-green block wall with the height chart in inches
# (a pin is 15 inches), numbers 1 2 3 above the spots, and the three pins at the right end pointing at each other,
# their shadows on the wall. The chart stretches; the pins are the right layer. Usage: python banner.py RENDER.png BG.jpg RIGHT.png
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..'))
from banner_kit import *
REN,BG,RIGHT=sys.argv[1:4]
FL=250; IN=12.2          # floor line (px) and px per inch: 19.5 inches fit above the floor
WALL=rgb('B7BCAE'); INK=rgb('1C1F1A')
def chart(c,x0,x1,labels=True):
    c.set_source_rgb(*WALL); c.rectangle(x0,0,x1-x0,H); c.fill()
    for k in range(0,21):
        y=FL-k*IN
        if y<0: break
        major=k%6==0
        if not major and k%2: continue
        c.set_source_rgba(*INK,.8 if major else .28); c.set_line_width(3 if major else 1.3)
        c.move_to(x0,y); c.line_to(x1,y); c.stroke()
    c.set_source_rgb(*rgb('8E9386')); c.rectangle(x0,FL,x1-x0,H-FL); c.fill()           # the floor strip
    c.set_source_rgba(*INK,.9); c.set_line_width(3); c.move_to(x0,FL); c.line_to(x1,FL); c.stroke()
s,c=new(); chart(c,0,W)
c.select_font_face('Oswald',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD)
for k in(6,12,18):   # inch marks at both ends so the stretch keeps them
    for x,al in((14,'l'),(W-14,'r')):
        c.set_font_size(20); t=f'{k}"'; e=c.text_extents(t); c.move_to(x if al=='l' else x-e[2],FL-k*IN-6); c.set_source_rgba(*INK,.85); c.show_text(t)
bg=arr(s)
r=np.random.default_rng(4)
# painted block wall: mortar joints every 4 inches, faint, and a little grime
blk=np.zeros((H,W),'f4')
for y in range(int(FL-4*IN),-1,-int(4*IN)): blk[max(y-1,0):y+1]=1
GR=cv2.resize(r.normal(0,1,(H//6,W//6)).astype('f4'),(W,H),interpolation=cv2.INTER_CUBIC)[...,None]*5+r.normal(0,3,(H,W,1)).astype('f4')   # same grime for the wall and the layer
def grime(img,x0=0): return np.clip(img.astype('f4')+GR[:,x0:x0+img.shape[1]],0,255)
bgf=grime(bg)-blk[...,None]*10
save(np.clip(bgf,0,255).astype(np.uint8),BG)
# --- the right layer: the render dropped onto the same wall
a=cv2.imread(REN,-1).astype('f4'); al=a[...,3]/255
solid=(al>.97)&(a[...,:3].mean(-1)>90); ys,xs=np.where(solid)
bot,top=ys.max(),ys.min(); sc_=15*IN/(bot-top)
a=cv2.resize(a,None,fx=sc_,fy=sc_,interpolation=cv2.INTER_AREA); al=a[...,3:]/255
xs=(xs*sc_).astype(int); left,right=xs.min(),xs.max(); bot=int(bot*sc_)
LW=(right-left)+150; x0=W-LW
s2,c2=new(); chart(c2,x0,W,False)
c2.select_font_face('Oswald',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD)
lay=arr(s2)[:, x0:].astype('f4'); lay=grime(lay,x0)-blk[:,x0:,None]*10
ox=W-60-right-x0; oy=FL-bot
h,w=a.shape[:2]; X0,Y0=max(ox,0),max(oy,0); X1,Y1=min(ox+w,LW),min(oy+h,H)
sub=a[Y0-oy:Y1-oy,X0-ox:X1-ox]; sa=sub[...,3:]/255
lay[Y0:Y1,X0:X1]=lay[Y0:Y1,X0:X1]*(1-sa)+sub[...,:3]*sa
# numbers 1 2 3 stenciled above each spot
cent=[]; n,lab=cv2.connectedComponents(cv2.resize(solid.astype(np.uint8),(w,h),interpolation=cv2.INTER_NEAREST))
for k in range(1,n):
    yy,xx=np.where(lab==k)
    if len(xx)>3000: cent.append(xx.mean()+ox)
cent=sorted(cent)
s3,c3=new(); c3.select_font_face('Oswald',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD); c3.set_font_size(30); c3.set_source_rgb(*INK)
for i,cx in enumerate(cent[:3]):
    t=str(i+1); e=c3.text_extents(t); c3.move_to(cx-e[2]/2-e[0],FL-16.6*IN-2); c3.show_text(t)
num=np.frombuffer(s3.get_data(),np.uint8).reshape(H,W,4)[:,:LW,3:].astype('f4')/255
lay=lay*(1-num*.9)+np.array(INK[::-1])*255*num*.9
alpha=np.ones((H,LW),'f4'); f=40; alpha[:,:f]*=np.linspace(0,1,f)
out=np.dstack([np.clip(lay,0,255).astype(np.uint8),(alpha*255).astype(np.uint8)])
cv2.imwrite(RIGHT,cv2.resize(out,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
cv2.imwrite('/tmp/claude-0/art/tri_banner_full.png',np.hstack([np.clip(bgf[:,:x0],0,255).astype(np.uint8),np.clip(lay,0,255).astype(np.uint8)]))
print('layer width',LW,'pins',len(cent))
