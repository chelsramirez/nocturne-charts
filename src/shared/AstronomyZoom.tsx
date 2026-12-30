import { type PlanetData } from "../core";

interface AspectItem {
  a: string;
  b: string;
  type: "Conjunction" | "Sextile" | "Square" | "Trine" | "Opposition";
  orb: number;
}

const SOUTH_NODE_WHEEL = {
  id: "SouthNode",
  name: "South Node",
  glyph: "☋",
  color: "#D97706",
};

function computeAspectsForPlanets(planets: PlanetData[]): AspectItem[] {
  const defs: [AspectItem["type"], number, number][] = [
    ["Conjunction", 0, 7],
    ["Sextile", 60, 5],
    ["Square", 90, 6],
    ["Trine", 120, 6],
    ["Opposition", 180, 7],
  ];
  const core = planets.slice(0, 10);
  const out: AspectItem[] = [];
  for (let i = 0; i < core.length; i++) {
    for (let j = i + 1; j < core.length; j++) {
      let d = Math.abs(core[i].tropLon - core[j].tropLon) % 360;
      if (d > 180) d = 360 - d;
      for (const [type, deg, orb] of defs) {
        const diff = Math.abs(d - deg);
        if (diff <= orb) {
          out.push({ a: core[i].id, b: core[j].id, type, orb: Math.round(diff * 100) / 100 });
        }
      }
    }
  }
  return out;
}

export { AspectItem, computeAspectsForPlanets, SOUTH_NODE_WHEEL };
