import fs from 'node:fs'; const D='n02/UTF-8/N02-24_'; const S=JSON.parse(fs.readFileSync(D+'RailroadSection.geojson','utf8')).features,ST=JSON.parse(fs.readFileSync(D+'Station.geojson','utf8')).features;
// [会社(N02), 路線(N02), 表示名, 色, routes.tsのid]
const M='東京地下鉄',T='東京都',O='大阪市高速電気軌道',N='名古屋市';
const L=[[M,'3号線銀座線','銀座線','#ff9500'],[M,'4号線丸ノ内線','丸ノ内線','#f62e36'],[M,'4号線丸ノ内線分岐線','丸ノ内線','#f62e36'],[M,'2号線日比谷線','日比谷線','#b5b5ac'],[M,'5号線東西線','東西線','#009bbf'],[M,'9号線千代田線','千代田線','#00bb85'],[M,'8号線有楽町線','有楽町線','#c1a470'],[M,'11号線半蔵門線','半蔵門線','#8f76d6'],[M,'7号線南北線','南北線','#00ac9b'],[M,'13号線副都心線','副都心線','#9c5e31'],
[T,'1号線浅草線','浅草線','#ec6e65'],[T,'6号線三田線','三田線','#006ab8'],[T,'10号線新宿線','新宿線','#b0bf1e'],[T,'12号線大江戸線','大江戸線','#ce045b'],
['東急電鉄','東横線','東横線','#da0442','pv-tokyu'],['東急電鉄','目黒線','目黒線','#009cd2'],['東急電鉄','田園都市線','田園都市線','#20a288'],['東急電鉄','大井町線','大井町線','#f18c43'],['東急電鉄','池上線','池上線','#ee86a7'],['東急電鉄','東急多摩川線','東急多摩川線','#ae0378'],['東急電鉄','東急新横浜線','東急新横浜線','#8a1186'],
['京王電鉄','京王線','京王線','#dd0077','pv-keio'],['京王電鉄','相模原線','相模原線','#dd0077'],['京王電鉄','高尾線','高尾線','#dd0077'],['京王電鉄','井の頭線','井の頭線','#000088'],
['小田急電鉄','小田原線','小田原線','#2288cc','pv-odakyu'],['小田急電鉄','江ノ島線','江ノ島線','#2288cc'],['小田急電鉄','多摩線','多摩線','#2288cc'],
['西武鉄道','池袋線','池袋線','#ff6600','pv-seibu'],['西武鉄道','西武有楽町線','西武有楽町線','#ff6600'],['西武鉄道','新宿線','新宿線','#0099cc'],['西武鉄道','拝島線','拝島線','#0099cc'],['西武鉄道','国分寺線','国分寺線','#33cc66'],['西武鉄道','多摩湖線','多摩湖線','#ffcc33'],['西武鉄道','多摩川線','多摩川線','#ff6600'],
['東武鉄道','伊勢崎線','伊勢崎線',null],['東武鉄道','日光線','日光線','#ffa500'],['東武鉄道','野田線','野田線','#00bfff'],['東武鉄道','東上本線','東上本線','#004098','pv-tobu'],
['京成電鉄','本線','京成本線','#0060b0'],['京成電鉄','押上線','押上線','#cd66ff'],['京成電鉄','千葉線','千葉線','#ff1e56'],['京成電鉄','成田空港線','成田空港線','#ff8620'],['京浜急行電鉄','本線','京急本線','#33c2e4'],['京浜急行電鉄','空港線','空港線','#33c2e4'],['京浜急行電鉄','久里浜線','久里浜線','#33c2e4'],['京浜急行電鉄','逗子線','逗子線','#33c2e4'],
['相模鉄道','相鉄本線','相鉄本線','#041452'],['相模鉄道','相鉄いずみ野線','いずみ野線','#041452'],['相模鉄道','相鉄新横浜線','相鉄新横浜線','#041452'],['横浜高速鉄道','みなとみらい21線','みなとみらい線','#09357f'],['首都圏新都市鉄道','常磐新線','つくばエクスプレス','#003b83','rl-tx'],['横浜市','1号線','ブルーライン（1号線）','#093f86'],['横浜市','3号線','ブルーライン（3号線）','#093f86'],['横浜市','4号線','グリーンライン（4号線）','#00a15a'],
[O,'1号線(御堂筋線)','御堂筋線','#e5171f'],[O,'2号線(谷町線)','谷町線','#522886'],[O,'3号線(四つ橋線)','四つ橋線','#0078ba'],[O,'4号線(中央線)','中央線','#019a66'],[O,'5号線(千日前線)','千日前線','#e44d93'],[O,'6号線(堺筋線)','堺筋線','#814721'],[O,'7号線(長堀鶴見緑地線)','長堀鶴見緑地線','#a9cc51'],[O,'8号線(今里筋線)','今里筋線','#ee7b1a'],
['阪急電鉄','神戸線','神戸本線','#007ac4','pv-hankyu-kobe'],['阪急電鉄','宝塚線','宝塚本線','#f26627','pv-hankyu-takarazuka'],['阪急電鉄','京都線','京都本線','#2a9b50','pv-hankyu-kyoto'],['阪急電鉄','今津線','今津線','#007ac4'],['阪急電鉄','千里線','千里線','#2a9b50'],['阪急電鉄','嵐山線','嵐山線','#2a9b50'],['阪急電鉄','箕面線','箕面線','#f26627'],
['南海電気鉄道','南海本線','南海本線','#0077ce','pv-nankai'],['南海電気鉄道','空港線','空港線','#594bac'],['南海電気鉄道','高野線','高野線','#11823c'],
['近畿日本鉄道','難波線','難波線','#d21644'],['近畿日本鉄道','奈良線','奈良線','#d21644'],['近畿日本鉄道','京都線','京都線','#fab202'],['近畿日本鉄道','橿原線','橿原線','#fab202'],['近畿日本鉄道','大阪線','大阪線','#4694d1'],['近畿日本鉄道','名古屋線','名古屋線','#153f97'],['近畿日本鉄道','南大阪線','南大阪線','#028e46'],['近畿日本鉄道','けいはんな線','けいはんな線','#32cd32'],
['京阪電気鉄道','京阪本線','京阪本線',null],['京阪電気鉄道','鴨東線','鴨東線',null],['阪神電気鉄道','本線','阪神本線',null],['阪神電気鉄道','阪神なんば線','阪神なんば線',null],
[N,'1号線東山線','東山線','#fab123'],[N,'2号線名城線','名城線','#b074d6'],[N,'4号線名城線','名城線','#b074d6'],[N,'2号線名港線','名港線','#b074d6'],[N,'3号線鶴舞線','鶴舞線','#009bbf'],[N,'6号線桜通線','桜通線','#bd342c'],
['名古屋鉄道','名古屋本線','名古屋本線','#ce1929'],['名古屋鉄道','犬山線','犬山線','#07914b'],['名古屋鉄道','常滑線','常滑線','#0072bc'],['名古屋鉄道','空港線','空港線','#0072bc'],['名古屋鉄道','津島線','津島線','#f15921'],['名古屋鉄道','瀬戸線','瀬戸線','#802990'],['名古屋鉄道','小牧線','小牧線','#ef59a1']];
const BX=[[138.95,35.12,140.65,36.42],[136.25,34.72,138.25,35.55],[134.75,34.2,136.2,35.12]]; const inb=c=>BX.some(b=>c[0]>=b[0]&&c[0]<=b[2]&&c[1]>=b[1]&&c[1]<=b[3]);
const r=(c)=>[+c[0].toFixed(4),+c[1].toFixed(4)]; const dp=(p,e)=>{if(p.length<3)return p;let m=0,k=0;const[a,b]=[p[0],p.at(-1)];for(let i=1;i<p.length-1;i++){const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1e-9;const d=(dx||dy)?Math.abs(dx*(a[1]-p[i][1])-(a[0]-p[i][0])*dy)/l:Math.hypot(p[i][0]-a[0],p[i][1]-a[1]);if(d>m){m=d;k=i}}return m>e?[...dp(p.slice(0,k+1),e).slice(0,-1),...dp(p.slice(k),e)]:[a,b]};
// 端点の一致する区間をつなぐ
const join=segs=>{segs=segs.map(s=>s.map(r));const K=p=>p.join();const E=new Map();const add=(k,i)=>{(E.get(k)??E.set(k,[]).get(k)).push(i)};segs.forEach((s,i)=>{add(K(s[0]),i);add(K(s.at(-1)),i)});const used=new Uint8Array(segs.length),out=[];
const ext=(cur)=>{for(;;){const k=K(cur.at(-1));const c=(E.get(k)??[]).filter(i=>!used[i]);if(!c.length||(E.get(k).length>2))return cur;const i=c[0];used[i]=1;const s=K(segs[i][0])===k?segs[i]:segs[i].slice().reverse();cur=[...cur,...s.slice(1)]}};
for(let i=0;i<segs.length;i++){if(used[i])continue;used[i]=1;let c=ext(segs[i]);c=ext(c.slice().reverse());out.push(c)}return out}
const res=[]; const conv=(fe)=>fe.map(f=>f.geometry.coordinates).filter(c=>c.some(inb)); let miss=[];
for(const [co,ln,nm,col,rid] of L){const fs1=S.filter(f=>f.properties.N02_004===co&&f.properties.N02_003===ln); if(!fs1.length){miss.push(co+ln);continue} const st={}; for(const f of ST.filter(f=>f.properties.N02_004===co&&f.properties.N02_003===ln)){const c=f.geometry.coordinates;const m=c[Math.floor(c.length/2)];if(inb(m))st[f.properties.N02_005]??=r(m)} const lines=join(conv(fs1)).map(s=>dp(s,0.0003)); const same=res.find(x=>x.c===co&&x.n===nm); if(same){same.l.push(...lines);same.s.push(...Object.entries(st).filter(([n])=>!same.s.some(q=>q[0]===n)).map(([n,p])=>[n,...p]))} else res.push({c:co,n:nm,o:col,r:rid,l:lines,s:Object.entries(st).map(([n,p])=>[n,...p])})}
// 東武伊勢崎線は和戸で案内色が変わるので、浅草・押上〜東武動物公園と、それより北に分ける
const jr=join(conv(S.filter(f=>/旅客鉄道$/.test(f.properties.N02_004)&&f.properties.N02_002==='2'))).map(s=>dp(s,0.0008));
// 新幹線の駅（路線ごと）
const sk={}; for(const f of ST.filter(f=>f.properties.N02_002==='1')){const p=f.properties;const c=f.geometry.coordinates;(sk[p.N02_003]??={})[p.N02_005]=r(c[Math.floor(c.length/2)])}
fs.writeFileSync('rail.json',JSON.stringify({lines:res,jr})); fs.writeFileSync('sk.json',JSON.stringify(sk)); console.log('無い',miss,res.length,'駅',res.reduce((s,x)=>s+x.s.length,0),fs.statSync('rail.json').size,'jr',jr.length); for(const k in sk)console.log(k,Object.keys(sk[k]).length,Object.keys(sk[k]).join(' ').slice(0,160));
const ys=new Set(ST.filter(f=>f.properties.N02_003==='山手線').map(f=>f.properties.N02_005));console.log('山手線',ys.size);
