import { useEffect, useState } from 'react';
import { fromXY, toXY } from '../../lib/geo';
/** 任意で重ねる地理院タイル（淡色地図）。読めなくても下の同梱地図はそのまま残る */
export function GsiTiles({ view, size, clipId }: { view: { x: number; y: number; k: number }; size: { w: number; h: number }; clipId?: string }) {
  const [fail, setFail] = useState(0); const [ok, setOk] = useState(0);
  const z = Math.max(5, Math.min(17, Math.round(Math.log2((view.k * 1000) / 24 * 360 / 256)))); const n = 2 ** z;
  const [w, no] = fromXY(-view.x / view.k, -view.y / view.k), [e, so] = fromXY((size.w - view.x) / view.k, (size.h - view.y) / view.k);
  const tx = (l: number) => Math.floor(((l + 180) / 360) * n), ty = (l: number) => Math.floor(((1 - Math.asinh(Math.tan((l * Math.PI) / 180)) / Math.PI) / 2) * n);
  const lat = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI; const ts: { x: number; y: number }[] = [];
  for (let x = tx(w); x <= tx(e) && ts.length < 120; x++) for (let y = ty(no); y <= ty(so) && ts.length < 120; y++) ts.push({ x, y });
  useEffect(() => { document.documentElement.dataset.gsi = fail && !ok ? 'failed' : ok ? 'ok' : 'loading'; return () => { delete document.documentElement.dataset.gsi; }; }, [fail, ok]);
  return <g className={clipId ? 'gsi gsi-swipe' : 'gsi'} clipPath={clipId ? `url(#${clipId})` : undefined}>{ts.map(({ x, y }) => { const [a, b] = toXY([(x / n) * 360 - 180, lat(y)]), [c, d] = toXY([((x + 1) / n) * 360 - 180, lat(y + 1)]); return <image key={`${z}/${x}/${y}`} href={`https://cyberjapandata.gsi.go.jp/xyz/pale/${z}/${x}/${y}.png`} x={a} y={b} width={c - a} height={d - b} preserveAspectRatio="none" onLoad={() => setOk((v) => v + 1)} onError={(ev) => { ev.currentTarget.style.display = 'none'; setFail((v) => v + 1); }} />; })}</g>;
}
