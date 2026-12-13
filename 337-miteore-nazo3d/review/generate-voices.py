"""Generate the recorded Lv.5 dialogue and two corrected Lv.4 lines.

Requires VOICEVOX CORE 0.17.1, its official CPU ONNX runtime, Open JTalk
dictionary and VVMs 0/10/12/15. Set VOICEVOX_HOME to those local dependencies.
Only generated mp3s and their manifest belong in the public game repository.
"""
import io,json,os,re,subprocess,time,wave
from pathlib import Path
from voicevox_core.blocking import Onnxruntime,OpenJtalk,Synthesizer,VoiceModelFile

ROOT=Path(__file__).resolve().parent.parent
ENGINE=Path(os.environ['VOICEVOX_HOME'])
manifest=json.loads((ROOT/'voices/manifest-lv5.json').read_text())

def spoken(text):
    for old,new in manifest['pronunciations'].items():text=text.replace(old,new)
    text=text.replace('木→火→土→金→水','もく、か、ど、きん、すい').replace('木・火・土・金・水','もく、か、ど、きん、すい')
    text=text.replace('五行','ごぎょう').replace('Ａ','エー').replace('✨','').replace('／','、').replace('→','、').replace('−','ひく').replace('=','は')
    text=re.sub(r'(?<!\d)-(\d+)',r'マイナス\1',text)
    return text.replace('\n','。').replace('…','、')

def main():
    ort=next(ENGINE.glob('voicevox_onnxruntime-*/lib/libvoicevox_onnxruntime.so.*'))
    synth=Synthesizer(Onnxruntime.load_once(filename=str(ort)),OpenJtalk(str(ENGINE/'open_jtalk_dic_utf_8-1.11')),acceleration_mode='CPU',cpu_num_threads=2)
    for n in [0,10,12,15]:
        with VoiceModelFile.open(str(ENGINE/'models'/f'{n}.vvm')) as m:synth.load_voice_model(m)
    entries=[x for x in manifest['entries'] if not x.get('reuse')]+manifest['corrections']
    start=time.time();results=[]
    for i,e in enumerate(entries):
        target=ROOT/e['file'];target.parent.mkdir(exist_ok=True,parents=True)
        e['spoken']=spoken(e['text'])
        if not target.exists() or e.get('correction'):
            q=synth.create_audio_query(e['spoken'],e['style'])
            q.speed_scale=1.06 if e['who']=='弟子' else 1.02
            q.pitch_scale=-.045 if e['who']=='剛腕' else 0
            q.intonation_scale=1.08
            q.pre_phoneme_length=.08;q.post_phoneme_length=.12;q.output_sampling_rate=24000;q.output_stereo=False
            wav=synth.synthesis(q,e['style'])
            subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i','pipe:0','-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','48k',str(target)],input=wav,check=True)
        info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration,size','-of','json',str(target)]))['format']
        results.append({'file':e['file'],'style':e['style'],'seconds':float(info['duration']),'bytes':int(info['size']),'pronunciation':e['spoken']})
        print(f"{i+1}/{len(entries)} {e['who']} {target.name} {info['duration']}s elapsed={time.time()-start:.1f}s",flush=True)
    (ROOT/'voices/manifest-lv5.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
    (ROOT/'review/lv5-voice-generation.json').write_text(json.dumps({'engine':manifest['engine'],'generated':len(results),'entries':results,'total_bytes':sum(x['bytes'] for x in results),'pronunciation_override':'妖怪市=ようかいいち'},ensure_ascii=False,indent=2))

if __name__=='__main__':main()
