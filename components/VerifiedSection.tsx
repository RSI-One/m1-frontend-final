"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Jet } from "../lib/types";
import { jets } from "../lib/data";
import AssetCard from "./AssetCard";
import CarouselRow from "./CarouselRow";
import { useSite } from "../lib/site-context";
import { filterJetsByCriteria } from "../lib/listingFilters";
import { getCarousels, toJet, trackListingView } from "../lib/api/listings";

export default function VerifiedSection({ onOpenAsset }: { onOpenAsset: (jet: Jet) => void }) {
  const { search, maxBudget, jetType, minPassengers, minRange, minYear, showAllListings } = useSite();

  const [verified, setVerified] = useState<Jet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDemoData, setIsDemoData] = useState(false);
  const requestId = useRef(0);

  const loadVerified = useCallback(() => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError(null);
    getCarousels({ min_year: minYear > 2010 ? minYear : undefined })
      .then((data) => {
        if (currentRequestId !== requestId.current) return;
        const allVerified = (data.verified || []).map(toJet);
        setVerified(allVerified.length > 0 ? allVerified : minYear > 2010 ? [] : jets);
        setIsDemoData(false);
        setError(null);
      })
      .catch((err) => {
        if (currentRequestId !== requestId.current) return;
        console.error(err);
        setVerified(jets);
        setIsDemoData(true);
        setError(null);
      })
      .finally(() => {
        if (currentRequestId !== requestId.current) return;
        setLoading(false);
      });
  }, [minYear]);

  useEffect(() => {
    loadVerified();
    return () => {
      requestId.current += 1;
    };
  }, [loadVerified]);

  const handleOpen = (jet: Jet) => {
    if (jet.id) trackListingView(jet.id);
    onOpenAsset(jet);
  };

  const pool = verified;
  const filtered = filterJetsByCriteria(pool, {
    search,
    maxBudget,
    jetType,
    minPassengers,
    minRange,
    minYear,
  });

  if (!loading && filtered.length === 0 && !search.trim()) return null;

  return (
    <section className="below-section" id="verified">
      <CarouselRow
        headClassName="carousel-block-head"
        headingTag="h2"
        title={isDemoData ? "Verified Listings — Demo data (backend offline)" : "Verified Listings"}
      >
        {loading ? (
          <div style={{ padding: "24px 4px", color: "var(--muted, var(--text-dim))", fontSize: 13.5 }}>
            Loading verified listings…
          </div>
        ) : error ? (
          <div style={{ padding: "24px 4px", color: "#c0392b", fontSize: 13.5, display: "flex", alignItems: "center", gap: 12 }}>
            <span>{error}</span>
            <button
              type="button"
              onClick={loadVerified}
              style={{
                background: "transparent",
                border: "1px solid var(--hairline)",
                color: "var(--text)",
                borderRadius: 4,
                padding: "2px 8px",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Retry
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: "24px 4px", color: "var(--muted, var(--text-dim))", fontSize: 13.5 }}>
            No listings match your search or filters.
          </div>
        ) : (
          filtered.map((jet) => (
            <AssetCard
              key={jet.id ?? jet.name}
              name={jet.name}
              price={jet.price}
              cat={jet.cat}
              loc={jet.loc}
              image={jet.image}
              ribbon="verified"
              minimal
              showRibbon
              onClick={() => handleOpen(jet)}
            />
          ))
        )}
      </CarouselRow>
    </section>
  );
}