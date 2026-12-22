# Front + side print for the 3D cereal box (redo, Dec 22 2026: Nick graded the comic version C+/B-).
# Vintage, serious packaging, no cartoon: deep red stock, cream slab wordmark, a photo-style bowl the punch goes right through.
# Usage: python box_print.py FRONT.png SIDE.png
import cairocffi as cairo, math, sys
def rgb(h): return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
W,H=1024,1536; s=cairo.ImageSurface(cairo.FORMAT_RGB24,W,H); c=cairo.Context(s)
RED=rgb('B3141C'); CREAM=rgb('F4E8CF'); GOLD=rgb('E9B23C'); INK=rgb('2A0A0C')
c.set_source_rgb(*RED); c.paint()
g=cairo.RadialGradient(W/2,H*.45,100,W/2,H*.45,900); g.add_color_stop_rgba(0,1,.35,.25,.25); g.add_color_stop_rgba(1,0,0,0,.25); c.set_source(g); c.paint()
# top band + wordmark
c.rectangle(0,70,W,300); c.set_source_rgb(*CREAM); c.fill()
c.set_source_rgb(*GOLD); c.rectangle(0,62,W,8); c.fill(); c.rectangle(0,370,W,8); c.fill()
c.select_font_face('Alfa Slab One');
def ctext(t,y,fs,col,font='Alfa Slab One'):
    c.select_font_face(font); c.set_font_size(fs); e=c.text_extents(t); c.move_to(W/2-e[2]/2-e[0],y); c.set_source_rgb(*col); c.show_text(t)
ctext("O's",330,250,RED); ctext('TOASTED OAT RINGS',440,46,CREAM)
# the middle: a quiet sunburst of the stock color, where the punch lands
cx,cy=W/2,H*.5
for k in range(36):
    a=2*math.pi*k/36; c.move_to(cx,cy); c.arc(cx,cy,900,a,a+math.pi/36); c.close_path(); c.set_source_rgba(1,.3,.2,.08); c.fill()
# bottom band
c.rectangle(0,H-250,W,180); c.set_source_rgb(*CREAM); c.fill()
c.set_source_rgb(*GOLD); c.rectangle(0,H-258,W,8); c.fill(); c.rectangle(0,H-70,W,8); c.fill()
ctext('FAMILY SIZE',H-150,96,RED); ctext('PART OF A BALANCED BREAKFAST',H-96,34,INK,'Anton')
s.write_to_png(sys.argv[1])
# side: red with a nutrition facts panel
W2,H2=410,1536; s=cairo.ImageSurface(cairo.FORMAT_RGB24,W2,H2); c=cairo.Context(s); c.set_source_rgb(*RED); c.paint()
c.rectangle(50,420,310,700); c.set_source_rgb(1,1,1); c.fill()
c.set_source_rgb(0,0,0); c.select_font_face('Archivo Black'); c.set_font_size(40); c.move_to(66,476); c.show_text('Nutrition')
c.move_to(66,520); c.show_text('Facts'); c.rectangle(66,540,278,12); c.fill()
for i in range(13):
    y=580+i*40; c.rectangle(66,y,278,2); c.fill(); c.set_font_size(18); c.move_to(70,y+28); c.show_text(['Calories','Total Fat','Sodium','Sugars','Protein','Rage','Iron','Regret','Fiber','Spite','Vitamin D','Zinc','Grudges'][i])
s.write_to_png(sys.argv[2])
