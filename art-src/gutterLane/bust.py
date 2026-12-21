# Emblem "Fallen Philosopher": a marble pin bust with a gold laurel, face down in the gutter. Usage: python bust.py OUT.png SIZE SAMPLES
import bpy, math, sys
from mathutils import Vector, Matrix
out, size, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def mat(name, col, rough=.5, metal=0, coat=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; return m
def marble():
    m = mat('marble', (.9,.88,.84), .32, 0, .25); t = m.node_tree; b = t.nodes['Principled BSDF']
    c = t.nodes.new('ShaderNodeTexCoord'); n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .28; n.inputs['Detail'].default_value = 9; n.inputs['Distortion'].default_value = 1.6
    r = t.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    e[0].position = .475; e[0].color = (.88,.86,.82,1); e[1].position = .525; e[1].color = (.9,.88,.84,1); k = e.new(.5); k.color = (.5,.51,.55,1)
    t.links.new(c.outputs['Object'], n.inputs['Vector']); t.links.new(n.outputs['Fac'], r.inputs['Fac']); t.links.new(r.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Subsurface Weight'].default_value = .12; b.inputs['Subsurface Radius'].default_value = (.4,.35,.3); return m
def wood():
    m = mat('wood', (.75,.45,.2), .22, 0, .6); t = m.node_tree; b = t.nodes['Principled BSDF']
    c = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.25,5,5)
    n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2; n.inputs['Detail'].default_value = 8
    r = t.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position=.3; e[0].color = (.10,.025,.008,1); e[1].position=.7; e[1].color = (.36,.12,.035,1)
    t.links.new(c.outputs['Generated'], mp.inputs['Vector']); t.links.new(mp.outputs['Vector'], n.inputs['Vector']); t.links.new(n.outputs['Fac'], r.inputs['Fac']); t.links.new(r.outputs['Color'], b.inputs['Base Color']); return m
M, W = marble(), wood(); GOLD = mat('gold', (1,.62,.12), .2, 1); RED = mat('red', (.62,.03,.04), .35, 0, .3); GUT = mat('gutter', (.03,.045,.12), .3, .2, .5)
def grid(name, rows, m, closed=True):
    n = len(rows[0]); v = [p for r in rows for p in r]; f = []
    for i in range(len(rows)-1):
        for j in range(n if closed else n-1): f.append((i*n+j, i*n+(j+1)%n, (i+1)*n+(j+1)%n, (i+1)*n+j))
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.materials.append(m); me.polygons.foreach_set('use_smooth', [True]*len(f)); me.update()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def interp(P, z):
    for i in range(len(P)-1):
        if P[i][0] <= z <= P[i+1][0]:
            p0,p1,p2,p3 = P[max(i-1,0)][1],P[i][1],P[i+1][1],P[min(i+2,len(P)-1)][1]; t=(z-P[i][0])/(P[i+1][0]-P[i][0])
            return .5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3)
    return P[-1][1]
N = 160; ang = [2*math.pi*j/N for j in range(N)]
parts = []
# pin neck + head, bust height units
HP = [(2.6,1.75),(3.3,1.35),(4.0,1.0),(4.6,.9),(5.2,.98),(5.9,1.2),(6.6,1.36),(7.2,1.3),(7.7,1.02),(8.0,.62),(8.12,.0)]
zs = [2.6+(8.12-2.6)*i/110 for i in range(111)]
rows = [[(interp(HP,z)*math.cos(a), interp(HP,z)*math.sin(a), z) for a in ang] for z in zs]; head = grid('head', rows, M); parts.append(head)
for z0 in (4.32, 4.86):
    rows = [[((interp(HP,z)+.018)*math.cos(a),(interp(HP,z)+.018)*math.sin(a),z) for a in ang] for z in [z0+.26*i/6 for i in range(7)]]; parts.append(grid('stripe', rows, RED))
# draped chest: wide oval shoulders narrowing to the plinth, with toga folds sweeping over one shoulder
CP = [(-.5,.9),(0,1.2),(.7,1.85),(1.5,2.5),(2.2,2.85),(2.65,2.72),(3.0,2.15),(3.25,1.5),(3.45,1.05)]
rows=[]
for i in range(261):
    z=-.5+3.95*i/260; r=interp(CP,z); row=[]
    for a in ang:
        q = (z-1.5)*.78 - r*math.cos(a)*.62; k = max(0,1-abs(q/1.0)**6)
        fold = k*(.10+.20*abs(math.sin(q*math.pi/.5))**.7) * min(1,max(0,(z+.35)/.5)) * min(1,max(0,(3.42-z)/.3))
        rr=r+fold; row.append((rr*math.cos(a)*1.12, rr*math.sin(a)*.72, z))
    rows.append(row)
parts.append(grid('toga', rows, M))
# plinth
PP=[(-1.75,1.5),(-1.72,1.55),(-1.45,1.55),(-1.42,1.3),(-1.2,1.0),(-.9,.82),(-.6,.9),(-.45,1.05),(-.3,1.0)]
rows=[[(0,0,-1.75)]*N]+[[(r*math.cos(a),r*math.sin(a),z) for a in ang] for z,r in PP]; parts.append(grid('plinth', rows, M))
# laurel
def leaf(L=.8,w=.27):
    rows=[]
    for i in range(13):
        t=i/12; hw=w*math.sin(math.pi*t**.8)
        rows.append([(L*t, hw*(k/4-1), .05*(1-abs(k/4-1))+.10*math.sin(math.pi*t)) for k in range(9)])
    return rows
for k in range(26):
    side = 1 if k<13 else -1; u=(k%13)/12
    a = math.pi/2 + side*(.28+u*(math.pi-.42)); z=6.55+.12*(1-u); R=interp(HP,z)+.03
    for d in (-1,1):
        o=grid('leaf', leaf(), GOLD, False); o.modifiers.new('s','SOLIDIFY').thickness=.035
        n=Vector((math.cos(a),math.sin(a),0)); t=Vector((math.sin(a),-math.cos(a),0))*side; up=Vector((0,0,1))
        x=(t*.8+up*d*.6*1+n*.3).normalized(); y=n.cross(x).normalized(); zz=x.cross(y)
        o.matrix_world=Matrix.Translation(n*R+Vector((0,0,z)))@Matrix((x,y,zz)).transposed().to_4x4(); parts.append(o)
emp=bpy.data.objects.new('bust',None); sc.collection.objects.link(emp)
for o in parts:
    mw=o.matrix_world.copy(); o.parent=emp; o.matrix_world=mw
# lie it down in the gutter, head to the right and slightly up
emp.matrix_world = Matrix.Translation((-3.0,0,-.02)) @ Matrix.Rotation(math.radians(-7),4,'Y') @ Matrix.Rotation(math.radians(90),4,'Y') @ Matrix.Rotation(math.radians(-72),4,'Z')
# gutter half-pipe + lane boards
R=2.75; L0,L1=-4.8,5.6
sec=[(-(R+.22),.35),(-(R+.22),-2.62),(R+.22,-2.62),(R+.22,.35),(R,.35)]+[(R*math.cos(t),.2+-2.55*math.sin(t)) for t in [math.pi*i/60 for i in range(61)]]+[(-R,.35)]
g=grid('gutter',[[(x,y,z) for y,z in sec] for x in (L0,L1)],GUT)
for p in g.data.polygons: p.use_smooth = 5<=p.index%len(sec)<=66
capm=bpy.data.meshes.new('cap'); n=len(sec); capm.from_pydata([(x,y,z) for x in (L0,L1) for y,z in sec],[],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]); capm.materials.append(GUT); sc.collection.objects.link(bpy.data.objects.new('cap',capm))
for s,cnt in ((1,1),(-1,1)):
    for i in range(cnt):
        bpy.ops.mesh.primitive_cube_add(size=1,location=((L0+L1)/2,s*(R+.24+.55+i*1.12),-.3)); o=bpy.context.object; o.scale=(L1-L0,1.09,1.5); b=o.modifiers.new('b','BEVEL'); b.width=.05; b.segments=3; o.data.materials.append(W)
# light
def area(loc,e,s,c=(1,1,1)):
    l=bpy.data.lights.new('a','AREA'); l.energy=e; l.size=s; l.color=c; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector((.5,0,0))-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
area((-5,-9,11),2300,4,(1,.95,.86)); area((9,-5,6),900,3,(.6,.75,1)); area((2,10,9),1700,4,(1,.8,.6))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.55,.7,1); w.node_tree.nodes['Background'].inputs[1].default_value=.45
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
co.location=(6.5,-15,17); co.rotation_euler=(Vector((.45,0,-.9))-co.location).to_track_quat('-Z','Y').to_euler(); cam.type='ORTHO'; cam.ortho_scale=12.4
sc.render.engine='CYCLES'; sc.cycles.samples=spp; sc.cycles.use_denoising=True; sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=size
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - High Contrast'; sc.view_settings.exposure=.35
sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=out; bpy.ops.render.render(write_still=True)
