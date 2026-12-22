# Banner: a Japanese woodblock print. Paper with indigo bokashi bands top and bottom (wood grain in the ink),
# a yellow cartouche reading 猫に九生 pinned left, and on the right a red sun with a black cat's tail curling up past it:
# the cat has already left. Usage: python banner.py BG.jpg LEFT.png RIGHT.png
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..'))
from banner_kit import *
SUMI=rgb('17141A'); INDIGO=rgb('1F3A68'); VERM=rgb('D8432A')
s,c=new(); c.set_source_rgb(*rgb('F1E6CC')); c.paint()
for y0,y1,up in((0,96,1),(H-96,H,0)):
    g=cairo.LinearGradient(0,y0,0,y1)
    g.add_color_stop_rgba(0,*INDIGO,1 if up else 0); g.add_color_stop_rgba(.55 if up else .45,*INDIGO,.55); g.add_color_stop_rgba(1,*INDIGO,0 if up else 1)
    c.set_source(g); c.rectangle(0,y0,W,y1-y0); c.fill()
c.set_source_rgb(*SUMI); c.rectangle(0,0,W,7); c.fill(); c.rectangle(0,H-7,W,7); c.fill()
base=arr(s)
r=np.random.default_rng(9)
grain=cv2.resize(r.normal(0,1,(H//2,30)).astype('f4'),(W,H),interpolation=cv2.INTER_CUBIC)+.5*cv2.resize(r.normal(0,1,(H,120)).astype('f4'),(W,H),interpolation=cv2.INTER_CUBIC)
paper=cv2.GaussianBlur(r.normal(0,1,(H,W)).astype('f4'),(0,0),.8)
base=np.clip(base.astype('f4')+(grain*6+paper*5)[...,None],0,255).astype(np.uint8)
save(base,sys.argv[1])
# --- left: the cartouche
s,c=new(); cx,cy,cw,ch=40,30,74,204
c.rectangle(cx,cy,cw,ch); c.set_source_rgb(*rgb('F3D36B')); c.fill_preserve(); c.set_source_rgb(*SUMI); c.set_line_width(5); c.stroke()
c.select_font_face('Noto Serif CJK JP',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD); c.set_font_size(42)
for k,ch_ in enumerate('猫に九生'):
    e=c.text_extents(ch_); c.move_to(cx+cw/2-e[2]/2-e[0],cy+46+k*49); c.show_text(ch_)
piece(s,0,cx+cw+26,sys.argv[2])
# --- right: red sun, and the cat's tail rising in front of it from below the frame, then the seal
s,c=new(); SX,SY=1330,120
c.arc(SX,SY,86,0,7); c.set_source_rgb(*VERM); c.fill()
def bez(p0,p1,p2,p3,t): return tuple((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c_+t**3*d for a,b,c_,d in zip(p0,p1,p2,p3))
segs=[((1312,H+20),(1318,210),(1270,170),(1282,112)),((1282,112),(1290,70),(1336,52),(1352,78))]
pts=[bez(*sg,k/40) for sg in segs for k in range(41)]
L=[];R=[]
for i,(x,y) in enumerate(pts):
    x2,y2=pts[min(i+1,len(pts)-1)]; x1,y1=pts[max(i-1,0)]; dx,dy=x2-x1,y2-y1; n=math.hypot(dx,dy) or 1; w=(17-9*i/len(pts))
    L.append((x-dy/n*w,y+dx/n*w)); R.append((x+dy/n*w,y-dx/n*w))
c.new_path(); c.move_to(*L[0]); [c.line_to(*q) for q in L[1:]]; c.arc(pts[-1][0],pts[-1][1],8,0,0); [c.line_to(*q) for q in R[::-1]]; c.close_path(); c.set_source_rgb(*SUMI); c.fill()
c.new_path(); c.arc(pts[-1][0],pts[-1][1],8.5,0,7); c.fill()
c.set_source_rgb(*rgb('F1E6CC')); c.set_line_width(2.2); c.new_path(); [c.line_to(x+7,y) for x,y in pts[12:44]]; c.stroke()
# seal 十
x,y=1400,212; c.rectangle(x-22,y-22,44,44); c.set_source_rgb(*VERM); c.fill(); c.set_source_rgb(*rgb('F1E6CC'))
c.set_font_size(34); e=c.text_extents('十'); c.move_to(x-e[2]/2-e[0],y-e[3]/2-e[1]); c.show_text('十'); c.rectangle(x-17,y-17,34,34); c.set_line_width(2.5); c.stroke()
a=np.frombuffer(s.get_data(),np.uint8).reshape(H,W,4); g2=cv2.resize(r.normal(0,1,(H//2,20)).astype('f4'),(W,H),interpolation=cv2.INTER_CUBIC)*6
m=a[...,3:]>0; a[...,:3]=np.where(m,np.clip(a[...,:3].astype('f4')+g2[...,None]*a[...,3:]/255,0,255),a[...,:3]).astype(np.uint8)
piece(s,1216,1440,sys.argv[3])
