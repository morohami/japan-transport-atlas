import { Anchor, Building2, Cable, Car, Castle, Container, Drill, Footprints, Landmark, Layers, Milestone, Plane, Sailboat, Scale, ScrollText, Ship, Signpost, Split, TrainFront, TrainTrack, Waves } from 'lucide-react';
import type { TransportMode } from '../../types/atlas';
type I = typeof Anchor;
/** カードの絵と短い名前。正式な名前は、押すと出る */
export const face: Record<string, [I, string]> = { tech_ekisei: [Milestone, '官道と駅家'], tech_river_eng: [Waves, '川の付け替えと築堤'], tech_kitamae: [Sailboat, '弁才船と買い積み'], tech_rail_narrow: [TrainTrack, '鉄道と長いトンネル'], tech_shinkansen: [TrainFront, '新幹線の技術'], tech_expressway: [Car, '高速道路の設計'], tech_subsea_bridge: [Cable, '海底トンネルと大きな吊橋'], tech_shield_deep: [Drill, '都市の地下を掘る'], tech_container_jet: [Container, '大水深の港とジェット機'], civ_ritsuryo: [ScrollText, '律令制の駅制'], civ_bakufu: [Castle, '幕府の宿駅と関所'], civ_meiji_road: [Signpost, '国道の制定'], civ_rail_law: [Landmark, '鉄道国有法と私鉄'], civ_shinkansen_law: [Scale, '全国新幹線鉄道整備法'], civ_jnr_reform: [Split, '国鉄の分割民営化'], civ_deep_act: [Layers, '大深度地下使用法'], civ_nexco: [Building2, '道路公団の民営化'], civ_strategic_port: [Anchor, '国際コンテナ戦略港湾'] };
/** 開く交通手段の小さな印。色は地図の線と同じ */
export const badge: Record<TransportMode, I> = { ancient_road: Footprints, edo_road: Footprints, river_boat: Waves, sea_route: Ship, national_road: Signpost, conventional: TrainTrack, shinkansen: TrainFront, expressway: Car, air: Plane };
