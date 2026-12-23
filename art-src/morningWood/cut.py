# "Morning Wood" (#75): relief woodcut. A rooster crowing on the near end of a lane at sunrise; the boards run in perspective
# to a tiny rack at the far end, a vermilion sun rising behind the pins, rays carved into the black sky. Black ink, one red,
# paper grain, gouge marks. Usage: python cut.py EMBLEM.png [BANNER_BG.jpg BANNER_RIGHT.png]
import cairocffi as cairo, numpy as np, cv2, math, sys, random
def rgb(h): return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
INK=rgb('141110'); PAPER=rgb('EFE4CC'); RED=rgb('D2401F')
def rooster(c,x,y,s,halo=0):
    """rooster facing right, crowing (head up, beak open). x,y = between the feet on the ground, s = scale (1 = ~300px tall)"""
    c.save(); c.translate(x,y); c.scale(s,s)
    def F(c):
        if halo: c.set_line_width(halo/s); c.set_line_join(cairo.LINE_JOIN_ROUND); c.stroke()
        else: c.fill()
    c.new_path()
    c.move_to(30,-150)                                  # chest
    c.curve_to(50,-120,40,-80,10,-62)                   # breast down
    c.curve_to(-30,-48,-80,-52,-110,-72)                # belly to rear
    c.curve_to(-140,-92,-150,-120,-142,-150)            # rump
    c.curve_to(-120,-160,-90,-166,-60,-168)             # back
    c.curve_to(-40,-172,-20,-196,-8,-222)               # up the hackles (a full ruff)
    c.curve_to(0,-246,12,-270,28,-284)                  # back of neck
    c.curve_to(36,-292,50,-300,62,-298)                 # crown of the head
    c.line_to(80,-300); c.line_to(96,-312)              # upper beak, open
    c.line_to(80,-292); c.line_to(98,-286)              # lower beak
    c.line_to(72,-282)
    c.curve_to(76,-262,74,-240,66,-222)                 # throat
    c.curve_to(56,-196,48,-174,30,-150)
    c.close_path(); F(c)
    # comb: three lobes on top of the head
    for dx,dy,r in((36,-300,13),(50,-310,15),(64,-306,13),(75,-298,10)):
        c.new_path(); c.arc(dx,dy,r,0,2*math.pi); F(c)
    # wattle under the beak
    c.new_path(); c.move_to(70,-282); c.curve_to(80,-262,66,-252,62,-268); c.close_path(); F(c)
    # sickle tail feathers: long curved blades sweeping up and back
    for k,(ex,ey,w) in enumerate(((-250,-300,16),(-268,-250,15),(-262,-200,14),(-238,-160,12),(-210,-130,10))):
        c.new_path(); c.move_to(-135,-120)
        c.curve_to(-150,-200-k*6,-200,ey-30,ex,ey)
        c.curve_to(ex+w*.6,ey+w,ex+w,ey+w*1.4,ex+w*1.2,ey+w*1.6)
        c.curve_to(-195,ey+10,-150,-170+k*8,-120,-100)
        c.close_path(); F(c)
    # legs with spurs and toes
    c.set_line_cap(cairo.LINE_CAP_ROUND); LW=9+(halo/s if halo else 0); c.set_line_width(LW)
    for lx,fx in((-50,-58),(-15,-4)):
        c.new_path(); c.move_to(lx,-62); c.line_to(fx,0); c.stroke()
        c.set_line_width(6+(halo/s if halo else 0))
        for tx in(-22,0,24): c.new_path(); c.move_to(fx,0); c.line_to(fx+tx,4); c.stroke()
        c.new_path(); c.move_to(fx-2,-20); c.line_to(fx-14,-24); c.stroke()
        c.set_line_width(LW)
    c.restore()
def carve(c,x,y,s,paper):
    """white gouge marks inside the rooster: feather rows on the wing and hackles, an eye"""
    c.save(); c.translate(x,y); c.scale(s,s); c.set_source_rgb(*paper); c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.set_line_width(3.2)
    for k in range(5):   # wing coverts: nested arcs
        c.new_path(); c.arc(-60+k*4,-110,58-k*10,math.radians(200),math.radians(330)); c.stroke()
    for k in range(7):   # hackle streaks
        c.new_path(); c.move_to(2+k*3,-200-k*12); c.curve_to(8+k*3,-180-k*12,4+k*2,-166-k*10,-4+k*2,-160-k*9); c.stroke()
    c.set_line_width(2.6)
    for k in range(5):   # tail blade spines
        c.new_path(); c.move_to(-140,-118-k*3); c.curve_to(-160,-190-k*6,-200,-270+k*28,-240+k*5,-292+k*34); c.stroke()
    c.new_path(); c.arc(58,-288,4.5,0,2*math.pi); c.fill()
    c.restore()
def grain(a,seed,amt=3.5):
    r=np.random.default_rng(seed); H,W=a.shape[:2]
    g=cv2.resize(r.normal(0,1,(H//6,max(2,W//40))).astype('f4'),(W,H),interpolation=cv2.INTER_CUBIC)*amt+cv2.GaussianBlur(r.normal(0,1,(H,W)).astype('f4'),(0,0),.8)*3
    return np.clip(a.astype('f4')+g[...,None],0,255)
# ---------------- emblem: square print, rounded only by the paper edge
S=1024; sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,S,S); c=cairo.Context(sf)
X0,Y0,X1,Y1=40,40,984,984; HZ=560; VX=600
c.set_source_rgb(*PAPER); c.paint()
c.save(); c.rectangle(X0,Y0,X1-X0,Y1-Y0); c.clip()
c.set_source_rgb(*INK); c.rectangle(X0,Y0,X1-X0,HZ-Y0); c.fill()                     # black night sky
c.new_path(); c.arc(VX,HZ,250,math.pi,2*math.pi); c.set_source_rgb(*RED); c.fill()  # the sun, half up
c.set_source_rgb(*PAPER)                                                             # rays carved out of the sky
for k in range(19):
    a=math.pi+math.pi*(k+.5)/19
    c.new_path(); c.move_to(VX+math.cos(a)*275,HZ+math.sin(a)*275)
    for side in(-1,1): pass
    w=.022; c.line_to(VX+math.cos(a-w)*900,HZ+math.sin(a-w)*900); c.line_to(VX+math.cos(a+w)*900,HZ+math.sin(a+w)*900); c.close_path(); c.fill()
# lane boards: paper with black board lines converging to the vanishing point, gutters black on both sides
c.set_source_rgb(*PAPER); c.rectangle(X0,HZ,X1-X0,Y1-HZ); c.fill()
c.set_source_rgb(*INK)
for side in(-1,1):
    c.new_path(); c.move_to(VX+side*70,HZ); c.line_to(VX+side*1400,Y1+200); c.line_to(VX+side*2400,Y1+200); c.line_to(VX+side*2400,HZ); c.close_path(); c.fill()
c.set_line_width(2.6)
for k in range(-13,14):
    c.new_path(); c.move_to(VX+k*5.2,HZ); c.line_to(VX+k*102,Y1+200); c.stroke()
for k in(-2,-1,0,1,2):   # the arrows
    x=VX+k*30; y=HZ+180; c.new_path(); c.move_to(x+k*10,y-22); c.line_to(x+k*10+9,y+8); c.line_to(x+k*10-9,y+8); c.close_path(); c.fill()
# tiny rack at the far end, silhouetted against the sun
P=[(15,0),(14.7,.62),(14.2,.98),(13.5,1.22),(12.6,1.2),(11.75,1.02),(10.9,.93),(10,.98),(9.4,1.1),(8.6,1.42),(7.25,1.98),(5.9,2.32),(4.5,2.42),(3.4,2.3),(2.25,2.0),(.75,1.48),(0,1.2)]
def pin(c,x,y,u):
    pts=[(x+r*u,y-h*u) for h,r in P]+[(x-r*u,y-h*u) for h,r in P[::-1]]
    c.new_path(); c.move_to(*pts[0]); [c.line_to(*q) for q in pts[1:]]; c.close_path(); c.fill()
for k,dx in enumerate((-36,-12,12,36,-24,0,24,-12,12,0)):
    row=[0,0,0,0,1,1,1,2,2,3][k]; pin(c,VX+dx,HZ+2+row*2,3.0-row*.1)
c.restore()
# the rooster on the near end of the lane, crowing at the sun
RX,RY,RS=440,955,1.5
c.save(); c.rectangle(X0,Y0,X1-X0,Y1-Y0); c.clip(); c.set_source_rgb(*PAPER); rooster(c,RX,RY,RS,16); c.set_source_rgb(*INK); rooster(c,RX,RY,RS); carve(c,RX,RY,RS,PAPER); c.restore()
# border line of the block
c.set_source_rgb(*INK); c.set_line_width(10); c.rectangle(X0,Y0,X1-X0,Y1-Y0); c.stroke()
a=np.frombuffer(sf.get_data(),np.uint8).reshape(S,S,4)[:,:,:3]; a=grain(a,3)
# ink sits unevenly in a relief print: lighten the black a touch where the wood grain is high
cv2.imwrite(sys.argv[1],np.dstack([np.clip(a,0,255).astype(np.uint8),np.full((S,S),255,np.uint8)]))
# ---------------- banner (1440x264): bg = black sky with carved horizontal streaks over paper lane boards (stretches);
#                  right layer = the sun with its rays, the rack at the far end, the boards in perspective, the rooster
if len(sys.argv)>3:
    BG,RIGHT=sys.argv[2:4]; W,H=1440,264; HZ=178
    sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(sf)
    def base(c,x0,x1):
        c.set_source_rgb(*INK); c.rectangle(x0,0,x1-x0,HZ); c.fill()
        c.set_source_rgb(*PAPER); c.rectangle(x0,HZ,x1-x0,H-HZ); c.fill()
        c.set_source_rgb(*INK); c.set_line_width(2)
        for y in(HZ+6,HZ+15,HZ+27,HZ+43,HZ+64): c.new_path(); c.move_to(x0,y); c.line_to(x1,y); c.stroke()   # boards foreshortened
        c.set_line_width(8); c.new_path(); c.move_to(x0,4); c.line_to(x1,4); c.stroke(); c.new_path(); c.move_to(x0,H-4); c.line_to(x1,H-4); c.stroke()
    base(c,0,W)
    bg=np.frombuffer(sf.get_data(),np.uint8).reshape(H,W,4)[:,:,:3]; bg=grain(bg,5).astype(np.uint8); cv2.imwrite(BG,bg,[cv2.IMWRITE_JPEG_QUALITY,90])
    LW=560; x0=W-LW; VX=x0+300
    sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(sf); base(c,x0,W)
    c.save(); c.rectangle(x0,8,LW,H-16); c.clip()
    c.new_path(); c.arc(VX,HZ,118,math.pi,2*math.pi); c.set_source_rgb(*RED); c.fill()
    c.set_source_rgb(*PAPER)
    for k in range(13):
        a=math.pi+math.pi*(k+.5)/13; w=.03
        c.new_path(); c.move_to(VX+math.cos(a)*132,HZ+math.sin(a)*132); c.line_to(VX+math.cos(a-w)*700,HZ+math.sin(a-w)*700); c.line_to(VX+math.cos(a+w)*700,HZ+math.sin(a+w)*700); c.close_path(); c.fill()
    c.set_source_rgb(*PAPER); c.rectangle(x0,HZ,LW,H-HZ); c.fill()
    c.set_source_rgb(*INK); c.set_line_width(1.8)
    for k in range(-16,17): c.new_path(); c.move_to(VX+k*3.2,HZ); c.line_to(VX+k*44,H+40); c.stroke()
    c.set_line_width(2)
    for y in(HZ+6,HZ+15,HZ+27,HZ+43,HZ+64):   # the boards' cross lines fade into the perspective so the join to the bg is clean
        c.new_path(); c.move_to(x0,y); c.line_to(x0+120,y); c.stroke()
    for k,dx in enumerate((-18,-6,6,18,-12,0,12,-6,6,0)):
        row=[0,0,0,0,1,1,1,2,2,3][k]; pin(c,VX+dx,HZ+1+row,1.45)
    c.set_source_rgb(*PAPER); rooster(c,x0+235,H-14,.63,9); c.set_source_rgb(*INK); rooster(c,x0+235,H-14,.63); carve(c,x0+235,H-14,.63,PAPER)
    c.restore()
    lay=np.frombuffer(sf.get_data(),np.uint8).reshape(H,W,4)[:,x0:,:3]; lay=grain(lay,5).astype(np.uint8)
    al=np.ones((H,LW),'f4'); al[:,:60]*=np.linspace(0,1,60)
    cv2.imwrite(RIGHT,cv2.resize(np.dstack([lay,(al*255).astype(np.uint8)]),None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
    full=bg.copy(); full[:,x0:]=(bg[:,x0:]*(1-al[...,None])+lay*al[...,None]).astype(np.uint8); cv2.imwrite('/tmp/claude-0/art/wood_banner_full.png',full)
