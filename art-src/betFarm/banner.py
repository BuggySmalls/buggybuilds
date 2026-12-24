# Banner "Bet the Farm, Lost the Cow" (#43): screenprint dusk over the farm. Flat sky bands (indigo to orange), a low sun
# on the horizon, a dirt road running straight into it, and the cow, a black silhouette from behind in her robe,
# walking off up the road with her suitcase, cut out against the sun.
# Usage: python banner.py BG.jpg RIGHT.png FULL_PREVIEW.png   (bg stretches; RIGHT is pinned right at 100% height)
import sys, math, random, cairocffi as cairo, numpy as np, cv2
sys.path.insert(0, __file__.rsplit('/',2)[0]); from banner_kit import W,H,rgb,new,arr,tex,save
HZ=176
BANDS=['1B1838','2A1D45','46224D','6E2A4E','A23A45','D2583A','EE8A3E','F7B657']  # top to the horizon
FIELD=rgb('1F1220'); INK=rgb('140A14'); ROAD=rgb('B8693A'); ROADL=rgb('D99050'); SUN=rgb('FFD27A')
def sky(c,x0,x1):
    ys=[0,40,74,102,124,142,156,167,HZ]
    for k,b in enumerate(BANDS): c.set_source_rgb(*rgb(b)); c.rectangle(x0,ys[k],x1-x0,ys[k+1]-ys[k]+1); c.fill()
    c.set_source_rgb(*FIELD); c.rectangle(x0,HZ,x1-x0,H-HZ); c.fill()
    c.set_source_rgb(*rgb('3A1F2C')); c.set_line_width(1.6)
    for y in(HZ+5,HZ+12,HZ+22,HZ+36,HZ+56,HZ+82): c.new_path(); c.move_to(x0,y); c.line_to(x1,y); c.stroke()
def cow(c,x,y,s):
    """the cow from behind, upright in her robe, mid-stride, suitcase in her right hand (our left). x,y = feet, s = scale (1 = 100px)"""
    c.save(); c.translate(x,y); c.scale(s,s); c.set_source_rgb(*INK)
    # legs, stride
    c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_width(7)
    c.new_path(); c.move_to(-7,-30); c.line_to(-10,-2); c.stroke(); c.new_path(); c.move_to(7,-30); c.line_to(9,-5); c.stroke()
    c.rectangle(-15,-5,10,5); c.fill(); c.rectangle(4,-8,10,5); c.fill()   # hooves
    # robe: flared hem, belted, shoulders
    c.new_path(); c.move_to(-24,-24); c.curve_to(-22,-46,-20,-62,-17,-70); c.curve_to(-12,-78,12,-78,17,-70)
    c.curve_to(20,-62,22,-46,24,-24); c.curve_to(10,-20,-10,-20,-24,-24); c.close_path(); c.fill()
    # belt tails hanging at the back
    c.set_line_width(3.2); c.new_path(); c.move_to(2,-48); c.line_to(5,-34); c.stroke(); c.new_path(); c.move_to(-1,-48); c.line_to(-5,-36); c.stroke()
    # arms: left (ours) down holding the case, right swinging
    c.set_line_width(8); c.new_path(); c.move_to(-16,-68); c.curve_to(-26,-60,-32,-52,-34,-44); c.stroke()
    c.new_path(); c.move_to(16,-68); c.curve_to(22,-58,24,-50,22,-42); c.stroke()
    # suitcase
    c.rectangle(-50,-38,30,21); c.fill(); c.set_line_width(2.8); c.new_path(); c.move_to(-39,-38); c.curve_to(-39,-46,-31,-46,-31,-38); c.stroke()
    # tail out from under the robe with its tuft
    c.set_line_width(2.4); c.new_path(); c.move_to(4,-26); c.curve_to(10,-18,8,-10,13,-4); c.stroke()
    c.new_path(); c.move_to(13,-8); c.line_to(18,-1); c.line_to(13,1); c.line_to(9,-2); c.close_path(); c.fill()
    # head from behind: big round poll, ears straight out, horns up, the tuft of hair
    c.new_path(); c.arc(0,-90,15,0,2*math.pi); c.fill()
    for sd in(-1,1):
        c.new_path(); c.move_to(sd*10,-94); c.curve_to(sd*20,-104,sd*30,-100,sd*32,-96); c.curve_to(sd*28,-90,sd*18,-88,sd*11,-88); c.close_path(); c.fill()  # ear
        c.new_path(); c.move_to(sd*6,-102); c.curve_to(sd*10,-110,sd*12,-114,sd*14,-118); c.curve_to(sd*13,-112,sd*13,-106,sd*11,-100); c.close_path(); c.fill()  # horn
    c.restore()
def gate(c,x,y,s,col):
    """farm gate post at the right edge, the five-bar gate swung open toward us"""
    c.save(); c.translate(x,y); c.scale(s,s); c.set_source_rgb(*col)
    c.rectangle(-8,-120,16,140); c.fill(); c.new_path(); c.move_to(-9,-120); c.line_to(0,-128); c.line_to(9,-120); c.close_path(); c.fill()
    # gate swung open: drawn foreshortened, bars sloping down toward us (to the left)
    c.set_line_width(5)
    for k in range(5):
        c.new_path(); c.move_to(-6,-104+k*20); c.line_to(-92,-92+k*30); c.stroke()
    c.new_path(); c.move_to(-90,-96); c.line_to(-90,32); c.stroke(); c.set_line_width(4)
    c.new_path(); c.move_to(-8,-104); c.line_to(-90,28); c.stroke()   # the brace
    c.restore()
VX_OFF=310
def scene(c,x0,LW):
    VX=x0+VX_OFF
    # the sun, half down, with screenprint banding
    c.save(); c.rectangle(x0,0,LW,HZ); c.clip()
    for r,col in((104,'F7B657'),(88,'FBC66A'),(72,'FFD27A'),(56,'FFE3A0')): c.new_path(); c.arc(VX,HZ+14,r,0,2*math.pi); c.set_source_rgb(*rgb(col)); c.fill()
    c.restore()
    # far tree line + a windmill on the horizon left of the sun
    c.set_source_rgb(*rgb('2A1424'))
    c.new_path(); c.move_to(x0,HZ+1); xs=np.arange(x0,x0+LW+1,6); rnd=random.Random(4)
    for xx in xs:
        h=0 if abs(xx-VX)<120 else rnd.uniform(2,6)+(4 if (xx//40)%3==0 else 0)
        c.line_to(xx,HZ-h)
    c.line_to(x0+LW,HZ+1); c.close_path(); c.fill()
    # road: from the bottom straight into the sun
    c.new_path(); c.move_to(VX-3,HZ); c.line_to(VX+3,HZ); c.line_to(VX+120,H+4); c.line_to(VX-120,H+4); c.close_path(); c.set_source_rgb(*ROAD); c.fill()
    c.new_path(); c.move_to(VX-1,HZ); c.line_to(VX+1,HZ); c.line_to(VX+30,H+4); c.line_to(VX-30,H+4); c.close_path(); c.set_source_rgb(*ROADL); c.fill()  # lit crown
    c.set_source_rgb(*rgb('7A3E26')); c.set_line_width(1.6)
    for sd in(-1,1): c.new_path(); c.move_to(VX+sd*1.5,HZ); c.line_to(VX+sd*62,H+4); c.stroke()   # wheel ruts
    # furrows converging on the sun (linocut)
    c.set_source_rgb(*rgb('3A1F2C')); c.set_line_width(1.6)
    for k in list(range(-14,-2))+list(range(3,15)):
        c.new_path(); c.move_to(VX+k*6,HZ); c.line_to(VX+k*70,H+40); c.stroke()
    # fence posts receding along the right of the road
    c.set_source_rgb(*INK)
    for t in(.08,.16,.27,.42,.62,.9):
        px=VX+12+t*230; py=HZ+t*(H-HZ); h=4+t*58; w=1+t*6
        c.rectangle(px-w/2,py-h,w,h); c.fill()
    c.set_line_width(1.3); c.new_path(); c.move_to(VX+14,HZ-2); c.line_to(VX+12+.9*230,HZ+.9*(H-HZ)-.9*58*.75); c.stroke()
    c.new_path(); c.move_to(VX+14,HZ-1); c.line_to(VX+12+.9*230,HZ+.9*(H-HZ)-.9*58*.4); c.stroke()
    # her long shadow running back down the road toward us
    c.save(); c.set_source_rgba(*INK,.55); c.new_path(); c.move_to(VX-8,HZ+20); c.line_to(VX+8,HZ+20); c.line_to(VX+16,H+4); c.line_to(VX-16,H+4); c.close_path(); c.fill(); c.restore()
    cow(c,VX,HZ+20,.98)
s,c=new(); sky(c,0,W); bg=tex(arr(s),5,3,seed=2,blot=4); save(bg,sys.argv[1])
LW=600; x0=W-LW
s,c=new(); sky(c,x0,W); scene(c,x0,LW)
lay=tex(arr(s),5,3,seed=2,blot=4)[:,x0:]
al=np.ones((H,LW),'f4'); al[:,:90]*=np.linspace(0,1,90)
cv2.imwrite(sys.argv[2],cv2.resize(np.dstack([lay,(al*255).astype(np.uint8)]),None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
full=bg.copy(); full[:,x0:]=(bg[:,x0:]*(1-al[...,None])+lay*al[...,None]).astype(np.uint8); cv2.imwrite(sys.argv[3],full)
