"""Smooths J-Toastie's "Cat" (CC BY 3.0), shortens its muzzle and broadens its cheeks: blender -b -P scripts/build_cat.py -- original.glb cat.glb"""
import bpy,sys
src,out=sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
o=[x for x in bpy.context.scene.objects if x.type=='MESH' and len(x.data.vertices)>500][0]; me=o.data
img=[i for i in bpy.data.images if i.size[0]>0][0]; w,h=img.size; px=list(img.pixels); uv=me.uv_layers[0].data
pink=[0.0]*len(me.vertices)
for l in me.loops:
    u,v=uv[l.index].uv; i=(min(h-1,int((v%1)*h))*w+min(w-1,int((u%1)*w)))*4; r,g,b=px[i:i+3]
    if r-g>.12 and r>.2: pink[l.vertex_index]=1.0
c=me.color_attributes.new('Color','FLOAT_COLOR','POINT')
for i,p in enumerate(pink): c.data[i].color=(p,0,0,1)
bpy.context.view_layer.objects.active=o; o.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-6); bpy.ops.mesh.tris_convert_to_quads(); bpy.ops.object.mode_set(mode='OBJECT')
while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
m=o.modifiers.new('s','SUBSURF'); m.levels=1; bpy.ops.object.modifier_move_to_index(modifier='s',index=0); bpy.ops.object.modifier_apply(modifier='s')

import bmesh; from mathutils import Vector; from mathutils.bvhtree import BVHTree
bm=bmesh.new(); bm.from_mesh(o.data); W=o.matrix_world.copy(); bm.transform(W); print('PARTS world',[[round(f(v.co[i] for v in bm.verts),2) for i in range(3)] for f in (min,max)])
# the nose is a loose piece: it is drawn in code
seen=set(); parts=[]
for v in bm.verts:
    if v in seen: continue
    st=[v]; c=[]; seen.add(v)
    while st:
        q=st.pop(); c.append(q)
        for e in q.link_edges:
            w=e.other_vert(q)
            if w not in seen: seen.add(w); st.append(w)
    parts.append(c)
print('PARTS',[(len(c),[round(min(v.co[i] for v in c),2) for i in range(3)]) for c in parts])
for c in parts:
    if len(c)<120 and min(v.co.x for v in c)>1.2: bmesh.ops.delete(bm,geom=c,context='VERTS')
for c in parts:   # the ears, a little larger
    if 300<len(c)<450:
        s_=1 if sum(v.co.y for v in c)>0 else -1
        for v in c: v.co=(.8+(v.co.x-.8)*1.1, s_*.3+(v.co.y-s_*.3)*1.12, 3.5+(v.co.z-3.5)*1.32)
def sm(a,b,x): t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
for v in bm.verts:
    x,y,z=v.co
    h=sm(2.55,2.95,z)*sm(.1,.45,x)           # how much of the head this is
    if h>0:
        m=sm(1.0,1.5,x)
        if x>1.02: x=1.02+(x-1.02)*(1-.52*h)  # a short muzzle
        y*=1+h*(.16*(1-m)+.12*m)*(1 if z<3.6 else .3)
        z+=h*m*.05
    if z<1.35 and abs(y)>.02: y*=1+.0; 
    leg=1-sm(.9,1.5,z)
    if leg>0:
        s_=1 if y>0 else -1; cx=.9 if x>0 else (-.62); c=.30*s_
        y=c+(y-c)*(1+.22*leg); 
    v.co=(x,y,z)
bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if v.co.x>.9 and v.co.z>2.9],factor=.4,use_axis_x=True,use_axis_y=True,use_axis_z=True)
T=BVHTree.FromBMesh(bm); bm.transform(W.inverted()); bm.to_mesh(o.data)
for n,y,z in [('eye',.24,3.47),('eye',.27,3.5),('eye',.24,3.55),('nose',0,3.3),('nose',0,3.22),('mouth',0,3.12),('cheek',.18,3.2)]:
    r=T.ray_cast(Vector((5,y,z)),Vector((-1,0,0))); print('HIT',n,y,z,[round(q,3) for q in (r[0] or [])],[round(q,2) for q in (r[1] or [])])
for p in o.data.polygons: p.use_smooth=True
o.data.materials.clear(); mat=bpy.data.materials.new('coat'); o.data.materials.append(mat)
print('VERTS',len(o.data.vertices),'POLYS',len(o.data.polygons),'pink',sum(1 for x in o.data.color_attributes[0].data if x.color[0]>.5))
bpy.context.scene.frame_set(0)
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_animations=False,export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_yup=True,export_skins=True)
