// Deep Astrology Interpretation Library — Core Profiles & Composer
// Interpretive content only; does not alter any astronomical or chart calculation.

export type DeepAspectType = "Conjunction" | "Sextile" | "Square" | "Trine" | "Opposition" | "Quincunx";
export type RelLensType = "general" | "romantic" | "family" | "friend" | "work";

export interface PlanetProfile {
  id: string;
  label: string;
  short: string;
  pro: string;
  coreDrive: string;
  healthy: string;
  shadow: string;
  seeksInOthers: string;
  lifeAreas: string;
  gives: string;
  wants: string;
  natalTip: string;
  synastryTip: string;
}

export interface SignProfile {
  element: "Fire" | "Earth" | "Air" | "Water";
  modality: "Cardinal" | "Fixed" | "Mutable";
  style: string;
  strength: string;
  edge: string;
}

export interface HouseProfile {
  area: string;
  tone: string;
  everyday: string;
}

export interface AspectDynamicProfile {
  plainLabel: string;
  toneKind: "blend" | "polarity" | "flow" | "friction" | "opportunity" | "adjust";
  mechanism: string;
  proMechanism: string;
  atBest: string;
  whenOff: string;
  tryThis: string;
}

export interface PairReadingEntry {
  summarySoft: string;
  summaryHard: string;
  summaryConj: string;
  interactionSoft: string;
  interactionHard: string;
  interactionConj: string;
  aFeelsB: string;
  bFeelsA: string;
  playsOutSynastry: string;
  playsOutNatal: string;
  atBest: string;
  whenOff: string;
  tryThis: string;
}

export interface DeepReadingResult {
  summary: string;
  orbBadge: string;
  orbColor: string;
  orbExplain: string;
  energies: string;
  interaction: string;
  playsOut: string;
  atBest: string;
  whenOff: string;
  tryThis: string;
}

export interface PlacementReadingResult {
  summary: string;
  drive: string;
  tropicalNote: string;
  vedicNote: string;
  atBest: string;
  whenOff: string;
  tryThis: string;
}

export const PLANET_PROFILES: Record<string, PlanetProfile> = {
  Sun: {
    id: "Sun",
    label: "Sun",
    short: "core self, vitality & pride",
    pro: "vitality, conscious identity, ego-direction, and creative will",
    coreDrive: "to feel alive, recognized for who you genuinely are, and proud of what you build",
    healthy: "warm, generous, self-assured, and able to lift the people around it without keeping score",
    shadow: "defensive pride, performing for approval, or dimming yourself so nobody feels threatened",
    seeksInOthers: "genuine admiration, warmth, and someone who celebrates your growth instead of competing with it",
    lifeAreas: "identity, confidence, leadership, creative expression, and life direction",
    gives: "warmth, clarity of purpose, and a steady sense of presence",
    wants: "to feel genuinely seen, respected, and cheered on",
    natalTip: "Notice where you feel most energized and unforced—that is usually where your Sun is doing its best work.",
    synastryTip: "Name what you admire in each other out loud; Sun contacts thrive on real recognition rather than quiet assumptions.",
  },
  Moon: {
    id: "Moon",
    label: "Moon",
    short: "emotional safety, instincts & home",
    pro: "instinctive feelings, nervous-system comfort, memory, and attachment habits",
    coreDrive: "to feel emotionally safe, understood without having to perform, and truly at home",
    healthy: "attuned, nurturing, honest about feelings, and able to soothe both self and others",
    shadow: "moodiness, retreating into a shell, clinging for reassurance, or reacting from old hurt before checking the facts",
    seeksInOthers: "emotional reliability, tenderness, and a safe place to drop the armor at the end of the day",
    lifeAreas: "home life, family rhythms, daily comfort, sleep, food, and intimate trust",
    gives: "emotional attunement, loyalty, and the feeling of being cared for",
    wants: "emotional safety, gentleness, and a steady rhythm it can count on",
    natalTip: "Check in with your body and mood before making big calls—your Moon often registers the truth before your mind catches up.",
    synastryTip: "When tension rises, validate the feeling first and problem-solve second; Moon contacts soften the moment someone feels heard.",
  },
  Mercury: {
    id: "Mercury",
    label: "Mercury",
    short: "mind, voice & everyday thinking",
    pro: "cognition, speech, listening style, curiosity, and how information is processed",
    coreDrive: "to make sense of things, connect the dots, and be understood clearly",
    healthy: "curious, articulate, witty, adaptable, and able to translate messy feelings into clear words",
    shadow: "overthinking, nitpicking, interrupting, or talking around a feeling instead of naming it",
    seeksInOthers: "mental stimulation, humor, good banter, and someone who actually listens",
    lifeAreas: "conversation, texting, planning, learning, sibling ties, errands, and work coordination",
    gives: "curiosity, fresh ideas, and a lively back-and-forth",
    wants: "to talk things through openly and feel mentally met",
    natalTip: "Write messy thoughts down or talk them out aloud—your Mercury untangles knots fastest when ideas leave your head.",
    synastryTip: "Spell out expectations plainly instead of assuming the other person read between the lines.",
  },
  Venus: {
    id: "Venus",
    label: "Venus",
    short: "affection, taste, pleasure & values",
    pro: "love language, attraction, aesthetics, harmony, money values, and receptivity",
    coreDrive: "to give and receive affection, enjoy life's beauty, and live in alignment with what you value",
    healthy: "gracious, magnetic, affectionate, appreciative, and discerning about quality and fairness",
    shadow: "people-pleasing, avoiding needed conflict to keep things pleasant, or equating self-worth with being liked",
    seeksInOthers: "sweetness, mutual effort, shared taste, and feeling chosen rather than taken for granted",
    lifeAreas: "romance, aesthetics, gift-giving, spending habits, social warmth, and creative style",
    gives: "affection, charm, softness, and an eye for what makes life enjoyable",
    wants: "appreciation, reciprocity, and unhurried time to enjoy each other",
    natalTip: "Honor what genuinely delights you instead of settling for what merely looks good on paper.",
    synastryTip: "Keep small rituals of affection alive—Venus contacts run on tangible warmth, compliments, and shared enjoyment.",
  },
  Mars: {
    id: "Mars",
    label: "Mars",
    short: "drive, desire, courage & boundaries",
    pro: "willpower, physical energy, sexual drive, assertion, anger, and initiative",
    coreDrive: "to go after what you want directly, protect your boundaries, and feel strong in action",
    healthy: "brave, decisive, passionate, protective, and energized by a clear challenge",
    shadow: "impatience, snapping under pressure, turning minor friction into a turf war, or bottling anger until it bursts",
    seeksInOthers: "honesty, backbone, chemistry, and someone who meets your energy instead of going passive-aggressive",
    lifeAreas: "ambition, physical vitality, desire, conflict style, initiative, and solo drive",
    gives: "momentum, heat, courage, and a push to stop stalling",
    wants: "directness, room to act, and an outlet worthy of its energy",
    natalTip: "Give your Mars a real physical or creative target every week so unused drive does not turn into irritability.",
    synastryTip: "Channel Mars friction into a shared project, workout, or clear goal rather than letting it leak into petty arguments.",
  },
  Jupiter: {
    id: "Jupiter",
    label: "Jupiter",
    short: "growth, faith, luck & bigger horizons",
    pro: "expansion, optimism, wisdom, generosity, travel, and belief systems",
    coreDrive: "to keep growing, find meaning in the big picture, and live with room to breathe",
    healthy: "generous, encouraging, funny, open-minded, and able to spot opportunity where others see walls",
    shadow: "overpromising, dodging boring details, preaching, or chasing the next big thing before finishing the last",
    seeksInOthers: "enthusiasm, honesty, humor, and someone who widens your world rather than shrinking it",
    lifeAreas: "travel, learning, publishing, mentoring, luck, long-range plans, and generosity",
    gives: "optimism, encouragement, and the feeling that more is possible",
    wants: "freedom to explore, mutual faith, and room to dream big",
    natalTip: "Pair your biggest Jupiter ideas with one small concrete deadline so enthusiasm turns into real results.",
    synastryTip: "Enjoy the lift you give each other, and double-check budgets, calendars, and practical limits before saying yes to everything.",
  },
  Saturn: {
    id: "Saturn",
    label: "Saturn",
    short: "commitment, structure & earned mastery",
    pro: "responsibility, boundaries, time, realism, endurance, and long-term craft",
    coreDrive: "to build something solid that lasts and earn quiet self-respect through follow-through",
    healthy: "dependable, grounded, loyal, patient, and willing to do the unglamorous work that creates real security",
    shadow: "harsh self-criticism, bracing for disappointment, micromanaging, or mistaking coldness for strength",
    seeksInOthers: "consistency, integrity, kept promises, and someone who shows up when things are not glamorous",
    lifeAreas: "career longevity, long-term commitments, money discipline, boundaries, and legacy",
    gives: "stability, realism, staying power, and follow-through",
    wants: "reliability, respect for boundaries, and actions that match words",
    natalTip: "Measure progress over months instead of days—Saturn rewards steady repetition far more than sudden bursts.",
    synastryTip: "Keep agreements crystal clear and balance practical standards with warmth so accountability never feels like scolding.",
  },
  Uranus: {
    id: "Uranus",
    label: "Uranus",
    short: "freedom, originality & sudden breakthroughs",
    pro: "individuation, disruption, invention, lightning insights, and autonomy",
    coreDrive: "to stay true to your own wiring, break out of stale ruts, and keep life awake",
    healthy: "inventive, refreshingly honest, future-minded, and able to see a smarter way when everyone else is stuck",
    shadow: "restlessness, pulling away right when things get predictable, or rebelling just to prove nobody owns you",
    seeksInOthers: "intellectual spark, respect for independence, and freedom to evolve without guilt",
    lifeAreas: "technology, originality, friendships, sudden pivots, and personal freedom",
    gives: "fresh air, excitement, originality, and breakthroughs out of old habits",
    wants: "breathing room, honesty, and permission to do things differently",
    natalTip: "Build regular novelty and autonomy into your routine on purpose so you do not blow up good things just to feel free.",
    synastryTip: "Give each other plenty of space to have separate interests—Uranus stays much closer when it never feels caged.",
  },
  Neptune: {
    id: "Neptune",
    label: "Neptune",
    short: "imagination, empathy & spiritual longing",
    pro: "intuition, artistry, compassion, transcendence, glamour, and porous boundaries",
    coreDrive: "to feel deeply connected to something soulful, poetic, and bigger than everyday logistics",
    healthy: "compassionate, imaginative, intuitive, forgiving, and able to bring magic and gentleness into the room",
    shadow: "rose-colored glasses, foggy boundaries, dodging awkward truths, or rescuing someone instead of seeing them clearly",
    seeksInOthers: "soulfulness, kindness, creative resonance, and gentle emotional depth",
    lifeAreas: "art, music, dreams, spirituality, healing, film, and quiet intuition",
    gives: "inspiration, tenderness, empathy, and an almost telepathic softness",
    wants: "gentleness, creative or spiritual closeness, and freedom from harsh judgment",
    natalTip: "Let your intuition lead the vision, then verify the practical details on paper before committing.",
    synastryTip: "Stay honest about small realities—bills, schedules, boundaries—so the dreaminess stays sweet instead of turning foggy.",
  },
  Pluto: {
    id: "Pluto",
    label: "Pluto",
    short: "depth, truth, power & transformation",
    pro: "psychological intensity, regeneration, hidden motives, shadow work, and resilience",
    coreDrive: "to get to the real truth underneath polite surfaces and come out stronger on the other side",
    healthy: "courageously honest, fiercely loyal, perceptive, and capable of deep emotional renewal",
    shadow: "control struggles, jealousy, testing loyalty silently, or holding onto grievances long after the moment passed",
    seeksInOthers: "emotional courage, total honesty, and someone who does not flinch when life gets real",
    lifeAreas: "deep intimacy, shared finances, crisis resilience, psychology, and major life reinventions",
    gives: "unflinching honesty, magnetism, and the nerve to transform what is stuck",
    wants: "real trust, emotional depth, and zero fake politeness",
    natalTip: "Ask what you are trying to control when intensity spikes—letting go of the grip usually gives you back your real power.",
    synastryTip: "Say the honest thing plainly instead of testing each other; Pluto bonds deepen when power is shared rather than guarded.",
  },
  Nodes: {
    id: "Nodes",
    label: "North Node",
    short: "growth edge & future direction",
    pro: "the North Lunar Node (Rahu): evolutionary stretch, unfamiliar territory, and life direction",
    coreDrive: "to stretch beyond old autopilot habits into the life you are still growing into",
    healthy: "courageous, curious about the unfamiliar, and pulled toward experiences that genuinely expand your future",
    shadow: "feeling awkward or hungry in this area, or overdoing it out of urgency before finding your footing",
    seeksInOthers: "people who wake up your potential and nudge you forward rather than keeping you small",
    lifeAreas: "calling, turning-point relationships, life chapters, and purposeful risk",
    gives: "a sense of destiny, momentum, and forward pull",
    wants: "encouragement to step into unfamiliar growth without being pulled back into old ruts",
    natalTip: "Expect North Node territory to feel slightly uncomfortable at first—that awkwardness is usually a sign you are stretching in the right direction.",
    synastryTip: "Notice how this connection nudges you toward your future self; support each other's evolution rather than clinging to who you used to be.",
  },
  SouthNode: {
    id: "SouthNode",
    label: "South Node",
    short: "innate habits, past comfort & release",
    pro: "the South Lunar Node (Ketu): ingrained skill, familiar instinct, and patterns ready to mature",
    coreDrive: "to honor hard-won instincts without getting trapped in loops you have already outgrown",
    healthy: "naturally skilled, calm under pressure, and wise enough to share old gifts without hiding inside them",
    shadow: "falling back on stale autopilot when stressed, or feeling drained by dynamics that feel weirdly familiar",
    seeksInOthers: "instant recognition—people who feel like you have known them forever, for better or for worse",
    lifeAreas: "innate talents, family habits, old comfort zones, and conscious release",
    gives: "instant familiarity, quiet mastery, and an uncanny sense of 'I already know you'",
    wants: "to be appreciated for its wisdom while still being allowed to move forward",
    natalTip: "Use your South Node talents as a foundation, not a hiding place—ask what habit feels easy only because it is old.",
    synastryTip: "Enjoy the instant ease between you, and check in periodically to make sure you are still growing forward together instead of repeating old scripts.",
  },
  Chiron: {
    id: "Chiron",
    label: "Chiron",
    short: "tender wound & healing wisdom",
    pro: "the wounded healer: chronic sensitivity, empathy forged through experience, and mentoring gift",
    coreDrive: "to turn a sore, tender place into self-compassion and genuine wisdom that helps others",
    healthy: "deeply empathetic, wise, non-judgmental, and able to hold space for imperfection with grace",
    shadow: "flinching from old rejection, over-explaining yourself, or trying to fix everyone else so your own ache stays quiet",
    seeksInOthers: "gentleness, patience, and someone who does not weaponize your vulnerabilities",
    lifeAreas: "healing, mentoring, self-acceptance, sensitivity, and breaking old cycles",
    gives: "rare compassion, insight, and the safety to be human",
    wants: "kindness around sensitive spots and honesty without cruelty",
    natalTip: "Treat your Chiron area with patience rather than perfectionism—you do not have to erase a scar for it to become strength.",
    synastryTip: "Tread gently when a sore spot gets bumped; naming 'that hit an old nerve' turns a sting into real closeness.",
  },
  Lilith: {
    id: "Lilith",
    label: "Lilith (True)",
    short: "untamed truth, autonomy & raw magnetism",
    pro: "Black Moon Lilith (True): instinctual sovereignty, taboo honesty, and refusal to shrink",
    coreDrive: "to belong to yourself completely and refuse roles that ask you to smile while silencing your truth",
    healthy: "magnetic, unapologetically real, fiercely intuitive, and allergic to fake dynamics",
    shadow: "bristling before anyone actually tries to box you in, nursing quiet resentment, or swinging between intense allure and sharp distance",
    seeksInOthers: "someone strong enough to love your unedited self without trying to tame, shame, or manage you",
    lifeAreas: "personal sovereignty, raw desire, creative edge, boundaries, and speaking unspoken truths",
    gives: "electric honesty, primal magnetism, and permission to stop pretending",
    wants: "respect for your autonomy and a partner or friend who is not intimidated by your full voice",
    natalTip: "Pay attention to what makes you quietly bristle—Lilith usually points right to a boundary you need to honor out loud.",
    synastryTip: "Give each other room to be unfiltered; Lilith contacts turn magnetic instead of volatile when neither person tries to control the other.",
  },
  Juno: {
    id: "Juno",
    label: "Juno",
    short: "commitment, loyalty & equal partnership",
    pro: "asteroid Juno: long-term partnership contract, fairness, devotion, and what you need to stay",
    coreDrive: "to build a true partnership of equals where loyalty, respect, and emotional investment go both ways",
    healthy: "devoted, fair-minded, protective of the bond, and willing to show up for the long haul",
    shadow: "quiet scorekeeping, jealousy when effort feels one-sided, or staying tense when commitment feels vague",
    seeksInOthers: "real follow-through, loyalty you can feel in daily life, and a partner who treats you as an equal teammate",
    lifeAreas: "marriage and long-term partnership, shared agreements, fidelity, fairness, and business alliances",
    gives: "devotion, 'we are in this together' energy, and a clear radar for fairness",
    wants: "reciprocity, loyalty, and knowing where you truly stand",
    natalTip: "Be honest about your non-negotiables in partnership—Juno does not thrive on vague 'let's just see' arrangements.",
    synastryTip: "Talk openly about what fairness and loyalty look like in everyday life; Juno relaxes and shines when both people feel equally chosen.",
  },
  Eros: {
    id: "Eros",
    label: "Eros",
    short: "erotic spark, longing & creative fire",
    pro: "asteroid Eros: passionate desire, chemistry, creative obsession, and what turns you on mentally and physically",
    coreDrive: "to feel electric, captivated, and fully awake through passion, desire, and creative alchemy",
    healthy: "alive, playful, deeply passionate, and able to turn spark into both romance and creative momentum",
    shadow: "chasing intensity for its own sake, getting restless when routine sets in, or confusing adrenaline with intimacy",
    seeksInOthers: "chemistry that wakes up both body and mind, playful tension, and enthusiastic desire",
    lifeAreas: "romantic chemistry, sensuality, artistic passion, infatuation, and creative flow",
    gives: "spark, heat, playfulness, and a vivid sense of aliveness",
    wants: "enthusiasm, undivided attention, and room for passion to stay alive",
    natalTip: "Feed your Eros through creative projects and sensory pleasure too, not just romance—it is fuel for feeling alive.",
    synastryTip: "Protect playful, unhurried time together; Eros cools down under endless logistics and lights right back up with curiosity and novelty.",
  },
  ASC: {
    id: "ASC",
    label: "Ascendant",
    short: "first impression, presence & life approach",
    pro: "the Ascendant (Rising Sign): outward presence, physical vitality, and how you meet new rooms",
    coreDrive: "to move through the world authentically and let your outer life match who you are inside",
    healthy: "natural, magnetic, grounded in your own skin, and immediately readable to others",
    shadow: "feeling boxed in by first impressions or over-managing how you come across",
    seeksInOthers: "people who see past the surface while genuinely enjoying your natural energy and style",
    lifeAreas: "appearance, vibe, first meetings, personal brand, and daily approach to life",
    gives: "immediate presence, visibility, and a clear personal signature",
    wants: "to feel welcomed as you walk in the door, without having to shrink or perform",
    natalTip: "Lean into your Rising sign's natural pace when starting anything new—it is your built-in doorway into the world.",
    synastryTip: "Contacts to the Ascendant are felt right away in person; notice how your body language and energy shift the moment you are in the same room.",
  },
  MC: {
    id: "MC",
    label: "Midheaven",
    short: "calling, reputation & public path",
    pro: "the Midheaven (MC): career direction, public visibility, legacy, and what you become known for",
    coreDrive: "to do work that matters, stand behind your name, and build a reputation you are proud of",
    healthy: "purposeful, visible, respected, and aligned with a path that actually fits your talents",
    shadow: "tying all self-worth to public status or worrying too much about what outsiders think",
    seeksInOthers: "allies who respect your ambition and cheer for your public wins instead of resenting them",
    lifeAreas: "career, public reputation, leadership, portfolio, and long-term calling",
    gives: "direction, credibility, and a push to step into visibility",
    wants: "respect for your ambitions and backing when you put your work into the world",
    natalTip: "Build your public work around what you want to be known for five years from now, not just what gets quick applause today.",
    synastryTip: "Contacts to the Midheaven often feel like a boost to confidence and career momentum—back each other's public goals out loud.",
  },
};

export const SIGN_PROFILES: Record<string, SignProfile> = {
  Aries: { element: "Fire", modality: "Cardinal", style: "direct, fast-moving, and willing to go first", strength: "courage and honesty without games", edge: "impatience or reacting before thinking it through" },
  Taurus: { element: "Earth", modality: "Fixed", style: "steady, sensual, and grounded in what feels real", strength: "loyalty, patience, and follow-through", edge: "digging in its heels when change is needed" },
  Gemini: { element: "Air", modality: "Mutable", style: "curious, quick-witted, and always connecting ideas", strength: "adaptability, humor, and lively conversation", edge: "scattering energy or talking around deeper feelings" },
  Cancer: { element: "Water", modality: "Cardinal", style: "protective, intuitive, and deeply tuned to emotional climate", strength: "devotion, memory, and creating real warmth", edge: "pulling into a shell instead of saying what hurt" },
  Leo: { element: "Fire", modality: "Fixed", style: "warm, expressive, proud, and wholehearted", strength: "generosity, creativity, and loyal presence", edge: "taking slights personally or needing applause to feel secure" },
  Virgo: { element: "Earth", modality: "Mutable", style: "observant, practical, and devoted to getting the details right", strength: "care expressed through real help and craftsmanship", edge: "over-analyzing or criticizing when anxious" },
  Libra: { element: "Air", modality: "Cardinal", style: "relational, fair-minded, and attuned to harmony and beauty", strength: "grace, diplomacy, and seeing both sides", edge: "delaying a hard truth just to keep the peace" },
  Scorpio: { element: "Water", modality: "Fixed", style: "all-in, perceptive, private, and loyal to the bone", strength: "emotional courage, depth, and seeing straight through pretense", edge: "guarding vulnerability or holding onto quiet suspicion" },
  Sagittarius: { element: "Fire", modality: "Mutable", style: "candid, adventurous, big-picture, and hungry for meaning", strength: "optimism, humor, and refreshing honesty", edge: "bluntness or getting restless with routine" },
  Capricorn: { element: "Earth", modality: "Cardinal", style: "composed, strategic, resilient, and built for the long game", strength: "dependability, self-mastery, and tangible results", edge: "carrying too much alone or keeping emotions buttoned up" },
  Aquarius: { element: "Air", modality: "Fixed", style: "independent, original, observant, and allergic to fake rules", strength: "clear perspective, loyalty to truth, and inventive thinking", edge: "detaching emotionally when things get messy" },
  Pisces: { element: "Water", modality: "Mutable", style: "imaginative, porous, tender, and guided by intuition", strength: "empathy, artistry, and quiet spiritual depth", edge: "blurring boundaries or avoiding uncomfortable facts" },
};

export const HOUSE_PROFILES: Record<number, HouseProfile> = {
  1: { area: "identity & personal presence", tone: "front-and-center in how you walk into a room", everyday: "first impressions, personal style, confidence, and how you initiate things" },
  2: { area: "money, self-worth & stability", tone: "tied to what feels solid, earned, and genuinely valuable", everyday: "income, spending habits, material comfort, and knowing what you are worth" },
  3: { area: "communication, mind & daily rhythm", tone: "woven into everyday talk, curiosity, and local life", everyday: "conversations, texting, learning, siblings, and how you explain ideas" },
  4: { area: "home, roots & private life", tone: "felt deepest behind closed doors and with family", everyday: "your living space, emotional roots, family patterns, and how you recharge" },
  5: { area: "romance, creativity & joy", tone: "playful, expressive, and eager to create or fall in love", everyday: "dating, artistic projects, kids, hobbies, and taking creative risks" },
  6: { area: "daily work, routines & well-being", tone: "shown through habits, craft, and how you show up every day", everyday: "schedules, work ethic, health routines, and practical service" },
  7: { area: "one-on-one partnerships", tone: "activated most vividly through close partners and mirrors", everyday: "romantic partnership, business collaborators, agreements, and mutual fairness" },
  8: { area: "deep trust, intimacy & shared resources", tone: "intense, private, and transformative beneath the surface", everyday: "emotional vulnerability, joint finances, big transitions, and psychology" },
  9: { area: "vision, travel & higher meaning", tone: "pulled toward wider horizons, belief, and big-picture growth", everyday: "travel, study, publishing, philosophy, and stepping outside your hometown lens" },
  10: { area: "career, calling & public reputation", tone: "visible to the outside world and tied to long-term achievement", everyday: "career path, leadership, portfolio, and what people recognize you for" },
  11: { area: "community, friendships & future hopes", tone: "energized by allies, audiences, and what you are building next", everyday: "friend groups, networks, collaborations, and long-range dreams" },
  12: { area: "inner world, rest & the unseen", tone: "quiet, intuitive, and often working behind the scenes", everyday: "solitude, dreams, spiritual life, subconscious habits, and private recovery" },
};

export const ASPECT_DYNAMICS: Record<DeepAspectType, AspectDynamicProfile> = {
  Conjunction: {
    plainLabel: "Strong Blend",
    toneKind: "blend",
    mechanism: "These two energies sit right on top of each other and fuse into one louder signal—whenever one wakes up, the other automatically comes along for the ride.",
    proMechanism: "Conjunction (0°): direct fusion and mutual amplification; neither body operates in isolation.",
    atBest: "Unmistakable chemistry, shared focus, and the feeling of being immediately 'on the same wavelength' in this area.",
    whenOff: "So much overlap that it is hard to get perspective—if one person gets triggered, both feel it at full volume.",
    tryThis: "Pause and ask which part of the reaction is yours and which part is the other energy amplifying it.",
  },
  Opposition: {
    plainLabel: "Tug-of-War",
    toneKind: "polarity",
    mechanism: "These two energies stand directly across from each other like mirrors. Each holds a piece the other needs, creating magnetic pull alongside an instinct to lean too far to one side.",
    proMechanism: "Opposition (180°): polarity and projection; awareness grows through balancing both ends of the axis.",
    atBest: "Complementary strengths—what one side misses, the other spots, creating a fuller picture together than either has alone.",
    whenOff: "Flipping into 'me vs. you' or swinging between extremes instead of letting both needs be valid at the same time.",
    tryThis: "Treat the other side as useful information rather than an opponent; ask what a fair middle ground looks like today.",
  },
  Trine: {
    plainLabel: "Natural Flow",
    toneKind: "flow",
    mechanism: "These two energies move in the same element and reinforce each other with almost zero friction—like a current that carries you forward without forcing it.",
    proMechanism: "Trine (120°): same-element harmonic flow; effortless cooperation and natural talent.",
    atBest: "Easy trust, natural rhythm, and a part of life or the relationship that feels restorative instead of heavy.",
    whenOff: "Coasting on how easy it feels—taking the good part for granted or coasting past small issues because things usually smooth over.",
    tryThis: "Use this easy channel on purpose when other areas feel tense; it is a built-in strength you can lean on.",
  },
  Square: {
    plainLabel: "Push to Grow",
    toneKind: "friction",
    mechanism: "These two energies cross at a sharp 90° angle, creating productive friction. Neither wants to yield quietly, which is exactly why this contact pushes real action and growth.",
    proMechanism: "Square (90°): dynamic tension between incompatible modalities; catalyzes concrete action and maturity.",
    atBest: "High momentum, honesty, and breakthroughs—you sharpen each other instead of letting stale habits sit untouched.",
    whenOff: "Repeated power struggles, snapping out of impatience, or feeling like you are speaking different tempos on the same issue.",
    tryThis: "Name the tension plainly before it boils over, then turn the energy into one concrete next step instead of debating who is right.",
  },
  Sextile: {
    plainLabel: "Helpful Boost",
    toneKind: "opportunity",
    mechanism: "These two energies sit at a friendly 60° angle—an open door that works wonderfully once someone chooses to walk through it, though it stays quiet if nobody initiates.",
    proMechanism: "Sextile (60°): cooperative, opportunity-based aspect that rewards active engagement and dialogue.",
    atBest: "Playful teamwork, quick problem-solving, and a feeling that small gestures go a surprisingly long way.",
    whenOff: "Leaving real potential on the table because life gets busy and neither side takes the small first step to activate it.",
    tryThis: "Initiate one small, concrete move in this area—a check-in, a plan, or a playful gesture—and watch how quickly it opens up.",
  },
  Quincunx: {
    plainLabel: "Awkward Adjustment",
    toneKind: "adjust",
    mechanism: "These two energies share neither element nor modality, so they do not automatically 'get' each other—they ask for small, ongoing adjustments rather than one dramatic fix.",
    proMechanism: "Quincunx (150°): inconjunct tension requiring continual recalibration and creative compromise.",
    atBest: "Unexpected versatility and empathy—learning how to bridge two very different needs makes you both more flexible.",
    whenOff: "A nagging sense of mistiming or talking slightly past each other until you slow down and translate what each side actually means.",
    tryThis: "Do not expect instant autopilot here; check in, adjust the plan in small increments, and give both sides a little grace.",
  },
};

export function orbStrengthInfo(orb: number, isSynastry: boolean): { label: string; plain: string; color: string; explain: string } {
  const o = orb.toFixed(2) + "°";
  if (orb < 0.5) {
    return {
      label: "Ultra-Exact · Core Signature",
      plain: isSynastry ? "Ultra-exact — a core signature between you" : "Ultra-exact — a core signature in your chart",
      color: "#F5B73B",
      explain: isSynastry
        ? "At " + o + ", this is razor-tight—one of the loudest, most unmistakable themes you feel whenever you are together."
        : "At " + o + ", this is razor-tight—a headline pattern in your chart that shows up across many chapters of life.",
    };
  }
  if (orb <= 1.5) {
    return {
      label: "Very Strong",
      plain: "Very strong",
      color: "#FBBF24",
      explain: isSynastry
        ? "At " + o + ", this sits right near exact, so you are likely to feel it clearly in day-to-day moments, not just rare occasions."
        : "At " + o + ", this sits very close to exact, making it one of the strongest influences shaping how you operate.",
    };
  }
  if (orb <= 3.0) {
    return {
      label: "Clearly Felt",
      plain: "Clearly felt",
      color: "#5CE1E6",
      explain: isSynastry
        ? "At " + o + ", this is clearly active—a reliable theme that colors how you connect and shows up whenever these topics arise."
        : "At " + o + ", this is clearly felt—a steady pattern you can recognize easily once you know what to look for.",
    };
  }
  return {
    label: "Supporting Theme",
    plain: "Supporting theme",
    color: "#9AAAD4",
    explain: isSynastry
      ? "At " + o + ", this is a wider, subtler background current—quieter day to day, yet noticeable during bigger moments or transits."
      : "At " + o + ", this is a wider background current—gentler than your tighter aspects, often waking up during specific life chapters or transits.",
  };
}

export function getPlanetProfile(id: string): PlanetProfile {
  return PLANET_PROFILES[id] ?? {
    id,
    label: id,
    short: id.toLowerCase() + " energy",
    pro: id + " significations",
    coreDrive: "to express " + id + " themes honestly and purposefully",
    healthy: "clear, grounded, and constructive",
    shadow: "reactive or out of balance when rushed",
    seeksInOthers: "mutual respect and clear communication",
    lifeAreas: "personal growth and relationship dynamics",
    gives: "distinctive " + id + " energy",
    wants: "space to be understood clearly",
    natalTip: "Notice when " + id + " themes surface in your week and give them intentional room.",
    synastryTip: "Talk plainly about how these themes feel from each side instead of guessing.",
  };
}

export function extractSignName(str?: string): string | null {
  if (!str) return null;
  for (const s of Object.keys(SIGN_PROFILES)) {
    if (str.includes(s)) return s;
  }
  return null;
}

export function hashIdx(key: string, mod: number): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % mod;
}
