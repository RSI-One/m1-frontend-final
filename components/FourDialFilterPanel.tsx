"use client";

import FilterRotaryMeter from "./FilterRotaryMeter";

export interface FourDialFilterPanelProps {
  maxPriceM: number;
  minRangeNm: number;
  minPax: number;
  minYear: number;
  onChangeMaxPrice: (val: number) => void;
  onChangeMinRange: (val: number) => void;
  onChangeMinPax: (val: number) => void;
  onChangeMinYear: (val: number) => void;
  onReset?: () => void;
  matchCount?: number;
  title?: string;
}

/**
 * Reusable single-row 4-wheel rotary filter panel (Pricing, Range, Passengers, Model Year)
 * shared by the Homepage inline toggle and the Explore Listings page.
 */
export default function FourDialFilterPanel({
  maxPriceM,
  minRangeNm,
  minPax,
  minYear,
  onChangeMaxPrice,
  onChangeMinRange,
  onChangeMinPax,
  onChangeMinYear,
  onReset,
  matchCount,
  title,
}: FourDialFilterPanelProps) {
  const isDirty =
    maxPriceM < 85 || minRangeNm > 0 || minPax > 0 || minYear > 2010;

  return (
    <div className="four-dial-panel">
      {(title || typeof matchCount === "number" || (isDirty && onReset)) && (
        <div className="four-dial-panel-head">
          <div className="four-dial-panel-left">
            {title && <span className="four-dial-panel-title">{title}</span>}
            {typeof matchCount === "number" && (
              <span className="dial-filters-count">
                {matchCount} {matchCount === 1 ? "Listing" : "Listings"}
              </span>
            )}
          </div>
          {isDirty && onReset && (
            <button
              type="button"
              className="wiz-go-back-btn"
              onClick={onReset}
            >
              Reset Dials
            </button>
          )}
        </div>
      )}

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
            onChange={onChangeMaxPrice}
          />
        </div>

        <div className="dial-wheel-card">
          <div className="dial-wheel-card-head">
            <span>Min Range</span>
            <strong>
              {minRangeNm === 0 ? "Any" : `${minRangeNm.toLocaleString()} NM`}
            </strong>
          </div>
          <FilterRotaryMeter
            label="RANGE"
            value={Math.round(minRangeNm / 250)}
            min={0}
            max={30}
            displayValue={minRangeNm === 0 ? "Any" : `${minRangeNm}`}
            minLabel="0 NM"
            maxLabel="7.5k"
            onChange={(step) => onChangeMinRange(step * 250)}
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
            onChange={onChangeMinPax}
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
            onChange={onChangeMinYear}
          />
        </div>
      </div>
    </div>
  );
}
