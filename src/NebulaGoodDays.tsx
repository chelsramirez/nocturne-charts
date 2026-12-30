import { useState, useMemo, useEffect } from "./grok-canvas";
import { helioXYZ, norm360, degToRad, type PersonProfile, calcJulianDay } from "./core";
import { NG_SIGN_NAMES, ngSignIndex } from "./shared/CalendarZoom";

type NgTransitPos = Record<string, number>;

function ngPositionsAtJd(jd: number): NgTransitPos {
  const T = (jd - 2451545.0) / 36525.0;
  const precess = 1.396971 * T;
  const ex = helioXYZ("Earth", T);
  const out: NgTransitPos = {};
  out.Sun = norm360((Math.atan2(-ex[1], -ex[0]) * 180) / Math.PI + precess);
  const Lp = norm360(218.3164477 + 481267.88123421 * T);
  const D = degToRad(norm360(297.8501921 + 445267.1114034 * T));
  const M = degToRad(norm360(357.5291092 + 35999.0502909 * T));
  const Mp = degToRad(norm360(134.9633964 + 477198.8675055 * T));
  const F = degToRad(norm360(93.272095 + 483202.0175233 * T));
  out.Moon = norm360(Lp + 6.2888 * Math.sin(Mp) + 1.274 * Math.sin(2 * D - Mp) + 0.6583 * Math.sin(2 * D) + 0.2136 * Math.sin(2 * Mp) - 0.1851 * Math.sin(M) - 0.1143 * Math.sin(2 * F));
  for (const pname of ["Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"]) {
    const p = helioXYZ(pname, T);
    const dx = p[0] - ex[0];
    const dy = p[1] - ex[1];
    out[pname] = norm360((Math.atan2(dy, dx) * 180) / Math.PI + precess);
  }
  return out;
}

type NgDayKind = "supportive" | "mixed" | "challenging";

interface NgDayHit { text: string; value: number; transit: string; natal: string; aspect: string }

interface NgDayScore { day: number; score: number; kind: NgDayKind; hits: NgDayHit[]; moonSign: string }

const NG_TRANSIT_WEIGHT: Record<string, number> = {
  Moon: 1.1, Sun: 1.0, Mercury: 0.75, Venus: 0.9, Mars: 0.9, Jupiter: 0.45, Saturn: 0.45, Uranus: 0.3, Neptune: 0.25, Pluto: 0.25,
};

const NG_NATAL_WEIGHT: Record<string, number> = {
  Sun: 1.2, Moon: 1.2, Mercury: 0.8, Venus: 1.0, Mars: 0.9, Jupiter: 0.85, Saturn: 0.85, Nodes: 0.6, ASC: 0.95, MC: 0.85,
};

const NG_NATAL_THEME: Record<string, string> = {
  Sun: "confidence and vitality", Moon: "feelings and comfort", Mercury: "thinking and conversations", Venus: "love, money, and ease",
  Mars: "drive and action", Jupiter: "growth and opportunity", Saturn: "responsibilities and structure", Nodes: "life direction",
  ASC: "personal presence and energy", MC: "career and public path",
};

const NG_TARA_NAMES = ["", "Janma (Birth)", "Sampat (Wealth)", "Vipat (Friction)", "Kshema (Ease)", "Pratyak (Obstacle)", "Sadhaka (Achievement)", "Naidhana (Caution)", "Mitra (Friend)", "Parama Mitra (Great Friend)"];

const NG_TARA_TONE: Record<number, number> = { 1: 0, 2: 0.75, 3: -0.75, 4: 0.75, 5: -0.65, 6: 0.7, 7: -0.85, 8: 0.7, 9: 0.8 };

const NG_CHANDRA_TONE: Record<number, number> = { 1: 0.5, 2: 0, 3: 0.5, 4: -0.45, 5: 0.15, 6: 0.5, 7: 0.55, 8: -0.75, 9: 0.15, 10: 0.55, 11: 0.65, 12: -0.6 };

function ngAspectBetween(a: number, b: number): { name: string; diff: number; orb: number } | null {
  let d = Math.abs(a - b) % 360;
  if (d > 180) d = 360 - d;
  const defs: [string, number, number][] = [["conjunction", 0, 6], ["sextile", 60, 4], ["square", 90, 5], ["trine", 120, 5], ["opposition", 180, 6]];
  for (const [name, deg, orb] of defs) {
    const diff = Math.abs(d - deg);
    if (diff <= orb) return { name, diff, orb };
  }
  return null;
}

function getViewerTzOffsetHours(): number {
  if (typeof Date !== "undefined") {
    try {
      const off = -new Date().getTimezoneOffset() / 60;
      if (Number.isFinite(off)) return Math.round(off * 4) / 4;
    } catch {
      // ignore
    }
  }
  return -6;
}

function ngScoreDay(person: PersonProfile, year: number, month: number, day: number, localTzHours?: number): NgDayScore {
  const tz = typeof localTzHours === "number" && Number.isFinite(localTzHours) ? localTzHours : getViewerTzOffsetHours();
  const jd = calcJulianDay(year, month, day, 12 - tz);
  const tr = ngPositionsAtJd(jd);
  const natalTargets: { id: string; label: string; lon: number }[] = [];
  for (const nId of ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Nodes"]) {
    const np = person.planets.find((p) => p.id === nId);
    if (np) natalTargets.push({ id: nId, label: nId === "Nodes" ? "North Node" : nId, lon: np.tropLon });
  }
  if (person.natalAngles) {
    natalTargets.push({ id: "ASC", label: "Ascendant", lon: person.natalAngles.tropAsc });
    natalTargets.push({ id: "MC", label: "Midheaven", lon: person.natalAngles.tropMc });
  }
  const hits: NgDayHit[] = [];
  let score = 0;
  for (const tId of Object.keys(NG_TRANSIT_WEIGHT)) {
    for (const nt of natalTargets) {
      const asp = ngAspectBetween(tr[tId], nt.lon);
      if (!asp) continue;
      const strength = 1 - asp.diff / (asp.orb + 1);
      let tone = 0;
      if (asp.name === "trine") tone = 2;
      else if (asp.name === "sextile") tone = 1.4;
      else if (asp.name === "square") tone = -2;
      else if (asp.name === "opposition") tone = -1.6;
      else {
        tone = tId === "Saturn" || tId === "Pluto" ? -1.2 : tId === "Mars" || tId === "Uranus" ? -0.6 : nt.id === "Saturn" ? -0.6 : 1.5;
      }
      const value = tone * (NG_TRANSIT_WEIGHT[tId] || 1) * (NG_NATAL_WEIGHT[nt.id] || 1) * strength;
      score += value;
      const rel = asp.name === "conjunction" ? "meets" : asp.name === "opposition" ? "stands opposite" : asp.name === "square" ? "squares" : asp.name === "trine" ? "trines" : "sextiles";
      const text = value >= 0
        ? "Transiting " + tId + " " + rel + " your natal " + nt.label + ", supporting " + (NG_NATAL_THEME[nt.id] || "this area") + "."
        : "Transiting " + tId + " " + rel + " your natal " + nt.label + ", making " + (NG_NATAL_THEME[nt.id] || "this area") + " feel like more effort.";
      hits.push({ text, value, transit: tId, natal: nt.label, aspect: asp.name });
    }
  }
  // Vedic Moon cross-check (Lahiri Tara Bala + Chandra Bala)
  const natalMoon = person.planets.find((p) => p.id === "Moon");
  if (natalMoon) {
    const ayan = 23.8531 + 0.0139697 * (year + (month - 1) / 12 - 2000);
    const trMoonSid = norm360(tr.Moon - ayan);
    const trNak = Math.floor(trMoonSid / (360 / 27));
    const nNak = Math.floor(norm360(natalMoon.sidLon) / (360 / 27));
    const taraIdx = (((trNak - nNak + 27) % 27) % 9) + 1;
    const trSign = Math.floor(trMoonSid / 30);
    const nSign = Math.floor(norm360(natalMoon.sidLon) / 30);
    const chandraIdx = ((trSign - nSign + 12) % 12) + 1;
    const vedicVal = (NG_TARA_TONE[taraIdx] || 0) + (NG_CHANDRA_TONE[chandraIdx] || 0);
    score += vedicVal;
    const vText = vedicVal > 0.35
      ? `Vedic Moon cross-check: ${NG_TARA_NAMES[taraIdx]} Tara & Chandra House ${chandraIdx} support smooth flow.`
      : vedicVal < -0.35
      ? `Vedic Moon cross-check: ${NG_TARA_NAMES[taraIdx]} Tara & Chandra House ${chandraIdx} advise patience.`
      : `Vedic Moon cross-check: ${NG_TARA_NAMES[taraIdx]} Tara & Chandra House ${chandraIdx} (steady/neutral).`;
    hits.push({ text: vText, value: vedicVal, transit: "Vedic Moon", natal: "Natal Moon", aspect: "tara/chandra" });
  }
  hits.sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  const kind: NgDayKind = score >= 1.5 ? "supportive" : score <= -1.5 ? "challenging" : "mixed";
  return { day, score: Math.round(score * 100) / 100, kind, hits, moonSign: NG_SIGN_NAMES[ngSignIndex(tr.Moon)] };
}

const NG_KIND_LABEL: Record<NgDayKind, string> = { supportive: "Supportive", mixed: "Mixed", challenging: "Challenging" };

const NG_KIND_COLOR: Record<NgDayKind, { bg: string; border: string; dot: string }> = {
  supportive: { bg: "rgba(167, 243, 208, 0.22)", border: "rgba(167, 243, 208, 0.75)", dot: "#a7f3d0" },
  mixed: { bg: "rgba(241, 223, 239, 0.14)", border: "rgba(241, 223, 239, 0.45)", dot: "#f1dfef" },
  challenging: { bg: "rgba(216, 160, 200, 0.20)", border: "rgba(232, 160, 190, 0.75)", dot: "#f0a8c8" },
};

const NG_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function NebulaGoodDays({ person, onBack }: { person: PersonProfile; onBack: () => void }) {
  const [ym, setYm] = useState<{ y: number; m: number }>({ y: 2027, m: 0 });
  const daysInMonth = new Date(Date.UTC(ym.y, ym.m + 1, 0)).getUTCDate();
  const firstDow = new Date(Date.UTC(ym.y, ym.m, 1)).getUTCDay();
  const viewerTz = useMemo(() => getViewerTzOffsetHours(), []);
  const viewerTzLabel = viewerTz >= 0 ? `UTC+${viewerTz}` : `UTC${viewerTz}`;
  const days = useMemo(() => {
    const out: NgDayScore[] = [];
    for (let d = 1; d <= daysInMonth; d++) out.push(ngScoreDay(person, ym.y, ym.m + 1, d, viewerTz));
    return out;
  }, [person, ym, daysInMonth, viewerTz]);
  const [selected, setSelected] = useState<number>(1);
  useEffect(() => { setSelected(1); }, [ym, person.id]);
  const sel = days[Math.min(selected, days.length) - 1] || days[0];
  const counts = { supportive: 0, mixed: 0, challenging: 0 } as Record<NgDayKind, number>;
  days.forEach((d) => { counts[d.kind] += 1; });
  const move = (delta: number) => {
    setYm((prev) => {
      const idx = prev.y * 12 + prev.m + delta;
      return { y: Math.floor(idx / 12), m: ((idx % 12) + 12) % 12 };
    });
  };
  const best = [...days].filter((d) => d.kind === "supportive").sort((a, b) => b.score - a.score).slice(0, 3);
  return (
    <section className="ng-panel" data-testid="good-days-panel" aria-label="Good days calendar">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
        <button type="button" className="ng-btn" data-testid="feature-back" onClick={onBack}>← Back to Birth Chart</button>
        <span className="ng-muted">For {person.name}</span>
      </div>
      <h2 data-ng-heading="1">Good Days Calendar</h2>
      <p className="ng-muted" style={{ margin: "0 0 12px" }}>Each day is scored at 12:00 local time ({viewerTzLabel}) using absolute thresholds (≥ +1.5 Supportive, ≤ −1.5 Challenging, between Mixed) across Tropical transits (Sun through Pluto to natal planets, Ascendant, and Midheaven) plus a Vedic Moon cross-check (Tara Bala & Chandra Bala). Months that are genuinely supportive stay supportive without artificially forcing challenging days.</p>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
        <button type="button" className="ng-btn" aria-label="Previous month" onClick={() => move(-1)}>‹</button>
        <div data-ng-heading="1" style={{ fontFamily: "Fraunces, Georgia, serif", fontSize: 22, color: "#fff6ea" }}>{NG_MONTHS[ym.m]} {ym.y}</div>
        <button type="button" className="ng-btn" aria-label="Next month" onClick={() => move(1)}>›</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4, marginBottom: 4 }}>
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d} style={{ textAlign: "center", fontSize: 12, fontWeight: 700, color: "#d8cdea" }}>{d}</div>)}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4 }} data-testid="good-days-grid">
        {Array.from({ length: firstDow }).map((_, i) => <div key={"e" + i} />)}
        {days.map((d) => {
          const c = NG_KIND_COLOR[d.kind];
          const on = d.day === sel.day;
          return (
            <button
              key={d.day}
              type="button"
              data-testid={"day-" + d.day}
              data-kind={d.kind} data-score={d.score}
              aria-pressed={on}
              aria-label={NG_MONTHS[ym.m] + " " + d.day + ", " + NG_KIND_LABEL[d.kind]}
              onClick={() => setSelected(d.day)}
              style={{ cursor: "pointer", minHeight: 46, borderRadius: 12, border: (on ? "2px solid #fff6ea" : "1px solid " + c.border), background: c.bg, color: "#fbf7ff", fontWeight: 700, fontSize: 14, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, padding: 2 }}
            >
              <span>{d.day}</span>
              <span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: 4, background: c.dot, display: "block" }} />
            </button>
          );
        })}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "12px 0" }}>
        {(["supportive", "mixed", "challenging"] as NgDayKind[]).map((k) => (
          <span key={k} className="ng-chip" style={{ background: NG_KIND_COLOR[k].bg, borderColor: NG_KIND_COLOR[k].border }}>
            <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 4, background: NG_KIND_COLOR[k].dot, display: "inline-block" }} />
            {NG_KIND_LABEL[k]} · {counts[k]}
          </span>
        ))}
      </div>
      {sel && (
        <div data-testid="day-detail" style={{ borderRadius: 18, padding: 14, background: "rgba(20,12,38,.78)", border: "1px solid " + NG_KIND_COLOR[sel.kind].border }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <h3 data-ng-heading="1" style={{ margin: 0 }}>{NG_MONTHS[ym.m]} {sel.day}</h3>
            <span className="ng-chip" style={{ background: NG_KIND_COLOR[sel.kind].bg, borderColor: NG_KIND_COLOR[sel.kind].border }}>{NG_KIND_LABEL[sel.kind]} day</span>
          </div>
          <p style={{ margin: "8px 0", fontSize: 15, lineHeight: 1.5 }}>
            {sel.kind === "supportive"
              ? "The sky is mostly working with your chart today. Good for starting things, asking, and connecting."
              : sel.kind === "challenging"
                ? "Several influences press on your chart today. Go gently, leave extra time, and keep plans flexible."
                : "Supportive and challenging influences balance out today. A steady day for normal plans."}
            {" "}The Moon is in {sel.moonSign}.
          </p>
          {sel.hits.length > 0 ? (
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, lineHeight: 1.5 }}>
              {sel.hits.slice(0, 4).map((h, i) => <li key={i} style={{ marginBottom: 4 }}>{h.text}</li>)}
            </ul>
          ) : (
            <p className="ng-muted" style={{ margin: 0 }}>No close aspects between today's planets and this chart, so the day is fairly neutral.</p>
          )}
        </div>
      )}
      {best.length > 0 && (
        <p className="ng-muted" style={{ margin: "12px 0 0" }}>Most supportive days this month: {best.map((d) => NG_MONTHS[ym.m] + " " + d.day).join(", ")}.</p>
      )}
      <p className="ng-muted" style={{ margin: "8px 0 0", fontSize: 12.5 }}>For reflection and planning, not a prediction.</p>
    </section>
  );
}

export default NebulaGoodDays;
