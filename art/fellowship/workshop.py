"""Build editable stages from the runtime kit. Run from the repository root."""
import json
import math
from pathlib import Path

import bpy

directory = Path(__file__).resolve().parent
parts = json.loads(Path("scratch/fellowship/parts.json").read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 24
scene.frame_end = 48
scene.unit_settings.system = 'NONE'
scene.view_settings.view_transform = "Standard"
meshes = {}
for name, part in parts["shapes"].items():
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(part["vertices"], [], part["faces"])
    mesh.validate()
    mesh.update()
    mesh.materials.append(None)
    meshes[name] = mesh

def finish(rgb):
    name = "Paint " + "".join(f"{round(v**(1/2.2)*255):02x}" for v in rgb)
    mat = bpy.data.materials.get(name)
    if not mat:
        mat = bpy.data.materials.new(name)
        mat.diffuse_color = (*rgb, 1)
        mat.roughness = 0.59
    return mat

def add(part, parent, collection, stage):
    name = part["name"] or part.get("shape", "Join")
    obj = bpy.data.objects.new(name, meshes.get(part.get("shape")))
    collection.objects.link(obj)
    obj.parent = parent
    obj.rotation_mode = 'ZYX'
    obj.location = part["position"]
    obj.rotation_euler = part["rotation"]
    obj.scale = part["scale"]
    if not parent:
        obj.name = "Y up to Z up"
        obj.rotation_euler.x = math.pi/2
    if obj.type == "MESH":
        obj.material_slots[0].link = "OBJECT"
        obj.material_slots[0].material = finish([.76,.65,.46] if stage == 0 else part["color"])
    else:
        obj.empty_display_size = .13
    if stage == 1:
        if name in ("West turret", "East turret"):
            obj.location.x *= 1.65
        if name == "Mast":
            obj.location.y += 2.2
        if name == "Orchard cottage":
            obj.location.x -= 1.65
        if name == "River lamps":
            obj.location.x += 1.65
        if obj.type == "MESH" and name.startswith("Turning"):
            obj.location.y *= 1.38
    if stage == 2 and name == "Pennant hinge":
        for f in range(1,50,3):
            t = 2*math.pi*(f-1)/48
            obj.rotation_euler.y = .19*math.sin(t)
            obj.rotation_euler.z = .09*math.cos(2*t)
            obj.keyframe_insert(data_path="rotation_euler", frame=f)
    for child in part["children"]:
        add(child, obj, collection, stage)

for stage, name in enumerate(["01 · Clay", "02 · Exploded", "03 · Painted"]):
    col = bpy.data.collections.new(name)
    scene.collection.children.link(col)
    add(parts["root"], None, col, stage)
    col.hide_viewport = col.hide_render = stage != 2

bpy.ops.object.camera_add(location=(0,-32,41))
scene.camera = bpy.context.object
scene.camera.rotation_euler.x = math.atan2(30,40)
scene.camera.data.type = 'ORTHO'
scene.camera.data.ortho_scale = 26
bpy.ops.object.light_add(type='SUN', rotation=(0.46,-0.62,-0.3))
bpy.context.object.data.energy = 2
scene.world = bpy.data.worlds.new("Studio")
scene.world.color = (.4,.38,.35)
scene.frame_set(1)
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        view = area.spaces.active
        view.region_3d.view_perspective = 'CAMERA'
        view.shading.color_type = 'MATERIAL'
        view.overlay.show_overlays = False
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(directory / "Emberfall.blend"), compress=True)
