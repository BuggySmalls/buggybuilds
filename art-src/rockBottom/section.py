# "Hit Rock Bottom, Started Digging" (#106): a hand-tinted geological survey plate (19th-century copper engraving style).
# A cross-section through the ground: topsoil, clay, gravel, a bedrock layer labelled ROCK BOTTOM, and below it the dark.
# A shaft runs straight down through all of it and keeps going under the bedrock; a pin stands at the bottom with its shovel.
# The rope ladder stops at rock bottom. All drawn with engraved hatching, stipple and watercolor tints.
# Usage: python section.py emblem OUT.png | python section.py banner BG.jpg RIGHT.png
import sys, math, random, cairocffi as cairo, numpy as np, cv2
INK=(.16,.11,.07); PAPER=(.95,.91,.82)
TINT={'soil':(.62,.45,.26),'clay':(.72,.42,.28),'gravel':(.7,.64,.5),'rock':(.42,.48,.56),'deep':(.22,.17,.13)}
def hatch(c,x0,y0,x1,y1,ang,sp,lw,rnd,wob=.6,a=1):
    c.save(); c.rectangle(x0,y0,x1-x0,y1-y0); c.clip(); c.set_line_width(lw); c.set_source_rgba(*INK,a); ca,sa=math.cos(ang),math.sin(ang); L=math.hypot(x1-x0,y1-y0); cx,cy=(x0+x1)/2,(y0+y1)/2
    k=-L
    while k<L:
        c.new_path(); n=int(L/6)+2
        for j in range(n+1):
            t=-L+2*L*j/n; x=cx+ca*t-sa*k+rnd.uniform(-wob,wob); y=cy+sa*t+ca*k+rnd.uniform(-wob,wob)
            (c.move_to if j==0 else c.line_to)(x,y)
        c.stroke(); k+=sp*rnd.uniform(.85,1.15)
    c.restore()
def stipple(c,x0,y0,x1,y1,dens,r,rnd,a=1):
    c.set_source_rgba(*INK,a)
    for _ in range(int((x1-x0)*(y1-y0)*dens)):
        c.new_path(); c.arc(rnd.uniform(x0,x1),rnd.uniform(y0,y1),r*rnd.uniform(.6,1.3),0,2*math.pi); c.fill()
def wavy(c,x0,x1,y0,y1,sp,lw,rnd,a=1):
    c.set_source_rgba(*INK,a); c.set_line_width(lw); y=y0+sp/2
    while y<y1:
        x=x0
        while x<x1:
            ln=rnd.uniform(14,40); c.new_path(); c.move_to(x,y)
            for j in range(1,7): c.line_to(x+ln*j/6,y+math.sin((x+ln*j/6)*.07)*1.6+rnd.uniform(-.4,.4))
            c.stroke(); x+=ln+rnd.uniform(4,12)
        y+=sp*rnd.uniform(.8,1.2)
def pebbles(c,x0,x1,y0,y1,n,s,rnd,a=1):
    c.set_line_width(s*.22); c.set_source_rgba(*INK,a)
    for _ in range(n):
        x,y=rnd.uniform(x0,x1),rnd.uniform(y0,y1); rx,ry=s*rnd.uniform(.6,1.4),s*rnd.uniform(.4,.9)
        c.save(); c.translate(x,y); c.rotate(rnd.uniform(0,3)); c.scale(rx,ry); c.new_path(); c.arc(0,0,1,0,2*math.pi); c.restore(); c.stroke()
        c.save(); c.translate(x+rx*.2,y+ry*.25); c.scale(rx*.6,ry*.4); c.new_path(); c.arc(0,0,1,0,math.pi); c.restore(); c.stroke()
def rock(c,x0,x1,y0,y1,s,rnd,a=1):
    # bedrock: block joints + dense cross-hatching
    hatch(c,x0,y0,x1,y1,math.radians(30),s*.32,s*.06,rnd,.4,a); hatch(c,x0,y0,x1,y1,math.radians(-35),s*.44,s*.05,rnd,.4,a*.85)
    c.set_source_rgba(*INK,a); c.set_line_width(s*.11); y=y0
    rows=max(2,int((y1-y0)/(s*3.2)))
    for r in range(rows+1):
        yy=y0+(y1-y0)*r/rows; c.new_path(); c.move_to(x0,yy)
        x=x0
        while x<x1: x+=s*rnd.uniform(1,3); c.line_to(x,yy+rnd.uniform(-s*.25,s*.25))
        c.stroke()
        if r<rows:
            x=x0+rnd.uniform(0,s*4)
            while x<x1: c.new_path(); c.move_to(x,yy); c.line_to(x+rnd.uniform(-s*.4,s*.4),yy+(y1-y0)/rows); c.stroke(); x+=s*rnd.uniform(3,7)
def tint(arr,y0,y1,col,amt=.5,x0=0,x1=None,seed=1):
    x1=x1 or arr.shape[1]; r=np.random.default_rng(seed); h,w=y1-y0,x1-x0
    n=cv2.resize(r.normal(0,1,(max(2,h//30),max(2,w//30))).astype('f4'),(w,h),interpolation=cv2.INTER_CUBIC)
    m=np.clip(amt+n*.12,0,1)[...,None]; arr[y0:y1,x0:x1]=arr[y0:y1,x0:x1]*(1-m)+(arr[y0:y1,x0:x1]*np.array(col[::-1]))*m
def pin(c,x,y,h,rnd):
    # engraved pin standing at (x,y=base), height h; shaded on the right with curved hatching
    P=[(15,0),(14.7,.62),(14.2,.98),(13.5,1.22),(12.6,1.2),(11.75,1.02),(10.9,.93),(10,.98),(9.4,1.1),(8.6,1.42),(7.25,1.98),(5.9,2.32),(4.5,2.42),(3.4,2.3),(2.25,2.0),(.75,1.48),(0,1.2)]
    s=h/15; pts=[(x+r*s,y-hh*s) for hh,r in P]+[(x-r*s,y-hh*s) for hh,r in P[::-1]]
    c.new_path(); c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.close_path(); c.set_source_rgb(*PAPER); c.fill_preserve()
    c.save(); c.clip_preserve(); c.new_path()
    for k in range(18):
        t=k/17; xx=x+s*2.5*(.1+t*.9); c.set_line_width(s*.09*(.4+t)); c.set_source_rgb(*INK); c.new_path(); c.move_to(xx,y-15*s); c.line_to(xx,y+2); c.stroke()
    c.restore(); c.set_source_rgb(*INK); c.set_line_width(s*.16); c.stroke()
    return pts
def stripes(arr,x,y,h,S):
    s=h/15
    for (a,b) in((10.9,10.25),(9.65,9.3)):
        y0,y1=int((y-a*s)*S),int((y-b*s)*S); x0,x1=int((x-1.2*s)*S),int((x+1.2*s)*S); sub=arr[y0:y1,x0:x1]
        sub[:]=sub*np.array([.18,.2,.85])[None,None,:]
def shovel(c,x,y,ln,ang,rnd):
    c.save(); c.translate(x,y); c.rotate(ang); c.set_source_rgb(*INK)
    c.set_line_width(ln*.035); c.new_path(); c.move_to(0,0); c.line_to(0,-ln*.78); c.stroke()            # shaft
    c.new_path(); c.move_to(-ln*.07,-ln*.86); c.line_to(ln*.07,-ln*.86); c.line_to(ln*.05,-ln*.78); c.line_to(-ln*.05,-ln*.78); c.close_path(); c.set_line_width(ln*.02); c.stroke()  # D grip
    c.new_path(); c.move_to(-ln*.09,0); c.curve_to(-ln*.1,ln*.14,-ln*.04,ln*.22,0,ln*.26); c.curve_to(ln*.04,ln*.22,ln*.1,ln*.14,ln*.09,0); c.close_path()
    c.set_source_rgb(*PAPER); c.fill_preserve(); c.set_source_rgb(*INK); c.set_line_width(ln*.018); c.stroke_preserve(); c.save(); c.clip()
    for k in range(8): c.new_path(); c.move_to(-ln*.1+k*ln*.022,-.1); c.line_to(-ln*.1+k*ln*.022,ln*.3); c.set_line_width(ln*.008); c.stroke()
    c.restore(); c.restore()
def ladder(c,x,y0,y1,w,rnd):
    c.set_source_rgb(*INK); c.set_line_width(w*.09)
    for sx in(0,w): c.new_path(); c.move_to(x+sx,y0); c.curve_to(x+sx+2,(y0+y1)/2,x+sx-2,(y0+y1)/2,x+sx+rnd.uniform(-2,2),y1); c.stroke()
    y=y0+w*.6
    while y<y1-w*.2: c.new_path(); c.move_to(x,y); c.line_to(x+w,y+rnd.uniform(-1.5,1.5)); c.set_line_width(w*.11); c.stroke(); y+=w*.75
def text(c,t,x,y,size,face='Cardo',center=True,track=0):
    c.select_font_face(face,cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD); c.set_font_size(size); e=c.text_extents(t); wd=e[4]+track*(len(t)-1)
    xx=x-wd/2 if center else x; c.set_source_rgb(*INK)
    for ch in t: c.move_to(xx,y); c.show_text(ch); xx+=c.text_extents(ch)[4]+track
def paper(W,H,seed):
    r=np.random.default_rng(seed); p=np.ones((H,W,3),'f4')*np.array(PAPER[::-1])*255
    p+=cv2.resize(r.normal(0,1,(H//60+2,W//60+2)).astype('f4'),(W,H),interpolation=cv2.INTER_CUBIC)[...,None]*5
    for _ in range(int(W*H/40000)):   # foxing
        x,y=r.integers(0,W),r.integers(0,H); rr=int(r.uniform(2,9)); cv2.circle(p,(int(x),int(y)),rr,(150,170,190),-1)
    return cv2.GaussianBlur(p,(0,0),1.2)
def section(W,H,ys,SX,SW,bottom,S=2,detail=True,seed=4,label_x=None,ladder_on=True,dirt=True,a=1):
    """ys = [surface, soil|clay, clay|gravel, gravel|rock, rock|deep]; SX,SW shaft x/width (None = no shaft); bottom = shaft floor y"""
    rnd=random.Random(seed); s=cairo.ImageSurface(cairo.FORMAT_ARGB32,W*S,H*S); c=cairo.Context(s); c.scale(S,S)
    U=H/264 if W>H else W/512    # stroke unit
    sk,g1,g2,g3,g4=ys
    # sky: sparse engraved horizontal lines fading down
    y=4
    while y<sk-6: c.set_source_rgba(*INK,.5*a*(1-y/sk)); c.set_line_width(.5*U); c.new_path(); c.move_to(0,y); c.line_to(W,y); c.stroke(); y+=3.2*U*(1+y/sk)
    stipple(c,0,sk,W,g1,.05/U,.55*U,rnd,a); hatch(c,0,sk,W,g1,0,4.5*U,.35*U,rnd,.5,a*.4)
    wavy(c,0,W,g1,g2,3.4*U,.5*U,rnd,a)
    pebbles(c,0,W,g2,g3,int(W*(g3-g2)/(55*U*U)),3.2*U,rnd,a); stipple(c,0,g2,W,g3,.03/U,.5*U,rnd,a)
    rock(c,0,W,g3,g4,4.5*U,rnd,a)
    hatch(c,0,g4,W,H,math.radians(45),1.8*U,.6*U,rnd,.3,a); hatch(c,0,g4,W,H,math.radians(-45),2.2*U,.5*U,rnd,.3,a)
    # strata boundaries + the ground line with grass
    c.set_source_rgba(*INK,a)
    for yy,lw in((sk,1.4),(g1,.9),(g2,.9),(g3,1.3),(g4,1.3)):
        c.set_line_width(lw*U); c.new_path(); c.move_to(0,yy); x=0
        while x<W: x+=8*U; c.line_to(x,yy+rnd.uniform(-1,1)*U*(.4 if yy==sk else 1.4))
        c.stroke()
    c.set_line_width(.5*U); x=0
    while x<W:
        for k in range(3): c.new_path(); c.move_to(x+k*1.2*U,sk); c.line_to(x+k*1.2*U+rnd.uniform(-1.5,1.5)*U,sk-rnd.uniform(2,5)*U); c.stroke()
        x+=rnd.uniform(6,16)*U
    if SX is not None:
        # dirt pile beside the shaft, then the shaft itself: clean paper, jagged walls, shadowed left wall
        if dirt:
            px=SX+SW*1.1; c.new_path(); c.move_to(px-2*U,sk); c.curve_to(px+6*U,sk-14*U,px+26*U,sk-16*U,px+44*U,sk); c.close_path()
            c.set_source_rgb(*PAPER); c.fill_preserve(); c.set_source_rgb(*INK); c.set_line_width(.8*U); c.stroke_preserve(); c.save(); c.clip(); stipple(c,px-4*U,sk-18*U,px+46*U,sk,.25/U,.5*U,rnd); c.restore()
        c.new_path(); pts=[]; y=sk
        while y<bottom: pts.append((SX+rnd.uniform(-1,1)*U*(2.5 if g3<y<g4 else .8),y)); y+=5*U
        right=[(SX+SW+rnd.uniform(-1,1)*U*(2.5 if g3<y<g4 else .8),y) for _,y in pts]
        c.move_to(*pts[0]); [c.line_to(*p) for p in pts]; c.line_to(SX,bottom); c.line_to(SX+SW,bottom); [c.line_to(*p) for p in right[::-1]]; c.close_path()
        c.set_source_rgb(*PAPER); c.fill_preserve(); c.set_source_rgb(*INK); c.set_line_width(1.1*U); c.stroke_preserve(); c.save(); c.clip()
        hatch(c,SX,sk,SX+SW*.32,bottom,math.pi/2,1.6*U,.45*U,rnd,.3); hatch(c,SX,sk,SX+SW*.16,bottom,math.pi/2,1.0*U,.45*U,rnd,.3)
        c.restore()
        # floor rubble
        c.set_source_rgb(*INK); c.set_line_width(1.1*U); c.new_path(); c.move_to(SX,bottom); c.line_to(SX+SW,bottom); c.stroke(); pebbles(c,SX+2*U,SX+SW-2*U,bottom-3*U,bottom-.5*U,6,1.4*U,rnd)
        if ladder_on: ladder(c,SX+SW*.62,sk-6*U,g3+6*U,SW*.24,rnd)
        ph=min(SW*1.7,(bottom-g4)*.82); pinpos=(SX+SW*.36,bottom-1*U,ph)
        pin(c,*pinpos,rnd); shovel(c,SX+SW*.8,bottom-ph*.23,ph*1.02,math.radians(14),rnd)
    s.flush(); a_=np.frombuffer(s.get_data(),np.uint8).reshape(H*S,W*S,4).astype('f4')/255
    return a_, (pinpos if SX is not None else None), S
def render(W,H,ys,SX,SW,bottom,seed=4,label=None,**kw):
    ink,pp,S=section(W,H,ys,SX,SW,bottom,seed=seed,**kw)
    p=cv2.resize(paper(W,H,seed),(W*S,H*S)); sk,g1,g2,g3,g4=[int(v*S) for v in ys]
    tint(p,sk,g1,TINT['soil'],.42,seed=1); tint(p,g1,g2,TINT['clay'],.45,seed=2); tint(p,g2,g3,TINT['gravel'],.38,seed=3); tint(p,g3,g4,TINT['rock'],.5,seed=4); tint(p,g4,H*S,TINT['deep'],.35,seed=5)
    if SX is not None:   # the shaft and the pile stay paper (tints stop at the walls, slightly overlapping like a hand colorist)
        x0=int((SX+1)*S); x1=int((SX+SW-1)*S); y1=int(bottom*S); p[sk:y1,x0:x1]=cv2.resize(paper(W,H,seed+9),(W*S,H*S))[sk:y1,x0:x1]
    al=ink[...,3:]; out=p*(1-al)+ink[...,:3]*255                     # premultiplied ink (and paper fills) over the tinted paper
    if pp: stripes(out,pp[0],pp[1],pp[2],S)
    if label:   # ROCK BOTTOM engraved in the bedrock on a cleared ribbon
        s2=cairo.ImageSurface(cairo.FORMAT_ARGB32,W*S,H*S); c=cairo.Context(s2); c.scale(S,S); lx,ly,ls,lw_=label
        c.select_font_face('Cardo',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD); c.set_font_size(ls); lw_=c.text_extents('ROCK BOTTOM')[4]+ls*.12*10+ls*1.2
        c.set_source_rgb(*PAPER); c.rectangle(lx-lw_/2,ly-ls*.95,lw_,ls*1.3); c.fill(); c.set_source_rgb(*INK); c.set_line_width(ls*.06); c.rectangle(lx-lw_/2,ly-ls*.95,lw_,ls*1.3); c.stroke()
        text(c,'ROCK BOTTOM',lx,ly,ls,track=ls*.12); s2.flush(); b=np.frombuffer(s2.get_data(),np.uint8).reshape(H*S,W*S,4).astype('f4')/255
        m=b[...,3:]; out=out*(1-m)+b[...,:3]*255
    out=cv2.resize(out,(W,H),interpolation=cv2.INTER_AREA)
    return np.clip(out,0,255).astype(np.uint8)
if __name__=='__main__':
    if sys.argv[1]=='emblem':
        W=H=512; ys=[104,150,196,244,326]; SX,SW=262,76
        img=render(W,H,ys,SX,SW,486,label=((20+SX)/2-2,292,19,150))
        # plate: double rule, FIG. caption
        s=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(s)
        c.set_source_rgb(*PAPER); c.rectangle(0,0,W,H); c.rectangle(18,18,W-36,H-36); c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD); c.fill()
        c.set_source_rgb(*INK); c.set_line_width(3); c.rectangle(18,18,W-36,H-36); c.stroke(); c.set_line_width(1); c.rectangle(11,11,W-22,H-22); c.stroke()
        text(c,'FIG. 9.',40,52,17,center=False,track=1.5); s.flush(); b=np.frombuffer(s.get_data(),np.uint8).reshape(H,W,4).astype('f4')/255
        m=b[...,3:]; img=(img*(1-m)+b[...,:3]*255).astype(np.uint8)
        pp=paper(W,H,8); edge=np.zeros((H,W),np.uint8); edge[:]=255
        cv2.imwrite(sys.argv[2],np.dstack([img,edge]))
    else:
        W,H=1440,264; ys=[18,44,72,100,142]
        bg=render(W,H,ys,None,None,None,seed=6)
        # lighter under the title: fade the ink a little across the left two thirds
        cv2.imwrite(sys.argv[2],bg,[cv2.IMWRITE_JPEG_QUALITY,90])
        RW=430; full=render(RW,H,ys,RW-150,60,256,seed=6,label=(RW-262,126,15,122),dirt=False)
        a=np.full((H,RW),255,np.float32); F=110; a[:,:F]*=np.linspace(0,1,F)[None,:]**1.5
        out=np.dstack([full,a.astype(np.uint8)]); cv2.imwrite(sys.argv[3],cv2.resize(out,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
