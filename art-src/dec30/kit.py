# Dec 30 2026 materials kit: every banner is 1440x264, drawn at 2x. bg = stretches behind the text; L = a pinned left/right layer with real alpha.
import cairocffi as cairo, numpy as np, cv2, math, os
W,H,S=1440,264,2; w,h=W*S,H*S; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/img/titles/')
yy,xx=np.mgrid[0:h,0:w].astype('f4')/S
def C(x): return np.array([int(x[i:i+2],16)/255 for i in (0,2,4)],'f4') if isinstance(x,str) else np.asarray(x,'f4')
def noise(k,ky=None,seed=0):
    ky=ky or k; r=np.random.default_rng(seed); a=r.normal(size=(int(H/ky)+4,int(W/k)+4)).astype('f4')
    a=cv2.resize(a,(int(a.shape[1]*k*S),int(a.shape[0]*ky*S)),interpolation=cv2.INTER_CUBIC)[int(ky*S):int(ky*S)+h,int(k*S):int(k*S)+w]; return a/a.std()
def fbm(k,seed=0,o=5,ky=None): return sum(noise(max(k/2**i,.5),max((ky or k)/2**i,.5),seed+i*7)*.55**i for i in range(o))/1.6
def blur(a,k,ky=None):
    if k<=0: return np.asarray(a,"f4")
    return cv2.GaussianBlur(np.asarray(a,'f4'),(0,0),k*S,sigmaY=(ky or k)*S)
def grad(stops,axis='y'):
    t=(yy/H if axis=='y' else xx/W) if isinstance(axis,str) else axis; ps=[p for p,_ in stops]; cs=np.array([C(c) for _,c in stops]); return np.dstack([np.interp(t,ps,cs[:,i]) for i in range(3)]).astype('f4')
def flat(c): return np.ones((h,w,3),'f4')*C(c)
def m(fn):   # draw with cairo in banner px, get a 0..1 mask
    s=cairo.ImageSurface(cairo.FORMAT_ARGB32,w,h); c=cairo.Context(s); c.scale(S,S); c.set_source_rgba(1,1,1,1); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_cap(cairo.LINE_CAP_ROUND); fn(c)
    return np.frombuffer(s.get_data(),np.uint8).reshape(h,w,4)[...,3].astype('f4')/255
def rr(c,x,y,a,b,r=8):
    c.new_sub_path()
    for cx,cy,t in((x+a-r,y+r,-.5),(x+a-r,y+b-r,0),(x+r,y+b-r,.5),(x+r,y+r,1)): c.arc(cx,cy,r,t*math.pi,(t+.5)*math.pi)
    c.close_path()
def rect(x,y,a,b,r=0): return m(lambda c:((rr(c,x,y,a,b,r) if r else c.rectangle(x,y,a,b)),c.fill()))
def text(c,t,x,y,sz,font,bold=False,al=0,track=0):   # al 0 left .5 centre 1 right
    c.select_font_face(font,cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL); c.set_font_size(sz)
    ws=[c.text_extents(ch)[4]+track for ch in t]; x-=al*(sum(ws)-track)
    for ch,a in zip(t,ws): c.move_to(x,y); c.show_text(ch); x+=a
def T(t,x,y,sz,font,bold=False,al=0,track=0): return m(lambda c:text(c,t,x,y,sz,font,bold,al,track))
def rot(c,x,y,deg): c.translate(x,y); c.rotate(math.radians(deg))
def light(ht,k=1,lx=-.45,ly=-.75,lz=.6,pw=24):   # height field -> (diffuse around 1, specular)
    gy,gx=np.gradient(np.asarray(ht,'f4')); gx*=k*S; gy*=k*S; n=np.sqrt(gx*gx+gy*gy+1); L=np.array([lx,ly,lz]); L=L/np.linalg.norm(L); d=(-gx*L[0]-gy*L[1]+L[2])/n
    hv=L+np.array([0,0,1]); hv/=np.linalg.norm(hv); s=np.clip((-gx*hv[0]-gy*hv[1]+hv[2])/n,0,1)**pw; return (d/L[2]).astype('f4'),s.astype('f4')
def mix(a,b,t): t=np.asarray(t,'f4'); t=t[...,None] if t.ndim==2 else t; return a*(1-t)+b*t
def mul(a,f): return a*(f[...,None] if np.ndim(f)==2 else f)
def add(a,f,c=(1,1,1)): return a+f[...,None]*C(c)
class L:
    def __init__(s): s.c=np.zeros((h,w,3),'f4'); s.a=np.zeros((h,w),'f4')
    def over(s,col,mask,op=1):
        mk=(mask*op); col=C(col) if isinstance(col,(str,tuple,list)) or np.ndim(col)==1 else col; s.c=s.c*(1-mk[...,None])+col*mk[...,None]; s.a=s.a*(1-mk)+mk; return s
    def shadow(s,mask,dx=3,dy=5,b=5,op=.5,col='000000'): return s.over(col,blur(np.roll(mask,(int(dy*S),int(dx*S)),(0,1)),b),op)
    def shade(s,f,mask=None):   # multiply colour inside mask
        f=f if mask is None else 1+(f-1)*mask; s.c*=f[...,None]; return s
    def glow(s,f,c=(1,1,1),mask=None): f=f if mask is None else f*mask; s.c+=(f*s.a)[...,None]*C(c); return s
    def save(s,name,x0,x1):
        a=s.a[:,int(x0*S):int(x1*S)]; c=s.c[:,int(x0*S):int(x1*S)]/np.maximum(a[...,None],1e-3); o=np.dstack([np.clip(c[...,::-1],0,1),np.clip(a,0,1)])
        o=cv2.resize((o*255).astype(np.uint8),(int((x1-x0)*.8),int(H*.8)),interpolation=cv2.INTER_AREA); cv2.imwrite(OUT+name+'.webp',o,[cv2.IMWRITE_WEBP_QUALITY,86]); return s
    def on(s,bg): return bg*(1-s.a[...,None])+s.c
def bg(img,name,q=84): cv2.imwrite(OUT+name+'.webp',cv2.resize((np.clip(img[...,::-1],0,1)*255).astype(np.uint8),(1152,211),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,q])
def edge(t=.35,b=.25,s=.2,k=22): return 1-t*np.exp(-yy/k)-b*np.exp(-(H-yy)/k)-s*np.exp(-xx/(k*2))-s*np.exp(-(W-xx)/(k*2))
def paper(col,seed=1,grain=.012,blot=.02): p=flat(col); return mul(p,1+noise(1.1,seed=seed)*grain+noise(3,seed=seed+1)*grain*.7+fbm(160,seed+2,3)*blot)
def leather(col,seed=3,amt=1.1,scale=9,pw=18):   # pebbled grain: cellular height field
    r=np.random.default_rng(seed); n=int(W*H/(scale*scale)); p=r.uniform((0,0),(w,h),(n,2)).astype(int); im=np.ones((h,w),np.uint8); im[np.clip(p[:,1],0,h-1),np.clip(p[:,0],0,w-1)]=0
    d=cv2.distanceTransform(im,cv2.DIST_L2,5)/S; ht=blur(np.maximum(0,scale*.62-d),.55); df,sp=light(ht*amt*.35+noise(1.2,seed=seed+4)*.05,1,pw=pw); return mul(flat(col),.42+.58*np.clip(df,0,1.7)*(1+fbm(90,seed+9,3)*.06)),sp,ht
def wood(col1,col2,seed=5,k=1.0,rings=26,vertical=False):
    X,Y=(yy,xx) if vertical else (xx,yy); g=Y+noise(260,34,seed)*13*k+noise(70,14,seed+1)*3; t=.5+.5*np.sin(g/rings*6.283+noise(300,60,seed+2)*2); t=t**1.6
    f=noise(46,1.0,seed+3)*.11+noise(90,2.4,seed+4)*.10; return mix(flat(col1),flat(col2),np.clip(t*.7+f+.15,0,1))
SPR=os.environ.get('SPR',os.path.join(os.path.dirname(os.path.abspath(__file__)),'spr/'))
def spr(l,name,cx,cy,ht,deg=0,flip=False,sh=(4,6,5,.55),tint=None,bright=1,layer=True):   # paste a rendered sprite, height ht banner px
    a=cv2.imread(SPR+name+'.png',-1).astype('f4')/255; ys,xs=np.where(a[...,3]>.3); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]; a=a[:,::-1] if flip else a; a=a.copy(); a[...,:3]*=a[...,3:]
    k=ht*S/a.shape[0]; M=cv2.getRotationMatrix2D((a.shape[1]/2,a.shape[0]/2),-deg,k); M[:,2]+=(cx*S-a.shape[1]/2,cy*S-a.shape[0]/2); im=cv2.warpAffine(a,M,(w,h),flags=cv2.INTER_AREA if k<1 else cv2.INTER_LINEAR); mk=im[...,3]; col=im[...,2::-1]/np.maximum(mk[...,None],1e-3)*bright
    if tint is not None: col=col*C(tint)
    if sh: l.shadow(mk,*sh)
    l.over(col,mk); return mk
PINP=[(-.5,.0),(-.488,.05),(-.46,.08),(-.42,.096),(-.38,.092),(-.32,.07),(-.26,.058),(-.21,.06),(-.12,.088),(-.05,.116),(.03,.146),(.10,.162),(.18,.164),(.26,.15),(.34,.126),(.43,.096),(.5,.08)]
def pinpath(c,x,y,s,d=0): c.save(); c.translate(x,y); c.rotate(math.radians(d)); c.scale(s,s); c.move_to(0,-.5); [c.line_to(-r,t) for t,r in PINP]; [c.line_to(r,t) for t,r in PINP[::-1]]; c.close_path(); c.restore()
def stampify(mask,seed=1,wear=.5): return np.clip(mask*(1.05+noise(5,seed=seed)*.13+noise(1.3,seed=seed+1)*.16)-np.clip(noise(26,seed=seed+2)*.35-.25,0,1)*wear,0,1)
def gold(ht,lo='5A3A0C',mid='C9952F',hi='FFF2C4',**k): d,s=light(ht,**k); return grad([(0,lo),(.5,mid),(1,hi)],np.clip(.5+(d-1)*.75+s*.5,0,1))
def chrome(ht,seed=1,**k):
    d,s=light(ht,**k); t=np.clip(.5+(d-1)*.9,0,1); return grad([(0,'0C0F14'),(.3,'5A626E'),(.45,'E6EBF0'),(.55,'8A929C'),(.75,'F6F8FA'),(1,'FFFFFF')],t)
def dome(mk_dist,r): return np.sqrt(np.clip(r*r-mk_dist**2,0,None))
def disc(x,y,r,f=1.2): return np.clip((r-np.hypot(xx-x,yy-y))*f,0,1)
