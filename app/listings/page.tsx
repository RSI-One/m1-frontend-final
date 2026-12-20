"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import AppShell from "../../components/AppShell";
import AssetCard from "../../components/AssetCard";
import CarouselRow from "../../components/CarouselRow";
import FeaturedSection from "../../components/FeaturedSection";
import VerifiedSection from "../../components/VerifiedSection";
import ActiveListingsSection from "../../components/ActiveListingsSection";
import TrendingSection from "../../components/TrendingSection";
import FourDialFilterPanel from "../../components/FourDialFilterPanel";
import { getAllListings, toJet, trackListingView } from "../../lib/api/listings";
import { filterJetsByCriteria } from "../../lib/listingFilters";
import { BUDGET_MAX, useSite } from "../../lib/site-context";
import { Jet } from "../../lib/types";

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const modelParam = searchParams.get("model")?.trim() || "";

  const {
    filterDrawerOpen,
    setFilterDrawerOpen,
    isFilterActive,
    maxBudget,
    setMaxBudget,
    jetType,
    minPassengers,
    setMinPassengers,
    minRange,
    setMinRange,
    minYear,
    setMinYear,
  } = useSite();

  const [matchedListings, setMatchedListings] = useState<Jet[]>([]);
  const [matchLoading, setMatchLoading] = useState(false);

  useEffect(() => {
    if (!modelParam) {
      setMatchedListings([]);
      return;
    }

    let cancelled = false;
    setMatchLoading(true);
    getAllListings({
      search: modelParam,
      min_year: minYear > 2010 ? minYear : undefined,
      limit: 30,
    })
      .then((res) => {
        if (cancelled) return;
        setMatchedListings(res.results.map(toJet));
      })
      .catch(() => {
        if (!cancelled) setMatchedListings([]);
      })
      .finally(() => {
        if (!cancelled) setMatchLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [modelParam, minYear]);

  const filteredMatches = filterJetsByCriteria(matchedListings, {
    maxBudget,
    jetType,
    minPassengers,
    minRange,
    minYear,
  });

  const resetDials = () => {
    setMaxBudget(BUDGET_MAX);
    setMinRange(0);
    setMinPassengers(0);
    setMinYear(2010);
  };

  return (
    <AppShell>
      {({ openAssetPageFromJet, openNewListing, refreshKey }) => (
        <>
          <div className="explore-page-bar">
            <div className="explore-page-left">
              <button
                type="button"
                onClick={() => router.back()}
                className="wiz-go-back-btn"
              >
                ← Back
              </button>
              <h1 className="explore-page-title">Explore Fleet</h1>
            </div>

            <div className="explore-page-actions">
              <button
                type="button"
                className="wiz-go-back-btn"
                onClick={() => router.push("/search")}
              >
                Match Your Jet →
              </button>

              <button
                type="button"
                className={`explore-filter-pill ${filterDrawerOpen || isFilterActive ? "active" : ""}`}
                onClick={() => setFilterDrawerOpen(!filterDrawerOpen)}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="4" y1="21" x2="4" y2="14" />
                  <line x1="4" y1="10" x2="4" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12" y2="3" />
                  <line x1="20" y1="21" x2="20" y2="16" />
                  <line x1="20" y1="12" x2="20" y2="3" />
                  <line x1="1" y1="14" x2="7" y2="14" />
                  <line x1="9" y1="8" x2="15" y2="8" />
                  <line x1="17" y1="16" x2="23" y2="16" />
                </svg>
                Filters
              </button>
            </div>
          </div>

          {/* Same 4 Interactive Dial Wheels at the top of Explore Fleet */}
          <div className="explore-dials-wrap">
            <FourDialFilterPanel
              maxPriceM={maxBudget}
              minRangeNm={minRange}
              minPax={minPassengers}
              minYear={minYear}
              onChangeMaxPrice={setMaxBudget}
              onChangeMinRange={setMinRange}
              onChangeMinPax={setMinPassengers}
              onChangeMinYear={setMinYear}
              onReset={resetDials}
            />
          </div>

          {modelParam && (
            <>
              <div className="explore-model-banner">
                <span>
                  Top rank matches for <strong>{modelParam}</strong> &amp; similar alternatives below
                </span>
                <button
                  type="button"
                  className="wiz-go-back-btn"
                  onClick={() => router.replace("/listings")}
                >
                  Show All Models
                </button>
              </div>

              {(matchLoading || filteredMatches.length > 0) && (
                <section className="below-section" id="matched-model">
                  <CarouselRow
                    headClassName="carousel-block-head"
                    headingTag="h2"
                    title={`Matched Listings — ${modelParam}`}
                    count={filteredMatches.length}
                  >
                    {matchLoading ? (
                      <div style={{ padding: "20px 4px", color: "var(--text-dim)", fontSize: 13.5 }}>
                        Finding active listings for {modelParam}…
                      </div>
                    ) : (
                      filteredMatches.map((jet) => (
                        <AssetCard
                          key={jet.id ?? jet.name}
                          name={jet.name}
                          price={jet.price}
                          cat={jet.cat}
                          loc={jet.loc}
                          image={jet.image}
                          ribbon={jet.featured ? "featured" : "verified"}
                          minimal
                          showRibbon
                          onClick={() => {
                            if (jet.id) trackListingView(jet.id);
                            openAssetPageFromJet(jet);
                          }}
                        />
                      ))
                    )}
                  </CarouselRow>
                </section>
              )}
            </>
          )}

          <FeaturedSection onOpenAsset={openAssetPageFromJet} showAll />
          <VerifiedSection onOpenAsset={openAssetPageFromJet} />
          <ActiveListingsSection
            onOpenAsset={openAssetPageFromJet}
            onOpenNewListing={openNewListing}
            refreshTrigger={refreshKey}
          />
          <TrendingSection onOpenAsset={openAssetPageFromJet} />
        </>
      )}
    </AppShell>
  );
}

export default function ListingsPage() {
  return (
    <Suspense fallback={null}>
      <ExploreContent />
    </Suspense>
  );
}
