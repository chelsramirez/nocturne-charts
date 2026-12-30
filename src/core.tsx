import * as Astronomy from "astronomy-engine";

const GAST_DEG = 0;

type AstroViewMode = "globe" | "map" | "wheel" | "relocation" | "generational";

type LineType = "MC" | "IC" | "ASC" | "DSC";

interface PlanetData {
  id: string;
  name: string;
  glyph: string;
  color: string;
  tropLon: number;
  tropStr: string;
  tropHouse: number;
  tropHouseReloc: number;
  sidLon: number;
  sidStr: string;
  sidHouse: number;
  sidHouseReloc: number;
  retro: boolean;
  ra: number;
  dec: number;
  mcLon: number;
  icLon: number;
  relocMi: Record<LineType, number>;
  natalCityMi: Record<LineType, number>;
  theme: string;
  tropMeaning: string;
  vedicMeaning: string;
}

const SIGN_NAMES = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

function norm180(deg: number): number {
  let x = ((deg + 180) % 360 + 360) % 360 - 180;
  if (x === -180) x = 180;
  return x;
}

function degToRad(d: number): number {
  return (d * Math.PI) / 180;
}

const EARTH_MI = 3958.7613;

function haversineMi(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const p1 = degToRad(lat1);
  const p2 = degToRad(lat2);
  const dp = degToRad(lat2 - lat1);
  const dl = degToRad(lon2 - lon1);
  const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * EARTH_MI * Math.asin(Math.min(1, Math.sqrt(a)));
}

function lineLonAtLat(planet: PlanetData, lineType: LineType, lat: number, gastDeg: number = GAST_DEG): number | null {
  if (lineType === "MC") return planet.mcLon;
  if (lineType === "IC") return planet.icLon;
  const v = -Math.tan(degToRad(lat)) * Math.tan(degToRad(planet.dec));
  if (Math.abs(v) > 1) return null;
  const h0 = (Math.acos(v) * 180) / Math.PI;
  return norm180(lineType === "ASC" ? planet.ra - h0 - gastDeg : planet.ra + h0 - gastDeg);
}

function distanceToLineMi(planet: PlanetData, lineType: LineType, lat: number, lon: number, gastDeg: number = GAST_DEG): number {
  let best = Infinity;
  if (lineType === "MC" || lineType === "IC") {
    const mer = lineType === "MC" ? planet.mcLon : planet.icLon;
    for (let phi = -90; phi <= 90; phi += 0.25) {
      best = Math.min(best, haversineMi(lat, lon, phi, mer));
    }
    return best;
  }
  const limit = 90 - Math.abs(planet.dec);
  for (let phi = -limit + 0.01; phi <= limit - 0.01; phi += 0.15) {
    const pl = lineLonAtLat(planet, lineType, phi, gastDeg);
    if (pl === null) continue;
    best = Math.min(best, haversineMi(lat, lon, phi, pl));
  }
  return best;
}

const PLANET_LIFE: Record<string, { career: string; home: string; love: string }> = {
  Sun: {
    career: "visibility, leadership, and being recognized for your own creative voice",
    home: "warmth, confidence, and a sense of being at the center of your own life",
    love: "partnerships where you shine together and are seen",
  },
  Moon: {
    career: "work that connects emotionally with the public, audiences, and everyday needs",
    home: "emotional comfort, belonging, and sensitivity to the mood of a place",
    love: "nurturing, closeness, and feeling emotionally safe with someone",
  },
  Mercury: {
    career: "communication, marketing, writing, sales, and quick deal-making",
    home: "a busy, social, mentally stimulating daily rhythm",
    love: "talking things through, shared ideas, and lively conversation",
  },
  Venus: {
    career: "beauty, style, design, fashion, and income through taste and presentation",
    home: "comfort, beauty, and pleasant surroundings",
    love: "romance, harmony, and attraction",
  },
  Mars: {
    career: "drive, competition, hands-on effort, and getting projects moving",
    home: "high energy, activity, and sometimes friction or restlessness",
    love: "passion and heat, with a risk of arguments",
  },
  Jupiter: {
    career: "growth, opportunity, teaching, publishing, and expansion",
    home: "optimism, generosity, and a feeling of room to grow",
    love: "generous, hopeful, open-hearted connections",
  },
  Saturn: {
    career: "structure, responsibility, long-term building, and authority earned slowly",
    home: "discipline and duty, sometimes a heavier or more serious tone",
    love: "commitment, loyalty, and relationships that ask for maturity",
  },
  Uranus: {
    career: "innovation, technology, AI, sudden change, and unconventional paths",
    home: "freedom, variety, and unpredictable routines",
    love: "exciting, unconventional, independent relationships",
  },
  Neptune: {
    career: "imagination, film, dreams, art, spirituality, and branding with atmosphere",
    home: "a dreamy, sensitive, sometimes unclear daily feel",
    love: "idealism and romance, with a need for clear boundaries",
  },
  Pluto: {
    career: "intensity, transformation, power, and deep reinvention of your work",
    home: "deep change, privacy, and strong undercurrents",
    love: "intense, transformative bonds and power dynamics",
  },
  Nodes: {
    career: "direction, growth edges, and meeting people who move your path forward",
    home: "a sense of being pulled toward new experiences",
    love: "connections that feel significant for your direction",
  },
  Chiron: {
    career: "healing, mentoring, and helping others through what you have lived",
    home: "tenderness and working through old sensitivities",
    love: "vulnerability, healing, and honest closeness",
  },
  Lilith: {
    career: "raw independence, bold self-expression, and refusing to be boxed in",
    home: "a need for personal freedom and authenticity",
    love: "magnetic attraction and strong independence",
  },
  Eros: {
    career: "creative passion and what you love doing",
    home: "warmth and pleasure in daily life",
    love: "desire, attraction, and romance",
  },
  Juno: {
    career: "committed joint ventures, contracts, and trusted business partnership",
    home: "shared domestic loyalty and mutual agreement",
    love: "long-term commitment, marriage energy, and devoted partnership",
  },
};

interface AnglesSet {
  tropAsc: number;
  tropAscStr: string;
  tropMc: number;
  tropMcStr: string;
  tropCusps: number[];
  sidAsc: number;
  sidAscStr: string;
  sidMc: number;
  sidMcStr: string;
  sidCusps: number[];
}

type FamilyRole = "Self" | "Partner" | "Mother" | "Father" | "Child" | "Sibling" | "Grandparent" | "Friend" | "Other";

interface PersonProfile {
  id: string;
  name: string;
  role: FamilyRole;
  birthLabel: string;
  verified: boolean;
  gastDeg: number;
  ayanamsaDeg: number;
  natalAngles: AnglesSet;
  relocAngles: AnglesSet;
  planets: PlanetData[];
  parans: [string, LineType, string, LineType, number, number][];
}

const BIRTH_CITY_PRESETS: { label: string; lat: number; lon: number; tz: number; tzName?: string }[] = [
  { label: "New York, NY", lat: 40.7128, lon: -74.006, tz: -5, tzName: "America/New_York" },
  { label: "Austin, TX", lat: 30.2672, lon: -97.7431, tz: -6, tzName: "America/Chicago" },
  { label: "Seattle, WA", lat: 47.6062, lon: -122.3321, tz: -8, tzName: "America/Los_Angeles" },
  { label: "Los Angeles, CA", lat: 34.0522, lon: -118.2437, tz: -8, tzName: "America/Los_Angeles" },
  { label: "Miami, FL", lat: 25.7617, lon: -80.1918, tz: -5, tzName: "America/New_York" },
  { label: "Chicago, IL", lat: 41.8781, lon: -87.6298, tz: -6, tzName: "America/Chicago" },
  { label: "Atlanta, GA", lat: 33.749, lon: -84.388, tz: -5, tzName: "America/New_York" },
  { label: "Nashville, TN", lat: 36.1627, lon: -86.7816, tz: -6, tzName: "America/Chicago" },
  { label: "Dallas, TX", lat: 32.7767, lon: -96.797, tz: -6, tzName: "America/Chicago" },
  { label: "Denver, CO", lat: 39.7392, lon: -104.9903, tz: -7, tzName: "America/Denver" },
  { label: "London, UK", lat: 51.5074, lon: -0.1278, tz: 0, tzName: "Europe/London" },
  { label: "Custom Lat / Lon", lat: 40.7128, lon: -74.006, tz: -5 },
];

function getHistoricalUtcOffset(tzName: string | undefined, dateStr: string, timeStr: string, fallbackTz: number): number {
  if (!tzName || typeof Intl === "undefined" || !Intl.DateTimeFormat) return fallbackTz;
  try {
    const [yStr, mStr, dStr] = (dateStr || "1995-01-01").split("-");
    const [hStr, minStr] = (timeStr || "12:00").split(":");
    const y = parseInt(yStr, 10);
    const mo = parseInt(mStr, 10);
    const d = parseInt(dStr, 10);
    const parsedH = parseInt(hStr, 10);
    const hh = Number.isNaN(parsedH) ? 12 : parsedH;
    const mm = parseInt(minStr, 10) || 0;
    if (Number.isNaN(y) || Number.isNaN(mo) || Number.isNaN(d)) return fallbackTz;
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: tzName,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const localTargetMs = Date.UTC(y, mo - 1, d, hh, mm, 0);
    let utcGuessMs = localTargetMs - fallbackTz * 3600000;
    for (let iter = 0; iter < 3; iter++) {
      const parts = fmt.formatToParts(new Date(utcGuessMs));
      const getP = (t: string) => parseInt(parts.find((p) => p.type === t)?.value || "0", 10);
      let zh = getP("hour");
      if (zh === 24) zh = 0;
      const zonedAsUtcMs = Date.UTC(getP("year"), getP("month") - 1, getP("day"), zh, getP("minute"), getP("second"));
      const offsetMs = zonedAsUtcMs - utcGuessMs;
      const nextUtcMs = localTargetMs - offsetMs;
      if (Math.abs(nextUtcMs - utcGuessMs) < 1000) {
        return Math.round((offsetMs / 3600000) * 4) / 4;
      }
      utcGuessMs = nextUtcMs;
    }
    const parts = fmt.formatToParts(new Date(utcGuessMs));
    const getP = (t: string) => parseInt(parts.find((p) => p.type === t)?.value || "0", 10);
    let zh = getP("hour");
    if (zh === 24) zh = 0;
    const zonedAsUtcMs = Date.UTC(getP("year"), getP("month") - 1, getP("day"), zh, getP("minute"), getP("second"));
    return Math.round(((zonedAsUtcMs - utcGuessMs) / 3600000) * 4) / 4;
  } catch {
    return fallbackTz;
  }
}

const KEPLER_EL: Record<string, number[]> = {
  Earth:   [1.00000261, 0.00000562, 0.01671123, -0.00004392, -0.00001531, -0.01294668, 100.46457166, 35999.37244981, 102.93768193, 0.32327364, 0.0, 0.0],
  Mercury: [0.38709927, 0.00000037, 0.20563593, 0.00001906, 7.00497902, -0.00594749, 252.2503235, 149472.67411175, 77.45779628, 0.16047689, 48.33076593, -0.12534081],
  Venus:   [0.72333566, 0.0000039, 0.00677672, -0.00004107, 3.39467605, -0.0007889, 181.9790995, 58517.81538729, 131.60246718, 0.00268329, 76.67984255, -0.27769418],
  Mars:    [1.52371034, 0.00001847, 0.0933941, 0.00007882, 1.84969142, -0.00813131, -4.55343205, 19140.30268499, -23.94362959, 0.44441088, 49.55953891, -0.29257343],
  Jupiter: [5.202887, -0.00011607, 0.04838624, -0.00013253, 1.30439695, -0.00183714, 34.39644051, 3034.74612775, 14.72847983, 0.21252668, 100.47390909, 0.20469106],
  Saturn:  [9.53667594, -0.0012506, 0.05386179, -0.00050991, 2.48599187, 0.00193609, 49.95424423, 1222.49362201, 92.59887831, -0.41897216, 113.66242448, -0.28867794],
  Uranus:  [19.18916464, -0.00196176, 0.04725744, -0.00004397, 0.77263783, -0.00242939, 313.23810451, 428.48202785, 170.9542763, 0.40805281, 74.01692503, 0.04240589],
  Neptune: [30.06992276, 0.00026291, 0.00859048, 0.00005105, 1.77004347, 0.00035372, -55.12002969, 218.45945325, 44.96476227, -0.32241464, 131.78422574, -0.00508664],
  Pluto:   [39.48211675, -0.00031596, 0.2488273, 0.0000517, 17.14001206, 0.00004818, 238.92903833, 145.20780515, 224.06891629, -0.04062942, 110.30393684, -0.01183482],
};

function norm360(d: number): number {
  return ((d % 360) + 360) % 360;
}

function fmtZodiacDeg(lon: number): string {
  const x = norm360(lon);
  let signIdx = Math.floor(x / 30) % 12;
  const d = x % 30;
  let dd = Math.floor(d);
  let mm = Math.round((d - dd) * 60);
  if (mm === 60) {
    mm = 0;
    dd += 1;
  }
  if (dd >= 30) {
    dd = 0;
    signIdx = (signIdx + 1) % 12;
  }
  return `${SIGN_NAMES[signIdx]} ${dd}°${String(mm).padStart(2, "0")}'`;
}

function calcJulianDay(year: number, month: number, day: number, utcHour: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + utcHour / 24 + B - 1524.5;
}

function calcGmstDeg(jd: number): number {
  const T = (jd - 2451545.0) / 36525.0;
  return norm360(280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T - (T * T * T) / 38710000);
}

function helioXYZ(name: string, T: number): [number, number, number] {
  const el = KEPLER_EL[name];
  const a = el[0] + el[1] * T;
  const e = el[2] + el[3] * T;
  const I = degToRad(el[4] + el[5] * T);
  const L = el[6] + el[7] * T;
  const wbar = el[8] + el[9] * T;
  const O = degToRad(el[10] + el[11] * T);
  const w = degToRad(wbar - (el[10] + el[11] * T));
  const M = degToRad(norm180(L - wbar));
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 6; k++) {
    E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  }
  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cO = Math.cos(O);
  const sO = Math.sin(O);
  const cw = Math.cos(w);
  const sw = Math.sin(w);
  const cI = Math.cos(I);
  const sI = Math.sin(I);
  const x = (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp;
  const y = (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp;
  const z = sw * sI * xp + cw * sI * yp;
  return [x, y, z];
}

function eclToEqDeg(lonDeg: number, latDeg: number, epsDeg: number): [number, number] {
  const l = degToRad(lonDeg);
  const b = degToRad(latDeg);
  const e = degToRad(epsDeg);
  const ra = norm360((Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)) * 180) / Math.PI);
  const dec =
    (Math.asin(Math.max(-1, Math.min(1, Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)))) * 180) /
    Math.PI;
  return [ra, dec];
}

function calcPlacidusCusps(ramcDeg: number, epsDeg: number, latDeg: number, ascDeg: number, mcDeg: number): number[] {
  if (Math.abs(latDeg) >= 66.0) {
    return Array.from({ length: 12 }, (_, i) => norm360(ascDeg + i * 30));
  }
  const eps = degToRad(epsDeg);
  const lat = degToRad(latDeg);
  const ramc = degToRad(ramcDeg);
  const raToEcl = (raRad: number) =>
    norm360((Math.atan2(Math.sin(raRad), Math.cos(raRad) * Math.cos(eps)) * 180) / Math.PI);
  const solveCusp = (f: number, nocturnal: boolean): number => {
    if (!nocturnal) {
      let ra = ramc + (f * Math.PI) / 2;
      for (let i = 0; i < 30; i++) {
        const dec = Math.atan(Math.tan(eps) * Math.sin(ra));
        const x = Math.max(-0.999999, Math.min(0.999999, Math.tan(lat) * Math.tan(dec)));
        const dsa = Math.PI / 2 + Math.asin(x);
        ra = ramc + f * dsa;
      }
      return raToEcl(ra);
    } else {
      const raIc = ramc + Math.PI;
      let ra = raIc - (f * Math.PI) / 2;
      for (let i = 0; i < 30; i++) {
        const dec = Math.atan(Math.tan(eps) * Math.sin(ra));
        const x = Math.max(-0.999999, Math.min(0.999999, Math.tan(lat) * Math.tan(dec)));
        const nsa = Math.PI / 2 - Math.asin(x);
        ra = raIc - f * nsa;
      }
      return raToEcl(ra);
    }
  };
  const h11 = solveCusp(1 / 3, false);
  const h12 = solveCusp(2 / 3, false);
  const h2 = solveCusp(2 / 3, true);
  const h3 = solveCusp(1 / 3, true);
  return [
    norm360(ascDeg),
    h2,
    h3,
    norm360(mcDeg + 180),
    norm360(h11 + 180),
    norm360(h12 + 180),
    norm360(ascDeg + 180),
    norm360(h2 + 180),
    norm360(h3 + 180),
    norm360(mcDeg),
    h11,
    h12,
  ];
}

function calcAnglesForPlace(gastDeg: number, epsDeg: number, ayanDeg: number, latDeg: number, lonDeg: number): AnglesSet {
  const lst = norm360(gastDeg + lonDeg);
  const lstR = degToRad(lst);
  const epsR = degToRad(epsDeg);
  const latR = degToRad(latDeg);
  const mc = norm360((Math.atan2(Math.sin(lstR), Math.cos(lstR) * Math.cos(epsR)) * 180) / Math.PI);
  const asc = norm360(
    (Math.atan2(Math.cos(lstR), -(Math.sin(lstR) * Math.cos(epsR) + Math.tan(latR) * Math.sin(epsR))) * 180) / Math.PI
  );
  const tropCusps = calcPlacidusCusps(lst, epsDeg, latDeg, asc, mc);
  const sidAsc = norm360(asc - ayanDeg);
  const sidMc = norm360(mc - ayanDeg);
  const sidAscSignStart = Math.floor(sidAsc / 30) * 30;
  const sidCusps = Array.from({ length: 12 }, (_, i) => norm360(sidAscSignStart + i * 30));
  return {
    tropAsc: asc,
    tropAscStr: fmtZodiacDeg(asc),
    tropMc: mc,
    tropMcStr: fmtZodiacDeg(mc),
    tropCusps,
    sidAsc,
    sidAscStr: fmtZodiacDeg(sidAsc),
    sidMc,
    sidMcStr: fmtZodiacDeg(sidMc),
    sidCusps,
  };
}

function houseFromCusps(lon: number, cusps: number[]): number {
  const x = norm360(lon);
  for (let i = 0; i < 12; i++) {
    const c1 = norm360(cusps[i]);
    const c2 = norm360(cusps[(i + 1) % 12]);
    if (c1 < c2 ? x >= c1 && x < c2 : x >= c1 || x < c2) return i + 1;
  }
  return 1;
}

function createPersonFromBirthData(
  name: string,
  dateStr: string,
  timeStr: string,
  tzOffset: number,
  cityLabel: string,
  lat: number,
  lon: number,
  role: FamilyRole = "Other"
): PersonProfile {
  const [yStr, mStr, dStr] = dateStr.split("-");
  const [hStr, minStr] = timeStr.split(":");
  const year = parseInt(yStr, 10) || 1990;
  const month = parseInt(mStr, 10) || 1;
  const day = parseInt(dStr, 10) || 1;
  const parsedHour = parseInt(hStr, 10);
  const localHour = (Number.isNaN(parsedHour) ? 12 : parsedHour) + (parseInt(minStr, 10) || 0) / 60;
  const utcHour = localHour - tzOffset;

  const jd = calcJulianDay(year, month, day, utcHour);
  const T = (jd - 2451545.0) / 36525.0;
  const eps = 23.439291 - 0.0130042 * T;
  const gast = calcGmstDeg(jd);
  const ayan = 23.8531 + 0.0139697 * (year + (month - 1) / 12 - 2000);
  const precess = 1.396971 * T;

  const natalAngles = calcAnglesForPlace(gast, eps, ayan, lat, lon);
  const relocAngles = calcAnglesForPlace(gast, eps, ayan, 40.7128, -74.006);
  const ex = helioXYZ("Earth", T);

  const rawBodies: { id: string; name: string; glyph: string; color: string; lon: number; lat: number; retro: boolean }[] = [];
  const sunLon = norm360((Math.atan2(-ex[1], -ex[0]) * 180) / Math.PI + precess);
  rawBodies.push({ id: "Sun", name: "Sun", glyph: "☉", color: "#F5B73B", lon: sunLon, lat: 0, retro: false });

  const Lp = norm360(218.3164477 + 481267.88123421 * T);
  const D = degToRad(norm360(297.8501921 + 445267.1114034 * T));
  const M = degToRad(norm360(357.5291092 + 35999.0502909 * T));
  const Mp = degToRad(norm360(134.9633964 + 477198.8675055 * T));
  const F = degToRad(norm360(93.272095 + 483202.0175233 * T));
  const mLon = norm360(
    Lp +
      6.2888 * Math.sin(Mp) +
      1.274 * Math.sin(2 * D - Mp) +
      0.6583 * Math.sin(2 * D) +
      0.2136 * Math.sin(2 * Mp) -
      0.1851 * Math.sin(M) -
      0.1143 * Math.sin(2 * F)
  );
  const mLat = 5.1282 * Math.sin(F) + 0.2806 * Math.sin(Mp + F) + 0.2777 * Math.sin(Mp - F) + 0.1732 * Math.sin(2 * D - F);
  rawBodies.push({ id: "Moon", name: "Moon", glyph: "☽", color: "#DCE6FF", lon: mLon, lat: mLat, retro: false });

  const planetDefs: [string, string, string][] = [
    ["Mercury", "☿", "#5CE1E6"],
    ["Venus", "♀", "#F472B6"],
    ["Mars", "♂", "#F87171"],
    ["Jupiter", "♃", "#34D399"],
    ["Saturn", "♄", "#94A3B8"],
    ["Uranus", "♅", "#38BDF8"],
    ["Neptune", "♆", "#A78BFA"],
    ["Pluto", "♇", "#C084FC"],
  ];
  const Tplus = (jd + 0.05 - 2451545.0) / 36525.0;
  const Tminus = (jd - 0.05 - 2451545.0) / 36525.0;
  const exPlus = helioXYZ("Earth", Tplus);
  const exMinus = helioXYZ("Earth", Tminus);
  for (const [pname, glyph, color] of planetDefs) {
    const p = helioXYZ(pname, T);
    const dx = p[0] - ex[0];
    const dy = p[1] - ex[1];
    const dz = p[2] - ex[2];
    const pLon = norm360((Math.atan2(dy, dx) * 180) / Math.PI + precess);
    const pLat = (Math.atan2(dz, Math.hypot(dx, dy)) * 180) / Math.PI;
    const pp = helioXYZ(pname, Tplus);
    const pm = helioXYZ(pname, Tminus);
    const lonPlus = norm360((Math.atan2(pp[1] - exPlus[1], pp[0] - exPlus[0]) * 180) / Math.PI + 1.396971 * Tplus);
    const lonMinus = norm360((Math.atan2(pm[1] - exMinus[1], pm[0] - exMinus[0]) * 180) / Math.PI + 1.396971 * Tminus);
    const isRetro = norm180(lonPlus - lonMinus) < 0;
    rawBodies.push({ id: pname, name: pname, glyph, color, lon: pLon, lat: pLat, retro: isRetro });
  }
  const nnLon = norm360(125.04452 - 1934.136261 * T);
  rawBodies.push({ id: "Nodes", name: "North Node", glyph: "☊", color: "#FBBF24", lon: nnLon, lat: 0, retro: true });

  const planets: PlanetData[] = rawBodies.map((b) => {
    const [ra, dec] = eclToEqDeg(b.lon, b.lat, eps);
    const sidLon = norm360(b.lon - ayan);
    const mcLon = Math.round(norm180(ra - gast) * 100) / 100;
    const icLon = Math.round(norm180(ra + 180 - gast) * 100) / 100;
    const th = houseFromCusps(b.lon, natalAngles.tropCusps);
    const thN = houseFromCusps(b.lon, relocAngles.tropCusps);
    const sh = houseFromCusps(sidLon, natalAngles.sidCusps);
    const shN = houseFromCusps(sidLon, relocAngles.sidCusps);
    const tmp: PlanetData = {
      id: b.id,
      name: b.name,
      glyph: b.glyph,
      color: b.color,
      tropLon: Math.round(b.lon * 10000) / 10000,
      tropStr: fmtZodiacDeg(b.lon),
      tropHouse: th,
      tropHouseReloc: thN,
      sidLon: Math.round(sidLon * 10000) / 10000,
      sidStr: fmtZodiacDeg(sidLon),
      sidHouse: sh,
      sidHouseReloc: shN,
      retro: b.retro,
      ra,
      dec,
      mcLon,
      icLon,
      relocMi: { MC: 0, IC: 0, ASC: 0, DSC: 0 },
      natalCityMi: { MC: 0, IC: 0, ASC: 0, DSC: 0 },
      theme: PLANET_LIFE[b.id]?.career ?? "Personal planetary signature.",
      tropMeaning: `Tropical (Placidus) ${fmtZodiacDeg(b.lon)} in House ${th} natally (House ${thN} relocated to New York).`,
      vedicMeaning: `Vedic (Lahiri · Whole Sign) ${fmtZodiacDeg(sidLon)} in House ${sh} natally (House ${shN} relocated to New York).`,
    };
    const lts: LineType[] = ["MC", "IC", "ASC", "DSC"];
    for (const lt of lts) {
      tmp.relocMi[lt] = Math.round(distanceToLineMi(tmp, lt, 40.7128, -74.006, gast) * 10) / 10;
      tmp.natalCityMi[lt] = Math.round(distanceToLineMi(tmp, lt, lat, lon, gast) * 10) / 10;
    }
    return tmp;
  });

  const tzSign = tzOffset >= 0 ? `+${tzOffset}` : String(tzOffset);
  return {
    id: `person-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: name.trim() || "Custom Person",
    role,
    birthLabel: `${dateStr} · ${timeStr} (UTC${tzSign}) · ${cityLabel}`,
    verified: false,
    gastDeg: gast,
    ayanamsaDeg: ayan,
    natalAngles,
    relocAngles,
    planets,
    parans: [],
  };
}

const SAMPLE_DEMO_SEEDS = [
  { id: "sample-a", name: "Sample Chart A", date: "1994-03-21", time: "09:30", tz: getHistoricalUtcOffset("America/Chicago", "1994-03-21", "09:30", -6), tzName: "America/Chicago", place: "Austin, TX", lat: 30.2672, lon: -97.7431, role: "Self" as FamilyRole },
  { id: "sample-b", name: "Sample Chart B", date: "1989-10-14", time: "16:15", tz: getHistoricalUtcOffset("America/Los_Angeles", "1989-10-14", "16:15", -7), tzName: "America/Los_Angeles", place: "Seattle, WA", lat: 47.6062, lon: -122.3321, role: "Partner" as FamilyRole },
];

const INITIAL_PEOPLE: PersonProfile[] = SAMPLE_DEMO_SEEDS.map((row) => {
  const created = createPersonFromBirthData(row.name, row.date, row.time, row.tz, row.place, row.lat, row.lon, row.role);
  return { ...created, id: row.id };
});

type FlowStep = 1 | 2 | 3 | 4;

type TopAstroAction = "natal" | "globe" | "map" | "compare" | "relocation" | "family";

interface TopAstroCommand { seq: number; action: TopAstroAction; }

interface TopAstroState { system: "birthchart" | "astrocartography"; step: FlowStep; view: AstroViewMode; relocation: boolean; film: boolean; }

type SystemId = "birthchart" | "astrocartography" | "destiny" | "humandesign";

type DmSubTab = "matrix" | "chapter" | "compare" | "family";

function hdIdToAstroId(hdId: string): string {
  return hdId;
}

function astroIdToHdId(astroId: string): string {
  return astroId;
}

type TabId = "bodygraph" | "compare" | "sequences" | "core" | "phs" | "family" | "transits" | "astrology";

type GateWindowTuple = [string, number, string, string, number, number];

const GATE_OPENINGS_2026_2027: GateWindowTuple[] = [["Sun",10,"2026-12-25 00:00 CST","2026-12-25 10:10 CST",1,0],["Sun",58,"2026-12-25 10:10 CST","2026-12-30 22:41 CST",0,0],["Sun",38,"2026-12-30 22:41 CST","2027-01-05 11:06 CST",0,0],["Sun",54,"2027-01-05 11:06 CST","2027-01-10 23:31 CST",0,0],["Sun",61,"2027-01-10 23:31 CST","2027-01-16 12:01 CST",0,0],["Sun",60,"2027-01-16 12:01 CST","2027-01-22 00:40 CST",0,0],["Sun",41,"2027-01-22 00:40 CST","2027-01-27 13:28 CST",0,0],["Sun",19,"2027-01-27 13:28 CST","2027-02-02 02:23 CST",0,0],["Sun",13,"2027-02-02 02:23 CST","2027-02-07 15:28 CST",0,0],["Sun",49,"2027-02-07 15:28 CST","2027-02-13 04:50 CST",0,0],["Sun",30,"2027-02-13 04:50 CST","2027-02-18 18:31 CST",0,0],["Sun",55,"2027-02-18 18:31 CST","2027-02-24 08:34 CST",0,0],["Sun",37,"2027-02-24 08:34 CST","2027-03-01 22:54 CST",0,0],["Sun",63,"2027-03-01 22:54 CST","2027-03-07 13:34 CST",0,0],["Sun",22,"2027-03-07 13:34 CST","2027-03-13 04:38 CST",0,0],["Sun",36,"2027-03-13 04:38 CST","2027-03-18 21:09 CDT",0,0],["Sun",25,"2027-03-18 21:09 CDT","2027-03-24 13:08 CDT",0,0],["Sun",17,"2027-03-24 13:08 CDT","2027-03-30 05:32 CDT",0,0],["Sun",21,"2027-03-30 05:32 CDT","2027-04-04 22:20 CDT",0,0],["Sun",51,"2027-04-04 22:20 CDT","2027-04-10 15:33 CDT",0,0],["Sun",42,"2027-04-10 15:33 CDT","2027-04-16 09:16 CDT",0,0],["Sun",3,"2027-04-16 09:16 CDT","2027-04-22 03:29 CDT",0,0],["Sun",27,"2027-04-22 03:29 CDT","2027-04-27 22:06 CDT",0,0],["Sun",24,"2027-04-27 22:06 CDT","2027-05-03 17:06 CDT",0,0],["Sun",2,"2027-05-03 17:06 CDT","2027-05-09 12:27 CDT",0,0],["Sun",23,"2027-05-09 12:27 CDT","2027-05-15 08:14 CDT",0,0],["Sun",8,"2027-05-15 08:14 CDT","2027-05-21 04:25 CDT",0,0],["Sun",20,"2027-05-21 04:25 CDT","2027-05-27 00:54 CDT",0,0],["Sun",16,"2027-05-27 00:54 CDT","2027-06-01 21:38 CDT",0,0],["Sun",35,"2027-06-01 21:38 CDT","2027-06-07 18:33 CDT",0,0],["Sun",45,"2027-06-07 18:33 CDT","2027-06-13 15:45 CDT",0,0],["Sun",12,"2027-06-13 15:45 CDT","2027-06-19 13:09 CDT",0,0],["Sun",15,"2027-06-19 13:09 CDT","2027-06-25 10:40 CDT",0,0],["Sun",52,"2027-06-25 10:40 CDT","2027-07-01 08:13 CDT",0,0],["Sun",39,"2027-07-01 08:13 CDT","2027-07-07 05:45 CDT",0,0],["Sun",53,"2027-07-07 05:45 CDT","2027-07-13 03:20 CDT",0,0],["Sun",62,"2027-07-13 03:20 CDT","2027-07-19 00:53 CDT",0,0],["Sun",56,"2027-07-19 00:53 CDT","2027-07-24 22:21 CDT",0,0],["Sun",31,"2027-07-24 22:21 CDT","2027-07-30 19:35 CDT",0,0],["Sun",33,"2027-07-30 19:35 CDT","2027-08-05 16:36 CDT",0,0],["Sun",7,"2027-08-05 16:36 CDT","2027-08-11 13:26 CDT",0,0],["Sun",4,"2027-08-11 13:26 CDT","2027-08-17 10:02 CDT",0,0],["Sun",29,"2027-08-17 10:02 CDT","2027-08-23 06:21 CDT",0,0],["Sun",59,"2027-08-23 06:21 CDT","2027-08-29 02:15 CDT",0,0],["Sun",40,"2027-08-29 02:15 CDT","2027-09-03 21:45 CDT",0,0],["Sun",64,"2027-09-03 21:45 CDT","2027-09-09 16:54 CDT",0,0],["Sun",47,"2027-09-09 16:54 CDT","2027-09-15 11:42 CDT",0,0],["Sun",6,"2027-09-15 11:42 CDT","2027-09-21 06:04 CDT",0,0],["Sun",46,"2027-09-21 06:04 CDT","2027-09-26 23:57 CDT",0,0],["Sun",18,"2027-09-26 23:57 CDT","2027-10-02 17:21 CDT",0,0],["Sun",48,"2027-10-02 17:21 CDT","2027-10-08 10:19 CDT",0,0],["Sun",57,"2027-10-08 10:19 CDT","2027-10-14 02:54 CDT",0,0],["Sun",32,"2027-10-14 02:54 CDT","2027-10-19 19:03 CDT",0,0],["Sun",50,"2027-10-19 19:03 CDT","2027-10-25 10:43 CDT",0,0],["Sun",28,"2027-10-25 10:43 CDT","2027-10-31 01:56 CDT",0,0],["Sun",44,"2027-10-31 01:56 CDT","2027-11-05 16:45 CDT",0,0],["Sun",1,"2027-11-05 16:45 CDT","2027-11-11 06:15 CST",0,0],["Sun",43,"2027-11-11 06:15 CST","2027-11-16 20:26 CST",0,0],["Sun",14,"2027-11-16 20:26 CST","2027-11-22 10:14 CST",0,0],["Sun",34,"2027-11-22 10:14 CST","2027-11-27 23:41 CST",0,0],["Sun",9,"2027-11-27 23:41 CST","2027-12-03 12:53 CST",0,0],["Sun",5,"2027-12-03 12:53 CST","2027-12-09 01:54 CST",0,0],["Sun",26,"2027-12-09 01:54 CST","2027-12-14 14:45 CST",0,0],["Sun",11,"2027-12-14 14:45 CST","2027-12-20 03:27 CST",0,0],["Sun",10,"2027-12-20 03:27 CST","2027-12-25 15:58 CST",0,0],["Sun",58,"2027-12-25 15:58 CST","2027-12-31 04:24 CST",0,0],["Sun",38,"2027-12-31 04:24 CST","2027-12-31 23:59 CST",0,1],["Venus",1,"2026-12-25 00:00 CST","2026-12-27 01:06 CST",1,0],["Venus",43,"2026-12-27 01:06 CST","2027-01-01 18:08 CST",0,0],["Venus",14,"2027-01-01 18:08 CST","2027-01-07 05:46 CST",0,0],["Venus",34,"2027-01-07 05:46 CST","2027-01-12 13:28 CST",0,0],["Venus",9,"2027-01-12 13:28 CST","2027-01-17 18:11 CST",0,0],["Venus",5,"2027-01-17 18:11 CST","2027-01-22 20:32 CST",0,0],["Venus",26,"2027-01-22 20:32 CST","2027-01-27 20:57 CST",0,0],["Venus",11,"2027-01-27 20:57 CST","2027-02-01 19:48 CST",0,0],["Venus",10,"2027-02-01 19:48 CST","2027-02-06 17:23 CST",0,0],["Venus",58,"2027-02-06 17:23 CST","2027-02-11 13:58 CST",0,0],["Venus",38,"2027-02-11 13:58 CST","2027-02-16 09:43 CST",0,0],["Venus",54,"2027-02-16 09:43 CST","2027-02-21 04:44 CST",0,0],["Venus",61,"2027-02-21 04:44 CST","2027-02-25 23:07 CST",0,0],["Venus",60,"2027-02-25 23:07 CST","2027-03-02 16:57 CST",0,0],["Venus",41,"2027-03-02 16:57 CST","2027-03-07 10:20 CST",0,0],["Venus",19,"2027-03-07 10:20 CST","2027-03-12 03:21 CST",0,0],["Venus",13,"2027-03-12 03:21 CST","2027-03-16 21:04 CDT",0,0],["Venus",49,"2027-03-16 21:04 CDT","2027-03-21 13:32 CDT",0,0],["Venus",30,"2027-03-21 13:32 CDT","2027-03-26 05:46 CDT",0,0],["Venus",55,"2027-03-26 05:46 CDT","2027-03-30 21:45 CDT",0,0],["Venus",37,"2027-03-30 21:45 CDT","2027-04-04 13:34 CDT",0,0],["Venus",63,"2027-04-04 13:34 CDT","2027-04-09 05:14 CDT",0,0],["Venus",22,"2027-04-09 05:14 CDT","2027-04-13 20:48 CDT",0,0],["Venus",36,"2027-04-13 20:48 CDT","2027-04-18 12:17 CDT",0,0],["Venus",25,"2027-04-18 12:17 CDT","2027-04-23 03:40 CDT",0,0],["Venus",17,"2027-04-23 03:40 CDT","2027-04-27 18:58 CDT",0,0],["Venus",21,"2027-04-27 18:58 CDT","2027-05-02 10:11 CDT",0,0],["Venus",51,"2027-05-02 10:11 CDT","2027-05-07 01:20 CDT",0,0],["Venus",42,"2027-05-07 01:20 CDT","2027-05-11 16:26 CDT",0,0],["Venus",3,"2027-05-11 16:26 CDT","2027-05-16 07:30 CDT",0,0],["Venus",27,"2027-05-16 07:30 CDT","2027-05-20 22:32 CDT",0,0],["Venus",24,"2027-05-20 22:32 CDT","2027-05-25 13:31 CDT",0,0],["Venus",2,"2027-05-25 13:31 CDT","2027-05-30 04:25 CDT",0,0],["Venus",23,"2027-05-30 04:25 CDT","2027-06-03 19:14 CDT",0,0],["Venus",8,"2027-06-03 19:14 CDT","2027-06-08 10:00 CDT",0,0],["Venus",20,"2027-06-08 10:00 CDT","2027-06-13 00:42 CDT",0,0],["Venus",16,"2027-06-13 00:42 CDT","2027-06-17 15:21 CDT",0,0],["Venus",35,"2027-06-17 15:21 CDT","2027-06-22 05:55 CDT",0,0],["Venus",45,"2027-06-22 05:55 CDT","2027-06-26 20:22 CDT",0,0],["Venus",12,"2027-06-26 20:22 CDT","2027-07-01 10:43 CDT",0,0],["Venus",15,"2027-07-01 10:43 CDT","2027-07-06 00:56 CDT",0,0],["Venus",52,"2027-07-06 00:56 CDT","2027-07-10 15:04 CDT",0,0],["Venus",39,"2027-07-10 15:04 CDT","2027-07-15 05:06 CDT",0,0],["Venus",53,"2027-07-15 05:06 CDT","2027-07-19 19:01 CDT",0,0],["Venus",62,"2027-07-19 19:01 CDT","2027-07-24 08:49 CDT",0,0],["Venus",56,"2027-07-24 08:49 CDT","2027-07-28 22:29 CDT",0,0],["Venus",31,"2027-07-28 22:29 CDT","2027-08-02 12:01 CDT",0,0],["Venus",33,"2027-08-02 12:01 CDT","2027-08-07 01:26 CDT",0,0],["Venus",7,"2027-08-07 01:26 CDT","2027-08-11 14:45 CDT",0,0],["Venus",4,"2027-08-11 14:45 CDT","2027-08-16 03:59 CDT",0,0],["Venus",29,"2027-08-16 03:59 CDT","2027-08-20 17:08 CDT",0,0],["Venus",59,"2027-08-20 17:08 CDT","2027-08-25 06:10 CDT",0,0],["Venus",40,"2027-08-25 06:10 CDT","2027-08-29 19:07 CDT",0,0],["Venus",64,"2027-08-29 19:07 CDT","2027-09-03 07:59 CDT",0,0],["Venus",47,"2027-09-03 07:59 CDT","2027-09-07 20:48 CDT",0,0],["Venus",6,"2027-09-07 20:48 CDT","2027-09-12 09:34 CDT",0,0],["Venus",46,"2027-09-12 09:34 CDT","2027-09-16 22:19 CDT",0,0],["Venus",18,"2027-09-16 22:19 CDT","2027-09-21 11:02 CDT",0,0],["Venus",48,"2027-09-21 11:02 CDT","2027-09-25 23:42 CDT",0,0],["Venus",57,"2027-09-25 23:42 CDT","2027-09-30 12:20 CDT",0,0],["Venus",32,"2027-09-30 12:20 CDT","2027-10-05 00:58 CDT",0,0],["Venus",50,"2027-10-05 00:58 CDT","2027-10-09 13:36 CDT",0,0],["Venus",28,"2027-10-09 13:36 CDT","2027-10-14 02:16 CDT",0,0],["Venus",44,"2027-10-14 02:16 CDT","2027-10-18 14:56 CDT",0,0],["Venus",1,"2027-10-18 14:56 CDT","2027-10-23 03:37 CDT",0,0],["Venus",43,"2027-10-23 03:37 CDT","2027-10-27 16:18 CDT",0,0],["Venus",14,"2027-10-27 16:18 CDT","2027-11-01 04:59 CDT",0,0],["Venus",34,"2027-11-01 04:59 CDT","2027-11-05 17:42 CDT",0,0],["Venus",9,"2027-11-05 17:42 CDT","2027-11-10 05:28 CST",0,0],["Venus",5,"2027-11-10 05:28 CST","2027-11-14 18:18 CST",0,0],["Venus",26,"2027-11-14 18:18 CST","2027-11-19 07:10 CST",0,0],["Venus",11,"2027-11-19 07:10 CST","2027-11-23 20:05 CST",0,0],["Venus",10,"2027-11-23 20:05 CST","2027-11-28 09:03 CST",0,0],["Venus",58,"2027-11-28 09:03 CST","2027-12-02 22:06 CST",0,0],["Venus",38,"2027-12-02 22:06 CST","2027-12-07 11:16 CST",0,0],["Venus",54,"2027-12-07 11:16 CST","2027-12-12 00:34 CST",0,0],["Venus",61,"2027-12-12 00:34 CST","2027-12-16 14:01 CST",0,0],["Venus",60,"2027-12-16 14:01 CST","2027-12-21 03:40 CST",0,0],["Venus",41,"2027-12-21 03:40 CST","2027-12-25 17:30 CST",0,0],["Venus",19,"2027-12-25 17:30 CST","2027-12-30 07:34 CST",0,0],["Venus",13,"2027-12-30 07:34 CST","2027-12-31 23:59 CST",0,1],["Mars",40,"2026-12-25 00:00 CST","2027-02-06 04:22 CST",1,0],["Mars",59,"2027-02-06 04:22 CST","2027-02-21 00:40 CST",0,0],["Mars",29,"2027-02-21 00:40 CST","2027-03-08 15:25 CST",0,0],["Mars",4,"2027-03-08 15:25 CST","2027-04-27 01:44 CDT",0,0],["Mars",29,"2027-04-27 01:44 CDT","2027-05-14 17:52 CDT",0,0],["Mars",59,"2027-05-14 17:52 CDT","2027-05-28 14:42 CDT",0,0],["Mars",40,"2027-05-28 14:42 CDT","2027-06-09 20:27 CDT",0,0],["Mars",64,"2027-06-09 20:27 CDT","2027-06-21 03:16 CDT",0,0],["Mars",47,"2027-06-21 03:16 CDT","2027-07-01 18:46 CDT",0,0],["Mars",6,"2027-07-01 18:46 CDT","2027-07-11 22:41 CDT",0,0],["Mars",46,"2027-07-11 22:41 CDT","2027-07-21 17:45 CDT",0,0],["Mars",18,"2027-07-21 17:45 CDT","2027-07-31 05:33 CDT",0,0],["Mars",48,"2027-07-31 05:33 CDT","2027-08-09 11:05 CDT",0,0],["Mars",57,"2027-08-09 11:05 CDT","2027-08-18 11:18 CDT",0,0],["Mars",32,"2027-08-18 11:18 CDT","2027-08-27 06:51 CDT",0,0],["Mars",50,"2027-08-27 06:51 CDT","2027-09-04 22:04 CDT",0,0],["Mars",28,"2027-09-04 22:04 CDT","2027-09-13 09:26 CDT",0,0],["Mars",44,"2027-09-13 09:26 CDT","2027-09-21 17:22 CDT",0,0],["Mars",1,"2027-09-21 17:22 CDT","2027-09-29 21:59 CDT",0,0],["Mars",43,"2027-09-29 21:59 CDT","2027-10-07 23:34 CDT",0,0],["Mars",14,"2027-10-07 23:34 CDT","2027-10-15 22:26 CDT",0,0],["Mars",34,"2027-10-15 22:26 CDT","2027-10-23 18:46 CDT",0,0],["Mars",9,"2027-10-23 18:46 CDT","2027-10-31 12:39 CDT",0,0],["Mars",5,"2027-10-31 12:39 CDT","2027-11-08 03:21 CST",0,0],["Mars",26,"2027-11-08 03:21 CST","2027-11-15 17:06 CST",0,0],["Mars",11,"2027-11-15 17:06 CST","2027-11-23 05:01 CST",0,0],["Mars",10,"2027-11-23 05:01 CST","2027-11-30 15:13 CST",0,0],["Mars",58,"2027-11-30 15:13 CST","2027-12-07 23:55 CST",0,0],["Mars",38,"2027-12-07 23:55 CST","2027-12-15 07:21 CST",0,0],["Mars",54,"2027-12-15 07:21 CST","2027-12-22 13:37 CST",0,0],["Mars",61,"2027-12-22 13:37 CST","2027-12-29 18:50 CST",0,0],["Mars",60,"2027-12-29 18:50 CST","2027-12-31 23:59 CST",0,1],["Jupiter",29,"2026-12-25 00:00 CST","2027-01-22 08:10 CST",1,0],["Jupiter",4,"2027-01-22 08:10 CST","2027-03-08 16:59 CST",0,0],["Jupiter",7,"2027-03-08 16:59 CST","2027-05-18 12:50 CDT",0,0],["Jupiter",4,"2027-05-18 12:50 CDT","2027-06-27 06:03 CDT",0,0],["Jupiter",29,"2027-06-27 06:03 CDT","2027-07-26 14:28 CDT",0,0],["Jupiter",59,"2027-07-26 14:28 CDT","2027-08-22 03:37 CDT",0,0],["Jupiter",40,"2027-08-22 03:37 CDT","2027-09-17 02:54 CDT",0,0],["Jupiter",64,"2027-09-17 02:54 CDT","2027-10-14 06:34 CDT",0,0],["Jupiter",47,"2027-10-14 06:34 CDT","2027-11-14 21:38 CST",0,0],["Jupiter",6,"2027-11-14 21:38 CST","2027-12-31 23:59 CST",0,1],["Saturn",17,"2026-12-25 00:00 CST","2027-01-21 21:24 CST",1,0],["Saturn",21,"2027-01-21 21:24 CST","2027-03-18 03:46 CDT",0,0],["Saturn",51,"2027-03-18 03:46 CDT","2027-05-02 07:04 CDT",0,0],["Saturn",42,"2027-05-02 07:04 CDT","2027-06-28 03:13 CDT",0,0],["Saturn",3,"2027-06-28 03:13 CDT","2027-09-21 13:12 CDT",0,0],["Saturn",42,"2027-09-21 13:12 CDT","2027-12-31 23:59 CST",0,1],["Uranus",20,"2026-12-25 00:00 CST","2027-05-26 20:20 CDT",1,0],["Uranus",16,"2027-05-26 20:20 CDT","2027-12-31 23:59 CST",0,1],["Neptune",25,"2026-12-25 00:00 CST","2027-03-19 05:23 CDT",1,0],["Neptune",17,"2027-03-19 05:23 CDT","2027-12-06 08:08 CST",0,0],["Neptune",25,"2027-12-06 08:08 CST","2027-12-23 23:57 CST",0,0],["Neptune",17,"2027-12-23 23:57 CST","2027-12-31 23:59 CST",0,1],["Pluto",41,"2026-12-25 00:00 CST","2027-12-31 23:59 CST",1,1],["North Node",49,"2026-12-25 00:00 CST","2027-04-07 07:46 CDT",1,0],["North Node",13,"2027-04-07 07:46 CDT","2027-06-04 01:41 CDT",0,0],["North Node",19,"2027-06-04 01:41 CDT","2027-10-26 03:18 CDT",0,0],["North Node",41,"2027-10-26 03:18 CDT","2027-12-31 23:59 CST",0,1],["South Node",4,"2026-12-25 00:00 CST","2027-04-07 07:46 CDT",1,0],["South Node",7,"2027-04-07 07:46 CDT","2027-06-04 01:41 CDT",0,0],["South Node",33,"2027-06-04 01:41 CDT","2027-10-26 03:18 CDT",0,0],["South Node",31,"2027-10-26 03:18 CDT","2027-12-31 23:59 CST",0,1]];

function parseCentralTime(s: string): number | null {
  const m = (s || "").match(/(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})\s+(CST|CDT)/);
  if (!m) return null;
  const offset = m[3] === "CDT" ? "-05:00" : "-06:00";
  const ms = new Date(m[1] + "T" + m[2] + ":00" + offset).getTime();
  return Number.isFinite(ms) ? ms : null;
}

type WindowLike = { rawOpen?: string; rawClose?: string; openCT: string; closeCT: string; startedBefore: boolean; endsAfter: boolean };

function windowBounds(w: WindowLike): { open: number; close: number } {
  const openRaw = w.rawOpen || w.openCT;
  const closeRaw = w.rawClose || w.closeCT;
  const open = w.startedBefore ? Number.NEGATIVE_INFINITY : (parseCentralTime(openRaw) ?? Number.POSITIVE_INFINITY);
  const close = w.endsAfter ? Number.POSITIVE_INFINITY : (parseCentralTime(closeRaw) ?? Number.NEGATIVE_INFINITY);
  return { open, close };
}

function isWindowLive(w: WindowLike, nowMs: number): boolean {
  const b = windowBounds(w);
  return b.open <= nowMs && nowMs < b.close;
}

type SelectionKind = "center" | "channel" | "gate";

type CompareLens = "General" | "Romantic / Partner" | "Family" | "Friend" | "Work";

interface RelTimingWindow {
  id: string;
  planet: string;
  gates: number[];
  windowCT: string;
  theme: string;
  bestFor: string;
  watchOut: string;
}

type ViewMode = "pro" | "plain";

const PLAIN_TYPE: Record<string, [string, string]> = {
  Projector: ["Guide & Strategist", "Sees how people and energy work best, and shines when someone asks for that insight."],
  Generator: ["Builder & Doer", "Has steady life-force for work that lights them up, and knows by responding with a real yes or no."],
  "Manifesting Generator": ["Fast Multi-Passionate Builder", "Moves quickly across several interests, responding first and then letting people know."],
  Manifestor: ["Spark & Starter", "Starts things and opens doors, and works best when they let others know before acting."],
  Reflector: ["Mirror & Vibe-Reader", "Reflects the health of the people and places around them, and decides over a full moon cycle."],
};

const PLAIN_CENTER_SHORT: Record<string, string> = {
  inspiration: "Questions",
  mind: "Thinking",
  expression: "Voice",
  identity: "Direction",
  willpower: "Promises",
  intuition: "Instinct",
  emotional: "Emotions",
  lifeforce: "Stamina",
  drive: "Momentum",
};

const REL_TIMING_2026_2027: RelTimingWindow[] = [
  {
    id: "uranus-20",
    planet: "Uranus",
    gates: [20],
    windowCT: "Now – May 26, 2027 (20:20 CT)",
    theme: "Gate 20 (Presence / The Now) — sudden clarity, truth-speaking, and Split-Definition bridging (20–10, 20–57, 20–34).",
    bestFor: "Honest real-time check-ins, spontaneous breakthroughs, and clearing unspoken assumptions.",
    watchOut: "Blunt, unfiltered remarks or impulsive detours when patience is needed.",
  },
  {
    id: "pluto-41",
    planet: "Pluto",
    gates: [41],
    windowCT: "All 2026–2027 (through Feb 23, 2028)",
    theme: "Gate 41 (Fantasy / Contraction) — deep desire for fresh chapters; completes 30–41 Recognition with Gate 30.",
    bestFor: "Long-term reinvention, shared visioning, and retiring outdated relationship scripts.",
    watchOut: "Restlessness or projecting idealized expectations onto the other person.",
  },
  {
    id: "nodes-4-49",
    planet: "Nodes (SN 4 / NN 49)",
    gates: [4, 49],
    windowCT: "Now – Apr 7, 2027 (07:46 CT)",
    theme: "Nodal axis on Gate 4 (Theses / Mental Clarity) & Gate 49 (Principles / Revolution).",
    bestFor: "Clarifying shared principles, boundaries, and what both people actually want going forward.",
    watchOut: "Rigid 'all-or-nothing' reactions (49) or over-analyzing feelings into formulas (4).",
  },
  {
    id: "mars-rx-40-4",
    planet: "Mars Retrograde → Direct",
    gates: [40, 59, 4],
    windowCT: "Jan 10 – Apr 27, 2027 (Direct Apr 1, 9:08 AM CT on 4.3)",
    theme: "Mars Rx travels Gate 40 (Jan 10–Feb 6), Gate 59 (Feb 6–21), and stations direct on Gate 4.3 (Apr 1, 9:08 AM CT).",
    bestFor: "Re-evaluating give-and-take (40), intimacy/trust pace (59), and refining communication before launching big commitments in April.",
    watchOut: "Burnout from over-giving (40), rehashing old arguments in Q1, or forcing decisions before Apr 1.",
  },
  {
    id: "nodes-jup-7-13",
    planet: "Nodes (SN 7 / NN 13) + Jupiter 7",
    gates: [7, 13],
    windowCT: "Mar 8 – Jun 4, 2027 (CT)",
    theme: "Jupiter in Gate 7 (Mar 8–May 18) + South Node 7 / North Node 13 (Apr 7–Jun 4) — leadership, deep listening, and Split bridging (7–31).",
    bestFor: "Supportive invitations, listening without fixing (13), and aligning on shared direction (7).",
    watchOut: "Power struggles over who leads or steers the plan.",
  },
  {
    id: "saturn-21-51-42",
    planet: "Saturn (21 → 51 → 42)",
    gates: [21, 51, 42],
    windowCT: "Jan 21 – Jun 28, 2027 (CT)",
    theme: "Saturn tests shared resources/control (21: Jan 21–Mar 18), courage under shock (51: Mar 18–May 2), and closing cycles cleanly (42: May 2–Jun 28).",
    bestFor: "Setting fair material agreements, budgets, and finishing lingering commitments.",
    watchOut: "Micromanaging, ego-testing, or clinging to chapters that have naturally finished.",
  },
  {
    id: "nodes-33-19",
    planet: "Nodes (SN 33 / NN 19)",
    gates: [33, 19],
    windowCT: "Jun 4 – Oct 26, 2027 (03:18 CT)",
    theme: "South Node 33 (Retreat / Privacy; bridges 13–33) & North Node 19 (Sensitivity / Approach; completes 19–49).",
    bestFor: "Honoring personal space/privacy (33) while nurturing practical emotional closeness and tribal support (19).",
    watchOut: "Hyper-sensitivity to tone or withdrawing without explaining why.",
  },
  {
    id: "jup-59-40-6",
    planet: "Jupiter (59 → 40 → 6)",
    gates: [59, 40, 6],
    windowCT: "Jul 26 – Dec 31, 2027 (CT)",
    theme: "Jupiter expands intimacy (59: Jul 26–Aug 22), healthy rest/work balance (40: Aug 22–Sep 17), and emotional honesty (6: Nov 14–Dec 31).",
    bestFor: "Warm reconnection, collaborative projects, and turning emotional friction into deeper trust.",
    watchOut: "Overcommitting socially without protecting downtime.",
  },
  {
    id: "nodes-31-41",
    planet: "Nodes (SN 31 / NN 41)",
    gates: [31, 41],
    windowCT: "Oct 26 – Dec 31, 2027 (CT)",
    theme: "South Node 31 (Influence) & North Node 41 (New Cycle alongside Pluto 41).",
    bestFor: "Stepping into visible leadership together and seeding 2028 goals.",
    watchOut: "Impatience to start the next chapter before integrating 2027's lessons.",
  },
];

interface Selection {
  kind: SelectionKind;
  id: string;
}

interface PersonHD {
  id: string;
  name: string;
  isMe?: boolean;
  role: string;
  birthDate: string;
  birthTime: string;
  birthPlace: string;
  sunSign: string;
  moonSign: string;
  typeHD: string;
  type64: string;
  strategy: string;
  authority: string;
  profile: string;
  definition: string;
  cross: string;
  definedCenters: string[];
  definedChannels: string[];
  coreGates: number[];
  allGates: number[];
  planets: [string, string, string][]; // [planet, design, personality]
  isCustom?: boolean;
  tzOffset?: number;
  engineVersion?: number;
}

interface CenterMeta {
  id: string;
  name64: string;
  nameHD: string;
  organ: string;
  definedGift: string;
  openWisdom: string;
  notSelfQuestion: string;
  centerSummary: string;
  cx: number;
  cy: number;
  shape: "tri-up" | "tri-down" | "square" | "diamond" | "tri-right" | "tri-left" | "tri-ego";
}

interface ChannelMeta {
  id: string;
  g1: number;
  g2: number;
  c1: string;
  c2: string;
  nameHD: string;
  name64: string;
  circuit: string;
  keynote: string;
}

const CENTERS: CenterMeta[] = [
  {
    id: "inspiration",
    name64: "Inspiration",
    nameHD: "Head",
    organ: "Pineal Gland",
    definedGift: "Consistent mental inspiration and pressure to ask original questions.",
    openWisdom: "Discernment for which questions are worth thinking about and which belong to others.",
    notSelfQuestion: "Am I trying to answer everyone else's questions and carrying mental pressure that isn't mine?",
    centerSummary: "Reads others' mental questions; risk of taking on their mental pressure.",
    cx: 240,
    cy: 58,
    shape: "tri-up",
  },
  {
    id: "mind",
    name64: "Mind",
    nameHD: "Ajna",
    organ: "Anterior & Posterior Pituitary",
    definedGift: "Reliable, fixed way of conceptualizing, structuring, and researching ideas.",
    openWisdom: "Flexible, open-minded perspective able to see many angles without needing to be certain.",
    notSelfQuestion: "Am I pretending to be certain just to look smart or avoid mental discomfort?",
    centerSummary: "Drafts concepts and ideas; can seem slow or out of context when something doesn't fit its pattern.",
    cx: 240,
    cy: 146,
    shape: "tri-down",
  },
  {
    id: "expression",
    name64: "Expression",
    nameHD: "Throat",
    organ: "Thyroid & Parathyroid",
    definedGift: "Consistent voice and capacity to manifest ideas into speech and action.",
    openWisdom: "Adaptive communicator who speaks most powerfully when invited into the right room.",
    notSelfQuestion: "Am I talking or acting just to attract attention instead of waiting for recognition?",
    centerSummary: "Sure of what it says or does; can miss context, interrupt, or take up too much space.",
    cx: 240,
    cy: 246,
    shape: "square",
  },
  {
    id: "identity",
    name64: "Identity",
    nameHD: "G Center",
    organ: "Liver & Blood",
    definedGift: "Steady inner compass for identity, direction, and love.",
    openWisdom: "Deep sensitivity to environments and people — knowing immediately if a place feels right.",
    notSelfQuestion: "Am I desperately searching for love or direction in the wrong environments?",
    centerSummary: "Confident sense of direction; can be inflexible or insensitive.",
    cx: 240,
    cy: 364,
    shape: "diamond",
  },
  {
    id: "willpower",
    name64: "Willpower",
    nameHD: "Heart / Ego",
    organ: "Heart, Stomach, Gallbladder & Thymus",
    definedGift: "Consistent willpower to make and keep material promises when motivated.",
    openWisdom: "Knows what is genuinely worth effort without needing to prove worth.",
    notSelfQuestion: "Am I over-promising, under-charging, or trying to prove my value to others?",
    centerSummary: "Knows when effort is worthwhile; risk of proving worth or wasting resources.",
    cx: 338,
    cy: 400,
    shape: "tri-ego",
  },
  {
    id: "intuition",
    name64: "Intuition",
    nameHD: "Spleen",
    organ: "Spleen, Lymphatic System & T-Cells",
    definedGift: "Alert, instantaneous body intuition for health, timing, safety, and aesthetics.",
    openWisdom: "Heightened empathy for others' wellbeing and what feels healthy in a space.",
    notSelfQuestion: "Am I holding onto people, jobs, or habits that are no longer good for me out of fear?",
    centerSummary: "Alert, spontaneous decisions; can overestimate itself or make others dependent.",
    cx: 94,
    cy: 488,
    shape: "tri-right",
  },
  {
    id: "emotional",
    name64: "Emotional",
    nameHD: "Solar Plexus",
    organ: "Kidneys, Nervous System, Prostate & Pancreas",
    definedGift: "Rich emotional depth and wave-based clarity that matures over time.",
    openWisdom: "Empathic mirror able to read the emotional climate of any room cleanly.",
    notSelfQuestion: "Am I avoiding truth and confrontation just to keep everyone else comfortable?",
    centerSummary: "Senses others' feelings acutely; risk of people-pleasing or seeming short-tempered.",
    cx: 386,
    cy: 488,
    shape: "tri-left",
  },
  {
    id: "lifeforce",
    name64: "Life Force",
    nameHD: "Sacral",
    organ: "Ovaries / Testes",
    definedGift: "Sustainable life-force and work energy when responding to what lights it up.",
    openWisdom: "Natural ability to guide, optimize, and coordinate others' energy efficiently.",
    notSelfQuestion: "Do I know when enough is enough, or am I burning out trying to keep up with Generators?",
    centerSummary: "Efficient, manages others' work; risk of exhaustion, needs breaks.",
    cx: 240,
    cy: 496,
    shape: "square",
  },
  {
    id: "drive",
    name64: "Drive",
    nameHD: "Root",
    organ: "Adrenal Glands",
    definedGift: "Grounded, pulse-based adrenaline that handles pressure on its own rhythm.",
    openWisdom: "Calm equanimity under pressure when not absorbing other people's urgency.",
    notSelfQuestion: "Am I always rushing to get things off my plate just to feel free of stress?",
    centerSummary: 'Equanimity; can be stressed into rushing, while "lazy" is its natural state.',
    cx: 240,
    cy: 612,
    shape: "square",
  },
];

const CHANNELS: ChannelMeta[] = [
  { id: "47-64", g1: 47, g2: 64, c1: "mind", c2: "inspiration", nameHD: "Abstraction", name64: "Realization", circuit: "Collective · Abstract", keynote: "Making sense of past experiences into meaningful realizations." },
  { id: "24-61", g1: 24, g2: 61, c1: "mind", c2: "inspiration", nameHD: "Awareness", name64: "Thinking", circuit: "Individual · Knowing", keynote: "Deep reflective contemplation turning mystery into knowing." },
  { id: "4-63", g1: 4, g2: 63, c1: "mind", c2: "inspiration", nameHD: "Logic", name64: "Logic", circuit: "Collective · Logic", keynote: "Questioning patterns and formulating testable logical answers." },
  { id: "17-62", g1: 17, g2: 62, c1: "mind", c2: "expression", nameHD: "Acceptance", name64: "Organization", circuit: "Collective · Logic", keynote: "Organizing concepts into clear, detailed plans and frameworks." },
  { id: "23-43", g1: 23, g2: 43, c1: "expression", c2: "mind", nameHD: "Structuring", name64: "Structuring (Explainer)", circuit: "Individual · Knowing", keynote: "Structured, clear expression of breakthrough individual insights (from genius to freak)." },
  { id: "11-56", g1: 11, g2: 56, c1: "mind", c2: "expression", nameHD: "Curiosity", name64: "Storytelling", circuit: "Collective · Abstract", keynote: "Turning ideas and lived stories into stimulating narratives." },
  { id: "16-48", g1: 16, g2: 48, c1: "expression", c2: "intuition", nameHD: "The Wavelength", name64: "Talent", circuit: "Collective · Logic", keynote: "Depth of skill refined through enthusiastic practice into mastery." },
  { id: "20-57", g1: 20, g2: 57, c1: "expression", c2: "intuition", nameHD: "The Brainwave", name64: "Intuition", circuit: "Integration", keynote: "Instantaneous intuitive truth spoken right in the now." },
  { id: "10-20", g1: 10, g2: 20, c1: "identity", c2: "expression", nameHD: "Awakening", name64: "Awakening", circuit: "Integration", keynote: "Living and expressing authentic self-love in the present moment." },
  { id: "20-34", g1: 20, g2: 34, c1: "expression", c2: "lifeforce", nameHD: "Charisma", name64: "Charisma", circuit: "Integration", keynote: "Pure sacral power translating directly into action and presence." },
  { id: "7-31", g1: 7, g2: 31, c1: "identity", c2: "expression", nameHD: "The Alpha", name64: "Leadership", circuit: "Collective · Logic", keynote: "Elected, democratic leadership guiding groups toward the future." },
  { id: "1-8", g1: 1, g2: 8, c1: "identity", c2: "expression", nameHD: "Inspiration", name64: "Inspiration", circuit: "Individual · Knowing", keynote: "Creative self-expression that inspires others by example." },
  { id: "13-33", g1: 13, g2: 33, c1: "identity", c2: "expression", nameHD: "The Prodigal", name64: "Witnessing", circuit: "Collective · Abstract", keynote: "Gathering human stories and sharing hard-won wisdom after retreat." },
  { id: "21-45", g1: 21, g2: 45, c1: "willpower", c2: "expression", nameHD: "Money Line", name64: "Materialism", circuit: "Tribal · Ego", keynote: "Managing material resources, authority, and tribe prosperity." },
  { id: "12-22", g1: 12, g2: 22, c1: "expression", c2: "emotional", nameHD: "Openness", name64: "Openness", circuit: "Individual · Knowing", keynote: "Articulate emotional grace that moves others when the mood is right." },
  { id: "35-36", g1: 35, g2: 36, c1: "expression", c2: "emotional", nameHD: "Transitoriness", name64: "Experience", circuit: "Collective · Abstract", keynote: "Seeking new experiences and turning emotional crises into seasoned wisdom." },
  { id: "10-57", g1: 10, g2: 57, c1: "identity", c2: "intuition", nameHD: "Perfected Form", name64: "Aesthetics (Aesthete)", circuit: "Integration", keynote: "Harmony between intuitive awareness and authentic behavior; form and function linked." },
  { id: "10-34", g1: 10, g2: 34, c1: "identity", c2: "lifeforce", nameHD: "Exploration", name64: "Exploration", circuit: "Individual · Centering", keynote: "Empowered conviction to follow one's own authentic path." },
  { id: "25-51", g1: 25, g2: 51, c1: "identity", c2: "willpower", nameHD: "Initiation", name64: "Initiation", circuit: "Individual · Centering", keynote: "Courage to leap into the unknown and awaken spirit through shock." },
  { id: "5-15", g1: 5, g2: 15, c1: "lifeforce", c2: "identity", nameHD: "Rhythm", name64: "Rhythm", circuit: "Collective · Logic", keynote: "Being in natural flow with life's timing and humanity's rhythms." },
  { id: "2-14", g1: 2, g2: 14, c1: "identity", c2: "lifeforce", nameHD: "The Beat", name64: "Attitude", circuit: "Individual · Knowing", keynote: "Powering creative direction and resources for mutative work." },
  { id: "29-46", g1: 29, g2: 46, c1: "lifeforce", c2: "identity", nameHD: "Discovery", name64: "Discovery", circuit: "Collective · Abstract", keynote: "Succeeding through full-hearted commitment to lived experience." },
  { id: "34-57", g1: 34, g2: 57, c1: "lifeforce", c2: "intuition", nameHD: "Power", name64: "Power", circuit: "Integration", keynote: "Intuitive, self-reliant survival power and agile responsiveness." },
  { id: "27-50", g1: 27, g2: 50, c1: "lifeforce", c2: "intuition", nameHD: "Preservation", name64: "Preservation", circuit: "Tribal · Defense", keynote: "Nurturing, protecting, and upholding values for family and community." },
  { id: "26-44", g1: 26, g2: 44, c1: "willpower", c2: "intuition", nameHD: "Surrender", name64: "Transmission", circuit: "Tribal · Ego", keynote: "Instinctive marketing and transmitting valuable messages with flair." },
  { id: "32-54", g1: 32, g2: 54, c1: "intuition", c2: "drive", nameHD: "Transformation", name64: "Transformation", circuit: "Tribal · Ego", keynote: "Driven ambition paired with instinct for what will endure and succeed." },
  { id: "28-38", g1: 28, g2: 38, c1: "intuition", c2: "drive", nameHD: "Struggle", name64: "Struggle", circuit: "Individual · Knowing", keynote: "Fierce determination to fight for purpose and meaning worth living for." },
  { id: "18-58", g1: 18, g2: 58, c1: "intuition", c2: "drive", nameHD: "Judgment", name64: "Perfection", circuit: "Collective · Logic", keynote: "Joyful drive to spot flaws and continually improve systems." },
  { id: "37-40", g1: 37, g2: 40, c1: "emotional", c2: "willpower", nameHD: "Community", name64: "Community", circuit: "Tribal · Ego", keynote: "Loyal agreements balancing work, support, rest, and belonging." },
  { id: "6-59", g1: 6, g2: 59, c1: "emotional", c2: "lifeforce", nameHD: "Intimacy", name64: "Intimacy", circuit: "Tribal · Defense", keynote: "Breaking down barriers to spark creative, romantic, and human bonding." },
  { id: "19-49", g1: 19, g2: 49, c1: "drive", c2: "emotional", nameHD: "Synthesis", name64: "Synthesis", circuit: "Tribal · Ego", keynote: "Sensitivity to tribal needs and principles that sustain community." },
  { id: "39-55", g1: 39, g2: 55, c1: "drive", c2: "emotional", nameHD: "Emoting", name64: "Emoting", circuit: "Individual · Knowing", keynote: "Provoking emotional depth, romantic spirit, and creative mood." },
  { id: "30-41", g1: 30, g2: 41, c1: "emotional", c2: "drive", nameHD: "Recognition", name64: "Recognition", circuit: "Collective · Abstract", keynote: "Focused desire and imagination fueling transformative new experiences." },
  { id: "42-53", g1: 42, g2: 53, c1: "lifeforce", c2: "drive", nameHD: "Maturation", name64: "Maturation", circuit: "Collective · Abstract", keynote: "Initiating and completing full life cycles so each chapter bears fruit." },
  { id: "3-60", g1: 3, g2: 60, c1: "lifeforce", c2: "drive", nameHD: "Mutation", name64: "Mutation", circuit: "Individual · Knowing", keynote: "Pulse-driven innovation turning limitations into breakthroughs." },
  { id: "9-52", g1: 9, g2: 52, c1: "lifeforce", c2: "drive", nameHD: "Concentration", name64: "Concentration", circuit: "Collective · Logic", keynote: "Stillness and laser focus to master detail step by step." },
];

const GATE_DICT: Record<number, [string, string, string]> = {
  1: ["Self-Expression", "Creativity", "identity"],
  2: ["Direction of the Self", "Orientation", "identity"],
  3: ["Ordering", "Innovation", "lifeforce"],
  4: ["Formulization", "Theses", "mind"],
  5: ["Fixed Rhythms", "Rhythm", "lifeforce"],
  6: ["Friction", "Conflict", "emotional"],
  7: ["Role of the Self", "Interaction", "identity"],
  8: ["Contribution", "Contribution", "expression"],
  9: ["Focus", "Focus", "lifeforce"],
  10: ["Behavior of the Self", "Behavior", "identity"],
  11: ["Ideas", "Ideas", "mind"],
  12: ["Caution", "Standstill", "expression"],
  13: ["The Listener", "Listening", "identity"],
  14: ["Power Skills", "Prosperity", "lifeforce"],
  15: ["Extremes", "Modesty", "identity"],
  16: ["Skills", "Enthusiasm", "expression"],
  17: ["Opinions", "Opinions", "mind"],
  18: ["Correction", "Correction", "intuition"],
  19: ["Wanting", "Approach", "drive"],
  20: ["The Now", "Presence", "expression"],
  21: ["Hunter / Huntress", "Control", "willpower"],
  22: ["Openness", "Grace", "emotional"],
  23: ["Assimilation", "Clarity", "expression"],
  24: ["Rationalization", "Return", "mind"],
  25: ["Spirit of the Self", "Innocence", "identity"],
  26: ["The Egoist", "Taming", "willpower"],
  27: ["Caring", "Nourishment", "lifeforce"],
  28: ["The Game Player", "Risk", "intuition"],
  29: ["Perseverance", "Commitment", "lifeforce"],
  30: ["Feelings", "Desire", "emotional"],
  31: ["Influence", "Leadership", "expression"],
  32: ["Continuity", "Duration", "intuition"],
  33: ["Privacy", "Retreat", "expression"],
  34: ["Power", "Power", "lifeforce"],
  35: ["Change", "Progress", "expression"],
  36: ["Crisis", "Darkening", "emotional"],
  37: ["Friendship", "Family", "emotional"],
  38: ["The Fighter", "Opposition", "drive"],
  39: ["Provocation", "Provocation", "drive"],
  40: ["Aloneness", "Deliverance", "willpower"],
  41: ["Contraction", "Fantasy", "drive"],
  42: ["Growth", "Increase", "lifeforce"],
  43: ["Insight", "Insight", "mind"],
  44: ["Alertness", "Coming to Meet", "intuition"],
  45: ["The Gatherer", "Gathering", "expression"],
  46: ["Determination of Self", "Pushing Upward", "identity"],
  47: ["Realization", "Oppression", "mind"],
  48: ["Depth", "The Well", "intuition"],
  49: ["Principles", "Revolution", "emotional"],
  50: ["Values", "Values", "intuition"],
  51: ["Shock", "Arousing", "willpower"],
  52: ["Stillness", "Keeping Still", "drive"],
  53: ["Beginnings", "Development", "drive"],
  54: ["Ambition", "Drive", "drive"],
  55: ["Spirit", "Abundance", "emotional"],
  56: ["Stimulation", "The Wanderer", "expression"],
  57: ["Intuitive Clarity", "Intuition", "intuition"],
  58: ["Vitality", "Joyous", "drive"],
  59: ["Sexuality", "Dispersion", "lifeforce"],
  60: ["Acceptance", "Limitation", "drive"],
  61: ["Mystery", "Inner Truth", "inspiration"],
  62: ["Details", "Details", "expression"],
  63: ["Doubt", "Doubt", "inspiration"],
  64: ["Confusion", "Before Completion", "inspiration"],
};

const GATES_ENRICHED: Record<number, any> = {};

const RAVE_ORDER = [
  41,19,13,49,30,55,37,63,22,36,25,17,21,51,42,3,
  27,24,2,23,8,20,16,35,45,12,15,52,39,53,62,56,
  31,33,7,4,29,59,40,64,47,6,46,18,48,57,32,50,
  28,44,1,43,14,34,9,5,26,11,10,58,38,54,61,60
];

function hdGeoEclLonOfDate(body: string, date: Date): number {
  const time = Astronomy.MakeTime(date);
  if (body === "Sun") return norm360(Astronomy.SunPosition(time).elon);
  if (body === "Moon") return norm360(Astronomy.EclipticGeoMoon(time).lon);
  const vecJ2000 = Astronomy.GeoVector(body as Astronomy.Body, time, true);
  const rot = Astronomy.Rotation_EQJ_ECT(time);
  const vecEct = Astronomy.RotateVector(rot, vecJ2000);
  return norm360((Math.atan2(vecEct.y, vecEct.x) * 180) / Math.PI);
}

function hdTrueNodeOsculating(date: Date): number {
  const dtDays = 1 / 1440;
  const t1 = Astronomy.MakeTime(new Date(date.getTime() - dtDays * 86400000));
  const t2 = Astronomy.MakeTime(new Date(date.getTime() + dtDays * 86400000));
  const r1 = Astronomy.RotateVector(Astronomy.Rotation_EQJ_ECT(t1), Astronomy.GeoMoon(t1));
  const r2 = Astronomy.RotateVector(Astronomy.Rotation_EQJ_ECT(t2), Astronomy.GeoMoon(t2));
  const rx = (r1.x + r2.x) * 0.5;
  const ry = (r1.y + r2.y) * 0.5;
  const rz = (r1.z + r2.z) * 0.5;
  const vx = (r2.x - r1.x) / (2 * dtDays);
  const vy = (r2.y - r1.y) / (2 * dtDays);
  const vz = (r2.z - r1.z) / (2 * dtDays);
  const hx = ry * vz - rz * vy;
  const hy = rz * vx - rx * vz;
  return norm360((Math.atan2(hx, -hy) * 180) / Math.PI);
}

function hdSolveDesignDate(birthDt: Date): Date {
  const sunB = hdGeoEclLonOfDate("Sun", birthDt);
  const target = norm360(sunB - 88.0);
  let ms = birthDt.getTime() - 88.5 * 86400000;
  for (let i = 0; i < 15; i++) {
    const s = hdGeoEclLonOfDate("Sun", new Date(ms));
    const diff = norm180(s - target);
    if (Math.abs(diff) < 1e-7) break;
    ms -= (diff / 0.9856474) * 86400000;
  }
  return new Date(ms);
}

function computeCustomPersonHD(
  name: string,
  birthDate: string,
  birthTime: string,
  role: string,
  tzOffset = 0,
  birthPlace = "Custom entry"
): PersonHD {
  const parts = (birthDate || "1995-01-01").split("-").map((x) => parseInt(x, 10));
  const tParts = (birthTime || "12:00").split(":").map((x) => parseInt(x, 10));
  const y = Number.isNaN(parts[0]) ? 1995 : parts[0];
  const m = Number.isNaN(parts[1]) ? 1 : parts[1];
  const d = Number.isNaN(parts[2]) ? 1 : parts[2];
  const parsedH = tParts[0];
  const parsedMin = tParts[1];
  const hr = (Number.isNaN(parsedH) ? 12 : parsedH) + (Number.isNaN(parsedMin) ? 0 : parsedMin) / 60;
  const safeTz = Number.isFinite(tzOffset) ? tzOffset : 0;
  const birthDt = new Date(Date.UTC(y, m - 1, d, 0, 0, 0) + (hr - safeTz) * 3600000);
  const designDt = hdSolveDesignDate(birthDt);

  const lonToGL = (lon: number): [number, number, string] => {
    const x = norm360(lon - 302.0);
    const gi = Math.floor(x / 5.625);
    const li = Math.floor((x - gi * 5.625) / 0.9375) + 1;
    const g = RAVE_ORDER[gi % 64];
    return [g, li, `${g}.${li}`];
  };

  const sideLons = (dtObj: Date): Record<string, number> => {
    const s = hdGeoEclLonOfDate("Sun", dtObj);
    const nn = hdTrueNodeOsculating(dtObj);
    return {
      Sun: s,
      Earth: norm360(s + 180),
      Moon: hdGeoEclLonOfDate("Moon", dtObj),
      "North Node": nn,
      "South Node": norm360(nn + 180),
      Mercury: hdGeoEclLonOfDate("Mercury", dtObj),
      Venus: hdGeoEclLonOfDate("Venus", dtObj),
      Mars: hdGeoEclLonOfDate("Mars", dtObj),
      Jupiter: hdGeoEclLonOfDate("Jupiter", dtObj),
      Saturn: hdGeoEclLonOfDate("Saturn", dtObj),
      Uranus: hdGeoEclLonOfDate("Uranus", dtObj),
      Neptune: hdGeoEclLonOfDate("Neptune", dtObj),
      Pluto: hdGeoEclLonOfDate("Pluto", dtObj),
    };
  };

  const pL = sideLons(birthDt);
  const dL = sideLons(designDt);
  const coreGatesSet = new Set<number>();
  const planets: [string, string, string][] = [];
  const pNames = ["Sun","Earth","Moon","North Node","South Node","Mercury","Venus","Mars","Jupiter","Saturn","Uranus","Neptune","Pluto"];
  for (const pn of pNames) {
    const [pg, , pgl] = lonToGL(pL[pn]);
    const [dg, , dgl] = lonToGL(dL[pn]);
    coreGatesSet.add(pg);
    coreGatesSet.add(dg);
    planets.push([pn, dgl, pgl]);
  }
  const coreGates = Array.from(coreGatesSet).sort((a, b) => a - b);
  const definedChannels: string[] = [];
  const definedCentersSet = new Set<string>();
  const adj: Record<string, string[]> = {};
  for (const ch of CHANNELS) {
    if (coreGatesSet.has(ch.g1) && coreGatesSet.has(ch.g2)) {
      definedChannels.push(ch.id);
      definedCentersSet.add(ch.c1);
      definedCentersSet.add(ch.c2);
      adj[ch.c1] = [...(adj[ch.c1] || []), ch.c2];
      adj[ch.c2] = [...(adj[ch.c2] || []), ch.c1];
    }
  }
  const definedCenters = Array.from(definedCentersSet);
  const visited = new Set<string>();
  const comps: Set<string>[] = [];
  for (const c of definedCenters) {
    if (!visited.has(c)) {
      const comp = new Set<string>();
      const st = [c];
      while (st.length) {
        const cur = st.pop()!;
        if (!visited.has(cur)) {
          visited.add(cur);
          comp.add(cur);
          for (const nb of adj[cur] || []) if (!visited.has(nb)) st.push(nb);
        }
      }
      comps.push(comp);
    }
  }
  const definition = comps.length === 0 ? "No Definition" : comps.length === 1 ? "Single Definition" : comps.length === 2 ? "Split Definition" : "Triple Split";
  const motors = ["lifeforce", "drive", "emotional", "willpower"];
  const motorToThroat = definedCentersSet.has("expression") && comps.some((cp) => cp.has("expression") && motors.some((m2) => cp.has(m2)));
  let typeHD = "Projector";
  let type64 = "Coordinator";
  let strategy = "Wait for Recognition & Invitation";
  if (comps.length === 0) { typeHD = "Reflector"; type64 = "Reflector"; strategy = "Wait a Lunar Cycle (28 days)"; }
  else if (definedCentersSet.has("lifeforce")) {
    typeHD = motorToThroat ? "Manifesting Generator" : "Generator";
    type64 = motorToThroat ? "Specialist" : "Builder";
    strategy = motorToThroat ? "Respond & Inform" : "Wait to Respond";
  } else if (motorToThroat) {
    typeHD = "Manifestor"; type64 = "Initiator"; strategy = "Inform before Acting";
  }
  const authority = definedCentersSet.has("emotional") ? "Emotional (Solar Plexus)"
    : definedCentersSet.has("lifeforce") ? "Sacral (Life Force)"
    : definedCentersSet.has("intuition") ? "Splenic (Intuition)"
    : definedCentersSet.has("willpower") ? "Ego (Willpower)"
    : definedCentersSet.has("identity") ? "Self-Projected (Identity)"
    : comps.length > 0 ? "Mental / Environmental" : "Lunar (Reflector)";

  const [pSunG, pSunL] = lonToGL(pL.Sun);
  const [pEarthG] = lonToGL(pL.Earth);
  const [dSunG, dSunL] = lonToGL(dL.Sun);
  const [dEarthG] = lonToGL(dL.Earth);
  const signs = ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];

  return {
    id: `custom-${Date.now()}`,
    name: name.trim(),
    role: role || "Custom",
    birthDate,
    birthTime: birthTime || "12:00",
    birthPlace: birthPlace || "Custom entry",
    sunSign: signs[Math.floor(norm360(pL.Sun) / 30) % 12],
    moonSign: signs[Math.floor(norm360(pL.Moon) / 30) % 12],
    typeHD,
    type64,
    strategy,
    authority,
    profile: `${pSunL}/${dSunL}`,
    definition,
    cross: `${pSunG}/${pEarthG} | ${dSunG}/${dEarthG}`,
    definedCenters,
    definedChannels,
    coreGates,
    allGates: coreGates,
    planets,
    isCustom: true,
    tzOffset: safeTz,
    engineVersion: 2,
  };
}

const PEOPLE_25: PersonHD[] = SAMPLE_DEMO_SEEDS.map((seed) => ({
  ...computeCustomPersonHD(seed.name, seed.date, seed.time, seed.role, seed.tz, seed.place),
  id: seed.id,
  isMe: false,
  isCustom: false,
}));

const C = {
  bg: "#070913",
  bgCard: "#11172d",
  bgDeep: "#090d1c",
  border: "rgba(148, 163, 184, 0.16)",
  borderStrong: "rgba(148, 163, 184, 0.32)",
  text: "#f1f5f9",
  textMuted: "#94a3b8",
  textDim: "#64748b",
  gold: "#f5b942",
  goldSoft: "rgba(245, 185, 66, 0.16)",
  goldBorder: "rgba(245, 185, 66, 0.45)",
  rose: "#f05a78",
  roseSoft: "rgba(240, 90, 120, 0.16)",
  roseBorder: "rgba(240, 90, 120, 0.45)",
  cyan: "#38bdf8",
  cyanSoft: "rgba(56, 189, 248, 0.15)",
  cyanBorder: "rgba(56, 189, 248, 0.48)",
  indigo: "#818cf8",
  indigoSoft: "rgba(129, 140, 248, 0.16)",
  green: "#4ade80",
  greenSoft: "rgba(74, 222, 128, 0.14)",
  definedFill: "rgba(245, 185, 66, 0.15)",
  definedStroke: "#f5b942",
  openFill: "rgba(148, 163, 184, 0.05)",
  openStroke: "rgba(148, 163, 184, 0.38)",
};

function getChannelCoords(ch: ChannelMeta, idxInPair: number, totalInPair: number) {
  const c1 = CENTERS.find((x) => x.id === ch.c1)!;
  const c2 = CENTERS.find((x) => x.id === ch.c2)!;
  const dx = c2.cx - c1.cx;
  const dy = c2.cy - c1.cy;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const spread = totalInPair > 1 ? (idxInPair - (totalInPair - 1) / 2) * 14 : 0;
  const x1 = c1.cx + (dx / len) * 24 + nx * spread;
  const y1 = c1.cy + (dy / len) * 24 + ny * spread;
  const x2 = c2.cx - (dx / len) * 24 + nx * spread;
  const y2 = c2.cy - (dy / len) * 24 + ny * spread;
  return { x1, y1, x2, y2, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 };
}

type DmArcana = { name: string; plus: string; minus: string };

const DM_ARCANA: Record<number, DmArcana> = {
  1: { name: "The Magician", plus: "Pioneering initiative, focused willpower, turning ideas into reality", minus: "Self-doubt, ego-driven control, starting without finishing" },
  2: { name: "The High Priestess", plus: "Deep intuition, diplomacy, quiet perception, harmonizing behind the scenes", minus: "Secrecy, passivity, emotional withdrawal, double-mindedness" },
  3: { name: "The Empress", plus: "Abundance, aesthetic beauty, nurturing growth, thriving business & home", minus: "Over-controlling others, neglecting self-care, material anxiety" },
  4: { name: "The Emperor", plus: "Structure, reliable leadership, strategic empire-building, stability", minus: "Rigidity, stubbornness, micromanagement, workaholic pressure" },
  5: { name: "The Hierophant", plus: "Clear systems, teaching, integrity, loyal family bonds, lifelong learning", minus: "Dogma, perfectionism, preaching, clinging to outdated rules" },
  6: { name: "The Lovers", plus: "Authentic love, aesthetic taste, magnetic charm, aligned choices", minus: "People-pleasing, idealizing others, indecision, seeking external validation" },
  7: { name: "The Chariot", plus: "Decisive momentum, leadership, travel/relocation, goal-focused victory", minus: "Burnout from pushing too hard, impatience, scattered aggression" },
  8: { name: "Justice", plus: "Fairness, cause-and-effect clarity, legal/structural integrity, honest accountability", minus: "Harsh self-judgment, resentment over unfairness, repeating karmic loops" },
  9: { name: "The Hermit", plus: "Deep mastery, independent wisdom, quality over noise, restorative solitude", minus: "Isolation, hoarding knowledge, distrust, overthinking in silence" },
  10: { name: "Wheel of Fortune", plus: "Lucky timing, effortless flow, reading cycles, right place at the right time", minus: "Forcing against the current, fear of change, drifting without a rudder" },
  11: { name: "Strength", plus: "High stamina, courageous leadership, channelled passion, resilient energy", minus: "Overwork/exhaustion, frustration when others move slower, suppressed anger" },
  12: { name: "The Hanged Man", plus: "Original perspective, creative invention, compassionate service, lateral thinking", minus: "Martyrdom, underpricing/over-giving, feeling stuck or unappreciated" },
  13: { name: "Death (Transformation)", plus: "Fearless reinvention, cutting dead weight, catalyzing upgrades, crisis calm", minus: "Clinging to outgrown chapters, abrupt scorched-earth exits, fear of change" },
  14: { name: "Temperance", plus: "Alchemy, artistic synthesis, emotional balance, patience, healing craftsmanship", minus: "Impatience, creative dryness, swinging between extremes" },
  15: { name: "The Devil", plus: "Magnetism, high-ticket manifestation, seeing through illusions, shadow mastery", minus: "Temptation, power struggles, attachment to drama or quick fixes" },
  16: { name: "The Tower", plus: "Spiritual breakthrough, rebuilding on stronger foundations, liberating truth", minus: "Resisting necessary change until it breaks, chaos, sudden upheaval" },
  17: { name: "The Star", plus: "Standout talent, public visibility, inspiring aesthetics, authentic radiance", minus: "Hiding one's gifts, imposter syndrome, chasing applause over substance" },
  18: { name: "The Moon", plus: "Vivid dreams, subconscious insight, creative visualization, turning fear into art", minus: "Anxiety, foggy illusions, projecting worst-case scenarios" },
  19: { name: "The Sun", plus: "Prosperity, warm leadership, generosity, public success, joyful visibility", minus: "Overextending, burnout from shining for everyone, harsh self-critique" },
  20: { name: "Judgement", plus: "Ancestral healing, sharp intuition/clairvoyance, big-picture calling, family renewal", minus: "Repeating family scripts, harsh judgment of kin, resisting a bigger calling" },
  21: { name: "The World", plus: "Global/online scale, borderless tech reach, relocation, big-picture peace", minus: "Playing too small, fear of expanding beyond familiar borders, impatience with scale" },
  22: { name: "The Fool", plus: "Creative freedom, fearless fresh starts, lighthearted adaptability, zero-point originality", minus: "Restlessness, avoiding commitment, reckless leaps without a safety net" },
};

type Pick3D = { kind: "center" | "channel" | "gate"; id: string };

function liveTransitGatesNow(nowMs: number): Record<number, string[]> {
  const out: Record<number, string[]> = {};
  for (const w of GATE_OPENINGS_2026_2027) {
    const startedBefore = w[4] === 1;
    const endsAfter = w[5] === 1;
    const live = isWindowLive({ openCT: w[2], closeCT: w[3], rawOpen: w[2], rawClose: w[3], startedBefore, endsAfter }, nowMs);
    if (!live) continue;
    if (!out[w[1]]) out[w[1]] = [];
    if (!out[w[1]].includes(w[0])) out[w[1]].push(w[0]);
  }
  return out;
}

function gateCenterMap(): Record<number, string> {
  const m: Record<number, string> = {};
  for (const ch of CHANNELS) {
    m[ch.g1] = ch.c1;
    m[ch.g2] = ch.c2;
  }
  return m;
}

type CenterFreq = { hz: number; beat: number; wave: string; theme: string; plainWhy: string; proWhy: string; definedUse: string; openUse: string };

const CENTER_FREQ: Record<string, CenterFreq> = {
  inspiration: { hz: 963, beat: 4, wave: "Theta", theme: "stillness & pineal", plainWhy: "AuraMix's dreamy, reflective tone suits the Head's quiet wondering and the pineal.", proWhy: "963 Hz (Dreamy & reflective) matches the Head Center's inspirational pressure and the pineal gland.", definedUse: "On a Defined Head, use it to settle into your own steady stream of inspiration.", openUse: "On an Open Head, use it to let go of other people's questions and mental pressure." },
  mind: { hz: 852, beat: 10, wave: "Alpha", theme: "clarity & pituitary", plainWhy: "AuraMix's intuition tone supports the Ajna's clear thinking and the pituitary.", proWhy: "852 Hz (Intuition) supports the Ajna's conceptual clarity, the pituitary, and the neocortex.", definedUse: "On a Defined Ajna, use it to amplify your natural way of processing.", openUse: "On an Open Ajna, use it to release fixed opinions picked up from others." },
  expression: { hz: 741, beat: 10, wave: "Alpha", theme: "expression & thyroid", plainWhy: "AuraMix's expression tone fits the Throat's voice and the thyroid.", proWhy: "741 Hz (Expression & solutions) resonates with the Throat Center, thyroid, and parathyroid.", definedUse: "On a Defined Throat, use it to support your consistent voice.", openUse: "On an Open Throat, use it to relax the urge to speak just to be noticed." },
  identity: { hz: 639, beat: 7, wave: "Theta", theme: "identity, connection & liver", plainWhy: "AuraMix's connection tone fits the G Center's sense of self, direction, love, and the liver and blood.", proWhy: "639 Hz (Connection & love) aligns with the G Center's identity, direction, and love themes, and the liver and blood.", definedUse: "On a Defined G, use it to reinforce your steady inner direction.", openUse: "On an Open G, use it to come back to yourself after taking on others' direction." },
  willpower: { hz: 528, beat: 8, wave: "Alpha", plainWhy: "AuraMix's love tone supports heart coherence in the Heart/Ego center, the heart, stomach, gallbladder, and thymus.", theme: "heart coherence & will", proWhy: "528 Hz (Fan favorite • Love) supports heart coherence for the Heart/Ego Center and its heart, stomach, gallbladder, and thymus.", definedUse: "On a Defined Heart, use it to steady healthy willpower without pushing.", openUse: "On an Open Heart, use it to soften the need to prove your worth." },
  intuition: { hz: 285, beat: 6, wave: "Theta", theme: "immune ease & intuition", plainWhy: "AuraMix's gentle, soothing tone suits the Spleen's quiet instinct, the spleen, lymph, and immune system.", proWhy: "285 Hz (Gentle & soothing) suits the Spleen's survival intuition and the spleen, lymphatic system, and T-cells.", definedUse: "On a Defined Spleen, use it to trust your steady in-the-moment instinct.", openUse: "On an Open Spleen, use it to ease holding on to what isn't healthy for you." },
  emotional: { hz: 432, beat: 8, wave: "Alpha", theme: "nervous-system calm", plainWhy: "AuraMix's natural calm tone supports the Solar Plexus emotional wave, the kidneys, pancreas, nerves, and breath.", proWhy: "432 Hz (Natural tuning • Calm) supports nervous-system calm for the Solar Plexus and the kidneys, pancreas, solar plexus nerves, and lungs.", definedUse: "On a Defined Solar Plexus, use it to ride your emotional wave without rushing decisions.", openUse: "On an Open Solar Plexus, use it to settle emotions amplified from other people." },
  lifeforce: { hz: 417, beat: 6, wave: "Theta", theme: "vitality & flow", plainWhy: "AuraMix's change and transformation tone fits the Sacral's life-force flow and the reproductive and vitality system.", proWhy: "417 Hz (Change & transformation) fits the Sacral's generative, responsive life force and the reproductive and vitality system.", definedUse: "On a Defined Sacral, use it to support sustainable energy and satisfying work.", openUse: "On an Open Sacral, use it to notice when your energy is spent and rest." },
  drive: { hz: 174, beat: 3, wave: "Delta", theme: "grounding & adrenals", plainWhy: "AuraMix's deep grounding tone suits the Root's pressure and the adrenal glands.", proWhy: "174 Hz (Deep & grounding) suits the Root Center's adrenaline pulse and the adrenal glands.", definedUse: "On a Defined Root, use it to settle into your own pressure rhythm.", openUse: "On an Open Root, use it to release the rush to finish things just to be free of pressure." },
};

type AuraVoice = { hz: number; beat: number };

type AuraNow = { label: string; tones: AuraVoice[]; centers: string[]; mix: boolean; personId: string };

const auraEngine: { ctx: AudioContext | null; voices: { osc: OscillatorNode; gain: GainNode }[]; master: GainNode | null; timer: number | null } = { ctx: null, voices: [], master: null, timer: null };

function auraStopNodes(fade: number) {
  const ctx = auraEngine.ctx;
  if (!ctx) return;
  const t = ctx.currentTime;
  for (const v of auraEngine.voices) {
    try {
      v.gain.gain.cancelScheduledValues(t);
      v.gain.gain.setValueAtTime(v.gain.gain.value, t);
      v.gain.gain.linearRampToValueAtTime(0.0001, t + fade);
      v.osc.stop(t + fade + 0.05);
    } catch (e) { /* already stopped */ }
  }
  auraEngine.voices = [];
}

function auraPlay(tones: AuraVoice[], volume: number, binaural: boolean) {
  const AC: any = (window as any).AudioContext || (window as any).webkitAudioContext;
  if (!AC) return false;
  if (!auraEngine.ctx) auraEngine.ctx = new AC();
  const ctx = auraEngine.ctx!;
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  if (!auraEngine.master) {
    auraEngine.master = ctx.createGain();
    auraEngine.master.gain.value = volume;
    auraEngine.master.connect(ctx.destination);
  }
  auraEngine.master.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
  auraStopNodes(0.12);
  const t0 = ctx.currentTime + 0.14;
  const level = 0.22 / Math.max(1, Math.sqrt(tones.length));
  const addOsc = (freq: number, type: OscillatorType, amp: number, pan: number | null) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, amp), t0 + 0.9);
    osc.connect(gain);
    let tail: AudioNode = gain;
    if (pan !== null && typeof ctx.createStereoPanner === "function") {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      gain.connect(p);
      tail = p;
    }
    tail.connect(auraEngine.master!);
    osc.start(ctx.currentTime);
    auraEngine.voices.push({ osc, gain });
  };
  for (const tone of tones) {
    if (binaural && tone.beat > 0) {
      addOsc(tone.hz, "sine", level, -1);
      addOsc(tone.hz + tone.beat, "sine", level, 1);
    } else {
      addOsc(tone.hz, "sine", level, null);
    }
    // subtle warm overtone pad
    addOsc(tone.hz * 2, "sine", level * 0.12, null);
    addOsc(tone.hz / 2, "triangle", level * 0.06, null);
  }
  return true;
}

export { DM_ARCANA, C, PLAIN_TYPE, Pick3D, gateCenterMap, CHANNELS, AuraNow, auraPlay, auraEngine, CENTER_FREQ, CENTERS, PLAIN_CENTER_SHORT, liveTransitGatesNow, GATE_DICT, GATES_ENRICHED, CompareLens, GATE_OPENINGS_2026_2027, isWindowLive, windowBounds, WindowLike, PersonHD, CenterMeta, auraStopNodes, ChannelMeta, FamilyRole, PersonProfile, LineType, PlanetData, GAST_DEG, degToRad, norm180, distanceToLineMi, calcAnglesForPlace, houseFromCusps, PLANET_LIFE, INITIAL_PEOPLE, norm360, SIGN_NAMES, fmtZodiacDeg, TopAstroCommand, TopAstroState, AstroViewMode, FlowStep, BIRTH_CITY_PRESETS, createPersonFromBirthData, getHistoricalUtcOffset, helioXYZ, calcJulianDay, SystemId, DmSubTab, TabId, TopAstroAction, Selection, PEOPLE_25, ViewMode, computeCustomPersonHD, getChannelCoords, SelectionKind, REL_TIMING_2026_2027, AuraVoice, hdIdToAstroId, astroIdToHdId };
