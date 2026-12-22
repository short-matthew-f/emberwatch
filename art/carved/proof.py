"""Render the saved models from the front and side without saving scene changes."""
from pathlib import Path
import bpy as b
from mathutils import Vector

scene = b.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 10
scene.cycles.use_denoising = True
scene.render.resolution_x = 1120
scene.render.resolution_y = 560
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.world = b.data.worlds.new('Studio')
scene.world.color = (.41, .43, .5)
scene.view_settings.view_transform = 'Standard'


def aim(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat('-Z', 'Y').to_euler()


b.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.018))
floor = b.data.materials.new('Linen')
floor.diffuse_color = (.57, .48, .36, 1)
if not floor.node_tree:
    floor.use_nodes = True
floor.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = floor.diffuse_color
b.context.object.data.materials.append(floor)
for loc, power, size in [((-3, -5, 7), 410, 5), ((3, 2, 6), 270, 3)]:
    b.ops.object.light_add(type='AREA', location=loc)
    lamp = b.context.object
    lamp.data.energy = power
    lamp.data.size = size
    aim(lamp, (0, 0, .8))

b.ops.object.camera_add(location=(4.8, -10, 6.7))
camera = scene.camera = b.context.object
camera.data.type = 'ORTHO'
camera.data.ortho_scale = 9.1
aim(camera, (0, 0, 1.63))
scene.render.filepath = str(Path.cwd()/'art/carved/review'/(Path(b.data.filepath).stem+'.png'))
b.ops.render.render(write_still=True)
