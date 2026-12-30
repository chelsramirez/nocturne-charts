type DmLineKind = "talent" | "money" | "love" | "portrait" | "karmic" | "male" | "female";

import { type KeyboardEvent, type MouseEvent, type CSSProperties, type ChangeEvent } from "./grok-canvas";
import { DM_ARCANA, C, PLAIN_TYPE } from "./core";

const DM_PLAIN_NAME: Record<number, string> = {
  1: "The Starter", 2: "The Intuitive", 3: "The Nurturer", 4: "The Builder", 5: "The Teacher", 6: "The Chooser",
  7: "The Driver", 8: "The Fair Judge", 9: "The Wise Loner", 10: "The Lucky Flow", 11: "The Powerhouse", 12: "The New Angle",
  13: "The Reinventor", 14: "The Alchemist", 15: "The Magnet", 16: "The Breakthrough", 17: "The Shining Talent", 18: "The Dreamer",
  19: "The Radiant", 20: "The Family Healer", 21: "The Big Picture", 22: "The Free Spirit",
};

function dmReduce(n: number): number {
  let v = n;
  while (v > 22) v = String(v).split("").reduce((s, d) => s + Number(d), 0);
  return v;
}

interface DmMatrix {
  n: Record<string, number>;
  corners: [number, number, number, number];
  center: number;
  ancestral: [number, number, number, number];
  karmicInner: [number, number, number];
  karmicOuter: [number, number, number];
  talent: [number, number, number];
  portrait: [number, number, number];
  love: [number, number, number];
  money: [number, number, number];
  purposes: { sky: number; earth: number; personal: number; male: number; female: number; social: number; general: number; planetary: number };
  chakras: { name: string; plain: string; physical: number; energy: number; emotions: number }[];
  totals: { physical: number; energy: number; emotions: number };
  ring: Record<string, number>;
}

function dmFromCorners(A: number, B: number, C: number, D: number): DmMatrix {
  const r = dmReduce;
  const E = r(A + B + C + D);
  const F = r(A + B), G = r(B + C), H = r(C + D), I = r(D + A);
  const A1 = r(A + E), A2 = r(A + A1);
  const B1 = r(B + E), B2 = r(B + B1);
  const C1 = r(C + E), C2 = r(C + C1);
  const D1 = r(D + E), D2 = r(D + D1);
  const A0 = r(A1 + E), B0 = r(B1 + E);
  const F1 = r(F + E), F2 = r(F + F1);
  const G1 = r(G + E), G2 = r(G + G1);
  const H1 = r(H + E), H2 = r(H + H1);
  const I1 = r(I + E), I2 = r(I + I1);
  const X = r(C1 + D1);
  const loveMid = r(D1 + X);
  const moneyMid = r(C1 + X);
  const sky = r(B + D), earth = r(A + C);
  const personal = r(sky + earth);
  const male = r(F + H), female = r(G + I);
  const social = r(male + female);
  const general = r(personal + social);
  const planetary = r(social + general);
  const chakras = [
    { name: "Sahasrara (Crown)", plain: "Crown · purpose & connection", physical: A, energy: B, emotions: r(A + B) },
    { name: "Ajna (Third Eye)", plain: "Third Eye · intuition & vision", physical: A2, energy: B2, emotions: r(A2 + B2) },
    { name: "Vishuddha (Throat)", plain: "Throat · voice & expression", physical: A1, energy: B1, emotions: r(A1 + B1) },
    { name: "Anahata (Heart)", plain: "Heart · love & relationships", physical: A0, energy: B0, emotions: r(A0 + B0) },
    { name: "Manipura (Solar Plexus)", plain: "Solar Plexus · will & confidence", physical: E, energy: E, emotions: r(E + E) },
    { name: "Svadhisthana (Sacral)", plain: "Sacral · pleasure, creativity & money flow", physical: C1, energy: D1, emotions: r(C1 + D1) },
    { name: "Muladhara (Root)", plain: "Root · body, home & security", physical: C, energy: D, emotions: r(C + D) },
  ];
  const totals = {
    physical: r(chakras.reduce((s, c) => s + c.physical, 0)),
    energy: r(chakras.reduce((s, c) => s + c.energy, 0)),
    emotions: r(chakras.reduce((s, c) => s + c.emotions, 0)),
  };
  const decades: [number, number][] = [[0, A], [10, F], [20, B], [30, G], [40, C], [50, H], [60, D], [70, I]];
  const ring: Record<string, number> = {};
  for (let idx = 0; idx < 8; idx++) {
    const start = decades[idx][0];
    const P = decades[idx][1];
    const Q = decades[(idx + 1) % 8][1];
    const mid = r(P + Q);
    const q1 = r(P + mid), q2 = r(mid + Q);
    const e1 = r(P + q1), e3 = r(q1 + mid), e5 = r(mid + q2), e7 = r(q2 + Q);
    const pts: [number, number][] = [[0, P], [1.25, e1], [2.5, q1], [3.75, e3], [5, mid], [6.25, e5], [7.5, q2], [8.75, e7]];
    for (const [off, arc] of pts) ring[(start + off).toFixed(2)] = arc;
  }
  return {
    n: { A, B, C, D, E, F, G, H, I, A1, A2, A0, B1, B2, B0, C1, C2, D1, D2, F1, F2, G1, G2, H1, H2, I1, I2, X, LM: loveMid, MM: moneyMid },
    corners: [A, B, C, D],
    center: E,
    ancestral: [F, G, H, I],
    karmicInner: [D1, D2, D],
    karmicOuter: [D, D2, D1],
    talent: [B, B2, B1],
    portrait: [A, A2, A1],
    love: [D1, loveMid, X],
    money: [X, moneyMid, C1],
    purposes: { sky, earth, personal, male, female, social, general, planetary },
    chakras,
    totals,
    ring,
  };
}

function dmPersonal(birthDate: string): DmMatrix {
  const parts = birthDate.split("-").map(Number);
  const y = parts[0] || 1990, m = parts[1] || 1, d = parts[2] || 1;
  const A = dmReduce(d);
  const B = dmReduce(m);
  const C = dmReduce(String(y).split("").reduce((s, ch) => s + Number(ch), 0));
  const D = dmReduce(A + B + C);
  return dmFromCorners(A, B, C, D);
}

function dmCompat(p1: DmMatrix, p2: DmMatrix): DmMatrix {
  return dmFromCorners(
    dmReduce(p1.corners[0] + p2.corners[0]),
    dmReduce(p1.corners[1] + p2.corners[1]),
    dmReduce(p1.corners[2] + p2.corners[2]),
    dmReduce(p1.corners[3] + p2.corners[3])
  );
}

function dmAltCenter(p1: DmMatrix, p2: DmMatrix): number {
  return dmReduce(p1.center + p2.center);
}

interface DmAgeProgram { point: number; surface: number; oppositeAge: number; opposite: number; integration: number }

function dmAgeProgram(m: DmMatrix, point: number): DmAgeProgram {
  const surface = m.ring[point.toFixed(2)];
  const oppositeAge = (point + 40) % 80;
  const opposite = m.ring[oppositeAge.toFixed(2)];
  return { point, surface, oppositeAge, opposite, integration: dmReduce(surface + opposite) };
}

function dmAgeInfo(birthDate: string, today: Date): { age: number; point: number; nextAge: number; nextPoint: number; nextBirthday: Date } {
  const [y, m, d] = birthDate.split("-").map(Number);
  const ty = today.getFullYear();
  const hadBirthday = today.getMonth() + 1 > m || (today.getMonth() + 1 === m && today.getDate() >= d);
  const age = ty - y - (hadBirthday ? 0 : 1);
  const pointFor = (a: number) => Math.floor((a + 0.5) / 1.25 + 1e-9) * 1.25;
  const nextYear = hadBirthday ? ty + 1 : ty;
  return { age, point: pointFor(age), nextAge: age + 1, nextPoint: pointFor(age + 1), nextBirthday: new Date(nextYear, m - 1, d) };
}

function dmFmtDate(dt: Date): string {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return months[dt.getMonth()] + " " + dt.getDate() + ", " + dt.getFullYear();
}

const DM_TAIL_NAMES: Record<string, { name: string; lesson: string }> = {
  "18-6-6": { name: "Love Magic (Love and Free Will)", lesson: "Releasing idealization, self-doubt, or trying to earn affection by over-giving; choosing authentic self-worth, clear boundaries, and creative magnetism." },
  "15-5-8": { name: "Family Passions / Betrayals (Loyalty and Desire)", lesson: "Aligning strong drive and earthly passions with rock-solid family integrity, fairness, and transparent loyalty rather than temptation or control." },
};

const DM_COMPAT_TAIL_NOTES: Record<string, string> = {
  "6-20-14": "Compatibility-specific triad: Lovers (6) + Judgement (20) + Temperance (14) — choosing mutual devotion, healing family/ancestral patterns together, and practicing patient emotional alchemy.",
};

const DM_CROSS: Record<string, { title: string; plain: string; pro: string }[]> = {};

type DmCtx = { talent: string; money: string; love: string; portrait: string; karmic: string; family: string; purpose: string; shift: string };

const DM_CTX: Record<number, DmCtx> = {
  1: { talent: "starting things, pitching ideas, and turning a thought into something real", money: "income from initiative: launching, selling your own ideas, leading new projects", love: "taking the lead and bringing fresh energy, while leaving room for the other person", portrait: "confident, capable, someone who makes things happen", karmic: "learning to trust your own will without controlling or abandoning what you start", family: "a line of self-starters and leaders, with lessons about ego and follow-through", purpose: "pioneering and creating something new from your own initiative", shift: "Finish one thing you started before launching the next, and let others contribute." },
  2: { talent: "intuition, reading people, diplomacy, and sensing what is unsaid", money: "income from behind-the-scenes insight: advising, counseling, research, intuitive guidance", love: "quiet emotional depth, sensitivity, and a partner who understands without many words", portrait: "mysterious, gentle, perceptive, someone people confide in", karmic: "learning to speak your truth instead of hiding feelings or staying passive", family: "a line of quiet, intuitive keepers of family knowledge, with lessons about secrecy", purpose: "bringing intuition, unity, and diplomacy to others", shift: "Say what you sense out loud, and share one feeling you would normally keep to yourself." },
  3: { talent: "creating beauty, growing things, nurturing people, and making abundance", money: "income from beauty, care, home, creativity, and growing a business or brand", love: "warmth, affection, generosity, and building a beautiful shared home", portrait: "warm, attractive, nurturing, someone who makes others feel cared for", karmic: "learning to nurture yourself as generously as you nurture others", family: "a line tied to motherhood, home, and abundance, with lessons about control", purpose: "growing abundance, beauty, and care in business and home", shift: "Put your own care on the schedule first, and let others do things their own way." },
  4: { talent: "organizing, leading, building structure, and managing resources", money: "income from structure: management, ownership, building assets, running a business", love: "stability, protection, reliability, and a partner who builds a secure base", portrait: "solid, authoritative, dependable, someone in charge", karmic: "learning to lead without rigidity, stubbornness, or micromanaging", family: "a line of providers and authority figures, with lessons about control and responsibility", purpose: "building lasting structure, order, and stability", shift: "Delegate one decision, and let a plan be good enough instead of perfect." },
  5: { talent: "teaching, explaining, creating systems, and passing on knowledge", money: "income from expertise, teaching, mentoring, and structured knowledge", love: "loyalty, shared values, commitment, and building traditions together", portrait: "wise, trustworthy, principled, someone people ask for advice", karmic: "learning to honor values without dogma, preaching, or rigid rules", family: "a line of teachers, traditions, and family rules, with lessons about flexibility", purpose: "teaching, guiding, and building systems others can rely on", shift: "Share what you know as an invitation, not a rule, and stay open to learning yourself." },
  6: { talent: "taste, charm, relationships, and making choices that align with the heart", money: "income through aesthetics, curation, beauty, and relationship-driven brands", love: "authentic love, attraction, and choosing each other freely", portrait: "charming, attractive, warm, someone people are drawn to", karmic: "learning to choose from self-worth instead of people-pleasing or seeking approval", family: "a line shaped by love, beauty, and relationships, with lessons about choice and approval", purpose: "building loving relationships, beauty, and harmony", shift: "Make the choice that feels true to you, even if someone else is disappointed." },
  7: { talent: "drive, focus, leadership, and moving goals forward", money: "income through momentum: leading projects, travel, relocation, and goal-driven work", love: "a driven, adventurous partner who moves the relationship forward", portrait: "energetic, determined, on the move, someone who gets results", karmic: "learning to pace yourself instead of pushing into burnout or impatience", family: "a line of movers, travelers, and achievers, with lessons about patience", purpose: "directing momentum, leadership, and victory toward meaningful goals", shift: "Set one clear goal, move toward it steadily, and schedule real rest." },
  8: { talent: "pattern recognition, fairness, analysis, and seeing cause and effect", money: "income through fairness, contracts, law, structure, and honest accountability", love: "honesty, balance, and a partner who treats you fairly", portrait: "fair, composed, principled, someone who sees both sides", karmic: "learning to release harsh judgment and resentment, and to balance the scales within", family: "a line concerned with fairness, rules, and accountability, with lessons about judgment", purpose: "bringing fairness, truth, and balance", shift: "Notice where you judge yourself harshly, and offer yourself the fairness you give others." },
  9: { talent: "deep study, mastery, independent thinking, and quiet wisdom", money: "income from expertise, research, mentoring, and specialized knowledge", love: "a thoughtful, independent partner who values depth and space", portrait: "thoughtful, reserved, wise, someone with depth", karmic: "learning to share your wisdom instead of withdrawing or distrusting others", family: "a line of solitary, wise, or private people, with lessons about isolation", purpose: "deep wisdom, mastery, and mentoring", shift: "Share one insight with someone instead of keeping it to yourself." },
  10: { talent: "timing, adaptability, reading cycles, and being in the right place", money: "income through timing, flow, cycles, and opportunities that arrive naturally", love: "a relationship that feels fated or well-timed, with natural ups and downs", portrait: "lucky, easygoing, adaptable, someone things seem to work out for", karmic: "learning to trust the flow instead of forcing outcomes or drifting", family: "a line marked by changing fortunes and cycles, with lessons about trust", purpose: "flowing with cycles and trusting timing", shift: "Notice where you are forcing, and take the next step that feels like flow." },
  11: { talent: "stamina, courage, passion, and the strength to keep going", money: "income through energy, endurance, physical or passionate work, and leading by example", love: "passion, loyalty, and a strong, protective partner", portrait: "strong, energetic, confident, someone with presence", karmic: "learning to channel strength gently instead of overworking or suppressing anger", family: "a line of strong, hardworking people, with lessons about rest and patience", purpose: "using strength, courage, and stamina for good", shift: "Rest before you are exhausted, and express frustration calmly and directly." },
  12: { talent: "seeing things from a new angle, creativity, and compassionate service", money: "income through an unconventional, inventive angle and creative service", love: "compassion, patience, and seeing your partner from a fresh perspective", portrait: "unusual, creative, thoughtful, someone who sees what others miss", karmic: "learning to stop over-giving, underpricing, or playing the martyr", family: "a line of sacrifice or service, with lessons about self-worth", purpose: "offering a new perspective, creativity, and compassionate service", shift: "Charge what your work is worth, and pause before saying yes to giving more." },
  13: { talent: "reinvention, transformation, and clearing out what no longer works", money: "income through transformation: fixing, overhauling, renewing, and helping others change", love: "a transformative relationship that changes both people deeply", portrait: "intense, transformative, someone who brings change", karmic: "learning to release outgrown chapters without clinging or scorched-earth exits", family: "a line marked by endings and new beginnings, with lessons about letting go", purpose: "transformation, renewal, and clearing the old", shift: "Let one outdated thing go cleanly, and welcome the upgrade that follows." },
  14: { talent: "blending, balance, artistry, healing, and patient craftsmanship", money: "income through craft, art, healing, and patient alchemy of skills", love: "patience, balance, and a calm, healing partnership", portrait: "calm, balanced, artistic, someone who brings harmony", karmic: "learning moderation instead of swinging between extremes", family: "a line of healers, artists, and patient craftspeople, with lessons about balance", purpose: "alchemy, healing, and balanced creativity", shift: "Choose the middle path, and give creative work time to mature." },
  15: { talent: "magnetism, influence, seeing through illusions, and working with shadow", money: "income through magnetism, influence, big-ticket offers, and material mastery", love: "strong attraction and passion, with lessons about attachment and power", portrait: "magnetic, charismatic, powerful, someone hard to ignore", karmic: "learning to master temptation, control, and attachment", family: "a line with strong desires or power dynamics, with lessons about integrity", purpose: "mastering magnetism, shadow, and material power", shift: "Notice what pulls you off course, and choose the honest, long-term option." },
  16: { talent: "breakthrough insight, rebuilding, and revealing truth", money: "income through rebuilding, crisis turnaround, and breakthrough change", love: "a relationship that breaks old patterns and rebuilds stronger", portrait: "striking, intense, someone who shakes things up", karmic: "learning to allow necessary change instead of resisting until it breaks", family: "a line marked by sudden change or upheaval, with lessons about rebuilding", purpose: "spiritual breakthrough and rebuilding on stronger foundations", shift: "Welcome the change that is already coming, and rebuild deliberately." },
  17: { talent: "standout talent, creativity, inspiration, and visibility", money: "income through talent, visibility, creativity, and public recognition", love: "inspiration, hope, and a partner who sees your gifts", portrait: "bright, talented, inspiring, someone who stands out", karmic: "learning to show your gifts instead of hiding them or doubting yourself", family: "a line of talented or visible people, with lessons about confidence", purpose: "shining your talent and inspiring others", shift: "Show one piece of your work publicly, even before it feels perfect." },
  18: { talent: "imagination, dreams, intuition, and turning feelings into art", money: "income through imagination, creativity, psychology, and dream-inspired work", love: "deep emotional and intuitive connection, with lessons about illusion and anxiety", portrait: "dreamy, intuitive, sensitive, a little mysterious", karmic: "learning to clear fears, illusions, and worst-case thinking", family: "a line with hidden fears or secrets, with lessons about trust", purpose: "turning subconscious insight and dreams into creative power", shift: "Write down the fear, check it against reality, and turn it into something creative." },
  19: { talent: "warmth, leadership, generosity, and bringing success into the open", money: "income through visibility, leadership, prosperity, and generous success", love: "warmth, joy, openness, and a generous partnership", portrait: "bright, warm, successful, someone who lights up a room", karmic: "learning to shine without overextending or burning out for everyone", family: "a line of prosperous, visible, or generous people, with lessons about balance", purpose: "prosperity, joy, and warm leadership", shift: "Let yourself be seen, and protect your energy while you shine." },
  20: { talent: "intuition, a sense of calling, and healing family patterns", money: "income through reputation, family or community trust, and answering a calling", love: "family-oriented love, renewal, and healing inherited patterns together", portrait: "wise, connected to family, someone with a sense of calling", karmic: "learning to heal family scripts instead of repeating them", family: "a line carrying ancestral lessons and a call to family healing", purpose: "ancestral healing, awakening, and answering a calling", shift: "Notice one family pattern you repeat, and choose a new response." },
  21: { talent: "big-picture vision, global or online reach, and bringing things to completion", money: "income through online, global, or borderless work, relocation, and large-scale projects", love: "a partnership open to travel, relocation, and a bigger world", portrait: "worldly, open, complete, someone with a broad view", karmic: "learning to expand beyond familiar borders instead of playing small", family: "a line connected to travel, migration, or broad horizons, with lessons about expansion", purpose: "global reach, completion, and big-picture peace", shift: "Say yes to one opportunity that takes you beyond your usual borders." },
  22: { talent: "freedom, originality, playfulness, and fresh starts", money: "income through freedom, flexible work, originality, and new ventures", love: "lightness, freedom, and a partner who respects independence", portrait: "free-spirited, youthful, spontaneous, fun", karmic: "learning freedom with responsibility instead of restlessness or avoidance", family: "a line of free spirits or wanderers, with lessons about commitment", purpose: "creative freedom and fearless fresh starts", shift: "Keep your freedom, and follow through on one commitment that matters." },
};

const DM_DEEP_NOTES: Record<string, string> = {};

export default function DestinyMatrixView({ context }: { context: Record<string, any> }) {
  const { plain, isMobile, monoStack, dmPillOpen, setDmDeepOpen, setDmPillOpen, scrollSelToTop, dmDeepOpen, scrollElToTop, fontStack, activePerson, cardStyle, dmNode, setDmNode, dmToday, allPeople, compareAId, compareBId, dmCmpNode, setDmCmpNode, dmSubTab, setCompareAId, setCompareBId, activePersonId, setActivePersonId, goDmStep } = context;
const dmName = (n: number) => (plain ? DM_PLAIN_NAME[n] : DM_ARCANA[n]?.name) || String(n);

const DM_NODES: { key: string; x: number; y: number; r: number; lx: number; ly: number; pro: string; plainLabel: string; group: string }[] = [
    { key: "A", x: 56, y: 260, r: 26, lx: 22, ly: 265, pro: "Day / Portrait (A)", plainLabel: "How you come across", group: "corner" },
    { key: "B", x: 260, y: 56, r: 26, lx: 260, ly: 18, pro: "Month / Talent (B)", plainLabel: "Natural talent", group: "corner" },
    { key: "C", x: 464, y: 260, r: 26, lx: 498, ly: 265, pro: "Year / Material (C)", plainLabel: "Money & material world", group: "corner" },
    { key: "D", x: 260, y: 464, r: 26, lx: 260, ly: 508, pro: "Bottom / Karmic Task (D)", plainLabel: "Main life lesson", group: "corner" },
    { key: "F", x: 116, y: 116, r: 21, lx: 92, ly: 92, pro: "Ancestral F (Male line)", plainLabel: "Family line · top left", group: "anc" },
    { key: "G", x: 404, y: 116, r: 21, lx: 428, ly: 92, pro: "Ancestral G (Female line)", plainLabel: "Family line · top right", group: "anc" },
    { key: "H", x: 404, y: 404, r: 21, lx: 428, ly: 432, pro: "Ancestral H (Male line)", plainLabel: "Family line · bottom right", group: "anc" },
    { key: "I", x: 116, y: 404, r: 21, lx: 92, ly: 432, pro: "Ancestral I (Female line)", plainLabel: "Family line · bottom left", group: "anc" },
    { key: "E", x: 260, y: 260, r: 26, lx: 0, ly: 0, pro: "Center / Comfort Zone (E)", plainLabel: "Comfort zone", group: "center" },
    { key: "A2", x: 107, y: 260, r: 14, lx: 0, ly: 0, pro: "A2", plainLabel: "Portrait", group: "inner" },
    { key: "A1", x: 158, y: 260, r: 14, lx: 0, ly: 0, pro: "A1", plainLabel: "Portrait", group: "inner" },
    { key: "A0", x: 209, y: 260, r: 11, lx: 0, ly: 0, pro: "A0 (Heart)", plainLabel: "Heart point", group: "heart" },
    { key: "B2", x: 260, y: 107, r: 14, lx: 0, ly: 0, pro: "B2", plainLabel: "Talent", group: "inner" },
    { key: "B1", x: 260, y: 158, r: 14, lx: 0, ly: 0, pro: "B1", plainLabel: "Talent", group: "inner" },
    { key: "B0", x: 260, y: 209, r: 11, lx: 0, ly: 0, pro: "B0 (Heart)", plainLabel: "Heart point", group: "heart" },
    { key: "C2", x: 413, y: 260, r: 14, lx: 0, ly: 0, pro: "C2", plainLabel: "Material", group: "inner" },
    { key: "C1", x: 362, y: 260, r: 14, lx: 0, ly: 0, pro: "C1 (Money entry)", plainLabel: "Money entry", group: "money" },
    { key: "D2", x: 260, y: 413, r: 14, lx: 0, ly: 0, pro: "D2 (Karmic Tail middle)", plainLabel: "Karmic tail middle", group: "karmic" },
    { key: "D1", x: 260, y: 362, r: 14, lx: 0, ly: 0, pro: "D1 (Love entry)", plainLabel: "Love entry", group: "love" },
    { key: "LM", x: 285, y: 337, r: 11, lx: 0, ly: 0, pro: "Love midpoint", plainLabel: "Love midpoint", group: "love" },
    { key: "X", x: 311, y: 311, r: 14, lx: 0, ly: 0, pro: "Junction X (Love ∩ Money)", plainLabel: "Where love & money meet", group: "love" },
    { key: "MM", x: 337, y: 285, r: 11, lx: 0, ly: 0, pro: "Money midpoint", plainLabel: "Money midpoint", group: "money" },
  ];

const renderDmOctagram = (m: DmMatrix, selected: string, onPick: (k: string) => void, tag: string) => {
    const fillFor = (g: string) =>
      g === "center" ? C.gold : g === "corner" ? "#7c5a12" : g === "anc" ? "#3b2f6b" : g === "love" ? "#7a2740" : g === "money" ? "#14532d" : "#1e293b";
    return (
      <svg viewBox="0 0 520 520" role="img" aria-label="Destiny Matrix octagram" data-dm-svg={tag} style={{ width: "100%", maxWidth: 460, height: "auto", display: "block", margin: "0 auto" }}>
        <polygon points="260,56 464,260 260,464 56,260" fill="rgba(245,185,66,0.05)" stroke={C.goldBorder} strokeWidth={1.6} />
        <polygon points="116,116 404,116 404,404 116,404" fill="rgba(129,140,248,0.05)" stroke="rgba(129,140,248,0.55)" strokeWidth={1.4} />
        <line x1={56} y1={260} x2={464} y2={260} stroke="rgba(148,163,184,0.28)" strokeWidth={1} />
        <line x1={260} y1={56} x2={260} y2={464} stroke="rgba(148,163,184,0.28)" strokeWidth={1} />
        <line x1={260} y1={362} x2={362} y2={260} stroke="rgba(240,90,120,0.55)" strokeWidth={1.4} strokeDasharray="4 3" />
        {DM_NODES.map((nd) => {
          const val = m.n[nd.key];
          const on = selected === nd.key;
          const big = nd.r >= 19;
          return (
            <g
              key={nd.key}
              data-dm-node={tag + "-" + nd.key}
              data-dm-val={val}
              role="button"
              tabIndex={0}
              aria-label={(plain ? nd.plainLabel : nd.pro) + ": " + val + " " + (DM_ARCANA[val]?.name || "")}
              onClick={() => onPick(nd.key)}
              onKeyDown={(e: KeyboardEvent<SVGGElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(nd.key); } }}
              style={{ cursor: "pointer" }}
            >
              <circle cx={nd.x} cy={nd.y} r={nd.r + (on ? 4 : 0)} fill={fillFor(nd.group)} stroke={on ? "#ffffff" : big ? C.goldBorder : C.borderStrong} strokeWidth={on ? 2.5 : 1.2} />
              <text x={nd.x} y={nd.y + (big ? 6 : 4)} textAnchor="middle" fontSize={big ? 19 : nd.r >= 14 ? 13 : 11} fontWeight={700} fill={nd.group === "center" ? "#070913" : "#f8fafc"} style={{ pointerEvents: "none" }}>{val}</text>
              {big && nd.lx > 0 && !plain && (
                <text x={nd.lx} y={nd.ly} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.textMuted} style={{ pointerEvents: "none" }}>{nd.key}</text>
              )}
            </g>
          );
        })}
      </svg>
    );
  };

const renderDmReading = (m: DmMatrix, key: string, shared: boolean) => {
    const nd = DM_NODES.find((x) => x.key === key) || DM_NODES[8];
    const val = m.n[nd.key];
    const arc = DM_ARCANA[val];
    return (
      <div data-dm-reading={shared ? "compare" : "personal"} style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.goldBorder}`, borderRadius: 12, padding: 13 }}>
        <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em", color: C.cyan }}>{shared ? "Shared position · " : ""}{plain ? nd.plainLabel : nd.pro}</div>
        <div style={{ fontSize: 19, fontWeight: 700, marginTop: 3, color: C.gold }}>
          {val} · {plain ? DM_PLAIN_NAME[val] : arc?.name}
        </div>
        {!plain && <div style={{ fontSize: 12, color: C.textMuted, marginTop: 2 }}>Arcana {val} · {DM_PLAIN_NAME[val]}</div>}
        {plain && <div style={{ fontSize: 12, color: C.textMuted, marginTop: 2 }}>Card {val} · {arc?.name}</div>}
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 8, marginTop: 10 }}>
          <div style={{ backgroundColor: C.greenSoft, border: "1px solid rgba(74,222,128,0.4)", borderRadius: 9, padding: 9, fontSize: 12.5, lineHeight: 1.45 }}>
            <div style={{ fontSize: 10.5, textTransform: "uppercase", color: "#86efac", fontWeight: 700 }}>{plain ? "In Flow" : "Plus (In Flow)"}</div>
            <div style={{ marginTop: 3 }}>{arc?.plus}</div>
          </div>
          <div style={{ backgroundColor: C.roseSoft, border: `1px solid ${C.roseBorder}`, borderRadius: 9, padding: 9, fontSize: 12.5, lineHeight: 1.45 }}>
            <div style={{ fontSize: 10.5, textTransform: "uppercase", color: "#fda4af", fontWeight: 700 }}>{plain ? "When Stressed" : "Minus (When Stressed)"}</div>
            <div style={{ marginTop: 3 }}>{arc?.minus}</div>
          </div>
        </div>
      </div>
    );
  };

const dmChip = (n: number, onPick?: () => void, keyId?: string) => (
    <button
      key={keyId}
      type="button"
      onClick={onPick}
      style={{ cursor: onPick ? "pointer" : "default", display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 9px", borderRadius: 999, backgroundColor: C.bgDeep, border: `1px solid ${C.borderStrong}`, color: C.text, fontSize: 12.5 }}
    >
      <strong style={{ color: C.gold, fontFamily: monoStack }}>{n}</strong>
      <span style={{ color: C.textMuted }}>{dmName(n)}</span>
    </button>
  );

const DM_POS_ROLES: Record<DmLineKind, [string, string][]> = {
    talent: [["Spiritual gift (B)", "Core gift"], ["Creative / mental talent (B2)", "Creative & thinking talent"], ["Social / impact talent (B1)", "Talent that reaches others"]],
    money: [["Entry / Money Block (X)", "Where money starts, or gets blocked"], ["Core Income Channel / Vocation (Mid)", "Main way income flows"], ["Material Abundance Output (C1)", "What the income builds"]],
    love: [["Entry / Heart Block (D1)", "Where love starts, or gets blocked"], ["Ideal Partner Energy (Mid)", "The partner energy that fits"], ["Relationship Harmony / Lesson (X)", "The lesson that brings harmony"]],
    portrait: [["First impression (A)", "First impression"], ["Social aura (A2)", "Social aura"], ["Personal brand magnet (A1)", "Personal brand magnet"]],
    karmic: [["Past Pattern (D1)", "Past pattern"], ["Core Lesson (D2)", "Core lesson"], ["How to Clear It (D)", "How to clear it"]],
    male: [["Father's-side root (F)", "Father's-side root"], ["Father's-side thread (H)", "Father's-side thread"], ["Combined male-line gift", "Combined gift"]],
    female: [["Mother's-side root (G)", "Mother's-side root"], ["Mother's-side thread (I)", "Mother's-side thread"], ["Combined female-line gift", "Combined gift"]],
  };

const dmCtxKey = (kind: DmLineKind): keyof DmCtx => (kind === "male" || kind === "female" ? "family" : kind);

const dmArc = (n: number) => DM_ARCANA[n] || { name: String(n), plus: "", minus: "" };

const dmCtx = (n: number) => DM_CTX[n] || DM_CTX[1];

const dmLabel = (n: number) => n + " · " + dmName(n) + (plain ? " (" + dmArc(n).name + ")" : "");

const dmPill = (n: number, pillKey: string, cardKey: string, kind: DmLineKind | "purpose" | "chakra", role: string) => {
    const on = dmPillOpen === pillKey;
    return (
      <button
        type="button"
        data-dm-pill={pillKey}
        aria-expanded={on}
        onClick={(e: MouseEvent<HTMLButtonElement>) => {
          e.stopPropagation();
          setDmDeepOpen((v) => ({ ...v, [cardKey]: true }));
          setDmPillOpen(on ? "" : pillKey);
          if (!on) scrollSelToTop('[data-dm-card="' + cardKey + '"]');
        }}
        style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 9px", borderRadius: 999, backgroundColor: on ? C.goldSoft : C.bgCard, border: `1px solid ${on ? C.gold : C.borderStrong}`, color: C.text, fontSize: 12.5 }}
      >
        <strong style={{ color: C.gold, fontFamily: monoStack }}>{n}</strong>
        <span style={{ color: C.textMuted }}>{dmName(n)}</span>
      </button>
    );
  };

const renderDmPillReading = (n: number, kind: DmLineKind | "purpose" | "chakra", role: string, pillKey: string) => {
    const a = dmArc(n);
    const c = dmCtx(n);
    const ctxText = kind === "purpose" ? c.purpose : kind === "chakra" ? c.talent : c[dmCtxKey(kind)];
    const ctxLead = kind === "money" ? (plain ? "For income and work, this card is about " : "In the Money Line, this Arcana is about ")
      : kind === "love" ? (plain ? "In love and partnership, this card is about " : "In the Love Line, this Arcana is about ")
      : kind === "talent" ? (plain ? "As a talent, this card is about " : "In the Talent Line, this Arcana is about ")
      : kind === "portrait" ? (plain ? "In how others see you, this card is about " : "In the Portrait Zone, this Arcana is about ")
      : kind === "karmic" ? (plain ? "As a karmic lesson, this card is about " : "In the Karmic Tail, this Arcana is about ")
      : kind === "male" || kind === "female" ? (plain ? "As an inherited family pattern, this card is about " : "In the Ancestral Line, this Arcana is about ")
      : kind === "purpose" ? (plain ? "As a life purpose, this card is about " : "As a Purpose Arcana, this is about ")
      : (plain ? "In this energy center, this card is about " : "In the Chakra / Health Map, this Arcana is about ");
    return (
      <div data-dm-pill-reading={pillKey} style={{ marginTop: 10, backgroundColor: C.bgCard, border: `1px solid ${C.goldBorder}`, borderRadius: 10, padding: 11 }}>
        <div style={{ fontSize: 11, textTransform: "uppercase", color: C.cyan }}>{role}</div>
        <div style={{ fontSize: 16, fontWeight: 700, color: C.gold, marginTop: 2 }}>{n} · {plain ? DM_PLAIN_NAME[n] : a.name}</div>
        <div style={{ fontSize: 12, color: C.textMuted }}>{plain ? "Card " + n + " · " + a.name : "Arcana " + n + " · " + DM_PLAIN_NAME[n]}</div>
        <div style={{ fontSize: 13, lineHeight: 1.55, marginTop: 7 }}>{ctxLead}{ctxText}.</div>
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 8, marginTop: 8 }}>
          <div style={{ backgroundColor: C.greenSoft, border: "1px solid rgba(74,222,128,0.4)", borderRadius: 8, padding: 8, fontSize: 12.5, lineHeight: 1.45 }}>
            <div style={{ fontSize: 10.5, textTransform: "uppercase", color: "#86efac", fontWeight: 700 }}>{plain ? "In Flow" : "Plus (In Flow)"}</div>
            <div style={{ marginTop: 2 }}>{a.plus}</div>
          </div>
          <div style={{ backgroundColor: C.roseSoft, border: `1px solid ${C.roseBorder}`, borderRadius: 8, padding: 8, fontSize: 12.5, lineHeight: 1.45 }}>
            <div style={{ fontSize: 10.5, textTransform: "uppercase", color: "#fda4af", fontWeight: 700 }}>{plain ? "When Stressed" : "Minus (When Stressed)"}</div>
            <div style={{ marginTop: 2 }}>{a.minus}</div>
          </div>
        </div>
        <div style={{ fontSize: 12.5, lineHeight: 1.5, marginTop: 8 }}><strong style={{ color: C.gold }}>Practical Shift: </strong>{c.shift}</div>
      </div>
    );
  };

const dmPara = (title: string, body: string, tone?: "good" | "warn") => (
    <div style={{ marginTop: 8, fontSize: 12.5, lineHeight: 1.55, color: C.text }}>
      <strong style={{ color: tone === "warn" ? "#fda4af" : tone === "good" ? "#86efac" : C.gold }}>{title}: </strong>
      <span style={{ color: C.textMuted }}>{body}</span>
    </div>
  );

const renderDmLineDeep = (kind: DmLineKind, nums: number[], cardKey: string, noteKey: string, shared: boolean) => {
    const roles = DM_POS_ROLES[kind];
    const k = dmCtxKey(kind);
    const [n1, n2, n3] = nums;
    const c1 = dmCtx(n1), c2 = dmCtx(n2), c3 = dmCtx(n3);
    const note = DM_DEEP_NOTES[noteKey + "|" + kind];
    const together = shared
      ? "Together, this shared line reads: " + c1[k] + "; then " + c2[k] + "; then " + c3[k] + "."
      : "Together, this line reads: " + c1[k] + "; then " + c2[k] + "; then " + c3[k] + ".";
    return (
      <div data-dm-deep={cardKey} style={{ marginTop: 10, borderTop: `1px solid ${C.border}`, paddingTop: 8 }}>
        {note && (
          <div style={{ backgroundColor: C.goldSoft, border: `1px solid ${C.goldBorder}`, borderRadius: 9, padding: 9, fontSize: 12.5, lineHeight: 1.55 }}>
            <strong style={{ color: C.gold }}>{plain ? "Deeper reading: " : "Verified synthesis: "}</strong>{note}
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
          {nums.map((n, i) => {
            const pk = cardKey + "-p" + i;
            return (
              <div key={i}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                  <span style={{ fontSize: 12, color: C.cyan, minWidth: 0 }}>{plain ? roles[i][1] : roles[i][0]}</span>
                  {dmPill(n, pk, cardKey, kind, plain ? roles[i][1] : roles[i][0])}
                </div>
                <div style={{ fontSize: 12.5, color: C.textMuted, lineHeight: 1.5, marginTop: 3 }}>{dmLabel(n)}: {dmCtx(n)[k]}.</div>
                {dmPillOpen === pk && renderDmPillReading(n, kind, plain ? roles[i][1] : roles[i][0], pk)}
              </div>
            );
          })}
        </div>
        {dmPara(plain ? "What these mean together" : "Combined reading", together)}
        {kind === "talent" && (
          <>
            {dmPara(plain ? "How it works in real life" : "Real-life expression", "The core gift (" + dmName(n1) + ") is the natural strength underneath; the creative talent (" + dmName(n2) + ") is how it gets shaped into ideas and work; the social talent (" + dmName(n3) + ") is how it reaches and helps other people.")}
            {dmPara("Flows best when", dmArc(n1).plus.toLowerCase() + ", expressed through " + c2.talent + ".", "good")}
            {dmPara("Watch-out", dmArc(n1).minus + ". " + c1.shift, "warn")}
          </>
        )}
        {kind === "money" && (
          <>
            {dmPara("What Blocks Money", "The entry point " + dmLabel(n1) + " blocks income when stressed: " + dmArc(n1).minus + ". The core channel " + dmLabel(n2) + " leaks when: " + dmArc(n2).minus.toLowerCase() + ".", "warn")}
            {dmPara("What Unlocks Income", dmArc(n2).plus + ". Let " + dmName(n1) + " open the door in flow: " + dmArc(n1).plus.toLowerCase() + ".", "good")}
            {dmPara("Best Career / Business Alignment", "Build around " + c2.money + ", supported by " + c1.money + ", and let it grow into " + c3.money + ".")}
          </>
        )}
        {kind === "love" && (
          <>
            {dmPara("What Blocks Love", "The heart entry " + dmLabel(n1) + " blocks closeness when stressed: " + dmArc(n1).minus + ". Harmony is strained by: " + dmArc(n3).minus.toLowerCase() + ".", "warn")}
            {dmPara("What Makes Love Thrive", dmArc(n3).plus + ". The partner energy " + dmLabel(n2) + " thrives through " + c2.love + ".", "good")}
          </>
        )}
        {kind === "portrait" && (
          <>
            {dmPara("How it lands", "First impression: " + c1.portrait + ". Social aura: " + c2.portrait + ". Personal brand magnet: " + c3.portrait + ".")}
            {dmPara("Watch-out", dmArc(n1).minus + ".", "warn")}
          </>
        )}
        {kind === "karmic" && (
          <>
            {dmPara("Past Pattern", dmLabel(n1) + ": " + c1.karmic + ". Under stress: " + dmArc(n1).minus.toLowerCase() + ".")}
            {dmPara("Core Lesson", dmLabel(n2) + ": " + c2.karmic + ".")}
            {dmPara("How to Clear It", dmLabel(n3) + ": " + dmArc(n3).plus + ". " + c3.shift, "good")}
          </>
        )}
        {(kind === "male" || kind === "female") && (
          <>
            {dmPara("What was passed down", (kind === "male" ? "Through the father's side: " : "Through the mother's side: ") + c1.family + ", carried through " + c2.family + ".")}
            {dmPara("Inherited challenge", dmArc(n1).minus + ". " + dmArc(n2).minus + ".", "warn")}
            {dmPara("Hidden ancestral gift", dmLabel(n3) + ": " + dmArc(n3).plus + ".", "good")}
            {dmPara("Break the loop / claim the gift", c1.shift + " " + c3.shift)}
          </>
        )}
        <div style={{ fontSize: 11.5, color: C.textDim, marginTop: 8 }}>{plain ? "Tap any number pill for that card's reading in this line." : "Tap any Arcana pill for its contextual Plus / Minus reading."}</div>
      </div>
    );
  };

const renderDmLine = (label: string, plainLabel: string, nums: number[], note?: string, kind: DmLineKind = "talent", scope = "p", noteKey = "") => {
    const cardKey = scope + "-" + kind;
    const open = !!dmDeepOpen[cardKey];
    return (
      <div
        data-dm-card={cardKey}
        onClick={(e: MouseEvent<HTMLDivElement>) => {
          const card = e.currentTarget as HTMLElement;
          const wasOpen = !!dmDeepOpen[cardKey];
          setDmDeepOpen((v) => ({ ...v, [cardKey]: !v[cardKey] }));
          if (!wasOpen && typeof window !== "undefined") window.requestAnimationFrame(() => window.requestAnimationFrame(() => scrollElToTop(card)));
        }}
        style={{ cursor: "pointer", backgroundColor: C.bgDeep, border: `1px solid ${open ? C.goldBorder : C.border}`, borderRadius: 10, padding: 11 }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
          <div style={{ fontSize: 11, textTransform: "uppercase", color: C.gold, fontWeight: 600 }}>{plain ? plainLabel : label}</div>
          <span style={{ fontSize: 11, color: C.gold, whiteSpace: "nowrap" }}>{open ? "Hide ▾" : "Tap for deep reading ▸"}</span>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 7, alignItems: "center" }}>
          {nums.map((n, i) => (
            <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              {dmPill(n, cardKey + "-p" + i, cardKey, kind, plain ? DM_POS_ROLES[kind][i][1] : DM_POS_ROLES[kind][i][0])}
              {i < nums.length - 1 && <span style={{ color: C.textDim }}>–</span>}
            </span>
          ))}
        </div>
        {note && <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 7, lineHeight: 1.5 }}>{note}</div>}
        {open && renderDmLineDeep(kind, nums, cardKey, noteKey, scope === "c")}
      </div>
    );
  };

const renderDmChakras = (m: DmMatrix, scope = "p") => (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr 1fr 1fr", gap: 4, fontSize: 11.5, color: C.textMuted, padding: "0 8px" }}>
        <span>{plain ? "Energy center" : "Chakra"}</span>
        <span style={{ textAlign: "center" }}>{plain ? "Body" : "Physical"}</span>
        <span style={{ textAlign: "center" }}>Energy</span>
        <span style={{ textAlign: "center" }}>Emotions</span>
      </div>
      {m.chakras.map((c, idx) => {
        const cardKey = scope + "-chakra-" + idx;
        const open = !!dmDeepOpen[cardKey];
        const cols: [string, string, number][] = [[plain ? "Body" : "Physical", "body", c.physical], ["Energy", "energy", c.energy], ["Emotions", "emotions", c.emotions]];
        return (
          <div key={c.name} data-dm-card={cardKey} onClick={(e: MouseEvent<HTMLDivElement>) => {
          const card = e.currentTarget as HTMLElement;
          const wasOpen = !!dmDeepOpen[cardKey];
          setDmDeepOpen((v) => ({ ...v, [cardKey]: !v[cardKey] }));
          if (!wasOpen && typeof window !== "undefined") window.requestAnimationFrame(() => window.requestAnimationFrame(() => scrollElToTop(card)));
        }} style={{ cursor: "pointer", backgroundColor: C.bgDeep, border: `1px solid ${open ? C.goldBorder : C.border}`, borderRadius: 9, padding: "7px 8px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr 1fr 1fr", gap: 4, alignItems: "center", fontSize: 12.5 }}>
              <span>{plain ? c.plain : c.name}</span>
              {[c.physical, c.energy, c.emotions].map((v, i) => (
                <span key={i} style={{ textAlign: "center", fontFamily: monoStack, color: C.gold }} title={DM_ARCANA[v]?.name}>{v}</span>
              ))}
            </div>
            <div style={{ fontSize: 11, color: C.gold, marginTop: 3, textAlign: "right" }}>{open ? "Hide ▾" : "Tap for deep reading ▸"}</div>
            {open && (
              <div data-dm-deep={cardKey} style={{ marginTop: 6, borderTop: `1px solid ${C.border}`, paddingTop: 6 }} onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}>
                {cols.map(([lab, , v], i) => {
                  const pk = cardKey + "-p" + i;
                  const where = i === 0 ? (plain ? "in the body and daily habits" : "on the physical level") : i === 1 ? (plain ? "in energy and drive" : "on the energy level") : (plain ? "in feelings and reactions" : "on the emotional level");
                  return (
                    <div key={i} style={{ marginTop: 6 }}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                        <span style={{ fontSize: 12, color: C.cyan }}>{lab}</span>
                        {dmPill(v, pk, cardKey, "chakra", lab)}
                      </div>
                      <div style={{ fontSize: 12.5, color: C.textMuted, lineHeight: 1.5, marginTop: 3 }}>
                        {dmLabel(v)} shows up {where} as {dmCtx(v).talent}. {plain ? "In flow: " : "Plus: "}{dmArc(v).plus}. {plain ? "When stressed: " : "Minus: "}{dmArc(v).minus}.
                      </div>
                      {dmPillOpen === pk && renderDmPillReading(v, "chakra", lab + " · " + (plain ? c.plain : c.name), pk)}
                    </div>
                  );
                })}
                {dmPara(plain ? "How this center works as a whole" : "Center synthesis", "Body " + c.physical + " + Energy " + c.energy + " combine into Emotions " + c.emotions + " (" + dmName(c.emotions) + "): " + dmCtx(c.emotions).shift)}
              </div>
            )}
          </div>
        );
      })}
      <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr 1fr 1fr", gap: 4, padding: "7px 8px", borderTop: `1px solid ${C.goldBorder}`, fontWeight: 700, fontSize: 12.5 }}>
        <span>Totals</span>
        {[m.totals.physical, m.totals.energy, m.totals.emotions].map((v, i) => (
          <span key={i} style={{ textAlign: "center", fontFamily: monoStack, color: C.cyan }}>{v} <span style={{ fontWeight: 500, color: C.textMuted, fontFamily: fontStack }}>{dmName(v)}</span></span>
        ))}
      </div>
    </div>
  );

const renderDmPurposes = (m: DmMatrix, scope = "p", noteKey = "") => {
    const p = m.purposes;
    const items: [string, string, number, string, string, string][] = [
      ["Personal Purpose (20–40)", "Personal purpose · ages 20–40", p.personal, "Sky " + p.sky + " + Earth " + p.earth, "personal", "The personal purpose guides the adult years (about 20–40): what you are here to build for yourself."],
      ["Social Purpose (40–60)", "Social purpose · ages 40–60", p.social, "Male line " + p.male + " + Female line " + p.female, "social", "The social purpose guides the middle years (about 40–60): what you are here to give to family, community, and the people around you."],
      ["General / Spiritual (60+)", "Life purpose · overall", p.general, "Personal " + p.personal + " + Social " + p.social, "general", "The general purpose is the overall life and spiritual direction, combining the personal and social purposes."],
    ];
    return (
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)", gap: 9, alignItems: "start" }}>
        {items.map(([pro, pl, v, how, nk, desc]) => {
          const cardKey = scope + "-purpose-" + nk;
          const open = !!dmDeepOpen[cardKey];
          const pk = cardKey + "-p0";
          const note = DM_DEEP_NOTES[noteKey + "|" + nk];
          return (
            <div key={pro} data-dm-card={cardKey} onClick={(e: MouseEvent<HTMLDivElement>) => {
          const card = e.currentTarget as HTMLElement;
          const wasOpen = !!dmDeepOpen[cardKey];
          setDmDeepOpen((v) => ({ ...v, [cardKey]: !v[cardKey] }));
          if (!wasOpen && typeof window !== "undefined") window.requestAnimationFrame(() => window.requestAnimationFrame(() => scrollElToTop(card)));
        }} style={{ cursor: "pointer", backgroundColor: C.bgDeep, border: `1px solid ${open ? C.goldBorder : C.border}`, borderRadius: 10, padding: 11 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                <div style={{ fontSize: 11, textTransform: "uppercase", color: C.cyan }}>{plain ? pl : pro}</div>
              </div>
              <div style={{ marginTop: 6 }}>{dmPill(v, pk, cardKey, "purpose", plain ? pl : pro)}</div>
              <div style={{ fontSize: 12, color: C.textMuted, marginTop: 4 }}>{how}</div>
              <div style={{ fontSize: 12, color: C.textMuted, marginTop: 4, lineHeight: 1.45 }}>{plain ? "In flow: " : "Plus: "}{DM_ARCANA[v]?.plus}</div>
              <div style={{ fontSize: 11, color: C.gold, marginTop: 5 }}>{open ? "Hide ▾" : "Tap for deep reading ▸"}</div>
              {open && (
                <div data-dm-deep={cardKey} style={{ marginTop: 6, borderTop: `1px solid ${C.border}`, paddingTop: 4 }}>
                  {note && (
                    <div style={{ backgroundColor: C.goldSoft, border: `1px solid ${C.goldBorder}`, borderRadius: 9, padding: 9, fontSize: 12.5, lineHeight: 1.55, marginTop: 4 }}>
                      <strong style={{ color: C.gold }}>{plain ? "Deeper reading: " : "Verified synthesis: "}</strong>{note}
                    </div>
                  )}
                  {dmPara(plain ? "What this purpose is" : "Purpose meaning", desc)}
                  {dmPara(plain ? "How it shows up" : "Expression", dmLabel(v) + ": " + dmCtx(v).purpose + ".")}
                  {dmPara("Built from", how + ".")}
                  {dmPara("In flow", dmArc(v).plus + ".", "good")}
                  {dmPara("When stressed", dmArc(v).minus + ".", "warn")}
                  {dmPara("Practical Shift", dmCtx(v).shift)}
                  {dmPillOpen === pk && renderDmPillReading(v, "purpose", plain ? pl : pro, pk)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

const renderDmPersonalSection = () => {
    const m = dmPersonal(activePerson.birthDate);
    const tailKey = m.karmicInner.join("-");
    const tail = DM_TAIL_NAMES[tailKey];
    const cross = DM_CROSS[activePerson.id];
    const sub: CSSProperties = { ...cardStyle, backgroundColor: C.bgCard };
    return (
      <div data-dm-section="personal" style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 14 }}>
        <div style={{ fontSize: 13, color: C.textMuted, lineHeight: 1.55 }}>
          {plain
            ? "The Destiny Matrix turns " + activePerson.name + "'s birth date (" + activePerson.birthDate + ") into 22 life-theme cards. Tap any circle on the star diagram to read that card: how it looks in flow, and how it looks when stressed."
            : "Natalia Ladini 22 Arcana Destiny Matrix for " + activePerson.name + " (" + activePerson.birthDate + "), base-22 digit-sum reduction. Tap any node for its Arcana Plus / Minus reading."}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1.05fr 0.95fr", gap: 14, alignItems: "start" }}>
          <div style={sub}>
            {renderDmOctagram(m, dmNode, (k: string) => { setDmNode(k); scrollSelToTop('[data-dm-reading="personal"]'); }, "p")}
            <div style={{ fontSize: 11.5, color: C.textDim, marginTop: 6, textAlign: "center" }}>
              {plain ? "Gold corners = main life themes · Purple corners = family lines · Center = comfort zone" : "Personal square A–B–C–D · Ancestral square F–G–H–I · Center E"}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {renderDmReading(m, dmNode, false)}
            <div style={sub} data-dm-block="core">
              <div style={{ fontSize: 11, textTransform: "uppercase", color: C.gold, fontWeight: 700 }}>{plain ? "Core Numbers & Comfort Zone" : "Core & Center"}</div>
              <div data-dm-corners={m.corners.join("-")} style={{ fontSize: 13, marginTop: 8 }}>
                {plain ? "Corners" : "Corners A–B–C–D"}: <strong style={{ fontFamily: monoStack, color: C.gold }}>{m.corners.join("–")}</strong>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 7 }}>
                {(["A", "B", "C", "D"] as string[]).map((k, i) => dmChip(m.corners[i], () => { setDmNode(k); scrollSelToTop('[data-dm-reading="personal"]'); }, k))}
              </div>
              <div data-dm-center={m.center} style={{ fontSize: 13, marginTop: 9 }}>
                {plain ? "Comfort zone" : "Center / Comfort Zone (E)"}: <strong style={{ color: C.gold }}>{m.center} · {dmName(m.center)}</strong>
              </div>
              <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 4, lineHeight: 1.45 }}>{plain ? "When stressed: " : "Minus: "}{DM_ARCANA[m.center]?.minus}</div>
              <div data-dm-ancestral={m.ancestral.join("-")} style={{ fontSize: 13, marginTop: 9 }}>
                {plain ? "Family-line corners" : "Ancestral Corners (F, G, H, I)"}: <strong style={{ fontFamily: monoStack, color: C.gold }}>{m.ancestral.join(", ")}</strong>
                <span style={{ color: C.textMuted }}> · {m.ancestral.map((n) => dmName(n)).join(", ")}</span>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 12 }} data-dm-block="lines">
          {renderDmLine("Karmic Tail (D1–D2–D)", "Karmic tail · lessons carried in", m.karmicInner, tail ? (plain ? tail.name + " — " : "Named Program: " + tail.name + " — ") + tail.lesson : (plain ? "Also written " : "Outer-to-inner (D–D2–D1): ") + m.karmicOuter.join("–"), "karmic", "p", activePerson.id)}
          {renderDmLine("Talent Zone (B–B2–B1)", "Talent line · natural gifts", m.talent, undefined, "talent", "p", activePerson.id)}
          {renderDmLine("Money Line (X–Mid–C1)", "Money line · how income flows", m.money, undefined, "money", "p", activePerson.id)}
          {renderDmLine("Love Line (D1–Mid–X)", "Love line · how partnership flows", m.love, undefined, "love", "p", activePerson.id)}
          {renderDmLine("Portrait Zone (A–A2–A1)", "Portrait line · how others see you", m.portrait, undefined, "portrait", "p", activePerson.id)}
        </div>

        <div style={sub} data-dm-block="ancestral">
          <div style={{ fontSize: 11, textTransform: "uppercase", color: C.indigo, fontWeight: 700, marginBottom: 8 }}>{plain ? "Family Lines (inherited patterns)" : "Ancestral Lines"}</div>
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 10 }}>
            {renderDmLine("Male Line (F + H)", "Male family line", [m.ancestral[0], m.ancestral[2], m.purposes.male], (plain ? "Combined: " : "Male line sum: ") + m.purposes.male + " · " + dmName(m.purposes.male), "male", "p", activePerson.id)}
            {renderDmLine("Female Line (G + I)", "Female family line", [m.ancestral[1], m.ancestral[3], m.purposes.female], (plain ? "Combined: " : "Female line sum: ") + m.purposes.female + " · " + dmName(m.purposes.female), "female", "p", activePerson.id)}
          </div>
        </div>

        <div style={sub} data-dm-block="purposes">
          <div style={{ fontSize: 11, textTransform: "uppercase", color: C.gold, fontWeight: 700, marginBottom: 8 }}>{plain ? "3 Life Purposes" : "3 Purposes (Personal / Social / General)"}</div>
          {renderDmPurposes(m, "p", activePerson.id)}
        </div>

        <div style={sub} data-dm-block="chakras">
          <div style={{ fontSize: 11, textTransform: "uppercase", color: C.cyan, fontWeight: 700, marginBottom: 6 }}>{plain ? "Energy & Health Map (7 centers)" : "Chakra / Health Map"}</div>
          <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 6 }}>{plain ? "Each number is a life-theme card for that center. Tap a circle in the diagram to read any card." : "Physical / Energy / Emotions per chakra, with reduced totals."}</div>
          {renderDmChakras(m, "p")}
        </div>

        <div style={sub} data-dm-block="cross">
          <div style={{ fontSize: 11, textTransform: "uppercase", color: C.gold, fontWeight: 700, marginBottom: 8 }}>{plain ? "How This Connects to the Rest of the Chart" : "Cross-System Tie-In"}</div>
          {cross ? (
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 9 }}>
              {cross.map((c) => (
                <div key={c.title} style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 10, padding: 11 }}>
                  <strong style={{ fontSize: 13.5, color: C.gold }}>{c.title}</strong>
                  <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 4, lineHeight: 1.5 }}>{plain ? c.plain : c.pro}</div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 12.5, color: C.textMuted, lineHeight: 1.55 }}>
              {plain
                ? activePerson.name + "'s energy style is " + (PLAIN_TYPE[activePerson.typeHD]?.[0] || activePerson.typeHD) + " (" + activePerson.profile + "). Read the comfort-zone card " + m.center + " (" + DM_PLAIN_NAME[m.center] + ") next to that style: where they agree, the theme is stronger; where they differ, both sides describe the same person in different seasons."
                : activePerson.name + ": " + activePerson.typeHD + " " + activePerson.profile + ", " + activePerson.authority + ", " + activePerson.definition + ". Matrix Center " + m.center + " " + DM_ARCANA[m.center]?.name + ". Cross-system notes that tie the matrix to Human Design and astrology are available for the profiles they were verified on."}
            </div>
          )}
        </div>
      </div>
    );
  };

const renderDmAgeCard = () => {
    const m = dmPersonal(activePerson.birthDate);
    const info = dmAgeInfo(activePerson.birthDate, dmToday);
    const cur = dmAgeProgram(m, info.point);
    const nxt = dmAgeProgram(m, info.nextPoint);
    const block = (title: string, age: number, pr: DmAgeProgram, extra: string) => (
      <div style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 10, padding: 12 }}>
        <div style={{ fontSize: 11, textTransform: "uppercase", color: C.cyan, fontWeight: 700 }}>{title}</div>
        <div style={{ fontSize: 14, fontWeight: 700, marginTop: 3 }}>Age {age}{extra}</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8, alignItems: "center", fontSize: 12.5 }}>
          <span style={{ color: C.textMuted }}>{plain ? "Main theme" : "Surface"}</span>{dmChip(pr.surface)}
          <span style={{ color: C.textDim }}>+</span>
          <span style={{ color: C.textMuted }}>{plain ? "Hidden lesson" : "Opposite (" + pr.oppositeAge + ")"}</span>{dmChip(pr.opposite)}
          <span style={{ color: C.textDim }}>→</span>
          <span style={{ color: C.textMuted }}>{plain ? "Where it leads" : "Integration"}</span>{dmChip(pr.integration)}
        </div>
        <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 8, lineHeight: 1.5 }}>
          {plain ? "In flow: " : "Plus: "}{DM_ARCANA[pr.integration]?.plus}. {plain ? "When stressed: " : "Minus: "}{DM_ARCANA[pr.integration]?.minus}.
        </div>
        {!plain && <div style={{ fontSize: 11.5, color: C.textDim, marginTop: 4, fontFamily: monoStack }}>Ring point {pr.point} · {pr.surface}+{pr.opposite}→{pr.integration}</div>}
      </div>
    );
    return (
      <div style={{ ...cardStyle, marginTop: 14 }} data-dm-section="age">
        <div style={{ fontSize: 15, fontWeight: 700, color: C.gold }}>{plain ? "Destiny Matrix · Your Current Life Chapter" : "Destiny Matrix Age Cycle"}</div>
        <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 3, lineHeight: 1.5 }}>
          {plain
            ? activePerson.name + "'s Destiny Matrix age chapter right now, and the shift at the next birthday."
            : "0–80 age prognostic ring: surface + opposite (40 years away) → integration, for the birthday year and the next."}
        </div>
        <div data-dm-age-now={cur.surface + "+" + cur.opposite + "→" + cur.integration} data-dm-age-next={nxt.surface + "+" + nxt.opposite + "→" + nxt.integration} style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 10, marginTop: 12 }}>
          {block(plain ? "Now" : "Current birthday year", info.age, cur, "")}
          {block(plain ? "Next birthday" : "Next birthday shift", info.nextAge, nxt, " · " + dmFmtDate(info.nextBirthday))}
        </div>
      </div>
    );
  };

const renderDmCompareSection = () => {
    const pA = allPeople.find((p) => p.id === compareAId) || allPeople[1];
    const pB = allPeople.find((p) => p.id === compareBId) || allPeople[0];
    const mA = dmPersonal(pA.birthDate);
    const mB = dmPersonal(pB.birthDate);
    const cm = dmCompat(mA, mB);
    const alt = dmAltCenter(mA, mB);
    const ids = [pA.id, pB.id].sort().join("+");
    const isCB = ids === "p2+p25";
    const tailKey = cm.karmicInner.join("-");
    const tailNote = DM_COMPAT_TAIL_NOTES[tailKey];
    const mirror = mA.corners[1] === mB.corners[3] && mA.corners[3] === mB.corners[1] && mA.corners[1] !== mA.corners[3];
    const sameSky = mA.purposes.sky === mB.purposes.sky;
    const sub: CSSProperties = { backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 10, padding: 11 };
    return (
      <div style={cardStyle} data-dm-section="compare">
        <div style={{ fontSize: 15, fontWeight: 700, color: C.gold }}>{plain ? "Destiny Matrix · How Your Numbers Combine" : "Destiny Matrix Compatibility"}</div>
        <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 3, lineHeight: 1.5 }}>
          {plain
            ? "Each person's Destiny Matrix corners are added together to make one shared star for " + pA.name + " and " + pB.name + ". Tap a circle to read the shared card."
            : "Standard Natalia Ladini corner-derived compatibility: pairwise reduced sums of A, B, C, D, then Center E and all inner lines."}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1.05fr 0.95fr", gap: 14, marginTop: 12, alignItems: "start" }}>
          <div>{renderDmOctagram(cm, dmCmpNode, (k: string) => { setDmCmpNode(k); scrollSelToTop('[data-dm-reading="compare"]'); }, "c")}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {renderDmReading(cm, dmCmpNode, true)}
            <div style={sub}>
              <div data-dm-cmp-corners={cm.corners.join("-")} style={{ fontSize: 13 }}>{plain ? "Shared corners" : "Shared Corners A–B–C–D"}: <strong style={{ fontFamily: monoStack, color: C.gold }}>{cm.corners.join("–")}</strong></div>
              <div data-dm-cmp-center={cm.center} style={{ fontSize: 13, marginTop: 6 }}>
                {plain ? "Shared comfort zone" : "Shared Center (E)"}: <strong style={{ color: C.gold }}>{cm.center} · {dmName(cm.center)}</strong>
                {alt !== cm.center && <span style={{ color: C.textMuted }}> · {plain ? "another calculation method gives " : "alt position-sum school: "}{alt} · {dmName(alt)}</span>}
              </div>
              <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 4, lineHeight: 1.45 }}>{plain ? "In flow: " : "Plus: "}{DM_ARCANA[cm.center]?.plus}</div>
              <div style={{ fontSize: 13, marginTop: 6 }}>{plain ? "Shared family-line corners" : "Shared Ancestral (F, G, H, I)"}: <strong style={{ fontFamily: monoStack, color: C.gold }}>{cm.ancestral.join(", ")}</strong></div>
            </div>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)", gap: 10, marginTop: 12 }}>
          {renderDmLine("Shared Karmic Tail (D1–D2–D)", "Shared karmic tail", cm.karmicInner, tailNote, "karmic", "c", isCB ? "cb" : "")}
          {renderDmLine("Shared Love Line (D1–Mid–X)", "Shared love line", cm.love, undefined, "love", "c", isCB ? "cb" : "")}
          {renderDmLine("Shared Money Line (X–Mid–C1)", "Shared money line", cm.money, undefined, "money", "c", isCB ? "cb" : "")}
        </div>
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 11, textTransform: "uppercase", color: C.gold, fontWeight: 700, marginBottom: 8 }}>{plain ? "Shared Purposes" : "Shared Purposes (Personal / Social / General)"}</div>
          {renderDmPurposes(cm, "c", isCB ? "cb" : "")}
        </div>
        {(mirror || sameSky || isCB) && (
          <div style={{ ...sub, marginTop: 12, borderColor: C.goldBorder }} data-dm-block="mirror">
            <div style={{ fontSize: 11, textTransform: "uppercase", color: C.gold, fontWeight: 700 }}>{plain ? "Patterns Between Your Two Charts" : "Mirror Symmetry & Shared Anchors"}</div>
            {mirror && (
              <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 6, lineHeight: 1.5 }}>
                {plain ? "Mirror pattern: " : "Exact vertical mirror: "}{pA.name} has {plain ? "talent / life-lesson" : "B/D"} {mA.corners[1]}/{mA.corners[3]} ({dmName(mA.corners[1])} / {dmName(mA.corners[3])}); {pB.name} has {mB.corners[1]}/{mB.corners[3]} ({dmName(mB.corners[1])} / {dmName(mB.corners[3])}).
              </div>
            )}
            {sameSky && (
              <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 5, lineHeight: 1.5 }}>
                {plain ? "You both share the same spiritual-side number: " : "Shared Sky = "}<strong style={{ color: C.gold }}>{mA.purposes.sky} · {dmName(mA.purposes.sky)}</strong>.
              </div>
            )}
          </div>
        )}
        <div style={{ marginTop: 12 }} data-dm-block="cmp-chakras">
          <div style={{ fontSize: 11, textTransform: "uppercase", color: C.cyan, fontWeight: 700, marginBottom: 6 }}>{plain ? "Shared Energy Map" : "Shared Chakra / Health Map"}</div>
          {renderDmChakras(cm, "c")}
        </div>
      </div>
    );
  };
  return (
          <div data-testid="destiny-workspace">


            {dmSubTab === "matrix" && (
              <div style={cardStyle}>
                <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: C.gold, fontWeight: 700 }}>
                  Destiny Matrix · 22 Arcana
                </div>
                <div style={{ fontSize: isMobile ? 17 : 20, fontWeight: 700, marginTop: 3 }}>
                  {activePerson.name}&apos;s Destiny Matrix
                </div>
                {renderDmPersonalSection()}
              </div>
            )}

            {dmSubTab === "chapter" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {renderDmAgeCard()}
                {(() => {
                  const m = dmPersonal(activePerson.birthDate);
                  return (
                    <div style={cardStyle}>
                      <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: C.gold, fontWeight: 700 }}>
                        {plain ? "Core Numbers Shaping This Chapter" : "Natalia Ladini Core Anchor Numbers"}
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)", gap: 10, marginTop: 10 }}>
                        <div style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 10, padding: 12 }}>
                          <div style={{ fontSize: 11, color: C.textMuted, textTransform: "uppercase" }}>{plain ? "Comfort Zone (Center)" : "Center Arcana (E)"}</div>
                          <div style={{ fontSize: 16, fontWeight: 700, color: C.gold, marginTop: 4 }}>{m.center} · {dmName(m.center)}</div>
                          <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 4, lineHeight: 1.45 }}>{DM_ARCANA[m.center]?.plus}</div>
                        </div>
                        <div style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 10, padding: 12 }}>
                          <div style={{ fontSize: 11, color: C.textMuted, textTransform: "uppercase" }}>{plain ? "Main Corners" : "Corners A–B–C–D"}</div>
                          <div style={{ fontSize: 16, fontWeight: 700, color: C.gold, fontFamily: monoStack, marginTop: 4 }}>{m.corners.join(" – ")}</div>
                          <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 4, lineHeight: 1.45 }}>
                            {plain ? "Day portrait, natural talent, material flow, and core life lesson." : "A (Day) · B (Month) · C (Year) · D (Karmic anchor)."}
                          </div>
                        </div>
                        <div style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 10, padding: 12 }}>
                          <div style={{ fontSize: 11, color: C.textMuted, textTransform: "uppercase" }}>{plain ? "Karmic Tail" : "Karmic Tail (D1–D2–D)"}</div>
                          <div style={{ fontSize: 16, fontWeight: 700, color: C.gold, fontFamily: monoStack, marginTop: 4 }}>{m.karmicInner.join(" – ")}</div>
                          <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 4, lineHeight: 1.45 }}>
                            {plain ? "Tap Matrix Map to explore every line, purpose, and chakra." : "Full octagram breakdown and line readings in Step 1."}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {dmSubTab === "compare" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={cardStyle}>
                  <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: C.gold, fontWeight: 700, marginBottom: 8 }}>
                    {plain ? "Pick Two People to Compare" : "Destiny Matrix Compatibility Pair"}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                    <select
                      aria-label="Person A"
                      value={compareAId}
                      onChange={(e: ChangeEvent<HTMLSelectElement>) => setCompareAId(e.target.value)}
                      style={{ flex: isMobile ? "1 1 100%" : "0 1 auto", padding: "9px 11px", borderRadius: 9, backgroundColor: C.bgDeep, border: `1px solid ${C.goldBorder}`, color: C.text, fontSize: 13 }}
                    >
                      {allPeople.map((p) => (
                        <option key={p.id} value={p.id}>A: {p.name} ({p.birthDate})</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const prevA = compareAId;
                        setCompareAId(compareBId);
                        setCompareBId(prevA);
                      }}
                      style={{ cursor: "pointer", padding: "8px 12px", borderRadius: 8, backgroundColor: C.bgDeep, border: `1px solid ${C.borderStrong}`, color: C.text, fontSize: 12.5, fontWeight: 600 }}
                    >
                      ⇄ Swap
                    </button>
                    <select
                      aria-label="Person B"
                      value={compareBId}
                      onChange={(e: ChangeEvent<HTMLSelectElement>) => setCompareBId(e.target.value)}
                      style={{ flex: isMobile ? "1 1 100%" : "0 1 auto", padding: "9px 11px", borderRadius: 9, backgroundColor: C.bgDeep, border: `1px solid ${C.cyanBorder}`, color: C.text, fontSize: 13 }}
                    >
                      {allPeople.map((p) => (
                        <option key={p.id} value={p.id}>B: {p.name} ({p.birthDate})</option>
                      ))}
                    </select>
                  </div>
                </div>
                {renderDmCompareSection()}
              </div>
            )}

            {dmSubTab === "family" && (
              <div style={cardStyle}>
                <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: C.gold, fontWeight: 700 }}>
                  Family &amp; Circle · Destiny Matrix Directory ({allPeople.length})
                </div>
                <div style={{ fontSize: 13, color: C.textMuted, marginTop: 4, marginBottom: 12 }}>
                  {plain
                    ? "Tap any person to open their Destiny Matrix star, or tap Compare to see how your numbers combine."
                    : "All saved profiles with core Corners (A–B–C–D), Center Arcana (E), and Karmic Tail (D1–D2–D)."}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3, minmax(0, 1fr))", gap: 10 }}>
                  {allPeople.map((p) => {
                    const pm = dmPersonal(p.birthDate);
                    const isAct = p.id === activePersonId;
                    return (
                      <div
                        key={p.id}
                        style={{
                          backgroundColor: isAct ? C.goldSoft : C.bgDeep,
                          border: `1px solid ${isAct ? C.goldBorder : C.border}`,
                          borderRadius: 12,
                          padding: 12,
                          display: "flex",
                          flexDirection: "column",
                          gap: 6,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                          <strong style={{ fontSize: 14, color: C.text }}>{p.name}</strong>
                          <span style={{ fontSize: 11, fontFamily: monoStack, color: C.gold }}>{p.birthDate}</span>
                        </div>
                        <div style={{ fontSize: 12.5, color: C.textMuted }}>
                          {plain ? "Center" : "E"}: <strong style={{ color: C.gold }}>{pm.center} · {dmName(pm.center)}</strong>
                        </div>
                        <div style={{ fontSize: 11.5, color: C.textDim, fontFamily: monoStack }}>
                          Corners {pm.corners.join("–")} · Tail {pm.karmicInner.join("–")}
                        </div>
                        <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                          <button
                            type="button"
                            onClick={() => {
                              setActivePersonId(p.id);
                              goDmStep("matrix");
                            }}
                            style={{ flex: 1, cursor: "pointer", padding: "7px 9px", borderRadius: 8, backgroundColor: C.gold, border: "none", color: "#070913", fontWeight: 700, fontSize: 12 }}
                          >
                            Open Matrix
                          </button>
                          {p.id !== activePersonId && (
                            <button
                              type="button"
                              onClick={() => {
                                setCompareAId(activePersonId);
                                setCompareBId(p.id);
                                goDmStep("compare");
                              }}
                              style={{ flex: 1, cursor: "pointer", padding: "7px 9px", borderRadius: 8, backgroundColor: C.bgCard, border: `1px solid ${C.borderStrong}`, color: C.text, fontWeight: 600, fontSize: 12 }}
                            >
                              Compare
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* DESTINY MATRIX FOOTER NAV */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 22, paddingTop: 16, borderTop: `1px solid ${C.border}` }}>
              {dmSubTab === "chapter" ? (
                <button type="button" onClick={() => goDmStep("matrix")} style={{ cursor: "pointer", padding: "10px 14px", borderRadius: 999, backgroundColor: C.bgCard, border: `1px solid ${C.borderStrong}`, color: C.text, fontWeight: 600, fontSize: 13 }}>← 1. Matrix Map</button>
              ) : dmSubTab === "compare" ? (
                <button type="button" onClick={() => goDmStep("chapter")} style={{ cursor: "pointer", padding: "10px 14px", borderRadius: 999, backgroundColor: C.bgCard, border: `1px solid ${C.borderStrong}`, color: C.text, fontWeight: 600, fontSize: 13 }}>← 2. Life Chapter</button>
              ) : dmSubTab === "family" ? (
                <button type="button" onClick={() => goDmStep("compare")} style={{ cursor: "pointer", padding: "10px 14px", borderRadius: 999, backgroundColor: C.bgCard, border: `1px solid ${C.borderStrong}`, color: C.text, fontWeight: 600, fontSize: 13 }}>← 3. Compare</button>
              ) : <span />}
              {dmSubTab === "matrix" ? (
                <button type="button" onClick={() => goDmStep("chapter")} style={{ cursor: "pointer", padding: "10px 16px", borderRadius: 999, backgroundColor: C.gold, border: `1px solid ${C.gold}`, color: "#070913", fontWeight: 700, fontSize: 13 }}>Next: 2. Life Chapter →</button>
              ) : dmSubTab === "chapter" ? (
                <button type="button" onClick={() => goDmStep("compare")} style={{ cursor: "pointer", padding: "10px 16px", borderRadius: 999, backgroundColor: C.gold, border: `1px solid ${C.gold}`, color: "#070913", fontWeight: 700, fontSize: 13 }}>Next: 3. Compare →</button>
              ) : dmSubTab === "compare" ? (
                <button type="button" onClick={() => goDmStep("matrix")} style={{ cursor: "pointer", padding: "10px 16px", borderRadius: 999, backgroundColor: C.gold, border: `1px solid ${C.gold}`, color: "#070913", fontWeight: 700, fontSize: 13 }}>Back to Matrix Map ↑</button>
              ) : (
                <button type="button" onClick={() => goDmStep("matrix")} style={{ cursor: "pointer", padding: "10px 16px", borderRadius: 999, backgroundColor: C.gold, border: `1px solid ${C.gold}`, color: "#070913", fontWeight: 700, fontSize: 13 }}>Back to 1. Matrix Map ↑</button>
              )}
            </div>
          </div>
        );
}
