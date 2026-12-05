"""
Modela a camiseta oversized da VIXIT no Blender e exporta public/models/tee.glb.

Como uma peça de verdade: dois moldes (frente e costas) cortados da mesma silhueta
do desenho do site, costurados nos ombros, mangas e laterais, e vestidos num
manequim invisível com simulação de tecido. Gola, barra e punhos ficam abertos.

UV: frente e costas usam a mesma área do desenho (600 x 660), então as texturas
geradas do SVG do site encaixam direto. Materiais: "VX_front" e "VX_back".

Rodar:
  blender --background --factory-startup --python tools/blender/build_tee.py -- <saida.glb> [preview.png]
"""

import math
import sys

import bmesh
import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
OUT = argv[0] if argv else "tee.glb"
PREVIEW = argv[1] if len(argv) > 1 else None

# ---------------------------------------------------------------- silhueta

# Mesma gola, ombro e barra do desenho do site; as mangas do molde são mais
# longas e largas (cava mais funda) que as do desenho 2D. O que passa da área
# 600 x 660 pega a cor do tecido na borda da textura.
BODY = (
    "M238 44 Q175 50 122 72 L-10 272 L90 338 L118 290 L108 620 Q300 640 492 620 "
    "L482 290 L510 338 L610 272 L478 72 Q425 50 362 44 Z"
)
SVG_W, SVG_H = 600.0, 660.0
SCALE = 1.0 / SVG_W  # 600 px = 1 m de ponta a ponta das mangas


def parse_path(d):
    import re

    toks = re.findall(r"[MLQZ]|-?\d+(?:\.\d+)?", d)
    pts, i, cur = [], 0, None
    while i < len(toks):
        t = toks[i]
        if t == "M":
            cur = (float(toks[i + 1]), float(toks[i + 2]))
            pts.append(cur)
            i += 3
        elif t == "L":
            cur = (float(toks[i + 1]), float(toks[i + 2]))
            pts.append(cur)
            i += 3
        elif t == "Q":
            c = (float(toks[i + 1]), float(toks[i + 2]))
            e = (float(toks[i + 3]), float(toks[i + 4]))
            for k in range(1, 13):
                s = k / 12
                x = (1 - s) ** 2 * cur[0] + 2 * (1 - s) * s * c[0] + s * s * e[0]
                y = (1 - s) ** 2 * cur[1] + 2 * (1 - s) * s * c[1] + s * s * e[1]
                pts.append((x, y))
            cur = e
            i += 5
        elif t == "Z":
            i += 1
        else:
            raise ValueError(t)
    return pts


POLY = parse_path(BODY)


def inside(x, y):
    n, c = len(POLY), False
    for i in range(n):
        x1, y1 = POLY[i]
        x2, y2 = POLY[(i + 1) % n]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c


def closest_on_poly(x, y):
    best, bd = None, 1e18
    n = len(POLY)
    for i in range(n):
        ax, ay = POLY[i]
        bx, by = POLY[(i + 1) % n]
        dx, dy = bx - ax, by - ay
        L = dx * dx + dy * dy
        t = 0 if L == 0 else max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / L))
        px, py = ax + t * dx, ay + t * dy
        d = (px - x) ** 2 + (py - y) ** 2
        if d < bd:
            bd, best = d, (px, py)
    return best


def seg_dist(p, a, b):
    ax, ay = a
    bx, by = b
    dx, dy = bx - ax, by - ay
    t = max(0, min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(ax + t * dx - p[0], ay + t * dy - p[1])


def is_open(x, y):
    if y < 58 and 226 < x < 374:  # gola
        return True
    if y > 598:  # barra
        return True
    if seg_dist((x, y), (-10, 272), (90, 338)) < 7:  # punho esquerdo
        return True
    if seg_dist((x, y), (510, 338), (610, 272)) < 7:  # punho direito
        return True
    return False


def to_world(x, y):
    return ((x - SVG_W / 2) * SCALE, (SVG_H / 2 - y) * SCALE)


# ---------------------------------------------------------------- cena limpa

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------------------------------------------------------------- moldes

STEP = 7.5  # px por célula (~1,25 cm)
X0 = -30.0  # as mangas passam um pouco da área do desenho
nx = int((SVG_W - 2 * X0) / STEP) + 1
ny = int(SVG_H / STEP) + 1

grid_pts = {}
for j in range(ny):
    for i in range(nx):
        grid_pts[(i, j)] = (X0 + i * STEP, j * STEP)

# células dentro da silhueta (centro dentro)
cells = []
for j in range(ny - 1):
    for i in range(nx - 1):
        cx, cy = X0 + (i + 0.5) * STEP, (j + 0.5) * STEP
        if inside(cx, cy):
            cells.append((i, j))

used = set()
for i, j in cells:
    used |= {(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)}

# vértices de borda: os que tocam alguma célula de fora
cellset = set(cells)


def boundary(v):
    i, j = v
    around = [(i - 1, j - 1), (i, j - 1), (i - 1, j), (i, j)]
    return any(c not in cellset for c in around)


# encaixa a borda na silhueta exata
coords = {}
for v in used:
    x, y = grid_pts[v]
    if boundary(v):
        x, y = closest_on_poly(x, y)
    coords[v] = (x, y)

order = sorted(used)
index = {v: k for k, v in enumerate(order)}
N = len(order)

HALF_GAP = 0.19  # distância inicial de cada molde até o centro

me = bpy.data.meshes.new("tee")
bm = bmesh.new()
uv_layer = bm.loops.layers.uv.new("UVMap")

front_v, back_v = [], []
for v in order:
    x, y = coords[v]
    wx, wy = to_world(x, y)
    front_v.append(bm.verts.new((wx, HALF_GAP, wy)))  # Blender: Y para trás? usamos -Y = frente
for v in order:
    x, y = coords[v]
    wx, wy = to_world(x, y)
    back_v.append(bm.verts.new((wx, -HALF_GAP, wy)))
bm.verts.ensure_lookup_table()

# Convenção Blender: frente da peça olhando para -Y (vista frontal padrão).
for k in range(N):
    front_v[k].co.y = -HALF_GAP
    back_v[k].co.y = HALF_GAP

mat_front = bpy.data.materials.new("VX_front")
mat_back = bpy.data.materials.new("VX_back")
me.materials.append(mat_front)
me.materials.append(mat_back)

for i, j in cells:
    quad = [(i, j + 1), (i + 1, j + 1), (i + 1, j), (i, j)]  # anti-horário visto de -Y
    ids = [index[q] for q in quad]
    # frente: normal para -Y
    f = bm.faces.new([front_v[k] for k in ids])
    f.material_index = 0
    for loop, q in zip(f.loops, quad):
        x, y = coords[q]
        loop[uv_layer].uv = (x / SVG_W, 1 - y / SVG_H)
    # costas: mesma célula, ordem invertida (normal para +Y); UV espelhado em X
    b = bm.faces.new([back_v[k] for k in reversed(ids)])
    b.material_index = 1
    for loop, q in zip(b.loops, list(reversed(quad))):
        x, y = coords[q]
        loop[uv_layer].uv = (1 - x / SVG_W, 1 - y / SVG_H)

bm.normal_update()
# confere orientação: frente deve apontar para -Y
fn = [f.normal.y for f in bm.faces if f.material_index == 0]
if sum(fn) > 0:
    for f in bm.faces:
        f.normal_flip()

# costuras: arestas soltas entre gêmeos da borda
sewn = 0
for k, v in enumerate(order):
    if not boundary(v):
        continue
    x, y = coords[v]
    if is_open(x, y):
        continue
    bm.edges.new((front_v[k], back_v[k]))
    sewn += 1

bm.to_mesh(me)
bm.free()
tee = bpy.data.objects.new("Tee", me)
scene.collection.objects.link(tee)
print(f"moldes: {N} vértices por lado, {sewn} pontos de costura")

# ---------------------------------------------------------------- manequim


def ellipse_loft(name, rings, segs=40):
    """rings: lista de (z, rx, ry, cx=0) -> tubo fechado."""
    bm = bmesh.new()
    loops = []
    for r in rings:
        z, rx, ry = r[0], r[1], r[2]
        cx = r[3] if len(r) > 3 else 0.0
        loop = [bm.verts.new((cx + rx * math.cos(2 * math.pi * s / segs), ry * math.sin(2 * math.pi * s / segs), z)) for s in range(segs)]
        loops.append(loop)
    for a, b in zip(loops, loops[1:]):
        for s in range(segs):
            bm.faces.new((a[s], a[(s + 1) % segs], b[(s + 1) % segs], b[s]))
    bm.faces.new(list(reversed(loops[0])))
    bm.faces.new(loops[-1])
    m = bpy.data.meshes.new(name)
    bm.to_mesh(m)
    bm.free()
    o = bpy.data.objects.new(name, m)
    scene.collection.objects.link(o)
    return o


top = to_world(300, 60)[1]  # altura do ombro
torso = ellipse_loft(
    "Torso",
    [
        (top - 0.98, 0.19, 0.115),
        (top - 0.70, 0.185, 0.115),
        (top - 0.45, 0.195, 0.125),
        (top - 0.22, 0.205, 0.13),
        (top - 0.09, 0.20, 0.12),
        (top - 0.035, 0.16, 0.10),
        (top - 0.005, 0.10, 0.075),
        (top + 0.02, 0.065, 0.06),
        (top + 0.16, 0.06, 0.055),
    ],
)


def capsule_arm(name, start, end, radius):
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=radius, depth=1)
    o = bpy.context.active_object
    o.name = name
    s, e = Vector(start), Vector(end)
    o.location = (s + e) / 2
    d = e - s
    o.scale.z = d.length
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    return o


# braços dentro das mangas (seguem o eixo da manga do desenho)
def sleeve_axis(side):
    sx = 1 if side > 0 else -1
    a = to_world(300 + sx * (300 - 150), 150)  # perto do ombro
    b = to_world(300 + sx * (300 - 52), 290)  # perto do punho
    return (a[0], 0, a[1]), (b[0] * 0.98, 0, b[1])


arms = []
for side in (-1, 1):
    a, b = sleeve_axis(side)
    arms.append(capsule_arm(f"Arm{side}", a, b, 0.055))
    # ombro arredondado ligando o torso ao braço
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=(side * 0.2, 0, top - 0.06))
    arms.append(bpy.context.active_object)

colliders = [torso] + arms
for o in colliders:
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.shade_smooth()
    o.modifiers.new("Collision", "COLLISION")
    o.collision.thickness_outer = 0.006
    o.collision.cloth_friction = 6

# ---------------------------------------------------------------- tecido

cloth = tee.modifiers.new("Cloth", "CLOTH")
s = cloth.settings
s.quality = 10
s.mass = 0.22  # malha 220 g/m²
s.air_damping = 1.5
s.tension_stiffness = 18
s.compression_stiffness = 18
s.shear_stiffness = 6
s.bending_stiffness = 0.9
s.tension_damping = 5
s.compression_damping = 5
s.use_sewing_springs = True
s.sewing_force_max = 0
s.use_pressure = True
s.uniform_pressure_force = 1.2
s.pressure_factor = 1.0
s.shrink_min = 0.0
cs = cloth.collision_settings
cs.distance_min = 0.004
cs.use_self_collision = True
cs.self_distance_min = 0.003
cs.collision_quality = 4

FRAMES = 90
scene.frame_start = 1
scene.frame_end = FRAMES
cloth.point_cache.frame_start = 1
cloth.point_cache.frame_end = FRAMES

for f in range(1, FRAMES + 1):
    scene.frame_set(f)
    if f % 15 == 0:
        print("frame", f)

# aplica o resultado da simulação
bpy.context.view_layer.objects.active = tee
for o in bpy.context.selected_objects:
    o.select_set(False)
tee.select_set(True)
bpy.ops.object.modifier_apply(modifier="Cloth")

# remove as linhas de costura (só existiam para a simulação)
bm = bmesh.new()
bm.from_mesh(tee.data)
loose = [e for e in bm.edges if not e.link_faces]
bmesh.ops.delete(bm, geom=loose, context="EDGES")
bm.to_mesh(tee.data)
bm.free()

# acabamento: suaviza, subdivide e fecha a gola com espessura
sm = tee.modifiers.new("Smooth", "CORRECTIVE_SMOOTH")
sm.iterations = 3
sm.factor = 0.4
sub = tee.modifiers.new("Subsurf", "SUBSURF")
sub.levels = 1
sub.render_levels = 1
bpy.ops.object.shade_smooth()
for m in list(tee.modifiers):
    bpy.ops.object.modifier_apply(modifier=m.name)

# centraliza: a camiseta pendurada com o centro do peito na origem
bbox = [tee.matrix_world @ Vector(c) for c in tee.bound_box]
cz = (min(v.z for v in bbox) + max(v.z for v in bbox)) / 2
tee.location.z -= cz
for o in colliders:
    o.hide_render = True
    o.hide_set(True)

# ---------------------------------------------------------------- prévia

if PREVIEW:
    for o in colliders:
        bpy.data.objects.remove(o, do_unlink=True)
    mat_front.use_nodes = True
    mat_back.use_nodes = True
    for m, col in ((mat_front, (0.85, 0.85, 0.83, 1)), (mat_back, (0.75, 0.78, 0.85, 1))):
        bsdf = m.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = col
        bsdf.inputs["Roughness"].default_value = 0.9
    cam_data = bpy.data.cameras.new("cam")
    cam_data.lens = 70
    cam = bpy.data.objects.new("cam", cam_data)
    scene.collection.objects.link(cam)
    cam.location = (1.6, -2.6, 0.45)
    direction = Vector((0, 0, 0)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 3.5
    sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(35))
    scene.collection.objects.link(sun)
    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.62, 0.72, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.8
    scene.world = world
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
    scene.render.resolution_x = 900
    scene.render.resolution_y = 900
    scene.render.filepath = PREVIEW
    bpy.ops.render.render(write_still=True)
    print("prévia:", PREVIEW)
else:
    for o in colliders:
        bpy.data.objects.remove(o, do_unlink=True)

# ---------------------------------------------------------------- exporta

for o in bpy.context.selected_objects:
    o.select_set(False)
tee.select_set(True)
bpy.context.view_layer.objects.active = tee
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    use_selection=True,
    export_apply=True,
    export_materials="EXPORT",
    export_yup=True,
)
print("exportado:", OUT, len(tee.data.vertices), "vértices")
