/** 戻ってきたときのために、街道ごとに今いる所を覚えておく。膝栗毛は 'hiza' */
export const seen = new Map<string, number>();
/** 地形の画面で、場所ごとに開いていた段 */
export const steps = new Map<string, number>();
/** 物語で歩く所を、はじめから見せる */
export const fromStart = () => { steps.delete('hakone'); seen.delete('tokaido'); };
