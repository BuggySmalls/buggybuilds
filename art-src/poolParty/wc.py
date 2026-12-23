# Watercolor kit: transparent glazes on cold-press paper. Each wash gets a warped edge, pigment pooled at the rim,
# blooms inside and granulation in the paper's tooth; glazes multiply like real paint. Pencil underdrawing on top, faint.
import cairocffi as cairo, numpy as np, cv2, math
def rgb(h): return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)],'f4')
class Paper:
    def __init__(s,W,H,seed=1):
        s.W,s.H=W,H; s.r=np.random.default_rng(seed)
        n=sum(cv2.resize(s.r.normal(0,1,(max(2,H//k),max(2,W//k))).astype('f4'),(W,H),interpolation=cv2.INTER_CUBIC)*a for k,a in((2,.5),(5,.8),(14,.6),(40,.3)))
        s.h=(n-n.min())/(n.max()-n.min())   # tooth height 0..1
        s.img=np.ones((H,W,3),'f4')*rgb('FBF8F0')
    def noise(s,k,seed=None):
        r=np.random.default_rng(seed) if seed is not None else s.r
        return cv2.resize(r.normal(0,1,(max(2,s.H//k),max(2,s.W//k))).astype('f4'),(s.W,s.H),interpolation=cv2.INTER_CUBIC)
    def mask(s,draw,blur=1.2):
        sf=cairo.ImageSurface(cairo.FORMAT_A8,s.W,s.H); c=cairo.Context(sf); c.set_source_rgba(0,0,0,1); draw(c)
        st=sf.get_stride(); m=np.frombuffer(sf.get_data(),np.uint8).reshape(s.H,st)[:,:s.W].astype('f4')/255
        return cv2.GaussianBlur(m,(0,0),blur) if blur else m
    def warp(s,m,amp=6,k=18,seed=None):
        dx=s.noise(k,seed)*amp; dy=s.noise(k,None if seed is None else seed+1)*amp
        X,Y=np.meshgrid(np.arange(s.W,dtype='f4'),np.arange(s.H,dtype='f4')); return cv2.remap(m,X+dx,Y+dy,cv2.INTER_LINEAR)
    def wash(s,m,col,k=.8,edge=.9,gran=.35,bloom=.25,amp=5,soft=0,seed=None):
        """m: coverage 0..1 (float array). col: pigment color hex. k: strength."""
        m=s.warp(m,amp,16,seed)
        if soft: m=cv2.GaussianBlur(m,(0,0),soft)
        rim=np.clip(m-cv2.GaussianBlur(m,(0,0),7),0,1)*2.2
        d=m*(1+bloom*s.noise(60,seed))+edge*rim
        d*=1+gran*(.5-s.h)*2
        d=np.clip(d*k,0,1.4)[...,None]; c=rgb(col)
        s.img*=np.clip(1-d*(1-c),0,1)
    def lift(s,m,k=.6):  # lift paint back toward paper (sponge / reserved highlight)
        s.img=s.img*(1-m[...,None]*k)+rgb('FBF8F0')*m[...,None]*k
    def pencil(s,draw,a=.28,w=1.6):
        def d2(c): c.set_line_width(w); c.set_line_cap(cairo.LINE_CAP_ROUND); draw(c); c.stroke()
        m=s.mask(d2,.5); m*=.6+.4*s.h; s.img*=1-(m*a)[...,None]*np.array([.62,.6,.58],'f4')
    def out(s): return np.clip(s.img*255,0,255).astype(np.uint8)[...,::-1]
