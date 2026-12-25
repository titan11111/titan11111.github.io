// 日本語の改行。行の頭に来てはいけない字（ん・っ・ー・句読点など）を前の字につなぎ、言葉の途中でも切らない
const HEAD=/^[んンッっゃゅょャュョぁぃぅぇぉァィゥェォゎヮー〜、。，．・…！？!?」』）】〉》　]/, KANA=/^[ぁ-ん]{1,2}$/, WJ='\u2060', AUX=/^(ましょう|しょう|ません|せん|ました|した|でしょう|でした|ください)/, MAX=9;
const seg=globalThis.Intl?.Segmenter?new Intl.Segmenter('ja',{granularity:'word'}):null, cut=t=>seg?[...seg.segment(t)].map(s=>s.segment):[...t];
// 切ってはいけないかたまりに分ける。助詞・語尾・送りがな・数の単位は、前の言葉につける
export function units(t){ const U=[]; for(const s of cut(t)){ const u=U.at(-1),joined=u!=null&&!/[　、。！？]$/.test(u)&&(u+s).length<=MAX&&(KANA.test(s)||AUX.test(s)||/[一-龠々]$/.test(u)&&/^[ぁ-ん]/.test(s)||/[0-9]$/.test(u)); if(u!=null&&(HEAD.test(s)||joined))U[U.length-1]=u+s; else U.push(s) } return U }
// 1文字ずつの配列。かたまりの中は「つなぎ文字」でとめる
export const chars=t=>units(t).flatMap(u=>{ const c=[...u]; return c.map((x,i)=>i<c.length-1?x+WJ:x) });
export const jp=t=>chars(t).join('');
