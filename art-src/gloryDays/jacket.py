# "Hasn't Scored Since High School" (#76): a bowling pin wearing a letterman jacket (forest-green wool body, cream leather
# sleeves, striped knit collar, cuffs and waistband, a chenille K on the chest), a tarnished first-place trophy at its feet.
# view=emblem (transparent) | banner: a dim school hallway, green lockers running the length (bg, no case) and, with layer=1,
# a lit trophy case at the right end with the pin and trophy behind the glass.
# Usage: python jacket.py OUT.png [size] [samples] [view] [layer]
import bpy, bmesh, addon_utils, sys, math, os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from mathutils import Vector
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 768; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64; VIEW=sys.argv[4] if len(sys.argv)>4 else 'emblem'; LAYER=len(sys.argv)>5
addon_utils.enable('cycles'); bpy.ops.wm.read_factory_settings(use_empty=True)
import pinkit
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True
sc.render.resolution_x=SZ if VIEW=='emblem' else 1440; sc.render.resolution_y=SZ if VIEW=='emblem' else 264; sc.render.film_transparent=VIEW=='emblem'
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
L=lambda nt,a,b: nt.links.new(a,b)
def mat(name,build):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; build(nt,nt.nodes['Principled BSDF']); return m
def solid(col,rough=.5,metal=0,sheen=0,em=0,trans=0):
    def f(nt,b):
        b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Sheen Weight'].default_value=sheen
        b.inputs['Transmission Weight'].default_value=trans
        if em: b.inputs['Emission Color'].default_value=(*col,1); b.inputs['Emission Strength'].default_value=em
    return f
def wool(nt,b):
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=300; n.inputs['Detail'].default_value=6
    d=nt.nodes.new('ShaderNodeTexNoise'); d.inputs['Scale'].default_value=9
    cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.01,.035,.018,1); cr.color_ramp.elements[1].color=(.025,.075,.04,1); L(nt,d.outputs['Fac'],cr.inputs[0])
    L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.9; b.inputs['Sheen Weight'].default_value=.2; b.inputs['Sheen Tint'].default_value=(.5,.6,.5,1)
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.3; L(nt,n.outputs['Fac'],bp.inputs['Height']); L(nt,bp.outputs[0],b.inputs['Normal'])
def rib(nt,b):   # striped knit: green with two cream stripes, fine vertical ribs
    tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); L(nt,tc.outputs['Generated'],sp.inputs[0])
    cr=nt.nodes.new('ShaderNodeValToRGB'); r=cr.color_ramp; r.interpolation='CONSTANT'; G=(.04,.12,.06,1); C=(.7,.62,.45,1)
    r.elements[0].position=0; r.elements[0].color=G; r.elements[1].position=.3; r.elements[1].color=C
    for p_,c_ in((.42,G),(.58,C),(.7,G)): e=r.elements.new(p_); e.color=c_
    L(nt,sp.outputs[2],cr.inputs[0]); L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.85
    w=nt.nodes.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value=60; w.bands_direction='X'
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.4; L(nt,w.outputs['Fac'],bp.inputs['Height']); L(nt,bp.outputs[0],b.inputs['Normal'])
M_PIN=pinkit.pin_material(white=(.8,.77,.7,1)); M_WOOL=mat('wool',wool); M_RIB=mat('rib',rib)
M_LEATHER=mat('leather',solid((.62,.55,.42),.45,0,.2)); M_CREAM=mat('cream',solid((.78,.7,.52),.95,0,1)); M_GREEN=mat('green',solid((.03,.1,.05),.9,0,.8))
M_GOLD=mat('gold',solid((.55,.4,.14),.42,1)); M_BASE=mat('base',solid((.06,.035,.02),.3))
U=.1; R=lambda h: pinkit.rad(h)*U
objs=[]
def keep(o): objs.append(o); return o
def build():
    keep(pinkit.make_pin(M_PIN))
    # jacket body: a shell over the pin from the hip to the shoulders, draping (never hugging the neck)
    def rj(h):
        z=h*U; base=R(h)+.014
        if h>6.8: base=max(base,.245-(h-6.8)/2.6*.11)
        return base
    def shell(h0,h1,radf,m,name,n=64,steps=40):
        bm=bmesh.new(); rings=[]
        for j in range(steps+1):
            h=h0+(h1-h0)*j/steps; r=radf(h); rings.append([bm.verts.new((r*math.cos(2*math.pi*k/n),r*math.sin(2*math.pi*k/n),h*U)) for k in range(n)])
        for a,b2 in zip(rings,rings[1:]):
            for k in range(n): bm.faces.new((a[k],a[(k+1)%n],b2[(k+1)%n],b2[k]))
        me=bpy.data.meshes.new(name); bm.to_mesh(me); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
        md=o.modifiers.new('t','SOLIDIFY'); md.thickness=.01; md.offset=1; md=o.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=1
        o.data.materials.append(m); [setattr(p,'use_smooth',True) for p in me.polygons]; return keep(o)
    shell(3.4,9.0,rj,M_WOOL,'body')
    shell(2.7,3.45,lambda h: R(h)+.02,M_RIB,'waist')
    shell(8.95,9.9,lambda h: rj(min(h,9.0))*.92 if h<9.3 else R(h)+.03,M_RIB,'collar')
    # snaps down the front
    for h in(4.2,5.2,6.2,7.2,8.2):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.013,location=(0,-rj(h)-.006,h*U)); s=bpy.context.object; s.scale=(1,.4,1); s.data.materials.append(M_GOLD); keep(s)
    # leather sleeves hanging from the shoulders, a ribbed cuff at the end
    for sg in(-1,1):
        pts=[Vector((sg*.15,0,.88)),Vector((sg*.27,.01,.72)),Vector((sg*.3,.0,.5)),Vector((sg*.29,-.02,.34))]
        cu=bpy.data.curves.new('sl','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=6; cu.use_fill_caps=True
        sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
        for i,(bp,p) in enumerate(zip(sp.bezier_points,pts)): bp.co=p; bp.handle_left_type=bp.handle_right_type='AUTO'; bp.radius=(.068,.064,.058,.056)[i]
        o=bpy.data.objects.new('sl',cu); bpy.context.collection.objects.link(o); o.data.materials.append(M_LEATHER); keep(o)
        bpy.ops.mesh.primitive_cylinder_add(radius=.06,depth=.06,location=(sg*.29,-.02,.3)); cf=bpy.context.object; cf.data.materials.append(M_RIB); keep(cf)
    # chenille K on the left chest: cream felt on a green felt outline
    for col,ext,bev,dy in((M_GREEN,.006,.012,0),(M_CREAM,.012,.004,-.006)):
        cu=bpy.data.curves.new('k','FONT'); cu.body='K'; cu.size=.21; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=ext; cu.bevel_depth=bev; cu.offset=0
        fnt='/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
        if os.path.exists(fnt): cu.font=bpy.data.fonts.load(fnt)
        o=bpy.data.objects.new('k',cu); bpy.context.collection.objects.link(o); o.data.materials.append(col)
        a=math.radians(32); h=6.6; r=rj(h)+.008-dy
        o.location=(r*math.sin(a),-r*math.cos(a),h*U); o.rotation_euler=(math.radians(90),0,a); keep(o)
    # the trophy: a tarnished gold cup on a black base, beside the pin
    bm=bmesh.new(); prof=[(.0,.0),(.11,.0),(.11,.06),(.08,.07),(.08,.1),(.03,.12),(.025,.2),(.05,.23),(.1,.3),(.12,.38),(.115,.385),(.1,.31),(.0,.27)]
    n=48; rings=[[bm.verts.new((r*math.cos(2*math.pi*k/n),r*math.sin(2*math.pi*k/n),z)) for k in range(n)] for r,z in prof]
    for a,b2 in zip(rings,rings[1:]):
        for k in range(n): bm.faces.new((a[k],a[(k+1)%n],b2[(k+1)%n],b2[k]))
    me=bpy.data.meshes.new('cup'); bm.to_mesh(me); cup=bpy.data.objects.new('cup',me); bpy.context.collection.objects.link(cup); cup.data.materials.append(M_GOLD)
    cup.modifiers.new('s','SUBSURF'); [setattr(p,'use_smooth',True) for p in me.polygons]; cup.location=(.52,.12,.1); keep(cup)
    bpy.ops.mesh.primitive_cube_add(size=1,location=(.52,.12,.05)); b=bpy.context.object; b.scale=(.26,.26,.1); b.data.materials.append(M_BASE); keep(b)
    for sg in(-1,1):   # handles
        bpy.ops.mesh.primitive_torus_add(major_radius=.055,minor_radius=.01,location=(.52+sg*.12,.12,.43),rotation=(math.radians(90),0,0)); t=bpy.context.object; t.data.materials.append(M_GOLD); keep(t)
def area(loc,look,col,pw,size):
    ld=bpy.data.lights.new('l','AREA'); ld.color=col; ld.energy=pw; ld.size=size; o=bpy.data.objects.new('l',ld); bpy.context.collection.objects.link(o); o.location=loc; o.visible_camera=False
    o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.04,.04,.045,1)
if VIEW=='emblem':
    build()
    bpy.ops.mesh.primitive_circle_add(radius=1,fill_type='NGON'); bpy.context.object.is_shadow_catcher=True
    area((-1.5,-2,2.4),(0,0,.7),(1,.9,.75),170,1); area((1.6,1.2,1.4),(0,0,.8),(.6,.75,1),90,.8); area((0,-3,.8),(0,0,.7),(1,1,1),14,2)
    co.location=(-.7,-3.4,1.25); cam.lens=58; tgt=(.15,0,.78)
else:
    # hallway: a row of tall green lockers on the back wall, terrazzo floor, a trophy case at the right end
    def locker(nt,b):
        tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); L(nt,tc.outputs['Object'],sp.inputs[0])
        m=nt.nodes.new('ShaderNodeMath'); m.operation='MULTIPLY'; L(nt,sp.outputs[0],m.inputs[0]); m.inputs[1].default_value=1/.42
        fr=nt.nodes.new('ShaderNodeMath'); fr.operation='FRACT'; L(nt,m.outputs[0],fr.inputs[0])
        lt=nt.nodes.new('ShaderNodeMath'); lt.operation='LESS_THAN'; L(nt,fr.outputs[0],lt.inputs[0]); lt.inputs[1].default_value=.025
        mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; L(nt,lt.outputs[0],mx.inputs[0]); mx.inputs[6].default_value=(.05,.14,.08,1); mx.inputs[7].default_value=(.01,.02,.01,1)
        L(nt,mx.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.45; b.inputs['Metallic'].default_value=.4
        bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.6; L(nt,lt.outputs[0],bp.inputs['Height']); bp.invert=True; L(nt,bp.outputs[0],b.inputs['Normal'])
    bpy.ops.mesh.primitive_cube_add(size=1,location=(-6,.4,1.0)); lk=bpy.context.object; lk.scale=(20,.1,2.0); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); lk.data.materials.append(mat('locker',locker))
    for x in [-15.79+.42*i for i in range(48)]:   # vents near the top of each door
        for z in(1.72,1.76,1.8):
            bpy.ops.mesh.primitive_cube_add(size=1,location=(x+.21,.34,z)); v=bpy.context.object; v.scale=(.22,.02,.012); v.data.materials.append(mat('vent',solid((.005,.01,.006),.6)))
    bpy.ops.mesh.primitive_cube_add(size=1,location=(-6,.4,2.35)); o=bpy.context.object; o.scale=(20,.12,.7); o.data.materials.append(mat('wall',solid((.55,.5,.4),.9)))
    bpy.ops.mesh.primitive_plane_add(size=1,location=(-6,-1,0)); o=bpy.context.object; o.scale=(20,3,1); o.data.materials.append(mat('floor',solid((.32,.29,.25),.25)))
    if LAYER:
        # the trophy case: walnut frame, glass front, a lit back panel, glass shelf with the jacketed pin and the cup
        bpy.ops.mesh.primitive_cube_add(size=1,location=(1.95,.2,1.1)); o=bpy.context.object; o.scale=(1.5,.5,2.1); o.data.materials.append(mat('case',solid((.11,.05,.02),.35)))
        bpy.ops.mesh.primitive_cube_add(size=1,location=(1.95,-.03,1.18)); o=bpy.context.object; o.scale=(1.3,.06,1.75); o.data.materials.append(mat('inside',solid((.6,.52,.38),.8,0,0,.25)))
        bpy.ops.mesh.primitive_cube_add(size=1,location=(1.95,-.08,.38)); o=bpy.context.object; o.scale=(1.3,.12,.02); o.data.materials.append(mat('shelf',solid((.85,.9,.9),.05,0,0,0,1)))
        build()
        bpy.ops.object.empty_add(location=(0,0,0)); rig=bpy.context.object
        for ob in objs: ob.parent=rig
        rig.location=(1.78,-.14,.39); rig.scale=(1.0,1.0,1.0); rig.rotation_euler.z=math.radians(-8)
        bpy.ops.mesh.primitive_cube_add(size=1,location=(1.95,-.26,1.18)); g=bpy.context.object; g.scale=(1.32,.01,1.78); g.data.materials.append(mat('glass',solid((.9,.95,.95),.02,0,0,0,1)))
        area((1.95,-.14,2.0),(1.95,-.1,.4),(1,.85,.6),22,.9)
    area((-6,-2.5,2.6),(-6,.4,1),(.75,.85,1),220,10)     # flat cool hallway light
    area((-12,-1.5,2.4),(-11,.4,1),(1,.9,.7),60,3)
    cam.type='ORTHO'; cam.ortho_scale=13.0; co.location=(-3.72,-9,1.15); tgt=(-3.72,0,1.15)
co.rotation_euler=(Vector(tgt)-co.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
