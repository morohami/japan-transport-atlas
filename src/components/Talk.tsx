import type { Line } from '../data/hiza';
/** 掛け合い。弥次さんは左、喜多さんは右。話す人のない行はト書き */
export function Talk({ lines }: { lines: readonly Line[] }) {
  return <ol className="talk">{lines.map(([who, say], i) => <li key={i} className={who === '弥次' ? 'yaji' : who === '喜多' ? 'kita' : who ? 'other' : 'act'}>{who && lines[i - 1]?.[0] !== who && <b>{who === '弥次' || who === '喜多' ? who + 'さん' : who}</b>}<p>{say}</p></li>)}</ol>;
}
