#!/usr/bin/env python3
"""Render a frame RANGE with Eevee from the demo .blend (GitHub Actions runner).
Run: blender --background rust_mcp_demo_402.blend --python render_range.py -- --start 448 --end 452
Output: frames/frame_####.png (relative to repo root CWD).
Engine/samples/resolution are set explicitly here so the file's 4.0.2
legacy-Eevee settings do not depend on version migration on the runner.
"""
import bpy
import os
import sys
import time

argv = sys.argv[sys.argv.index("--") + 1:]
start = int(argv[argv.index("--start") + 1])
end = int(argv[argv.index("--end") + 1])

scene = bpy.context.scene
for _engine in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
    try:
        scene.render.engine = _engine
        print("ENGINE:", _engine, "| blender:", bpy.app.version_string)
        break
    except Exception as e:
        print("engine", _engine, "not available:", e)
else:
    raise RuntimeError("no Eevee engine available")
scene.render.resolution_x = 540
scene.render.resolution_y = 960
scene.render.resolution_percentage = 100
try:
    scene.eevee.taa_render_samples = 8
except Exception as e:
    print("eevee samples note:", e)

outdir = os.path.join(os.getcwd(), "frames")
os.makedirs(outdir, exist_ok=True)
scene.render.filepath = os.path.join(outdir, "frame_")
scene.render.image_settings.file_format = 'PNG'
scene.frame_start = start
scene.frame_end = end

t0 = time.time()
bpy.ops.render.render(animation=True)
dt = time.time() - t0
n = end - start + 1
print(f"RENDERED {n} frames {start}-{end} in {dt:.1f}s = {dt / n:.2f}s/frame")
