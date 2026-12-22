# Emblem "Part of a Balanced Breakfast" (#25 Who Hurt You): a fist punching out through the front of a cereal box.
# Bold comic ink: thick black line, flat color, Ben-Day halftone for shadow. Usage: python fist.py OUT.png  (1024px, then emblem_out.py)
import cairocffi as cairo, math, sys, random
S=1024; sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,S,S); c=cairo.Context(sf)
INK=(.07,.05,.08); LW=17
def rgb(h): return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
def ink(w=LW): c.set_source_rgb(*INK); c.set_line_width(w); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_cap(cairo.LINE_CAP_ROUND)
def fill_ink(col,w=LW): c.set_source_rgb(*rgb(col)); c.fill_preserve(); ink(w); c.stroke()
def poly(pts): c.new_path(); c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.close_path()
def rrect(x,y,w,h,r):
    c.new_path(); c.arc(x+w-r,y+r,r,-math.pi/2,0); c.arc(x+w-r,y+h-r,r,0,math.pi/2); c.arc(x+r,y+h-r,r,math.pi/2,math.pi); c.arc(x+r,y+r,r,math.pi,1.5*math.pi); c.close_path()
def dots(col,cx,cy,dx,dy,step=17,rmax=7.5,lo=0.,hi=1.):
    # Ben-Day dots inside the current clip, growing along (dx,dy) from (cx,cy)
    c.set_source_rgb(*rgb(col)); L=math.hypot(dx,dy)
    for j in range(-70,70):
        for i in range(-70,70):
            x=i*step+(j%2)*step/2; y=j*step*.87
            t=((x-cx)*dx+(y-cy)*dy)/L/L
            if t<=lo: continue
            r=rmax*min(1,(t-lo)/(hi-lo)) if hi>lo else rmax
            if r>.8: c.new_path(); c.arc(x,y,r,0,2*math.pi); c.fill()
random.seed(7)
c.translate(512,520); c.rotate(math.radians(-7)); c.translate(-512,-520)
# --- the box: front face + right side, slight perspective
F=[(218,118),(720,118),(720,968),(218,968)]; SD=[(720,118),(812,58),(812,898),(720,968)]; TP=[(218,118),(310,58),(812,58),(720,118)]
poly(TP); fill_ink('F7C531'); poly(SD); fill_ink('B4141E')
poly(SD); c.save(); c.clip(); dots('6E0610',766,500,40,0,step=15,rmax=6,lo=-.4,hi=.8); c.restore(); poly(SD); ink(); c.stroke()
poly(F); fill_ink('E8212B')
# front art: yellow band top with a white lettering strip, blue band bottom
c.save(); poly(F); c.clip()
c.rectangle(218,150,502,120); c.set_source_rgb(*rgb('FFD43A')); c.fill()
c.rectangle(218,860,502,108); c.set_source_rgb(*rgb('1D5FD1')); c.fill()
c.rectangle(218,150,502,120); ink(10); c.stroke(); c.rectangle(218,860,502,108); ink(10); c.stroke()
c.select_font_face('Titan One'); c.set_font_size(92)
t='O’s'; e=c.text_extents(t); c.move_to(469-e[2]/2-e[0],245); c.text_path(t); c.set_source_rgb(*rgb('E8212B')); c.fill_preserve(); ink(8); c.stroke()
c.set_font_size(50); t='FAMILY SIZE'; e=c.text_extents(t); c.move_to(469-e[2]/2-e[0],932); c.text_path(t); c.set_source_rgb(1,1,1); c.fill_preserve(); ink(5); c.stroke()
c.restore()
# --- the hole: jagged tear, dark inside, torn cardboard lip and paper flaps curling outward
HX,HY=470,565
def jag(R,amp,n,seed):
    rr=random.Random(seed); return [(HX+(R+rr.uniform(-amp,amp)*(1 if k%2 else .4))*math.cos(2*math.pi*k/n),HY+(R+rr.uniform(-amp,amp)*(1 if k%2 else .4))*.92*math.sin(2*math.pi*k/n)) for k in range(n)]
lip=jag(252,30,34,3); poly(lip); c.set_source_rgb(*rgb('D9BF8E')); c.fill_preserve(); ink(); c.stroke()
inner=jag(228,22,34,3); poly(inner); c.set_source_rgb(*rgb('1A0C10')); c.fill()
# flaps: torn pieces of the front panel peeled outward, showing the grey-brown cardboard back, ragged ends
rf=random.Random(11)
for a,ln,w in((-150,112,120),(-92,96,104),(-30,118,118),(38,92,100),(108,108,112),(172,96,96),(222,100,90)):
    r=math.radians(a); bx,by=HX+236*math.cos(r),HY+217*math.sin(r); ux,uy=math.cos(r),math.sin(r); px,py=-uy,ux
    L=(bx+px*w/2,by+py*w/2); R=(bx-px*w/2,by-py*w/2); curl=rf.choice((-1,1))*18
    tipL=(L[0]+ux*ln*.8+px*(curl-10),L[1]+uy*ln*.8+py*(curl-10)); tipR=(R[0]+ux*ln+px*(curl+12),R[1]+uy*ln+py*(curl+12))
    edge=[]; n=7
    for k in range(n+1):
        t=k/n; x=tipL[0]+(tipR[0]-tipL[0])*t; y=tipL[1]+(tipR[1]-tipL[1])*t; j=rf.uniform(-9,13)*(k%2*2-1)
        edge.append((x+ux*j,y+uy*j))
    c.new_path(); c.move_to(*L); c.curve_to(L[0]+ux*ln*.3+px*curl,L[1]+uy*ln*.3+py*curl,tipL[0]-ux*10,tipL[1]-uy*10,*tipL)
    [c.line_to(*q) for q in edge]; c.curve_to(tipR[0]-ux*12,tipR[1]-uy*12,R[0]+ux*ln*.3+px*curl,R[1]+uy*ln*.3+py*curl,*R); c.close_path()
    fp=c.copy_path(); c.set_source_rgb(*rgb('C9B089')); c.fill()
    c.save(); c.append_path(fp); c.clip(); dots('7A6142',bx,by,ux*ln,uy*ln,step=13,rmax=5,lo=-.2,hi=1.1); c.restore()
    c.append_path(fp); ink(11); c.stroke()
# --- the fist, front-on, bursting out past the edge of the hole
c.save(); c.translate(478,560); c.scale(1.0,1.0); c.translate(-478,-560)
FX,FY=478,560
# forearm going back into the hole
poly([(FX-120,FY+60),(FX+120,FY+60),(FX+95,FY+230),(FX-95,FY+230)]); c.set_source_rgb(*rgb('B8613C')); c.fill()
# back of the hand / heel under the fingers
rrect(FX-205,FY-40,400,250,95); fill_ink('F2A877')
c.save(); rrect(FX-205,FY-40,400,250,95); c.clip(); dots('B4532E',FX,FY,0,200,lo=.2,hi=1.1); c.restore(); rrect(FX-205,FY-40,400,250,95); ink(); c.stroke()
# four curled fingers (middle two sit higher)
fing=[(-200,-150,92,205),(-104,-178,96,220),(-4,-170,96,212),(94,-138,90,190)]
for k,(x,y,w,h) in enumerate(fing):
    rrect(FX+x,FY+y,w,h,42); fill_ink('F6B585')
    c.save(); rrect(FX+x,FY+y,w,h,42); c.clip(); dots('B4532E',FX+x+w*.25,FY+y+h*.25,w*.8,h*.55,step=14,rmax=6.4,lo=.35,hi=1.2); c.restore(); rrect(FX+x,FY+y,w,h,42); ink(); c.stroke()
    # knuckle shine + middle crease
    c.new_path(); c.arc(FX+x+w*.38,FY+y+34,15,math.pi*1.05,math.pi*1.75); c.set_source_rgb(1,.93,.85); c.set_line_width(9); c.stroke()
    c.new_path(); c.move_to(FX+x+20,FY+y+h*.52); c.curve_to(FX+x+w*.4,FY+y+h*.56,FX+x+w*.6,FY+y+h*.56,FX+x+w-20,FY+y+h*.5); ink(8); c.stroke()
# thumb across the front of the fingers
c.new_path(); c.move_to(FX-222,FY+40); c.curve_to(FX-230,FY-20,FX-150,FY-34,FX-40,FY-10); c.line_to(FX+70,FY+2); c.curve_to(FX+128,FY+8,FX+136,FY+86,FX+70,FY+92); c.line_to(FX-110,FY+110); c.curve_to(FX-180,FY+118,FX-218,FY+90,FX-222,FY+40); c.close_path()
p=c.copy_path(); c.set_source_rgb(*rgb('F2A877')); c.fill()
c.save(); c.append_path(p); c.clip(); dots('B4532E',FX,FY-20,0,140,step=14,rmax=6.4,lo=.35,hi=1.0); c.restore(); c.append_path(p); ink(); c.stroke()
rrect(FX+40,FY+8,64,64,22); c.set_source_rgb(*rgb('FFE1CC')); c.fill_preserve(); ink(9); c.stroke()  # thumbnail
c.restore()
# --- cereal O's flying off the punch
def o(x,y,r,rot):
    c.save(); c.translate(x,y); c.rotate(rot); c.scale(1,.72)
    c.new_path(); c.arc(0,0,r,0,2*math.pi); c.arc_negative(0,0,r*.42,2*math.pi,0); c.restore()
    c.set_source_rgb(*rgb('F5B83A')); c.fill_preserve(); ink(9); c.stroke()
for x,y,r,a in((170,330,40,.4),(120,560,34,-.3),(838,330,44,.8),(880,560,32,.2),(812,760,38,-.6),(186,786,36,.9),(300,160,30,-.2),(650,170,34,.5)):
    o(x,y,r,a)
# impact strokes
for a,r0,r1 in((-168,300,360),(-12,296,370),(196,300,350),(18,300,350),(-150,300,345)):
    r=math.radians(a); c.new_path(); c.move_to(FX+r0*math.cos(r),FY+r0*math.sin(r)); c.line_to(FX+r1*math.cos(r),FY+r1*math.sin(r)); ink(13); c.stroke()
sf.write_to_png(sys.argv[1])
