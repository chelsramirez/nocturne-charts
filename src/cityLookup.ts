// On-device birth-city lookup. City data comes from GeoNames (CC BY 4.0) and is
// split into shards by first letter under assets/cities/. A shard is fetched only
// when someone types a city starting with that letter, so the initial load is unchanged.

export interface CityHit {
  label: string;
  name: string;
  region: string;
  country: string;
  lat: number;
  lon: number;
  tzName: string;
  presetIndex?: number;
}

interface Shard {
  names: string[];
  folded: string[];
  foldedAscii: string[];
  admin: Int32Array;
  lat: Float64Array;
  lon: Float64Array;
  tz: Int32Array;
  adminName: string[];
  adminCountry: string[];
  adminCc: string[];
  adminAbbr: string[];
  adminFold: string[];
  tzNames: string[];
  district: string[];
}

export function foldText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ß/g, "ss")
    .replace(/[øØ]/g, "o")
    .replace(/[æÆ]/g, "ae")
    .replace(/[œŒ]/g, "oe")
    .replace(/[łŁ]/g, "l")
    .replace(/[đĐðÐ]/g, "d")
    .replace(/þ/g, "th")
    .toLowerCase()
    .replace(/[.'’`]/g, "")
    .replace(/[^a-z0-9,]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function shardKeyFor(query: string): string | null {
  const folded = foldText(query).replace(/,/g, " ").trim();
  if (!folded) return null;
  const first = folded.charAt(0);
  return /^[a-z]$/.test(first) ? first : "_";
}

const shardCache = new Map<string, Promise<Shard>>();

function citiesBase(): string {
  return new URL("./assets/cities/", document.baseURI).href;
}

async function decodeBody(res: Response): Promise<string> {
  const buf = new Uint8Array(await res.arrayBuffer());
  const isGzip = buf.length > 2 && buf[0] === 0x1f && buf[1] === 0x8b;
  if (!isGzip) return new TextDecoder().decode(buf);
  const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"));
  return await new Response(stream).text();
}

function parseShard(text: string): Shard {
  const parts = text.split("\n\f\n");
  const names = parts[0].split("\n");
  const ascii = (parts[1] ?? "").split("\n");
  const admin = (parts[2] ?? "").split("\n");
  const lat = (parts[3] ?? "").split("\n");
  const lon = (parts[4] ?? "").split("\n");
  const tz = (parts[5] ?? "").split("\n");
  const district = (parts[6] ?? "").split("\n");
  const adminRows = (parts[7] ?? "").split("\n").filter((l) => l.length > 0);
  const tzNames = (parts[8] ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  const n = names.length;
  const shard: Shard = {
    names,
    folded: new Array(n),
    foldedAscii: new Array(n),
    admin: new Int32Array(n),
    lat: new Float64Array(n),
    lon: new Float64Array(n),
    tz: new Int32Array(n),
    adminName: [],
    adminCountry: [],
    adminCc: [],
    adminAbbr: [],
    adminFold: [],
    tzNames,
    district,
  };
  for (let i = 0; i < n; i++) {
    shard.folded[i] = foldText(names[i]).replace(/,/g, " ");
    shard.foldedAscii[i] = ascii[i] ? foldText(ascii[i]).replace(/,/g, " ") : shard.folded[i];
    shard.admin[i] = parseInt(admin[i] || "0", 36) || 0;
    shard.lat[i] = (parseInt(lat[i] || "0", 10) || 0) / 1000;
    shard.lon[i] = (parseInt(lon[i] || "0", 10) || 0) / 1000;
    shard.tz[i] = parseInt(tz[i] || "0", 36) || 0;
  }
  for (const row of adminRows) {
    const [name, country, cc, abbr] = row.split("|");
    shard.adminName.push(name || "");
    shard.adminCountry.push(country || "");
    shard.adminCc.push(cc || "");
    shard.adminAbbr.push(abbr || "");
    shard.adminFold.push(foldText([name, country, cc === "US" ? "united states usa us" : "", abbr].filter(Boolean).join(" ")).replace(/,/g, " "));
  }
  return shard;
}

export function loadShard(key: string): Promise<Shard> {
  let pending = shardCache.get(key);
  if (!pending) {
    pending = fetch(citiesBase() + key + ".txt", { credentials: "omit" })
      .then((res) => {
        if (!res.ok) throw new Error("City list unavailable");
        return decodeBody(res);
      })
      .then(parseShard)
      .catch((err) => {
        shardCache.delete(key);
        throw err;
      });
    shardCache.set(key, pending);
  }
  return pending;
}

function regionMatches(shard: Shard, adminIndex: number, tokens: string[]): boolean {
  if (!tokens.length) return true;
  const hay = " " + (shard.adminFold[adminIndex] || "");
  return tokens.every((t) => hay.includes(" " + t));
}

function labelFor(shard: Shard, i: number): { label: string; region: string; country: string } {
  const a = shard.admin[i];
  const cc = shard.adminCc[a] || "";
  const region = cc === "US" && shard.adminAbbr[a] ? shard.adminAbbr[a] : shard.adminName[a] || "";
  const country = shard.adminCountry[a] || "";
  const county = (shard.district[i] || "").trim();
  const label = [shard.names[i], county, region, country].filter(Boolean).join(", ");
  return { label, region, country };
}

export async function searchCities(query: string, limit = 8): Promise<CityHit[]> {
  const key = shardKeyFor(query);
  if (!key) return [];
  const shard = await loadShard(key);
  const plain = (s: string) => foldText(s).replace(/,/g, " ").replace(/\s+/g, " ").trim();
  const foldedQuery = plain(query);
  const comma = query.indexOf(",");
  const nameQuery = comma >= 0 ? plain(query.slice(0, comma)) : foldedQuery;
  const regionTokens = comma >= 0 ? plain(query.slice(comma + 1)).split(" ").filter(Boolean) : [];
  const allTokens = foldedQuery.split(" ").filter(Boolean);

  // Buckets: 0 exact name, 1 name prefix, 2 later-word prefix. Rows are stored by
  // population, so collecting in file order keeps every bucket ranked by population.
  const buckets: number[][] = [[], [], []];
  const seenIn = new Set<number>();
  const consider = (i: number, city: string, rest: string[]) => {
    if (!city) return;
    if (!regionMatches(shard, shard.admin[i], rest)) return;
    const folded = shard.folded[i];
    const foldedAscii = shard.foldedAscii[i];
    let bucket = -1;
    if (folded === city || foldedAscii === city) bucket = 0;
    else if (folded.startsWith(city) || foldedAscii.startsWith(city)) bucket = 1;
    else if ((" " + folded).includes(" " + city) || (" " + foldedAscii).includes(" " + city)) bucket = 2;
    if (bucket < 0 || seenIn.has(i)) return;
    seenIn.add(i);
    buckets[bucket].push(i);
  };

  for (let i = 0; i < shard.names.length; i++) {
    if (comma >= 0) {
      consider(i, nameQuery, regionTokens);
    } else {
      consider(i, foldedQuery, []);
      if (allTokens.length > 1) {
        for (let cut = allTokens.length - 1; cut >= 1; cut--) {
          consider(i, allTokens.slice(0, cut).join(" "), allTokens.slice(cut));
        }
      }
    }
  }

  const out: CityHit[] = [];
  for (const bucket of buckets) {
    for (const i of bucket) {
      const { label, region, country } = labelFor(shard, i);
      out.push({
        label,
        name: shard.names[i],
        region,
        country,
        lat: shard.lat[i],
        lon: shard.lon[i],
        tzName: shard.tzNames[shard.tz[i]] || "",
      });
      if (out.length >= limit) return out;
    }
  }
  return out;
}
