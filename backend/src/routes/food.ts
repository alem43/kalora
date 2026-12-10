import {Hono} from "hono";
import {db} from "../db/index.js";
import {foodLogs} from "../db/schema.js";
import {eq, and, gte, lt, asc} from "drizzle-orm";
import {authMiddleware} from "../middleware/requireAuth.js";
import {createFoodLogSchema} from "../utils/food-validation.js";
import {AppError} from "../middleware/errorHandler.js";
import type {Variables} from "../types/hono.js";
import {RateLimiter} from "../middleware/rateLimit.js";
import {normalizeFood, rankFoods} from "../utils/food-search.js";
import {searchIndex} from "../utils/food-index.js";
import type {UsdaFood} from "../utils/food-search.js";

// Search spends the shared USDA API quota, so one account cannot exhaust it.
const searchesByUser = new RateLimiter(60, 60 * 1000);

function detectMealType(date: Date) {
  const h = date.getHours();
  if (h >= 5 && h < 11) return "breakfast";
  if (h >= 11 && h < 15) return "lunch";
  if (h >= 17 && h < 22) return "dinner";
  return "snack";
}

const food = new Hono<{
  Variables: Variables;
}>();

food.use("*", authMiddleware);

function validTimeZone(tz: string | undefined) {
  if (!tz || tz.length > 64) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", {timeZone: tz});
    return tz;
  } catch {
    return "UTC";
  }
}

// Insights group meals by the user's local day and hour; the server runs in
// UTC, so its own clock would put a 9 PM meal in Berlin at 8 PM.
function localParts(date: Date, timeZone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
      weekday: "short",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return {
    hour: Number(parts.hour),
    dayKey: `${parts.year}-${parts.month}-${parts.day}`,
    isWeekend: parts.weekday === "Sat" || parts.weekday === "Sun",
  };
}

function parseBound(raw: string | undefined, name: string) {
  if (raw === undefined) return undefined;
  const date = new Date(raw);
  if (raw.length > 40 || Number.isNaN(date.getTime())) {
    throw new AppError(400, `Invalid ${name} date`, "INVALID_DATE");
  }
  return date;
}

// The dashboard asks for one local day with ?from=&to= (ISO timestamps, `to`
// exclusive). Without bounds the whole history is returned, newest last.
food.get("/", async (c) => {
  const userId = c.get("userId");
  const from = parseBound(c.req.query("from"), "from");
  const to = parseBound(c.req.query("to"), "to");
  const logs = await db
    .select()
    .from(foodLogs)
    .where(
      and(
        eq(foodLogs.userId, userId),
        from ? gte(foodLogs.loggedAt, from) : undefined,
        to ? lt(foodLogs.loggedAt, to) : undefined,
      ),
    )
    .orderBy(asc(foodLogs.loggedAt))
    .all();
  return c.json(logs);
});

food.post("/", async (c) => {
  const userId = c.get("userId");
  const body = await c.req.json();
  const data = createFoodLogSchema.parse(body);

  const loggedAt = data.loggedAt ? new Date(data.loggedAt) : new Date();

  if (isNaN(loggedAt.getTime())) {
    throw new AppError(400, "Invalid loggedAt date", "INVALID_DATE");
  }

  const mealType = data.mealType || detectMealType(loggedAt);

  const result = await db
    .insert(foodLogs)
    .values({
      userId,
      foodName: data.foodName,
      quantity: data.quantity,
      calories: data.calories,
      protein: data.protein,
      carbs: data.carbs,
      fat: data.fat,
      fiber: data.fiber,
      sugar: data.sugar,
      mealType,
      loggedAt,
    })
    .returning();

  return c.json(result[0], 201);
});

const ALLOWED_DATA_TYPES = new Set(["Foundation", "SR Legacy", "Survey (FNDDS)"]);

food.get("/search", async (c) => {
  const userId = c.get("userId");
  searchesByUser.check(userId);
  searchesByUser.hit(userId);

  const q = (c.req.query("q") || "").trim();
  if (q.length < 2 || q.length > 100) {
    throw new AppError(400, "Invalid search query", "INVALID_QUERY");
  }

  const requested = (c.req.query("types") || "Foundation,SR Legacy")
    .split(",")
    .map((t) => t.trim())
    .filter((t) => ALLOWED_DATA_TYPES.has(t));
  const types = requested.length ? requested : ["Foundation", "SR Legacy"];

  const local = searchIndex(q, types);
  if (local.length > 0) return c.json({foods: local});

  // USDA's own search matches more loosely than the index (synonyms, partial
  // words), so it is still asked when the index has nothing.
  const apiKey = process.env.USDA_API_KEY;
  if (!apiKey) return c.json({foods: []});

  const params = new URLSearchParams({query: q, pageSize: "10"});
  for (const t of types) params.append("dataType", t);

  let res: Response;
  try {
    res = await fetch(
      `https://api.nal.usda.gov/fdc/v1/foods/search?${params.toString()}`,
      {
        headers: {"X-Api-Key": apiKey},
        signal: AbortSignal.timeout(8000),
      },
    );
  } catch {
    throw new AppError(502, "Food search failed", "SEARCH_UPSTREAM_ERROR");
  }

  if (!res.ok) {
    throw new AppError(502, "Food search failed", "SEARCH_UPSTREAM_ERROR");
  }

  const data = (await res.json()) as {foods?: UsdaFood[]};
  const foods = (data.foods ?? []).flatMap((food, position) => {
    const normalized = normalizeFood(food);
    return normalized ? [{food: normalized, position}] : [];
  });
  return c.json({foods: rankFoods(q, foods)});
});

food.get("/insights", async (c) => {
  const userId = c.get("userId");
  const timeZone = validTimeZone(c.req.query("tz"));

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const logs = await db
    .select()
    .from(foodLogs)
    .where(
      and(eq(foodLogs.userId, userId), gte(foodLogs.loggedAt, thirtyDaysAgo)),
    )
    .all();

  type Pattern = {
    id: string;
    detected: boolean;
    message: string;
    detail: string;
  };

  if (logs.length === 0) {
    return c.json({
      patterns: [] as Pattern[],
      dataRange: {days: 30, totalLogs: 0},
    });
  }

  let totalCalories = 0;
  let lateCalories = 0;

  const breakfastProteinByDay: Record<string, number> = {};
  const weekdayCaloriesByDay: Record<string, number> = {};
  const weekendCaloriesByDay: Record<string, number> = {};

  for (const log of logs) {
    const {hour, dayKey, isWeekend} = localParts(
      new Date(log.loggedAt),
      timeZone,
    );

    totalCalories += log.calories;
    if (hour >= 20) lateCalories += log.calories;

    if (log.mealType === "breakfast") {
      breakfastProteinByDay[dayKey] =
        (breakfastProteinByDay[dayKey] || 0) + log.protein;
    }

    if (isWeekend) {
      weekendCaloriesByDay[dayKey] =
        (weekendCaloriesByDay[dayKey] || 0) + log.calories;
    } else {
      weekdayCaloriesByDay[dayKey] =
        (weekdayCaloriesByDay[dayKey] || 0) + log.calories;
    }
  }

  const lateCaloriePct =
    totalCalories > 0 ? Math.round((lateCalories / totalCalories) * 100) : 0;

  const breakfastDayKeys = Object.keys(breakfastProteinByDay);
  const avgBreakfastProtein =
    breakfastDayKeys.length > 0
      ? Math.round(
          Object.values(breakfastProteinByDay).reduce((a, b) => a + b, 0) /
            breakfastDayKeys.length,
        )
      : 0;

  const weekdayDayKeys = Object.keys(weekdayCaloriesByDay);
  const weekendDayKeys = Object.keys(weekendCaloriesByDay);
  const avgWeekdayCalories =
    weekdayDayKeys.length > 0
      ? Math.round(
          Object.values(weekdayCaloriesByDay).reduce((a, b) => a + b, 0) /
            weekdayDayKeys.length,
        )
      : 0;
  const avgWeekendCalories =
    weekendDayKeys.length > 0
      ? Math.round(
          Object.values(weekendCaloriesByDay).reduce((a, b) => a + b, 0) /
            weekendDayKeys.length,
        )
      : 0;
  const hasWeekComparison =
    weekdayDayKeys.length >= 3 && weekendDayKeys.length >= 2;

  const patterns: Pattern[] = [
    {
      id: "late_calories",
      detected: lateCaloriePct >= 40,
      message: "You eat most of your calories after 8 PM.",
      detail: `${lateCaloriePct}% of your calories come from meals logged after 8 PM`,
    },
    {
      id: "low_breakfast_protein",
      detected: breakfastDayKeys.length >= 3 && avgBreakfastProtein < 20,
      message: "Your protein intake is consistently low at breakfast.",
      detail:
        breakfastDayKeys.length >= 3
          ? `Average ${avgBreakfastProtein}g of protein per breakfast`
          : "Not enough breakfast logs to detect a pattern",
    },
    {
      id: "weekend_calories",
      detected:
        hasWeekComparison && avgWeekendCalories > avgWeekdayCalories * 1.2,
      message: "You consume significantly more calories on weekends.",
      detail: hasWeekComparison
        ? `Weekdays avg ${avgWeekdayCalories} cal · Weekends avg ${avgWeekendCalories} cal`
        : "Not enough data to compare weekday vs weekend eating",
    },
  ];

  return c.json({
    patterns,
    dataRange: {days: 30, totalLogs: logs.length},
  });
});

food.delete("/:id", async (c) => {
  const userId = c.get("userId");
  const id = parseInt(c.req.param("id"));

  if (isNaN(id)) {
    throw new AppError(400, "Invalid food ID", "INVALID_ID");
  }

  const log = await db.select().from(foodLogs).where(eq(foodLogs.id, id)).get();

  if (!log || log.userId !== userId) {
    throw new AppError(404, "Food log not found", "NOT_FOUND");
  }

  await db.delete(foodLogs).where(eq(foodLogs.id, id));

  return c.json({message: "Deleted"});
});

export default food;
