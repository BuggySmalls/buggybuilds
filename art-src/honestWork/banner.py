# Banner "Honest Day's Work": a factory time card. Manila stock, printed ruled rows and a red margin, the card's slot notch,
# and at the right end the week's punches stamped by the time clock in purple ink (IN 6:58 / OUT 3:31 ...) with a red OT stamp.
# Ruled rows stretch (bg); the stamped column is the right layer. Usage: python banner.py BG.jpg RIGHT.png
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..'))
from banner_kit import *
BG,RIGHT,LEFT=sys.argv[1:4]
CARD=rgb('E9D6A8'); RULE=rgb('8C6A3A'); RED=rgb('B8322A'); INK=rgb('4A3570')
ROWS=[34+k*33 for k in range(7)]
def card(c,x0,x1):
    c.set_source_rgb(*CARD); c.rectangle(x0,0,x1-x0,H); c.fill()
    for y in ROWS: c.set_source_rgba(*RULE,.55); c.set_line_width(1.6); c.move_to(x0,y); c.line_to(x1,y); c.stroke()
    c.set_source_rgba(*RED,.6); c.set_line_width(2.2); c.move_to(x0,20); c.line_to(x1,20); c.stroke(); c.move_to(x0,H-14); c.line_to(x1,H-14); c.stroke()
s,c=new(); card(c,0,W)
img=arr(s).astype('f4')
r=np.random.default_rng(5)
fib=cv2.resize(r.normal(0,1,(H,W//3)).astype('f4'),(W,H))*4+cv2.GaussianBlur(r.normal(0,1,(H,W)).astype('f4'),(0,0),.7)*4
stain=cv2.resize(r.normal(0,1,(3,10)).astype('f4'),(W,H),interpolation=cv2.INTER_CUBIC)*4
def paper(a,x0=0): return np.clip(a+(fib[:,x0:x0+a.shape[1]]+stain[:,x0:x0+a.shape[1]])[...,None]*np.array([.7,.85,1.0]),0,255)
save(paper(img).astype(np.uint8),BG)
# right layer: the clock's stamps + OT stamp
LW=330; x0=W-LW
s2,c2=new(); card(c2,x0,W)
c2.select_font_face('DejaVu Sans Mono',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD)
punch=[('6:58','3:31'),('6:57','3:30'),('6:59','4:47'),('6:58','3:30'),('6:56','5:12'),('','')]
lay=arr(s2)[:,x0:].astype('f4'); lay=paper(lay,x0)
def stamp(draw,col,alpha=.85,blur=.7,jit=1.2):
    s3,c3=new(); c3.set_source_rgb(1,1,1); draw(c3); m=np.frombuffer(s3.get_data(),np.uint8).reshape(H,W,4)[:,x0:,3].astype('f4')/255
    m=np.clip(cv2.GaussianBlur(m,(0,0),blur)*1.25,0,1)*np.clip(.85+r.normal(0,.2,m.shape),0,1)   # patchy ink
    return m[...,None]*alpha, np.array(col[::-1])*255
for i,(a,b) in enumerate(punch):
    if not a: continue
    def d(c3,a=a,b=b,i=i):
        c3.select_font_face('DejaVu Sans Mono',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD); c3.set_font_size(17)
        dx=r.uniform(-2,2); c3.move_to(x0+70+dx,ROWS[i]+23); c3.show_text(a); c3.move_to(x0+170+dx,ROWS[i]+23); c3.show_text(b)
    m,col=stamp(d,INK if i!=2 and i!=4 else RED,.95); lay=lay*(1-m)+col*m
def ot(c3):
    c3.save(); c3.translate(x0+262,150); c3.rotate(-.24); c3.set_line_width(4); c3.rectangle(-36,-24,72,48); c3.stroke()
    c3.select_font_face('DejaVu Sans',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD); c3.set_font_size(34); e=c3.text_extents('OT'); c3.move_to(-e[2]/2-e[0],-e[3]/2-e[1]); c3.show_text('OT'); c3.restore()
m,col=stamp(ot,RED,.8,.9); lay=lay*(1-m)+col*m
# the time-clock's slot notch cut into the card edge (top right)
lay[:,:]=lay
alpha=np.ones((H,LW),'f4'); f=40; alpha[:,:f]*=np.linspace(0,1,f)
cv2.imwrite(RIGHT,cv2.resize(np.dstack([np.clip(lay,0,255).astype(np.uint8),(alpha*255).astype(np.uint8)]),None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
# left layer: the printed day labels (so they never stretch)
s4,c4=new(); card(c4,0,90); c4.select_font_face('DejaVu Sans',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD); c4.set_font_size(12); c4.set_source_rgba(*RULE,.9)
for i,d in enumerate(['MON','TUE','WED','THU','FRI','SAT']): c4.move_to(12,ROWS[i]+21); c4.show_text(d)
c4.set_font_size(9); c4.move_to(12,14); c4.show_text('NO. 0300')
lf=paper(arr(s4)[:,:90].astype('f4')); la=np.ones((H,90),'f4'); la[:,-30:]*=np.linspace(1,0,30)
cv2.imwrite(LEFT,cv2.resize(np.dstack([lf.astype(np.uint8),(la*255).astype(np.uint8)]),None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
full=paper(img).copy(); full[:,x0:]=lay; full[:,:90]=lf; cv2.imwrite('/tmp/claude-0/art/card_full.png',full.astype(np.uint8))
