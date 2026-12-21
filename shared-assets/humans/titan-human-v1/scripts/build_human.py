import bpy, math, json, os
from mathutils import Vector, Matrix, Quaternion
from pathlib import Path

OUT=Path(os.environ.get('TITAN_HUMAN_OUT',str(Path(__file__).resolve().parent/'human-output')))
OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'; scene.render.fps=30
scene.render.engine='CYCLES'; scene.cycles.samples=24
scene.cycles.use_denoising=False
scene.world.color=(.12,.12,.12)
scene.render.resolution_x=900; scene.render.resolution_y=1000; scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'

def material(name,color,metal=0,rough=.5):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metal; p.inputs['Roughness'].default_value=rough
    return m
clay=material('01 | warm porcelain',(.61,.48,.35),.1,.48)
dark=material('02 | graphite',(.035,.063,.083),.2,.44)
teal=material('03 | joint landmarks',(.035,.48,.49),.35,.28)
sole=material('04 | sole',(.018,.028,.036),.1,.65)
white=material('05 | typography',(.68,.82,.83),.0,.6)
ground=material('06 | stage',(.018,.029,.043),.2,.55)

arm=bpy.data.armatures.new('HUMAN | articulated skeleton')
rig=bpy.data.objects.new('Human_Rig',arm); scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig; rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
REST={}; PARENT={}
def bone(n,h,t,parent=None,deform=True):
    b=arm.edit_bones.new(n); b.head=h; b.tail=t; b.use_deform=deform
    if parent: b.parent=arm.edit_bones[parent]
    REST[n]=(Vector(h),Vector(t)); PARENT[n]=parent
bone('root',(0,0,0),(0,0,.15),None,False)
bone('pelvis',(0,0,.87),(0,0,.98),'root')
spz=[.98,1.015,1.05,1.085,1.12,1.155,1.23,1.31,1.40]
spnames=['L5','L4','L3','L2','L1','thorax_low','thorax_mid','thorax_high']
spy=[.02,.018,.01,0,-.008,-.005,.009,.022,0]
last='pelvis'
for i,n in enumerate(spnames):
    bone(n,(0,spy[i],spz[i]),(0,spy[i+1],spz[i+1]),last); last=n
bone('neck',(0,0,1.40),(0,.012,1.48),last)
bone('upper_neck',(0,.012,1.48),(0,0,1.515),'neck')
bone('head',(0,0,1.515),(0,0,1.71),'upper_neck')
for side,s in [('L',1),('R',-1)]:
    suf='.'+side
    hip=(s*.095,0,.87); knee=(s*.098,-.014,.468); ankle=(s*.096,.01,.108)
    bone('thigh'+suf,hip,knee,'pelvis'); bone('shin'+suf,knee,ankle,'thigh'+suf)
    bone('foot'+suf,ankle,(s*.096,-.13,.045),'shin'+suf)
    bone('toe'+suf,(s*.096,-.13,.045),(s*.096,-.205,.044),'foot'+suf)
    bone('patella'+suf,(s*.098,-.058,.468),(s*.098,-.058,.50),'thigh'+suf)
    sh=(s*.205,0,1.39); el=(s*.32,0,1.14); wr=(s*.37,-.012,.905)
    bone('clavicle'+suf,(s*.025,0,1.386),sh,'thorax_high')
    bone('upper_arm'+suf,sh,el,'clavicle'+suf); bone('forearm'+suf,el,wr,'upper_arm'+suf)
    palm=(s*.386,-.016,.84)
    bone('hand'+suf,wr,palm,'forearm'+suf)
    for i,length in enumerate([.054,.065,.062,.047]):
        x=s*(.361+i*.017)
        bone('finger_%d%s'%(i+1,suf),(x,-.016,.845),(x+s*.007,-.023,.845-length),'hand'+suf)
    bone('thumb'+suf,(s*.36,-.018,.88),(s*.335,-.039,.839),'hand'+suf)
bpy.ops.object.mode_set(mode='OBJECT'); rig.show_in_front=True; arm.display_type='OCTAHEDRAL'
for b in rig.pose.bones: b.rotation_mode='QUATERNION'
meshes=[]
def skin(obj,weights):
    for i,w in enumerate(weights):
        for n,v in w.items():
            if v>1e-7:
                vg=obj.vertex_groups.get(n) or obj.vertex_groups.new(name=n); vg.add([i],v,'REPLACE')
    mod=obj.modifiers.new('Skeleton deformation','ARMATURE'); mod.object=rig; mod.use_deform_preserve_volume=True
    obj.parent=rig; meshes.append(obj)
def mesh_obj(n,v,f,mat,weights=None,sub=1):
    me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); me.update()
    ob=bpy.data.objects.new(n,me); scene.collection.objects.link(ob); ob.data.materials.append(mat)
    for p in me.polygons: p.use_smooth=True
    if weights is not None: skin(ob,weights)
    if sub:
        m=ob.modifiers.new('Surface smoothing','SUBSURF'); m.levels=sub; m.render_levels=sub
    return ob
def sphere(n,loc,scale,mat,bn=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=loc)
    o=bpy.context.object; o.name=n; o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=True
    if bn: skin(o,[{bn:1} for _ in o.data.vertices])
    return o
def smooth(t): return t*t*(3-2*t)
def mixweights(z,centers):
    if z<=centers[0][0]:return {centers[0][1]:1}
    for (a,n),(b,m) in zip(centers,centers[1:]):
        if z<=b:
            t=smooth((z-a)/(b-a));return {n:1-t,m:t}
    return {centers[-1][1]:1}
def loft(n,rings,mat,centers):
    vs=[];fs=[]; ws=[]; N=32
    for z,rx,ry,cy in rings:
        for i in range(N):
            a=2*math.pi*i/N; vs.append((rx*math.cos(a),cy+ry*math.sin(a),z));ws.append(mixweights(z,centers))
    for j in range(len(rings)-1):
        for i in range(N):
            a=j*N+i;b=j*N+(i+1)%N;fs.append((a,b,b+N,a+N))
    fs.extend([tuple(range(N-1,-1,-1)),tuple((len(rings)-1)*N+i for i in range(N))])
    return mesh_obj(n,vs,fs,mat,ws)
loft('Torso | lumbar to ribcage',[(.945,.135,.096,.008),(.965,.143,.101,.008),(1.00,.145,.103,.006),(1.04,.133,.095,.003),(1.08,.13,.088,0),(1.12,.14,.092,0),(1.17,.163,.105,0),(1.22,.18,.114,0),(1.27,.187,.116,0),(1.31,.19,.11,.004),(1.35,.191,.095,.005),(1.38,.175,.077,.004),(1.405,.125,.063,.003),(1.425,.059,.045,.004)],clay,[(.94,'pelvis')]+[((spz[i]+spz[i+1])/2,n) for i,n in enumerate(spnames)]+[(1.43,'neck')])
loft('Pelvic shell',[(.805,.105,.075,.012),(.83,.154,.096,.012),(.88,.178,.112,.015),(.93,.174,.112,.012),(.972,.146,.102,.008),(.984,.139,.097,.008)],dark,[(.8,'pelvis')])
loft('Neck',[(1.398,.055,.046,.006),(1.43,.048,.043,.007),(1.48,.043,.04,.007),(1.52,.05,.041,0)],clay,[(1.41,'neck'),(1.48,'upper_neck'),(1.52,'head')])
loft('Head | simplified facial planes',[(1.485,.031,.036,-.019),(1.498,.05,.048,-.019),(1.53,.068,.061,-.01),(1.57,.078,.073,0),(1.61,.08,.076,.003),(1.66,.076,.073,.005),(1.70,.06,.06,.007),(1.72,.025,.025,.008)],clay,[(1.4,'head')])
sphere('Nose',(0,-.074,1.578),(.017,.026,.024),clay,'head')
for s in [-1,1]:
    sphere('Ear',(s*.078,.004,1.589),(.014,.019,.031),clay,'head')
    sphere('Eye inset',(s*.031,-.067,1.615),(.016,.009,.007),dark,'head')
sphere('Mouth plane',(0,-.065,1.546),(.025,.004,.0035),dark,'head')

def limb(n,points,radii,mat,bns,joint_frac):
    vs=[];fs=[];ws=[]; N=20
    lengths=[0]
    for a,b in zip(points,points[1:]):lengths.append(lengths[-1]+(Vector(b)-Vector(a)).length)
    for j,(p,rr) in enumerate(zip(points,radii)):
        p=Vector(p)
        tangent=(Vector(points[min(j+1,len(points)-1)])-Vector(points[max(0,j-1)])).normalized()
        u=tangent.cross(Vector((0,1,0))).normalized();v=tangent.cross(u).normalized()
        t=lengths[j]/lengths[-1]
        if len(bns)==1:w={bns[0]:1}
        else:
            a=max(0,min(1,(t-(joint_frac-.08))/.16));a=smooth(a);w={bns[0]:1-a,bns[1]:a}
        for i in range(N):
            a=2*math.pi*i/N; vs.append(p+u*rr[0]*math.cos(a)+v*rr[1]*math.sin(a));ws.append(w)
    for j in range(len(points)-1):
        for i in range(N):
            a=j*N+i;b=j*N+(i+1)%N;fs.append((a,b,b+N,a+N))
    fs.extend([tuple(range(N-1,-1,-1)),tuple((len(points)-1)*N+i for i in range(N))])
    return mesh_obj(n,vs,fs,mat,ws)
for side,s in [('L',1),('R',-1)]:
    sf='.'+side
    pts=[(s*.095,0,.895),(s*.101,-.004,.84),(s*.106,-.007,.77),(s*.108,-.009,.67),(s*.104,-.012,.55),(s*.098,-.014,.48),(s*.098,-.013,.455),(s*.099,.005,.42),(s*.102,.027,.365),(s*.102,.03,.31),(s*.10,.021,.24),(s*.097,.014,.16),(s*.096,.01,.102)]
    rad=[(.072,.078),(.086,.09),(.088,.095),(.076,.083),(.056,.06),(.047,.046),(.046,.044),(.047,.05),(.058,.069),(.054,.065),(.039,.046),(.028,.031),(.027,.029)]
    limb('Leg'+sf,pts,rad,clay,['thigh'+sf,'shin'+sf],.554)
    sphere('Patella landmark'+sf,(s*.098,-.058,.472),(.025,.012,.029),teal,'patella'+sf)
    sh=Vector(REST['upper_arm'+sf][0]);el=Vector(REST['forearm'+sf][0]);wr=Vector(REST['hand'+sf][0])
    pts=[sh.lerp(el,t) for t in [0,.12,.3,.6,.88,1]]+[el.lerp(wr,t) for t in [.12,.3,.55,.8,1]]
    rad=[(.044,.044),(.051,.052),(.05,.052),(.041,.043),(.031,.032),(.029,.03),(.032,.033),(.037,.038),(.032,.033),(.025,.027),(.021,.023)]
    limb('Arm'+sf,pts,rad,clay,['upper_arm'+sf,'forearm'+sf],.53)
    sphere('Palm'+sf,(s*.382,-.016,.867),(.034,.019,.044),clay,'hand'+sf)
    for i in range(1,5):
        bn='finger_%d%s'%(i,sf);a,b=REST[bn]
        limb('Finger%d%s'%(i,sf),[a,a.lerp(b,.4),a.lerp(b,.85),b],[(.008,.008),(.008,.008),(.007,.007),(.004,.004)],clay,[bn],0)
    bn='thumb'+sf;a,b=REST[bn]
    limb('Thumb'+sf,[a,a.lerp(b,.5),b],[(.011,.011),(.010,.01),(.006,.006)],clay,[bn],0)
    sphere('Hip center marker'+sf,(s*.095,-.105,.87),(.012,.005,.012),teal,'pelvis')
    sphere('Shoulder marker'+sf,(s*.204,-.044,1.389),(.014,.008,.014),teal,'upper_arm'+sf)
    # Foot shape: a rounded, flat sole; weighted forefoot bends independently.
    vs=[];fs=[];ws=[]; N=20
    sections=[(.073,.026,.053,.046),(.054,.036,.064,.062),(.01,.039,.069,.069),(-.045,.044,.055,.048),(-.10,.047,.043,.035),(-.145,.048,.039,.031),(-.19,.044,.037,.029),(-.218,.025,.035,.024),(-.225,.009,.035,.015)]
    for y,rx,cz,rz in sections:
        for i in range(N):
            a=2*math.pi*i/N
            z=cz+rz*math.sin(a)
            # Sole is exactly horizontal in the neutral pose.
            z=max(.009,z)
            vs.append((s*.096+rx*math.cos(a),y,z))
            w=smooth(max(0,min(1,(-y-.10)/.065)));ws.append({'foot'+sf:1-w,'toe'+sf:w})
    for j in range(len(sections)-1):
        for i in range(N):
            a=j*N+i;b=j*N+(i+1)%N;fs.append((a,b,b+N,a+N))
    fs.extend([tuple(range(N-1,-1,-1)),tuple((len(sections)-1)*N+i for i in range(N))])
    mesh_obj('Foot'+sf,vs,fs,dark,ws)

# Store reusable construction information within the .blend.
rig['source']='User supplied Japanese gait / anatomy article; independent procedural study, not the original model.'
rig['convention']='meters; Z up; forward -Y; L is +X. Hip centers are not surface markers.'
rig['scope']='Artistic mannequin, not a medical simulation. No muscle force / pressure solver.'
rig['walk_period']=32;rig['jog_period']=20

def solve_knee(h,a,L1,L2):
    axis=a-h;d=axis.length
    if not abs(L1-L2)<d<L1+L2:raise ValueError('Unreachable leg target '+str(d))
    u=axis/d; x=(L1*L1-L2*L2+d*d)/(2*d)
    front=Vector((0,-1,0));v=(front-u*front.dot(u)).normalized()
    return h+u*x+v*math.sqrt(max(0,L1*L1-x*x))

def set_bone(n,h,t,extra=None):
    h=Vector(h);t=Vector(t); b=rig.pose.bones[n]
    rest=arm.bones[n].matrix_local.to_quaternion()
    restdir=(REST[n][1]-REST[n][0]).normalized()
    q=restdir.rotation_difference((t-h).normalized())@rest
    if extra is not None:q=extra@q
    b.matrix=Matrix.LocRotScale(h,q,Vector((1,1,1)))
    bpy.context.view_layer.update()

L1=(REST['thigh.L'][1]-REST['thigh.L'][0]).length
L2=(REST['shin.L'][1]-REST['shin.L'][0]).length
checks=[]
# Baking only needs bone matrices; do not repeatedly evaluate skinned surfaces.
for ob in meshes:
    for modifier in ob.modifiers: modifier.show_viewport=False
def pose(phase,jog=False):
    # Same left-contact phase definition for walk and jog.
    tau=2*math.pi*phase
    stance=.40 if jog else .625
    half=.205 if jog else .235
    hipz=(.81+.048*(1-math.cos(2*tau))/2) if jog else (.825+.029*(1-math.cos(2*tau))/2)
    sway=(.010 if jog else .018)*math.sin(tau)
    proll=math.radians(2.4 if jog else 3.0)*math.sin(tau)
    pyaw=math.radians(5.5 if jog else 4.5)*math.cos(tau)
    pq=Quaternion((0,0,1),pyaw)@Quaternion((0,1,0),proll)
    pel=Vector((sway,0,hipz))
    set_bone('root',(0,0,0),(0,0,.15))
    set_bone('pelvis',pel,pel+pq@Vector((0,0,.11)))
    chestq=Quaternion((0,0,1),-pyaw*.85)@Quaternion((1,0,0),math.radians(7 if jog else 2.8))
    p=pel+pq@Vector((0,.02,.11))
    blend=[.09,.16,.235,.31,.39,.55,.775,1]
    spine_q={}
    for i,n in enumerate(spnames):
        q=pq.slerp(chestq,blend[i]);v=REST[n][1]-REST[n][0];end=p+q@v
        set_bone(n,p,end);spine_q[n]=q;p=end
    headq=Quaternion((0,0,1),-pyaw*.15)
    for n,fac in [('neck',.36),('upper_neck',.75),('head',1)]:
        q=chestq.slerp(headq,fac);end=p+q@(REST[n][1]-REST[n][0]);set_bone(n,p,end);p=end
    chestend=rig.pose.bones['thorax_high'].tail.copy()
    for side,s in [('L',1),('R',-1)]:
        sf='.'+side;ph=(phase+(0 if side=='L' else .5))%1
        # Foot progresses backwards on a treadmill during support, forward in swing.
        if ph<stance:
            u=ph/stance;y=-half+2*half*u; lift=0
            pitch=math.radians(-14)*(1-u/.17) if u<.17 else (math.radians(27)*smooth((u-.65)/.35) if u>.65 else 0)
        else:
            u=(ph-stance)/(1-stance);y=half*math.cos(math.pi*u)
            lift=(.155 if jog else .09)*math.sin(math.pi*u)**1.2
            pitch=math.radians(27)*(1-u)-math.radians(14)*u
        # Heel/forefoot rockers; toe extension starts at terminal support.
        toeang=-pitch*.85 if pitch>0 and ph<stance else 0
        footq=Quaternion((1,0,0),pitch)
        toq=Quaternion((1,0,0),pitch+toeang)
        ank0=REST['foot'+sf][0];mtp0=REST['toe'+sf][0]
        # Sample the actual base foot vertices, then align the minimum after rolling.
        fo=bpy.data.objects['Foot'+sf]
        footpoints=[]
        mtp=footq@(mtp0-ank0)
        for vert in fo.data.vertices:
            vg=fo.vertex_groups.get('toe'+sf);w=0
            if vg is not None:
                w=next((g.weight for g in vert.groups if g.group==vg.index),0)
            v=vert.co-ank0
            a=footq@v;b=mtp+toq@(vert.co-mtp0)
            footpoints.append(a.lerp(b,w))
        az=-min(v.z for v in footpoints)+lift+.002
        ank=Vector((s*.096,y,az))
        hip=pel+pq@Vector((s*.095,0,0))
        # Reachability uses the actual segment lengths; never scale a leg bone.
        knee=solve_knee(hip,ank,L1,L2)
        set_bone('thigh'+sf,hip,knee);set_bone('shin'+sf,knee,ank)
        ft=ank+footq@(REST['foot'+sf][1]-ank0)
        set_bone('foot'+sf,ank,ft)
        set_bone('toe'+sf,ft,ft+toq@(REST['toe'+sf][1]-mtp0))
        thighq=rig.pose.bones['thigh'+sf].matrix.to_quaternion()@arm.bones['thigh'+sf].matrix_local.to_quaternion().inverted()
        shinq=rig.pose.bones['shin'+sf].matrix.to_quaternion()@arm.bones['shin'+sf].matrix_local.to_quaternion().inverted()
        kq=thighq.slerp(shinq,.66)
        pat=knee+kq@Vector((0,-.045,.003))
        set_bone('patella'+sf,pat,pat+kq@Vector((0,0,.032)))
        clhead=chestend+chestq@Vector((s*.025,0,-.014))
        shoulder=chestend+chestq@Vector((s*.205,0,-.01))
        set_bone('clavicle'+sf,clhead,shoulder)
        # Contralateral arm swing; flexion kept independent of shoulder rotation.
        ang=math.radians(25 if jog else 19)*math.cos(2*math.pi*ph)
        upperdir=Vector((s*.08,math.sin(ang),-math.cos(ang))).normalized()
        elbow=shoulder+upperdir*(REST['upper_arm'+sf][1]-REST['upper_arm'+sf][0]).length
        flex=math.radians(82 if jog else 20)+(math.radians(10 if jog else 7)*math.sin(2*math.pi*ph))
        fdir=Quaternion((1,0,0),-flex)@upperdir
        wrist=elbow+fdir*(REST['forearm'+sf][1]-REST['forearm'+sf][0]).length
        set_bone('upper_arm'+sf,shoulder,elbow);set_bone('forearm'+sf,elbow,wrist)
        foreq=rig.pose.bones['forearm'+sf].matrix.to_quaternion()@arm.bones['forearm'+sf].matrix_local.to_quaternion().inverted()
        handend=wrist+foreq@(REST['hand'+sf][1]-REST['hand'+sf][0])
        set_bone('hand'+sf,wrist,handend)
        for bn in ['finger_%d%s'%(i,sf) for i in range(1,5)]+['thumb'+sf]:
            a,b=REST[bn];a2=wrist+foreq@(a-REST['hand'+sf][0]);b2=wrist+foreq@(b-REST['hand'+sf][0]);set_bone(bn,a2,b2)
        if side=='L':
            flexangle=math.degrees(math.pi-(hip-knee).angle(ank-knee))
            checks.append(dict(mode='jog' if jog else 'walk',phase=round(phase,6),knee_deg=flexangle,hip_z=hip.z,ankle_z=ank.z,stance=ph<stance,foot_lift=lift))

rig.animation_data_create()
for name,N,jog in [('WALK_32f',32,False),('JOG_20f',20,True)]:
    action=bpy.data.actions.new(name);action.use_fake_user=True;rig.animation_data.action=action
    for frame in range(1,N+2):
        phase=(frame-1)/N;pose(phase,jog)
        for pb in rig.pose.bones:
            pb.keyframe_insert(data_path='location',frame=frame,group=pb.name)
            pb.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=pb.name)
            pb.keyframe_insert(data_path='scale',frame=frame,group=pb.name)
    for fc in action.fcurves:
        for k in fc.keyframe_points:k.interpolation='LINEAR'
    action['period_frames']=N;action['endpoint']='Frame N+1 repeats frame 1 for interpolation. Playback excludes endpoint.'
rig.animation_data.action=None
for pb in rig.pose.bones:
    pb.location=(0,0,0);pb.rotation_quaternion=(1,0,0,0);pb.scale=(1,1,1)
for name,N,start in [('WALK_32f',32,1),('JOG_20f',20,81)]:
    tr=rig.animation_data.nla_tracks.new();tr.name=name
    strip=tr.strips.new(name,start,bpy.data.actions[name]);strip.action_frame_start=1;strip.action_frame_end=N+1;strip.repeat=2;strip.blend_type='REPLACE';strip.extrapolation='NOTHING'
scene.frame_start=1;scene.frame_end=120
for f,n in [(1,'WALK | 32f cycle / 112.5 steps per min'),(65,'REST | inspection'),(81,'JOG | 20f cycle / 180 steps per min')]:scene.timeline_markers.new(n,frame=f)
# Inspection pose is the true rest geometry, not a distorted skin snapshot.
scene.frame_set(70)
for ob in meshes:
    for modifier in ob.modifiers: modifier.show_viewport=True

# Studio, camera and deliberate graphic layout.
bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=.60,depth=.035,location=(0,0,-.022))
stage=bpy.context.object;stage.name='Studio plinth';stage.data.materials.append(ground)
bev=stage.modifiers.new('Rounded rim','BEVEL');bev.width=.012;bev.segments=3
for r in [.54,.56]:
    bpy.ops.mesh.primitive_torus_add(major_segments=128,minor_segments=8,location=(0,0,-.003),major_radius=r,minor_radius=.0014)
    bpy.context.object.data.materials.append(teal)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.045));bpy.context.object.data.materials.append(ground)
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def light(n,loc,power,size,color):
    d=bpy.data.lights.new(n,'AREA');o=bpy.data.objects.new(n,d);scene.collection.objects.link(o);o.location=loc;d.energy=power;d.shape='DISK';d.size=size;d.color=color;aim(o,(0,0,1))
light('Key',(-3,-4,5),450,4,(1,.84,.68));light('Fill',(3,-1,3),270,3,(.53,.79,1));light('Rim',(1,3,4),550,2,(.5,1,1))
camd=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',camd);scene.collection.objects.link(cam);scene.camera=cam
camd.type='ORTHO';camd.ortho_scale=2.12;cam.location=(2.5,-5,2.4);aim(cam,(0,0,.86))
for a in bpy.context.screen.areas if bpy.context.screen else []:
    if a.type=='VIEW_3D':
        a.spaces.active.region_3d.view_distance=2.5;a.spaces.active.region_3d.view_location=Vector((0,0,.9))
        a.spaces.active.shading.type='MATERIAL'
# Select the skeleton for immediate pose editing after opening.
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig
readme='''TITAN / HUMAN MOTION STUDY\nBlender 4.3.2 / meters / forward -Y / Z up\n\nSPACE to play. Timeline 1-64 walk, 65-80 rest, 81-120 jog.\nActions WALK_32f and JOG_20f include one duplicate endpoint for interpolation.\nBody: stylized mannequin, separate weighted surfaces, editable mesh + armature.\nSpine: L5-L1 + three thoracic segments, neck / upper neck / head.\nLeg lengths fixed; IK solved and baked per frame, no runtime scripts/drivers.\nFoot roll, toe bend, opposite arm swing, pelvis sway/roll/yaw, chest counter rotation.\n\nLIMITS: Artistic procedural gait inspired by the supplied article.\nNot the author's model/code. No muscle force, exact patellar tracking, fibula/talus\nsub-joints, dynamic skin/muscles, automatic foot locking, or walk/jog transition.\nNo medical/biomechanical validity claim. No Unity validation.\n'''
bpy.data.texts.new('START_HERE').write(readme)
(OUT/'motion_metrics.json').write_text(json.dumps({'bone_count':len(arm.bones),'segments_m':{'thigh':L1,'shin':L2},'sampled_frames':checks},indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'titan-human.blend'))
if os.environ.get('HUMAN_BUILD_ONLY')=='1':
    print('BUILD_FINISHED',len(arm.bones),len(meshes),flush=True)
    import sys;sys.exit(0)
scene.render.filepath=str(OUT/'titan-human-preview.png');bpy.ops.render.render(write_still=True)
# Render orthographic views with matched framing.
scene.render.resolution_x=600;scene.render.resolution_y=760;scene.cycles.samples=16
for name,loc in [('front',(0,-5,.88)),('side',(5,0,.88)),('back',(0,5,.88))]:
    cam.location=loc;aim(cam,(0,0,.88));camd.ortho_scale=1.95
    scene.render.filepath=str(OUT/('human-'+name+'.png'));bpy.ops.render.render(write_still=True)
print('BUILD_FINISHED',len(arm.bones),len(meshes))
