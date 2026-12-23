# Shared Blender scene setup for emblem renders: cycles, transparent, AgX, shadow catcher, 3-point area lights, camera.
import bpy, addon_utils, math
from mathutils import Vector
def setup(SZ,SMP,look='AgX - Medium High Contrast'):
    addon_utils.enable('cycles'); bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SMP; sc.cycles.use_denoising=True
    sc.render.resolution_x=sc.render.resolution_y=SZ; sc.render.film_transparent=True
    sc.view_settings.view_transform='AgX'; sc.view_settings.look=look; return sc
def mat(name,build):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; build(nt,nt.nodes['Principled BSDF']); return m
def solid(col,rough=.5,metal=0,coat=0,trans=0,em=0,sss=0,sheen=0):
    def f(nt,b):
        b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat
        b.inputs['Transmission Weight'].default_value=trans; b.inputs['Sheen Weight'].default_value=sheen
        if em: b.inputs['Emission Color'].default_value=(*col,1); b.inputs['Emission Strength'].default_value=em
        if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Scale'].default_value=.05
    return mat('m',f) if False else f
def area(loc,look,col,pw,size):
    ld=bpy.data.lights.new('l','AREA'); ld.shape='DISK'; ld.color=col; ld.energy=pw; ld.size=size; o=bpy.data.objects.new('l',ld); bpy.context.collection.objects.link(o); o.location=loc; o.visible_camera=False
    o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def lights(target=(0,0,.5),key=400,rim=200,fill=40,rimcol=(.6,.75,1)):
    t=Vector(target); area(t+Vector((-2.2,-2.6,3)),t,(1,.93,.84),key,1.3); area(t+Vector((2.6,1.6,1.4)),t,rimcol,rim,1); area(t+Vector((0,-4,.6)),t,(1,1,1),fill,3)
def world(col=(.06,.06,.07),strength=1):
    sc=bpy.context.scene; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(*col,1); b.inputs[1].default_value=strength
def shadow(r=1.4,loc=(0,0,0)):
    bpy.ops.mesh.primitive_circle_add(radius=r,fill_type='NGON',location=loc); o=bpy.context.object; o.is_shadow_catcher=True; o.visible_glossy=False
def camera(loc,target,lens=58):
    sc=bpy.context.scene; cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); bpy.context.collection.objects.link(co); sc.camera=co
    co.location=loc; cam.lens=lens; co.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return co
def render(out): bpy.context.scene.render.filepath=out; bpy.ops.render.render(write_still=True)
