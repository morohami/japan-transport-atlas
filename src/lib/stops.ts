/** 線ごとの駅の並びと、種別ごとの停車。t=種別、s=[駅の番号, 種別ごとの印]。1=停まる 2=一部が停まる 0=通過 -=走らない */
export interface StopList { n: string; t: string[]; s: [number, string][]; /** 照らし合わせた会社の案内。会社、題、URL、いつの版か */ src?: [string, string, string, string]; /** まだ照らし合わせていない種別 */ un?: string[]; /** 平日の定期列車が駅に停まる本数［下り, 上り］。駅ごと、種別ごと。s と t と同じ並び */ day?: ([number, number] | null)[][] }
let p: Promise<StopList[]> | undefined;
export const stopData = () => (p ??= import('../data/stops.json').then((m) => m.default as unknown as StopList[]).catch((e) => { p = undefined; throw e; }));
