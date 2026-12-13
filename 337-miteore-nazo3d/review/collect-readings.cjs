const fs=require('fs'),a=require(process.env.ACORN_PATH||'acorn');let out=[];
for(const page of ['index.html','lv2.html','lv3.html','lv4.html','lv5.html']){
const code=fs.readFileSync(page,'utf8').match(/<script type="module">([\s\S]*?)<\/script>/)[1],ast=a.parse(code,{ecmaVersion:'latest',sourceType:'module'});
function walk(n){if(!n||typeof n!=='object')return;
if(n.type==='ArrayExpression'&&n.elements[0]?.type==='Literal'&&n.elements[1]?.type==='Literal'&&/[師匠弟子商人剛腕石碑札狐狸鬼僧声表精]/.test(n.elements[0].value)&&typeof n.elements[1].value==='string'&&n.elements[3]?.type==='Literal')out.push({page,who:n.elements[0].value,text:n.elements[1].value,id:n.elements[3].value});
for(const v of Object.values(n))if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')walk(v);
}walk(ast);
}fs.writeFileSync('review/reading-source-dialogues.json',JSON.stringify(out,null,2));console.log(out.length);
