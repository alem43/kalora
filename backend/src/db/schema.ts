import {sqliteTable, text, integer, index} from "drizzle-orm/sqlite-core";

export const foodLogs = sqliteTable(
  "food_logs",
  {
    id: integer("id").primaryKey({autoIncrement: true}),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    foodName: text("food_name").notNull(),
    calories: integer("calories").notNull(),
    quantity: integer("quantity").notNull(),
    protein: integer("protein").notNull(),
    carbs: integer("carbs").notNull(),
    fat: integer("fat").notNull(),
    // null = USDA does not report it for this food; 0 is a measured zero.
    fiber: integer("fiber"),
    sugar: integer("sugar"),
    mealType: text("meal_type", {
      enum: ["breakfast", "lunch", "dinner", "snack"],
    }).notNull(),
    loggedAt: integer("logged_at", {mode: "timestamp"}).notNull(),
  },
  (table) => ({
    userIdIdx: index("food_logs_user_id_idx").on(table.userId),
  }),
);

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").unique().notNull(),
  userName: text("user_name").unique().notNull(),
  passwordHash: text("password_hash").notNull(),
  gender: text("gender").notNull(),
  age: integer("age").notNull(),
  height: integer("height").notNull(),
  weight: integer("weight").notNull(),
  goalWeight: integer("goal_weight"),
  activityLevel: text("activity_level").notNull(),
  goal: text("goal").notNull(),
  calorieGoal: integer("calorie_goal").notNull().default(2000),
  onboardingCompleted: integer("onboarding_completed", {mode: "boolean"})
    .notNull()
    .default(false),
  createdAt: integer("created_at").notNull(),
});

export const sessions = sqliteTable(
  "sessions",
  {
    token: text("token").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    createdAt: integer("created_at").notNull(),
  },
  (table) => ({
    userIdIdx: index("sessions_user_id_idx").on(table.userId),
  }),
);

// One-time password reset links. Only the SHA-256 of the token is stored; rows
// are deleted when used or when a newer reset succeeds.
export const passwordResets = sqliteTable(
  "password_resets",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, {onDelete: "cascade"}),
    createdAt: integer("created_at").notNull(),
  },
  (table) => ({
    userIdIdx: index("password_resets_user_id_idx").on(table.userId),
  }),
);
