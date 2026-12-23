Blender / drawing scripts for title and emblem art, one folder per key. Not deployed.

Blender 5 gotcha: `bpy.ops.object.transform_apply(scale=True)` also applies location and rotation (they default to True). Pass `location=False, rotation=False, scale=True` or a later rotation spins the object around the world origin.
Emblems with a shadow catcher: zero alpha under 40 before emblem_out.py, or the faint shadow pads the crop and the art comes out small.
