import type { EraId, TechNode } from '../types/atlas';
import { techRaw } from './generated';
import { routes } from './routes';
const cat: Record<string, TechNode['category']> = { tech_ekisei: 'civil_water', tech_river_eng: 'civil_water', tech_kitamae: 'maritime', tech_rail_narrow: 'rail', tech_shinkansen: 'rail', tech_expressway: 'road_tunnel', tech_subsea_bridge: 'road_tunnel', tech_shield_deep: 'road_tunnel', tech_container_jet: 'maritime' };
export const techTree: readonly TechNode[] = techRaw.map((t) => ({ id: t.id, tier: t.tier as EraId, name: t.name, category: cat[t.id], prerequisites: t.prerequisites, overcameTerrain: t.overcameTerrain, unlockedRouteIds: routes.filter((r) => r.requiredTechIds.includes(t.id)).map((r) => r.id), verifiedExamples: [t.example], sourceIds: t.sourceIds }));
export const techById = new Map(techTree.map((t) => [t.id, t]));
