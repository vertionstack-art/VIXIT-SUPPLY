"""
Fotografa a camiseta modelada (saída crua de build_tee.py) em cada estampa e cor,
de frente e de costas, com fundo transparente. Gera as imagens da hero.

Rodar:
  blender --background --factory-startup --python tools/blender/render_tees.py -- <tee_cru.glb> <pasta_texturas> <pasta_saida> [filtro]

<pasta_texturas> tem um PNG por peça: <slug>__<cor>__<front|back>.png (desenho do site,
gerado no navegador). A saída sai com o mesmo nome.
"""

import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :]
GLB, TEX, OUT = argv[0], argv[1], argv[2]
ONLY = argv[3] if len(argv) > 3 else ""
os.makedirs(OUT, exist_ok=True)

FABRIC = {
    "preto": (0.0085, 0.0085, 0.0104),
    "branco": (0.91, 0.91, 0.885),
    "offwhite": (0.80, 0.745, 0.61),
    "verde-musgo": (0.067, 0.081, 0.038),
    "marrom": (0.105, 0.053, 0.035),
}
DARK = {"preto", "verde-musgo", "marrom"}

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=GLB)
tee = next(o for o in scene.objects if o.type == "MESH")
tee.rotation_mode = "XYZ"



def make_material(mat):
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    img = nt.nodes.new("ShaderNodeTexImage")
    img.extension = "EXTEND"  # o que passa da área do desenho pega a cor do tecido
    img.interpolation = "Cubic"
    inner = nt.nodes.new("ShaderNodeRGB")  # avesso
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    nt.links.new(geo.outputs["Backfacing"], mix.inputs["Factor"])
    # tecido escuro absorve mais luz: escurece a base para o preto não virar cinza
    tone = nt.nodes.new("ShaderNodeMix")
    tone.data_type = "RGBA"
    tone.blend_type = "MULTIPLY"
    tone.inputs["Factor"].default_value = 1.0
    tone.inputs[7].default_value = (1, 1, 1, 1)
    nt.links.new(img.outputs["Color"], tone.inputs[6])
    nt.links.new(tone.outputs[2], mix.inputs[6])
    nt.links.new(inner.outputs["Color"], mix.inputs[7])
    nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    # trama da malha
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 900
    noise.inputs["Detail"].default_value = 2
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.08
    bump.inputs["Distance"].default_value = 0.0005
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    bsdf.inputs["Roughness"].default_value = 0.88
    bsdf.inputs["Sheen Weight"].default_value = 0.35
    bsdf.inputs["Sheen Roughness"].default_value = 0.6
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    bsdf.inputs["Specular IOR Level"].default_value = 0.22
    return img, inner, bsdf, tone


mats = {}
for slot in tee.material_slots:
    key = "front" if "front" in slot.material.name.lower() else "back"
    mats[key] = make_material(slot.material)

# ---------------------------------------------------------------- luz e câmera

bbox = [tee.matrix_world @ Vector(c) for c in tee.bound_box]
minx, maxx = min(v.x for v in bbox), max(v.x for v in bbox)
minz, maxz = min(v.z for v in bbox), max(v.z for v in bbox)
w, h = maxx - minx, maxz - minz
cz = (minz + maxz) / 2

cam_data = bpy.data.cameras.new("cam")
cam_data.lens = 120
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
dist = 9.0
cam.location = (0, -dist, cz + 0.12)
cam.rotation_euler = (Vector((0, 0, cz)) - cam.location).to_track_quat("-Z", "Y").to_euler()
scene.camera = cam
# enquadra com folga igual para todas
MARGIN = 1.08
sensor = cam_data.sensor_width
fov_needed = max(w, h) * MARGIN
cam_data.lens = sensor * dist / fov_needed
RES_Y = 1100
RES_X = int(round(RES_Y * (w * MARGIN + 0.02) / (h * MARGIN)))
cam_data.sensor_fit = "VERTICAL"
cam_data.sensor_height = sensor
cam_data.lens = sensor * dist / (h * MARGIN)
scene.render.resolution_x = RES_X
scene.render.resolution_y = RES_Y


def area(name, loc, energy, size, color=(1, 1, 1)):
    d = bpy.data.lights.new(name, "AREA")
    d.energy = energy
    d.size = size
    d.color = color
    o = bpy.data.objects.new(name, d)
    o.location = loc
    o.rotation_euler = (Vector((0, 0, cz)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)
    return d


area("key", (-2.2, -3.2, cz + 2.6), 360, 3.2)
area("fill", (2.8, -2.6, cz + 0.4), 100, 4.0, (0.96, 0.97, 1.0))
area("rim", (0.6, 3.0, cz + 2.2), 220, 2.5, (0.9, 0.93, 1.0))

world = bpy.data.worlds.new("w")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (1, 1, 1, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.22
scene.world = world

scene.render.engine = "CYCLES"
cy = scene.cycles
cy.samples = 96
cy.use_denoising = True
cy.max_bounces = 6
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for dev_type in ("OPTIX", "CUDA", "HIP", "ONEAPI"):
        try:
            prefs.compute_device_type = dev_type
            prefs.get_devices()
            if any(d.type == dev_type for d in prefs.devices):
                for d in prefs.devices:
                    d.use = True
                cy.device = "GPU"
                print("GPU:", dev_type)
                break
        except Exception:
            pass
except Exception:
    pass
scene.render.film_transparent = True
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
scene.view_settings.exposure = 0.0
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"

# ---------------------------------------------------------------- render

files = sorted(f for f in os.listdir(TEX) if f.endswith("__front.png"))
for f in files:
    base = f[: -len("__front.png")]
    if ONLY and ONLY not in base:
        continue
    slug, color = base.split("__")
    fr = bpy.data.images.load(os.path.join(TEX, base + "__front.png"))
    bk = bpy.data.images.load(os.path.join(TEX, base + "__back.png"))
    mats["front"][0].image = fr
    mats["back"][0].image = bk
    r, g, b = FABRIC[color]
    k = 0.55 if color in DARK else 0.78
    for m in mats.values():
        m[1].outputs[0].default_value = (r * k, g * k, b * k, 1)
        m[2].inputs["Sheen Weight"].default_value = 0.12 if color in DARK else 0.3
        t = 0.62 if color in DARK else 1.0
        m[3].inputs[7].default_value = (t, t, t, 1)
    for side, rot in (("front", 0.0), ("back", math.pi)):
        tee.rotation_euler = (0, 0, rot)
        scene.render.filepath = os.path.join(OUT, f"{base}__{side}.png")
        bpy.ops.render.render(write_still=True)
        print("ok", base, side, flush=True)
    bpy.data.images.remove(fr)
    bpy.data.images.remove(bk)
