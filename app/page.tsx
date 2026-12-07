"use client";

import { useState } from "react";
import AppShell from "../components/AppShell";
import Hero from "../components/Hero";
import FeaturedSection from "../components/FeaturedSection";
import VerifiedSection from "../components/VerifiedSection";
import ActiveListingsSection from "../components/ActiveListingsSection";
import TrendingSection from "../components/TrendingSection";
import FourDialFilterPanel from "../components/FourDialFilterPanel";
import { BUDGET_MAX, useSite } from "../lib/site-context";

export default function Page() {
  const {
    showAllListings,
    maxBudget,
    setMaxBudget,
    minRange,
    setMinRange,
    minPassengers,
    setMinPassengers,
    minYear,
    setMinYear,
  } = useSite();

  const [dialOpen, setDialOpen] = useState(false);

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
          <section className="engine-section" id="workspace">
            <div className="engine-shell engine-shell-hero">
              <Hero />
            </div>
          </section>

          <div className="home-dial-filter-bar">
            <button
              type="button"
              className="asset-dial-filter-btn"
              aria-expanded={dialOpen}
              onClick={() => setDialOpen((prev) => !prev)}
            >
              {dialOpen ? "Hide Dial Filters ↑" : "Filter Fleet by Dials ↓"}
            </button>
          </div>

          {dialOpen && (
            <section className="home-dial-results-wrap" aria-label="Filter fleet by dials">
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
            </section>
          )}

          <FeaturedSection onOpenAsset={openAssetPageFromJet} />
          <VerifiedSection onOpenAsset={openAssetPageFromJet} />

          {showAllListings ? (
            <>
              <ActiveListingsSection
                onOpenAsset={openAssetPageFromJet}
                onOpenNewListing={openNewListing}
                refreshTrigger={refreshKey}
              />
              <TrendingSection onOpenAsset={openAssetPageFromJet} />
            </>
          ) : null}

          {/* Bottom Dock Clearance Spacing */}
          <div className="pb-16 sm:pb-24 pointer-events-none" aria-hidden="true" />
        </>
      )}
    </AppShell>
  );
}
