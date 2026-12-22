# Banner: the front of a cereal box, comic-book print (red stock, Ben-Day dots, speed lines), with a fist-sized hole
# punched clean through the right end. The punch already happened; the banner is the aftermath.
# Usage: python banner.py BG.jpg RIGHT.png   (bg stretches to any size; the hole is a separate layer pinned right)
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..'))
from banner_kit import *
INK=rgb('120A0E')
s,c=new(); c.set_source_rgb(*rgb('E0222C')); c.paint()
# speed lines bursting from the hole
cx,cy=1330,132; rr=random.Random(5)
for k in range(46):
    a=math.pi*(.5+k/45)+rr.uniform(-.02,.02); w=rr.uniform(.012,.03)
    c.move_to(cx,cy); c.line_to(cx+2400*math.cos(a-w),cy+2400*math.sin(a-w)); c.line_to(cx+2400*math.cos(a+w),cy+2400*math.sin(a+w)); c.close_path()
    c.set_source_rgba(*rgb('FF5A3C'),.55); c.fill()
# Ben-Day dots, heavier toward the top and bottom edges
c.set_source_rgb(*rgb('A50F1A'))
for j in range(0,H+12,12):
    for i in range(0,W+12,12):
        x=i+(6 if (j//12)%2 else 0); t=abs(j-H/2)/(H/2); r=4.6*max(0,(t-.35)/.65)**.9
        if r>.6: c.arc(x,j,r,0,7); c.fill()
# comic panel gutters: black bands top and bottom with a thin white rule
for y,h in((0,10),(H-10,10)): c.rectangle(0,y,W,h); c.set_source_rgb(*INK); c.fill()
c.set_source_rgb(1,1,1); c.set_line_width(3); c.move_to(0,17); c.line_to(W,17); c.move_to(0,H-17); c.line_to(W,H-17); c.stroke()
base=arr(s)
# --- the punched hole (own layer): torn cardboard lip, dark inside, flaps peeled outward, a few O's spilling out
s,c=new(); HX,HY=1330,136; rf=random.Random(8)
def jag(R,amp,n,seed,sq=1):
    q=random.Random(seed); return [(HX+(R+q.uniform(-amp,amp)*(1 if k%2 else .35))*math.cos(2*math.pi*k/n),HY+(R+q.uniform(-amp,amp)*(1 if k%2 else .35))*sq*math.sin(2*math.pi*k/n)) for k in range(n)]
def poly(p): c.new_path(); c.move_to(*p[0]); [c.line_to(*q) for q in p[1:]]; c.close_path()
def ink(w): c.set_source_rgb(*INK); c.set_line_width(w); c.set_line_join(cairo.LINE_JOIN_ROUND); c.stroke()
for a,ln,w,tw in((-165,46,58,.5),(-112,24,40,-.3),(-48,50,62,-.6),(22,26,36,.4),(78,44,56,.7),(140,30,44,-.5),(196,40,40,.2)):
    r=math.radians(a); bx,by=HX+68*math.cos(r),HY+64*math.sin(r); ux,uy=math.cos(r+tw),math.sin(r+tw); px,py=-math.sin(r),math.cos(r)
    L=(bx+px*w/2,by+py*w/2); R=(bx-px*w/2,by-py*w/2); tip=(bx+ux*ln,by+uy*ln); edge=[]
    for k in range(9):
        t=k/8; q=(L if t<.5 else R); u=t*2 if t<.5 else (1-t)*2
        x=q[0]+(tip[0]-q[0])*u; y=q[1]+(tip[1]-q[1])*u; j=rf.uniform(2,7)*(1 if k%2 else -1)
        edge.append((x+ux*j*.6+px*j*.4,y+uy*j*.6+py*j*.4))
    c.new_path(); c.move_to(*L); [c.line_to(*q) for q in edge]; c.line_to(*R); c.close_path(); c.set_source_rgb(*rgb('CDB48C')); c.fill_preserve(); ink(5)
    c.new_path(); c.move_to((L[0]+R[0])/2,(L[1]+R[1])/2); c.line_to(bx+ux*ln*.55,by+uy*ln*.55); c.set_source_rgba(*INK,.5); c.set_line_width(2.5); c.stroke()
poly(jag(80,16,26,2,.94)); c.set_source_rgb(*rgb('D9C29A')); c.fill_preserve(); ink(6)
poly(jag(68,13,26,2,.94)); c.set_source_rgb(*rgb('170A0E')); c.fill()
# depth: the cardboard's cut edge on the lower inside rim
c.save(); poly(jag(68,13,26,2,.94)); c.clip(); g=cairo.RadialGradient(HX-14,HY-18,10,HX,HY,80); g.add_color_stop_rgba(0,0,0,0,0); g.add_color_stop_rgba(1,*rgb('5A2A22'),.8); c.set_source(g); c.paint(); c.restore()
def o(x,y,r,rot):
    c.save(); c.translate(x,y); c.rotate(rot); c.scale(1,.7); c.new_path(); c.arc(0,0,r,0,2*math.pi); c.arc_negative(0,0,r*.42,2*math.pi,0); c.restore()
    c.set_source_rgb(*rgb('F5B83A')); c.fill_preserve(); ink(4)
for x,y,r,a in((1232,58,15,.5),(1214,196,13,-.4),(1252,236,11,.9),(1420,36,12,.2),(1424,226,14,-.7)): o(x,y,r,a)
piece(s,1196,1440,sys.argv[2])
im=tex(base,3,1,3,3); save(im,sys.argv[1])
