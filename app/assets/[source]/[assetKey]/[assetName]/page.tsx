"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AppShell from "../../../../../components/AppShell";
import AssetModal from "../../../../../components/AssetModal";
import {
  AssetSource,
  getAssetDetailsHref,
  getAssetFallbackKey,
  slugify,
} from "../../../../../lib/asset-navigation";
import {
  getAllListings,
  getCarousels,
  sellerListingToJet,
  toJet,
  toSfItem,
} from "../../../../../lib/api/listings";
import { getListing } from "../../../../../lib/api/sellerListings";
import { getEAcquisitionAssetById } from "../../../../../lib/api/eAcquisition";
import { mapMatchToSfItem } from "../../../../../lib/wizardHelpers";
import { sfAdditional, sfAlternative, sfFeatured, jets } from "../../../../../lib/data";
import { Jet, SfItem } from "../../../../../lib/types";

type Asset = Jet | SfItem;

function isAssetSource(source: string): source is AssetSource {
  return source === "jet" || source === "sf";
}

function findStaticAsset(source: AssetSource, assetKey: string): Asset | null {
  const assets: Asset[] =
    source === "jet"
      ? jets
      : [...sfFeatured, ...sfAlternative, ...sfAdditional];

  return assets.find((asset) => getAssetFallbackKey(asset) === assetKey) ?? null;
}

function parsePriceNumeric(priceStr?: string): number {
  if (!priceStr) return Number.POSITIVE_INFINITY;
  const cleaned = priceStr.replace(/,/g, "").trim().toUpperCase();
  const match = cleaned.match(/[\d.]+/);
  if (!match) return Number.POSITIVE_INFINITY;
  const num = parseFloat(match[0]);
  if (!Number.isFinite(num)) return Number.POSITIVE_INFINITY;
  if (cleaned.includes("M")) return num * 1_000_000;
  if (cleaned.includes("K")) return num * 1_000;
  return num;
}

function sortJetsByPriceAsc(list: Jet[]): Jet[] {
  return [...list].sort((a, b) => {
    const diff = parsePriceNumeric(a.price) - parsePriceNumeric(b.price);
    if (diff !== 0) return diff;
    return a.name.localeCompare(b.name);
  });
}

function getListingId(item: { id?: string; listing_id?: string }): string | undefined {
  return item.listing_id || item.id;
}

function AssetDetailsContent({ source, assetKey, assetName, onOpenConversation }: {
  source: AssetSource;
  assetKey: string;
  assetName: string;
  onOpenConversation: (conversationId: string) => void;
}) {
  const router = useRouter();
  const [asset, setAsset] = useState<Asset | null>(null);
  const [switchableListings, setSwitchableListings] = useState<Jet[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadAsset() {
      const carouselsPromise =
        source === "jet" ? getCarousels().catch(() => null) : Promise.resolve(null);

      carouselsPromise.then((carouselsData) => {
        if (cancelled || !carouselsData) return;
        const poolRaw = [...carouselsData.featured, ...carouselsData.verified];
        const deduped = new Map<string, Jet>();
        for (const item of poolRaw) {
          const jetItem = toJet(item);
          const key = jetItem.id || getAssetFallbackKey(jetItem);
          if (!deduped.has(key)) {
            deduped.set(key, jetItem);
          }
        }
        if (deduped.size > 0) {
          setSwitchableListings(sortJetsByPriceAsc(Array.from(deduped.values())));
        } else {
          setSwitchableListings(sortJetsByPriceAsc(jets));
        }
      });

      const staticAsset = findStaticAsset(source, assetKey);
      if (staticAsset) {
        setAsset(staticAsset);
        setLoading(false);
        return;
      }

      let foundInAvailableSources = false;

      if (source === "sf") {
        try {
          const catalogAsset = await getEAcquisitionAssetById(assetKey);
          if (!cancelled && catalogAsset) {
            setAsset(mapMatchToSfItem(catalogAsset));
            setLoading(false);
            return;
          }
        } catch (reason) {
          console.debug("Asset ID not found in manufacturer catalog, checking public listings:", reason);
        }
      }

      const searchName = assetName.replace(/-/g, " ");
      const publicResults = await Promise.allSettled([
        getAllListings({ search: searchName, limit: 100 }),
        carouselsPromise.then((res) => res ?? { featured: [], verified: [], new: [], general: [] }),
      ]);
      foundInAvailableSources = publicResults.some((result) => result.status === "fulfilled");

      const publicItems = publicResults.flatMap((result) => {
        if (result.status === "rejected") {
          console.error("Could not load public assets for the details page:", result.reason);
          return [];
        }
        return "results" in result.value
          ? result.value.results
          : [
              ...result.value.featured,
              ...result.value.verified,
              ...result.value.new,
              ...result.value.general,
            ];
      });

      const publicMatch = publicItems.find((item) => getListingId(item) === assetKey);
      if (publicMatch) {
        const resolved = source === "jet" ? toJet(publicMatch) : toSfItem(publicMatch);
        if (!cancelled) {
          setAsset(resolved);
          setLoading(false);
        }
        return;
      }

      if (source === "jet") {
        try {
          const ownListing = await getListing(assetKey);
          foundInAvailableSources = true;
          if (!cancelled) {
            setAsset(sellerListingToJet(ownListing));
            setLoading(false);
            return;
          }
        } catch (reason) {
          console.error("Could not load seller listings for the details page:", reason);
        }
      }

      if (!cancelled) {
        setError(
          foundInAvailableSources
            ? "This asset could not be found. It may no longer be available."
            : "Asset details could not be loaded. Please try again."
        );
        setLoading(false);
      }
    }

    loadAsset().catch((reason) => {
      console.error("Could not load asset details:", reason);
      if (!cancelled) {
        setError("Asset details could not be loaded. Please try again.");
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [assetKey, assetName, source]);

  const backHref = source === "sf" ? "/search" : "/";

  if (loading) {
    return <div className="asset-details-status">Loading asset details…</div>;
  }

  if (error || !asset) {
    return (
      <div className="asset-details-status" role="alert">
        <p>{error || "This asset could not be found."}</p>
        <button type="button" onClick={() => router.push(backHref)}>
          {source === "sf" ? "Back to Match Your Jet" : "Back to marketplace"}
        </button>
      </div>
    );
  }

  const handleSwitchListing = (nextAsset: Asset) => {
    setAsset(nextAsset);
    if (typeof window !== "undefined") {
      window.history.replaceState(
        null,
        "",
        getAssetDetailsHref(source, nextAsset),
      );
    }
  };

  return (
    <AssetModal
      asset={asset}
      assetMode={source === "sf" ? "asset" : "listing"}
      switchableListings={source === "jet" ? switchableListings : undefined}
      onSwitchAsset={source === "jet" ? handleSwitchListing : undefined}
      onOpenConversation={onOpenConversation}
      onClose={() => router.push(backHref)}
      presentation="page"
    />
  );
}

export default function AssetDetailsPage() {
  const params = useParams<{ source: string; assetKey: string; assetName: string }>();

  if (!isAssetSource(params.source)) {
    return <div className="asset-details-status" role="alert">Invalid asset link.</div>;
  }

  const source = params.source;

  return (
    <AppShell>
      {({ openConversation }) => (
        <AssetDetailsContent
          source={source}
          assetKey={params.assetKey}
          assetName={slugify(params.assetName)}
          onOpenConversation={openConversation}
        />
      )}
    </AppShell>
  );
}
