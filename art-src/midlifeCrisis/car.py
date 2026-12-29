# "Mid-Life Crisis" (#107): a cherry-red wedge convertible, top down, tan leather, a bowling pin behind the wheel.
# Studio car-magazine render, glossy clear-coat paint. Usage: python car.py OUT.png [size] [samples] [view]
# view: emblem (3/4 front, transparent) | side (orthographic side profile for the banner, transparent)
import bpy, bmesh, addon_utils, sys, math, os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from mathutils import Vector
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 640; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64; VIEW=sys.argv[4] if len(sys.argv)>4 else 'emblem'
addon_utils.enable('cycles'); bpy.ops.wm.read_factory_settings(use_empty=True)
import pinkit, scene as S
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True
sc.render.film_transparent=True; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
sc.render.resolution_x=SZ; sc.render.resolution_y=SZ if VIEW=='emblem' else int(SZ*.42)
def M(name,col,rough=.5,metal=0,coat=0,trans=0,em=0,ior=1.45):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.02; b.inputs['Transmission Weight'].default_value=trans; b.inputs['IOR'].default_value=ior
    if em: b.inputs['Emission Color'].default_value=(*col,1); b.inputs['Emission Strength'].default_value=em
    return m
PAINT=M('paint',(.42,.008,.012),.32,.15,1); BLACK=M('black',(.012,.012,.013),.55); TIRE=M('tire',(.02,.02,.02),.75)
CHROME=M('chrome',(.92,.92,.95),.06,1); RIM=M('rim',(.7,.7,.72),.22,1); LEATHER=M('leather',(.42,.22,.1),.48,0,.15)
GLASS=M('glass',(.9,.95,1),.0,0,0,1); LAMP=M('lamp',(.95,.95,.9),.05,0,0,.6); TAIL=M('tail',(.9,.03,.02),.2,0,0,0,3)
def link(o): bpy.context.collection.objects.link(o); return o
def smooth(o): [setattr(p,'use_smooth',True) for p in o.data.polygons]; return o
# ---- body: lofted superellipse sections, wedge profile
X0,X1=-2.3,2.3
def prof(x):
    if x>1.0: zt=.80-((x-1.0)/(X1-1.0))**1.6*.24
    elif x>.55: zt=.80
    elif x>-1.0: zt=.80
    else: zt=.80+(-1.0-x)/(-1.0-X0)*.05
    zb=.20+max(0,x-1.8)*.12
    t=abs(x)/2.32; hw=.86*(1-t**10)**.1
    if x>0: hw*=1-.08*(x/X1)**2
    return zb,zt,hw
bm=bmesh.new(); NR,NA=110,56; rings=[]
for i in range(NR+1):
    x=X0+(X1-X0)*i/NR; zb,zt,hw=prof(x); zc=(zb+zt)/2; hh=(zt-zb)/2; ring=[]
    for k in range(NA):
        a=2*math.pi*k/NA; c,s=math.cos(a),math.sin(a); n=3.2
        y=hw*math.copysign(abs(c)**(2/n),c); z=zc+hh*math.copysign(abs(s)**(2/(n if s<0 else 2.6)),s)
        ring.append(bm.verts.new((x,y,z)))
    rings.append(ring)
for a,b2 in zip(rings,rings[1:]):
    for k in range(NA): bm.faces.new((a[k],a[(k+1)%NA],b2[(k+1)%NA],b2[k]))
for r,rev in((rings[0],True),(rings[-1],False)):
    c=bm.verts.new((sum(v.co.x for v in r)/NA,0,sum(v.co.z for v in r)/NA))
    for k in range(NA): bm.faces.new((r[(k+1)%NA],r[k],c) if rev else (r[k],r[(k+1)%NA],c))
bm.normal_update(); me=bpy.data.meshes.new('body'); bm.to_mesh(me); body=link(bpy.data.objects.new('body',me)); body.data.materials.append(PAINT); smooth(body)
def cutter(name,loc,dim,mat,sub=3,cyl=False):
    if cyl: bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=dim[0],depth=dim[1],location=loc,rotation=(math.pi/2,0,0))
    else:
        bpy.ops.mesh.primitive_cube_add(location=loc); o=bpy.context.object; o.scale=dim; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        md=o.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=sub
    o=bpy.context.object; o.data.materials.append(mat); o.hide_render=True; o.hide_viewport=True
    md=body.modifiers.new(name,'BOOLEAN'); md.operation='DIFFERENCE'; md.object=o; md.solver='EXACT'; md.material_mode='TRANSFER'; return o
cutter('cock',(-.28,0,1.12),(.82,.73,.62),LEATHER)
for wx in(-1.45,1.45): cutter('arch',(wx,0,.345),(.395,2.2),BLACK,cyl=True)
# ---- cockpit floor, seats, wheel, windshield
def box(loc,dim,mat,bev=.04,sub=2,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(location=loc,rotation=rot); o=bpy.context.object; o.scale=dim; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    md=o.modifiers.new('b','BEVEL'); md.width=bev; md.segments=3; md=o.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=sub
    o.data.materials.append(mat); smooth(o); return o
box((-.3,0,.36),(.85,.74,.08),LEATHER,.02,1)
for sy in(.36,-.36):
    box((-.5,sy,.5),(.3,.27,.08),LEATHER,.05)                  # cushion
    box((-.82,sy,.78),(.07,.26,.32),LEATHER,.05,2,(0,-.25,0))  # back
    box((-.86,sy,1.12),(.05,.15,.08),LEATHER,.04)              # headrest
# the pin, driving (left-hand drive = +y)
pin=pinkit.make_pin(pinkit.pin_material(white=(.86,.84,.8,1)),U=.088); pin.location=(-.55,.36,.48); pin.rotation_euler=(0,-.12,0)
bpy.ops.mesh.primitive_torus_add(major_radius=.17,minor_radius=.018,location=(-.12,.36,.93),rotation=(0,math.radians(62),0)); sw=bpy.context.object; sw.data.materials.append(BLACK); smooth(sw)
box((-.04,.36,.86),(.08,.02,.02),CHROME,.005,1,(0,math.radians(-28),0))
# windshield: raked glass in a chrome frame
WX=.5; ang=math.radians(58)
bpy.ops.mesh.primitive_plane_add(size=1,location=(WX-.23*math.cos(ang),0,.8+.23*math.sin(ang)),rotation=(0,ang,0)); g=bpy.context.object; g.scale=(.46,1.48,1); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); g.data.materials.append(GLASS)
fr=g.copy(); fr.data=g.data.copy(); link(fr); md=fr.modifiers.new('w','WIREFRAME'); md.thickness=.035; fr.data.materials.clear(); fr.data.materials.append(CHROME)
# mirror, lamps, tail lights, grille slot
box((.15,.9,.84),(.06,.07,.04),PAINT,.02)
for sy in(.5,-.5): box((2.2,sy,.5),(.06,.2,.035),LAMP,.012,1,(0,.35,0))
box((2.28,0,.34),(.04,.55,.03),BLACK,.01,1)
for sy in(.55,-.55): box((-2.3,sy,.7),(.02,.24,.05),TAIL,.01,1)
box((-2.3,0,.7),(.02,.25,.05),BLACK,.01,1)
# chrome sill strip
box((0,.84,.29),(1.6,.012,.012),CHROME,.004,1); box((0,-.84,.29),(1.6,.012,.012),CHROME,.004,1)
# side strakes (the wedge-era fins): a black intake behind the door, painted fins across it
for sy in(.845,-.845):
    box((-.62,sy,.5),(.55,.02,.13),BLACK,.01,1)
    for k in range(5): box((-.62,sy*1.012,.395+k*.052),(.56,.016,.012),PAINT,.006,1)
# ---- wheels
def wheel(x,y):
    s=1 if y>0 else -1
    bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=.355,depth=.27,location=(x,y,.355),rotation=(math.pi/2,0,0)); t=bpy.context.object
    md=t.modifiers.new('b','BEVEL'); md.width=.07; md.segments=6; t.data.materials.append(TIRE); smooth(t)
    bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=.25,depth=.02,location=(x,y+s*.13,.355),rotation=(math.pi/2,0,0)); r=bpy.context.object; r.data.materials.append(BLACK)
    bpy.ops.mesh.primitive_torus_add(major_radius=.245,minor_radius=.018,location=(x,y+s*.135,.355),rotation=(math.pi/2,0,0)); r=bpy.context.object; r.data.materials.append(RIM); smooth(r)
    for k in range(5):
        a=2*math.pi*k/5; box((x+math.cos(a)*.12,y+s*.14,.355+math.sin(a)*.12),(.115,.012,.03),RIM,.008,1,(math.pi/2,0,0)); o=bpy.context.object
        o.rotation_euler=(0,-a,0); o.location=(x+math.cos(a)*.12,y+s*.14,.355+math.sin(a)*.12)
        o.rotation_mode='XYZ'; o.rotation_euler=(0,-a,0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.05,depth=.03,location=(x,y+s*.15,.355),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(RIM)
for wx in(-1.45,1.45):
    for wy in(.72,-.72): wheel(wx,wy)
CAR=[o for o in bpy.data.objects]
if VIEW.startswith('lot'):
    # the banner: a used-car lot at night. Wet asphalt, strings of pennants, a lamp overhead, the convertible at the right.
    # view lot = everything (1440x264), lotbg = no car (stretched background)
    sc.render.film_transparent=False; sc.render.resolution_x=1440; sc.render.resolution_y=264
    if VIEW=='lotbg':
        for o in CAR: o.hide_render=True
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']
    tc=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); cr=nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Generated'],sep.inputs[0])
    mp=nt.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value=-.005; mp.inputs[2].default_value=.07; nt.links.new(sep.outputs[2],mp.inputs[0]); nt.links.new(mp.outputs[0],cr.inputs[0])
    cr.color_ramp.elements[0].color=(.07,.04,.045,1); cr.color_ramp.elements[1].color=(.004,.007,.02,1); nt.links.new(cr.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=1
    # wet asphalt: dark, puddled roughness
    m=bpy.data.materials.new('asph'); m.use_nodes=True; an=m.node_tree; b=an.nodes['Principled BSDF']
    n1=an.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=1.6; n1.inputs['Detail'].default_value=4
    r1=an.nodes.new('ShaderNodeValToRGB'); r1.color_ramp.elements[0].position=.45; r1.color_ramp.elements[0].color=(.02,0,0,1); r1.color_ramp.elements[1].position=.58; r1.color_ramp.elements[1].color=(.55,0,0,1)
    an.links.new(n1.outputs['Fac'],r1.inputs[0]); an.links.new(r1.outputs[0],b.inputs['Roughness'])
    n2=an.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=220; bp=an.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.25
    an.links.new(n2.outputs['Fac'],bp.inputs['Height']); an.links.new(bp.outputs[0],b.inputs['Normal']); b.inputs['Base Color'].default_value=(.018,.018,.02,1)
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,0)); bpy.context.object.data.materials.append(m)
    # parking stripes, faded
    STR=M('stripe',(.55,.52,.4),.6)
    for k in range(-6,7):
        bpy.ops.mesh.primitive_plane_add(size=1,location=(k*3.1+1.55,-.3,.002)); o=bpy.context.object; o.scale=(.07,5.2,1); o.data.materials.append(STR)
    # pennant strings across the back of the lot
    import random; rnd=random.Random(7); COLS=[M('pr',(.7,.02,.02),.5),M('pw',(.8,.8,.78),.5),M('pb',(.02,.08,.5),.5),M('py',(.8,.6,.02),.5)]
    for j,(yy,zz,sag) in enumerate(((-7,2.75,.5),(-11,3.3,.6),(-16,3.8,.7))):
        x=-34.0; k=0
        while x<14:
            t=((x+10)%8)/8; z=zz-sag*4*t*(1-t)
            bpy.ops.mesh.primitive_plane_add(size=1,location=(x,yy,z-.14),rotation=(math.pi/2+rnd.uniform(-.25,.25),0,rnd.uniform(-.2,.2))); o=bpy.context.object
            o.data.vertices[0].co=(-.17,.14,0); o.data.vertices[1].co=(.17,.14,0); o.data.vertices[2].co=(0,-.2,0); o.data.vertices[3].co=(0,-.2,0)
            o.data.materials.append(COLS[(k+j)%4]); k+=1; x+=.42
        # the line itself
        pts=[]; x=-34.0
        cu=bpy.data.curves.new('ln','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.008; sp=cu.splines.new('POLY'); xs=[-34+i*.25 for i in range(193)]
        sp.points.add(len(xs)-1)
        for i,x in enumerate(xs): t=((x+10)%8)/8; sp.points[i].co=(x,yy,zz-sag*4*t*(1-t),1)
        lo=bpy.data.objects.new('ln',cu); link(lo); lo.data.materials.append(BLACK)
    # a cool metal-halide lot lamp over the car (off frame), warm fill, blue rim
    ld=bpy.data.lights.new('sp','SPOT'); ld.energy=2600; ld.spot_size=math.radians(70); ld.spot_blend=.6; ld.color=(.92,.95,1); o=bpy.data.objects.new('sp',ld); link(o); o.location=(.4,1.2,7); o.rotation_euler=(0,0,0)
    ld=bpy.data.lights.new('fill','AREA'); ld.energy=300; ld.size=4; ld.color=(1,.55,.3); o=bpy.data.objects.new('f',ld); link(o); o.location=(-6,6,2.5); o.rotation_euler=(Vector((0,0,.6))-Vector((-6,6,2.5))).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False
    ld=bpy.data.lights.new('rim','AREA'); ld.energy=500; ld.size=3; ld.color=(.5,.6,1); o=bpy.data.objects.new('r',ld); link(o); o.location=(-2,-5,3); o.rotation_euler=(Vector((0,0,.6))-Vector((-2,-5,3))).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False
    a=math.radians(64); cam=Vector((math.cos(a),math.sin(a),0))*21+Vector((0,0,1.45)); f=-Vector((math.cos(a),math.sin(a),0)); r=Vector((f.y,-f.x,0))
    S.camera(tuple(cam),tuple(Vector((0,0,1.0))-r*4.55),50)
    sc.render.filepath=OUT; bpy.ops.render.render(write_still=True); sys.exit(0)
# ---- studio
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']
grad=nt.nodes.new('ShaderNodeTexGradient'); tc=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); cr=nt.nodes.new('ShaderNodeValToRGB')
nt.links.new(tc.outputs['Generated'],sep.inputs[0]); mp=nt.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value=.45; mp.inputs[2].default_value=.6
nt.links.new(sep.outputs[2],mp.inputs[0]); nt.links.new(mp.outputs[0],cr.inputs[0]); cr.color_ramp.elements[0].color=(.01,.01,.012,1); cr.color_ramp.elements[1].color=(.5,.52,.56,1)
nt.links.new(cr.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.35
S.area((0,0,5.5),(0,0,0),(1,.97,.94),420,4.5)          # long soft overhead strip -> the gloss line along the body
S.area((4,3.5,2.2),(0,0,.5),(1,.92,.84),260,1.6)
S.area((-4,3.2,2.5),(0,0,.6),(.7,.8,1),200,1.4)
S.area((1,-5,1.5),(0,0,.5),(1,1,1),50,3)
bpy.ops.mesh.primitive_plane_add(size=14,location=(0,0,0)); fl=bpy.context.object; fl.is_shadow_catcher=True
if VIEW=='emblem': S.camera((7.2,3.6,2.5),(0,.1,.62),68)
else:
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=4.9; co=bpy.data.objects.new('c',cam); link(co); sc.camera=co
    co.location=(0,9,.6); co.rotation_euler=(math.pi/2,0,math.pi)
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
