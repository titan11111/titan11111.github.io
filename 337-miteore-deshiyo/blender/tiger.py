import bpy, math, sys, os
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else '/home/claude/blender/out'
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------- materials ----------
def mat_basic(name, col, rough=0.6, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*col, 1)
        b.inputs['Emission Strength'].default_value = emit
    return m

def mat_fur():
    m = bpy.data.materials.new('fur'); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links
    b = N.get('Principled BSDF'); b.inputs['Roughness'].default_value = 0.75
    tc = N.new('ShaderNodeTexCoord')
    wave = N.new('ShaderNodeTexWave'); wave.wave_type = 'BANDS'; wave.bands_direction = 'X'
    wave.inputs['Scale'].default_value = 1.35; wave.inputs['Distortion'].default_value = 5.5
    wave.inputs['Detail'].default_value = 2.0; wave.inputs['Detail Scale'].default_value = 1.2
    L.new(tc.outputs['Object'], wave.inputs['Vector'])
    ramp = N.new('ShaderNodeValToRGB'); cr = ramp.color_ramp
    cr.elements[0].position = 0.0; cr.elements[0].color = (0.03, 0.02, 0.015, 1)
    cr.elements[1].position = 0.24; cr.elements[1].color = (0.92, 0.36, 0.05, 1)
    e = cr.elements.new(0.20); e.color = (0.03, 0.02, 0.015, 1)
    L.new(wave.outputs['Fac'], ramp.inputs['Fac'])
    # belly / underside white: world-ish Z of object coords
    sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs['Vector'])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -0.62; mr.inputs['From Max'].default_value = -0.38
    mr.inputs['To Min'].default_value = 1.0; mr.inputs['To Max'].default_value = 0.0
    L.new(sep.outputs['Z'], mr.inputs['Value'])
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    L.new(mr.outputs['Result'], mix.inputs['Factor'])
    L.new(ramp.outputs['Color'], mix.inputs['A'])
    mix.inputs['B'].default_value = (0.98, 0.93, 0.85, 1)
    L.new(mix.outputs['Result'], b.inputs['Base Color'])
    return m

FUR = mat_fur()
WHITE = mat_basic('white', (0.98, 0.94, 0.86), 0.8)
BLACK = mat_basic('black', (0.02, 0.015, 0.01), 0.5)
EYE = mat_basic('eye', (1.0, 0.78, 0.08), 0.25, emit=0.4)
NOSE = mat_basic('nose', (0.75, 0.32, 0.38), 0.4)
MOUTH = mat_basic('mouth', (0.35, 0.03, 0.05), 0.6)
TOOTH = mat_basic('tooth', (1, 1, 0.97), 0.3)

def sphere(name, loc, scl, mat, parent=None, seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=loc)
    o = bpy.context.object; o.name = name; o.scale = scl
    bpy.ops.object.shade_smooth(); o.data.materials.append(mat)
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o

def empty(name, loc, parent=None):
    o = bpy.data.objects.new(name, None); sc.collection.objects.link(o); o.location = loc
    if parent: o.parent = parent; o.location = Vector(loc) - parent.location if False else loc
    return o

root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)

def child(o, p=root):
    mw = o.matrix_world.copy(); o.parent = p; o.matrix_world = mw; return o

# body (object-space stripes need each part's own coords; body parts get fur)
body = child(sphere('body', (0.0, 0, 0.98), (1.1, 0.46, 0.42), FUR))
chest = child(sphere('chest', (-0.72, 0, 1.02), (0.55, 0.5, 0.52), FUR))
haunch = child(sphere('haunch', (0.78, 0, 1.02), (0.52, 0.47, 0.5), FUR))
belly = child(sphere('belly', (0.0, 0, 0.8), (0.95, 0.36, 0.2), WHITE))

# head group
head = empty('headpivot', (-1.4, 0, 1.36)); child(head)
hd = sphere('head', (-1.5, 0, 1.4), (0.5, 0.48, 0.44), FUR); child(hd, head)
for sy in (-1, 1):
    ck = sphere('cheek', (-1.78, sy * 0.24, 1.2), (0.24, 0.22, 0.18), WHITE); child(ck, head)
    ear = sphere('ear', (-1.4, sy * 0.32, 1.8), (0.14, 0.07, 0.15), BLACK); child(ear, head)
    eari = sphere('eari', (-1.45, sy * 0.32, 1.78), (0.07, 0.075, 0.08), WHITE); child(eari, head)
muz = sphere('muzzle', (-1.94, 0, 1.26), (0.2, 0.22, 0.14), WHITE); child(muz, head)
nose = sphere('nose', (-2.12, 0, 1.34), (0.06, 0.09, 0.05), NOSE); child(nose, head)
brow = sphere('brow', (-1.93, 0, 1.64), (0.07, 0.05, 0.05), BLACK); child(brow, head)
eyes_open, eyes_shut = [], []
for sy in (-1, 1):
    e = sphere('eye', (-1.95, sy * 0.2, 1.5), (0.07, 0.085, 0.09), EYE); child(e, head); eyes_open.append(e)
    p = sphere('pupil', (-2.015, sy * 0.21, 1.5), (0.02, 0.025, 0.07), BLACK); child(p, head); eyes_open.append(p)
    s = sphere('shut', (-1.99, sy * 0.2, 1.49), (0.04, 0.08, 0.016), BLACK); child(s, head); eyes_shut.append(s)
mouth = sphere('mouth', (-2.0, 0, 1.12), (0.14, 0.16, 0.1), MOUTH); child(mouth, head)
fangs = []
for sy in (-1, 1):
    f = sphere('fang', (-2.1, sy * 0.07, 1.17), (0.02, 0.02, 0.055), TOOTH); child(f, head); fangs.append(f)

# legs: pivot at hip, cylinder down
legs = {}
def leg(name, x, y):
    pv = empty(name, (x, y, 0.95)); child(pv)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.14, depth=0.86, location=(x, y, 0.52))
    c = bpy.context.object; bpy.ops.object.shade_smooth(); c.data.materials.append(FUR); child(c, pv)
    paw = sphere(name + 'paw', (x - 0.05, y, 0.08), (0.17, 0.14, 0.09), WHITE); child(paw, pv)
    legs[name] = pv
for nm, x in (('fl', -0.78), ('fl2', -0.55), ('bl', 0.62), ('bl2', 0.9)):
    leg(nm, x, -0.22 if nm in ('fl', 'bl') else 0.22)

# tail
cu = bpy.data.curves.new('tail', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.075; cu.bevel_resolution = 6
sp = cu.splines.new('BEZIER'); sp.bezier_points.add(2)
pts = [(1.2, 0, 1.1), (1.75, 0, 1.15), (2.05, 0, 1.7)]
for bp, p in zip(sp.bezier_points, pts):
    bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
tail = bpy.data.objects.new('tail', cu); sc.collection.objects.link(tail); tail.data.materials.append(FUR); child(tail)
tip = child(sphere('tip', (2.05, 0, 1.73), (0.09, 0.09, 0.11), BLACK))

# ---------- light / camera / render ----------
cam_d = bpy.data.cameras.new('cam'); cam_d.type = 'ORTHO'; cam_d.ortho_scale = 4.6
cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam)
cam.location = (0.1, -8, 1.05); cam.rotation_euler = (math.radians(90), 0, 0); sc.camera = cam
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 4.2; sun.angle = math.radians(8)
so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so); so.rotation_euler = (math.radians(48), math.radians(-28), math.radians(-35))
fill = bpy.data.lights.new('fill', 'SUN'); fill.energy = 1.0
fo = bpy.data.objects.new('fill', fill); sc.collection.objects.link(fo); fo.rotation_euler = (math.radians(70), math.radians(40), math.radians(160))
rim = bpy.data.lights.new('rim', 'SUN'); rim.energy = 2.6
ro = bpy.data.objects.new('rim', rim); sc.collection.objects.link(ro); ro.rotation_euler = (math.radians(-60), 0, math.radians(20))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.55, 0.58, 0.65, 1)
w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.7

sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 28
try: sc.cycles.use_denoising = True
except Exception: pass
sc.render.film_transparent = True
sc.render.resolution_x = 360; sc.render.resolution_y = 240; sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
try: sc.view_settings.view_transform = 'Standard'
except Exception: pass

def hide(objs, h):
    for o in objs: o.hide_render = h

def pose(name, legs_rot, root_rot=0, head_rot=0, roar=False, happy=False):
    for k, r in legs_rot.items(): legs[k].rotation_euler = (0, math.radians(r), 0)
    root.rotation_euler = (0, math.radians(root_rot), math.radians(30))
    head.rotation_euler = (0, math.radians(head_rot), 0)
    hide([mouth] + fangs, not roar); hide(eyes_shut, not happy); hide(eyes_open, happy)
    sc.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('rendered', name, flush=True)

z = {'fl': 0, 'fl2': 0, 'bl': 0, 'bl2': 0}
which = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
jobs = [
    ('stand', dict(legs_rot=z)),
    ('happy', dict(legs_rot=z, head_rot=-6, happy=True)),
    ('leap', dict(legs_rot={'fl': 55, 'fl2': 40, 'bl': -50, 'bl2': -38}, root_rot=14, head_rot=8, roar=True)),
    ('run0', dict(legs_rot={'fl': 32, 'fl2': -18, 'bl': -30, 'bl2': 20})),
    ('run1', dict(legs_rot={'fl': -22, 'fl2': 28, 'bl': 24, 'bl2': -26})),
]
for n, kw in jobs:
    if which and n not in which: continue
    pose(n, **kw)
