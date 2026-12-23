# Clock face texture for the melting clock (#45): aged cream enamel, gold rim, black Roman numerals, hands at 7:47 (late).
import cairocffi as cairo, numpy as np, cv2, math, sys
S=1024; s=cairo.ImageSurface(cairo.FORMAT_ARGB32,S,S); c=cairo.Context(s); C=S/2
c.set_source_rgb(.36,.27,.12); c.paint()
g=cairo.RadialGradient(C*.8,C*.7,10,C,C,C); g.add_color_stop_rgb(0,1,.93,.55); g.add_color_stop_rgb(.7,.78,.6,.25); g.add_color_stop_rgb(1,.5,.36,.12)
c.arc(C,C,C*.995,0,7); c.set_source(g); c.fill()
g=cairo.RadialGradient(C*.85,C*.8,10,C,C,C*.88); g.add_color_stop_rgb(0,.98,.95,.86); g.add_color_stop_rgb(1,.86,.8,.66)
c.arc(C,C,C*.88,0,7); c.set_source(g); c.fill()
c.set_source_rgb(.08,.06,.05)
for i in range(60):
    a=i/60*2*math.pi; r0=C*(.8 if i%5 else .76); c.set_line_width(3 if i%5 else 7)
    c.move_to(C+math.sin(a)*r0,C-math.cos(a)*r0); c.line_to(C+math.sin(a)*C*.84,C-math.cos(a)*C*.84); c.stroke()
c.select_font_face('DejaVu Serif',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD); c.set_font_size(78)
for i,t in enumerate(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']):
    a=i/12*2*math.pi; x,y=C+math.sin(a)*C*.63,C-math.cos(a)*C*.63; e=c.text_extents(t)
    c.save(); c.translate(x,y); c.rotate(a); c.move_to(-e[2]/2-e[0],-e[3]/2-e[1]); c.show_text(t); c.restore()
def hand(a,l,w):
    c.save(); c.translate(C,C); c.rotate(a); c.move_to(-w,C*.08); c.line_to(0,-l); c.line_to(w,C*.08); c.close_path(); c.fill(); c.restore()
hand((7+47/60)/12*2*math.pi,C*.45,13); hand(47/60*2*math.pi,C*.7,9); c.arc(C,C,20,0,7); c.fill()
c.set_source_rgb(.62,.05,.04); c.set_line_width(3); c.save(); c.translate(C,C); c.rotate(15/60*2*math.pi); c.move_to(0,C*.15); c.line_to(0,-C*.78); c.stroke(); c.restore()
a=np.frombuffer(s.get_data(),np.uint8).reshape(S,S,4)[:,:,:3].astype('f4')
r=np.random.default_rng(1); a+=cv2.GaussianBlur(r.normal(0,1,(S,S)).astype('f4'),(0,0),6)[...,None]*14+r.normal(0,4,(S,S,1))
cv2.imwrite(sys.argv[1],np.clip(a,0,255).astype(np.uint8))
