import {
  PLANET_PROFILES,
  SIGN_PROFILES,
  HOUSE_PROFILES,
  ASPECT_DYNAMICS,
  orbStrengthInfo,
  getPlanetProfile,
  extractSignName,
  hashIdx,
  type DeepAspectType,
  type RelLensType,
  type PairReadingEntry,
  type DeepReadingResult,
  type PlacementReadingResult,
} from "./readings-core";
import { PAIR_READINGS_1 } from "./readings-pairs-1";
import { PAIR_READINGS_2 } from "./readings-pairs-2";

export {
  PLANET_PROFILES,
  SIGN_PROFILES,
  HOUSE_PROFILES,
  ASPECT_DYNAMICS,
  orbStrengthInfo,
  getPlanetProfile,
  extractSignName,
  type DeepAspectType,
  type RelLensType,
  type PairReadingEntry,
  type DeepReadingResult,
  type PlacementReadingResult,
};

export const PAIR_READINGS: Record<string, PairReadingEntry> = {
  ...PAIR_READINGS_1,
  ...PAIR_READINGS_2,
};

function pairKey(aId: string, bId: string): { key: string; swapped: boolean } {
  if (aId <= bId) return { key: aId + "|" + bId, swapped: false };
  return { key: bId + "|" + aId, swapped: true };
}

function fillNames(template: string, firstOwner: string, secondOwner: string): string {
  return template.replaceAll("{A}", firstOwner).replaceAll("{B}", secondOwner);
}

function signHouseFlavor(sign: string | null, house?: number): string {
  const sp = sign ? SIGN_PROFILES[sign] : null;
  const hp = typeof house === "number" && HOUSE_PROFILES[house] ? HOUSE_PROFILES[house] : null;
  if (sp && hp && typeof house === "number") {
    return " in " + sign + " (" + sp.style + ", landing in the " + house + ordinalSuffix(house) + " house of " + hp.area + ")";
  }
  if (sp) return " in " + sign + " (" + sp.style + ")";
  if (hp && typeof house === "number") return " in the " + house + ordinalSuffix(house) + " house (" + hp.area + ")";
  return "";
}

function ordinalSuffix(h: number): string {
  return h === 1 ? "st" : h === 2 ? "nd" : h === 3 ? "rd" : "th";
}

function lensContextLine(
  lens: RelLensType,
  aName: string,
  aLabel: string,
  bName: string,
  bLabel: string,
  aspectType: DeepAspectType,
  plain: boolean
): string {
  const hard = aspectType === "Square" || aspectType === "Opposition" || aspectType === "Quincunx";
  const seed = hashIdx(lens + "|" + aLabel + "|" + bLabel + "|" + aspectType, 3);
  if (lens === "romantic") {
    const opts = hard
      ? [
          "In romance, this tension often surfaces around intimacy, timing, and reassurance—stretching " + aName + " and " + bName + " to stay curious instead of defensive when desires or tempos differ.",
          "Between partners, the spark here is real, and so is the growth edge: small misunderstandings around affection or space clear up fast when both sides name what they need plainly.",
          "In day-to-day partnership, this shows up in how you repair after friction—turning raw honesty into deeper trust rather than keeping quiet score.",
        ]
      : [
          "In romance, this adds genuine warmth to how " + aName + " and " + bName + " show affection, reassure each other, and keep attraction feeling natural over time.",
          "As partners, this is an easy channel for closeness—small everyday gestures of warmth, humor, and loyalty tend to land well here.",
          "In love, this helps balance chemistry with comfort, giving you a reliable place to reconnect even after stressful weeks.",
        ];
    return plain ? opts[seed] : "Romantic lens: " + opts[seed];
  }
  if (lens === "family") {
    const opts = hard
      ? [
          "In family life, this can show up in household routines, differing expectations, or inherited habits—improving quickly when everyone states boundaries clearly instead of hinting.",
          "At home, friction here usually means two different rhythms are sharing the same roof; naming practical agreements keeps small chores from turning emotional.",
          "Across family ties, this highlights where one person's instinct pushes against another's comfort zone, inviting calmer, more adult boundaries.",
        ]
      : [
          "In family life, this brings helpful steadiness to home routines, mutual care, and showing up for each other during busy seasons.",
          "At home, this tends to make everyday logistics, shared meals, and emotional check-ins feel warmer and more intuitive.",
          "Within the family, this is a supportive thread that makes loyalty and practical care come naturally.",
        ];
    return plain ? opts[seed] : "Family lens: " + opts[seed];
  }
  if (lens === "friend") {
    const opts = hard
      ? [
          "As friends, you may approach plans, advice, or social energy differently—which keeps the friendship honest and stimulating as long as neither person tries to steer the other.",
          "In friendship, this brings candid feedback and lively debates; giving each other room to disagree keeps the respect strong.",
          "Between friends, mismatched timing or blunt moments can pop up, yet talking them out openly usually leaves the bond stronger.",
        ]
      : [
          "As friends, this makes hanging out, trading ideas, and backing each other's goals feel easy and genuinely energizing.",
          "In friendship, this brings natural camaraderie—easy conversation, shared humor, and showing up without keeping score.",
          "Between friends, this supports effortless catch-ups and the kind of encouragement that actually moves the needle.",
        ];
    return plain ? opts[seed] : "Friend lens: " + opts[seed];
  }
  if (lens === "work") {
    const opts = hard
      ? [
          "In work or collaboration, " + aName + " and " + bName + " may move at different speeds or prioritize different details—defining clear ownership up front turns that friction into sharper execution.",
          "Professionally, this dynamic catches blind spots fast; keeping feedback direct and specific prevents ego clashes.",
          "On shared projects, you push each other's standards higher once timelines and decision rights are agreed on clearly.",
        ]
      : [
          "In work or creative collaboration, this supports smooth handoffs, constructive brainstorming, and reliable follow-through.",
          "Professionally, " + aName + " and " + bName + " complement each other's workflow well, making it easier to ship projects on time.",
          "On shared goals, this brings natural momentum—ideas and execution reinforce each other with less friction.",
        ];
    return plain ? opts[seed] : "Work lens: " + opts[seed];
  }
  const genOpts = hard
    ? [
        "Day to day, this shows up whenever " + aName + "'s " + aLabel + " and " + bName + "'s " + bLabel + " meet around decisions, communication, or pacing—pushing both sides toward clearer honesty.",
        "Over time, this contact acts like a growth engine: it rarely lets stale habits sit quietly, rewarding direct check-ins and mutual respect.",
        "In everyday moments, you notice this most when stress is high and tempos differ—pausing to translate what each side actually wants turns friction into real momentum.",
      ]
    : [
        "Day to day, this shows up as an easy pocket of goodwill whenever " + aName + "'s " + aLabel + " and " + bName + "'s " + bLabel + " interact—especially around communication, shared plans, and mutual support.",
        "Over time, this is one of the quieter strengths you can lean on when life gets hectic, keeping goodwill and curiosity alive.",
        "In everyday moments, small gestures in this area tend to land smoothly and build real trust without heavy effort.",
      ];
  return plain ? genOpts[seed] : "General lens: " + genOpts[seed];
}

export interface SynastryReadingInput {
  aName: string;
  bName: string;
  aId: string;
  bId: string;
  aPlanetName?: string;
  bPlanetName?: string;
  aSignStr?: string;
  bSignStr?: string;
  aHouse?: number;
  bHouse?: number;
  aspectType: DeepAspectType;
  orb: number;
  lens: RelLensType;
  plain: boolean;
  systemLabel?: string; // e.g. "Tropical" or "Vedic (Lahiri)"
}

export function buildSynastryReading(inp: SynastryReadingInput): DeepReadingResult {
  const pa = getPlanetProfile(inp.aId);
  const pb = getPlanetProfile(inp.bId);
  const dyn = ASPECT_DYNAMICS[inp.aspectType] ?? ASPECT_DYNAMICS.Conjunction;
  const orbInfo = orbStrengthInfo(inp.orb, true);
  const { key, swapped } = pairKey(inp.aId, inp.bId);
  const pair = PAIR_READINGS[key];

  const aSign = extractSignName(inp.aSignStr);
  const bSign = extractSignName(inp.bSignStr);
  const aFlavor = signHouseFlavor(aSign, inp.aHouse);
  const bFlavor = signHouseFlavor(bSign, inp.bHouse);
  const aLabel = inp.aPlanetName ?? pa.label;
  const bLabel = inp.bPlanetName ?? pb.label;

  const isHard = inp.aspectType === "Square" || inp.aspectType === "Opposition" || inp.aspectType === "Quincunx";
  const isConj = inp.aspectType === "Conjunction";

  const firstOwner = swapped ? inp.bName : inp.aName;
  const secondOwner = swapped ? inp.aName : inp.bName;

  // 1. Summary (1-2 crisp scannable sentences for collapsed card)
  let summary: string;
  if (pair) {
    summary = isConj ? pair.summaryConj : isHard ? pair.summaryHard : pair.summarySoft;
  } else {
    const v = hashIdx(key + "|" + inp.aspectType, 3);
    if (isConj) {
      summary = [
        inp.aName + "'s " + aLabel + " (" + pa.short + ") fuses directly with " + inp.bName + "'s " + bLabel + " (" + pb.short + "), amplifying both whenever you connect.",
        "These two energies sit side by side: " + inp.aName + "'s " + pa.short + " and " + inp.bName + "'s " + pb.short + " wake each other up immediately.",
        "A concentrated blend between " + inp.aName + "'s " + aLabel + " and " + inp.bName + "'s " + bLabel + "—intense, noticeable, and hard to ignore.",
      ][v];
    } else if (isHard) {
      summary = [
        inp.aName + "'s " + aLabel + " (" + pa.short + ") rubs against " + inp.bName + "'s " + bLabel + " (" + pb.short + "), creating lively friction that pushes both sides to grow.",
        "Dynamic tension between " + inp.aName + "'s " + pa.short + " and " + inp.bName + "'s " + pb.short + "—sparking honesty and stretching your pacing.",
        inp.aName + "'s " + aLabel + " and " + inp.bName + "'s " + bLabel + " pull from different angles, asking for clear communication instead of autopilot.",
      ][v];
    } else {
      summary = [
        inp.aName + "'s " + aLabel + " (" + pa.short + ") works smoothly with " + inp.bName + "'s " + bLabel + " (" + pb.short + "), opening an easy channel of support.",
        "Cooperative flow between " + inp.aName + "'s " + pa.short + " and " + inp.bName + "'s " + pb.short + "—a strength you can lean on day to day.",
        inp.aName + "'s " + aLabel + " and " + inp.bName + "'s " + bLabel + " reinforce each other naturally, making it easier to meet in the middle.",
      ][v];
    }
  }

  // 2. The energies (colored by sign & house)
  const energies = inp.plain
    ? inp.aName + "'s " + aLabel + aFlavor + " is driven " + pa.coreDrive + ". At its healthiest it is " + pa.healthy + ", while under stress it can slip into " + pa.shadow + ". " +
      inp.bName + "'s " + bLabel + bFlavor + " is driven " + pb.coreDrive + ", looking for " + pb.seeksInOthers + "."
    : (inp.systemLabel ? inp.systemLabel + " · " : "") +
      inp.aName + "'s " + aLabel + (inp.aSignStr ? " (" + inp.aSignStr + (inp.aHouse ? ", H" + inp.aHouse : "") + ")" : "") + " signifies " + pa.pro + " — core drive: " + pa.coreDrive + ". " +
      inp.bName + "'s " + bLabel + (inp.bSignStr ? " (" + inp.bSignStr + (inp.bHouse ? ", H" + inp.bHouse : "") + ")" : "") + " signifies " + pb.pro + " — seeks: " + pb.seeksInOthers + ".";

  // 3. How they interact (aspect dynamic + orb + BOTH directions A->B and B->A)
  let interaction: string;
  if (pair) {
    const pairDyn = isConj ? pair.interactionConj : isHard ? pair.interactionHard : pair.interactionSoft;
    const dirA = fillNames(pair.aFeelsB, firstOwner, secondOwner);
    const dirB = fillNames(pair.bFeelsA, firstOwner, secondOwner);
    interaction =
      (inp.plain ? dyn.mechanism : dyn.proMechanism) + " " +
      pairDyn + " " +
      orbInfo.explain + " " +
      (swapped ? dirB + " " + dirA : dirA + " " + dirB);
  } else {
    interaction =
      (inp.plain ? dyn.mechanism : dyn.proMechanism) + " " +
      orbInfo.explain + " " +
      inp.aName + " tends to experience " + inp.bName + " as stirring " + pa.lifeAreas + " (" + inp.bName + "'s " + bLabel + " brings " + pb.gives + "), while " +
      inp.bName + " often feels " + inp.aName + "'s " + aLabel + " bringing " + pa.gives + " right into what " + inp.bName + " wants most: " + pb.wants + ".";
  }

  // 4. How it can play out (pair-specific concrete life examples + active relationship lens)
  const lensLine = lensContextLine(inp.lens, inp.aName, aLabel, inp.bName, bLabel, inp.aspectType, inp.plain);
  const playsOut = pair
    ? pair.playsOutSynastry + " " + lensLine
    : "Because " + aLabel + " touches " + pa.lifeAreas + " and " + bLabel + " touches " + pb.lifeAreas + ", this often plays out around how you communicate, share effort, handle stress, and grow over time. " + lensLine;

  // 5. At its best / When it's off / Try this
  const atBest = pair ? pair.atBest : dyn.atBest + " Here, " + inp.aName + "'s " + pa.healthy + " side meets " + inp.bName + "'s " + pb.healthy + " side.";
  const whenOff = pair ? pair.whenOff : dyn.whenOff + " Watch for " + pa.shadow + " colliding with " + pb.shadow + ".";
  const tryThis = pair ? pair.tryThis : dyn.tryThis + " " + (hashIdx(key, 2) === 0 ? pa.synastryTip : pb.synastryTip);

  return {
    summary,
    orbBadge: (inp.plain ? orbInfo.plain : orbInfo.label) + " · " + inp.orb.toFixed(2) + "°",
    orbColor: orbInfo.color,
    orbExplain: orbInfo.explain,
    energies,
    interaction,
    playsOut,
    atBest,
    whenOff,
    tryThis,
  };
}

export interface NatalAspectReadingInput {
  personName: string;
  aId: string;
  bId: string;
  aPlanetName?: string;
  bPlanetName?: string;
  aSignStr?: string;
  bSignStr?: string;
  aHouse?: number;
  bHouse?: number;
  aspectType: DeepAspectType;
  orb: number;
  plain: boolean;
  systemLabel?: string;
}

function natalizeText(text: string): string {
  return text
    .replace(/\bbetween you and your partner\b/gi, "within your own chart")
    .replace(/\bbetween you\b/gi, "within you")
    .replace(/\byou bring out each other's\b/gi, "these placements bring out your")
    .replace(/\byou genuinely like each other's\b/gi, "your inner drive and outer presence reinforce your")
    .replace(/\byou wake each other up\b/gi, "these energies wake up your originality")
    .replace(/\byou spur each other into action\b/gi, "this pairing spurs you into action")
    .replace(/\byou inspire each other's\b/gi, "this pairing inspires your")
    .replace(/\byou inspire each other to\b/gi, "this pairing inspires you to")
    .replace(/\byou light each other up\b/gi, "these energies light you up")
    .replace(/\byou give each other\b/gi, "this pairing gives you")
    .replace(/\byou push each other's\b/gi, "this pairing pushes your")
    .replace(/\byou back each other's\b/gi, "this pairing backs your")
    .replace(/\byou genuinely elevate each other's\b/gi, "this pairing elevates your")
    .replace(/\byou can sit together in\b/gi, "you can sit calmly with")
    .replace(/\byou often sense what the other is feeling\b/gi, "your gut intuition often senses the mood before words")
    .replace(/\bhelping each other\b/gi, "helping you")
    .replace(/\bhelp each other\b/gi, "help you")
    .replace(/\beach other's\b/gi, "your own")
    .replace(/\beach other\b/gi, "both sides of yourself")
    .replace(/\bboth people's\b/gi, "both of your")
    .replace(/\bboth people\b/gi, "both sides of you")
    .replace(/\bneither person\b/gi, "neither side of you")
    .replace(/\bone person's\b/gi, "one part of your")
    .replace(/\bthe other person's\b/gi, "your other")
    .replace(/\bthe other person\b/gi, "the other part of you")
    .replace(/\byou two\b/gi, "these two drives");
}

export function buildNatalAspectReading(inp: NatalAspectReadingInput): DeepReadingResult {
  const pa = getPlanetProfile(inp.aId);
  const pb = getPlanetProfile(inp.bId);
  const dyn = ASPECT_DYNAMICS[inp.aspectType] ?? ASPECT_DYNAMICS.Conjunction;
  const orbInfo = orbStrengthInfo(inp.orb, false);
  const { key } = pairKey(inp.aId, inp.bId);
  const pair = PAIR_READINGS[key];

  const aSign = extractSignName(inp.aSignStr);
  const bSign = extractSignName(inp.bSignStr);
  const aFlavor = signHouseFlavor(aSign, inp.aHouse);
  const bFlavor = signHouseFlavor(bSign, inp.bHouse);
  const aLabel = inp.aPlanetName ?? pa.label;
  const bLabel = inp.bPlanetName ?? pb.label;

  const isHard = inp.aspectType === "Square" || inp.aspectType === "Opposition" || inp.aspectType === "Quincunx";
  const isConj = inp.aspectType === "Conjunction";

  let summary: string;
  if (pair) {
    summary = isConj ? pair.summaryConj : isHard ? pair.summaryHard : pair.summarySoft;
  } else {
    const v = hashIdx(key + "|natal|" + inp.aspectType, 3);
    if (isConj) {
      summary = [
        "Your " + aLabel + " (" + pa.short + ") and " + bLabel + " (" + pb.short + ") operate as one blended engine inside your chart.",
        "These two parts of you sit side by side: whenever your " + aLabel + " wakes up, your " + bLabel + " jumps right in with it.",
        "A tight internal blend linking " + pa.short + " directly with " + pb.short + ".",
      ][v];
    } else if (isHard) {
      summary = [
        "Internal friction between your " + aLabel + " (" + pa.short + ") and " + bLabel + " (" + pb.short + ") keeps you growing instead of settling.",
        "Two different needs inside you pull at an angle—balancing " + pa.short + " with " + pb.short + " becomes a real strength over time.",
        "Your " + aLabel + " and " + bLabel + " challenge each other constructively, turning tension into momentum when you work with both.",
      ][v];
    } else {
      summary = [
        "Your " + aLabel + " (" + pa.short + ") and " + bLabel + " (" + pb.short + ") back each other up naturally, giving you a reliable built-in talent.",
        "Easy internal teamwork between " + pa.short + " and " + pb.short + "—a part of you that flows without forcing it.",
        "These two placements cooperate smoothly, helping you align " + pa.short + " with " + pb.short + " in everyday decisions.",
      ][v];
    }
  }

  const energies = inp.plain
    ? "Your " + aLabel + aFlavor + " drives you " + pa.coreDrive + ". Your " + bLabel + bFlavor + " drives you " + pb.coreDrive + ". Together they link " + pa.lifeAreas + " with " + pb.lifeAreas + "."
    : (inp.systemLabel ? inp.systemLabel + " · " : "") +
      aLabel + (inp.aSignStr ? " (" + inp.aSignStr + (inp.aHouse ? ", H" + inp.aHouse : "") + ")" : "") + " signifies " + pa.pro + "; " +
      bLabel + (inp.bSignStr ? " (" + inp.bSignStr + (inp.bHouse ? ", H" + inp.bHouse : "") + ")" : "") + " signifies " + pb.pro + ".";

  const pairDyn = pair
    ? (isConj ? pair.interactionConj : isHard ? pair.interactionHard : pair.interactionSoft)
    : "Inside " + inp.personName + "'s chart, your " + aLabel + " brings " + pa.gives + " directly to your " + bLabel + "'s desire " + pb.wants + ".";

  const interaction = (inp.plain ? dyn.mechanism : dyn.proMechanism) + " " + pairDyn + " " + orbInfo.explain;

  const playsOut = pair
    ? pair.playsOutNatal
    : "In daily life, you can often spot this pattern when making decisions around " + pa.lifeAreas + " and " + pb.lifeAreas + ". When you are centered, your " + aLabel + " feels " + pa.healthy + " and supports your " + bLabel + " in being " + pb.healthy + "; under stress, notice if " + pa.shadow + " triggers " + pb.shadow + ".";

  const rawAtBest = pair ? pair.atBest : dyn.atBest + " Inside you, that looks like combining " + pa.healthy + " energy with " + pb.healthy + " follow-through.";
  const rawWhenOff = pair ? pair.whenOff : dyn.whenOff + " Under pressure, watch out for " + pa.shadow + " or " + pb.shadow + ".";
  const rawTryThis = pair ? pair.tryThis : dyn.tryThis + " " + (hashIdx(key + "|n", 2) === 0 ? pa.natalTip : pb.natalTip);

  return {
    summary: natalizeText(summary),
    orbBadge: (inp.plain ? orbInfo.plain : orbInfo.label) + " · " + inp.orb.toFixed(2) + "°",
    orbColor: orbInfo.color,
    orbExplain: orbInfo.explain,
    energies,
    interaction,
    playsOut,
    atBest: natalizeText(rawAtBest),
    whenOff: natalizeText(rawWhenOff),
    tryThis: natalizeText(rawTryThis),
  };
}

export interface PlacementReadingInput {
  planetId: string;
  planetName: string;
  tropStr: string;
  tropHouse: number;
  sidStr: string;
  sidHouse: number;
  retro?: boolean;
  dignityTrop?: string | null;
  dignitySid?: string | null;
  plain: boolean;
}

export function buildPlacementReadingDeep(inp: PlacementReadingInput): PlacementReadingResult {
  const pp = getPlanetProfile(inp.planetId);
  const tSign = extractSignName(inp.tropStr);
  const sSign = extractSignName(inp.sidStr);
  const tsp = tSign ? SIGN_PROFILES[tSign] : null;
  const ssp = sSign ? SIGN_PROFILES[sSign] : null;
  const thp = HOUSE_PROFILES[inp.tropHouse];
  const shp = HOUSE_PROFILES[inp.sidHouse];

  const summary =
    "Your " + inp.planetName + " (" + pp.short + ")" +
    (tSign && tsp ? " moves in a " + tSign + " style—"+ tsp.style : "") +
    (thp ? "—showing up most visibly around " + thp.area + "." : ".");

  const drive =
    "Core drive: " + pp.coreDrive.charAt(0).toUpperCase() + pp.coreDrive.slice(1) + ". " +
    "It governs " + pp.lifeAreas + ", and in other people it responds strongly to " + pp.seeksInOthers + "." +
    (inp.retro ? " Because it is retrograde in your chart, this energy often turns inward first—you process, revise, and refine it privately before showing the outside world." : "");

  const tropicalNote =
    "Tropical: " + inp.tropStr + (inp.dignityTrop ? " (" + inp.dignityTrop + ")" : "") +
    (tSign && tsp ? " — expresses through " + tSign + " (" + tsp.element + ", " + tsp.modality + "): " + tsp.style + ", bringing " + tsp.strength + "." : ".") +
    (thp ? " In House " + inp.tropHouse + " (" + thp.area + "), it plays out in " + thp.everyday + "." : "");

  const vedicNote =
    "Vedic (Lahiri): " + inp.sidStr + (inp.dignitySid ? " (" + inp.dignitySid + ")" : "") +
    (sSign && ssp
      ? (sSign === tSign
          ? " — stays in " + sSign + " in Vedic too, reinforcing that " + ssp.style + " signature."
          : " — shifts into " + sSign + " (" + ssp.element + ", " + ssp.modality + "), adding a quieter undercurrent that is " + ssp.style + ", with " + ssp.strength + ".")
      : ".") +
    (shp ? " Whole-Sign House " + inp.sidHouse + " (" + shp.area + ") highlights " + shp.everyday + "." : "");

  const atBest =
    "When balanced, your " + inp.planetName + " is " + pp.healthy +
    (tsp ? ", colored by " + tSign + "'s gift for " + tsp.strength + "." : ".");

  const whenOff =
    "Under stress, watch for " + pp.shadow +
    (tsp ? "—especially " + tSign + "'s habit of " + tsp.edge + "." : ".");

  return {
    summary,
    drive,
    tropicalNote,
    vedicNote,
    atBest,
    whenOff,
    tryThis: pp.natalTip,
  };
}
