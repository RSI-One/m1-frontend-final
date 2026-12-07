import { jets, sfAdditional, sfAlternative, sfFeatured, sfSpecsFor } from "./data";
import { EAcquisitionMatch } from "./api/eAcquisition";
import { SfItem } from "./types";

export interface ShowroomSfItem extends SfItem {
  rangeNm?: number | null;
  passengerCapacity?: number | null;
}

export function extractFirstMediaUrl(mediaUrls: unknown): string {
  if (!Array.isArray(mediaUrls)) return "";
  for (const entry of mediaUrls) {
    if (typeof entry === "string" && entry.trim()) return entry;
    if (entry && typeof entry === "object") {
      const url =
        (entry as Record<string, unknown>).url ??
        (entry as Record<string, unknown>).file_url;
      if (typeof url === "string" && url.trim()) return url;
    }
  }
  return "";
}

export function mapJetTypeToCat(
  jetType?: string | null,
  assetSubtype?: unknown,
  fallbackCat?: string | null,
): string {
  const raw = String(assetSubtype || jetType || fallbackCat || "").toLowerCase();
  if (raw.includes("light")) return "Light Jet";
  if (raw.includes("mid")) return "Mid-Size Jet";
  if (raw.includes("ultra_long") || raw.includes("long_range")) return "Long Range Jet";
  if (raw.includes("heavy")) return "Heavy Jet";
  if (raw.includes("vip") || raw.includes("airliner") || raw.includes("narrowbody")) return "VIP Airliner";
  if (raw.includes("turbo") || raw.includes("piston")) return "Turboprop";
  if (raw.includes("heli")) return "Helicopter";
  return fallbackCat || "Aircraft";
}

const categoryImagePools: Record<string, string[]> = {
  "Light Jet": ["/images/phenom300e.jpeg", "/images/sf-jet-01.jpg", "/images/sf-jet-02.jpg", "/images/sf-jet-03.jpg"],
  "Mid-Size Jet": ["/images/citationlatitude.jpg", "/images/praetor600.jpg", "/images/legacy500.jpg", "/images/sf-jet-04.jpg", "/images/sf-jet-05.jpg", "/images/sf-jet-09.jpg"],
  "Heavy Jet": ["/images/challenger350.jpg", "/images/g650er.jpeg", "/images/sf-jet-07.jpg", "/images/sf-jet-08.jpg", "/images/sf-jet-09.jpg"],
  "Long Range Jet": ["/images/global7500.jpeg", "/images/falcon8x.jpeg", "/images/g700.jpeg", "/images/sf-jet-10.jpg"],
  "VIP Airliner": ["/images/lineage1000e.jpg", "/images/sf-jet-03.jpg", "/images/sf-jet-04.jpg"],
  Turboprop: ["/images/sf-jet-05.jpg", "/images/sf-jet-06.jpg"],
  Helicopter: ["/images/sf-jet-07.jpg", "/images/sf-jet-08.jpg"],
};

export function findFallbackImage(name: string, cat?: string): string {
  const lower = name.toLowerCase();
  const localPool = [...jets, ...sfFeatured, ...sfAlternative, ...sfAdditional];
  const matched = localPool.find((item) => {
    const itemName = item.name.toLowerCase();
    return (
      lower.includes(itemName) ||
      itemName.includes(lower) ||
      (lower.includes("g650") && itemName.includes("g650")) ||
      (lower.includes("7500") && itemName.includes("7500")) ||
      (lower.includes("falcon 8x") && itemName.includes("falcon 8x")) ||
      (lower.includes("praetor 600") && itemName.includes("praetor 600")) ||
      (lower.includes("latitude") && itemName.includes("latitude")) ||
      (lower.includes("challenger 350") && itemName.includes("challenger 350")) ||
      (lower.includes("phenom 300") && itemName.includes("phenom 300")) ||
      (lower.includes("g700") && itemName.includes("g700")) ||
      (lower.includes("legacy 500") && itemName.includes("legacy 500")) ||
      (lower.includes("lineage 1000") && itemName.includes("lineage 1000"))
    );
  });
  if (matched?.image) return matched.image;

  const pool = categoryImagePools[cat || ""] || ["/images/sf-jet-01.jpg", "/images/sf-jet-02.jpg", "/images/sf-jet-04.jpg", "/images/sf-jet-08.jpg"];
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length];
}

export function mapMatchToSfItem(match: EAcquisitionMatch): ShowroomSfItem {
  const valuation =
    typeof match.market_valuation === "number" && match.market_valuation > 0
      ? match.market_valuation
      : typeof match.price === "number" && match.price > 0
      ? match.price
      : null;

  const formattedPrice =
    valuation !== null
      ? valuation >= 1_000_000
        ? `$${(valuation / 1_000_000).toFixed(1)}M`
        : `$${valuation.toLocaleString()}`
      : undefined;

  const name =
    match.aircraft_name ||
    [match.manufacturer, match.model, match.variant]
      .filter(Boolean)
      .join(" ") ||
    "Unnamed Asset";

  const cat = mapJetTypeToCat(
    match.jet_type,
    match.asset_subtype ?? match.asset_category,
    match.manufacturer,
  );

  const image =
    (typeof match.thumbnail === "string" && match.thumbnail.trim()) ||
    (typeof match.thumbnail_url === "string" && match.thumbnail_url.trim()) ||
    extractFirstMediaUrl(match.media_urls) ||
    findFallbackImage(name, cat);

  const prod =
    match.production_info && typeof match.production_info === "object"
      ? (match.production_info as Record<string, unknown>)
      : null;
  const perf =
    match.performance_metrics && typeof match.performance_metrics === "object"
      ? (match.performance_metrics as Record<string, unknown>)
      : null;

  const rawYear =
    match.year_of_manufacture ??
    (prod?.release_year ? Number(String(prod.release_year).slice(0, 4)) : 0);

  return {
    id: match.asset_id || match.listing_id,
    name,
    cat,
    year: Number.isFinite(rawYear) ? Number(rawYear) : 0,
    image,
    price: formattedPrice,
    isCatalogAsset: true,
    engine:
      typeof match.engine_configuration === "string" && match.engine_configuration.trim()
        ? match.engine_configuration
        : undefined,
    rangeNm: typeof match.range_nm === "number" ? match.range_nm : null,
    passengerCapacity:
      typeof match.passenger_capacity === "number" ? match.passenger_capacity : null,
    cruiseSpeed: (perf?.max_cruise_speed as string | number | undefined) ?? null,
    cabinVolume: (perf?.cabin_volume as string | number | undefined) ?? null,
    mtowKg: typeof match.mtow_kg === "number" ? match.mtow_kg : null,
    productionStatus:
      typeof prod?.production_status === "string" ? prod.production_status : null,
    website: typeof prod?.website === "string" ? prod.website : null,
    marketValuation: valuation,
  };
}

/** Resolve numeric range (NM) for sorting and display, falling back to spec lookup. */
export function getEffectiveRangeNm(item: ShowroomSfItem): number {
  if (typeof item.rangeNm === "number" && item.rangeNm > 0) {
    return item.rangeNm;
  }
  return sfSpecsFor(item).range;
}

/**
 * Group aircraft sharing the exact same thumbnail image contiguously,
 * sorting each image group from least range (NM) to maximum range.
 * Groups stay packed row-by-row with no empty slots between groups.
 */
export function groupFleetByImageAndRange(items: ShowroomSfItem[]): ShowroomSfItem[] {
  const groups = new Map<string, ShowroomSfItem[]>();

  for (const item of items) {
    const key = (item.image || "").trim().toLowerCase() || "__no_image__";
    const bucket = groups.get(key);
    if (bucket) {
      bucket.push(item);
    } else {
      groups.set(key, [item]);
    }
  }

  const ordered: ShowroomSfItem[] = [];
  for (const bucket of groups.values()) {
    bucket.sort((a, b) => {
      const rangeDiff = getEffectiveRangeNm(a) - getEffectiveRangeNm(b);
      if (rangeDiff !== 0) return rangeDiff;
      const paxA = a.passengerCapacity ?? sfSpecsFor(a).passengers;
      const paxB = b.passengerCapacity ?? sfSpecsFor(b).passengers;
      if (paxA !== paxB) return paxA - paxB;
      return a.name.localeCompare(b.name);
    });
    ordered.push(...bucket);
  }

  return ordered;
}
