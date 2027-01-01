import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { BIRTH_CITY_PRESETS } from "./core";
import { searchCities, shardKeyFor, type CityHit } from "./cityLookup";

export interface BirthPlace {
  label: string;
  lat: number;
  lon: number;
  tz: number;
  tzName?: string;
  presetIndex?: number;
}

export function presetPlace(index: number): BirthPlace {
  const p = BIRTH_CITY_PRESETS[index] || BIRTH_CITY_PRESETS[0];
  return { label: p.label, lat: p.lat, lon: p.lon, tz: p.tz, tzName: p.tzName, presetIndex: index };
}

const PRESET_CHOICES = BIRTH_CITY_PRESETS.map((p, i) => ({ p, i })).filter(({ p }) => p.label !== "Custom Lat / Lon");

let zonesCache: string[] | null = null;
export function listTimeZones(): string[] {
  if (zonesCache) return zonesCache;
  let zones: string[] = [];
  try {
    const intl = Intl as unknown as { supportedValuesOf?: (key: string) => string[] };
    if (typeof intl.supportedValuesOf === "function") zones = intl.supportedValuesOf("timeZone");
  } catch {
    zones = [];
  }
  if (!zones.length) {
    zones = [
      "Pacific/Honolulu", "America/Anchorage", "America/Los_Angeles", "America/Denver", "America/Phoenix", "America/Chicago",
      "America/New_York", "America/Sao_Paulo", "Atlantic/Azores", "Europe/London", "Europe/Paris", "Europe/Athens",
      "Africa/Lagos", "Africa/Johannesburg", "Asia/Dubai", "Asia/Kolkata", "Asia/Bangkok", "Asia/Shanghai",
      "Asia/Manila", "Asia/Tokyo", "Australia/Sydney", "Pacific/Auckland", "UTC",
    ];
  }
  zonesCache = zones.includes("UTC") ? zones : ["UTC", ...zones];
  return zonesCache;
}

interface Props {
  value: BirthPlace | null;
  onChange: (place: BirthPlace | null) => void;
  label?: string;
  idPrefix?: string;
}

const inputStyle: CSSProperties = {
  width: "100%",
  minHeight: 46,
  padding: "10px 12px",
  borderRadius: 10,
  backgroundColor: "#0F1736",
  border: "1px solid rgba(145, 175, 245, 0.38)",
  color: "#FFFFFF",
  fontSize: 16,
  lineHeight: 1.3,
  boxSizing: "border-box",
};

const smallLabel: CSSProperties = { fontSize: 11, color: "#9AAAD4", display: "block", marginBottom: 4 };

export function BirthCityField({ value, onChange, label = "Birth City", idPrefix }: Props) {
  const autoId = useId();
  const id = (idPrefix || "birth-city") + "-" + autoId.replace(/:/g, "");
  const [query, setQuery] = useState<string>(value ? value.label : "");
  const [open, setOpen] = useState<boolean>(false);
  const [results, setResults] = useState<CityHit[]>([]);
  const [active, setActive] = useState<number>(-1);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [manual, setManual] = useState<boolean>(false);
  const [latText, setLatText] = useState<string>("");
  const [lonText, setLonText] = useState<string>("");
  const [zone, setZone] = useState<string>("America/Chicago");
  const requestRef = useRef(0);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const trimmed = query.trim();
  const [edited, setEdited] = useState<boolean>(false);
  // Until the visitor types, offer the familiar preset list (the field starts on "New York, NY").
  const showingPresets = trimmed.length === 0 || (!edited && !!value && query === value.label);

  useEffect(() => {
    if (value && value.label !== query && document.activeElement?.id !== id + "-input") {
      setQuery(value.label);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    if (!open || showingPresets) return;
    const key = shardKeyFor(trimmed);
    if (!key) return;
    const req = ++requestRef.current;
    setStatus("loading");
    const timer = window.setTimeout(() => {
      searchCities(trimmed, 8)
        .then((hits) => {
          if (req !== requestRef.current) return;
          setResults(hits);
          setActive(hits.length ? 0 : -1);
          setStatus("ready");
        })
        .catch(() => {
          if (req !== requestRef.current) return;
          setResults([]);
          setStatus("error");
        });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [trimmed, open, showingPresets]);

  const presetHits: CityHit[] = PRESET_CHOICES.map(({ p, i }) => ({
    label: p.label,
    name: p.label,
    region: "",
    country: "",
    lat: p.lat,
    lon: p.lon,
    tzName: p.tzName || "",
    presetIndex: i,
  }));
  const options: CityHit[] = showingPresets ? presetHits : results;

  const choose = (hit: CityHit) => {
    const place: BirthPlace =
      hit.presetIndex !== undefined
        ? presetPlace(hit.presetIndex)
        : { label: hit.label, lat: hit.lat, lon: hit.lon, tz: 0, tzName: hit.tzName || undefined };
    onChange(place);
    setQuery(place.label);
    setOpen(false);
    setActive(-1);
    setManual(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      setActive((a) => (options.length ? (a + 1) % options.length : -1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      setActive((a) => (options.length ? (a - 1 + options.length) % options.length : -1));
    } else if (e.key === "Enter") {
      if (open && active >= 0 && options[active]) {
        e.preventDefault();
        choose(options[active]);
      }
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
      }
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  const applyManual = (lat: string, lon: string, tzName: string) => {
    const latNum = parseFloat(lat);
    const lonNum = parseFloat(lon);
    if (!Number.isFinite(latNum) || !Number.isFinite(lonNum) || latNum < -85 || latNum > 85 || lonNum < -180 || lonNum > 180) {
      onChange(null);
      return;
    }
    const place: BirthPlace = {
      label: latNum.toFixed(2) + "°, " + lonNum.toFixed(2) + "° (" + tzName.replace(/_/g, " ") + ")",
      lat: latNum,
      lon: lonNum,
      tz: 0,
      tzName,
    };
    onChange(place);
  };

  const listId = id + "-list";
  const optionId = (i: number) => id + "-opt-" + i;
  const selected = value && !manual;

  let message = "";
  if (open && !showingPresets) {
    if (status === "loading") message = "Searching cities…";
    else if (status === "error") message = "City list could not load. You can enter latitude and longitude below.";
    else if (status === "ready" && results.length === 0) message = "No matching city. Try the nearest larger town, or enter latitude and longitude.";
    else if (status === "ready") message = results.length + (results.length === 1 ? " city found" : " cities found");
  }

  return (
    <div ref={rootRef} style={{ display: "flex", flexDirection: "column", gap: 4, position: "relative", minWidth: 0 }}>
      <label htmlFor={id + "-input"} style={smallLabel}>{label}</label>
      <input
        id={id + "-input"}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 && options[active] ? optionId(active) : undefined}
        aria-describedby={id + "-hint"}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="words"
        spellCheck={false}
        enterKeyHint="search"
        placeholder="Type any city, e.g. Florence"
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          const next = e.target.value;
          setQuery(next);
          setOpen(true);
          setEdited(true);
          if (value && next !== value.label) onChange(null);
        }}
        onBlur={() => {
          window.setTimeout(() => {
            if (rootRef.current && rootRef.current.contains(document.activeElement)) return;
            setOpen(false);
          }, 120);
        }}
        onKeyDown={onKeyDown}
        style={{ ...inputStyle, borderColor: selected ? "rgba(245, 185, 66, 0.6)" : "rgba(145, 175, 245, 0.38)" }}
      />
      <div id={id + "-hint"} style={{ fontSize: 11, color: selected ? "#FFE4A3" : "#9AAAD4", minHeight: 14 }}>
        {selected && value
          ? "Selected: " + value.label + (value.tzName ? " · " + value.tzName.replace(/_/g, " ") : "")
          : manual
            ? (value ? "Using latitude and longitude." : "Enter latitude, longitude, and the time zone.")
            : "Start typing, then pick your city from the list."}
      </div>

      {open && (
        <div
          style={{
            borderRadius: 10,
            border: "1px solid rgba(145, 175, 245, 0.32)",
            background: "rgba(9, 14, 34, 0.98)",
            overflow: "hidden",
          }}
        >
          {showingPresets && (
            <div style={{ padding: "7px 12px 3px", fontSize: 10.5, letterSpacing: 0.4, color: "#9AAAD4", textTransform: "uppercase" }}>Popular cities · or type any city</div>
          )}
          <ul
            id={listId}
            role="listbox"
            aria-label={showingPresets ? "Popular birth cities" : "Matching birth cities"}
            style={{ listStyle: "none", margin: 0, padding: 4, maxHeight: 264, overflowY: "auto", WebkitOverflowScrolling: "touch" }}
          >
            {options.map((hit, i) => (
              <li
                key={(hit.presetIndex !== undefined ? "p" : "c") + hit.label + i}
                id={optionId(i)}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(hit)}
                onMouseEnter={() => setActive(i)}
                style={{
                  minHeight: 44,
                  display: "flex",
                  alignItems: "center",
                  padding: "8px 10px",
                  borderRadius: 8,
                  cursor: "pointer",
                  fontSize: 14,
                  lineHeight: 1.3,
                  color: "#FFFFFF",
                  background: i === active ? "rgba(245, 185, 66, 0.16)" : "transparent",
                  overflowWrap: "anywhere",
                }}
              >
                {hit.presetIndex !== undefined ? hit.label : (
                  <span>
                    <span style={{ fontWeight: 600 }}>{hit.name}</span>
                    <span style={{ color: "#B8C4E6" }}>{hit.label.startsWith(hit.name) ? hit.label.slice(hit.name.length) : [hit.region, hit.country].filter(Boolean).map((s) => ", " + s).join("")}</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
          {message && <div style={{ padding: "6px 12px 8px", fontSize: 11.5, color: "#9AAAD4" }}>{message}</div>}
        </div>
      )}
      <div aria-live="polite" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{message}</div>

      <button
        type="button"
        aria-expanded={manual}
        onClick={() => {
          const next = !manual;
          setManual(next);
          if (next) {
            setOpen(false);
            if (latText && lonText) applyManual(latText, lonText, zone);
            else onChange(null);
          }
        }}
        style={{
          alignSelf: "flex-start",
          minHeight: 36,
          padding: "6px 2px",
          background: "none",
          border: "none",
          color: "#7DD3FC",
          fontSize: 12.5,
          cursor: "pointer",
          textDecoration: "underline",
        }}
      >
        {manual ? "Search for a city instead" : "Can’t find it? Enter latitude/longitude"}
      </button>

      {manual && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <div>
            <label htmlFor={id + "-lat"} style={smallLabel}>Latitude (+N / −S)</label>
            <input
              id={id + "-lat"}
              type="text"
              inputMode="decimal"
              value={latText}
              onChange={(e) => {
                setLatText(e.target.value);
                applyManual(e.target.value, lonText, zone);
              }}
              style={inputStyle}
            />
          </div>
          <div>
            <label htmlFor={id + "-lon"} style={smallLabel}>Longitude (+E / −W)</label>
            <input
              id={id + "-lon"}
              type="text"
              inputMode="decimal"
              value={lonText}
              onChange={(e) => {
                setLonText(e.target.value);
                applyManual(latText, e.target.value, zone);
              }}
              style={inputStyle}
            />
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <label htmlFor={id + "-zone"} style={smallLabel}>Time zone</label>
            <select
              id={id + "-zone"}
              value={zone}
              onChange={(e) => {
                setZone(e.target.value);
                applyManual(latText, lonText, e.target.value);
              }}
              style={inputStyle}
            >
              {listTimeZones().map((z) => (
                <option key={z} value={z}>{z.replace(/_/g, " ")}</option>
              ))}
            </select>
          </div>
        </div>
      )}
      <div style={{ fontSize: 10, color: "#7F8DB8" }}>
        City list: <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer" style={{ color: "#9AAAD4" }}>GeoNames</a> (CC BY 4.0). Lookups stay on your device.
      </div>
    </div>
  );
}
