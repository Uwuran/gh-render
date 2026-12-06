#!/usr/bin/env python3
"""Render ONE frame (frame 1) with Eevee from the built .blend.
Run: blender --background iceberg_scene.blend --python render_frame.py
Output: blender-test/frame1.png
"""
import bpy
import os
import time

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "frame1.png")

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
scene.render.filepath = OUT
try:
    scene.eevee.taa_render_samples = 8
except Exception as e:
    print("eevee samples note:", e)

t0 = time.time()
scene.frame_set(1)
bpy.ops.render.render(write_still=True)
print("RENDER_SECONDS:", round(time.time() - t0, 2))
print("RENDERED:", OUT, os.path.getsize(OUT), "bytes")
