"""Photographs Poly Haven's "fir_sapling_medium" (CC0), snowed on, from eight sides each: blender -b -P scripts/build_firs.py -- full
Run beside the downloaded fir_sapling_medium/ folder. The 24 pictures are then packed 8 x 3 (512 x 768 each), colours multiplied by alpha, into environment/firs.webp."""
import bpy,sys,math,json
from mathutils import Vector
W=sys.argv[-1]; test=W=='test'
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath='fir_sapling_medium/fir_sapling_medium.gltf')
S=bpy.context.scene
obs=[o for o in S.objects if o.type=='MESH']
roots={}
for o in obs:
    bb=[o.matrix_world@Vector(c) for c in o.bound_box]; lo=[min(p[i] for p in bb) for i in range(3)]; hi=[max(p[i] for p in bb) for i in range(3)]
    print('OBJ',o.name,len(o.data.polygons),[round(x,2) for x in lo],[round(x,2) for x in hi],[m.name for m in o.data.materials])
# snow on whatever faces up
for m in {m for o in obs for m in o.data.materials}:
    nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); L=nt.links; N=nt.nodes.new
    geo=N('ShaderNodeNewGeometry'); sep=N('ShaderNodeSeparateXYZ'); L.new(geo.outputs['True Normal'],sep.inputs[0])
    ab=N('ShaderNodeMath'); ab.operation='ABSOLUTE'; L.new(sep.outputs[2],ab.inputs[0])
    noise=N('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value=5; noise.inputs['Detail'].default_value=4; L.new(geo.outputs['Position'],noise.inputs['Vector'])
    add=N('ShaderNodeMath'); add.operation='MULTIPLY_ADD'; L.new(noise.outputs['Fac'],add.inputs[0]); add.inputs[1].default_value=1.5; L.new(ab.outputs[0],add.inputs[2])
    r=N('ShaderNodeMapRange'); r.inputs[1].default_value=1.0; r.inputs[2].default_value=1.5; L.new(add.outputs[0],r.inputs[0])
    mix=N('ShaderNodeMix'); mix.data_type='RGBA'; L.new(r.outputs[0],mix.inputs[0]); src=b.inputs['Base Color']
    if src.links: L.new(src.links[0].from_socket,mix.inputs[6])
    else: mix.inputs[6].default_value=src.default_value
    mix.inputs[7].default_value=(.93,.95,1,1); L.new(mix.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.9
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.8,.88,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.75
sun=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); sun.data.energy=1.6; sun.data.angle=.5; sun.rotation_euler=(.5,.2,0); S.collection.objects.link(sun)
S.render.engine='CYCLES'; S.cycles.samples=16 if test else 40; S.cycles.use_denoising=False; S.render.film_transparent=True; S.view_settings.view_transform='Standard'; S.cycles.max_bounces=4; S.cycles.transparent_max_bounces=24
try:
    p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='METAL'; p.get_devices(); [setattr(d,'use',True) for d in p.devices]; S.cycles.device='GPU'
except Exception as e: print(e)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera=cam; cam.data.type='ORTHO'
info={}
groups={}
for o in obs: groups.setdefault(o.name.split('_LOD')[0],[]).append(o)
if test: groups=dict(list(groups.items()))
for k,(name,os_) in enumerate(groups.items()):
    for o in obs: o.hide_render=o not in os_
    pts=[o.matrix_world@Vector(c) for o in os_ for c in o.bound_box]
    lo=Vector([min(p[i] for p in pts) for i in range(3)]); hi=Vector([max(p[i] for p in pts) for i in range(3)])
    base=[v.co for o in os_ for v in o.data.vertices if (o.matrix_world@v.co).z<lo.z+.05]
    c=Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,0)); h=hi.z-max(lo.z,-.02); r=max(hi.x-lo.x,hi.y-lo.y)/2*1.12
    info[name]=dict(h=h,w=2*r)
    H=384 if test else 1024; S.render.resolution_y=H; S.render.resolution_x=max(16,round(H*2*r/h)); cam.data.ortho_scale=max(h,2*r)
    for a in range(1 if test else 8):
        t=a*math.pi/4; cam.location=c+Vector((math.sin(t)*20,-math.cos(t)*20,max(lo.z,-.02)+h/2+1.2)); cam.rotation_euler=((c+Vector((0,0,max(lo.z,-.02)+h/2))-cam.location)).to_track_quat('-Z','Y').to_euler()
        S.render.filepath=__import__('os').getcwd()+f'/{W}_{k}_{a}.png'; bpy.ops.render.render(write_still=True)
json.dump(info,open(f'{W}.json','w')); print('INFO',info)
