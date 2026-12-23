# "Never Made It Past Second Base" (#83): a dusty white canvas base bag on infield dirt, chalk line cutting past it,
# a bowling pin standing on the bag, a little cloud of infield dust kicked up around the base. Night-game stadium light.
# Usage: python base.py OUT.png [size] [samples]
import bpy, bmesh, sys, math, os, random
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from mathutils import Vector
import scene as S, pinkit
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 768; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64
S.setup(SZ,SMP); L=lambda nt,a,b: nt.links.new(a,b)
def canvas(nt,b):
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=4; n.inputs['Detail'].default_value=10; n.inputs['Roughness'].default_value=.7
    cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.45; cr.color_ramp.elements[0].color=(.5,.36,.24,1); cr.color_ramp.elements[1].color=(.9,.86,.78,1); L(nt,n.outputs['Fac'],cr.inputs[0])
    L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.9; b.inputs['Sheen Weight'].default_value=.4
    w=nt.nodes.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value=160; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.15; L(nt,w.outputs['Fac'],bp.inputs['Height']); L(nt,bp.outputs[0],b.inputs['Normal'])
def dirt(nt,b):
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=40; n.inputs['Detail'].default_value=12
    cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.2,.08,.03,1); cr.color_ramp.elements[1].color=(.42,.2,.09,1); L(nt,n.outputs['Fac'],cr.inputs[0])
    L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=1
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.6; L(nt,n.outputs['Fac'],bp.inputs['Height']); L(nt,bp.outputs[0],b.inputs['Normal'])
M_BAG=S.mat('bag',canvas); M_DIRT=S.mat('dirt',dirt); M_CHALK=S.mat('chalk',S.solid((.95,.95,.93),.95)); M_PIN=pinkit.pin_material(); M_STRAP=S.mat('strap',S.solid((.1,.08,.06),.6))
# dirt disc (the emblem's ground), base bag on it, rotated 45 like a diamond
bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=1.25,depth=.08,location=(0,0,-.04)); g=bpy.context.object; g.data.materials.append(M_DIRT)
md=g.modifiers.new('b','BEVEL'); md.width=.03; md.segments=4
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,.08)); b=bpy.context.object; b.scale=(.75,.75,.16); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
md=b.modifiers.new('bv','BEVEL'); md.width=.06; md.segments=6; md=b.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=2
b.rotation_euler.z=math.radians(45); b.data.materials.append(M_BAG); bpy.ops.object.shade_smooth()
# a crescent of outfield grass at the back of the dirt
def grass(nt,b):
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=200
    cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(.03,.14,.03,1); cr.color_ramp.elements[1].color=(.08,.3,.06,1); L(nt,n.outputs['Fac'],cr.inputs[0]); L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.9
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.8; L(nt,n.outputs['Fac'],bp.inputs['Height']); L(nt,bp.outputs[0],b.inputs['Normal'])
bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=1.25,depth=.07,location=(0,0,-.03)); gr=bpy.context.object; gr.data.materials.append(S.mat('grass',grass))
bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=1.6,depth=.3,location=(0,-1.05,0)); cu=bpy.context.object; cu.hide_render=True
md=gr.modifiers.new('k','BOOLEAN'); md.object=cu; md.operation='DIFFERENCE'
gr.location.z=-.025
# chalk baseline running through it toward the camera-left
bpy.ops.mesh.primitive_cube_add(size=1,location=(-.75,-.75,.003)); c=bpy.context.object; c.scale=(1.6,.06,.006); c.rotation_euler.z=math.radians(45); c.data.materials.append(M_CHALK)
p=pinkit.make_pin(M_PIN,U=.07); p.location=(0,0,.165)
if os.environ.get('NOGROUND'):
    for o in list(bpy.data.objects):
        if o.type=='MESH' and o.name.split('.')[0] in('Cylinder',): o.hide_render=True
    c.hide_render=True
S.shadow(1.6,(0,0,-.1)); S.world((.05,.06,.09),.5)
S.area((-2.6,-1.4,3.6),(0,0,.4),(1,.94,.86),330,.6); S.area((2.4,2,2.4),(0,0,.6),(.6,.75,1),220,.8); S.area((0,-4,.8),(0,0,.4),(1,1,1),15,3)
S.camera((-1.3,-3.2,2.3),(0,0,.4),54); S.render(OUT)
