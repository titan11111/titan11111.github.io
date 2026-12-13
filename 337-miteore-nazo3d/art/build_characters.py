"""Blender 4.3: detailed game characters, true armatures and three baked actions.
Run: blender -b --factory-startup --python art/build_characters.py
Original GLBs are retained unchanged in models/.
"""
import bpy,math,json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'models/realism';OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.context.scene.render.fps=24
def point(p):return Vector((p[0],-p[2],p[1]))
def mat(name,color,rough=.7,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;return m
def actor(kind,offset):
 coll=bpy.data.collections.new(kind);bpy.context.scene.collection.children.link(coll)
 body=[]
 pal={'merchant':[(.28,.18,.10),(.12,.09,.06),(.76,.53,.35),(.06,.045,.03)],'master':[(.88,.85,.73),(.28,.12,.065),(.83,.64,.47),(.88,.89,.84)],'disciple':[(.055,.24,.50),(.84,.60,.08),(.83,.57,.4),(.025,.022,.025)],'brute':[(.3,.055,.025),(.33,.24,.13),(.61,.30,.13),(.07,.045,.03)]}[kind]
 mats={n:mat(kind+'_'+n,c,r,me) for n,c,r,me in [('robe',pal[0],.88,0),('belt',pal[1],.8,0),('skin',pal[2],.62,0),('hair',pal[3],.85,0),('boot',(.08,.055,.035),.74,0),('eye',(.012,.016,.02),.24,0),('white',(.95,.95,.88),.45,0),('metal',(.30,.34,.35),.35,.8),('wood',(.24,.12,.05),.7,0),('pants',(.055,.065,.09),.9,0),('gold',(.85,.53,.08),.35,.5)]}
 scale={'master':1,'disciple':.78,'brute':1.28,'merchant':.95}[kind];width=1.45 if kind=='brute' else 1
 def moved(obj,name,bone,material):
  obj.name=kind+'_'+name;obj.data.materials.append(mats[material]);
  bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
  # All geometry shares bind coordinates; the assigned group follows a real bone.
  group=obj.vertex_groups.new(name=bone);group.add(list(range(len(obj.data.vertices))),1,'REPLACE')
  for f in obj.data.polygons:f.use_smooth=True
  for c in list(obj.users_collection):c.objects.unlink(obj)
  coll.objects.link(obj);body.append(obj);return obj
 def ell(name,pos,size,bone,material,seg=16,rings=10):
  bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=rings,location=point(pos));o=bpy.context.object;o.scale=(size[0],size[2],size[1]);return moved(o,name,bone,material)
 def tube(name,a,b,r1,r2,bone,material,vertices=16):
  av,bv=point(a),point(b);v=bv-av;bpy.ops.mesh.primitive_cone_add(vertices=vertices,radius1=r1,radius2=r2,depth=v.length,location=(av+bv)/2);o=bpy.context.object;o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return moved(o,name,bone,material)
 def ringbody(name,y1,y2,r1,r2,bone,material):
  o=tube(name,(0,y1,0),(0,y2,0),r1,r2,bone,material,32)
  for v in o.data.vertices:
   a=math.atan2(v.co.y,v.co.x);k=1+.035*math.cos(a*12);v.co.x*=k;v.co.y*=k
  return o
 # Armature is created in Blender, with actual deform groups and exported clips.
 armdata=bpy.data.armatures.new(kind+'_skeleton');arm=bpy.data.objects.new(kind+'_rig',armdata);coll.objects.link(arm);bpy.context.view_layer.objects.active=arm;arm.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
 definitions=[('Root',(0,0,0),(0,.2,0),None),('Pelvis',(0,.93,0),(0,1.18,0),'Root'),('Spine',(0,1.18,0),(0,1.48,0),'Pelvis'),('Chest',(0,1.48,0),(0,1.72,0),'Spine'),('Neck',(0,1.72,0),(0,1.86,0),'Chest'),('Head',(0,1.86,0),(0,2.23,0),'Neck')]
 for side,sgn in [('L',1),('R',-1)]:
  x=.36*width*sgn
  definitions += [(side+'UpperArm',(x,1.61,0),(sgn*.58*width,1.25,.025),'Chest'),(side+'Forearm',(sgn*.58*width,1.25,.025),(sgn*.63*width,.99,.075),side+'UpperArm'),(side+'Hand',(sgn*.63*width,.99,.075),(sgn*.63*width,.86,.08),side+'Forearm'),(side+'Leg',(sgn*.18,.96,0),(sgn*.18,.53,.055),'Pelvis'),(side+'Shin',(sgn*.18,.53,.055),(sgn*.18,.14,0),side+'Leg'),(side+'Foot',(sgn*.18,.14,0),(sgn*.18,.10,.24),side+'Shin'),(side+'FootTarget',(sgn*.18,.14,0),(sgn*.18,.20,0),'Root'),(side+'HandTarget',(sgn*.63*width,.99,.075),(sgn*.63*width,1.05,.075),'Root')]
 for name,a,b,parent in definitions:
  bone=armdata.edit_bones.new(name);bone.head=point(a);bone.tail=point(b)
  if parent:bone.parent=armdata.edit_bones[parent]
 bpy.ops.object.mode_set(mode='OBJECT');arm.select_set(False)
 # Detailed silhouette: tapered limbs, joint volumes, fingers and feet.
 for side,sgn in [('L',1),('R',-1)]:
  x=sgn*.18
  tube(side+'thigh',(x,.94,0),(x,.54,.055),.14,.115,side+'Leg','pants' if kind=='disciple' else 'robe')
  ell(side+'knee',(x,.53,.055),(.12,.12,.12),side+'Shin','pants' if kind=='disciple' else 'robe')
  tube(side+'calf',(x,.53,.055),(x,.15,0),.105,.08,side+'Shin','pants' if kind=='disciple' else 'robe')
  ell(side+'boot',(x,.11,.12),(.135,.055,.24),side+'Foot','wood')
  ell(side+'foot',(x,.16,.10),(.115,.07,.20),side+'Foot','skin')
  tube(side+'sandalstrap',(x-.10,.19,.05),(x+.10,.19,.16),.022,.022,side+'Foot','belt',8)
  sx=sgn*.36*width;ex=sgn*.58*width;wx=sgn*.63*width
  ell(side+'shoulder',(sx,1.57,0),(.145*width,.17,.155),side+'UpperArm','skin' if kind=='brute' else 'robe')
  tube(side+'upper',(sx,1.57,0),(ex,1.25,.025),(.17 if kind=='brute' else .145)*width,(.11 if kind=='brute' else .20)*width,side+'UpperArm','skin' if kind=='brute' else 'robe')
  ell(side+'elbow',(ex,1.25,.025),(.105*width,.105,.105),side+'Forearm','skin' if kind=='brute' else 'robe')
  tube(side+'forearm',(ex,1.25,.025),(wx,.99,.075),(.105 if kind=='brute' else .21)*width,(.075 if kind=='brute' else .20)*width,side+'Forearm','skin' if kind=='brute' else 'robe')
  ell(side+'palm',(wx,.94,.085),(.09*width,.115,.055*width),side+'Hand','skin')
  for i in range(4):
   fx=wx+(i-1.5)*.035*width;ell(side+'finger'+str(i),(fx,.85,.10),(.017*width,.065-(abs(i-1.5))*.008,.022),side+'Hand','skin',10,6)
  ell(side+'thumb',(wx-sgn*.09*width,.96,.12),(.035,.065,.03),side+'Hand','skin',10,6)
 ringbody('robeHem',.22 if kind=='master' else .75 if kind=='disciple' else .52,1.03,(.40 if kind=='master' else .31 if kind=='disciple' else .39)*width,.28*width,'Pelvis','robe')
 if kind=='master':ringbody('hemTrim',.20,.27,.405,.40,'Pelvis','belt')
 ell('torso',(0,1.37,0),(.34*width,.43,.22*width),'Chest','skin' if kind=='brute' else 'robe',24,14)
 if kind=='brute':
  for sx in [-1,1]:
   ell('pectorals'+str(sx),(sx*.23,1.57,.19),(.25,.16,.13),'Chest','skin');ell('vest'+str(sx),(sx*.38,1.39,-.06),(.13,.4,.28),'Chest','robe')
 else:
  # Overlapping lapels and twelve actual cloth folds, not painted cuboids.
  for sx in [-1,1]:tube('lapel'+str(sx),(sx*.19,1.68,.19),(sx*-.07,1.10,.25),.035,.045,'Chest','belt')
  for i in range(12 if kind=='master' else 0):
   a=i/12*math.tau; tube('fold'+str(i),(math.sin(a)*.30,.60,math.cos(a)*.31),(math.sin(a)*.24,.98,math.cos(a)*.23),.012,.006,'Pelvis','robe',6)
 ringbody('sash',1.01,1.13,.32*width,.32*width,'Pelvis','belt')
 if kind!='brute':
  ell('beltKnot',(.14,1.06,.31),(.075,.08,.055),'Pelvis','belt')
  for sx in [-1,1]:tube('beltTail'+str(sx),(.14+sx*.04,1.03,.31),(.14+sx*.09,.65 if kind=='master' else .78,.34),.055,.07,'Pelvis','belt',8)
 ell('neck',(0,1.77,0),(.105,.16,.10),'Neck','skin')
 ell('head',(0,2.02,.015),(.255,.31,.235),'Head','skin',32,20)
 for sx in [-1,1]:
  ell('ear'+str(sx),(sx*.255,2.015,.015),(.065,.10,.055),'Head','skin')
  ell('cheek'+str(sx),(sx*.14,1.96,.19),(.09,.085,.045),'Head','skin')
  ell('eyeWhite'+str(sx),(sx*.09,2.055,.226),(.067,.033 if kind=='master' else .052,.021),'Head','white')
  ell('iris'+str(sx),(sx*.09,2.055,.245),(.026 if kind=='master' else .034,.028 if kind=='master' else .043,.012),'Head','eye',12,8)
  ell('eyeGlint'+str(sx),(sx*.084,2.066,.254),(.009,.009,.006),'Head','white',8,6)
  tube('brow'+str(sx),(sx*.035,2.125,.235),(sx*.155,2.14,.222),.018,.023,'Head','hair',10)
 ell('nose',(0,2.005,.252),(.047,.075,.065),'Head','skin')
 ell('lip',(0,1.915,.227),(.07,.014 if kind!='disciple' else .048,.014),'Head','belt')
 if kind=='disciple':ell('smileTeeth',(0,1.934,.24),(.054,.012,.008),'Head','white')
 ell('haircap',(0,2.15,-.045),(.263,.22,.23),'Head','hair',24,14)
 if kind in ['master','disciple']:
  ell('topknot',(0,2.38,-.04),(.15,.13,.14),'Head','hair')
  tube('hairTie',(-.16,2.32,-.04),(.16,2.32,-.04),.025,.025,'Head','belt')
 if kind=='master':
  for sx in [-1,1]:ell('longHair'+str(sx),(sx*.20,1.90,-.14),(.095,.35,.10),'Head','hair')
  # Reference staff, amber orb and belt gourd are part of the Blender asset.
  tube('staff',(.67,.08,.10),(.67,2.62,.10),.042,.055,'LHand','wood')
  ell('staffOrb',(.67,2.76,.10),(.16,.17,.16),'LHand','gold')
  ell('gourdLower',(-.36,.94,.16),(.13,.16,.115),'Pelvis','gold')
  ell('gourdUpper',(-.36,1.12,.16),(.085,.105,.075),'Pelvis','gold')
  tube('gourdNeck',(-.36,1.17,.16),(-.36,1.28,.16),.025,.035,'Pelvis','wood')
  for sx in [-1,1]:tube('moustache'+str(sx),(0,1.94,.26),(sx*.20,1.87,.24),.045,.018,'Head','hair',12)
  for i in range(17):
   a=(i/16-.5)*1.7;x=math.sin(a)*.16
   tube('beard'+str(i),(x,1.88,.205),(x*.6,1.47+abs(x)*.7,.24),.045,.007,'Head','hair',10)
 elif kind=='brute':
  ringbody('headband',2.13,2.17,.26,.26,'Head','robe')
 if kind=='brute':
  for i in range(9):tube('beard'+str(i),((i-4)*.04,1.9,.20),((i-4)*.03,1.76,.17),.04,.008,'Head','hair',10)
  ell('pauldron',(-.48,1.65,0),(.22,.14,.25),'LUpperArm','metal')
 # Bind each detailed part, then join by material to keep web draw calls modest.
 for o in body:
  mod=o.modifiers.new('Armature','ARMATURE');mod.object=arm;o.parent=arm
 bpy.ops.object.select_all(action='DESELECT')
 for o in body:o.select_set(True)
 bpy.context.view_layer.objects.active=body[0];bpy.ops.object.join();mesh=bpy.context.object;mesh.name=kind+'_skinned'
 arm.scale=(scale,scale,scale)
 # Exported NLA clips work directly with Three.AnimationMixer.
 arm.animation_data_create()
 for action_name,length in [('Idle',48),('Walk',32),('PushBell',48)]:
  action=bpy.data.actions.new(action_name);arm.animation_data.action=action
  for frame in range(1,length+2,4):
   t=(frame-1)/length*math.tau
   for b in arm.pose.bones:b.rotation_mode='XYZ';b.rotation_euler=(0,0,0)
   arm.pose.bones['Chest'].rotation_euler.x=.018*math.sin(t)
   if action_name=='Walk':
    for side,sgn in [('L',1),('R',-1)]:
     arm.pose.bones[side+'Leg'].rotation_euler.x=.40*math.sin(t)*sgn
     arm.pose.bones[side+'Shin'].rotation_euler.x=-max(0,-math.sin(t)*sgn)*.60
     arm.pose.bones[side+'UpperArm'].rotation_euler.x=-.30*math.sin(t)*sgn
     arm.pose.bones[side+'Forearm'].rotation_euler.x=-.14
   elif action_name=='PushBell':
    drive=math.sin(t*.5)**2;arm.pose.bones['Spine'].rotation_euler.x=.19*drive
    for side in ['L','R']:arm.pose.bones[side+'UpperArm'].rotation_euler.x=-1.25*drive;arm.pose.bones[side+'Forearm'].rotation_euler.x=-.35*drive;arm.pose.bones[side+'Leg'].rotation_euler.x=.15*drive;arm.pose.bones[side+'Shin'].rotation_euler.x=-.3*drive
   else:arm.pose.bones['Head'].rotation_euler.z=math.sin(t)*.025
   for b in arm.pose.bones:b.keyframe_insert('rotation_euler',frame=frame,group=b.name)
  arm.animation_data.action=None;track=arm.animation_data.nla_tracks.new();track.name=action_name;strip=track.strips.new(action_name,1,action);strip.action_frame_end=length+1;track.mute=True
 for b in arm.pose.bones:b.rotation_euler=(0,0,0)
 bpy.context.scene.frame_set(1);bpy.ops.object.select_all(action='DESELECT');arm.select_set(True);mesh.select_set(True);bpy.context.view_layer.objects.active=arm
 for tr in arm.animation_data.nla_tracks:tr.mute=False
 bpy.ops.export_scene.gltf(filepath=str(OUT/(kind+'.glb')),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_def_bones=False,export_skins=True,export_yup=True)
 for tr in arm.animation_data.nla_tracks:tr.mute=True
 arm.location.x=offset
 return arm,mesh
actors=[actor(k,x) for k,x in [('master',-2),('disciple',0),('brute',2.5),('merchant',5)]]
bpy.context.scene.world.color=(.15,.15,.15)
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/characters-realism.blend'))
# Produce an actual Blender three-view/contact-sheet image for visual review.
scene=bpy.context.scene;scene.render.engine='BLENDER_WORKBENCH';scene.display.shading.light='STUDIO';scene.display.shading.color_type='MATERIAL';scene.display.shading.show_shadows=True;scene.display.shading.show_cavity=True
scene.render.resolution_x=1200;scene.render.resolution_y=450;scene.render.resolution_percentage=100
bpy.ops.object.camera_add(location=(7,-12,6));cam=bpy.context.object;cam.rotation_euler=(Vector((1.2,0,1.4))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=11;scene.camera=cam
scene.render.image_settings.file_format='PNG';scene.render.filepath=str(ROOT/'review/blender-characters.png');bpy.ops.render.render(write_still=True)
print('BLENDER_REALISM_EXPORTS_COMPLETE')
