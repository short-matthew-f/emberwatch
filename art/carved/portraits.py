"""Render the six posed game models. Blender background mode, -- --proof for drafts."""
import sys
from pathlib import Path
import bpy as b
import bmesh
from mathutils import Vector

base = Path(__file__).resolve().parent
proof = "--proof" in sys.argv
out = Path.cwd()/"scratch/identity/portraits" if proof else base/"review/portraits"
out.mkdir(parents=True,exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=str(base/"models/Portraits.glb"))
s = b.context.scene
roots=sorted([o for o in s.objects if o.parent is None],key=lambda o:o.location.x)
assert len(roots)==6
# Split normals in the GLB are welded for a tiny highlight along cut edges.
seen=set()
for o in list(s.objects):
    if o.type!='MESH':continue
    if o.data not in seen:
        seen.add(o.data)
        bm=bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.remove_doubles(bm, verts=list(bm.verts),dist=.0001)
        bm.to_mesh(o.data)
        bm.free()
        o.data.update()
    bevel=o.modifiers.new("Cut edge","BEVEL")
    bevel.width=.042
    bevel.segments=2
    bevel.limit_method="ANGLE"
    bevel.angle_limit=.28
    bevel.harden_normals=True
    normal=o.modifiers.new("Broad planes","WEIGHTED_NORMAL")
    normal.keep_sharp=True
for mat in b.data.materials:
    if not mat.node_tree: continue
    nodes,links=mat.node_tree.nodes,mat.node_tree.links
    shader=next((n for n in nodes if n.type=="BSDF_PRINCIPLED"),None)
    if not shader:continue
    color=list(shader.inputs['Base Color'].default_value)
    coord=nodes.new("ShaderNodeTexCoord")
    scale=nodes.new('ShaderNodeVectorMath')
    scale.operation='MULTIPLY'
    scale.inputs[1].default_value=(3.2,3.2,24)
    links.new(coord.outputs['Generated'],scale.inputs[0])
    wood=nodes.new("ShaderNodeTexNoise")
    wood.inputs['Scale'].default_value=2.7
    wood.inputs['Detail'].default_value=2
    wood.inputs['Roughness'].default_value=.61
    links.new(scale.outputs[0],wood.inputs['Vector'])
    stain=nodes.new('ShaderNodeValToRGB')
    for ix,amount in enumerate([.72,1.14]):
        point=stain.color_ramp.elements[ix]
        point.position=[.27,.73][ix]
        point.color=[min(1,c*amount) for c in color[:3]]+[1]
    links.new(wood.outputs['Fac'],stain.inputs['Fac'])
    # Preserve painted vertex colors on the new carved profiles.
    paint=shader.inputs['Base Color']
    if paint.is_linked:
        tint=nodes.new("ShaderNodeMixRGB")
        tint.blend_type='MULTIPLY'
        tint.inputs[0].default_value=1
        links.new(paint.links[0].from_socket,tint.inputs[1])
        links.new(stain.outputs[0],tint.inputs[2])
        links.new(tint.outputs[0],paint)
    else:
        links.new(stain.outputs[0],paint)
    shader.inputs['Roughness'].default_value=.55
s.render.engine="CYCLES"
s.cycles.samples=4 if proof else 18
s.cycles.max_bounces=4
s.cycles.use_denoising=True
s.render.film_transparent=True
s.render.resolution_x=s.render.resolution_y=320 if proof else 768
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode="RGBA"
s.world=b.data.worlds.new("Softbox")
s.world.color=(.43,.42,.49)
s.view_settings.view_transform="AgX"
s.view_settings.look="AgX - Medium High Contrast"
def aim(o,at):
    o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
for i,root in enumerate(roots):
    x=10*i
    for (dx,y,z),power,width,color in [
        ((-3,-4,6),460,3.4,(1,.83,.61)),
        ((3,-3,3),190,3.2,(.77,.86,1)),
        ((2,2,5),650,2.4,(1,.82,.51))]:
        b.ops.object.light_add(type="AREA",location=(x+dx,y,z))
        light=b.context.object
        light.data.energy=power
        light.data.size=width
        light.data.color=color
        aim(light,(x,0,1.52))
    cx=x+[.16,-.119,.11,-.03,.03,.13][i]
    z=[1.45,1.61,1.65,1.76,1.69,1.49][i]
    b.ops.object.camera_add(location=(cx,-10,z+1.33))
    cam=s.camera=b.context.object
    cam.name=root.name+" studio"
    cam.data.type="ORTHO"
    cam.data.ortho_scale=[3.92,4.24,4.12,4.08,4.04,3.76][i]
    aim(cam,(cx,0,z))
for i,root in enumerate(roots):
    s.camera=b.data.objects[root.name+" studio"]
    s.render.filepath=str(out/(str(i)+".png"))
    b.ops.render.render(write_still=True)
if not proof:
    target=base/'models/Portraits.blend'
    if target.exists() and '--replace' not in sys.argv:
        raise FileExistsError(f'Preserving {target}. Pass -- --replace to replace the studio.')
    b.context.preferences.filepaths.save_version=0
    b.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
