"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "../../../components/AppShell";
import AssetCard from "../../../components/AssetCard";
import FilterRotaryMeter from "../../../components/FilterRotaryMeter";
import { getCarousels, toJet, trackListingView } from "../../../lib/api/listings";
import { jets, sfSpecsFor } from "../../../lib/data";
import { parsePriceToM } from "../../../lib/site-context";
import { Jet } from "../../../lib/types";

export default function DialFiltersPage() {
  const router = useRouter();
  const [listings, setListings] = useState<Jet[]>([]);
  const [loading, setLoading] = useState(true);

  const [maxPriceM, setMaxPriceM] = useState(85);
  const [minRangeNm, setMinRangeNm] = useState(0);
  const [minPax, setMinPax] = useState(0);
  const [minYear, setMinYear] = useState(2010);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getCarousels({ min_year: minYear > 2010 ? minYear : undefined })
      .then((data) => {
        if (cancelled) return;
        const poolRaw = [
          ...(data.featured || []),
          ...(data.verified || []),
          ...(data.new || []),
          ...(data.general || []),
        ];
        const deduped = new Map<string, Jet>();
        for (const item of poolRaw) {
          const j = toJet(item);
          const key = j.id || j.name.toLowerCase();
          if (!deduped.has(key)) {
            deduped.set(key, j);
          }
        }
        const resolved = Array.from(deduped.values());
        setListings(resolved.length > 0 ? resolved : minYear > 2010 ? [] : jets);
      })
      .catch(() => {
        if (!cancelled) setListings(jets);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [minYear]);

  const filtered = useMemo(() => {
    return listings.filter((item) => {
      const priceM = parsePriceToM(item.price);
      if (maxPriceM < 85 && priceM > 0 && priceM > maxPriceM) {
        return false;
      }
      const specs = sfSpecsFor({
        name: item.name,
        cat: item.cat || "Light Jet",
        year: item.year || 2023,
      });
      const effectiveRange =
        typeof item.rangeNm === "number" && item.rangeNm > 0
          ? item.rangeNm
          : specs.range;
      if (minRangeNm > 0 && effectiveRange < minRangeNm) {
        return false;
      }
      const effectivePax =
        typeof item.passengerCapacity === "number" && item.passengerCapacity > 0
          ? item.passengerCapacity
          : specs.passengers;
      if (minPax > 0 && effectivePax < minPax) {
        return false;
      }
      const effectiveYear = item.year || specs.year;
      if (minYear > 2010 && effectiveYear > 0 && effectiveYear < minYear) {
        return false;
      }
      return true;
    });
  }, [listings, maxPriceM, minRangeNm, minPax, minYear]);

  const isDirty =
    maxPriceM < 85 || minRangeNm > 0 || minPax > 0 || minYear > 2010;

  const resetDials = () => {
    setMaxPriceM(85);
    setMinRangeNm(0);
    setMinPax(0);
    setMinYear(2010);
  };

  return (
    <AppShell>
      {({ openAssetPageFromJet }) => (
        <div className="dial-filters-page">
          <div className="dial-filters-topbar">
            <div className="dial-filters-left">
              <button
                type="button"
                className="wiz-go-back-btn"
                onClick={() => router.back()}
              >
                ← Go Back
              </button>
              <h1 className="dial-filters-title">Fleet Dial Filters</h1>
            </div>

            <div className="dial-filters-meta">
              <span className="dial-filters-count">
                {filtered.length} {filtered.length === 1 ? "Listing" : "Listings"}
              </span>
              {isDirty && (
                <button
                  type="button"
                  className="wiz-go-back-btn"
                  onClick={resetDials}
                >
                  Reset Dials
                </button>
              )}
            </div>
          </div>

          {/* Single Top Row of 4 Wheels */}
          <div className="dial-wheels-row">
            <div className="dial-wheel-card">
              <div className="dial-wheel-card-head">
                <span>Max Price</span>
                <strong>{maxPriceM >= 85 ? "All" : `$${maxPriceM}M`}</strong>
              </div>
              <FilterRotaryMeter
                label="BUDGET"
                value={maxPriceM}
                min={10}
                max={85}
                displayValue={maxPriceM >= 85 ? "All" : `$${maxPriceM}M`}
                minLabel="$10M"
                maxLabel="All"
                onChange={setMaxPriceM}
              />
            </div>

            <div className="dial-wheel-card">
              <div className="dial-wheel-card-head">
                <span>Min Range</span>
                <strong>{minRangeNm === 0 ? "Any" : `${minRangeNm.toLocaleString()} NM`}</strong>
              </div>
              <FilterRotaryMeter
                label="RANGE"
                value={Math.round(minRangeNm / 250)}
                min={0}
                max={30}
                displayValue={minRangeNm === 0 ? "Any" : `${minRangeNm}`}
                minLabel="0 NM"
                maxLabel="7.5k"
                onChange={(step) => setMinRangeNm(step * 250)}
              />
            </div>

            <div className="dial-wheel-card">
              <div className="dial-wheel-card-head">
                <span>Passengers</span>
                <strong>{minPax === 0 ? "Any" : `${minPax}+ pax`}</strong>
              </div>
              <FilterRotaryMeter
                label="CAPACITY"
                value={minPax}
                min={0}
                max={19}
                displayValue={minPax === 0 ? "Any" : `${minPax}+`}
                minLabel="Any"
                maxLabel="19+"
                onChange={setMinPax}
              />
            </div>

            <div className="dial-wheel-card">
              <div className="dial-wheel-card-head">
                <span>Model Year</span>
                <strong>{minYear <= 2010 ? "Any" : `${minYear}+`}</strong>
              </div>
              <FilterRotaryMeter
                label="YEAR"
                value={minYear}
                min={2010}
                max={2025}
                displayValue={minYear <= 2010 ? "Any" : `${minYear}+`}
                minLabel="Any"
                maxLabel="2025"
                onChange={setMinYear}
              />
            </div>
          </div>

          {/* Simple Listing Cards Results Grid Below */}
          {loading ? (
            <div className="dial-results-empty">Loading aircraft listings…</div>
          ) : filtered.length === 0 ? (
            <div className="dial-results-empty">
              No aircraft listings match these dial settings.
            </div>
          ) : (
            <div className="dial-results-grid">
              {filtered.map((jet) => (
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
              ))}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
