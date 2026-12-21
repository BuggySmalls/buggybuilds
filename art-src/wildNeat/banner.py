# Banner: an old engraved whiskey label, with a neat pour whose glass has a pin etched on it.
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..'))
from banner_kit import *
s,c=new(); c.set_source_rgb(*rgb('EBD8AC')); c.paint(); INK=rgb('2A1408'); GO=rgb('9A6414')
def frame(i,lw,col,notch=20):
    x,y,w,h=i,i,W-2*i,H-2*i; n=notch; c.new_path(); c.arc_negative(x,y,n,math.pi/2,0); c.arc_negative(x+w,y,n,math.pi,math.pi/2); c.arc_negative(x+w,y+h,n,1.5*math.pi,math.pi); c.arc_negative(x,y+h,n,0,-math.pi/2); c.close_path(); c.set_source_rgb(*col); c.set_line_width(lw); c.stroke()
# guilloche border
c.set_line_width(1.1); c.set_source_rgba(*GO,.8)
for y in(27,H-27):
    for k in range(7):
        c.new_path()
        for x in range(0,W+1,3): c.line_to(x,y+11*math.sin(x/17+k*math.pi*2/7)*math.cos(x/61))
        c.stroke()
frame(7,7,INK,26); frame(15,2,GO,24); frame(44,2.4,INK,14); frame(50,1,INK,14)
base=arr(s); s,c=new()
# faint engraved sunburst behind the glass
cx,cy=1268,140
c.save(); c.rectangle(52,52,W-104,H-104); c.clip(); c.set_line_width(1.3)
for i in range(150):
    a=i*2*math.pi/150; r=128 if i%2 else 104; g=cairo.RadialGradient(cx,cy,60,cx,cy,r); g.add_color_stop_rgba(0,*GO,.75); g.add_color_stop_rgba(1,*GO,0); c.set_source(g); c.move_to(cx,cy); c.line_to(cx+r*math.cos(a),cy+r*math.sin(a)); c.stroke()
c.restore()
# rocks glass
T,B,rt,rb=52,222,78,62
def side(y): return rt+(rb-rt)*(y-T)/(B-T)
def body():
    c.new_path(); c.move_to(cx-rt,T); c.line_to(cx-rb,B-8); c.curve_to(cx-rb,B+8,cx+rb,B+8,cx+rb,B-8); c.line_to(cx+rt,T); c.curve_to(cx+rt-6,T+15,cx-rt+6,T+15,cx-rt,T); c.close_path()
body(); c.set_source_rgb(*rgb('F7EBCB')); c.fill()
L=118; c.save(); body(); c.clip(); g=cairo.LinearGradient(0,L,0,B-22); g.add_color_stop_rgb(0,*rgb('E08A1C')); g.add_color_stop_rgb(1,*rgb('8E3A08')); c.set_source(g); c.rectangle(cx-90,L,180,B-24-L); c.fill()
c.set_line_width(1.5); c.set_source_rgba(*INK,.55)
for y in range(L+6,B-24,5):
    w=side(y); c.move_to(cx-w,y); c.line_to(cx-w*.52,y+3); c.stroke(); c.move_to(cx+w,y); c.line_to(cx+w*.42,y+3); c.stroke()
for y in range(B-20,B+4,4): c.move_to(cx-70,y); c.line_to(cx+70,y); c.stroke()
c.restore()
c.save(); c.translate(cx,L); c.scale(1,.12); c.arc(0,0,side(L)-3,0,7); c.restore(); c.set_source_rgb(*rgb('F6B24A')); c.fill_preserve(); c.set_source_rgb(*INK); c.set_line_width(2.5); c.stroke()
# etched pin
P=[(0,.55),(1,.78),(2.6,1.0),(4.6,.98),(6,.72),(7.3,.42),(8.2,.38),(9.2,.5),(10,.5),(10.7,.32),(11,.0)]
c.new_path(); [c.line_to(cx+r*21,B-30-h*8.6) for h,r in P]; [c.line_to(cx-r*21,B-30-h*8.6) for h,r in P[::-1]]; c.close_path(); c.set_source_rgb(*rgb('FBF1D6')); c.set_line_join(cairo.LINE_JOIN_ROUND); c.fill_preserve(); c.set_source_rgb(*INK); c.set_line_width(4); c.stroke()
c.set_line_width(3.4); c.set_source_rgb(*rgb('A01C12'))
for h in(7.5,8.4): c.move_to(cx-7.5,B-30-h*8.6); c.line_to(cx+7.5,B-30-h*8.6); c.stroke()
body(); c.set_source_rgb(*INK); c.set_line_width(5.5); c.stroke()
c.save(); c.translate(cx,T); c.scale(1,.15); c.arc(0,0,rt,0,7); c.restore(); c.set_line_width(4); c.stroke()
piece(s,1130,1400,sys.argv[2]); im=tex(base,4,1,2,5); yy,xx=np.mgrid[0:H,0:W]; d=np.minimum(np.minimum(xx,W-xx),np.minimum(yy,H-yy)); v=np.clip(d/70,0,1)**.5*.28+.72; save((im*v[...,None]).astype(np.uint8),sys.argv[1])
