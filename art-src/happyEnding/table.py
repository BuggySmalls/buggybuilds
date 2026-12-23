# "Happy Ending" (#82): a bowling pin lying face-down on a massage table, a white towel over its base, a stack of black
# basalt hot stones down its back, an orchid and a lit candle on the corner. Warm spa light. No face (it's face-down).
# Usage: python table.py OUT.png [size] [samples]
import bpy, bmesh, sys, math, os, random
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from mathutils import Vector
import scene as S, pinkit
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 768; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64
S.setup(SZ,SMP)
M_PIN=pinkit.pin_material(); M_TOWEL=S.mat('towel',S.solid((.92,.9,.86),.95,0,0,0,0,0,1)); M_LEATHER=S.mat('lea',S.solid((.12,.07,.04),.45,0,.3))
M_WOOD=S.mat('wood',S.solid((.25,.13,.06),.4)); M_STONE=S.mat('stone',S.solid((.015,.015,.017),.25,0,.6)); M_WAX=S.mat('wax',S.solid((.95,.92,.85),.6,0,0,0,0,.5))
M_FLAME=S.mat('flame',S.solid((1,.6,.2),.5,0,0,0,30)); M_PETAL=S.mat('petal',S.solid((.95,.85,.92),.5,0,0,0,0,.4)); M_FACE=S.mat('face',S.solid((.15,.1,.07),.8))
# table: padded top + four legs
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,.72)); t=bpy.context.object; t.scale=(2.2,.72,.12); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
md=t.modifiers.new('b','BEVEL'); md.width=.05; md.segments=5; t.data.materials.append(M_LEATHER); bpy.ops.object.shade_smooth()
for x in(-.95,.95):
    for y in(-.28,.28): bpy.ops.mesh.primitive_cylinder_add(radius=.035,depth=.66,location=(x,y,.33)); bpy.context.object.data.materials.append(M_WOOD)
# face cradle ring at the head end
bpy.ops.mesh.primitive_torus_add(major_radius=.17,minor_radius=.05,location=(1.24,0,.8),rotation=(0,math.radians(70),0)); bpy.context.object.data.materials.append(M_LEATHER)
# the pin lying flat on its front, head toward the cradle
p=pinkit.make_pin(M_PIN,U=.12); p.rotation_euler=(0,math.radians(90),0); p.location=(-.62,0,.78+2.42*.12)
# towel draped over the lower half (base end): a subdivided plane bent over the pin's body
def towel():
    bm=bmesh.new(); nu,nv=50,40; vs=[]
    for j in range(nv+1):
        row=[]
        for i in range(nu+1):
            x=-.68+.46*i/nu; y=-.5+1.0*j/nv
            r=pinkit.rad(min(max((x+.62)/.12,0),15))*.12+.02
            top=.78+2.42*.12
            if abs(y)<r: z=top+math.sqrt(r*r-y*y)*.95
            else: z=max(.78+.02,top-(abs(y)-r)*2.4)
            z+= .008*math.sin(x*30+y*9)
            row.append(bm.verts.new((x,y,z)))
        vs.append(row)
    for j in range(nv):
        for i in range(nu): bm.faces.new((vs[j][i],vs[j][i+1],vs[j+1][i+1],vs[j+1][i]))
    me=bpy.data.meshes.new('t'); bm.to_mesh(me); o=bpy.data.objects.new('towel',me); bpy.context.collection.objects.link(o)
    md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.02; md=o.modifiers.new('ss','SUBSURF'); md.levels=md.render_levels=1
    o.data.materials.append(M_TOWEL); [setattr(f,'use_smooth',True) for f in me.polygons]
towel()
# hot stones down its back: flat oval basalt, biggest at the belly
for k,(x,s_) in enumerate(((-.05,1.0),(.17,.85),(.36,.7),(.52,.55))):
    r=pinkit.rad(min(max((x+.62)/.12,0),15))*.12
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1,segments=32,ring_count=16,location=(x,0,.78+2.42*.12+r+.025*s_)); o=bpy.context.object
    o.scale=(.1*s_,.07*s_,.03*s_); o.rotation_euler=(0,math.radians(5),math.radians(8*k)); o.data.materials.append(M_STONE); bpy.ops.object.shade_smooth()
# candle on the table corner (pillar, lit) and an orchid stem
bpy.ops.mesh.primitive_cylinder_add(radius=.06,depth=.16,location=(-.95,-.22,.86)); bpy.context.object.data.materials.append(M_WAX)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.016,location=(-.95,-.22,.97)); f=bpy.context.object; f.scale=(1,1,2); f.data.materials.append(M_FLAME)
ld=bpy.data.lights.new('c','POINT'); ld.energy=12; ld.color=(1,.6,.3); ld.shadow_soft_size=.02; o=bpy.data.objects.new('c',ld); bpy.context.collection.objects.link(o); o.location=(-.95,-.22,1.0)
rnd=random.Random(2)
for k in range(5):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.035,location=(-.92+k*.04,.25+rnd.uniform(-.02,.02),.82)); o=bpy.context.object; o.scale=(1,1,.35); o.data.materials.append(M_PETAL)
S.shadow(2.4); S.world((.1,.07,.05),.4); S.lights((0,0,.9),300,200,25,(1,.7,.5))
S.camera((-1.6,-3.2,2.5),(.1,0,.85),58); S.render(OUT)
