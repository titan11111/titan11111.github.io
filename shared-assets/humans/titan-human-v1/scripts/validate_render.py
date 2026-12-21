import bpy, json, math, sys
from pathlib import Path
from mathutils import Vector
OUT=Path(bpy.data.filepath).resolve().parent
scene=bpy.context.scene;rig=bpy.data.objects['Human_Rig']
# Set original/base values to the neutral edit pose; NLA supplies animated poses.
for pb in rig.pose.bones:
    pb.location=(0,0,0);pb.rotation_quaternion=(1,0,0,0);pb.scale=(1,1,1)
scene.frame_set(70);bpy.context.view_layer.update()
scene.cycles.use_denoising=False
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'titan-human.blend'))
report={'blender':bpy.app.version_string,'host':'Linux cloud environment','autoexec_blocked':bool(bpy.app.autoexec_fail),'bones':len(rig.data.bones),'frames':[],'limitations':['Procedural artistic motion; no force or medical simulation.','Treadmill motion; foot slip is not certified.','No automatic walk/jog blending.','No target-engine validation.']}
body=[o for o in scene.objects if o.type=='MESH' and o.parent==rig]
report['meshes']=len(body);report['unweighted_vertices']=0
for o in body:
    report['unweighted_vertices']+=sum(not any(g.weight>0 for g in v.groups) for v in o.data.vertices)
allframes=list(range(1,33))+list(range(81,101))
max_len_error=0;minfloor=1e9;maxgap=0
for frame in allframes:
    scene.frame_set(frame);deps=bpy.context.evaluated_depsgraph_get();row={'frame':frame,'feet':{}}
    for side in ['L','R']:
        sf='.'+side
        for bn in ['thigh'+sf,'shin'+sf]:
            p=rig.pose.bones[bn];max_len_error=max(max_len_error,abs((p.tail-p.head).length-p.bone.length))
        o=bpy.data.objects['Foot'+sf];ev=o.evaluated_get(deps);me=ev.to_mesh()
        zmin=min((ev.matrix_world@v.co).z for v in me.vertices);ev.to_mesh_clear()
        row['feet'][side]={'lowest_z_m':zmin}
        minfloor=min(minfloor,zmin)
    report['frames'].append(row)
report['max_leg_length_error_m']=max_len_error
report['lowest_evaluated_foot_z_m']=minfloor
report['loop_endpoint_max_matrix_delta']={}
for start,end,name in [(1,33,'walk'),(81,101,'jog')]:
    scene.frame_set(start);a={b.name:b.matrix.copy() for b in rig.pose.bones}
    scene.frame_set(end);d=max(abs(b.matrix[i][j]-a[b.name][i][j]) for b in rig.pose.bones for i in range(4) for j in range(4))
    report['loop_endpoint_max_matrix_delta'][name]=d
(OUT/'validation.json').write_text(json.dumps(report,indent=2))
print('VALIDATION',json.dumps({k:v for k,v in report.items() if k!='frames'}),flush=True)
if '--no-render' in sys.argv:sys.exit(0)
# Render actual .blend geometry, not generated concept images.
scene.frame_set(70);scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False
scene.render.resolution_x=900;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
cam=scene.camera;cam.data.ortho_scale=2.12
def camera(loc,target=(0,0,.86)):
    cam.location=loc;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
camera((2.5,-5,2.4));scene.render.filepath=str(OUT/'titan-human-preview.png');bpy.ops.render.render(write_still=True)
scene.render.resolution_x=600;scene.render.resolution_y=760;cam.data.ortho_scale=1.95
for name,loc in [('front',(0,-5,.88)),('side',(5,0,.88)),('back',(0,5,.88))]:
    camera(loc,(0,0,.88));scene.render.filepath=str(OUT/('human-'+name+'.png'));bpy.ops.render.render(write_still=True)
scene.render.engine='BLENDER_WORKBENCH';scene.render.resolution_x=640;scene.render.resolution_y=720
scene.display.shading.light='STUDIO';scene.display.shading.color_type='MATERIAL'
scene.display.shading.show_shadows=True;scene.display.shading.show_cavity=True
scene.display.shading.background_type='WORLD';scene.world.color=(.045,.065,.085)
cam.data.ortho_scale=2.05;camera((2,-5,1.6))
seq=OUT/'frames';seq.mkdir(exist_ok=True)
for index,frame in enumerate(list(range(1,65))+list(range(81,121))):
    scene.frame_set(frame);scene.render.filepath=str(seq/('%04d.png'%index));bpy.ops.render.render(write_still=True)
print('RENDER_FINISHED',flush=True)
