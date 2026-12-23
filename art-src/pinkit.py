# Shared Blender helpers: a regulation-profile bowling pin (15 units tall at U=.1) with its height stored per vertex as `hh`
# (0 base .. 1 top) so the red neck stripes follow any bend or rotation, plus the white-lacquer pin material.
import bpy, bmesh, math
P=[(15,0),(14.7,.62),(14.2,.98),(13.5,1.22),(12.6,1.2),(11.75,1.02),(10.9,.93),(10,.98),(9.4,1.1),(8.6,1.42),(7.25,1.98),(5.9,2.32),(4.5,2.42),(3.4,2.3),(2.25,2.0),(.75,1.48),(0,1.2)]
def rad(h):
    for (h0,r0),(h1,r1) in zip(P,P[1:]):
        if h1<=h<=h0: return r1+(r0-r1)*(h-h1)/max(h0-h1,1e-6)
    return 0
def pin_material(name='pin',white=(.88,.86,.82,1),red=(.62,.02,.03,1),rough=.2,coat=.6):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    at=nt.nodes.new('ShaderNodeAttribute'); at.attribute_name='hh'
    cr=nt.nodes.new('ShaderNodeValToRGB'); r=cr.color_ramp; r.interpolation='CONSTANT'
    r.elements[0].position=0; r.elements[0].color=white; r.elements[1].position=.665; r.elements[1].color=red
    for p_,c_ in((.705,white),(.72,red),(.765,white)): e=r.elements.new(p_); e.color=c_
    nt.links.new(at.outputs['Fac'],cr.inputs[0]); nt.links.new(cr.outputs[0],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=rough; b.inputs['Coat Weight'].default_value=coat; return m
def make_pin(mat,U=.1,name='pin',N=64,sub=2):
    bm=bmesh.new(); prof=[]
    for i in range(len(P)-1):
        (h0,r0),(h1,r1)=P[i],P[i+1]
        for t in range(6): prof.append((h0+(h1-h0)*t/6,r0+(r1-r0)*t/6))
    prof+=[P[-1],(0,0)]
    rr=[[bm.verts.new((r*U*math.cos(2*math.pi*k/N),r*U*math.sin(2*math.pi*k/N),h*U)) for k in range(N)] for h,r in prof]
    for a,b2 in zip(rr,rr[1:]):
        for k in range(N): bm.faces.new((a[k],a[(k+1)%N],b2[(k+1)%N],b2[k]))
    me=bpy.data.meshes.new(name); bm.to_mesh(me); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    at=me.attributes.new('hh','FLOAT','POINT')
    for i,(h,_) in enumerate(prof):
        for k in range(N): at.data[i*N+k].value=h/15
    md=o.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=sub; o.data.materials.append(mat); [setattr(p,'use_smooth',True) for p in me.polygons]; return o
