# Banner: Greek black-figure pottery. Terracotta clay, black key pattern, a laurel around a bowling ball.
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..'))
from banner_kit import *
s,c=new(); g=cairo.LinearGradient(0,0,0,H); [g.add_color_stop_rgb(p,*rgb(k)) for p,k in((0,'B4521F'),(.3,'E07C38'),(.6,'DB7430'),(1,'9C4216'))]; c.set_source(g); c.paint()
K=rgb('190D08'); c.set_source_rgb(*K)
for y0,up in ((0,1),(H-50,0)):
    c.rectangle(0,0 if up else H-8,W,8); c.fill(); c.rectangle(0,46 if up else H-52,W,6); c.fill()
    c.set_line_width(6.5); c.set_line_join(cairo.LINE_JOIN_MITER)
    b=y0+(38 if up else 34); t=b-23; x=-10
    while x<W+40:
        c.move_to(x,b); c.line_to(x,t); c.line_to(x+31,t); c.line_to(x+31,b-7); c.line_to(x+12,b-7); c.line_to(x+12,b-15); c.line_to(x+21,b-15); c.stroke(); c.move_to(x-3,b); c.line_to(x+45,b); c.stroke(); x+=42
def leaf(x,y,a,L,w):
    c.save(); c.translate(x,y); c.rotate(a); c.move_to(0,0); c.curve_to(L*.3,-w,L*.75,-w*.8,L,0); c.curve_to(L*.75,w*.8,L*.3,w,0,0); c.set_source_rgb(*K); c.fill(); c.set_source_rgb(*rgb('E88F4C')); c.set_line_width(1.8); c.move_to(6,0); c.line_to(L-7,0); c.stroke(); c.restore()
base=arr(s); s,c=new(); cx,cy=1312,132
c.set_source_rgb(*K); c.arc(cx,cy,42,0,7); c.fill(); c.set_source_rgb(*rgb('E88F4C'))
for dx,dy,r in((8,-22,5.5),(23,-12,5.5),(6,-3,6.5)): c.arc(cx+dx,cy+dy,r,0,7); c.fill()
c.set_line_width(2.4); c.arc(cx,cy,35,2.5,4.0); c.stroke()
for sd in(-1,1):
    c.set_source_rgb(*K); c.set_line_width(4.5); (c.arc if sd<0 else c.arc_negative)(cx,cy,62,math.pi/2,math.pi/2-sd*2.55); c.stroke()
    for i in range(7):
        a=math.pi/2-sd*(.25+i*.36); x,y=cx+62*math.cos(a),cy+62*math.sin(a); d=a-sd*math.pi/2
        leaf(x,y,d+.55,27,7.5); leaf(x,y,d-.55,27,7.5)
piece(s,1222,1402,sys.argv[2]); im=tex(base,5,1,3,5); m=np.zeros((H,W),np.uint8); r=random.Random(4)
for _ in range(9):
    x,y=r.randint(0,W),r.choice([0,H])
    for _ in range(14): nx,ny=x+r.randint(-15,15),y+r.randint(3,13)*(1 if y<H/2 or False else -1); cv2.line(m,(x,y),(nx,ny),110,1,cv2.LINE_AA); x,y=nx,ny
im=(im*(1-(m/255.)[...,None]*.6)).astype(np.uint8); save(im,sys.argv[1])
