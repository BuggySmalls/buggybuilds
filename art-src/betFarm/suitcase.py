# Emblem "Moving Out" (#43 Bet the Farm, Lost the Cow): the artist's cow (public/img/emblems/cow.png), packed and leaving.
# A beat-up tan leather suitcase in her free fist, drawn in the artist's own style: thick black outline, flat fills,
# one shade band, one white highlight, brass corners + buckles, and a paper luggage tag reading $20.
# Usage: python suitcase.py COW.png OUT.png
import sys, math, cairocffi as cairo, numpy as np, cv2
from PIL import Image
K=4; N=284; S=N*K; OX,OY=14,0   # bigger canvas so the case isn't cut off; the cow sits at (OX,OY)
def rgb(h): return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
cow0=Image.open(sys.argv[1]).convert('RGBA').resize((256*K,256*K),Image.LANCZOS)
cow=Image.new('RGBA',(S,S)); cow.paste(cow0,(OX*K,OY*K))
sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,S,S); c=cairo.Context(sf)
c.scale(K,K); c.translate(OX,OY); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_cap(cairo.LINE_CAP_ROUND)
INK=rgb('1B1418'); LW=3.2
def rr(x,y,w,h,r):
    c.new_path(); c.arc(x+w-r,y+r,r,-math.pi/2,0); c.arc(x+w-r,y+h-r,r,0,math.pi/2); c.arc(x+r,y+h-r,r,math.pi/2,math.pi); c.arc(x+r,y+r,r,math.pi,1.5*math.pi); c.close_path()
def fs(col,lw=LW):
    c.set_source_rgb(*col); c.fill_preserve(); c.set_source_rgb(*INK); c.set_line_width(lw); c.stroke()
# the case hangs from her fist (~101,183), tilted a touch like it has weight in it
c.save(); c.translate(98,190); c.rotate(math.radians(-6))
# handle: leather loop up into the fist
c.new_path(); c.move_to(-14,10); c.curve_to(-14,-6,14,-6,14,10); c.set_source_rgb(*INK); c.set_line_width(7.5); c.stroke()
c.new_path(); c.move_to(-14,10); c.curve_to(-14,-6,14,-6,14,10); c.set_source_rgb(*rgb('6B3E22')); c.set_line_width(3.6); c.stroke()
W,H=82,56; x0,y0=-W/2,10
rr(x0,y0,W,H,6); fs(rgb('C98A4B'))
# shade band on the lower third + a lid seam
c.save(); rr(x0,y0,W,H,6); c.clip()
c.rectangle(x0,y0+H*.62,W,H); c.set_source_rgb(*rgb('A8683A')); c.fill()
c.new_path(); c.move_to(x0,y0+12); c.line_to(x0+W,y0+12); c.set_source_rgb(*INK); c.set_line_width(1.8); c.stroke()
# scuffs
c.set_source_rgba(*rgb('8A5230'),.9); c.set_line_width(1.2)
for (a,b,d,e) in((-28,30,-20,33),(18,44,27,41),(-8,52,0,54)): c.new_path(); c.move_to(a,b); c.line_to(d,e); c.stroke()
# highlight
c.new_path(); c.move_to(x0+6,y0+17); c.line_to(x0+6,y0+30); c.set_source_rgba(1,1,1,.75); c.set_line_width(2.4); c.stroke()
c.restore(); rr(x0,y0,W,H,6); c.set_source_rgb(*INK); c.set_line_width(LW); c.stroke()
# brass corner caps
for cx,cy,sx,sy in((x0,y0,1,1),(x0+W,y0,-1,1),(x0,y0+H,1,-1),(x0+W,y0+H,-1,-1)):
    c.new_path(); c.move_to(cx,cy+sy*11); c.line_to(cx,cy); c.line_to(cx+sx*11,cy); c.line_to(cx+sx*11,cy+sy*3); c.line_to(cx+sx*3,cy+sy*3); c.line_to(cx+sx*3,cy+sy*11); c.close_path(); fs(rgb('F0C24B'),1.6)
# two straps with buckles
for sx in(-22,22):
    c.rectangle(sx-5,y0-1,10,H+2); fs(rgb('6B3E22'),1.8)
    rr(sx-7,y0+16,14,11,2); fs(rgb('F0C24B'),1.8)
    c.rectangle(sx-3,y0+19,6,5); c.set_source_rgb(*rgb('6B3E22')); c.fill()
# latch
rr(-6,y0+8,12,8,2); fs(rgb('F0C24B'),1.6)
c.restore()
# luggage tag on a string from the handle, swinging out to the left
c.save(); c.translate(84,197)
c.new_path(); c.move_to(0,0); c.curve_to(-6,6,-12,8,-18,10); c.set_source_rgb(*INK); c.set_line_width(1.4); c.stroke()
c.translate(-18,10); c.rotate(math.radians(-24))
c.new_path(); c.move_to(0,0); c.line_to(-6,-5); c.line_to(-30,-5); c.line_to(-30,13); c.line_to(-6,13); c.close_path(); fs(rgb('F4EAD2'),2.0)
c.new_path(); c.arc(-4.5,4,1.6,0,2*math.pi); c.set_source_rgb(*INK); c.fill()
c.select_font_face('DejaVu Sans',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD); c.set_font_size(11.5)
xb,yb,ew,eh=c.text_extents('$20')[:4]; c.move_to(-18-ew/2-xb,4-eh/2-yb); c.set_source_rgb(*rgb('B3221B')); c.show_text('$20')
c.restore()
a=np.frombuffer(sf.get_data(),np.uint8).reshape(S,S,4).astype('f4')/255   # premultiplied BGRA
cw=np.array(cow).astype('f4')/255; cb=np.dstack([cw[...,2::-1]*cw[...,3:],cw[...,3:]])  # premultiplied BGRA
o=a+cb*(1-a[...,3:])
# her fist goes back on top of the handle so she's gripping it
fm=np.zeros((S,S),np.uint8); cv2.ellipse(fm,((OX+101)*K,(OY+180)*K),(15*K,12*K),0,0,360,255,-1)
fm=(cv2.GaussianBlur(fm,(0,0),K).astype('f4')/255)[...,None]*cb[...,3:]
o=o*(1-fm)+cb*fm
o=cv2.resize(o,(256,256),interpolation=cv2.INTER_AREA); o[...,:3]/=np.maximum(o[...,3:],1e-4)
cv2.imwrite(sys.argv[2],np.clip(o*255,0,255).astype(np.uint8))
