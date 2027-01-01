import { landPath, routePath, toXY } from '../lib/geo';
import { routeById } from '../data/routes';
import type { Story } from '../data/stories';
const [x0, y1] = toXY([129.2, 30.9]), [x1, y0] = toXY([145.8, 45.6]);
/** 物語を選ぶ札の絵。日本の形と、その話で通る道 */
export const Stage = ({ story }: { story: Story }) => <svg className="stage-art" viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} preserveAspectRatio="xMaxYMid meet" aria-hidden><path className="land" d={landPath} />{story.lines.map((id) => <path key={id} className="way" d={routePath(routeById.get(id)!)} />)}</svg>;
