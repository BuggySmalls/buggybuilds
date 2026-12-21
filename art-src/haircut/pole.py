# Emblem "$200 Haircut": enamel shop sign, the barber pole is a bowling pin. Usage: python pole.py OUT.png
import cairocffi as cairo, math, sys, random
S=1024; sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,S,S); c=cairo.Context(sf)
INK=(.05,.06,.13)
def rgb(h): return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
def lin(x0,y0,x1,y1,*st):
    g=cairo.LinearGradient(x0,y0,x1,y1); [g.add_color_stop_rgba(p,*rgb(k),a) for p,k,a in st]; return g
# round enamel sign
def disc(r): c.new_path(); c.arc(512,512,r,0,2*math.pi)
disc(500); c.set_source_rgb(*INK); c.fill()
disc(484); c.set_source(lin(150,60,860,960,(0,'FFF1B8',1),(.3,'D9A233',1),(.5,'8C5A12',1),(.7,'F2C95C',1),(1,'8C5A12',1))); c.fill()
disc(448); c.set_source_rgb(*INK); c.fill()
disc(438); c.set_source(lin(200,100,820,940,(0,'1E4C8F',1),(1,'0B2454',1))); c.fill()
disc(400); c.set_source_rgb(*rgb('F7EFD9')); c.set_line_width(9); c.stroke()
# lettering on the ring's inside
c.select_font_face('Alfa Slab One'); c.set_font_size(250)
def txt(t,x,y,fs):
    c.set_font_size(fs); e=c.text_extents(t); c.move_to(x-e[2]/2-e[0],y); c.text_path(t); c.set_source_rgb(*INK); c.set_line_width(26); c.set_line_join(cairo.LINE_JOIN_ROUND); c.stroke_preserve(); c.set_source(lin(0,y-fs*.7,0,y,(0,'FFE58A',1),(.5,'F3B92B',1),(1,'C27A0C',1))); c.fill()
# pin outline
P=[(15,0),(14.7,.62),(14.2,.98),(13.5,1.22),(12.6,1.2),(11.75,1.02),(10.9,.93),(10,.98),(9.4,1.1),(8.6,1.42),(7.25,1.98),(5.9,2.32),(4.5,2.42),(3.4,2.3),(2.25,2.0),(.75,1.48),(0,1.2)]
def sx(r,s): return 512+s*r*59
def sy(h): return 868-h*47.5
def pin():
    c.new_path()
    pts=[(sx(r,1),sy(h)) for h,r in P]+[(sx(r,-1),sy(h)) for h,r in P[::-1]][:-1]
    n=len(pts); c.move_to(*pts[0])
    for i in range(n):
        a,b,d,e=pts[i-1],pts[i],pts[(i+1)%n],pts[(i+2)%n]; k=6
        if i in(16,): c.line_to(*d); continue
        if i==15: e=d
        if i==17: a=b
        c.curve_to(b[0]+(d[0]-a[0])/k,b[1]+(d[1]-a[1])/k,d[0]-(e[0]-b[0])/k,d[1]-(e[1]-b[1])/k,*d)
    c.close_path()
pin(); c.set_source_rgb(*INK); c.set_line_width(44); c.set_line_join(cairo.LINE_JOIN_ROUND); c.stroke()
pin(); c.save(); c.clip(); c.set_source_rgb(*rgb('FFFDF4')); c.paint()
# helix stripes: rise bends over the round body
per=236
for col,off in (('D8121F',0),('1746A8',per/2)):
    for k in range(-3,6):
        y0=k*per+off+60; w=66; c.new_path()
        curve=lambda u:-92*math.asin(max(-1,min(1,u)))/1.57
        us=[-1+i/30 for i in range(61)]
        for i,u in enumerate(us): (c.line_to if i else c.move_to)(512+u*150,y0+curve(u))
        for u in us[::-1]: c.line_to(512+u*150,y0+w+curve(u))
        c.close_path(); c.set_source_rgb(*rgb(col)); c.fill()
c.set_source(lin(370,0,655,0,(0,'0A1030',.62),(.22,'0A1030',.08),(.5,'FFFFFF',0),(.75,'0A1030',.16),(1,'0A1030',.7))); c.paint()
c.set_source_rgba(1,1,1,.8); c.set_line_width(20); c.set_line_cap(cairo.LINE_CAP_ROUND); c.move_to(437,690); c.curve_to(420,620,440,540,466,470); c.stroke(); c.move_to(478,268); c.curve_to(468,240,474,212,488,194); c.stroke(); c.restore()
# chrome caps
def cap(x,y,w,h,r):
    c.new_path(); c.arc(x+r,y+r,r,math.pi,1.5*math.pi); c.arc(x+w-r,y+r,r,1.5*math.pi,0); c.arc(x+w-r,y+h-r,r,0,.5*math.pi); c.arc(x+r,y+h-r,r,.5*math.pi,math.pi); c.close_path()
    c.set_source_rgb(*INK); c.set_line_width(24); c.stroke_preserve(); c.set_source(lin(x,0,x+w,0,(0,'5B6478',1),(.2,'F7FAFF',1),(.42,'AEB8CB',1),(.62,'FFFFFF',1),(.8,'8791A8',1),(1,'414A5E',1))); c.fill()
cap(402,842,220,46,14); cap(434,888,156,34,12)
cap(448,128,128,32,12)
c.new_path(); c.arc(512,104,27,0,7); c.set_source_rgb(*INK); c.set_line_width(24); c.stroke_preserve(); c.set_source(lin(490,80,540,130,(0,'FFFFFF',1),(1,'7F8AA3',1))); c.fill()
c.save(); c.translate(512,640); c.rotate(-.09); c.translate(-512,-640); txt('$200',512,700,290); c.restore()
# enamel gloss
c.save(); disc(438); c.clip(); c.new_path(); c.move_to(60,420); c.curve_to(260,200,520,120,900,170); c.line_to(700,0); c.line_to(0,0); c.close_path(); c.set_source_rgba(1,1,1,.09); c.fill(); c.restore()
for a in (45,135,225,315):
    x,y=512+466*math.cos(math.radians(a)),512+466*math.sin(math.radians(a)); c.new_path(); c.arc(x,y,11,0,7); c.set_source_rgb(*INK); c.fill()
sf.write_to_png(sys.argv[1])
