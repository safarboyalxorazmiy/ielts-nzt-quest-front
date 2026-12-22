"""Microsoft Rocketbox avatars (MIT) -> compact GLB, and their seated motion capture -> one GLB per sex (skeleton and clips).

    python3 build_avatars.py SOURCE_DIR OUT_DIR

SOURCE_DIR holds, from https://github.com/microsoft/Microsoft-Rocketbox, a folder per avatar named below with its .fbx and
Textures/*.tga, and the six animation files renamed without ".max" (m_sit_table_breathe_01.fbx ...). Needs: pip install bpy pillow."""
import bpy, sys, os, glob
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(f"{OUT}/characters", exist_ok=True); os.makedirs(f"{OUT}/animations", exist_ok=True)
AVATARS = ["Female_Adult_01","Female_Adult_02","Female_Adult_08","Female_Adult_12","Male_Adult_01","Male_Adult_08","Male_Adult_12","Male_Adult_16",
           "Male_Adult_10"]   # 8: the player's own character
# The people out on the street, dressed for winter: seen from further off, so with smaller textures. STREET=1 builds only these.
WALKERS = ["Female_Adult_04","Female_Adult_07","Female_Adult_15","Female_Adult_06","Male_Adult_03","Male_Adult_07","Male_Adult_17","Male_Adult_05"]
STREET = bool(os.environ.get("STREET")); KIND = "walker" if STREET else "avatar"; SIZE = 512 if STREET else 1024
if STREET: AVATARS = WALKERS
ONLY = os.environ.get("ONLY")   # ONLY=8: build that one avatar and no animation

def tex(folder, suffix, size, alpha=False):
    hits = glob.glob(f"{folder}/*_{suffix}.tga")
    if not hits: return None
    im = Image.open(hits[0]).convert("RGBA" if alpha else "RGB")
    im.thumbnail((size, size), Image.LANCZOS)
    p = hits[0][:-4] + f"_{size}.png"; im.save(p); return p

def material(mat, color, normal, alpha, rough):
    mat.use_nodes = True
    nt = mat.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial"); b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(b.outputs[0], out.inputs[0])
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = 0.0
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(color)
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    if alpha: nt.links.new(t.outputs["Alpha"], b.inputs["Alpha"])
    if normal:
        n = nt.nodes.new("ShaderNodeTexImage"); n.image = bpy.data.images.load(normal); n.image.colorspace_settings.name = "Non-Color"
        m = nt.nodes.new("ShaderNodeNormalMap"); nt.links.new(n.outputs["Color"], m.inputs["Color"]); nt.links.new(m.outputs[0], b.inputs["Normal"])
    mat.use_backface_culling = not alpha

def export(path, anim):
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_image_format="WEBP", export_image_quality=82,
        export_animations=anim, export_animation_mode="ACTIVE_ACTIONS", export_morph=False, export_tangents=False,
        export_yup=True, export_apply=False, export_optimize_animation_size=True)

for i, name in enumerate(AVATARS if not os.environ.get('ANIM_ONLY') else []):
    if ONLY and i != int(ONLY): continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    folder = f"{SRC}/{name}"
    bpy.ops.import_scene.fbx(filepath=f"{folder}/{name}.fbx", use_anim=False)
    body_c, body_n = tex(folder,"body_color",SIZE), tex(folder,"body_normal",SIZE//2 if STREET else 512)
    head_c, head_n = tex(folder,"head_color",SIZE), tex(folder,"head_normal",SIZE//2 if STREET else 512)
    hair = tex(folder,"opacity_color",512,True)
    for m in bpy.data.materials:
        low = m.name.lower()
        if "opacity" in low: material(m, hair, None, True, 0.75)
        elif "head" in low: material(m, head_c, head_n, False, 0.6)
        elif "body" in low: material(m, body_c, body_n, False, 0.8)
    for o in list(bpy.data.objects):
        if o.type == "EMPTY": bpy.data.objects.remove(o)
    export(f"{OUT}/characters/{KIND}-{i}.glb", False)
    print("DONE", name, os.path.getsize(f"{OUT}/characters/{KIND}-{i}.glb")//1024, "KB")

for g in "" if ONLY or STREET else "mf":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 30
    arm = None; clips = []
    for clip, src in (("breathe","sit_table_breathe_01"),("neutral","sit_table_idle_neutral_01"),("look","sit_table_idle_look_around")):
        before_o, before_a = set(bpy.data.objects), set(bpy.data.actions)
        bpy.ops.import_scene.fbx(filepath=f"{SRC}/{g}_{src}.fbx", use_anim=True, ignore_leaf_bones=False)
        new = set(bpy.data.objects) - before_o
        a = [o for o in new if o.type == "ARMATURE"][0]
        act = a.animation_data.action; slot = a.animation_data.action_slot
        act.name = clip; clips.append((act, slot))
        if arm is None:
            arm = a
            for o in new - {a}: bpy.data.objects.remove(o)
        else:
            for o in new: bpy.data.objects.remove(o)
    arm.name = "Bip01"
    FACE = ("Eye","Jaw","Lip","Tongue","Mouth","Masseter","Caninus","Cheek","Brow","Nose","Nub")
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    for b in list(arm.data.edit_bones):
        if any(k in b.name for k in FACE): arm.data.edit_bones.remove(b)
    bpy.ops.object.mode_set(mode="OBJECT")
    ad = arm.animation_data
    ad.action = None
    for act, slot in clips:
        tr = ad.nla_tracks.new(); tr.name = act.name
        st = tr.strips.new(act.name, 1, act); st.name = act.name
        if st.action_slot is None: st.action_slot = act.slots[0]
    for a in list(bpy.data.actions):
        if a not in [c[0] for c in clips]: bpy.data.actions.remove(a)
    bpy.ops.export_scene.gltf(filepath=f"{OUT}/animations/sit-{g}.glb", export_format="GLB", export_animations=True,
        export_animation_mode="NLA_TRACKS", export_force_sampling=True, export_frame_step=2, export_optimize_animation_size=True)
    print("DONE anim", g, os.path.getsize(f"{OUT}/animations/sit-{g}.glb")//1024, "KB")
