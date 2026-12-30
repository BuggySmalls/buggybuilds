# "Two in the Pink, One in the Stink" (#110) banner: a pro-shop drilling spec sheet. Navy drafting ink on vellum,
# the grip drawn to scale: two finger holes filled pink, the thumb filled brown and stippled, centre lines,
# span dimension, deadpan callouts, a red DO NOT CLEAN stamp. Drawn at 4x, downsampled.
# Usage: python spec.py OUTDIR  -> pinkstink.jpg (1440x264, stretched) + pinkstink-r.png (pinned right)
import sys, math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
import random as rr
OUT=sys.argv[1]; K=4; random.seed(110)
INK=(28,40,78); PINK=(236,72,132); BRN=(104,62,30); RED=(196,40,36); PAPER=(238,233,219)
F=lambda s,b=True: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf' if b else '/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed.ttf', s*K)
def paper(w,h):
    a=np.array(Image.new('RGB',(w,h),PAPER)).astype('f4'); n=np.random.default_rng(1).normal(0,3.2,(h,w,1)); a+=n
    y,x=np.mgrid[:h,:w]; a*=1-.07*(((x/w-.5)**2+(y/h-.5)**2)*2)[...,None]
    return Image.fromarray(np.clip(a,0,255).astype('u1'))
# ---- background (stretched): vellum, faint grid, border with zone ticks
W,H=1440,264; bg=paper(W*K,H*K); d=ImageDraw.Draw(bg)
for x in range(0,W,12): d.line([(x*K,0),(x*K,H*K)],fill=(214,220,226),width=K if x%60 else 2*K)
for y in range(0,H,12): d.line([(0,y*K),(W*K,y*K)],fill=(214,220,226),width=K if y%60 else 2*K)
m=10; d.rectangle([m*K,m*K,(W-m)*K,(H-m)*K],outline=INK,width=3*K); m2=18; d.rectangle([m2*K,m2*K,(W-m2)*K,(H-m2)*K],outline=INK,width=K)
for i in range(1,12):
    x=W*i/12; d.line([(x*K,m*K),(x*K,m2*K)],fill=INK,width=K); d.line([(x*K,(H-m2)*K),(x*K,(H-m)*K)],fill=INK,width=K)
bg.resize((W,H),Image.LANCZOS).save(f'{OUT}/pinkstink.jpg',quality=88)
# ---- right layer: the grip drawing, sideways like a real layout sheet (thumb left, fingers stacked right)
RW,RH=430,264; L=paper(RW*K,RH*K); d=ImageDraw.Draw(L)
for x in range(0,RW,12): d.line([(x*K,0),(x*K,RH*K)],fill=(214,220,226),width=K if (x+10)%60 else 2*K)
for y in range(0,RH,12): d.line([(0,y*K),(RW*K,y*K)],fill=(214,220,226),width=K if y%60 else 2*K)
def P(x,y): return (x*K,y*K)
cx,cy,R=300,132,330   # the ball outline: a big arc through the left of the patch
d.arc([P(cx-R,cy-R),P(cx+R,cy+R)],150,210,fill=INK,width=3*K); d.arc([P(cx-R+9,cy-R+9),P(cx+R-9,cy+R-9)],150,210,fill=INK,width=K)
def dashdot(a,b,w=1):
    (x0,y0),(x1,y1)=a,b; L_=math.hypot(x1-x0,y1-y0); ux,uy=(x1-x0)/L_,(y1-y0)/L_; t=0; pat=[(14,1),(4,0),(3,1),(4,0)]; i=0
    while t<L_:
        s_,on=pat[i%4]; e=min(t+s_,L_)
        if on: d.line([P(x0+ux*t,y0+uy*t),P(x0+ux*e,y0+uy*e)],fill=INK,width=w*K)
        t=e; i+=1
T,F1,F2=(150,132),(300,78),(300,186); rf,rt=40,48
def hole(c,r,fill,core):
    x,y=c; d.ellipse([P(x-r,y-r),P(x+r,y+r)],fill=fill,outline=INK,width=3*K)
    d.ellipse([P(x-r*.6,y-r*.6),P(x+r*.6,y+r*.6)],fill=core,outline=INK,width=2*K)
hole(F1,rf,PINK,(196,44,100)); hole(F2,rf,PINK,(196,44,100)); hole(T,rt,BRN,(78,44,20))
# section hatching on the pink insert rings
for c in (F1,F2):
    x,y=c
    for k in range(-90,91,9):
        pts=[(x+k+u*.7-45,y-u*.7+45) for u in range(0,130)]
        seg=[]
        for px,py in pts:
            if rf*.6+1<math.hypot(px-x,py-y)<rf-2: seg.append(P(px,py))
            elif seg: d.line(seg,fill=(170,36,92),width=K); seg=[]
        if seg: d.line(seg,fill=(170,36,92),width=K)
# crust: stipple + cracks on the thumb slug
x,y=T
for _ in range(3800):
    a_=rr.random()*2*math.pi; r=rt*math.sqrt(rr.random())
    if r<rt-2.5:
        px,py=x+r*math.cos(a_),y+r*math.sin(a_); d.ellipse([P(px-.6,py-.6),P(px+.6,py+.6)],fill=(50,26,10) if rr.random()<.6 else (160,112,62))
for _ in range(11):
    a_=rr.random()*2*math.pi; r0=rt*.2; pts=[(x+r0*math.cos(a_),y+r0*math.sin(a_))]
    for s_ in range(5): a_+=rr.uniform(-.45,.45); r0+=rt*.14; pts.append((x+r0*math.cos(a_),y+r0*math.sin(a_)))
    d.line([P(*q) for q in pts if math.hypot(q[0]-x,q[1]-y)<rt-3],fill=(36,18,6),width=K)
d.ellipse([P(x-rt,y-rt),P(x+rt,y+rt)],outline=INK,width=3*K)
# centre lines through every hole (they make it a drawing, not a face)
dashdot((92,132),(214,132)); dashdot((150,72),(150,192)); dashdot((300,18),(300,246)); dashdot((246,78),(354,78)); dashdot((246,186),(354,186))
dashdot((150,132),(300,78)); dashdot((150,132),(300,186))
def arrow(x,y,dx,dy):
    n=math.hypot(dx,dy); dx,dy=dx/n,dy/n; d.polygon([P(x,y),P(x+dx*11-dy*4,y+dy*11+dx*4),P(x+dx*11+dy*4,y+dy*11-dx*4)],fill=INK)
# span dimension along the bottom: thumb centre to finger centre
Y=240; d.line([P(150,Y),P(300,Y)],fill=INK,width=K); arrow(150,Y,1,0); arrow(300,Y,-1,0)
d.line([P(150,192),P(150,Y+6)],fill=INK,width=K); d.line([P(300,232),P(300,Y+6)],fill=INK,width=K)
d.rectangle([P(196,Y-8),P(254,Y+8)],fill=PAPER); d.text(P(199,Y-8),'SPAN 4¼"',font=F(11),fill=INK)
def callout(frm,to,txt,left=False):
    d.line([P(*frm),P(*to)],fill=INK,width=K); d.ellipse([P(frm[0]-2,frm[1]-2),P(frm[0]+2,frm[1]+2)],fill=INK)
    w=d.textlength(txt,font=F(11))/K+6
    e=(to[0]-w,to[1]) if left else (to[0]+w,to[1]); d.line([P(*to),P(*e)],fill=INK,width=K)
    d.text(P(min(to[0],e[0])+3,to[1]-14),txt,font=F(11),fill=INK)
callout((F1[0]+30,F1[1]-26),(352,30),'F1 · PINK'); callout((F2[0]+31,F2[1]+24),(352,232),'F2 · PINK')
callout((T[0]-30,T[1]-36),(104,34),'T · STINK',left=True)
# red rubber stamp, a little crooked, low left
st=Image.new('RGBA',(118*K,30*K),(0,0,0,0)); s2=ImageDraw.Draw(st)
s2.rounded_rectangle([K*2,K*2,116*K,28*K],radius=4*K,outline=RED,width=3*K); s2.text((9*K,5*K),'DO NOT CLEAN',font=F(14),fill=RED)
a2=np.array(st); n=np.random.default_rng(3).random(a2.shape[:2]); a2[...,3]=(a2[...,3]*np.clip(n*1.6,.3,1)).astype('u1'); st=Image.fromarray(a2).rotate(8,expand=True,resample=Image.BICUBIC)
L.paste(st,P(40,196),st)
# fade the patch in from the left so it sits on the stretched sheet
L=L.resize((RW,RH),Image.LANCZOS).convert('RGBA'); al=np.array(L)
fx=np.clip((np.arange(RW)-4)/40,0,1)**1.5; al[...,3]=(255*fx)[None,:].astype('u1')
# keep the sheet's border on the layer too (right/top/bottom)
im=Image.fromarray(al); d=ImageDraw.Draw(im)
d.line([(0,10),(RW-10,10),(RW-10,RH-10),(0,RH-10)],fill=INK+(255,),width=3); d.line([(0,18),(RW-18,18),(RW-18,RH-18),(0,RH-18)],fill=INK+(255,),width=1)
im.save(f'{OUT}/pinkstink-r.png')
