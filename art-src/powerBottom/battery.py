# "Power Bottom" (#84): an old car battery shaped like a bowling pin: black ribbed plastic body in the pin's profile,
# two lead terminals with red/black caps on top of the head, a yellow label band at the belly with a charge gauge whose
# needle sits pegged on FULL. Usage: python battery.py OUT.png [size] [samples]
import bpy, bmesh, sys, math, os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from mathutils import Vector
import scene as S, pinkit
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 768; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64
GAUGE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'gauge.png')
S.setup(SZ,SMP); L=lambda nt,a,b: nt.links.new(a,b)
def body(nt,b):   # black plastic with horizontal ribs, a yellow label band at the belly carrying the gauge print
    at=nt.nodes.new('ShaderNodeAttribute'); at.attribute_name='hh'
    w=nt.nodes.new('ShaderNodeMath'); w.operation='MULTIPLY'; L(nt,at.outputs['Fac'],w.inputs[0]); w.inputs[1].default_value=60
    sn=nt.nodes.new('ShaderNodeMath'); sn.operation='SINE'; L(nt,w.outputs[0],sn.inputs[0])
    band=nt.nodes.new('ShaderNodeMapRange'); L(nt,at.outputs['Fac'],band.inputs[0]); band.inputs[1].default_value=.2; band.inputs[2].default_value=.48; band.clamp=True
    inb=nt.nodes.new('ShaderNodeMath'); inb.operation='MULTIPLY'
    lo=nt.nodes.new('ShaderNodeMath'); lo.operation='GREATER_THAN'; L(nt,at.outputs['Fac'],lo.inputs[0]); lo.inputs[1].default_value=.2
    hi=nt.nodes.new('ShaderNodeMath'); hi.operation='LESS_THAN'; L(nt,at.outputs['Fac'],hi.inputs[0]); hi.inputs[1].default_value=.48
    L(nt,lo.outputs[0],inb.inputs[0]); L(nt,hi.outputs[0],inb.inputs[1])
    # label texture: u around the pin (from object x/y angle), v = band position
    tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); L(nt,tc.outputs['Object'],sp.inputs[0])
    at2=nt.nodes.new('ShaderNodeMath'); at2.operation='ARCTAN2'; L(nt,sp.outputs[0],at2.inputs[0]); L(nt,sp.outputs[1],at2.inputs[1])
    u=nt.nodes.new('ShaderNodeMath'); u.operation='MULTIPLY_ADD'; L(nt,at2.outputs[0],u.inputs[0]); u.inputs[1].default_value=-1/(2*math.pi); u.inputs[2].default_value=.5
    cm=nt.nodes.new('ShaderNodeCombineXYZ'); L(nt,u.outputs[0],cm.inputs[0]); L(nt,band.outputs[0],cm.inputs[1])
    tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=bpy.data.images.load(GAUGE); tx.extension='CLIP'; L(nt,cm.outputs[0],tx.inputs[0])
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; L(nt,inb.outputs[0],mx.inputs[0]); mx.inputs[6].default_value=(.012,.012,.014,1); L(nt,tx.outputs[0],mx.inputs[7])
    L(nt,mx.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.38
    ib=nt.nodes.new('ShaderNodeMath'); ib.operation='SUBTRACT'; ib.inputs[0].default_value=1; L(nt,inb.outputs[0],ib.inputs[1])
    rb=nt.nodes.new('ShaderNodeMath'); rb.operation='MULTIPLY'; L(nt,sn.outputs[0],rb.inputs[0]); L(nt,ib.outputs[0],rb.inputs[1])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.35; L(nt,rb.outputs[0],bp.inputs['Height']); L(nt,bp.outputs[0],b.inputs['Normal'])
M_BODY=S.mat('body',body); M_LEAD=S.mat('lead',S.solid((.55,.56,.58),.35,1)); M_RED=S.mat('red',S.solid((.6,.02,.02),.35)); M_BLK=S.mat('blk',S.solid((.03,.03,.03),.35))
p=pinkit.make_pin(M_BODY,U=.1); p.rotation_euler.z=math.pi   # the dial faces the camera
for sg,m in((-1,M_BLK),(1,M_RED)):   # terminals on the head + cap
    bpy.ops.mesh.primitive_cylinder_add(radius=.035,depth=.09,location=(sg*.045,0,1.52)); bpy.context.object.data.materials.append(M_LEAD)
    bpy.ops.mesh.primitive_cylinder_add(radius=.045,depth=.035,location=(sg*.045,0,1.575)); o=bpy.context.object; o.data.materials.append(m); o.modifiers.new('b','BEVEL').width=.01
S.shadow(1.2); S.world((.06,.06,.07),.6); S.lights((0,0,.75),380,260,30,(1,.8,.3))
S.camera((.3,-3.4,1.0),(0,0,.72),66); S.render(OUT)
