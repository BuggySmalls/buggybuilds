# Banner: barbershop front. Navy glass in a brass frame, with rolling barber stripes under glass at both ends.
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..'))
from banner_kit import *
s,c=new(); g=cairo.LinearGradient(0,0,0,H); [g.add_color_stop_rgb(p,*rgb(k)) for p,k in((0,'234F96'),(.5,'12316B'),(1,'081A40'))]; c.set_source(g); c.paint()
def brass(x0,x1): 
    g=cairo.LinearGradient(x0,0,x1,0); [g.add_color_stop_rgb(p,*rgb(k)) for p,k in((0,'6E4508'),(.3,'FFE79A'),(.55,'D79A2B'),(1,'5E3A06'))]; return g
def tube(x,w):
    c.save(); c.rectangle(x,0,w,H); c.clip(); c.set_source_rgb(*rgb('FFFCF2')); c.paint()
    for i in range(-3,9):
        c.set_source_rgb(*rgb('D4121F' if i%2 else '1746A8')); y=i*74; c.move_to(x,y+w*.62); c.curve_to(x+w*.12,y+w*.36,x+w*.88,y+w*.26,x+w,y); c.line_to(x+w,y+40); c.curve_to(x+w*.88,y+w*.26+40,x+w*.12,y+w*.36+40,x,y+w*.62+40); c.close_path(); c.fill()
    g=cairo.LinearGradient(x,0,x+w,0); [g.add_color_stop_rgba(p,*k) for p,k in((0,(0,0,.1,.75)),(.2,(0,0,.1,.12)),(.3,(1,1,1,.75)),(.37,(1,1,1,.05)),(.7,(0,0,.1,.1)),(1,(0,0,.1,.8)))]; c.set_source(g); c.paint(); c.restore()
    for q in(x-11,x+w): c.rectangle(q,0,11,H); c.set_source(brass(q,q+11)); c.fill()
tube(26,96); tube(W-122,96)
for ins,lw in((22,5),(33,2)):
    c.rectangle(133+ins,ins,W-266-2*ins,H-2*ins); g=cairo.LinearGradient(133,0,W-133,H); [g.add_color_stop_rgb(p,*rgb(k)) for p,k in((0,'FFE79A'),(.35,'C98A1E'),(.6,'FFE08A'),(1,'A86E12'))]; c.set_source(g); c.set_line_width(lw); c.stroke()
im=arr(s); ov=im.copy()
for x,w in((330,120),(480,34),(1020,70)): cv2.fillPoly(ov,[np.array([[x,0],[x+w,0],[x+w-150,H],[x-150,H]])],(255,240,225))
mask=np.zeros((H,W),bool); mask[:,133:W-133]=1; bl=cv2.addWeighted(im,.92,ov,.08,0); im[mask]=bl[mask]; save(tex(im,1.5),sys.argv[1])
