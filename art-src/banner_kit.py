# Shared helpers for full-art banners (cairo). Banners are 1440x264, text sits left/center, art holds the right end.
import cairocffi as cairo, math, random, numpy as np, cv2
W,H=1440,264
def rgb(h): return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
def new(): s=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); return s,cairo.Context(s)
def arr(s): return np.frombuffer(s.get_data(),np.uint8).reshape(H,W,4)[:,:,:3].copy()
def tex(img,amt=10,scale=1,seed=1,blot=0):
    r=np.random.default_rng(seed); n=r.normal(0,amt,(H//scale+1,W//scale+1)).astype('f4'); n=cv2.resize(n,(W,H),interpolation=cv2.INTER_CUBIC)
    if blot: b=r.normal(0,1,(8,40)).astype('f4'); n+=cv2.resize(b,(W,H),interpolation=cv2.INTER_CUBIC)*blot
    return np.clip(img.astype('f4')+n[...,None],0,255).astype(np.uint8)
def save(img,p): cv2.imwrite(p,img,[cv2.IMWRITE_JPEG_QUALITY,90])
def piece(s,x0,x1,p):
    a=np.frombuffer(s.get_data(),np.uint8).reshape(H,W,4)[:,x0:x1].astype('f4'); al=a[...,3:]/255; a[...,:3]/=np.maximum(al,1e-3); cv2.imwrite(p,cv2.resize(np.clip(a,0,255).astype(np.uint8),None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
