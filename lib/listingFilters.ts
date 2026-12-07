import { Jet } from "./types";
import { sfSpecsFor } from "./data";
import { parsePriceToM } from "./site-context";

export interface ExploreFilterCriteria {
  search?: string;
  maxBudget: number;
  maxBudgetCap?: number;
  jetType?: string;
  minPassengers?: number;
  minRange?: number;
  minYear?: number;
}

/**
 * Shared filter predicate for Featured, Verified, Active, Trending, and 4-Dial views
 * so Pricing, Range, Jet Type, Passengers, and Model Year filters apply uniformly.
 */
export function filterJetsByCriteria(
  list: Jet[],
  criteria: ExploreFilterCriteria,
): Jet[] {
  const q = (criteria.search || "").trim().toLowerCase();
  const typeClean = (criteria.jetType || "").trim().toLowerCase().replace(/_/g, " ");
  const minPax = criteria.minPassengers || 0;
  const minRange = criteria.minRange || 0;
  const minYear = criteria.minYear || 0;
  const budgetCap = criteria.maxBudgetCap ?? 85;

  return list.filter((jet) => {
    if (
      q &&
      !jet.name.toLowerCase().includes(q) &&
      !jet.cat.toLowerCase().includes(q) &&
      !jet.loc.toLowerCase().includes(q)
    ) {
      return false;
    }

    const priceM = parsePriceToM(jet.price);
    if (criteria.maxBudget < budgetCap && priceM > 0 && priceM > criteria.maxBudget) {
      return false;
    }

    if (typeClean && jet.cat && !jet.cat.toLowerCase().includes(typeClean)) {
      return false;
    }

    const fallbackSpecs =
      minPax > 0 || minRange > 0 || minYear > 2010
        ? sfSpecsFor({
            name: jet.name,
            cat: jet.cat || "Light Jet",
            year: jet.year || 2023,
          })
        : null;

    if (minPax > 0 && fallbackSpecs) {
      const effectivePax =
        typeof jet.passengerCapacity === "number" && jet.passengerCapacity > 0
          ? jet.passengerCapacity
          : fallbackSpecs.passengers;
      if (effectivePax < minPax) return false;
    }

    if (minRange > 0 && fallbackSpecs) {
      const effectiveRange =
        typeof jet.rangeNm === "number" && jet.rangeNm > 0
          ? jet.rangeNm
          : fallbackSpecs.range;
      if (effectiveRange < minRange) return false;
    }

    if (minYear > 2010 && fallbackSpecs) {
      const effectiveYear = jet.year || fallbackSpecs.year;
      if (effectiveYear > 0 && effectiveYear < minYear) return false;
    }

    return true;
  });
}
