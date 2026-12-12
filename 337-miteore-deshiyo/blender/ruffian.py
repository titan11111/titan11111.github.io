import bpy, math, sys, os
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else '/home/claude/blender/rout'
os.makedirs(OUT, exist_ok=True)
which = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
SAMPLES = int(sys.argv[sys.argv.index('--samples') + 1]) if '--samples' in sys.argv else 24

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def mat(name, col, rough=0.6, metal=0.0, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*col, 1)
        b.inputs['Emission Strength'].default_value = emit
    return m

SKIN = mat('skin', (0.62, 0.30, 0.15), 0.55)
SKIN2 = mat('skin2', (0.55, 0.25, 0.12), 0.6)
RED = mat('red', (0.50, 0.05, 0.05), 0.7)
REDD = mat('redd', (0.30, 0.03, 0.03), 0.8)
GOLD = mat('gold', (0.95, 0.62, 0.08), 0.32, metal=0.6)
PANTS = mat('pants', (0.10, 0.07, 0.06), 0.85)
HAIR = mat('hair', (0.02, 0.015, 0.015), 0.5)
WHITE = mat('white', (0.98, 0.97, 0.94), 0.35)
BLACK = mat('black', (0.01, 0.01, 0.01), 0.4)
MOUTH = mat('mouth', (0.22, 0.02, 0.03), 0.6)
TOOTH = mat('tooth', (1, 1, 0.95), 0.3)
SCAR = mat('scar', (0.85, 0.55, 0.5), 0.5)
BAND = mat('band', (0.93, 0.92, 0.88), 0.7)
STRAP = mat('strap', (0.22, 0.12, 0.06), 0.8)

root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)

def child(o, p):
    bpy.context.view_layer.update()
    o.parent = p; o.matrix_parent_inverse = p.matrix_world.inverted(); return o

def sphere(name, loc, scl, m, parent=root, seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=loc)
    o = bpy.context.object; o.name = name; o.scale = scl
    bpy.ops.object.shade_smooth(); o.data.materials.append(m)
    return child(o, parent)

def cyl(name, loc, r, depth, m, parent=root, rot=(0, 0, 0), r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=r, depth=depth, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=28, radius1=r, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object; o.name = name
    bpy.ops.object.shade_smooth(); o.data.materials.append(m)
    return child(o, parent)

def box(name, loc, scl, m, parent=root, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = scl
    bpy.ops.object.shade_smooth(); o.data.materials.append(m)
    return child(o, parent)

def empty(name, loc, parent=root):
    o = bpy.data.objects.new(name, None); sc.collection.objects.link(o)
    o.location = loc
    return child(o, parent)

# ---------------- body ----------------
torso = sphere('torso', (0, 0, 1.72), (0.66, 0.46, 0.72), RED)
belly = sphere('belly', (0, -0.02, 1.34), (0.64, 0.5, 0.42), RED)
# open vest: bare chest V
chest = sphere('chest', (0, -0.40, 2.12), (0.26, 0.1, 0.2), SKIN)
for sx in (-1, 1):
    sphere('vestedge', (sx * 0.3, -0.36, 2.08), (0.1, 0.12, 0.26), REDD).rotation_euler = (0, math.radians(sx * 14), 0)
# belt + buckle
bpy.ops.mesh.primitive_torus_add(location=(0, -0.02, 1.2), major_radius=0.66, minor_radius=0.075, major_segments=48, minor_segments=14)
belt = bpy.context.object; belt.scale = (1, 0.78, 1); bpy.ops.object.shade_smooth(); belt.data.materials.append(GOLD); child(belt, root)
sphere('buckle', (0, -0.50, 1.2), (0.17, 0.06, 0.15), GOLD)
# shoulder strap / sash
sphere('pelvis', (0, 0, 1.08), (0.5, 0.38, 0.22), PANTS)

# ---------------- head ----------------
head = empty('headpivot', (0, 0, 2.4))
sphere('head', (0, -0.02, 2.62), (0.5, 0.47, 0.5), SKIN, head)
sphere('jaw', (0, -0.1, 2.4), (0.42, 0.36, 0.3), SKIN, head)
for sx in (-1, 1):
    sphere('ear', (sx * 0.5, 0, 2.62), (0.07, 0.1, 0.14), SKIN2, head)
# topknot + headband
cyl('band', (0, -0.02, 2.88), 0.495, 0.1, BAND, head, rot=(0, 0, 0))
sphere('knotbase', (0, 0.02, 3.18), (0.17, 0.17, 0.13), HAIR, head)
cyl('knot', (0.06, 0.02, 3.42), 0.11, 0.38, HAIR, head, rot=(0, math.radians(14), 0), r2=0.05)
sphere('hairback', (0, 0.18, 2.78), (0.5, 0.36, 0.38), HAIR, head)
# face
for sx in (-1, 1):
    sphere('eye', (sx * 0.19, -0.43, 2.68), (0.115, 0.06, 0.1), WHITE, head)
    sphere('pupil', (sx * 0.19, -0.485, 2.67), (0.05, 0.03, 0.06), BLACK, head)
    box('brow', (sx * 0.2, -0.45, 2.82), (0.16, 0.05, 0.045), HAIR, head, rot=(0, math.radians(sx * -26), 0))
sphere('nose', (0, -0.5, 2.55), (0.075, 0.07, 0.08), SKIN2, head)
# scar over right eye(screen right)
box('scar', (0.2, -0.47, 2.69), (0.2, 0.02, 0.018), SCAR, head, rot=(0, math.radians(-50), 0))
# mouths
mouth_closed = [box('mclosed', (0, -0.43, 2.37), (0.17, 0.04, 0.025), MOUTH, head)]
mouth_closed.append(box('mfrown_l', (-0.15, -0.42, 2.35), (0.06, 0.04, 0.02), MOUTH, head, rot=(0, math.radians(30), 0)))
mouth_closed.append(box('mfrown_r', (0.15, -0.42, 2.35), (0.06, 0.04, 0.02), MOUTH, head, rot=(0, math.radians(-30), 0)))
mo = sphere('mopen', (0, -0.4, 2.36), (0.2, 0.09, 0.14), MOUTH, head)
tu = box('tooth_t', (0, -0.47, 2.46), (0.15, 0.025, 0.04), TOOTH, head)
mouth_open = [mo, tu]

# ---------------- limbs ----------------
def limb(prefix, hip_loc, up_len, lo_len, r_up, r_lo, m_up, m_lo, end='fist', side=1):
    hip = empty(prefix + '_hip', hip_loc)
    cyl(prefix + '_up', (hip_loc[0], hip_loc[1], hip_loc[2] - up_len / 2), r_up, up_len, m_up, hip)
    sphere(prefix + '_j', hip_loc, (r_up * 1.05,) * 3, m_up, hip)
    kn_loc = (hip_loc[0], hip_loc[1], hip_loc[2] - up_len)
    knee = empty(prefix + '_knee', kn_loc, hip)
    sphere(prefix + '_kj', kn_loc, (r_lo * 1.05,) * 3, m_lo, knee)
    cyl(prefix + '_lo', (kn_loc[0], kn_loc[1], kn_loc[2] - lo_len / 2), r_lo, lo_len, m_lo, knee)
    end_loc = (kn_loc[0], kn_loc[1], kn_loc[2] - lo_len)
    if end == 'fist':
        sphere(prefix + '_fist', (end_loc[0], end_loc[1], end_loc[2] - 0.08), (0.2, 0.2, 0.19), SKIN, knee)
    else:
        sphere(prefix + '_foot', (end_loc[0], end_loc[1] - 0.12, end_loc[2] + 0.04), (0.19, 0.3, 0.14), STRAP, knee)
    return hip, knee

# sx=-1 : screen-left (towards the sage), +1 : screen-right.  Character faces camera (-Y).
armL = limb('armL', (-0.82, 0, 2.08), 0.55, 0.55, 0.19, 0.17, SKIN, SKIN, 'fist')
armR = limb('armR', (0.82, 0, 2.08), 0.55, 0.55, 0.19, 0.17, SKIN, SKIN, 'fist')
legL = limb('legL', (-0.3, 0, 1.0), 0.5, 0.5, 0.22, 0.19, PANTS, PANTS, 'foot')
legR = limb('legR', (0.3, 0, 1.0), 0.5, 0.5, 0.22, 0.19, PANTS, PANTS, 'foot')

# ---------------- light / camera / render ----------------
cam_d = bpy.data.cameras.new('cam'); cam_d.type = 'ORTHO'; cam_d.ortho_scale = 7.6
cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam)
cam.location = (-0.3, -9, 1.5); cam.rotation_euler = (math.radians(90), 0, 0); sc.camera = cam
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 4.2; sun.angle = math.radians(8)
so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so); so.rotation_euler = (math.radians(55), math.radians(-25), math.radians(-30))
fill = bpy.data.lights.new('fill', 'SUN'); fill.energy = 1.1
fo = bpy.data.objects.new('fill', fill); sc.collection.objects.link(fo); fo.rotation_euler = (math.radians(75), math.radians(35), math.radians(150))
rim = bpy.data.lights.new('rim', 'SUN'); rim.energy = 2.4
ro = bpy.data.objects.new('rim', rim); sc.collection.objects.link(ro); ro.rotation_euler = (math.radians(-55), 0, math.radians(25))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.55, 0.58, 0.65, 1)
w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.7

sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
try: sc.cycles.use_denoising = True
except Exception: pass
sc.render.film_transparent = True
sc.render.resolution_x = 760; sc.render.resolution_y = 600; sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
try: sc.view_settings.view_transform = 'Standard'
except Exception: pass

R = math.radians
def setrot(pair, hip, knee):
    pair[0].rotation_euler = (0, R(hip), 0); pair[1].rotation_euler = (0, R(knee), 0)

def pose(name, arms=((0, 0), (0, 0)), legs=((0, 0), (0, 0)), lean=0, yaw=-22, dz=0, dx=0,
         shout=False, tilt=0):
    setrot(armL, *arms[0]); setrot(armR, *arms[1])
    setrot(legL, *legs[0]); setrot(legR, *legs[1])
    root.rotation_euler = (0, R(lean), R(yaw)); root.location = (dx, 0, dz)
    head.rotation_euler = (0, R(tilt), 0)
    for o in mouth_closed: o.hide_render = shout
    for o in mouth_open: o.hide_render = not shout
    sc.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('rendered', name, flush=True)

# angles: hip rotation about Y, +: limb swings to screen-left; knee same sign bends further left
jobs = [
    # idle: fists clenched, wide stance
    ('wait',   dict(arms=((10, 34), (-10, -34)), legs=((-6, 0), (6, 0)), shout=False)),
    # telegraph: left fist raised high, leaning back, yelling
    ('tele',   dict(arms=((165, 20), (-12, -62)), legs=((-8, 0), (8, 0)), lean=6, shout=True)),
    # 足払い: crouch + leg swept out along the ground
    ('sweep',  dict(arms=((20, 30), (-30, -50)), legs=((92, 6), (-52, 100)), lean=-8, dz=-0.38, dx=0.35, shout=True)),
    # 上段回し蹴り: high kick
    ('kick',   dict(arms=((40, 40), (-45, -40)), legs=((112, 4), (-4, 0)), lean=16, dz=0.05, dx=0.55, shout=True)),
    # 正拳突き: straight punch
    ('punch',  dict(arms=((92, 4), (-36, -108)), legs=((-26, 12), (30, 0)), lean=-6, shout=True)),
]
for n, kw in jobs:
    if which and n not in which: continue
    pose(n, **kw)
