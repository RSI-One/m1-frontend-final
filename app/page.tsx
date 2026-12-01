"use client";

import AppShell from "../components/AppShell";
import Hero from "../components/Hero";
import FeaturedSection from "../components/FeaturedSection";
import VerifiedSection from "../components/VerifiedSection";
import ActiveListingsSection from "../components/ActiveListingsSection";
import TrendingSection from "../components/TrendingSection";
import { useSite } from "../lib/site-context";

export default function Page() {
  const { showAllListings } = useSite();

  return (
    <AppShell>
      {({ openAssetPageFromSf, openAssetPageFromJet, openCompareModal, openNewListing, refreshKey }) => (
        <>
          <section className="engine-section" id="workspace">
            <div className="engine-shell engine-shell-hero">
              <Hero />
            </div>
          </section>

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