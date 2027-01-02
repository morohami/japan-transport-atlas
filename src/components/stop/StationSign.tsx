import { ArrowLeft, ArrowRight } from 'lucide-react';
import './stop.css';
/** 看板の色。宿場は茶、関所・渡し・橋は赤、電車は緑、新幹線は朱 */
export type SignKind = 'post' | 'mark' | 'sta' | 'shin';
export interface Side { name: string; /** 隣までの距離 */ far?: string; /** ないときは、名前だけ出す */ go?: () => void }
/** 駅の看板。白い板に名前、色の帯に前後の駅や宿場。宿場・関所・電車の駅・新幹線の駅で同じもの。読み進めても、帯は上に残る */
export function StationSign({ kind, name, sub, more, prev, next, mid, unit = '', h: H = 'h2' }: { kind: SignKind; name: string; /** 名前の上の1行 */ sub?: string; more?: string; prev?: Side; next?: Side; /** 前後がない所で、帯に書く言葉 */ mid?: string; /** 読み上げで、名前の前に置く言葉 */ unit?: string; h?: 'h2' | 'h3' }) {
  const side = (o: Side | undefined, back: boolean) => <button disabled={!o?.go} onClick={o?.go} aria-label={o ? `${back ? '前' : '次'}の${unit || '所'}、${o.name}へ` : back ? '出発点' : 'ここで終わり'}>{back && <ArrowLeft size={17} />}<span>{o?.name}{o?.far && <small>{o.far}</small>}</span>{!back && <ArrowRight size={17} />}</button>;
  const n = name.length;
  return <header className={`ss ss-${kind}${n > 14 ? ' n3' : n > 9 ? ' n2' : n > 6 ? ' n1' : ''}`}><p className="ss-sub">{sub}{more && <span>{more}</span>}</p><H>{name}</H>
    {prev || next || !mid ? <div className="ss-band jn-sign">{side(prev, true)}<i />{side(next, false)}</div> : <p className="ss-band ss-mid">{mid}</p>}</header>;
}
