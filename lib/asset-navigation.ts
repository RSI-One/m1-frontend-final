import { Jet, SfItem } from "./types";

export type AssetSource = "jet" | "sf";
export type AssetDetailsAsset = Jet | SfItem;

export function getAssetFallbackKey(asset: AssetDetailsAsset): string {
  const year = "year" in asset ? asset.year : undefined;
  return slugify([asset.name, asset.cat, year].filter(Boolean).join(" "));
}

export function getAssetDetailsHref(source: AssetSource, asset: AssetDetailsAsset): string {
  const assetKey = asset.id || getAssetFallbackKey(asset);

  return `/assets/${source}/${encodeURIComponent(assetKey)}/${encodeURIComponent(slugify(asset.name))}`;
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
