import assert from "node:assert/strict";
import fs from "node:fs";
import {test} from "node:test";
import {isBranded, normalizeFood, rankFoods, type UsdaFood} from "../src/utils/food-search.js";
import {searchIndex} from "../src/utils/food-index.js";

// Real USDA search records, trimmed to the nutrients Kalora reads.
type FixtureRow = [number, string, string, string, Array<[number, string, number]>];
const fixture: Record<string, FixtureRow[]> = JSON.parse(
  fs.readFileSync(new URL("./fixtures/usda-search.json", import.meta.url), "utf8"),
);
const toFood = ([fdcId, description, dataType, foodCategory, nutrients]: FixtureRow): UsdaFood => ({
  fdcId,
  description,
  dataType,
  foodCategory,
  foodNutrients: nutrients.map(([nutrientId, unitName, value]) => ({nutrientId, unitName, value})),
});
const record = (query: string, description: string, dataType?: string) =>
  normalizeFood(
    fixture[query].map(toFood).find((f) => f.description === description && (!dataType || f.dataType === dataType))!,
  );
const value = (food: UsdaFood | null, id: number) =>
  food?.foodNutrients?.find((n) => n.nutrientId === id)?.value;
const ranked = (query: string, descriptions: string[]) =>
  rankFoods(
    query,
    descriptions.map((description, position) => ({food: {fdcId: position, description, foodNutrients: []}, position})),
  ).map((f) => f.description);

const LOG = ["Foundation", "SR Legacy", "Survey (FNDDS)"];
const top = (query: string, types = LOG) => searchIndex(query, types).map((f) => f.description);
const firstKcal = (query: string) => value(searchIndex(query, LOG)[0], 1008);

test("USDA nutrient normalisation", () => {
  assert.equal(value(record("chicken breast", "Chicken, breast, boneless, skinless, raw"), 1008), 112, "Atwater specific (2048) when 1008 is missing");
  assert.equal(value(record("chicken breast", "Lunchmeat, chicken breast, sliced"), 1008), 100, "Atwater general (2047) when it is all there is");
  assert.equal(value(record("chicken breast", "Lunchmeat, chicken breast, sliced"), 2000), 1.14, "Foundation sugars (1063)");
  assert.equal(value(record("chicken breast", "Lunchmeat, chicken breast, sliced"), 1079), undefined, "missing fiber stays missing");
  assert.equal(record("olive oil", "Oil, olive, extra virgin"), null, "records without nutrients are left out");
  assert.equal(value(record("olive oil", "Oil, olive, salad or cooking"), 1008), 884, "kcal kept, kJ ignored");
  assert.equal(value(record("spinach", "Spinach, baby"), 1008), 20.7, "2048 preferred over 2047");
  assert.equal(value(record("spinach", "Spinach, raw", "SR Legacy"), 1008), 23);
});

test("brand detection", () => {
  assert.deepEqual(
    ['PIZZA HUT 12" Cheese Pizza', "Whopper (Burger King)", "McDONALD'S, Big Mac", "Pizza, cheese, NFS", "Chicken, broiler, rotisserie, BBQ, breast, meat only", "Rice, white, long-grain, regular, cooked"].map(isBranded),
    [true, true, true, false, false, false],
  );
});

test("ranking", () => {
  assert.equal(ranked("big mac", ["McDONALD'S, BIG MAC (without Big Mac Sauce)", "Big Mac (McDonalds)", "Macaroni or noodles with cheese, Easy Mac type"])[0] !== "Macaroni or noodles with cheese, Easy Mac type", true, "a brand search keeps the brand first");
  assert.equal(ranked("burger", ["Veggie burger, on bun", "Cheeseburger (Burger King)", "BURGER KING, Cheeseburger"])[0], "Veggie burger, on bun", "brands last when a generic food matches");
  assert.equal(ranked("bacon", ["Bacon bits", "Bacon, meatless", "Bacon, for use on a sandwich"])[0], "Bacon, for use on a sandwich", "substitutes sink");
  assert.equal(ranked("meatless bacon", ["Bacon, meatless", "Bacon bits"])[0], "Bacon, meatless", "unless asked for");
  assert.equal(ranked("ground beef", ["Spanish rice with ground beef", "Beef, ground, raw"])[0], "Beef, ground, raw", "category-first names");
  assert.deepEqual(ranked("lasagna", ["Lasagna, meatless", "Lasagna with meat"]), ["Lasagna with meat", "Lasagna, meatless"]);
  assert.equal(ranked("rice", ["Crackers, rice", "Rice, fried, NFS"])[0], "Rice, fried, NFS", '"Crackers, rice" is not rice');
  assert.deepEqual(ranked("of", ["B", "A"]), ["B", "A"], "filler-only query keeps USDA order");
});

test("local index", () => {
  assert.match(top("white rice")[0], /cooked/i, "cooked rice before dry");
  assert.ok(firstKcal("rice")! < 200, "first rice result is cooked");
  assert.equal(top("bread")[0], "Bread, white");
  assert.ok(top("burger").slice(0, 2).every((d) => /burger, NFS/.test(d)) && !top("burger").some((d) => /limburger/i.test(d)));
  assert.match(top("fries")[0], /french fries/);
  assert.equal(top("donut")[0], "Doughnut, NFS");
  assert.equal(top("cola")[0], "Soft drink, cola");
  assert.ok(["cookies", "potatoes", "peaches"].every((q) => top(q).length > 0), "plurals");
  assert.match(top("big mac")[0], /big mac/i);
  assert.match(top("domino's")[0], /^DOMINO'S/);
  assert.equal(searchIndex("banana", ["Foundation", "SR Legacy"]).some((f) => f.dataType === "Survey (FNDDS)"), false, "data types respected");
  const chicken = searchIndex("chicken breast", LOG).find((f) => f.description === "Chicken, breast, boneless, skinless, raw")!;
  assert.equal(value(chicken, 1008), 112);
  assert.equal(value(chicken, 1079), undefined, "unknown fiber stays unknown");
  assert.deepEqual(top("xqzv"), []);
});

test("generic searches never put a brand in the top 5", () => {
  const generic = ["banana", "spinach", "chicken breast", "rice", "pizza", "cheese pizza", "burger", "french fries", "chicken nuggets", "taco", "sandwich", "hot dog", "ice cream", "cookie", "cola", "coffee", "pancakes", "salad", "pasta", "chips", "muffin", "oatmeal", "nachos", "chicken wings"];
  for (const query of generic) {
    assert.deepEqual(searchIndex(query, LOG).slice(0, 5).filter((f) => isBranded(f.description)).map((f) => f.description), [], query);
  }
});
