# The bowl's painted Delft decoration, unrolled: cobalt rim band with a loop border, tulip sprays and scrolling leaves round the
# body, two lines at the foot. Brushy cobalt on white glaze (wobbled strokes, pooled ink). Usage: python delft_tex.py OUT.png
import sys, math, random, cairocffi as cairo, numpy as np, cv2
W,H=2048,512; s=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(s); rnd=random.Random(3)
c.set_source_rgb(.88,.87,.82); c.paint(); CO=(.05,.12,.45)
def ink(a=1): c.set_source_rgba(*CO,a)
# rim band (top = rim), loop border under it
ink(); c.rectangle(0,0,W,34); c.fill(); c.set_line_width(4)
for k in range(64):
    x=k*W/64; c.new_path(); c.arc(x+16,34,14,0,math.pi); c.stroke()
c.set_line_width(5); c.new_path(); c.move_to(0,62); c.line_to(W,62); c.stroke()
# foot lines (bottom)
c.set_line_width(9); c.new_path(); c.move_to(0,H-28); c.line_to(W,H-28); c.stroke(); c.set_line_width(4); c.new_path(); c.move_to(0,H-50); c.line_to(W,H-50); c.stroke()
def stroke_leaf(x,y,ang,ln,wd):
    c.save(); c.translate(x,y); c.rotate(ang); c.new_path(); c.move_to(0,0); c.curve_to(ln*.3,-wd,ln*.7,-wd,ln,0); c.curve_to(ln*.7,wd*.6,ln*.3,wd*.6,0,0); c.fill(); c.restore()
def tulip(x,y,sc):
    ink(); c.set_line_width(5*sc); c.new_path(); c.move_to(x,y+150*sc); c.curve_to(x-10*sc,y+100*sc,x+12*sc,y+60*sc,x,y+20*sc); c.stroke()
    for sd in(-1,1): stroke_leaf(x+sd*2,y+120*sc,-math.pi/2+sd*1.0,70*sc,16*sc)
    stroke_leaf(x-3,y+80*sc,-math.pi/2-.55,50*sc,11*sc)
    # the flower: three petals, washed inside, outlined
    c.save(); c.translate(x,y+20*sc)
    for a in(-.45,0,.45):
        c.save(); c.rotate(a); c.new_path(); c.move_to(0,0); c.curve_to(-22*sc,-20*sc,-16*sc,-62*sc,0,-70*sc); c.curve_to(16*sc,-62*sc,22*sc,-20*sc,0,0)
        ink(.35); c.fill_preserve(); ink(); c.set_line_width(4*sc); c.stroke(); c.restore()
    c.restore()
def scroll(x,y,sc):
    ink(); c.set_line_width(4*sc); c.new_path(); c.move_to(x,y)
    for k in range(40): t=k/39; r=30*sc*(1-t*.8); a=t*5.5; c.line_to(x+math.cos(a)*r+t*60*sc,y+math.sin(a)*r)
    c.stroke()
    for k in range(3): stroke_leaf(x+20*sc*k,y-14*sc,-.8+k*.4,36*sc,9*sc)
for k in range(6):
    x=k*W/6+90; tulip(x,150,1.25); scroll(x+150,330,1.2); scroll(x+180,150,.8)
    for d in range(5): ink(); c.new_path(); c.arc(x+250+rnd.uniform(-20,20),250+rnd.uniform(-60,60),4,0,2*math.pi); c.fill()
s.flush(); a=np.frombuffer(s.get_data(),np.uint8).reshape(H,W,4)[...,:3].astype('f4')
# brush wobble + pooled ink: warp a little, darken edges of strokes
r=np.random.default_rng(1); dx=cv2.resize(r.normal(0,1,(H//32,W//32)).astype('f4'),(W,H))*3; dy=cv2.resize(r.normal(0,1,(H//32,W//32)).astype('f4'),(W,H))*3
xx,yy=np.meshgrid(np.arange(W),np.arange(H)); a=cv2.remap(a,(xx+dx).astype('f4'),(yy+dy).astype('f4'),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
a=cv2.GaussianBlur(a,(0,0),1.2); cv2.imwrite(sys.argv[1],np.clip(a,0,255).astype(np.uint8))
