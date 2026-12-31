import fs from 'node:fs'; const s=JSON.parse(fs.readFileSync('shuku.json','utf8')); const km=(a,b)=>Math.hypot((a[0]-b[0])*Math.cos(a[1]*Math.PI/180),a[1]-b[1])*111.2;
const A={tokaido:{伏見宿:'京都市伏見区京町',淀宿:'京都市伏見区淀本町',枚方宿:'枚方市三矢町',守口宿:'守口市本町'},nakasendo:{新町宿:'高崎市新町'},
nikko:{粕壁宿:'春日部市粕壁',杉戸宿:'杉戸町杉戸',幸手宿:'幸手市中',中田宿:'古河市中田',野木宿:'野木町野木',間々田宿:'小山市間々田',新田宿:'小山市羽川',石橋宿:'下野市石橋',雀宮宿:'宇都宮市雀の宮',宇都宮宿:'宇都宮市伝馬町',大沢宿:'日光市大沢町',鉢石宿:'日光市上鉢石町'},
oshu:{白沢宿:'宇都宮市白沢町',氏家宿:'さくら市氏家',喜連川宿:'さくら市喜連川',佐久山宿:'大田原市佐久山',大田原宿:'大田原市中央',鍋掛宿:'那須塩原市鍋掛',越堀宿:'那須塩原市越堀',芦野宿:'那須町芦野',白坂宿:'白河市白坂',白河宿:'白河市本町'},
koshu:{上高井戸宿:'杉並区上高井戸',国領宿:'調布市国領町',下布田宿:'調布市布田',上布田宿:'調布市小島町',下石原宿:'調布市下石原',上石原宿:'調布市上石原',駒木野宿:'八王子市裏高尾町',与瀬宿:'相模原市緑区与瀬',上鳥沢宿:'大月市富浜町鳥沢',駒橋宿:'大月市駒橋',大月宿:'大月市大月',下花咲宿:'大月市大月町花咲',下初狩宿:'大月市初狩町下初狩',中初狩宿:'大月市初狩町中初狩',白野宿:'大月市笹子町白野',阿弥陀海道宿:'大月市笹子町阿弥陀海道',黒野田宿:'大月市笹子町黒野田',甲府柳町宿:'甲府市中央',韮崎宿:'韮崎市本町'}};
s.oshu=['白沢宿','氏家宿','喜連川宿','佐久山宿','大田原宿','鍋掛宿','越堀宿','芦野宿','白坂宿','白河宿'].map((name,i)=>({no:i+1,name,link:name}));
const jobs=[];for(const k in A)for(const n in A[k])jobs.push([k,n,A[k][n]]);const nf=[];
const go=async()=>{for(let j;(j=jobs.pop());){const[k,n,q]=j;const x=s[k].find(y=>y.name===n);if(!x){nf.push('無:'+n);continue}try{const r=await(await fetch('https://msearch.gsi.go.jp/address-search/AddressSearch?q='+encodeURIComponent(q))).json();const key=q.replace(/^.*?[市区町](?=.)/,'');const c=r.filter(f=>f.properties.title.includes(key)&&(q.includes('市')?f.properties.title.includes(q.match(/^(.*?市)/)[1]):true));const f=c[0];if(!f){nf.push(n+' '+q+' '+(r[0]?.properties.title??'-'));continue}x.at=f.geometry.coordinates.map(v=>+v.toFixed(4));x.a=1;x.t=f.properties.title}catch(e){nf.push(n+e.message)}}};
await Promise.all([1,2,3,4,5,6].map(go)); console.log('未',nf);
for(const k in s){console.log(k,s[k].length,s[k].filter(x=>!x.at).map(x=>x.name).join());s[k].forEach((x,i)=>{const p=s[k][i-1];if(x.a)console.log('   ',x.name,x.t,x.at.join());if(p?.at&&x.at){const d=km(p.at,x.at);if(d<0.4||d>20)console.log('  注意',p.name,x.name,d.toFixed(1))}})}
fs.writeFileSync('shuku2.json',JSON.stringify(s));
