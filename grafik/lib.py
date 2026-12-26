import bpy, math, sys
from mathutils import Vector
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
def reset(res=1024,samples=96,w=None,h=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=samples; s.cycles.use_denoising=True
    s.cycles.max_bounces=6; s.render.resolution_x=w or res; s.render.resolution_y=h or res
    s.view_settings.view_transform='Standard'
    wd=bpy.data.worlds.new('w'); s.world=wd; wd.use_nodes=True
    return s
def world(col,st):
    b=next(n for n in bpy.context.scene.world.node_tree.nodes if n.type=='BACKGROUND'); b.inputs[0].default_value=lin(col); b.inputs[1].default_value=st
def mat(name,col,rough=.25,metal=0,coat=0,emit=None,es=0,sheen=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=lin(col); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.05
    if emit: b.inputs['Emission Color'].default_value=lin(emit); b.inputs['Emission Strength'].default_value=es
    return m
def smooth(o):
    for p in o.data.polygons: p.use_smooth=True
def add(o,m):
    o.data.materials.append(m); return o
def sphere(loc,r,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=48,radius=r,location=loc); o=bpy.context.object; smooth(o); return add(o,m)
def plane(z,size,m,loc=(0,0)):
    bpy.ops.mesh.primitive_plane_add(size=size,location=(loc[0],loc[1],z)); return add(bpy.context.object,m)
def tube(pts,r,m,cyclic=False,caps=True):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=16; c.resolution_u=6; c.use_fill_caps=caps
    s=c.splines.new('POLY'); s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*q,1)
    s.use_cyclic_u=cyclic; s.use_smooth=True
    o=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(o); c.materials.append(m); return o
def lathe(prof,m,seg=128):
    # profile (radius, along) revolved round local Z
    v=[];f=[];n=len(prof)
    for i in range(seg):
        a=2*math.pi*i/seg
        for r,z in prof: v.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(seg):
        for j in range(n-1):
            a=i*n+j;b=((i+1)%seg)*n+j; f.append((a,b,b+1,a+1))
    me=bpy.data.meshes.new('l'); me.from_pydata(v,[],f); me.update(); o=bpy.data.objects.new('l',me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
    smooth(o); return add(o,m)
def box(dim,loc,m,bevel=.03,seg=5):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.scale=dim; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=seg
        smooth(o)
    return add(o,m)
def area(loc,size,power,col='#ffffff',to=(0,0,0)):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.size=size; l.color=lin(col)[:3]; o=bpy.data.objects.new('a',l); o.location=loc
    o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o); return o
def cam(loc,to,lens=85):
    c=bpy.data.cameras.new('c'); c.lens=lens; o=bpy.data.objects.new('c',c); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o); bpy.context.scene.camera=o; return c
def render(p):
    bpy.context.scene.render.filepath=p; bpy.ops.render.render(write_still=True)
