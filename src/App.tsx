import { preloadable } from "./preloadable";
import { useGrokTheme, useState, useEffect, useRef, useCallback, useMemo, type MouseEvent, type CSSProperties, type ChangeEvent } from "./grok-canvas";
import { type PersonHD, type PersonProfile, type SystemId, type DmSubTab, type TabId, type TopAstroState, type TopAstroCommand, type TopAstroAction, type Selection, type Pick3D, type AuraNow, type CompareLens, PEOPLE_25, type ViewMode, BIRTH_CITY_PRESETS, getHistoricalUtcOffset, computeCustomPersonHD, type ChannelMeta, CHANNELS, getChannelCoords, type SelectionKind, C, CENTERS, PLAIN_CENTER_SHORT, type FamilyRole, createPersonFromBirthData, GATES_ENRICHED, GATE_DICT, REL_TIMING_2026_2027, DM_ARCANA, liveTransitGatesNow, gateCenterMap, type AuraVoice, CENTER_FREQ, auraPlay, PLAIN_TYPE, INITIAL_PEOPLE, hdIdToAstroId, astroIdToHdId } from "./core";
import { Suspense, lazy } from "react";
import { ViewBoundary, ViewLoading } from "./ViewLoading";

export default function App() {
  const grokTheme = useGrokTheme();
  const [customPeople, setCustomPeople] = useState<PersonHD[]>([]);
  const [customAstroPeople, setCustomAstroPeople] = useState<PersonProfile[]>([]);
  const [newCityIdx, setNewCityIdx] = useState<number>(0);
  const [activePersonId, setActivePersonId] = useState<string>("sample-a");
  const [peopleDrawerOpen, setPeopleDrawerOpen] = useState<boolean>(false);
  const [peopleSearch, setPeopleSearch] = useState<string>("");
  const [roleFilter, setRoleFilter] = useState<string>("All");
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newName, setNewName] = useState<string>("");
  const [newDate, setNewDate] = useState<string>("1995-06-15");
  const [newTime, setNewTime] = useState<string>("12:00");
  const [newRole, setNewRole] = useState<string>("Family");

  const [activeSystem, setActiveSystem] = useState<SystemId>("birthchart");
  const [ngFeature, setNgFeature] = useState<"vision" | "calendar" | null>(null);
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.getElementById("root");
    if (!root) return;
    let raf = 0;
    const apply = () => {
      raf = 0;
      root.querySelectorAll<HTMLElement>("div, span, strong, h1, h2, h3, p, button").forEach((el) => {
        if (el.childElementCount > 0 || el.hasAttribute("data-ng-heading")) return;
        const size = parseFloat(window.getComputedStyle(el).fontSize || "0");
        const txt = (el.textContent || "").trim();
        if (size >= 19 && txt.length > 1 && txt.length < 90) el.setAttribute("data-ng-heading", "1");
      });
    };
    const schedule = () => { if (!raf) raf = window.requestAnimationFrame(apply); };
    apply();
    const mo = new MutationObserver(schedule);
    mo.observe(root, { childList: true, subtree: true, characterData: true });
    return () => { mo.disconnect(); if (raf) window.cancelAnimationFrame(raf); };
  }, []);
  const [dmSubTab, setDmSubTab] = useState<DmSubTab>("matrix");
  const [activeTab, setActiveTab] = useState<TabId>("bodygraph");
  const topNavRef = useRef<HTMLDivElement | null>(null);
  const [astroNav, setAstroNav] = useState<TopAstroState>({ system: "birthchart", step: 2, view: "wheel", relocation: false, film: false });
  const [astroCommand, setAstroCommand] = useState<TopAstroCommand | null>(null);
  const astroSeq = useRef<number>(0);
  const reportAstroNav = useCallback((state: TopAstroState) => {
    setAstroNav((prev: TopAstroState) =>
      prev.system === state.system && prev.step === state.step && prev.view === state.view && prev.relocation === state.relocation && prev.film === state.film
        ? prev
        : state
    );
  }, []);
  const scrollNavigationTop = () => {
    if (typeof window === "undefined") return;
    window.requestAnimationFrame(() => {
      const el = topNavRef.current;
      if (el) {
        let node: HTMLElement | null = el.parentElement;
        while (node && node !== document.body && node !== document.documentElement) {
          const oy = window.getComputedStyle(node).overflowY;
          if ((oy === "auto" || oy === "scroll") && node.scrollHeight > node.clientHeight + 2) node.scrollTop = 0;
          node = node.parentElement;
        }
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  };
  const sendAstroNav = (action: TopAstroAction) => {
    astroSeq.current += 1;
    setAstroCommand({ seq: astroSeq.current, action });
  };
  const switchSystem = (sys: SystemId) => {
    setNgFeature(null);
    setPeopleDrawerOpen(false);
    setShowAddForm(false);
    if (sys !== activeSystem) {
      setAstroCommand(null);
      if (sys === "birthchart" || sys === "astrocartography") {
        setAstroNav({ system: sys, step: sys === "birthchart" ? 2 : 1, view: sys === "birthchart" ? "wheel" : "globe", relocation: false, film: false });
      }
      if (sys === "destiny") setDmSubTab("matrix");
      if (sys === "humandesign") setActiveTab("bodygraph");
    }
    setActiveSystem(sys);
    scrollNavigationTop();
  };
  const goDmStep = (sub: DmSubTab) => {
    setDmSubTab(sub);
    try {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      // ignore
    }
  };
  const [tabBeforeCompare, setTabBeforeCompare] = useState<TabId>("bodygraph");

  const scrollTop = () => {
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goStep = (tab: TabId) => {
    setActiveTab(tab);
    if (tab !== "compare") setCompareFromFamily(false);
    scrollTop();
  };

  const openCompare = () => {
    if (activeTab !== "compare") setTabBeforeCompare(activeTab);
    setCompareFromFamily(false);
    setActiveTab("compare");
  };

  const leaveCompare = () => {
    setActiveTab(tabBeforeCompare === "compare" ? "bodygraph" : tabBeforeCompare);
  };

  const toggleCompare = () => {
    if (activeTab === "compare") leaveCompare();
    else openCompare();
  };
  const [selection, setSelection] = useState<Selection>({ kind: "channel", id: "23-43" });
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(false);
  const [showTransit, setShowTransit] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1);
  const [chartView, setChartView] = useState<"3d" | "2d">("3d");
  const [inspect3d, setInspect3d] = useState<Pick3D | null>(null);
  const [inspect3dHistory, setInspect3dHistory] = useState<Pick3D[]>([]);
  const [selectionHistory, setSelectionHistory] = useState<Selection[]>([]);
  const [selectionTouched, setSelectionTouched] = useState<boolean>(false);
  const [auraNow, setAuraNow] = useState<AuraNow | null>(null);
  const [auraState, setAuraState] = useState<"stopped" | "playing" | "paused">("stopped");
  const [auraVol, setAuraVol] = useState<number>(0.35);
  const [auraBinaural, setAuraBinaural] = useState<boolean>(false);
  const [isMobile, setIsMobile] = useState<boolean>(() => typeof window !== "undefined" && window.innerWidth < 860);

  // Compare 2 state
  const [compareAId, setCompareAId] = useState<string>("sample-a");
  useEffect(() => {
    setCompareAId(activePersonId);
    setCompareBId((prev: string) => (prev === activePersonId ? (activePersonId === "sample-b" ? "sample-a" : "sample-b") : prev));
  }, [activePersonId]);
  const [compareBId, setCompareBId] = useState<string>("sample-b");
  const [compareLens, setCompareLens] = useState<CompareLens>("General");

  // Family / Group state
  const [selectedFamilyIds, setSelectedFamilyIds] = useState<string[]>(() => PEOPLE_25.map((p) => p.id));
  const [familySearch, setFamilySearch] = useState<string>("");
  const [guideOpen, setGuideOpen] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<ViewMode>("plain");
  const plain = viewMode === "plain";
  const [expandedWinKey, setExpandedWinKey] = useState<string>("");
  const [stripOpenKey, setStripOpenKey] = useState<string>("");
  const [legendOpen, setLegendOpen] = useState<string>("");
  const [deepOpen, setDeepOpen] = useState<Record<string, boolean>>({});
  const [compareFromFamily, setCompareFromFamily] = useState<boolean>(false);
  const [timelinePlanet, setTimelinePlanet] = useState<string>("All");
  const [timelineScope, setTimelineScope] = useState<string>("All");
  const [timelineShown, setTimelineShown] = useState<number>(24);
  const [gkInline, setGkInline] = useState<Record<string, boolean>>({});

  // Load saved custom people from localStorage
  useEffect(() => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        const savedMode = window.localStorage.getItem("nocturne_charts_mode_v1");
        if (savedMode === "plain" || savedMode === "pro") setViewMode(savedMode);
        const rawAstro = window.localStorage.getItem("nocturne_charts_astro_custom_v1");
        let loadedAstro: PersonProfile[] = [];
        if (rawAstro) {
          const parsedA = JSON.parse(rawAstro);
          if (Array.isArray(parsedA)) {
            loadedAstro = parsedA;
            setCustomAstroPeople(parsedA);
          }
        }
        const raw = window.localStorage.getItem("nocturne_charts_hd_v1");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            let needsSave = false;
            const migrated = parsed.map((p: PersonHD) => {
              if (p && p.engineVersion === 2 && typeof p.tzOffset === "number") return p;
              needsSave = true;
              const matchAstro = loadedAstro.find((a) => a.id === p.id);
              let resolvedTz = typeof p.tzOffset === "number" ? p.tzOffset : 0;
              let resolvedPlace = p.birthPlace && !p.birthPlace.includes("approx.") ? p.birthPlace : "Custom entry";
              if (matchAstro?.birthLabel) {
                const mTz = matchAstro.birthLabel.match(/UTC([+-]?\d+(?:\.\d+)?)/);
                if (mTz) resolvedTz = parseFloat(mTz[1]);
                const partsLbl = matchAstro.birthLabel.split("·");
                if (partsLbl.length >= 3) resolvedPlace = partsLbl[partsLbl.length - 1].trim();
              }
              const preset = BIRTH_CITY_PRESETS.find((c) => c.label === resolvedPlace);
              if (preset?.tzName) {
                resolvedTz = getHistoricalUtcOffset(preset.tzName, p.birthDate, p.birthTime || "12:00", preset.tz);
              }
              const recomputed = computeCustomPersonHD(p.name, p.birthDate, p.birthTime || "12:00", p.role || "Custom", resolvedTz, resolvedPlace);
              return { ...recomputed, id: p.id, isCustom: true };
            });
            setCustomPeople(migrated);
            if (needsSave) {
              window.localStorage.setItem("nocturne_charts_hd_v1", JSON.stringify(migrated));
            }
          }
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const check = () => {
      if (typeof window !== "undefined") setIsMobile(window.innerWidth < 860);
    };
    check();
    if (typeof window !== "undefined") {
      window.addEventListener("resize", check);
      return () => window.removeEventListener("resize", check);
    }
    return undefined;
  }, []);

  const allPeople = useMemo(() => [...PEOPLE_25, ...customPeople], [customPeople]);
  const activePerson = useMemo(
    () => allPeople.find((p) => p.id === activePersonId) || PEOPLE_25[1],
    [allPeople, activePersonId]
  );

  // Precompute channel drawing coordinates grouped by center pair
  const channelLayout = useMemo(() => {
    const pairMap: Record<string, ChannelMeta[]> = {};
    for (const ch of CHANNELS) {
      const key = [ch.c1, ch.c2].sort().join("--");
      if (!pairMap[key]) pairMap[key] = [];
      pairMap[key].push(ch);
    }
    const coords: Record<string, { x1: number; y1: number; x2: number; y2: number; mx: number; my: number }> = {};
    for (const list of Object.values(pairMap)) {
      list.forEach((ch, i) => {
        coords[ch.id] = getChannelCoords(ch, i, list.length);
      });
    }
    return coords;
  }, []);

  // Gate activation map for active person
  const activeGateMap = useMemo(() => {
    const map: Record<number, { planet: string; side: "Design" | "Personality"; gl: string }[]> = {};
    for (const [planet, dGL, pGL] of activePerson.planets) {
      const dg = Number(dGL.split(".")[0]);
      const pg = Number(pGL.split(".")[0]);
      if (!map[dg]) map[dg] = [];
      map[dg].push({ planet, side: "Design", gl: dGL });
      if (!map[pg]) map[pg] = [];
      map[pg].push({ planet, side: "Personality", gl: pGL });
    }
    return map;
  }, [activePerson]);

  const getGateSide = (g: number): "design" | "personality" | "both" => {
    const list = activeGateMap[g] || [];
    const hasD = list.some((x) => x.side === "Design");
    const hasP = list.some((x) => x.side === "Personality");
    if (hasD && hasP) return "both";
    return hasD ? "design" : "personality";
  };

  const [viewOptionsOpen, setViewOptionsOpen] = useState<boolean>(false);
  const [chartDetailsOpen, setChartDetailsOpen] = useState<Record<string, boolean>>({});

  // Scroll the TOP of a reading into view after React has painted the newly opened content.
  const scrollElToTop = (el: HTMLElement | null) => {
    if (!el || typeof window === "undefined") return;
    el.style.scrollMarginTop = "16px";
    let node: HTMLElement | null = el.parentElement;
    while (node && node !== document.body && node !== document.documentElement) {
      const oy = window.getComputedStyle(node).overflowY;
      if ((oy === "auto" || oy === "scroll") && node.scrollHeight > node.clientHeight + 2) node.scrollTop = 0;
      node = node.parentElement;
    }
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const scrollSelToTop = (selector: string) => {
    if (typeof window === "undefined") return;
    const attempt = (tries: number) => {
      const el = document.querySelector(selector) as HTMLElement | null;
      if (el) scrollElToTop(el);
      else if (tries > 0) window.setTimeout(() => attempt(tries - 1), 60);
    };
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => attempt(4)));
  };
  const scrollFromClick = (e: MouseEvent<HTMLElement>, anchorSelector?: string) => {
    const t = e.currentTarget as HTMLElement | null;
    if (!t) return;
    const card = (anchorSelector ? t.closest(anchorSelector) : null) as HTMLElement | null;
    const target = card || t;
    if (typeof window === "undefined") return;
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => scrollElToTop(target)));
  };
  const reading2dSelector = () => (isMobile ? '[data-testid="reading-2d-mobile"]' : '[data-testid="reading-2d"]');

  const selectItem = (kind: SelectionKind, id: string, fromPanel = false) => {
    const same = selection.kind === kind && selection.id === id;
    if (!same && (selectionTouched || fromPanel)) setSelectionHistory((h) => [...h, selection]);
    setSelectionTouched(true);
    setSelection({ kind, id });
    if (isMobile) setMobileSheetOpen(true);
    scrollSelToTop(reading2dSelector());
  };

  const scrollToChart = () => {
    window.setTimeout(() => {
      const el = document.querySelector('[data-chart-anchor="1"]');
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 30);
  };

  const backSelection = () => {
    if (selectionHistory.length > 0) {
      const prev = selectionHistory[selectionHistory.length - 1];
      setSelectionHistory(selectionHistory.slice(0, -1));
      setSelection(prev);
      scrollSelToTop(reading2dSelector());
      return;
    }
    setSelection({ kind: "channel", id: activePerson.definedChannels[0] || "23-43" });
    setSelectionTouched(false);
    if (isMobile) setMobileSheetOpen(false);
    scrollToChart();
  };

  const displayedInspect3d = (): Pick3D => inspect3d || { kind: "center", id: "identity" };

  const navigateInspect3d = (p: Pick3D) => {
    const cur = displayedInspect3d();
    if (!(cur.kind === p.kind && cur.id === p.id)) setInspect3dHistory((h) => [...h, cur]);
    setInspect3d(p);
    scrollSelToTop('[data-testid="inspector-3d"]');
  };

  const selectInspect3dFromChart = (p: Pick3D) => {
    if (inspect3d && !(inspect3d.kind === p.kind && inspect3d.id === p.id)) setInspect3dHistory((h) => [...h, inspect3d]);
    setInspect3d(p);
    scrollSelToTop('[data-testid="inspector-3d"]');
  };

  const backInspect3d = () => {
    if (inspect3dHistory.length > 0) {
      const prev = inspect3dHistory[inspect3dHistory.length - 1];
      setInspect3dHistory(inspect3dHistory.slice(0, -1));
      setInspect3d(prev);
      scrollSelToTop('[data-testid="inspector-3d"]');
      return;
    }
    setInspect3d(null);
    scrollToChart();
  };

  const backBtnStyle: CSSProperties = {
    cursor: "pointer",
    alignSelf: "flex-start",
    minHeight: 42,
    padding: "9px 16px",
    borderRadius: 999,
    backgroundColor: C.goldSoft,
    border: "1px solid " + C.goldBorder,
    color: C.gold,
    fontWeight: 700,
    fontSize: 14,
  };

  const pickLabel = (p: { kind: string; id: string }): string => {
    if (p.kind === "center") {
      const c = CENTERS.find((x) => x.id === p.id);
      return c ? (plain ? (PLAIN_CENTER_SHORT[c.id] || c.name64) : c.name64) : "Center";
    }
    if (p.kind === "channel") {
      const ch = CHANNELS.find((x) => x.id === p.id);
      return ch ? ch.id + " " + (plain ? ch.name64 : ch.nameHD) : p.id;
    }
    return "Gate " + p.id;
  };

  const renderBackButton = (history: { kind: string; id: string }[], onBack: () => void, testid: string) => {
    const prev = history.length > 0 ? history[history.length - 1] : null;
    return (
      <button type="button" data-testid={testid} onClick={onBack} style={backBtnStyle}>
        {prev ? "← Back to " + pickLabel(prev) : "← Back to Chart"}
      </button>
    );
  };

  const handleAddCustomPerson = () => {
    if (!newName.trim() || !newDate) return;
    const sharedId = "visitor-" + Date.now();
    const city = BIRTH_CITY_PRESETS[newCityIdx] || BIRTH_CITY_PRESETS[0];
    const resolvedTz = getHistoricalUtcOffset(city.tzName, newDate, newTime || "12:00", city.tz);
    const created = { ...computeCustomPersonHD(newName.trim(), newDate, newTime || "12:00", newRole, resolvedTz, city.label), id: sharedId };
    const astroRole: FamilyRole =
      newRole === "Partner" ? "Partner" : newRole === "Friend" ? "Friend" : newRole === "Family" ? "Other" : "Self";
    const createdAstro: PersonProfile = {
      ...createPersonFromBirthData(newName.trim(), newDate, newTime || "12:00", resolvedTz, city.label, city.lat, city.lon, astroRole),
      id: sharedId,
    };
    const next = [...customPeople, created];
    const nextAstro = [...customAstroPeople, createdAstro];
    setCustomPeople(next);
    setCustomAstroPeople(nextAstro);
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem("nocturne_charts_hd_v1", JSON.stringify(next));
        window.localStorage.setItem("nocturne_charts_astro_custom_v1", JSON.stringify(nextAstro));
      }
    } catch {
      // ignore
    }
    setActivePersonId(sharedId);
    setSelectedFamilyIds((prev) => [...prev, sharedId]);
    setNewName("");
    setShowAddForm(false);
    setPeopleDrawerOpen(false);
  };

  // Filtered people for switcher
  const filteredPeople = useMemo(() => {
    const q = peopleSearch.trim().toLowerCase();
    return allPeople.filter((p) => {
      const roleOk = roleFilter === "All" || p.role === roleFilter;
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.typeHD.toLowerCase().includes(q) ||
        p.profile.includes(q) ||
        p.birthDate.includes(q);
      return roleOk && qOk;
    });
  }, [allPeople, peopleSearch, roleFilter]);

  // COMPATIBILITY, SEQUENCES & TIMING COMPUTATION
  const compareResult = useMemo(() => {
    const pA = allPeople.find((p) => p.id === compareAId) || allPeople[1];
    const pB = allPeople.find((p) => p.id === compareBId) || allPeople[0];
    const gatesA = new Set(pA.coreGates);
    const gatesB = new Set(pB.coreGates);
    const chA = new Set(pA.definedChannels);
    const chB = new Set(pB.definedChannels);

    const electromagnetic: ChannelMeta[] = [];
    const companionship: ChannelMeta[] = [];
    const dominance: { ch: ChannelMeta; owner: string }[] = [];
    const compromise: { ch: ChannelMeta; fullOwner: string; partialOwner: string; partialGate: number }[] = [];
    const compositeChannels: string[] = [];
    const compositeCentersSet = new Set<string>();

    for (const ch of CHANNELS) {
      const aHas1 = gatesA.has(ch.g1);
      const aHas2 = gatesA.has(ch.g2);
      const bHas1 = gatesB.has(ch.g1);
      const bHas2 = gatesB.has(ch.g2);
      const aFull = chA.has(ch.id);
      const bFull = chB.has(ch.id);

      if (aFull || bFull || ((aHas1 || bHas1) && (aHas2 || bHas2))) {
        compositeChannels.push(ch.id);
        compositeCentersSet.add(ch.c1);
        compositeCentersSet.add(ch.c2);
      }
      if (aFull && bFull) {
        companionship.push(ch);
      } else if (aFull && !bFull) {
        if (bHas1 || bHas2) compromise.push({ ch, fullOwner: pA.name, partialOwner: pB.name, partialGate: bHas1 ? ch.g1 : ch.g2 });
        else dominance.push({ ch, owner: pA.name });
      } else if (bFull && !aFull) {
        if (aHas1 || aHas2) compromise.push({ ch, fullOwner: pB.name, partialOwner: pA.name, partialGate: aHas1 ? ch.g1 : ch.g2 });
        else dominance.push({ ch, owner: pB.name });
      } else if ((aHas1 && bHas2) || (aHas2 && bHas1)) {
        electromagnetic.push(ch);
      }
    }

    const defCount = compositeCentersSet.size;
    const openCount = 9 - defCount;
    const defLabel =
      defCount === 9
        ? "9–0 Nowhere to Go"
        : defCount === 8
        ? "8–1 Have Some Fun"
        : defCount === 7
        ? "7–2 Work to Do"
        : defCount === 6
        ? "6–3 Better to Be Free"
        : `${defCount}–${openCount} Open & Spacious`;

    const defAdvice =
      defCount === 9
        ? "Self-contained energy bubble — intense mutual focus; intentionally schedule outside social time or solo hobbies so it stays fresh."
        : defCount === 8
        ? "Strong natural glue with one shared open window — use that open center as your shared adventure/curiosity outlet."
        : defCount === 7
        ? "Balanced connection with two open centers — steady teamwork with healthy breathing room when expectations are communicated."
        : defCount === 6
        ? "High independence and spaciousness — thrives when both people keep strong autonomy and choose to come together consciously."
        : "Very open, fluid connection — light, adaptable, and best supported by clear agreements and shared environments.";

    const conditioning = CENTERS.map((c) => {
      const aDef = pA.definedCenters.includes(c.id);
      const bDef = pB.definedCenters.includes(c.id);
      return {
        center: c,
        status: aDef && bDef ? "Both Defined" : !aDef && !bDef ? "Both Open" : aDef ? `${pA.name} defines ${pB.name}` : `${pB.name} defines ${pA.name}`,
      };
    });

    // Type / Aura Dynamic
    const pairTypes = [pA.typeHD, pB.typeHD].sort().join(" + ");
    let typeDynamic = `${pA.name} (${pA.typeHD}) + ${pB.name} (${pB.typeHD}): respect each other's distinct energy rhythm and strategy.`;
    if (pairTypes.includes("Projector") && (pairTypes.includes("Generator") || pairTypes.includes("Manifesting Generator"))) {
      typeDynamic = "Classic Guide & Builder synergy: the Projector sees how to direct energy efficiently, while the Generator/MG brings sustained life force. Thrives when the Generator genuinely recognizes/asks for the Projector's insight and the Projector lets the Generator respond with a gut yes/no — watch out for unsolicited advice or Projector burnout.";
    } else if (pA.typeHD === "Projector" && pB.typeHD === "Projector") {
      typeDynamic = "Dual Projector / Coordinator bond: deep mutual recognition and penetrating conversation. Neither has a defined Sacral motor, so protect rest, sleep in your own aura when tired, and avoid competing for who gets recognized first.";
    } else if (pairTypes.includes("Projector") && pairTypes.includes("Manifestor")) {
      typeDynamic = "Manifestor initiates, Projector guides: the Manifestor opens doors and informs clearly, while the Projector spots efficiencies and blind spots. Works best when the Manifestor informs before acting and invites the Projector's perspective.";
    } else if (pairTypes.includes("Generator") || pairTypes.includes("Manifesting Generator")) {
      typeDynamic = "High-energy Sacral pairing: strong momentum for building, doing, and shared projects. Ask clean yes/no questions so both Sacrals respond honestly instead of saying yes out of obligation.";
    } else if (pairTypes.includes("Manifestor")) {
      typeDynamic = "Bold, independent initiator energy: clear informing before taking action keeps trust high and removes unnecessary friction.";
    }

    // Profile Harmony
    const [a1, a2] = pA.profile.split("/").map(Number);
    const [b1, b2] = pB.profile.split("/").map(Number);
    let profileHarmony = "";
    if (pA.profile === pB.profile) {
      profileHarmony = `Harmonic Match (${pA.profile} + ${pB.profile}): you share the exact same life-role rhythm and instinctively understand each other's learning style.`;
    } else if (a1 === b1 || a2 === b2 || a1 === b2 || a2 === b1) {
      profileHarmony = `Resonant Bridge (${pA.profile} + ${pB.profile}): you share at least one profile line, giving natural common ground while bringing complementary strengths.`;
    } else {
      profileHarmony = `Growth Contrast (${pA.profile} + ${pB.profile}): different life-role angles — high potential for fresh perspective when you avoid expecting the other person to operate on your exact timeline.`;
    }

    // Authority Decision Rhythm
    const hasEmoA = pA.authority.includes("Emotional");
    const hasEmoB = pB.authority.includes("Emotional");
    let authorityRhythm = "";
    if (hasEmoA && hasEmoB) {
      authorityRhythm = "Dual Emotional Authorities: never rush big agreements in a single emotional high or low — sleep on major decisions until both waves settle into calm clarity.";
    } else if (hasEmoA || hasEmoB) {
      const emoName = hasEmoA ? pA.name : pB.name;
      const otherName = hasEmoA ? pB.name : pA.name;
      const otherAuth = hasEmoA ? pB.authority : pA.authority;
      authorityRhythm = `${emoName} needs time to ride their Emotional wave before committing, while ${otherName} (${otherAuth}) knows much faster in the moment. Give ${emoName} breathing room without interpreting their pause as rejection.`;
    } else {
      authorityRhythm = `Both decide in the present moment (${pA.name}: ${pA.authority}; ${pB.name}: ${pB.authority}) — trust clean, immediate gut/intuitive hits rather than over-thinking.`;
    }

    // Split-Definition Bridges (does B bridge A's split, or A bridge B's split?)
    const findSplitBridges = (target: PersonHD, partner: PersonHD) => {
      if (!target.definition.includes("Split")) return [];
      // Build target's connected components
      const adj: Record<string, string[]> = {};
      for (const chId of target.definedChannels) {
        const ch = CHANNELS.find((x) => x.id === chId);
        if (ch) {
          adj[ch.c1] = [...(adj[ch.c1] || []), ch.c2];
          adj[ch.c2] = [...(adj[ch.c2] || []), ch.c1];
        }
      }
      const compOf: Record<string, number> = {};
      let cid = 0;
      for (const c of target.definedCenters) {
        if (compOf[c] === undefined) {
          const st = [c];
          while (st.length) {
            const cur = st.pop()!;
            if (compOf[cur] === undefined) {
              compOf[cur] = cid;
              for (const nb of adj[cur] || []) if (compOf[nb] === undefined) st.push(nb);
            }
          }
          cid++;
        }
      }
      const tGates = new Set(target.coreGates);
      const pGates = new Set(partner.coreGates);
      const bridges: { ch: ChannelMeta; partnerGate: number }[] = [];
      for (const ch of CHANNELS) {
        if (compOf[ch.c1] !== undefined && compOf[ch.c2] !== undefined && compOf[ch.c1] !== compOf[ch.c2]) {
          if (tGates.has(ch.g1) && pGates.has(ch.g2)) bridges.push({ ch, partnerGate: ch.g2 });
          else if (tGates.has(ch.g2) && pGates.has(ch.g1)) bridges.push({ ch, partnerGate: ch.g1 });
          else if (pGates.has(ch.g1) && pGates.has(ch.g2)) bridges.push({ ch, partnerGate: ch.g1 });
        }
      }
      return bridges;
    };
    const bBridgesA = findSplitBridges(pA, pB);
    const aBridgesB = findSplitBridges(pB, pA);

    // Extract Venus Sequence + Activation Sequence + 64 Gates Talent Sequence for both people
    const getSeq = (person: PersonHD) => {
      const byP: Record<string, { d: string; p: string }> = {};
      for (const [pl, dGL, pGL] of person.planets) byP[pl] = { d: dGL, p: pGL };
      const mk = (sphere: string, role: string, gl: string) => {
        const g = Number((gl || "1.1").split(".")[0]);
        const en = GATES_ENRICHED[g];
        const gd = GATE_DICT[g] || ["Gate", "Gate", "mind"];
        return {
          sphere,
          role,
          gl: gl || "—",
          gate: g,
          name: en ? `${en.n64} / ${en.nhd}` : `${gd[1]} / ${gd[0]}`,
          gk: en?.gk ? `${en.gk[0]} → ${en.gk[1]}` : null,
        };
      };
      return {
        venus: [
          mk("Attraction", "D-Moon · Magnetic pull & relationship karma", byP["Moon"]?.d),
          mk("IQ", "P-Venus · Mental pattern & clarity in relationships", byP["Venus"]?.p),
          mk("EQ", "D-Venus · Emotional defense & heart opening", byP["Venus"]?.d),
          mk("SQ", "D-Mars · Core spiritual love & safety need", byP["Mars"]?.d),
          mk("Vocation / Core", "P-Mars · Active drive & creative wound", byP["Mars"]?.p),
        ],
        activation: [
          mk("Life's Work", "P-Sun · Outer expression", byP["Sun"]?.p),
          mk("Evolution", "P-Earth · Core growth challenge", byP["Earth"]?.p),
          mk("Radiance", "D-Sun · What keeps you vital", byP["Sun"]?.d),
          mk("Purpose", "D-Earth · Deepest grounding", byP["Earth"]?.d),
        ],
        talent: [
          mk("Talent 1", "D-Mars", byP["Mars"]?.d),
          mk("Talent 2", "D-Jupiter", byP["Jupiter"]?.d),
          mk("Talent 3", "P-Sun", byP["Sun"]?.p),
          mk("Talent 4", "P-Jupiter", byP["Jupiter"]?.p),
        ],
      };
    };

    const seqA = getSeq(pA);
    const seqB = getSeq(pB);

    // Find sequence overlaps (shared gates or electromagnetic bridges between their Venus + Activation gates)
    const seqGatesA = [...seqA.venus, ...seqA.activation];
    const seqGatesB = [...seqB.venus, ...seqB.activation];
    const seqOverlaps: string[] = [];
    const seenOv = new Set<string>();
    for (const sa of seqGatesA) {
      for (const sb of seqGatesB) {
        if (sa.gate === sb.gate) {
          const k = `same-${sa.gate}-${sa.sphere}-${sb.sphere}`;
          if (!seenOv.has(k)) {
            seenOv.add(k);
            seqOverlaps.push(`Shared Gate ${sa.gate}: ${pA.name}'s ${sa.sphere} (${sa.gl}) aligns directly with ${pB.name}'s ${sb.sphere} (${sb.gl}).`);
          }
        } else {
          const emCh = CHANNELS.find((ch) => (ch.g1 === sa.gate && ch.g2 === sb.gate) || (ch.g2 === sa.gate && ch.g1 === sb.gate));
          if (emCh) {
            const k = `em-${emCh.id}-${sa.sphere}-${sb.sphere}`;
            if (!seenOv.has(k)) {
              seenOv.add(k);
              seqOverlaps.push(`Electromagnetic Sequence Spark (${emCh.id} ${emCh.nameHD}): ${pA.name}'s ${sa.sphere} (${sa.gl}) completes ${pB.name}'s ${sb.sphere} (${sb.gl}).`);
            }
          }
        }
      }
    }

    // 2026-2027 Relationship Timing hits for THIS pair
    const seqGateSetA = new Set(seqGatesA.map((x) => x.gate));
    const seqGateSetB = new Set(seqGatesB.map((x) => x.gate));
    const timingHits = REL_TIMING_2026_2027.map((w) => {
      const hits: string[] = [];
      for (const tg of w.gates) {
        if (seqGateSetA.has(tg)) hits.push(`Activates ${pA.name}'s Venus/Activation Gate ${tg}`);
        else if (gatesA.has(tg)) hits.push(`Activates ${pA.name}'s natal Gate ${tg}`);
        if (seqGateSetB.has(tg)) hits.push(`Activates ${pB.name}'s Venus/Activation Gate ${tg}`);
        else if (gatesB.has(tg)) hits.push(`Activates ${pB.name}'s natal Gate ${tg}`);
        for (const ch of CHANNELS) {
          const partner = ch.g1 === tg ? ch.g2 : ch.g2 === tg ? ch.g1 : 0;
          if (partner) {
            if (gatesA.has(partner) && !chA.has(ch.id)) hits.push(`Completes ${ch.id} ${ch.nameHD} for ${pA.name}`);
            if (gatesB.has(partner) && !chB.has(ch.id)) hits.push(`Completes ${ch.id} ${ch.nameHD} for ${pB.name}`);
          }
        }
      }
      return { ...w, hits: Array.from(new Set(hits)) };
    });

    return {
      pA,
      pB,
      electromagnetic,
      companionship,
      dominance,
      compromise,
      compositeChannels,
      compositeCenters: Array.from(compositeCentersSet),
      defLabel,
      defAdvice,
      conditioning,
      typeDynamic,
      profileHarmony,
      authorityRhythm,
      bBridgesA,
      aBridgesB,
      seqA,
      seqB,
      seqOverlaps: seqOverlaps.slice(0, 8),
      timingHits,
    };
  }, [allPeople, compareAId, compareBId]);

  // FAMILY / GROUP PATTERNS COMPUTATION
  const familyStats = useMemo(() => {
    const members = allPeople.filter((p) => selectedFamilyIds.includes(p.id));
    const typeCounts: Record<string, number> = {};
    const authCounts: Record<string, number> = {};
    const profileCounts: Record<string, string[]> = {};
    const centerDefCounts: Record<string, number> = {};
    const gateMembers: Record<number, string[]> = {};
    const channelMembers: Record<string, string[]> = {};

    for (const c of CENTERS) centerDefCounts[c.id] = 0;

    for (const m of members) {
      typeCounts[m.typeHD] = (typeCounts[m.typeHD] || 0) + 1;
      authCounts[m.authority] = (authCounts[m.authority] || 0) + 1;
      if (!profileCounts[m.profile]) profileCounts[m.profile] = [];
      profileCounts[m.profile].push(m.name);
      for (const cid of m.definedCenters) centerDefCounts[cid] = (centerDefCounts[cid] || 0) + 1;
      for (const g of m.coreGates) {
        if (!gateMembers[g]) gateMembers[g] = [];
        gateMembers[g].push(m.name);
      }
      for (const chId of m.definedChannels) {
        if (!channelMembers[chId]) channelMembers[chId] = [];
        channelMembers[chId].push(m.name);
      }
    }

    const topGates = Object.entries(gateMembers)
      .map(([g, names]) => ({ gate: Number(g), names }))
      .sort((a, b) => b.names.length - a.names.length)
      .slice(0, 12);

    const topChannels = Object.entries(channelMembers)
      .map(([id, names]) => ({ ch: CHANNELS.find((x) => x.id === id)!, names }))
      .filter((x) => x.ch)
      .sort((a, b) => b.names.length - a.names.length)
      .slice(0, 10);

    // Top electromagnetic pairs in selected group (prioritize pairs including active person or highest count)
    const emPairs: { a: PersonHD; b: PersonHD; channels: string[] }[] = [];
    for (let i = 0; i < members.length; i++) {
      for (let j = i + 1; j < members.length; j++) {
        const a = members[i];
        const b = members[j];
        const gA = new Set(a.coreGates);
        const gB = new Set(b.coreGates);
        const cA = new Set(a.definedChannels);
        const cB = new Set(b.definedChannels);
        const ems: string[] = [];
        for (const ch of CHANNELS) {
          if (!cA.has(ch.id) && !cB.has(ch.id)) {
            if ((gA.has(ch.g1) && gB.has(ch.g2)) || (gA.has(ch.g2) && gB.has(ch.g1))) {
              ems.push(`${ch.id} ${ch.nameHD}`);
            }
          }
        }
        if (ems.length > 0) emPairs.push({ a, b, channels: ems });
      }
    }
    emPairs.sort((x, y) => {
      const xMe = x.a.isMe || x.b.isMe ? 1 : 0;
      const yMe = y.a.isMe || y.b.isMe ? 1 : 0;
      if (y.channels.length !== x.channels.length) return y.channels.length - x.channels.length;
      return yMe - xMe;
    });

    return {
      count: members.length,
      typeCounts: Object.entries(typeCounts).sort((a, b) => b[1] - a[1]),
      authCounts: Object.entries(authCounts).sort((a, b) => b[1] - a[1]),
      profileCounts: Object.entries(profileCounts).sort((a, b) => b[1].length - a[1].length),
      centerDefCounts,
      topGates,
      topChannels,
      emPairs: emPairs.slice(0, 14),
    };
  }, [allPeople, selectedFamilyIds]);

  const fontStack = grokTheme.font.family;
  const monoStack = grokTheme.font.mono;

  const cardStyle: CSSProperties = {
    backgroundColor: C.bgCard,
    border: `1px solid ${C.border}`,
    borderRadius: 14,
    padding: isMobile ? 14 : 18,
    boxSizing: "border-box",
  };

  // ===== DESTINY MATRIX UI =====
  const [dmNode, setDmNode] = useState<string>("E");
  const [dmCmpNode, setDmCmpNode] = useState<string>("E");
  const dmToday = useMemo(() => new Date(), []);


  const dmFull = (n: number) => n + " · " + (DM_ARCANA[n]?.name || "");










  // ===== DESTINY MATRIX DEEP READINGS UI =====
  const [dmDeepOpen, setDmDeepOpen] = useState<Record<string, boolean>>({});
  const [dmPillOpen, setDmPillOpen] = useState<string>("");

  type DmLineKind = "talent" | "money" | "love" | "portrait" | "karmic" | "male" | "female";


























  const tabs: { id: TabId; label: string }[] = [
    { id: "bodygraph", label: plain ? "Your Chart" : "Bodygraph" },
    { id: "compare", label: "Compatibility" },
    { id: "sequences", label: plain ? "Life Paths & Timing" : "Sequences & Timing" },
    { id: "core", label: plain ? "Who You Are" : "Core & BG5" },
    { id: "family", label: `Family (${allPeople.length})` },
    { id: "phs", label: plain ? "Body & Environment" : "PHS & Codons" },
    { id: "transits", label: "2026–2027 Transits" },
    { id: "astrology", label: "Astrology" },
  ];













  const resonantMixFor = (p: PersonHD): AuraNow => {
    const defined = new Set(p.definedCenters || []);
    const open = CENTERS.filter((c) => !defined.has(c.id)).map((c) => c.id);
    const live = liveTransitGatesNow(Date.now());
    const gc = gateCenterMap();
    const liveCenters: string[] = [];
    for (const g of Object.keys(live)) {
      const cid = gc[Number(g)];
      if (cid && !liveCenters.includes(cid)) liveCenters.push(cid);
    }
    const centers: string[] = [];
    // open centers first (clearing), then a live transit center, then defined if needed
    for (const cid of open) if (centers.length < 2 && !centers.includes(cid)) centers.push(cid);
    for (const cid of liveCenters) if (centers.length < 3 && !centers.includes(cid)) centers.push(cid);
    for (const c of CENTERS) if (centers.length < 3 && !centers.includes(c.id)) centers.push(c.id);
    const tones: AuraVoice[] = [];
    const used: string[] = [];
    for (const cid of centers) {
      const cf = CENTER_FREQ[cid];
      if (!cf || tones.some((t) => t.hz === cf.hz)) continue;
      tones.push({ hz: cf.hz, beat: cf.beat });
      used.push(cid);
    }
    return { label: p.name + "'s Resonant Mix", tones, centers: used, mix: true, personId: p.id };
  };

  useEffect(() => {
    if (auraNow && auraNow.mix && auraNow.personId !== activePerson.id) {
      const next = resonantMixFor(activePerson);
      setAuraNow(next);
      if (auraState === "playing") auraPlay(next.tones, auraVol, auraBinaural);
    }
  }, [activePerson.id]);





  // Reading inspector content for Bodygraph tab





  // Reusable Bodygraph SVG renderer (works for any single person OR composite!)


  // Build gate color map for active person
  const activeGateColorMap = useMemo(() => {
    const m: Record<number, string> = {};
    for (const g of activePerson.allGates) {
      const s = getGateSide(g);
      m[g] = s === "both" ? "url(#dualGrad)" : s === "design" ? C.rose : C.gold;
    }
    return m;
  }, [activePerson, activeGateMap]);

  // Build composite gate color map for Compare 2
  const compositeGateColorMap = useMemo(() => {
    const m: Record<number, string> = {};
    const gA = new Set(compareResult.pA.coreGates);
    const gB = new Set(compareResult.pB.coreGates);
    for (let g = 1; g <= 64; g++) {
      if (gA.has(g) && gB.has(g)) m[g] = "url(#dualGrad)";
      else if (gA.has(g)) m[g] = C.gold;
      else if (gB.has(g)) m[g] = C.cyan;
    }
    return m;
  }, [compareResult]);












  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: C.bg,
        backgroundImage:
          "radial-gradient(ellipse at 15% 0%, rgba(129, 140, 248, 0.14) 0%, transparent 48%), radial-gradient(ellipse at 85% 15%, rgba(245, 185, 66, 0.08) 0%, transparent 45%)",
        color: C.text,
        fontFamily: fontStack,
        padding: isMobile ? "14px 12px 128px" : "22px 28px 96px",
        boxSizing: "border-box",
      }}
    >
      <main style={{ maxWidth: 1260, margin: "0 auto" }}>
        {/* FOUR PRIMARY SYSTEMS */}
        <div ref={topNavRef} data-testid="top-navigation" style={{ scrollMarginTop: 0, marginBottom: 16 }}>
          <nav
            aria-label="Map system switcher"
            data-testid="system-switcher"
            style={{
              display: "grid",
              gridTemplateColumns: isMobile ? "repeat(2, minmax(0, 1fr))" : "repeat(4, minmax(0, 1fr))",
              gap: isMobile ? 8 : 10,
              padding: isMobile ? 6 : 8,
              borderRadius: 18,
              backgroundColor: "#070913",
              border: "1px solid rgba(245, 185, 66, 0.55)",
            }}
          >
            {([
              { id: "birthchart" as SystemId, label: "Birth Chart", sub: "Tropical & Vedic" },
              { id: "astrocartography" as SystemId, label: "Astrocartography", sub: "3D Globe & Map" },
              { id: "destiny" as SystemId, label: "Destiny Matrix", sub: "22 Arcana" },
              { id: "humandesign" as SystemId, label: "Human Design", sub: "64 Gates & BodyGraph" },
            ]).map((sys) => {
              const on = activeSystem === sys.id;
              return (
                <button
                  key={sys.id}
                  type="button"
                  data-testid={"sys-" + sys.id}
                  aria-pressed={on}
                  aria-controls="system-submenu"
                  onClick={() => switchSystem(sys.id)}
                  style={{
                    cursor: "pointer",
                    minHeight: isMobile ? 62 : 72,
                    padding: isMobile ? "10px 4px" : "12px 14px",
                    borderRadius: 13,
                    border: "2px solid " + (on ? "#f5b942" : "rgba(245, 185, 66, 0.45)"),
                    backgroundColor: on ? "#f5b942" : "#0d1020",
                    color: on ? "#070913" : "#f5b942",
                    boxShadow: on ? "0 0 0 2px rgba(245, 185, 66, 0.25)" : "none",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 3,
                    textAlign: "center",
                    minWidth: 0,
                    fontFamily: fontStack,
                    boxSizing: "border-box",
                  }}
                >
                  <span data-ng-heading="1" style={{ fontSize: isMobile ? 16 : 19, lineHeight: 1.15, fontWeight: 800, letterSpacing: "-0.02em", maxWidth: "100%", overflowWrap: "anywhere" }}>
                    {sys.label}
                  </span>
                  <span style={{ fontSize: 11.5, fontWeight: 500, color: on ? "#211a0b" : "#c9c3b3", maxWidth: "100%" }}>
                    {sys.sub}
                  </span>
                </button>
              );
            })}
          </nav>

          {(() => {
            type SubItem = { id: string; label: string; active: boolean; run: () => void };
            const isAstro = activeSystem === "birthchart" || activeSystem === "astrocartography";
            const astro = isAstro && astroNav.system === activeSystem
              ? astroNav
              : { system: activeSystem, step: activeSystem === "astrocartography" ? 1 : 2, view: activeSystem === "astrocartography" ? "globe" : "wheel", relocation: false, film: false };
            if (isAstro && astro.film) return null;

            const items: SubItem[] = [];
            items.push({
              id: "profiles",
              label: "Profiles (" + allPeople.length + ")",
              active: peopleDrawerOpen,
              run: () => {
                setPeopleDrawerOpen((v: boolean) => !v);
                setShowAddForm(false);
              },
            });

            const compareActive = isAstro ? astro.step === 3 : activeSystem === "destiny" ? dmSubTab === "compare" : activeTab === "compare";
            const familyActive = isAstro ? astro.step === 4 : activeSystem === "destiny" ? dmSubTab === "family" : activeTab === "family";
            items.push({
              id: "compare",
              label: activeSystem === "astrocartography" ? "Compare People" : "Compare",
              active: compareActive,
              run: () => {
                if (isAstro) sendAstroNav("compare");
                else if (activeSystem === "destiny") goDmStep("compare");
                else {
                  if (activeTab !== "compare") setTabBeforeCompare(activeTab);
                  goStep("compare");
                }
              },
            });
            if (activeSystem === "astrocartography") {
              items.push({ id: "relocation", label: "Relocation", active: astro.step === 2 && astro.relocation, run: () => sendAstroNav("relocation") });
            }
            const openFamily = () => {
              if (isAstro) sendAstroNav("family");
              else if (activeSystem === "destiny") goDmStep("family");
              else goStep("family");
            };
            void openFamily; void familyActive;

            if (activeSystem === "birthchart") {
              items.push({ id: "natal", label: "Natal Wheel", active: astro.step === 2, run: () => sendAstroNav("natal") });
            } else if (activeSystem === "astrocartography") {
              items.push({ id: "globe", label: "3D Globe", active: astro.step === 1 && astro.view === "globe", run: () => sendAstroNav("globe") });
              items.push({ id: "map", label: "Flat Map", active: astro.step === 1 && astro.view === "map", run: () => sendAstroNav("map") });
            } else if (activeSystem === "destiny") {
              items.push({ id: "matrix", label: "Matrix Map", active: dmSubTab === "matrix", run: () => goDmStep("matrix") });
              items.push({ id: "chapter", label: "Life Chapter", active: dmSubTab === "chapter", run: () => goDmStep("chapter") });
            } else {
              items.push({ id: "bodygraph", label: "Chart", active: activeTab === "bodygraph" || activeTab === "core" || activeTab === "phs" || activeTab === "astrology", run: () => goStep("bodygraph") });
              items.push({ id: "sequences", label: "Path & Timing", active: activeTab === "sequences" || activeTab === "transits", run: () => goStep("sequences") });
            }

            const systemNames: Record<SystemId, string> = {
              birthchart: "Birth Chart",
              astrocartography: "Astrocartography",
              destiny: "Destiny Matrix",
              humandesign: "Human Design",
            };
            const index = ["birthchart", "astrocartography", "destiny", "humandesign"].indexOf(activeSystem);
            const pointerLeft = isMobile ? ((index % 2) * 50 + 25) : (index * 25 + 12.5);

            return (
              <nav
                id="system-submenu"
                data-testid={"submenu-" + activeSystem}
                aria-label={systemNames[activeSystem] + " sections"}
                style={{
                  position: "relative",
                  marginTop: 10,
                  padding: isMobile ? 8 : 10,
                  borderRadius: 14,
                  backgroundColor: "#0d1020",
                  border: "1px solid rgba(245, 185, 66, 0.55)",
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    top: -6,
                    left: "calc(" + pointerLeft + "% - 5px)",
                    width: 10,
                    height: 10,
                    backgroundColor: "#0d1020",
                    borderTop: "1px solid rgba(245, 185, 66, 0.55)",
                    borderLeft: "1px solid rgba(245, 185, 66, 0.55)",
                    transform: "rotate(45deg)",
                  }}
                />
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(2, minmax(0, 1fr))" : "repeat(" + items.length + ", minmax(0, 1fr))", gap: 7 }}>
                  {items.map((item, i) => {
                    const active = item.id === "profiles" ? peopleDrawerOpen : (!peopleDrawerOpen && item.active);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={activeSystem === "destiny" && item.id !== "profiles" ? "dm-tab-" + item.id : "sub-" + item.id}
                        aria-pressed={active}
                        aria-expanded={item.id === "profiles" ? peopleDrawerOpen : undefined}
                        onClick={() => {
                          if (item.id !== "profiles") {
                            setPeopleDrawerOpen(false);
                            setShowAddForm(false);
                          }
                          item.run();
                          scrollNavigationTop();
                        }}
                        style={{
                          cursor: "pointer",
                          minHeight: 46,
                          minWidth: 0,
                          padding: "9px 6px",
                          borderRadius: 10,
                          fontSize: isMobile ? 14 : 14.5,
                          fontWeight: active ? 700 : 600,
                          fontFamily: fontStack,
                          backgroundColor: active ? "rgba(245, 185, 66, 0.20)" : "#11172d",
                          border: "1px solid " + (active ? "#f5b942" : "rgba(148, 163, 184, 0.25)"),
                          color: active ? "#ffe4a3" : "#f1f5f9",
                          gridColumn: isMobile && items.length % 2 === 1 && i === items.length - 1 ? "1 / -1" : undefined,
                          whiteSpace: "normal",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </nav>
            );
          })()}
        </div>

        {activeSystem === "birthchart" && !astroNav.film && (
          <div className="ng-shortcuts" data-testid="birthchart-extras" role="group" aria-label="Birth Chart extras">
            <button type="button" className="ng-shortcut" data-testid="open-vision-board" aria-pressed={ngFeature === "vision"} onClick={() => { const next = ngFeature === "vision" ? null : "vision"; setNgFeature(next); setPeopleDrawerOpen(false); if (!next) scrollNavigationTop(); else window.setTimeout(() => { const el = document.querySelector("[data-testid=vision-board-panel], [data-testid=good-days-panel]"); if (el) el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }, 80); }}>
              <span className="ng-ico" aria-hidden="true">✦</span>
              <span><strong>2027 Vision Board</strong><small>Goals &amp; your photos</small></span>
            </button>
            <button type="button" className="ng-shortcut" data-testid="open-good-days" aria-pressed={ngFeature === "calendar"} onClick={() => { const next = ngFeature === "calendar" ? null : "calendar"; setNgFeature(next); setPeopleDrawerOpen(false); if (!next) scrollNavigationTop(); else window.setTimeout(() => { const el = document.querySelector("[data-testid=vision-board-panel], [data-testid=good-days-panel]"); if (el) el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }, 80); }}>
              <span className="ng-ico" aria-hidden="true">☾</span>
              <span><strong>Good Days Calendar</strong><small>Supportive &amp; challenging days</small></span>
            </button>
          </div>
        )}

        {peopleDrawerOpen && (
          <div data-testid="profiles-panel" style={{ ...cardStyle, marginBottom: 16, borderColor: C.goldBorder }}>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <input
                type="text"
                value={peopleSearch}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setPeopleSearch(e.target.value)}
                placeholder="Search saved charts by name, type, profile, or year..."
                style={{
                  flex: "1 1 220px",
                  padding: "8px 12px",
                  borderRadius: 9,
                  backgroundColor: C.bgDeep,
                  border: `1px solid ${C.borderStrong}`,
                  color: C.text,
                  fontSize: 13,
                }}
              />
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {["All", "Self", "Circle", "Custom"].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    style={{
                      cursor: "pointer",
                      padding: "6px 10px",
                      borderRadius: 999,
                      fontSize: 12,
                      backgroundColor: roleFilter === r ? C.goldSoft : C.bgDeep,
                      border: `1px solid ${roleFilter === r ? C.goldBorder : C.border}`,
                      color: roleFilter === r ? C.gold : C.textMuted,
                    }}
                  >
                    {r}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowAddForm((v) => !v)}
                  style={{
                    cursor: "pointer",
                    padding: "6px 11px",
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 600,
                    backgroundColor: C.cyanSoft,
                    border: `1px solid ${C.cyanBorder}`,
                    color: C.cyan,
                  }}
                >
                  + Add Person
                </button>
              </div>
            </div>

            {showAddForm && (
              <div style={{ backgroundColor: C.bgDeep, border: `1px solid ${C.cyanBorder}`, borderRadius: 10, padding: 12, marginBottom: 12, display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1.5fr 1fr 0.8fr 0.9fr auto", gap: 8, alignItems: "end" }}>
                <div>
                  <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 4 }}>Name</div>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setNewName(e.target.value)}
                    placeholder="e.g., Alex"
                    style={{ width: "100%", padding: "7px 9px", borderRadius: 7, backgroundColor: C.bgCard, border: `1px solid ${C.borderStrong}`, color: C.text, fontSize: 13, boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 4 }}>Birth Date</div>
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setNewDate(e.target.value)}
                    style={{ width: "100%", padding: "7px 9px", borderRadius: 7, backgroundColor: C.bgCard, border: `1px solid ${C.borderStrong}`, color: C.text, fontSize: 13, boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 4 }}>Birth Time</div>
                  <input
                    type="time"
                    value={newTime}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setNewTime(e.target.value)}
                    style={{ width: "100%", padding: "7px 9px", borderRadius: 7, backgroundColor: C.bgCard, border: `1px solid ${C.borderStrong}`, color: C.text, fontSize: 13, boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 4 }}>Birth City</div>
                  <select
                    value={newCityIdx}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) => setNewCityIdx(Number(e.target.value))}
                    style={{ width: "100%", padding: "7px 9px", borderRadius: 7, backgroundColor: C.bgCard, border: `1px solid ${C.borderStrong}`, color: C.text, fontSize: 13, boxSizing: "border-box" }}
                  >
                    {BIRTH_CITY_PRESETS.filter((c) => c.label !== "Custom Lat / Lon").map((c, idx) => (
                      <option key={c.label} value={idx}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleAddCustomPerson}
                  style={{
                    cursor: "pointer",
                    padding: "8px 14px",
                    borderRadius: 8,
                    backgroundColor: C.cyan,
                    border: "none",
                    color: "#070913",
                    fontWeight: 700,
                    fontSize: 13,
                  }}
                >
                  Save
                </button>
              </div>
            )}

            <button
              type="button"
              data-testid="profiles-enter-birth-details"
              onClick={() => setShowAddForm(true)}
              style={{ cursor: "pointer", width: "100%", minHeight: 46, marginBottom: 12, padding: "10px 14px", borderRadius: 12, border: "1px solid #f5b942", backgroundColor: C.gold, color: "#070913", fontWeight: 700, fontSize: 14 }}
            >
              + Enter Your Birth Details
            </button>
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fill, minmax(220px, 1fr))", gap: 8, maxHeight: 300, overflowY: "auto" }}>
              {filteredPeople.map((p) => {
                const isAct = p.id === activePerson.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setActivePersonId(p.id);
                      setPeopleDrawerOpen(false);
                      if (p.definedChannels.length > 0) setSelection({ kind: "channel", id: p.definedChannels[0] });
                    }}
                    style={{
                      cursor: "pointer",
                      textAlign: "left",
                      padding: "9px 11px",
                      borderRadius: 10,
                      backgroundColor: isAct ? C.goldSoft : C.bgDeep,
                      border: `1px solid ${isAct ? C.goldBorder : C.border}`,
                      color: C.text,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                      <strong style={{ fontSize: 13.5 }}>{p.name}</strong>
                      <span style={{ fontSize: 10.5, color: C.gold, fontFamily: monoStack }}>{p.profile}</span>
                    </div>
                    <div style={{ fontSize: 11.5, color: C.textMuted, marginTop: 2 }}>
                      {p.typeHD} · {p.sunSign}
                    </div>
                    <div style={{ fontSize: 11, color: C.textDim, marginTop: 2, fontFamily: monoStack }}>
                      {p.birthDate} · {p.definedChannels.length} ch
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* HEADER + PEOPLE SWITCHER BUTTON */}
        <header
          style={{
            display: "flex",
            flexDirection: isMobile ? "column" : "row",
            alignItems: isMobile ? "flex-start" : "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 16,
            paddingBottom: 14,
            borderBottom: `1px solid ${C.border}`,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: isMobile ? 20 : 26, fontWeight: 600, letterSpacing: "-0.02em" }}>
              Nocturne Charts
            </h1>
            <div style={{ fontSize: 12.5, color: C.textMuted, marginTop: -4 }}>
              Birth Chart · Astrocartography · Destiny Matrix · Human Design
            </div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, alignSelf: "flex-start", padding: "5px 11px", borderRadius: 999, backgroundColor: C.goldSoft, border: `1px solid ${C.goldBorder}`, maxWidth: "100%" }}>
              <span style={{ width: 8, height: 8, borderRadius: 99, backgroundColor: C.gold, display: "inline-block", flex: "0 0 auto" }} />
              <strong style={{ fontSize: 13, color: C.gold, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{activePerson.name}</strong>
              <span style={{ fontSize: 11.5, color: C.textMuted, whiteSpace: "nowrap" }}>{plain ? (PLAIN_TYPE[activePerson.typeHD]?.[0] || activePerson.typeHD) : activePerson.typeHD}</span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => {
                setPeopleDrawerOpen(true);
                setShowAddForm(true);
              }}
              style={{
                cursor: "pointer",
                padding: "9px 12px",
                borderRadius: 999,
                backgroundColor: C.cyanSoft,
                border: `1px solid ${C.cyanBorder}`,
                color: C.cyan,
                fontWeight: 600,
                fontSize: 13,
              }}
            >
              + Enter Your Birth Details
            </button>
            <div
              role="group"
              aria-label="Language mode"
              style={{
                display: "inline-flex",
                padding: 3,
                borderRadius: 999,
                backgroundColor: C.bgDeep,
                border: `1px solid ${C.borderStrong}`,
                gap: 2,
              }}
            >
              {(["plain", "pro"] as ViewMode[]).map((mode) => {
                const on = viewMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setViewMode(mode);
                      try {
                        if (typeof window !== "undefined" && window.localStorage) {
                          window.localStorage.setItem("nocturne_charts_mode_v1", mode);
                        }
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
                      backgroundColor: on ? (mode === "plain" ? C.gold : C.indigo) : "transparent",
                      color: on ? "#070913" : C.textMuted,
                    }}
                  >
                    {mode === "plain" ? "Plain English" : "Pro"}
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {/* PUBLIC WELCOME & PRIVACY BANNER */}
        <div
          data-testid="public-welcome-banner"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            padding: "11px 14px",
            marginBottom: 14,
            borderRadius: 12,
            backgroundColor: "rgba(245, 185, 66, 0.07)",
            border: `1px solid ${C.goldBorder}`,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>
              Explore with a fictional sample chart or enter your own birth details
            </div>
            <div style={{ fontSize: 11.5, color: C.textMuted }}>
              Saved only on your device — nothing is uploaded.
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <button
              type="button"
              data-testid="cta-enter-birth-details"
              onClick={() => {
                setPeopleDrawerOpen(true);
                setShowAddForm(true);
              }}
              style={{
                cursor: "pointer",
                padding: "7px 13px",
                borderRadius: 999,
                backgroundColor: C.gold,
                border: "none",
                color: "#070913",
                fontWeight: 700,
                fontSize: 12.5,
              }}
            >
              + Enter Your Birth Details
            </button>
            {PEOPLE_25.map((sp) => {
              const on = activePerson.id === sp.id;
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setActivePersonId(sp.id)}
                  style={{
                    cursor: "pointer",
                    padding: "6px 11px",
                    borderRadius: 999,
                    backgroundColor: on ? C.indigoSoft : C.bgDeep,
                    border: `1px solid ${on ? C.indigo : C.borderStrong}`,
                    color: on ? C.indigo : C.textMuted,
                    fontWeight: 600,
                    fontSize: 12,
                  }}
                >
                  {sp.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* SYSTEM 1: BIRTH CHART + 3D ASTROCARTOGRAPHY */}
        {activeSystem === "birthchart" && ngFeature && !astroNav.film && (() => {
          const ngPerson: PersonProfile = INITIAL_PEOPLE.find((p) => p.id === activePersonId) || customAstroPeople.find((p) => p.id === activePersonId) || INITIAL_PEOPLE[0];
          const back = () => { setNgFeature(null); scrollNavigationTop(); };
          return ngFeature === "vision" ? <ViewBoundary><Suspense fallback={<ViewLoading />}><LazyNebulaVisionBoard key={ngPerson.id} person={ngPerson} onBack={back} /></Suspense></ViewBoundary> : <ViewBoundary><Suspense fallback={<ViewLoading />}><LazyNebulaGoodDays key={ngPerson.id} person={ngPerson} onBack={back} /></Suspense></ViewBoundary>;
        })()}
        {(activeSystem === "birthchart" || activeSystem === "astrocartography") && !(activeSystem === "birthchart" && ngFeature && !astroNav.film) && (
          activeSystem === "astrocartography" ? (<ViewBoundary><Suspense fallback={<ViewLoading />}><LazyAstrocartography
            key={activeSystem}
            section={activeSystem}
            topCommand={astroCommand}
            onTopState={reportAstroNav}
            syncedPersonId={hdIdToAstroId(activePersonId)}
            syncedPlain={plain}
            externalPeople={customAstroPeople}
            onSelectPerson={(aid: string) => {
              const hid = astroIdToHdId(aid);
              if (allPeople.some((p) => p.id === hid)) setActivePersonId(hid);
            }}
          /></Suspense></ViewBoundary>) : (<ViewBoundary><Suspense fallback={<ViewLoading />}><LazyBirthChart
            key={activeSystem}
            section={activeSystem}
            topCommand={astroCommand}
            onTopState={reportAstroNav}
            syncedPersonId={hdIdToAstroId(activePersonId)}
            syncedPlain={plain}
            externalPeople={customAstroPeople}
            onSelectPerson={(aid: string) => {
              const hid = astroIdToHdId(aid);
              if (allPeople.some((p) => p.id === hid)) setActivePersonId(hid);
            }}
          /></Suspense></ViewBoundary>)
        )}

        {/* SYSTEM 2: DESTINY MATRIX (22 ARCANA) */}
        {activeSystem === "destiny" && (<ViewBoundary><Suspense fallback={<ViewLoading />}><LazyDestinyMatrixView context={{ plain, isMobile, monoStack, dmPillOpen, setDmDeepOpen, setDmPillOpen, scrollSelToTop, dmDeepOpen, scrollElToTop, fontStack, activePerson, cardStyle, dmNode, setDmNode, dmToday, allPeople, compareAId, compareBId, dmCmpNode, setDmCmpNode, dmSubTab, setCompareAId, setCompareBId, activePersonId, setActivePersonId, goDmStep }} /></Suspense></ViewBoundary>)}

        {/* SYSTEM 3: HUMAN DESIGN & 64 Gates */}
        {activeSystem === "humandesign" && (<ViewBoundary><Suspense fallback={<ViewLoading />}><LazyHumanDesignView context={{ auraBinaural, auraVol, setAuraNow, setAuraState, auraNow, auraState, setAuraBinaural, setAuraVol, activePerson, plain, inspect3d, navigateInspect3d, cardStyle, renderBackButton, inspect3dHistory, backInspect3d, displayedInspect3d, selection, selectItem, monoStack, activeGateMap, zoom, isMobile, channelLayout, gkInline, setGkInline, scrollElToTop, chartDetailsOpen, setChartDetailsOpen, activeTab, setShowTransit, showTransit, setZoom, chartView, setChartView, resonantMixFor, selectInspect3dFromChart, activeGateColorMap, getGateSide, selectionHistory, backSelection, mobileSheetOpen, setMobileSheetOpen, scrollSelToTop, setDeepOpen, deepOpen, backBtnStyle, compareFromFamily, goStep, compareAId, setCompareAId, allPeople, compareBId, setCompareBId, setCompareLens, compareLens, compareResult, compositeGateColorMap, stripOpenKey, setStripOpenKey, expandedWinKey, setExpandedWinKey, setGuideOpen, guideOpen, legendOpen, setLegendOpen, familyStats, familySearch, setFamilySearch, setSelectedFamilyIds, selectedFamilyIds, setCompareFromFamily, setActiveTab, scrollTop, timelinePlanet, timelineScope, timelineShown, setTimelinePlanet, setTimelineShown, setTimelineScope }} /></Suspense></ViewBoundary>)}
      </main>

      {/* Subtle bottom-left brand mark */}
      <div
        style={{
          position: "fixed",
          left: 14,
          bottom: 12,
          zIndex: 20,
          pointerEvents: "none",
          backgroundColor: "rgba(7, 9, 19, 0.8)",
          border: `1px solid ${C.border}`,
          borderRadius: 999,
          padding: "5px 11px",
          fontSize: 11,
          color: C.textMuted,
        }}
      >
        Nocturne Interactive
      </div>
    </div>
  );
}

const LazyBirthChart = preloadable(() => import("./BirthChartView"));
export const preloadBirthChart = LazyBirthChart.preload;

const LazyAstrocartography = lazy(() => import("./AstrocartographyView"));

const LazyDestinyMatrixView = lazy(() => import("./DestinyMatrixView"));

const LazyHumanDesignView = lazy(() => import("./HumanDesignView"));

const LazyNebulaVisionBoard = lazy(() => import("./NebulaVisionBoard"));

const LazyNebulaGoodDays = lazy(() => import("./NebulaGoodDays"));
