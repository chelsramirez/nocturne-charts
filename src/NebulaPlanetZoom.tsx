import { useRef, useEffect, type KeyboardEvent } from "./grok-canvas";
import { fmtZodiacDeg, type PersonProfile, norm360, houseFromCusps } from "./core";
import { SOUTH_NODE_WHEEL, computeAspectsForPlanets } from "./shared/AstronomyZoom";
import { ngSignIndex, NG_SIGN_NAMES } from "./shared/CalendarZoom";

const NG_SIGN_STYLE = [
  "bold, direct, and ready to start things",
  "steady, patient, and drawn to comfort and beauty",
  "curious, quick, and full of ideas and conversation",
  "caring, protective, and guided by feeling",
  "warm, expressive, and proud in a generous way",
  "thoughtful, practical, and good at improving details",
  "fair, charming, and focused on balance and partnership",
  "intense, private, and drawn to what is deep and real",
  "optimistic, adventurous, and looking for meaning",
  "disciplined, responsible, and focused on long-term goals",
  "independent, original, and future-minded",
  "dreamy, compassionate, and imaginative",
];

const NG_HOUSE_AREAS = [
  "",
  "yourself, your body, and how you come across",
  "money, values, and what makes you feel secure",
  "communication, learning, and everyday connections",
  "home, family, and your roots",
  "creativity, romance, play, and joy",
  "daily routines, work, and health habits",
  "partnerships and one-to-one relationships",
  "shared resources, intimacy, and deep change",
  "travel, higher learning, beliefs, and big-picture meaning",
  "career, reputation, and life direction",
  "friends, groups, and hopes for the future",
  "rest, spirituality, and the inner world",
];

const NG_PLANET_ROLE: Record<string, string> = {
  Sun: "your core self, confidence, and life force",
  Moon: "your feelings, comfort, and instincts",
  Mercury: "how you think, learn, and communicate",
  Venus: "love, beauty, pleasure, and what you value",
  Mars: "drive, courage, desire, and how you take action",
  Jupiter: "growth, optimism, luck, and meaning",
  Saturn: "discipline, responsibility, and life lessons",
  Uranus: "freedom, originality, and sudden change",
  Neptune: "dreams, imagination, and spirituality",
  Pluto: "deep transformation, power, and renewal",
  Nodes: "your life direction and growth path",
  SouthNode: "familiar patterns you are growing beyond",
  Chiron: "a tender spot that can become a source of healing",
};

const NG_PLANET_LOOK: Record<string, { base: string; light: string; dark: string; glow: string }> = {
  Sun: { base: "#f6a623", light: "#fff3b0", dark: "#b45309", glow: "rgba(255, 190, 80, 0.75)" },
  Moon: { base: "#c9d3ea", light: "#ffffff", dark: "#6b7699", glow: "rgba(210, 222, 255, 0.65)" },
  Mercury: { base: "#5cc8cf", light: "#d6fbff", dark: "#1f6f78", glow: "rgba(110, 225, 230, 0.6)" },
  Venus: { base: "#f08ab8", light: "#ffe0ef", dark: "#9d3d6b", glow: "rgba(244, 150, 200, 0.65)" },
  Mars: { base: "#e0564f", light: "#ffc2b0", dark: "#7f1d1d", glow: "rgba(248, 113, 113, 0.65)" },
  Jupiter: { base: "#d9a066", light: "#fbe3c4", dark: "#7c4a1e", glow: "rgba(240, 190, 130, 0.6)" },
  Saturn: { base: "#c8b27a", light: "#f5ead0", dark: "#6b5a33", glow: "rgba(226, 206, 150, 0.55)" },
  Uranus: { base: "#5fb8e8", light: "#d8f3ff", dark: "#1d5f86", glow: "rgba(120, 205, 245, 0.6)" },
  Neptune: { base: "#6d7be0", light: "#d9deff", dark: "#2c3480", glow: "rgba(140, 150, 240, 0.65)" },
  Pluto: { base: "#9b6bc4", light: "#ecd9fb", dark: "#4a2a66", glow: "rgba(190, 140, 230, 0.6)" },
  Nodes: { base: "#e2b95a", light: "#fff1c9", dark: "#7a5a16", glow: "rgba(240, 205, 120, 0.6)" },
};

function ngDegInSign(lon: number): string {
  const parts = fmtZodiacDeg(lon).split(" ");
  return parts[parts.length - 1] || "0°00'";
}

function ngOrdinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function NebulaPlanetZoom({ person, planetId, plain, onClose }: { person: PersonProfile; planetId: string; plain: boolean; onClose: () => void }) {
  const isSouth = planetId === "SouthNode";
  const lookupId = isSouth ? "Nodes" : planetId;
  const planet = person.planets.find((p) => p.id === lookupId) || person.planets[0];
  const tropLon = isSouth ? norm360(planet.tropLon + 180) : planet.tropLon;
  const sidLon = isSouth ? norm360(planet.sidLon + 180) : planet.sidLon;
  const name = isSouth ? "South Node" : planet.name;
  const glyph = isSouth ? SOUTH_NODE_WHEEL.glyph : planet.glyph;
  const look = NG_PLANET_LOOK[isSouth ? "Nodes" : planet.id] || NG_PLANET_LOOK.Moon;
  const tIdx = ngSignIndex(tropLon);
  const sIdx = ngSignIndex(sidLon);
  const house = isSouth ? houseFromCusps(tropLon, person.natalAngles.tropCusps) : planet.tropHouse;
  const role = NG_PLANET_ROLE[isSouth ? "SouthNode" : planet.id] || "an important part of your chart";
  const aspects = computeAspectsForPlanets(person.planets).filter((a) => a.a === lookupId || a.b === lookupId).slice(0, 4);
  const first = person.name;
  const closeRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    if (closeRef.current) closeRef.current.focus({ preventScroll: true });
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const banded = planet.id === "Jupiter" || planet.id === "Saturn";
  const surface = banded
    ? "repeating-linear-gradient(8deg, " + look.light + " 0 9%, " + look.base + " 9% 20%, " + look.dark + " 20% 27%, " + look.base + " 27% 40%)"
    : "radial-gradient(circle at 32% 28%, " + look.light + " 0%, " + look.base + " 42%, " + look.dark + " 100%)";
  return (
    <div className="ng-zoom" role="dialog" aria-modal="true" aria-label={name + " close-up"} data-testid="planet-zoom">
      <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <button ref={closeRef} type="button" className="ng-btn" data-testid="planet-zoom-back" onClick={onClose}>← Back to chart</button>
        <span className="ng-muted">{first}</span>
      </div>
      <div className="ng-zoom-orb" aria-hidden="true" style={{ ["--glow" as any]: look.glow, ["--glow2" as any]: look.glow.replace(/0\.\d+\)/, "0.28)") }}>
        <div className="ng-orbit" />
        {planet.id === "Saturn" && <div className="ng-ring" />}
        <div className="ng-planet" style={{ background: surface }}>
          {planet.id === "Moon" && (
            <>
              <span style={{ position: "absolute", left: "22%", top: "30%", width: "18%", height: "18%", borderRadius: "50%", background: "rgba(70,80,110,.22)" }} />
              <span style={{ position: "absolute", left: "55%", top: "52%", width: "24%", height: "24%", borderRadius: "50%", background: "rgba(70,80,110,.18)" }} />
              <span style={{ position: "absolute", left: "40%", top: "18%", width: "10%", height: "10%", borderRadius: "50%", background: "rgba(70,80,110,.2)" }} />
            </>
          )}
          <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 44, color: "rgba(20,10,30,.78)", textShadow: "0 1px 0 rgba(255,255,255,.35)" }}>{glyph}</span>
        </div>
      </div>
      <div className="ng-zoom-card">
        <div style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: ".04em", textTransform: "uppercase", color: "#e3d5f4" }}>Planet close-up</div>
        <h3 data-ng-heading="1" style={{ fontFamily: "Fraunces, Georgia, serif", fontWeight: 500, fontSize: 26, margin: "2px 0 8px", color: "#fff6ea" }}>{name} in {NG_SIGN_NAMES[tIdx]}</h3>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
          <span className="ng-chip" style={{ background: "rgba(255,255,255,.08)" }}>Tropical: {NG_SIGN_NAMES[tIdx]} {ngDegInSign(tropLon)}</span>
          <span className="ng-chip" style={{ background: "rgba(255,255,255,.08)" }}>Vedic: {NG_SIGN_NAMES[sIdx]} {ngDegInSign(sidLon)}</span>
          {house ? <span className="ng-chip" style={{ background: "rgba(255,255,255,.08)" }}>{ngOrdinal(house)} house</span> : null}
        </div>
        <p style={{ margin: "0 0 8px", fontSize: 15, lineHeight: 1.55, color: "#fbf7ff" }}>
          {name} shows {role}. In {first}'s chart it sits in {NG_SIGN_NAMES[tIdx]}, so this part of life tends to be {NG_SIGN_STYLE[tIdx]}.
        </p>
        {house ? (
          <p style={{ margin: "0 0 8px", fontSize: 15, lineHeight: 1.55, color: "#fbf7ff" }}>
            It lives in the {ngOrdinal(house)} house, the area of {NG_HOUSE_AREAS[house] || "life"}, so that is where its energy shows up most.
          </p>
        ) : null}
        {tIdx !== sIdx ? (
          <p style={{ margin: "0 0 8px", fontSize: 15, lineHeight: 1.55, color: "#ece4f7" }}>
            In the Vedic (Lahiri) system it is in {NG_SIGN_NAMES[sIdx]}, which adds a {NG_SIGN_STYLE[sIdx].split(",")[0]} side.
          </p>
        ) : (
          <p style={{ margin: "0 0 8px", fontSize: 15, lineHeight: 1.55, color: "#ece4f7" }}>Both Tropical and Vedic place it in {NG_SIGN_NAMES[tIdx]}, so this theme is especially steady.</p>
        )}
        {aspects.length > 0 && (
          <div style={{ marginTop: 6 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#ffe9c9", marginBottom: 4 }}>Connections to other planets</div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, lineHeight: 1.5, color: "#fbf7ff" }}>
              {aspects.map((a, i) => {
                const otherId = a.a === lookupId ? a.b : a.a;
                const other = person.planets.find((p) => p.id === otherId);
                const kind = a.type === "Trine" || a.type === "Sextile" ? "flows easily with" : a.type === "Conjunction" ? "blends closely with" : "pushes and challenges";
                return <li key={i}>{plain ? "It " + kind + " " : a.type + " with "}{other ? other.name : otherId}{plain ? "." : " (" + a.orb + "° orb)"}</li>;
              })}
            </ul>
          </div>
        )}
        <div style={{ marginTop: 12 }}>
          <button type="button" className="ng-btn ng-primary" onClick={onClose}>← Back to chart</button>
        </div>
      </div>
    </div>
  );
}

export default NebulaPlanetZoom;
