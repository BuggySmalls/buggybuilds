# Emblem "Last Place Has a Pool" (#34): an inflatable kiddie pool on a patch of lawn, one bowling pin floating in it.
# Watercolor on a deckled round of cold-press paper. Usage: python pool.py OUT.png  (1024px RGBA, then emblem_out.py)
import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from wc import *
S=1024; p=Paper(S,S,7)
CX,CY=512,450; RX,RY=400,205; WALL=120
def ell(c,cx,cy,rx,ry): c.save(); c.translate(cx,cy); c.scale(rx,ry); c.arc(0,0,1,0,2*math.pi); c.restore()
def sil(c):
    ell(c,CX,CY,RX,RY); c.new_sub_path(); c.rectangle(CX-RX,CY,2*RX,WALL); c.new_sub_path(); ell(c,CX,CY+WALL,RX,RY)
POOL=None
# lawn: a loose green wash around the pool, then the pool's shadow on it
POOL=p.mask(lambda c:(sil(c),c.fill()),1.5)
p.wash(p.warp(p.mask(lambda c:(ell(c,CX+20,CY+WALL*.62,RX+90,RY+80),c.fill()),6),26,40,3)*(1-POOL),'8DB85A',.45,edge=1.0,gran=.6,bloom=.35,amp=7,seed=3)
p.wash(p.mask(lambda c:(ell(c,CX+20,CY+WALL*.75,RX+40,RY+40),c.fill()),14)*(1-POOL),'3F7A3A',.3,edge=.8,gran=.7,amp=7,seed=4)
p.wash(p.mask(lambda c:(ell(c,CX+46,CY+WALL+10,RX+14,RY+12),c.fill()),8)*(1-POOL),'5B4C86',.5,edge=.5,gran=.5,seed=5)
# grass strokes at the lawn's edge
def blades(c):
    r=np.random.default_rng(11)
    for _ in range(55):
        a=r.uniform(0,2*math.pi); x=CX+20+math.cos(a)*(RX+r.uniform(40,110)); y=CY+WALL*.62+math.sin(a)*(RY+r.uniform(30,90))
        c.move_to(x,y); c.line_to(x+r.uniform(-6,6),y-r.uniform(10,26))
p.wash(p.mask(lambda c:(c.set_line_width(3),blades(c),c.stroke()),.8)*(1-POOL),'3F7A3A',.45,edge=0,amp=1,seed=6)
# the pool wall: two inflated rings seen from the front, bottom ring first
def band(c,y0,y1):   # front half of a ring between two ellipse heights
    c.save(); c.translate(CX,0)
    c.move_to(-RX,y0); c.curve_to(-RX,y0+RY*1.33,RX,y0+RY*1.33,RX,y0); c.line_to(RX,y1); c.curve_to(RX,y1+RY*1.33,-RX,y1+RY*1.33,-RX,y1); c.close_path(); c.restore()
for k,(y0,col) in enumerate(((CY+WALL/2,'2F6FC4'),(CY,'2F6FC4'))):
    m=p.mask(lambda c:(band(c,y0,y0+WALL/2+4),c.fill()),1)
    p.wash(m,col,.55,edge=1.0,gran=.4,bloom=.2,amp=2,seed=10+k)
    # roundness: darker toward the bottom of each tube, a lifted highlight along its top
    sh=p.mask(lambda c:(band(c,y0+WALL*.3,y0+WALL/2+4),c.fill()),8)*m
    p.wash(sh,'1E2E78',.4,edge=.2,gran=.5,amp=2,seed=20+k)
    hl=p.mask(lambda c:(c.save(),c.translate(CX,0),c.move_to(-RX*.86,y0+26),c.curve_to(-RX*.6,y0+RY*1.12,RX*.6,y0+RY*1.12,RX*.86,y0+26),c.restore(),c.set_line_width(9),c.stroke()),4)
    p.lift(hl*m,.75)
# the top rim (the upper ring seen from above) and the water inside it
rim=p.mask(lambda c:(ell(c,CX,CY,RX,RY),c.fill()),1)
inner=p.mask(lambda c:(ell(c,CX,CY+4,RX-52,RY-30),c.fill()),1)
p.wash(np.clip(rim-inner,0,1),'2F6FC4',.55,edge=1,gran=.4,amp=2,seed=30)
p.wash(np.clip(rim-p.mask(lambda c:(ell(c,CX,CY-12,RX-18,RY-14),c.fill()),5),0,1)*(1-inner),'1E2E78',.3,edge=.2,amp=2,seed=31)
p.lift(p.mask(lambda c:(c.save(),c.translate(CX,CY),c.scale(RX-24,RY-14),c.arc(0,0,1,math.pi*1.08,math.pi*1.62),c.restore(),c.set_line_width(7),c.stroke()),3),.8)
# the pin, floating on its side at an angle, its shadow on the pool floor first
P=[(15,0),(14.7,.62),(14.2,.98),(13.5,1.22),(12.6,1.2),(11.75,1.02),(10.9,.93),(10,.98),(9.4,1.1),(8.6,1.42),(7.25,1.98),(5.9,2.32),(4.5,2.42),(3.4,2.3),(2.25,2.0),(.75,1.48),(0,1.2)]
PX,PY,ANG,U=530,452,math.radians(-14),27.0   # pin center, angle, px per unit
SY=.84
def pin(c,dx=0,dy=0,sx=1.0,sy=SY):
    c.save(); c.translate(PX+dx,PY+dy); c.rotate(ANG); c.scale(sx,sy)
    pts=[((h-7.5)*U,-r*U) for h,r in P]+[((h-7.5)*U,r*U) for h,r in P[::-1]]
    c.move_to(*pts[0]); [c.line_to(*q) for q in pts[1:]]; c.close_path(); c.restore()
pm=p.mask(lambda c:(pin(c),c.fill()),1); RES=1-np.clip(cv2.GaussianBlur(pm,(0,0),1.5)*1.4,0,1)
# water: cerulean glaze, a deeper glaze at the back, caustic net lifted out
p.wash(inner*RES,'4FC0D8',.5,edge=1.0,gran=.3,bloom=.2,amp=.8,seed=40)
back=p.mask(lambda c:(ell(c,CX,CY-RY*.55,RX*.85,RY*.55),c.fill()),20)*inner
p.wash(back*RES,'1D7FA6',.38,edge=.1,amp=.8,seed=41)
n=np.abs(p.noise(22,90)+.6*p.noise(9,91)); caus=np.clip(1-n/.16,0,1)*inner
p.lift(cv2.GaussianBlur(caus,(0,0),1.2)*RES,.5)
p.wash(p.mask(lambda c:(pin(c,30,56,1.02,SY),c.fill()),9)*RES*inner,'14507A',.55,edge=.5,amp=1,seed=50)
# the pin stays paper white; its roundness comes from glazes driven by where each pixel sits across the pin's width
X,Y=np.meshgrid(np.arange(S,dtype='f4'),np.arange(S,dtype='f4')); ca,sa=math.cos(ANG),math.sin(ANG)
lu=((X-PX)*ca+(Y-PY)*sa)/U+7.5; lv=(-(X-PX)*sa+(Y-PY)*ca)/(U*SY)          # lu = height along the pin, lv = across
hs=np.array([h for h,_ in P[::-1]]); rs=np.array([r for _,r in P[::-1]]); rr=np.interp(lu,hs,rs); t=np.clip(lv/np.maximum(rr,.3),-1,1)
core=np.clip((t-.05)/.8,0,1)**1.3*pm                      # shadow side (toward the viewer's bottom-right)
p.wash(cv2.GaussianBlur(core,(0,0),2),'8C88AC',.55,edge=.1,gran=.2,amp=.5,seed=51)
p.wash(cv2.GaussianBlur(np.clip((t-.55)/.35,0,1)*pm,(0,0),1.5),'4FC0D8',.55,edge=.3,amp=.6,seed=53)   # under the waterline
p.lift(cv2.GaussianBlur(np.clip(1-np.abs(t+.5)/.16,0,1)*pm*(lu>1.5)*(lu<13.8),(0,0),2),.7)          # highlight streak
def stripes(c):
    for h in(10.2,11.1):
        c.save(); c.translate(PX,PY); c.rotate(ANG); c.scale(1,SY); c.rectangle((h-7.5)*U-7,-1.5*U,14,3*U); c.restore()
sm=p.mask(lambda c:(stripes(c),c.fill()),.8)*pm
p.wash(sm,'D23A2A',.9,edge=.8,amp=.6,seed=52); p.wash(sm*np.clip((t+.1)/.9,0,1),'6A1020',.45,edge=0,amp=.5,seed=55)
# broken rings spreading from where it landed: lifted light lines with a darker trough beside them
def ripples(c):
    r=np.random.default_rng(5)
    for k,s_ in enumerate((1.14,1.34,1.6)):
        for a0 in np.arange(0,2*math.pi,math.pi/3):
            a1=a0+r.uniform(.4,.85)
            c.save(); c.translate(PX,PY+4); c.rotate(ANG); c.scale(8.3*U*s_,2.0*U*s_*SY); c.arc(0,0,1,a0+r.uniform(0,.3),a1); c.restore(); c.new_sub_path()
rp=p.mask(lambda c:(c.set_line_width(3),ripples(c),c.stroke()),1)*inner*(1-cv2.GaussianBlur(pm,(0,0),8)*1.6).clip(0,1)
p.wash(np.roll(rp,3,0)*.8,'1D7FA6',.45,edge=0,amp=1,seed=54); p.lift(cv2.GaussianBlur(rp,(0,0),.8),.6)
# pencil underdrawing: the pool's rims and the pin, loose
def sketch(c):
    ell(c,CX+2,CY+1,RX+2,RY); c.new_sub_path()
    for dy in(WALL/2,WALL): c.save(); c.translate(CX+2,CY+dy+1); c.scale(RX+2,RY+3); c.arc(0,0,1,0,math.pi); c.restore(); c.new_sub_path()
    c.move_to(CX-RX-1,CY); c.line_to(CX-RX+2,CY+WALL); c.move_to(CX+RX+1,CY); c.line_to(CX+RX-1,CY+WALL)
    c.new_sub_path(); pin(c,1,1)
p.pencil(sketch,.32,1.5)
img=p.out()
# deckled round of paper: everything outside goes transparent
a=p.mask(lambda c:(ell(c,512,505,472,468),c.fill()),2); a=p.warp(a,7,24,77); a=(cv2.GaussianBlur(a,(0,0),1.1)>.5).astype('f4')
a=cv2.GaussianBlur(a,(0,0),.8)
cv2.imwrite(sys.argv[1],np.dstack([img,(a*255).astype(np.uint8)]))
