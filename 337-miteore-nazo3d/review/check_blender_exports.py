"""Compare actual game exports with their Blender source in the same REST pose.
The generic review imports an animated action and can compare a different pose.
"""
import bpy,json,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
source=ROOT/'art/characters-realism.blend';before=hashlib.sha256(source.read_bytes()).hexdigest()
def measure(mesh):
 dg=bpy.context.evaluated_depsgraph_get();obj=mesh.evaluated_get(dg);m=obj.to_mesh();v=[obj.matrix_world@p.co for p in m.vertices];tri=sum(len(p.vertices)-2 for p in m.polygons);bounds=[[min(p[i] for p in v) for i in range(3)],[max(p[i] for p in v) for i in range(3)]];obj.to_mesh_clear();return {'triangles':tri,'bounds':bounds}
expected={}
for kind in ['master','disciple','brute','merchant']:
 arm=bpy.data.objects[kind+'_rig'];arm.location.x=0;arm.data.pose_position='REST';bpy.context.view_layer.update();expected[kind]=measure(bpy.data.objects[kind+'_skinned'])
reports=[]
for kind in ['master','disciple','brute','merchant']:
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(ROOT/'models/realism'/f'{kind}.glb'))
 for obj in bpy.data.objects:
  if obj.type=='ARMATURE':obj.data.pose_position='REST'
 bpy.context.view_layer.update();actual=measure(next(o for o in bpy.data.objects if o.type=='MESH' and o.name.startswith(kind+'_skinned')));e=expected[kind];delta=max(abs(e['bounds'][j][i]-actual['bounds'][j][i]) for j in range(2) for i in range(3));reports.append({'character':kind,'source':e,'reimport':actual,'max_delta':delta,'pass':delta<1e-4 and e['triangles']==actual['triangles']})
result={'blender':bpy.app.version_string,'source_unchanged':before==hashlib.sha256(source.read_bytes()).hexdigest(),'comparison_pose':'REST on source and reimport','characters':reports,'result':'PASS' if all(r['pass'] for r in reports) else 'FAIL'}
(ROOT/'review/blender-export-validation.json').write_text(json.dumps(result,indent=2));print(json.dumps(result))
