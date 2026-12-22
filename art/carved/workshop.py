"""Run with blender -b -t 2 -P art/carved/workshop.py from repository root.
Rebuild using -- --replace or export edits using -- --export after your blend path.
Coordinates in the fabrication functions are game X, height, forward.
"""
from pathlib import Path
import bpy as b, bmesh, math, sys, struct, base64, json, random
from mathutils import Vector
from math import sin,cos,pi
root=Path.cwd()
models=root/'art/carved/models'
out=root/'public/carved-pieces.js'
def xyz(x,y,z): return Vector((x,-z,y))
def local(v):return (v.x,v.z,-v.y)
def export():
    # Flatten rigid modules independently. Vertex positions are in 1/4096 units.
    data={}
    deps=b.context.evaluated_depsgraph_get()
    for parent in b.data.objects:
        if 'module' not in parent:continue
        buf=bytearray()
        for part in parent.children:
            obj=part.evaluated_get(deps)
            geo=obj.to_mesh()
            geo.calc_loop_triangles()
            mat=parent.matrix_world.inverted()@obj.matrix_world
            for tri in geo.loop_triangles:
                color=geo.materials[tri.material_index].diffuse_color
                rgb=[round(max(0,min(1,c))**(1/2.2)*255) for c in color[:3]]
                buf.extend(bytes(rgb))
                for index in tri.vertices:
                    v=local(mat@geo.vertices[index].co)
                    buf.extend(struct.pack('<hhh',*[round(n*4096) for n in v]))
            obj.to_mesh_clear()
        data[parent['module']]=base64.b64encode(buf).decode()
        print(parent.name,len(buf)//21,'triangles')
    assert set(data)=={'foot','head','ram','stand','arm'}
    out.write_text('// Generated from art/carved/models/painted.blend. One RGB triplet and nine int16 coordinates per triangle.\nexport const pieces='+json.dumps(data,indent=2)+';\n')
if '--export' in sys.argv:
    export()
    sys.exit(0)
if any(models.glob('*.blend')) and '--replace' not in sys.argv:raise RuntimeError('Use --replace to rebuild')
b.ops.wm.read_factory_settings(use_empty=True)
b.context.preferences.filepaths.save_version=0
palette=dict(walnut='7A4028',bark='4B271C',brown='985534',honey='D89036',maple='F4BA69',ivory='FFE2A1',teal='155759',blue='207976',red='BD3526',bright='E65129',shade='842419',black='321E21')
mats={}
def material(name,col):
    mat=b.data.materials.new(name)
    mat.diffuse_color=tuple((n/255)**2.2 for n in bytes.fromhex(col))+(1,)
    if not mat.node_tree: mat.use_nodes=True
    surface=mat.node_tree.nodes.get("Principled BSDF")
    surface.inputs['Base Color'].default_value=mat.diffuse_color
    surface.inputs['Roughness'].default_value=.57
    return mat
clay=material('Linden blank','CAB896')
def module(name,loc):
    global parent
    parent=b.data.objects.new(name,None)
    b.context.scene.collection.objects.link(parent)
    parent.location=xyz(*loc)
    parent['module']=name
    parent.empty_display_size=.2
    return parent
def finish(obj,name,c,bevel=0):
    obj.name=name
    obj.parent=parent
    obj.data.materials.append(clay)
    obj['paint']=c
    if bevel:
        mod=obj.modifiers.new('Knife cut','BEVEL');mod.width=bevel;mod.segments=1;mod.limit_method='ANGLE';mod.angle_limit=.55
    return obj
def box(name,c,x,y,z,w,h,d,bevel=.025,rot=0):
    b.ops.mesh.primitive_cube_add(size=1,location=xyz(x,y,z))
    obj=b.context.object
    obj.scale=(w,d,h)
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    obj.rotation_euler.x=rot
    return finish(obj,name,c,bevel)
def cyl(name,c,x,y,z,r,h,top=1,n=16,rot=0,bevel=.012):
    b.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r*top,depth=h,location=xyz(x,y,z))
    ob=b.context.object;ob.rotation_euler.y=rot
    return finish(ob,name,c,bevel)
def mesh(name,c,vs,faces):
    m=b.data.meshes.new(name)
    m.from_pydata([xyz(*v) for v in vs],[],faces)
    bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(m);bm.free()
    ob=b.data.objects.new(name,m);b.context.scene.collection.objects.link(ob)
    return finish(ob,name,c)
def petal(x,y,z,angle,size,c='ivory'):
    s=size
    vs=[(x+u*cos(angle)+v*sin(angle),y+v*cos(angle)-u*sin(angle),z) for u,v in [(0,0),(-s*.27,.6*s),(-s*.2,.88*s),(0,s),(s*.2,.88*s),(s*.27,.6*s)]]
    obj=mesh('Painted petal',c,vs,[(0,1,2,3,4,5)])
    if obj.data.polygons[0].normal.y>0:obj.data.flip_normals()
def create_hammer():
    stand=module('stand',(-1.65,0,0))
    cyl('Walnut token','walnut',0,.14,0,1.01,.26,.93,24)
    cyl('Gilt lip','honey',0,.12,0,1.025,.09,.99,24)
    cyl('Painted edge','teal',0,.26,0,1,.2,.94,24)
    cyl('Gilt lip','maple',0,.363,0,.945,.053,1,24)
    cyl('Platform','brown',0,.435,0,.87,.119,.96,20)
    for i in range(12):
        a=i*pi/6
        o=box('Inlaid stud','ivory',.986*sin(a),.26,.986*cos(a),.082,.082,.028,0)
        o.rotation_euler=(0,pi/4,-a)
    for side in [-1,1]:
        x=.49*side
        box('Bearing block','teal',x,.805,-.27,.27,.71,.71,.08)
        box('Gilded cheek','honey',x+.123*side,.81,-.27,.054,.7,.73,.024)
        cyl('Pivot bolt','maple',.699*side,1.02,-.27,.154,.15,1,10,pi/2)
        for a in [-.7,0,.7]:petal(x,.586,.089,a,.175)
    cyl('Axle','walnut',0,1.02,-.27,.19,1,1,12,pi/2)
    arm=module('arm',(-1.65,1.02,-.27))
    box('Handle','walnut',0,0,.75,.39,.37,1.52,.04)
    box('Ferrule','honey',0,0,1.05,.425,.417,.11)
    box('Painted mallet','teal',0,0,1.56,1.64,.87,.86,.08)
    for side in [-1,1]:
        box('Maple cap','maple',.94*side,0,1.56,.39,1.03,1,.09)
        box('Gold binding','honey',.77*side,0,1.56,.085,.985,.976,.036)
        box('Gold thread','honey',0,.343*side,1.996,1.51,.055,.018,0)
        for a in [-.64,0,.64]:petal(.397*side,0,2.001,pi/2*side+a,.258)
    for c,w,z in [('ivory',.518,2.005),('blue',.257,2.02)]:
        box('House diamond',c,0,0,z,w,w,.016,0).rotation_euler.y=pi/4
    # Matching mark on upper face at full extension.
    box('House diamond','maple',0,.44,1.56,.413,.02,.413,0).rotation_euler.z=pi/4
    arm.rotation_euler.x=-1.58
    return arm
def horn(sign):
    vs=[];faces=[];sides=7
    for j in range(15):
        a=.25+j*.398
        r=.465-j*.020
        tube=.18-.008*j if j<14 else .015
        for k in range(sides):
            f=2*pi*k/sides
            x=sign*(.47+.022*j+tube*cos(f))
            d=r+tube*sin(f)
            vs.append((x, .065+d*sin(a),.053+d*cos(a)))
            if j:
                i=(j-1)*sides+k;q=(j-1)*sides+(k+1)%sides
                faces.append((i,q,q+sides,i+sides))
    faces.extend([tuple(range(sides)),tuple(range(14*sides,15*sides))])
    mesh('Spiral horn','honey',vs,faces)
def create_ram():
    module('ram',(1.57,0,0))
    box('Barrel','shade',0,.67,-.216,1.07,.855,1.55,.185)
    box('Wool','red',0,.85,-.27,1.159,.75,1.51,.144)
    for side in [-1,1]:
        box('Harness','honey',0,.86,-.25+.41*side,1.204,.8,.093,.043)
        if side==1:box('Back cloth','bright',0,1.242,-.27, .93,.12,.79,.055)
        for i in range(4):
            box('Mountain trim','ivory',side*.587,.78,-.55+i*.192,.024,.079,.302,0,(-1)**i*.8)
    box('Tail','red',0,.833,-1.018,.44,.37,.34,.065,-.39)
    head=module('head',(1.57,.94,.345))
    box('Face','red',0,-.075,.226,.789,.844,.813,.154,.22)
    box('Muzzle','shade',0,-.287,.64,.486,.374,.429,.088,-.3)
    box('Brow','bright',0,.224,.346,.932,.426,.8,.104,.23)
    box('Paint mark','ivory',0,.235,.767,.22,.22,.015,0,.23).rotation_euler.y=pi/4
    for side in [-1,1]:
        box('Eye','ivory',side*.246,-.011,.61,.22,.165,.09,.035).rotation_euler.y=-.37*side
        box('Pupil','black',side*.223,.012,.655,.055,.107,.022,.01)
        box('Nostril','black',side*.139,-.258,.867,.048,.075,.023,0)
        horn(side)
    foot=module('foot',(1.57-.331,.22,-.666))
    box('Fetlock','red',0,.159,0,.341,.46,.384,.037,-.22)
    box('Hoof','black',0,-.106,.058,.317,.223,.356,.036)
    for x,z in [(.331,-.666),(-.331,.35),(.331,.35)]:
        obj=b.data.objects.new('Leg instance',None);b.context.scene.collection.objects.link(obj)
        obj.location=xyz(1.57+x,.22,z)
        for part in foot.children:
            o=part.copy()
            b.context.scene.collection.objects.link(o)
            o.parent=obj
    return head
def save(name):
    b.ops.wm.save_as_mainfile(filepath=str(models/(name+'.blend')),compress=True)
arm=create_hammer();head=create_ram()
b.context.view_layer.update()
save('blank')
for o in b.data.objects:
    if o.type=='MESH':
        o.location*=1.55
        o.location.z+=.4
save('exploded')
for o in b.data.objects:
    if o.type=='MESH':
        o.location.z-=.4
        o.location/=1.55
for name,col in palette.items():mats[name]=material(name,col)
for o in b.data.objects:
    if o.type=='MESH':o.data.materials[0]=mats[o['paint']]
for obj,frames in [(arm,[(1,-1.58),(7,-1.96),(9,-1.96),(12,.245),(14,.22),(23,-1.58)]),(head,[(1,0),(10,.23),(16,-.09),(23,0)])]:
    for f,a in frames:
        obj.rotation_euler.x=a
        obj.keyframe_insert(data_path='rotation_euler',frame=f)
b.context.scene.frame_end=23
b.context.scene.frame_set(1)
save('painted')
export()
