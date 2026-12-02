// Builds src/data/usda-foods.json from USDA FoodData Central downloads
// (https://fdc.nal.usda.gov/download-datasets, public domain):
//
//   node scripts/build-usda-index.mjs \
//     --sr <unzipped SR Legacy CSV folder> \
//     --fndds <unzipped FNDDS (Survey) CSV folder> \
//     --foundation <Foundation JSON file>
//
// Foundation comes from the JSON download because its CSV download leaves
// out food.csv and food_nutrient.csv.

import fs from "node:fs";
import path from "node:path";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((pairs, arg, i, all) => {
    if (arg.startsWith("--")) pairs.push([arg.slice(2), all[i + 1]]);
    return pairs;
  }, []),
);
for (const key of ["sr", "fndds", "foundation"]) {
  if (!args[key]) {
    console.error(`missing --${key}`);
    process.exit(1);
  }
}

const DATA_TYPES = ["Foundation", "SR Legacy", "Survey (FNDDS)"];
// Same fallbacks as normalizeFood in src/utils/food-search.ts.
const SOURCES = {
  kcal: [1008, 2048, 2047],
  protein: [1003],
  fat: [1004],
  carbs: [1005, 1050],
  fiber: [1079],
  sugar: [2000, 1063],
};
const WANTED = new Set(Object.values(SOURCES).flat());

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field || row.length) rows.push([...row, field]);
  const [header, ...body] = rows;
  const keys = header.map((h) => h.replace(/^﻿/, ""));
  return body
    .filter((r) => r.length === keys.length)
    .map((r) => Object.fromEntries(keys.map((k, i) => [k, r[i]])));
}

const readCsv = (dir, name) =>
  parseCsv(fs.readFileSync(path.join(dir, name), "utf8"));

function pick(values) {
  const out = {};
  for (const [key, ids] of Object.entries(SOURCES)) {
    const id = ids.find((n) => Number.isFinite(values.get(n)));
    out[key] = id === undefined ? null : values.get(id);
  }
  return out;
}

function fromCsv(dir, dataType) {
  // The FNDDS download writes nutrient numbers (208) in food_nutrient's
  // nutrient_id column, where SR Legacy writes ids (1008).
  const idByNumber = new Map(
    readCsv(dir, "nutrient.csv").map((n) => [n.nutrient_nbr, Number(n.id)]),
  );
  const categories = new Map();
  for (const file of ["food_category.csv", "wweia_food_category.csv"]) {
    if (!fs.existsSync(path.join(dir, file))) continue;
    for (const c of readCsv(dir, file)) {
      categories.set(
        c.id ?? c.wweia_food_category,
        c.description ?? c.wweia_food_category_description,
      );
    }
  }
  const foods = new Map(
    readCsv(dir, "food.csv").map((f) => [
      f.fdc_id,
      {
        fdcId: Number(f.fdc_id),
        dataType,
        description: f.description,
        foodCategory: categories.get(f.food_category_id) ?? "",
        values: new Map(),
      },
    ]),
  );
  for (const n of readCsv(dir, "food_nutrient.csv")) {
    const food = foods.get(n.fdc_id);
    if (!food || n.amount === "") continue;
    let id = Number(n.nutrient_id);
    if (!WANTED.has(id)) id = idByNumber.get(n.nutrient_id) ?? id;
    if (WANTED.has(id)) food.values.set(id, Number(n.amount));
  }
  return [...foods.values()];
}

function fromFoundationJson(file) {
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  return json.FoundationFoods.map((f) => ({
    fdcId: f.fdcId,
    dataType: "Foundation",
    description: f.description,
    foodCategory: f.foodCategory?.description ?? "",
    values: new Map(
      (f.foodNutrients ?? [])
        .filter((n) => WANTED.has(n.nutrient?.id) && typeof n.amount === "number")
        .map((n) => [n.nutrient.id, n.amount]),
    ),
  }));
}

const round = (v) => (v === null ? null : Math.round(v * 100) / 100);
const all = [
  ...fromFoundationJson(args.foundation),
  ...fromCsv(args.sr, "SR Legacy"),
  ...fromCsv(args.fndds, "Survey (FNDDS)"),
];
let skipped = 0;
const foods = all.flatMap((f) => {
  const v = pick(f.values);
  if ([v.kcal, v.protein, v.fat, v.carbs].some((x) => x === null)) {
    skipped++;
    return [];
  }
  return [
    [
      f.fdcId,
      DATA_TYPES.indexOf(f.dataType),
      f.description,
      f.foodCategory,
      round(v.kcal),
      round(v.protein),
      round(v.fat),
      round(v.carbs),
      round(v.fiber),
      round(v.sugar),
    ],
  ];
});

const out = {
  sources: [args.foundation, args.sr, args.fndds].map((p) => path.basename(p)),
  dataTypes: DATA_TYPES,
  fields: ["fdcId", "dataType", "description", "foodCategory", "kcal", "protein", "fat", "carbs", "fiber", "sugar"],
  foods,
};
const target = new URL("../src/data/usda-foods.json", import.meta.url);
fs.mkdirSync(new URL(".", target), {recursive: true});
fs.writeFileSync(target, JSON.stringify(out));
const counts = DATA_TYPES.map((t, i) => `${t} ${foods.filter((f) => f[1] === i).length}`);
console.log(`${foods.length} foods (${counts.join(", ")}); ${skipped} skipped without energy and macros`);
