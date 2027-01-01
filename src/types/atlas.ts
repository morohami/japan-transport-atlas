import type { SourceId } from '../data/sources';
import type { PlaceName } from '../data/places';

/** 7は「未来」。まだ開いていない線だけが入る */
export type EraId = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type TransportMode =
  | 'ancient_road' | 'edo_road' | 'river_boat' | 'sea_route' | 'national_road'
  | 'conventional' | 'shinkansen' | 'expressway' | 'air';
export type CorridorId = 'tokaido' | 'nakasendo' | 'oshu' | 'hokuriku' | 'sanyo' | 'sanin' | 'kyushu' | 'hokkaido' | 'biwa' | 'ise' | 'shio' | 'setouchi' | 'shikoku';
export type ScaleId = 'national' | 'kanto' | 'chukyo' | 'kansai';
export type LngLat = [number, number];

export interface Era {
  id: EraId; code: string; name: string; short: string; periodLabel: string; summary: string;
  unlockedModes: TransportMode[]; keyTechIds: string[]; keyCivicIds: string[]; sourceIds: SourceId[];
}

export interface Route {
  id: string; name: string;
  /** 13の道筋に属さない都市圏の路線は 'metro' */
  corridorId: CorridorId | 'metro';
  eraId: EraId; mode: TransportMode;
  openedYear?: string; lengthKm?: number;
  /** 経由地。座標は places.ts から引く（概略線形） */
  via: PlaceName[]; coordinates: LngLat[];
  /** 都市圏ズームでだけ見せる路線 */
  metro?: boolean;
  status?: 'planned';
  /** この年からは地図に出さない（別の線に置きかわった・なくなった） */
  until?: number;
  /** 地図の「国道」では出さない線（バイパス）。文章から開いたときだけ出す */
  aside?: boolean;
  /** 枝分かれした道。もとになる道の id */
  branch?: string;
  /** 航空路線の旅客数（線の太さに使う） */
  pax?: number;
  problemSolved: string; historicalSignificance: string;
  requiredTechIds: string[]; requiredCivicIds: string[];
  /** 必須。空配列は「仕様書に出典IDがない」ことを表し、画面に「出典なし」と出す */
  sourceIds: SourceId[];
}



export interface TechNode {
  id: string; tier: EraId; name: string;
  category: 'civil_water' | 'maritime' | 'rail' | 'road_tunnel' | 'aviation';
  prerequisites: string[]; overcameTerrain: string; unlockedRouteIds: string[];
  verifiedExamples: string[]; sourceIds: SourceId[];
}
export interface CivicNode {
  id: string; tier: EraId; name: string;
  actorType: 'government' | 'public_corp' | 'private_corp' | 'law_policy';
  year: string; prerequisites: string[]; whatItEnabled: string;
  linkedTechIds: string[]; unlockedRouteIds: string[]; sourceIds: SourceId[];
}
export interface SourceRef {
  id: string; title: string; publisher: string; url: string; pdfUrl?: string;
  publishedOrUpdated?: string; verifiedDate: string;
}
