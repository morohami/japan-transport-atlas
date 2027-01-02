import { ArrowLeft, ArrowRight } from 'lucide-react';
import './stop.css';
/** 看板の色。宿場は茶、関所・渡し・橋は赤、電車は緑、新幹線は朱 */
export type SignKind = 'post' | 'mark' | 'sta' | 'shin';
export interface Side { name: string; /** 隣までの距離 */ far?: string; go: () => void }
/** 駅の看板。白い板には名前だけ。色の帯に、前後の駅や宿場と、まん中に今いる所（道や線の名前、順番、距離）。宿場・関所・電車の駅・新幹線の駅で同じもの */
export function StationSign({ kind, name, at, tail, note, prev, next, unit = '所', h: H = 'h2' }: { kind: SignKind; name: string; /** 帯のまん中の1行目 */ at?: string; /** 狭いときは省く言葉 */ tail?: string; /** 帯のまん中の2行目 */ note?: string; prev?: Side; next?: Side; /** 読み上げで、名前の前に置く言葉 */ unit?: string; h?: 'h2' | 'h3' }) {
  const side = (o: Side | undefined, back: boolean) => <button disabled={!o} onClick={o?.go} aria-label={o ? `${back ? '前' : '次'}の${unit}、${o.name}へ` : back ? '出発点' : 'ここで終わり'}>{back && <ArrowLeft size={17} />}<span>{o?.name}{o?.far && <small>{o.far}</small>}</span>{!back && <ArrowRight size={17} />}</button>;
  const n = name.length;
  return <header className={`ss ss-${kind}${n > 14 ? ' n3' : n > 9 ? ' n2' : n > 6 ? ' n1' : ''}`}><H>{name}</H><div className="ss-band jn-sign">{side(prev, true)}<p>{at && <b>{at}{tail && <i>{tail}</i>}</b>}{note && <span>{note}</span>}</p>{side(next, false)}</div></header>;
}
