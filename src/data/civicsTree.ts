import type { CivicNode, EraId } from '../types/atlas';
import { civicRaw } from './generated';
import { routes } from './routes';
const extra: Record<string, [CivicNode['actorType'], string[]]> = {
  civ_ritsuryo: ['government', ['tech_ekisei']], civ_bakufu: ['government', ['tech_river_eng', 'tech_kitamae']], civ_meiji_road: ['law_policy', []], civ_rail_law: ['law_policy', ['tech_rail_narrow']],
  civ_shinkansen_law: ['law_policy', ['tech_shinkansen']], civ_jnr_reform: ['private_corp', ['tech_shinkansen']], civ_deep_act: ['law_policy', ['tech_shield_deep']], civ_nexco: ['private_corp', ['tech_expressway']], civ_strategic_port: ['law_policy', ['tech_container_jet']],
};
export const actorLabel: Record<CivicNode['actorType'], string> = { government: '政府', public_corp: '公社・公団', private_corp: '会社', law_policy: '法律・政策' };
export const civicsTree: readonly CivicNode[] = civicRaw.map((c) => ({ id: c.id, tier: c.tier as EraId, name: c.name, actorType: extra[c.id][0], year: c.year, prerequisites: c.prerequisites, whatItEnabled: c.whatItEnabled, linkedTechIds: extra[c.id][1], unlockedRouteIds: routes.filter((r) => r.requiredCivicIds.includes(c.id)).map((r) => r.id), sourceIds: c.sourceIds }));
export const civicById = new Map(civicsTree.map((t) => [t.id, t]));
