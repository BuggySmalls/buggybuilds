# Banner for "Went All Ten Rounds": a letterpress fight poster. BG = yellowed poster stock, red and black rules top and bottom,
# ink mottle and fold creases (all horizontal or faint, so it stretches). RIGHT = the corner photo printed as a coarse black
# halftone on the stock inside a heavy red frame. Usage: python poster.py PHOTO_BW.png BG.jpg RIGHT.png
import sys, math, cv2, numpy as np
W,H=1440,264; rng=np.random.default_rng(5)
PAPER=np.array([170,205,228],'f4'); RED=np.array([34,30,178],'f4'); INK=np.array([22,24,30],'f4')
def mottle(h,w,s,amt,seed):
    r=np.random.default_rng(seed); n=cv2.resize(r.normal(0,1,(h//s+2,w//s+2)).astype('f4'),(w,h),interpolation=cv2.INTER_CUBIC); return n*amt
def inkmask(h,w,seed,cov=.93):
    n=mottle(h,w,3,1,seed)+mottle(h,w,30,.6,seed+1); return np.clip((n+2.2*cov)/1.2,0,1)
def stock(h,w,seed):
    p=np.ones((h,w,3),'f4')*PAPER; p+=mottle(h,w,160,6,seed)[...,None]+mottle(h,w,2,4,seed+3)[...,None]-np.clip(mottle(h,w,14,1,seed+7),1.6,9)[...,None]*3; return p
bg=stock(H,W,1)
def band(img,y0,y1,col,seed):
    m=inkmask(y1-y0,img.shape[1],seed)[...,None]; img[y0:y1]=img[y0:y1]*(1-m)+col*m
band(bg,14,30,RED,2); band(bg,36,40,INK,3); band(bg,H-40,H-36,INK,4); band(bg,H-30,H-14,RED,5)
for fx in(.34,.67): x=int(W*fx); bg[:,x-1:x+2]*=.93; bg[:,x+2:x+4]*=1.03      # fold creases
bg=np.clip(bg,0,255); cv2.imwrite(sys.argv[2],bg.astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,90])
# right block: halftone photo in a red frame, on the same stock (alpha feathered at the left so it sits in the poster)
ph=cv2.imread(sys.argv[1],0).astype('f4')/255; ph=ph[:int(ph.shape[0]*.78),int(ph.shape[1]*.2):int(ph.shape[1]*.8)]; ph=np.clip((ph-.05)/.75,0,1)**.55; bh=H-84; bw=int(bh*ph.shape[1]/ph.shape[0]); ph=cv2.resize(ph,(bw*3,bh*3),interpolation=cv2.INTER_AREA)
dot=np.zeros_like(ph); P=6; ang=math.radians(45); ca,sa=math.cos(ang),math.sin(ang)
for gy in range(-ph.shape[0],ph.shape[0]*2,P):
    for gx in range(-ph.shape[1],ph.shape[1]*2,P):
        x=gx*ca-gy*sa; y=gx*sa+gy*ca
        if 0<=x<ph.shape[1] and 0<=y<ph.shape[0]:
            v=1-ph[int(y),int(x)]; r=P*.62*math.sqrt(v)
            if r>.6: cv2.circle(dot,(int(x),int(y)),int(r),1.0,-1,cv2.LINE_AA)
dot=cv2.resize(dot,(bw,bh),interpolation=cv2.INTER_AREA)
TX=175; RW=bw+40+70+TX; blk=stock(H,RW,9); m=np.zeros((H,RW),'f4')
x0=70+TX; fr=10; m[42-fr:42+bh+fr,x0-fr:x0+bw+fr]=1; m[42:42+bh,x0:x0+bw]=0; m*=inkmask(H,RW,11)
blk=blk*(1-m[...,None])+RED*m[...,None]
dm=np.zeros((H,RW),'f4'); dm[42:42+bh,x0:x0+bw]=dot*inkmask(bh,bw,12,1.0); blk=blk*(1-dm[...,None])+INK*dm[...,None]
band(blk,14,30,RED,2); band(blk,36,40,INK,3); band(blk,H-40,H-36,INK,4); band(blk,H-30,H-14,RED,5)
import cairocffi as cairo
def text(t,size,col,cx,y):
    sf=cairo.ImageSurface(cairo.FORMAT_A8,RW,H); c=cairo.Context(sf); c.select_font_face('Anton'); c.set_font_size(size)
    e=c.text_extents(t); c.move_to(cx-e[4]/2,y); c.show_text(t); sf.flush()
    m=np.frombuffer(sf.get_data(),np.uint8).reshape(H,sf.get_stride())[:,:RW].astype('f4')/255; return m*inkmask(H,RW,int(size),.99)
cx=62+TX/2-14
m=text('10',128,RED,cx,184); blk=blk*(1-m[...,None])+RED*m[...,None]
m=text('ROUNDS',36,INK,cx,221); blk=blk*(1-m[...,None])+INK*m[...,None]
m=text('MAIN EVENT',19,INK,cx,66); blk=blk*(1-m[...,None])+INK*m[...,None]
a=np.ones((H,RW),'f4'); F=50; a[:,:F]=np.linspace(0,1,F)[None,:]
out=np.dstack([np.clip(blk,0,255),a*255]).astype(np.uint8); cv2.imwrite(sys.argv[3],cv2.resize(out,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
