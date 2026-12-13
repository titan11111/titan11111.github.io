/* Stage clears persist only after the real clear diary is reached. */
(function(root){
 'use strict';
 const KEY='miteore-stage-progress-v1',files=['index.html','lv2.html','lv3.html','lv4.html','lv5.html'];let memory=[],storageFailed=false;
 function read(){if(storageFailed)return memory.slice();try{const v=JSON.parse(localStorage.getItem(KEY)||'{}');memory=Array.isArray(v.completed)?[...new Set(v.completed.filter(n=>Number.isInteger(n)&&n>=1&&n<=5))]:[];}catch(e){storageFailed=true;}return memory.slice();}
 function canPlay(stage){const c=read();return stage<5||[1,2,3,4].every(n=>c.includes(n));}
 function complete(stage){if(!Number.isInteger(stage)||stage<1||stage>5||!canPlay(stage))return false;const completed=[...new Set([...read(),stage])].sort();memory=completed;try{localStorage.setItem(KEY,JSON.stringify({version:1,completed}));}catch(e){storageFailed=true;}renderTitle();return true;}
 function nav(current){const c=read(),el=document.createElement('nav');el.className='progress-levels';el.setAttribute('aria-label','ステージ選択');
  files.forEach((f,i)=>{const n=i+1,a=document.createElement('a');a.href=f+'?v=20261213-adventure2';a.textContent=`Lv.${n}${c.includes(n)?' ✓':!canPlay(n)?' 🔒':''}`;if(n===current)a.setAttribute('aria-current','page');if(!canPlay(n)){a.setAttribute('aria-disabled','true');a.addEventListener('click',e=>{e.preventDefault();status.textContent='Lv.1〜4をすべてクリアするとLv.5が解放されます。';});}el.append(a);});return el;
 }
 const stage=Math.max(1,files.indexOf(location.pathname.split('/').pop()||'index.html')+1);let status;
 function renderTitle(){const title=document.querySelector('#title');if(!title||!status)return;title.querySelector('.progress-levels')?.remove();status.after(nav(stage));const c=read().filter(n=>n<=4);status.textContent=`Lv.1〜4は好きな順に挑戦。クリア ${c.length}/4${canPlay(5)?'｜Lv.5 解放！':'｜すべてクリアでLv.5へ'}`;
  const start=document.querySelector('#startBtn');if(stage===5){start.disabled=!canPlay(5);start.textContent=canPlay(5)?'最終試練をはじめる':'Lv.1〜4をクリアすると解放';}
 }
 function renderClear(n){const page=document.querySelector('#diaryPage');if(!page)return;page.querySelector('[data-stage-clear-nav]')?.remove();const box=document.createElement('section');box.dataset.stageClearNav='';const p=document.createElement('p');p.textContent=n===5?'すべての試練を達成。第一の旅・完。':canPlay(5)?'4つの試練を達成！Lv.5が解放されました。':'この面をクリア！次に挑む試練を選ぼう。';box.append(p,nav(n));page.append(box);}
 root.GameProgress={read,canPlay,complete,renderClear,key:KEY};
 function init(){const title=document.querySelector('#title');if(!title)return;const old=title.querySelector('a[href="lv2.html"]');old?.parentElement.remove();status=document.createElement('p');status.className='progress-status';status.setAttribute('role','status');document.querySelector('#startBtn').after(status);
  const style=document.createElement('style');style.textContent='.progress-levels{display:flex;gap:7px;justify-content:center;flex-wrap:wrap;margin:8px 0}.progress-levels a{padding:7px 12px;border-radius:14px;font:bold 14px sans-serif;text-decoration:none;background:#254c70;color:#fff;border:1px solid #cfbc87}.progress-levels a[aria-disabled="true"]{opacity:.5}.progress-levels a[aria-current="page"]{background:#ecdca9;color:#30281d}.progress-status{font-size:12px;margin:8px 12px 0;line-height:1.6}#title{overflow-y:auto;justify-content:flex-start;box-sizing:border-box;padding-top:14px;padding-bottom:14px}#title>:first-child{margin-top:auto}#title>:last-child{margin-bottom:auto}#startBtn:disabled{opacity:.55}#diary .page{max-height:85dvh;overflow-y:auto}';document.head.append(style);
  document.querySelector('#startBtn').addEventListener('click',e=>{if(!canPlay(stage)){e.preventDefault();e.stopImmediatePropagation();renderTitle();}},true);renderTitle();root.addEventListener('storage',renderTitle);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})(globalThis);
