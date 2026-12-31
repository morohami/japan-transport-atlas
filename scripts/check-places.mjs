// 陸上の地名を地理院の住所検索と突き合わせる（公開地名だけを送る）
import fs from 'node:fs';const s=fs.readFileSync('src/data/places.ts','utf8');const P=[...s.matchAll(/([^\s,{:\/]+):\[([\d.]+),([\d.]+)\]/g)].map(m=>[m[1],+m[2],+m[3]]);
const skip=/沖|灘|湾|海峡|水道|国府|JCT|京$|峠|関$|口$|南$|東$|港$|佐渡|明石/;const Q=P.filter(p=>!skip.test(p[0])),bad=[],none=[];
const alias={関宿:'野田市関宿',伏見:'京都市伏見区',府中:'府中市 東京都'};
const run=async()=>{for(let p;(p=Q.pop());){const sta=p[0].replace(/IC$/,'');const best={d:1e9};for(const q of [alias[p[0]]||sta+'駅',sta]){try{const r=await (await fetch('https://msearch.gsi.go.jp/address-search/AddressSearch?q='+encodeURIComponent(q))).json();for(const f of r.slice(0,400)){const[x,y]=f.geometry.coordinates;const d=Math.hypot((x-p[1])*91,(y-p[2])*111);if(d<best.d){best.d=d;best.t=f.properties.title;best.c=[x.toFixed(3),y.toFixed(3)]}}}catch{}if(best.d<4)break}
 if(best.d>1e8)none.push(p[0]);else if(best.d>5)bad.push(`${p[0]} ${p[1]},${p[2]} → ${best.t} ${best.c} ${best.d.toFixed(0)}km`)}};
await Promise.all(Array.from({length:8},run));console.log('地点',P.length,'5km超',bad.length,'\n'+bad.join('\n'),'\n該当なし',none.join(' '));
