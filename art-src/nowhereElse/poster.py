# "Nowhere Else to Be" (#46): Swiss International Style. A month grid in Helvetica-weight sans, every square empty except the
# Wednesdays, each with a small red circle; a single bowling-pin silhouette stands in the last Wednesday. Off-white stock,
# black grid, one red. Emblem = the poster cut square; banner = the same calendar running the length of the banner.
# Usage: python poster.py EMBLEM.png BANNER_BG.jpg BANNER_RIGHT.png
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..'))
from banner_kit import *
EM,BG,RIGHT=sys.argv[1:4]
RED=rgb('E1251B'); INK=rgb('111111'); STOCK=rgb('F1EEE6')
P=[(15,0),(14.7,.62),(14.2,.98),(13.5,1.22),(12.6,1.2),(11.75,1.02),(10.9,.93),(10,.98),(9.4,1.1),(8.6,1.42),(7.25,1.98),(5.9,2.32),(4.5,2.42),(3.4,2.3),(2.25,2.0),(.75,1.48),(0,1.2)]
def pin(c,x,y,u):
    pts=[(x+r*u,y-h*u) for h,r in P]+[(x-r*u,y-h*u) for h,r in P[::-1]]
    c.move_to(*pts[0]); [c.line_to(*q) for q in pts[1:]]; c.close_path()
def font(c,sz,bold=True): c.select_font_face('DejaVu Sans',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL); c.set_font_size(sz)
def grid(c,x0,y0,cw,ch,cols,rows,wed_col,start,days,pin_at,lw=3):
    c.set_source_rgb(*INK); c.set_line_width(lw)
    for i in range(cols+1): c.move_to(x0+i*cw,y0); c.line_to(x0+i*cw,y0+rows*ch); c.stroke()
    for j in range(rows+1): c.move_to(x0,y0+j*ch); c.line_to(x0+cols*cw,y0+j*ch); c.stroke()
    d=1-start
    for j in range(rows):
        for i in range(cols):
            if 1<=d<=days:
                font(c,ch*.2,False); c.set_source_rgb(*INK); c.move_to(x0+i*cw+ch*.08,y0+j*ch+ch*.27); c.show_text(str(d))
                if i==wed_col:
                    cx,cy=x0+i*cw+cw/2,y0+j*ch+ch*.6
                    c.new_path()
                    if d==pin_at: c.set_source_rgb(*RED); pin(c,cx,cy+ch*.36,ch*.05); c.fill()
                    else: c.set_source_rgb(*RED); c.arc(cx,cy,ch*.25,0,7); c.fill()
            d+=1
# --- emblem: 1024 square poster
S=1024; sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,S,S); c=cairo.Context(sf)
c.set_source_rgb(*STOCK); c.paint()
font(c,170); c.set_source_rgb(*INK); c.move_to(60,210); c.show_text('DEC'); c.set_source_rgb(*RED); c.move_to(60+c.text_extents('DEC ')[4],210); c.show_text('26')
font(c,30,False); c.set_source_rgb(*INK)
for i,dn in enumerate('SMTWTFS'): c.move_to(60+i*130+52,300); c.show_text(dn)
grid(c,60,320,130,128,7,5,3,2,31,30,7)
c.set_source_rgb(*INK); c.rectangle(0,S-24,S,24); c.fill()
a=np.frombuffer(sf.get_data(),np.uint8).reshape(S,S,4)[:,:,:3].astype('f4')
r=np.random.default_rng(1); a+=cv2.GaussianBlur(r.normal(0,1,(S,S)).astype('f4'),(0,0),1)[...,None]*5
m=np.zeros((S,S),np.uint8); cv2.rectangle(m,(10,10),(S-11,S-11),255,-1)
cv2.imwrite(EM,np.dstack([np.clip(a,0,255).astype(np.uint8),m]))
# --- banner: plain stock with a heavy black rule top and bottom (stretches); the right layer is one week of the calendar,
#     S M T W T F S, every square empty but Wednesday, where the red pin stands
s,c=new(); c.set_source_rgb(*STOCK); c.paint(); c.set_source_rgb(*INK); c.rectangle(0,0,W,14); c.fill(); c.rectangle(0,H-14,W,14); c.fill()
bg=arr(s).astype('f4'); r=np.random.default_rng(3); bg+=cv2.GaussianBlur(r.normal(0,1,(H,W)).astype('f4'),(0,0),1)[...,None]*4
bg=np.clip(bg,0,255).astype(np.uint8); save(bg,BG)
cw=74; x0=W-cw*7-24; y0=62; ch=H-14-y0-22
c.set_source_rgb(*INK); font(c,22)
for i,dn in enumerate('SMTWTFS'): e=c.text_extents(dn); c.move_to(x0+i*cw+cw/2-e[2]/2-e[0],50); c.show_text(dn)
c.set_line_width(4); c.rectangle(x0,y0,cw*7,ch); c.stroke()
for i in range(1,7): c.move_to(x0+i*cw,y0); c.line_to(x0+i*cw,y0+ch); c.stroke()
font(c,20,False)
for i in range(7): c.move_to(x0+i*cw+8,y0+26); c.show_text(str(27+i) if 27+i<=31 else str(27+i-31))
c.new_path(); c.set_source_rgb(*RED); pin(c,x0+3*cw+cw/2,y0+ch-14,8.6); c.fill()
full=arr(s); full=np.clip(full.astype('f4')+(bg.astype('f4')-arr_plain(bg) if False else 0),0,255).astype(np.uint8) if False else full
xr=x0-40; q=full[:,xr:]; al=np.ones(q.shape[:2],'f4'); al[:,:30]*=np.linspace(0,1,30)
cv2.imwrite(RIGHT,cv2.resize(np.dstack([q,(al*255).astype(np.uint8)]),None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
f2=bg.copy(); f2[:,xr:]=q; cv2.imwrite('/tmp/claude-0/art/cal_full.png',f2)
