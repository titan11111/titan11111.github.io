"""Audit source readings and regenerate explicitly normalized selected recordings.
Human listening and accent quality are reported separately from text/decoder checks.
VOICEVOX_HOME and PYTHONPATH point to official local CORE dependencies.
"""
import json,os,subprocess,re
from pathlib import Path
from voicevox_core.blocking import Onnxruntime,OpenJtalk,Synthesizer,VoiceModelFile
from pronunciation import spoken,READINGS
ROOT=Path(__file__).resolve().parent.parent;HOME=Path(os.environ['VOICEVOX_HOME'])
s=Synthesizer(Onnxruntime.load_once(filename=str(next(HOME.glob('voicevox_onnxruntime-*/lib/libvoicevox_onnxruntime.so.*')))),OpenJtalk(str(HOME/'open_jtalk_dic_utf_8-1.11')),acceleration_mode='CPU',cpu_num_threads=2)
for n in [0,10,12,15]:
 with VoiceModelFile.open(str(HOME/f'{n}.vvm')) as m:s.load_voice_model(m)
source=json.loads((ROOT/'review/reading-source-dialogues.json').read_text());manifest=json.loads((ROOT/'voices/manifest-lv5.json').read_text());overrides={};results=[]
risk=['通','小鐘','升','氵','理（','真は','八卦','勾玉','祠','鳴子','太刀筋','百鬼','提灯']
selected=[e for e in source if e['who'] in ['師匠','弟子','剛腕','立て札','石碑','竹の精'] and any(w in e['text'] for w in risk)]
# Explicit progressive hints not represented by literal dialogue arrays.
selected += [dict(id='h3_k2',who='弟子',text='額の札は「氵」「竜」「木」…どれかがニセ札です！'),dict(id='h3_c2',who='弟子',text='左に「氵」、右に「竜」で「滝」です！'),dict(id='h3_c1',who='弟子',text='左に「氵（さんずい）」、右に…水を得た竜！'),dict(id='h3_m2',who='弟子',text='五升に汲む→三升に移す→三升を空ける→三升に移す→五升に汲む→三升に移す→升へ注ぐ、です！'),dict(id='h3_m1',who='弟子',text='まず五升桶をいっぱいにして、三升桶に移すと…五升桶には二升残りますね！')]
for e in selected:
 e=dict(e);e['file']='voices/readings/'+e['id']+'-r1.mp3';e['style']=3 if e['who']=='弟子' else 81 if e['who']=='剛腕' else 42;e['spoken']=spoken(e['text']);overrides[e['id']]=e['file'];results.append(e)
for e in manifest['entries']:
 if e.get('reuse'):continue
 e['spoken']=spoken(e['text']);e['file']=re.sub(r'(?:-r[12])?\.mp3$','-r1.mp3',e['file']);results.append(e)
for i,e in enumerate(results):
 q=s.create_audio_query(e['spoken'],e['style']);q.speed_scale=1.06 if e['who']=='弟子' else 1.02;q.pitch_scale=-.045 if e['who']=='剛腕' else 0;q.intonation_scale=1.08;q.pre_phoneme_length=.08;q.post_phoneme_length=.12;q.output_sampling_rate=24000;q.output_stereo=False;e['kana']=q.kana
 p=ROOT/e['file'];p.parent.mkdir(exist_ok=True,parents=True)
 if not p.exists():subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','48k',str(p)],input=s.synthesis(q,e['style']),check=True)
 print(i+1,len(results),e['file'],flush=True)
(ROOT/'voices/reading-overrides.json').write_text(json.dumps(overrides,ensure_ascii=False,indent=2))
manifest['pronunciations'].update(READINGS);(ROOT/'voices/manifest-lv5.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
(ROOT/'review/reading-audit.json').write_text(json.dumps({'source_literal_dialogues':len(source),'lv5_variants':len(manifest['entries']),'regenerated':len(results),'human_listening':'NOT_TESTED','entries':results},ensure_ascii=False,indent=2))
