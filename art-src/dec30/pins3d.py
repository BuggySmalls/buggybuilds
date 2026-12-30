# pin sprites (alpha) for the 2D banners: up, tilt, down
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from scene import *; import pinkit, math, bpy
from scipy.interpolate import PchipInterpolator as PI
import numpy as np
_h=[a for a,_ in pinkit.P[::-1]]; _f=PI(_h,[b for _,b in pinkit.P[::-1]]); pinkit.P=[(float(t),float(_f(t))) for t in np.concatenate([15-.5*np.linspace(0,1,14)**2,np.linspace(14.4,0,60)])]
OUT=sys.argv[1]
for name,rx,ry,loc in(('up',0,0,(0,0,-.75)),('tilt',0,24,(-.3,0,-.7)),('down',0,96,(-.72,0,-.02))):
    sc=setup(700,64); world((.10,.10,.12),1); pm=pinkit.pin_material(); p=pinkit.make_pin(pm); p.location=loc; p.rotation_euler=(math.radians(rx),math.radians(ry),0)
    lights((0,0,0),key=260,rim=160,fill=30); camera((0,-6,.35),(0,0,0),110); render(f'{OUT}/pin_{name}.png'); print(name)
