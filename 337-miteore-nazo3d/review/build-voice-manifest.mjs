// Regenerate the complete Lv.5 dialogue manifest from literal dialogue arrays,
// all reachable weight configurations, gate counts and progressive hints.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
// ACORN_PATH is only needed in a development environment without local acorn.
const {parse}=require(process.env.ACORN_PATH||'acorn');
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const html=fs.readFileSync(path.join(root,'lv5.html'),'utf8');
const code=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const previous=JSON.parse(fs.readFileSync(path.join(root,'voices','manifest-lv5.json'),'utf8'));
const ast=parse(code,{ecmaVersion:'latest',sourceType:'module'}),entries=new Map();
const roles=new Set(['師匠','弟子','剛腕','立て札','五行の石碑','星読みの石碑','三印の門']);
function add(who,text,existing){
 const key=who+'\n'+text;if(entries.has(key))return;
 const id=crypto.createHash('sha256').update(key).digest('hex').slice(0,14);
 const style=who==='弟子'?3:who==='剛腕'?(text.includes('ぐぬぬ')?82:81):42;
 entries.set(key,{key,who,text,style,file:previous.entries.find(e=>e.key===key)?.file||(existing?'voices/mn_'+existing+'.mp3':'voices/lv5/'+id+'-r1.mp3'),reuse:!!existing});
}
function walk(n,fn){if(!n||typeof n!=='object')return;fn(n);for(const v of Object.values(n))if(Array.isArray(v))v.forEach(x=>walk(x,fn));else if(v&&typeof v==='object')walk(v,fn);}
walk(ast,n=>{if(n.type==='ArrayExpression'&&roles.has(n.elements[0]?.value)&&typeof n.elements[1]?.value==='string')add(n.elements[0].value,n.elements[1].value,n.elements[3]?.value);});
const hints=ast.body.find(n=>n.type==='FunctionDeclaration'&&n.id.name==='pressHint');
walk(hints,n=>{if(n.type==='Literal'&&typeof n.value==='string'&&/[ぁ-んァ-ン一-龯]/.test(n.value)&&n.value.length>7)add('弟子',n.value);});
for(let a=0;a<3;a++)for(let b=0;b<3;b++)for(let c=0;c<3;c++){
 const values=[a,b,c],weights=[1,3,9];let l=0,r=0;values.forEach((v,i)=>{if(v===1)l+=weights[i];if(v===2)r+=weights[i];});
 add('剛腕',`左の皿を、右より「7」だけ重くせよ！\n1・3・9のおもりは一つずつ。使わなくてもよい。\n左 ${l} ／ 右 ${r} → 左−右 = ${l-r}\nボタンで「台→左→右→台」と動くぞ。`);
 if(l-r!==7)add('剛腕',`いまは ${l}−${r} = ${l-r} だ！\n左を7重くするんだ。配置はそのまま残してあるぞ。`);
}
for(let n=0;n<3;n++)add('三印の門',`五行・剛腕・星辰の三印が必要。\nいま ${n} / 3。まだ解いていない試練を探そう。`);
const diary='弟子の日記、最終章。雲の上の仙人山にて。村で出会った大男の剛腕さんが、今度は力を貸してくれました。師匠の知恵も、剛腕さんの力も、ひとりではできないことにつながりました。三人で鳴らした鐘の音を、ぼくは忘れません。みておれ、弟子よ。第一の旅、完。';
add('弟子',diary);
const corrections=[
 {who:'弟子',text:'師匠！ここが夜の妖怪市です…\nちょっとこわいけど、にぎやかですね！',style:3,file:'voices/mn_d4_intro1.mp3',correction:true},
 {who:'狸',text:'ポンポコ！百鬼の門が開いたぞ！\n妖怪市の夜明けじゃあ！',style:52,file:'voices/mn_t4_final.mp3',correction:true}
];
const manifest={version:2,engine:'VOICEVOX CORE 0.17.1',pronunciations:{...previous.pronunciations,妖怪市:'ようかいいち',剛腕:'ごうわん',天響:'てんきょう',星辰:'せいしん',星盤:'せいばん',三印:'さんいん'},diary,entries:[...entries.values()],corrections};
fs.writeFileSync(path.join(root,'voices','manifest-lv5.json'),JSON.stringify(manifest,null,2));
console.log(JSON.stringify({dialogueEntries:manifest.entries.length,reused:manifest.entries.filter(x=>x.reuse).length,corrections:2}));
