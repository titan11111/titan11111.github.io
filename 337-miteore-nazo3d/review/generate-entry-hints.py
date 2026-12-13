"""Generate the four added entry hints and extend the recorded override map."""
import json,os,subprocess
from pathlib import Path
from voicevox_core.blocking import Onnxruntime,OpenJtalk,Synthesizer,VoiceModelFile
from pronunciation import spoken
ROOT=Path(__file__).resolve().parent.parent;HOME=Path(os.environ['VOICEVOX_HOME'])
s=Synthesizer(Onnxruntime.load_once(filename=str(next(HOME.glob('voicevox_onnxruntime-*/lib/libvoicevox_onnxruntime.so.*')))),OpenJtalk(str(HOME/'open_jtalk_dic_utf_8-1.11')),acceleration_mode='CPU',cpu_num_threads=2)
with VoiceModelFile.open(str(HOME/'0.vvm')) as m:s.load_voice_model(m)
entries=json.loads((ROOT/'review/entry-hint-voices.json').read_text())+json.loads((ROOT/'review/hint-reading-voices.json').read_text());overrides=json.loads((ROOT/'voices/reading-overrides.json').read_text())
for e in entries:
 e['spoken']=spoken(e['text']);q=s.create_audio_query(e['spoken'],3);q.speed_scale=1.06;q.intonation_scale=1.08;q.pre_phoneme_length=.08;q.post_phoneme_length=.12;q.output_sampling_rate=24000;q.output_stereo=False;e['kana']=q.kana
 subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','48k',str(ROOT/e['file'])],input=s.synthesis(q,3),check=True);overrides[e['id']]=e['file']
(ROOT/'voices/reading-overrides.json').write_text(json.dumps(overrides,ensure_ascii=False,indent=2));(ROOT/'review/hint-reading-generation.json').write_text(json.dumps(entries,ensure_ascii=False,indent=2))
