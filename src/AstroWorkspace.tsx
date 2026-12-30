import { useGrokTheme, useState, useEffect, useMemo, useRef, useCallback, type PointerEvent, type CSSProperties, type ChangeEvent, type ReactNode } from "./grok-canvas";
import { type LineType, type PlanetData, GAST_DEG, degToRad, norm180, type PersonProfile, distanceToLineMi, calcAnglesForPlace, houseFromCusps, PLANET_LIFE, type FamilyRole, INITIAL_PEOPLE, norm360, SIGN_NAMES, fmtZodiacDeg, type TopAstroCommand, type TopAstroState, type AstroViewMode, type FlowStep, BIRTH_CITY_PRESETS, createPersonFromBirthData, getHistoricalUtcOffset } from "./core";
import { type AspectItem, computeAspectsForPlanets, SOUTH_NODE_WHEEL } from "./shared/AstronomyZoom";
import { GEO_LAND, GEO_BORDERS, GEO_STATE_LINES, loadMapGeometry } from "./mapGeometry";
import { Suspense, lazy } from "react";
import { ViewBoundary, ViewLoading } from "./ViewLoading";

type ZodiacMode = "tropical" | "vedic" | "both";

interface CityPin {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  role: "natal" | "relocation" | "power" | "paran";
  topLines: { planet: string; type: LineType; miles: number }[];
  summary: string;
}

type AstroSelection =
  | { kind: "city"; cityId: string }
  | { kind: "line"; planetId: string; lineType: LineType }
  | { kind: "planet"; planetId: string }
  | { kind: "place"; lat: number; lon: number; label: string; cityId?: string };

const PLANET_IDS = [
  "Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn",
  "Uranus", "Neptune", "Pluto", "Nodes", "Chiron", "Lilith", "Eros", "Juno",
];

const CITIES: CityPin[] = [
  {
    id: "miami",
    name: "Miami, FL",
    region: "Power City · South Florida",
    lat: 25.7617,
    lon: -80.1918,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "nyc",
    name: "New York, NY",
    region: "Power City · East Coast",
    lat: 40.7128,
    lon: -74.006,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "nola",
    name: "New Orleans, LA",
    region: "Power City · Gulf Coast",
    lat: 29.9511,
    lon: -90.0715,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "denver",
    name: "Denver, CO",
    region: "Power City · Mountain West",
    lat: 39.7392,
    lon: -104.9903,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "sf",
    name: "San Francisco, CA",
    region: "Power City · West Coast",
    lat: 37.7749,
    lon: -122.4194,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "paris",
    name: "Paris, France",
    region: "Power City · Europe",
    lat: 48.8566,
    lon: 2.3522,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "honolulu",
    name: "Honolulu, HI",
    region: "Power City · Pacific",
    lat: 21.3069,
    lon: -157.8583,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "bali",
    name: "Bali, Indonesia",
    region: "Power City · Southeast Asia",
    lat: -8.3405,
    lon: 115.092,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "charleston",
    name: "Charleston, SC",
    region: "Southeast Coast",
    lat: 32.7765,
    lon: -79.9311,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "jacksonville",
    name: "Jacksonville, FL",
    region: "Northeast Florida",
    lat: 30.3322,
    lon: -81.6557,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "charlotte",
    name: "Charlotte, NC",
    region: "Carolinas",
    lat: 35.2271,
    lon: -80.8431,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "atlanta",
    name: "Atlanta, GA",
    region: "Southeast",
    lat: 33.749,
    lon: -84.388,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "nashville",
    name: "Nashville, TN",
    region: "Tennessee",
    lat: 36.1627,
    lon: -86.7816,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "austin",
    name: "Austin, TX",
    region: "Texas",
    lat: 30.2672,
    lon: -97.7431,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "philadelphia",
    name: "Philadelphia, PA",
    region: "East Coast",
    lat: 39.9526,
    lon: -75.1652,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "dc",
    name: "Washington, DC",
    region: "East Coast",
    lat: 38.9072,
    lon: -77.0369,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "boston",
    name: "Boston, MA",
    region: "New England",
    lat: 42.3601,
    lon: -71.0589,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "chicago",
    name: "Chicago, IL",
    region: "Midwest",
    lat: 41.8781,
    lon: -87.6298,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "phoenix",
    name: "Phoenix / Sedona, AZ",
    region: "Arizona",
    lat: 33.4484,
    lon: -112.074,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "sandiego",
    name: "San Diego, CA",
    region: "Southern California",
    lat: 32.7157,
    lon: -117.1611,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "seattle",
    name: "Seattle, WA",
    region: "Pacific Northwest",
    lat: 47.6062,
    lon: -122.3321,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
  {
    id: "lisbon",
    name: "Lisbon, Portugal",
    region: "Europe",
    lat: 38.7223,
    lon: -9.1393,
    role: "power",
    topLines: [],
    summary: "Tap to explore how your planetary lines and relocated houses interact with this city.",
  },
];

const GEO_STATE_LABELS: [string, number, number][] = [["AL",32.79,-86.83],["AK",64.5,-152.69],["AZ",34.29,-111.66],["CO",39,-105.55],["FL",28.65,-82.5],["GA",32.65,-83.45],["IN",39.91,-86.28],["KS",38.48,-98.38],["ME",45.36,-69.23],["MA",42.27,-71.82],["MN",46.32,-94.31],["NJ",40.18,-74.66],["NC",35.54,-79.36],["ND",47.45,-100.47],["OK",35.58,-97.51],["PA",40.87,-77.8],["SD",44.44,-100.23],["TX",31.48,-99.35],["WY",43,-107.55],["CT",41.62,-72.73],["MO",38.37,-92.48],["WV",38.64,-80.62],["IL",40.07,-89.2],["NM",34.42,-106.11],["AR",34.9,-92.44],["CA",37.25,-119.61],["DE",38.99,-75.5],["DC",38.9,-77.02],["HI",19.6,-155.52],["IA",42.07,-93.5],["KY",37.53,-85.29],["MD",39.03,-76.77],["MI",43.48,-84.62],["MS",32.75,-89.67],["MT",47.03,-109.64],["NH",43.69,-71.58],["NY",42.94,-75.51],["OH",40.29,-82.79],["OR",43.94,-120.56],["TN",35.84,-86.34],["UT",39.32,-111.68],["VA",37.51,-78.88],["WA",47.37,-120.43],["WI",44.63,-90.01],["NE",41.53,-99.81],["SC",33.91,-80.9],["ID",44.39,-114.66],["NV",39.36,-116.66],["VT",44.07,-72.66],["LA",31.05,-91.98],["RI",41.69,-71.59]];

const MAP_CITIES: { name: string; lat: number; lon: number; rank: 1 | 2 | 3 }[] = [
  { name: "Tampa", lat: 27.9506, lon: -82.4572, rank: 2 },
  { name: "Orlando", lat: 28.5383, lon: -81.3792, rank: 2 },
  { name: "Dallas", lat: 32.7767, lon: -96.797, rank: 2 },
  { name: "Houston", lat: 29.7604, lon: -95.3698, rank: 2 },
  { name: "Los Angeles", lat: 34.0522, lon: -118.2437, rank: 1 },
  { name: "Las Vegas", lat: 36.1699, lon: -115.1398, rank: 3 },
  { name: "Salt Lake City", lat: 40.7608, lon: -111.891, rank: 3 },
  { name: "Minneapolis", lat: 44.9778, lon: -93.265, rank: 3 },
  { name: "Detroit", lat: 42.3314, lon: -83.0458, rank: 3 },
  { name: "St. Louis", lat: 38.627, lon: -90.1994, rank: 3 },
  { name: "Kansas City", lat: 39.0997, lon: -94.5786, rank: 3 },
  { name: "Memphis", lat: 35.1495, lon: -90.049, rank: 3 },
  { name: "Birmingham", lat: 33.5186, lon: -86.8104, rank: 3 },
  { name: "Savannah", lat: 32.0809, lon: -81.0912, rank: 3 },
  { name: "Tallahassee", lat: 30.4383, lon: -84.2807, rank: 3 },
  { name: "Fort Myers", lat: 26.6406, lon: -81.8723, rank: 3 },
  { name: "Raleigh", lat: 35.7796, lon: -78.6382, rank: 3 },
  { name: "Indianapolis", lat: 39.7684, lon: -86.1581, rank: 3 },
  { name: "Portland", lat: 45.5152, lon: -122.6784, rank: 3 },
  { name: "Toronto", lat: 43.6532, lon: -79.3832, rank: 1 },
  { name: "Vancouver", lat: 49.2827, lon: -123.1207, rank: 2 },
  { name: "Montreal", lat: 45.5019, lon: -73.5674, rank: 3 },
  { name: "Mexico City", lat: 19.4326, lon: -99.1332, rank: 1 },
  { name: "Havana", lat: 23.1136, lon: -82.3666, rank: 3 },
  { name: "London", lat: 51.5074, lon: -0.1278, rank: 1 },
  { name: "Madrid", lat: 40.4168, lon: -3.7038, rank: 2 },
  { name: "Rome", lat: 41.9028, lon: 12.4964, rank: 2 },
  { name: "Berlin", lat: 52.52, lon: 13.405, rank: 2 },
  { name: "Dublin", lat: 53.3498, lon: -6.2603, rank: 3 },
  { name: "Istanbul", lat: 41.0082, lon: 28.9784, rank: 2 },
  { name: "Moscow", lat: 55.7558, lon: 37.6173, rank: 2 },
  { name: "Cairo", lat: 30.0444, lon: 31.2357, rank: 2 },
  { name: "Lagos", lat: 6.5244, lon: 3.3792, rank: 2 },
  { name: "Nairobi", lat: -1.2921, lon: 36.8219, rank: 3 },
  { name: "Cape Town", lat: -33.9249, lon: 18.4241, rank: 2 },
  { name: "Dubai", lat: 25.2048, lon: 55.2708, rank: 1 },
  { name: "Mumbai", lat: 19.076, lon: 72.8777, rank: 2 },
  { name: "Delhi", lat: 28.6139, lon: 77.209, rank: 2 },
  { name: "Bangkok", lat: 13.7563, lon: 100.5018, rank: 2 },
  { name: "Singapore", lat: 1.3521, lon: 103.8198, rank: 2 },
  { name: "Hong Kong", lat: 22.3193, lon: 114.1694, rank: 2 },
  { name: "Shanghai", lat: 31.2304, lon: 121.4737, rank: 2 },
  { name: "Beijing", lat: 39.9042, lon: 116.4074, rank: 2 },
  { name: "Seoul", lat: 37.5665, lon: 126.978, rank: 2 },
  { name: "Tokyo", lat: 35.6762, lon: 139.6503, rank: 1 },
  { name: "Sydney", lat: -33.8688, lon: 151.2093, rank: 1 },
  { name: "Melbourne", lat: -37.8136, lon: 144.9631, rank: 3 },
  { name: "Auckland", lat: -36.8485, lon: 174.7633, rank: 3 },
  { name: "Rio de Janeiro", lat: -22.9068, lon: -43.1729, rank: 1 },
  { name: "São Paulo", lat: -23.5505, lon: -46.6333, rank: 2 },
  { name: "Buenos Aires", lat: -34.6037, lon: -58.3816, rank: 2 },
  { name: "Lima", lat: -12.0464, lon: -77.0428, rank: 3 },
  { name: "Bogotá", lat: 4.711, lon: -74.0721, rank: 3 },
  { name: "Santiago", lat: -33.4489, lon: -70.6693, rank: 3 },
];

type LabelBox = { x1: number; y1: number; x2: number; y2: number };

function labelHits(boxes: LabelBox[], b: LabelBox): boolean {
  for (const o of boxes) {
    if (b.x1 < o.x2 && b.x2 > o.x1 && b.y1 < o.y2 && b.y2 > o.y1) return true;
  }
  return false;
}

const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];

const LINE_TYPE_META: Record<LineType, { label: string; short: string; desc: string }> = {
  MC: {
    label: "MC · Career",
    short: "MC",
    desc: "Midheaven (culmination): public visibility, reputation, career direction, and outward impact.",
  },
  IC: {
    label: "IC · Home",
    short: "IC",
    desc: "Imum Coeli (nadir): roots, private sanctuary, emotional foundation, and inner creative life.",
  },
  ASC: {
    label: "ASC · Identity",
    short: "ASC",
    desc: "Ascendant (rising): personal aura, how you walk into a room, vitality, and first impressions.",
  },
  DSC: {
    label: "DSC · One-on-One",
    short: "DSC",
    desc: "Descendant (setting): one-on-one magnetism, clients, collaborators, and close relationships.",
  },
};

function computeAcgPolyline(planet: PlanetData, lineType: LineType, gastDeg: number = GAST_DEG): [number, number][] {
  if (lineType === "MC" || lineType === "IC") {
    const lon = lineType === "MC" ? planet.mcLon : planet.icLon;
    const pts: [number, number][] = [];
    for (let lat = -82; lat <= 82; lat += 4) {
      pts.push([lat, lon]);
    }
    return pts;
  }
  const isAsc = lineType === "ASC";
  const maxLat = Math.min(78, 90 - Math.abs(planet.dec) - 0.15);
  const tanDec = Math.tan(degToRad(planet.dec));
  const pts: [number, number][] = [];
  const steps = 76;
  for (let i = 0; i <= steps; i++) {
    const phi = -maxLat + (2 * maxLat * i) / steps;
    const v = Math.max(-1, Math.min(1, -Math.tan(degToRad(phi)) * tanDec));
    const h0 = (Math.acos(v) * 180) / Math.PI;
    const lon = norm180(isAsc ? planet.ra - h0 - gastDeg : planet.ra + h0 - gastDeg);
    pts.push([phi, lon]);
  }
  return pts;
}

function getLineInterpretation(planet: PlanetData, lineType: LineType): string {
  const angleNote = LINE_TYPE_META[lineType].desc;
  return `${planet.name} ${lineType} blends ${planet.name}'s signature (${planet.theme.toLowerCase()}) with the ${angleNote.toLowerCase()} Physical Astrocartography lines on Earth are identical in Tropical and Vedic because they come from true astronomical equatorial coordinates (RA/Dec in mundo), while the sign & house tone shifts between systems.`;
}

interface NearLine {
  planet: PlanetData;
  type: LineType;
  miles: number;
}

function nearestLinesForPerson(person: PersonProfile, lat: number, lon: number, count: number): NearLine[] {
  const rows: NearLine[] = [];
  const types: LineType[] = ["MC", "IC", "ASC", "DSC"];
  for (const p of person.planets) {
    for (const lt of types) {
      rows.push({ planet: p, type: lt, miles: distanceToLineMi(p, lt, lat, lon, person.gastDeg) });
    }
  }
  rows.sort((a, b) => a.miles - b.miles);
  return rows.slice(0, count);
}

interface ParanHit {
  label: string;
  lat: number;
  lon: number;
  offset: number;
}

function paransNearLatitudeForPerson(person: PersonProfile, lat: number, band: number): ParanHit[] {
  return person.parans.filter((p) => Math.abs(p[4] - lat) <= band)
    .map((p) => ({
      label: `${p[0] === "Nodes" ? "North Node" : p[0] === "Lilith" ? "True Lilith" : p[0]} ${p[1]} with ${p[2] === "Nodes" ? "North Node" : p[2] === "Lilith" ? "True Lilith" : p[2]} ${p[3]}`,
      lat: p[4],
      lon: p[5],
      offset: p[4] - lat,
    }))
    .sort((a, b) => Math.abs(a.offset) - Math.abs(b.offset));
}

const ANGLE_LIFE: Record<LineType, { career: string; home: string; love: string }> = {
  MC: { career: "on the career and public-reputation angle", home: "felt mostly through your public role", love: "tied to status and shared goals" },
  IC: { career: "working from your roots and private base", home: "on the home, roots, and inner-life angle", love: "centered on home and family life" },
  ASC: { career: "through how you present yourself", home: "on the identity and personal-presence angle", love: "shaped by how you show up" },
  DSC: { career: "through clients, customers, and one-on-one partners", home: "shaped by the people closest to you", love: "on the partnership angle" },
};

const DISADVANTAGE_PLANET_NOTE: Record<string, string> = {
  Saturn: "slower traction, heavier day-to-day duty, or strict pacing that rewards patience over shortcuts",
  Pluto: "high-stakes intensity, power dynamics, or all-or-nothing pressure in career or personal life",
  Mars: "fast-paced friction, burnout risk, or restless tension if boundaries are stretched",
  Chiron: "tender emotional triggers or old vulnerability surfacing where conscious healing is needed",
  Uranus: "unpredictable shifts, restlessness, or sudden changes of plan",
  Neptune: "foggy expectations, boundary blur, or draining energy without clear structure",
  Lilith: "polarized reactions or feeling pushed to assert raw authenticity",
};

const HARD_PLANET_IDS = new Set(["Mars", "Saturn", "Pluto", "Chiron"]);

function countHardRelocatedHouses(person: PersonProfile, lat: number, lon: number): { count: number; names: string[] } {
  const relAngles = calcAnglesForPlace(person.gastDeg, 23.4393, person.ayanamsaDeg, lat, lon);
  const keyIds = new Set(["Sun", "Moon", "Mercury", "Venus", "Mars", "Saturn", "Pluto"]);
  const names: string[] = [];
  for (const p of person.planets) {
    if (!keyIds.has(p.id)) continue;
    const h = houseFromCusps(p.tropLon, relAngles.tropCusps);
    if (h === 6 || h === 8 || h === 12) {
      names.push(`${p.name} (${h}th)`);
    }
  }
  return { count: names.length, names };
}

function buildDisadvantageSummary(
  person: PersonProfile,
  near: NearLine[],
  lat: number,
  lon: number,
  partner?: PersonProfile | null,
  partnerNear?: NearLine[]
): { score: number; shortNote: string; fullNote: string } {
  const hardClose = near.filter((n) => HARD_PLANET_IDS.has(n.planet.id) && n.miles <= 300);
  const softIntense = near.filter((n) => (n.planet.id === "Uranus" || n.planet.id === "Neptune" || n.planet.id === "Lilith") && n.miles <= 180);
  const relHard = countHardRelocatedHouses(person, lat, lon);

  let score = 0;
  for (const n of hardClose) {
    score += closeness(n.miles, 300) * (n.miles <= 120 ? 1.15 : 0.85);
  }
  for (const n of softIntense) {
    score += closeness(n.miles, 180) * 0.45;
  }
  if (relHard.count >= 4) score += 0.42;
  else if (relHard.count === 3) score += 0.24;

  let partnerFriction = "";
  if (partner && partnerNear) {
    const pHard = partnerNear.filter((n) => HARD_PLANET_IDS.has(n.planet.id) && n.miles <= 240);
    const aSupport = near.filter((n) => SUPPORT_PLANETS.has(n.planet.id) && n.miles <= 240);
    const pSupport = partnerNear.filter((n) => SUPPORT_PLANETS.has(n.planet.id) && n.miles <= 240);
    if (pHard.length > 0) {
      score += closeness(pHard[0].miles, 240) * 0.65;
    }
    if ((hardClose.length > 0 && pHard.length === 0 && pSupport.length > 0) || (pHard.length > 0 && hardClose.length === 0 && aSupport.length > 0)) {
      score += 0.3;
      const heavyName = hardClose.length > 0 ? person.name : partner.name;
      const heavyLine = hardClose.length > 0 ? lineName(hardClose[0]) : lineName(pHard[0]);
      const easyName = hardClose.length > 0 ? partner.name : person.name;
      partnerFriction = `Two-person asymmetry: ${heavyName} carries heavier ${heavyLine} friction while ${easyName} feels lighter pacing—worth communicating expectations.`;
    } else if (hardClose.length > 0 && pHard.length > 0) {
      score += 0.35;
      partnerFriction = `Shared friction zone: both ${person.name} (${lineName(hardClose[0])}) and ${partner.name} (${lineName(pHard[0])}) hit intense angular lines here, which can amplify stress or power struggles.`;
    }
  }

  const parts: string[] = [];
  const shortParts: string[] = [];
  if (hardClose.length > 0) {
    const top = hardClose.slice(0, 2);
    for (const n of top) {
      parts.push(`${lineName(n)} (${fmtMi(n.miles)}) can bring ${DISADVANTAGE_PLANET_NOTE[n.planet.id] ?? "higher day-to-day pressure"}`);
    }
    shortParts.push(`${top.map((n) => `${lineName(n)} (${Math.round(n.miles)} mi)`).join(" + ")}: ${DISADVANTAGE_PLANET_NOTE[top[0].planet.id] ?? "higher friction"}`);
  } else if (softIntense.length > 0) {
    const n = softIntense[0];
    parts.push(`${lineName(n)} (${fmtMi(n.miles)}) can bring ${DISADVANTAGE_PLANET_NOTE[n.planet.id] ?? "restless energy"}`);
    shortParts.push(`${lineName(n)} (${Math.round(n.miles)} mi): ${DISADVANTAGE_PLANET_NOTE[n.planet.id] ?? "restless energy"}`);
  }

  if (relHard.count >= 3) {
    parts.push(`Relocated chart clusters ${relHard.count} key planets in 6th/8th/12th houses (${relHard.names.slice(0, 3).join(", ")}), which can feel more work-heavy, private, or emotionally demanding`);
    shortParts.push(`${relHard.count} key planets in relocated 6th/8th/12th houses`);
  }

  if (partnerFriction) {
    parts.push(partnerFriction);
    shortParts.push(partnerFriction);
  }

  const fullNote =
    parts.length > 0
      ? `${parts.join(". ")}. Treat these as practical tradeoffs to pace around rather than a strict "do not go" rule.`
      : "No tight Mars, Saturn, Pluto, or Chiron angular lines within 300 mi, and relocated 6th/8th/12th house pressure stays moderate. Main tradeoff here is quieter momentum rather than heavy friction.";

  const shortNote = shortParts.length > 0 ? shortParts.slice(0, 2).join(" · ") : "";
  return { score, shortNote, fullNote };
}

interface PlacementReading {
  snapshot: string;
  career: string;
  home: string;
  love: string;
  partnership?: string;
  disadvantage: string;
  systems: string;
}

function fmtMi(m: number): string {
  return `${m.toFixed(1)} mi`;
}

function lineName(n: NearLine): string {
  return `${n.planet.name} ${n.type}`;
}

function buildPlacementReading(
  lat: number,
  lon: number,
  cityId: string | undefined,
  person: PersonProfile,
  near: NearLine[],
  parans: ParanHit[],
  partner?: PersonProfile | null,
  partnerNear?: NearLine[]
): PlacementReading {
  const close = near.filter((n) => n.miles <= 300);
  const dominant = close.length > 0 ? close : near.slice(0, 2);
  const top = dominant.slice(0, 3);
  const paranText =
    parans.length > 0
      ? ` Parans within ±1° of this latitude: ${parans
          .slice(0, 4)
          .map((p) => `${p.label} (${p.lat.toFixed(2)}°${p.lat >= 0 ? "N" : "S"}, ${p.offset >= 0 ? "+" : ""}${p.offset.toFixed(2)}°)`)
          .join("; ")}.`
      : " No paran from the mapped bodies falls within ±1° of this latitude.";
  const snapshot =
    (close.length > 0
      ? `Within 300 mi: ${close.map((n) => `${lineName(n)} ${fmtMi(n.miles)}`).join(" · ")}.`
      : `No mapped line is within 300 mi. Nearest: ${near
          .slice(0, 2)
          .map((n) => `${lineName(n)} ${fmtMi(n.miles)}`)
          .join(" · ")}.`) + paranText;

  const careerLines = dominant.filter((n) => n.type === "MC" || n.type === "DSC");
  const homeLines = dominant.filter((n) => n.type === "IC" || n.type === "ASC");
  const loveLines = dominant.filter((n) => n.type === "DSC" || n.type === "ASC" || n.planet.id === "Venus" || n.planet.id === "Eros");
  const describe = (list: NearLine[], key: "career" | "home" | "love"): string =>
    list
      .slice(0, 3)
      .map((n) => `${lineName(n)} (${fmtMi(n.miles)}) brings ${PLANET_LIFE[n.planet.id]?.[key] ?? n.planet.theme.toLowerCase()}, ${ANGLE_LIFE[n.type][key]}`)
      .join(". ") + ".";

  let career =
    careerLines.length > 0
      ? describe(careerLines, "career")
      : `No MC or DSC line is within 300 mi, so career themes here lean on the nearest lines: ${describe(dominant.slice(0, 2), "career")}`;
  let home =
    homeLines.length > 0
      ? describe(homeLines, "home")
      : `No IC or ASC line is within 300 mi. Nearest influence: ${describe(dominant.slice(0, 2), "home")}`;
  let love =
    loveLines.length > 0
      ? describe(loveLines, "love")
      : `Connection themes here are quieter; nearest lines: ${describe(dominant.slice(0, 2), "love")}`;
  let systems =
    "The lines on the map are the same in Tropical and Vedic (Lahiri), because they come from each body's position in the sky, not the zodiac starting point. The two systems can differ in the sign, nakshatra, and house lord of the relocated angles.";

  let partnership: string | undefined;
  if (partner && partnerNear && partnerNear.length > 0) {
    const pClose = partnerNear.filter((n) => n.miles <= 300);
    const pList = (pClose.length > 0 ? pClose : partnerNear.slice(0, 2))
      .slice(0, 3)
      .map((n) => `${lineName(n)} (${fmtMi(n.miles)})`)
      .join(" · ");
    const aList = top.slice(0, 2).map((n) => `${lineName(n)} (${fmtMi(n.miles)})`).join(" · ");
    partnership = `Combined lines here: ${person.name} (${aList}) paired with ${partner.name} (${pList}).`;
  }
  const disadv = buildDisadvantageSummary(person, near, lat, lon, partner, partnerNear);
  return { snapshot, career, home, love, partnership, disadvantage: disadv.fullNote, systems };
}

const FAMILY_ROLES: FamilyRole[] = ["Mother", "Father", "Child", "Sibling", "Grandparent", "Partner", "Friend", "Self", "Other"];

type RelLens = "general" | "family" | "friend" | "romantic" | "work";

const REL_LENSES: [RelLens, string][] = [
  ["general", "General"],
  ["family", "Family"],
  ["friend", "Friend"],
  ["romantic", "Romantic"],
  ["work", "Work"],
];

function lensSharedCopy(lens: RelLens, aName: string, bName: string, base: string): string {
  const pair = `${aName} + ${bName}`;
  if (lens === "family") {
    return `Family lens for ${pair}: read this spot through household rhythm, generational dynamics, and mutual support—who steadies the home, who carries extra responsibility, and where care flows easily. ${base}`;
  }
  if (lens === "friend") {
    return `Friend lens for ${pair}: read this spot through camaraderie, energy flow, and communication—whether the place makes it easy to stay in touch, share plans, and feel like a team. ${base}`;
  }
  if (lens === "work") {
    return `Work lens for ${pair}: read this spot through collaboration and execution—shared workload, decision-making, and whether the place supports getting things done together. ${base}`;
  }
  if (lens === "romantic") {
    return `Romantic lens for ${pair}: read this spot through closeness, attraction, and partnership themes. ${base}`;
  }
  return `General lens for ${pair}: a neutral two-person read of how this place lands for each of you and where your lines overlap. ${base}`;
}

const PEOPLE_STORAGE_KEY = "nocturne_charts_astro_v1";

function isFamilyRole(value: unknown): value is FamilyRole {
  return typeof value === "string" && (FAMILY_ROLES as string[]).includes(value);
}

interface SavedPeopleState {
  roles: Record<string, FamilyRole>;
  custom: PersonProfile[];
  activePersonId?: string;
  partnerPersonId?: string;
  personMode?: "single" | "partnership";
}

function readSavedPeople(): SavedPeopleState | null {
  try {
    const raw = window.localStorage.getItem(PEOPLE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedPeopleState>;
    const roles: Record<string, FamilyRole> = {};
    if (parsed.roles && typeof parsed.roles === "object") {
      for (const [id, role] of Object.entries(parsed.roles)) {
        if (isFamilyRole(role)) roles[id] = role;
      }
    }
    const custom = Array.isArray(parsed.custom)
      ? parsed.custom.filter((p): p is PersonProfile => Boolean(p && typeof p.id === "string" && typeof p.name === "string" && Array.isArray(p.planets) && p.planets.length > 0))
      : [];
    return {
      roles,
      custom,
      activePersonId: typeof parsed.activePersonId === "string" ? parsed.activePersonId : undefined,
      partnerPersonId: typeof parsed.partnerPersonId === "string" ? parsed.partnerPersonId : undefined,
      personMode: parsed.personMode === "partnership" || parsed.personMode === "single" ? parsed.personMode : undefined,
    };
  } catch {
    return null;
  }
}

function writeSavedPeople(people: PersonProfile[], activePersonId: string, partnerPersonId: string, personMode: "single" | "partnership"): void {
  try {
    const preloaded = new Set(INITIAL_PEOPLE.map((p) => p.id));
    const roles: Record<string, FamilyRole> = {};
    for (const p of people) roles[p.id] = p.role;
    const custom = people.filter((p) => !preloaded.has(p.id));
    const payload: SavedPeopleState = { roles, custom, activePersonId, partnerPersonId, personMode };
    window.localStorage.setItem(PEOPLE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Storage can be unavailable in private or embedded views; the session still works.
  }
}

function mergeSavedPeople(saved: SavedPeopleState | null): PersonProfile[] {
  const base = INITIAL_PEOPLE.map((p) => {
    const role = saved?.roles[p.id];
    return role ? { ...p, role } : p;
  });
  if (!saved) return base;
  const seen = new Set(base.map((p) => p.id));
  const extras: PersonProfile[] = [];
  for (const p of saved.custom) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    const role = saved.roles[p.id];
    extras.push(role ? { ...p, role } : { ...p, role: isFamilyRole(p.role) ? p.role : "Other" });
  }
  return [...base, ...extras];
}

const STARS: { x: number; y: number; r: number; a: number; phase: number }[] = [];

for (let i = 0; i < 130; i++) {
  const s1 = Math.sin(i * 12.9898) * 43758.5453;
  const s2 = Math.sin(i * 78.233 + 1.7) * 29431.1234;
  const s3 = Math.sin(i * 39.425 + 4.1) * 15731.743;
  STARS.push({
    x: s1 - Math.floor(s1),
    y: s2 - Math.floor(s2),
    r: 0.5 + (s3 - Math.floor(s3)) * 1.4,
    a: 0.25 + ((i * 17) % 10) * 0.06,
    phase: i * 0.7,
  });
}

type AlertKind = "high" | "career" | "love" | "home" | "watch" | "disadvantage" | "quiet";

type PlacesFilter = "all" | "best" | "career" | "partnership" | "watch" | "disadvantage";

interface CityAlert {
  city: CityPin;
  kind: AlertKind;
  badge: string;
  color: string;
  score: number;
  why: string;
  partnershipMatch: boolean;
  careerScore: number;
  loveScore: number;
  disadvantageScore: number;
  disadvantageNote: string;
}

const ALERT_META: Record<AlertKind, { badge: string; color: string }> = {
  high: { badge: "High Potential", color: "#34D399" },
  career: { badge: "Career Spotlight", color: "#F5B73B" },
  love: { badge: "Connection Spotlight", color: "#F472B6" },
  home: { badge: "Home & Peace", color: "#5CE1E6" },
  watch: { badge: "Intensity Alert", color: "#FB923C" },
  disadvantage: { badge: "Disadvantage / Friction", color: "#FB7185" },
  quiet: { badge: "Quiet Zone", color: "#94A3B8" },
};

const SUPPORT_PLANETS = new Set(["Sun", "Venus", "Jupiter", "Moon", "Nodes"]);

const CAREER_MC = new Set(["Sun", "Jupiter", "Venus", "Pluto", "Saturn", "Mercury"]);

const LOVE_DSC = new Set(["Sun", "Venus", "Juno", "Moon", "Eros"]);

const HOME_IC = new Set(["Moon", "Venus", "Jupiter", "Sun"]);

const INTENSE_PLANETS = new Set(["Mars", "Saturn", "Pluto", "Chiron", "Uranus", "Neptune"]);

function closeness(miles: number, orb: number): number {
  if (miles >= orb) return 0;
  return 1 - miles / orb;
}

function scorePersonAt(person: PersonProfile, lat: number, lon: number): {
  near: NearLine[];
  support: number;
  career: number;
  love: number;
  home: number;
  intense: number;
} {
  const near = nearestLinesForPerson(person, lat, lon, 8);
  let support = 0;
  let career = 0;
  let love = 0;
  let home = 0;
  let intense = 0;
  for (const n of near) {
    const c300 = closeness(n.miles, 300);
    const c200 = closeness(n.miles, 220);
    if (SUPPORT_PLANETS.has(n.planet.id)) support += c300 * (n.miles < 150 ? 1.25 : 1);
    if (n.type === "MC" && CAREER_MC.has(n.planet.id)) career += c300 * (n.planet.id === "Pluto" ? 0.85 : 1.15);
    if (n.type === "DSC" && LOVE_DSC.has(n.planet.id)) love += c300 * 1.15;
    if (n.type === "IC" && HOME_IC.has(n.planet.id)) home += c300 * 1.15;
    if (INTENSE_PLANETS.has(n.planet.id)) intense += c200 * (n.miles < 120 ? 1.2 : 1);
  }
  return { near, support, career, love, home, intense };
}

function describeNear(personName: string | null, near: NearLine[], limit: number): string {
  const close = near.filter((n) => n.miles <= 300).slice(0, limit);
  const list = (close.length > 0 ? close : near.slice(0, Math.min(2, limit)))
    .map((n) => `${n.planet.name} ${n.type} ${n.miles.toFixed(0)} mi`)
    .join(", ");
  return personName ? `${personName}: ${list}` : list;
}

function classifyCity(
  city: CityPin,
  person: PersonProfile,
  partner: PersonProfile | null
): CityAlert {
  const a = scorePersonAt(person, city.lat, city.lon);
  const b = partner ? scorePersonAt(partner, city.lat, city.lon) : null;
  const support = b ? (a.support + b.support) / 2 + Math.min(a.support, b.support) * 0.6 : a.support;
  const career = b ? Math.max(a.career, b.career) : a.career;
  const love = b ? Math.max(a.love, b.love) + Math.min(a.love, b.love) * 0.5 : a.love;
  const home = b ? Math.max(a.home, b.home) : a.home;
  const intense = b ? Math.max(a.intense, b.intense) : a.intense;
  const partnershipMatch =
    !!b &&
    ((a.support >= 0.35 && b.support >= 0.35) ||
      (a.support >= 0.5 && (b.career >= 0.45 || b.love >= 0.4)) ||
      (b.support >= 0.5 && (a.career >= 0.45 || a.love >= 0.4)));

  const disadv = buildDisadvantageSummary(person, a.near, city.lat, city.lon, partner, b?.near);

  let kind: AlertKind = "quiet";
  if (partnershipMatch && disadv.score < 1.15) kind = "high";
  else if (disadv.score >= 0.85 && disadv.score > support + 0.25 && disadv.score >= career && disadv.score >= love) kind = "disadvantage";
  else if (intense >= 0.7 && intense > support + 0.15 && intense >= career && intense >= love && intense >= home) kind = "watch";
  else if (support >= 0.55 && support >= career && support >= love) kind = "high";
  else if (career >= 0.45 && career >= love && career >= home) kind = "career";
  else if (love >= 0.4 && love >= home) kind = "love";
  else if (home >= 0.4) kind = "home";
  else if (support >= 0.35) kind = "high";
  else if (disadv.score >= 0.65) kind = "disadvantage";
  else if (intense >= 0.55) kind = "watch";

  const meta = ALERT_META[kind];
  const badge = partnershipMatch && kind !== "watch" && kind !== "disadvantage" ? "Shared Match" : meta.badge;
  const color = partnershipMatch && kind !== "watch" && kind !== "disadvantage" ? "#F472B6" : meta.color;

  let why = describeNear(b ? person.name : null, a.near, b ? 2 : 3);
  if (b && partner) why += ` · ${describeNear(partner.name, b.near, 2)}`;
  const parans = paransNearLatitudeForPerson(person, city.lat, 1);
  if (parans.length > 0) {
    why += ` · paran band: ${parans
      .slice(0, 2)
      .map((p) => p.label)
      .join("; ")}`;
  }
  if (kind === "disadvantage") why += ". Higher-friction placement—expect extra pacing, stress, or tradeoffs here.";
  if (kind === "watch") why += ". Strong and growth-oriented, but can feel heavier day to day.";
  if (kind === "quiet") why += ". Nothing close enough here to rank as a standout alert.";
  if (partnershipMatch) why += ". Complementary overlap between both charts.";

  const score =
    kind === "disadvantage"
      ? disadv.score
      : kind === "watch"
        ? intense
        : Math.max(support, career * 0.95, love * 0.95, home * 0.9) + (partnershipMatch ? 0.4 : 0);

  return {
    city,
    kind,
    badge,
    color,
    score,
    why,
    partnershipMatch,
    careerScore: career,
    loveScore: love,
    disadvantageScore: disadv.score,
    disadvantageNote: disadv.shortNote,
  };
}

const SIGN_ELEMENTS: ("Fire" | "Earth" | "Air" | "Water")[] = [
  "Fire", "Earth", "Air", "Water",
  "Fire", "Earth", "Air", "Water",
  "Fire", "Earth", "Air", "Water",
];

const ELEMENT_COLORS: Record<"Fire" | "Earth" | "Air" | "Water", string> = {
  Fire: "#FB923C",
  Earth: "#34D399",
  Air: "#5CE1E6",
  Water: "#A78BFA",
};

interface GenBody {
  id: string;
  name: string;
  glyph: string;
  color: string;
  tropLon: number;
  sidLon: number;
}

interface RepeatedSignItem {
  signIndex: number;
  signName: string;
  signGlyph: string;
  element: "Fire" | "Earth" | "Air" | "Water";
  memberCount: number;
  entries: { personName: string; role: FamilyRole; bodyName: string; glyph: string; degStr: string }[];
}

interface DegreeEchoItem {
  id: string;
  personA: string;
  roleA: FamilyRole;
  bodyA: GenBody;
  personB: string;
  roleB: FamilyRole;
  bodyB: GenBody;
  aspectType: "conj" | "opp" | "sq" | "trine";
  aspectLabel: string;
  aspectGlyph: string;
  aspectColor: string;
  orb: number;
  tropStrA: string;
  tropStrB: string;
  sidStrA: string;
  sidStrB: string;
  note: string;
}

interface KarmicHitItem {
  category: "nodes" | "saturn" | "pluto" | "chironMoon";
  personA: string;
  roleA: FamilyRole;
  bodyA: string;
  personB: string;
  roleB: FamilyRole;
  bodyB: string;
  aspectLabel: string;
  orb: number;
  degA: string;
  degB: string;
  meaning: string;
}

interface GenerationalReport {
  tropRepeatedSigns: RepeatedSignItem[];
  sidRepeatedSigns: RepeatedSignItem[];
  tropElements: Record<"Fire" | "Earth" | "Air" | "Water", number>;
  sidElements: Record<"Fire" | "Earth" | "Air" | "Water", number>;
  echoes: DegreeEchoItem[];
  karmic: {
    nodes: KarmicHitItem[];
    saturn: KarmicHitItem[];
    pluto: KarmicHitItem[];
    chironMoon: KarmicHitItem[];
  };
  takeaways: { title: string; body: string; tone: string }[];
}

function getGenBodiesForPerson(person: PersonProfile): GenBody[] {
  const list: GenBody[] = person.planets.map((p) => ({
    id: p.id,
    name: p.id === "Nodes" ? "North Node (Rahu)" : p.name,
    glyph: p.glyph,
    color: p.color,
    tropLon: p.tropLon,
    sidLon: p.sidLon,
  }));
  const nn = person.planets.find((p) => p.id === "Nodes");
  if (nn) {
    list.push({
      id: "SouthNode",
      name: "South Node (Ketu)",
      glyph: "☋",
      color: "#F59E0B",
      tropLon: norm360(nn.tropLon + 180),
      sidLon: norm360(nn.sidLon + 180),
    });
  }
  list.push({
    id: "ASC",
    name: "Ascendant",
    glyph: "AC",
    color: "#FFE4A3",
    tropLon: person.natalAngles.tropAsc,
    sidLon: person.natalAngles.sidAsc,
  });
  list.push({
    id: "MC",
    name: "Midheaven",
    glyph: "MC",
    color: "#F5B73B",
    tropLon: person.natalAngles.tropMc,
    sidLon: person.natalAngles.sidMc,
  });
  return list;
}

function angularSepDeg(a: number, b: number): number {
  const d = Math.abs(norm360(a) - norm360(b));
  return d > 180 ? 360 - d : d;
}

function fmtShortDeg(lon: number): string {
  const n = norm360(lon);
  const s = Math.floor(n / 30);
  const deg = Math.floor(n % 30);
  return `${SIGN_GLYPHS[s]} ${SIGN_NAMES[s]} ${deg}°`;
}

function computeRepeatedForSystem(
  members: PersonProfile[],
  bodiesByMember: Map<string, GenBody[]>,
  useSidereal: boolean
): { repeated: RepeatedSignItem[]; elements: Record<"Fire" | "Earth" | "Air" | "Water", number> } {
  const elements: Record<"Fire" | "Earth" | "Air" | "Water", number> = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
  const buckets = Array.from({ length: 12 }, (_, idx) => ({
    signIndex: idx,
    signName: SIGN_NAMES[idx],
    signGlyph: SIGN_GLYPHS[idx],
    element: SIGN_ELEMENTS[idx],
    memberIds: new Set<string>(),
    entries: [] as { personName: string; role: FamilyRole; bodyName: string; glyph: string; degStr: string }[],
  }));

  for (const m of members) {
    const bodies = bodiesByMember.get(m.id) ?? [];
    for (const b of bodies) {
      if (b.id === "Eros" || b.id === "Juno") continue;
      const lon = useSidereal ? b.sidLon : b.tropLon;
      const sIdx = Math.floor(norm360(lon) / 30);
      elements[SIGN_ELEMENTS[sIdx]] += 1;
      buckets[sIdx].memberIds.add(m.id);
      buckets[sIdx].entries.push({
        personName: m.name,
        role: m.role,
        bodyName: b.name,
        glyph: b.glyph,
        degStr: fmtZodiacDeg(lon),
      });
    }
  }

  const repeated: RepeatedSignItem[] = buckets
    .filter((b) => b.memberIds.size >= 2)
    .map((b) => ({
      signIndex: b.signIndex,
      signName: b.signName,
      signGlyph: b.signGlyph,
      element: b.element,
      memberCount: b.memberIds.size,
      entries: b.entries,
    }))
    .sort((a, b) => b.memberCount - a.memberCount || b.entries.length - a.entries.length);

  return { repeated, elements };
}

function buildEchoNote(bodyA: GenBody, bodyB: GenBody, aspectType: "conj" | "opp" | "sq" | "trine"): string {
  const pair = new Set([bodyA.id, bodyB.id]);
  if (pair.has("SouthNode")) {
    return "Past-life / ancestral familiarity echo—instinctive comfort patterns carried between these two charts.";
  }
  if (pair.has("Nodes")) {
    return "Shared evolutionary pull—these charts nudge each other toward a forward-looking family lesson.";
  }
  if (pair.has("Saturn")) {
    return "Inherited duty, discipline, or generational structure—showing where responsibility and stability get passed down.";
  }
  if (pair.has("Pluto")) {
    return "Deep lineage transformation—intense emotional resilience, power lessons, and generational renewal.";
  }
  if (pair.has("Chiron")) {
    return "Tender family healing point—highlights where old sensitivity becomes conscious cycle-breaking.";
  }
  if (pair.has("Moon")) {
    return "Emotional resonance across the family line—instinctive habits, home atmosphere, and nurturing styles.";
  }
  if (aspectType === "conj") return "Exact same-degree fusion—both people carry this zodiacal point at almost the exact same degree.";
  if (aspectType === "opp") return "Mirror-axis tension—each chart reflects the opposite polarity of the same family theme.";
  if (aspectType === "sq") return "Dynamic friction point—creates growth edges where one generation pushes past an older habit.";
  return "Natural harmonic flow—talents and instincts that pass smoothly between these charts.";
}

function analyzeGenerationalPatterns(members: PersonProfile[], zodiac: ZodiacMode): GenerationalReport {
  const bodiesByMember = new Map<string, GenBody[]>();
  for (const m of members) {
    bodiesByMember.set(m.id, getGenBodiesForPerson(m));
  }

  const trop = computeRepeatedForSystem(members, bodiesByMember, false);
  const sid = computeRepeatedForSystem(members, bodiesByMember, true);

  const echoes: DegreeEchoItem[] = [];
  const karmic = {
    nodes: [] as KarmicHitItem[],
    saturn: [] as KarmicHitItem[],
    pluto: [] as KarmicHitItem[],
    chironMoon: [] as KarmicHitItem[],
  };

  const aspectSpecs: { type: "conj" | "opp" | "sq" | "trine"; target: number; label: string; glyph: string; color: string }[] = [
    { type: "conj", target: 0, label: "Same Degree", glyph: "☌", color: "#F5B73B" },
    { type: "opp", target: 180, label: "Opposition", glyph: "☍", color: "#FB7185" },
    { type: "sq", target: 90, label: "Square", glyph: "□", color: "#FB923C" },
    { type: "trine", target: 120, label: "Trine", glyph: "△", color: "#34D399" },
  ];

  const useSidForDeg = zodiac === "vedic";

  for (let i = 0; i < members.length; i++) {
    for (let j = i + 1; j < members.length; j++) {
      const mA = members[i];
      const mB = members[j];
      const bA = bodiesByMember.get(mA.id) ?? [];
      const bB = bodiesByMember.get(mB.id) ?? [];

      for (const pA of bA) {
        for (const pB of bB) {
          // Skip redundant North/South Node opposite self-pairs if same node axis
          const lonA = useSidForDeg ? pA.sidLon : pA.tropLon;
          const lonB = useSidForDeg ? pB.sidLon : pB.tropLon;
          const sep = angularSepDeg(lonA, lonB);

          for (const asp of aspectSpecs) {
            const orb = Math.abs(sep - asp.target);
            if (orb <= 3.0) {
              echoes.push({
                id: `${mA.id}-${pA.id}-${mB.id}-${pB.id}-${asp.type}`,
                personA: mA.name,
                roleA: mA.role,
                bodyA: pA,
                personB: mB.name,
                roleB: mB.role,
                bodyB: pB,
                aspectType: asp.type,
                aspectLabel: asp.label,
                aspectGlyph: asp.glyph,
                aspectColor: asp.color,
                orb: Math.round(orb * 10) / 10,
                tropStrA: fmtShortDeg(pA.tropLon),
                tropStrB: fmtShortDeg(pB.tropLon),
                sidStrA: fmtShortDeg(pA.sidLon),
                sidStrB: fmtShortDeg(pB.sidLon),
                note: buildEchoNote(pA, pB, asp.type),
              });
            }

            if (orb <= 4.5) {
              const degA = useSidForDeg ? fmtShortDeg(pA.sidLon) : fmtShortDeg(pA.tropLon);
              const degB = useSidForDeg ? fmtShortDeg(pB.sidLon) : fmtShortDeg(pB.tropLon);
              const pairIds = new Set([pA.id, pB.id]);

              if (pairIds.has("Nodes") || pairIds.has("SouthNode")) {
                if (!((pA.id === "Nodes" && pB.id === "SouthNode") || (pA.id === "SouthNode" && pB.id === "Nodes"))) {
                  const isSouth = pairIds.has("SouthNode");
                  karmic.nodes.push({
                    category: "nodes",
                    personA: mA.name,
                    roleA: mA.role,
                    bodyA: `${pA.glyph} ${pA.name}`,
                    personB: mB.name,
                    roleB: mB.role,
                    bodyB: `${pB.glyph} ${pB.name}`,
                    aspectLabel: `${asp.glyph} ${asp.label}`,
                    orb: Math.round(orb * 10) / 10,
                    degA,
                    degB,
                    meaning: isSouth
                      ? "South Node (Ketu) link: familiar past-life or ancestral fallback pattern—easy to default to, and rewarding to outgrow consciously."
                      : "North Node (Rahu) link: shared evolutionary direction—pulls both people toward new territory rather than repeating old defaults.",
                  });
                }
              }
              if (pairIds.has("Saturn")) {
                karmic.saturn.push({
                  category: "saturn",
                  personA: mA.name,
                  roleA: mA.role,
                  bodyA: `${pA.glyph} ${pA.name}`,
                  personB: mB.name,
                  roleB: mB.role,
                  bodyB: `${pB.glyph} ${pB.name}`,
                  aspectLabel: `${asp.glyph} ${asp.label}`,
                  orb: Math.round(orb * 10) / 10,
                  degA,
                  degB,
                  meaning:
                    asp.type === "trine"
                      ? "Supportive Saturn structure: steady wisdom, practical resilience, and reliable foundations passed across charts."
                      : "Saturn lineage lesson: highlights inherited duty, self-reliance, or scarcity/control patterns ready to be modernized with healthier boundaries.",
                });
              }
              if (pairIds.has("Pluto")) {
                karmic.pluto.push({
                  category: "pluto",
                  personA: mA.name,
                  roleA: mA.role,
                  bodyA: `${pA.glyph} ${pA.name}`,
                  personB: mB.name,
                  roleB: mB.role,
                  bodyB: `${pB.glyph} ${pB.name}`,
                  aspectLabel: `${asp.glyph} ${asp.label}`,
                  orb: Math.round(orb * 10) / 10,
                  degA,
                  degB,
                  meaning:
                    asp.type === "trine"
                      ? "Deep regenerative strength: shared grit, intuition, and ability to rebuild after major life shifts."
                      : "Pluto transformation echo: intense power, survival, or unspoken family themes inviting honesty and deep personal empowerment.",
                });
              }
              if (pairIds.has("Chiron") || pairIds.has("Moon")) {
                karmic.chironMoon.push({
                  category: "chironMoon",
                  personA: mA.name,
                  roleA: mA.role,
                  bodyA: `${pA.glyph} ${pA.name}`,
                  personB: mB.name,
                  roleB: mB.role,
                  bodyB: `${pB.glyph} ${pB.name}`,
                  aspectLabel: `${asp.glyph} ${asp.label}`,
                  orb: Math.round(orb * 10) / 10,
                  degA,
                  degB,
                  meaning: pairIds.has("Chiron")
                    ? "Chiron healing link: touches a carried emotional wound or sensitivity—awareness turns this into one of the strongest cycle-breaking gifts."
                    : "Lunar emotional thread: shared home instincts, emotional memory, and how safety and care are felt across the family.",
                });
              }
            }
          }
        }
      }
    }
  }

  echoes.sort((a, b) => a.orb - b.orb);
  if (echoes.length > 80) echoes.length = 80;
  karmic.nodes.sort((a, b) => a.orb - b.orb);
  karmic.saturn.sort((a, b) => a.orb - b.orb);
  karmic.pluto.sort((a, b) => a.orb - b.orb);
  karmic.chironMoon.sort((a, b) => a.orb - b.orb);

  // Synthesize plain-English "Carried Patterns & Cycle-Breakers" takeaways
  const takeaways: { title: string; body: string; tone: string }[] = [];
  const activeRepeated = zodiac === "vedic" ? sid.repeated : trop.repeated;
  const activeElements = zodiac === "vedic" ? sid.elements : trop.elements;
  const topEl = (Object.entries(activeElements) as ["Fire" | "Earth" | "Air" | "Water", number][]).sort((a, b) => b[1] - a[1]);

  if (activeRepeated.length > 0) {
    const topSign = activeRepeated[0];
    takeaways.push({
      title: `Recurring Family Thread: ${topSign.signGlyph} ${topSign.signName} (${topSign.element})`,
      body: `${topSign.memberCount} of ${members.length} selected charts carry placements in ${topSign.signName} (${topSign.entries.length} total placements), and ${topEl[0][0]} is the strongest overall element (${topEl[0][1]} placements). That points to a shared instinct and temperament echoed across this group.`,
      tone: ELEMENT_COLORS[topSign.element],
    });
  }

  if (echoes.length > 0) {
    const e = echoes[0];
    takeaways.push({
      title: `Tightest Degree Echo: ${e.personA}'s ${e.bodyA.name} ${e.aspectGlyph} ${e.personB}'s ${e.bodyB.name} (${e.orb}° orb)`,
      body: `${e.note} Because the orb is just ${e.orb}°, this link stays tight in both Tropical and Vedic (Lahiri) charts.`,
      tone: e.aspectColor,
    });
  }

  const cycleBreakerHits = [
    ...karmic.chironMoon.slice(0, 1),
    ...karmic.nodes.slice(0, 1),
    ...karmic.saturn.slice(0, 1),
    ...karmic.pluto.slice(0, 1),
  ].sort((a, b) => a.orb - b.orb);

  if (cycleBreakerHits.length > 0) {
    const topK = cycleBreakerHits[0];
    takeaways.push({
      title: "Cycle-Breaker Opportunity",
      body: `Your clearest lineage-growth signature is ${topK.personA}'s ${topK.bodyA} ${topK.aspectLabel} ${topK.personB}'s ${topK.bodyB} (${topK.orb}° orb). Notice where old family habits run on autopilot—naming them out loud lets you keep the resilience while choosing a calmer, more intentional version.`,
      tone: "#34D399",
    });
  }

  takeaways.push({
    title: "Tropical vs. Vedic Cross-Check (~60% Confidence Where Both Agree)",
    body: "Cross-chart degree echoes and aspects (conjunctions, squares, oppositions, trines) stay nearly identical in both Tropical and Vedic (Lahiri) because both charts shift by ~23.6°–24.2°. Sign names and element balances shift between systems—compare both above to see which themes hold steady across both lenses.",
    tone: "#5CE1E6",
  });

  return {
    tropRepeatedSigns: trop.repeated,
    sidRepeatedSigns: sid.repeated,
    tropElements: trop.elements,
    sidElements: sid.elements,
    echoes,
    karmic,
    takeaways,
  };
}

type LangMode = "plain" | "pro";

const ASTRO_MODE_KEY = "nocturne_charts_astro_mode_v1";

const PLAIN_LINE: Record<LineType, string> = {
  MC: "Career & Spotlight Line",
  IC: "Home & Roots Line",
  ASC: "Identity & Fresh Start Line",
  DSC: "Love & Partnerships Line",
};

const PLAIN_LINE_SHORT: Record<LineType, string> = {
  MC: "Career & Spotlight",
  IC: "Home & Roots",
  ASC: "Identity & Fresh Start",
  DSC: "Love & Partnerships",
};

const PLAIN_ASPECT: Record<AspectItem["type"], string> = {
  Conjunction: "Power Blend",
  Trine: "Easy Flow",
  Sextile: "Helpful Boost",
  Square: "Push to Grow",
  Opposition: "Tug-of-War",
};

const ASPECT_GLYPH: Record<AspectItem["type"], string> = {
  Conjunction: "☌",
  Trine: "△",
  Sextile: "⚹",
  Square: "□",
  Opposition: "☍",
};

const PLAIN_PLANET: Record<string, string> = {
  Sun: "core self & confidence",
  Moon: "feelings & comfort",
  Mercury: "thinking & communication",
  Venus: "love, beauty & values",
  Mars: "drive & courage",
  Jupiter: "growth & luck",
  Saturn: "discipline & life lessons",
  Uranus: "freedom & sudden change",
  Neptune: "dreams & imagination",
  Pluto: "deep transformation",
  Nodes: "life direction",
  Chiron: "healing old wounds",
  Lilith: "wild, untamed independence",
  Eros: "desire & passion",
  Juno: "commitment & loyalty",
};

const SIGN_PLAIN: Record<string, string> = {
  Aries: "bold & pioneering",
  Taurus: "steady & comfort-loving",
  Gemini: "curious & talkative",
  Cancer: "caring & protective",
  Leo: "warm & expressive",
  Virgo: "practical & detail-minded",
  Libra: "harmonizing & fair",
  Scorpio: "intense & deep",
  Sagittarius: "adventurous & truth-seeking",
  Capricorn: "ambitious & disciplined",
  Aquarius: "independent & original",
  Pisces: "dreamy & compassionate",
};

const HOUSE_PLAIN: Record<number, string> = {
  1: "self & first impressions",
  2: "money & self-worth",
  3: "communication & siblings",
  4: "home & roots",
  5: "creativity, romance & fun",
  6: "work, routines & health",
  7: "partnerships",
  8: "shared resources & deep change",
  9: "travel, beliefs & higher learning",
  10: "career & public reputation",
  11: "friends, networks & hopes",
  12: "rest, spirituality & the unseen",
};

function signOfLon(lon: number): string {
  return SIGN_NAMES[Math.floor(norm360(lon) / 30)];
}

function plainAspectLabel(t: AspectItem["type"], plain: boolean): string {
  return plain ? PLAIN_ASPECT[t] + " (" + t + ")" : t;
}

const DOMICILE: Record<string, string[]> = {
  Sun: ["Leo"], Moon: ["Cancer"], Mercury: ["Gemini", "Virgo"], Venus: ["Taurus", "Libra"],
  Mars: ["Aries", "Scorpio"], Jupiter: ["Sagittarius", "Pisces"], Saturn: ["Capricorn", "Aquarius"],
};

const DETRIMENT: Record<string, string[]> = {
  Sun: ["Aquarius"], Moon: ["Capricorn"], Mercury: ["Sagittarius", "Pisces"], Venus: ["Scorpio", "Aries"],
  Mars: ["Libra", "Taurus"], Jupiter: ["Gemini", "Virgo"], Saturn: ["Cancer", "Leo"],
};

const EXALT: Record<string, string> = { Sun: "Aries", Moon: "Taurus", Mercury: "Virgo", Venus: "Pisces", Mars: "Capricorn", Jupiter: "Cancer", Saturn: "Libra" };

const FALL: Record<string, string> = { Sun: "Libra", Moon: "Scorpio", Mercury: "Pisces", Venus: "Virgo", Mars: "Cancer", Jupiter: "Capricorn", Saturn: "Aries" };

function dignityOf(planetId: string, sign: string): "Domicile" | "Exalted" | "Detriment" | "Fall" | null {
  if (DOMICILE[planetId]?.includes(sign)) return "Domicile";
  if (EXALT[planetId] === sign) return "Exalted";
  if (DETRIMENT[planetId]?.includes(sign)) return "Detriment";
  if (FALL[planetId] === sign) return "Fall";
  return null;
}

interface GrowthEdge {
  key: string;
  title: string;
  plainTitle: string;
  detail: string;
  guidance: string;
  system: "Tropical" | "Vedic" | "Both";
}

function buildGrowthEdges(person: PersonProfile, aspects: AspectItem[]): GrowthEdge[] {
  const out: GrowthEdge[] = [];
  const byId = new Map(person.planets.map((p) => [p.id, p]));
  for (const p of person.planets) {
    const tSign = signOfLon(p.tropLon);
    const sSign = signOfLon(p.sidLon);
    const td = dignityOf(p.id, tSign);
    const sd = dignityOf(p.id, sSign);
    const tHard = td === "Detriment" || td === "Fall";
    const sHard = sd === "Detriment" || sd === "Fall";
    if (tHard || sHard) {
      const sys: GrowthEdge["system"] = tHard && sHard ? "Both" : tHard ? "Tropical" : "Vedic";
      const label = tHard && sHard && td === sd ? td : tHard ? td + " (Tropical)" : sd + " (Vedic)";
      out.push({
        key: "dig-" + p.id,
        title: p.name + " in " + (tHard ? tSign : sSign) + " · " + label,
        plainTitle: p.name + " is in a growth-edge sign (" + (tHard ? tSign : sSign) + ")",
        detail:
          "Tropical: " + p.tropStr + (td ? " · " + td : "") + " · Vedic (Lahiri): " + p.sidStr + (sd ? " · " + sd : "") +
          ". " + p.name + " themes: " + p.theme,
        guidance:
          "Treat this as a skill you build, not a flaw. " + p.name + " energy (" + (PLAIN_PLANET[p.id] ?? p.theme) +
          ") grows strongest here through patience, practice, and choosing it on purpose.",
        system: sys,
      });
    }
    const hardHouses = [6, 8, 12];
    const tH = hardHouses.includes(p.tropHouse);
    const sH = hardHouses.includes(p.sidHouse);
    if ((tH || sH) && p.id !== "Nodes") {
      out.push({
        key: "house-" + p.id,
        title: p.name + " in House " + (tH ? p.tropHouse : p.sidHouse) + " (Tropical H" + p.tropHouse + " · Vedic H" + p.sidHouse + ")",
        plainTitle: p.name + " sits in a deeper, behind-the-scenes life area (House " + (tH ? p.tropHouse : p.sidHouse) + ")",
        detail:
          "Houses 6, 8 and 12 are the traditional challenging houses: daily work & health (6), shared resources & transformation (8), and rest, retreat & the unseen (12). " +
          p.name + " themes: " + p.theme,
        guidance: "Give this area steady routines and honest reflection; it often becomes a quiet source of strength over time.",
        system: tH && sH ? "Both" : tH ? "Tropical" : "Vedic",
      });
    }
    if (p.retro && p.id !== "Nodes") {
      out.push({
        key: "retro-" + p.id,
        title: p.name + " Retrograde (℞)",
        plainTitle: p.name + " moves inward (Retrograde ℞)",
        detail: p.name + " was retrograde at birth, so its themes (" + p.theme + ") tend to be processed internally before they show outwardly.",
        guidance: "Revisit, review, and trust your own timing instead of comparing your pace to others.",
        system: "Both",
      });
    }
  }
  for (const a of aspects) {
    if (a.type !== "Square" && a.type !== "Opposition") continue;
    const pa = byId.get(a.a);
    const pb = byId.get(a.b);
    out.push({
      key: "asp-" + a.a + "-" + a.b + "-" + a.type,
      title: a.a + " " + ASPECT_GLYPH[a.type] + " " + a.b + " · " + a.type + " · orb " + a.orb.toFixed(2) + "°",
      plainTitle: (pa?.name ?? a.a) + " and " + (pb?.name ?? a.b) + ": " + PLAIN_ASPECT[a.type] + " (" + a.type + ")",
      detail:
        (pa?.name ?? a.a) + " (" + (PLAIN_PLANET[a.a] ?? "") + ") and " + (pb?.name ?? a.b) + " (" + (PLAIN_PLANET[a.b] ?? "") + ") form a " +
        a.type.toLowerCase() + " within " + a.orb.toFixed(2) + "°.",
      guidance:
        a.type === "Square"
          ? "Friction here is fuel: name the tension, then turn it into action one small step at a time."
          : "Balance both sides instead of picking one; the growth is in holding both.",
      system: "Tropical",
    });
  }
  return out;
}

interface SynastryHit {
  a: PlanetData;
  b: PlanetData;
  type: AspectItem["type"];
  orb: number;
}

function synastryBodiesFor(p: PersonProfile): PlanetData[] {
  const bodies: PlanetData[] = [...p.planets];
  const nn = p.planets.find((x) => x.id === "Nodes");
  if (nn && !bodies.some((x) => x.id === "SouthNode")) {
    const sTrop = norm360(nn.tropLon + 180);
    const sSid = norm360(nn.sidLon + 180);
    bodies.push({
      ...nn,
      id: "SouthNode",
      name: "South Node",
      glyph: "☋",
      tropLon: Math.round(sTrop * 10000) / 10000,
      tropStr: fmtZodiacDeg(sTrop),
      tropHouse: ((nn.tropHouse + 5) % 12) + 1,
      tropHouseReloc: ((nn.tropHouseReloc + 5) % 12) + 1,
      sidLon: Math.round(sSid * 10000) / 10000,
      sidStr: fmtZodiacDeg(sSid),
      sidHouse: ((nn.sidHouse + 5) % 12) + 1,
      sidHouseReloc: ((nn.sidHouseReloc + 5) % 12) + 1,
      theme: "Past patterns, innate comfort zone, and release.",
    });
  }
  const makeAngleBody = (id: string, name: string, glyph: string, tropLon: number, sidLon: number, house: number): PlanetData => ({
    id,
    name,
    glyph,
    color: "#F5B942",
    tropLon: Math.round(tropLon * 10000) / 10000,
    tropStr: fmtZodiacDeg(tropLon),
    tropHouse: house,
    tropHouseReloc: house,
    sidLon: Math.round(sidLon * 10000) / 10000,
    sidStr: fmtZodiacDeg(sidLon),
    sidHouse: house,
    sidHouseReloc: house,
    retro: false,
    ra: 0,
    dec: 0,
    mcLon: 0,
    icLon: 0,
    relocMi: { MC: 0, IC: 0, ASC: 0, DSC: 0 },
    natalCityMi: { MC: 0, IC: 0, ASC: 0, DSC: 0 },
    theme: id === "ASC" ? "Identity, presence, and first impression." : "Calling, visibility, and public path.",
    tropMeaning: `Tropical ${fmtZodiacDeg(tropLon)}`,
    vedicMeaning: `Vedic (Lahiri) ${fmtZodiacDeg(sidLon)}`,
  });
  if (p.natalAngles) {
    bodies.push(makeAngleBody("ASC", "Ascendant", "AC", p.natalAngles.tropAsc, p.natalAngles.sidAsc, 1));
    bodies.push(makeAngleBody("MC", "Midheaven", "MC", p.natalAngles.tropMc, p.natalAngles.sidMc, 10));
  }
  return bodies;
}

function computeSynastry(a: PersonProfile, b: PersonProfile, system: "tropical" | "vedic"): SynastryHit[] {
  const defs: [AspectItem["type"], number, number][] = [
    ["Conjunction", 0, 7],
    ["Sextile", 60, 5],
    ["Square", 90, 6],
    ["Trine", 120, 6],
    ["Opposition", 180, 7],
  ];
  const out: SynastryHit[] = [];
  const pa = synastryBodiesFor(a);
  const pb = synastryBodiesFor(b);
  for (const x of pa) {
    for (const y of pb) {
      const lx = system === "vedic" ? x.sidLon : x.tropLon;
      const ly = system === "vedic" ? y.sidLon : y.tropLon;
      let d = Math.abs(lx - ly) % 360;
      if (d > 180) d = 360 - d;
      for (const [type, deg, orb] of defs) {
        const diff = Math.abs(d - deg);
        if (diff <= orb) out.push({ a: x, b: y, type, orb: Math.round(diff * 100) / 100 });
      }
    }
  }
  return out.sort((m, n) => m.orb - n.orb);
}

interface PlanetArchetype {
  plain: string; // everyday role
  pro: string; // astrological significations
  gives: string; // what this planet brings to a contact
  needs: string; // what it wants from a contact
  best: string;
  watch: string;
}

const ARCHETYPE: Record<string, PlanetArchetype> = {
  Sun: { plain: "core self and confidence", pro: "vitality, identity, and the will", gives: "warmth, recognition, and a clear sense of purpose", needs: "to feel seen and appreciated", best: "Celebrate each other's wins out loud.", watch: "Competing for the spotlight instead of sharing it." },
  Moon: { plain: "feelings and comfort", pro: "emotions, instincts, habits, and the need for safety", gives: "emotional attunement, care, and a sense of home", needs: "to feel safe and emotionally understood", best: "Check in about feelings before fixing anything.", watch: "Moods steering the conversation without being named." },
  Mercury: { plain: "thinking and communication", pro: "the mind, speech, learning, and exchange of ideas", gives: "curiosity, conversation, and quick understanding", needs: "to be heard and to talk things through", best: "Talk it out early, and put plans in writing.", watch: "Talking past each other or overthinking small things." },
  Venus: { plain: "love, beauty, and values", pro: "affection, attraction, pleasure, money, and values", gives: "affection, sweetness, and an eye for beauty", needs: "harmony, affection, and shared enjoyment", best: "Make time for beauty, kindness, and small pleasures together.", watch: "Keeping the peace by avoiding honest differences." },
  Mars: { plain: "drive and courage", pro: "energy, desire, assertion, and conflict", gives: "motivation, courage, and momentum", needs: "room to act and a challenge worth taking on", best: "Channel the energy into a shared project or goal.", watch: "Irritation turning into arguments or power struggles." },
  Jupiter: { plain: "growth and luck", pro: "expansion, faith, generosity, and opportunity", gives: "optimism, encouragement, and bigger horizons", needs: "freedom to grow and a sense of meaning", best: "Dream bigger together and say yes to learning.", watch: "Overpromising or skipping the practical details." },
  Saturn: { plain: "discipline and life lessons", pro: "structure, responsibility, limits, time, and mastery", gives: "stability, commitment, and staying power", needs: "reliability, respect, and clear expectations", best: "Build steady routines and keep promises.", watch: "Feeling judged, restricted, or carrying all the weight." },
  Uranus: { plain: "freedom and sudden change", pro: "independence, innovation, disruption, and awakening", gives: "excitement, originality, and a spark of freedom", needs: "space, novelty, and the freedom to be different", best: "Welcome new ideas and give each other breathing room.", watch: "Sudden distance, restlessness, or unpredictability." },
  Neptune: { plain: "dreams and imagination", pro: "imagination, spirituality, compassion, and illusion", gives: "inspiration, compassion, and a dreamy closeness", needs: "gentleness, imagination, and spiritual connection", best: "Create, imagine, or reflect together, and keep facts clear.", watch: "Idealizing, confusion, or unspoken expectations." },
  Pluto: { plain: "deep transformation", pro: "power, intensity, depth, endings, and regeneration", gives: "intensity, honesty, and the push to transform", needs: "depth, trust, and emotional truth", best: "Be honest about what really matters and let go of control.", watch: "Control struggles, jealousy, or holding on too tightly." },
  Nodes: { plain: "life direction", pro: "the lunar nodes, karmic direction, and growth path", gives: "a sense of shared direction and meaning", needs: "to grow toward a shared purpose", best: "Notice where this connection nudges growth.", watch: "Slipping back into old, comfortable patterns." },
  Chiron: { plain: "healing old wounds", pro: "the core wound and its healing gift", gives: "compassion and the chance to heal", needs: "gentleness around tender spots", best: "Be gentle and name old hurts kindly.", watch: "Touching a sore spot without realizing it." },
};

function archetypeOf(id: string): PlanetArchetype {
  return ARCHETYPE[id] ?? { plain: id, pro: id, gives: id + " themes", needs: "understanding", best: "Stay curious about each other.", watch: "Assuming instead of asking." };
}

const PAIR_THEME: Record<string, { plain: string; pro: string }> = {
  "Pluto|Sun": { plain: "one person's core confidence meets the other's deep, transformative intensity — powerful, magnetic, and sometimes a test of who holds influence", pro: "Solar identity meets Plutonian power: intensity, fascination, and struggles or breakthroughs around control and empowerment" },
  "Mercury|Moon": { plain: "feelings get put into words — one person's emotions and the other's way of thinking and talking connect easily", pro: "Lunar feeling meets Mercurial thought: emotional communication, talking through moods, and mental attunement" },
  "Moon|Uranus": { plain: "emotional comfort meets the need for freedom and surprise — exciting, but feelings can change quickly", pro: "Moon–Uranus contact: emotional stimulation, sudden mood shifts, and a need for independence within closeness" },
  "Jupiter|Mars": { plain: "drive meets big-picture optimism — together there's energy to go after big goals", pro: "Mars–Jupiter contact: confident action, enthusiasm, enterprise, and a taste for adventure or risk" },
  "Sun|Venus": { plain: "warmth meets affection — one person's confidence and the other's love and appreciation light each other up", pro: "Sun–Venus contact: affection, admiration, harmony, and shared pleasure" },
  "Moon|Moon": { plain: "two emotional worlds side by side — how each person feels, rests, and seeks comfort", pro: "Moon–Moon contact: emotional compatibility, shared habits, and instinctive responses" },
  "Neptune|Sun": { plain: "confidence meets imagination — inspiring and romantic, with a risk of seeing each other through a dream", pro: "Sun–Neptune contact: inspiration, idealization, compassion, and possible glamour or confusion" },
  "Mars|Saturn": { plain: "drive meets discipline — steady progress when paced well, frustration when one pushes and the other brakes", pro: "Mars–Saturn contact: controlled energy, endurance, and tension between impulse and restraint" },
  "Mercury|Saturn": { plain: "thinking meets structure — practical, serious conversations that build solid plans", pro: "Mercury–Saturn contact: careful thinking, realism, planning, and sometimes self-doubt or criticism" },
  "Jupiter|Mercury": { plain: "ideas meet growth — big, optimistic conversations and shared learning", pro: "Mercury–Jupiter contact: broad thinking, teaching, publishing, and optimistic dialogue" },
  "Moon|Sun": { plain: "one person's core self meets the other's feelings — a classic bond of recognition and emotional fit", pro: "Sun–Moon contact: a classic synastry bond of identity and emotional needs fitting together" },
  "Sun|Sun": { plain: "two core selves side by side — how each person's confidence and purpose line up", pro: "Sun–Sun contact: compatibility of identity, vitality, and life purpose" },
  "Mars|Venus": { plain: "affection meets desire — attraction, chemistry, and the spark of pursuit", pro: "Venus–Mars contact: romantic and sexual attraction, chemistry, and creative spark" },
  "Saturn|Sun": { plain: "confidence meets responsibility — steadying and committed, but can feel heavy or critical", pro: "Sun–Saturn contact: commitment, duty, and lessons around authority and self-worth" },
  "Moon|Venus": { plain: "feelings meet affection — tenderness, comfort, and caring for each other", pro: "Moon–Venus contact: tenderness, emotional warmth, and shared comfort" },
  "Moon|Saturn": { plain: "feelings meet responsibility — loyal and protective, but emotions can feel held back", pro: "Moon–Saturn contact: emotional duty, loyalty, and possible reserve or heaviness" },
  "Moon|Pluto": { plain: "feelings meet deep intensity — profound emotional bonds that can transform both people", pro: "Moon–Pluto contact: deep emotional intensity, vulnerability, and transformative bonds" },
  "Moon|Neptune": { plain: "feelings meet dreams — intuitive, compassionate, and deeply sensitive", pro: "Moon–Neptune contact: empathy, psychic sensitivity, and emotional idealization" },
  "Mars|Mars": { plain: "two drives side by side — how each person's energy, anger, and ambition interact", pro: "Mars–Mars contact: compatibility of drive, tempo, and conflict style" },
  "Venus|Venus": { plain: "two ways of loving side by side — shared taste, affection, and values", pro: "Venus–Venus contact: shared values, taste, and ways of showing affection" },
  "Mercury|Mercury": { plain: "two minds side by side — how each person thinks, talks, and learns", pro: "Mercury–Mercury contact: mental rapport and communication style" },
  "Saturn|Saturn": { plain: "two senses of responsibility side by side — shared lessons, duties, and long-term goals", pro: "Saturn–Saturn contact: shared generational lessons, duties, and structures" },
  "Mars|Pluto": { plain: "drive meets deep power — intense motivation and strong will on both sides", pro: "Mars–Pluto contact: powerful drive, intensity, and struggles over control" },
  "Saturn|Venus": { plain: "affection meets commitment — loyal, lasting bonds built over time", pro: "Venus–Saturn contact: loyalty, commitment, and lessons in love and self-worth" },
  "Pluto|Venus": { plain: "affection meets intensity — magnetic attraction and deep transformation through love", pro: "Venus–Pluto contact: magnetic attraction, deep bonding, and power dynamics in love" },
  "Neptune|Venus": { plain: "affection meets dreams — romantic, artistic, and tender, with a risk of idealizing", pro: "Venus–Neptune contact: romantic idealism, artistic inspiration, and compassion" },
  "Uranus|Venus": { plain: "affection meets freedom — exciting, unconventional attraction that needs space", pro: "Venus–Uranus contact: exciting attraction, novelty, and a need for freedom" },
  "Jupiter|Sun": { plain: "confidence meets growth — encouragement, generosity, and shared optimism", pro: "Sun–Jupiter contact: encouragement, generosity, good fortune, and shared faith" },
  "Jupiter|Moon": { plain: "feelings meet growth — emotional generosity, comfort, and good humor", pro: "Moon–Jupiter contact: emotional generosity, optimism, and nurturing support" },
  "Jupiter|Venus": { plain: "affection meets growth — warmth, generosity, and enjoyment together", pro: "Venus–Jupiter contact: generosity, affection, pleasure, and social ease" },
  "Jupiter|Saturn": { plain: "growth meets discipline — balancing big plans with realistic steps", pro: "Jupiter–Saturn contact: balancing expansion and restraint, vision and structure" },
  "Sun|Uranus": { plain: "confidence meets freedom — stimulating and original, sometimes unpredictable", pro: "Sun–Uranus contact: stimulation, individuality, and sudden change" },
  "Pluto|Saturn": { plain: "discipline meets deep power — serious, enduring, and able to rebuild from the ground up", pro: "Saturn–Pluto contact: endurance, power structures, and deep restructuring" },
  "Neptune|Saturn": { plain: "discipline meets dreams — giving structure to ideals, or feeling dreams get limited", pro: "Saturn–Neptune contact: grounding ideals, or disillusionment and doubt" },
  "Saturn|Uranus": { plain: "stability meets change — tension between keeping things steady and breaking new ground", pro: "Saturn–Uranus contact: tension between tradition and innovation" },
  "Neptune|Pluto": { plain: "dreams meet deep transformation — subtle, spiritual, and generational in tone", pro: "Neptune–Pluto contact: subtle spiritual or generational undercurrents" },
  "Neptune|Uranus": { plain: "imagination meets freedom — visionary ideas and sudden inspiration", pro: "Uranus–Neptune contact: visionary insight and generational idealism" },
  "Pluto|Uranus": { plain: "freedom meets deep transformation — powerful change and breaking old patterns", pro: "Uranus–Pluto contact: revolutionary change and breaking entrenched patterns" },
  "Mars|Mercury": { plain: "thinking meets drive — quick, sharp conversations and decisive action", pro: "Mercury–Mars contact: sharp debate, quick decisions, and mental energy" },
  "Mercury|Venus": { plain: "thinking meets affection — pleasant, charming conversation and shared taste", pro: "Mercury–Venus contact: pleasant conversation, diplomacy, and aesthetic ideas" },
  "Mercury|Uranus": { plain: "thinking meets freedom — original ideas and sudden insights", pro: "Mercury–Uranus contact: originality, insight, and unconventional thinking" },
  "Mercury|Neptune": { plain: "thinking meets imagination — creative, intuitive communication that needs clarity", pro: "Mercury–Neptune contact: imagination, intuition, and possible vagueness" },
  "Mercury|Pluto": { plain: "thinking meets depth — probing conversations that get to the truth", pro: "Mercury–Pluto contact: penetrating thought, investigation, and persuasive speech" },
  "Mars|Sun": { plain: "confidence meets drive — energizing and motivating, sometimes competitive", pro: "Sun–Mars contact: energy, motivation, and competition or assertion" },
  "Mars|Moon": { plain: "feelings meet drive — passionate and protective, sometimes reactive", pro: "Moon–Mars contact: emotional passion, protectiveness, and reactivity" },
  "Mars|Neptune": { plain: "drive meets dreams — inspired action, or energy that drifts without a clear goal", pro: "Mars–Neptune contact: inspired action, idealism, and diffuse energy" },
  "Mars|Uranus": { plain: "drive meets freedom — bold, fast, and sometimes impulsive", pro: "Mars–Uranus contact: boldness, speed, and impulsive action" },
  "Jupiter|Pluto": { plain: "growth meets deep power — ambition and the drive to transform on a big scale", pro: "Jupiter–Pluto contact: ambition, influence, and large-scale transformation" },
  "Jupiter|Neptune": { plain: "growth meets dreams — faith, imagination, and shared ideals", pro: "Jupiter–Neptune contact: faith, imagination, and idealism" },
  "Jupiter|Uranus": { plain: "growth meets freedom — exciting opportunities and fresh perspectives", pro: "Jupiter–Uranus contact: opportunity, innovation, and sudden openings" },
  "Neptune|Neptune": { plain: "two imaginations side by side — shared dreams, ideals, and sensitivities", pro: "Neptune–Neptune contact: shared generational ideals and imagination" },
  "Pluto|Pluto": { plain: "two depths side by side — shared intensity and transformative experiences", pro: "Pluto–Pluto contact: shared generational intensity and transformation" },
  "Uranus|Uranus": { plain: "two freedoms side by side — shared originality and appetite for change", pro: "Uranus–Uranus contact: shared generational change and independence" },
  "Mercury|Moon|x": { plain: "", pro: "" },
};

function pairTheme(aId: string, bId: string): { plain: string; pro: string } {
  const key = [aId, bId].sort().join("|");
  const hit = PAIR_THEME[key];
  if (hit && hit.plain) return hit;
  const a = archetypeOf(aId);
  const b = archetypeOf(bId);
  if (aId === bId) {
    return {
      plain: "two expressions of " + a.plain + " side by side — how each person's " + a.plain + " lines up",
      pro: aId + "–" + bId + " contact: how each chart's " + a.pro + " align",
    };
  }
  return {
    plain: a.plain + " meets " + b.plain + " — one side brings " + a.gives + ", the other brings " + b.gives,
    pro: aId + "–" + bId + " contact links " + a.pro + " with " + b.pro,
  };
}

const ASPECT_DYNAMIC: Record<AspectItem["type"], { plain: string; pro: string; best: string; watch: string }> = {
  Conjunction: {
    plain: "These two blend into one strong current: the themes fuse and amplify each other, for better or worse depending on the planets.",
    pro: "Conjunction (0°): the two planets fuse and amplify one another; the most concentrated contact.",
    best: "Use the combined intensity on purpose, toward something you both care about.",
    watch: "The blend can get so strong that it's hard to tell whose need is whose.",
  },
  Trine: {
    plain: "This flows easily: the two themes support each other naturally, so it can feel effortless — and easy to take for granted.",
    pro: "Trine (120°): harmonious flow between the planets; natural talent and ease.",
    best: "Lean on this when things get hard; it's a natural strength between you.",
    watch: "Because it feels easy, it can go unnoticed or unused.",
  },
  Sextile: {
    plain: "This is a helpful boost: the two themes cooperate when you actively use them, like an open door you choose to walk through.",
    pro: "Sextile (60°): cooperative, opportunity-based contact that rewards conscious effort.",
    best: "Take small, active steps to use it — it grows when you engage it.",
    watch: "It won't activate by itself; it needs a little initiative.",
  },
  Square: {
    plain: "This is a push to grow: the two themes rub against each other, creating friction that motivates change and builds strength.",
    pro: "Square (90°): dynamic tension and friction that drives action and growth.",
    best: "Name the friction, then turn it into action or a shared challenge.",
    watch: "Reacting instead of responding can turn friction into repeated conflict.",
  },
  Opposition: {
    plain: "This is a tug-of-war: the two themes sit across from each other, and the growth is in balancing both sides instead of picking one.",
    pro: "Opposition (180°): polarity and awareness through the other; balance is the task.",
    best: "See the other person's side as a complement, and take turns leading.",
    watch: "Seeing it as 'me vs. you' instead of two halves of one whole.",
  },
};

function orbStrength(orb: number): { label: string; plain: string; color: string } {
  if (orb < 0.5) return { label: "Ultra-Exact · Core Signature", plain: "Ultra-exact — a core signature between you", color: "#F5B73B" };
  if (orb <= 1.5) return { label: "Very Strong", plain: "Very strong", color: "#FBBF24" };
  if (orb <= 3.0) return { label: "Clearly Felt", plain: "Clearly felt", color: "#5CE1E6" };
  return { label: "Supporting Theme", plain: "Supporting theme", color: "#9AAAD4" };
}

function lensLine(lens: RelLens, aName: string, aId: string, bName: string, bId: string, type: AspectItem["type"], plain: boolean): string {
  const a = archetypeOf(aId);
  const b = archetypeOf(bId);
  const hard = type === "Square" || type === "Opposition";
  const tone = hard ? "the friction" : "the ease";
  if (lens === "romantic") {
    return plain
      ? "As partners, " + aName + "'s " + a.plain + " and " + bName + "'s " + b.plain + " shape closeness and attraction, and " + tone + " shows up in how you comfort, desire, and reassure each other."
      : "Romantic lens: " + aName + "'s " + aId + " and " + bName + "'s " + bId + " color intimacy, attraction, and emotional reassurance; " + tone + " is felt in closeness.";
  }
  if (lens === "family") {
    return plain
      ? "In family life, " + aName + "'s " + a.plain + " and " + bName + "'s " + b.plain + " show up in home routines and care, and " + tone + " appears in who steadies the household."
      : "Family lens: " + aName + "'s " + aId + " and " + bName + "'s " + bId + " play out through household rhythm, care, and inherited patterns.";
  }
  if (lens === "friend") {
    return plain
      ? "As friends, " + aName + "'s " + a.plain + " and " + bName + "'s " + b.plain + " shape how you hang out, talk, and support each other, with " + tone + " showing in shared plans."
      : "Friend lens: " + aName + "'s " + aId + " and " + bName + "'s " + bId + " influence camaraderie, shared interests, and mutual support.";
  }
  if (lens === "work") {
    return plain
      ? "At work, " + aName + "'s " + a.plain + " and " + bName + "'s " + b.plain + " affect how you split tasks and make decisions, and " + tone + " shows in getting things done together."
      : "Work lens: " + aName + "'s " + aId + " and " + bName + "'s " + bId + " affect collaboration, decision-making, and execution.";
  }
  return plain
    ? "In general, " + aName + "'s " + a.plain + " and " + bName + "'s " + b.plain + " color how you two respond to each other, and " + tone + " shows up whenever those themes meet."
    : "General lens: " + aName + "'s " + aId + " and " + bName + "'s " + bId + " describe a neutral two-chart contact; " + tone + " appears when those significations interact.";
}

const LENS_NAME: Record<RelLens, string> = { general: "General", romantic: "Romantic / Partner", family: "Family", friend: "Friend", work: "Work" };

type GlobePt = { x: number; y: number; z: number };

function clipRingToGlobe(pts: GlobePt[], cx: number, cy: number, radius: number): { x: number; y: number }[] {
  const n = pts.length;
  if (n < 3) return [];
  const out: { x: number; y: number; z: number; limb: boolean }[] = [];
  let anyFront = false;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const aIn = a.z >= 0;
    const bIn = b.z >= 0;
    if (aIn) {
      out.push({ x: a.x, y: a.y, z: a.z, limb: false });
      anyFront = true;
    }
    if (aIn !== bIn) {
      const t = a.z / (a.z - b.z);
      let ix = a.x + (b.x - a.x) * t;
      let iy = a.y + (b.y - a.y) * t;
      const dx = ix - cx;
      const dy = iy - cy;
      const d = Math.hypot(dx, dy) || 1;
      ix = cx + (dx / d) * radius;
      iy = cy + (dy / d) * radius;
      out.push({ x: ix, y: iy, z: 0, limb: !aIn }); // limb=true marks an entry point (back -> front)
    }
  }
  if (!anyFront || out.length < 3) return [];
  // Walk, and when a segment ends on the limb and the next point is an entry, follow the limb arc.
  const res: { x: number; y: number }[] = [];
  const m = out.length;
  for (let i = 0; i < m; i++) {
    const p = out[i];
    res.push({ x: p.x, y: p.y });
    const q = out[(i + 1) % m];
    const pOnLimb = Math.abs(p.z) < 1e-9 && !p.limb;
    if (pOnLimb && q.limb) {
      const a1 = Math.atan2(p.y - cy, p.x - cx);
      const a2 = Math.atan2(q.y - cy, q.x - cx);
      // choose arc direction by polygon orientation sign
      let delta = a2 - a1;
      while (delta <= -Math.PI) delta += Math.PI * 2;
      while (delta > Math.PI) delta -= Math.PI * 2;
      const steps = Math.max(2, Math.ceil(Math.abs(delta) / 0.12));
      for (let s = 1; s < steps; s++) {
        const ang = a1 + (delta * s) / steps;
        res.push({ x: cx + Math.cos(ang) * radius, y: cy + Math.sin(ang) * radius });
      }
    }
  }
  return res;
}

function unwrapRing(flat: number[]): [number, number][] {
  const out: [number, number][] = [];
  let prevLon: number | null = null;
  for (let i = 0; i < flat.length; i += 2) {
    const lat = flat[i];
    let lon = flat[i + 1];
    if (prevLon !== null) {
      while (lon - prevLon > 180) lon -= 360;
      while (lon - prevLon < -180) lon += 360;
    }
    out.push([lat, lon]);
    prevLon = lon;
  }
  return out;
}

function AstroWorkspace({
  section = "birthchart",
  topCommand = null,
  onTopState,
  syncedPersonId,
  syncedPlain,
  onSelectPerson,
  externalPeople = [],
}: {
  section?: "birthchart" | "astrocartography";
  topCommand?: TopAstroCommand | null;
  onTopState?: (state: TopAstroState) => void;
  syncedPersonId: string;
  syncedPlain: boolean;
  onSelectPerson: (astroId: string) => void;
  externalPeople?: PersonProfile[];
}) {
  const theme = useGrokTheme();

  // Primary UI state
  const [view, setView] = useState<AstroViewMode>(section === "astrocartography" ? "globe" : "wheel");
  const [zodiac, setZodiac] = useState<ZodiacMode>("both");
  const [filmMode, setFilmMode] = useState<boolean>(false);
  const [leftOpen, setLeftOpen] = useState<boolean>(false);
  const [rightOpen, setRightOpen] = useState<boolean>(false);
  const [narrow, setNarrow] = useState<boolean>(() => typeof window !== "undefined" && window.innerWidth < 820);
  const [summaryOpen, setSummaryOpen] = useState<boolean>(false);
  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [pulseActive, setPulseActive] = useState<boolean>(true);

  const [people, setPeople] = useState<PersonProfile[]>(INITIAL_PEOPLE);
  const [peopleReady, setPeopleReady] = useState<boolean>(false);
  const [peopleOpen, setPeopleOpen] = useState<boolean>(false);
  const [peopleQuery, setPeopleQuery] = useState<string>("");
  const [partnerSlot, setPartnerSlot] = useState<"a" | "b">("a");
  const [relLens, setRelLens] = useState<RelLens>("general");
  const [genQuery, setGenQuery] = useState<string>("");
  const [personMode, setPersonMode] = useState<"single" | "partnership">("single");
  const [activePersonId, setActivePersonId] = useState<string>(syncedPersonId || "sample-a");
  const [partnerPersonId, setPartnerPersonId] = useState<string>("sample-b");
  const [placesOpen, setPlacesOpen] = useState<boolean>(false);
  const [placesFilter, setPlacesFilter] = useState<PlacesFilter>("all");
  const [showAlerts, setShowAlerts] = useState<boolean>(true);
  const [addPersonOpen, setAddPersonOpen] = useState<boolean>(false);
  const [newName, setNewName] = useState<string>("");
  const [newRole, setNewRole] = useState<FamilyRole>("Mother");
  const [genSelectedIds, setGenSelectedIds] = useState<string[]>(["sample-a", "sample-b"]);
  const [genEchoFilter, setGenEchoFilter] = useState<"all" | "conj" | "hard" | "harmonic">("all");
  const [newDate, setNewDate] = useState<string>("1994-03-21");
  const [newTime, setNewTime] = useState<string>("12:00");
  const [newTz, setNewTz] = useState<string>("-5");
  const [newCityIdx, setNewCityIdx] = useState<number>(0);
  const [newLat, setNewLat] = useState<string>("40.71");
  const [newLon, setNewLon] = useState<string>("-74.01");
  const [addErr, setAddErr] = useState<string>("");
  const [step, setStep] = useState<FlowStep>(section === "astrocartography" ? 1 : 2);
  const [relocationOnly, setRelocationOnly] = useState<boolean>(false);
  const [langMode, setLangMode] = useState<LangMode>(syncedPlain ? "plain" : "pro");
  const plain = langMode === "plain";
  useEffect(() => {
    if (!externalPeople.length) return;
    setPeople((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const toAdd = externalPeople.filter((p) => !existingIds.has(p.id));
      return toAdd.length ? [...prev, ...toAdd] : prev;
    });
  }, [externalPeople]);
  useEffect(() => {
    if (syncedPersonId && people.some((p) => p.id === syncedPersonId)) {
      setActivePersonId(syncedPersonId);
      setCompareBId((prev) => (prev === syncedPersonId ? (syncedPersonId === "sample-b" ? "sample-a" : "sample-b") : prev));
    }
  }, [syncedPersonId, people]);
  useEffect(() => {
    setLangMode(syncedPlain ? "plain" : "pro");
  }, [syncedPlain]);
  const [deepOpen, setDeepOpen] = useState<Record<string, boolean>>({});
  const [compareFromFamily, setCompareFromFamily] = useState<boolean>(false);
  const [compareBId, setCompareBId] = useState<string>("sample-b");
  const [lensTouched, setLensTouched] = useState<boolean>(false);
  const [openConn, setOpenConn] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const saved = readSavedPeople();
    if (saved) {
      const merged = mergeSavedPeople(saved);
      setPeople(merged);
      // activePersonId synced from unified top bar
      if (saved.partnerPersonId && merged.some((p) => p.id === saved.partnerPersonId)) setPartnerPersonId(saved.partnerPersonId);
      if (saved.personMode) setPersonMode(saved.personMode);
    }
    setPeopleReady(true);
    try {
      // langMode synced from unified top bar
    } catch {
      // ignore storage errors
    }
  }, []);

  const scrollPageTop = () => {
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goStep = (next: FlowStep) => {
    setRelocationOnly(false);
    setStep(next);
    if (next !== 3) setCompareFromFamily(false);
    setPeopleOpen(false);
    if (next === 1) {
      if (view !== "globe" && view !== "map") setView("globe");
      setPersonMode("single");
    } else if (next === 2) {
      setView("wheel");
      setPersonMode("single");
    } else if (next === 3) {
      setPersonMode("partnership");
      if (!lensTouched) setRelLens("general");
    } else {
      setView("generational");
      setPersonMode("single");
    }
    scrollPageTop();
  };

  useEffect(() => {
    if (!peopleReady) return;
    writeSavedPeople(people, activePersonId, partnerPersonId, personMode);
  }, [people, activePersonId, partnerPersonId, personMode, peopleReady]);

  useEffect(() => {
    if (!topCommand) return;
    const action = topCommand.action;
    setFilmMode(false);
    if (action === "natal") goStep(2);
    else if (action === "globe" || action === "map") {
      goStep(1);
      setView(action);
    } else if (action === "compare") goStep(3);
    else if (action === "family") goStep(4);
    else if (action === "relocation") {
      goStep(2);
      setRelocationOnly(true);
      setDeepOpen((prev: Record<string, boolean>) => ({ ...prev, relocation: true }));
    }
  }, [topCommand]);

  useEffect(() => {
    if (onTopState) onTopState({ system: section, step, view, relocation: relocationOnly, film: filmMode });
  }, [section, step, view, relocationOnly, filmMode, onTopState]);

  const filteredPeople = useMemo(() => {
    const q = peopleQuery.trim().toLowerCase();
    if (!q) return people;
    return people.filter((p) => p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q) || p.birthLabel.toLowerCase().includes(q));
  }, [people, peopleQuery]);

  const activePerson = useMemo(
    () => people.find((p) => p.id === activePersonId) ?? people[0],
    [people, activePersonId]
  );

  const partnerPerson = useMemo(
    () => (personMode === "partnership" ? people.find((p) => p.id === partnerPersonId && p.id !== activePerson.id) ?? people.find((p) => p.id !== activePerson.id) ?? null : null),
    [people, personMode, partnerPersonId, activePerson]
  );

  // Relationship lens stays neutral (General) unless the reader picks one.
  const activeAspects = useMemo(
    () => (computeAspectsForPlanets(activePerson.planets)),
    [activePerson]
  );

  const [enabledPlanets, setEnabledPlanets] = useState<Record<string, boolean>>({
    Sun: true,
    Moon: true,
    Mercury: true,
    Venus: true,
    Mars: false,
    Jupiter: true,
    Saturn: true,
    Uranus: true,
    Neptune: true,
    Pluto: true,
    Nodes: true,
    Chiron: true,
    Lilith: true,
    Eros: false,
    Juno: true,
  });

  const [enabledLineTypes, setEnabledLineTypes] = useState<Record<LineType, boolean>>({
    MC: true,
    IC: true,
    ASC: true,
    DSC: true,
  });

  const [ngZoomPlanet, setNgZoomPlanet] = useState<string | null>(null);
  const [selection, setSelection] = useState<AstroSelection>({
    kind: "place",
    lat: 40.7128,
    lon: -74.006,
    label: "New York, NY",
    cityId: "nyc",
  });

  // Compute ACG polylines for active person (+ partner in Partnership mode)
  const allPolylines = useMemo(() => {
    const list: { planet: PlanetData; lineType: LineType; pts: [number, number][]; isPartner: boolean; ownerTag: string }[] = [];
    const types: LineType[] = ["MC", "IC", "ASC", "DSC"];
    for (const p of activePerson.planets) {
      for (const lt of types) {
        list.push({
          planet: p,
          lineType: lt,
          pts: computeAcgPolyline(p, lt, activePerson.gastDeg),
          isPartner: false,
          ownerTag: personMode === "partnership" ? activePerson.name.slice(0, 1).toUpperCase() + "·" : "",
        });
      }
    }
    if (partnerPerson) {
      const pTag = partnerPerson.name.slice(0, 1).toUpperCase() + "·";
      for (const p of partnerPerson.planets) {
        for (const lt of types) {
          list.push({
            planet: p,
            lineType: lt,
            pts: computeAcgPolyline(p, lt, partnerPerson.gastDeg),
            isPartner: true,
            ownerTag: pTag,
          });
        }
      }
    }
    return list;
  }, [activePerson, partnerPerson, personMode]);

  // Camera refs for smooth 60fps animation without React re-renders
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Globe camera: center lat/lon + zoom
  const globeCam = useRef<{
    lat: number;
    lon: number;
    zoom: number;
    targetLat: number;
    targetLon: number;
    targetZoom: number;
  }>({
    lat: 29.5,
    lon: -85.0,
    zoom: 1.28,
    targetLat: 29.5,
    targetLon: -85.0,
    targetZoom: 1.28,
  });

  // Flat 2D map camera: center lat/lon + zoom
  const mapCam = useRef<{
    lat: number;
    lon: number;
    zoom: number;
    targetLat: number;
    targetLon: number;
    targetZoom: number;
  }>({
    lat: 31.5,
    lon: -86.0,
    zoom: 3.4,
    targetLat: 31.5,
    targetLon: -86.0,
    targetZoom: 3.4,
  });

  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, lastX: 0, lastY: 0 });

  // Hit targets updated each frame for crisp clicking
  const hitTargetsRef = useRef<{
    cities: { id: string; x: number; y: number; r: number }[];
    lines: { planetId: string; lineType: LineType; segs: [number, number, number, number][] }[];
    wheelPlanets: { planetId: string; x: number; y: number; r: number }[];
  }>({ cities: [], lines: [], wheelPlanets: [] });

  const focusLocation = useCallback((lat: number, lon: number, gZoom: number, mZoom: number, cityId?: string) => {
    setAutoSpin(false);
    globeCam.current.targetLat = lat;
    globeCam.current.targetLon = lon;
    globeCam.current.targetZoom = gZoom;
    mapCam.current.targetLat = lat;
    mapCam.current.targetLon = lon;
    mapCam.current.targetZoom = mZoom;
    if (cityId) {
      const city = CITIES.find((c) => c.id === cityId);
      if (city) setSelection({ kind: "place", lat: city.lat, lon: city.lon, label: city.name, cityId: city.id });
    }
  }, []);

  const needsCityAlerts = view === "globe" || view === "map" || (!filmMode && step === 1);
  const cityAlerts = useMemo(() => {
    if (!needsCityAlerts) return [] as CityAlert[];

    const partner = personMode === "partnership" ? partnerPerson : null;
    return CITIES.filter((c) => c.role !== "paran")
      .map((city) => classifyCity(city, activePerson, partner))
      .sort((a, b) => {
        const band = (k: AlertKind) => (k === "watch" || k === "disadvantage" ? 1 : k === "quiet" ? 2 : 0);
        return band(a.kind) - band(b.kind) || b.score - a.score;
      });
  }, [activePerson, partnerPerson, personMode, needsCityAlerts]);

  const needsMapGeometry = view === "globe" || view === "map";
  const [mapGeometryError, setMapGeometryError] = useState(false);
  const [mapGeometryAttempt, setMapGeometryAttempt] = useState(0);
  useEffect(() => {
    if (!needsMapGeometry) return;
    let alive = true;
    setMapGeometryError(false);
    loadMapGeometry().catch((error) => {
      if (alive) setMapGeometryError(true);
      console.warn("Could not load map geometry.", error);
    });
    return () => { alive = false; };
  }, [needsMapGeometry, mapGeometryAttempt]);

  const visibleAlerts = useMemo(() => {
    if (placesFilter === "best") return cityAlerts.filter((a) => a.kind === "high" || a.kind === "home" || a.kind === "love");
    if (placesFilter === "career") return cityAlerts.filter((a) => a.kind === "career" || a.careerScore >= 0.4).sort((x, y) => y.careerScore - x.careerScore);
    if (placesFilter === "partnership") return cityAlerts.filter((a) => a.kind === "love" || a.partnershipMatch || a.loveScore >= 0.4).sort((x, y) => Number(y.partnershipMatch) - Number(x.partnershipMatch) || y.loveScore - x.loveScore);
    if (placesFilter === "watch") return cityAlerts.filter((a) => a.kind === "watch" || a.kind === "disadvantage");
    if (placesFilter === "disadvantage") return cityAlerts.filter((a) => a.kind === "disadvantage" || a.disadvantageScore >= 0.55).sort((x, y) => y.disadvantageScore - x.disadvantageScore);
    return cityAlerts;
  }, [cityAlerts, placesFilter]);

  const alertByCity = useMemo(() => {
    const map = new Map<string, CityAlert>();
    for (const a of cityAlerts) map.set(a.city.id, a);
    return map;
  }, [cityAlerts]);

  const flyToAlert = useCallback(
    (city: CityPin) => {
      if (view === "wheel" || view === "relocation" || view === "generational") setView("globe");
      focusLocation(city.lat, city.lon, 2.4, 5.2, city.id);
      setSelection({ kind: "place", lat: city.lat, lon: city.lon, label: city.name, cityId: city.id });
      setPlacesOpen(false);
      setLeftOpen(false);
      setRightOpen(true);
      setSummaryOpen(false);
    },
    [view, focusLocation]
  );

  const handleFocusNyc = useCallback(() => {
    if (view === "wheel" || view === "relocation") setView("globe");
    focusLocation(40.7128, -74.006, 1.85, 5.2, "nyc");
  }, [focusLocation, view]);

  const handleFocusSf = useCallback(() => {
    if (view === "wheel" || view === "relocation") setView("globe");
    focusLocation(37.7749, -122.4194, 1.75, 4.8, "sf");
  }, [focusLocation, view]);

  const handleFocusUSFlorida = useCallback(() => {
    setView("map");
    focusLocation(31.0, -86.5, 1.5, 4.2);
  }, [focusLocation]);

  const handleWorldOverview = useCallback(() => {
    focusLocation(24.0, -40.0, 1.0, 1.05);
  }, [focusLocation]);

  const togglePlanet = useCallback((id: string) => {
    setEnabledPlanets((prev: Record<string, boolean>) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const toggleLineType = useCallback((lt: LineType) => {
    setEnabledLineTypes((prev: Record<LineType, boolean>) => ({ ...prev, [lt]: !prev[lt] }));
  }, []);

  const setPlanetPreset = useCallback((preset: "power" | "all" | "clear") => {
    const next: Record<string, boolean> = {};
    const powerIds = new Set(["Sun", "Moon", "Venus", "Jupiter", "Saturn", "Pluto"]);
    for (const pid of PLANET_IDS) {
      const p = { id: pid };
      next[p.id] = preset === "all" ? true : preset === "clear" ? false : powerIds.has(p.id);
    }
    setEnabledPlanets(next);
  }, []);

  // Track narrow (phone) viewports without matchMedia
  useEffect(() => {
    const updateNarrow = () => setNarrow(window.innerWidth < 820);
    updateNarrow();
    window.addEventListener("resize", updateNarrow);
    return () => window.removeEventListener("resize", updateNarrow);
  }, []);

  // Native wheel zoom on canvas
  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const onWheel = (e: globalThis.WheelEvent) => {
      if (view !== "globe" && view !== "map") return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      if (view === "globe") {
        globeCam.current.targetZoom = Math.max(0.6, Math.min(6.0, globeCam.current.targetZoom * factor));
      } else {
        mapCam.current.targetZoom = Math.max(1.0, Math.min(12.0, mapCam.current.targetZoom * factor));
      }
    };
    cvs.addEventListener("wheel", onWheel, { passive: false });
    return () => cvs.removeEventListener("wheel", onWheel);
  }, [view]);

  // Main 60fps Canvas Render Loop
  useEffect(() => {
    if (view === "relocation" || view === "generational") return;
    let rafId = 0;
    const startTime = performance.now();

    const draw = (now: number) => {
      const cvs = canvasRef.current;
      const box = containerRef.current;
      if (!cvs || !box) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (cvs.width !== Math.floor(w * dpr) || cvs.height !== Math.floor(h * dpr)) {
        cvs.width = Math.floor(w * dpr);
        cvs.height = Math.floor(h * dpr);
      }

      const ctx = cvs.getContext("2d");
      if (!ctx) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      const t = (now - startTime) / 1000;

      // Deep celestial background
      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
      bgGrad.addColorStop(0, "#101736");
      bgGrad.addColorStop(0.55, "#080C1F");
      bgGrad.addColorStop(1, "#040611");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle twinkling starfield
      for (const s of STARS) {
        const tw = 0.55 + 0.45 * Math.sin(t * 1.4 + s.phase);
        ctx.fillStyle = `rgba(218, 228, 255, ${(s.a * tw).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      hitTargetsRef.current = { cities: [], lines: [], wheelPlanets: [] };

      if (view === "globe") {
        // Smooth camera interpolation
        const cam = globeCam.current;
        if (autoSpin && !dragRef.current.active) {
          cam.targetLon = norm180(cam.targetLon + 0.14);
        }
        let dLon = norm180(cam.targetLon - cam.lon);
        cam.lon = norm180(cam.lon + dLon * 0.12);
        cam.lat += (cam.targetLat - cam.lat) * 0.12;
        cam.zoom += (cam.targetZoom - cam.zoom) * 0.12;

        const cx = w * 0.5;
        const cy = h * 0.51;
        const radius = Math.min(w, h) * 0.36 * cam.zoom;

        const lat0 = degToRad(cam.lat);
        const lon0 = degToRad(cam.lon);
        const sinLat0 = Math.sin(lat0);
        const cosLat0 = Math.cos(lat0);

        const projectGlobe = (latDeg: number, lonDeg: number): { x: number; y: number; z: number } => {
          const lat = degToRad(latDeg);
          const lon = degToRad(lonDeg);
          const dl = lon - lon0;
          const cosLat = Math.cos(lat);
          const sinLat = Math.sin(lat);
          const x3 = cosLat * Math.sin(dl);
          const y3 = cosLat0 * sinLat - sinLat0 * cosLat * Math.cos(dl);
          const z3 = sinLat0 * sinLat + cosLat0 * cosLat * Math.cos(dl);
          return { x: cx + x3 * radius, y: cy - y3 * radius, z: z3 };
        };

        // Atmospheric outer glow
        const atmo = ctx.createRadialGradient(cx, cy, radius * 0.92, cx, cy, radius * 1.18);
        atmo.addColorStop(0, "rgba(88, 130, 255, 0.24)");
        atmo.addColorStop(0.5, "rgba(65, 96, 220, 0.08)");
        atmo.addColorStop(1, "rgba(10, 15, 40, 0)");
        ctx.fillStyle = atmo;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 1.18, 0, Math.PI * 2);
        ctx.fill();

        // Ocean sphere fill
        const sphereGrad = ctx.createRadialGradient(
          cx - radius * 0.32,
          cy - radius * 0.32,
          radius * 0.08,
          cx,
          cy,
          radius
        );
        sphereGrad.addColorStop(0, "#182952");
        sphereGrad.addColorStop(0.65, "#0D1733");
        sphereGrad.addColorStop(1, "#060B1B");
        ctx.fillStyle = sphereGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();

        // Clip inside globe
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.clip();

        // Graticule (lat/lon grid)
        ctx.strokeStyle = "rgba(148, 175, 240, 0.10)";
        ctx.lineWidth = 0.75;
        for (let glat = -60; glat <= 60; glat += 30) {
          ctx.beginPath();
          let started = false;
          for (let glon = -180; glon <= 180; glon += 5) {
            const p = projectGlobe(glat, glon);
            if (p.z > 0) {
              if (!started) {
                ctx.moveTo(p.x, p.y);
                started = true;
              } else {
                ctx.lineTo(p.x, p.y);
              }
            } else {
              started = false;
            }
          }
          ctx.stroke();
        }
        for (let glon = -180; glon < 180; glon += 30) {
          ctx.beginPath();
          let started = false;
          for (let glat = -84; glat <= 84; glat += 4) {
            const p = projectGlobe(glat, glon);
            if (p.z > 0) {
              if (!started) {
                ctx.moveTo(p.x, p.y);
                started = true;
              } else {
                ctx.lineTo(p.x, p.y);
              }
            } else {
              started = false;
            }
          }
          ctx.stroke();
        }

        // Real geography: land fill, coastlines, country borders, US state lines
        {
          const landFill = ctx.createLinearGradient(0, cy - radius, 0, cy + radius);
          landFill.addColorStop(0, "rgba(58, 92, 150, 0.92)");
          landFill.addColorStop(1, "rgba(34, 58, 104, 0.92)");
          for (const poly of GEO_LAND) {
            const clippedRings: { x: number; y: number }[][] = [];
            for (const ring of poly) {
              const proj: GlobePt[] = [];
              for (let i = 0; i < ring.length; i += 2) proj.push(projectGlobe(ring[i], ring[i + 1]));
              const clipped = clipRingToGlobe(proj, cx, cy, radius);
              if (clipped.length >= 3) clippedRings.push(clipped);
            }
            if (clippedRings.length === 0) continue;
            ctx.beginPath();
            for (const ring of clippedRings) {
              ring.forEach((p, idx) => { if (idx === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
              ctx.closePath();
            }
            ctx.fillStyle = landFill;
            ctx.fill("evenodd");
          }
          // Coastlines / country outlines
          const strokeGlobeLine = (line: number[]) => {
            ctx.beginPath();
            let started = false;
            for (let i = 0; i < line.length; i += 2) {
              const p = projectGlobe(line[i], line[i + 1]);
              if (p.z > 0.0) {
                if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
              } else started = false;
            }
            ctx.stroke();
          };
          ctx.lineJoin = "round";
          ctx.strokeStyle = "rgba(176, 206, 255, 0.78)";
          ctx.lineWidth = 1.0;
          for (const poly of GEO_LAND) for (const ring of poly) strokeGlobeLine(ring);
          ctx.strokeStyle = "rgba(150, 180, 240, 0.42)";
          ctx.lineWidth = 0.7;
          for (const b of GEO_BORDERS) strokeGlobeLine(b);
          // US state lines — stronger when zoomed toward the US
          const usFacing = projectGlobe(37, -96).z;
          if (usFacing > -0.1) {
            ctx.strokeStyle = cam.zoom >= 1.8 ? "rgba(214, 228, 255, 0.62)" : "rgba(190, 210, 250, 0.42)";
            ctx.lineWidth = cam.zoom >= 1.8 ? 0.9 : 0.65;
            for (const s of GEO_STATE_LINES) strokeGlobeLine(s);
          }
        }

        // Draw Astrocartography lines on 3D Globe
        for (const item of allPolylines) {
          if (!enabledPlanets[item.planet.id] || !enabledLineTypes[item.lineType]) continue;
          const isSelected =
            (selection.kind === "line" &&
              selection.planetId === item.planet.id &&
              selection.lineType === item.lineType) ||
            (selection.kind === "planet" && selection.planetId === item.planet.id);

          const segs: [number, number, number, number][] = [];
          const visiblePts: { x: number; y: number; z: number }[] = [];

          ctx.save();
          if (item.isPartner) ctx.setLineDash([7, 5, 2, 5]);
          else if (item.lineType === "IC") ctx.setLineDash([5, 5]);
          else if (item.lineType === "DSC") ctx.setLineDash([10, 4]);
          else if (item.planet.id === "Nodes") ctx.setLineDash([3, 3]);

          ctx.strokeStyle = item.planet.color;
          ctx.lineWidth = isSelected ? 3.2 : item.isPartner ? 1.5 : 1.8;
          ctx.globalAlpha = isSelected ? 1.0 : item.isPartner ? 0.68 : 0.82;
          ctx.shadowColor = item.planet.color;
          ctx.shadowBlur = isSelected ? 14 : 6;

          ctx.beginPath();
          let prev: { x: number; y: number; z: number } | null = null;
          for (const [plat, plon] of item.pts) {
            const p = projectGlobe(plat, plon);
            if (p.z > 0.02) {
              visiblePts.push(p);
              if (!prev) {
                ctx.moveTo(p.x, p.y);
              } else {
                const dx = p.x - prev.x;
                const dy = p.y - prev.y;
                if (dx * dx + dy * dy < radius * radius * 0.25) {
                  ctx.lineTo(p.x, p.y);
                  segs.push([prev.x, prev.y, p.x, p.y]);
                } else {
                  ctx.moveTo(p.x, p.y);
                }
              }
              prev = p;
            } else {
              prev = null;
            }
          }
          ctx.stroke();

          // Pulse Power Lines light wave
          if (pulseActive && visiblePts.length > 4) {
            const phase = ((t * 0.35 + item.planet.tropLon / 360) % 1 + 1) % 1;
            const idx = Math.floor(phase * (visiblePts.length - 1));
            const pt = visiblePts[idx];
            if (pt && pt.z > 0.15) {
              ctx.setLineDash([]);
              ctx.fillStyle = "#FFFFFF";
              ctx.shadowColor = item.planet.color;
              ctx.shadowBlur = 16;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, isSelected ? 4.2 : 2.8, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Floating line label near front center of curve
          if (visiblePts.length > 6) {
            const mid = visiblePts[Math.floor(visiblePts.length * 0.52)];
            if (mid && mid.z > 0.35) {
              ctx.setLineDash([]);
              ctx.shadowBlur = 4;
              ctx.shadowColor = "#040611";
              ctx.font = `600 10px ${theme.font.family}`;
              ctx.fillStyle = item.planet.color;
              ctx.fillText(`${item.ownerTag}${item.planet.glyph} ${item.lineType}`, mid.x + 5, mid.y - 4);
            }
          }
          ctx.restore();

          if (segs.length > 0) {
            hitTargetsRef.current.lines.push({
              planetId: item.planet.id,
              lineType: item.lineType,
              segs,
            });
          }
        }

        // City pins on Globe
        for (const city of CITIES) {
          const p = projectGlobe(city.lat, city.lon);
          if (p.z <= 0.04) continue;
          const isSel =
            (selection.kind === "city" && selection.cityId === city.id) ||
            (selection.kind === "place" && selection.cityId === city.id);
          const pinColor =
            city.role === "relocation" ? "#F5B73B" : city.role === "natal" ? "#C084FC" : city.role === "paran" ? "#FB7185" : "#5CE1E6";

          if (showAlerts) {
            const alert = alertByCity.get(city.id);
            if (alert && (alert.kind === "high" || alert.partnershipMatch || alert.kind === "watch")) {
              const haloColor = alert.kind === "watch" ? "#FB923C" : alert.partnershipMatch ? "#F5B73B" : "#34D399";
              ctx.save();
              ctx.strokeStyle = haloColor;
              ctx.shadowColor = haloColor;
              ctx.shadowBlur = 14;
              ctx.globalAlpha = 0.8;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(p.x, p.y, 12 + Math.sin(t * 2) * 1.6, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
          }


          // Pulsing halo for featured or selected city
          if (city.role !== "power" || isSel) {
            const ringR = 6 + ((t * 14) % 12);
            const ringA = Math.max(0, 0.7 - (ringR - 6) / 14);
            ctx.strokeStyle = pinColor;
            ctx.globalAlpha = ringA;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }

          ctx.fillStyle = pinColor;
          ctx.shadowColor = pinColor;
          ctx.shadowBlur = isSel ? 14 : 8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, isSel ? 5.5 : city.role === "power" ? 3.8 : 4.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;

          ctx.strokeStyle = "#060916";
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // City label
          const shortName = city.name.split(",")[0].split(" /")[0];
          ctx.font = `${isSel || city.role !== "power" ? 600 : 500} 11px ${theme.font.family}`;
          ctx.fillStyle = isSel ? "#FFFFFF" : "rgba(240, 245, 255, 0.9)";
          ctx.shadowColor = "#040611";
          ctx.shadowBlur = 5;
          ctx.fillText(shortName, p.x + 8, p.y + 4);
          ctx.shadowBlur = 0;

          hitTargetsRef.current.cities.push({ id: city.id, x: p.x, y: p.y, r: narrow ? 28 : 16 });
        }

        // Background cities + state abbreviations with overlap-free labels
        {
          const boxes: LabelBox[] = [];
          for (const city of CITIES) {
            const p = projectGlobe(city.lat, city.lon);
            if (p.z <= 0.04) continue;
            const nm = city.name.split(",")[0].split(" /")[0];
            const wpx = nm.length * 6.2;
            boxes.push({ x1: p.x - 6, y1: p.y - 9, x2: p.x + 10 + wpx, y2: p.y + 9 });
          }
          if (cam.zoom >= 1.7 && projectGlobe(37, -96).z > 0) {
            ctx.font = "600 9.5px " + theme.font.family;
            ctx.textAlign = "center";
            ctx.fillStyle = "rgba(196, 214, 250, 0.55)";
            for (const [ab, slat, slon] of GEO_STATE_LABELS) {
              const p = projectGlobe(slat, slon);
              if (p.z <= 0.08) continue;
              const b = { x1: p.x - 9, y1: p.y - 6, x2: p.x + 9, y2: p.y + 6 };
              if (labelHits(boxes, b)) continue;
              boxes.push(b);
              ctx.fillText(ab, p.x, p.y + 3);
            }
            ctx.textAlign = "left";
          }
          const maxRank = cam.zoom >= 2.4 ? 3 : cam.zoom >= 1.5 ? 2 : 1;
          ctx.font = "500 10px " + theme.font.family;
          for (const mc of MAP_CITIES) {
            if (mc.rank > maxRank) continue;
            const p = projectGlobe(mc.lat, mc.lon);
            if (p.z <= 0.06) continue;
            ctx.fillStyle = "rgba(226, 236, 255, 0.85)";
            ctx.beginPath();
            ctx.arc(p.x, p.y, 2.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(6, 9, 22, 0.8)";
            ctx.lineWidth = 0.8;
            ctx.stroke();
            const wpx = ctx.measureText(mc.name).width;
            const b = { x1: p.x + 4, y1: p.y - 7, x2: p.x + 7 + wpx, y2: p.y + 6 };
            if (labelHits(boxes, b)) continue;
            boxes.push(b);
            ctx.save();
            ctx.shadowColor = "#040611";
            ctx.shadowBlur = 4;
            ctx.fillStyle = "rgba(222, 232, 255, 0.88)";
            ctx.fillText(mc.name, p.x + 5, p.y + 3.5);
            ctx.restore();
          }
        }

        // Glowing target reticle at the tapped placement
        if (selection.kind === "place") {
          const rp = projectGlobe(selection.lat, selection.lon);
          if (rp.z > 0.02) {
            const pulse = (t * 18) % 22;
            ctx.save();
            ctx.strokeStyle = "#FFFFFF";
            ctx.shadowColor = "#F5B73B";
            ctx.shadowBlur = 16;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, 11, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = Math.max(0, 1 - pulse / 22);
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, 11 + pulse, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
            ctx.beginPath();
            ctx.moveTo(rp.x - 18, rp.y);
            ctx.lineTo(rp.x - 6, rp.y);
            ctx.moveTo(rp.x + 6, rp.y);
            ctx.lineTo(rp.x + 18, rp.y);
            ctx.moveTo(rp.x, rp.y - 18);
            ctx.lineTo(rp.x, rp.y - 6);
            ctx.moveTo(rp.x, rp.y + 6);
            ctx.lineTo(rp.x, rp.y + 18);
            ctx.stroke();
            ctx.fillStyle = "#F5B73B";
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        ctx.restore();

        // Crisp specular rim on sphere
        ctx.strokeStyle = "rgba(130, 170, 255, 0.32)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (view === "map") {
        // Flat 2D Zoomable US & World Map
        const cam = mapCam.current;
        cam.lat += (cam.targetLat - cam.lat) * 0.14;
        cam.lon += (cam.targetLon - cam.lon) * 0.14;
        cam.zoom += (cam.targetZoom - cam.zoom) * 0.14;

        const baseScale = Math.min(w / 360, h / 170);
        const scale = baseScale * cam.zoom;
        const cx = w * 0.5;
        const cy = h * 0.52;

        const projectMap = (lat: number, lon: number): { x: number; y: number } => ({
          x: cx + (lon - cam.lon) * scale,
          y: cy - (lat - cam.lat) * scale * 1.18,
        });

        // Graticule
        ctx.strokeStyle = "rgba(148, 175, 240, 0.09)";
        ctx.lineWidth = 0.8;
        const step = cam.zoom > 3 ? 5 : 15;
        for (let glat = -75; glat <= 75; glat += step) {
          const p1 = projectMap(glat, -180);
          const p2 = projectMap(glat, 180);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
        for (let glon = -180; glon <= 180; glon += step) {
          const p1 = projectMap(-80, glon);
          const p2 = projectMap(80, glon);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }

        // Real geography: land fill, coastlines, country borders, US state lines
        {
          const landFill = ctx.createLinearGradient(0, 0, 0, h);
          landFill.addColorStop(0, "rgba(56, 90, 148, 0.92)");
          landFill.addColorStop(1, "rgba(32, 56, 102, 0.92)");
          const offsets = [-360, 0, 360];
          const traceMapRing = (ring: number[], shift: number) => {
            const pts = unwrapRing(ring);
            pts.forEach(([lat, lon], idx) => {
              const p = projectMap(lat, lon + shift);
              if (idx === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
            });
          };
          for (const poly of GEO_LAND) {
            for (const shift of offsets) {
              ctx.beginPath();
              for (const ring of poly) { traceMapRing(ring, shift); ctx.closePath(); }
              ctx.fillStyle = landFill;
              ctx.fill("evenodd");
            }
          }
          ctx.lineJoin = "round";
          ctx.strokeStyle = "rgba(176, 206, 255, 0.8)";
          ctx.lineWidth = 1.0;
          for (const poly of GEO_LAND) for (const ring of poly) for (const shift of offsets) { ctx.beginPath(); traceMapRing(ring, shift); ctx.stroke(); }
          ctx.strokeStyle = "rgba(150, 180, 240, 0.45)";
          ctx.lineWidth = 0.7;
          for (const b of GEO_BORDERS) for (const shift of offsets) { ctx.beginPath(); traceMapRing(b, shift); ctx.stroke(); }
          ctx.strokeStyle = cam.zoom >= 2.2 ? "rgba(220, 232, 255, 0.66)" : "rgba(190, 210, 250, 0.46)";
          ctx.lineWidth = cam.zoom >= 2.2 ? 0.95 : 0.7;
          for (const s of GEO_STATE_LINES) for (const shift of offsets) { ctx.beginPath(); traceMapRing(s, shift); ctx.stroke(); }
        }

        // 100 mi & 200 mi orb rings around featured cities when zoomed in
        if (cam.zoom >= 2.2) {
          for (const cid of ["nyc", "sf"]) {
            const c = CITIES.find((x) => x.id === cid);
            if (!c) continue;
            const cp = projectMap(c.lat, c.lon);
            const col = cid === "nyc" ? "rgba(245, 183, 59, 0.28)" : "rgba(192, 132, 252, 0.24)";
            for (const miles of [100, 200]) {
              const degLat = miles / 69.0;
              const rPx = degLat * scale * 1.18;
              ctx.save();
              ctx.setLineDash([4, 4]);
              ctx.strokeStyle = col;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.arc(cp.x, cp.y, rPx, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
          }
        }

        // Draw ACG Lines on 2D Map
        for (const item of allPolylines) {
          if (!enabledPlanets[item.planet.id] || !enabledLineTypes[item.lineType]) continue;
          const isSelected =
            (selection.kind === "line" &&
              selection.planetId === item.planet.id &&
              selection.lineType === item.lineType) ||
            (selection.kind === "planet" && selection.planetId === item.planet.id);

          const segs: [number, number, number, number][] = [];
          const screenPts: { x: number; y: number }[] = [];

          ctx.save();
          if (item.isPartner) ctx.setLineDash([7, 5, 2, 5]);
          else if (item.lineType === "IC") ctx.setLineDash([5, 5]);
          else if (item.lineType === "DSC") ctx.setLineDash([10, 4]);
          else if (item.planet.id === "Nodes") ctx.setLineDash([3, 3]);

          ctx.strokeStyle = item.planet.color;
          ctx.lineWidth = isSelected ? 3.2 : item.isPartner ? 1.6 : 1.9;
          ctx.globalAlpha = isSelected ? 1.0 : item.isPartner ? 0.72 : 0.85;
          ctx.shadowColor = item.planet.color;
          ctx.shadowBlur = isSelected ? 14 : 6;

          ctx.beginPath();
          let prevLon: number | null = null;
          let prevPt: { x: number; y: number } | null = null;
          for (const [plat, plon] of item.pts) {
            const p = projectMap(plat, plon);
            screenPts.push(p);
            if (prevLon === null || Math.abs(plon - prevLon) > 40) {
              ctx.moveTo(p.x, p.y);
            } else if (prevPt) {
              ctx.lineTo(p.x, p.y);
              if (
                (p.x >= -20 && p.x <= w + 20 && p.y >= -20 && p.y <= h + 20) ||
                (prevPt.x >= -20 && prevPt.x <= w + 20 && prevPt.y >= -20 && prevPt.y <= h + 20)
              ) {
                segs.push([prevPt.x, prevPt.y, p.x, p.y]);
              }
            }
            prevLon = plon;
            prevPt = p;
          }
          ctx.stroke();

          // Pulse light wave
          if (pulseActive && screenPts.length > 4) {
            const phase = ((t * 0.35 + item.planet.tropLon / 360) % 1 + 1) % 1;
            const pt = screenPts[Math.floor(phase * (screenPts.length - 1))];
            if (pt && pt.x > 0 && pt.x < w && pt.y > 0 && pt.y < h) {
              ctx.setLineDash([]);
              ctx.fillStyle = "#FFFFFF";
              ctx.shadowBlur = 14;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, isSelected ? 4 : 2.8, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Label on visible portion
          const labelPt = screenPts.find((pt) => pt.x > 60 && pt.x < w - 80 && pt.y > 80 && pt.y < h - 60);
          if (labelPt) {
            ctx.setLineDash([]);
            ctx.shadowBlur = 4;
            ctx.shadowColor = "#040611";
            ctx.font = `600 10.5px ${theme.font.family}`;
            ctx.fillStyle = item.planet.color;
            ctx.fillText(`${item.ownerTag}${item.planet.glyph} ${item.planet.name} ${item.lineType}`, labelPt.x + 6, labelPt.y - 4);
          }

          ctx.restore();

          if (segs.length > 0) {
            hitTargetsRef.current.lines.push({
              planetId: item.planet.id,
              lineType: item.lineType,
              segs,
            });
          }
        }

        // City pins on 2D Map
        for (const city of CITIES) {
          const p = projectMap(city.lat, city.lon);
          if (p.x < -30 || p.x > w + 30 || p.y < -30 || p.y > h + 30) continue;
          const isSel =
            (selection.kind === "city" && selection.cityId === city.id) ||
            (selection.kind === "place" && selection.cityId === city.id);
          const pinColor =
            city.role === "relocation" ? "#F5B73B" : city.role === "natal" ? "#C084FC" : city.role === "paran" ? "#FB7185" : "#5CE1E6";

          if (showAlerts) {
            const alert = alertByCity.get(city.id);
            if (alert && (alert.kind === "high" || alert.partnershipMatch || alert.kind === "watch")) {
              const haloColor = alert.kind === "watch" ? "#FB923C" : alert.partnershipMatch ? "#F5B73B" : "#34D399";
              ctx.save();
              ctx.strokeStyle = haloColor;
              ctx.shadowColor = haloColor;
              ctx.shadowBlur = 14;
              ctx.globalAlpha = 0.8;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(p.x, p.y, 12 + Math.sin(t * 2) * 1.6, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
          }


          ctx.fillStyle = pinColor;
          ctx.shadowColor = pinColor;
          ctx.shadowBlur = isSel ? 14 : 8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, isSel ? 6 : 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;

          ctx.strokeStyle = "#060916";
          ctx.lineWidth = 1.4;
          ctx.stroke();

          ctx.font = `600 11.5px ${theme.font.family}`;
          ctx.fillStyle = isSel ? "#FFFFFF" : "#E8EEFF";
          ctx.shadowColor = "#040611";
          ctx.shadowBlur = 5;
          ctx.fillText(city.name.split(",")[0], p.x + 9, p.y + 4);
          ctx.shadowBlur = 0;

          hitTargetsRef.current.cities.push({ id: city.id, x: p.x, y: p.y, r: narrow ? 28 : 16 });
        }

        // Background cities + state abbreviations with overlap-free labels
        {
          const boxes: LabelBox[] = [];
          for (const city of CITIES) {
            const p = projectMap(city.lat, city.lon);
            if (p.x < -30 || p.x > w + 30 || p.y < -30 || p.y > h + 30) continue;
            const nm = city.name.split(",")[0].split(" /")[0];
            const wpx = nm.length * 6.2;
            boxes.push({ x1: p.x - 6, y1: p.y - 9, x2: p.x + 11 + wpx, y2: p.y + 9 });
          }
          if (cam.zoom >= 1.6) {
            ctx.font = "600 10px " + theme.font.family;
            ctx.textAlign = "center";
            ctx.fillStyle = "rgba(196, 214, 250, 0.55)";
            for (const [ab, slat, slon] of GEO_STATE_LABELS) {
              for (const shift of [-360, 0, 360]) {
                const p = projectMap(slat, slon + shift);
                if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue;
                const b = { x1: p.x - 10, y1: p.y - 6, x2: p.x + 10, y2: p.y + 6 };
                if (labelHits(boxes, b)) continue;
                boxes.push(b);
                ctx.fillText(ab, p.x, p.y + 3);
              }
            }
            ctx.textAlign = "left";
          }
          const maxRank = cam.zoom >= 2.6 ? 3 : cam.zoom >= 1.4 ? 2 : 1;
          ctx.font = "500 10.5px " + theme.font.family;
          for (const mc of MAP_CITIES) {
            if (mc.rank > maxRank) continue;
            for (const shift of [-360, 0, 360]) {
              const p = projectMap(mc.lat, mc.lon + shift);
              if (p.x < -10 || p.x > w + 10 || p.y < -10 || p.y > h + 10) continue;
              ctx.fillStyle = "rgba(226, 236, 255, 0.85)";
              ctx.beginPath();
              ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
              ctx.fill();
              const wpx = ctx.measureText(mc.name).width;
              const b = { x1: p.x + 4, y1: p.y - 7, x2: p.x + 7 + wpx, y2: p.y + 6 };
              if (labelHits(boxes, b)) continue;
              boxes.push(b);
              ctx.save();
              ctx.shadowColor = "#040611";
              ctx.shadowBlur = 4;
              ctx.fillStyle = "rgba(222, 232, 255, 0.9)";
              ctx.fillText(mc.name, p.x + 5, p.y + 3.5);
              ctx.restore();
            }
          }
        }

        if (selection.kind === "place") {
          const rp = projectMap(selection.lat, selection.lon);
          const pulse = (t * 18) % 22;
          ctx.save();
          ctx.strokeStyle = "#FFFFFF";
          ctx.shadowColor = "#F5B73B";
          ctx.shadowBlur = 16;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, 11, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = Math.max(0, 1 - pulse / 22);
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, 11 + pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.moveTo(rp.x - 18, rp.y);
          ctx.lineTo(rp.x - 6, rp.y);
          ctx.moveTo(rp.x + 6, rp.y);
          ctx.lineTo(rp.x + 18, rp.y);
          ctx.moveTo(rp.x, rp.y - 18);
          ctx.lineTo(rp.x, rp.y - 6);
          ctx.moveTo(rp.x, rp.y + 6);
          ctx.lineTo(rp.x, rp.y + 18);
          ctx.stroke();
          ctx.fillStyle = "#F5B73B";
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (view === "wheel") {
        // Dual-Mode Tropical / Vedic (Lahiri) Natal Birth Chart Wheel
        const cx = w * 0.5;
        const cy = h * 0.52;
        const maxR = Math.min(w * 0.41, h * 0.41);
        const outerR = maxR;
        const signR = maxR * 0.85;
        const innerSignR = zodiac === "both" ? maxR * 0.72 : signR;
        const planetR = zodiac === "both" ? maxR * 0.60 : maxR * 0.68;
        const aspectR = zodiac === "both" ? maxR * 0.45 : maxR * 0.52;

        // Reference ASC places ASC at 9 o'clock (180 deg canvas)
        const refAsc = zodiac === "vedic" ? activePerson.natalAngles.sidAsc : activePerson.natalAngles.tropAsc;
        const lonToAngle = (lon: number): number => {
          // Standard astrology wheel: ASC at left (PI), zodiac goes counter-clockwise
          return Math.PI - degToRad(lon - refAsc);
        };

        // Subtle halo
        const wheelGlow = ctx.createRadialGradient(cx, cy, aspectR * 0.5, cx, cy, outerR * 1.12);
        wheelGlow.addColorStop(0, "rgba(110, 140, 255, 0.08)");
        wheelGlow.addColorStop(1, "rgba(6, 9, 22, 0)");
        ctx.fillStyle = wheelGlow;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR * 1.12, 0, Math.PI * 2);
        ctx.fill();

        // Concentric rings
        const ringRadii = zodiac === "both" ? [outerR, signR, innerSignR, aspectR] : [outerR, signR, aspectR];
        for (const r of ringRadii) {
          ctx.strokeStyle = "rgba(155, 180, 245, 0.30)";
          ctx.lineWidth = r === outerR ? 1.5 : 1.0;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Outer zodiac ring (Tropical unless zodiac === "vedic")
        const drawZodiacRing = (rOut: number, rIn: number, offsetDeg: number, labelColor: string, tag: string) => {
          for (let i = 0; i < 12; i++) {
            const a1 = lonToAngle(i * 30 + offsetDeg);
            const aMid = lonToAngle(i * 30 + 15 + offsetDeg);
            ctx.strokeStyle = "rgba(155, 180, 245, 0.25)";
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a1) * rIn, cy + Math.sin(a1) * rIn);
            ctx.lineTo(cx + Math.cos(a1) * rOut, cy + Math.sin(a1) * rOut);
            ctx.stroke();

            const rm = (rOut + rIn) * 0.5;
            ctx.font = `600 ${Math.max(11, Math.floor(maxR * 0.055))}px ${theme.font.family}`;
            ctx.fillStyle = labelColor;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(SIGN_GLYPHS[i], cx + Math.cos(aMid) * rm, cy + Math.sin(aMid) * rm);
          }
          // Subtle ring tag at top
          ctx.font = `600 9.5px ${theme.font.family}`;
          ctx.fillStyle = labelColor;
          ctx.textAlign = "center";
          ctx.fillText(tag, cx, cy - rOut - 10);
        };

        if (zodiac === "tropical") {
          drawZodiacRing(outerR, signR, 0, "#F5B73B", "TROPICAL ZODIAC");
        } else if (zodiac === "vedic") {
          drawZodiacRing(outerR, signR, 0, "#34D399", "VEDIC SIDEREAL (LAHIRI)");
        } else {
          drawZodiacRing(outerR, signR, 0, "#F5B73B", "OUTER: TROPICAL · INNER: VEDIC (LAHIRI −23°45')");
          // Inner sidereal ring shifted by +AYANAMSA_DEG in tropical longitude space
          drawZodiacRing(signR, innerSignR, activePerson.ayanamsaDeg, "#34D399", "");
        }

        // House Cusps: Tropical Placidus, Vedic Whole Sign (Rashi)
        const cusps = zodiac === "vedic" ? activePerson.natalAngles.sidCusps : activePerson.natalAngles.tropCusps;
        for (let i = 0; i < 12; i++) {
          const a = lonToAngle(cusps[i]);
          const isAxis = i === 0 || i === 3 || i === 6 || i === 9;
          ctx.strokeStyle = isAxis ? "rgba(245, 183, 59, 0.72)" : "rgba(148, 175, 240, 0.22)";
          ctx.lineWidth = isAxis ? 1.8 : 0.85;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * aspectR, cy + Math.sin(a) * aspectR);
          ctx.lineTo(cx + Math.cos(a) * innerSignR, cy + Math.sin(a) * innerSignR);
          ctx.stroke();

          // House number
          const nextCusp = cusps[(i + 1) % 12];
          let span = (nextCusp - cusps[i] + 360) % 360;
          const aMid = lonToAngle(cusps[i] + span * 0.5);
          const nr = aspectR + 13;
          ctx.font = `600 9.5px ${theme.font.family}`;
          ctx.fillStyle = "rgba(185, 200, 235, 0.65)";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(i + 1), cx + Math.cos(aMid) * nr, cy + Math.sin(aMid) * nr);

          if (isAxis) {
            const lbl = i === 0 ? "ASC" : i === 3 ? "IC" : i === 6 ? "DSC" : "MC";
            const lr = outerR + 16;
            ctx.font = `700 10.5px ${theme.font.family}`;
            ctx.fillStyle = "#F5B73B";
            ctx.fillText(lbl, cx + Math.cos(a) * lr, cy + Math.sin(a) * lr);
          }
        }

        // Aspect lines
        const selectedPid =
          selection.kind === "planet"
            ? selection.planetId
            : selection.kind === "line"
              ? selection.planetId
              : null;

        const aspectColors: Record<AspectItem["type"], string> = {
          Conjunction: "#F5B73B",
          Sextile: "#38BDF8",
          Trine: "#34D399",
          Square: "#F87171",
          Opposition: "#F472B6",
        };

        for (const asp of activeAspects) {
          const pa = activePerson.planets.find((p) => p.id === asp.a);
          const pb = activePerson.planets.find((p) => p.id === asp.b);
          if (!pa || !pb) continue;
          const la = zodiac === "vedic" ? pa.sidLon : pa.tropLon;
          const lb = zodiac === "vedic" ? pb.sidLon : pb.tropLon;
          const aa = lonToAngle(la);
          const ab = lonToAngle(lb);
          const isHot = selectedPid === pa.id || selectedPid === pb.id;

          ctx.strokeStyle = aspectColors[asp.type];
          ctx.globalAlpha = selectedPid ? (isHot ? 0.92 : 0.14) : 0.45;
          ctx.lineWidth = isHot ? 2.0 : 1.0;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(aa) * aspectR, cy + Math.sin(aa) * aspectR);
          ctx.lineTo(cx + Math.cos(ab) * aspectR, cy + Math.sin(ab) * aspectR);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Place planets with simple angular de-cluttering
        const nnP = activePerson.planets.find((p) => p.id === "Nodes");
        const wheelItems = [
          ...activePerson.planets.map((p) => ({
            id: p.id,
            glyph: p.glyph,
            color: p.color,
            lon: zodiac === "vedic" ? p.sidLon : p.tropLon,
          })),
          ...(nnP
            ? [
                {
                  id: "Nodes",
                  glyph: SOUTH_NODE_WHEEL.glyph,
                  color: SOUTH_NODE_WHEEL.color,
                  lon: norm360((zodiac === "vedic" ? nnP.sidLon : nnP.tropLon) + 180),
                },
              ]
            : []),
        ].sort((a, b) => a.lon - b.lon);

        const placedLons: number[] = [];
        for (const wi of wheelItems) {
          let drawLon = wi.lon;
          for (const prev of placedLons) {
            if (Math.abs(drawLon - prev) < 7.5) drawLon = prev + 7.5;
          }
          placedLons.push(drawLon);

          const trueA = lonToAngle(wi.lon);
          const drawA = lonToAngle(drawLon);
          const px = cx + Math.cos(drawA) * planetR;
          const py = cy + Math.sin(drawA) * planetR;
          const isSel = selectedPid === wi.id;

          // Tick to zodiac ring
          ctx.strokeStyle = wi.color;
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(cx + Math.cos(trueA) * innerSignR, cy + Math.sin(trueA) * innerSignR);
          ctx.stroke();
          ctx.globalAlpha = 1;

          // Planet badge circle
          ctx.fillStyle = isSel ? wi.color : "#0E1530";
          ctx.strokeStyle = wi.color;
          ctx.lineWidth = isSel ? 2.4 : 1.5;
          ctx.shadowColor = wi.color;
          ctx.shadowBlur = isSel ? 14 : 6;
          ctx.beginPath();
          ctx.arc(px, py, isSel ? 13 : 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.shadowBlur = 0;

          ctx.font = `700 12px ${theme.font.family}`;
          ctx.fillStyle = isSel ? "#060916" : wi.color;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(wi.glyph, px, py + 0.5);

          hitTargetsRef.current.wheelPlanets.push({ planetId: wi.id, x: px, y: py, r: 16 });
        }
        ctx.textAlign = "start";
        ctx.textBaseline = "alphabetic";
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [view, zodiac, autoSpin, pulseActive, enabledPlanets, enabledLineTypes, selection, allPolylines, activePerson, activeAspects, narrow, theme.font.family, showAlerts, alertByCity]);

  // Pointer drag + click picking + two-finger pinch zoom
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{ dist: number; active: boolean }>({ dist: 0, active: false });

  const pinchDistance = (): number => {
    const pts = Array.from(pointersRef.current.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  };

  const handlePointerDown = useCallback((e: PointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // capture is optional
    }
    if (pointersRef.current.size >= 2) {
      pinchRef.current = { dist: pinchDistance(), active: true };
      dragRef.current.active = false;
      dragRef.current.moved = true;
      return;
    }
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
    };
  }, []);

  const handlePointerMove = useCallback(
    (e: PointerEvent<HTMLCanvasElement>) => {
      if (pointersRef.current.has(e.pointerId)) {
        pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (pinchRef.current.active && pointersRef.current.size >= 2) {
        const d = pinchDistance();
        if (pinchRef.current.dist > 0 && d > 0) {
          const factor = d / pinchRef.current.dist;
          if (view === "globe") {
            globeCam.current.targetZoom = Math.max(0.6, Math.min(6.0, globeCam.current.targetZoom * factor));
          } else if (view === "map") {
            mapCam.current.targetZoom = Math.max(1, Math.min(12.0, mapCam.current.targetZoom * factor));
          }
        }
        pinchRef.current.dist = d;
        dragRef.current.moved = true;
        return;
      }
      if (!dragRef.current.active) return;
      const totalDist = Math.hypot(e.clientX - dragRef.current.startX, e.clientY - dragRef.current.startY);
      if (!dragRef.current.moved) {
        if (totalDist < 14) return;
        dragRef.current.moved = true;
        dragRef.current.lastX = e.clientX;
        dragRef.current.lastY = e.clientY;
        return;
      }
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;

      if (view === "globe") {
        setAutoSpin(false);
        const speed = 0.32 / Math.max(0.7, globeCam.current.zoom);
        globeCam.current.targetLon = norm180(globeCam.current.targetLon - dx * speed);
        globeCam.current.targetLat = Math.max(-75, Math.min(75, globeCam.current.targetLat + dy * speed));
      } else if (view === "map") {
        const cvs = canvasRef.current;
        if (!cvs) return;
        const rect = cvs.getBoundingClientRect();
        const scale = Math.min(rect.width / 360, rect.height / 170) * mapCam.current.zoom;
        mapCam.current.targetLon = Math.max(-175, Math.min(175, mapCam.current.targetLon - dx / scale));
        mapCam.current.targetLat = Math.max(-70, Math.min(75, mapCam.current.targetLat + dy / (scale * 1.18)));
      }
    },
    [view]
  );

  // Convert a tap on the canvas into geographic coordinates (null if off the globe)
  const screenToLatLon = (x: number, y: number, w: number, h: number): { lat: number; lon: number } | null => {
    if (view === "globe") {
      const cam = globeCam.current;
      const cx = w * 0.5;
      const cy = h * 0.51;
      const radius = Math.min(w, h) * 0.36 * cam.zoom;
      const px = (x - cx) / radius;
      const py = -(y - cy) / radius;
      const rho = Math.hypot(px, py);
      if (rho > 1) return null;
      if (rho < 1e-6) return { lat: cam.lat, lon: cam.lon };
      const c = Math.asin(rho);
      const lat0 = degToRad(cam.lat);
      const lat = Math.asin(Math.cos(c) * Math.sin(lat0) + (py * Math.sin(c) * Math.cos(lat0)) / rho);
      const lon =
        degToRad(cam.lon) +
        Math.atan2(px * Math.sin(c), rho * Math.cos(c) * Math.cos(lat0) - py * Math.sin(c) * Math.sin(lat0));
      return { lat: (lat * 180) / Math.PI, lon: norm180((lon * 180) / Math.PI) };
    }
    if (view === "map") {
      const cam = mapCam.current;
      const scale = Math.min(w / 360, h / 170) * cam.zoom;
      const lon = cam.lon + (x - w * 0.5) / scale;
      const lat = cam.lat - (y - h * 0.52) / (scale * 1.18);
      if (lat > 85 || lat < -85) return null;
      return { lat, lon: norm180(lon) };
    }
    return null;
  };

  const handlePointerUp = useCallback(
    (e: PointerEvent<HTMLCanvasElement>) => {
      pointersRef.current.delete(e.pointerId);
      if (pinchRef.current.active) {
        if (pointersRef.current.size < 2) {
          pinchRef.current.active = false;
          pinchRef.current.dist = 0;
          const rest = Array.from(pointersRef.current.values())[0];
          if (rest) {
            dragRef.current = { active: true, moved: true, startX: rest.x, startY: rest.y, lastX: rest.x, lastY: rest.y };
          } else {
            dragRef.current.active = false;
          }
        }
        return;
      }
      const wasMoved = dragRef.current.moved;
      dragRef.current.active = false;
      if (wasMoved) return;

      const cvs = canvasRef.current;
      if (!cvs) return;
      const rect = cvs.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const openReadingSheet = () => {
        setRightOpen(true);
        setSummaryOpen(false);
        if (narrow) setLeftOpen(false);
      };

      if (view === "wheel") {
        for (const wp of hitTargetsRef.current.wheelPlanets) {
          if (Math.hypot(x - wp.x, y - wp.y) <= (narrow ? 26 : wp.r)) {
            setSelection({ kind: "planet", planetId: wp.planetId });
            setNgZoomPlanet(wp.planetId);
            openReadingSheet();
            return;
          }
        }
        return;
      }

      // 1. City / paran pins first
      for (const c of hitTargetsRef.current.cities) {
        if (Math.hypot(x - c.x, y - c.y) <= c.r) {
          const city = CITIES.find((k) => k.id === c.id);
          if (city) {
            setSelection({ kind: "place", lat: city.lat, lon: city.lon, label: city.name, cityId: city.id });
            openReadingSheet();
          }
          return;
        }
      }

      // 2. Tap anywhere else: drop a reticle and immediately open its Life & Energies reading
      const geo = screenToLatLon(x, y, rect.width, rect.height);
      if (geo) {
        const latLabel = `${Math.abs(geo.lat).toFixed(2)}°${geo.lat >= 0 ? "N" : "S"}`;
        const lonLabel = `${Math.abs(geo.lon).toFixed(2)}°${geo.lon >= 0 ? "E" : "W"}`;
        setSelection({ kind: "place", lat: geo.lat, lon: geo.lon, label: `Pinned spot · ${latLabel}, ${lonLabel}` });
        openReadingSheet();
      }
    },
    [view, narrow]
  );

  const handlePointerCancel = useCallback((e: PointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current.active = false;
    dragRef.current.active = false;
    dragRef.current.moved = true;
  }, []);

  // Selected entities for Right Reading Panel
  const selectedCity =
    selection.kind === "city"
      ? CITIES.find((c) => c.id === selection.cityId) ?? CITIES[1]
      : selection.kind === "place" && selection.cityId
        ? CITIES.find((c) => c.id === selection.cityId) ?? null
        : null;
  const placeSel = selection.kind === "place" ? selection : null;
  const placeNear = useMemo(
    () => (placeSel ? nearestLinesForPerson(activePerson, placeSel.lat, placeSel.lon, 6) : []),
    [placeSel, activePerson]
  );
  const partnerNear = useMemo(
    () => (placeSel && partnerPerson ? nearestLinesForPerson(partnerPerson, placeSel.lat, placeSel.lon, 4) : []),
    [placeSel, partnerPerson]
  );
  const placeParans = useMemo(
    () => (placeSel ? paransNearLatitudeForPerson(activePerson, placeSel.lat, 1) : []),
    [placeSel, activePerson]
  );
  const placeReading = useMemo(
    () =>
      placeSel
        ? buildPlacementReading(
            placeSel.lat,
            placeSel.lon,
            placeSel.cityId,
            activePerson,
            placeNear,
            placeParans,
            partnerPerson,
            partnerNear
          )
        : null,
    [placeSel, activePerson, placeNear, placeParans, partnerPerson, partnerNear]
  );
  const selectedPlanet =
    selection.kind === "line" || selection.kind === "planet"
      ? activePerson.planets.find((p) => p.id === selection.planetId) ?? activePerson.planets[0]
      : null;

  const handleSaveNewPerson = useCallback(() => {
    const trimmed = newName.trim();
    if (!trimmed) {
      setAddErr("Please enter a name.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
      setAddErr("Use YYYY-MM-DD for birth date.");
      return;
    }
    const tzNum = parseFloat(newTz);
    const preset = BIRTH_CITY_PRESETS[newCityIdx] ?? BIRTH_CITY_PRESETS[0];
    const isCustom = newCityIdx === BIRTH_CITY_PRESETS.length - 1;
    const latNum = isCustom ? parseFloat(newLat) : preset.lat;
    const lonNum = isCustom ? parseFloat(newLon) : preset.lon;
    if (Number.isNaN(latNum) || Number.isNaN(lonNum) || latNum < -85 || latNum > 85 || lonNum < -180 || lonNum > 180) {
      setAddErr("Enter valid latitude (−85 to 85) and longitude (−180 to 180).");
      return;
    }
    const created = createPersonFromBirthData(
      trimmed,
      newDate,
      newTime || "12:00",
      Number.isNaN(tzNum) ? -5 : tzNum,
      isCustom ? `${latNum.toFixed(2)}°, ${lonNum.toFixed(2)}°` : preset.label,
      latNum,
      lonNum,
      newRole
    );
    setPeople((prev: PersonProfile[]) => [...prev, created]);
    setGenSelectedIds((prev: string[]) => (prev.includes(created.id) ? prev : [...prev, created.id]));
    if (view !== "generational") {
      setActivePersonId(created.id);
      setPersonMode("single");
    }
    setAddPersonOpen(false);
    setNewName("");
    setAddErr("");
  }, [newName, newRole, newDate, newTime, newTz, newCityIdx, newLat, newLon, view]);

  const panelGlass: CSSProperties = {
    background: "rgba(9, 14, 34, 0.84)",
    backdropFilter: "blur(14px)",
    border: "1px solid rgba(145, 175, 245, 0.22)",
    borderRadius: 14,
    color: "#EEF2FF",
  };

  const pillBtn = (active: boolean, accent?: string): CSSProperties => ({
    padding: "6px 11px",
    borderRadius: 9,
    border: `1px solid ${active ? (accent ?? "#F5B73B") : "rgba(145, 175, 245, 0.22)"}`,
    background: active ? "rgba(245, 183, 59, 0.16)" : "rgba(15, 22, 50, 0.65)",
    color: active ? "#FFFFFF" : "#B8C4E6",
    fontSize: 12,
    fontWeight: active ? 600 : 500,
    cursor: "pointer",
    fontFamily: theme.font.family,
    transition: "all 120ms ease",
  });

  const actionBtn = (primary?: boolean): CSSProperties => ({
    padding: "7px 11px",
    borderRadius: 9,
    border: primary ? "1px solid rgba(245, 183, 59, 0.7)" : "1px solid rgba(145, 175, 245, 0.25)",
    background: primary ? "rgba(245, 183, 59, 0.22)" : "rgba(20, 30, 66, 0.75)",
    color: primary ? "#FFE4A3" : "#E2E8FF",
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
    fontFamily: theme.font.family,
  });

  const houseShifts = useMemo(
    () => activePerson.planets.filter((p) => p.tropHouse !== p.tropHouseReloc || p.sidHouse !== p.sidHouseReloc),
    [activePerson]
  );

  const relocNearest = useMemo(() => {
    const rows: { planet: PlanetData; type: LineType; reloc: number; natal: number }[] = [];
    for (const p of activePerson.planets) {
      (["MC", "IC", "ASC", "DSC"] as LineType[]).forEach((lt) => {
        if (p.relocMi[lt] < 750 || p.natalCityMi[lt] < 400) {
          rows.push({ planet: p, type: lt, reloc: p.relocMi[lt], natal: p.natalCityMi[lt] });
        }
      });
    }
    return rows.sort((a, b) => a.reloc - b.reloc);
  }, [activePerson]);

  const genMembers = useMemo(
    () => people.filter((p) => genSelectedIds.includes(p.id)),
    [people, genSelectedIds]
  );

  const genReport = useMemo(
    () => analyzeGenerationalPatterns(genMembers, zodiac),
    [genMembers, zodiac]
  );

  const filteredGenEchoes = useMemo(() => {
    if (genEchoFilter === "conj") return genReport.echoes.filter((e) => e.aspectType === "conj");
    if (genEchoFilter === "hard") return genReport.echoes.filter((e) => e.aspectType === "opp" || e.aspectType === "sq");
    if (genEchoFilter === "harmonic") return genReport.echoes.filter((e) => e.aspectType === "trine");
    return genReport.echoes;
  }, [genReport, genEchoFilter]);

  return (
    <div
      data-testid={section === "astrocartography" ? "astrocartography-workspace" : "birthchart-workspace"}
      style={{
        position: "relative",
        width: "100%",
        overflowX: "hidden",
        color: "#EEF2FF",
        fontFamily: theme.font.family,
        userSelect: "none",
      }}
    >
        {needsMapGeometry && mapGeometryError && (
          <div role="alert" style={{ position: "absolute", top: 12, left: 12, right: 12, zIndex: 30, padding: 12, borderRadius: 12, background: "#17102d", color: "#fbf7ff" }}>
            The map could not be loaded.{" "}
            <button type="button" onClick={() => setMapGeometryAttempt((n) => n + 1)}>Try again</button>
          </div>
        )}
      <div style={{ width: "100%", boxSizing: "border-box" }}>
      {/* Minimal Top Header (hidden in unified shell) */}
      {false && !filmMode && (
        <header
          style={{
            display: "flex",
            flexDirection: narrow ? "column" : "row",
            alignItems: narrow ? "flex-start" : "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 14,
            paddingBottom: 14,
            borderBottom: "1px solid rgba(148, 163, 184, 0.16)",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0, maxWidth: "100%" }}>
            <h1 style={{ margin: 0, fontSize: narrow ? 20 : 26, fontWeight: 600, letterSpacing: "-0.02em" }}>
              Astrology &amp; 3D Astrocartography Map
            </h1>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, alignSelf: "flex-start", padding: "5px 11px", borderRadius: 999, backgroundColor: "rgba(245, 185, 66, 0.16)", border: "1px solid rgba(245, 185, 66, 0.45)", maxWidth: "100%" }}>
              <span style={{ width: 8, height: 8, borderRadius: 99, backgroundColor: "#f5b942", display: "inline-block", flex: "0 0 auto" }} />
              <strong style={{ fontSize: 13, color: "#f5b942", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{activePerson.name}</strong>
              <span style={{ fontSize: 11.5, color: "#94a3b8", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {(() => {
                  const sun = activePerson.planets.find((p) => p.id === "Sun");
                  if (!sun) return activePerson.birthLabel;
                  return plain ? signOfLon(sun.tropLon) + " Sun · " + signOfLon(activePerson.natalAngles.tropAsc) + " Rising" : sun.tropStr + " · ASC " + activePerson.natalAngles.tropAscStr;
                })()}
              </span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", maxWidth: "100%" }}>
            <button
              type="button"
              onClick={() => {
                setPeopleOpen((v: boolean) => !v);
                setAddPersonOpen(false);
              }}
              style={{
                cursor: "pointer",
                padding: "9px 14px",
                borderRadius: 999,
                backgroundColor: peopleOpen ? "#f5b942" : "rgba(245, 185, 66, 0.16)",
                border: "1px solid rgba(245, 185, 66, 0.45)",
                color: peopleOpen ? "#070913" : "#f5b942",
                fontWeight: 600,
                fontSize: 13,
                fontFamily: theme.font.family,
              }}
            >
              People ({people.length}) {peopleOpen ? "▲" : "▾"}
            </button>
            <button
              type="button"
              onClick={() => {
                setAddErr("");
                setAddPersonOpen(true);
              }}
              style={{
                cursor: "pointer",
                padding: "9px 12px",
                borderRadius: 999,
                backgroundColor: "rgba(56, 189, 248, 0.15)",
                border: "1px solid rgba(56, 189, 248, 0.48)",
                color: "#38bdf8",
                fontWeight: 600,
                fontSize: 13,
                fontFamily: theme.font.family,
              }}
            >
              + Add Person
            </button>
            <div
              role="group"
              aria-label="Language mode"
              style={{ display: "inline-flex", padding: 3, borderRadius: 999, backgroundColor: "#090d1c", border: "1px solid rgba(148, 163, 184, 0.32)", gap: 2 }}
            >
              {(["plain", "pro"] as LangMode[]).map((mode) => {
                const on = langMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      setLangMode(mode);
                      try {
                        window.localStorage.setItem(ASTRO_MODE_KEY, mode);
                      } catch {
                        // ignore storage errors
                      }
                    }}
                    style={{
                      cursor: "pointer",
                      padding: "7px 12px",
                      borderRadius: 999,
                      border: "none",
                      fontSize: 12.5,
                      fontWeight: 700,
                      fontFamily: theme.font.family,
                      backgroundColor: on ? (mode === "plain" ? "#f5b942" : "#818cf8") : "transparent",
                      color: on ? "#070913" : "#94a3b8",
                    }}
                  >
                    {mode === "plain" ? "Plain English" : "Pro"}
                  </button>
                );
              })}
            </div>
          </div>
        </header>
      )}

      {/* People switcher drawer (handled by unified shell) */}
      {false && !filmMode && peopleOpen && (
        <div
          style={{
            ...panelGlass,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            marginBottom: 14,
            borderColor: "rgba(245, 185, 66, 0.45)",
            maxHeight: narrow ? "70vh" : 560,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 10px 4px", gap: 8 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>People ({people.length})</div>
              <div style={{ fontSize: 10.5, color: "#9AAAD4" }}>
                {personMode === "partnership" && partnerPerson
                  ? `Compare 2: ${activePerson.name} + ${partnerPerson.name}`
                  : `Viewing ${activePerson.name}`}
              </div>
            </div>
            <button
              type="button"
              aria-label="Close people"
              onClick={() => setPeopleOpen(false)}
              style={{ width: 28, height: 28, borderRadius: 14, border: "1px solid rgba(145, 175, 245, 0.35)", background: "rgba(255,255,255,0.08)", color: "#FFFFFF", cursor: "pointer", fontSize: 16 }}
            >
              ×
            </button>
          </div>
          <div style={{ padding: "4px 10px 6px", display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", gap: 6 }}>
              <button type="button" onClick={() => setPersonMode("single")} style={{ ...pillBtn(personMode === "single", "#F5B73B"), padding: "4px 9px", fontSize: 11.5 }}>
                Solo
              </button>
              <button type="button" onClick={() => setPersonMode("partnership")} style={{ ...pillBtn(personMode === "partnership", "#F472B6"), padding: "4px 9px", fontSize: 11.5 }}>
                Compare 2
              </button>
            </div>
            {personMode === "partnership" && partnerPerson && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ display: "flex", gap: 6, alignItems: "stretch" }}>
                  <button
                    type="button"
                    onClick={() => setPartnerSlot("a")}
                    style={{ ...pillBtn(partnerSlot === "a", "#F5B73B"), flex: 1, textAlign: "left", padding: "6px 8px" }}
                  >
                    <div style={{ fontSize: 10, color: "#9AAAD4" }}>Person A</div>
                    <div style={{ fontSize: 12.5, fontWeight: 700 }}>{activePerson.name}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const a = activePerson.id;
                      const b = partnerPerson.id;
                      setActivePersonId(b);
                      setPartnerPersonId(a);
                    }}
                    style={{ ...actionBtn(false), padding: "6px 8px", fontSize: 11.5 }}
                  >
                    Swap
                  </button>
                  <button
                    type="button"
                    onClick={() => setPartnerSlot("b")}
                    style={{ ...pillBtn(partnerSlot === "b", "#F472B6"), flex: 1, textAlign: "left", padding: "6px 8px" }}
                  >
                    <div style={{ fontSize: 10, color: "#9AAAD4" }}>Person B</div>
                    <div style={{ fontSize: 12.5, fontWeight: 700 }}>{partnerPerson.name}</div>
                  </button>
                </div>

                      <div style={{ display: "flex", gap: 5, flexWrap: "wrap", alignItems: "center",  }}>
                        <span style={{ fontSize: 10.5, color: "#9AAAD4", fontWeight: 600 }}>Relationship lens</span>
                        {REL_LENSES.map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setRelLens(id)}
                            style={{ ...pillBtn(relLens === id, "#C084FC"), padding: "3px 8px", fontSize: 11 }}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                <div style={{ fontSize: 10.5, color: "#8FA0CE" }}>
                  Tap Person A or Person B, then tap anyone below to fill that slot. Any two of the {people.length} people can be compared.
                </div>
              </div>
            )}
            <input
              type="text"
              aria-label="Search people"
              placeholder="Search name, role, or birthplace"
              value={peopleQuery}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setPeopleQuery(e.target.value)}
              style={{ padding: "7px 9px", borderRadius: 8, background: "#0F1736", color: "#FFFFFF", border: "1px solid rgba(145,175,245,0.3)", fontSize: 12.5 }}
            />

          </div>
          <div style={{ overflowY: "auto", padding: "0 10px 10px", display: "flex", flexDirection: "column", gap: 5 }}>
            {filteredPeople.length === 0 && (
              <div style={{ fontSize: 12, color: "#9AAAD4", padding: "8px 2px" }}>No one matches that search.</div>
            )}
            {filteredPeople.map((person) => {
              const isA = activePerson.id === person.id;
              const isB = personMode === "partnership" && partnerPerson?.id === person.id;
              return (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => {
                    if (personMode === "partnership" && partnerSlot === "b") {
                      if (person.id === activePerson.id && partnerPerson) {
                        setActivePersonId(partnerPerson.id);
                        setPartnerPersonId(person.id);
                      } else {
                        setPartnerPersonId(person.id);
                      }
                    } else if (personMode === "partnership" && partnerSlot === "a") {
                      if (person.id === partnerPerson?.id) {
                        setPartnerPersonId(activePerson.id);
                        setActivePersonId(person.id);
                      } else {
                        setActivePersonId(person.id);
                      }
                    } else {
                      setActivePersonId(person.id);
                      setPersonMode("single");
                      setPeopleOpen(false);
                    }
                  }}
                  style={{
                    textAlign: "left",
                    borderRadius: 10,
                    border: `1px solid ${isA ? "rgba(245,183,59,0.7)" : isB ? "rgba(244,114,182,0.7)" : "rgba(145,175,245,0.18)"}`,
                    background: isA ? "rgba(245,183,59,0.14)" : isB ? "rgba(244,114,182,0.14)" : "rgba(8, 12, 28, 0.72)",
                    color: "#EEF2FF",
                    padding: "7px 9px",
                    cursor: "pointer",
                    fontFamily: theme.font.family,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                    <span style={{ fontSize: 12.5, fontWeight: 700 }}>{person.name}</span>
                    <span style={{ fontSize: 10, color: "#FFE4A3", border: "1px solid rgba(245,183,59,0.35)", borderRadius: 999, padding: "1px 7px", whiteSpace: "nowrap" }}>
                      {person.role}{isA ? " · A" : ""}{isB ? " · B" : ""}
                    </span>
                  </div>
                  <div style={{ fontSize: 10.5, color: "#9AAAD4", marginTop: 2 }}>{person.birthLabel}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}







      <div style={{ display: relocationOnly ? "none" : "contents" }}>
      {step === 1 && !filmMode && (
        <div style={{ ...panelGlass, padding: narrow ? "12px 14px" : "14px 18px", marginBottom: 12 }}>
          <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#f5b942", fontWeight: 700 }}>
            Step 1 · {plain ? "Where Places Light You Up" : "3D Astrocartography"}
          </div>
          <div style={{ fontSize: narrow ? 15 : 17, fontWeight: 700, marginTop: 3 }}>
            {plain ? activePerson.name + "'s map of places" : activePerson.name + " · Astrocartography (ACG) lines in mundo"}
          </div>
          <div style={{ fontSize: 12.5, color: "#B8C4E6", marginTop: 5, lineHeight: 1.5 }}>
            {plain
              ? "Spin and zoom the globe, then tap any city, line, or spot to read what that place brings out. Each colored line is where one planet was rising, setting, overhead, or underfoot at birth."
              : "Drag to rotate, pinch or scroll to zoom, and tap any city pin, planetary line, or coordinate for its Life & Energies reading. Lines are identical in Tropical and Vedic (RA/Dec in mundo)."}
          </div>
        </div>
      )}

      {step === 2 && !filmMode && (() => {
        const sun = activePerson.planets.find((p) => p.id === "Sun");
        const moon = activePerson.planets.find((p) => p.id === "Moon");
        const node = activePerson.planets.find((p) => p.id === "Nodes");
        const rows: { label: string; plainLabel: string; trop: string; sid: string; note: string }[] = [];
        if (sun) rows.push({ label: "Sun", plainLabel: "Sun · Core Self", trop: sun.tropStr, sid: sun.sidStr, note: sun.theme });
        if (moon) rows.push({ label: "Moon", plainLabel: "Moon · Feelings", trop: moon.tropStr, sid: moon.sidStr, note: moon.theme });
        rows.push({ label: "Ascendant (Rising)", plainLabel: "Rising · How You Come Across", trop: activePerson.natalAngles.tropAscStr, sid: activePerson.natalAngles.sidAscStr, note: "Your rising sign shapes first impressions and how you meet the world." });
        if (node) rows.push({ label: "North Node", plainLabel: "North Node · Life Direction", trop: node.tropStr, sid: node.sidStr, note: node.theme });
        const agree = rows.filter((r) => r.trop.split(" ")[0] === r.sid.split(" ")[0]);
        const differ = rows.filter((r) => r.trop.split(" ")[0] !== r.sid.split(" ")[0]);
        return (
          <div style={{ ...panelGlass, padding: narrow ? 14 : 18, marginBottom: 12, borderColor: "rgba(245, 185, 66, 0.45)" }}>
            <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#f5b942", fontWeight: 700 }}>
              {plain ? "30-Second Snapshot · Who You Are" : "30-Second Snapshot · Natal Signature (Tropical + Vedic Lahiri)"}
            </div>
            <div data-ng-heading="1" style={{ fontSize: narrow ? 18 : 21, fontWeight: 700, marginTop: 3 }}>{activePerson.name}</div>
            <div style={{ fontSize: 12, color: "#9AAAD4", marginTop: 2 }}>{activePerson.birthLabel}</div>
            <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr 1fr" : "repeat(4, minmax(0, 1fr))", gap: 8, marginTop: 12 }}>
              {rows.map((r) => {
                const same = r.trop.split(" ")[0] === r.sid.split(" ")[0];
                return (
                  <div key={r.label} style={{ padding: 10, borderRadius: 10, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(145,175,245,0.16)", minWidth: 0 }}>
                    <div style={{ fontSize: 10.5, color: "#f5b942", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em" }}>{plain ? r.plainLabel : r.label}</div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 4 }}>{r.trop}</div>
                    <div style={{ fontSize: 10.5, color: "#F5B73B", marginTop: 1 }}>Tropical</div>
                    <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4, color: "#D1FAE5" }}>{r.sid}</div>
                    <div style={{ fontSize: 10.5, color: "#34D399", marginTop: 1 }}>Vedic (Lahiri)</div>
                    {plain && (
                      <div style={{ fontSize: 11.5, color: "#C5D0F0", marginTop: 6, lineHeight: 1.4 }}>
                        {SIGN_PLAIN[r.trop.split(" ")[0]] ?? ""}{same ? "" : " / " + (SIGN_PLAIN[r.sid.split(" ")[0]] ?? "")}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div style={{ marginTop: 12, padding: 12, borderRadius: 10, background: "rgba(92, 225, 230, 0.07)", border: "1px solid rgba(92, 225, 230, 0.28)" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#5CE1E6", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                {plain ? "Double-Check: Western + Vedic" : "Tropical + Vedic Cross-Check · Confidence"}
              </div>
              <div style={{ fontSize: 12.5, color: "#D6DFF8", marginTop: 5, lineHeight: 1.5 }}>
                {agree.length > 0
                  ? (plain ? "Both systems agree on " : "Same sign in both systems: ") + agree.map((r) => r.label + " in " + r.trop.split(" ")[0]).join(", ") + (plain ? ". When both agree, you can trust that theme most." : " — higher-confidence themes.")
                  : (plain ? "The two systems describe these points from different angles." : "No shared signs among the core four.")}
                {differ.length > 0 && (
                  " " + (plain ? "They differ on " : "Sign shift between systems: ") + differ.map((r) => r.label + " (" + r.trop.split(" ")[0] + " Tropical, " + r.sid.split(" ")[0] + " Vedic)").join(", ") + (plain ? ", so read both sides as two layers of the same person." : ".")
                )}
              </div>
            </div>
          </div>
        );
      })()}



      {step === 2 && !filmMode && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
          <div style={{ fontSize: 13, fontWeight: 700 }}>{plain ? "Your Birth Chart Wheel" : "Natal Wheel · Tropical / Vedic (Lahiri)"}</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {([["tropical", "Tropical"], ["vedic", "Vedic (Lahiri)"], ["both", "Both"]] as [ZodiacMode, string][]).map(([z, lbl]) => (
              <button key={z} type="button" onClick={() => setZodiac(z)} style={{ ...pillBtn(zodiac === z, "#5CE1E6"), padding: "4px 9px", fontSize: 11.5 }}>{lbl}</button>
            ))}
            <button type="button" onClick={() => setLeftOpen((v: boolean) => !v)} style={{ ...pillBtn(leftOpen), padding: "4px 9px", fontSize: 11.5 }}>Layers</button>
            <button type="button" onClick={() => setRightOpen((v: boolean) => !v)} style={{ ...pillBtn(rightOpen), padding: "4px 9px", fontSize: 11.5 }}>Reading</button>
          </div>
        </div>
      )}
      {/* Interactive Canvas Viewport (3D Globe / 2D Map / Birth Chart Wheel) */}
      {(step === 1 || step === 2) && (
        <div
          data-stage={step === 2 ? "wheel" : "globe"}
          style={{
            position: "relative",
            width: "100%",
            height: filmMode ? "100vh" : step === 2 ? (narrow ? 430 : 640) : narrow ? 440 : 620,
            borderRadius: 16,
            overflow: "hidden",
            border: "1px solid rgba(148, 163, 184, 0.18)",
            marginBottom: 12,
          }}
        >
        <div ref={containerRef} style={{ position: "absolute", inset: 0 }}>
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            style={{
              width: "100%",
              height: "100%",
              display: "block",
              cursor: view === "wheel" ? "pointer" : "grab",
              touchAction: "none",
            }}
          />
        </div>
      {/* Floating zoom controls */}
      {!filmMode && (view === "globe" || view === "map") && (
        <div
          style={{
            position: "absolute",
            right: 10,
            bottom: 12,
            zIndex: 22,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          {(
            [
              ["+", "Zoom in", 1.45],
              ["−", "Zoom out", 1 / 1.45],
            ] as [string, string, number][]
          ).map(([label, aria, factor]) => (
            <button
              key={label}
              type="button"
              aria-label={aria}
              onClick={() => {
                if (view === "globe") {
                  globeCam.current.targetZoom = Math.max(0.6, Math.min(6.0, globeCam.current.targetZoom * factor));
                } else {
                  mapCam.current.targetZoom = Math.max(1, Math.min(12.0, mapCam.current.targetZoom * factor));
                }
              }}
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                border: "1px solid rgba(245, 183, 59, 0.55)",
                background: "rgba(9, 14, 34, 0.88)",
                color: "#FFE4A3",
                fontSize: 22,
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 0 14px rgba(245, 183, 59, 0.18)",
              }}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            aria-label="Reset zoom"
            onClick={() => {
              if (view === "globe") {
                globeCam.current.targetLat = 29.5;
                globeCam.current.targetLon = -85.0;
                globeCam.current.targetZoom = 1.28;
              } else {
                mapCam.current.targetLat = 31.5;
                mapCam.current.targetLon = -86.0;
                mapCam.current.targetZoom = 3.4;
              }
              setAutoSpin(false);
            }}
            style={{
              width: 42,
              height: 32,
              borderRadius: 16,
              border: "1px solid rgba(145, 175, 245, 0.4)",
              background: "rgba(9, 14, 34, 0.88)",
              color: "#E2E8FF",
              fontSize: 10.5,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Reset
          </button>
        </div>
      )}
        {ngZoomPlanet && !filmMode && (
          <ViewBoundary><Suspense fallback={<ViewLoading />}><LazyNebulaPlanetZoom person={activePerson} planetId={ngZoomPlanet} plain={plain} onClose={() => setNgZoomPlanet(null)} /></Suspense></ViewBoundary>
        )}

        </div>
      )}

      {step === 1 && !filmMode && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
          <button type="button" onClick={() => setView("globe")} style={{ ...pillBtn(view === "globe"), padding: "6px 10px", fontSize: 12 }}>3D Globe</button>
          <button type="button" onClick={() => setView("map")} style={{ ...pillBtn(view === "map"), padding: "6px 10px", fontSize: 12 }}>US &amp; World Map</button>
          <button type="button" onClick={() => setLeftOpen((v: boolean) => !v)} style={{ ...pillBtn(leftOpen), padding: "6px 10px", fontSize: 12 }}>{plain ? "Map Layers" : "Layers"}</button>
          <button type="button" onClick={() => setRightOpen((v: boolean) => !v)} style={{ ...pillBtn(rightOpen), padding: "6px 10px", fontSize: 12 }}>Reading</button>
          <button type="button" onClick={handleFocusNyc} style={{ ...actionBtn(true), padding: "6px 10px", fontSize: 12 }}>Focus New York, NY</button>
          <button type="button" onClick={handleFocusSf} style={{ ...actionBtn(false), padding: "6px 10px", fontSize: 12 }}>Focus San Francisco, CA</button>
          {view === "map" && (
            <button type="button" onClick={handleFocusUSFlorida} style={{ ...actionBtn(false), padding: "6px 10px", fontSize: 12 }}>US &amp; Florida</button>
          )}
          <button type="button" onClick={handleWorldOverview} style={{ ...actionBtn(false), padding: "6px 10px", fontSize: 12 }}>World Overview</button>
          <button type="button" onClick={() => setPulseActive((v: boolean) => !v)} style={{ ...pillBtn(pulseActive, "#5CE1E6"), padding: "6px 10px", fontSize: 12 }}>
            {pulseActive ? "Pulsing Lines" : "Pulse Power Lines"}
          </button>
          <button type="button" onClick={() => setFilmMode(true)} style={{ ...actionBtn(false), padding: "6px 10px", fontSize: 12 }}>Hide UI (Film Mode)</button>
        </div>
      )}

      {step === 1 && !filmMode && (
        <div style={{ ...panelGlass, padding: "10px 12px", marginBottom: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#9AAAD4", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 6 }}>
            {plain ? "What the lines mean" : "Line Angles Legend"}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr 1fr" : "repeat(4, minmax(0, 1fr))", gap: 6 }}>
            {(["MC", "IC", "ASC", "DSC"] as LineType[]).map((lt) => (
              <div key={lt} style={{ padding: "7px 9px", borderRadius: 9, background: "rgba(255,255,255,0.035)", border: "1px solid rgba(145,175,245,0.16)", minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700 }}>{plain ? PLAIN_LINE[lt] : LINE_TYPE_META[lt].label}</div>
                <div style={{ fontSize: 10.5, color: "#9AAAD4", marginTop: 2 }}>
                  {plain ? lt + " · " + LINE_TYPE_META[lt].label.split(" · ")[1] : LINE_TYPE_META[lt].desc.split(":")[0]}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {step === 2 && !filmMode && (() => {
        const aspects = activeAspects;
        const edges = buildGrowthEdges(activePerson, aspects);
        const nn = activePerson.planets.find((p) => p.id === "Nodes");
        const card = (id: string, title: string, preview: string, body: ReactNode) => {
          const open = !!deepOpen[id];
          return (
            <div key={id} style={{ ...panelGlass, overflow: "hidden" }}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setDeepOpen((prev: Record<string, boolean>) => ({ ...prev, [id]: !prev[id] }))}
                style={{ width: "100%", textAlign: "left", cursor: "pointer", background: "transparent", border: "none", color: "#EEF2FF", padding: narrow ? "12px 14px" : "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, fontFamily: theme.font.family }}
              >
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: "block", fontSize: 14.5, fontWeight: 700 }}>{title}</span>
                  <span style={{ display: "block", fontSize: 12, color: "#9AAAD4", marginTop: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{preview}</span>
                </span>
                <span style={{ color: "#f5b942", fontSize: 16, flexShrink: 0 }}>{open ? "▲" : "▼"}</span>
              </button>
              {open && <div style={{ padding: narrow ? "0 12px 14px" : "0 18px 18px" }}>{body}</div>}
            </div>
          );
        };
        const sun = activePerson.planets.find((p) => p.id === "Sun");
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 14 }}>
            <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#f5b942", fontWeight: 700 }}>Go Deeper</div>
            {card(
              "placements",
              plain ? "Planets, Signs & Life Areas (Western & Vedic)" : "Planetary Placements & Houses (Tropical & Vedic)",
              activePerson.planets.length + " bodies · " + (sun ? "Sun " + sun.tropStr + " / Vedic " + sun.sidStr : ""),
              <>
              {narrow && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {activePerson.planets.map((p) => {
                    const td = dignityOf(p.id, signOfLon(p.tropLon));
                    const sd = dignityOf(p.id, signOfLon(p.sidLon));
                    return (
                      <div key={"mp-" + p.id} style={{ padding: 10, borderRadius: 10, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(145,175,245,0.14)" }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: p.color }}>{p.glyph} {p.name}{p.retro ? " ℞" : ""}{plain && PLAIN_PLANET[p.id] ? <span style={{ color: "#9AAAD4", fontWeight: 500, fontSize: 11.5 }}> · {PLAIN_PLANET[p.id]}</span> : null}</div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 6 }}>
                          <div>
                            <div style={{ fontSize: 10.5, color: "#F5B73B", fontWeight: 700 }}>TROPICAL</div>
                            <div style={{ fontSize: 12.5, fontWeight: 600 }}>{p.tropStr}</div>
                            <div style={{ fontSize: 11.5, color: "#C5D0F0" }}>{plain ? "Life area " : "House "}{p.tropHouse}{plain ? " · " + (HOUSE_PLAIN[p.tropHouse] ?? "") : ""}</div>
                            {!plain && td && <div style={{ fontSize: 11, color: "#9AAAD4" }}>{td}</div>}
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, color: "#34D399", fontWeight: 700 }}>VEDIC (LAHIRI)</div>
                            <div style={{ fontSize: 12.5, fontWeight: 600 }}>{p.sidStr}</div>
                            <div style={{ fontSize: 11.5, color: "#C5D0F0" }}>{plain ? "Life area " : "House "}{p.sidHouse}{plain ? " · " + (HOUSE_PLAIN[p.sidHouse] ?? "") : ""}</div>
                            {!plain && sd && <div style={{ fontSize: 11, color: "#9AAAD4" }}>{sd}</div>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {nn && (
                    <div style={{ padding: 10, borderRadius: 10, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(145,175,245,0.14)" }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#D97706" }}>☋ South Node{plain ? <span style={{ color: "#9AAAD4", fontWeight: 500, fontSize: 11.5 }}> · familiar past patterns</span> : null}</div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 6 }}>
                        <div>
                          <div style={{ fontSize: 10.5, color: "#F5B73B", fontWeight: 700 }}>TROPICAL</div>
                          <div style={{ fontSize: 12.5, fontWeight: 600 }}>{fmtZodiacDeg(nn.tropLon + 180)}</div>
                          <div style={{ fontSize: 11.5, color: "#C5D0F0" }}>{plain ? "Life area " : "House "}{((nn.tropHouse + 5) % 12) + 1}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 10.5, color: "#34D399", fontWeight: 700 }}>VEDIC (LAHIRI)</div>
                          <div style={{ fontSize: 12.5, fontWeight: 600 }}>{fmtZodiacDeg(nn.sidLon + 180)}</div>
                          <div style={{ fontSize: 11.5, color: "#C5D0F0" }}>{plain ? "Life area " : "House "}{((nn.sidHouse + 5) % 12) + 1}{plain ? "" : " · Ketu"}</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
              <div style={{ overflowX: "auto", display: narrow ? "none" : "block" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead>
                    <tr style={{ color: "#9AAAD4", textAlign: "left" }}>
                      <th style={{ padding: "6px 6px" }}>Planet</th>
                      <th style={{ padding: "6px 6px", color: "#F5B73B" }}>Tropical</th>
                      <th style={{ padding: "6px 6px" }}>{plain ? "Life Area" : "House"}</th>
                      <th style={{ padding: "6px 6px", color: "#34D399" }}>Vedic (Lahiri)</th>
                      <th style={{ padding: "6px 6px" }}>{plain ? "Life Area" : "House"}</th>
                      {!plain && <th style={{ padding: "6px 6px" }}>Dignity (Trop / Vedic)</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {activePerson.planets.map((p) => {
                      const td = dignityOf(p.id, signOfLon(p.tropLon));
                      const sd = dignityOf(p.id, signOfLon(p.sidLon));
                      return (
                        <tr key={p.id} style={{ borderTop: "1px solid rgba(145,175,245,0.12)", verticalAlign: "top" }}>
                          <td style={{ padding: "7px 6px", color: p.color, fontWeight: 700, whiteSpace: "nowrap" }}>
                            {p.glyph} {p.name}{p.retro ? " ℞" : ""}
                            {plain && <div style={{ fontSize: 10.5, color: "#9AAAD4", fontWeight: 500 }}>{PLAIN_PLANET[p.id] ?? ""}</div>}
                          </td>
                          <td style={{ padding: "7px 6px", whiteSpace: "nowrap" }}>{p.tropStr}</td>
                          <td style={{ padding: "7px 6px" }}>H{p.tropHouse}{plain ? " · " + (HOUSE_PLAIN[p.tropHouse] ?? "") : ""}</td>
                          <td style={{ padding: "7px 6px", whiteSpace: "nowrap" }}>{p.sidStr}</td>
                          <td style={{ padding: "7px 6px" }}>H{p.sidHouse}{plain ? " · " + (HOUSE_PLAIN[p.sidHouse] ?? "") : ""}</td>
                          {!plain && <td style={{ padding: "7px 6px" }}>{td ?? "—"} / {sd ?? "—"}</td>}
                        </tr>
                      );
                    })}
                    {nn && (
                      <tr style={{ borderTop: "1px solid rgba(145,175,245,0.12)" }}>
                        <td style={{ padding: "7px 6px", color: "#D97706", fontWeight: 700 }}>☋ South Node</td>
                        <td style={{ padding: "7px 6px" }}>{fmtZodiacDeg(nn.tropLon + 180)}</td>
                        <td style={{ padding: "7px 6px" }}>H{((nn.tropHouse + 5) % 12) + 1}</td>
                        <td style={{ padding: "7px 6px" }}>{fmtZodiacDeg(nn.sidLon + 180)}</td>
                        <td style={{ padding: "7px 6px" }}>H{((nn.sidHouse + 5) % 12) + 1}</td>
                        {!plain && <td style={{ padding: "7px 6px" }}>Ketu</td>}
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
                <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr" : "1fr 1fr", gap: 8, marginTop: 12 }}>
                  {activePerson.planets.map((p) => (
                    <div key={"m-" + p.id} style={{ padding: 10, borderRadius: 10, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(145,175,245,0.14)" }}>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: p.color }}>{p.glyph} {p.name} · {p.theme}</div>
                      <div style={{ fontSize: 12, color: "#D6DFF8", marginTop: 4, lineHeight: 1.45 }}><strong style={{ color: "#F5B73B" }}>Tropical:</strong> {p.tropMeaning}</div>
                      <div style={{ fontSize: 12, color: "#D6DFF8", marginTop: 3, lineHeight: 1.45 }}><strong style={{ color: "#34D399" }}>Vedic (Lahiri):</strong> {p.vedicMeaning}</div>
                    </div>
                  ))}
                </div>
              </>
            )}
            {card(
              "aspects",
              plain ? "How Your Planets Talk to Each Other" : "Key Aspects & Life Themes",
              aspects.length + " natal aspects · " + aspects.filter((a) => a.type === "Trine" || a.type === "Sextile").length + (plain ? " easy, " : " harmonious, ") + aspects.filter((a) => a.type === "Square" || a.type === "Opposition").length + (plain ? " growth" : " challenging"),
              <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr" : "repeat(2, minmax(0, 1fr))", gap: 8 }}>
                {aspects.map((a) => {
                  const key = "natal-" + a.a + "-" + a.b + "-" + a.type;
                  const open = !!openConn[key];
                  const themePair = pairTheme(a.a, a.b);
                  const dyn = ASPECT_DYNAMIC[a.type];
                  const strength = orbStrength(a.orb);
                  const aa = archetypeOf(a.a);
                  const bb = archetypeOf(a.b);
                  return (
                    <div key={key} style={{ borderRadius: 10, background: open ? "rgba(245,183,59,0.06)" : "rgba(255,255,255,0.03)", border: "1px solid " + (open ? "rgba(245,183,59,0.45)" : "rgba(145,175,245,0.14)"), alignSelf: "start", minWidth: 0 }}>
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setOpenConn((prev: Record<string, boolean>) => ({ ...prev, [key]: !prev[key] }))}
                        style={{ width: "100%", textAlign: "left", cursor: "pointer", background: "transparent", border: "none", color: "#EEF2FF", padding: 10, fontFamily: theme.font.family, boxSizing: "border-box" }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 6, alignItems: "center" }}>
                          <span style={{ fontSize: 13, fontWeight: 700 }}>{a.a} {ASPECT_GLYPH[a.type]} {a.b}</span>
                          <span style={{ fontSize: 10.5, color: "#FFE4A3", border: "1px solid rgba(245,183,59,0.4)", borderRadius: 999, padding: "1px 7px", whiteSpace: "nowrap" }}>
                            {plainAspectLabel(a.type, plain)}{plain ? "" : " · " + a.orb.toFixed(2) + "°"}
                          </span>
                        </div>
                        <div style={{ fontSize: 11.5, color: "#9AAAD4", marginTop: 4 }}>
                          {plain ? a.type + " · orb " + a.orb.toFixed(2) + "° · " : "Orb " + a.orb.toFixed(2) + "° · "}
                          {(PLAIN_PLANET[a.a] ?? a.a) + " meets " + (PLAIN_PLANET[a.b] ?? a.b)}
                        </div>
                        <div style={{ fontSize: 11, color: "#f5b942", marginTop: 5, fontWeight: 600 }}>{open ? "Hide ▾" : "Tap for deeper reading ▸"}</div>
                      </button>
                      {open && (
                        <div style={{ padding: "0 10px 11px", display: "flex", flexDirection: "column", gap: 7 }}>
                          <span style={{ alignSelf: "flex-start", fontSize: 10.5, fontWeight: 700, color: strength.color, border: "1px solid " + strength.color + "88", borderRadius: 999, padding: "1px 7px" }}>
                            {plain ? strength.plain.replace(" between you", " in your chart") : strength.label} · {a.orb.toFixed(2)}°
                          </span>
                          <div style={{ fontSize: 12.5, color: "#E6ECFF", lineHeight: 1.5 }}>
                            {plain ? "Inside " + activePerson.name + "'s own chart, " + themePair.plain + "." : a.a + " " + a.type.toLowerCase() + " " + a.b + " (orb " + a.orb.toFixed(2) + "°): " + themePair.pro + "."}
                          </div>
                          <div style={{ fontSize: 12, color: "#D6DFF8", lineHeight: 1.5 }}>
                            <strong style={{ color: "#f5b942" }}>{plain ? "How this aspect works: " : "Aspect dynamic: "}</strong>{plain ? dyn.plain.replace("between you", "within you") : dyn.pro}
                          </div>
                          <div style={{ fontSize: 12, color: "#D6DFF8", lineHeight: 1.5 }}>
                            {plain
                              ? "Your " + a.a + " (" + aa.plain + ") brings " + aa.gives + ", while your " + a.b + " (" + bb.plain + ") wants " + bb.needs + "."
                              : a.a + " signifies " + aa.pro + "; " + a.b + " signifies " + bb.pro + "."}
                          </div>
                          <div style={{ fontSize: 12, color: "#D1FAE5", lineHeight: 1.5 }}>
                            <strong>Best way to use it: </strong>{dyn.best.replace("you both care about", "you care about").replace("between you", "in you")} {aa.best}
                          </div>
                          <div style={{ fontSize: 12, color: "#FDA4AF", lineHeight: 1.5 }}>
                            <strong>Watch-Out: </strong>{dyn.watch} {bb.watch}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {card(
              "edges",
              plain ? "Growth Edges & Challenges" : "Growth Edges & Disadvantage Placements",
              edges.length + (plain ? " growth edges · tap to see each one with a constructive next step" : " challenging placements (debility, houses 6/8/12, retrograde, hard aspects)"),
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {edges.map((e) => (
                  <div key={e.key} style={{ padding: 11, borderRadius: 10, background: "rgba(251, 113, 133, 0.06)", border: "1px solid rgba(251, 113, 133, 0.28)" }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#FDA4AF" }}>{plain ? e.plainTitle : e.title}</div>
                    {plain && <div style={{ fontSize: 11, color: "#9AAAD4", marginTop: 2 }}>{e.title}</div>}
                    <div style={{ fontSize: 12, color: "#D6DFF8", marginTop: 4, lineHeight: 1.45 }}>{e.detail}</div>
                    <div style={{ fontSize: 12, color: "#FFE4A3", marginTop: 4, lineHeight: 1.45 }}><strong>{plain ? "Try this: " : "Constructive guidance: "}</strong>{e.guidance}</div>
                  </div>
                ))}
              </div>
            )}
            {card(
              "relocation",
              plain ? "Relocation Preview: What Changes" : "Relocation Comparison",
              plain ? "How your chart angles and houses shift from your Birth City to New York, NY" : "Relocated angles, house shifts & nearest lines · Tropical & Vedic",
              <div style={{ fontSize: 12.5, color: "#B8C4E6", lineHeight: 1.5 }}>The full relocation comparison opens right below this card.</div>
            )}
          </div>
        );
      })()}
      </div>
      {/* Relocation Comparison View */}
      {step === 2 && deepOpen.relocation && (
        <div
          style={{
            position: "relative",
            padding: "4px 0 8px",
            background: "radial-gradient(circle at 50% 10%, #131D42 0%, #070B1C 60%, #040611 100%)",
          }}
        >
          <div style={{ maxWidth: 1060, margin: "0 auto", display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ ...panelGlass, padding: 20 }}>
              <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#F5B73B", fontWeight: 600 }}>
                Relocation Comparison · Tropical & Vedic (Lahiri)
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>
                Birth City → New York, NY
              </div>
              <div style={{ fontSize: 13, color: "#B8C4E6", marginTop: 6, lineHeight: 1.5 }}>
                Your planetary zodiac signs never change when you relocate, but shifting ~6° east and ~8.4° south rotates your local horizon and meridian—moving your Tropical Midheaven into Sagittarius, bringing the Sun within 1°45&apos; of your Descendant, and lifting Saturn out of House 1 into House 12.
              </div>
            </div>

            {/* Angle Comparison Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 14 }}>
              <div style={{ ...panelGlass, padding: 18 }}>
                <div style={{ fontSize: 12, color: "#C084FC", fontWeight: 600 }}>NATAL · BIRTH CITY</div>
                <div style={{ fontSize: 11, color: "#8FA0CE", marginTop: 2 }}>34°30&apos;N, 87°44&apos;W · Pluto MC (118.5 mi)</div>
                <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div style={{ padding: 10, borderRadius: 10, background: "rgba(255,255,255,0.04)" }}>
                    <div style={{ fontSize: 10.5, color: "#F5B73B", fontWeight: 600 }}>TROPICAL ASC</div>
                    <div style={{ fontSize: 15, fontWeight: 700, marginTop: 3 }}>{activePerson.natalAngles.tropAscStr}</div>
                    <div style={{ fontSize: 10.5, color: "#F5B73B", fontWeight: 600, marginTop: 8 }}>TROPICAL MC</div>
                    <div style={{ fontSize: 15, fontWeight: 700, marginTop: 3 }}>{activePerson.natalAngles.tropMcStr}</div>
                  </div>
                  <div style={{ padding: 10, borderRadius: 10, background: "rgba(255,255,255,0.04)" }}>
                    <div style={{ fontSize: 10.5, color: "#34D399", fontWeight: 600 }}>VEDIC (LAHIRI) ASC</div>
                    <div style={{ fontSize: 15, fontWeight: 700, marginTop: 3 }}>{activePerson.natalAngles.sidAscStr}</div>
                    <div style={{ fontSize: 10.5, color: "#34D399", fontWeight: 600, marginTop: 8 }}>VEDIC (LAHIRI) MC</div>
                    <div style={{ fontSize: 15, fontWeight: 700, marginTop: 3 }}>{activePerson.natalAngles.sidMcStr}</div>
                  </div>
                </div>
              </div>

              <div style={{ ...panelGlass, padding: 18, borderColor: "rgba(245, 183, 59, 0.45)" }}>
                <div style={{ fontSize: 12, color: "#F5B73B", fontWeight: 600 }}>RELOCATED · NEW YORK, NY</div>
                <div style={{ fontSize: 11, color: "#8FA0CE", marginTop: 2 }}>26°09&apos;N, 81°48&apos;W · Sun DSC (85.5 mi) · Moon ASC (166.7 mi)</div>
                <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div style={{ padding: 10, borderRadius: 10, background: "rgba(245, 183, 59, 0.08)" }}>
                    <div style={{ fontSize: 10.5, color: "#F5B73B", fontWeight: 600 }}>TROPICAL ASC (+11°31&apos;)</div>
                    <div style={{ fontSize: 15, fontWeight: 700, marginTop: 3 }}>{activePerson.relocAngles.tropAscStr}</div>
                    <div style={{ fontSize: 10.5, color: "#F5B73B", fontWeight: 600, marginTop: 8 }}>TROPICAL MC (SIGN SHIFT!)</div>
                    <div style={{ fontSize: 15, fontWeight: 700, marginTop: 3, color: "#FFE4A3" }}>{activePerson.relocAngles.tropMcStr}</div>
                  </div>
                  <div style={{ padding: 10, borderRadius: 10, background: "rgba(52, 211, 153, 0.08)" }}>
                    <div style={{ fontSize: 10.5, color: "#34D399", fontWeight: 600 }}>VEDIC ASC (+11°30&apos;)</div>
                    <div style={{ fontSize: 15, fontWeight: 700, marginTop: 3 }}>{activePerson.relocAngles.sidAscStr}</div>
                    <div style={{ fontSize: 10.5, color: "#34D399", fontWeight: 600, marginTop: 8 }}>VEDIC MC (+5°43&apos;)</div>
                    <div style={{ fontSize: 15, fontWeight: 700, marginTop: 3 }}>{activePerson.relocAngles.sidMcStr}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Key House Shifts */}
            <div style={{ ...panelGlass, padding: 18 }}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>Key House Shifts in New York, NY (Both Systems)</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
                {houseShifts.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      padding: 13,
                      borderRadius: 11,
                      background: "rgba(255,255,255,0.035)",
                      border: "1px solid rgba(145, 175, 245, 0.16)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <span style={{ fontWeight: 700, color: p.color, fontSize: 14 }}>
                        {p.glyph} {p.name}
                      </span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: "#FFE4A3" }}>
                        House {p.tropHouse} → House {p.tropHouseReloc}
                      </span>
                    </div>
                    <div style={{ fontSize: 11.5, color: "#9AAAD4", marginTop: 5 }}>
                      Trop: {p.tropStr} · Vedic: {p.sidStr}
                    </div>
                    <div style={{ fontSize: 12, color: "#D6DFF8", marginTop: 6, lineHeight: 1.45 }}>
                      {p.tropMeaning}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Closest Lines Table */}
            <div style={{ ...panelGlass, padding: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                <div style={{ fontSize: 14, fontWeight: 700 }}>Distance to Nearest Planetary Lines (Exact Great-Circle Miles)</div>
                <button type="button" onClick={handleFocusNyc} style={actionBtn(true)}>
                  View New York on 3D Globe
                </button>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid rgba(145,175,245,0.2)", textAlign: "left", color: "#9AAAD4" }}>
                      <th style={{ padding: "8px 6px" }}>Planetary Line</th>
                      <th style={{ padding: "8px 6px" }}>New York, NY</th>
                      <th style={{ padding: "8px 6px" }}>Birth City</th>
                      <th style={{ padding: "8px 6px" }}>Tropical / Vedic Sign</th>
                    </tr>
                  </thead>
                  <tbody>
                    {relocNearest.map((row) => (
                      <tr
                        key={`${row.planet.id}-${row.type}`}
                        onClick={() => {
                          setSelection({ kind: "line", planetId: row.planet.id, lineType: row.type });
                          setView("map");
                          focusLocation(29.0, -84.0, 1.5, 4.2);
                        }}
                        style={{
                          borderBottom: "1px solid rgba(145,175,245,0.1)",
                          cursor: "pointer",
                        }}
                      >
                        <td style={{ padding: "8px 6px", fontWeight: 600, color: row.planet.color }}>
                          {row.planet.glyph} {row.planet.name} {row.type}
                        </td>
                        <td style={{ padding: "8px 6px", fontWeight: row.reloc < 220 ? 700 : 400, color: row.reloc < 220 ? "#FFE4A3" : "#D6DFF8" }}>
                          {row.reloc.toFixed(1)} mi
                        </td>
                        <td style={{ padding: "8px 6px", fontWeight: row.natal < 250 ? 700 : 400, color: row.natal < 250 ? "#E4C4FF" : "#B8C4E6" }}>
                          {row.natal.toFixed(1)} mi
                        </td>
                        <td style={{ padding: "8px 6px", color: "#9AAAD4" }}>
                          {row.planet.tropStr} / {row.planet.sidStr}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {step === 3 && !filmMode && (() => {
        const b = people.find((p) => p.id === partnerPersonId && p.id !== activePerson.id) ?? people.find((p) => p.id !== activePerson.id) ?? null;
        const lensOptions: [RelLens, string][] = [
          ["romantic", "Romantic / Partner"],
          ["family", "Family"],
          ["friend", "Friend"],
          ["work", "Work"],
          ["general", "General"],
        ];
        const synTrop = b ? computeSynastry(activePerson, b, "tropical") : [];
        const synVedic = b ? computeSynastry(activePerson, b, "vedic") : [];
        const easy = synTrop.filter((h) => h.type === "Trine" || h.type === "Sextile" || h.type === "Conjunction").length;
        const grow = synTrop.filter((h) => h.type === "Square" || h.type === "Opposition").length;
        const shared = b
          ? CITIES.filter((c) => c.role !== "paran").map((city) => {
              const ca = classifyCity(city, activePerson, null);
              const cb = classifyCity(city, b, null);
              return { city, ca, cb, both: ca.score + cb.score };
            }).sort((x, y) => y.both - x.both)
          : [];
        const sunA = activePerson.planets.find((p) => p.id === "Sun");
        const sunB = b?.planets.find((p) => p.id === "Sun");
        const moonA = activePerson.planets.find((p) => p.id === "Moon");
        const moonB = b?.planets.find((p) => p.id === "Moon");
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {compareFromFamily && (
              <button type="button" onClick={() => goStep(4)} style={{ alignSelf: "flex-start", cursor: "pointer", padding: "8px 14px", borderRadius: 999, background: "rgba(245,185,66,0.16)", border: "1px solid rgba(245,185,66,0.45)", color: "#f5b942", fontWeight: 700, fontSize: 13, fontFamily: theme.font.family }}>
                ← Back to Family
              </button>
            )}
            <div style={{ ...panelGlass, padding: narrow ? 14 : 18 }}>
              <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#f5b942", fontWeight: 700 }}>Step 3 · Compare Any Two People</div>
              <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr" : "1fr 1fr", gap: 10, marginTop: 10 }}>
                <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 11.5, color: "#9AAAD4" }}>
                  Person A
                  <select
                    aria-label="Compare person A"
                    value={activePerson.id}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                      const id = e.target.value;
                      if (id === partnerPersonId) setPartnerPersonId(activePerson.id);
                      setActivePersonId(id); onSelectPerson(id);
                    }}
                    style={{ padding: "8px 10px", borderRadius: 9, background: "#0F1736", color: "#EEF2FF", border: "1px solid rgba(145,175,245,0.3)", fontSize: 13 }}
                  >
                    {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </label>
                <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 11.5, color: "#9AAAD4" }}>
                  Person B
                  <select
                    aria-label="Compare person B"
                    value={b?.id ?? ""}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) => setPartnerPersonId(e.target.value)}
                    style={{ padding: "8px 10px", borderRadius: 9, background: "#0F1736", color: "#EEF2FF", border: "1px solid rgba(145,175,245,0.3)", fontSize: 13 }}
                  >
                    {people.filter((p) => p.id !== activePerson.id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </label>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginTop: 12 }}>
                <span style={{ fontSize: 11.5, color: "#9AAAD4", fontWeight: 600 }}>Look at them as</span>
                {lensOptions.map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => { setRelLens(id); setLensTouched(true); }}
                    style={{ ...pillBtn(relLens === id, "#C084FC"), padding: "5px 10px", fontSize: 12 }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {b && plain && (
              <div style={{ ...panelGlass, padding: narrow ? 14 : 18, borderColor: "rgba(245, 185, 66, 0.45)" }}>
                <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#f5b942", fontWeight: 700 }}>In Plain English: How You Two Click</div>
                <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>{activePerson.name} + {b.name}</div>
                <div style={{ fontSize: 13, color: "#D6DFF8", marginTop: 6, lineHeight: 1.55 }}>
                  {sunA && sunB ? activePerson.name + "'s Sun (" + signOfLon(sunA.tropLon) + ", " + (SIGN_PLAIN[signOfLon(sunA.tropLon)] ?? "") + ") meets " + b.name + "'s Sun (" + signOfLon(sunB.tropLon) + ", " + (SIGN_PLAIN[signOfLon(sunB.tropLon)] ?? "") + "). " : ""}
                  {moonA && moonB ? "Emotionally, " + activePerson.name + "'s Moon is in " + signOfLon(moonA.tropLon) + " and " + b.name + "'s Moon is in " + signOfLon(moonB.tropLon) + ". " : ""}
                  Across your charts there are {synTrop.length} connections: {easy} feel supportive or blended, and {grow} ask you both to grow.
                  {synTrop[0] ? " The tightest is " + synTrop[0].a.name + " and " + synTrop[0].b.name + ", a " + PLAIN_ASPECT[synTrop[0].type] + " (" + synTrop[0].type + ")." : ""}
                </div>
                <div style={{ fontSize: 12.5, color: "#C5D0F0", marginTop: 8, lineHeight: 1.5 }}>
                  {lensSharedCopy(relLens, activePerson.name, b.name, shared[0] ? "Strongest shared place on the map: " + shared[0].city.name + "." : "")}
                </div>
              </div>
            )}

            {b && !plain && (
              <div style={{ ...panelGlass, padding: narrow ? 14 : 18 }}>
                <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#f5b942", fontWeight: 700 }}>Synastry Overview · {REL_LENSES.find((l) => l[0] === relLens)?.[1]} lens</div>
                <div style={{ fontSize: 13, color: "#D6DFF8", marginTop: 6, lineHeight: 1.5 }}>
                  {activePerson.name} + {b.name}: {synTrop.length} Tropical cross-aspects ({easy} conjunction/trine/sextile, {grow} square/opposition) · {synVedic.length} Vedic (Lahiri) cross-aspects.
                </div>
              </div>
            )}

            {b && (
              <div style={{ ...panelGlass, padding: narrow ? 14 : 18 }}>
                <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#C084FC", fontWeight: 700 }}>
                  {plain ? "Connections Between Your Charts" : "Synastry Aspects · Tropical"}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr" : "repeat(2, minmax(0, 1fr))", gap: 8, marginTop: 10 }}>
                  {synTrop.map((h) => {
                    const key = "syn-" + h.a.id + "-" + h.b.id + "-" + h.type;
                    const open = !!openConn[key];
                    const themePair = pairTheme(h.a.id, h.b.id);
                    const dyn = ASPECT_DYNAMIC[h.type];
                    const strength = orbStrength(h.orb);
                    const aa = archetypeOf(h.a.id);
                    const bb = archetypeOf(h.b.id);
                    return (
                      <div key={key} style={{ borderRadius: 10, background: open ? "rgba(192,132,252,0.07)" : "rgba(255,255,255,0.03)", border: "1px solid " + (open ? "rgba(192,132,252,0.45)" : "rgba(145,175,245,0.14)"), alignSelf: "start", minWidth: 0 }}>
                        <button
                          type="button"
                          aria-expanded={open}
                          onClick={() => setOpenConn((prev: Record<string, boolean>) => ({ ...prev, [key]: !prev[key] }))}
                          style={{ width: "100%", textAlign: "left", cursor: "pointer", background: "transparent", border: "none", color: "#EEF2FF", padding: 10, fontFamily: theme.font.family, boxSizing: "border-box" }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                            <span style={{ fontSize: 12.5, fontWeight: 700 }}>{activePerson.name}'s {h.a.name} {ASPECT_GLYPH[h.type]} {b.name}'s {h.b.name}</span>
                            <span style={{ fontSize: 10.5, color: "#FFE4A3", whiteSpace: "nowrap" }}>{h.orb.toFixed(2)}°</span>
                          </div>
                          <div style={{ fontSize: 11.5, color: "#C5D0F0", marginTop: 3 }}>{plainAspectLabel(h.type, plain)}</div>
                          {!plain && <div style={{ fontSize: 11, color: "#9AAAD4", marginTop: 2 }}>{h.a.tropStr} · {h.b.tropStr}</div>}
                          <div style={{ fontSize: 11, color: "#C084FC", marginTop: 5, fontWeight: 600 }}>{open ? "Hide ▾" : "Tap for deeper reading ▸"}</div>
                        </button>
                        {open && (
                          <div style={{ padding: "0 10px 11px", display: "flex", flexDirection: "column", gap: 7 }}>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                              <span style={{ fontSize: 10.5, fontWeight: 700, color: strength.color, border: "1px solid " + strength.color + "88", borderRadius: 999, padding: "1px 7px" }}>
                                {plain ? strength.plain : strength.label} · {h.orb.toFixed(2)}°
                              </span>
                              <span style={{ fontSize: 10.5, fontWeight: 600, color: "#C5D0F0", border: "1px solid rgba(145,175,245,0.3)", borderRadius: 999, padding: "1px 7px" }}>
                                {plain ? h.type : h.type + " · orb " + h.orb.toFixed(2) + "°"}
                              </span>
                            </div>
                            <div style={{ fontSize: 12.5, color: "#E6ECFF", lineHeight: 1.5 }}>
                              {plain
                                ? "Between " + activePerson.name + " and " + b.name + ", " + themePair.plain + "."
                                : activePerson.name + "'s " + h.a.name + " (" + h.a.tropStr + ") " + h.type.toLowerCase() + " " + b.name + "'s " + h.b.name + " (" + h.b.tropStr + "): " + themePair.pro + ". " + activePerson.name + "'s " + h.a.name + " activates " + b.name + "'s " + h.b.name + "."}
                            </div>
                            <div style={{ fontSize: 12, color: "#D6DFF8", lineHeight: 1.5 }}>
                              <strong style={{ color: "#C084FC" }}>{plain ? "How this connection works: " : "Aspect dynamic: "}</strong>{plain ? dyn.plain : dyn.pro}
                            </div>
                            <div style={{ fontSize: 12, color: "#D6DFF8", lineHeight: 1.5 }}>
                              {plain
                                ? activePerson.name + "'s " + h.a.name + " brings " + aa.gives + "; " + b.name + "'s " + h.b.name + " wants " + bb.needs + "."
                                : h.a.name + " signifies " + aa.pro + "; " + h.b.name + " signifies " + bb.pro + "."}
                            </div>
                            <div style={{ fontSize: 12, color: "#D6DFF8", lineHeight: 1.5, padding: 8, borderRadius: 8, background: "rgba(92,225,230,0.06)", border: "1px solid rgba(92,225,230,0.22)" }}>
                              <strong style={{ color: "#5CE1E6" }}>How it shows up ({LENS_NAME[relLens]}): </strong>{lensLine(relLens, activePerson.name, h.a.id, b.name, h.b.id, h.type, plain)}
                            </div>
                            <div style={{ fontSize: 12, color: "#D1FAE5", lineHeight: 1.5 }}>
                              <strong>{plain ? "Best way to use it: " : "Best Way to Use It: "}</strong>{dyn.best} {bb.best}
                            </div>
                            <div style={{ fontSize: 12, color: "#FDA4AF", lineHeight: 1.5 }}>
                              <strong>Watch-Out: </strong>{dyn.watch} {aa.watch}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                {!plain && (
                  <div style={{ marginTop: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#34D399", textTransform: "uppercase" }}>Synastry Aspects · Vedic (Lahiri)</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
                      {synVedic.map((h) => (
                        <span key={"v" + h.a.id + h.b.id + h.type} style={{ fontSize: 11.5, padding: "4px 8px", borderRadius: 999, border: "1px solid rgba(52,211,153,0.35)", color: "#D1FAE5" }}>
                          {h.a.name} {ASPECT_GLYPH[h.type]} {h.b.name} · {h.type} · {h.orb.toFixed(2)}°
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {plain && synVedic.length > 0 && (
                  <div style={{ fontSize: 11.5, color: "#9AAAD4", marginTop: 8 }}>Vedic (Lahiri) cross-check: {synVedic.length} connections between your charts in the Vedic system.</div>
                )}
              </div>
            )}

            {b && (
              <div style={{ ...panelGlass, padding: narrow ? 14 : 18 }}>
                <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#5CE1E6", fontWeight: 700 }}>
                  {plain ? "Places That Work for Both of You" : "Shared Astrocartography Lines by City"}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
                  {shared.slice(0, 12).map(({ city, ca, cb }) => (
                    <div key={city.id} style={{ padding: 10, borderRadius: 10, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(145,175,245,0.14)" }}>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>{city.name}</div>
                      <div style={{ fontSize: 12, color: "#D6DFF8", marginTop: 3, lineHeight: 1.45 }}>
                        <strong>{activePerson.name}:</strong> {ca.badge} — {ca.why}
                      </div>
                      <div style={{ fontSize: 12, color: "#D6DFF8", marginTop: 2, lineHeight: 1.45 }}>
                        <strong>{b.name}:</strong> {cb.badge} — {cb.why}
                      </div>
                      {ca.disadvantageNote && <div style={{ fontSize: 11.5, color: "#FDA4AF", marginTop: 3 }}>{activePerson.name} · {plain ? "Watch-out" : "Disadvantage"}: {ca.disadvantageNote}</div>}
                      {cb.disadvantageNote && <div style={{ fontSize: 11.5, color: "#FDA4AF", marginTop: 2 }}>{b.name} · {plain ? "Watch-out" : "Disadvantage"}: {cb.disadvantageNote}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })()}
      {step === 4 && !filmMode && (
        <div style={{ ...panelGlass, padding: narrow ? 14 : 18, marginBottom: 12 }}>
          <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#C084FC", fontWeight: 700 }}>
            {plain ? "Compare Two People From the Family" : "Family Pairs → Compare"}
          </div>
          <div style={{ fontSize: 12.5, color: "#B8C4E6", marginTop: 4, lineHeight: 1.45 }}>
            {plain ? "Tap any pair to open it in Compare. You can switch either person there." : "Each pair opens Step 3 with both charts loaded."}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr" : "repeat(auto-fill, minmax(240px, 1fr))", gap: 8, marginTop: 10 }}>
            {people.filter((p) => p.id !== activePerson.id).map((p) => (
              <button
                key={"pair-" + p.id}
                type="button"
                onClick={() => {
                  setPartnerPersonId(p.id);
                  setCompareFromFamily(true);
                  setStep(3);
                  setPersonMode("partnership");
                  setRelLens("general");
                  setLensTouched(false);
                  scrollPageTop();
                }}
                style={{ textAlign: "left", cursor: "pointer", padding: "9px 11px", borderRadius: 10, background: "rgba(15, 22, 50, 0.65)", border: "1px solid rgba(192, 132, 252, 0.35)", color: "#EEF2FF", fontFamily: theme.font.family }}
              >
                <div style={{ fontSize: 13, fontWeight: 700 }}>{activePerson.name} + {p.name}</div>
                <div style={{ fontSize: 11, color: "#9AAAD4", marginTop: 2 }}>{p.birthLabel}</div>
                <div style={{ fontSize: 11.5, color: "#f5b942", marginTop: 4, fontWeight: 600 }}>Open in Compare →</div>
              </button>
            ))}
          </div>
        </div>
      )}
      {/* Generational / Family Astrology View */}
      {step === 4 && (
        <div
          style={{
            position: "relative",
            padding: "0 0 8px",
            background: "radial-gradient(circle at 50% 8%, #161B44 0%, #070B1C 58%, #040611 100%)",
          }}
        >
          <div style={{ maxWidth: 1060, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Header + Family Selector */}
            <div style={{ ...panelGlass, padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#C084FC", fontWeight: 700 }}>
                    Generational &amp; Family Astrology
                  </div>
                  <div style={{ fontSize: narrow ? 18 : 21, fontWeight: 700, marginTop: 3 }}>
                    Family Patterns, Past-Life Echoes &amp; Inherited Cycles
                  </div>
                  <div style={{ fontSize: 12, color: "#9AAAD4", marginTop: 4, lineHeight: 1.45 }}>
                    Add parents, grandparents, children, siblings, or partners to spot repeated signs, exact degree echoes (≤ 3°), and Lunar Node / Saturn / Pluto / Chiron lineage themes.
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  <button
                    type="button"
                    onClick={() => {
                      setAddErr("");
                      setNewRole("Mother");
                      setAddPersonOpen(true);
                    }}
                    style={{ ...actionBtn(true), padding: "7px 12px", fontSize: 12 }}
                  >
                    + Add Family Member
                  </button>
                </div>
              </div>

              {/* Zodiac Toggle inside Generational View */}
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid rgba(145,175,245,0.14)", paddingTop: 10 }}>
                <div style={{ display: "flex", gap: 5, flexWrap: "wrap", alignItems: "center" }}>
                  <span style={{ fontSize: 11, color: "#8FA0CE", fontWeight: 600, marginRight: 2 }}>Zodiac Lens:</span>
                  {(
                    [
                      ["tropical", "Tropical"],
                      ["vedic", "Vedic (Lahiri)"],
                      ["both", "Both"],
                    ] as [ZodiacMode, string][]
                  ).map(([z, lbl]) => (
                    <button
                      key={z}
                      type="button"
                      onClick={() => setZodiac(z)}
                      style={{ ...pillBtn(zodiac === z, "#5CE1E6"), padding: "4px 9px", fontSize: 11 }}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <span style={{ fontSize: 11, color: "#8FA0CE" }}>
                  Scanning {genMembers.length} of {people.length} loaded charts
                </span>
              </div>

              {/* Selectable Family Member Chips */}
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                <input
                  type="text"
                  aria-label="Search family members"
                  placeholder="Search people"
                  value={genQuery}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setGenQuery(e.target.value)}
                  style={{ flex: "1 1 140px", minWidth: 120, padding: "6px 8px", borderRadius: 8, background: "#0F1736", color: "#FFFFFF", border: "1px solid rgba(145,175,245,0.3)", fontSize: 12 }}
                />
                <button
                  type="button"
                  onClick={() => setGenSelectedIds(people.map((p) => p.id))}
                  style={{ ...pillBtn(genSelectedIds.length === people.length, "#C084FC"), padding: "5px 9px", fontSize: 11.5 }}
                >
                  Select All ({people.length})
                </button>
                <button
                  type="button"
                  onClick={() => setGenSelectedIds([])}
                  style={{ ...pillBtn(false), padding: "5px 9px", fontSize: 11.5 }}
                >
                  Clear
                </button>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "stretch", maxHeight: 280, overflowY: "auto", paddingRight: 2 }}>
                {people
                  .filter((p) => {
                    const q = genQuery.trim().toLowerCase();
                    if (!q) return true;
                    return p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q) || p.birthLabel.toLowerCase().includes(q);
                  })
                  .map((p) => {
                    const selected = genSelectedIds.includes(p.id);
                    return (
                      <div
                        key={p.id}
                        style={{
                          ...pillBtn(selected, "#C084FC"),
                          background: selected ? "rgba(192, 132, 252, 0.22)" : "rgba(15, 22, 50, 0.65)",
                          padding: "4px 6px 4px 8px",
                          fontSize: 11.5,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setGenSelectedIds((prev: string[]) =>
                              prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                            );
                          }}
                          style={{ background: "transparent", border: "none", color: "inherit", fontWeight: 700, cursor: "pointer", padding: 0, fontFamily: theme.font.family, fontSize: 11.5 }}
                        >
                          {p.name}
                        </button>
                        <select
                          aria-label={`Family role for ${p.name}`}
                          value={p.role}
                          onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                            const role = e.target.value as FamilyRole;
                            setPeople((prev: PersonProfile[]) => prev.map((person) => (person.id === p.id ? { ...person, role } : person)));
                          }}
                          style={{ fontSize: 10.5, padding: "2px 4px", borderRadius: 999, background: "rgba(8,12,28,0.9)", color: selected ? "#FFE4A3" : "#DCE6FF", border: "1px solid rgba(255,255,255,0.16)" }}
                        >
                          {FAMILY_ROLES.map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
              </div>
            </div>

            {genMembers.length < 2 ? (
              <div style={{ ...panelGlass, padding: 20, textAlign: "center", display: "flex", flexDirection: "column", gap: 10, alignItems: "center" }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#FFE4A3" }}>Select at least 2 charts to scan generational patterns</div>
                <div style={{ fontSize: 12, color: "#B8C4E6", maxWidth: 460, lineHeight: 1.5 }}>
                  Tap two or more family chips above, or tap <strong>+ Add Family Member</strong> to enter a parent, grandparent, child, or sibling's birthdate and birthplace.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAddErr("");
                    setNewRole("Mother");
                    setAddPersonOpen(true);
                  }}
                  style={{ ...actionBtn(true), padding: "8px 14px", fontSize: 12.5 }}
                >
                  + Add Family Member
                </button>
              </div>
            ) : (
              <>
                {/* 4. Plain-English Carried Patterns & Cycle-Breakers Summary (Top Highlight) */}
                <div style={{ ...panelGlass, padding: 18, display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#34D399", fontWeight: 700 }}>
                    Plain-English Synthesis · Carried Patterns &amp; Cycle-Breakers
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr" : "repeat(2, 1fr)", gap: 10 }}>
                    {genReport.takeaways.map((t) => (
                      <div
                        key={t.title}
                        style={{
                          padding: 12,
                          borderRadius: 11,
                          background: "rgba(255,255,255,0.035)",
                          border: `1px solid ${t.tone}44`,
                        }}
                      >
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: t.tone, marginBottom: 4 }}>{t.title}</div>
                        <div style={{ fontSize: 12, color: "#D6DFF8", lineHeight: 1.5 }}>{t.body}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 1. Repeated Signs & Elements */}
                <div style={{ ...panelGlass, padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#F5B73B", fontWeight: 700 }}>
                      1 · Repeated Signs &amp; Family Elements
                    </div>
                    <div style={{ fontSize: 12, color: "#9AAAD4", marginTop: 3 }}>
                      Zodiac signs carried by 2 or more selected family members ({zodiac === "both" ? "Tropical & Vedic Lahiri side-by-side" : zodiac === "vedic" ? "Vedic Sidereal Lahiri" : "Tropical Western"}).
                    </div>
                  </div>

                  {/* Element Balance Bar */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
                    {(["Fire", "Earth", "Air", "Water"] as ("Fire" | "Earth" | "Air" | "Water")[]).map((el) => {
                      const cnt = zodiac === "vedic" ? genReport.sidElements[el] : genReport.tropElements[el];
                      const vedCnt = genReport.sidElements[el];
                      return (
                        <div
                          key={el}
                          style={{
                            padding: "8px 10px",
                            borderRadius: 10,
                            background: "rgba(255,255,255,0.035)",
                            border: `1px solid ${ELEMENT_COLORS[el]}44`,
                            textAlign: "center",
                          }}
                        >
                          <div style={{ fontSize: 11, color: ELEMENT_COLORS[el], fontWeight: 700 }}>{el}</div>
                          <div style={{ fontSize: 17, fontWeight: 800, marginTop: 2 }}>{cnt}</div>
                          {zodiac === "both" && (
                            <div style={{ fontSize: 10, color: "#9AAAD4" }}>Vedic: {vedCnt}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Repeated Signs Grid */}
                  <div style={{ display: "grid", gridTemplateColumns: zodiac === "both" && !narrow ? "1fr 1fr" : "1fr", gap: 12 }}>
                    {(zodiac === "tropical" || zodiac === "both") && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: "#FFE4A3" }}>Tropical Repeated Signs</div>
                        {genReport.tropRepeatedSigns.length === 0 ? (
                          <div style={{ fontSize: 12, color: "#8FA0CE" }}>No shared Tropical signs across the selected charts yet.</div>
                        ) : (
                          genReport.tropRepeatedSigns.map((item) => (
                            <div
                              key={`trop-${item.signName}`}
                              style={{
                                padding: 10,
                                borderRadius: 10,
                                background: "rgba(255,255,255,0.03)",
                                border: `1px solid ${ELEMENT_COLORS[item.element]}38`,
                              }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                                <span style={{ fontSize: 13, fontWeight: 700, color: ELEMENT_COLORS[item.element] }}>
                                  {item.signGlyph} {item.signName} · {item.element}
                                </span>
                                <span style={{ fontSize: 10.5, color: "#B8C4E6" }}>
                                  {item.memberCount} charts · {item.entries.length} placements
                                </span>
                              </div>
                              <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                                {item.entries.map((en, idx) => (
                                  <span
                                    key={idx}
                                    style={{
                                      fontSize: 11,
                                      padding: "2px 7px",
                                      borderRadius: 999,
                                      background: "rgba(15, 22, 50, 0.85)",
                                      border: "1px solid rgba(145,175,245,0.2)",
                                      color: "#DCE6FF",
                                    }}
                                  >
                                    <strong>{en.personName}</strong> ({en.role}): {en.glyph} {en.bodyName}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {(zodiac === "vedic" || zodiac === "both") && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: "#5CE1E6" }}>Vedic (Lahiri) Repeated Signs</div>
                        {genReport.sidRepeatedSigns.length === 0 ? (
                          <div style={{ fontSize: 12, color: "#8FA0CE" }}>No shared Vedic signs across the selected charts yet.</div>
                        ) : (
                          genReport.sidRepeatedSigns.map((item) => (
                            <div
                              key={`sid-${item.signName}`}
                              style={{
                                padding: 10,
                                borderRadius: 10,
                                background: "rgba(255,255,255,0.03)",
                                border: `1px solid ${ELEMENT_COLORS[item.element]}38`,
                              }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                                <span style={{ fontSize: 13, fontWeight: 700, color: ELEMENT_COLORS[item.element] }}>
                                  {item.signGlyph} {item.signName} · {item.element}
                                </span>
                                <span style={{ fontSize: 10.5, color: "#B8C4E6" }}>
                                  {item.memberCount} charts · {item.entries.length} placements
                                </span>
                              </div>
                              <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                                {item.entries.map((en, idx) => (
                                  <span
                                    key={idx}
                                    style={{
                                      fontSize: 11,
                                      padding: "2px 7px",
                                      borderRadius: 999,
                                      background: "rgba(15, 22, 50, 0.85)",
                                      border: "1px solid rgba(92,225,230,0.22)",
                                      color: "#DCE6FF",
                                    }}
                                  >
                                    <strong>{en.personName}</strong> ({en.role}): {en.glyph} {en.bodyName}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Tight Degree Echoes (<= 3 deg) */}
                <div style={{ ...panelGlass, padding: 18, display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <div>
                      <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#F5B73B", fontWeight: 700 }}>
                        2 · Tight Degree Echoes (≤ 3° Orb)
                      </div>
                      <div style={{ fontSize: 12, color: "#9AAAD4", marginTop: 2 }}>
                        Same-degree conjunctions (0°) and exact oppositions (180°), squares (90°), &amp; trines (120°) across selected family charts.
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                      {(
                        [
                          ["all", `All (${genReport.echoes.length})`],
                          ["conj", "Same Degree"],
                          ["hard", "Hard (□ / ☍)"],
                          ["harmonic", "Trine (△)"],
                        ] as ["all" | "conj" | "hard" | "harmonic", string][]
                      ).map(([fid, flabel]) => (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => setGenEchoFilter(fid)}
                          style={{ ...pillBtn(genEchoFilter === fid, "#F5B73B"), padding: "4px 8px", fontSize: 11 }}
                        >
                          {flabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredGenEchoes.length === 0 ? (
                    <div style={{ fontSize: 12, color: "#9AAAD4" }}>No cross-chart echoes within 3° match this filter yet.</div>
                  ) : (
                    <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr" : "repeat(2, 1fr)", gap: 8 }}>
                      {filteredGenEchoes.slice(0, 24).map((e) => (
                        <div
                          key={e.id}
                          style={{
                            padding: 10,
                            borderRadius: 10,
                            background: "rgba(255,255,255,0.03)",
                            border: `1px solid ${e.aspectColor}44`,
                            display: "flex",
                            flexDirection: "column",
                            gap: 4,
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                            <span style={{ fontSize: 12, fontWeight: 700, color: "#EEF2FF" }}>
                              {e.personA} {e.bodyA.glyph} {e.bodyA.name} <span style={{ color: e.aspectColor }}>{e.aspectGlyph}</span> {e.personB} {e.bodyB.glyph} {e.bodyB.name}
                            </span>
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                color: e.aspectColor,
                                border: `1px solid ${e.aspectColor}88`,
                                borderRadius: 999,
                                padding: "1px 6px",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {e.aspectLabel} · {e.orb}°
                            </span>
                          </div>
                          <div style={{ fontSize: 11, color: "#9AAAD4" }}>
                            {zodiac === "vedic"
                              ? `Vedic: ${e.personA} ${e.sidStrA} · ${e.personB} ${e.sidStrB}`
                              : zodiac === "tropical"
                                ? `Tropical: ${e.personA} ${e.tropStrA} · ${e.personB} ${e.tropStrB}`
                                : `Trop: ${e.tropStrA} / ${e.tropStrB} · Vedic: ${e.sidStrA} / ${e.sidStrB}`}
                          </div>
                          <div style={{ fontSize: 11.5, color: "#C5D0F0", lineHeight: 1.4 }}>{e.note}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. Karmic / Past-Life & Inherited Pattern Scanner */}
                <div style={{ ...panelGlass, padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#C084FC", fontWeight: 700 }}>
                      3 · Karmic, Past-Life &amp; Inherited Lineage Scanner
                    </div>
                    <div style={{ fontSize: 12, color: "#9AAAD4", marginTop: 3 }}>
                      Cross-chart contacts (≤ 4.5° orb) involving the Lunar Nodes (Rahu/Ketu), Saturn, Pluto, and Chiron / Moon.
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr" : "repeat(2, 1fr)", gap: 10 }}>
                    {(
                      [
                        {
                          key: "nodes",
                          title: "☊☋ Lunar Nodes (Rahu / Ketu)",
                          subtitle: "Past-life / ancestral familiarity (South Node) vs. shared evolutionary growth (North Node).",
                          color: "#FBBF24",
                          hits: genReport.karmic.nodes,
                        },
                        {
                          key: "saturn",
                          title: "♄ Saturn · Inherited Duty & Structure",
                          subtitle: "Generational responsibility, scarcity/control lessons, and long-term foundations.",
                          color: "#94A3B8",
                          hits: genReport.karmic.saturn,
                        },
                        {
                          key: "pluto",
                          title: "♇ Pluto · Deep Lineage Transformation",
                          subtitle: "Generational intensity, power dynamics, survival resilience, and renewal.",
                          color: "#C084FC",
                          hits: genReport.karmic.pluto,
                        },
                        {
                          key: "chironMoon",
                          title: "⚷☽ Chiron & Moon · Carried Wounds & Healing",
                          subtitle: "Inherited emotional sensitivity, home memory, and where cycle-breaking heals the line.",
                          color: "#F472B6",
                          hits: genReport.karmic.chironMoon,
                        },
                      ] as { key: string; title: string; subtitle: string; color: string; hits: KarmicHitItem[] }[]
                    ).map((cat) => (
                      <div
                        key={cat.key}
                        style={{
                          padding: 12,
                          borderRadius: 11,
                          background: "rgba(255,255,255,0.03)",
                          border: `1px solid ${cat.color}44`,
                          display: "flex",
                          flexDirection: "column",
                          gap: 7,
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: cat.color }}>{cat.title}</div>
                          <div style={{ fontSize: 11, color: "#9AAAD4", marginTop: 2, lineHeight: 1.4 }}>{cat.subtitle}</div>
                        </div>
                        {cat.hits.length === 0 ? (
                          <div style={{ fontSize: 11.5, color: "#8FA0CE", fontStyle: "italic" }}>
                            No tight contacts within 4.5° among the currently selected charts—try adding a parent, sibling, or grandparent to scan across generations.
                          </div>
                        ) : (
                          cat.hits.slice(0, 5).map((h, idx) => (
                            <div
                              key={idx}
                              style={{
                                padding: "7px 9px",
                                borderRadius: 8,
                                background: "rgba(8, 12, 28, 0.72)",
                                border: "1px solid rgba(145,175,245,0.14)",
                              }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", gap: 6, fontSize: 11.5, fontWeight: 700 }}>
                                <span>
                                  {h.personA} ({h.roleA}) {h.bodyA} {h.aspectLabel} {h.personB} ({h.roleB}) {h.bodyB}
                                </span>
                                <span style={{ color: cat.color, whiteSpace: "nowrap" }}>{h.orb}°</span>
                              </div>
                              <div style={{ fontSize: 10.5, color: "#9AAAD4", marginTop: 2 }}>
                                {h.degA} ↔ {h.degB}
                              </div>
                              <div style={{ fontSize: 11.5, color: "#D6DFF8", lineHeight: 1.42, marginTop: 3 }}>{h.meaning}</div>
                            </div>
                          ))
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Grounded Framing Footer */}
                <div style={{ fontSize: 11, color: "#8FA0CE", textAlign: "center", lineHeight: 1.5, padding: "4px 8px 16px" }}>
                  Symbolic astrology for reflective family-pattern exploration—never clinical, medical, or guaranteed fate. Cross-checking Tropical and Vedic (Lahiri) highlights patterns that hold steady across both systems (~60% moderate confidence where both agree).
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Minimal Film Mode Restore Pill */}
      {filmMode && (
        <div style={{ position: "absolute", top: 14, right: 14, zIndex: 30, display: "flex", gap: 6 }}>
          <button type="button" onClick={handleFocusNyc} style={{ ...actionBtn(true), opacity: 0.85 }}>
            New York
          </button>
          <button type="button" onClick={() => setPulseActive((v: boolean) => !v)} style={{ ...actionBtn(false), opacity: 0.85 }}>
            {pulseActive ? "Pulse On" : "Pulse Off"}
          </button>
          <button type="button" onClick={() => setFilmMode(false)} style={{ ...actionBtn(false), opacity: 0.9 }}>
            Show UI
          </button>
        </div>
      )}

      {/* Left Collapsible Layer Sidebar */}
      {!relocationOnly && !filmMode && (step === 1 || step === 2) && leftOpen && (
        <div
          style={
            { position: "relative", width: "100%", marginBottom: 12, pointerEvents: "auto" }
          }
        >
          {leftOpen ? (
            <div
              style={{
                ...panelGlass,
                width: "100%",
                boxSizing: "border-box",
                maxHeight: "none",
                overflowY: "auto",
                padding: 13,
                pointerEvents: "auto",
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", color: "#9AAAD4", textTransform: "uppercase" }}>
                  Layers &amp; Zodiac
                </span>
                <button
                  type="button"
                  aria-label="Close layers"
                  onClick={() => setLeftOpen(false)}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    border: "1px solid rgba(145, 175, 245, 0.35)",
                    background: "rgba(255,255,255,0.08)",
                    color: "#FFFFFF",
                    cursor: "pointer",
                    fontSize: 18,
                    lineHeight: "26px",
                    fontWeight: 700,
                  }}
                >
                  ×
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowAlerts((v: boolean) => !v)}
                style={{ ...pillBtn(showAlerts, "#34D399"), fontSize: 11.5, textAlign: "left" }}
              >
                {showAlerts ? "Potential Alerts: On" : "Potential Alerts: Off"}
              </button>

              {/* Zodiac System Toggle */}
              <div>
                <div style={{ fontSize: 11, color: "#8FA0CE", marginBottom: 6 }}>Zodiac System</div>
                <div style={{ display: "flex", gap: 4 }}>
                  {(
                    [
                      ["tropical", "Tropical"],
                      ["vedic", "Vedic"],
                      ["both", "Both"],
                    ] as [ZodiacMode, string][]
                  ).map(([z, lbl]) => (
                    <button
                      key={z}
                      type="button"
                      onClick={() => setZodiac(z)}
                      style={{ ...pillBtn(zodiac === z, "#34D399"), flex: 1, padding: "5px 4px", fontSize: 11 }}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Line Types */}
              {view !== "wheel" && (
                <div>
                  <div style={{ fontSize: 11, color: "#8FA0CE", marginBottom: 6 }}>Line Angles</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5 }}>
                    {(["MC", "IC", "ASC", "DSC"] as LineType[]).map((lt) => (
                      <button
                        key={lt}
                        type="button"
                        onClick={() => toggleLineType(lt)}
                        style={{ ...pillBtn(enabledLineTypes[lt]), padding: "5px 7px", fontSize: 11, textAlign: "left" }}
                      >
                        {plain ? PLAIN_LINE_SHORT[lt] + " (" + lt + ")" : LINE_TYPE_META[lt].label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Planet Toggles */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <span style={{ fontSize: 11, color: "#8FA0CE" }}>Planets</span>
                  <div style={{ display: "flex", gap: 4 }}>
                    <button type="button" onClick={() => setPlanetPreset("power")} style={{ background: "none", border: "none", color: "#F5B73B", fontSize: 10.5, cursor: "pointer" }}>
                      Power
                    </button>
                    <button type="button" onClick={() => setPlanetPreset("all")} style={{ background: "none", border: "none", color: "#9AAAD4", fontSize: 10.5, cursor: "pointer" }}>
                      All
                    </button>
                    <button type="button" onClick={() => setPlanetPreset("clear")} style={{ background: "none", border: "none", color: "#9AAAD4", fontSize: 10.5, cursor: "pointer" }}>
                      Clear
                    </button>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5 }}>
                  {activePerson.planets.map((p) => {
                    const on = !!enabledPlanets[p.id];
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          if (view === "wheel") {
                            setSelection({ kind: "planet", planetId: p.id });
                            setNgZoomPlanet(p.id);
                            if (narrow) {
                              setLeftOpen(false);
                              setRightOpen(true);
                              setSummaryOpen(false);
                            } else if (!rightOpen) {
                              setSummaryOpen(true);
                            }
                          } else {
                            togglePlanet(p.id);
                          }
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "5px 7px",
                          borderRadius: 8,
                          border: `1px solid ${on ? p.color : "rgba(145,175,245,0.16)"}`,
                          background: on ? "rgba(255,255,255,0.06)" : "rgba(10,14,32,0.5)",
                          color: on ? "#FFFFFF" : "#7F8EB8",
                          fontSize: 11.5,
                          fontWeight: 500,
                          cursor: "pointer",
                          fontFamily: theme.font.family,
                        }}
                      >
                        <span style={{ color: p.color, fontWeight: 700 }}>{p.glyph}</span>
                        <span>{p.id}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Camera Controls */}
              {view !== "wheel" && (
                <div style={{ display: "flex", gap: 5, flexWrap: "wrap", paddingTop: 4, borderTop: "1px solid rgba(145,175,245,0.14)" }}>
                  {view === "globe" && (
                    <button
                      type="button"
                      onClick={() => setAutoSpin((v: boolean) => !v)}
                      style={{ ...pillBtn(autoSpin, "#38BDF8"), flex: 1, fontSize: 11 }}
                    >
                      {autoSpin ? "Pause Spin" : "Auto-Spin"}
                    </button>
                  )}
                  <button type="button" onClick={handleWorldOverview} style={{ ...actionBtn(false), flex: 1, fontSize: 11 }}>
                    World View
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* Right Collapsible Reading Panel */}
      {!relocationOnly && !filmMode && (step === 1 || step === 2) && rightOpen && (
        <div
          style={
            { position: "relative", width: "100%", marginBottom: 12, pointerEvents: "auto" }
          }
        >
          {rightOpen ? (
            <div
              style={{
                ...panelGlass,
                width: "100%",
                boxSizing: "border-box",
                maxHeight: "none",
                overflowY: "auto",
                padding: 15,
                pointerEvents: "auto",
                display: "flex",
                flexDirection: "column",
                gap: 11,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.06em", color: "#F5B73B", textTransform: "uppercase" }}>
                  {placeSel ? "Life & Energies Reading" : selectedCity ? "City Reading" : selection.kind === "line" ? "Line Reading" : "Planet Reading"}
                </span>
                <button
                  type="button"
                  aria-label="Close reading"
                  onClick={() => setRightOpen(false)}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    border: "1px solid rgba(145, 175, 245, 0.35)",
                    background: "rgba(255,255,255,0.08)",
                    color: "#FFFFFF",
                    cursor: "pointer",
                    fontSize: 18,
                    lineHeight: "26px",
                    fontWeight: 700,
                  }}
                >
                  ×
                </button>
              </div>

              {placeSel && placeReading && (
                <>
                  <div>
                    <div style={{ fontSize: 17, fontWeight: 700 }}>{placeSel.label}</div>
                    <div style={{ fontSize: 11.5, color: "#9AAAD4", marginTop: 2 }}>
                      {personMode === "partnership" && partnerPerson
                        ? `${activePerson.name} + ${partnerPerson.name} (Compare 2)`
                        : activePerson.name}
                      {" · "}
                      {Math.abs(placeSel.lat).toFixed(2)}°{placeSel.lat >= 0 ? "N" : "S"}, {Math.abs(placeSel.lon).toFixed(2)}°{placeSel.lon >= 0 ? "E" : "W"}
                    </div>
                    {personMode === "partnership" && people.length > 2 && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>

                      <div style={{ display: "flex", gap: 5, flexWrap: "wrap", alignItems: "center", marginTop: 2 }}>
                        <span style={{ fontSize: 10.5, color: "#9AAAD4", fontWeight: 600 }}>Relationship lens</span>
                        {REL_LENSES.map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setRelLens(id)}
                            style={{ ...pillBtn(relLens === id, "#C084FC"), padding: "3px 8px", fontSize: 11 }}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                        <input
                          type="text"
                          aria-label="Filter people to compare"
                          placeholder="Search people"
                          value={peopleQuery}
                          onChange={(e: ChangeEvent<HTMLInputElement>) => setPeopleQuery(e.target.value)}
                          style={{ padding: "5px 7px", borderRadius: 7, background: "#0F1736", color: "#FFFFFF", border: "1px solid rgba(145,175,245,0.3)", fontSize: 11.5 }}
                        />
                      <div style={{ display: "flex", gap: 6 }}>
                        <select
                          aria-label="Person A"
                          value={activePerson.id}
                          onChange={(e: ChangeEvent<HTMLSelectElement>) => { setActivePersonId(e.target.value); onSelectPerson(e.target.value); }}
                          style={{ flex: 1, padding: "4px 6px", borderRadius: 7, background: "#0F1736", color: "#EEF2FF", border: "1px solid rgba(145,175,245,0.3)", fontSize: 11.5 }}
                        >
                          {people.filter((p) => {
                            const q = peopleQuery.trim().toLowerCase();
                            return !q || p.id === activePerson.id || p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q);
                          }).map((p) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>
                        <select
                          aria-label="Person B"
                          value={partnerPerson?.id ?? ""}
                          onChange={(e: ChangeEvent<HTMLSelectElement>) => setPartnerPersonId(e.target.value)}
                          style={{ flex: 1, padding: "4px 6px", borderRadius: 7, background: "#0F1736", color: "#EEF2FF", border: "1px solid rgba(244,114,182,0.4)", fontSize: 11.5 }}
                        >
                          {people.filter((p) => {
                            if (p.id === activePerson.id) return false;
                            const q = peopleQuery.trim().toLowerCase();
                            return !q || p.id === partnerPerson?.id || p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q);
                          }).map((p) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>
                      </div>
                      </div>
                    )}
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    <div style={{ fontSize: 11, color: "#F5B73B", fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase" }}>Energy Snapshot</div>
                    {placeNear.map((n) => (
                      <div
                        key={`${n.planet.id}-${n.type}`}
                        style={{ display: "flex", justifyContent: "space-between", padding: "5px 8px", borderRadius: 8, background: "rgba(255,255,255,0.04)", fontSize: 12 }}
                      >
                        <span style={{ color: n.planet.color, fontWeight: 600 }}>
                          {n.planet.glyph} {n.planet.name} {n.type}
                        </span>
                        <span style={{ color: n.miles <= 150 ? "#FFE4A3" : n.miles <= 300 ? "#E2E8FF" : "#9AAAD4", fontWeight: 700 }}>{n.miles.toFixed(1)} mi</span>
                      </div>
                    ))}
                    <div style={{ fontSize: 12, color: "#D6DFF8", lineHeight: 1.5 }}>{placeReading.snapshot}</div>
                  </div>

                  {(
                    [
                      ["Career & Money", placeReading.career],
                      ["Home & Daily Vibe", placeReading.home],
                      ["Connection & Shared Dynamic", placeReading.love],
                      ...(placeReading.partnership && partnerPerson ? ([[`${REL_LENSES.find(([id]) => id === relLens)?.[1] ?? "General"} · Two-Person Dynamic`, lensSharedCopy(relLens, activePerson.name, partnerPerson.name, placeReading.partnership)]] as [string, string][]) : []),
                      ["Watch / Disadvantage Factors", placeReading.disadvantage],
                      ["Tropical vs. Vedic Check", placeReading.systems],
                    ] as [string, string][]
                  ).map(([title, body]) => (
                    <div key={title} style={{ borderTop: "1px solid rgba(145,175,245,0.14)", paddingTop: 8 }}>
                      <div style={{ fontSize: 11, color: title.startsWith("Watch") ? "#FB7185" : "#F5B73B", fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 4 }}>{title}</div>
                      <div style={{ fontSize: 12.5, color: "#D6DFF8", lineHeight: 1.5 }}>{body}</div>
                    </div>
                  ))}
                  <div style={{ fontSize: 10.5, color: "#8FA0CE", lineHeight: 1.45 }}>
                    Distances are great-circle miles to the nearest point on each line. Orbs of 150 and 300 miles are conventional cutoffs, not physical boundaries. Astrology is not certain.
                  </div>
                </>
              )}

              {selectedCity && !placeSel && (
                <>
                  <div>
                    <div style={{ fontSize: 17, fontWeight: 700 }}>{selectedCity.name}</div>
                    <div style={{ fontSize: 11.5, color: "#9AAAD4", marginTop: 2 }}>
                      {selectedCity.region} · {selectedCity.lat.toFixed(2)}°, {selectedCity.lon.toFixed(2)}°
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <div style={{ fontSize: 11, color: "#8FA0CE", fontWeight: 600 }}>Nearest Planetary Lines</div>
                    {selectedCity.topLines.map((tl) => {
                      const pl = activePerson.planets.find((x) => x.id === tl.planet);
                      return (
                        <button
                          key={`${tl.planet}-${tl.type}`}
                          type="button"
                          onClick={() => { setSelection({ kind: "line", planetId: tl.planet, lineType: tl.type }); setNgZoomPlanet(tl.planet); }}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "7px 9px",
                            borderRadius: 9,
                            border: "1px solid rgba(145,175,245,0.18)",
                            background: "rgba(255,255,255,0.04)",
                            color: "#EEF2FF",
                            fontSize: 12,
                            cursor: "pointer",
                            fontFamily: theme.font.family,
                          }}
                        >
                          <span style={{ color: pl?.color ?? "#FFF", fontWeight: 600 }}>
                            {pl?.glyph} {pl?.name ?? tl.planet} {tl.type}
                          </span>
                          <span style={{ color: "#FFE4A3", fontWeight: 700 }}>{tl.miles.toFixed(1)} mi</span>
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ fontSize: 12.5, color: "#D6DFF8", lineHeight: 1.5 }}>{selectedCity.summary}</div>

                  <div style={{ fontSize: 11, color: "#8FA0CE", lineHeight: 1.45, borderTop: "1px solid rgba(145,175,245,0.14)", paddingTop: 9 }}>
                    Astrocartography lines are identical in Tropical and Vedic (same physical RA/Dec horizon &amp; meridian curves). Astrology offers reflective symbolism, not fixed certainty.
                  </div>
                </>
              )}

              {selectedPlanet && (
                <>
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: selectedPlanet.color }}>
                      {selectedPlanet.glyph} {selectedPlanet.name}
                      {selection.kind === "line" ? ` · ${selection.lineType} Line` : ""}
                    </div>
                    <div style={{ fontSize: 12, color: "#B8C4E6", marginTop: 3 }}>{selectedPlanet.theme}</div>
                  </div>

                  {/* Tropical & Vedic Badges */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    {(zodiac === "tropical" || zodiac === "both") && (
                      <div style={{ padding: 9, borderRadius: 9, background: "rgba(245, 183, 59, 0.08)", border: "1px solid rgba(245,183,59,0.22)" }}>
                        <div style={{ fontSize: 10, color: "#F5B73B", fontWeight: 700 }}>TROPICAL</div>
                        <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 2 }}>{selectedPlanet.tropStr}</div>
                        <div style={{ fontSize: 11, color: "#B8C4E6", marginTop: 2 }}>
                          Natal H{selectedPlanet.tropHouse} · NYC H{selectedPlanet.tropHouseReloc}
                        </div>
                      </div>
                    )}
                    {(zodiac === "vedic" || zodiac === "both") && (
                      <div style={{ padding: 9, borderRadius: 9, background: "rgba(52, 211, 153, 0.08)", border: "1px solid rgba(52,211,153,0.22)" }}>
                        <div style={{ fontSize: 10, color: "#34D399", fontWeight: 700 }}>VEDIC (LAHIRI)</div>
                        <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 2 }}>{selectedPlanet.sidStr}</div>
                        <div style={{ fontSize: 11, color: "#B8C4E6", marginTop: 2 }}>
                          Natal H{selectedPlanet.sidHouse} · NYC H{selectedPlanet.sidHouseReloc}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Distances to New York & Birth City */}
                  {selection.kind === "line" && (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                      <div style={{ padding: 8, borderRadius: 8, background: "rgba(255,255,255,0.04)" }}>
                        <div style={{ fontSize: 10, color: "#9AAAD4" }}>TO NEW YORK, NY</div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: "#FFE4A3", marginTop: 2 }}>
                          {selectedPlanet.relocMi[selection.lineType].toFixed(1)} mi
                        </div>
                      </div>
                      <div style={{ padding: 8, borderRadius: 8, background: "rgba(255,255,255,0.04)" }}>
                        <div style={{ fontSize: 10, color: "#9AAAD4" }}>TO BIRTH CITY</div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: "#E4C4FF", marginTop: 2 }}>
                          {selectedPlanet.natalCityMi[selection.lineType].toFixed(1)} mi
                        </div>
                      </div>
                    </div>
                  )}

                  {selection.kind === "line" && (
                    <div style={{ fontSize: 12, color: "#D6DFF8", lineHeight: 1.5 }}>
                      {getLineInterpretation(selectedPlanet, selection.lineType)}
                    </div>
                  )}

                  {(zodiac === "tropical" || zodiac === "both") && (
                    <div style={{ fontSize: 12, color: "#D6DFF8", lineHeight: 1.48 }}>
                      <strong style={{ color: "#F5B73B" }}>Tropical:</strong> {selectedPlanet.tropMeaning}
                    </div>
                  )}
                  {(zodiac === "vedic" || zodiac === "both") && (
                    <div style={{ fontSize: 12, color: "#D6DFF8", lineHeight: 1.48 }}>
                      <strong style={{ color: "#34D399" }}>Vedic (Lahiri):</strong> {selectedPlanet.vedicMeaning}
                    </div>
                  )}
                </>
              )}

              {/* Quick Power City Jump List */}
              <div style={{ borderTop: "1px solid rgba(145,175,245,0.14)", paddingTop: 9 }}>
                <div style={{ fontSize: 10.5, color: "#8FA0CE", fontWeight: 600, marginBottom: 6 }}>
                  Jump to Key Cities
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                  {CITIES.slice(0, 7).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        if (view === "wheel") setView("globe");
                        focusLocation(c.lat, c.lon, 1.7, 4.4, c.id);
                      }}
                      style={{
                        ...pillBtn(selection.kind === "city" && selection.cityId === c.id),
                        padding: "4px 8px",
                        fontSize: 10.5,
                      }}
                    >
                      {c.name.split(",")[0].split(" /")[0]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Compact one-line selection summary when the Reading panel is closed */}
      {!relocationOnly && !filmMode && (step === 1 || step === 2) && summaryOpen && !rightOpen && (
        <div
          style={{
            position: "relative",
            ...panelGlass,
            padding: "4px 6px 4px 10px",
            marginBottom: 10,
            fontSize: 11.5,
            color: "#EEF2FF",
            zIndex: 18,
            display: "flex",
            alignItems: "center",
            gap: 8,
            maxWidth: "calc(100% - 16px)",
            whiteSpace: "nowrap",
          }}
        >
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 }}>
            {placeSel && placeNear.length > 0
              ? `${placeSel.cityId && selectedCity ? selectedCity.name.split(" /")[0] : "Pinned spot"} · ${placeNear[0].planet.name} ${placeNear[0].type} ${placeNear[0].miles.toFixed(0)} mi`
              : selectedCity
              ? selectedCity.topLines[0]
                ? `${selectedCity.name.split(" /")[0]} · ${selectedCity.topLines[0].planet} ${selectedCity.topLines[0].type} ${selectedCity.topLines[0].miles.toFixed(0)} mi`
                : selectedCity.name
              : selectedPlanet && selection.kind === "line"
                ? `${selectedPlanet.name} ${selection.lineType} · NYC ${selectedPlanet.relocMi[selection.lineType].toFixed(0)} mi · Birth City ${selectedPlanet.natalCityMi[selection.lineType].toFixed(0)} mi`
                : selectedPlanet
                  ? `${selectedPlanet.name} · ${selectedPlanet.tropStr} · Vedic ${selectedPlanet.sidStr}`
                  : ""}
          </span>
          <button
            type="button"
            onClick={() => {
              setRightOpen(true);
              setSummaryOpen(false);
              if (narrow) setLeftOpen(false);
            }}
            style={{ ...actionBtn(true), padding: "4px 8px", fontSize: 11, whiteSpace: "nowrap", flexShrink: 0 }}
          >
            Read more
          </button>
          <button
            type="button"
            aria-label="Dismiss summary"
            onClick={() => setSummaryOpen(false)}
            style={{
              width: 26,
              height: 26,
              borderRadius: 13,
              border: "1px solid rgba(145, 175, 245, 0.35)",
              background: "rgba(255,255,255,0.08)",
              color: "#FFFFFF",
              cursor: "pointer",
              fontSize: 16,
              lineHeight: "22px",
              flexShrink: 0,
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* Add Person Modal (no <form>, sandbox-safe) */}
      {addPersonOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 40,
            background: "rgba(4, 6, 17, 0.76)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 14,
          }}
        >
          <div
            style={{
              ...panelGlass,
              width: "100%",
              maxWidth: 380,
              maxHeight: "88vh",
              overflowY: "auto",
              padding: 18,
              display: "flex",
              flexDirection: "column",
              gap: 11,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 15, fontWeight: 700, color: "#FFE4A3" }}>Add Person &amp; Birthdate</span>
              <button
                type="button"
                aria-label="Close add person"
                onClick={() => setAddPersonOpen(false)}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  border: "1px solid rgba(145, 175, 245, 0.35)",
                  background: "rgba(255,255,255,0.08)",
                  color: "#FFFFFF",
                  cursor: "pointer",
                  fontSize: 18,
                  lineHeight: "26px",
                }}
              >
                ×
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 8 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 11, color: "#9AAAD4" }}>Name</span>
                <input
                  type="text"
                  placeholder="e.g. Mom, Jordan"
                  value={newName}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setNewName(e.target.value)}
                  style={{ padding: "8px 10px", borderRadius: 8, background: "#0F1736", color: "#FFFFFF", border: "1px solid rgba(145,175,245,0.3)", fontSize: 13 }}
                />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 11, color: "#9AAAD4" }}>Family Role</span>
                <select
                  aria-label="Family Role"
                  value={newRole}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => setNewRole(e.target.value as FamilyRole)}
                  style={{ padding: "8px 8px", borderRadius: 8, background: "#0F1736", color: "#FFFFFF", border: "1px solid rgba(192,132,252,0.45)", fontSize: 12.5 }}
                >
                  {FAMILY_ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 11, color: "#9AAAD4" }}>Birth Date</span>
                <input
                  type="date"
                  value={newDate}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    const v = e.target.value;
                    setNewDate(v);
                    const preset = BIRTH_CITY_PRESETS[newCityIdx];
                    if (preset?.tzName) setNewTz(String(getHistoricalUtcOffset(preset.tzName, v, newTime || "12:00", preset.tz)));
                  }}
                  style={{ padding: "8px 8px", borderRadius: 8, background: "#0F1736", color: "#FFFFFF", border: "1px solid rgba(145,175,245,0.3)", fontSize: 12.5 }}
                />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 11, color: "#9AAAD4" }}>Birth Time (24h)</span>
                <input
                  type="time"
                  value={newTime}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setNewTime(e.target.value)}
                  style={{ padding: "8px 8px", borderRadius: 8, background: "#0F1736", color: "#FFFFFF", border: "1px solid rgba(145,175,245,0.3)", fontSize: 12.5 }}
                />
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 11, color: "#9AAAD4" }}>Timezone (UTC Offset)</span>
              <select
                value={newTz}
                onChange={(e: ChangeEvent<HTMLSelectElement>) => setNewTz(e.target.value)}
                style={{ padding: "8px 10px", borderRadius: 8, background: "#0F1736", color: "#FFFFFF", border: "1px solid rgba(145,175,245,0.3)", fontSize: 12.5 }}
              >
                <option value="-4">EDT (UTC−4 · Eastern Daylight)</option>
                <option value="-5">EST / CDT (UTC−5 · Central Daylight)</option>
                <option value="-6">CST / MDT (UTC−6 · Central Standard)</option>
                <option value="-7">MST / PDT (UTC−7 · Pacific Daylight)</option>
                <option value="-8">PST (UTC−8 · Pacific Standard)</option>
                <option value="-10">HST (UTC−10 · Hawaii)</option>
                <option value="0">UTC / GMT (UTC+0 · London)</option>
                <option value="1">CET / BST (UTC+1 · Europe)</option>
              </select>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 11, color: "#9AAAD4" }}>Birthplace</span>
              <select
                value={String(newCityIdx)}
                onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                  const idx = parseInt(e.target.value, 10) || 0;
                  setNewCityIdx(idx);
                  const preset = BIRTH_CITY_PRESETS[idx];
                  if (preset) {
                    setNewLat(String(preset.lat));
                    setNewLon(String(preset.lon));
                    setNewTz(String(getHistoricalUtcOffset(preset.tzName, newDate, newTime || "12:00", preset.tz)));
                  }
                }}
                style={{ padding: "8px 10px", borderRadius: 8, background: "#0F1736", color: "#FFFFFF", border: "1px solid rgba(145,175,245,0.3)", fontSize: 12.5 }}
              >
                {BIRTH_CITY_PRESETS.map((c, idx) => (
                  <option key={c.label} value={String(idx)}>{c.label}</option>
                ))}
              </select>
            </div>

            {newCityIdx === BIRTH_CITY_PRESETS.length - 1 && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <span style={{ fontSize: 11, color: "#9AAAD4" }}>Latitude (+N / −S)</span>
                  <input
                    type="text"
                    value={newLat}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setNewLat(e.target.value)}
                    style={{ padding: "7px 8px", borderRadius: 8, background: "#0F1736", color: "#FFFFFF", border: "1px solid rgba(145,175,245,0.3)", fontSize: 12.5 }}
                  />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <span style={{ fontSize: 11, color: "#9AAAD4" }}>Longitude (+E / −W)</span>
                  <input
                    type="text"
                    value={newLon}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setNewLon(e.target.value)}
                    style={{ padding: "7px 8px", borderRadius: 8, background: "#0F1736", color: "#FFFFFF", border: "1px solid rgba(145,175,245,0.3)", fontSize: 12.5 }}
                  />
                </div>
              </div>
            )}

            {addErr && <div style={{ fontSize: 12, color: "#FCA5A5" }}>{addErr}</div>}

            <button
              type="button"
              onClick={handleSaveNewPerson}
              style={{ ...actionBtn(true), padding: "9px 12px", fontSize: 13, width: "100%" }}
            >
              Compute Map &amp; Chart
            </button>

            <div style={{ fontSize: 10.5, color: "#8FA0CE", lineHeight: 1.45 }}>
              Computes live Tropical + Vedic (Lahiri) positions and in-mundo Astrocartography lines right here. Saved only on your device — nothing is uploaded. to this Page.
            </div>
          </div>
        </div>
      )}



      {/* Places & Alerts drawer */}
      {!filmMode && step === 1 && (
        <div
          style={{
            position: "relative",
            ...panelGlass,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            marginTop: 4,
            marginBottom: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 10px 4px", gap: 8 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700 }}>Places &amp; Alerts</div>
              <div style={{ fontSize: 10.5, color: "#9AAAD4", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {personMode === "partnership" && partnerPerson
                  ? `Compare 2: ${activePerson.name} + ${partnerPerson.name}`
                  : activePerson.name}{" "}
                · ranked by closest lines
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPlacesOpen(false)}
              aria-label="Close Places and Alerts"
              style={{ ...actionBtn(false), padding: "2px 9px", fontSize: 16, lineHeight: 1.2 }}
            >
              ×
            </button>
          </div>
          <div style={{ display: "flex", gap: 5, overflowX: "auto", padding: "4px 10px 8px", flexShrink: 0 }}>
            {(
              [
                ["all", "All"],
                ["best", "Best to Live"],
                ["career", "Career"],
                ["partnership", "Shared Match"],
                ["disadvantage", "Disadvantage"],
                ["watch", "Watch Alerts"],
              ] as [PlacesFilter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPlacesFilter(id)}
                style={{ ...pillBtn(placesFilter === id, id === "disadvantage" ? "#FB7185" : "#34D399"), padding: "4px 8px", fontSize: 11, whiteSpace: "nowrap", flexShrink: 0 }}
              >
                {label}
              </button>
            ))}
          </div>
          <div style={{ overflowY: "auto", padding: "0 10px 10px", display: "flex", flexDirection: "column", gap: 6 }}>
            {visibleAlerts.length === 0 && (
              <div style={{ fontSize: 12, color: "#9AAAD4", padding: "8px 2px" }}>No cities match this filter for the current chart.</div>
            )}
            {visibleAlerts.map((alert, idx) => (
              <button
                key={alert.city.id}
                type="button"
                onClick={() => flyToAlert(alert.city)}
                style={{
                  textAlign: "left",
                  borderRadius: 10,
                  border: `1px solid ${alert.color}66`,
                  background: "rgba(8, 12, 28, 0.72)",
                  color: "#EEF2FF",
                  padding: "7px 9px",
                  cursor: "pointer",
                  fontFamily: theme.font.family,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>
                    {idx + 1}. {alert.city.name}
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: alert.color,
                      border: `1px solid ${alert.color}88`,
                      borderRadius: 999,
                      padding: "1px 7px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {alert.badge}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: "#C5D0F0", lineHeight: 1.4, marginTop: 3 }}>{alert.why}</div>
                {alert.disadvantageNote && (
                  <div style={{ fontSize: 10.5, color: "#FDA4AF", lineHeight: 1.38, marginTop: 4 }}>
                    <strong>Watch / Disadvantage:</strong> {alert.disadvantageNote}
                  </div>
                )}
              </button>
            ))}
            <div style={{ fontSize: 10, color: "#8FA0CE", lineHeight: 1.4 }}>
              Alerts compare distance to planetary lines. They are reflective, not a prediction or a guarantee.
            </div>
          </div>
        </div>
      )}

      {/* Subtle Bottom Hint Bar */}
      {!filmMode && step === 1 && (
        <div
          style={{
            position: "relative",
            ...panelGlass,
            padding: "6px 10px",
            marginTop: 4,
            marginBottom: 8,
            fontSize: 10.5,
            color: "#9AAAD4",
            zIndex: 12,
            pointerEvents: "none",
            whiteSpace: "nowrap",
            maxWidth: "calc(100% - 16px)",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {view === "wheel"
            ? narrow
              ? "Tap a planet to inspect it"
              : "Click any planet glyph to inspect Tropical + Vedic (Lahiri) degrees, houses & aspects"
            : narrow
              ? "Drag to move · Pinch or use + / − to zoom · Tap anywhere for its reading"
              : "Drag to rotate / pan · Scroll or use + / − to zoom · Tap anywhere, or a city pin, for its Life & Energies reading"}
        </div>
      )}
      {!filmMode && (
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginTop: 22, paddingTop: 16, borderTop: "1px solid rgba(148, 163, 184, 0.16)" }}>
          {step > 1 ? (
            <button type="button" onClick={() => goStep((step - 1) as FlowStep)} style={{ cursor: "pointer", padding: "10px 14px", borderRadius: 999, backgroundColor: "#11172d", border: "1px solid rgba(148, 163, 184, 0.32)", color: "#f1f5f9", fontWeight: 600, fontSize: 13, fontFamily: theme.font.family }}>
              ← Previous
            </button>
          ) : <span />}
          {step === 1 && (
            <button type="button" onClick={() => goStep(3)} style={{ cursor: "pointer", padding: "10px 16px", borderRadius: 999, backgroundColor: "#f5b942", border: "1px solid #f5b942", color: "#070913", fontWeight: 700, fontSize: 13, fontFamily: theme.font.family }}>Next: Compare →</button>
          )}
          {step === 2 && (
            <button type="button" onClick={() => goStep(3)} style={{ cursor: "pointer", padding: "10px 16px", borderRadius: 999, backgroundColor: "#f5b942", border: "1px solid #f5b942", color: "#070913", fontWeight: 700, fontSize: 13, fontFamily: theme.font.family }}>Next: 3. Compare →</button>
          )}
          {step === 3 && (
            <button type="button" onClick={() => goStep(4)} style={{ cursor: "pointer", padding: "10px 16px", borderRadius: 999, backgroundColor: "#f5b942", border: "1px solid #f5b942", color: "#070913", fontWeight: 700, fontSize: 13, fontFamily: theme.font.family }}>Next: 4. Family ({people.length}) →</button>
          )}
          {step === 4 && (
            <button type="button" onClick={() => goStep(1)} style={{ cursor: "pointer", padding: "10px 16px", borderRadius: 999, backgroundColor: "#f5b942", border: "1px solid #f5b942", color: "#070913", fontWeight: 700, fontSize: 13, fontFamily: theme.font.family }}>Back to 1. 3D Globe &amp; Places ↑</button>
          )}
        </div>
      )}

      </div>
    </div>
  );
}

export default AstroWorkspace;

const LazyNebulaPlanetZoom = lazy(() => import("./NebulaPlanetZoom"));

export { AstroWorkspace, RelLens, PLAIN_LINE, LINE_TYPE_META };
