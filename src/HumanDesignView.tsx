import { type ReactNode, type MouseEvent, type ChangeEvent, useRef, useState, useEffect, type PointerEvent, type CSSProperties } from "./grok-canvas";
import { type Pick3D, gateCenterMap, CHANNELS, type AuraNow, auraPlay, auraEngine, CENTER_FREQ, CENTERS, PLAIN_CENTER_SHORT, C, liveTransitGatesNow, GATE_DICT, GATES_ENRICHED, PLAIN_TYPE, type CompareLens, GATE_OPENINGS_2026_2027, isWindowLive, windowBounds, type WindowLike, type PersonHD, type CenterMeta, auraStopNodes, type ChannelMeta } from "./core";

interface GateTimingEntry {
  planet: string;
  gate: number;
  openCT: string;
  closeCT: string;
  startedBefore: boolean;
  endsAfter: boolean;
  status: "LIVE NOW" | "OPENS SOON" | "UPCOMING";
  rawOpen?: string;
  rawClose?: string;
}

function chicagoDateLabel(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(now).toUpperCase();
}

function isWindowUpcoming(w: WindowLike, nowMs: number): boolean {
  return windowBounds(w).open > nowMs;
}

function getGateOpenings(gate: number): GateTimingEntry[] {
  const list = GATE_OPENINGS_2026_2027.filter((w) => w[1] === gate).map((w) => {
    const startedBefore = w[4] === 1;
    const status: "LIVE NOW" | "OPENS SOON" | "UPCOMING" = startedBefore
      ? "LIVE NOW"
      : w[2].startsWith("2026-12") || w[2].startsWith("2027-01") || w[2].startsWith("2027-02")
      ? "OPENS SOON"
      : "UPCOMING";
    return {
      planet: w[0],
      gate: w[1],
      openCT: startedBefore ? "Already open" : w[2],
      closeCT: w[5] === 1 ? "Through Dec 31, 2027+" : w[3],
      startedBefore,
      endsAfter: w[5] === 1,
      status,
      rawOpen: w[2],
      rawClose: w[3],
    };
  });
  list.sort((a, b) => {
    if (a.startedBefore !== b.startedBefore) return a.startedBefore ? -1 : 1;
    return a.openCT.localeCompare(b.openCT);
  });
  return list;
}

interface PlanetMeaning {
  role: string;
  bestMove: string;
  watchOut: string;
}

const PLANET_MEANINGS: Record<string, PlanetMeaning> = {
  Sun: {
    role: "5–6 day main spotlight — sets the unmistakable theme of the week.",
    bestMove: "Lean into this gate's Gift openly; schedule conversations or creative work that use this energy.",
    watchOut: "Don't let the Shadow run on autopilot just because the volume is turned up.",
  },
  Venus: {
    role: "Values, attraction, aesthetics, money & relationship harmony.",
    bestMove: "Notice who and what feels magnetic; refine creative taste, pricing, or relationship standards.",
    watchOut: "Avoid people-pleasing or compromising your real standards to keep surface peace.",
  },
  Mars: {
    role: "Action trigger, friction, drive & redo/revision (Mars Rx stations direct Apr 1, 2027 at 9:08 AM CT on Gate 4.3).",
    bestMove: "Channel the heat into shipping, troubleshooting, or honest course-correction.",
    watchOut: "Don't react impulsively or pick fights out of impatience—especially during Q1 retrograde.",
  },
  Jupiter: {
    role: "Expansion, luck, recognition, invitations & bigger doors opening.",
    bestMove: "Say yes to aligned invitations and let this Gift take up more space.",
    watchOut: "Don't over-promise or scatter your energy across too many opportunities at once.",
  },
  Saturn: {
    role: "Reality check, discipline, long-term commitment & karmic test.",
    bestMove: "Build a solid, repeatable structure and honor clear boundaries.",
    watchOut: "Don't shrink into self-doubt or rigid perfectionism when tested.",
  },
  Uranus: {
    role: "Sudden breakthrough, disruption, liberation & electric clarity.",
    bestMove: "Trust the sudden intuitive download and allow unconventional solutions.",
    watchOut: "Don't blow up something good out of restlessness or bluntness.",
  },
  Neptune: {
    role: "Intuition, imagination, spiritual dissolving & fog-clearing.",
    bestMove: "Use this window for dreamwork, art, and compassionate listening.",
    watchOut: "Double-check facts and agreements before signing or assuming.",
  },
  Pluto: {
    role: "Deep multi-year transformation, truth-telling & rebirth.",
    bestMove: "Release outdated patterns and commit to what is genuinely true for you.",
    watchOut: "Avoid power struggles or clinging to roles you have outgrown.",
  },
  "North Node": {
    role: "Fated direction, future pull & new environments/people entering your orbit.",
    bestMove: "Step toward the people and rooms stretching you into your next chapter.",
    watchOut: "Don't retreat to comfort zones just because the next step feels unfamiliar.",
  },
  "South Node": {
    role: "Karmic release, familiar mastery & past themes surfacing for closure.",
    bestMove: "Harvest the wisdom you've already earned and release old loops cleanly.",
    watchOut: "Don't repeat outdated habits on autopilot.",
  },
};

const LINE_FLAVOR: Record<number, string> = {
  1: "Line .1 (Investigator): Needs solid facts, research, and a grounded foundation before feeling secure.",
  2: "Line .2 (Hermit): Natural, effortless gift that shines brightest when recognized and called out by others.",
  3: "Line .3 (Martyr / Experimenter): Learns by real-world trial, error, resilience, and humor—breakthroughs come from testing.",
  4: "Line .4 (Opportunist): Opens doors through trusted networks, warm rapport, and authentic friendships.",
  5: "Line .5 (Heretic / Practical Savior): Projected on by others to deliver unconventional, practical solutions that scale.",
  6: "Line .6 (Role Model): Big-picture objectivity—grows from early experimentation into calm, trusted exemplar leadership.",
};

function calcDurationLabel(openRaw: string, closeRaw: string, startedBefore: boolean, endsAfter: boolean): string {
  if (startedBefore && endsAfter) return "All 2027 (multi-year)";
  const parseDate = (s: string) => {
    const m = s.match(/(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})/);
    if (!m) return null;
    return new Date(`${m[1]}T${m[2]}:00Z`).getTime();
  };
  const t1 = startedBefore ? new Date("2026-12-25T00:00:00Z").getTime() : parseDate(openRaw);
  const t2 = endsAfter ? new Date("2027-12-31T23:59:00Z").getTime() : parseDate(closeRaw);
  if (!t1 || !t2 || t2 <= t1) return "Active window";
  const days = Math.max(1, Math.round((t2 - t1) / 86400000));
  if (days < 14) return `~${days} days`;
  if (days < 60) return `~${Math.round(days / 7)} weeks`;
  return `~${(days / 30).toFixed(1)} months`;
}

function getLensAdvice(lens: CompareLens, kind: "bridge" | "em" | "shared"): { best: string; watch: string } {
  if (lens === "Romantic / Partner") {
    if (kind === "bridge") return { best: "Use the sudden ease to have a warm, honest heart-to-heart about your shared direction.", watch: "Don't assume the temporary click erases needing separate rest and space." };
    if (kind === "em") return { best: "Enjoy the heightened chemistry—plan a date or shared creative project while this spark is live.", watch: "Avoid mistaking intense temporary friction for permanent incompatibility." };
    return { best: "Celebrate your shared wavelength and talk openly about what you both value.", watch: "Watch out for amplifying the same blind spot at the same time." };
  }
  if (lens === "Family") {
    if (kind === "bridge") return { best: "Great window for clearing up long-standing family misunderstandings calmly.", watch: "Don't force everyone to move at the exact same pace." };
    if (kind === "em") return { best: "Team up on a practical family task where your complementary strengths shine.", watch: "Give extra grace around tone—emotions or opinions run louder while open." };
    return { best: "Lean into shared family humor and mutual understanding.", watch: "Avoid slipping into old family scripts on autopilot." };
  }
  if (lens === "Work") {
    if (kind === "bridge") return { best: "Ideal window to align strategy, pitch together, or lock in a clear workflow.", watch: "Document decisions while clarity is high so momentum sticks after it closes." };
    if (kind === "em") return { best: "Co-create or brainstorm—this transit temporarily turns on a shared superpower.", watch: "Keep roles clear so you don't step on each other's toes." };
    return { best: "Double down on your shared strength to ship a concrete deliverable.", watch: "Bring in an outside check so you don't share the same blind spot." };
  }
  if (kind === "bridge") return { best: "Enjoy the effortless flow and use it to clarify plans or reconnect cleanly.", watch: "Remember the bridge is temporary—keep healthy boundaries after it closes." };
  if (kind === "em") return { best: "Notice the fresh spark or new energy between you and put it to constructive use.", watch: "Don't over-react if the temporary channel feels louder than usual." };
  return { best: "Connect around your shared theme—it's easier to feel seen and understood right now.", watch: "Pause before mirroring each other's stress." };
}

const PLAIN_AUTH: Record<string, string> = {
  "Emotional (Solar Plexus)": "Ride the Emotional Wave Before Deciding",
  "Sacral (Life Force)": "Body Yes / No",
  "Splenic (Intuition)": "Instant Gut Instinct",
  "Ego (Willpower)": "Heart & Willpower Check",
  "Self-Projected (Identity)": "Talk It Out to Hear Your Truth",
  "Mental / Environmental": "Talk It Through in the Right Place",
  "Lunar (Reflector)": "Wait a Full Moon Cycle",
};

const PLAIN_PROFILE: Record<string, string> = {
  "1/3": "Foundation Builder Who Learns by Trying",
  "1/4": "Foundation Builder Who Grows Through People",
  "2/4": "Natural Talent Called Out by Friends",
  "2/5": "Natural Talent Others Expect Solutions From",
  "3/5": "Hands-On Experimenter & Problem-Solver",
  "3/6": "Experimenter Who Becomes a Role Model",
  "4/6": "Connector Who Grows Into a Role Model",
  "4/1": "Connector With a Fixed Inner Foundation",
  "5/1": "Practical Problem-Solver With a Solid Base",
  "5/2": "Practical Problem-Solver With Natural Talent",
  "6/2": "Role Model With Quiet Natural Talent",
  "6/3": "Role Model Who Learns by Experimenting",
};

const PLAIN_DEF: Record<string, string> = {
  "Single Definition": "Self-Contained Flow",
  "Split Definition": "Two Energy Islands — certain people or moments bridge the gap",
  "Triple Split": "Three Energy Islands — a few bridges help everything feel connected",
  "Quadruple Split": "Four Energy Islands — many bridges, a very spacious inner world",
  "No Definition": "Open Mirror — takes shape from the people and places around them",
};

const PLAIN_STRATEGY: Record<string, string> = {
  "Wait for Recognition & Invitation": "Wait until you're recognized and invited before offering your guidance.",
  "Wait to Respond": "Wait for a real yes in your body before you commit.",
  "Respond & Inform": "Respond first, then let people know what you're about to do.",
  "Inform before Acting": "Let people know before you act, so nobody feels blindsided.",
  "Wait a Lunar Cycle (28 days)": "Give big decisions about a month, and notice how you feel across that cycle.",
};

const PLAIN_CENTER: Record<string, string> = {
  inspiration: "Inspiration & Questions",
  mind: "Thinking & Mental Processing",
  expression: "Voice & Action",
  identity: "Identity & Direction",
  willpower: "Drive & Promises",
  intuition: "Instinct & Safety",
  emotional: "Emotions & Moods",
  lifeforce: "Life-Force & Stamina",
  drive: "Pressure & Momentum",
};

function plainSignature(typeHD: string): [string, string] {
  if (typeHD === "Projector") return ["Success — feeling seen and recognized", "Bitterness — feeling overlooked or used"];
  if (typeHD === "Manifestor") return ["Peace — freedom to start things", "Anger — feeling blocked or controlled"];
  if (typeHD === "Reflector") return ["Surprise — delight when the environment is right", "Disappointment — when the people or place are wrong"];
  return ["Satisfaction — doing work that lights you up", "Frustration — pushing without a real yes"];
}

function plainComposite(label: string): string {
  if (label.startsWith("9")) return "Fully Wired Together — you two cover every energy center, so the connection can feel complete and a little closed-in. Plan outside time so it stays fresh.";
  if (label.startsWith("8")) return "Almost Fully Wired — one shared opening to the outside world, which can become your shared adventure.";
  if (label.startsWith("7")) return "Steady Teamwork With Breathing Room — strong connection, plus space to be yourselves.";
  if (label.startsWith("6")) return "Independent and Spacious — you connect best when each person keeps their own freedom.";
  return "Open and Flexible — a lighter connection that works best with clear agreements and a good shared setting.";
}

type GateSpectrum = {
  shadow: string; gift: string; siddhi: string;
  repressive: string; reactive: string;
  partner: number;
  aa: string; ring: string;
  shadowText: string; repText: string; reaText: string;
  giftText: string; shift: string; siddhiText: string;
};

const GATE_SPECTRUM_SPECTRUM: Record<number, GateSpectrum> = {
  1: {"shadow": "Entropy", "gift": "Freshness", "siddhi": "Beauty", "repressive": "Depressive", "reactive": "Frenetic", "partner": 2, "aa": "Lysine", "ring": "Ring of Fire", "shadowText": "Life can feel stale, as if nothing new is coming through you.", "repText": "Inward, this shows up as Depressive: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Frenetic: the pattern gets pushed onto other people or the situation.", "giftText": "Freshness returns when you let a new impulse arrive without forcing it.", "shift": "Stop recycling the old pattern; begin one small thing that feels newly alive.", "siddhiText": "Beauty is creativity that feels effortless and alive in the present."},
  2: {"shadow": "Dislocation", "gift": "Orientation", "siddhi": "Unity", "repressive": "Lost", "reactive": "Regimented", "partner": 1, "aa": "Phenylalanine", "ring": "Ring of Water", "shadowText": "You can feel off course, as if the direction that used to guide you has slipped away.", "repText": "Inward, this shows up as Lost: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Regimented: the pattern gets pushed onto other people or the situation.", "giftText": "Orientation is the quiet sense of where you belong and where to move next.", "shift": "Pause the rigid plan and follow the direction that feels natural in your body.", "siddhiText": "Unity is knowing you are already part of the whole, not separate from it."},
  3: {"shadow": "Chaos", "gift": "Innovation", "siddhi": "Innocence", "repressive": "Anal", "reactive": "Disordered", "partner": 50, "aa": "Leucine", "ring": "Ring of Life and Death", "shadowText": "New beginnings can feel messy, and the disorder makes it hard to trust the start.", "repText": "Inward, this shows up as Anal: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Disordered: the pattern gets pushed onto other people or the situation.", "giftText": "Innovation turns that mess into a workable new order.", "shift": "Let the first attempt be imperfect, then shape what actually works.", "siddhiText": "Innocence is meeting change without the old fear of getting it wrong."},
  4: {"shadow": "Intolerance", "gift": "Understanding", "siddhi": "Forgiveness", "repressive": "Apathetic", "reactive": "Nitpicking", "partner": 49, "aa": "Valine", "ring": "Ring of Union", "shadowText": "Answers can harden into impatience with anyone who sees it differently.", "repText": "Inward, this shows up as Apathetic: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Nitpicking: the pattern gets pushed onto other people or the situation.", "giftText": "Understanding makes room for another person's logic without dropping your own.", "shift": "Ask what the other view is trying to solve before correcting it.", "siddhiText": "Forgiveness releases the need to be right so the connection can reset."},
  5: {"shadow": "Impatience", "gift": "Patience", "siddhi": "Timelessness", "repressive": "Pessimistic", "reactive": "Pushy", "partner": 35, "aa": "Threonine", "ring": "Ring of Light", "shadowText": "Waiting can feel unbearable, and you may push a rhythm that is not ready.", "repText": "Inward, this shows up as Pessimistic: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Pushy: the pattern gets pushed onto other people or the situation.", "giftText": "Patience trusts the natural timing instead of forcing the pace.", "shift": "Match your effort to the rhythm already there, rather than speeding it up.", "siddhiText": "Timelessness is being fully in the moment, free of the pressure to hurry."},
  6: {"shadow": "Conflict", "gift": "Diplomacy", "siddhi": "Peace", "repressive": "Over-Attentive", "reactive": "Tactless", "partner": 36, "aa": "Glycine", "ring": "Ring of Alchemy", "shadowText": "Closeness can tip into friction, either by hovering or by saying the sharp thing.", "repText": "Inward, this shows up as Over-Attentive: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Tactless: the pattern gets pushed onto other people or the situation.", "giftText": "Diplomacy keeps the bond intact while the truth still gets said.", "shift": "Name the tension calmly, and leave space before you react.", "siddhiText": "Peace is intimacy that no longer needs a fight to feel real."},
  7: {"shadow": "Division", "gift": "Guidance", "siddhi": "Virtue", "repressive": "Hidden", "reactive": "Dictatorial", "partner": 13, "aa": "Valine", "ring": "Ring of Union", "shadowText": "Leadership can split people, either by staying hidden or by forcing the direction.", "repText": "Inward, this shows up as Hidden: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Dictatorial: the pattern gets pushed onto other people or the situation.", "giftText": "Guidance leads by example and invites others instead of dividing them.", "shift": "Offer the direction, then let people choose to follow it.", "siddhiText": "Virtue is authority that serves the group without needing control."},
  8: {"shadow": "Mediocrity", "gift": "Style", "siddhi": "Exquisiteness", "repressive": "Wooden", "reactive": "Artificial", "partner": 14, "aa": "Phenylalanine", "ring": "Ring of Water", "shadowText": "Your contribution can feel flat, either stiff or copied from someone else.", "repText": "Inward, this shows up as Wooden: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Artificial: the pattern gets pushed onto other people or the situation.", "giftText": "Style is the personal way you make a contribution unmistakably yours.", "shift": "Drop the imitation and let your own taste show in the work.", "siddhiText": "Exquisiteness is contribution so authentic it feels beautiful."},
  9: {"shadow": "Inertia", "gift": "Determination", "siddhi": "Invincibility", "repressive": "Reluctant", "reactive": "Diverted", "partner": 16, "aa": "Threonine", "ring": "Ring of Light", "shadowText": "Focus stalls, either by holding back or by getting pulled off the task.", "repText": "Inward, this shows up as Reluctant: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Diverted: the pattern gets pushed onto other people or the situation.", "giftText": "Determination keeps attention on the one thing that matters.", "shift": "Return to the small next step instead of waiting to feel ready.", "siddhiText": "Invincibility is steady focus that distraction cannot easily break."},
  10: {"shadow": "Self-Obsession", "gift": "Naturalness", "siddhi": "Being", "repressive": "Self-Denying", "reactive": "Narcissistic", "partner": 15, "aa": "Arginine", "ring": "Ring of Humanity", "shadowText": "Behavior swings between hiding who you are and making everything about yourself.", "repText": "Inward, this shows up as Self-Denying: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Narcissistic: the pattern gets pushed onto other people or the situation.", "giftText": "Naturalness is acting like yourself without apology or performance.", "shift": "Notice where you are editing yourself, and let the real response come out.", "siddhiText": "Being is presence that does not need to prove or deny itself."},
  11: {"shadow": "Obscurity", "gift": "Idealism", "siddhi": "Light", "repressive": "Fantasising", "reactive": "Deluded", "partner": 12, "aa": "Threonine", "ring": "Ring of Light", "shadowText": "Ideas can stay vague, lost in fantasy or believed without being tested.", "repText": "Inward, this shows up as Fantasising: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Deluded: the pattern gets pushed onto other people or the situation.", "giftText": "Idealism gives a clear picture of what could be, and a way to share it.", "shift": "Bring one idea down to a concrete image or next action.", "siddhiText": "Light is insight that illuminates rather than confuses."},
  12: {"shadow": "Vanity", "gift": "Discrimination", "siddhi": "Purity", "repressive": "Elitist", "reactive": "Malicious", "partner": 11, "aa": "Stop Codon", "ring": "Ring of Secrets", "shadowText": "Caution can become vanity, holding back or judging others as beneath you.", "repText": "Inward, this shows up as Elitist: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Malicious: the pattern gets pushed onto other people or the situation.", "giftText": "Discrimination knows when to speak and when silence is the kinder choice.", "shift": "Wait until the words are clean and useful, then say them simply.", "siddhiText": "Purity is expression that carries no hidden agenda."},
  13: {"shadow": "Discord", "gift": "Discernment", "siddhi": "Empathy", "repressive": "Permissive", "reactive": "Narrow-Minded", "partner": 7, "aa": "Glutamine", "ring": "Ring of Purification", "shadowText": "Listening can fail by letting everything in or by shutting other views out.", "repText": "Inward, this shows up as Permissive: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Narrow-Minded: the pattern gets pushed onto other people or the situation.", "giftText": "Discernment hears the story and knows what is actually worth keeping.", "shift": "Listen for the feeling underneath the words before you respond.", "siddhiText": "Empathy is listening that lets another person feel fully met."},
  14: {"shadow": "Compromise", "gift": "Competence", "siddhi": "Bounteousness", "repressive": "Impotent", "reactive": "Enslaved", "partner": 8, "aa": "Lysine", "ring": "Ring of Fire", "shadowText": "Work and resources can feel compromised, either powerless or driven by someone else's demands.", "repText": "Inward, this shows up as Impotent: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Enslaved: the pattern gets pushed onto other people or the situation.", "giftText": "Competence is skill that creates prosperity without selling yourself short.", "shift": "Use the skill you already have, and stop trading it away to keep the peace.", "siddhiText": "Bounteousness is abundance that flows from doing what you are good at."},
  15: {"shadow": "Dullness", "gift": "Magnetism", "siddhi": "Florescence", "repressive": "Empty", "reactive": "Extremist", "partner": 10, "aa": "Serine", "ring": "Ring of Seeking", "shadowText": "Your rhythm can go flat, or swing to an extreme that pushes people away.", "repText": "Inward, this shows up as Empty: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Extremist: the pattern gets pushed onto other people or the situation.", "giftText": "Magnetism is a natural rhythm that draws people in without forcing it.", "shift": "Return to a moderate pace that still feels like you.", "siddhiText": "Florescence is a life that blooms in its own season and attracts naturally."},
  16: {"shadow": "Indifference", "gift": "Versatility", "siddhi": "Mastery", "repressive": "Gullible", "reactive": "Self-Deluded", "partner": 9, "aa": "Cysteine", "ring": "Ring of Prosperity", "shadowText": "A skill can sit unused, or be claimed before it has really been practiced.", "repText": "Inward, this shows up as Gullible: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Self-Deluded: the pattern gets pushed onto other people or the situation.", "giftText": "Versatility grows by repeating the skill until it becomes flexible.", "shift": "Practice the craft in small reps instead of waiting for enthusiasm.", "siddhiText": "Mastery is skill so practiced it looks effortless."},
  17: {"shadow": "Opinion", "gift": "Far-Sightedness", "siddhi": "Omniscience", "repressive": "Self-Critical", "reactive": "Opinionated", "partner": 18, "aa": "Arginine", "ring": "Ring of Humanity", "shadowText": "Opinions can turn inward as self-criticism or outward as needing to be right.", "repText": "Inward, this shows up as Self-Critical: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Opinionated: the pattern gets pushed onto other people or the situation.", "giftText": "Far-Sightedness sees the larger pattern beyond the immediate opinion.", "shift": "Hold the opinion lightly and look for the longer view.", "siddhiText": "Omniscience is seeing clearly without needing the opinion to win."},
  18: {"shadow": "Judgement", "gift": "Integrity", "siddhi": "Perfection", "repressive": "Inferiority", "reactive": "Superiority", "partner": 17, "aa": "Alanine", "ring": "Ring of Matter", "shadowText": "Correction can become harsh judgment, feeling lesser or acting superior.", "repText": "Inward, this shows up as Inferiority: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Superiority: the pattern gets pushed onto other people or the situation.", "giftText": "Integrity corrects what is off while respecting the person involved.", "shift": "Fix the issue, and drop the verdict about who is better.", "siddhiText": "Perfection is wholeness, not a flawless performance."},
  19: {"shadow": "Co-Dependence", "gift": "Sensitivity", "siddhi": "Sacrifice", "repressive": "Needy", "reactive": "Isolated", "partner": 33, "aa": "Isoleucine", "ring": "Ring of Gaia", "shadowText": "Wanting connection can become neediness, or a pull away into isolation.", "repText": "Inward, this shows up as Needy: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Isolated: the pattern gets pushed onto other people or the situation.", "giftText": "Sensitivity feels what others need without losing your own ground.", "shift": "Ask for what you want directly, and keep your own needs in the picture.", "siddhiText": "Sacrifice is giving from fullness, not from fear of being alone."},
  20: {"shadow": "Superficiality", "gift": "Self-Assurance", "siddhi": "Presence", "repressive": "Absent", "reactive": "Hectic", "partner": 34, "aa": "Leucine", "ring": "Ring of Life and Death", "shadowText": "The present moment can be missed, either by spacing out or by rushing.", "repText": "Inward, this shows up as Absent: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Hectic: the pattern gets pushed onto other people or the situation.", "giftText": "Self-Assurance is being here, steady, without performing the moment.", "shift": "Slow down enough to notice what is happening right now.", "siddhiText": "Presence is being fully in the now, with nothing extra added."},
  21: {"shadow": "Control", "gift": "Authority", "siddhi": "Valour", "repressive": "Submissive", "reactive": "Controlling", "partner": 48, "aa": "Arginine", "ring": "Ring of Humanity", "shadowText": "Willpower can collapse into giving in, or tighten into controlling everything.", "repText": "Inward, this shows up as Submissive: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Controlling: the pattern gets pushed onto other people or the situation.", "giftText": "Authority is a clear, responsible use of will that others can trust.", "shift": "Take charge of what is yours, and stop managing what is not.", "siddhiText": "Valour is courageous will used in service, not domination."},
  22: {"shadow": "Dishonour", "gift": "Graciousness", "siddhi": "Grace", "repressive": "Proper", "reactive": "Inappropriate", "partner": 47, "aa": "Proline", "ring": "Ring of Divinity", "shadowText": "Openness can get stuck in being overly proper, or spill out inappropriately.", "repText": "Inward, this shows up as Proper: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Inappropriate: the pattern gets pushed onto other people or the situation.", "giftText": "Graciousness lets feeling move with tact and warmth.", "shift": "Let the feeling be honest, and choose a graceful way to express it.", "siddhiText": "Grace is emotional openness that uplifts the room."},
  23: {"shadow": "Complexity", "gift": "Simplicity", "siddhi": "Quintessence", "repressive": "Dumb", "reactive": "Fragmented", "partner": 43, "aa": "Leucine", "ring": "Ring of Life and Death", "shadowText": "A clear insight can get lost, either unspoken or broken into confusing pieces.", "repText": "Inward, this shows up as Dumb: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Fragmented: the pattern gets pushed onto other people or the situation.", "giftText": "Simplicity says the essential thing in words people can actually use.", "shift": "Cut the explanation down to the one sentence that matters.", "siddhiText": "Quintessence is the pure essence, communicated without extra noise."},
  24: {"shadow": "Addiction", "gift": "Invention", "siddhi": "Silence", "repressive": "Frozen", "reactive": "Anxious", "partner": 44, "aa": "Leucine", "ring": "Ring of Life and Death", "shadowText": "The mind can loop on the same thought, frozen or anxious, looking for a resolution.", "repText": "Inward, this shows up as Frozen: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Anxious: the pattern gets pushed onto other people or the situation.", "giftText": "Invention finds a fresh angle instead of repeating the loop.", "shift": "Step away from the loop, then return and write the new idea down.", "siddhiText": "Silence is a quiet mind that no longer needs to rationalize."},
  25: {"shadow": "Constriction", "gift": "Acceptance", "siddhi": "Universal Love", "repressive": "Ignorant", "reactive": "Cold", "partner": 46, "aa": "Arginine", "ring": "Ring of Humanity", "shadowText": "The heart can close, either by not seeing the wound or by going cold.", "repText": "Inward, this shows up as Ignorant: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Cold: the pattern gets pushed onto other people or the situation.", "giftText": "Acceptance lets love in without demanding that life be different first.", "shift": "Stay with the feeling instead of shutting it down or judging it.", "siddhiText": "Universal Love is openness that includes everyone, including yourself."},
  26: {"shadow": "Pride", "gift": "Artfulness", "siddhi": "Invisibility", "repressive": "Manipulative", "reactive": "Boastful", "partner": 45, "aa": "Threonine", "ring": "Ring of Light", "shadowText": "Ego can work through manipulation or through showing off.", "repText": "Inward, this shows up as Manipulative: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Boastful: the pattern gets pushed onto other people or the situation.", "giftText": "Artfulness uses influence skillfully, without needing the credit.", "shift": "Say what you want plainly, and let the result speak.", "siddhiText": "Invisibility is influence that works without drawing attention to itself."},
  27: {"shadow": "Selfishness", "gift": "Altruism", "siddhi": "Selflessness", "repressive": "Self-Sacrificing", "reactive": "Self-Centered", "partner": 28, "aa": "Leucine", "ring": "Ring of Life and Death", "shadowText": "Caring can tip into giving yourself away, or into putting yourself first at others' expense.", "repText": "Inward, this shows up as Self-Sacrificing: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Self-Centered: the pattern gets pushed onto other people or the situation.", "giftText": "Altruism cares for others while still including yourself.", "shift": "Check whether the care is freely given, and whether you are also fed.", "siddhiText": "Selflessness is care that flows without keeping score."},
  28: {"shadow": "Purposelessness", "gift": "Totality", "siddhi": "Immortality", "repressive": "Hollow", "reactive": "Gambling", "partner": 27, "aa": "Aspartic Acid", "ring": "Ring of Illusion", "shadowText": "Life can feel empty of purpose, or chased through risky bets that never satisfy.", "repText": "Inward, this shows up as Hollow: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Gambling: the pattern gets pushed onto other people or the situation.", "giftText": "Totality is giving yourself fully to what is in front of you.", "shift": "Put your whole attention into the present task instead of searching elsewhere for meaning.", "siddhiText": "Immortality is a sense of purpose that is not threatened by loss."},
  29: {"shadow": "Half-Heartedness", "gift": "Commitment", "siddhi": "Devotion", "repressive": "Over-Committing", "reactive": "Unreliable", "partner": 30, "aa": "Valine", "ring": "Ring of Union", "shadowText": "Yeses can be half-hearted, either over-promised or not followed through.", "repText": "Inward, this shows up as Over-Committing: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Unreliable: the pattern gets pushed onto other people or the situation.", "giftText": "Commitment is a whole yes to what you can actually sustain.", "shift": "Only say yes when you mean it, then stay with it.", "siddhiText": "Devotion is commitment that becomes a steady way of living."},
  30: {"shadow": "Desire", "gift": "Lightness", "siddhi": "Rapture", "repressive": "Over-Serious", "reactive": "Flippant", "partner": 29, "aa": "Glutamine", "ring": "Ring of Purification", "shadowText": "Feelings can get heavy with longing, or brushed off as if they do not matter.", "repText": "Inward, this shows up as Over-Serious: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Flippant: the pattern gets pushed onto other people or the situation.", "giftText": "Lightness lets desire move without clinging to the outcome.", "shift": "Feel the want, and loosen your grip on how it has to turn out.", "siddhiText": "Rapture is feeling fully alive, free of the ache of wanting."},
  31: {"shadow": "Arrogance", "gift": "Leadership", "siddhi": "Humility", "repressive": "Deferring", "reactive": "Scornful", "partner": 41, "aa": "Tyrosine", "ring": "Ring of No Return", "shadowText": "Influence can hide by deferring, or push others down with scorn.", "repText": "Inward, this shows up as Deferring: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Scornful: the pattern gets pushed onto other people or the situation.", "giftText": "Leadership speaks in a way people can follow because it respects them.", "shift": "Offer the lead, and leave room for others to have a voice.", "siddhiText": "Humility is influence that does not need to stand above anyone."},
  32: {"shadow": "Failure", "gift": "Preservation", "siddhi": "Veneration", "repressive": "Fundamentalist", "reactive": "Disjointed", "partner": 42, "aa": "Aspartic Acid", "ring": "Ring of Illusion", "shadowText": "Fear of failure can cling to the old way, or break continuity into pieces.", "repText": "Inward, this shows up as Fundamentalist: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Disjointed: the pattern gets pushed onto other people or the situation.", "giftText": "Preservation keeps what is valuable and adapts what no longer works.", "shift": "Keep the useful core, and let the outdated part go.", "siddhiText": "Veneration honors what has lasted without being trapped by it."},
  33: {"shadow": "Forgetting", "gift": "Mindfulness", "siddhi": "Revelation", "repressive": "Reserved", "reactive": "Censorious", "partner": 19, "aa": "Stop Codon", "ring": "Ring of Trials", "shadowText": "Retreat can lose the lesson, either by holding it in or by judging it harshly.", "repText": "Inward, this shows up as Reserved: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Censorious: the pattern gets pushed onto other people or the situation.", "giftText": "Mindfulness remembers the experience and draws the useful meaning from it.", "shift": "Write down what happened before the lesson fades.", "siddhiText": "Revelation is the clear insight that comes after a period of retreat."},
  34: {"shadow": "Force", "gift": "Strength", "siddhi": "Majesty", "repressive": "Self-Effacing", "reactive": "Bullish", "partner": 20, "aa": "Asparagine", "ring": "Ring of Destiny", "shadowText": "Power can be hidden away, or pushed through other people.", "repText": "Inward, this shows up as Self-Effacing: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Bullish: the pattern gets pushed onto other people or the situation.", "giftText": "Strength uses power cleanly, without apology and without force.", "shift": "Use your energy on what you truly want to build.", "siddhiText": "Majesty is power that is fully inhabited and naturally impressive."},
  35: {"shadow": "Hunger", "gift": "Adventure", "siddhi": "Boundlessness", "repressive": "Bored", "reactive": "Manic", "partner": 5, "aa": "Tryptophan", "ring": "Ring of Miracles", "shadowText": "The hunger for change can stall in boredom or race from one thrill to the next.", "repText": "Inward, this shows up as Bored: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Manic: the pattern gets pushed onto other people or the situation.", "giftText": "Adventure enjoys the experience without needing the next one immediately.", "shift": "Finish the experience you are in before chasing a new one.", "siddhiText": "Boundlessness is freedom that does not depend on constant change."},
  36: {"shadow": "Turbulence", "gift": "Humanity", "siddhi": "Compassion", "repressive": "Nervousness", "reactive": "Crisis Prone", "partner": 6, "aa": "Proline", "ring": "Ring of Divinity", "shadowText": "Emotional waves can show up as nervousness or as repeated crises.", "repText": "Inward, this shows up as Nervousness: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Crisis Prone: the pattern gets pushed onto other people or the situation.", "giftText": "Humanity meets the turbulence with understanding instead of drama.", "shift": "Let the wave pass before you decide what it means.", "siddhiText": "Compassion is tenderness that has been through the turbulence and stayed open."},
  37: {"shadow": "Weakness", "gift": "Equality", "siddhi": "Tenderness", "repressive": "Over-Sentimental", "reactive": "Cruel", "partner": 40, "aa": "Proline", "ring": "Ring of Divinity", "shadowText": "Family bonds can become overly sentimental, or turn cold and cruel.", "repText": "Inward, this shows up as Over-Sentimental: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Cruel: the pattern gets pushed onto other people or the situation.", "giftText": "Equality treats people in the bond as equals, with warmth and fairness.", "shift": "Ask for a fair exchange instead of overgiving or shutting down.", "siddhiText": "Tenderness is warmth that stays strong and fair."},
  38: {"shadow": "Struggle", "gift": "Perseverance", "siddhi": "Honour", "repressive": "Defeatist", "reactive": "Aggressive", "partner": 39, "aa": "Arginine", "ring": "Ring of Humanity", "shadowText": "Opposition can become giving up, or fighting everything.", "repText": "Inward, this shows up as Defeatist: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Aggressive: the pattern gets pushed onto other people or the situation.", "giftText": "Perseverance keeps going for what is worth the struggle.", "shift": "Pick the fight that matters, and stop battling the rest.", "siddhiText": "Honour is staying true to what you fought for."},
  39: {"shadow": "Provocation", "gift": "Dynamism", "siddhi": "Liberation", "repressive": "Trapped", "reactive": "Provocative", "partner": 38, "aa": "Serine", "ring": "Ring of Seeking", "shadowText": "Provocation can leave you feeling trapped, or pushing other people's buttons.", "repText": "Inward, this shows up as Trapped: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Provocative: the pattern gets pushed onto other people or the situation.", "giftText": "Dynamism uses the spark to move energy instead of creating a fight.", "shift": "Notice the charge, and turn it into movement rather than reaction.", "siddhiText": "Liberation is freedom that comes once the provocation has done its work."},
  40: {"shadow": "Exhaustion", "gift": "Resolve", "siddhi": "Divine Will", "repressive": "Acquiescent", "reactive": "Contemptuous", "partner": 37, "aa": "Glycine", "ring": "Ring of Alchemy", "shadowText": "Willpower can burn out, either by giving in or by looking down on the demand.", "repText": "Inward, this shows up as Acquiescent: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Contemptuous: the pattern gets pushed onto other people or the situation.", "giftText": "Resolve knows when to work and when to rest, and keeps its word.", "shift": "Rest before you are empty, and commit only to what you can deliver.", "siddhiText": "Divine Will is will aligned with something larger than personal effort."},
  41: {"shadow": "Fantasy", "gift": "Anticipation", "siddhi": "Emanation", "repressive": "Dreamy", "reactive": "Hyperactive", "partner": 31, "aa": "Methionine", "ring": "Ring of Origin", "shadowText": "A new desire can stay a daydream, or turn into restless overactivity.", "repText": "Inward, this shows up as Dreamy: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Hyperactive: the pattern gets pushed onto other people or the situation.", "giftText": "Anticipation feels the beginning coming and prepares for it.", "shift": "Let the fantasy become one concrete first step.", "siddhiText": "Emanation is the creative source from which new beginnings arise."},
  42: {"shadow": "Expectation", "gift": "Detachment", "siddhi": "Celebration", "repressive": "Grasping", "reactive": "Flaky", "partner": 32, "aa": "Leucine", "ring": "Ring of Life and Death", "shadowText": "Finishing a cycle can get stuck in grasping the outcome, or dropping it before it is done.", "repText": "Inward, this shows up as Grasping: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Flaky: the pattern gets pushed onto other people or the situation.", "giftText": "Detachment lets the cycle complete without clinging to how it ends.", "shift": "Stay through the ending, and release the need to control the result.", "siddhiText": "Celebration is the joy of a cycle that has been completed."},
  43: {"shadow": "Deafness", "gift": "Insight", "siddhi": "Epiphany", "repressive": "Worried", "reactive": "Noisy", "partner": 23, "aa": "Asparagine", "ring": "Ring of Destiny", "shadowText": "Inner knowing can be missed through worry, or drowned out by noise.", "repText": "Inward, this shows up as Worried: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Noisy: the pattern gets pushed onto other people or the situation.", "giftText": "Insight is the sudden inner knowing that arrives when the mind quiets.", "shift": "Stop explaining for a moment and listen for the insight already there.", "siddhiText": "Epiphany is a breakthrough knowing that changes how you see."},
  44: {"shadow": "Interference", "gift": "Teamwork", "siddhi": "Synarchy", "repressive": "Distrustful", "reactive": "Misjudging", "partner": 24, "aa": "Glutamic Acid", "ring": "Ring of the Illuminati", "shadowText": "Working with others can be blocked by distrust or by misreading people.", "repText": "Inward, this shows up as Distrustful: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Misjudging: the pattern gets pushed onto other people or the situation.", "giftText": "Teamwork reads the pattern of who fits and works well together.", "shift": "Check the assumption about the other person before acting on it.", "siddhiText": "Synarchy is cooperation that organizes itself around a shared pattern."},
  45: {"shadow": "Dominance", "gift": "Synergy", "siddhi": "Communion", "repressive": "Timid", "reactive": "Pompous", "partner": 26, "aa": "Cysteine", "ring": "Ring of Prosperity", "shadowText": "Gathering resources can shrink into timidity or swell into dominance.", "repText": "Inward, this shows up as Timid: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Pompous: the pattern gets pushed onto other people or the situation.", "giftText": "Synergy shares resources so the group does better together.", "shift": "Share the lead and the resources instead of holding them alone.", "siddhiText": "Communion is shared prosperity that includes everyone at the table."},
  46: {"shadow": "Seriousness", "gift": "Delight", "siddhi": "Ecstasy", "repressive": "Frigid", "reactive": "Frivolous", "partner": 25, "aa": "Alanine", "ring": "Ring of Matter", "shadowText": "The body can hold back in seriousness, or scatter into frivolity.", "repText": "Inward, this shows up as Frigid: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Frivolous: the pattern gets pushed onto other people or the situation.", "giftText": "Delight is being at ease in the body and enjoying the experience.", "shift": "Let the body enjoy something simple, without turning it into a duty.", "siddhiText": "Ecstasy is delight that fills the whole body."},
  47: {"shadow": "Oppression", "gift": "Transmutation", "siddhi": "Transfiguration", "repressive": "Hopeless", "reactive": "Dogmatic", "partner": 22, "aa": "Glycine", "ring": "Ring of Alchemy", "shadowText": "Confusion can feel oppressive, either hopeless or locked into one rigid explanation.", "repText": "Inward, this shows up as Hopeless: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Dogmatic: the pattern gets pushed onto other people or the situation.", "giftText": "Transmutation turns the pressure of confusion into a new understanding.", "shift": "Stay with the confusion without forcing an answer too soon.", "siddhiText": "Transfiguration is the clarity that emerges after the confusion transforms."},
  48: {"shadow": "Inadequacy", "gift": "Resourcefulness", "siddhi": "Wisdom", "repressive": "Bland", "reactive": "Unscrupulous", "partner": 21, "aa": "Alanine", "ring": "Ring of Matter", "shadowText": "Depth can feel like not being good enough, or be used without integrity.", "repText": "Inward, this shows up as Bland: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Unscrupulous: the pattern gets pushed onto other people or the situation.", "giftText": "Resourcefulness trusts the depth you have and applies it well.", "shift": "Use what you already know, instead of waiting until you feel fully ready.", "siddhiText": "Wisdom is depth that has become practical and trustworthy."},
  49: {"shadow": "Reaction", "gift": "Revolution", "siddhi": "Rebirth", "repressive": "Inert", "reactive": "Rejecting", "partner": 4, "aa": "Histidine", "ring": "Ring of the Whirlwind", "shadowText": "Principles can stall in inertia, or reject people and situations abruptly.", "repText": "Inward, this shows up as Inert: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Rejecting: the pattern gets pushed onto other people or the situation.", "giftText": "Revolution changes the principle when it no longer serves, without cutting people off carelessly.", "shift": "Notice the reaction, and decide deliberately what needs to change.", "siddhiText": "Rebirth is a new beginning that comes after the old principle is released."},
  50: {"shadow": "Corruption", "gift": "Equilibrium", "siddhi": "Harmony", "repressive": "Overloaded", "reactive": "Irresponsible", "partner": 3, "aa": "Glutamic Acid", "ring": "Ring of the Illuminati", "shadowText": "Values can get overloaded until responsibility slips, or be abandoned.", "repText": "Inward, this shows up as Overloaded: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Irresponsible: the pattern gets pushed onto other people or the situation.", "giftText": "Equilibrium keeps values steady without carrying more than you can hold.", "shift": "Protect the value, and set down responsibilities that are not yours.", "siddhiText": "Harmony is values lived so steadily that the group can trust them."},
  51: {"shadow": "Agitation", "gift": "Initiative", "siddhi": "Awakening", "repressive": "Cowardly", "reactive": "Hostile", "partner": 57, "aa": "Arginine", "ring": "Ring of Humanity", "shadowText": "Shock can leave you agitated, either holding back or striking out.", "repText": "Inward, this shows up as Cowardly: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Hostile: the pattern gets pushed onto other people or the situation.", "giftText": "Initiative takes the first step even when the moment feels startling.", "shift": "Take one brave step instead of freezing or attacking.", "siddhiText": "Awakening is the jolt that wakes you into a larger awareness."},
  52: {"shadow": "Stress", "gift": "Restraint", "siddhi": "Stillness", "repressive": "Stuck", "reactive": "Restless", "partner": 58, "aa": "Serine", "ring": "Ring of Seeking", "shadowText": "Stillness can turn into stress, feeling stuck or unable to settle.", "repText": "Inward, this shows up as Stuck: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Restless: the pattern gets pushed onto other people or the situation.", "giftText": "Restraint holds the energy still until the right moment to act.", "shift": "Sit with the pause instead of forcing movement.", "siddhiText": "Stillness is calm that is fully awake."},
  53: {"shadow": "Immaturity", "gift": "Expansion", "siddhi": "Superabundance", "repressive": "Solemn", "reactive": "Fickle", "partner": 54, "aa": "Serine", "ring": "Ring of Seeking", "shadowText": "Beginnings can be treated too solemnly, or dropped as soon as they get hard.", "repText": "Inward, this shows up as Solemn: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Fickle: the pattern gets pushed onto other people or the situation.", "giftText": "Expansion stays with a beginning long enough for it to develop.", "shift": "Start, and give the beginning time before judging it.", "siddhiText": "Superabundance is growth that keeps opening beyond the first start."},
  54: {"shadow": "Greed", "gift": "Aspiration", "siddhi": "Ascension", "repressive": "Unambitious", "reactive": "Greedy", "partner": 53, "aa": "Serine", "ring": "Ring of Seeking", "shadowText": "Drive can collapse into no ambition, or grasp for more than is needed.", "repText": "Inward, this shows up as Unambitious: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Greedy: the pattern gets pushed onto other people or the situation.", "giftText": "Aspiration aims upward without losing sight of what the climb is for.", "shift": "Name the ambition, and check that it serves more than status.", "siddhiText": "Ascension is ambition transformed into a rise that lifts others too."},
  55: {"shadow": "Victimization", "gift": "Freedom", "siddhi": "Freedom", "repressive": "Complaining", "reactive": "Blaming", "partner": 59, "aa": "Histidine", "ring": "Ring of the Whirlwind", "shadowText": "Moods can turn into feeling victimized, through complaining or blaming.", "repText": "Inward, this shows up as Complaining: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Blaming: the pattern gets pushed onto other people or the situation.", "giftText": "Freedom is emotional spirit that is not ruled by the mood.", "shift": "Feel the mood, and stop handing responsibility for it to someone else.", "siddhiText": "Freedom, at its peak, is spirit that stays free through every mood."},
  56: {"shadow": "Distraction", "gift": "Enrichment", "siddhi": "Intoxication", "repressive": "Sullen", "reactive": "Overstimulated", "partner": 60, "aa": "Stop Codon", "ring": "Ring of Trials", "shadowText": "Stories can distract, either by shutting down or by overstimulating.", "repText": "Inward, this shows up as Sullen: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Overstimulated: the pattern gets pushed onto other people or the situation.", "giftText": "Enrichment uses storytelling to add meaning rather than scatter attention.", "shift": "Tell the story that serves the point, and leave the rest.", "siddhiText": "Intoxication is the delight of a story that carries real meaning."},
  57: {"shadow": "Unease", "gift": "Intuition", "siddhi": "Clarity", "repressive": "Hesitant", "reactive": "Impetuous", "partner": 51, "aa": "Alanine", "ring": "Ring of Matter", "shadowText": "Intuition can be clouded by unease, either hesitating or acting too fast.", "repText": "Inward, this shows up as Hesitant: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Impetuous: the pattern gets pushed onto other people or the situation.", "giftText": "Intuition is the quiet knowing that arrives in the present.", "shift": "Wait for the calm signal, then trust it.", "siddhiText": "Clarity is intuition that sees cleanly, without fear."},
  58: {"shadow": "Dissatisfaction", "gift": "Vitality", "siddhi": "Bliss", "repressive": "None", "reactive": "Interfering", "partner": 52, "aa": "Serine", "ring": "Ring of Seeking", "shadowText": "A restless dissatisfaction can shut down into nothing, or interfere with what is already working.", "repText": "Inward, the Gate Spectrum name this repressive expression None: the dissatisfaction goes quiet and shuts down instead of moving.", "reaText": "Outward, this shows up as Interfering: the pattern gets pushed onto other people or the situation.", "giftText": "Vitality turns that restlessness into joy in improving life.", "shift": "Use the dissatisfaction as fuel for one improvement, not as a complaint.", "siddhiText": "Bliss is joy that no longer needs something to be wrong."},
  59: {"shadow": "Dishonesty", "gift": "Intimacy", "siddhi": "Transparency", "repressive": "Excluded", "reactive": "Intrusive", "partner": 55, "aa": "Valine", "ring": "Ring of Union", "shadowText": "Closeness can be blocked by feeling excluded, or by pushing in too far.", "repText": "Inward, this shows up as Excluded: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Intrusive: the pattern gets pushed onto other people or the situation.", "giftText": "Intimacy is honest closeness, with the barrier allowed to dissolve.", "shift": "Say the true thing, and respect the other person's pace.", "siddhiText": "Transparency is intimacy with nothing hidden."},
  60: {"shadow": "Limitation", "gift": "Realism", "siddhi": "Justice", "repressive": "Unstructured", "reactive": "Rigid", "partner": 56, "aa": "Isoleucine", "ring": "Ring of Gaia", "shadowText": "Limits can feel chaotic when there is no structure, or harsh when they become rigid.", "repText": "Inward, this shows up as Unstructured: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Rigid: the pattern gets pushed onto other people or the situation.", "giftText": "Realism accepts the limit and works creatively inside it.", "shift": "Name the real constraint, then look for the opening inside it.", "siddhiText": "Justice is a fair acceptance of limits that lets something new emerge."},
  61: {"shadow": "Psychosis", "gift": "Inspiration", "siddhi": "Sanctity", "repressive": "Disenchanted", "reactive": "Fanatical", "partner": 62, "aa": "Isoleucine", "ring": "Ring of Gaia", "shadowText": "Inner pressure to know can turn into disenchantment or fanatical certainty.", "repText": "Inward, this shows up as Disenchanted: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Fanatical: the pattern gets pushed onto other people or the situation.", "giftText": "Inspiration receives the mystery without forcing it into a fixed answer.", "shift": "Let the question stay open until the insight arrives.", "siddhiText": "Sanctity is a quiet reverence for the mystery itself."},
  62: {"shadow": "Intellect", "gift": "Precision", "siddhi": "Impeccability", "repressive": "Obsessive", "reactive": "Pedantic", "partner": 61, "aa": "Tyrosine", "ring": "Ring of No Return", "shadowText": "Details can become obsessive, or pedantic in how they are delivered.", "repText": "Inward, this shows up as Obsessive: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Pedantic: the pattern gets pushed onto other people or the situation.", "giftText": "Precision names the detail accurately and usefully.", "shift": "Keep the detail that helps, and drop the one that only proves a point.", "siddhiText": "Impeccability is language so precise it leaves nothing muddled."},
  63: {"shadow": "Doubt", "gift": "Inquiry", "siddhi": "Truth", "repressive": "Self-Doubt", "reactive": "Suspicion", "partner": 64, "aa": "Proline", "ring": "Ring of Divinity", "shadowText": "Doubt can turn inward as self-doubt, or outward as suspicion.", "repText": "Inward, this shows up as Self-Doubt: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Suspicion: the pattern gets pushed onto other people or the situation.", "giftText": "Inquiry uses doubt as a question that leads toward what is true.", "shift": "Turn the doubt into a clear question, and test it.", "siddhiText": "Truth is what remains when doubt has done its work."},
  64: {"shadow": "Confusion", "gift": "Imagination", "siddhi": "Illumination", "repressive": "Imitating", "reactive": "Confused", "partner": 63, "aa": "Glycine", "ring": "Ring of Alchemy", "shadowText": "Before completion, the mind can copy someone else's picture or stay lost in confusion.", "repText": "Inward, this shows up as Imitating: the pattern turns back on you instead of being spoken.", "reaText": "Outward, this shows up as Confused: the pattern gets pushed onto other people or the situation.", "giftText": "Imagination lets the fragments arrange themselves into a new picture.", "shift": "Stop forcing the pieces, and let the image form.", "siddhiText": "Illumination is the moment the confusion lights up into understanding."},
};

const LINE_KEYNOTES: Record<number, string> = {
  1: "Line 1 · Investigator — Foundation, research, and security through depth",
  2: "Line 2 · Hermit — Natural talent called out when recognized",
  3: "Line 3 · Martyr / Experimenter — Trial, error, resilience, and practical wisdom",
  4: "Line 4 · Opportunist — Influence and opportunity through trusted networks",
  5: "Line 5 · Heretic / Practical Savior — Universalizing unconventional solutions",
  6: "Line 6 · Role Model — Three-stage wisdom arc (experiment → roof → exemplar)",
};

const PROFILE_NAMES: Record<string, [string, string]> = {
  "1/3": ["Investigator / Martyr", "Researcher-Experimenter"],
  "1/4": ["Investigator / Opportunist", "Foundation Builder"],
  "2/4": ["Hermit / Opportunist", "Natural Networker"],
  "2/5": ["Hermit / Heretic", "Called-Out Problem Solver"],
  "3/5": ["Martyr / Heretic", "Experienced Problem Solver (Troubleshooter)"],
  "3/6": ["Martyr / Role Model", "Seasoned Exemplar"],
  "4/6": ["Opportunist / Role Model", "Trusted Network Leader"],
  "4/1": ["Opportunist / Investigator", "Fixed-Fate Connector"],
  "5/1": ["Heretic / Investigator", "Practical Strategist"],
  "5/2": ["Heretic / Hermit", "Self-Motivated Visionary"],
  "6/2": ["Role Model / Hermit", "Authentic Guide"],
  "6/3": ["Role Model / Martyr", "Dynamic Pioneer"],
};

const CODON_RINGS: any[] = [];

const BELOW_LINE: { p: any[]; d: any[] } = { p: [], d: [] };

const TRANSIT_TIMELINE: { headlines: string[]; stages: any[] } = { headlines: [], stages: [] };

const CORE_DATA: any = {
  variable: { summary: "" },
  phs: [],
  stages: [],
  splitBridges: [],
  crossHD: "",
  cross64: "",
  crossSummary: "",
  bg5Role: "",
  bg5Summary: "",
  dec25Transit: { cross: "Live Sky", gates: [10, 15, 20, 41], note: "Live planetary transits highlight temporary gates on your chart." },
  astrology: { tropical: [], sidereal: [] },
};

const PERSON_DEEP: Record<string, any> = {};

const BG5_BY_TYPE: Record<string, { role: string; summary: string }> = {
  Generator: { role: "Classic Builder", summary: "Classic Builders (Generators) have sustainable life-force energy for work they love. They do their best work when they respond to what shows up rather than forcing starts, and they master skills through repetition." },
  "Manifesting Generator": { role: "Express Builder", summary: "Express Builders (Manifesting Generators) move fast, juggle several tracks, and find shortcuts. They do best when they respond first, then inform the people their speed will affect." },
  Projector: { role: "Advisor", summary: "Advisors (Projectors) guide, organize, and direct people and systems, see the big picture, and offer insight into efficiency and effectiveness; they work best when recognized and invited, and burn out trying to prove value through long hours." },
  Manifestor: { role: "Initiator", summary: "Initiators (Manifestors) start things and set direction. They work best when they inform the people who will be affected before they act, which reduces resistance." },
  Reflector: { role: "Evaluator", summary: "Evaluators (Reflectors) sample the health of a group or place and reflect it back. They decide well over a full lunar cycle and in the right environment." },
};

function islandCount(channelIds: string[]): number {
  const parent: Record<string, string> = {};
  const find = (x: string): string => {
    if (!(x in parent)) parent[x] = x;
    return parent[x] === x ? x : (parent[x] = find(parent[x]));
  };
  for (const id of channelIds) {
    const c = CHANNELS.find((k) => k.id === id);
    if (!c) continue;
    parent[find(c.c1)] = find(c.c2);
  }
  return new Set(Object.keys(parent).map(find)).size;
}

function splitBridgesFor(person: PersonHD): { gate: number; completes: string; note: string }[] {
  const defined = person.definedChannels || [];
  const before = islandCount(defined);
  if (before < 2) return [];
  const core = new Set<number>(person.coreGates || person.allGates || []);
  const out: { gate: number; completes: string; note: string }[] = [];
  for (let g = 1; g <= 64; g++) {
    if (core.has(g)) continue;
    const adds = CHANNELS.filter((c) => (c.g1 === g && core.has(c.g2)) || (c.g2 === g && core.has(c.g1)));
    if (!adds.length) continue;
    const after = islandCount([...defined, ...adds.map((c) => c.id)]);
    if (after < before) {
      const owned = adds.map((c) => "Gate " + (c.g1 === g ? c.g2 : c.g1)).join(" and ");
      out.push({
        gate: g,
        completes: adds.map((c) => c.id + " " + c.nameHD).join(" & "),
        note: "Gate " + g + " joins " + owned + ", which " + person.name + " already has, and connects the separate defined islands (" + before + " → " + after + ").",
      });
    }
  }
  return out;
}

function channelBridgesFor(person: PersonHD): string[] {
  const defined = person.definedChannels || [];
  const before = islandCount(defined);
  if (before < 2) return [];
  const core = new Set<number>(person.coreGates || person.allGates || []);
  return CHANNELS
    .filter((c) => !defined.includes(c.id) && !core.has(c.g1) && !core.has(c.g2) && islandCount([...defined, c.id]) < before)
    .map((c) => c.id + " " + c.nameHD);
}

function approxStages(birthDate: string) {
  const parts = (birthDate || "1990-01-01").split("-").map(Number);
  const mk = (years: number, cycle: string, stage: string, label: string) => {
    const dt = new Date(Date.UTC(parts[0] || 1990, (parts[1] || 1) - 1, parts[2] || 1));
    dt.setUTCDate(dt.getUTCDate() + Math.round(years * 365.2425));
    return { date: dt.toISOString().slice(0, 10), cycle, stage, age: years, label, approx: true };
  };
  return [
    mk(29.5, "1 Saturn", "Maturity", "First Saturn Return"),
    mk(42, "1/2 Uranus", "Midlife", "Uranus Opposition"),
    mk(50.5, "1 Chiron", "Mastery", "Chiron Return"),
    mk(58.7, "2 Saturn", "Wisdom", "Second Saturn Return"),
    mk(84, "1 Uranus", "Release", "Uranus Return"),
  ];
}

function stagesFor(person: PersonHD): any[] {
  if (person.isMe) return CORE_DATA.stages;
  const deep = PERSON_DEEP[person.id];
  if (deep) return deep.stages;
  return approxStages(person.birthDate);
}

function currentStageLabel(stages: { date: string; cycle: string; stage: string }[]): string {
  const today = "2026-12-26";
  let cur: { cycle: string; stage: string } | null = null;
  for (const s of stages) if (s.date <= today) cur = s;
  return cur ? cur.cycle + " " + cur.stage : "Before the 1st Saturn Return";
}

function headlinesFor(person: PersonHD): string[] {
  const gates = new Set<number>(person.allGates || []);
  const bridges = new Set<number>(splitBridgesFor(person).map((b) => b.gate));
  const slow = new Set(["Jupiter", "Saturn", "Uranus", "Neptune", "Pluto", "North Node", "South Node", "Chiron"]);
  const rows: { text: string; rank: number; start: string }[] = [];
  for (const w of GATE_OPENINGS_2026_2027 as any[]) {
    const planet = w[0] as string;
    const gate = w[1] as number;
    const open = w[2] as string;
    const close = w[3] as string;
    if (!slow.has(planet) && planet !== "Mars") continue;
    const span = open + " → " + close;
    if (bridges.has(gate)) {
      rows.push({ text: planet + " in Gate " + gate + " (" + span + "): lands on a bridging gate and temporarily joins " + person.name + "'s separate defined islands.", rank: 0, start: open });
    } else if (gates.has(gate)) {
      rows.push({ text: planet + " in Gate " + gate + " (" + span + "): activates " + person.name + "'s natal Gate " + gate + ".", rank: planet === "Mars" ? 2 : 1, start: open });
    } else {
      const partner = CHANNELS.find((c) => !(person.definedChannels || []).includes(c.id) && ((c.g1 === gate && gates.has(c.g2)) || (c.g2 === gate && gates.has(c.g1))));
      if (partner && slow.has(planet)) {
        const own = partner.g1 === gate ? partner.g2 : partner.g1;
        rows.push({ text: planet + " in Gate " + gate + " (" + span + "): completes " + partner.id + " " + partner.nameHD + " with " + person.name + "'s Gate " + own + ".", rank: 1, start: open });
      }
    }
  }
  rows.sort((a, b) => a.rank - b.rank || a.start.localeCompare(b.start));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const r of rows) {
    if (seen.has(r.text)) continue;
    seen.add(r.text);
    out.push(r.text);
    if (out.length >= 9) break;
  }
  if (!out.length) out.push("No slow-planet window in 2026–2027 lands directly on " + person.name + "'s gates. Use the full gate-opening timeline below, filtered to " + person.name + "'s gates.");
  return out;
}

function dec25NoteFor(person: PersonHD): string {
  const sky: number[] = CORE_DATA.dec25Transit.gates;
  const own = sky.filter((g) => (person.allGates || []).includes(g));
  const bridges = splitBridgesFor(person).map((b) => b.gate).filter((g) => sky.includes(g));
  const parts = ["On Dec 25, 2026 the transiting planets activated Gates " + sky.join(", ") + "."];
  parts.push(own.length ? own.length + " of them " + (own.length === 1 ? "is" : "are") + " in " + person.name + "'s chart: " + own.join(", ") + "." : "None of them is one of " + person.name + "'s natal gates.");
  if (bridges.length) parts.push("Bridging gate" + (bridges.length === 1 ? " " : "s ") + bridges.join(", ") + (bridges.length === 1 ? " was" : " were") + " lit, temporarily joining " + person.name + "'s separate defined islands.");
  return parts.join(" ");
}

function getCenterPath(c: CenterMeta): string {
  const { cx, cy, shape } = c;
  if (shape === "tri-up") return `M ${cx} ${cy - 32} L ${cx + 40} ${cy + 26} L ${cx - 40} ${cy + 26} Z`;
  if (shape === "tri-down") return `M ${cx - 40} ${cy - 26} L ${cx + 40} ${cy - 26} L ${cx} ${cy + 32} Z`;
  if (shape === "square") return `M ${cx - 34} ${cy - 30} L ${cx + 34} ${cy - 30} L ${cx + 34} ${cy + 30} L ${cx - 34} ${cy + 30} Z`;
  if (shape === "diamond") return `M ${cx} ${cy - 42} L ${cx + 42} ${cy} L ${cx} ${cy + 42} L ${cx - 42} ${cy} Z`;
  if (shape === "tri-right") return `M ${cx - 28} ${cy - 38} L ${cx + 36} ${cy} L ${cx - 28} ${cy + 38} Z`;
  if (shape === "tri-left") return `M ${cx + 28} ${cy - 38} L ${cx - 36} ${cy} L ${cx + 28} ${cy + 38} Z`;
  return `M ${cx - 24} ${cy - 18} L ${cx + 26} ${cy + 4} L ${cx - 10} ${cy + 24} Z`;
}

type V3 = { x: number; y: number; z: number };

type Layer3D = "all" | "defined" | "conscious" | "unconscious" | "live" | "body";

function centerShapePoints(shape: CenterMeta["shape"]): [number, number][] {
  switch (shape) {
    case "tri-up": return [[0, 1], [-0.95, -0.7], [0.95, -0.7]];
    case "tri-down": return [[0, -1], [-0.95, 0.7], [0.95, 0.7]];
    case "tri-right": return [[1.05, 0], [-0.75, 0.85], [-0.75, -0.85]];
    case "tri-left": return [[-1.05, 0], [0.75, 0.85], [0.75, -0.85]];
    case "tri-ego": return [[0, 0.62], [-0.62, -0.45], [0.62, -0.45]];
    case "diamond": return [[0, 1.05], [0.95, 0], [0, -1.05], [-0.95, 0]];
    default: return [[-0.78, 0.78], [0.78, 0.78], [0.78, -0.78], [-0.78, -0.78]];
  }
}

type CenterBody = { organ: string; plainOrgan: string; definedFeel: string; openFeel: string; marker: string };

const CENTER_BODY: Record<string, CenterBody> = {
  inspiration: { organ: "Pineal Gland", plainOrgan: "Pineal gland (top of the head)", definedFeel: "A steady inner pressure to wonder, felt as a calm, clear head.", openFeel: "Head pressure that comes and goes with other people's questions and inspiration.", marker: "Pineal" },
  mind: { organ: "Pituitary Gland (Anterior & Posterior) & Neocortex", plainOrgan: "Pituitary gland and thinking brain", definedFeel: "A fixed way of processing, felt as settled mental focus.", openFeel: "Mental pressure picked up from others, felt as a busy or foggy head.", marker: "Pituitary" },
  expression: { organ: "Thyroid & Parathyroid Glands", plainOrgan: "Thyroid and parathyroid (throat)", definedFeel: "A reliable voice and metabolism, felt as an easy, steady throat.", openFeel: "The throat tightens when trying to speak or be noticed at the wrong time.", marker: "Thyroid" },
  identity: { organ: "Liver & Blood", plainOrgan: "Liver and blood (center of the chest)", definedFeel: "A steady sense of self and direction, felt as grounded vitality in the chest.", openFeel: "Direction and identity shift with who is nearby, felt as searching in the chest.", marker: "Liver" },
  willpower: { organ: "Heart, Stomach, Gallbladder & Thymus Gland", plainOrgan: "Heart, stomach, gallbladder and thymus", definedFeel: "Consistent willpower, felt as strong drive in the heart and gut.", openFeel: "Proving yourself can strain the heart, stomach, and energy.", marker: "Heart" },
  intuition: { organ: "Spleen, Lymphatic System & Immune (T-Cells)", plainOrgan: "Spleen, lymph and immune system", definedFeel: "Steady instinct and immune awareness, felt as a quiet body knowing.", openFeel: "Holding on to what isn't healthy, felt as tension or sensitivity in the body's defenses.", marker: "Spleen" },
  emotional: { organ: "Kidneys, Pancreas, Solar Plexus Nerves & Lungs", plainOrgan: "Kidneys, pancreas, solar plexus nerves and lungs", definedFeel: "An emotional wave that moves through the body in its own timing.", openFeel: "Emotions from others are amplified, felt as waves in the belly, nerves, and breath.", marker: "Kidneys" },
  lifeforce: { organ: "Reproductive & Vitality System (Ovaries / Testes)", plainOrgan: "Reproductive and vitality system", definedFeel: "Sustainable life-force energy, felt as steady stamina in the lower belly.", openFeel: "Energy rises and falls with others, so rest matters more.", marker: "Vitality" },
  drive: { organ: "Adrenal Glands", plainOrgan: "Adrenal glands (lower back)", definedFeel: "A steady pulse of adrenaline that handles pressure on its own rhythm.", openFeel: "Rushing under pressure, felt as stress or adrenaline surges in the lower back.", marker: "Adrenals" },
};

const GATE_BODY: Record<number, string> = {
  1: "Liver — creative life force",
  2: "Sternum — direction of the self",
  3: "Navel — ordering through difficulty",
  4: "Neocortex — logical answers",
  5: "Sacral plexus — natural rhythms",
  6: "Mesenteric plexus (lumbar ganglia) — emotional intimacy",
  7: "Diaphragm — guidance and breath",
  8: "Thyroid (Adam's apple) — contribution and voice",
  9: "Solar plexus and dietary protein — focused energy",
  10: "Chest — behavior of the self",
  11: "Pituitary gland — ideas and imagination",
  12: "Thyroid — voice and mood",
  13: "Amygdala — listening and memory",
  14: "Small intestines — power and resources",
  15: "Liver — rhythm and flow",
  16: "Parathyroid gland — skills and enthusiasm",
  17: "Pituitary gland — opinions and seeing ahead",
  18: "Lymphatic system — correction",
  19: "Adrenal glands and body hair — sensitivity to needs",
  20: "Medulla oblongata (brain stem) — presence in the now",
  21: "Heart muscle and blood pressure — willpower control",
  22: "Sacral plexus — emotional grace",
  23: "Throat — clear expression",
  24: "Neocortex — returning thoughts",
  25: "Blood and liver — universal love and vitality",
  26: "Thymus gland and circulation — ego and immune confidence",
  27: "Sacral plexus — caring and nourishment",
  28: "Kidneys and spleen — struggle and purpose",
  29: "Sacral plexus — commitment",
  30: "Digestion and solar plexus — desire and feeling",
  31: "Throat and thyroid — leading voice",
  32: "Spleen — continuity and preservation",
  33: "Throat and thyroid — retreat and memory",
  34: "Sacral power and solar plexus — raw strength",
  35: "Thyroid and parathyroid — experience and change",
  36: "Solar plexus nerves — crisis and feeling",
  37: "Solar plexus (dorsal ganglia) and the mouth — family and bonding",
  38: "Adrenal glands — the fighter's stamina",
  39: "Adrenal glands — provocation and spirit",
  40: "Stomach — digestive boundary and rest",
  41: "Adrenal glands — hunger for new experience",
  42: "Sacral plexus — growth and completion",
  43: "Inner ear — inner hearing and insight",
  44: "Immune system — instinctive pattern memory",
  45: "Thyroid — gathering and voice of the tribe",
  46: "Blood and liver — love of the physical vessel",
  47: "Neocortex — realization",
  48: "Lymphatic system and spleen — depth and taste",
  49: "Solar plexus and kidneys — principles and change",
  50: "Immune system — values and care",
  51: "Gallbladder — shock and initiative",
  52: "Adrenal glands and perineum — stillness under pressure",
  53: "Adrenal glands and urogenital diaphragm — starting pressure",
  54: "Adrenal glands and tailbone — ambition and drive",
  55: "Solar plexus (dorsal ganglia) — spirit and mood",
  56: "Thyroid and parathyroid — storytelling voice",
  57: "Right ear (acoustic intuition) and lymphatic awareness",
  58: "Adrenal glands and perineum — vitality and joy",
  59: "Sacral plexus and sexual organs — intimacy",
  60: "Adrenal glands and colon — limitation and pulse",
  61: "Pineal gland — inner truth",
  62: "Throat and thyroid — naming details",
  63: "Pineal gland — doubt and inquiry",
  64: "Pineal gland — confusion becoming image",
};

function gateBodyLabel(g: number): string {
  return GATE_BODY[g] || "Body correspondence not listed";
}

function centerWorld(c: CenterMeta): V3 {
  const x = (c.cx - 240) / 46;
  const y = (330 - c.cy) / 46;
  let z = 0;
  if (c.id === "willpower") z = 0.7;
  if (c.id === "intuition") z = 0.45;
  if (c.id === "emotional") z = 0.45;
  if (c.id === "inspiration") z = -0.15;
  return { x, y, z };
}

type AuraFreq = { hz: number; name: string; desc: string };

const AURAMIX_FREQUENCIES: AuraFreq[] = [
  { hz: 432, name: "432 Hz", desc: "Natural tuning • Calm" },
  { hz: 528, name: "528 Hz", desc: "Fan favorite • Love" },
  { hz: 396, name: "396 Hz", desc: "Letting go" },
  { hz: 417, name: "417 Hz", desc: "Change & transformation" },
  { hz: 639, name: "639 Hz", desc: "Connection & love" },
  { hz: 741, name: "741 Hz", desc: "Expression & solutions" },
  { hz: 852, name: "852 Hz", desc: "Intuition" },
  { hz: 963, name: "963 Hz", desc: "Dreamy & reflective" },
  { hz: 174, name: "174 Hz", desc: "Deep & grounding" },
  { hz: 285, name: "285 Hz", desc: "Gentle & soothing" },
];

const AURAMIX_URL = "https://auramix-app.netlify.app";

function auraFreqInfo(hz: number): AuraFreq {
  return AURAMIX_FREQUENCIES.find((f) => f.hz === hz) || { hz, name: hz + " Hz", desc: "" };
}

function auraSetVolume(volume: number) {
  const ctx = auraEngine.ctx;
  if (ctx && auraEngine.master) auraEngine.master.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
}

function auraStop() {
  auraStopNodes(0.45);
}

function BodyGraph3D(props: {
  person: PersonHD;
  plain: boolean;
  isMobile: boolean;
  selection: Pick3D | null;
  onSelect: (p: Pick3D) => void;
  resonate?: string[];
}) {
  const { person, plain, isMobile, selection, onSelect } = props;
  const resonateRef = useRef<string[]>(props.resonate || []);
  resonateRef.current = props.resonate || [];
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const cam = useRef({ yaw: -0.42, pitch: 0.18, zoom: 1, vyaw: 0, vpitch: 0, auto: false });
  const layerRef = useRef<Layer3D>("all");
  const hoverRef = useRef<Pick3D | null>(null);
  const selRef = useRef<Pick3D | null>(selection);
  const personRef = useRef<PersonHD>(person);
  const plainRef = useRef<boolean>(plain);
  const hitsRef = useRef<{ kind: Pick3D["kind"]; id: string; x: number; y: number; r: number; depth: number }[]>([]);
  const liveRef = useRef<Record<number, string[]>>({});
  const [layer, setLayer] = useState<Layer3D>("all");
  const [bodyOn, setBodyOn] = useState<boolean>(true);
  const [viewOptsOpen, setViewOptsOpen] = useState<boolean>(false);
  const bodyRef = useRef<boolean>(true);
  bodyRef.current = bodyOn;
  const [auto, setAuto] = useState<boolean>(false);
  const [tip, setTip] = useState<{ x: number; y: number; text: string } | null>(null);
  const [liveCount, setLiveCount] = useState<number>(0);
  const [todayLabel, setTodayLabel] = useState<string>("");

  layerRef.current = layer;
  selRef.current = selection;
  personRef.current = person;
  plainRef.current = plain;
  cam.current.auto = auto;

  useEffect(() => {
    const refresh = () => {
      const now = Date.now();
      liveRef.current = liveTransitGatesNow(now);
      setLiveCount(Object.keys(liveRef.current).length);
      setTodayLabel(chicagoDateLabel(new Date(now)));
    };
    refresh();
    const id = window.setInterval(refresh, 60000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let running = true;
    const gateCenter = gateCenterMap();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const w = wrap.clientWidth || 320;
      const h = isMobile ? Math.round(Math.min(560, Math.max(420, w * 1.25))) : 620;

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(wrap);

    const draw = (time: number) => {
      if (!running) return;
      const c = cam.current;
      if (c.auto) c.yaw += 0.0045;
      if (Math.abs(c.vyaw) > 0.0002 || Math.abs(c.vpitch) > 0.0002) {
        c.yaw += c.vyaw;
        c.pitch += c.vpitch;
        c.vyaw *= 0.93;
        c.vpitch *= 0.93;
      }
      c.pitch = Math.max(-1.15, Math.min(1.15, c.pitch));

      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const W = canvas.width / dpr;
      const H = canvas.height / dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // backdrop
      const bg = ctx.createRadialGradient(W * 0.5, H * 0.42, 10, W * 0.5, H * 0.5, Math.max(W, H) * 0.7);
      bg.addColorStop(0, "#121a36");
      bg.addColorStop(1, "#05070f");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      // stars
      ctx.fillStyle = "rgba(226,232,240,0.35)";
      for (let i = 0; i < 46; i++) {
        const sx = ((i * 97) % 100) / 100 * W;
        const sy = ((i * 53 + 17) % 100) / 100 * H;
        ctx.fillRect(sx, sy, 1.2, 1.2);
      }

      const p = personRef.current;
      const layerNow = layerRef.current;
      const live = liveRef.current;
      const definedCenters = new Set(p.definedCenters || []);
      const definedChannels = new Set(p.definedChannels || []);
      const owned = new Set(p.allGates || []);
      const sideOf = (g: number): "design" | "personality" | "both" => {
        let d = false, pp = false;
        for (const [planet, dGL, pGL] of p.planets || []) {
          if (Number(String(dGL).split(".")[0]) === g) d = true;
          if (Number(String(pGL).split(".")[0]) === g) pp = true;
        }
        if (d && pp) return "both";
        return d ? "design" : "personality";
      };

      const cy0 = Math.cos(c.yaw), sy0 = Math.sin(c.yaw);
      const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
      const scale = Math.min(W / 9.2, H / 15.2) * c.zoom;
      const focal = 26;
      const project = (v: V3) => {
        const x1 = v.x * cy0 + v.z * sy0;
        const z1 = -v.x * sy0 + v.z * cy0;
        const y2 = v.y * cp - z1 * sp;
        const z2 = v.y * sp + z1 * cp;
        const k = focal / (focal - z2);
        return { x: W / 2 + x1 * scale * k, y: H / 2 - y2 * scale * k + H * 0.01, z: z2, k };
      };
      const rotNormal = (n: V3) => {
        const x1 = n.x * cy0 + n.z * sy0;
        const z1 = -n.x * sy0 + n.z * cy0;
        const y2 = n.y * cp - z1 * sp;
        const z2 = n.y * sp + z1 * cp;
        return { x: x1, y: y2, z: z2 };
      };

      type Face = { pts: V3[]; depth: number; fill: string; stroke: string; lw: number; glow?: string };
      const faces: Face[] = [];
      const labels: { x: number; y: number; text: string; color: string; size: number; depth: number; bold?: boolean }[] = [];
      const hits: typeof hitsRef.current = [];
      const overlays: (() => void)[] = [];

      const sel = selRef.current;
      const hov = hoverRef.current;
      const isSel = (kind: Pick3D["kind"], id: string) => !!sel && sel.kind === kind && sel.id === id;
      const isHov = (kind: Pick3D["kind"], id: string) => !!hov && hov.kind === kind && hov.id === id;

      // Translucent 3D human body silhouette (rotates with the camera)
      const bodyVisible = bodyRef.current || layerNow === "body";
      const focusPick = sel || hov;
      let focusCenter: string | null = null;
      if (focusPick) {
        if (focusPick.kind === "center") focusCenter = focusPick.id;
        else if (focusPick.kind === "gate") focusCenter = gateCenter[Number(focusPick.id)] || null;
        else if (focusPick.kind === "channel") {
          const fch = CHANNELS.find((x) => x.id === focusPick.id);
          focusCenter = fch ? fch.c1 : null;
        }
      }
      if (bodyVisible) {
        const outline: [number, number][] = [
          [0, 7.55], [0.75, 7.35], [1.15, 6.75], [1.2, 6.05], [0.95, 5.45], [0.55, 5.05],
          [0.5, 4.65], [1.4, 4.35], [2.7, 4.05], [3.55, 3.55], [3.75, 2.7],
          [3.45, 1.2], [3.3, -0.4], [3.45, -1.9], [3.7, -3.3], [3.55, -4.5],
          [3.0, -5.6], [2.2, -6.5], [1.2, -7.05], [0, -7.25],
        ];
        const full: [number, number][] = outline.concat(outline.slice(1, -1).reverse().map(([x, y]) => [-x, y] as [number, number]));
        const line3 = (pts: V3[], color: string, lw: number, glow: string | null, close: boolean) => {
          ctx.save();
          if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 10; }
          ctx.strokeStyle = color;
          ctx.lineWidth = lw;
          ctx.lineJoin = "round";
          ctx.beginPath();
          pts.forEach((q, i) => {
            const pq = project(q);
            if (i === 0) ctx.moveTo(pq.x, pq.y);
            else ctx.lineTo(pq.x, pq.y);
          });
          if (close) ctx.closePath();
          ctx.stroke();
          ctx.restore();
        };
        const ring = (z: number, sx: number): V3[] => full.map(([x, y]) => ({ x: x * sx, y, z }));
        // soft body fill on the back plane
        ctx.save();
        ctx.beginPath();
        ring(-1.15, 1).forEach((q, i) => { const pq = project(q); if (i === 0) ctx.moveTo(pq.x, pq.y); else ctx.lineTo(pq.x, pq.y); });
        ctx.closePath();
        const fillG = ctx.createLinearGradient(0, 0, 0, H);
        fillG.addColorStop(0, "rgba(125, 211, 252, 0.07)");
        fillG.addColorStop(1, "rgba(253, 230, 138, 0.05)");
        ctx.fillStyle = fillG;
        ctx.fill();
        ctx.restore();
        line3(ring(-1.15, 1), "rgba(125, 211, 252, 0.42)", 1.3, "rgba(56,189,248,0.45)", true);
        line3(ring(1.05, 0.92), "rgba(253, 230, 138, 0.26)", 1.0, null, true);
        // depth connectors
        for (let i = 0; i < full.length; i += 3) {
          const a = ring(-1.15, 1)[i], b = ring(1.05, 0.92)[i];
          line3([a, b], "rgba(186, 230, 253, 0.16)", 0.8, null, false);
        }
        // neck + clavicles
        line3([{ x: -0.5, y: 4.65, z: 0.9 }, { x: -1.6, y: 4.15, z: 1.0 }, { x: -3.3, y: 3.75, z: 0.7 }], "rgba(253,230,138,0.38)", 1.1, null, false);
        line3([{ x: 0.5, y: 4.65, z: 0.9 }, { x: 1.6, y: 4.15, z: 1.0 }, { x: 3.3, y: 3.75, z: 0.7 }], "rgba(253,230,138,0.38)", 1.1, null, false);
        // ribcage contours
        for (let r = 0; r < 4; r++) {
          const yy = 2.9 - r * 0.85;
          const w = 2.9 - r * 0.18;
          const rib: V3[] = [];
          for (let k = 0; k <= 16; k++) {
            const t = k / 16;
            const ang = Math.PI * t;
            rib.push({ x: -Math.cos(ang) * w, y: yy - Math.sin(ang) * 0.35, z: 0.55 + Math.sin(ang) * 0.55 });
          }
          line3(rib, "rgba(125, 211, 252, 0.26)", 0.9, null, false);
        }
        // spine
        const spine: V3[] = [];
        for (let k = 0; k <= 14; k++) {
          const y = 4.7 - k * 0.78;
          spine.push({ x: 0, y, z: -0.95 + Math.sin(k / 14 * Math.PI) * 0.12 });
        }
        line3(spine, "rgba(253, 230, 138, 0.42)", 1.4, "rgba(253,230,138,0.35)", false);
        for (let k = 1; k < 14; k += 1) {
          const y = 4.7 - k * 0.78;
          line3([{ x: -0.22, y, z: -0.95 }, { x: 0.22, y, z: -0.95 }], "rgba(253, 230, 138, 0.3)", 0.9, null, false);
        }
        // pelvis bowl
        const pelvis: V3[] = [];
        for (let k = 0; k <= 20; k++) {
          const ang = Math.PI * (k / 20);
          pelvis.push({ x: -Math.cos(ang) * 2.7, y: -4.6 - Math.sin(ang) * 1.5, z: 0.7 });
        }
        line3(pelvis, "rgba(125, 211, 252, 0.32)", 1.0, null, false);
      }

      // Centers
      for (const ctr of CENTERS) {
        const base = centerWorld(ctr);
        const poly = centerShapePoints(ctr.shape);
        const depth = 0.34;
        const def = definedCenters.has(ctr.id);
        const liveHere = poly && Object.keys(live).some((g) => gateCenter[Number(g)] === ctr.id);
        const selected = isSel("center", ctr.id);
        const hovered = isHov("center", ctr.id);
        const dim = layerNow === "live" && !liveHere;
        const front: V3[] = poly.map(([px, py]) => ({ x: base.x + px * 0.92, y: base.y + py * 0.92, z: base.z + depth / 2 }));
        const back: V3[] = poly.map(([px, py]) => ({ x: base.x + px * 0.92, y: base.y + py * 0.92, z: base.z - depth / 2 }));
        const alpha = dim ? 0.28 : 1;
        const pushFace = (pts: V3[], normal: V3, kind: "front" | "side") => {
          const n = rotNormal(normal);
          const light = Math.max(0, n.x * -0.35 + n.y * 0.55 + n.z * 0.75);
          let fill: string;
          if (def) {
            const r = Math.round(196 + 50 * light), g = Math.round(128 + 60 * light), b = Math.round(30 + 40 * light);
            fill = "rgba(" + r + "," + g + "," + b + "," + (kind === "front" ? 0.92 : 0.78) * alpha + ")";
          } else {
            fill = "rgba(148,163,184," + (kind === "front" ? 0.13 : 0.08) * alpha + ")";
          }
          const stroke = selected ? C.cyan : hovered ? "#fde68a" : def ? "rgba(255, 224, 150, 0.95)" : "rgba(186, 198, 220, 0.55)";
          const avg = pts.reduce((s, q) => s + project(q).z, 0) / pts.length;
          faces.push({ pts, depth: avg, fill, stroke, lw: selected ? 2.6 : def ? 1.6 : 1.1, glow: def && !dim ? "rgba(245,185,66,0.75)" : undefined });
        };
        pushFace(front, { x: 0, y: 0, z: 1 }, "front");
        pushFace(back.slice().reverse(), { x: 0, y: 0, z: -1 }, "front");
        for (let i = 0; i < poly.length; i++) {
          const j = (i + 1) % poly.length;
          const ex = poly[j][0] - poly[i][0], ey = poly[j][1] - poly[i][1];
          const nl = Math.hypot(ex, ey) || 1;
          pushFace([front[i], front[j], back[j], back[i]], { x: ey / nl, y: -ex / nl, z: 0 }, "side");
        }
        const pc = project(base);
        hits.push({ kind: "center", id: ctr.id, x: pc.x, y: pc.y, r: Math.max(22, scale * 0.95 * pc.k), depth: pc.z + 0.2 });
        const label = plainRef.current ? (PLAIN_CENTER_SHORT[ctr.id] || ctr.name64) : ctr.name64;
        labels.push({ x: pc.x, y: pc.y + 4, text: label, color: def ? "#1a1205" : "rgba(226,232,240," + (dim ? 0.4 : 0.85) + ")", size: Math.max(9, Math.min(13, scale * 0.24)), depth: pc.z + 0.5, bold: def });
        if (def && !dim) {
          overlays.push(() => {
            const g = ctx.createRadialGradient(pc.x, pc.y, 2, pc.x, pc.y, scale * 1.7 * pc.k);
            g.addColorStop(0, "rgba(245,185,66,0.20)");
            g.addColorStop(1, "rgba(245,185,66,0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(pc.x, pc.y, scale * 1.7 * pc.k, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        if (selected || hovered) {
          overlays.push(() => {
            ctx.save();
            ctx.strokeStyle = selected ? C.cyan : "#fde68a";
            ctx.lineWidth = selected ? 2.4 : 1.4;
            ctx.setLineDash(selected ? [] : [4, 4]);
            ctx.beginPath();
            ctx.ellipse(pc.x, pc.y, scale * 1.25 * pc.k, scale * 1.25 * pc.k, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          });
        }
      }

      // Channels, hanging gates, gate orbs
      const pairMap: Record<string, ChannelMeta[]> = {};
      for (const ch of CHANNELS) {
        const key = [ch.c1, ch.c2].sort().join("--");
        (pairMap[key] ||= []).push(ch);
      }
      const orbDrawn = new Set<string>();
      const tube = (a: V3, b: V3, width: number, color: string, glow: string | null, dash: number[] | null) => {
        const pa = project(a), pb = project(b);
        const depth = (pa.z + pb.z) / 2;
        faces.push({
          pts: [a, b],
          depth: depth - 0.05,
          fill: color,
          stroke: color,
          lw: width,
          glow: glow || undefined,
        });
        if (dash) {
          // dashed overlay handled by stroke style marker encoded in fill prefix
          faces[faces.length - 1].fill = "dash:" + color;
        }
      };

      for (const list of Object.values(pairMap)) {
        list.forEach((ch, idx) => {
          const cA = CENTERS.find((x) => x.id === ch.c1)!;
          const cB = CENTERS.find((x) => x.id === ch.c2)!;
          const A = centerWorld(cA), B = centerWorld(cB);
          const dx = B.x - A.x, dy = B.y - A.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len, ny = dx / len;
          const spread = list.length > 1 ? (idx - (list.length - 1) / 2) * 0.5 : 0;
          const start: V3 = { x: A.x + (dx / len) * 0.95 + nx * spread, y: A.y + (dy / len) * 0.95 + ny * spread, z: A.z + 0.2 };
          const end: V3 = { x: B.x - (dx / len) * 0.95 + nx * spread, y: B.y - (dy / len) * 0.95 + ny * spread, z: B.z + 0.2 };
          const mid: V3 = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2, z: (start.z + end.z) / 2 + 0.08 };
          const full = definedChannels.has(ch.id);
          const has1 = owned.has(ch.g1), has2 = owned.has(ch.g2);
          const s1 = sideOf(ch.g1), s2 = sideOf(ch.g2);
          const live1 = !!live[ch.g1], live2 = !!live[ch.g2];
          const colorFor = (s: "design" | "personality" | "both") => (s === "design" ? C.rose : s === "personality" ? C.gold : "#fcd9a0");
          const visibleHalf = (g: number, s: "design" | "personality" | "both", liveG: boolean) => {
            if (layerNow === "defined") return full;
            if (layerNow === "conscious") return full ? s !== "design" : owned.has(g) && s !== "design";
            if (layerNow === "unconscious") return full ? s !== "personality" : owned.has(g) && s !== "personality";
            if (layerNow === "live") return liveG || (full && (live1 || live2));
            return true;
          };

          // base track
          if (layerNow === "all" || layerNow === "defined") tube(start, end, 2, "rgba(148,163,184,0.16)", null, null);

          const half = (g: number, from: V3, to: V3, s: "design" | "personality" | "both", has: boolean, liveG: boolean) => {
            if (!has && !liveG) return;
            if (!visibleHalf(g, s, liveG)) return;
            const col = has ? colorFor(s) : "rgba(56,189,248,0.85)";
            const wdt = full ? (isSel("channel", ch.id) ? 8 : 5.5) : 3.2;
            tube(from, to, wdt, has ? col : col, full ? col : null, null);
            if (s === "both" && has) {
              // dual-tone: thin rose core over gold
              tube(from, to, Math.max(1.6, wdt * 0.38), C.rose, null, null);
            }
            if (full) {
              // animated particles
              const pa = project(from), pb = project(to);
              overlays.push(() => {
                const t0 = (time / 1600) % 1;
                for (let k = 0; k < 3; k++) {
                  const tt = (t0 + k / 3) % 1;
                  const x = pa.x + (pb.x - pa.x) * tt;
                  const y = pa.y + (pb.y - pa.y) * tt;
                  ctx.save();
                  ctx.shadowColor = "#fff7d6";
                  ctx.shadowBlur = 10;
                  ctx.fillStyle = "#fff7d6";
                  ctx.beginPath();
                  ctx.arc(x, y, 2.4, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.restore();
                }
              });
            }
          };
          half(ch.g1, start, mid, s1, has1, live1);
          half(ch.g2, end, mid, s2, has2, live2);

          if (true) {
            const pm = project(mid);
            hits.push({ kind: "channel", id: ch.id, x: pm.x, y: pm.y, r: 14, depth: pm.z + 0.3 });
            if (isSel("channel", ch.id) || isHov("channel", ch.id)) {
              overlays.push(() => {
                ctx.save();
                ctx.strokeStyle = isSel("channel", ch.id) ? C.cyan : "#fde68a";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(pm.x, pm.y, 13, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
              });
            }
          }

          // gate orbs for activated or live gates
          const orb = (g: number, at: V3, has: boolean, liveG: boolean, s: "design" | "personality" | "both") => {
            if (!has && !liveG) return;
            const key = g + "@" + ch.id;
            if (orbDrawn.has(key)) return;
            orbDrawn.add(key);
            if (layerNow === "defined" && !full) return;
            if (layerNow === "conscious" && !(has && s !== "design")) return;
            if (layerNow === "unconscious" && !(has && s !== "personality")) return;
            if (layerNow === "live" && !liveG) return;
            const pos: V3 = { x: at.x + (at === mid ? 0 : 0), y: at.y, z: at.z + 0.12 };
            // place orb partway along the half, closer to the outer end for hanging gates
            const pp = project(pos);
            const rr = has ? 8.5 : 7.5;
            hits.push({ kind: "gate", id: String(g), x: pp.x, y: pp.y, r: rr + 6, depth: pp.z + 0.6 });
            overlays.push(() => {
              ctx.save();
              const col = has ? colorFor(s) : C.cyan;
              ctx.shadowColor = col;
              ctx.shadowBlur = 12;
              ctx.fillStyle = has ? col : "rgba(8,12,26,0.9)";
              ctx.strokeStyle = col;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(pp.x, pp.y, rr, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              if (s === "both" && has) {
                ctx.shadowBlur = 0;
                ctx.fillStyle = C.rose;
                ctx.beginPath();
                ctx.arc(pp.x, pp.y, rr * 0.45, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.shadowBlur = 0;
              ctx.fillStyle = has ? "#1a1205" : C.cyan;
              ctx.font = "700 " + Math.max(8, rr) + "px ui-monospace, monospace";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              if (!(s === "both" && has)) ctx.fillText(String(g), pp.x, pp.y + 0.5);
              else {
                ctx.fillStyle = "#fff7d6";
                ctx.fillText(String(g), pp.x, pp.y - rr - 6);
              }
              if (liveG) {
                const pulse = 0.5 + 0.5 * Math.sin(time / 320);
                ctx.strokeStyle = "rgba(52, 211, 153, " + (0.55 + 0.45 * pulse) + ")";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(pp.x, pp.y, rr + 4 + pulse * 3, 0, Math.PI * 2);
                ctx.stroke();
                ctx.strokeStyle = "rgba(56, 189, 248, " + (0.35 + 0.4 * (1 - pulse)) + ")";
                ctx.beginPath();
                ctx.arc(pp.x, pp.y, rr + 8 + (1 - pulse) * 3, 0, Math.PI * 2);
                ctx.stroke();
              }
              if (isSel("gate", String(g)) || isHov("gate", String(g))) {
                ctx.strokeStyle = isSel("gate", String(g)) ? C.cyan : "#fde68a";
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.arc(pp.x, pp.y, rr + 12, 0, Math.PI * 2);
                ctx.stroke();
              }
              ctx.restore();
            });
          };
          const nearG1 = ch.c1 === "identity";
          const nearG2 = ch.c2 === "identity";
          const f1 = full ? (nearG1 ? 0.3 : 0.45) : 0.82;
          const f2 = full ? (nearG2 ? 0.3 : 0.45) : 0.82;
          const orbPos1: V3 = { x: start.x + (mid.x - start.x) * f1 + nx * (nearG1 ? spread * 0.6 : 0), y: start.y + (mid.y - start.y) * f1 + ny * (nearG1 ? spread * 0.6 : 0), z: start.z + 0.1 };
          const orbPos2: V3 = { x: end.x + (mid.x - end.x) * f2 + nx * (nearG2 ? spread * 0.6 : 0), y: end.y + (mid.y - end.y) * f2 + ny * (nearG2 ? spread * 0.6 : 0), z: end.z + 0.1 };
          orb(ch.g1, orbPos1, has1, live1, s1);
          orb(ch.g2, orbPos2, has2, live2, s2);
        });
      }

      // painter's algorithm
      faces.sort((a, b) => a.depth - b.depth);
      for (const ctr of CENTERS) {
        const base = centerWorld(ctr);
        if (definedCenters.has(ctr.id)) {
          const pc = project(base);
          // aura drawn before faces of similar depth is fine as glow underlay
          void pc;
        }
      }
      for (const f of faces) {
        if (f.pts.length === 2) {
          const a = project(f.pts[0]), b = project(f.pts[1]);
          ctx.save();
          let col = f.stroke;
          if (f.fill.startsWith("dash:")) col = f.fill.slice(5);
          if (f.glow) {
            ctx.shadowColor = f.glow;
            ctx.shadowBlur = 14;
          }
          ctx.strokeStyle = col;
          ctx.lineWidth = f.lw;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          ctx.restore();
          continue;
        }
        ctx.save();
        if (f.glow) {
          ctx.shadowColor = f.glow;
          ctx.shadowBlur = 16;
        }
        ctx.beginPath();
        f.pts.forEach((q, i) => {
          const pq = project(q);
          if (i === 0) ctx.moveTo(pq.x, pq.y);
          else ctx.lineTo(pq.x, pq.y);
        });
        ctx.closePath();
        ctx.fillStyle = f.fill;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = f.stroke;
        ctx.lineWidth = f.lw;
        ctx.stroke();
        ctx.restore();
      }
      for (const fn of overlays) fn();
      labels.sort((a, b) => a.depth - b.depth);
      for (const l of labels) {
        ctx.save();
        ctx.font = (l.bold ? "700 " : "500 ") + l.size + "px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = l.color;
        ctx.fillText(l.text, l.x, l.y);
        ctx.restore();
      }
      if (bodyVisible) {
        for (const ctr of CENTERS) {
          const cb = CENTER_BODY[ctr.id];
          if (!cb) continue;
          const base = centerWorld(ctr);
          const pos: V3 = { x: base.x + (ctr.id === "willpower" ? 0.9 : ctr.id === "intuition" ? 0.85 : ctr.id === "emotional" ? 0.9 : 1.25), y: base.y - 0.15, z: base.z + 0.75 };
          const pp = project(pos);
          const hot = focusCenter === ctr.id || (focusPick && focusPick.kind === "channel" && (() => { const fch = CHANNELS.find((x) => x.id === focusPick.id); return !!fch && (fch.c1 === ctr.id || fch.c2 === ctr.id); })());
          const pulse = 0.5 + 0.5 * Math.sin(time / 280);
          ctx.save();
          const rad = hot ? 9 + pulse * 5 : layerNow === "body" ? 7 : 5;
          const g = ctx.createRadialGradient(pp.x, pp.y, 1, pp.x, pp.y, rad * 2.2);
          g.addColorStop(0, hot ? "rgba(167, 243, 208, 0.95)" : "rgba(125, 211, 252, 0.75)");
          g.addColorStop(1, "rgba(125, 211, 252, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(pp.x, pp.y, rad * 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = hot ? "rgba(110, 231, 183, 0.95)" : "rgba(186, 230, 253, 0.7)";
          ctx.lineWidth = hot ? 1.8 : 1;
          ctx.beginPath();
          ctx.arc(pp.x, pp.y, rad, 0, Math.PI * 2);
          ctx.stroke();
          if (layerNow === "body" || hot) {
            ctx.font = "600 10px system-ui, sans-serif";
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.fillStyle = hot ? "#a7f3d0" : "rgba(186, 230, 253, 0.9)";
            ctx.fillText(cb.marker, pp.x + rad + 4, pp.y);
          }
          ctx.restore();
        }
      }
      const resonating = resonateRef.current;
      if (resonating.length) {
        for (const ctr of CENTERS) {
          if (!resonating.includes(ctr.id)) continue;
          const pc = project(centerWorld(ctr));
          const base = Math.max(26, scale * 1.15 * pc.k);
          for (let k = 0; k < 3; k++) {
            const phase = ((time / 2600) + k / 3) % 1;
            ctx.save();
            ctx.strokeStyle = "rgba(196, 181, 253, " + (0.55 * (1 - phase)).toFixed(3) + ")";
            ctx.lineWidth = 2;
            ctx.shadowColor = "rgba(167, 139, 250, 0.8)";
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.arc(pc.x, pc.y, base * (0.8 + phase * 1.6), 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
      hitsRef.current = hits;
      canvas.dataset.yaw = c.yaw.toFixed(3);
      canvas.dataset.pitch = c.pitch.toFixed(3);
      canvas.dataset.zoom = c.zoom.toFixed(3);
      canvas.dataset.person = p.id;
      canvas.dataset.layer = layerNow;
      canvas.dataset.body = bodyVisible ? "on" : "off";
      canvas.dataset.resonate = resonateRef.current.join(",");
      canvas.dataset.focus = focusCenter || "";
      canvas.dataset.defined = [...definedCenters].sort().join(",");
      canvas.dataset.channels = [...definedChannels].sort().join(",");
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    // interaction
    const pointers = new Map<number, { x: number; y: number }>();
    let dragging = false;
    let moved = 0;
    let lastX = 0, lastY = 0;
    let pinchDist = 0;
    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const pick = (x: number, y: number): Pick3D | null => {
      let best: Pick3D | null = null;
      let bestScore = Infinity;
      for (const h of hitsRef.current) {
        const d = Math.hypot(h.x - x, h.y - y);
        if (d > h.r) continue;
        const pri = h.kind === "gate" ? 0 : h.kind === "channel" ? 1 : 2;
        const score = pri * 1000 + d - h.depth * 2;
        if (score < bestScore) {
          bestScore = score;
          best = { kind: h.kind, id: h.id };
        }
      }
      return best;
    };
    const describe = (p: Pick3D): string => {
      const person = personRef.current;
      if (p.kind === "center") {
        const c = CENTERS.find((x) => x.id === p.id);
        if (!c) return "";
        const def = (person.definedCenters || []).includes(c.id);
        const organTip = (bodyRef.current || layerRef.current === "body") && CENTER_BODY[c.id] ? " · " + CENTER_BODY[c.id].organ : "";
        return (plainRef.current ? (PLAIN_CENTER_SHORT[c.id] || c.name64) : c.name64 + " / " + c.nameHD) + " · " + (def ? "Defined" : "Open") + organTip;
      }
      if (p.kind === "channel") {
        const ch = CHANNELS.find((x) => x.id === p.id);
        if (!ch) return "";
        return ch.id + " · " + (plainRef.current ? ch.name64 : ch.nameHD);
      }
      const g = Number(p.id);
      const gd = GATE_DICT[g];
      const liveG = liveRef.current[g];
      const organTip = (bodyRef.current || layerRef.current === "body") ? " · " + gateBodyLabel(g) : "";
      return "Gate " + g + (gd ? " · " + gd[1] : "") + ((person.allGates || []).includes(g) ? " · in chart" : "") + (liveG ? " · live today: " + liveG.join(", ") : "") + organTip;
    };
    const down = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      const pt = local(e);
      pointers.set(e.pointerId, pt);
      dragging = true;
      moved = 0;
      lastX = pt.x;
      lastY = pt.y;
      cam.current.vyaw = 0;
      cam.current.vpitch = 0;
      if (pointers.size === 2) {
        const pts = [...pointers.values()];
        pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    };
    const move = (e: PointerEvent) => {
      const pt = local(e);
      if (!pointers.has(e.pointerId)) {
        if (e.pointerType === "mouse") {
          const hit = pick(pt.x, pt.y);
          hoverRef.current = hit;
          canvas.style.cursor = hit ? "pointer" : "grab";
          setTip(hit ? { x: pt.x, y: pt.y, text: describe(hit) } : null);
        }
        return;
      }
      pointers.set(e.pointerId, pt);
      if (pointers.size === 2) {
        const pts = [...pointers.values()];
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (pinchDist > 0) cam.current.zoom = Math.max(0.6, Math.min(2.4, cam.current.zoom * (d / pinchDist)));
        pinchDist = d;
        moved += 10;
        return;
      }
      const dx = pt.x - lastX, dy = pt.y - lastY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 5) {
        cam.current.yaw += dx * 0.008;
        cam.current.pitch += dy * 0.006;
        cam.current.vyaw = dx * 0.008;
        cam.current.vpitch = dy * 0.006;
      }
      lastX = pt.x;
      lastY = pt.y;
    };
    const up = (e: PointerEvent) => {
      const pt = local(e);
      const wasTap = moved <= 6 && pointers.size === 1;
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinchDist = 0;
      if (pointers.size === 0) dragging = false;
      if (wasTap) {
        const hit = pick(pt.x, pt.y);
        if (hit) onSelectRef.current(hit);
        cam.current.vyaw = 0;
        cam.current.vpitch = 0;
      }
    };
    const leave = () => {
      hoverRef.current = null;
      setTip(null);
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      cam.current.zoom = Math.max(0.6, Math.min(2.4, cam.current.zoom * (e.deltaY < 0 ? 1.08 : 0.92)));
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("wheel", wheel, { passive: false });
    canvas.style.touchAction = "none";
    canvas.style.cursor = "grab";
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("wheel", wheel);
    };
  }, [isMobile]);

  const preset = (name: "front" | "angle" | "side" | "reset") => {
    const c = cam.current;
    c.vyaw = 0;
    c.vpitch = 0;
    if (name === "front") { c.yaw = 0; c.pitch = 0; c.zoom = 1; }
    if (name === "angle") { c.yaw = -0.42; c.pitch = 0.18; c.zoom = 1; }
    if (name === "side") { c.yaw = -1.25; c.pitch = 0.08; c.zoom = 1; }
    if (name === "reset") { c.yaw = -0.42; c.pitch = 0.18; c.zoom = 1; setAuto(false); }
  };
  const btn = (active: boolean): CSSProperties => ({
    cursor: "pointer",
    padding: "6px 10px",
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 600,
    backgroundColor: active ? C.goldSoft : C.bgDeep,
    border: "1px solid " + (active ? C.goldBorder : C.borderStrong),
    color: active ? C.gold : C.textMuted,
  });
  const layers: [Layer3D, string][] = [
    ["all", "All"],
    ["defined", "Defined Channels"],
    ["conscious", plain ? "Conscious (Who You Know Yourself To Be)" : "Conscious (Personality)"],
    ["unconscious", plain ? "Unconscious (What Runs Underneath)" : "Unconscious (Design)"],
    ["live", "Live Today"],
    ["body", "Body & Organs"],
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div>
        <button type="button" data-testid="view-options-toggle" aria-expanded={viewOptsOpen} onClick={() => setViewOptsOpen((v) => !v)} style={{ ...btn(viewOptsOpen), minHeight: 36 }}>
          {viewOptsOpen ? "View Options ▴" : "View Options ▾"}
        </button>
      </div>
      {viewOptsOpen && (
      <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        <button type="button" onClick={() => preset("front")} style={btn(false)}>Front</button>
        <button type="button" onClick={() => preset("angle")} style={btn(false)}>3D Angle</button>
        <button type="button" onClick={() => preset("side")} style={btn(false)}>Side Depth</button>
        <button type="button" onClick={() => setAuto((v) => !v)} style={btn(auto)}>{auto ? "Auto-Rotate ON" : "Auto-Rotate"}</button>
        <button type="button" onClick={() => preset("reset")} style={btn(false)}>Reset</button>
        <button type="button" data-testid="body-overlay-toggle" onClick={() => setBodyOn((v) => !v)} style={btn(bodyOn)}>{bodyOn ? "Body Overlay ON" : "Body Overlay OFF"}</button>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {layers.map(([id, label]) => (
          <button key={id} type="button" onClick={() => setLayer(id)} style={btn(layer === id)}>{label}</button>
        ))}
      </div>
      </>
      )}
      <div ref={wrapRef} style={{ position: "relative", width: "100%", maxWidth: "100%", minWidth: 0, height: isMobile ? 480 : 620, borderRadius: 12, overflow: "hidden", border: "1px solid " + C.border }}>
        <canvas ref={canvasRef} data-testid="bodygraph-3d" style={{ position: "absolute", inset: 0, display: "block", width: "100%", height: "100%" }} />
        {tip && !isMobile && (
          <div style={{ position: "absolute", left: Math.min(tip.x + 14, 9999), top: tip.y + 14, pointerEvents: "none", backgroundColor: "rgba(7,9,19,0.92)", border: "1px solid " + C.goldBorder, color: C.text, borderRadius: 8, padding: "5px 8px", fontSize: 12, maxWidth: 240 }}>
            {tip.text}
          </div>
        )}
        <div style={{ position: "absolute", left: 10, bottom: 8, fontSize: 11, color: C.textMuted, pointerEvents: "none" }}>
          Drag to orbit · {isMobile ? "Pinch to zoom" : "Scroll to zoom"} · Tap a center, channel, or gate
        </div>
        <div style={{ position: "absolute", right: 10, top: 8, fontSize: 11, color: C.green, pointerEvents: "none", fontFamily: "ui-monospace, monospace" }}>
          Live today{todayLabel ? " · " + todayLabel : ""}: {liveCount} gates
        </div>
      </div>
    </div>
  );
}

export default function HumanDesignView({ context }: { context: Record<string, any> }) {
  const { auraBinaural, auraVol, setAuraNow, setAuraState, auraNow, auraState, setAuraBinaural, setAuraVol, activePerson, plain, inspect3d, navigateInspect3d, cardStyle, renderBackButton, inspect3dHistory, backInspect3d, displayedInspect3d, selection, selectItem, monoStack, activeGateMap, zoom, isMobile, channelLayout, gkInline, setGkInline, scrollElToTop, chartDetailsOpen, setChartDetailsOpen, activeTab, setShowTransit, showTransit, setZoom, chartView, setChartView, resonantMixFor, selectInspect3dFromChart, activeGateColorMap, getGateSide, selectionHistory, backSelection, mobileSheetOpen, setMobileSheetOpen, scrollSelToTop, setDeepOpen, deepOpen, backBtnStyle, compareFromFamily, goStep, compareAId, setCompareAId, allPeople, compareBId, setCompareBId, setCompareLens, compareLens, compareResult, compositeGateColorMap, stripOpenKey, setStripOpenKey, expandedWinKey, setExpandedWinKey, setGuideOpen, guideOpen, legendOpen, setLegendOpen, familyStats, familySearch, setFamilySearch, setSelectedFamilyIds, selectedFamilyIds, setCompareFromFamily, setActiveTab, scrollTop, timelinePlanet, timelineScope, timelineShown, setTimelinePlanet, setTimelineShown, setTimelineScope } = context;
const auraCenterForPick = (pick: Pick3D): string[] => {
    if (pick.kind === "center") return [pick.id];
    if (pick.kind === "gate") {
      const cid = gateCenterMap()[Number(pick.id)];
      return cid ? [cid] : [];
    }
    const ch = CHANNELS.find((c) => c.id === pick.id);
    return ch ? [ch.c1, ch.c2] : [];
  };

const startAura = (now: AuraNow, binaural = auraBinaural) => {
    const ok = auraPlay(now.tones, auraVol, binaural);
    if (!ok) return;
    setAuraNow(now);
    setAuraState("playing");
  };

const stopAuraAll = () => {
    auraStop();
    if (auraEngine.ctx && auraEngine.ctx.state === "suspended") auraEngine.ctx.resume().catch(() => {});
    setAuraState("stopped");
  };

const toggleAuraPause = () => {
    const ctx = auraEngine.ctx;
    if (!ctx || !auraNow) return;
    if (auraState === "playing") {
      ctx.suspend().catch(() => {});
      setAuraState("paused");
    } else if (auraState === "paused") {
      ctx.resume().catch(() => {});
      setAuraState("playing");
    } else {
      startAura(auraNow);
    }
  };

const toggleBinaural = () => {
    const next = !auraBinaural;
    setAuraBinaural(next);
    if (auraNow && auraState === "playing") auraPlay(auraNow.tones, auraVol, next);
  };

const changeAuraVol = (v: number) => {
    setAuraVol(v);
    auraSetVolume(v);
  };

const renderAuraCard = (pick: Pick3D) => {
    const centers = auraCenterForPick(pick);
    if (!centers.length) return null;
    return (
      <div data-testid="aura-frequency-card" style={{ marginTop: 10, padding: "10px 12px", borderRadius: 10, backgroundColor: "rgba(167, 139, 250, 0.10)", border: "1px solid rgba(167, 139, 250, 0.45)" }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, color: "#c4b5fd", marginBottom: 6 }}>AURAMIX RESONANT FREQUENCY</div>
        {centers.map((cid) => {
          const cf = CENTER_FREQ[cid];
          const ctr = CENTERS.find((c) => c.id === cid);
          if (!cf || !ctr) return null;
          const info = auraFreqInfo(cf.hz);
          const def = (activePerson.definedCenters || []).includes(cid);
          const playingThis = auraState === "playing" && !!auraNow && !auraNow.mix && auraNow.centers.length === 1 && auraNow.centers[0] === cid && auraNow.tones[0]?.hz === cf.hz;
          const label = pick.kind === "gate" ? "Gate " + pick.id : pick.kind === "channel" ? "Channel " + pick.id : (plain ? (PLAIN_CENTER_SHORT[cid] || ctr.name64) : ctr.name64);
          return (
            <div key={cid} style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{info.name} <span style={{ fontWeight: 500, color: C.textMuted, fontSize: 13 }}>· AuraMix “{info.desc}”</span></div>
              <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 2 }}>
                {plain ? "For " : "Center: "}{plain ? (PLAIN_CENTER_SHORT[cid] || ctr.name64) : ctr.name64 + " / " + ctr.nameHD}{pick.kind === "channel" ? <> · {plain ? "Body: " : "Organs: "}{plain ? (CENTER_BODY[cid]?.plainOrgan || ctr.organ) : (CENTER_BODY[cid]?.organ || ctr.organ)}</> : null}
                {plain ? "" : " · Theme: " + cf.theme}
              </div>
              <p style={{ margin: "6px 0", fontSize: 13, lineHeight: 1.5 }}>{plain ? cf.plainWhy : cf.proWhy}</p>
              <p style={{ margin: "0 0 6px", fontSize: 13, lineHeight: 1.5, color: C.textMuted }}>{def ? cf.definedUse : cf.openUse} ({activePerson.name}: {def ? (plain ? "steady" : "defined") : "open"})</p>
              <p style={{ margin: "0 0 6px", fontSize: 12, color: C.textDim }}>Optional gentle binaural layer: {cf.beat} Hz beat ({cf.wave}), turned on from the Now Playing bar.</p>
              <button
                type="button"
                data-testid={"aura-play-" + cid}
                onClick={() => {
                  if (playingThis) stopAuraAll();
                  else startAura({ label: label + " · " + info.name, tones: [{ hz: cf.hz, beat: cf.beat }], centers: [cid], mix: false, personId: activePerson.id });
                }}
                style={{ cursor: "pointer", padding: "7px 14px", borderRadius: 999, fontSize: 13, fontWeight: 700, border: "1px solid rgba(167, 139, 250, 0.6)", backgroundColor: playingThis ? "rgba(167, 139, 250, 0.35)" : "rgba(167, 139, 250, 0.18)", color: "#ede9fe" }}
              >
                {playingThis ? "■ Stop " + cf.hz + " Hz" : "▶ Play " + cf.hz + " Hz"}
              </button>
            </div>
          );
        })}
        <p style={{ margin: "4px 0 0", fontSize: 11.5, color: C.textDim }}>Sound frequencies are for relaxation and personal wellness exploration, not medical treatment.</p>
      </div>
    );
  };

const renderAuraDock = () => {
    if (!auraNow) return null;
    const hzText = auraNow.tones.map((t) => t.hz + " Hz").join(" + ");
    return (
      <div data-testid="aura-now-playing" data-state={auraState} data-person={auraNow.personId} data-hz={auraNow.tones.map((t) => t.hz).join(",")} style={{ marginTop: 10, padding: "10px 12px", borderRadius: 12, backgroundColor: C.bgDeep, border: "1px solid rgba(167, 139, 250, 0.45)", display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <div style={{ flex: "1 1 180px", minWidth: 0 }}>
          <div style={{ fontSize: 11, letterSpacing: 1, fontWeight: 700, color: "#c4b5fd" }}>{auraState === "playing" ? "NOW PLAYING" : auraState === "paused" ? "PAUSED" : "STOPPED"}</div>
          <div style={{ fontSize: 13.5, color: C.text, fontWeight: 600 }}>{auraNow.label}</div>
          <div style={{ fontSize: 12, color: C.textMuted }}>{hzText}{auraBinaural ? " · binaural on" : ""}</div>
        </div>
        <button type="button" data-testid="aura-dock-toggle" onClick={toggleAuraPause} style={{ cursor: "pointer", padding: "6px 12px", borderRadius: 999, border: "1px solid rgba(167, 139, 250, 0.6)", backgroundColor: "rgba(167, 139, 250, 0.18)", color: "#ede9fe", fontWeight: 700, fontSize: 12 }}>
          {auraState === "playing" ? "❚❚ Pause" : "▶ Play"}
        </button>
        <button type="button" data-testid="aura-dock-stop" onClick={stopAuraAll} style={{ cursor: "pointer", padding: "6px 12px", borderRadius: 999, border: "1px solid " + C.borderStrong, backgroundColor: C.bgCard, color: C.text, fontWeight: 700, fontSize: 12 }}>■ Stop</button>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: C.textMuted }}>
          Volume
          <input data-testid="aura-volume" type="range" min={0} max={1} step={0.01} value={auraVol} onChange={(e) => changeAuraVol(Number(e.target.value))} style={{ width: 90 }} />
        </label>
        <button type="button" data-testid="aura-binaural" onClick={toggleBinaural} style={{ cursor: "pointer", padding: "6px 12px", borderRadius: 999, border: "1px solid " + (auraBinaural ? "rgba(167, 139, 250, 0.8)" : C.borderStrong), backgroundColor: auraBinaural ? "rgba(167, 139, 250, 0.25)" : C.bgCard, color: auraBinaural ? "#ede9fe" : C.textMuted, fontWeight: 700, fontSize: 12 }}>
          {auraBinaural ? "Binaural ON" : "Binaural OFF"}
        </button>
        <a href={AURAMIX_URL} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: C.gold, fontWeight: 700, textDecoration: "none" }}>Open AuraMix ↗</a>
      </div>
    );
  };

const render3DInspector = () => {
    const pick: Pick3D = inspect3d || { kind: "center", id: "identity" };
    const owned = new Set(activePerson.allGates || []);
    const liveNow = liveTransitGatesNow(Date.now());
    const sideOf = (g: number): string => {
      let d = false, pp = false;
      for (const [, dGL, pGL] of activePerson.planets || []) {
        if (Number(String(dGL).split(".")[0]) === g) d = true;
        if (Number(String(pGL).split(".")[0]) === g) pp = true;
      }
      if (d && pp) return plain ? "Both — who you know yourself to be, and what runs underneath" : "Both (Conscious + Unconscious)";
      if (d) return plain ? "What runs underneath (Unconscious)" : "Unconscious (Design)";
      if (pp) return plain ? "Who you know yourself to be (Conscious)" : "Conscious (Personality)";
      return "Not activated in this chart";
    };
    const chip = (label: string, onClick: () => void, key: string) => (
      <button key={key} type="button" onClick={onClick} style={{ cursor: "pointer", padding: "5px 10px", borderRadius: 8, fontSize: 12, backgroundColor: C.bgDeep, border: "1px solid " + C.borderStrong, color: C.text }}>
        {label}
      </button>
    );
    const head = (kicker: string, title: string) => (
      <div style={{ marginBottom: 8 }}>
        <div style={{ fontSize: 11, letterSpacing: 1, color: C.cyan, fontWeight: 700 }}>{kicker} · {activePerson.name}</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: C.text, marginTop: 2 }}>{title}</div>
      </div>
    );
    let body: any = null;
    if (pick.kind === "center") {
      const ctr = CENTERS.find((c) => c.id === pick.id) || CENTERS[0];
      const def = (activePerson.definedCenters || []).includes(ctr.id);
      const gatesHere = Object.entries(gateCenterMap()).filter(([, cid]) => cid === ctr.id).map(([g]) => Number(g)).sort((a, b) => a - b);
      const activeHere = gatesHere.filter((g) => owned.has(g));
      const chans = CHANNELS.filter((ch) => ch.c1 === ctr.id || ch.c2 === ctr.id);
      body = (
        <div>
          {head(def ? (plain ? "STEADY CENTER" : "DEFINED CENTER") : (plain ? "OPEN CENTER" : "OPEN / UNDEFINED CENTER"), (plain ? (PLAIN_CENTER_SHORT[ctr.id] || ctr.name64) : ctr.name64 + " · " + ctr.nameHD))}
          {plain && <div style={{ marginBottom: 8 }}>{meansBox(def ? "This is a steady, built-in part of you. Its energy is consistent, and other people tend to feel it." : "This area is open in you. It picks up and amplifies this energy from other people, and over time that can become real wisdom.")}</div>}
          <p style={{ margin: "0 0 8px", fontSize: 13.5, lineHeight: 1.55, color: C.text }}>
            {def
              ? (plain ? "This center is steady for " + activePerson.name + ". Its energy is consistent and reliable, and other people tend to feel it." : "Defined: " + ctr.definedGift)
              : (plain ? "This center is open for " + activePerson.name + ". It takes in and amplifies this energy from other people and the environment, which can become wisdom over time." : "Open: " + ctr.openWisdom)}
          </p>
          {!plain && <p style={{ margin: "0 0 8px", fontSize: 13, color: C.textMuted }}>{def ? ctr.definedGift : ctr.openWisdom} · Not-self question: {ctr.notSelfQuestion}</p>}
          {plain && <p style={{ margin: "0 0 8px", fontSize: 13, color: C.textMuted }}>{def ? ctr.definedGift : ctr.openWisdom}</p>}
          <div data-testid="body-organ-connection" style={{ margin: "4px 0 10px", padding: "10px 12px", borderRadius: 10, backgroundColor: C.cyanSoft, border: "1px solid " + C.cyanBorder }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, color: C.cyan, marginBottom: 4 }}>BODY & ORGAN CONNECTION</div>
            <p style={{ margin: "0 0 6px", fontSize: 13.5, lineHeight: 1.5 }}><strong>{plain ? "In the body: " : "Primary organ / gland: "}</strong>{plain ? (CENTER_BODY[ctr.id]?.plainOrgan || ctr.organ) : (CENTER_BODY[ctr.id]?.organ || ctr.organ)}</p>
            <p style={{ margin: "0 0 6px", fontSize: 13, lineHeight: 1.5, color: C.textMuted }}>{def ? CENTER_BODY[ctr.id]?.definedFeel : CENTER_BODY[ctr.id]?.openFeel}</p>
            {activeHere.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
                {activeHere.map((g) => chip("Gate " + g + " · " + gateBodyLabel(g), () => navigateInspect3d({ kind: "gate", id: String(g) }), "bg" + g))}
              </div>
            )}
            <p style={{ margin: "6px 0 0", fontSize: 11.5, color: C.textDim }}>Traditional Human Design / Rave Anatomy correspondence, not medical advice.</p>
          </div>
          {renderAuraCard({ kind: "center", id: ctr.id })}
          {activeHere.length === 0 && <div style={{ fontSize: 12.5, color: C.textDim, marginBottom: 8 }}>No gates in this center are activated in this chart.</div>}
          <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 6 }}>Connected channels</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {chans.map((ch) => chip(ch.id + " " + (plain ? ch.name64 : ch.nameHD) + ((activePerson.definedChannels || []).includes(ch.id) ? " · defined" : ""), () => navigateInspect3d({ kind: "channel", id: ch.id }), ch.id))}
          </div>
        </div>
      );
    } else if (pick.kind === "channel") {
      const ch = CHANNELS.find((c) => c.id === pick.id) || CHANNELS[0];
      const def = (activePerson.definedChannels || []).includes(ch.id);
      const cA = CENTERS.find((c) => c.id === ch.c1);
      const cB = CENTERS.find((c) => c.id === ch.c2);
      const s1 = sideOf(ch.g1), s2 = sideOf(ch.g2);
      const both = s1 !== s2 && owned.has(ch.g1) && owned.has(ch.g2);
      body = (
        <div>
          {head(def ? "DEFINED CHANNEL" : "NOT FULLY DEFINED", ch.id + " · " + (plain ? ch.name64 : ch.nameHD))}
          {plain && <div style={{ marginBottom: 8 }}>{meansBox(def ? "This talent is fully wired in you, so it is a steady, reliable part of how you work." : "This talent is not fully wired in you. You may feel it strongly around people who carry the other half.")}</div>}
          <p style={{ margin: "0 0 8px", fontSize: 13.5, lineHeight: 1.55 }}>{ch.keynote}</p>
          {!plain && <p style={{ margin: "0 0 8px", fontSize: 13, color: C.textMuted }}>64 Gates name: {ch.name64} · Circuit: {ch.circuit} · Human Design name: {ch.nameHD}</p>}
          <p style={{ margin: "0 0 8px", fontSize: 13, color: C.textMuted }}>
            Connects {(plain ? PLAIN_CENTER_SHORT[ch.c1] : cA?.name64) || ch.c1} and {(plain ? PLAIN_CENTER_SHORT[ch.c2] : cB?.name64) || ch.c2} through Gate {ch.g1} and Gate {ch.g2}.
          </p>
          <p style={{ margin: "0 0 8px", fontSize: 13, color: C.textMuted }}>
            Gate {ch.g1}: {s1}. Gate {ch.g2}: {s2}.{both ? " Together this channel is dual-toned." : ""}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {chip("Inspect Gate " + ch.g1, () => navigateInspect3d({ kind: "gate", id: String(ch.g1) }), "a")}
            {chip("Inspect Gate " + ch.g2, () => navigateInspect3d({ kind: "gate", id: String(ch.g2) }), "b")}
            {chip("Inspect " + ((plain ? PLAIN_CENTER_SHORT[ch.c1] : cA?.name64) || ch.c1), () => navigateInspect3d({ kind: "center", id: ch.c1 }), "c")}
            {chip("Inspect " + ((plain ? PLAIN_CENTER_SHORT[ch.c2] : cB?.name64) || ch.c2), () => navigateInspect3d({ kind: "center", id: ch.c2 }), "d")}
          </div>
          {renderAuraCard({ kind: "channel", id: ch.id })}
        </div>
      );
    } else {
      const g = Number(pick.id);
      const gd = GATE_DICT[g];
      const acts: string[] = [];
      for (const [planet, dGL, pGL] of activePerson.planets || []) {
        if (Number(String(dGL).split(".")[0]) === g) acts.push(planet + " " + dGL + (plain ? " (underneath)" : " Design"));
        if (Number(String(pGL).split(".")[0]) === g) acts.push(planet + " " + pGL + (plain ? " (conscious)" : " Personality"));
      }
      const liveG = liveNow[g];
      body = (
        <div>
          {head(owned.has(g) ? "GATE IN THIS CHART" : "GATE NOT IN THIS CHART", "Gate " + g + (gd ? " · " + (plain ? gd[1] : gd[0]) : ""))}
          {plain && GATE_SPECTRUM_SPECTRUM[g] && <div style={{ marginBottom: 4 }}>{meansBox((owned.has(g) ? "This trait is part of your chart. " : "This trait is not built into your chart, so you may notice it most around other people. ") + "In your flow it shows up as " + GATE_SPECTRUM_SPECTRUM[g].gift.toLowerCase() + "; when it feels off, it can turn into " + GATE_SPECTRUM_SPECTRUM[g].shadow.toLowerCase() + ".")}</div>}
          <p style={{ margin: "0 0 8px", fontSize: 13, color: C.textMuted }}>
            {acts.length ? "Activated by: " + acts.join(", ") : "No natal planet activates this gate for " + activePerson.name + "."}
          </p>
          <p style={{ margin: "0 0 8px", fontSize: 13, color: liveG ? C.green : C.textMuted }}>
            {liveG ? "Live today: transiting " + liveG.join(", ") + " is activating Gate " + g + " right now." : "Not activated by a live transit right now."}
          </p>
          {renderGateSpectrumDetail(g, true)}
          {(() => {
            const info = GATE_SPECTRUM_SPECTRUM[g];
            const part = gateBodyLabel(g);
            const cid = gateCenterMap()[g];
            const cb = cid ? CENTER_BODY[cid] : undefined;
            return (
              <div data-testid="body-organ-connection" style={{ marginTop: 10, padding: "10px 12px", borderRadius: 10, backgroundColor: C.cyanSoft, border: "1px solid " + C.cyanBorder }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, color: C.cyan, marginBottom: 4 }}>BODY & ORGAN CONNECTION</div>
                <p style={{ margin: "0 0 6px", fontSize: 13.5, lineHeight: 1.5 }}><strong>{plain ? "In the body: " : "Organ / gland / body system: "}</strong>{part}</p>
                {cb && <p style={{ margin: "0 0 6px", fontSize: 13, color: C.textMuted }}>{plain ? "Center organs: " : "Center anatomy: "}{plain ? cb.plainOrgan : cb.organ}</p>}
                {info && <p style={{ margin: "0 0 6px", fontSize: 13, lineHeight: 1.5, color: C.textMuted }}>In the shadow ({info.shadow}), this can feel like tightness, restlessness, or strain around {part.split(" — ")[0].toLowerCase()}.</p>}
                {info && <p style={{ margin: "0 0 6px", fontSize: 13, lineHeight: 1.5, color: C.textMuted }}>In the gift ({info.gift}), this can feel like ease, steadiness, or warmth around {part.split(" — ")[0].toLowerCase()}.</p>}
                <p style={{ margin: "6px 0 0", fontSize: 11.5, color: C.textDim }}>Traditional Human Design / Rave Anatomy correspondence, not medical advice.</p>
              </div>
            );
          })()}
          {renderAuraCard({ kind: "gate", id: String(g) })}
        </div>
      );
    }
    return (
      <div data-testid="inspector-3d" style={{ ...cardStyle, marginTop: 12 }}>
        <div style={{ display: "flex", marginBottom: 10 }}>{renderBackButton(inspect3dHistory, backInspect3d, "back-3d-top")}</div>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, color: C.gold, marginBottom: 6 }}>LIVE 3D INSPECTOR</div>
        {body}
        {displayedInspect3d().kind === "gate" && (
          <div style={{ display: "flex", marginTop: 12 }}>{renderBackButton(inspect3dHistory, backInspect3d, "back-3d-bottom")}</div>
        )}
      </div>
    );
  };

const renderReadingPanel = () => {
    if (selection.kind === "center") {
      const c = CENTERS.find((x) => x.id === selection.id) || CENTERS[1];
      const isDef = activePerson.definedCenters.includes(c.id);
      const activeGatesInCenter = activePerson.allGates.filter((g) => GATE_DICT[g]?.[2] === c.id);
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: isDef ? C.gold : C.textMuted }}>
              {plain
                ? `${isDef ? "Consistent Built-In Trait" : "Picks Up & Amplifies Others' Energy"} · ${PLAIN_CENTER[c.id] || c.name64}`
                : `${isDef ? "Defined Center" : "Open Center"} · ${c.nameHD} · Organ: ${c.organ}`}
            </div>
            <h3 style={{ margin: "4px 0 0", fontSize: 19, fontWeight: 600 }}>
              {plain ? (PLAIN_CENTER[c.id] || c.name64) : c.name64}{" "}
              <span style={{ color: C.textMuted, fontWeight: 400, fontSize: 14 }}>
                ({plain ? c.name64 : c.nameHD})
              </span>
            </h3>
          </div>

          {plain && meansBox(isDef ? "This is a steady, built-in part of you. Its energy is consistent, and other people tend to feel it." : "This area is open in you. It picks up and amplifies this energy from other people, and over time that can become real wisdom.")}
          <div style={{ backgroundColor: isDef ? C.goldSoft : "rgba(148,163,184,0.08)", border: `1px solid ${isDef ? C.goldBorder : C.border}`, borderRadius: 10, padding: 12, fontSize: 13.5, lineHeight: 1.55 }}>
            <div style={{ fontSize: 10.5, textTransform: "uppercase", color: isDef ? C.gold : C.cyan, fontWeight: 600, marginBottom: 4 }}>
              {plain ? (isDef ? "Built-In Strength" : "What This Open Area Can Teach") : isDef ? "Defined Gift" : "Open Center Wisdom"}
            </div>
            {isDef ? c.definedGift : c.openWisdom}
          </div>

          <div style={{ backgroundColor: C.roseSoft, border: `1px solid ${C.roseBorder}`, borderRadius: 10, padding: 11, fontSize: 13, lineHeight: 1.5 }}>
            <div style={{ fontSize: 10.5, textTransform: "uppercase", color: "#fda4af", fontWeight: 600, marginBottom: 3 }}>
              {plain ? "Question to Ask When It Feels Off" : "Not-Self Conditioning Question"}
            </div>
            {c.notSelfQuestion}
          </div>

          {activePerson.isMe && (
            <div style={{ fontSize: 12.5, color: C.textMuted, lineHeight: 1.5 }}>
              <strong style={{ color: C.text }}>64 Gates Summary:</strong> {c.centerSummary}
            </div>
          )}

          <div>
            <div style={{ fontSize: 12, color: C.textMuted, fontWeight: 600, marginBottom: 6 }}>
              Activated Gates for {activePerson.name} ({activeGatesInCenter.length})
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
              {activeGatesInCenter.length === 0 ? (
                <span style={{ fontSize: 12.5, color: C.textDim }}>No natal gates activated in this center.</span>
              ) : (
                activeGatesInCenter.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => selectItem("gate", String(g), true)}
                    style={{
                      cursor: "pointer",
                      padding: "5px 9px",
                      borderRadius: 7,
                      backgroundColor: C.bgDeep,
                      border: `1px solid ${C.borderStrong}`,
                      color: C.text,
                      fontFamily: monoStack,
                      fontSize: 12,
                    }}
                  >
                    Gate {g} · {GATE_DICT[g]?.[1]}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      );
    }

    if (selection.kind === "channel") {
      const ch = CHANNELS.find((x) => x.id === selection.id) || CHANNELS[4];
      const isDef = activePerson.definedChannels.includes(ch.id);
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: isDef ? C.gold : C.textMuted }}>
              {plain ? (isDef ? "Full Wiring — a steady talent" : "Possible Wiring") : `${isDef ? "Defined Channel" : "Channel Reference"} · ${ch.circuit}`}
            </div>
            <h3 style={{ margin: "4px 0 0", fontSize: 19, fontWeight: 600 }}>
              {ch.id} · {ch.nameHD}
            </h3>
            <div style={{ fontSize: 13, color: C.textMuted, marginTop: 2 }}>
              64 Gates: {ch.name64}
            </div>
          </div>

          {plain && meansBox(isDef ? "This talent is fully wired in you, so it is a steady, reliable part of how you work." : "This talent is not fully wired in you. You may feel it strongly around people who carry the other half.")}
          <div style={{ backgroundColor: C.goldSoft, border: `1px solid ${C.goldBorder}`, borderRadius: 10, padding: 12, fontSize: 13.5, lineHeight: 1.55, color: "#fef3c7" }}>
            {ch.keynote}
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[ch.g1, ch.g2].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => selectItem("gate", String(g), true)}
                style={{
                  cursor: "pointer",
                  padding: "6px 11px",
                  borderRadius: 8,
                  backgroundColor: C.bgDeep,
                  border: `1px solid ${C.goldBorder}`,
                  color: C.text,
                  fontFamily: monoStack,
                  fontSize: 12.5,
                }}
              >
                Gate {g} ({GATE_DICT[g]?.[0]}) →
              </button>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {renderGateSpectrumDetail(ch.g1)}
            {renderGateSpectrumDetail(ch.g2)}
          </div>
        </div>
      );
    }

    // Gate Inspector
    const gNum = Number(selection.id) || 4;
    const dict = GATE_DICT[gNum] || ["Gate", "Gate", "mind"];
    const center = CENTERS.find((c) => c.id === dict[2]);
    const acts = activeGateMap[gNum] || [];
    const enriched = GATES_ENRICHED[gNum];

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
          <div>
            <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: C.gold }}>
              Gate {gNum} · {center?.name64} ({center?.nameHD})
            </div>
            <h3 style={{ margin: "4px 0 0", fontSize: 19, fontWeight: 600 }}>
              {enriched ? `${enriched.n64} / ${enriched.nhd}` : `${dict[1]} / ${dict[0]}`}
            </h3>
            {enriched && !plain && (
              <div style={{ fontSize: 12, color: C.textMuted, marginTop: 2 }}>
                I Ching: {enriched.iching} · {enriched.circuit}
              </div>
            )}
          </div>
          {center && (
            <button
              type="button"
              onClick={() => selectItem("center", center.id, true)}
              style={{
                cursor: "pointer",
                padding: "4px 9px",
                borderRadius: 7,
                backgroundColor: C.bgDeep,
                border: `1px solid ${C.borderStrong}`,
                color: C.textMuted,
                fontSize: 11.5,
              }}
            >
              {center.name64}
            </button>
          )}
        </div>

        {/* Activations for current person */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
          {acts.length === 0 ? (
            <span style={{ fontSize: 12.5, color: C.textDim }}>Not natally activated in {activePerson.name}'s chart.</span>
          ) : (
            acts.map((a, i) => (
              <div
                key={`${a.planet}-${a.side}-${i}`}
                style={{
                  padding: "5px 9px",
                  borderRadius: 7,
                  backgroundColor: a.side === "Design" ? C.roseSoft : C.goldSoft,
                  border: `1px solid ${a.side === "Design" ? C.roseBorder : C.goldBorder}`,
                  fontSize: 12,
                  fontFamily: monoStack,
                }}
              >
                <strong style={{ color: a.side === "Design" ? C.rose : C.gold }}>{a.side === "Design" ? "D" : "P"}</strong>{" "}
                {a.planet} <strong>{a.gl}</strong>
              </div>
            ))
          )}
        </div>

        {plain && GATE_SPECTRUM_SPECTRUM[gNum] && meansBox((acts.length ? "This trait is part of your chart. " : "This trait is not built into your chart, so you may notice it most around other people. ") + "In your flow it shows up as " + GATE_SPECTRUM_SPECTRUM[gNum].gift.toLowerCase() + "; when it feels off, it can turn into " + GATE_SPECTRUM_SPECTRUM[gNum].shadow.toLowerCase() + ".")}
        {enriched && plain && moreDetails("gate2d-" + gNum, (
          <div style={{ fontSize: 12, color: C.textMuted }}>
            I Ching: {enriched.iching} · {enriched.circuit}
          </div>
        ))}

        {renderGateSpectrumDetail(gNum, true)}

        {/* Gate Spectrum: Shadow / Gift / Peak */}
        {false && enriched?.gk && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 7 }}>
            <div style={{ backgroundColor: C.roseSoft, border: `1px solid ${C.roseBorder}`, borderRadius: 8, padding: 8, fontSize: 12 }}>
              <div style={{ fontSize: 10, textTransform: "uppercase", color: "#fda4af" }}>Shadow</div>
              <div style={{ fontWeight: 600, marginTop: 2 }}>{enriched.gk[0]}</div>
            </div>
            <div style={{ backgroundColor: C.goldSoft, border: `1px solid ${C.goldBorder}`, borderRadius: 8, padding: 8, fontSize: 12 }}>
              <div style={{ fontSize: 10, textTransform: "uppercase", color: "#fde68a" }}>Gift</div>
              <div style={{ fontWeight: 600, marginTop: 2 }}>{enriched.gk[1]}</div>
            </div>
            <div style={{ backgroundColor: C.indigoSoft, border: "1px solid rgba(129,140,248,0.45)", borderRadius: 8, padding: 8, fontSize: 12 }}>
              <div style={{ fontSize: 10, textTransform: "uppercase", color: "#c7d2fe" }}>Siddhi</div>
              <div style={{ fontWeight: 600, marginTop: 2 }}>{enriched.gk[2]}</div>
            </div>
          </div>
        )}

        {/* Enriched Blue I Ching Lines & Amino Acid */}
        {enriched && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {!plain && (
              <div style={{ fontSize: 12.5, color: C.textMuted }}>
                <strong style={{ color: C.text }}>Theme:</strong> {enriched.theme} ·{" "}
                <strong style={{ color: C.cyan }}>{enriched.aa}</strong> ({enriched.ring})
              </div>
            )}
            {activePerson.isMe && enriched.lines?.map((ln: any) => (
              <div key={ln.l} style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 9, padding: 10, fontSize: 12.5, lineHeight: 1.5 }}>
                <div style={{ fontWeight: 600, color: C.gold }}>
                  Line {gNum}.{ln.l} — {ln.k64} {ln.khd && ln.khd !== ln.k64 ? `(HD: ${ln.khd})` : ""}
                </div>
                <div style={{ color: C.text, marginTop: 3 }}>{ln.d}</div>
              </div>
            ))}
          </div>
        )}

        {/* Generic Line Keynotes for any person's activated lines */}
        {(!activePerson.isMe || !enriched) && acts.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {Array.from(new Set(acts.map((a) => Number(a.gl.split(".")[1])))).map((ln) => (
              <div key={ln} style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 8, padding: 9, fontSize: 12.5, color: C.textMuted }}>
                {LINE_KEYNOTES[ln]}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

const renderBodygraphSVG = (
    definedCenters: string[],
    definedChannels: string[],
    gateColors: Record<number, string>,
    transitGates: number[],
    interactive: boolean
  ) => (
    <svg
      viewBox="0 0 480 676"
      style={{
        width: `${Math.round(zoom * 100)}%`,
        minWidth: isMobile ? 300 : 400,
        maxWidth: zoom === 1 ? 500 : "none",
        height: "auto",
        display: "block",
        margin: "0 auto",
      }}
    >
      <defs>
        <linearGradient id="dualGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={C.rose} />
          <stop offset="48%" stopColor={C.rose} />
          <stop offset="52%" stopColor={C.gold} />
          <stop offset="100%" stopColor={C.gold} />
        </linearGradient>
        <filter id="glowG" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* All 36 Channel Paths */}
      {CHANNELS.map((ch) => {
        const pt = channelLayout[ch.id];
        if (!pt) return null;
        const isFull = definedChannels.includes(ch.id);
        const c1 = gateColors[ch.g1];
        const c2 = gateColors[ch.g2];
        const isSel = interactive && selection.kind === "channel" && selection.id === ch.id;
        return (
          <g key={ch.id}>
            {/* Base track */}
            <line
              x1={pt.x1}
              y1={pt.y1}
              x2={pt.x2}
              y2={pt.y2}
              stroke="rgba(148,163,184,0.12)"
              strokeWidth={3}
              strokeLinecap="round"
            />
            {/* Half 1 (g1) */}
            {c1 && (
              <line
                x1={pt.x1}
                y1={pt.y1}
                x2={pt.mx}
                y2={pt.my}
                stroke={c1}
                strokeWidth={isFull ? (isSel ? 8.5 : 6) : 3.5}
                strokeLinecap="round"
                filter={isFull ? "url(#glowG)" : undefined}
                style={{ cursor: interactive ? "pointer" : "default" }}
                onClick={interactive ? () => selectItem(isFull ? "channel" : "gate", isFull ? ch.id : String(ch.g1)) : undefined}
              />
            )}
            {/* Half 2 (g2) */}
            {c2 && (
              <line
                x1={pt.mx}
                y1={pt.my}
                x2={pt.x2}
                y2={pt.y2}
                stroke={c2}
                strokeWidth={isFull ? (isSel ? 8.5 : 6) : 3.5}
                strokeLinecap="round"
                filter={isFull ? "url(#glowG)" : undefined}
                style={{ cursor: interactive ? "pointer" : "default" }}
                onClick={interactive ? () => selectItem(isFull ? "channel" : "gate", isFull ? ch.id : String(ch.g2)) : undefined}
              />
            )}
            {/* Transit highlight on half if active */}
            {transitGates.includes(ch.g1) && (
              <circle cx={(pt.x1 + pt.mx) / 2} cy={(pt.y1 + pt.my) / 2} r={5} fill="none" stroke={C.cyan} strokeWidth={2} />
            )}
            {transitGates.includes(ch.g2) && (
              <circle cx={(pt.x2 + pt.mx) / 2} cy={(pt.y2 + pt.my) / 2} r={5} fill="none" stroke={C.cyan} strokeWidth={2} />
            )}
          </g>
        );
      })}

      {/* 9 Centers */}
      {CENTERS.map((c) => {
        const isDef = definedCenters.includes(c.id);
        const isSel = interactive && selection.kind === "center" && selection.id === c.id;
        return (
          <g key={c.id} style={{ cursor: interactive ? "pointer" : "default" }} onClick={interactive ? () => selectItem("center", c.id) : undefined}>
            <path
              d={getCenterPath(c)}
              fill={isDef ? C.definedFill : C.openFill}
              stroke={isSel ? C.cyan : isDef ? C.definedStroke : C.openStroke}
              strokeWidth={isSel ? 3 : isDef ? 2.2 : 1.4}
              filter={isDef ? "url(#glowG)" : undefined}
            />
            <text
              x={c.cx}
              y={c.cy + (c.shape === "tri-up" ? 10 : c.shape === "tri-down" ? -4 : 3)}
              textAnchor="middle"
              fill={isDef ? C.text : C.textMuted}
              fontSize={10}
              fontWeight={isDef ? 600 : 500}
            >
              {plain ? (PLAIN_CENTER_SHORT[c.id] || c.name64) : c.name64}
            </text>
          </g>
        );
      })}
    </svg>
  );

const toggleGk = (key: string, el?: HTMLElement | null) => {
    const opening = !gkInline[key];
    setGkInline((prev) => ({ ...prev, [key]: !prev[key] }));
    if (opening && el && typeof window !== "undefined") {
      const target = el;
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => scrollElToTop(target)));
    }
  };

const meansBox = (text: string) => (
    <div data-testid="what-this-means" style={{ backgroundColor: "rgba(74, 222, 128, 0.08)", border: "1px solid rgba(74, 222, 128, 0.35)", borderRadius: 10, padding: "10px 12px", fontSize: 13.5, lineHeight: 1.55 }}>
      <div style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: "0.06em", color: "#86efac", fontWeight: 700, marginBottom: 3 }}>What this means for you</div>
      {text}
    </div>
  );

const moreDetails = (key: string, children: ReactNode) => {
    if (!plain) return <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{children}</div>;
    const open = !!chartDetailsOpen[key];
    return (
      <div style={{ borderRadius: 9, border: "1px solid " + C.border, backgroundColor: C.bgDeep }}>
        <button
          type="button"
          data-testid="more-chart-details"
          aria-expanded={open}
          onClick={() => setChartDetailsOpen((v) => ({ ...v, [key]: !open }))}
          style={{ width: "100%", cursor: "pointer", textAlign: "left", background: "transparent", border: "none", color: C.textMuted, padding: "8px 11px", fontSize: 12, fontWeight: 600, display: "flex", justifyContent: "space-between" }}
        >
          <span>More chart details</span>
          <span style={{ color: C.gold }}>{open ? "Hide ▴" : "Show ▸"}</span>
        </button>
        {open && <div style={{ padding: "0 11px 10px", display: "flex", flexDirection: "column", gap: 8 }}>{children}</div>}
      </div>
    );
  };

const renderGateSpectrumDetail = (gate: number, hideTitle = false, leadPlain = false) => {
    const info = GATE_SPECTRUM_SPECTRUM[gate];
    if (!info) return null;
    const gd = GATE_DICT[gate] || ["Gate", "Gate", "mind"];
    const partner = GATE_DICT[info.partner];
    const shadowLabel = plain ? "Low state (Shadow)" : "Shadow";
    const giftLabel = plain ? "In your flow (Gift)" : "Gift";
    const siddhiLabel = plain ? "Peak state (Siddhi)" : "Siddhi";
    const meta = (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        <span style={{ fontSize: 11.5, padding: "3px 8px", borderRadius: 999, backgroundColor: C.bgDeep, border: "1px solid " + C.borderStrong, color: C.textMuted }}>
          Programming Partner: Gate {info.partner}{partner ? " · " + partner[1] : ""}
        </span>
        <span style={{ fontSize: 11.5, padding: "3px 8px", borderRadius: 999, backgroundColor: C.cyanSoft, border: "1px solid " + C.cyanBorder, color: C.cyan }}>
          {info.ring} · {info.aa}
        </span>
      </div>
    );
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 9, marginTop: 8 }}>
        {leadPlain && plain && meansBox("At your best, this trait shows up as " + info.gift.toLowerCase() + ". When it feels off, it can turn into " + info.shadow.toLowerCase() + ". The cards below show the low state, your natural flow, and the peak state.")}
        {(!hideTitle || !plain) && (
          <div style={{ fontSize: 15, fontWeight: 700 }}>
            Gate {gate} · {gd[1]} / {gd[0]}
          </div>
        )}
        {!plain && meta}
        <div style={{ backgroundColor: C.roseSoft, border: "1px solid " + C.roseBorder, borderRadius: 10, padding: 11 }}>
          <div style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: "0.06em", color: "#fda4af", fontWeight: 700 }}>{shadowLabel}</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginTop: 3 }}>{info.shadow}</div>
          <div style={{ fontSize: 13, lineHeight: 1.5, color: C.text, marginTop: 5 }}>{info.shadowText}</div>
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 7, marginTop: 8 }}>
            <div style={{ backgroundColor: C.bgDeep, borderRadius: 8, padding: 8, fontSize: 12.5, lineHeight: 1.45 }}>
              <strong style={{ color: "#fda4af" }}>Inward (Repressive): {info.repressive}</strong>
              <div style={{ color: C.textMuted, marginTop: 3 }}>{info.repText}</div>
            </div>
            <div style={{ backgroundColor: C.bgDeep, borderRadius: 8, padding: 8, fontSize: 12.5, lineHeight: 1.45 }}>
              <strong style={{ color: "#fda4af" }}>Outward (Reactive): {info.reactive}</strong>
              <div style={{ color: C.textMuted, marginTop: 3 }}>{info.reaText}</div>
            </div>
          </div>
        </div>
        <div style={{ backgroundColor: C.goldSoft, border: "1px solid " + C.goldBorder, borderRadius: 10, padding: 11 }}>
          <div style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: "0.06em", color: "#fde68a", fontWeight: 700 }}>{giftLabel}</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginTop: 3 }}>{info.gift}</div>
          <div style={{ fontSize: 13, lineHeight: 1.5, color: C.text, marginTop: 5 }}>{info.giftText}</div>
          <div style={{ marginTop: 8, backgroundColor: C.bgDeep, borderRadius: 8, padding: 8, fontSize: 12.5, lineHeight: 1.45 }}>
            <strong style={{ color: C.gold }}>How to Shift:</strong> <span style={{ color: C.textMuted }}>{info.shift}</span>
          </div>
        </div>
        <div style={{ backgroundColor: C.indigoSoft, border: "1px solid rgba(129,140,248,0.45)", borderRadius: 10, padding: 11 }}>
          <div style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: "0.06em", color: "#c7d2fe", fontWeight: 700 }}>{siddhiLabel}</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginTop: 3 }}>{info.siddhi}</div>
          <div style={{ fontSize: 13, lineHeight: 1.5, color: C.text, marginTop: 5 }}>{info.siddhiText}</div>
        </div>
        {plain && moreDetails("gk-" + gate + (hideTitle ? "-h" : ""), meta)}
      </div>
    );
  };

const profPair = PROFILE_NAMES[activePerson.profile] || [activePerson.profile, activePerson.profile];
  return (
        <div data-testid="humandesign-workspace">
        {/* 4-STEP GUIDED NAVIGATION */}


        {/* STEP 1A: 30-SECOND SNAPSHOT */}
        {activeTab === "bodygraph" && (
          <div style={{ ...cardStyle, marginBottom: 14, borderColor: C.goldBorder }}>
            <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: C.gold, fontWeight: 700 }}>
              30-Second Snapshot · Who You Are
            </div>
            <h2 style={{ margin: "6px 0 10px", fontSize: isMobile ? 18 : 22 }}>{activePerson.name}</h2>
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)", gap: 10 }}>
              <div style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 10, padding: 11 }}>
                <div style={{ fontSize: 11, textTransform: "uppercase", color: C.gold }}>{plain ? "Energy Style" : "Type"}</div>
                <div style={{ fontSize: 16, fontWeight: 600, marginTop: 4 }}>{plain ? (PLAIN_TYPE[activePerson.typeHD]?.[0] || activePerson.typeHD) : `${activePerson.typeHD} / ${activePerson.type64}`}</div>
                <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 4, lineHeight: 1.45 }}>{plain ? "How you move: " : "Strategy: "}{plain ? (PLAIN_STRATEGY[activePerson.strategy] || activePerson.strategy) : activePerson.strategy}</div>
              </div>
              <div style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 10, padding: 11 }}>
                <div style={{ fontSize: 11, textTransform: "uppercase", color: C.rose }}>{plain ? "Decision Style" : "Authority"}</div>
                <div style={{ fontSize: 16, fontWeight: 600, marginTop: 4 }}>{plain ? (PLAIN_AUTH[activePerson.authority] || activePerson.authority) : activePerson.authority}</div>
              </div>
              <div style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 10, padding: 11 }}>
                <div style={{ fontSize: 11, textTransform: "uppercase", color: C.cyan }}>{plain ? "Life Style" : "Profile"}</div>
                <div style={{ fontSize: 16, fontWeight: 600, marginTop: 4 }}>{plain ? `${activePerson.profile} · ${PLAIN_PROFILE[activePerson.profile] || profPair[0]}` : `${activePerson.profile} · ${profPair[0]}`}</div>
              </div>
              <div style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 10, padding: 11 }}>
                <div style={{ fontSize: 11, textTransform: "uppercase", color: C.indigo }}>{plain ? "Inner Wiring" : "Definition"}</div>
                <div style={{ fontSize: 16, fontWeight: 600, marginTop: 4 }}>{plain ? (PLAIN_DEF[activePerson.definition] || activePerson.definition) : activePerson.definition}</div>
              </div>
              <div style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 10, padding: 11 }}>
                <div style={{ fontSize: 11, textTransform: "uppercase", color: C.green }}>{plain ? "Feels Right When" : "Signature"}</div>
                <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4, lineHeight: 1.4 }}>{plainSignature(activePerson.typeHD)[0]}</div>
              </div>
              <div style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 10, padding: 11 }}>
                <div style={{ fontSize: 11, textTransform: "uppercase", color: "#fda4af" }}>{plain ? "Feels Off When" : "Not-Self"}</div>
                <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4, lineHeight: 1.4 }}>{plainSignature(activePerson.typeHD)[1]}</div>
              </div>
            </div>
            {plain && (
              <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 10, lineHeight: 1.5 }}>
                A <strong style={{ color: C.text }}>Gate</strong> is a single trait (the small number). A <strong style={{ color: C.text }}>Channel</strong> is full wiring — two matching traits joined into a steady talent. A colored center is a <strong style={{ color: C.text }}>consistent built-in trait</strong>. A faint center <strong style={{ color: C.text }}>picks up and amplifies other people's energy</strong>.
              </div>
            )}
          </div>
        )}

        {/* TAB 1: BODYGRAPH & READINGS */}
        {activeTab === "bodygraph" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {/* Toolbar */}
            <div style={{ ...cardStyle, padding: "10px 14px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, fontSize: 12 }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 99, backgroundColor: C.gold, display: "inline-block" }} />
                  {plain ? "Who you know yourself to be" : "Personality"}
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 99, backgroundColor: C.rose, display: "inline-block" }} />
                  {plain ? "What runs underneath" : "Design"}
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 99, background: `linear-gradient(135deg, ${C.rose} 50%, ${C.gold} 50%)`, display: "inline-block" }} />
                  Both
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => setShowTransit((v) => !v)}
                  style={{
                    cursor: "pointer",
                    padding: "5px 11px",
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 600,
                    backgroundColor: showTransit ? C.cyanSoft : C.bgDeep,
                    border: `1px solid ${showTransit ? C.cyanBorder : C.borderStrong}`,
                    color: showTransit ? C.cyan : C.textMuted,
                  }}
                >
                  {showTransit ? "● Dec 25 Transit ON" : "○ Dec 25 Transit"}
                </button>
                <div style={{ display: "inline-flex", gap: 4 }}>
                  <button type="button" onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))} style={{ cursor: "pointer", width: 26, height: 26, borderRadius: 6, backgroundColor: C.bgDeep, border: `1px solid ${C.borderStrong}`, color: C.text }}>−</button>
                  <button type="button" onClick={() => setZoom(1)} style={{ cursor: "pointer", height: 26, padding: "0 7px", borderRadius: 6, backgroundColor: C.bgDeep, border: `1px solid ${C.borderStrong}`, color: C.textMuted, fontSize: 11, fontFamily: monoStack }}>{Math.round(zoom * 100)}%</button>
                  <button type="button" onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))} style={{ cursor: "pointer", width: 26, height: 26, borderRadius: 6, backgroundColor: C.bgDeep, border: `1px solid ${C.borderStrong}`, color: C.text }}>+</button>
                </div>
              </div>
            </div>

            {showTransit && (
              <div style={{ backgroundColor: C.cyanSoft, border: `1px solid ${C.cyanBorder}`, borderRadius: 11, padding: "11px 14px", fontSize: 13, lineHeight: 1.5 }}>
                <strong style={{ color: C.cyan }}>Dec 25, 2026 Transit Snapshot ({CORE_DATA.dec25Transit.cross}):</strong>{" "}
                {activePerson.isMe ? CORE_DATA.dec25Transit.note : dec25NoteFor(activePerson)}
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "minmax(0, 1.1fr) minmax(340px, 0.9fr)", gap: 16, alignItems: "start" }}>
              {/* Bodygraph */}
              <div style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, fontSize: 12, color: C.textMuted }}>
                  <span data-testid="tap-cue" style={{ color: C.gold, fontWeight: 600 }}>{chartView === "3d" ? "Tap any glowing dot or center to read about it" : "Tap any center, channel, or gate to read about it"}{isMobile ? " — the reading opens below." : " — the reading opens beside the chart."}</span>
                  <span style={{ fontFamily: monoStack, color: C.indigo }}>
                    {activePerson.definedCenters.length} Defined · {9 - activePerson.definedCenters.length} Open
                  </span>
                </div>
                <div data-chart-anchor="1" style={{ display: "inline-flex", gap: 4, marginBottom: 10, padding: 3, borderRadius: 999, backgroundColor: C.bgDeep, border: `1px solid ${C.borderStrong}` }}>
                  <button type="button" onClick={() => setChartView("3d")} style={{ cursor: "pointer", padding: "6px 14px", borderRadius: 999, fontSize: 12, fontWeight: 700, border: "none", backgroundColor: chartView === "3d" ? C.gold : "transparent", color: chartView === "3d" ? "#1a1205" : C.textMuted }}>3D View</button>
                  <button type="button" onClick={() => setChartView("2d")} style={{ cursor: "pointer", padding: "6px 14px", borderRadius: 999, fontSize: 12, fontWeight: 700, border: "none", backgroundColor: chartView === "2d" ? C.gold : "transparent", color: chartView === "2d" ? "#1a1205" : C.textMuted }}>2D View</button>
                </div>
                {chartView === "3d" ? (
                  <>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                      <button
                        type="button"
                        data-testid="aura-mix-button"
                        onClick={() => {
                          if (auraNow && auraNow.mix && auraState === "playing" && auraNow.personId === activePerson.id) stopAuraAll();
                          else startAura(resonantMixFor(activePerson));
                        }}
                        style={{ cursor: "pointer", padding: "7px 14px", borderRadius: 999, fontSize: 12.5, fontWeight: 700, border: "1px solid rgba(167, 139, 250, 0.6)", backgroundColor: auraNow && auraNow.mix && auraState === "playing" ? "rgba(167, 139, 250, 0.35)" : "rgba(167, 139, 250, 0.16)", color: "#ede9fe" }}
                      >
                        {auraNow && auraNow.mix && auraState === "playing" && auraNow.personId === activePerson.id ? "■ Stop " + activePerson.name + "'s Resonant Mix" : "▶ Play " + activePerson.name + "'s Resonant Mix"}
                      </button>
                    </div>
                    <BodyGraph3D person={activePerson} plain={plain} isMobile={isMobile} selection={inspect3d} onSelect={selectInspect3dFromChart} resonate={auraState === "playing" && auraNow ? auraNow.centers : []} />
                    {renderAuraDock()}
                    {render3DInspector()}
                  </>
                ) : (
                <div style={{ width: "100%", overflow: "auto", borderRadius: 11, backgroundColor: "#080c1a", border: `1px solid ${C.border}`, padding: 6, boxSizing: "border-box" }}>
                  {renderBodygraphSVG(
                    activePerson.definedCenters,
                    activePerson.definedChannels,
                    activeGateColorMap,
                    showTransit ? CORE_DATA.dec25Transit.gates : [],
                    true
                  )}
                </div>
                )}

                {/* Defined Channel Chips */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginTop: 11 }}>
                  {activePerson.definedChannels.length === 0 ? (
                    <span style={{ fontSize: 12.5, color: C.textMuted }}>No defined channels (Reflector).</span>
                  ) : (
                    activePerson.definedChannels.map((chId) => {
                      const ch = CHANNELS.find((x) => x.id === chId);
                      return (
                        <button
                          key={chId}
                          type="button"
                          onClick={() => selectItem("channel", chId)}
                          style={{
                            cursor: "pointer",
                            padding: "5px 10px",
                            borderRadius: 8,
                            fontSize: 12,
                            backgroundColor: selection.kind === "channel" && selection.id === chId ? C.goldSoft : C.bgDeep,
                            border: `1px solid ${selection.kind === "channel" && selection.id === chId ? C.goldBorder : C.borderStrong}`,
                            color: C.text,
                          }}
                        >
                          {chId} {ch?.nameHD}
                        </button>
                      );
                    })
                  )}
                </div>

                {/* All Activated Gate Chips */}
                <div style={{ marginTop: 10 }}>
                  <div style={{ fontSize: 11.5, color: C.textDim, marginBottom: 6 }}>
                    All {activePerson.allGates.length} Activated Gates (tap to read):
                  </div>
                  <div style={{ fontSize: 11.5, color: C.gold, marginBottom: 6 }}>Tap for Shadow · Gift · Siddhi ▸</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                    {activePerson.allGates.map((g) => {
                      const side = getGateSide(g);
                      const isSel = selection.kind === "gate" && selection.id === String(g);
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => selectItem("gate", String(g))}
                          style={{
                            cursor: "pointer",
                            padding: "4px 8px",
                            borderRadius: 6,
                            fontFamily: monoStack,
                            fontSize: 11.5,
                            backgroundColor: isSel ? C.cyanSoft : side === "design" ? C.roseSoft : side === "personality" ? C.goldSoft : C.indigoSoft,
                            border: `1px solid ${isSel ? C.cyan : side === "design" ? C.roseBorder : side === "personality" ? C.goldBorder : "rgba(129,140,248,0.5)"}`,
                            color: C.text,
                          }}
                        >
                          {g}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Desktop Right Column */}
              {!isMobile && (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={cardStyle} data-testid="reading-2d"><div style={{ display: "flex", marginBottom: 10 }}>{renderBackButton(selectionHistory, backSelection, "back-2d-top")}</div>{renderReadingPanel()}{selection.kind === "gate" && <div style={{ display: "flex", marginTop: 12 }}>{renderBackButton(selectionHistory, backSelection, "back-2d-bottom")}</div>}</div>
                  <div style={cardStyle}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                      <h3 style={{ margin: 0, fontSize: 14.5 }}>Planetary Activations ({activePerson.planets.length} + {activePerson.planets.length})</h3>
                      <span style={{ fontSize: 11.5, color: C.textDim }}>Click gate.line</span>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr 1fr", gap: 5, fontSize: 11, textAlign: "center", paddingBottom: 5, borderBottom: `1px solid ${C.border}` }}>
                      <span style={{ color: C.rose, fontWeight: 600 }}>DESIGN</span>
                      <span style={{ color: C.textDim }}>PLANET</span>
                      <span style={{ color: C.gold, fontWeight: 600 }}>PERSONALITY</span>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 5 }}>
                      {activePerson.planets.map(([pl, dGL, pGL]) => (
                        <div key={pl} style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr 1fr", alignItems: "center", gap: 5 }}>
                          <button type="button" onClick={() => selectItem("gate", dGL.split(".")[0])} style={{ cursor: "pointer", padding: "3px 5px", borderRadius: 5, backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, color: "#fda4af", fontFamily: monoStack, fontSize: 12 }}>{dGL}</button>
                          <div style={{ textAlign: "center", fontSize: 12, color: C.textMuted }}>{pl}</div>
                          <button type="button" onClick={() => selectItem("gate", pGL.split(".")[0])} style={{ cursor: "pointer", padding: "3px 5px", borderRadius: 5, backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, color: "#fde68a", fontFamily: monoStack, fontSize: 12 }}>{pGL}</button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Collapsible Reading Sheet + Planetary Table */}
            {isMobile && (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={cardStyle}>
                  <button
                    type="button"
                    onClick={() => {
                      const opening = !mobileSheetOpen;
                      setMobileSheetOpen((v) => !v);
                      if (opening) scrollSelToTop('[data-testid="reading-2d-mobile"]');
                    }}
                    style={{ width: "100%", cursor: "pointer", display: "flex", justifyContent: "space-between", background: "transparent", border: "none", color: C.gold, padding: 0, fontSize: 13.5, fontWeight: 600 }}
                  >
                    <span>Selected Reading ({selection.kind.toUpperCase()} {selection.id})</span>
                    <span>{mobileSheetOpen ? "Hide ▲" : "Open ▼"}</span>
                  </button>
                  {mobileSheetOpen && <div style={{ marginTop: 12 }} data-testid="reading-2d-mobile"><div style={{ display: "flex", marginBottom: 10 }}>{renderBackButton(selectionHistory, backSelection, "back-2d-mobile-top")}</div>{renderReadingPanel()}{selection.kind === "gate" && <div style={{ display: "flex", marginTop: 12 }}>{renderBackButton(selectionHistory, backSelection, "back-2d-mobile-bottom")}</div>}</div>}
                </div>
                <div style={cardStyle}>
                  <h3 style={{ margin: "0 0 8px", fontSize: 14.5 }}>Planetary Activations</h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {activePerson.planets.map(([pl, dGL, pGL]) => (
                      <div key={pl} style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr 1fr", alignItems: "center", gap: 5 }}>
                        <button type="button" onClick={() => selectItem("gate", dGL.split(".")[0])} style={{ cursor: "pointer", padding: "5px", borderRadius: 5, backgroundColor: C.roseSoft, border: `1px solid ${C.roseBorder}`, color: "#fda4af", fontFamily: monoStack, fontSize: 12 }}>{dGL}</button>
                        <div style={{ textAlign: "center", fontSize: 12, color: C.textMuted }}>{pl}</div>
                        <button type="button" onClick={() => selectItem("gate", pGL.split(".")[0])} style={{ cursor: "pointer", padding: "5px", borderRadius: 5, backgroundColor: C.goldSoft, border: `1px solid ${C.goldBorder}`, color: "#fde68a", fontFamily: monoStack, fontSize: 12 }}>{pGL}</button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* GO DEEPER: CORE DESIGN & BG5 */}
        {activeTab === "bodygraph" && (
          <div style={{ ...cardStyle, marginTop: 14 }}>
            <button
              type="button"
              onClick={() => setDeepOpen((v) => ({ ...v, core: !v.core }))}
              style={{ width: "100%", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, background: "transparent", border: "none", padding: 0, color: C.text, textAlign: "left" }}
            >
              <span>
                <span style={{ display: "block", fontSize: 15, fontWeight: 700, color: C.gold }}>Core Design & BG5 Career</span>
                <span style={{ display: "block", fontSize: 12.5, color: C.textMuted, marginTop: 3 }}>Life mission, split bridges, and how this design works in business.</span>
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, flex: "0 0 auto" }}>
                <span style={{ fontSize: 11, fontFamily: monoStack, color: C.gold, border: `1px solid ${C.goldBorder}`, borderRadius: 999, padding: "2px 8px" }}>{"4"}</span>
                <span style={{ color: C.gold, fontSize: 12 }}>{deepOpen.core ? "Hide ▲" : "Open ▼"}</span>
              </span>
            </button>
            {deepOpen.core && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)", gap: 12 }}>
              <div style={cardStyle}>
                <div style={{ fontSize: 11, textTransform: "uppercase", color: C.gold }}>{plain ? "Your Energy Style" : "Type (HD / 64 Gates)"}</div>
                <div style={{ fontSize: 19, fontWeight: 600, marginTop: 5 }}>{plain ? (PLAIN_TYPE[activePerson.typeHD]?.[0] || activePerson.typeHD) : `${activePerson.typeHD} / ${activePerson.type64}`}</div>
                <div style={{ fontSize: 13, color: C.textMuted, marginTop: 5, lineHeight: 1.5 }}>{plain ? "How you move:" : "Strategy:"} <strong style={{ color: C.text }}>{plain ? (PLAIN_STRATEGY[activePerson.strategy] || activePerson.strategy) : activePerson.strategy}</strong></div>
                {plain && <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 6, lineHeight: 1.5 }}>{PLAIN_TYPE[activePerson.typeHD]?.[1]}</div>}
              </div>
              <div style={cardStyle}>
                <div style={{ fontSize: 11, textTransform: "uppercase", color: C.rose }}>{plain ? "Your Life Style" : "Profile (HD / 64 Gates)"}</div>
                <div style={{ fontSize: 19, fontWeight: 600, marginTop: 5 }}>{plain ? `${activePerson.profile} · ${PLAIN_PROFILE[activePerson.profile] || profPair[0]}` : `${activePerson.profile} · ${profPair[0]}`}</div>
                <div style={{ fontSize: 13, color: C.textMuted, marginTop: 5, lineHeight: 1.5 }}>{plain ? "How you learn and show up with other people." : `64 Gates: ${profPair[1]}`}</div>
              </div>
              <div style={cardStyle}>
                <div style={{ fontSize: 11, textTransform: "uppercase", color: C.cyan }}>{plain ? "How You Decide & How You're Wired" : "Authority & Definition"}</div>
                <div style={{ fontSize: 18, fontWeight: 600, marginTop: 5 }}>{plain ? (PLAIN_AUTH[activePerson.authority] || activePerson.authority) : activePerson.authority}</div>
                <div style={{ fontSize: 13, color: C.textMuted, marginTop: 5 }}>
                  {plain ? (PLAIN_DEF[activePerson.definition] || activePerson.definition) : activePerson.definition} · {plain ? "Life theme" : "Cross"}: <span style={{ fontFamily: monoStack, color: C.gold }}>{activePerson.cross}</span>
                </div>
                {plain && (
                  <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 8, lineHeight: 1.5 }}>
                    Feels right: {plainSignature(activePerson.typeHD)[0]}. Feels off: {plainSignature(activePerson.typeHD)[1]}.
                  </div>
                )}
              </div>
            </div>

            {activePerson.isMe && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1.2fr 1fr", gap: 12 }}>
                  <div style={cardStyle}>
                    <div style={{ fontSize: 11, textTransform: "uppercase", color: C.gold, marginBottom: 4 }}>{plain ? "Your Life Mission" : "Mission & Incarnation Cross"}</div>
                    <h3 style={{ margin: "0 0 6px", fontSize: 18 }}>{CORE_DATA.crossHD} · {CORE_DATA.cross64}</h3>
                    <div style={{ fontSize: 13.5, lineHeight: 1.6, color: C.text }}>{CORE_DATA.crossSummary}</div>
                    <div style={{ marginTop: 10, padding: 10, borderRadius: 9, backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, fontSize: 13 }}>
                      <strong style={{ color: C.cyan }}>BG5 Business Profile — {CORE_DATA.bg5Role}:</strong> {CORE_DATA.bg5Summary}
                    </div>
                  </div>
                  <div style={cardStyle}>
                    <div style={{ fontSize: 11, textTransform: "uppercase", color: C.indigo, marginBottom: 6 }}>{plain ? "Missing Puzzle Pieces That Connect Your Two Energy Islands" : "Split-Definition Single-Gate Bridges"}</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {CORE_DATA.splitBridges.map((b) => (
                        <div key={b.gate} style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 9, padding: 10, fontSize: 12.5, lineHeight: 1.45 }}>
                          <strong style={{ color: C.gold, fontFamily: monoStack }}>Gate {b.gate}</strong> → {b.completes}
                          <div style={{ color: C.textMuted, marginTop: 3 }}>{b.note}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}
            {!activePerson.isMe && (() => {
              const bg5 = BG5_BY_TYPE[activePerson.typeHD] || BG5_BY_TYPE.Generator;
              const bridges = splitBridgesFor(activePerson);
              const channelBridges = bridges.length ? [] : channelBridgesFor(activePerson);
              const split = /Split/.test(activePerson.definition);
              const crossParts = String(activePerson.cross).split("|");
              return (
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1.2fr 1fr", gap: 12 }}>
                  <div style={cardStyle}>
                    <div style={{ fontSize: 11, textTransform: "uppercase", color: C.gold, marginBottom: 4 }}>{plain ? "Your Life Mission" : "Mission & Incarnation Cross"}</div>
                    <h3 style={{ margin: "0 0 6px", fontSize: 18, fontFamily: monoStack }}>{activePerson.cross}</h3>
                    <div style={{ fontSize: 13.5, lineHeight: 1.6, color: C.text }}>
                      {activePerson.name}'s Incarnation Cross is {activePerson.cross}: Personality Sun/Earth {crossParts[0].trim()}, Design Sun/Earth {(crossParts[1] || "").trim()}. It is the life theme carried by a {activePerson.profile} {activePerson.typeHD}.
                    </div>
                    <div style={{ marginTop: 10, padding: 10, borderRadius: 9, backgroundColor: C.bgDeep, border: "1px solid " + C.border, fontSize: 13 }}>
                      <strong style={{ color: C.cyan }}>BG5 Business Profile — {bg5.role} (BG5 career type for {activePerson.typeHD}):</strong> {bg5.summary}
                    </div>
                  </div>
                  <div style={cardStyle}>
                    <div style={{ fontSize: 11, textTransform: "uppercase", color: C.indigo, marginBottom: 6 }}>{plain ? "Missing Puzzle Pieces That Connect Your Energy Islands" : "Split-Definition Bridges"}</div>
                    {!split && (
                      <div style={{ fontSize: 12.5, color: C.textMuted, lineHeight: 1.5 }}>{activePerson.name} has {activePerson.definition}: the defined centers form one connected circuit, so no bridging gate is needed.</div>
                    )}
                    {split && bridges.length > 0 && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {bridges.map((b) => (
                          <div key={b.gate} style={{ backgroundColor: C.bgDeep, border: "1px solid " + C.border, borderRadius: 9, padding: 10, fontSize: 12.5, lineHeight: 1.45 }}>
                            <strong style={{ color: C.gold, fontFamily: monoStack }}>Gate {b.gate}</strong> → {b.completes}
                            <div style={{ color: C.textMuted, marginTop: 3 }}>{b.note}</div>
                          </div>
                        ))}
                      </div>
                    )}
                    {split && bridges.length === 0 && (
                      <div style={{ fontSize: 12.5, color: C.textMuted, lineHeight: 1.5 }}>
                        {activePerson.name} has {activePerson.definition}. No single missing gate joins the islands.
                        {channelBridges.length > 0
                          ? " A whole missing channel can: " + channelBridges.join("; ") + "."
                          : " Joining them takes two channels working together, often supplied for a while by other people or by transits."}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
            )}
          </div>
        )}

        {/* GO DEEPER: 64 Gates & Gate Spectrum SPECTRUM */}
        {activeTab === "bodygraph" && (
          <div style={{ ...cardStyle, marginTop: 14 }}>
            <button
              type="button"
              onClick={() => setDeepOpen((v) => ({ ...v, gk: !v.gk }))}
              style={{ width: "100%", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, background: "transparent", border: "none", padding: 0, color: C.text, textAlign: "left" }}
            >
              <span>
                <span style={{ display: "block", fontSize: 15, fontWeight: 700, color: C.gold }}>64 Gates & Gate Spectrum Spectrum</span>
                <span style={{ display: "block", fontSize: 12.5, color: C.textMuted, marginTop: 3 }}>{plain ? "Each activated trait, from its stress pattern to its natural strength and peak state." : "Blue I Ching lines with Shadow, Gift, and Siddhi for each activated gate."}</span>
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, flex: "0 0 auto" }}>
                <span style={{ fontSize: 11, fontFamily: monoStack, color: C.gold, border: `1px solid ${C.goldBorder}`, borderRadius: 999, padding: "2px 8px" }}>{activePerson.allGates.length}</span>
                <span style={{ color: C.gold, fontSize: 12 }}>{deepOpen.gk ? "Hide ▲" : "Open ▼"}</span>
              </span>
            </button>
            {deepOpen.gk && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 14 }}>
                {activePerson.allGates.map((g) => {
                  const en = GATES_ENRICHED[g];
                  const gd = GATE_DICT[g] || ["Gate", "Gate", "mind"];
                  const specKey = "spectrum-" + g;
                  const specOpen = !!gkInline[specKey];
                  return (
                    <div key={g} style={{ backgroundColor: C.bgDeep, border: `1px solid ${specOpen ? C.goldBorder : C.border}`, borderRadius: 10, padding: 12 }}>
                      <button
                        type="button"
                        onClick={(e: MouseEvent<HTMLButtonElement>) => toggleGk(specKey, e.currentTarget)}
                        style={{ width: "100%", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, background: "transparent", border: "none", padding: 0, color: C.gold, textAlign: "left", fontSize: 12 }}
                      >
                        <span>Tap for Shadow · Gift · Siddhi ▸</span>
                        <span>{specOpen ? "Hide ▲" : "Open ▼"}</span>
                      </button>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
                        <strong style={{ fontSize: 14 }}>Gate {g} · {en ? `${en.n64} / ${en.nhd}` : `${gd[1]} / ${gd[0]}`}</strong>
                        {en?.iching && <span style={{ fontSize: 12, color: C.cyan }}>{en.iching}</span>}
                      </div>
                      {en?.theme && <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 4 }}>{en.theme}</div>}
                      {en?.gk && (
                        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)", gap: 7, marginTop: 8 }}>
                          <div style={{ backgroundColor: C.roseSoft, border: `1px solid ${C.roseBorder}`, borderRadius: 8, padding: 8, fontSize: 12 }}>
                            <div style={{ fontSize: 10, textTransform: "uppercase", color: "#fda4af" }}>{plain ? "Stress Pattern" : "Shadow"}</div>
                            <div style={{ fontWeight: 600, marginTop: 2 }}>{en.gk[0]}</div>
                          </div>
                          <div style={{ backgroundColor: C.goldSoft, border: `1px solid ${C.goldBorder}`, borderRadius: 8, padding: 8, fontSize: 12 }}>
                            <div style={{ fontSize: 10, textTransform: "uppercase", color: "#fde68a" }}>{plain ? "Natural Strength" : "Gift"}</div>
                            <div style={{ fontWeight: 600, marginTop: 2 }}>{en.gk[1]}</div>
                          </div>
                          <div style={{ backgroundColor: C.indigoSoft, border: "1px solid rgba(129,140,248,0.45)", borderRadius: 8, padding: 8, fontSize: 12 }}>
                            <div style={{ fontSize: 10, textTransform: "uppercase", color: "#c7d2fe" }}>{plain ? "Peak State" : "Siddhi"}</div>
                            <div style={{ fontWeight: 600, marginTop: 2 }}>{en.gk[2]}</div>
                          </div>
                        </div>
                      )}
                      {en?.aa && (
                        <div style={{ fontSize: 12, color: C.textMuted, marginTop: 6 }}>{en.aa} · {en.ring}</div>
                      )}
                      {activePerson.isMe && en?.lines?.map((ln: any) => (
                        <div key={ln.l} style={{ marginTop: 7, fontSize: 12.5, lineHeight: 1.45, color: C.textMuted }}>
                          <strong style={{ color: C.gold }}>Line {g}.{ln.l} — {ln.k64}</strong>{ln.khd && ln.khd !== ln.k64 ? ` (HD: ${ln.khd})` : ""}: {ln.d}
                        </div>
                      ))}
                      {specOpen && (<div><button type="button" data-testid="inline-back" onClick={(e: MouseEvent<HTMLButtonElement>) => toggleGk(specKey, e.currentTarget)} style={backBtnStyle}>← Back</button><div style={{ marginTop: 8 }}>{renderGateSpectrumDetail(g)}</div><button type="button" data-testid="inline-back-bottom" onClick={(e: MouseEvent<HTMLButtonElement>) => toggleGk(specKey, e.currentTarget)} style={{ ...backBtnStyle, marginTop: 8 }}>← Back</button></div>)}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* GO DEEPER: PHS */}
        {activeTab === "bodygraph" && (
          <div style={{ ...cardStyle, marginTop: 14 }}>
            <button
              type="button"
              onClick={() => setDeepOpen((v) => ({ ...v, phs: !v.phs }))}
              style={{ width: "100%", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, background: "transparent", border: "none", padding: 0, color: C.text, textAlign: "left" }}
            >
              <span>
                <span style={{ display: "block", fontSize: 15, fontWeight: 700, color: C.gold }}>PHS, Variables & Codon Rings</span>
                <span style={{ display: "block", fontSize: 12.5, color: C.textMuted, marginTop: 3 }}>{activePerson.isMe ? "Variable 1 LLLL, below-the-line color, tone and base, amino acids and codon rings." : PERSON_DEEP[activePerson.id] ? "Variable " + PERSON_DEEP[activePerson.id].arrows + " (\"" + PERSON_DEEP[activePerson.id].nickname + "\"), below-the-line color, tone and base, amino acids and codon rings." : activePerson.name + "'s variables need an exact birth time and place."}</span>
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, flex: "0 0 auto" }}>
                <span style={{ fontSize: 11, fontFamily: monoStack, color: C.gold, border: `1px solid ${C.goldBorder}`, borderRadius: 999, padding: "2px 8px" }}>{activePerson.isMe ? CODON_RINGS.length : PERSON_DEEP[activePerson.id] ? PERSON_DEEP[activePerson.id].codons.length : "—"}</span>
                <span style={{ color: C.gold, fontSize: 12 }}>{deepOpen.phs ? "Hide ▲" : "Open ▼"}</span>
              </span>
            </button>
            {deepOpen.phs && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 14 }}>
            <div style={cardStyle}>
              <div style={{ fontSize: 11, textTransform: "uppercase", color: C.gold }}>{activePerson.isMe ? "PHS Variables (\"Shark\")" : PERSON_DEEP[activePerson.id] ? activePerson.name + "'s PHS Variables · Variable " + PERSON_DEEP[activePerson.id].arrows + " (\"" + PERSON_DEEP[activePerson.id].nickname + "\")" : activePerson.name + "'s PHS Variables"}</div>
              <div style={{ fontSize: 13, color: C.textMuted, marginTop: 4 }}>
                {activePerson.isMe ? CORE_DATA.variable.summary + ". Note: All 4 PHS colors & tones match 64 Gates 100%; PHS bases are Swiss-Ephemeris calculated (flagged as calc)." : PERSON_DEEP[activePerson.id] ? "Computed with Swiss Ephemeris from this person's saved birth time and place. Arrows follow tone: tones 1–3 point Left, tones 4–6 point Right. Bases are calculated." : "Full PHS Variables for " + activePerson.name + " need the exact birth time and birth place run through the ephemeris. They are not filled in from anyone else's chart."}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(4, 1fr)", gap: 10, marginTop: 12 }}>
                {(activePerson.isMe ? CORE_DATA.phs : PERSON_DEEP[activePerson.id] ? PERSON_DEEP[activePerson.id].phs : []).map((v: any) => (
                  <div key={v.code} style={{ backgroundColor: C.bgDeep, border: `1px solid ${v.side === "Design" ? C.roseBorder : C.goldBorder}`, borderRadius: 10, padding: 11 }}>
                    <div style={{ fontSize: 11, color: v.side === "Design" ? C.rose : C.gold, fontWeight: 600 }}>{v.code} · {v.label}</div>
                    <div style={{ fontSize: 17, fontWeight: 600, marginTop: 3 }}>{v.color}</div>
                    <div style={{ fontSize: 12, color: C.textMuted, marginTop: 5 }}>Arrow: {v.arrow} · Tone: {v.tone} · Base: {v.base}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Activated Amino Acids & Codon Rings */}
            <div style={cardStyle}>
              <div style={{ fontSize: 11, textTransform: "uppercase", color: C.cyan }}>Activated Amino Acids & Codon Ring Clusters ({activePerson.name})</div>
              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)", gap: 10, marginTop: 10 }}>
                {(activePerson.isMe ? CODON_RINGS.slice(0, 9) : PERSON_DEEP[activePerson.id] ? PERSON_DEEP[activePerson.id].codons : []).map((r: any) => (
                  <div key={r.ring} style={{ backgroundColor: C.bgDeep, border: `1px solid ${r.full ? C.goldBorder : C.border}`, borderRadius: 10, padding: 11 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: 14 }}>{r.aa}</strong>
                      <span style={{ fontFamily: monoStack, fontSize: 11.5, color: r.full ? C.gold : C.cyan }}>
                        {r.count}× {r.full ? "· FULL RING" : ""}
                      </span>
                    </div>
                    <div style={{ fontSize: 12.5, color: C.gold, marginTop: 2 }}>{r.ring}</div>
                    <div style={{ fontSize: 11.5, color: C.textMuted, marginTop: 4 }}>
                      Gates: <strong style={{ color: C.text }}>{r.hers.join(", ")}</strong> / [{r.members.join(", ")}]
                    </div>
                    <div style={{ fontSize: 11, color: C.textDim, marginTop: 4 }}>{r.acts.join(" · ")}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Below the Line (Color · Tone · Base + Tropical Longitude) */}
            <div style={cardStyle}>
              <div style={{ fontSize: 11, textTransform: "uppercase", color: C.indigo, marginBottom: 8 }}>
                Below the Line Substructure (Gate.Line.Color.Tone.Base + Tropical ° · All 28 Positions)
              </div>
              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 12 }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: C.rose, marginBottom: 6 }}>{activePerson.isMe ? "Design (Unconscious · 14 May 1992 00:01 UT)" : PERSON_DEEP[activePerson.id] ? "Design (Unconscious · " + PERSON_DEEP[activePerson.id].designWhen + ")" : "Design (Unconscious)"}</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {(activePerson.isMe ? BELOW_LINE.d : PERSON_DEEP[activePerson.id] ? PERSON_DEEP[activePerson.id].below.d : []).map(([pl, code, lon, rx]: any) => (
                      <div key={pl} style={{ display: "flex", justifyContent: "space-between", padding: "5px 9px", borderRadius: 7, backgroundColor: C.bgDeep, fontSize: 12, fontFamily: monoStack }}>
                        <span style={{ color: C.textMuted }}>{pl}</span>
                        <span style={{ color: "#fda4af", fontWeight: 600 }}>{code}{rx ? " R" : ""}</span>
                        <span style={{ color: C.textDim }}>{lon}°</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: C.gold, marginBottom: 6 }}>{activePerson.isMe ? "Personality (Conscious)" : PERSON_DEEP[activePerson.id] ? "Personality (Conscious · " + PERSON_DEEP[activePerson.id].personalityWhen + ")" : "Personality (Conscious)"}</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {(activePerson.isMe ? BELOW_LINE.p : PERSON_DEEP[activePerson.id] ? PERSON_DEEP[activePerson.id].below.p : []).map(([pl, code, lon, rx]: any) => (
                      <div key={pl} style={{ display: "flex", justifyContent: "space-between", padding: "5px 9px", borderRadius: 7, backgroundColor: C.bgDeep, fontSize: 12, fontFamily: monoStack }}>
                        <span style={{ color: C.textMuted }}>{pl}</span>
                        <span style={{ color: "#fde68a", fontWeight: 600 }}>{code}{rx ? " R" : ""}</span>
                        <span style={{ color: C.textDim }}>{lon}°</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
            )}
          </div>
        )}

        {/* TAB 4: COMPATIBILITY, SEQUENCES & TIMING (NEUTRAL) */}
        {activeTab === "compare" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {compareFromFamily && (
            <button
              type="button"
              onClick={() => goStep("family")}
              style={{
                cursor: "pointer",
                alignSelf: "flex-start",
                padding: "9px 14px",
                borderRadius: 999,
                backgroundColor: C.goldSoft,
                border: `1px solid ${C.goldBorder}`,
                color: C.gold,
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              ← Back to Family
            </button>
            )}
            {/* Pair Picker & Neutral Relationship Lens */}
            <div style={cardStyle}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                  <select
                    value={compareAId}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) => setCompareAId(e.target.value)}
                    style={{ padding: "8px 11px", borderRadius: 9, backgroundColor: C.bgDeep, border: `1px solid ${C.goldBorder}`, color: C.text, fontSize: 13 }}
                  >
                    {allPeople.map((p) => (
                      <option key={p.id} value={p.id}>A: {p.name} ({p.typeHD} {p.profile})</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const prevA = compareAId;
                      setCompareAId(compareBId);
                      setCompareBId(prevA);
                    }}
                    style={{ cursor: "pointer", padding: "7px 11px", borderRadius: 8, backgroundColor: C.bgDeep, border: `1px solid ${C.borderStrong}`, color: C.text, fontSize: 12.5 }}
                  >
                    ⇄ Swap
                  </button>
                  <select
                    value={compareBId}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) => setCompareBId(e.target.value)}
                    style={{ padding: "8px 11px", borderRadius: 9, backgroundColor: C.bgDeep, border: `1px solid ${C.cyanBorder}`, color: C.text, fontSize: 13 }}
                  >
                    {allPeople.map((p) => (
                      <option key={p.id} value={p.id}>B: {p.name} ({p.typeHD} {p.profile})</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {(["General", "Romantic / Partner", "Family", "Friend", "Work"] as CompareLens[]).map((lens) => (
                    <button
                      key={lens}
                      type="button"
                      onClick={() => setCompareLens(lens)}
                      style={{
                        cursor: "pointer",
                        padding: "5px 10px",
                        borderRadius: 999,
                        fontSize: 12,
                        backgroundColor: compareLens === lens ? C.indigoSoft : C.bgDeep,
                        border: `1px solid ${compareLens === lens ? C.indigo : C.border}`,
                        color: compareLens === lens ? "#c7d2fe" : C.textMuted,
                      }}
                    >
                      {lens}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginTop: 12, padding: "11px 13px", borderRadius: 10, backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, fontSize: 13, lineHeight: 1.55 }}>
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8 }}>
                  <strong style={{ color: C.gold }}>{compareResult.defLabel}</strong>
                  <span style={{ fontSize: 12, color: C.cyan }}>Lens: {compareLens}</span>
                </div>
                <div style={{ color: C.textMuted, marginTop: 4 }}>{compareResult.defAdvice}</div>
              </div>
            </div>

            {plain && (
              <div style={{ ...cardStyle, borderColor: C.goldBorder }}>
                <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: C.gold, fontWeight: 700 }}>
                  In Plain English: How You Two Click
                </div>
                <h3 style={{ margin: "6px 0 8px", fontSize: 18 }}>
                  {compareResult.pA.name} & {compareResult.pB.name}
                </h3>
                <div style={{ fontSize: 14, lineHeight: 1.6, color: C.text }}>
                  {plainComposite(compareResult.defLabel)}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 8, marginTop: 12, fontSize: 13, lineHeight: 1.5 }}>
                  <div style={{ backgroundColor: C.bgDeep, borderRadius: 9, padding: 10, border: `1px solid ${C.border}` }}>
                    <strong style={{ color: C.gold }}>Magnetic Spark (opposites attract)</strong>
                    <div style={{ color: C.textMuted, marginTop: 3 }}>
                      {compareResult.electromagnetic.length === 0
                        ? "No magnetic spark channels between you two — the connection is steadier than electric."
                        : `${compareResult.electromagnetic.length} spark${compareResult.electromagnetic.length === 1 ? "" : "s"}: ${compareResult.electromagnetic.map((ch) => ch.nameHD).join(", ")}. Each person holds one half, so together you complete something neither has alone.`}
                    </div>
                  </div>
                  <div style={{ backgroundColor: C.bgDeep, borderRadius: 9, padding: 10, border: `1px solid ${C.border}` }}>
                    <strong style={{ color: C.green }}>Same Wavelength (instant understanding)</strong>
                    <div style={{ color: C.textMuted, marginTop: 3 }}>
                      {compareResult.companionship.length === 0
                        ? "No fully shared talents — you understand each other in other ways."
                        : `${compareResult.companionship.length} shared: ${compareResult.companionship.map((ch) => ch.nameHD).join(", ")}. You both already carry this, so it feels easy.`}
                    </div>
                  </div>
                  <div style={{ backgroundColor: C.bgDeep, borderRadius: 9, padding: 10, border: `1px solid ${C.border}` }}>
                    <strong>One Leads, One Learns</strong>
                    <div style={{ color: C.textMuted, marginTop: 3 }}>
                      {compareResult.dominance.length === 0
                        ? "Neither person is carrying a talent the other completely lacks."
                        : `${compareResult.dominance.length} theme${compareResult.dominance.length === 1 ? "" : "s"} where one person naturally leads and the other picks it up.`}
                    </div>
                  </div>
                  <div style={{ backgroundColor: C.bgDeep, borderRadius: 9, padding: 10, border: `1px solid ${C.border}` }}>
                    <strong style={{ color: "#fda4af" }}>Friction Point (needs patience)</strong>
                    <div style={{ color: C.textMuted, marginTop: 3 }}>
                      {compareResult.compromise.length === 0
                        ? "No friction-point channels — less push-pull in the wiring."
                        : `${compareResult.compromise.length} spot${compareResult.compromise.length === 1 ? "" : "s"} where one person has the full talent and the other has only half. Patience turns this into growth.`}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: 10, lineHeight: 1.5 }}>
                  {compareResult.pA.name}: {PLAIN_TYPE[compareResult.pA.typeHD]?.[0] || compareResult.pA.typeHD}, decides by {(PLAIN_AUTH[compareResult.pA.authority] || compareResult.pA.authority).toLowerCase()}.{" "}
                  {compareResult.pB.name}: {PLAIN_TYPE[compareResult.pB.typeHD]?.[0] || compareResult.pB.typeHD}, decides by {(PLAIN_AUTH[compareResult.pB.authority] || compareResult.pB.authority).toLowerCase()}.
                </div>
              </div>
            )}

            {/* Section 1: Aura, Profile, Authority & Split Bridges */}
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)", gap: 12 }}>
              <div style={cardStyle}>
                <div style={{ fontSize: 11, textTransform: "uppercase", color: C.gold, fontWeight: 600 }}>{plain ? "How Your Energy Styles Meet" : "Type & Aura Dynamic"}</div>
                <div style={{ fontSize: 13, color: C.text, marginTop: 6, lineHeight: 1.55 }}>{compareResult.typeDynamic}</div>
              </div>
              <div style={cardStyle}>
                <div style={{ fontSize: 11, textTransform: "uppercase", color: C.rose, fontWeight: 600 }}>{plain ? "How Your Life Styles Fit" : "Profile Harmony"}</div>
                <div style={{ fontSize: 13, color: C.text, marginTop: 6, lineHeight: 1.55 }}>{compareResult.profileHarmony}</div>
              </div>
              <div style={cardStyle}>
                <div style={{ fontSize: 11, textTransform: "uppercase", color: C.cyan, fontWeight: 600 }}>{plain ? "How You Make Decisions Together" : "Authority Decision Rhythm"}</div>
                <div style={{ fontSize: 13, color: C.text, marginTop: 6, lineHeight: 1.55 }}>{compareResult.authorityRhythm}</div>
              </div>
            </div>

            {/* Composite Bodygraph + Channels + Split Bridges */}
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "minmax(0, 1fr) minmax(340px, 1fr)", gap: 14, alignItems: "start" }}>
              <div style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: C.textMuted, marginBottom: 8 }}>
                  <span>Composite Bodygraph ({compareResult.compositeChannels.length} combined channels)</span>
                  <span><span style={{ color: C.gold }}>■ A</span> · <span style={{ color: C.cyan }}>■ B</span></span>
                </div>
                <div style={{ backgroundColor: "#080c1a", borderRadius: 10, border: `1px solid ${C.border}`, padding: 6 }}>
                  {renderBodygraphSVG(compareResult.compositeCenters, compareResult.compositeChannels, compositeGateColorMap, [], false)}
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {/* Split-Definition Bridges */}
                {(compareResult.bBridgesA.length > 0 || compareResult.aBridgesB.length > 0) && (
                  <div style={{ ...cardStyle, borderColor: C.indigo }}>
                    <h3 style={{ margin: "0 0 8px", fontSize: 14.5, color: "#c7d2fe" }}>{plain ? "🌉 Missing Puzzle Piece Clicks In" : "🌉 Split-Definition Bridges"}</h3>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12.5 }}>
                      {compareResult.bBridgesA.map((b, i) => (
                        <div key={`ba-${i}`} style={{ padding: 8, borderRadius: 8, backgroundColor: C.indigoSoft }}>
                          <strong>{compareResult.pB.name}</strong> bridges <strong>{compareResult.pA.name}</strong>'s Split via Gate <strong>{b.partnerGate}</strong> → completes <strong>{b.ch.id} {b.ch.nameHD}</strong>.
                        </div>
                      ))}
                      {compareResult.aBridgesB.map((b, i) => (
                        <div key={`ab-${i}`} style={{ padding: 8, borderRadius: 8, backgroundColor: C.indigoSoft }}>
                          <strong>{compareResult.pA.name}</strong> bridges <strong>{compareResult.pB.name}</strong>'s Split via Gate <strong>{b.partnerGate}</strong> → completes <strong>{b.ch.id} {b.ch.nameHD}</strong>.
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div style={cardStyle}>
                  <h3 style={{ margin: "0 0 8px", fontSize: 14.5, color: C.gold }}>
                    {plain ? `⚡ Magnetic Spark — opposites attract (${compareResult.electromagnetic.length})` : `⚡ Electromagnetic Channels (${compareResult.electromagnetic.length}) — Spark & Chemistry`}
                  </h3>
                  {compareResult.electromagnetic.length === 0 ? (
                    <div style={{ fontSize: 12.5, color: C.textDim }}>No electromagnetic channels between these two charts.</div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      {compareResult.electromagnetic.map((ch) => (
                        <div key={ch.id} style={{ backgroundColor: C.goldSoft, border: `1px solid ${C.goldBorder}`, borderRadius: 8, padding: 9, fontSize: 12.5 }}>
                          <strong>{ch.id} {ch.nameHD}</strong> ({ch.circuit}) — {ch.keynote}
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 7 }}>
                            {[ch.g1, ch.g2].map((gate) => {
                              const key = "em-" + ch.id + "-" + gate;
                              const open = !!gkInline[key];
                              return (
                                <button key={gate} type="button" onClick={(e: MouseEvent<HTMLButtonElement>) => toggleGk(key, e.currentTarget)} style={{ cursor: "pointer", padding: "4px 8px", borderRadius: 999, backgroundColor: open ? C.goldSoft : C.bgDeep, border: "1px solid " + (open ? C.goldBorder : C.borderStrong), color: C.gold, fontSize: 11.5 }}>
                                  Gate {gate} · Tap for Shadow · Gift · Siddhi ▸
                                </button>
                              );
                            })}
                          </div>
                          {[ch.g1, ch.g2].map((gate) => gkInline["em-" + ch.id + "-" + gate] ? <div key={"d" + gate}><button type="button" data-testid="inline-back" onClick={(e: MouseEvent<HTMLButtonElement>) => toggleGk("em-" + ch.id + "-" + gate, e.currentTarget)} style={backBtnStyle}>← Back</button><div style={{ marginTop: 8 }}>{renderGateSpectrumDetail(gate)}</div></div> : null)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div style={cardStyle}>
                  <h3 style={{ margin: "0 0 8px", fontSize: 14.5, color: C.green }}>
                    {plain
                      ? `🤝 Same Wavelength (${compareResult.companionship.length}) · One Leads, One Learns (${compareResult.dominance.length}) · Friction Point (${compareResult.compromise.length})`
                      : `🤝 Companionship (${compareResult.companionship.length}) · Dominance (${compareResult.dominance.length}) · Compromise (${compareResult.compromise.length})`}
                  </h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12.5 }}>
                    {compareResult.companionship.map((ch) => (
                      <div key={`comp-${ch.id}`} style={{ padding: 8, borderRadius: 7, backgroundColor: C.greenSoft }}>
                        <strong>Companionship · {ch.id} {ch.nameHD}</strong> — Effortless shared wavelength.
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 7 }}>
                            {[ch.g1, ch.g2].map((gate) => {
                              const key = "comp-" + ch.id + "-" + gate;
                              const open = !!gkInline[key];
                              return (
                                <button key={gate} type="button" onClick={(e: MouseEvent<HTMLButtonElement>) => toggleGk(key, e.currentTarget)} style={{ cursor: "pointer", padding: "4px 8px", borderRadius: 999, backgroundColor: open ? C.goldSoft : C.bgDeep, border: "1px solid " + (open ? C.goldBorder : C.borderStrong), color: C.gold, fontSize: 11.5 }}>
                                  Gate {gate} · Tap for Shadow · Gift · Siddhi ▸
                                </button>
                              );
                            })}
                          </div>
                          {[ch.g1, ch.g2].map((gate) => gkInline["comp-" + ch.id + "-" + gate] ? <div key={"d" + gate}><button type="button" data-testid="inline-back" onClick={(e: MouseEvent<HTMLButtonElement>) => toggleGk("comp-" + ch.id + "-" + gate, e.currentTarget)} style={backBtnStyle}>← Back</button><div style={{ marginTop: 8 }}>{renderGateSpectrumDetail(gate)}</div></div> : null)}
                      </div>
                    ))}
                    {compareResult.compromise.map((x) => (
                      <div key={`cmpr-${x.ch.id}`} style={{ padding: 8, borderRadius: 7, backgroundColor: C.roseSoft }}>
                        <strong>Compromise · {x.ch.id} {x.ch.nameHD}</strong> — {x.fullOwner} carries the full channel; {x.partialOwner} holds Gate {x.partialGate} (growth/friction edge).
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 7 }}>
                            {[x.ch.g1, x.ch.g2].map((gate) => {
                              const key = "cmpr-" + x.ch.id + "-" + gate;
                              const open = !!gkInline[key];
                              return (
                                <button key={gate} type="button" onClick={(e: MouseEvent<HTMLButtonElement>) => toggleGk(key, e.currentTarget)} style={{ cursor: "pointer", padding: "4px 8px", borderRadius: 999, backgroundColor: open ? C.goldSoft : C.bgDeep, border: "1px solid " + (open ? C.goldBorder : C.borderStrong), color: C.gold, fontSize: 11.5 }}>
                                  Gate {gate} · Tap for Shadow · Gift · Siddhi ▸
                                </button>
                              );
                            })}
                          </div>
                          {[x.ch.g1, x.ch.g2].map((gate) => gkInline["cmpr-" + x.ch.id + "-" + gate] ? <div key={"d" + gate}><button type="button" data-testid="inline-back" onClick={(e: MouseEvent<HTMLButtonElement>) => toggleGk("cmpr-" + x.ch.id + "-" + gate, e.currentTarget)} style={backBtnStyle}>← Back</button><div style={{ marginTop: 8 }}>{renderGateSpectrumDetail(gate)}</div></div> : null)}
                      </div>
                    ))}
                    {compareResult.dominance.map((x) => (
                      <div key={`dom-${x.ch.id}`} style={{ padding: 8, borderRadius: 7, backgroundColor: C.bgDeep, border: `1px solid ${C.border}` }}>
                        <strong>Dominance · {x.ch.id} {x.ch.nameHD}</strong> — {x.owner} leads this theme alone.

                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 7 }}>
                          {[x.ch.g1, x.ch.g2].map((gate) => {
                            const key = "dom-" + x.ch.id + "-" + gate;
                            const open = !!gkInline[key];
                            return (
                              <button key={gate} type="button" onClick={(e: MouseEvent<HTMLButtonElement>) => toggleGk(key, e.currentTarget)} style={{ cursor: "pointer", padding: "4px 8px", borderRadius: 999, backgroundColor: open ? C.goldSoft : C.bgDeep, border: "1px solid " + (open ? C.goldBorder : C.borderStrong), color: C.gold, fontSize: 11.5 }}>
                                Gate {gate} · Tap for Shadow · Gift · Siddhi ▸
                              </button>
                            );
                          })}
                        </div>
                        {[x.ch.g1, x.ch.g2].map((gate) => gkInline["dom-" + x.ch.id + "-" + gate] ? <div key={"d" + gate}><button type="button" data-testid="inline-back" onClick={(e: MouseEvent<HTMLButtonElement>) => toggleGk("dom-" + x.ch.id + "-" + gate, e.currentTarget)} style={backBtnStyle}>← Back</button><div style={{ marginTop: 8 }}>{renderGateSpectrumDetail(gate)}</div></div> : null)}
                      </div>
                    ))}
                  </div>
                </div>

                <div style={cardStyle}>
                  <h3 style={{ margin: "0 0 8px", fontSize: 14 }}>Center Conditioning Map</h3>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, fontSize: 12 }}>
                    {compareResult.conditioning.map((row) => (
                      <div key={row.center.id} style={{ padding: "6px 8px", borderRadius: 7, backgroundColor: C.bgDeep, border: `1px solid ${C.border}` }}>
                        <div style={{ fontWeight: 600 }}>{row.center.name64}</div>
                        <div style={{ color: C.textMuted, fontSize: 11.5 }}>{row.status}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Relationship Sequences (Gate Spectrum Venus + Activation + 64 Gates Talent) */}
            <div style={cardStyle}>
              <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: C.rose, fontWeight: 600 }}>
                {plain ? "Relationship Paths · Heart Patterns, Life Purpose & How You Stand Out" : "Relationship Sequences · Gate Spectrum Venus Sequence + Activation Sequence + 64 Gates Talent"}
              </div>
              <h3 style={{ margin: "4px 0 10px", fontSize: 17 }}>
                {compareResult.pA.name} ↔ {compareResult.pB.name}
              </h3>

              {compareResult.seqOverlaps.length > 0 && (
                <div style={{ marginBottom: 12, padding: 11, borderRadius: 10, backgroundColor: C.goldSoft, border: `1px solid ${C.goldBorder}` }}>
                  <div style={{ fontSize: 11, textTransform: "uppercase", color: C.gold, fontWeight: 600, marginBottom: 5 }}>
                    Direct Sequence Overlaps & Electromagnetic Bridges ({compareResult.seqOverlaps.length})
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12.5 }}>
                    {compareResult.seqOverlaps.map((ov, i) => (
                      <div key={i}>• {ov}</div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 14 }}>
                {[
                  { person: compareResult.pA, seq: compareResult.seqA, accent: C.gold },
                  { person: compareResult.pB, seq: compareResult.seqB, accent: C.cyan },
                ].map((side) => (
                  <div key={side.person.id} style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 11, padding: 12 }}>
                    <div style={{ fontSize: 14.5, fontWeight: 600, color: side.accent, marginBottom: 8 }}>{side.person.name}</div>

                    <div style={{ fontSize: 11, textTransform: "uppercase", color: C.rose, fontWeight: 600, marginBottom: 5 }}>
                      Venus Sequence (Relationship & Emotional Pattern)
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 12 }}>
{side.seq.venus.map((s) => {
                        const nextWin = getGateOpenings(s.gate)[0];
                        return (
                          <div key={s.sphere} style={{ padding: "7px 9px", borderRadius: 7, backgroundColor: C.bgCard, border: `1px solid ${C.border}`, fontSize: 12 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                              <strong>{s.sphere}</strong>
                              <span style={{ fontFamily: monoStack, color: side.accent, fontWeight: 600 }}>{s.gl}</span>
                            </div>
                            <div style={{ color: C.textMuted, fontSize: 11.5 }}>{s.name} · {s.role}</div>
                            {s.gk && <div style={{ color: "#fda4af", fontSize: 11, marginTop: 2 }}>{plain ? "Stress Pattern → Natural Strength" : "Shadow → Gift"}: {s.gk}</div>}
                            {nextWin && (
                              <div style={{ marginTop: 4, fontSize: 11, color: nextWin.status === "LIVE NOW" ? C.green : C.cyan, fontFamily: monoStack }}>
                                [{nextWin.status}] {nextWin.planet}: {nextWin.openCT} → {nextWin.closeCT}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <div style={{ fontSize: 11, textTransform: "uppercase", color: C.gold, fontWeight: 600, marginBottom: 5 }}>
                      Activation Sequence (Life's Work · Evolution · Radiance · Purpose)
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5, marginBottom: 10 }}>
{side.seq.activation.map((s) => {
                        const nextWin = getGateOpenings(s.gate)[0];
                        return (
                          <div key={s.sphere} style={{ padding: "6px 8px", borderRadius: 7, backgroundColor: C.bgCard, border: `1px solid ${C.border}`, fontSize: 11.5 }}>
                            <div style={{ display: "flex", justifyContent: "space-between" }}>
                              <strong>{s.sphere}</strong>
                              <span style={{ fontFamily: monoStack, color: side.accent }}>{s.gl}</span>
                            </div>
                            <div style={{ color: C.textMuted, fontSize: 11 }}>{s.name}</div>
                            {nextWin && (
                              <div style={{ marginTop: 3, fontSize: 10.5, color: nextWin.status === "LIVE NOW" ? C.green : C.cyan, fontFamily: monoStack }}>
                                {nextWin.status}: {nextWin.planet} ({nextWin.openCT.slice(0, 10)})
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <div style={{ fontSize: 11, textTransform: "uppercase", color: C.indigo, fontWeight: 600, marginBottom: 4 }}>
                      64 Gates Talent Sequence (D-Mars · D-Jup · P-Sun · P-Jup)
                    </div>
                    <div style={{ fontFamily: monoStack, fontSize: 12, color: C.textMuted }}>
                      {side.seq.talent.map((t) => t.gl).join(" · ")}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 3: Exact Gate Opening & Closing Timing for This Pair (2026–2027, CT) */}
            <div style={cardStyle}>
              <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: C.cyan, fontWeight: 600 }}>
                Exact Gate Opening & Closing Timing for This Pair (2026–2027 · Central Time)
              </div>
              <h3 style={{ margin: "4px 0 6px", fontSize: 17 }}>
                What Each Gate Opening Means for {compareResult.pA.name} & {compareResult.pB.name} ({compareLens})
              </h3>
              <div style={{ fontSize: 12.5, color: C.textMuted, marginBottom: 12, lineHeight: 1.5 }}>
                Every card shows whether the transit creates a <strong style={{ color: C.indigo }}>Split-Definition Bridge</strong> (sudden clarity/click), a <strong style={{ color: C.gold }}>Temporary Electromagnetic Channel</strong> (heightened spark/superpower), or a <strong style={{ color: C.green }}>Direct Shared Hit</strong> (amplified common theme), plus the planet's role and practical guidance tailored to your <strong style={{ color: C.text }}>{compareLens}</strong> lens.
              </div>
              {(() => {
                const gA = new Set(compareResult.pA.coreGates);
                const gB = new Set(compareResult.pB.coreGates);
                const chA = new Set(compareResult.pA.definedChannels);
                const chB = new Set(compareResult.pB.definedChannels);
                const majorPlanets = new Set(["Uranus", "Pluto", "Neptune", "Saturn", "Jupiter", "North Node", "South Node", "Mars"]);
                const pairEvents: {
                  entry: GateTimingEntry;
                  duration: string;
                  kind: "bridge" | "em" | "shared";
                  kindLabel: string;
                  feelsLike: string;
                  reasons: string[];
                  priority: number;
                }[] = [];
                for (const raw of GATE_OPENINGS_2026_2027) {
                  if (!majorPlanets.has(raw[0])) continue;
                  const tg = raw[1];
                  const reasons: string[] = [];
                  let priority = 0;
                  let kind: "bridge" | "em" | "shared" = "shared";
                  let kindLabel = "Direct Shared Hit";
                  let feelsLike = "Both of you carry this gate natally—the transit turns the volume up on a theme you already share.";

                  if (gA.has(tg) && gB.has(tg)) {
                    reasons.push(`Directly amplifies shared Gate ${tg} (${GATE_DICT[tg]?.[1]} / ${GATE_DICT[tg]?.[0]})`);
                    priority += 3;
                  }
                  for (const ch of CHANNELS) {
                    const partner = ch.g1 === tg ? ch.g2 : ch.g2 === tg ? ch.g1 : 0;
                    if (partner) {
                      if (gA.has(partner) && !chA.has(ch.id)) {
                        reasons.push(`Completes temporary Electromagnetic Channel ${ch.id} ${ch.nameHD} for ${compareResult.pA.name}`);
                        priority += 2;
                        kind = "em";
                        kindLabel = "Temporary Electromagnetic Channel";
                        feelsLike = `The sky supplies the missing half of ${ch.id} (${ch.nameHD}), temporarily switching on a full channel and lighting up any open center at its opposite end.`;
                      }
                      if (gB.has(partner) && !chB.has(ch.id)) {
                        reasons.push(`Completes temporary Electromagnetic Channel ${ch.id} ${ch.nameHD} for ${compareResult.pB.name}`);
                        priority += 2;
                        kind = "em";
                        kindLabel = "Temporary Electromagnetic Channel";
                        feelsLike = `The sky supplies the missing half of ${ch.id} (${ch.nameHD}), temporarily switching on a full channel and creating a noticeable magnetic pull between you.`;
                      }
                    }
                  }
                  if ((tg === 20 || tg === 33 || tg === 7) && (compareResult.pA.isMe || compareResult.pB.isMe)) {
                    reasons.push(`Bridges Split Definition via Gate ${tg} (connects two separate defined islands)`);
                    priority += 4;
                    kind = "bridge";
                    kindLabel = "Split-Definition Bridge";
                    feelsLike = "Temporarily connects separate defined islands into one unified circuit—things 'click' faster and communication flows with less friction.";
                  }
                  if (reasons.length > 0) {
                    const startedBefore = raw[4] === 1;
                    const endsAfter = raw[5] === 1;
                    const status: "LIVE NOW" | "OPENS SOON" | "UPCOMING" = startedBefore
                      ? "LIVE NOW"
                      : raw[2].startsWith("2026-12") || raw[2].startsWith("2027-01") || raw[2].startsWith("2027-02")
                      ? "OPENS SOON"
                      : "UPCOMING";
                    pairEvents.push({
                      entry: {
                        planet: raw[0],
                        gate: tg,
                        openCT: startedBefore ? "Already open" : raw[2],
                        closeCT: endsAfter ? "Through Dec 31, 2027+" : raw[3],
                        startedBefore,
                        endsAfter,
                        status,
                      },
                      duration: calcDurationLabel(raw[2], raw[3], startedBefore, endsAfter),
                      kind,
                      kindLabel,
                      feelsLike,
                      reasons: Array.from(new Set(reasons)),
                      priority,
                    });
                  }
                }
                pairEvents.sort((a, b) => {
                  if (a.entry.startedBefore !== b.entry.startedBefore) return a.entry.startedBefore ? -1 : 1;
                  if (b.priority !== a.priority) return b.priority - a.priority;
                  return a.entry.openCT.localeCompare(b.entry.openCT);
                });
                const topPairEvents = pairEvents.slice(0, 12);
                return (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {topPairEvents.map((ev, i) => {
                      const pm = PLANET_MEANINGS[ev.entry.planet] || PLANET_MEANINGS.Sun;
                      const la = getLensAdvice(compareLens, ev.kind);
                      return (
                        <div
                          key={`pe-${i}`}
                          style={{
                            backgroundColor: ev.entry.status === "LIVE NOW" ? "rgba(74, 222, 128, 0.08)" : C.bgDeep,
                            border: `1px solid ${ev.entry.status === "LIVE NOW" ? "rgba(74, 222, 128, 0.45)" : ev.entry.status === "OPENS SOON" ? C.cyanBorder : C.border}`,
                            borderRadius: 11,
                            padding: "11px 13px",
                            fontSize: 12.5,
                            lineHeight: 1.5,
                          }}
                        >
                          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                              <span style={{ fontSize: 10.5, fontWeight: 700, padding: "2px 7px", borderRadius: 999, backgroundColor: ev.entry.status === "LIVE NOW" ? C.greenSoft : ev.entry.status === "OPENS SOON" ? C.cyanSoft : C.goldSoft, color: ev.entry.status === "LIVE NOW" ? C.green : ev.entry.status === "OPENS SOON" ? C.cyan : C.gold }}>
                                {ev.entry.status}
                              </span>
                              <span style={{ fontSize: 10.5, fontWeight: 600, padding: "2px 7px", borderRadius: 999, backgroundColor: ev.kind === "bridge" ? C.indigoSoft : ev.kind === "em" ? C.goldSoft : C.greenSoft, color: ev.kind === "bridge" ? "#c7d2fe" : ev.kind === "em" ? C.gold : C.green }}>
                                {plain
                                ? ev.kind === "bridge"
                                  ? "Missing Puzzle Piece Clicks In"
                                  : ev.kind === "em"
                                  ? "Temporary Spark / Full Circuit"
                                  : "Spotlight on Your Trait"
                                : ev.kindLabel}
                              </span>
                              <strong>{ev.entry.planet} · Gate {ev.entry.gate} ({GATE_DICT[ev.entry.gate]?.[1]} / {GATE_DICT[ev.entry.gate]?.[0]})</strong>
                            </div>
                            <span style={{ fontFamily: monoStack, fontSize: 11, color: C.gold }}>
                              Opens {ev.entry.openCT} → Closes {ev.entry.closeCT} ({ev.duration})
                            </span>
                          </div>
                          <div style={{ color: C.text, marginTop: 6 }}>{ev.feelsLike}</div>
                          <div style={{ color: C.textMuted, fontSize: 12, marginTop: 3 }}>
                            <strong style={{ color: C.cyan }}>Planet Role:</strong> {pm.role} · {ev.reasons.join(" · ")}
                          </div>
                          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 8, marginTop: 6 }}>
                            <div style={{ color: "#86efac", fontSize: 12 }}><strong>Best Move Together ({compareLens}):</strong> {la.best}</div>
                            <div style={{ color: "#fda4af", fontSize: 12 }}><strong>Friction Watch-Out:</strong> {la.watch}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
            {/* Major Relationship Timing Highlights */}
            <div style={cardStyle}>
              <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: C.gold, fontWeight: 600, marginBottom: 8 }}>
                2026–2027 Strategic Relationship Windows (Best For / Watch Out For)
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {compareResult.timingHits.map((w) => (
                  <div key={w.id} style={{ backgroundColor: C.bgDeep, border: `1px solid ${w.hits.length > 0 ? C.cyanBorder : C.border}`, borderRadius: 9, padding: "10px 12px", fontSize: 12.5, lineHeight: 1.5 }}>
                    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 6 }}>
                      <strong>{w.planet}</strong>
                      <span style={{ fontFamily: monoStack, fontSize: 11.5, color: C.gold }}>{w.windowCT}</span>
                    </div>
                    <div style={{ color: C.textMuted, marginTop: 3 }}>{w.theme}</div>
                    <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 8, marginTop: 5 }}>
                      <div style={{ color: "#86efac", fontSize: 12 }}><strong>Best For:</strong> {w.bestFor}</div>
                      <div style={{ color: "#fda4af", fontSize: 12 }}><strong>Watch Out For:</strong> {w.watchOut}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {/* Destiny Matrix Compatibility promoted to top Destiny Matrix tab */}
          </div>
        )}

        {/* DESTINY MATRIX AGE CYCLE */}
        {/* Destiny Matrix Current Life Chapter promoted to top Destiny Matrix tab */}

        {/* TAB 3: SEQUENCES & GATE OPENING TIMING (IN-DEPTH 64 Gates & Gate Spectrum) */}
        {activeTab === "sequences" && (() => {
          const byP: Record<string, { d: string; p: string }> = {};
          for (const [pl, dGL, pGL] of activePerson.planets) byP[pl] = { d: dGL, p: pGL };

          const buildSphere = (
            sphere: string,
            sub: string,
            gl: string,
            governs: string,
            pathwayNext: string | null,
            keynote64?: string
          ) => {
            const parts = (gl || "1.1").split(".");
            const gate = Number(parts[0]) || 1;
            const line = Number(parts[1]) || 1;
            const en = GATES_ENRICHED[gate];
            const gd = GATE_DICT[gate] || ["Gate", "Gate", "mind"];
            // Direct openings + electromagnetic partner openings
            const directWins = getGateOpenings(gate).map((w) => ({
              ...w,
              openType: "DIRECT HIT" as const,
              openExplain: `${w.planet} enters your natal Gate ${gate}, amplifying this sphere's Shadow → Gift lesson.`,
              duration: calcDurationLabel(w.openCT, w.closeCT, w.startedBefore, w.endsAfter),
            }));
            // Find partner gates across channels for temporary electromagnetic completions
            const partnerChs = CHANNELS.filter((ch) => ch.g1 === gate || ch.g2 === gate);
            const emWins = partnerChs.flatMap((ch) => {
              if (activePerson.definedChannels.includes(ch.id)) return [];
              const partner = ch.g1 === gate ? ch.g2 : ch.g1;
              return getGateOpenings(partner)
                .filter((w) => w.planet !== "Sun" && w.planet !== "Venus")
                .slice(0, 2)
                .map((w) => ({
                  ...w,
                  openType: (activePerson.isMe && (partner === 20 || partner === 33 || partner === 7) ? "SPLIT BRIDGE" : "ELECTROMAGNETIC") as "SPLIT BRIDGE" | "ELECTROMAGNETIC",
                  openExplain:
                    activePerson.isMe && (partner === 20 || partner === 33 || partner === 7)
                      ? `${w.planet} enters bridging Gate ${partner}, temporarily completing ${ch.id} (${ch.nameHD}) and uniting Split Definition into one flow!`
                      : `${w.planet} enters opposite Gate ${partner}, temporarily completing Channel ${ch.id} (${ch.nameHD}) with your Gate ${gate}.`,
                  duration: calcDurationLabel(w.openCT, w.closeCT, w.startedBefore, w.endsAfter),
                }));
            });
            const allWins = [...directWins, ...emWins].sort((a, b) => {
              if (a.startedBefore !== b.startedBefore) return a.startedBefore ? -1 : 1;
              return a.openCT.localeCompare(b.openCT);
            });
            return {
              sphere,
              sub,
              gl: gl || "—",
              gate,
              line,
              lineFlavor: LINE_FLAVOR[line] || "",
              governs,
              pathwayNext,
              name: en ? `${en.n64} / ${en.nhd}` : `${gd[1]} / ${gd[0]}`,
              gk: en?.gk ? en.gk : null,
              keynote64,
              windows: allWins,
            };
          };

          const activationSeq = [
            buildSphere(
              "1. Life's Work",
              "Personality Sun (Conscious)",
              byP["Sun"]?.p,
              "What you are here to build, express, and be publicly recognized for—your visible contribution in the world.",
              "Pathway of Challenge → feeds into Evolution (turning outer friction into mastery)"
            ),
            buildSphere(
              "2. Evolution",
              "Personality Earth (Conscious)",
              byP["Earth"]?.p,
              "Your core growth edge and recurring life lesson—what keeps grounding you and sharpening your Life's Work.",
              "Pathway of Breakthrough → unlocks Radiance (releasing old reactions frees your vitality)"
            ),
            buildSphere(
              "3. Radiance",
              "Design Sun (Unconscious)",
              byP["Sun"]?.d,
              "What keeps you physically energized, magnetic, and healthy when you live in alignment with your design.",
              "Pathway of Core Stability → anchors into Purpose (vitality settles into unshakeable presence)"
            ),
            buildSphere(
              "4. Purpose",
              "Design Earth (Unconscious)",
              byP["Earth"]?.d,
              "Your deepest unconscious anchor—the hidden strength that quietly stabilizes everything you create.",
              null
            ),
          ];

          const venusSeq = [
            buildSphere(
              "1. Attraction",
              "Design Moon · Relationship Magnetism",
              byP["Moon"]?.d,
              "The unconscious energy field that pulls specific people, dynamics, and relationship lessons into your life.",
              "Pathway of Karma → connects Attraction to IQ (noticing the mental story behind who you attract)"
            ),
            buildSphere(
              "2. IQ Sphere",
              "Personality Venus · Mental Pattern",
              byP["Venus"]?.p,
              "How your mind protects itself or seeks clarity in close bonds (shaped strongly in adolescence).",
              "Pathway of Intelligence → connects IQ to EQ (dropping mental armor opens emotional honesty)"
            ),
            buildSphere(
              "3. EQ Sphere",
              "Design Venus · Emotional Defense",
              byP["Venus"]?.d,
              "How you feel, guard your heart, and heal emotional reactivity in relationships.",
              "Pathway of Love → connects EQ to SQ (emotional healing reveals your core spiritual love need)"
            ),
            buildSphere(
              "4. SQ Sphere",
              "Design Mars · Core Love & Safety",
              byP["Mars"]?.d,
              "Your deepest need for belonging, emotional safety, and unconditional acceptance in love and family.",
              null
            ),
          ];

          const talentSeq = [
            buildSphere(
              "Step 1 · Hands-On Testing",
              "Design Mars · 64 Gates Talent 1",
              byP["Mars"]?.d,
              activePerson.isMe
                ? "Realization (17.3): turning raw ideas into concrete, tested prototypes so you see what actually works."
                : "Your active unconscious engine for testing ideas in the real world.",
              "Step 1 → Step 2: Tested prototypes build natural, low-friction rapport with others",
              activePerson.isMe ? "Realization" : undefined
            ),
            buildSphere(
              "Step 2 · Authentic Rapport",
              "Design Jupiter · 64 Gates Talent 2",
              byP["Jupiter"]?.d,
              activePerson.isMe
                ? "Flexible (59.6): disarming walls effortlessly so clients, collaborators, and people feel comfortable opening up."
                : "How your gifts expand naturally through connection and collaboration.",
              "Step 2 → Step 3: Trust and rapport invite your clearest frameworks and explanations",
              activePerson.isMe ? "Flexible" : undefined
            ),
            buildSphere(
              "Step 3 · Clear Framework",
              "Personality Sun · 64 Gates Talent 3",
              byP["Sun"]?.p,
              activePerson.isMe
                ? "Humorous (4.3): explaining complex systems with lightness, tested logic, and zero stuffiness."
                : "Your conscious signature gift that people immediately recognize you for.",
              "Step 3 → Step 4: Clear frameworks crystallize into one solid, repeatable offer",
              activePerson.isMe ? "Humorous" : undefined
            ),
            buildSphere(
              "Step 4 · Repeatable System",
              "Personality Jupiter · 64 Gates Talent 4",
              byP["Jupiter"]?.p,
              activePerson.isMe
                ? "Solid (47.1): turning scattered insights and complexity into one rock-solid, repeatable system or business offer."
                : "Where your conscious talent matures into lasting prosperity and reliability.",
              null,
              activePerson.isMe ? "Solid" : undefined
            ),
          ];

          const allSpheres = [...activationSeq, ...venusSeq, ...talentSeq];
          const nowMs = Date.now();
          const todayCT = chicagoDateLabel(new Date(nowMs));
          const mergeStrip = (items: { sp: any; w: any }[]) => {
            const out: { sp: any; w: any; spheres: string[] }[] = [];
            const seen = new Map<string, number>();
            for (const it of items) {
              const k = [it.w.planet, it.w.gate, it.w.openCT, it.w.closeCT, it.w.openType].join("|");
              const at = seen.get(k);
              if (at === undefined) {
                seen.set(k, out.length);
                out.push({ sp: it.sp, w: it.w, spheres: [String(it.sp.sphere)] });
              } else if (!out[at].spheres.includes(String(it.sp.sphere))) {
                out[at].spheres.push(String(it.sp.sphere));
              }
            }
            return out;
          };
          const liveNow = mergeStrip(allSpheres.flatMap((sp) =>
            sp.windows.filter((w) => isWindowLive(w, nowMs)).map((w) => ({ sp, w }))
          ));
          const openingNext = mergeStrip(allSpheres
            .flatMap((sp) => sp.windows.filter((w) => isWindowUpcoming(w, nowMs)).map((w) => ({ sp, w })))
            .sort((a, b) => windowBounds(a.w).open - windowBounds(b.w).open))
            .slice(0, 6);

          const hitTypeLabel = (openType: string) => {
            if (openType === "SPLIT BRIDGE") return plain ? "Missing Puzzle Piece Clicks In" : "BRIDGING";
            if (openType === "ELECTROMAGNETIC") return plain ? "Temporary Spark / Full Circuit" : "ELECTROMAGNETIC";
            return plain ? "Spotlight on Your Trait" : "DIRECT HIT";
          };
          const hitTypeExplain = (openType: string, planet: string, sphereGate: number, transitGate: number) => {
            if (openType === "SPLIT BRIDGE") {
              return plain
                ? planet + " is on Gate " + transitGate + ", a missing piece that temporarily joins " + activePerson.name + "'s separate defined islands into one flow."
                : "BRIDGING: " + planet + " enters bridging Gate " + transitGate + ", temporarily connecting " + activePerson.name + "'s separate defined islands.";
            }
            if (openType === "ELECTROMAGNETIC") {
              return plain
                ? planet + " is on Gate " + transitGate + ", the opposite gate of this sphere's Gate " + sphereGate + ". For this window it completes a full channel and lights up the other end."
                : "ELECTROMAGNETIC: " + planet + " enters opposite Gate " + transitGate + ", temporarily completing a full channel with Gate " + sphereGate + " and lighting up the opposite center.";
            }
            return plain
              ? planet + " is on Gate " + transitGate + ", a gate " + activePerson.name + " already carries. It turns the volume up on this sphere's stress-to-strength lesson."
              : "DIRECT HIT: " + planet + " enters natal Gate " + transitGate + ", turning up the volume on a gate " + activePerson.name + " already carries.";
          };
          const bestWay = (openType: string, planet: string, sphere: string) => {
            const pm = PLANET_MEANINGS[planet] || PLANET_MEANINGS.Sun;
            const focus = sphere.replace(/^\d+\.\s*/, "").replace(/^Step \d+ · /, "");
            if (openType === "SPLIT BRIDGE") return "Use this " + planet + " window to act while " + focus + " feels joined up: " + pm.bestMove;
            if (openType === "ELECTROMAGNETIC") return "Use this temporary circuit around " + focus + ": " + pm.bestMove;
            return "Put " + focus + " to work while " + planet + " is highlighting it: " + pm.bestMove;
          };

          const renderStripRow = (sp: any, w: any, key: string, live: boolean, spheres?: string[]) => {
            const open = stripOpenKey === key;
            const transitGate = w.gate;
            return (
              <div key={key} style={{ borderRadius: 9, border: "1px solid " + (open ? C.goldBorder : live ? "rgba(74, 222, 128, 0.4)" : C.cyanBorder), backgroundColor: open ? C.bgCard : C.bgDeep, overflow: "hidden" }}>
                <button
                  type="button"
                  onClick={(e: MouseEvent<HTMLButtonElement>) => {
                    const opening = !open;
                    const card = e.currentTarget.parentElement as HTMLElement | null;
                    setStripOpenKey(open ? "" : key);
                    if (opening && card && typeof window !== "undefined") window.requestAnimationFrame(() => window.requestAnimationFrame(() => scrollElToTop(card)));
                  }}
                  aria-expanded={open}
                  style={{ width: "100%", cursor: "pointer", textAlign: "left", background: "transparent", border: "none", padding: "10px 10px", minHeight: 44, color: C.text, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}
                >
                  <span style={{ fontSize: 12, fontFamily: monoStack, lineHeight: 1.45 }}>
                    <strong style={{ color: C.text }}>{(spheres && spheres.length ? spheres : [sp.sphere]).join(" + ")} ({sp.gl})</strong> · {w.planet} [{hitTypeLabel(w.openType)}]
                    {live ? " → closes " + w.closeCT : ": " + w.openCT + " → " + w.closeCT}
                  </span>
                  <span style={{ flex: "0 0 auto", fontSize: 11, color: C.gold, fontWeight: 700, whiteSpace: "nowrap" }}>{open ? "Hide ▾" : "Tap ▸"}</span>
                </button>
                {open && (
                  <div style={{ padding: "4px 10px 12px", borderTop: "1px solid " + C.border, display: "flex", flexDirection: "column", gap: 8, fontSize: 12.5, lineHeight: 1.5 }}>
                    <div>
                      <strong style={{ color: C.gold }}>{plain ? "What this sequence step means" : "Sphere / Sequence Step"}</strong>
                      <div style={{ color: C.text, marginTop: 3 }}>{sp.sphere} · Gate {sp.gl}{plain ? "" : " · " + sp.sub}</div>
                      <div style={{ color: C.textMuted, marginTop: 3 }}>{sp.governs}</div>
                      {sp.lineFlavor ? <div style={{ color: C.textMuted, marginTop: 3 }}>{sp.lineFlavor}</div> : null}
                    </div>
                    <div>
                      <strong style={{ color: C.cyan }}>{plain ? "This trait, from stress to strength to peak" : "Gate Shadow → Gift → Siddhi"}</strong>
                      {renderGateSpectrumDetail(sp.gate)}
                      <button type="button" data-testid="inline-back" onClick={() => setStripOpenKey("")} style={{ ...backBtnStyle, marginTop: 8 }}>← Back</button>
                    </div>
                    <div>
                      <strong style={{ color: C.cyan }}>What This Transit Means</strong>
                      <div style={{ color: C.text, marginTop: 3 }}>{hitTypeExplain(w.openType, w.planet, sp.gate, transitGate)}</div>
                      <div style={{ color: C.textMuted, marginTop: 3 }}><strong style={{ color: C.text }}>{w.planet}:</strong> {(PLANET_MEANINGS[w.planet] || PLANET_MEANINGS.Sun).role}</div>
                      <div style={{ fontFamily: monoStack, color: C.gold, marginTop: 3 }}>Opens {w.startedBefore ? "Already open" : w.openCT} → Closes {w.closeCT} (Central Time)</div>
                    </div>
                    <div style={{ color: "#86efac" }}>
                      <strong>Best Way to Use This Window:</strong> {bestWay(w.openType, w.planet, sp.sphere)}
                    </div>
                  </div>
                )}
              </div>
            );
          };

          const renderSphereCard = (sp: ReturnType<typeof buildSphere>, accent: string, groupKey: string) => (
            <div key={`${groupKey}-${sp.sphere}-${sp.gl}`} style={{ backgroundColor: C.bgDeep, border: `1px solid ${sp.windows[0]?.status === "LIVE NOW" ? "rgba(74, 222, 128, 0.48)" : C.border}`, borderRadius: 12, padding: 13, display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                <div>
                  <div style={{ fontSize: 11, textTransform: "uppercase", color: accent, fontWeight: 700 }}>{sp.sphere}</div>
                  <div style={{ fontSize: 15, fontWeight: 600, marginTop: 2 }}>
                    Gate {sp.gate} · {sp.name} {sp.keynote64 ? `(${sp.keynote64})` : ""}
                  </div>
                  <div style={{ fontSize: 11.5, color: C.textDim }}>{sp.sub}</div>
                </div>
                <span style={{ fontFamily: monoStack, fontSize: 16, fontWeight: 700, color: accent, backgroundColor: C.bgCard, padding: "4px 9px", borderRadius: 8, border: `1px solid ${C.borderStrong}` }}>
                  {sp.gl}
                </span>
              </div>

              {/* Plain-English Real-Life Meaning */}
              <div style={{ fontSize: 12.5, lineHeight: 1.5, color: C.text }}>{sp.governs}</div>

              {/* Line Flavor */}
              <div style={{ fontSize: 12, lineHeight: 1.45, color: C.textMuted, backgroundColor: C.bgCard, padding: "7px 9px", borderRadius: 8, border: `1px solid ${C.border}` }}>
                {sp.lineFlavor}
              </div>

              {/* Shadow -> Gift -> Siddhi */}
              {sp.gk && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, fontSize: 11.5 }}>
                  <div style={{ padding: "5px 7px", borderRadius: 7, backgroundColor: C.roseSoft, border: `1px solid ${C.roseBorder}` }}>
                    <div style={{ fontSize: 9.5, textTransform: "uppercase", color: "#fda4af" }}>{plain ? "Stress Pattern" : "Shadow Trap"}</div>
                    <strong style={{ color: C.text }}>{sp.gk[0]}</strong>
                  </div>
                  <div style={{ padding: "5px 7px", borderRadius: 7, backgroundColor: C.goldSoft, border: `1px solid ${C.goldBorder}` }}>
                    <div style={{ fontSize: 9.5, textTransform: "uppercase", color: "#fde68a" }}>{plain ? "Natural Strength" : "Gift Mastery"}</div>
                    <strong style={{ color: C.text }}>{sp.gk[1]}</strong>
                  </div>
                  <div style={{ padding: "5px 7px", borderRadius: 7, backgroundColor: C.indigoSoft, border: "1px solid rgba(129,140,248,0.45)" }}>
                    <div style={{ fontSize: 9.5, textTransform: "uppercase", color: "#c7d2fe" }}>{plain ? "Peak State" : "High Expression"}</div>
                    <strong style={{ color: C.text }}>{sp.gk[2]}</strong>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={(e: MouseEvent<HTMLButtonElement>) => toggleGk(groupKey + "-" + sp.sphere + "-" + sp.gate, e.currentTarget)}
                style={{ cursor: "pointer", alignSelf: "flex-start", padding: "6px 10px", borderRadius: 999, backgroundColor: C.goldSoft, border: "1px solid " + C.goldBorder, color: C.gold, fontSize: 12, fontWeight: 700 }}
              >
                {gkInline[groupKey + "-" + sp.sphere + "-" + sp.gate] ? "Hide Shadow · Gift · Siddhi ▲" : "Shadow · Gift · Siddhi — More Info ▸"}
              </button>
              {gkInline[groupKey + "-" + sp.sphere + "-" + sp.gate] && (<div><button type="button" data-testid="inline-back" onClick={(e: MouseEvent<HTMLButtonElement>) => toggleGk(groupKey + "-" + sp.sphere + "-" + sp.gate, e.currentTarget)} style={backBtnStyle}>← Back</button><div style={{ marginTop: 8 }}>{renderGateSpectrumDetail(sp.gate)}</div></div>)}

              {/* Connecting Pathway */}
              {sp.pathwayNext && (
                <div style={{ fontSize: 11.5, color: "#c7d2fe", fontStyle: "italic" }}>
                  ↳ {sp.pathwayNext}
                </div>
              )}

              {/* Interactive Expandable Gate Opening Windows */}
              <div style={{ paddingTop: 8, borderTop: `1px solid ${C.border}`, display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ fontSize: 10.5, textTransform: "uppercase", color: C.cyan, fontWeight: 700 }}>
                  2026–2027 Gate Openings (Tap any window for meaning & best move)
                </div>
                {sp.windows.slice(0, 5).map((w, idx) => {
                  const winKey = `${groupKey}-${sp.sphere}-${idx}-${w.planet}-${w.gate}`;
                  const isOpen = expandedWinKey === winKey;
                  const pm = PLANET_MEANINGS[w.planet] || PLANET_MEANINGS.Sun;
                  const isMars43 = w.planet === "Mars" && w.gate === 4 && activePerson.isMe;
                  return (
                    <div key={winKey} style={{ borderRadius: 8, backgroundColor: C.bgCard, border: `1px solid ${w.status === "LIVE NOW" ? "rgba(74, 222, 128, 0.4)" : isOpen ? C.cyanBorder : C.border}`, overflow: "hidden" }}>
                      <button
                        type="button"
                        onClick={(e: MouseEvent<HTMLButtonElement>) => {
                          const opening = !isOpen;
                          const card = e.currentTarget.parentElement as HTMLElement | null;
                          setExpandedWinKey(isOpen ? "" : winKey);
                          if (opening && card && typeof window !== "undefined") window.requestAnimationFrame(() => window.requestAnimationFrame(() => scrollElToTop(card)));
                        }}
                        style={{
                          width: "100%",
                          cursor: "pointer",
                          textAlign: "left",
                          background: "transparent",
                          border: "none",
                          padding: "7px 9px",
                          color: C.text,
                          display: "flex",
                          flexDirection: "column",
                          gap: 3,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap", fontSize: 11.5 }}>
                            <span style={{ fontSize: 10, fontWeight: 700, padding: "1px 6px", borderRadius: 999, backgroundColor: w.status === "LIVE NOW" ? C.greenSoft : w.status === "OPENS SOON" ? C.cyanSoft : C.goldSoft, color: w.status === "LIVE NOW" ? C.green : w.status === "OPENS SOON" ? C.cyan : C.gold }}>
                              {w.status}
                            </span>
                            <span style={{ fontSize: 10, fontWeight: 600, padding: "1px 6px", borderRadius: 999, backgroundColor: w.openType === "SPLIT BRIDGE" ? C.indigoSoft : w.openType === "ELECTROMAGNETIC" ? C.goldSoft : "rgba(148,163,184,0.14)", color: w.openType === "SPLIT BRIDGE" ? "#c7d2fe" : w.openType === "ELECTROMAGNETIC" ? C.gold : C.textMuted }}>
{plain
                                ? w.openType === "SPLIT BRIDGE"
                                  ? "Missing Puzzle Piece Clicks In"
                                  : w.openType === "ELECTROMAGNETIC"
                                  ? "Temporary Spark / Full Circuit"
                                  : "Spotlight on Your Trait"
                                : w.openType}
                            </span>
                            <strong>{w.planet}{isMars43 ? " Rx → Direct 4.3" : ""}</strong>
                          </div>
                          <span style={{ fontSize: 10.5, color: C.textMuted }}>{w.duration} {isOpen ? "▲" : "▼"}</span>
                        </div>
                        <div style={{ fontSize: 11, fontFamily: monoStack, color: C.gold }}>
                          Opens {w.openCT} → Closes {w.closeCT}
                        </div>
                      </button>
                      {isOpen && (
                        <div style={{ padding: "8px 10px 10px", borderTop: `1px solid ${C.border}`, fontSize: 12, lineHeight: 1.5, display: "flex", flexDirection: "column", gap: 5, backgroundColor: "rgba(7,9,19,0.55)" }}>
                          <div style={{ color: C.text }}>{w.openExplain}</div>
                          <div style={{ color: C.textMuted }}>
                            <strong style={{ color: C.cyan }}>What {w.planet} Does:</strong> {pm.role}
                          </div>
                          <div style={{ color: "#86efac" }}>
                            <strong>Best Move While Open:</strong> {isMars43 ? "Refine and polish flagship frameworks in March, then launch or accept invitations right after Mars stations direct Apr 1, 2027 at 9:08 AM CT." : pm.bestMove}
                          </div>
                          <div style={{ color: "#fda4af" }}>
                            <strong>Watch-Out While Open:</strong> {pm.watchOut}
                          </div>
                          <button type="button" data-testid="inline-back" onClick={() => setExpandedWinKey("")} style={{ ...backBtnStyle, marginTop: 4, alignSelf: "flex-start" }}>← Back</button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );

          return (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {/* Collapsible Plain-English Guide: What Sequencing & Gate Openings Mean */}
              <div style={{ ...cardStyle, borderColor: C.goldBorder }}>
                <button
                  type="button"
                  onClick={() => setGuideOpen((v) => !v)}
                  style={{ width: "100%", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", background: "transparent", border: "none", padding: 0, color: C.gold, fontSize: 14.5, fontWeight: 700 }}
                >
                  <span>📖 What Sequencing & Gate Openings Actually Mean (Plain-English Guide)</span>
                  <span style={{ fontSize: 12 }}>{guideOpen ? "Hide ▲" : "Show ▼"}</span>
                </button>
                {guideOpen && (
                  <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 10, fontSize: 13, lineHeight: 1.55 }}>
                    <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 10 }}>
                      <div style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 10, padding: 11 }}>
                        <strong style={{ color: C.gold }}>1. What is a Sequence?</strong>
                        <div style={{ color: C.textMuted, marginTop: 4 }}>
                          A sequence is a step-by-step chain of gates in your chart that unlock in order—like turning keys in a lock. <strong style={{ color: C.text }}>Activation</strong> = your outer mission & grounding; <strong style={{ color: C.text }}>Venus</strong> = how you love, bond & heal emotional patterns; <strong style={{ color: C.text }}>64 Gates Talent Sequence</strong> = how your natural gifts turn into repeatable real-world results.
                        </div>
                      </div>
                      <div style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 10, padding: 11 }}>
                        <strong style={{ color: C.cyan }}>2. What is a Gate Opening?</strong>
                        <div style={{ color: C.textMuted, marginTop: 4 }}>
                          When a moving planet in the sky enters one of your gates (or its opposite partner gate across a channel), that gate "switches on" at high volume from its exact <strong style={{ color: C.text }}>Opens (CT)</strong> time until its <strong style={{ color: C.text }}>Closes (CT)</strong> time. Tap any window below to see what that planet does and your best move while it's open.
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)", gap: 9 }}>
                      {([
                        ["direct", plain ? "● Spotlight on Your Trait" : "● DIRECT HIT (Amplifier)", "A planet enters a gate you already have → turns the volume up on that exact sphere's Shadow → Gift lesson.", "If Saturn sits on one of your sequence gates, that sphere's lesson gets louder until Saturn leaves. Tap the matching row under Live Open Right Now or Opening Next for the gate's full reading.", C.green, "rgba(148,163,184,0.08)", C.border],
                        ["em", plain ? "⚡ Temporary Spark / Full Circuit" : "⚡ ELECTROMAGNETIC (Temporary Superpower)", "A planet enters the opposite gate of your hanging gate → temporarily completes a full Channel and lights up any open center on the other end!", "You have one end of a channel, and the sky supplies the other end for a while. The spark lasts only for that planet's window.", C.gold, C.goldSoft, C.goldBorder],
                        ["bridge", plain ? "🌉 Missing Puzzle Piece Clicks In" : "🌉 SPLIT BRIDGE (Sudden Clarity / Click)", "A planet enters a bridging gate (a missing gate that joins this chart's separate defined islands) → temporarily connects two separate defined islands into one unified flow!", "A split chart can feel like two separate circuits until a transit, or another person, supplies the missing bridge.", "#c7d2fe", C.indigoSoft, "rgba(129,140,248,0.45)"],
                      ] as [string, string, string, string, string, string, string][]).map(([id, title, body, extra, color, bg, border]) => {
                        const open = legendOpen === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={(e: MouseEvent<HTMLButtonElement>) => {
                              const opening = !open;
                              const card = e.currentTarget as HTMLElement | null;
                              setLegendOpen(open ? "" : id);
                              if (opening && card && typeof window !== "undefined") window.requestAnimationFrame(() => window.requestAnimationFrame(() => scrollElToTop(card)));
                            }}
                            aria-expanded={open}
                            style={{ cursor: "pointer", textAlign: "left", backgroundColor: bg, border: "1px solid " + border, borderRadius: 9, padding: 10, fontSize: 12, color: C.text, minHeight: 44 }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                              <strong style={{ color }}>{title}</strong>
                              <span style={{ color: C.gold, fontSize: 11, whiteSpace: "nowrap" }}>{open ? "Hide ▾" : "Tap ▸"}</span>
                            </div>
                            <div style={{ color: C.textMuted, marginTop: 3 }}>{body}</div>
                            {open && <div style={{ color: C.text, marginTop: 6 }}>{extra}</div>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Top Strip: Now Open & Opening Next */}
              <div style={{ ...cardStyle, borderColor: C.cyanBorder }}>
                <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: C.cyan, fontWeight: 600 }}>
                  {activePerson.name}'s Sequence Gate Openings · Live Now & Opening Next (Central Time)
                </div>
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 12, marginTop: 10 }}>
                  <div style={{ backgroundColor: "rgba(74, 222, 128, 0.08)", border: "1px solid rgba(74, 222, 128, 0.35)", borderRadius: 10, padding: 11 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: C.green, textTransform: "uppercase", marginBottom: 6 }}>
                      ● Live Open Right Now ({todayCT})
                    </div>
                    {liveNow.length === 0 ? (
                      <div style={{ fontSize: 12.5, color: C.textMuted }}>None of {activePerson.name}'s sequence gates are directly occupied today — see Opening Next.</div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {liveNow.map(({ sp, w, spheres }, i) => renderStripRow(sp, w, "live-" + i + "-" + sp.sphere + "-" + w.planet + "-" + w.gate, true, spheres))}
                      </div>
                    )}
                  </div>
                  <div style={{ backgroundColor: C.cyanSoft, border: `1px solid ${C.cyanBorder}`, borderRadius: 10, padding: 11 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: C.cyan, textTransform: "uppercase", marginBottom: 6 }}>
                      → Opening Next (Exact CT)
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      {openingNext.length === 0 ? (
                        <div style={{ fontSize: 12.5, color: C.textMuted }}>No later sequence-gate opening is scheduled in this timeline.</div>
                      ) : openingNext.map(({ sp, w, spheres }, i) => renderStripRow(sp, w, "next-" + i + "-" + sp.sphere + "-" + w.planet + "-" + w.gate, false, spheres))}
                    </div>
                  </div>
                </div>
              </div>

              {/* 1. Activation Sequence */}
              <div style={cardStyle}>
                <h3 style={{ margin: "0 0 4px", fontSize: 16, color: C.gold }}>{plain ? "Core Life Purpose Path" : "Gate Spectrum Activation Sequence (Outer Mission & Grounding)"}</h3>
                <div style={{ fontSize: 12.5, color: C.textMuted, marginBottom: 11 }}>
                  Follow the chain: Life's Work → Challenge → Evolution → Breakthrough → Radiance → Core Stability → Purpose.
                </div>
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(2, 1fr)", gap: 11 }}>
                  {activationSeq.map((sp) => renderSphereCard(sp, C.gold, "act"))}
                </div>
              </div>

              {/* 2. Venus Sequence */}
              <div style={cardStyle}>
                <h3 style={{ margin: "0 0 4px", fontSize: 16, color: C.rose }}>{plain ? "Relationships & Heart Patterns" : "Gate Spectrum Venus Sequence (Relationships, Bonding & Emotional Healing)"}</h3>
                <div style={{ fontSize: 12.5, color: C.textMuted, marginBottom: 11 }}>
                  Follow the chain: Attraction (Karma) → IQ (Mental Clarity) → EQ (Emotional Healing) → SQ (Core Love & Safety).
                </div>
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(2, 1fr)", gap: 11 }}>
                  {venusSeq.map((sp) => renderSphereCard(sp, C.rose, "ven"))}
                </div>
              </div>

              {/* 3. 64 Gates Talent Sequence */}
              <div style={cardStyle}>
                <h3 style={{ margin: "0 0 4px", fontSize: 16, color: C.indigo }}>{plain ? "How You Make Money & Stand Out" : "64 Gates Talent Sequence (How Natural Gifts Turn Into Real-World Results)"}</h3>
                <div style={{ fontSize: 12.5, color: C.textMuted, marginBottom: 11 }}>
                  Follow the 4-step flow: Hands-On Testing → Authentic Rapport → Clear Framework → Solid Repeatable System.
                </div>
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(2, 1fr)", gap: 11 }}>
                  {talentSeq.map((sp) => renderSphereCard(sp, "#c7d2fe", "tal"))}
                </div>
              </div>
            </div>
          );
        })()}

        {/* TAB 5: FAMILY / GROUP PATTERNS (ALL 25 MEMBERS) */}
        {activeTab === "family" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={cardStyle}>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <div style={{ fontSize: 15, fontWeight: 600 }}>
                  Select Family & Circle Members ({familyStats.count} / {allPeople.length} selected)
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <input
                    type="text"
                    value={familySearch}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setFamilySearch(e.target.value)}
                    placeholder="Filter names..."
                    style={{ padding: "5px 10px", borderRadius: 8, backgroundColor: C.bgDeep, border: `1px solid ${C.borderStrong}`, color: C.text, fontSize: 12.5 }}
                  />
                  <button type="button" onClick={() => setSelectedFamilyIds(allPeople.map((p) => p.id))} style={{ cursor: "pointer", padding: "5px 10px", borderRadius: 8, backgroundColor: C.goldSoft, border: `1px solid ${C.goldBorder}`, color: C.gold, fontSize: 12 }}>Select All ({allPeople.length})</button>
                  <button type="button" onClick={() => setSelectedFamilyIds([])} style={{ cursor: "pointer", padding: "5px 10px", borderRadius: 8, backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, color: C.textMuted, fontSize: 12 }}>Clear</button>
                </div>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, maxHeight: 150, overflowY: "auto" }}>
                {allPeople
                  .filter((p) => !familySearch.trim() || p.name.toLowerCase().includes(familySearch.trim().toLowerCase()))
                  .map((p) => {
                    const checked = selectedFamilyIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          setSelectedFamilyIds((prev) =>
                            prev.includes(p.id) ? prev.filter((x) => x !== p.id) : [...prev, p.id]
                          )
                        }
                        style={{
                          cursor: "pointer",
                          padding: "5px 10px",
                          borderRadius: 999,
                          fontSize: 12,
                          backgroundColor: checked ? C.indigoSoft : C.bgDeep,
                          border: `1px solid ${checked ? C.indigo : C.border}`,
                          color: checked ? C.text : C.textDim,
                        }}
                      >
                        {checked ? "✓ " : ""}{p.name}
                      </button>
                    );
                  })}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)", gap: 12 }}>
              <div style={cardStyle}>
                <h3 style={{ margin: "0 0 10px", fontSize: 14.5 }}>Type Distribution</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {familyStats.typeCounts.map(([t, n]) => (
                    <div key={t}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 3 }}>
                        <span>{t}</span>
                        <strong style={{ fontFamily: monoStack }}>{n}</strong>
                      </div>
                      <div style={{ height: 7, borderRadius: 99, backgroundColor: "rgba(148,163,184,0.14)" }}>
                        <div style={{ height: 7, borderRadius: 99, width: `${familyStats.count ? (n / familyStats.count) * 100 : 0}%`, backgroundColor: C.gold }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={cardStyle}>
                <h3 style={{ margin: "0 0 10px", fontSize: 14.5 }}>Authority Distribution</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {familyStats.authCounts.map(([a, n]) => (
                    <div key={a}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 3 }}>
                        <span>{a}</span>
                        <strong style={{ fontFamily: monoStack }}>{n}</strong>
                      </div>
                      <div style={{ height: 7, borderRadius: 99, backgroundColor: "rgba(148,163,184,0.14)" }}>
                        <div style={{ height: 7, borderRadius: 99, width: `${familyStats.count ? (n / familyStats.count) * 100 : 0}%`, backgroundColor: C.rose }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={cardStyle}>
                <h3 style={{ margin: "0 0 10px", fontSize: 14.5 }}>Shared Center Definition</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {CENTERS.map((c) => {
                    const n = familyStats.centerDefCounts[c.id] || 0;
                    return (
                      <div key={c.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                        <span>{c.name64} ({c.nameHD})</span>
                        <span style={{ fontFamily: monoStack, color: n > familyStats.count / 2 ? C.gold : C.textMuted }}>
                          {n}/{familyStats.count} defined
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 12 }}>
              <div style={cardStyle}>
                <h3 style={{ margin: "0 0 10px", fontSize: 14.5 }}>Most Repeated Gates in Group</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                  {familyStats.topGates.map((g) => (
                    <div key={g.gate} style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12.5 }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <strong style={{ color: C.gold }}>Gate {g.gate} · {GATE_DICT[g.gate]?.[0]}</strong>
                        <span style={{ fontFamily: monoStack, color: C.cyan }}>{g.names.length} members</span>
                      </div>
                      <div style={{ fontSize: 11.5, color: C.textMuted, marginTop: 3 }}>{g.names.join(", ")}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={cardStyle}>
                <h3 style={{ margin: "0 0 10px", fontSize: 14.5 }}>Top Electromagnetic Pairs (Click to Compare)</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                  {familyStats.emPairs.map((pair, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setCompareAId(pair.a.id);
                        setCompareBId(pair.b.id);
                        setCompareFromFamily(true);
                        setActiveTab("compare");
                        scrollTop();
                      }}
                      style={{
                        cursor: "pointer",
                        textAlign: "left",
                        backgroundColor: C.bgDeep,
                        border: `1px solid ${C.borderStrong}`,
                        borderRadius: 8,
                        padding: "8px 10px",
                        color: C.text,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                        <strong>{pair.a.name} ⚡ {pair.b.name}</strong>
                        <span style={{ fontFamily: monoStack, color: C.gold }}>{pair.channels.length} EM</span>
                      </div>
                      <div style={{ fontSize: 11.5, color: C.textMuted, marginTop: 2 }}>{pair.channels.join(" · ")}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: 2026-2027 TRANSIT TIMELINE & STAGES OF LIFE */}
        {(activeTab === "sequences" || activeTab === "transits") && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={cardStyle}>
              <div style={{ fontSize: 11, textTransform: "uppercase", color: C.cyan }}>{activePerson.name}'s 2026–2027 Headline Transit Windows (America/Chicago CT)</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
                {(activePerson.isMe ? TRANSIT_TIMELINE.headlines : headlinesFor(activePerson)).map((h: string, i: number) => (
                  <div key={i} style={{ backgroundColor: C.bgDeep, border: `1px solid ${h.includes("Mars retrograde") || h.includes("Uranus") ? C.cyanBorder : C.border}`, borderRadius: 9, padding: "10px 12px", fontSize: 13, lineHeight: 1.5 }}>
                    {h}
                  </div>
                ))}
              </div>
            </div>

            <div style={cardStyle}>
              <div style={{ fontSize: 11, textTransform: "uppercase", color: C.gold, marginBottom: 8 }}>{activePerson.isMe ? "Stages of Life (2022–2075) · Now: Dec 2026 (1 Saturn Maturity)" : "Stages of Life · " + activePerson.name + " · Now: Dec 2026 (" + currentStageLabel(stagesFor(activePerson)) + ")" + (PERSON_DEEP[activePerson.id] ? "" : " · approximate from birth date")}</div>
              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(5, 1fr)", gap: 9 }}>
                {stagesFor(activePerson).map((s: any, idx: number) => {
                  const list = stagesFor(activePerson);
                  const passed = list.filter((q: any) => q.date <= "2026-12-26");
                  const isNow = activePerson.isMe ? idx === 0 : (passed.length > 0 && s.date === passed[passed.length - 1].date);
                  const note = activePerson.isMe
                    ? s.note
                    : (s.label || s.stage) + " (age " + s.age + ")" + (s.approx ? ", approximate" : "") + (isNow ? ". Current stage in Dec 2026." : ".");
                  return (
                  <div key={s.date + s.stage} style={{ backgroundColor: isNow ? C.cyanSoft : C.bgDeep, border: `1px solid ${isNow ? C.cyanBorder : C.border}`, borderRadius: 10, padding: 11 }}>
                    <div style={{ fontFamily: monoStack, fontSize: 11.5, color: isNow ? C.cyan : C.textDim }}>{s.date}</div>
                    <div style={{ fontSize: 15.5, fontWeight: 600, marginTop: 3 }}>{s.stage}</div>
                    <div style={{ fontSize: 11.5, color: C.gold }}>{s.cycle}</div>
                    <div style={{ fontSize: 12, color: C.textMuted, marginTop: 5, lineHeight: 1.4 }}>{note}</div>
                  </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* FULL 2026-2027 GATE OPENING TIMELINE */}
        {(activeTab === "sequences" || activeTab === "transits") && (() => {
          const planets = ["All", ...Array.from(new Set(GATE_OPENINGS_2026_2027.map((w) => w[0])))];
          const mine = new Set(activePerson.allGates);
          const rows = GATE_OPENINGS_2026_2027.filter((w) => {
            if (timelinePlanet !== "All" && w[0] !== timelinePlanet) return false;
            if (timelineScope === "Mine" && !mine.has(w[1])) return false;
            if (timelineScope === "Live" && w[4] !== 1) return false;
            return true;
          });
          const visible = rows.slice(0, timelineShown);
          return (
            <div style={{ ...cardStyle, marginTop: 14 }}>
              <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: C.cyan, fontWeight: 700 }}>
                2026–2027 Live Gate Opening & Transit Timeline
              </div>
              <h3 style={{ margin: "5px 0 6px", fontSize: 17 }}>
                All {GATE_OPENINGS_2026_2027.length} exact opening and closing windows (Central Time)
              </h3>
              <div style={{ fontSize: 12.5, color: C.textMuted, lineHeight: 1.5, marginBottom: 10 }}>
                {plain
                  ? "Each row is a stretch of time when a moving planet turns one gate on. Tap a row for what that planet is doing, the best move, and what to watch out for."
                  : "Every gate ingress from Dec 25, 2026 through Dec 31, 2027, with the planet's role, Best Move, and Watch-Out."}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                {planets.map((pl) => (
                  <button
                    key={pl}
                    type="button"
                    onClick={() => { setTimelinePlanet(pl); setTimelineShown(24); }}
                    style={{
                      cursor: "pointer",
                      padding: "5px 10px",
                      borderRadius: 999,
                      fontSize: 12,
                      backgroundColor: timelinePlanet === pl ? C.cyanSoft : C.bgDeep,
                      border: `1px solid ${timelinePlanet === pl ? C.cyanBorder : C.border}`,
                      color: timelinePlanet === pl ? C.cyan : C.textMuted,
                    }}
                  >
                    {pl}
                  </button>
                ))}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
                {([["All", "All windows"], ["Mine", `${activePerson.name}'s gates`], ["Live", "Open now"]] as [string, string][]).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => { setTimelineScope(id); setTimelineShown(24); }}
                    style={{
                      cursor: "pointer",
                      padding: "5px 10px",
                      borderRadius: 999,
                      fontSize: 12,
                      backgroundColor: timelineScope === id ? C.goldSoft : C.bgDeep,
                      border: `1px solid ${timelineScope === id ? C.goldBorder : C.border}`,
                      color: timelineScope === id ? C.gold : C.textMuted,
                    }}
                  >
                    {label}
                  </button>
                ))}
                <span style={{ fontSize: 12, color: C.textDim, alignSelf: "center" }}>{rows.length} shown of {GATE_OPENINGS_2026_2027.length}</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                {visible.map((w, i) => {
                  const key = `${w[0]}-${w[1]}-${w[2]}-${i}`;
                  const open = expandedWinKey === `tl-${key}`;
                  const meaning = PLANET_MEANINGS[w[0]];
                  const gd = GATE_DICT[w[1]];
                  const startedBefore = w[4] === 1;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={(e: MouseEvent<HTMLButtonElement>) => {
                        const opening = !open;
                        const card = e.currentTarget as HTMLElement | null;
                        setExpandedWinKey(open ? "" : `tl-${key}`);
                        if (opening && card && typeof window !== "undefined") window.requestAnimationFrame(() => window.requestAnimationFrame(() => scrollElToTop(card)));
                      }}
                      style={{ cursor: "pointer", textAlign: "left", backgroundColor: C.bgDeep, border: `1px solid ${startedBefore ? "rgba(74, 222, 128, 0.45)" : mine.has(w[1]) ? C.goldBorder : C.border}`, borderRadius: 9, padding: "9px 11px", color: C.text }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", fontSize: 13 }}>
                        <strong>{w[0]} · Gate {w[1]}{gd ? ` · ${gd[1]}` : ""}{mine.has(w[1]) ? " · yours" : ""}</strong>
                        <span style={{ fontFamily: monoStack, fontSize: 11.5, color: startedBefore ? C.green : C.gold }}>{startedBefore ? "LIVE NOW" : ""}</span>
                      </div>
                      <div style={{ fontFamily: monoStack, fontSize: 11.5, color: C.textMuted, marginTop: 3 }}>
                        Opens {startedBefore ? "Already open" : w[2]} → Closes {w[5] === 1 ? "Through Dec 31, 2027+" : w[3]}
                      </div>
                      {open && meaning && (
                        <div style={{ marginTop: 8, fontSize: 12.5, lineHeight: 1.5, color: C.textMuted }}>
                          <div><strong style={{ color: C.cyan }}>Planet role:</strong> {meaning.role}</div>
                          <div style={{ color: "#86efac", marginTop: 3 }}><strong>Best Move:</strong> {meaning.bestMove}</div>
                          <div style={{ color: "#fda4af", marginTop: 3 }}><strong>Watch-Out:</strong> {meaning.watchOut}</div>
                          <span role="button" data-testid="inline-back" onClick={(e) => { e.stopPropagation(); setExpandedWinKey(""); }} style={{ ...backBtnStyle, display: "inline-flex", alignItems: "center", marginTop: 8 }}>← Back</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
              {timelineShown < rows.length && (
                <button
                  type="button"
                  onClick={() => setTimelineShown((n) => Math.min(rows.length, n + 40))}
                  style={{ cursor: "pointer", marginTop: 10, padding: "8px 14px", borderRadius: 999, backgroundColor: C.goldSoft, border: `1px solid ${C.goldBorder}`, color: C.gold, fontWeight: 700, fontSize: 13 }}
                >
                  Show more windows ({rows.length - timelineShown} left)
                </button>
              )}
              {timelineShown < rows.length && (
                <button
                  type="button"
                  onClick={() => setTimelineShown(rows.length)}
                  style={{ cursor: "pointer", marginTop: 10, marginLeft: 8, padding: "8px 14px", borderRadius: 999, backgroundColor: C.bgDeep, border: `1px solid ${C.borderStrong}`, color: C.text, fontWeight: 600, fontSize: 13 }}
                >
                  Show all {rows.length}
                </button>
              )}
            </div>
          );
        })()}

        {/* GO DEEPER: ASTROLOGY */}
        {activeTab === "bodygraph" && (
          <div style={{ ...cardStyle, marginTop: 14 }}>
            <button
              type="button"
              onClick={() => setDeepOpen((v) => ({ ...v, astro: !v.astro }))}
              style={{ width: "100%", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, background: "transparent", border: "none", padding: 0, color: C.text, textAlign: "left" }}
            >
              <span>
                <span style={{ display: "block", fontSize: 15, fontWeight: 700, color: C.gold }}>Astrology Placements</span>
                <span style={{ display: "block", fontSize: 12.5, color: C.textMuted, marginTop: 3 }}>Tropical natal placements with 64 Gates links, plus the sidereal reference.</span>
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, flex: "0 0 auto" }}>
                <span style={{ fontSize: 11, fontFamily: monoStack, color: C.gold, border: `1px solid ${C.goldBorder}`, borderRadius: 999, padding: "2px 8px" }}>{activePerson.isMe ? CORE_DATA.astrology.tropical.length + CORE_DATA.astrology.sidereal.length : PERSON_DEEP[activePerson.id] ? PERSON_DEEP[activePerson.id].tropical.length + PERSON_DEEP[activePerson.id].sidereal.length : 2}</span>
                <span style={{ color: C.gold, fontSize: 12 }}>{deepOpen.astro ? "Hide ▲" : "Open ▼"}</span>
              </span>
            </button>
            {deepOpen.astro && (
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1.5fr 0.85fr", gap: 14, marginTop: 14 }}>
            <div style={cardStyle}>
              <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>{activePerson.isMe ? "Tropical Natal Placements ↔ 64 Gates" : activePerson.name + "'s Tropical Natal Placements ↔ 64 Gates"}</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                {(activePerson.isMe
                  ? CORE_DATA.astrology.tropical
                  : PERSON_DEEP[activePerson.id]
                    ? PERSON_DEEP[activePerson.id].tropical.map((pair: string[]) => {
                        const pt = pair[0];
                        const row = (activePerson.planets || []).find((pl: any) => pl[0] === pt);
                        const link = row
                          ? "Personality " + pt + " Gate " + row[2] + " · Design " + pt + " Gate " + row[1]
                          : pt.indexOf("Ascendant") === 0
                            ? activePerson.typeHD + " · " + activePerson.profile + " · rising sign sets the chart orientation"
                            : pt.indexOf("Midheaven") === 0
                              ? "Career direction · Cross " + activePerson.cross
                              : "";
                        return { pt, deg: pair[1], link };
                      })
                    : [
                        { pt: "Sun", deg: activePerson.sunSign, link: "From the saved birth date." },
                        { pt: "Moon", deg: activePerson.moonSign, link: "Full tropical and sidereal placements for " + activePerson.name + " need the exact birth time and birth place." },
                      ]
                ).map((r: any) => (
                  <div key={r.pt} style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 9, padding: "9px 11px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                      <strong>{r.pt}</strong>
                      <span style={{ fontFamily: monoStack, color: C.gold }}>{r.deg}</span>
                    </div>
                    <div style={{ fontSize: 12, color: C.textMuted, marginTop: 3 }}>{r.link}</div>
                  </div>
                ))}
              </div>
            </div>
            <div style={cardStyle}>
              <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>Sidereal (Vedic) Reference</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                {(activePerson.isMe ? CORE_DATA.astrology.sidereal : PERSON_DEEP[activePerson.id] ? PERSON_DEEP[activePerson.id].sidereal.map((pair: string[]) => ({ pt: pair[0], deg: pair[1] })) : [{ pt: "Sidereal reference", deg: "Needs exact birth time and place for " + activePerson.name }]).map((s: any) => (
                  <div key={s.pt} style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px", borderRadius: 8, backgroundColor: C.bgDeep, border: `1px solid ${C.border}`, fontSize: 13 }}>
                    <span style={{ color: C.textMuted }}>{s.pt}</span>
                    <span style={{ fontFamily: monoStack, color: C.indigo, fontWeight: 600 }}>{s.deg}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
            )}
          </div>
        )}

        {/* Destiny Matrix promoted to top-level Destiny Matrix tab */}

        {/* GUIDED STORY FOOTER */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 22, paddingTop: 16, borderTop: `1px solid ${C.border}` }}>
          {activeTab === "sequences" || activeTab === "transits" ? (
            <button type="button" onClick={() => goStep("bodygraph")} style={{ cursor: "pointer", padding: "10px 14px", borderRadius: 999, backgroundColor: C.bgCard, border: `1px solid ${C.borderStrong}`, color: C.text, fontWeight: 600, fontSize: 13 }}>← 1. Chart</button>
          ) : activeTab === "compare" ? (
            <button type="button" onClick={() => goStep("sequences")} style={{ cursor: "pointer", padding: "10px 14px", borderRadius: 999, backgroundColor: C.bgCard, border: `1px solid ${C.borderStrong}`, color: C.text, fontWeight: 600, fontSize: 13 }}>← 2. Path & Timing</button>
          ) : activeTab === "family" ? (
            <button type="button" onClick={() => goStep("compare")} style={{ cursor: "pointer", padding: "10px 14px", borderRadius: 999, backgroundColor: C.bgCard, border: `1px solid ${C.borderStrong}`, color: C.text, fontWeight: 600, fontSize: 13 }}>← 3. Compare</button>
          ) : <span />}
          {activeTab === "bodygraph" || activeTab === "core" || activeTab === "phs" || activeTab === "astrology" ? (
            <button type="button" onClick={() => goStep("sequences")} style={{ cursor: "pointer", padding: "10px 16px", borderRadius: 999, backgroundColor: C.gold, border: `1px solid ${C.gold}`, color: "#070913", fontWeight: 700, fontSize: 13 }}>Next: 2. Path & Timing →</button>
          ) : activeTab === "sequences" || activeTab === "transits" ? (
            <button type="button" onClick={() => goStep("compare")} style={{ cursor: "pointer", padding: "10px 16px", borderRadius: 999, backgroundColor: C.gold, border: `1px solid ${C.gold}`, color: "#070913", fontWeight: 700, fontSize: 13 }}>Next: 3. Compare →</button>
          ) : activeTab === "compare" ? (
            <button type="button" onClick={() => goStep("bodygraph")} style={{ cursor: "pointer", padding: "10px 16px", borderRadius: 999, backgroundColor: C.gold, border: `1px solid ${C.gold}`, color: "#070913", fontWeight: 700, fontSize: 13 }}>Back to Chart ↑</button>
          ) : (
            <button type="button" onClick={() => goStep("bodygraph")} style={{ cursor: "pointer", padding: "10px 16px", borderRadius: 999, backgroundColor: C.gold, border: `1px solid ${C.gold}`, color: "#070913", fontWeight: 700, fontSize: 13 }}>Back to 1. Chart ↑</button>
          )}
        </div>
        </div>
        );
}
