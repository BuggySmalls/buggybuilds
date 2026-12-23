# "She Said It Happens to Everyone" (#59). Burgundy satin sheets, rumpled. Blender Cycles.
# view=emblem (Nick's idea, Dec 23 2026): a pin standing on the satin bed but limp: its neck wilts over and the head hangs down. Warm lamp, pink rim.
# view=banner: looking down at the rumpled sheets (bg, stretches); with pin=1 the nightstand corner at the right end:
#   a lamp's glow on the walnut and one blue pill, untouched.
# Usage: python bed.py OUT.png [size] [samples] [view] [layer]   layer=1 adds the nightstand (banner only)
import bpy, bmesh, addon_utils, sys, math
from mathutils import Vector, noise
OUT=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 768; SMP=int(sys.argv[3]) if len(sys.argv)>3 else 64; VIEW=sys.argv[4] if len(sys.argv)>4 else 'emblem'; LAYER=len(sys.argv)>5
addon_utils.enable('cycles'); bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True
sc.render.resolution_x=SZ if VIEW=='emblem' else 1440; sc.render.resolution_y=SZ if VIEW=='emblem' else 264; sc.render.film_transparent=VIEW=='emblem'
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
L=lambda nt,a,b: nt.links.new(a,b)
def mat(name,build):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; build(nt,nt.nodes['Principled BSDF']); return m
def satin(col):
    def f(nt,b):
        b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=.22; b.inputs['Anisotropic'].default_value=.85
        b.inputs['Sheen Weight'].default_value=.6; b.inputs['Sheen Tint'].default_value=(1,.75,.8,1); b.inputs['Specular IOR Level'].default_value=.7
        tg=nt.nodes.new('ShaderNodeTangent'); tg.direction_type='RADIAL'; tg.axis='Y'; L(nt,tg.outputs[0],b.inputs['Tangent'])
    return f
def pinmat(nt,b):
    at=nt.nodes.new('ShaderNodeAttribute'); at.attribute_name='hh'   # height along the pin (0 base, 1 top), stored per vertex
    cr=nt.nodes.new('ShaderNodeValToRGB'); r=cr.color_ramp; r.interpolation='CONSTANT'; W=(.88,.86,.82,1); R=(.62,.02,.03,1)
    r.elements[0].position=0; r.elements[0].color=W; r.elements[1].position=.665; r.elements[1].color=R
    for p_,c_ in((.705,W),(.72,R),(.765,W)): e=r.elements.new(p_); e.color=c_
    L(nt,at.outputs['Fac'],cr.inputs[0]); L(nt,cr.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.2; b.inputs['Coat Weight'].default_value=.6
def solid(col,rough=.5,metal=0,trans=0,ior=1.45):
    def f(nt,b): b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Transmission Weight'].default_value=trans; b.inputs['IOR'].default_value=ior
    return f
M_SHEET=mat('sheet',satin((.12,.003,.015))); M_PILLOW=mat('pillow',satin((.75,.66,.55))); M_PIN=mat('pin',pinmat)
def sheet(x0,x1,y0,y1,z,nx,ny,amp,seed):
    bm=bmesh.new(); vs=[]
    for j in range(ny+1):
        row=[]
        for i in range(nx+1):
            x=x0+(x1-x0)*i/nx; y=y0+(y1-y0)*j/ny
            h=amp*(noise.noise(Vector((x*.8+seed,y*.8,0)))*.9+.35*noise.noise(Vector((x*1.6,y*1.5+seed,1)))+.15*math.sin(x*2.3+y*1.1+seed)-.9*abs(noise.noise(Vector((x*.9+seed*.3,y*1.9,2))))-.45*abs(noise.noise(Vector((x*1.8+1,y*1.4-seed,3)))))
            row.append(bm.verts.new((x,y,z+h)))
        vs.append(row)
    for j in range(ny):
        for i in range(nx): bm.faces.new((vs[j][i],vs[j][i+1],vs[j+1][i+1],vs[j+1][i]))
    me=bpy.data.meshes.new('sheet'); bm.to_mesh(me); o=bpy.data.objects.new('sheet',me); bpy.context.collection.objects.link(o)
    o.modifiers.new('s','SUBSURF').render_levels=1; o.data.materials.append(M_SHEET); [setattr(p,'use_smooth',True) for p in me.polygons]; return o
def make_pin(limp=False):
    U=.1; P=[(15,0),(14.7,.62),(14.2,.98),(13.5,1.22),(12.6,1.2),(11.75,1.02),(10.9,.93),(10,.98),(9.4,1.1),(8.6,1.42),(7.25,1.98),(5.9,2.32),(4.5,2.42),(3.4,2.3),(2.25,2.0),(.75,1.48),(0,1.2)]
    bm=bmesh.new(); N=64; prof=[]
    for i in range(len(P)-1):
        (h0,r0),(h1,r1)=P[i],P[i+1]
        for t in range(6): prof.append((h0+(h1-h0)*t/6,r0+(r1-r0)*t/6))
    prof+=[P[-1],(0,0)]
    if limp:   # stand along Z and bend everything above the belly over toward +X, like a wilted flower
        Z0,LB,TH=8.9*U,.42,math.radians(150); K=TH/LB; R=1/K
        def V(h,x,y):
            z=h*U
            if z<=Z0: return (x,y,z)
            s=z-Z0; a=K*min(s,LB); ax=(R-R*math.cos(a),0,Z0+R*math.sin(a)); t=(math.sin(a),0,math.cos(a)); n=(math.cos(a),0,-math.sin(a)); e=max(0,s-LB)
            return (ax[0]+t[0]*e+n[0]*x, y, ax[2]+t[2]*e+n[2]*x)
        rr=[[bm.verts.new(V(h,r*U*math.cos(2*math.pi*k/N),r*U*math.sin(2*math.pi*k/N))) for k in range(N)] for h,r in prof]
    else: rr=[[bm.verts.new((h*U,r*U*math.cos(2*math.pi*k/N),r*U*math.sin(2*math.pi*k/N))) for k in range(N)] for h,r in prof]
    for a,b2 in zip(rr,rr[1:]):
        for k in range(N): bm.faces.new((a[k],a[(k+1)%N],b2[(k+1)%N],b2[k]))
    me=bpy.data.meshes.new('pin'); bm.to_mesh(me); o=bpy.data.objects.new('pin',me); bpy.context.collection.objects.link(o)
    a=me.attributes.new('hh','FLOAT','POINT')
    for i,(h,_) in enumerate(prof):
        for k in range(N): a.data[i*N+k].value=h/15
    md=o.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=2; o.data.materials.append(M_PIN); [setattr(p,'use_smooth',True) for p in me.polygons]; return o
def pillow(loc,dim,rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.scale=dim; o.rotation_euler.z=rot
    md=o.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=3; o.data.materials.append(M_PILLOW); bpy.ops.object.shade_smooth()
    return o
def area(loc,look,col,pw,size,cam=False):
    ld=bpy.data.lights.new('l','AREA'); ld.color=col; ld.energy=pw; ld.size=size; o=bpy.data.objects.new('l',ld); bpy.context.collection.objects.link(o); o.location=loc; o.visible_camera=cam
    o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.02,.01,.015,1)
if VIEW=='emblem':
    sheet(-3.6,3.6,-2.6,4.5,0,240,230,.12,3)
    pillow((.25,.75,.2),(1.7,.6,.36),0)
    p=make_pin(True); p.location=(-.35,-.15,.0); p.rotation_euler=(0,math.radians(5),math.radians(-12))
    def velvet(nt,b): b.inputs['Base Color'].default_value=(.05,.005,.012,1); b.inputs['Roughness'].default_value=.7; b.inputs['Sheen Weight'].default_value=1; b.inputs['Sheen Tint'].default_value=(1,.4,.5,1)
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,1.25,.9)); hb=bpy.context.object; hb.scale=(4,.15,2); hb.data.materials.append(mat('velvet',velvet)); hb.modifiers.new('b','BEVEL').width=.05
    for i in range(-5,6):
        for j in range(3):   # tufting buttons
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.03,location=(i*.36+(j%2)*.18,1.17,.45+j*.36)); bpy.context.object.data.materials.append(mat('velvet',velvet))   # lying flat, head up on the pillow
    area((-1.6,-1.2,1.8),(0,0,.4),(1,.72,.45),55,.6)     # warm bedside lamp
    area((1.8,.6,1.0),(0,0,.5),(1,.35,.6),35,.8)       # pink rim
    area((0,-3,2.5),(0,0,0),(.6,.65,1),4,3)
    co.location=(-.25,-3.3,1.25); cam.lens=52; tgt=(-.05,.2,.45)
else:
    sheet(-6.5,1.6,-1.8,1.8,0,300,90,.1,7)
    if LAYER:
        # nightstand corner at the right edge: walnut top, a lamp base's warm pool of light, a glass of water, one blue pill
        def wood(nt,b): b.inputs['Base Color'].default_value=(.09,.035,.015,1); b.inputs['Roughness'].default_value=.45; b.inputs['Coat Weight'].default_value=.15; b.inputs['Coat Roughness'].default_value=.3
        bpy.ops.mesh.primitive_cube_add(size=1,location=(1.05,0,.32)); t=bpy.context.object; t.scale=(1.1,2.2,.06); t.data.materials.append(mat('wood',wood)); t.modifiers.new('b','BEVEL').width=.02
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.1,location=(.78,-.38,.38)); pl=bpy.context.object; pl.scale=(1.4,.8,.4); pl.rotation_euler.z=math.radians(35)
        pl.data.materials.append(mat('pill',solid((.03,.12,.75),.25))); bpy.ops.object.shade_smooth()
    area((1.6,.9,1.4),(.8,0,.3),(1,.66,.38),70,.5)        # the lamp, just off frame right
    area((-4,-1.5,2.0),(-3,0,0),(1,.35,.55),80,3)         # pink glow over where the title sits
    area((-1,-3,3),(-1,0,0),(.5,.55,1),6,4)
    cam.type='ORTHO'; cam.ortho_scale=7.6; co.location=(-2.2,-.9,6); tgt=(-2.2,0,0)
co.rotation_euler=(Vector(tgt)-co.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
