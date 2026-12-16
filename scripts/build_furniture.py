"""The examination station, modelled from scratch: run `python3 furniture.py OUT_DIR` with Blender's bpy module.
Three GLBs, metres, station origin on the floor under the middle of the desk; the candidate sits on the -Y side (+Z in the browser)."""
import bpy, bmesh, sys, os, math, random
from mathutils import Vector, Matrix
OUT = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else sys.argv[1]  # works as `python furniture.py OUT` or `blender --background --python furniture.py -- OUT`
bpy.ops.wm.read_factory_settings(use_empty=True)

def wood_image():
    W, H = 512, 256
    random.seed(7)
    img = bpy.data.images.new("oak", W, H, alpha=False)
    waves = [(random.uniform(0, 6.28), random.uniform(2, 9), random.uniform(.004, .03)) for _ in range(5)]
    streak = [random.uniform(-.06, .06) for _ in range(H)]
    px = []
    for y in range(H):
        for x in range(W):
            d = sum(a * math.sin(f * x / W * 6.28 + p) for p, f, a in waves) * H
            g = math.sin((y + d) * .21) * .045 + math.sin((y + d * 1.7) * .057) * .05 + streak[int(y + d) % H] * .7 + random.uniform(-.018, .018)
            px += [min(1, .75 + g), min(1, .66 + g * .9), min(1, .52 + g * .7), 1.0]
    img.pixels = px
    img.filepath_raw = os.path.join(OUT, "_oak.png"); img.file_format = "PNG"; img.save(); img.pack()
    return img

def mat(name, rgb, rough=.5, metal=0.0, image=None, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if image:
        t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = image
        m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"])
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = 1.0
    return m

oak = mat("oak", (.66, .54, .38), .40, image=wood_image())
white = mat("partition", (.82, .83, .84), .55)
alu = mat("aluminium", (.55, .57, .6), .32, .9)
chrome = mat("chrome", (.80, .82, .85), .13, 1.0)
black = mat("plastic_black", (.018, .018, .02), .42)
fabric = mat("fabric_black", (.022, .022, .026), .9)
leather = mat("cushion", (.015, .015, .016), .6)
keys = mat("keys", (.06, .062, .068), .5)
screen = mat("screen", (.008, .01, .014), .12)
led = mat("led", (.02, .3, .08), .4, emit=(.05, .8, .2))

def finish(o, m, bevel=0.0, segs=2, smooth=True):
    o.data.materials.append(m)
    if bevel:
        md = o.modifiers.new("b", "BEVEL"); md.width = bevel; md.segments = segs; md.limit_method = "ANGLE"
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier="b")
    if smooth:
        o.data.shade_auto_smooth() if hasattr(o.data, "shade_auto_smooth") else None
        for p in o.data.polygons: p.use_smooth = True
        try: o.data.set_sharp_from_angle(angle=math.radians(40))
        except AttributeError: pass
    return o

def box(size, at, m, bevel=0.0, rot=(0, 0, 0), segs=2, smooth=True):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object; o.data.transform(Matrix.Diagonal((*size, 1)))
    o.location = at; o.rotation_euler = rot
    return finish(o, m, bevel, segs, smooth)

def cyl(r, depth, at, m, rot=(0, 0, 0), verts=24, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, vertices=verts)
    o = bpy.context.object; o.location = at; o.rotation_euler = rot
    return finish(o, m, bevel)

def tube(points, r, m, res=8):
    cu = bpy.data.curves.new("c", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 3; cu.resolution_u = res; cu.use_fill_caps = True
    sp = cu.splines.new("BEZIER"); sp.bezier_points.add(len(points) - 1)
    for p, c in zip(sp.bezier_points, points):
        p.co = c; p.handle_left_type = p.handle_right_type = "AUTO"
    o = bpy.data.objects.new("t", cu); bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    return finish(bpy.context.object, m)

def join(name, parts, origin=(0, 0, 0)):
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1: bpy.ops.object.join()
    o = bpy.context.object; o.name = name; o.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.context.scene.cursor.location = origin; bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    return o

# ---- desk: oak top on two aluminium-framed legs, a cable tray behind
top = box((1.24, .66, .032), (0, 0, .734), oak, .006)
uv = top.data.uv_layers.active.data
for p in top.data.polygons:
    for li in p.loop_indices:
        v = top.data.vertices[top.data.loops[li].vertex_index].co
        uv[li].uv = ((v.x + .62) / 1.24, (v.y + .33) / .66)
desk = [top]
for x in (-.57, .57):
    desk += [box((.04, .05, .715), (x, y, .36), alu, .006) for y in (-.27, .27)]
    desk += [box((.045, .62, .03), (x, 0, .015), alu, .006), box((.04, .55, .04), (x, 0, .70), alu, .004)]
desk.append(box((1.1, .09, .02), (0, .24, .63), black, .003))
join("desk", desk)

# ---- privacy partition: one white rounded side panel (the divider), like the exam centre's numbered boards
part = [box((.03, .64, .54), (-.605, 0, 1.03), white, .045, segs=6)]
part.append(box((.05, .60, .022), (-.605, 0, .758), alu, .004))   # a clip resting on the desk edge
join("partition", part)

# ---- monitor: 24 inch, thin bezel
mon = [box((.56, .022, .335), (0, .20, 1.085), black, .006), box((.20, .17, .012), (0, .20, .756), black, .004),
       box((.055, .03, .17), (0, .225, .845), black, .006), box((.008, .003, .004), (.255, .187, .925), led)]
join("monitor", mon)
face = box((.536, .002, .308), (0, .1875, 1.09), screen, smooth=False)
uv = face.data.uv_layers.active.data
for p in face.data.polygons:
    for li in p.loop_indices:
        v = face.data.vertices[face.data.loops[li].vertex_index].co
        uv[li].uv = (v.x / .536 + .5, v.z / .308 + .5)
join("screen", [face])

# ---- keyboard with real keys, and a mouse on a mat
kb = [box((.43, .145, .016), (-.04, -.12, .758), black, .005)]
rows = [(14, .026), (14, .026), (13, .028), (12, .030)]
for r, (n, _) in enumerate(rows):
    y = -.068 - r * .0265
    w = .41 / n
    for i in range(n):
        kb.append(box((w - .005, .021, .008), (-.245 + w * (i + .5), y, .769), keys, .0018, segs=1))
for x, w in ((-.215, .05), (-.155, .05), (-.04, .17), (.075, .05), (.135, .05)):
    kb.append(box((w, .021, .008), (x, -.175, .769), keys, .0018, segs=1))
join("keyboard", kb)
mat_pad = box((.22, .19, .004), (.33, -.12, .752), fabric, .001)
bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=1)
m_ = bpy.context.object; m_.data.transform(Matrix.Diagonal((.031, .056, .028, 1)))
bm = bmesh.new(); bm.from_mesh(m_.data)
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, -.004), plane_no=(0, 0, 1), clear_inner=True)
bmesh.ops.holes_fill(bm, edges=bm.edges[:]); bm.to_mesh(m_.data); bm.free()
m_.location = (.33, -.12, .759); finish(m_, black)
join("mouse", [mat_pad, m_, cyl(.004, .012, (.33, -.092, .784), alu, (0, math.pi / 2, 0), 12),
               tube([(.33, -.064, .762), (.34, .04, .755), (.24, .18, .752), (.20, .34, .752)], .0022, black)])

# ---- headphones: band, two cups, cushions. "headset" is centred between the ears, for a head; "headphones" rests on the desk
def headset(name, at, rot, width=.092):
    c = Vector((0, 0, 0))
    band = [(-width, 0, .01), (-width * .93, 0, .085), (-width * .55, 0, .128), (0, 0, .142), (width * .55, 0, .128), (width * .93, 0, .085), (width, 0, .01)]
    parts = [tube(band, .0085, black, 10), tube([(x, 0, z - .006) for x, _, z in band[2:5]], .011, leather)]
    for s in (-1, 1):
        parts += [cyl(.043, .03, (s * (width + .004), 0, -.008), black, (0, math.pi / 2, 0), 32, .008),
                  cyl(.04, .022, (s * (width - .018), 0, -.008), leather, (0, math.pi / 2, 0), 32, .009),
                  cyl(.026, .004, (s * (width + .021), 0, -.008), alu, (0, math.pi / 2, 0), 32, .001),
                  tube([(s * width, 0, .012), (s * (width + .014), 0, .0), (s * (width + .006), 0, -.02)], .005, alu)]
    o = join(name, parts)
    o.location = at; o.rotation_euler = rot
    return o

headset("headset", (0, 0, 0), (0, 0, 0))
h = headset("headphones", (-.40, -.09, .80), (math.radians(90), 0, math.radians(28)))
bpy.ops.object.select_all(action="DESELECT"); h.select_set(True); bpy.context.view_layer.objects.active = h
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

# ---- cantilever visitor chair: chrome sled frame, padded black seat and back; origin on the floor under the seat
ch = []
def rounded(size, at, m, bevel, rot=(0, 0, 0)):
    return box(size, at, m, bevel, rot, segs=5)
ch.append(rounded((.47, .45, .07), (0, .01, .455), leather, .03))                                 # seat pan
ch.append(rounded((.46, .07, .46), (0, -.225, .80), leather, .03, rot=(math.radians(-9), 0, 0)))  # backrest, reclined a little
for s in (-1, 1):
    x = s * .225
    frame = [(x, -.215, .99), (x, -.235, .64), (x, -.225, .47), (x, .02, .445), (x, .225, .45),
             (x, .35, .29), (x, .37, .05), (x, 0, .035), (x, -.30, .04)]            # back upright -> seat -> cantilever spring -> floor runner
    ch.append(tube(frame, .016, chrome, res=12))
ch.append(cyl(.015, .45, (0, .35, .055), chrome, (0, math.pi / 2, 0), 20))    # front cross-tube
ch.append(cyl(.015, .45, (0, -.29, .045), chrome, (0, math.pi / 2, 0), 20))   # rear cross-tube
ch.append(cyl(.015, .45, (0, .02, .44), chrome, (0, math.pi / 2, 0), 20))     # under-seat cross-tube
for s in (-1, 1):
    for y in (.37, -.30):
        ch.append(cyl(.019, .018, (s * .225, y, .012), black, verts=12))      # floor glides
join("chair", ch)

GROUPS = {"furniture/station.glb": ["desk", "partition", "chair"], "computers/computer.glb": ["monitor", "screen", "keyboard", "mouse"],
          "headphones/headphones.glb": ["headphones", "headset"]}
for path, names in GROUPS.items():
    bpy.ops.object.select_all(action="DESELECT")
    for n in names: bpy.data.objects[n].select_set(True)
    os.makedirs(os.path.dirname(os.path.join(OUT, path)), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, path), export_format="GLB", use_selection=True, export_yup=True, export_apply=True,
                              export_image_format="WEBP", export_image_quality=80, export_animations=False)
    print("DONE", path, os.path.getsize(os.path.join(OUT, path)) // 1024, "KB")
os.remove(os.path.join(OUT, "_oak.png"))

# ---- a preview, to look at
if os.environ.get("PREVIEW"):
    bpy.data.objects["chair"].location = (0, -.62, 0)
    bpy.data.objects["headset"].location = (.42, .05, .755)
    sc = bpy.context.scene
    cam = bpy.data.cameras.new("c"); cam.lens = 45; co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co)
    co.location = (1.45, -2.2, 1.85); co.rotation_euler = (Vector((0, -.1, .75)) - co.location).to_track_quat("-Z", "Y").to_euler(); sc.camera = co
    for loc, e in (((1, -1.5, 2.6), 60), ((-1.6, -.4, 2.0), 25)):
        l = bpy.data.lights.new("a", "AREA"); l.energy = e; l.size = 1.2; lo = bpy.data.objects.new("a", l); sc.collection.objects.link(lo)
        lo.location = loc; lo.rotation_euler = (Vector((0, 0, .7)) - lo.location).to_track_quat("-Z", "Y").to_euler()
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.35, .36, .38, 1)
    sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.render.resolution_x = 1100; sc.render.resolution_y = 800
    sc.render.filepath = os.environ["PREVIEW"]; bpy.ops.render.render(write_still=True)
