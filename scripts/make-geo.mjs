// jpn-atlas（国土地理院 地球地図日本 2016 由来・BSD-3）を緯度経度に戻し、都道府県だけの軽いTopoJSONにする
import fs from 'node:fs'; import {geoAzimuthalEqualArea} from 'd3-geo'; import {feature} from 'topojson-client';
const t=JSON.parse(fs.readFileSync('node_modules/jpn-atlas/japan/japan.json'));
const p=geoAzimuthalEqualArea().center([138.5,35.7]).rotate([-138.5,-35.7]).scale(1700).translate([2500,-1930]);
const {scale:[sx,sy],translate:[ox,oy]}=t.transform; const pref=t.objects.prefectures;
const used=new Map(),arcs=[]; const re=a=>Array.isArray(a)?a.map(re):(()=>{const i=a<0?~a:a;if(!used.has(i)){used.set(i,arcs.length);let x=0,y=0;const pts=[];for(const[dx,dy]of t.arcs[i]){x+=dx;y+=dy;const[l,m]=p.invert([x*sx+ox,y*sy+oy]);const q=[+l.toFixed(3),+m.toFixed(3)];const e=pts.at(-1);if(!e||e[0]!==q[0]||e[1]!==q[1])pts.push(q)}{const last=pts.at(-1),k=[pts[0]];for(const q of pts.slice(1,-1)){const e=k.at(-1);if(Math.hypot(q[0]-e[0],q[1]-e[1])>0.0045)k.push(q)}if(pts.length>1)k.push(last);else k.push(pts[0]);pts.length=0;pts.push(...k)}arcs.push(pts)}const j=used.get(i);return a<0?~j:j})();
const geometries=pref.geometries.map(g=>({type:g.type,id:g.id,arcs:re(g.arcs)}));
const out={type:'Topology',arcs,objects:{prefectures:{type:'GeometryCollection',geometries}}};
fs.writeFileSync('src/data/japan-prefectures.topo.json',JSON.stringify(out));
const f=feature(out,out.objects.prefectures);let b=[999,999,-999,-999];for(const x of f.features)for(const poly of x.geometry.type==='Polygon'?[x.geometry.coordinates]:x.geometry.coordinates)for(const[l,m]of poly[0]){b=[Math.min(b[0],l),Math.min(b[1],m),Math.max(b[2],l),Math.max(b[3],m)]}
console.log(f.features.length,'prefs bbox',b,'bytes',fs.statSync('src/data/japan-prefectures.topo.json').size);
