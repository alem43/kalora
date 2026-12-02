import data from "../data/usda-foods.json" with {type: "json"};
import {rankFoods, sameWord, words, type UsdaFood} from "./food-search.js";

// Built by scripts/build-usda-index.mjs from USDA's Foundation, SR Legacy and
// FNDDS downloads. Values are per 100 g, after the same energy, carbohydrate
// and sugar fallbacks as normalizeFood.
type Row = [
  fdcId: number,
  dataType: number,
  description: string,
  foodCategory: string,
  kcal: number,
  protein: number,
  fat: number,
  carbs: number,
  fiber: number | null,
  sugar: number | null,
];

const entries = (data.foods as unknown as Row[]).map((row) => {
  const [fdcId, type, description, foodCategory, kcal, protein, fat, carbs, fiber, sugar] = row;
  const nutrients: Array<[number, string, number | null]> = [
    [1008, "KCAL", kcal],
    [1003, "G", protein],
    [1004, "G", fat],
    [1005, "G", carbs],
    [1079, "G", fiber],
    [2000, "G", sugar],
  ];
  const food: UsdaFood = {
    fdcId,
    description,
    dataType: data.dataTypes[type],
    foodCategory,
    foodNutrients: nutrients
      .filter(([, , value]) => value !== null)
      .map(([nutrientId, unitName, value]) => ({nutrientId, unitName, value})),
  };
  return {food, words: words(description)};
});

export const indexSources = data.sources;

// Everyday names for foods USDA files under another name. Their results come
// first; the search as typed still follows.
const REWRITES: Record<string, string> = {
  milkshake: "milk shake",
  soda: "soft drink",
  cola: "soft drink cola",
  coke: "soft drink cola",
  fries: "french fries",
};

function rankedMatches(query: string, allowed: Set<string>): UsdaFood[] {
  const queryWords = words(query);
  if (queryWords.length === 0) return [];
  const matches = entries.flatMap((entry) => {
    if (!allowed.has(entry.food.dataType ?? "")) return [];
    if (!queryWords.every((q) => entry.words.some((w) => sameWord(q, w)))) return [];
    // There is no USDA order here, so the tie-break favours shorter names:
    // "Rice, white, cooked" before a ten-part restaurant description.
    return [{food: entry.food, position: Math.min(15, entry.words.length - queryWords.length)}];
  });
  return rankFoods(query, matches);
}

/**
 * Searches every food in the index, so the generic entry is found even when
 * USDA's own relevance order would leave it out of the first page.
 */
export function searchIndex(query: string, types: string[], limit = 25): UsdaFood[] {
  const allowed = new Set(types);
  const rewrite = REWRITES[query.trim().toLowerCase()];
  const results = rewrite
    ? [...rankedMatches(rewrite, allowed), ...rankedMatches(query, allowed)]
    : rankedMatches(query, allowed);
  const seen = new Set<number>();
  return results
    .filter((food) => !seen.has(food.fdcId) && seen.add(food.fdcId))
    .slice(0, limit);
}
