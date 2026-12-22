# Emblem "Nine Lives" (#30 Nine Lives, Zero Strikes): a black cat sitting on the lane boards with a paw around the 10 pin,
# red sun behind, indigo bokashi sky. Japanese woodblock print: flat inks, wood grain in every block, paper texture,
# cartouche reading 猫に九生 ("a cat has nine lives"), red seal 十 (ten). Usage: python cat.py OUT.png (1024px, then emblem_out.py)
import cairocffi as cairo, math, sys, random, numpy as np, cv2
S=1024; sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,S,S); c=cairo.Context(sf)
def rgb(h): return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
SUMI=rgb('17141A'); PAPER=rgb('F1E6CC'); INDIGO=rgb('1F3A68'); VERM=rgb('D8432A'); WOOD=rgb('C99A5B')
X0,Y0,X1,Y1=150,40,874,984  # the print
def frame(): c.new_path(); c.rectangle(X0,Y0,X1-X0,Y1-Y0)
frame(); c.set_source_rgb(*PAPER); c.fill()
c.save(); frame(); c.clip()
# bokashi: indigo at the top melting into paper
g=cairo.LinearGradient(0,Y0,0,560); g.add_color_stop_rgba(0,*INDIGO,1); g.add_color_stop_rgba(.35,*INDIGO,.92); g.add_color_stop_rgba(1,*INDIGO,0); c.set_source(g); c.paint()
# sun
c.new_path(); c.arc(612,372,214,0,2*math.pi); c.set_source_rgb(*VERM); c.fill()
# lane boards: the floor in perspective, vanishing high in the middle
FY=790
c.new_path(); c.rectangle(X0,FY,X1-X0,Y1-FY); c.set_source_rgb(*WOOD); c.fill()
c.set_source_rgb(*rgb('8A5A2B')); c.set_line_width(4)
for k in range(-14,15):
    c.new_path(); c.move_to(512+k*14,FY); c.line_to(512+k*78,Y1); c.stroke()
c.set_line_width(6); c.new_path(); c.move_to(X0,FY); c.line_to(X1,FY); c.set_source_rgb(*SUMI); c.stroke()
# arrows on the lane (the aiming marks), small dark triangles
for k in(-2,-1,0,1,2):
    x=512+k*70; y=930; c.new_path(); c.move_to(x,y-26); c.line_to(x+12,y+8); c.line_to(x-12,y+8); c.close_path(); c.set_source_rgb(*rgb('5A3818')); c.fill()
c.restore()
# --- the 10 pin, standing on the boards
P=[(15,0),(14.7,.62),(14.2,.98),(13.5,1.22),(12.6,1.2),(11.75,1.02),(10.9,.93),(10,.98),(9.4,1.1),(8.6,1.42),(7.25,1.98),(5.9,2.32),(4.5,2.42),(3.4,2.3),(2.25,2.0),(.75,1.48),(0,1.2)]
PX,PB,PS=372,846,30.5
def pin():
    c.new_path(); pts=[(PX+r*PS*.92,PB-h*PS) for h,r in P]+[(PX-r*PS*.92,PB-h*PS) for h,r in P[::-1]]
    c.move_to(*pts[0])
    n=len(pts)
    for i in range(n-1):  # catmull-rom through the profile points
        a,b,d,e=pts[max(i-1,0)],pts[i],pts[i+1],pts[min(i+2,n-1)]
        if i in(len(P)-1,): c.line_to(*d); continue
        c.curve_to(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,*d)
    c.close_path()
pin(); c.set_source_rgb(*rgb('FBF6EA')); c.fill_preserve(); c.set_source_rgb(*SUMI); c.set_line_width(9); c.set_line_join(cairo.LINE_JOIN_ROUND); c.stroke()
c.save(); pin(); c.clip()
for y in (PB-10.9*PS,PB-10.0*PS): c.rectangle(PX-80,y-9,160,18); c.set_source_rgb(*VERM); c.fill()
c.new_path(); c.move_to(PX-20,PB-3.2*PS); c.curve_to(PX-36,PB-5*PS,PX-30,PB-7*PS,PX-20,PB-8.3*PS); c.set_source_rgba(1,1,1,.0); c.stroke()
g=cairo.LinearGradient(PX-80,0,PX+80,0); g.add_color_stop_rgba(0,*rgb('B9A98A'),.0); g.add_color_stop_rgba(.65,*rgb('B9A98A'),0); g.add_color_stop_rgba(1,*rgb('8E7C5C'),.55); c.set_source(g); c.paint()
c.restore()
# --- the cat: sitting in profile facing the pin, sumi black
c.save(); c.translate(150,48)
def cat():
    c.new_path(); c.move_to(296,358)                       # nose
    c.curve_to(300,330,312,312,326,300); c.line_to(334,214)  # forehead, front ear
    c.line_to(380,266); c.curve_to(392,260,404,258,416,260); c.line_to(452,206)  # between ears, back ear
    c.line_to(456,292); c.curve_to(476,326,482,352,486,380)    # back of the head
    c.curve_to(520,430,560,470,590,540)                           # shoulders down the back
    c.curve_to(640,630,650,720,612,770); c.curve_to(590,792,560,800,520,800)  # haunch
    c.line_to(318,800); c.curve_to(300,800,296,786,310,778)      # front paw on the floor
    c.curve_to(318,720,318,640,326,590)                           # front leg
    c.curve_to(318,540,312,480,330,440)                           # chest
    c.curve_to(318,422,300,410,296,392); c.curve_to(284,386,282,372,296,358)  # chin, mouth
    c.close_path()
def tail():
    c.new_path(); c.move_to(590,780); c.curve_to(660,800,690,740,676,680); c.curve_to(664,630,668,590,700,572)
cat(); c.set_source_rgb(*SUMI); c.fill()
tail(); c.set_source_rgb(*SUMI); c.set_line_width(40); c.set_line_cap(cairo.LINE_CAP_ROUND); c.stroke()
# raised foreleg wrapping the pin's neck
c.new_path(); c.move_to(338,470); c.curve_to(300,470,268,462,236,452); c.curve_to(222,448,212,440,212,428)
c.set_line_width(46); c.set_line_cap(cairo.LINE_CAP_ROUND); c.stroke()
c.new_path(); c.move_to(212,420); c.curve_to(204,436,214,452,232,452); c.set_line_width(0)
# fine white carving: the leg's edge, whiskers, toes
c.set_source_rgb(*PAPER); c.set_line_cap(cairo.LINE_CAP_ROUND)
c.set_line_width(4); c.new_path(); c.move_to(360,496); c.curve_to(330,500,280,494,246,482); c.stroke()
for dy,dx in((-6,-62),(4,-66),(14,-58)):
    c.new_path(); c.move_to(304,376+dy*.5); c.curve_to(290,376+dy,270,378+dy*1.4,304+dx,380+dy*2); c.set_line_width(3); c.stroke()
c.set_line_width(3.5)
for x in(206,218): c.new_path(); c.move_to(x,418); c.line_to(x+4,438); c.stroke()
c.new_path(); c.move_to(326,786); c.line_to(326,798); c.stroke(); c.new_path(); c.move_to(338,786); c.line_to(338,798); c.stroke()
# eye: almond of gold with a slit pupil, looking at the pin
c.save(); c.translate(336,330); c.rotate(-.18); c.scale(1,.55); c.new_path(); c.arc(0,0,20,0,2*math.pi); c.restore(); c.set_source_rgb(*rgb('E8C24A')); c.fill()
c.new_path(); c.move_to(333,320); c.curve_to(329,327,329,334,333,341); c.curve_to(337,334,337,327,333,320); c.set_source_rgb(*SUMI); c.fill()
# inner ears
for a,b,d in(((338,236),(368,266),(346,262)),((446,226),(448,282),(424,264))):
    c.new_path(); c.move_to(*a); c.line_to(*b); c.line_to(*d); c.close_path(); c.set_source_rgb(*rgb('3A2A2E')); c.fill()
c.restore()
# --- cartouche 猫に九生 + seal 十
cx,cy,cw,ch=192,82,82,330
c.new_path(); c.rectangle(cx,cy,cw,ch); c.set_source_rgb(*rgb('F3D36B')); c.fill_preserve(); c.set_source_rgb(*SUMI); c.set_line_width(5); c.stroke()
c.select_font_face('Noto Serif CJK JP',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD); c.set_font_size(62)
for k,ch_ in enumerate('猫に九生'):
    e=c.text_extents(ch_); c.move_to(cx+cw/2-e[2]/2-e[0],cy+68+k*76); c.show_text(ch_)
sx_,sy_=770,868; c.new_path(); c.rectangle(sx_-44,sy_-44,88,88); c.set_source_rgb(*VERM); c.fill()
c.set_source_rgb(*PAPER); c.set_font_size(70); e=c.text_extents('十'); c.move_to(sx_-e[2]/2-e[0],sy_-e[3]/2-e[1]); c.show_text('十')
c.new_path(); c.rectangle(sx_-36,sy_-36,72,72); c.set_line_width(5); c.stroke()
# frame line
frame(); c.set_source_rgb(*SUMI); c.set_line_width(12); c.stroke()
sf.flush()
# --- print texture: wood grain + paper fibre, only where the print is
a=np.frombuffer(sf.get_data(),np.uint8).reshape(S,S,4).astype('f4')
r=np.random.default_rng(4)
grain=cv2.resize(r.normal(0,1,(S//2,24)).astype('f4'),(S,S),interpolation=cv2.INTER_CUBIC)
grain+=.5*cv2.resize(r.normal(0,1,(S//1,90)).astype('f4'),(S,S),interpolation=cv2.INTER_CUBIC)
paper=cv2.GaussianBlur(r.normal(0,1,(S,S)).astype('f4'),(0,0),.8)
m=a[...,3:]/255; t=(grain*7+paper*6)[...,None]*m
a[...,:3]=np.clip(a[...,:3]+t,0,255)
cv2.imwrite(sys.argv[1],a.astype(np.uint8))
