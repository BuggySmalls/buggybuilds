# Emblem for "Diddy Party!": one generic, unbranded bottle of baby oil (no real brand or logo). Clear plastic bottle with
# rounded shoulders, pale pink oil inside, white flip cap, a plain BABY OIL label, a glossy oil puddle spreading under it.
# Usage: python bottle.py OUT.png [size] [samples]
import bpy, bmesh, sys, math, os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from mathutils import Vector
import scene as S
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 768; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64
LABEL=os.path.join(os.path.dirname(os.path.abspath(__file__)),'label.png')
S.setup(SZ,SMP); L=lambda nt,a,b: nt.links.new(a,b)
def plastic(nt,b): b.inputs['Base Color'].default_value=(.97,.97,1,1); b.inputs['Transmission Weight'].default_value=1; b.inputs['Roughness'].default_value=.04; b.inputs['IOR'].default_value=1.49
def oil(nt,b): b.inputs['Base Color'].default_value=(1,.72,.8,1); b.inputs['Transmission Weight'].default_value=1; b.inputs['Roughness'].default_value=.02; b.inputs['IOR'].default_value=1.47
def label(nt,b):
    t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(LABEL); L(nt,t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.35; b.inputs['Coat Weight'].default_value=.3
M_PL=S.mat('pl',plastic); M_OIL=S.mat('oil',oil); M_LAB=S.mat('lab',label); M_CAP=S.mat('cap',S.solid((.95,.95,.96),.3)); M_PUD=S.mat('pud',oil)
def lathe(prof,name,m,n=96):
    bm=bmesh.new(); rings=[[bm.verts.new((r*math.cos(2*math.pi*k/n),r*math.sin(2*math.pi*k/n),z)) for k in range(n)] for r,z in prof]
    for a,b2 in zip(rings,rings[1:]):
        for k in range(n): bm.faces.new((a[k],a[(k+1)%n],b2[(k+1)%n],b2[k]))
    me=bpy.data.meshes.new(name); bm.to_mesh(me); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    md=o.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=2; o.data.materials.append(m); [setattr(p,'use_smooth',True) for p in me.polygons]; return o
body=[(0,0),(.36,0),(.4,.03),(.4,1.05),(.36,1.22),(.2,1.36),(.12,1.4),(.12,1.48)]
b=lathe(body,'bottle',M_PL); md=b.modifiers.new('t','SOLIDIFY'); md.thickness=.012
b.scale=(1,.62,1)   # an oval bottle, flatter front to back
o=lathe([(0,.015),(.385,.015),(.385,1.0),(.33,1.12),(0,1.12)],'oil',M_OIL); o.scale=(1,.6,1)
lab=lathe([(.405,.25),(.405,.85)],'label',M_LAB); lab.scale=(1,.63,1); lab.modifiers.clear()
me=lab.data; uv=me.uv_layers.new(); 
for poly in me.polygons:
    for li in poly.loop_indices:
        v=me.vertices[me.loops[li].vertex_index].co; a=math.atan2(v.x,-v.y); uv.data[li].uv=((a/math.pi)*.9+.5,(v.z-.25)/.6)
lab.data.materials.clear(); lab.data.materials.append(M_LAB)
cap=lathe([(0,1.46),(.15,1.46),(.15,1.66),(.13,1.7),(0,1.71)],'cap',M_CAP)
bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=.62,depth=.004,location=(.12,-.18,.002)); p=bpy.context.object; p.scale=(1,.5,1); p.data.materials.append(M_PUD)
S.shadow(1.6,(0,0,-.001)); S.world((.92,.9,.95),.7); S.lights((0,0,.8),380,300,40,(1,.85,.9))
S.camera((.5,-3.6,1.6),(0,0,.78),58); S.render(OUT)
