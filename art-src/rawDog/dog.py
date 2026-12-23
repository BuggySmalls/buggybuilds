# "Raw Dogged It" (#81): a raw, pale pink hot dog in a plain bun, never grilled, no toppings, nothing, on a red-and-white checkered paper tray.
# Usage: python dog.py OUT.png [size] [samples]
import bpy, bmesh, sys, math, os, random
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from mathutils import Vector
import scene as S
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 768; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64
S.setup(SZ,SMP); L=lambda nt,a,b: nt.links.new(a,b)
def bun(nt,b):   # toasted on top, pale crumb at the cut
    tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); L(nt,tc.outputs['Object'],sp.inputs[0])
    cr=nt.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.0; e[0].color=(.78,.55,.28,1); e[1].position=1; e[1].color=(.36,.14,.03,1)
    mr=nt.nodes.new('ShaderNodeMapRange'); L(nt,sp.outputs[2],mr.inputs[0]); mr.inputs[1].default_value=-.12; mr.inputs[2].default_value=.22; L(nt,mr.outputs[0],cr.inputs[0])
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=40
    L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.55; b.inputs['Subsurface Weight'].default_value=.2; b.inputs['Subsurface Scale'].default_value=.03
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.15; L(nt,n.outputs['Fac'],bp.inputs['Height']); L(nt,bp.outputs[0],b.inputs['Normal'])
def frank(nt,b):
    b.inputs['Base Color'].default_value=(.85,.42,.42,1); b.inputs['Roughness'].default_value=.3; b.inputs['Coat Weight'].default_value=.4; b.inputs['Coat Roughness'].default_value=.15   # raw: pale pink, never touched a grill
    b.inputs['Subsurface Weight'].default_value=.6; b.inputs['Subsurface Radius'].default_value=(1,.4,.35); b.inputs['Subsurface Scale'].default_value=.04
def check(nt,b):   # checkered deli paper
    tc=nt.nodes.new('ShaderNodeTexCoord'); c=nt.nodes.new('ShaderNodeTexChecker'); L(nt,tc.outputs['UV'],c.inputs['Vector']); c.inputs['Scale'].default_value=9; c.inputs['Color1'].default_value=(.72,.04,.04,1); c.inputs['Color2'].default_value=(.92,.9,.86,1)
    L(nt,c.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.6
def tray(nt,b): b.inputs['Base Color'].default_value=(.85,.83,.78,1); b.inputs['Roughness'].default_value=.8
M_BUN=S.mat('bun',bun); M_DOG=S.mat('dog',frank); M_PAP=S.mat('pap',check); M_TRAY=S.mat('tray',tray)
LEN=1.5
# bun: one soft loaf with a slot cut along the top, the way a real hot dog roll opens
bpy.ops.mesh.primitive_uv_sphere_add(radius=1,segments=96,ring_count=48,location=(0,0,.2)); bun_=bpy.context.object; bun_.scale=(LEN/2*.97,.3,.27); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
bun_.data.materials.append(M_BUN); bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.115,depth=LEN*1.2,location=(0,0,.42),rotation=(0,math.pi/2,0)); cut=bpy.context.object; cut.scale=(1,.85,1); cut.hide_render=True
md=bun_.modifiers.new('b','BOOLEAN'); md.object=cut; md.operation='DIFFERENCE'
md=bun_.modifiers.new('bv','BEVEL'); md.width=.015; md.segments=3; md.limit_method='ANGLE'
# the frank nestled in the split, sitting a bit proud, ends sticking out past the bun
c=bpy.data.curves.new('f','CURVE'); c.dimensions='3D'; c.bevel_depth=.1; c.bevel_resolution=8; c.use_fill_caps=False; sp=c.splines.new('BEZIER'); sp.bezier_points.add(2)
for bp,p in zip(sp.bezier_points,((-.86,0,.37),(0,0,.38),(.86,0,.37))): bp.co=p; bp.handle_left_type=bp.handle_right_type='AUTO'
f=bpy.data.objects.new('f',c); bpy.context.collection.objects.link(f); f.data.materials.append(M_DOG)
for x in(-.86,.86):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.1,location=(x,0,.37)); e=bpy.context.object; e.data.materials.append(M_DOG); bpy.ops.object.shade_smooth()
# paper boat tray: solid floor + sloped walls, checkered paper
bm=bmesh.new(); W2,D2,H2=1.0,.36,.14
pts=[(-W2,-D2,0),(W2,-D2,0),(W2,D2,0),(-W2,D2,0),(-W2-.1,-D2-.08,H2),(W2+.1,-D2-.08,H2),(W2+.1,D2+.08,H2),(-W2-.1,D2+.08,H2)]
v=[bm.verts.new(p) for p in pts]
for q in((3,2,1,0),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)): bm.faces.new([v[i] for i in q])
uv=bm.loops.layers.uv.new()
for f_ in bm.faces:
    for lp in f_.loops: co=lp.vert.co; lp[uv].uv=(co.x*.6+co.z,co.y*.6+co.z)
me=bpy.data.meshes.new('tr'); bm.to_mesh(me); tr=bpy.data.objects.new('tr',me); bpy.context.collection.objects.link(tr); tr.data.materials.append(M_PAP)
md=tr.modifiers.new('t','SOLIDIFY'); md.thickness=.012; tr.location.z=0
import os as _o
if _o.environ.get('DBG'):
    bpy.context.view_layer.update()
    for o in bpy.data.objects:
        if o.type in('MESH','CURVE'):
            from mathutils import Vector as V; bb=[o.matrix_world@V(c) for c in o.bound_box]; print('DBG',o.name,[round(min(b[i] for b in bb),2) for i in range(3)],[round(max(b[i] for b in bb),2) for i in range(3)])
    sys.exit()
S.shadow(2.2); S.world((.08,.07,.06),.3); S.lights((0,0,.2),260,160,15,(1,.85,.7))
S.camera((-1.2,-2.3,2.1),(0,0,.26),58); S.render(OUT)
