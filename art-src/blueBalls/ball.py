# "Blue Balls" (#79): one bowling ball, deep cobalt pearl, frozen solid: a crust of frost over it, rime crystals growing
# off the top, icicles hanging from the finger holes, sitting in a little frozen puddle. Usage: python ball.py OUT.png [size] [samples]
import bpy, bmesh, sys, math, os, random
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from mathutils import Vector
import scene as S
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 768; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64
S.setup(SZ,SMP); L=lambda nt,a,b: nt.links.new(a,b)
def ballmat(nt,b):   # cobalt pearl with frost: a noise mask mixes pearl blue with white rough frost, frost heavier on top
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.5; n.inputs['Detail'].default_value=8; n.inputs['Distortion'].default_value=4
    cr=nt.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.3; e[0].color=(.002,.008,.06,1); e[1].position=.7; e[1].color=(.02,.1,.5,1); L(nt,n.outputs['Fac'],cr.inputs[0])
    tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); L(nt,tc.outputs['Object'],sp.inputs[0])
    f=nt.nodes.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value=70; f.inputs['Detail'].default_value=14; f.inputs['Roughness'].default_value=.75
    up=nt.nodes.new('ShaderNodeMapRange'); L(nt,sp.outputs[2],up.inputs[0]); up.inputs[1].default_value=0; up.inputs[2].default_value=.62; up.inputs[3].default_value=.15; up.inputs[4].default_value=.9
    ad=nt.nodes.new('ShaderNodeMath'); ad.operation='MULTIPLY'; L(nt,f.outputs['Fac'],ad.inputs[0]); L(nt,up.outputs[0],ad.inputs[1])
    th=nt.nodes.new('ShaderNodeMapRange'); L(nt,ad.outputs[0],th.inputs[0]); th.inputs[1].default_value=.22; th.inputs[2].default_value=.5
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; L(nt,th.outputs[0],mx.inputs[0]); L(nt,cr.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(.85,.92,1,1)
    L(nt,mx.outputs[2],b.inputs['Base Color'])
    rr=nt.nodes.new('ShaderNodeMapRange'); L(nt,th.outputs[0],rr.inputs[0]); rr.inputs[3].default_value=.08; rr.inputs[4].default_value=.75; L(nt,rr.outputs[0],b.inputs['Roughness'])
    cw=nt.nodes.new('ShaderNodeMapRange'); L(nt,th.outputs[0],cw.inputs[0]); cw.inputs[3].default_value=1; cw.inputs[4].default_value=0; L(nt,cw.outputs[0],b.inputs['Coat Weight'])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.6; L(nt,ad.outputs[0],bp.inputs['Height']); L(nt,bp.outputs[0],b.inputs['Normal'])
M_BALL=S.mat('ball',ballmat); M_ICE=S.mat('ice',S.solid((.8,.92,1),.05,0,0,1)); M_HOLE=S.mat('hole',S.solid((.0,.005,.02),.6)); M_FROST=S.mat('frost',S.solid((.9,.95,1),.6,0,0,.3))
R=.55
bpy.ops.mesh.primitive_uv_sphere_add(radius=R,segments=128,ring_count=64,location=(0,0,R)); b=bpy.context.object; b.data.materials.append(M_BALL); bpy.ops.object.shade_smooth()
holes=[]
for (u,v,r) in((-.12,.3,.065),(.12,.3,.065),(0,0,.08)):
    d=Vector((u+.75,-.75,v+.55)).normalized()   # holes turned up and away to the right: no face
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=.6,location=Vector((0,0,R))+d*R,rotation=d.to_track_quat('Z','Y').to_euler()); h=bpy.context.object; h.hide_render=True; holes.append((d,r))
    md=b.modifiers.new('h','BOOLEAN'); md.object=h; md.operation='DIFFERENCE'
rnd=random.Random(4)
def icicle(base,length,rad):
    bpy.ops.mesh.primitive_cone_add(vertices=12,radius1=rad,radius2=0,depth=length,location=base-Vector((0,0,length/2)),rotation=(math.pi,0,0)); o=bpy.context.object; o.data.materials.append(M_ICE)
    md=o.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=1; bpy.ops.object.shade_smooth()
for k in range(60):   # rime crystals on top: small sharp shards
    t=rnd.uniform(0,2*math.pi); p=rnd.uniform(0,.9); n=Vector((math.sin(p)*math.cos(t),math.sin(p)*math.sin(t),math.cos(p)))
    loc=Vector((0,0,R))+n*R
    bpy.ops.mesh.primitive_cone_add(vertices=4,radius1=.008,radius2=0,depth=rnd.uniform(.03,.06),location=loc+n*.03,rotation=n.to_track_quat('Z','Y').to_euler()); o=bpy.context.object; o.data.materials.append(M_FROST)
# frozen puddle under it
S.shadow(1.4); S.world((.15,.2,.3),.5); S.lights((0,0,.55),380,260,30,(.5,.7,1))
S.camera((.4,-3.4,1.5),(0,0,.5),58); S.render(OUT)
