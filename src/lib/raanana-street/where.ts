// Where on earth: latitude and longitude to the model's metres and back, addresses to a spot on the pavement,
// and the links that carry a place. Kept free of three.js so it can be tested on its own.
export interface Spot { x: number; z: number; yaw: number; pitch: number }
export interface Found extends Spot { label: string; note?: string }
type Street = [number, number, number, string, string, number[]];
interface City { streets: Street[]; chunks: Record<string, any>; chunk: number }

// ---- the same tangent plane as scripts/raanana-street/build-data.py: x east, z south, metres from Yad LaBanim's square
const LAT0 = 32.1836, LON0 = 34.8706, A = 6378137, E2 = 6.69437999014e-3, R = Math.PI / 180;
const ecef = (lat: number, lon: number) => { const la = lat * R, lo = lon * R, n = A / Math.sqrt(1 - E2 * Math.sin(la) ** 2); return [n * Math.cos(la) * Math.cos(lo), n * Math.cos(la) * Math.sin(lo), n * (1 - E2) * Math.sin(la)]; };
const O = ecef(LAT0, LON0);
export function toLocal(lat: number, lon: number): [number, number] { const p = ecef(lat, lon), dx = p[0] - O[0], dy = p[1] - O[1], dz = p[2] - O[2], la = LAT0 * R, lo = LON0 * R; return [-Math.sin(lo) * dx + Math.cos(lo) * dy, Math.sin(la) * Math.cos(lo) * dx + Math.sin(la) * Math.sin(lo) * dy - Math.cos(la) * dz]; }
export function toGeo(x: number, z: number): [number, number] { let lat = LAT0, lon = LON0; for (let i = 0; i < 5; i++) { const [a, b] = toLocal(lat, lon); lat -= (z - b) / 110900; lon += (x - a) / (111320 * Math.cos(LAT0 * R)); } return [lat, lon]; }
/** Compass bearing (0 north, clockwise) to the camera's yaw in degrees (0 north, anticlockwise), and back. */
export const toYaw = (bearing: number) => -bearing;
export const toBearing = (yaw: number) => ((-yaw % 360) + 360) % 360;

// ---- names and numbers
const plain = (s: string) => s.normalize('NFC').toLowerCase().replace(/[\u0591-\u05c7'"’‘“”׳״`.]/g, '').replace(/[-–־_,;/]+/g, ' ').replace(/\s+/g, ' ').trim();
const FILLER = /(^| )(street|st|road|rd|rehov|rechov|avenue|ave|sderot|raanana|israel|רחוב|רח|שדרות|שד|רעננה|ישראל)(?= |$)/g;
export function parseAddress(q: string): { street: string; number: number | null } {
  let s = ` ${plain(q)} `.replace(FILLER, ' ').replace(FILLER, ' ').replace(/\s+/g, ' ').trim(); const m = s.match(/(?:^| )(\d{1,4})\s?[a-dא-ד]?(?= |$)/); if (m) s = (s.slice(0, m.index) + s.slice(m.index! + m[0].length)).replace(/\s+/g, ' ').trim(); return { street: s, number: m ? Number(m[1]) : null };
}
const numbers = (n: string): number[] => { const o: number[] = []; for (const part of String(n).split(/[,;]/)) { const r = part.match(/(\d+)\s*-\s*(\d+)/), a = part.match(/\d+/); if (r && +r[2] > +r[1] && +r[2] - +r[1] < 60) for (let k = +r[1]; k <= +r[2]; k += 2) o.push(k); else if (a) o.push(+a[0]); } return o; };

// The lane to Moshe Dayan 14-24 opens off Bilu, so its houses are nowhere near where the street numbering suggests.
// All six are on the right, walking in: three pairs, 24 and 22, 20 and 18, 16 and 14. 22 is on its gate and lamp, 14 on a bin
// at the far end. The left side is Bilu 50, as a lamp there says.
const LANE: Record<number, Found> = {
  24: { x: -742.4, z: 354.0, yaw: -57, pitch: 4, label: 'Moshe Dayan 24', note: 'Moshe Dayan 24 is in the lane off Bilu: the first house on the right.' },
  22: { x: -739.9, z: 344.3, yaw: -57, pitch: 4, label: 'Moshe Dayan 22', note: 'Moshe Dayan 22 is in the lane off Bilu: the second house on the right.' },
  20: { x: -738.1, z: 337.5, yaw: -57, pitch: 4, label: 'Moshe Dayan 20', note: 'Moshe Dayan 20 is in the lane off Bilu: the third house on the right, between 22 and 18.' },
  18: { x: -735.3, z: 326.9, yaw: -57, pitch: 4, label: 'Moshe Dayan 18', note: 'Moshe Dayan 18 is in the lane off Bilu: the fourth house on the right.' },
  16: { x: -732.7, z: 317.2, yaw: -57, pitch: 4, label: 'Moshe Dayan 16', note: 'Moshe Dayan 16 is in the lane off Bilu: the fifth house on the right.' },
  14: { x: -730.9, z: 310.5, yaw: -57, pitch: 4, label: 'Moshe Dayan 14', note: 'Moshe Dayan 14 is in the lane off Bilu: the last house on the right.' },
};
const LANE_MOUTH: Found = { x: -741.4, z: 356, yaw: -14.8, pitch: 2, label: 'Moshe Dayan 14–24', note: 'Moshe Dayan 14 to 24 are in this lane, which you enter from Bilu.' };
/** Numbers read off signs in street photographs, which the map does not have (Bilu 15, the school, is from the Religious Council's list). */
const SEEN: Record<string, Record<number, Found>> = {
  Bilu: { 15: { x: -390.6, z: 456.7, yaw: -166, pitch: 3, label: 'Bilu 15, Bilu school' }, 48: { x: -728.8, z: 369.4, yaw: -8, pitch: 4, label: 'Bilu 48' }, 50: { x: -757.5, z: 361, yaw: -17, pitch: 4, label: 'Bilu 50' } },
  Herzl: { 5: { x: -122.2, z: 313.4, yaw: -117, pitch: 7, label: 'Herzl 5, Lechu Neranena', note: 'The synagogue is not on Herzl itself: go in by the brick lane beside the long stone wall, and it is across the little car park.' }, 55: { x: -280, z: 703.7, yaw: -76, pitch: 3, label: 'Herzl 55' }, 66: { x: -276.7, z: 705.6, yaw: 106, pitch: 4, label: 'Herzl 66' } },
  'Har Sinai': { 6: { x: -108.4, z: 61.4, yaw: -114, pitch: 5, label: 'Har Sinai 6' }, 7: { x: -122.6, z: 118.4, yaw: 171, pitch: 5, label: 'Har Sinai 7' }, 9: { x: -127.4, z: 116.6, yaw: 146, pitch: 9, label: 'Har Sinai 9' }, 11: { x: -124.6, z: 113.4, yaw: 73, pitch: 6, label: 'Har Sinai 11, Kiryat Cleveland' }, 13: { x: -106.6, z: 48.3, yaw: 74, pitch: 3, label: 'Har Sinai 13', note: 'Har Sinai 13 and 15 are down this lane, as the sign at its mouth says.' }, 15: { x: -106.6, z: 48.3, yaw: 74, pitch: 3, label: 'Har Sinai 15', note: 'Har Sinai 13 and 15 are down this lane, as the sign at its mouth says.' }, 17: { x: -109.8, z: 21.1, yaw: 101, pitch: 9, label: 'Har Sinai 17, Shivtei Yisrael' } },
  Etzion: { 3: { x: -1091.4, z: -120.6, yaw: 77.1, pitch: 4, label: 'Etzion 3' }, 5: { x: -1085.1, z: -148.9, yaw: 67.1, pitch: 4, label: 'Etzion 5', note: 'The Religious Council lists a synagogue here, at number 5. No street photo shows a sign for it, so none is drawn.' } },
  'Ibn Gabirol': { 20: { x: -180.7, z: -898.8, yaw: -101, pitch: 8, label: 'Ibn Gvirol 20, Birkat Yitzchak' } },
  'Ali Mohar': { 5: { x: -98.5, z: -1397.6, yaw: -24, pitch: 7, label: 'Ali Mohar 5, Heichal Li-Or', note: 'The synagogue’s door is round the corner, on the path: its name is on the black canopy.' }, 9: { x: -106, z: -1383, yaw: -27, pitch: 5, label: 'Ali Mohar 9' } },
  Brandeis: { 18: { x: 171.8, z: 446, yaw: 76, pitch: 1, label: 'Brandeis 18, HaPoel HaMizrachi' } },
  'Eliezer Yafe': { 6: { x: 430.6, z: 213.2, yaw: -174, pitch: 1, label: 'Eliezer Yafe 6', note: 'Number 6 was pulled down in 2025 and is a building site now, as the board by gate 1 says. The Religious Council lists Or Shalom, Toldot Yitzchak and the community kollel here.' } },
  Arlosoroff: { 4: { x: 774.3, z: 519.8, yaw: 100, pitch: 9, label: 'Arlozorov 4' }, 6: { x: 769.7, z: 538.3, yaw: 74, pitch: 12, label: 'Arlozorov 6' }, 7: { x: 767.1, z: 543.4, yaw: -46.5, pitch: 8, label: 'Arlozorov 7, Beit Knesset Pa"i' }, 8: { x: 760.6, z: 571.0, yaw: 80, pitch: 10, label: 'Arlozorov 8' }, 9: { x: 765.1, z: 545.3, yaw: -106, pitch: 9, label: 'Arlozorov 9' }, 13: { x: 757.5, z: 572.8, yaw: -106, pitch: 8, label: 'Arlozorov 13' } },
  'HaGdud HaIvri': { 8: { x: -475.5, z: -38.3, yaw: -83.8, pitch: 4, label: 'HaGdud HaIvri 8' }, 14: { x: -453.0, z: -123.3, yaw: -77.1, pitch: 8, label: 'HaGdud HaIvri 14' }, 16: { x: -443.7, z: -158.1, yaw: -77.1, pitch: 8, label: 'HaGdud HaIvri 16' }, 20: { x: -424.4, z: -229.6, yaw: -61.7, pitch: 12, label: 'HaGdud HaIvri 20', note: 'No photo shows the plate. The building permits pair 20 with 22, and 24 is the white tower after them, so 20 should be this corner block.' }, 22: { x: -417.7, z: -258.8, yaw: -91.2, pitch: 9, label: 'HaGdud HaIvri 22', note: 'No photo shows the plate. The new blocks come in pairs, one on the street and one behind, and the permits pair 20 with 22, so 22 should be the one set back here, past HaHayil and in from the car park.' }, 24: { x: -419.1, z: -261.3, yaw: -34.9, pitch: 10, label: 'HaGdud HaIvri 24', note: '24 is the white tower at the end of the street, past HaHayil.' } },
  HaSaifan: { 10: { x: -2072.3, z: -850.5, yaw: -92, pitch: 9, label: 'HaSayfan 10, the Edmond J. Safra Synagogue' } },
  Ahuza: { 147: { x: 62.9, z: 314.2, yaw: 158, pitch: 11.5, label: 'Ahuza 147, Yad LaBanim' }, 184: { x: -347.7, z: 147, yaw: -14.6, pitch: 6, label: 'Ahuza 184', note: 'The street sign on the corner starts at 184, so this is the building it stands by.' }, 186: { x: -379.6, z: 138.6, yaw: -12, pitch: 7, label: 'Ahuza 186, Moriah' }, 198: { x: -473, z: 108.4, yaw: -31, pitch: 8, label: 'Ahuza 198', note: 'The Religious Council lists the community kollel (KLR) at 198. No street photo shows its sign, so its door is not marked here.' } },
};
/** Places people look for by name. Gan Mor is where Matthew says it is; no sign in the photographs names it. */
const PLACES: [RegExp, Found][] = [
  [/^(gan mor|גן מור)$/, { x: -112.6, z: 52.2, yaw: 150, pitch: 5, label: 'Gan Mor', note: 'Gan Mor is behind this fence, beside the lane to Har Sinai 13 and 15. Shivtei Yisrael is just past it.' }],
  [/^(shivtei( yisrael| israel)?|(בית כנסת )?שבטי ישראל)$/, { ...SEEN['Har Sinai'][17], label: 'Shivtei Yisrael' }],
  [/^(birkat (yitzchak|yitzhak|itzhak)|(בית כנסת |מוסדות )?ברכת יצחק)$/, { ...SEEN['Ibn Gabirol'][20], label: 'Birkat Yitzchak' }],
  [/^((heichal|hechal|heychal|hekhal) (li or|lior|li-or)|(בית כנסת |בית הכנסת )?היכל (לי אור|לי-אור|ליאור))$/, { ...SEEN['Ali Mohar'][5], label: 'Heichal Li-Or' }],
  [/^(ha ?poel ha ?mizrac?hi|(בית כנסת |בית הכנסת )?הפועל המזרחי)$/, { ...SEEN.Brandeis[18], label: 'HaPoel HaMizrachi' }],
  [/^(or shalom|toldot (yitzchak|yitzhak|itzhak)|(בית כנסת |בית הכנסת )?(אור שלום|תולדות יצחק))$/, SEEN['Eliezer Yafe'][6]],
  [/^(pa['’"]?i|pai|(בית כנסת |בית הכנסת )?פא["״]?י)$/, SEEN.Arlosoroff[7]],
  [/^((the )?(edmond (j )?)?safra( synagogue| shul)?|achvat re ?im|(קהילת |בית כנסת |בית הכנסת )?(אחוות רעים|(אדמון |אדמונד )?ספרא)( אדמון ספרא| אדמונד ספרא)?)$/, { ...SEEN.HaSaifan[10], label: 'Achvat Re’im, Edmond J. Safra Synagogue' }],
  [/^(klr|(the )?community kollel|((בית כנסת |בית הכנסת )?ה?כולל ה?קהילתי))$/, { ...SEEN.Ahuza[198], label: 'KLR, Ahuza 198' }],
  [/^((beit k?nesset |shul )?le(ch|kh|h)u( ne?ran+e?nah?)?( synagogue| shul)?|(בית כנסת |בית הכנסת )?לכו( נרננה)?)$/, { ...SEEN.Herzl[5], label: 'Lechu Neranena, Herzl 5' }],
  [/^((beit k?nesset |shul )etzion|etzion (synagogue|shul)|(בית כנסת |בית הכנסת )עציון)$/, SEEN.Etzion[5]],
  [/^((beit k?nesset |shul )?moria?h?( synagogue| shul)?|(בית כנסת |בית הכנסת )?מוריה)$/, { ...SEEN.Ahuza[186], label: 'Moriah, Ahuza 186' }],
];
const TERRACES: Found = { x: -745.6, z: 369, yaw: 165.2, pitch: 4, label: 'Bilu 47 and 49', note: 'Bilu 47 and 49 share this lane.' };

const len = (p: number[]) => { let L = 0; for (let i = 0; i + 3 < p.length; i += 2) L += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); return L; };
const nearestOn = (p: number[], x: number, z: number) => { let b = { d: 1e9, px: 0, pz: 0 }; for (let i = 0; i + 3 < p.length; i += 2) { const x0 = p[i] / 10, z0 = p[i + 1] / 10, dx = p[i + 2] / 10 - x0, dz = p[i + 3] / 10 - z0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1))), px = x0 + dx * t, pz = z0 + dz * t, d = Math.hypot(px - x, pz - z); if (d < b.d) b = { d, px, pz }; } return b; };

export class Finder {
  /** Street names as shown, each with the piece to stand on. */
  readonly names = new Map<string, number[]>();
  private keys: [string, string][] = []; private houses: { x: number; z: number; n: number[] }[] | null = null;
  constructor(private city: City) {
    // Neighbouring towns reuse names, so prefer the piece with the most street of that name within a kilometre, then the longest.
    const same = new Map<string, { p: number[]; L: number }[]>();
    for (const s of city.streets) for (const n of new Set([s[4], s[3]])) if (n) { if (!same.has(n)) same.set(n, []); same.get(n)!.push({ p: s[5], L: len(s[5]) }); }
    for (const [n, ps] of same) { let best = -1; for (const a of ps) { let sum = a.L * .01; for (const b of ps) if (Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) < 10000) sum += b.L; if (sum > best) { best = sum; this.names.set(n, a.p); } } }
    this.keys = [...this.names.keys()].map((n) => [plain(n).replace(FILLER, ' ').replace(/\s+/g, ' ').trim() || plain(n), n]);
  }
  name(q: string): string | null { const k = plain(q).replace(/\bha ?s[ae][iy]?f[ae]n\b/, 'hasaifan').replace(/\b(ibn )?g[ae]?virol\b/, 'ibn gabirol').replace(/\barlo[sz]orof?[fv]\b/, 'arlosoroff').replace(/\b(ha ?)?g[ae]?dud ha ?[iy]vri\b/, 'hagdud haivri'); if (!k) return null; return (this.keys.find(([a]) => a === k) ?? this.keys.find(([a]) => a.startsWith(k)) ?? (k.length > 2 ? this.keys.find(([a]) => a.includes(k)) : undefined))?.[1] ?? null; }
  /** Standing in the road, looking along it. */
  street(name: string): Found { const p = this.names.get(name)!, k = Math.max(0, Math.floor(p.length / 4) * 2 - 2), dx = p[k + 2] - p[k], dz = p[k + 3] - p[k + 1]; return { x: (p[k] + p[k + 2]) / 20, z: (p[k + 1] + p[k + 3]) / 20, yaw: Math.atan2(-dx, -dz) / R, pitch: 3, label: name }; }
  /** "20 Moshe Dayan", "משה דיין 20", "Ahuza" … or null if there is no such street. */
  find(q: string): Found | null {
    const place = PLACES.find(([r]) => r.test(plain(q))); if (place) return place[1];
    const { street, number } = parseAddress(q), name = this.name(street) ?? this.name(q); if (!name) return null; const all = this.city.streets.filter((s) => s[4] === name || s[3] === name), en = all.find((s) => s[4])?.[4] ?? name;
    if (number === null) return this.street(name);
    if (en === 'Moshe Dayan' && number >= 14 && number <= 24 && number % 2 === 0) return LANE[number] ?? { ...LANE_MOUTH, label: `Moshe Dayan ${number}` };
    if (en === 'Bilu' && (number === 47 || number === 49)) return TERRACES;
    if (SEEN[en]?.[number]) return SEEN[en][number];
    if (!this.houses) { this.houses = []; for (const c of Object.values(this.city.chunks)) for (const b of c.b ?? []) if (b.n) { const r = b.p[0]; let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; } this.houses.push({ x: x / r.length / 5, z: z / r.length / 5, n: numbers(b.n) }); } }
    // The map gives a house a number but not always a street, so a house counts for this street only if no other is nearer.
    const home = this.names.get(name)!, local = all.filter((s) => Math.hypot(s[5][0] - home[0], s[5][1] - home[1]) < 25000), on: { h: { x: number; z: number; n: number[] }; px: number; pz: number }[] = [];
    for (const h of this.houses) { if (h.x > -760 && h.x < -708 && h.z > 300 && h.z < 358) continue; let me = { d: 1e9, px: 0, pz: 0 }; for (const s of local) { const q2 = nearestOn(s[5], h.x, h.z); if (q2.d < me.d) me = q2; } if (me.d > 45) continue; if (this.city.streets.some((s) => (s[3] || s[4]) && s[4] !== name && s[3] !== name && Math.abs(s[5][0] / 10 - h.x) < 900 && nearestOn(s[5], h.x, h.z).d < me.d - 1)) continue; on.push({ h, px: me.px, pz: me.pz }); }
    let best: (typeof on)[0] | null = null, off = 1e9, got = number; for (const o of on) for (const n of o.h.n) { const d = Math.abs(n - number) + (n % 2 === number % 2 ? 0 : .5); if (d < off) { off = d; best = o; got = n; } }
    if (!best || off > 12) return { ...this.street(name), note: `The map has no number ${number} on ${name}, so this is the street.` };
    return { x: best.px, z: best.pz, yaw: Math.atan2(-(best.h.x - best.px), -(best.h.z - best.pz)) / R, pitch: 6, label: `${name} ${number}`, note: off ? `Number ${number} is not on the map. The closest that is: ${name} ${got}.` : undefined };
  }
}

// ---- links
const num = (s: string | null) => { if (s === null || s.trim() === '') return null; const n = Number(s); return Number.isFinite(n) ? n : null; };
export interface Asked { at?: [number, number]; badAt?: boolean; address?: string; heading: number | null; pitch: number | null; hour: number | null }
/** ?at=32.18,34.86 (or ll, or lat and lng) · ?address=20 Moshe Dayan (or street, place) · heading (compass) · pitch · hour */
export function readLink(p: URLSearchParams): Asked {
  const h = num(p.get('heading') ?? p.get('h')), pi = num(p.get('pitch')), hr = num(p.get('hour')), o: Asked = { heading: h, pitch: pi === null ? null : Math.max(-70, Math.min(80, pi)), hour: hr === null ? null : Math.max(6, Math.min(19, hr)) };
  const raw = p.get('at') ?? p.get('ll') ?? (p.has('lat') || p.has('lng') || p.has('lon') ? `${p.get('lat') ?? ''},${p.get('lng') ?? p.get('lon') ?? ''}` : null);
  if (raw !== null) { const m = raw.trim().match(/^\(?\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*\)?$/); if (m && Math.abs(+m[1]) <= 90 && Math.abs(+m[2]) <= 180) o.at = [+m[1], +m[2]]; else o.badAt = true; }
  const a = [p.get('address') ?? p.get('place') ?? p.get('street'), p.has('street') && p.has('number') ? p.get('number') : null].filter(Boolean).join(' ').trim().slice(0, 120); if (a) o.address = a; return o;
}
/** The query for a spot. `keep` carries over settings such as q=low. */
export function writeLink(s: Spot, hour: number | null, keep?: URLSearchParams): string {
  const [lat, lon] = toGeo(s.x, s.z), o = [`at=${lat.toFixed(6)},${lon.toFixed(6)}`, `heading=${Math.round(toBearing(s.yaw)) % 360}`]; if (Math.round(s.pitch)) o.push(`pitch=${Math.round(s.pitch)}`); if (hour !== null) o.push(`hour=${+hour.toFixed(1)}`); if (keep?.get('q') === 'low') o.push('q=low'); return `?${o.join('&')}`;
}
