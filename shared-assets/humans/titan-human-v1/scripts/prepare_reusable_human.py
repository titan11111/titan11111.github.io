import bpy
from pathlib import Path
import argparse, sys
parser=argparse.ArgumentParser()
parser.add_argument('--output', required=True)
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
target=Path(args.output).expanduser().resolve()
if target.exists():raise FileExistsError('Choose a new output path; existing files are preserved.')
target.parent.mkdir(parents=True,exist_ok=True)
rig=bpy.data.objects['Human_Rig']
human=bpy.data.collections.new('TITAN_Human_Base');bpy.context.scene.collection.children.link(human)
studio=bpy.data.collections.new('TITAN_Studio');bpy.context.scene.collection.children.link(studio)
for ob in list(bpy.context.scene.objects):
    dest=human if ob==rig or ob.parent==rig else studio
    for col in list(ob.users_collection):col.objects.unlink(ob)
    dest.objects.link(ob)
rig['asset_id']='titan-human-v1'
rig['append_collection']='TITAN_Human_Base'
bpy.context.scene.frame_set(70)
bpy.data.texts['START_HERE'].write('\nREUSE: File > Append > this .blend > Collection > TITAN_Human_Base.\nStudio is separate. Keep original unchanged; save derived characters under a new filename.\n')
bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
print('REUSABLE_COLLECTION_READY',len(human.objects),flush=True)
