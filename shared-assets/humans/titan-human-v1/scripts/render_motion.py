import bpy
from pathlib import Path
from mathutils import Vector
OUT=Path(bpy.data.filepath).resolve().parent
scene=bpy.context.scene;cam=scene.camera
scene.render.engine='BLENDER_WORKBENCH'
scene.render.resolution_x=480;scene.render.resolution_y=540;scene.render.resolution_percentage=100
scene.display.shading.light='STUDIO';scene.display.shading.color_type='MATERIAL'
scene.display.shading.show_shadows=False;scene.display.shading.show_cavity=False
scene.display.shading.background_type='WORLD';scene.world.color=(.045,.065,.085)
items={i.identifier for i in scene.display.bl_rna.properties['render_aa'].enum_items}
scene.display.render_aa='FXAA' if 'FXAA' in items else 'OFF'
cam.data.ortho_scale=2.05;cam.location=(2,-5,1.6)
cam.rotation_euler=(Vector((0,0,.86))-cam.location).to_track_quat('-Z','Y').to_euler()
seq=OUT/'frames';seq.mkdir(exist_ok=True)
for index,frame in enumerate(list(range(1,33))+list(range(81,101))):
    if index<32 and (seq/('%04d.png'%index)).exists():continue
    scene.frame_set(frame);scene.render.filepath=str(seq/('%04d.png'%index));bpy.ops.render.render(write_still=True)
print('MOTION_RENDER_FINISHED',flush=True)
