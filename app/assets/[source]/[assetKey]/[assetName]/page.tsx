"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "../../../../../components/AppShell";
import AssetModal from "../../../../../components/AssetModal";
import {
  AssetSource,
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
import { sfAdditional, sfAlternative, sfFeatured, jets } from "../../../../../lib/data";
import { Jet, SfItem } from "../../../../../lib/types";

type Asset = Jet | SfItem;

interface AssetPageProps {
  params: {
    source: string;
    assetKey: string;
    assetName: string;
  };
}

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

function getListingId(item: { id?: string; listing_id?: string }): string | undefined {
  return item.listing_id || item.id;
}

function AssetDetailsContent({ source, assetKey, assetName }: {
  source: AssetSource;
  assetKey: string;
  assetName: string;
}) {
  const router = useRouter();
  const [asset, setAsset] = useState<Asset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadAsset() {
      const staticAsset = findStaticAsset(source, assetKey);
      if (staticAsset) {
        setAsset(staticAsset);
        setLoading(false);
        return;
      }

      const searchName = assetName.replace(/-/g, " ");
      const publicResults = await Promise.allSettled([
        getAllListings({ search: searchName, limit: 100 }),
        getCarousels(),
      ]);
      let foundInAvailableSources = publicResults.some((result) => result.status === "fulfilled");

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

  if (loading) {
    return <div className="asset-details-status">Loading asset details…</div>;
  }

  if (error || !asset) {
    return (
      <div className="asset-details-status" role="alert">
        <p>{error || "This asset could not be found."}</p>
        <button type="button" onClick={() => router.push("/")}>
          Back to marketplace
        </button>
      </div>
    );
  }

  return <AssetModal asset={asset} onClose={() => router.push("/")} presentation="page" />;
}

export default function AssetDetailsPage({ params }: AssetPageProps) {
  if (!isAssetSource(params.source)) {
    return <div className="asset-details-status" role="alert">Invalid asset link.</div>;
  }

  const source = params.source;

  return (
    <AppShell showHeader={false}>
      {() => (
        <AssetDetailsContent
          source={source}
          assetKey={params.assetKey}
          assetName={slugify(params.assetName)}
        />
      )}
    </AppShell>
  );
}
