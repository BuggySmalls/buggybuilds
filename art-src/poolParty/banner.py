# Banner "Last Place Has a Pool": looking straight down into a long inflatable kiddie pool on the lawn, watercolor.
# The blue ring runs along the top and bottom (so the middle can stretch), its rounded ends are the left and right layers,
# and the bowling pin floats at the right end. Usage: python banner.py BG.jpg LEFT.png RIGHT.png
import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from wc import *
W,H=1440,264; LW,RW=176,330   # left / right layer widths (banner px)
ENDS=True
def paint(ENDS):
  global p
  p=Paper(W,H,21)
  T=46; R=H/2                       # ring tube width, end radius

  def stadium(c,inset):
      r=R-inset
      if not ENDS: c.new_path(); c.rectangle(-60,R-r,W+120,2*r); return
      c.new_path(); c.arc(R,R,r,math.pi/2,3*math.pi/2); c.arc(W-R,R,r,-math.pi/2,math.pi/2); c.close_path()
  outer=p.mask(lambda c:(stadium(c,-3),c.fill()),1); inner=p.mask(lambda c:(stadium(c,T),c.fill()),1)
  # lawn in the corners outside the ring
  p.wash(1-outer,'8DB85A',.55,edge=.9,gran=.6,bloom=.4,amp=4,seed=1); p.wash((1-outer)*np.clip(p.noise(30,2)+.2,0,1),'3F7A3A',.35,edge=.6,amp=4,seed=2)
  ring=np.clip(outer-inner,0,1)
  p.wash(ring,'2F6FC4',.58,edge=1.0,gran=.4,bloom=.2,amp=1.5,seed=3)
  # tube roundness: shade the outer half of the tube, lift a highlight line along its middle
  mid=p.mask(lambda c:(stadium(c,T*.42),c.set_line_width(5),c.stroke()),2.5)
  shade=np.clip(outer-p.mask(lambda c:(stadium(c,T*.5),c.fill()),5),0,1)
  p.wash(shade*ring,'1E2E78',.38,edge=.2,amp=1.5,seed=4); p.lift(mid*ring,.7)
  p.wash(np.clip(p.mask(lambda c:(stadium(c,T-8),c.fill()),3)-inner,0,1),'1E2E78',.3,edge=.2,amp=1,seed=5)   # where the tube meets the water
  # water
  PX,PY,ANG,U,SY=1278,128,math.radians(-7),12.6,.84
  P=[(15,0),(14.7,.62),(14.2,.98),(13.5,1.22),(12.6,1.2),(11.75,1.02),(10.9,.93),(10,.98),(9.4,1.1),(8.6,1.42),(7.25,1.98),(5.9,2.32),(4.5,2.42),(3.4,2.3),(2.25,2.0),(.75,1.48),(0,1.2)]
  def pin(c,dx=0,dy=0,sy=SY):   # head points left, toward the title
      c.save(); c.translate(PX+dx,PY+dy); c.rotate(ANG); c.scale(-1,sy)
      pts=[((h-7.5)*U,-r*U) for h,r in P]+[((h-7.5)*U,r*U) for h,r in P[::-1]]
      c.move_to(*pts[0]); [c.line_to(*q) for q in pts[1:]]; c.close_path(); c.restore()
  pm=p.mask(lambda c:(pin(c),c.fill()),1)*(1 if ENDS else 0); RES=1-np.clip(cv2.GaussianBlur(pm,(0,0),1.2)*1.4,0,1)
  p.wash(inner*RES,'4FC0D8',.5,edge=1.0,gran=.3,bloom=.25,amp=.8,seed=6)
  p.wash(inner*RES*np.clip(.5+p.noise(80,7)*.6,0,1),'1D7FA6',.25,edge=.2,amp=.8,seed=8)
  n=np.abs(p.noise(16,9)+.6*p.noise(7,10)); p.lift(cv2.GaussianBlur(np.clip(1-n/.15,0,1)*inner*RES,(0,0),1),.5)
  p.wash(p.mask(lambda c:(pin(c,18,30),c.fill()),6)*RES*inner*(1 if ENDS else 0),'14507A',.55,edge=.5,amp=1,seed=11)
  X,Y=np.meshgrid(np.arange(W,dtype='f4'),np.arange(H,dtype='f4')); ca,sa=math.cos(ANG),math.sin(ANG)
  lu=-((X-PX)*ca+(Y-PY)*sa)/U+7.5; lv=(-(X-PX)*sa+(Y-PY)*ca)/(U*SY)
  rr=np.interp(lu,[h for h,_ in P[::-1]],[r for _,r in P[::-1]]); t=np.clip(lv/np.maximum(rr,.3),-1,1)
  p.wash(cv2.GaussianBlur(np.clip((t-.05)/.8,0,1)**1.3*pm,(0,0),1.5),'8C88AC',.55,edge=.1,amp=.4,seed=12)
  p.wash(cv2.GaussianBlur(np.clip((t-.55)/.35,0,1)*pm,(0,0),1.2),'4FC0D8',.55,edge=.3,amp=.5,seed=13)
  p.lift(cv2.GaussianBlur(np.clip(1-np.abs(t+.5)/.16,0,1)*pm*(lu>1.5)*(lu<13.8),(0,0),1.5),.7)
  def stripes(c):
      for h in(10.2,11.1): c.save(); c.translate(PX,PY); c.rotate(ANG); c.scale(-1,SY); c.rectangle((h-7.5)*U-4.5,-1.5*U,9,3*U); c.restore()
  sm=p.mask(lambda c:(stripes(c),c.fill()),.7)*pm; p.wash(sm,'D23A2A',.9,edge=.8,amp=.5,seed=14)
  def ripples(c):
      r=np.random.default_rng(5)
      for s_ in(1.14,1.36,1.62):
          for a0 in np.arange(0,2*math.pi,math.pi/3):
              c.save(); c.translate(PX,PY+3); c.rotate(ANG); c.scale(8.3*U*s_,2.0*U*s_*SY); c.arc(0,0,1,a0+r.uniform(0,.3),a0+r.uniform(.4,.85)); c.restore(); c.new_sub_path()
  rp=p.mask(lambda c:(c.set_line_width(2.4),ripples(c),c.stroke()),.8)*inner*(1 if ENDS else 0)*(1-cv2.GaussianBlur(pm,(0,0),6)*1.6).clip(0,1)
  p.wash(np.roll(rp,2,0)*.8,'1D7FA6',.45,edge=0,amp=.8,seed=15); p.lift(cv2.GaussianBlur(rp,(0,0),.7),.6)
  p.pencil(lambda c:(stadium(c,-1),stadium(c,T+1)),.25,1.2)
  return p.out()
# the background is the same painting with straight bands and no pin (it stretches); the ends + pin become layers
img=paint(True); bg=paint(False)
cv2.imwrite(sys.argv[1],bg,[cv2.IMWRITE_JPEG_QUALITY,90])
def layer(x0,x1,feather_left):
    a=np.ones((H,x1-x0),'f4'); f=36
    ramp=np.linspace(0,1,f)
    if feather_left: a[:,:f]*=ramp
    else: a[:,-f:]*=ramp[::-1]
    q=np.dstack([img[:,x0:x1],(a*255).astype(np.uint8)])
    cv2.imwrite(sys.argv[2] if not feather_left else sys.argv[3],cv2.resize(q,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
layer(0,LW,False); layer(W-RW,W,True)
cv2.imwrite('/tmp/claude-0/art/pool_banner_full.png',img)
