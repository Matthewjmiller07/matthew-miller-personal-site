// Jabotinsky 43 and the ways to it, in metres east and south of the town's origin. The entrance is not on Jabotinsky: it is
// down the lane at the back of the parking lot, just past the mailbox kiosk. Placed from two photos and the overhead view.
/** The town is stored this far east of its origin, so Ra'anana's places, which the engine finds by coordinate, never land in it. */
export const OX = 20000;

/** The door, on the west wall of 43 (x = FRONT), and the kiosk of mailboxes: its east end, the line of its boxes, its length. */
export const FRONT = -11.2, DOOR: [number, number] = [FRONT, 62.4], KIOSK = { x: -23.4, z: 49.6, l: 7.5 };
/** The back wall of the block on the corner. */
export const BACK = 8.9;

type Pt = [number, number];
export interface Step { at: number; text: string; sign: string; he: string }
export interface Route { id: string; name: string; col: string; way: Pt[]; length: number; steps: Step[] }
/** Points every half metre along a rounded version of a path. */
const walk = (path: Pt[]): Pt[] => {
  let p = path; for (let k = 0; k < 3; k++) { const q: Pt[] = [p[0]]; for (let i = 0; i + 1 < p.length; i++) for (const t of [.25, .75]) q.push([p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t]); q.push(p[p.length - 1]); p = q; }
  const o: Pt[] = [[p[0][0] + OX, p[0][1]]]; let left = .5; for (let i = 0; i + 1 < p.length; i++) { const [x0, z0] = p[i], [x1, z1] = p[i + 1], L = Math.hypot(x1 - x0, z1 - z0); let s = left; for (; s <= L; s += .5) o.push([x0 + (x1 - x0) * s / L + OX, z0 + (z1 - z0) * s / L]); left = s - L; } return o;
};
const J = ['Jabotinsky', 'ז׳בוטינסקי'], H = ['HaNadiv', 'הנדיב'], P = ['Parking lot', 'חניה'], M = ['HaMeyasdim', 'המייסדים'];
/** Every way in ends the same: up the lane past the mailbox kiosk, to the door on the left. */
const LANE: Pt[] = [[-21, 27], [-21, 45], [-20.9, 56], [-19.4, 61.4], [-16, 62.4], [-11.9, 62.4]];
type Turn = [when: (x: number, z: number) => boolean, text: string, name: string[]];
function route(id: string, name: string, col: string, path: Pt[], turns: Turn[]): Route {
  const way = walk([...path, ...LANE]), length = (way.length - 1) / 2, at = (ok: Turn[0]) => Math.max(0, way.findIndex(([x, z]) => ok(x - OX, z))) / 2;
  const ends: Turn[] = [[(x, z) => x < -20 && x > -24 && z > 31, 'Pass the red and white doar boxes', ['Doar boxes', 'תיבות דואר']], [(x, z) => x > -22 && x < -15 && z > 53, 'It’s on your left: the green door, right of Fedida', ['Jabotinsky 43', 'ז׳בוטינסקי 43']]];
  const steps = [...turns, ...ends].map(([ok, text, n]) => ({ at: at(ok), text, sign: n[0], he: n[1] })); steps.push({ at: length - 1.5, text: 'You’re here: Jabotinsky 43', sign: 'Jabotinsky 43', he: 'ז׳בוטינסקי 43' }); return { id, name, col, way, length, steps };
}
const go = () => true;
export const routes: Route[] = [
  route('jabotinsky', 'From HaNadiv, via Jabotinsky', '#ff4fa0', [[-14, -27.6], [13, -27.6], [19.6, -25], [21.4, -17], [21.4, 6], [20, 14.5], [14, 18], [0, 18.3], [-14, 18.3], [-19.6, 20.5]], [
    [go, 'Start on HaNadiv, by the corner of Jabotinsky', H], [(x) => x > 13, 'Turn right on Jabotinsky', J], [(x, z) => x > 15 && z > 1, 'First right, into the parking lot', J], [(x, z) => z > 16 && x < 8, 'Go straight across the lot', P], [(x) => x < -15, 'At the end, turn left up the lane', P]]),
  route('hanadiv', 'Straight in from HaNadiv', '#2f9bff', [[-56, -28.8], [-32, -28.8], [-25.4, -27], [-24.3, -19], [-24.6, 8], [-23, 18]], [
    [go, 'Start on HaNadiv, before Jabotinsky', H], [(x) => x > -32, 'Turn right, down the drive between the buildings', H], [(x, z) => x > -30 && z > -5, 'Go straight on through the parking lot', P]]),
  route('south', 'Along Jabotinsky, from the south', '#ffb000', [[38.4, 96], [32, 67], [27.6, 41], [24.2, 25], [20, 18.6], [12, 18.2], [0, 18.3], [-14, 18.3], [-19.6, 20.5]], [
    [go, 'Come along Jabotinsky, toward HaNadiv', J], [(_, z) => z < 36, 'Turn left into the parking lot, after the big trees', J], [(x) => x < 12, 'Go straight across the lot', P], [(x) => x < -15, 'At the end, turn left up the lane', P]]),
  route('midrachov', 'On foot, from the midrachov', '#8a5cf0', [[-96.5, -12], [-96.5, 3], [-92, 6], [-80, 6.2], [-60, 6.2], [-50, 7.2], [-44, 8.4], [-36, 9.4], [-26, 12], [-22, 18]], [
    [go, 'Start on HaMeyasdim, the pedestrian street', M], [(_, z) => z > -3, 'Turn into the alley by Wilder Yard', M], [(x) => x > -46, 'Come out in the parking lot, and turn right', P]]),
];
export const byId = (id: string) => routes.find((r) => r.id === id);
