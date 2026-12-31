// 地理院「標高タイル（dem_png）」を取得し、段彩＋陰影の地形画像を焼き込む（ビルド時のみ通信。アプリは通信しない）
// 出典: 国土地理院 標高タイル（基盤地図情報数値標高モデル等）を加工して作成
import sharp from 'sharp'; import fs from 'node:fs';
const T=256;
const sets=[
  {name:'national',z:7,lon:[122.4,146.2],lat:[23.8,45.8],q:80},
  {name:'kanto',z:10,lon:[138.75,141.0],lat:[34.85,36.7],q:76},
  {name:'chukyo-kansai',z:9,lon:[134.3,138.6],lat:[33.9,35.9],q:76},
];
const tx=(lon,z)=>(lon+180)/360*2**z;
const ty=(lat,z)=>{const r=lat*Math.PI/180;return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*2**z};
const lonOf=(x,z)=>x/2**z*360-180, latOf=(y,z)=>Math.atan(Math.sinh(Math.PI*(1-2*y/2**z)))*180/Math.PI;
const ramp=[[0,[86,118,98]],[60,[104,134,104]],[200,[128,146,106]],[500,[150,148,106]],[1000,[160,140,108]],[1700,[172,156,136]],[2500,[206,200,192]],[3800,[240,240,240]]];
const tint=h=>{for(let i=1;i<ramp.length;i++)if(h<=ramp[i][0]){const[a,ca]=ramp[i-1],[b,cb]=ramp[i],t=Math.max(0,(h-a)/(b-a));return ca.map((c,j)=>c+(cb[j]-c)*t)}return ramp.at(-1)[1]};
const meta={};
await Promise.all(sets.map(async s=>{
  const x0=Math.floor(tx(s.lon[0],s.z)),x1=Math.floor(tx(s.lon[1],s.z)),y0=Math.floor(ty(s.lat[1],s.z)),y1=Math.floor(ty(s.lat[0],s.z));
  const W=(x1-x0+1)*T,H=(y1-y0+1)*T,h=new Float32Array(W*H).fill(NaN);const jobs=[];
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)jobs.push([x,y]);
  let miss=0;const work=async()=>{for(let j;(j=jobs.pop());){const[x,y]=j;const r=await fetch(`https://cyberjapandata.gsi.go.jp/xyz/dem_png/${s.z}/${x}/${y}.png`);if(!r.ok){miss++;continue}
    const {data,info}=await sharp(Buffer.from(await r.arrayBuffer())).removeAlpha().raw().toBuffer({resolveWithObject:true});
    for(let v=0;v<T;v++)for(let u=0;u<T;u++){const i=(v*T+u)*info.channels;const n=data[i]*65536+data[i+1]*256+data[i+2];if(n===8388608)continue;h[((y-y0)*T+v)*W+(x-x0)*T+u]=(n<8388608?n:n-16777216)*0.01}}};
  const total=jobs.length;await Promise.all(Array.from({length:6},work));
  const mpp=156543.03*Math.cos(36*Math.PI/180)/2**s.z,ex=s.z<=7?5:s.z===9?2.6:2;const out=Buffer.alloc(W*H*4);
  const g=(x,y,d)=>{x=Math.min(W-1,Math.max(0,x));y=Math.min(H-1,Math.max(0,y));const v=h[y*W+x];return Number.isNaN(v)?Math.min(d,0):v};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const e=h[y*W+x];if(Number.isNaN(e))continue;
    const dx=(g(x+1,y,e)-g(x-1,y,e))/(2*mpp)*ex,dy=(g(x,y+1,e)-g(x,y-1,e))/(2*mpp)*ex;const len=Math.hypot(dx,dy,1);
    const sh=Math.max(0,(-dx*-0.5+ -dy*-0.5+0.7071)/len);const f=0.42+0.72*sh;const c=tint(Math.max(0,e));const i=(y*W+x)*4;for(let k=0;k<3;k++)out[i+k]=Math.min(255,c[k]*f);out[i+3]=255}
  await sharp(out,{raw:{width:W,height:H,channels:4}}).webp({quality:s.q,alphaQuality:80}).toFile(`src/assets/relief-${s.name}.webp`);
  meta[s.name]={west:lonOf(x0,s.z),east:lonOf(x1+1,s.z),north:latOf(y0,s.z),south:latOf(y1+1,s.z),width:W,height:H};
  console.log(s.name,W,H,'tiles',total,'missing',miss,fs.statSync(`src/assets/relief-${s.name}.webp`).size);
}));
fs.writeFileSync('src/data/relief.json',JSON.stringify(meta,null,1));
