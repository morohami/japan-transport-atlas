import { terrainCases } from '../data/terrainCases';
import { landmarks } from '../data/landmarks';
import { posts } from '../data/posts';
import { routeById, routes } from '../data/routes';
/** 文章の中の名前から飛ぶ先。route=地図の線、terr=地形、mark=関所・橋、post=宿場、node=町、tree=技術と制度 */
export type Go = { k: 'route' | 'terr' | 'mark' | 'post' | 'node' | 'tree'; id: string };
const dict = new Map<string, Go>(); const put = (name: string, k: Go['k'], id: string) => { if (name.length > 1 && !dict.has(name)) dict.set(name, { k, id }); };
const say = (k: Go['k'], o: Record<string, string>) => Object.entries(o).forEach(([id, l]) => l.split(' ').forEach((n) => put(n, k, id)));
/* 同じ名前が2つあるときは、先に書いた方へ飛ぶ */
say('terr', { tone: '利根川東遷 利根川の東遷', arakawa: '荒川西遷 荒川放水路', yodogawa: '宇治川 巨椋池 文禄堤 安治川 新淀川 淀川', yamatogawa: '大和川', kitakami: '北上川', shinano: '大河津分水 大河津分水路 信濃川', agano: '阿賀野川', kiso: '木曽三川 船頭平閘門', omono: '雄物川', kushiro: '釧路川', hakone: '新丹那トンネル 箱根峠 丹那 箱根', satta: '薩埵峠', suzuka: '鈴鹿峠', usui: '碓氷峠', shiojiri: '塩尻峠', sasago: '笹子峠', nakayama: '十三本木峠', mikuni: '三国峠 谷川連峰 谷川岳', kinome: '木ノ芽峠 北陸トンネル', oyama: '大山峠', kunimi: '国見峠', misaka: '神坂峠 恵那山トンネル', ousaka: '逢坂山', oyashirazu: '親不知', tawarazaka: '俵坂峠', kurikara: '倶利伽羅峠', fukasaka: '深坂越 深坂峠', futae: '二重峠', kinmeiji: '欽明路峠', 'misaka-iyo': '三坂峠', tosaka: '鳥坂峠', sasagamine: '笹ヶ峰', kankuu: '関西国際空港 関空', setogawa: '瀬戸川', yokota: '横田川 横田の渡し', oigawa: '大井川', rokugo: '六郷川 六郷の渡し', banyu: '馬入川', sakawa: '酒匂川', fujikawa: '富士川', okitsu: '興津川', abekawa: '安倍川', tenryugawa: '天竜川', imagire: '今切 今切の渡し', shichiri: '七里の渡し', 'kanmon-strait': '関門海峡', seikan: '津軽海峡', 'honshi-case': '本四架橋 本州四国連絡橋', sumida: '隅田川' });
say('route', { 'edo-tokaido': '東海道', 'edo-koshu': '甲州道中 甲州街道', 'edo-nikko': '日光道中 日光街道', 'edo-oshu': '奥州道中 奥州街道', 'edo-kyokaido': '京街道', 'edo-tone': '利根川水運', 'edo-mogami': '最上川舟運 最上川の舟運', 'edo-yodo': '淀川舟運 淀川の舟運', 'edo-kitamae': '北前船', 'edo-nishimawari': '西廻り航路', 'edo-higashimawari': '東廻り航路', 'edo-higaki': '菱垣廻船 樽廻船', 'edo-biwa': '丸子船', 'edo-shichiri': '七里半越', 'edo-saba': '鯖街道', 'edo-mikuni': '三国街道', 'edo-saigoku': '西国街道', 'edo-nagasaki': '長崎街道', 'edo-ise': '伊勢街道', 'rl-shimbashi': '新橋〜横浜', 'rl-tanna': '丹那トンネル', 'rl-joetsu': '上越線 清水トンネル', 'rl-kanmon': '関門トンネル 関門鉄道トンネル', 'rl-seikan-tunnel': '青函トンネル', 'sea-seikan': '青函連絡船', 'ex-tomei': '東名高速 東名', 'ex-meishin': '名神高速 名神', 'ex-chuo': '中央道', 'ex-kanetsu': '関越道 関越トンネル', 'ex-shintomei-1': '新東名高速道路 新東名高速 新東名', 'nr-shin4': '新4号国道', 'ring-c2': '中央環状線', 'ring-c3': '外環道 外環', 'ring-c4': '圏央道', 'ring-nagoya': '名二環', 'ex-isewangan': '伊勢湾岸道', 'br-akashi': '明石海峡大橋', 'br-seto': '瀬戸大橋', 'ex-aqualine': 'アクアライン', 'sk-hokuriku-1': '北陸新幹線', 'sk-tohoku': '東北新幹線', 'sk-hokkaido': '北海道新幹線' });
say('tree', { civ_bakufu: '参勤交代 宿駅制', tech_ekisei: '駅伝制 駅家', civ_ritsuryo: '律令制 五畿七道', civ_rail_law: '鉄道国有法', civ_shinkansen_law: '全国新幹線鉄道整備法 整備新幹線', civ_jnr_reform: '国鉄分割民営化 分割民営化', civ_deep_act: '大深度地下使用法', civ_strategic_port: '国際コンテナ戦略港湾', tech_shield_deep: 'シールド工法', civ_meiji_road: '太政官達' });
for (const r of routes) if (r.mode !== 'air' && !r.status) { const n = r.name.replace(/（.*/, ''); if (!/[〜・（]/.test(n) && n !== '北陸道') put(n, 'route', r.id); }
for (const l of landmarks) put(l.name.replace(/（.*|跡$/g, ''), 'mark', l.id);
for (const p of posts) if (p.name.length > 2) put(p.name, 'post', p.id);
say('node', { nihonbashi: '日本橋', shinjuku: '新宿', shibuya: '渋谷', shinagawa: '品川', ikebukuro: '池袋', yokohama: '横浜', omiya: '大宮', musashikosugi: '武蔵小杉', nagareyama: '流山おおたかの森 流山', kyoto: '京都', osaka: '大阪', nagoya: '名古屋', hakata: '博多', sapporo: '札幌', kanazawa: '金沢', 'sakata-niigata': '酒田 新潟', haneda: '羽田空港 羽田' });
/** 古代の話の中では、同じ名前でも古代の官道へ飛ぶ */
export const ancient = new Map<string, Go>(Object.entries({ 東海道: 'anc-tokaido', 東山道: 'anc-tosando', 北陸道: 'anc-hokurikudo', 山陰道: 'anc-sanindo', 山陽道: 'anc-sanyodo', 南海道: 'anc-nankaido', 西海道: 'anc-saikaido' }).map(([n, id]) => [n, { k: 'route' as const, id }]));
export const linkNames = dict; export const caseIds = new Set(terrainCases.map((b) => b.id));
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); let re: RegExp | undefined;
const word = /[一-龠々ヶァ-ヴー]/;
/** 文を、飛べる言葉とそれ以外に分ける。同じ行き先は、ひとつの文の中で最初の1回だけ */
export function linkify(text: string, here: (g: Go) => boolean, seen: Set<string>, era?: number): (string | { t: string; go: Go })[] {
  re ??= new RegExp([...new Set([...dict.keys(), ...ancient.keys()])].sort((a, b) => b.length - a.length).map(esc).join('|'), 'g'); const out: (string | { t: string; go: Go })[] = []; let at = 0;
  for (const m of text.matchAll(re)) { const n = m[0], i = m.index, go = (era === 1 ? ancient.get(n) : undefined) ?? dict.get(n); if (!go) continue; const a = text[i - 1] ?? '', b = text[i + n.length] ?? ''; const key = go.k + go.id;
    /* 「横浜線」の「横浜」のように、長い言葉の一部であるものは飛ばす */
    if ((word.test(a) && n.length < 5) || (word.test(b) && (n.length < 4 || /[線町市駅区県府]/.test(b))) || seen.has(key) || here(go) || (go.k === 'route' && !routeById.has(go.id))) continue;
    seen.add(key); if (i > at) out.push(text.slice(at, i)); out.push({ t: n, go }); at = i + n.length; }
  if (at < text.length) out.push(text.slice(at)); return out; }
