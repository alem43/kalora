export type UsdaNutrient = {
  nutrientId: number;
  unitName?: string;
  value?: number | null;
};

export type UsdaFood = {
  fdcId: number;
  description: string;
  dataType?: string;
  foodCategory?: string;
  foodNutrients?: UsdaNutrient[];
};

const ENERGY_KCAL = 1008;
const PROTEIN = 1003;
const FAT = 1004;
const CARBS = 1005;
const FIBER = 1079;
const SUGARS = 2000;

const SOURCES: Record<number, Array<[id: number, unit: string]>> = {
  [ENERGY_KCAL]: [
    [1008, "KCAL"],
    [2048, "KCAL"],
    [2047, "KCAL"],
  ],
  [PROTEIN]: [[1003, "G"]],
  [FAT]: [[1004, "G"]],
  [CARBS]: [
    [1005, "G"],
    [1050, "G"],
  ],
  [FIBER]: [[1079, "G"]],
  [SUGARS]: [
    [2000, "G"],
    [1063, "G"],
  ],
};

function valueOf(food: UsdaFood, id: number, unit: string) {
  const nutrient = food.foodNutrients?.find(
    (n) =>
      n.nutrientId === id &&
      (n.unitName === undefined || n.unitName.toUpperCase() === unit),
  );
  return typeof nutrient?.value === "number" && Number.isFinite(nutrient.value)
    ? nutrient.value
    : undefined;
}

export function normalizeFood(food: UsdaFood): UsdaFood | null {
  const nutrients: UsdaNutrient[] = [];
  for (const [canonical, sources] of Object.entries(SOURCES)) {
    for (const [id, unit] of sources) {
      const value = valueOf(food, id, unit);
      if (value !== undefined) {
        nutrients.push({
          nutrientId: Number(canonical),
          unitName: unit,
          value,
        });
        break;
      }
    }
  }
  const has = (id: number) => nutrients.some((n) => n.nutrientId === id);
  if (![ENERGY_KCAL, PROTEIN, FAT, CARBS].every(has)) return null;
  return {
    fdcId: food.fdcId,
    description: food.description,
    dataType: food.dataType,
    foodCategory: food.foodCategory,
    foodNutrients: nutrients,
  };
}

const FILLER = new Set(["and", "or", "with", "of", "the", "in", "a"]);
export const words = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9%]+/g, " ")
    .trim()
    .split(" ")
    .filter((w) => w && !FILLER.has(w));

const ALIASES: Record<string, string[]> = {
  mac: ["macaroni"],
  burger: ["hamburger", "cheeseburger"],
  donut: ["doughnut"],
  donuts: ["doughnuts"],
  yoghurt: ["yogurt"],
  ketchup: ["catsup"],
};

const forms = (word: string) => {
  const out = [word];
  if (word.endsWith("ies")) out.push(word.slice(0, -3) + "y");
  if (word.endsWith("es")) out.push(word.slice(0, -2));
  if (word.endsWith("s")) out.push(word.slice(0, -1));
  return out;
};

export const sameWord = (query: string, word: string) => {
  if (word === query || (ALIASES[query]?.includes(word) ?? false)) return true;
  const wordForms = forms(word);
  return forms(query).some((f) => wordForms.includes(f));
};

const ALLOWED_CAPITALS = /\b(USDA|NFS|NS|UPC|USA|BBQ|PB|DHA|TVP|II|III|IV|NFSMI)\b/g;
export function isBranded(description: string) {
  const text = description.replace(ALLOWED_CAPITALS, "");
  return (
    /\b[A-Z]{2,}[A-Z'&.]*/.test(text) ||
    /\bMc[A-Z]/.test(text) ||
    /\((?:[A-Z][\w'&.-]*\.?\s?)+\)/.test(text)
  );
}

const SPECIAL_DIETS = /\b(baby ?food|babyfood|infant|toddler)\b/i;
const GRAINS = /cereal grains and pasta|\brice\b|pasta|cooked grains/i;
const SUBSTITUTES = /\b(meatless|imitation|substitute|replacement|analog)\b/i;
const CATEGORIES = new Set(["fish", "cheese", "beef", "pork", "chicken", "turkey", "lamb", "veal", "nuts", "seeds", "beans", "oil"]);

export function rankFoods(
  query: string,
  foods: Array<{food: UsdaFood; position: number}>,
): UsdaFood[] {
  const queryWords = words(query);
  if (queryWords.length === 0) return foods.map(({food}) => food);
  const wantsSpecialDiet = SPECIAL_DIETS.test(query);
  const wantsSubstitute = SUBSTITUTES.test(query);
  const hasAll = (list: string[]) =>
    queryWords.every((word) => list.some((w) => sameWord(word, w)));
  const isExactly = (list: string[]) =>
    list.length === queryWords.length && hasAll(list);
  const genericMatch = foods.some(
    ({food}) => !isBranded(food.description) && hasAll(words(food.description)),
  );

  const scored = foods.map(({food, position}) => {
    const description = food.description;
    const all = words(description);
    const parts = description.split(",");
    const [named, ...added] = parts[0].split(" with ");
    const first = words(added.length && words(added.join(" ")).length <= 1 ? named : parts[0]);
    const second = words(parts[1] ?? "");
    const segments = parts.length;
    let score = -position;

    const startsWithQuery = queryWords.every(
      (word, i) => all[i] !== undefined && sameWord(word, all[i]),
    );
    if (startsWithQuery && first.length === queryWords.length) score += 60;
    else if (first.length === 1 && isExactly([...first, ...second])) score += 60;
    else if (CATEGORIES.has(first[0] ?? "") && first.length === 1 && isExactly(second)) score += 40;
    else if (startsWithQuery) score += 35;
    else if (hasAll(all)) score += 10;

    if (/, NFS$/.test(description)) score += 12;
    if (GRAINS.test(food.foodCategory ?? "")) {
      if (/\bcooked\b/i.test(description)) score += 8;
    } else if (/\braw\b/i.test(description)) score += 6;
    if (food.dataType === "Survey (FNDDS)") score += 4;
    score -= Math.max(0, segments - 3) * 2;

    if (!wantsSubstitute && SUBSTITUTES.test(description)) score -= 30;
    if (genericMatch && isBranded(description)) score -= 100;
    if (!wantsSpecialDiet && SPECIAL_DIETS.test(`${description} ${food.foodCategory ?? ""}`)) {
      score -= 80;
    }
    return {food, score};
  });

  const seen = new Set<string>();
  return scored
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.food)
    .filter((food) => {
      const key = food.description.toLowerCase().replace(/\s+/g, " ");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}
