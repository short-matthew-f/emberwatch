"""Import the in-game model collection into a clean, editable Blender scene.

Use Blender background mode from the repository root. Only the catalog
poses are imported. The motion system in public/ drives the live models.
"""
from pathlib import Path
import sys
import bpy

folder = Path(__file__).resolve().parent / "models"
target = folder / "Kingdom.blend"
if target.exists() and "--replace" not in sys.argv:
    raise FileExistsError(f"Preserving {target}. Pass -- --replace to regenerate.")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(folder / "Kingdom.glb"))
scene = bpy.context.scene
roots = [obj for obj in scene.objects if obj.parent is None]
if len(roots) != 57:
    raise RuntimeError(f"Expected 57 assemblies, found {len(roots)}")
for name, start, end in [
    ("Heroes and defenses", 0, 6), ("Invaders", 6, 8), ("Bosses", 8, 10)
]:
    collection = bpy.data.collections.new(name)
    scene.collection.children.link(collection)
    for root in roots:
        row = round(-root.location.y / 10)
        if start <= row < end:
            for part in [root, *root.children_recursive]:
                for old in list(part.users_collection):
                    old.objects.unlink(part)
                collection.objects.link(part)
                if part.type == "EMPTY":
                    part.empty_display_size = .12
bpy.ops.object.select_all(action="DESELECT")
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.shading.color_type = "MATERIAL"
            space.overlay.show_extras = False
            space.region_3d.view_location = (25, -45, 1)
            space.region_3d.view_distance = 77
scene.unit_settings.system = "METRIC"
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(target), compress=True)
bpy.ops.wm.open_mainfile(filepath=str(target))
assert sum(obj.parent is None for obj in bpy.context.scene.objects) == 57
print("Verified 57 assemblies after reopening the catalog")
