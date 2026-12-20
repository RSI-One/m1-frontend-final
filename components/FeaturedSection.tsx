"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Jet } from "../lib/types";
import { jets } from "../lib/data";
import AssetCard from "./AssetCard";
import CarouselRow from "./CarouselRow";
import { useSite } from "../lib/site-context";
import { filterJetsByCriteria } from "../lib/listingFilters";
import { getCarousels, toJet, trackListingView } from "../lib/api/listings";
import { smartSearch, searchResultToJet } from "../lib/api/search";

export default function FeaturedSection({
  onOpenAsset,
  showAll = false,
}: {
  onOpenAsset: (jet: Jet) => void;
  showAll?: boolean;
}) {
  const {
    search,
    setSearch,
    didYouMean,
    setDidYouMean,
    maxBudget,
    jetType,
    minPassengers,
    minRange,
    minYear,
    showAllListings,
  } = useSite();

  const [featured, setFeatured] = useState<Jet[]>([]);
  const [searchResults, setSearchResults] = useState<Jet[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDemoData, setIsDemoData] = useState(false);
  const requestId = useRef(0);

  // Load initial featured carousel
  const loadFeatured = useCallback(() => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError(null);
    getCarousels({ min_year: minYear > 2010 ? minYear : undefined })
      .then((data) => {
        if (currentRequestId !== requestId.current) return;
        const results = (data.featured || []).map(toJet);
        setFeatured(results.length > 0 ? results : minYear > 2010 ? [] : jets);
        setIsDemoData(false);
        setError(null);
      })
      .catch((err) => {
        if (currentRequestId !== requestId.current) return;
        console.error(err);
        setFeatured(jets);
        setIsDemoData(true);
        setError(null);
      })
      .finally(() => {
        if (currentRequestId !== requestId.current) return;
        setLoading(false);
      });
  }, [minYear]);

  useEffect(() => {
    loadFeatured();
    return () => {
      requestId.current += 1;
    };
  }, [loadFeatured]);

  // When search query is entered, perform smart search from backend
  useEffect(() => {
    if (!search.trim()) {
      setSearchResults(null);
      setDidYouMean(null);
      return;
    }

    let cancelled = false;
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await smartSearch({ q: search.trim() });
        if (cancelled) return;
        if (data.did_you_mean && data.did_you_mean.toLowerCase() !== search.trim().toLowerCase()) {
          setDidYouMean(data.did_you_mean);
        } else {
          setDidYouMean(null);
        }
        setSearchResults(data.results.map(searchResultToJet));
        setError(null);
      } catch (err) {
        console.error("Search error:", err);
        if (!cancelled) setError("Failed to perform search.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [search, setDidYouMean]);

  const handleOpen = (jet: Jet) => {
    if (jet.id) trackListingView(jet.id);
    onOpenAsset(jet);
  };

  const pool = searchResults !== null ? searchResults : (showAll || showAllListings ? featured : featured.slice(0, 6));
  const filtered = filterJetsByCriteria(pool, {
    maxBudget,
    jetType,
    minPassengers,
    minRange,
    minYear,
  });

  const sectionTitle = search.trim()
    ? `Search Results for "${search}"`
    : isDemoData
    ? "Featured Listings — Demo data (backend offline)"
    : "Featured Listings";

  const handleApplyDidYouMean = (correction: string) => {
    setSearch(correction);
    setDidYouMean(null);
  };

  return (
    <section className="below-section" id="featured">
      {/* "Did you mean" Banner only shown if spelling is misspelled */}
      {search && didYouMean && didYouMean.toLowerCase() !== search.trim().toLowerCase() && (
        <div
          style={{
            maxWidth: 1380,
            margin: "0 auto 20px auto",
            padding: "12px 20px",
            background: "var(--panel)",
            border: "1px solid var(--hairline)",
            borderRadius: 14,
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontSize: 14,
            color: "var(--text)",
          }}
        >
          <span style={{ color: "var(--text-dim)" }}>Did you mean:</span>
          <button
            type="button"
            onClick={() => handleApplyDidYouMean(didYouMean)}
            style={{
              background: "transparent",
              border: "none",
              color: "var(--accent-blue-strong)",
              fontWeight: 700,
              cursor: "pointer",
              textDecoration: "underline",
              textUnderlineOffset: 3,
              fontSize: 14,
              padding: 0,
            }}
          >
            {didYouMean}
          </button>
        </div>
      )}

      <CarouselRow headClassName="carousel-block-head" headingTag="h2" title={sectionTitle}>
        {loading ? (
          <div style={{ padding: "24px 4px", color: "var(--muted, var(--text-dim))", fontSize: 13.5 }}>
            {search.trim() ? "Searching aircraft fleet…" : "Loading featured listings…"}
          </div>
        ) : error ? (
          <div style={{ padding: "24px 4px", color: "#c0392b", fontSize: 13.5, display: "flex", alignItems: "center", gap: 12 }}>
            <span>{error}</span>
            <button
              type="button"
              onClick={loadFeatured}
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
            No listings match &ldquo;{search}&rdquo;. Try another model or filter.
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
              ribbon={search.trim() ? undefined : "featured"}
              minimal
              showRibbon={!search.trim()}
              onClick={() => handleOpen(jet)}
            />
          ))
        )}
      </CarouselRow>
    </section>
  );
}