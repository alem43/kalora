import {Hono} from "hono";
import {setCookie, deleteCookie, getCookie} from "hono/cookie";
import bcrypt from "bcryptjs";
import {db} from "../db/index.js";
import {users, sessions, foodLogs, passwordResets} from "../db/schema.js";
import {eq} from "drizzle-orm";
import {randomBytes} from "node:crypto";
import {
  createSession,
  findUserByEmail,
  hashPassword,
  hashToken,
  revokeSessions,
  SESSION_COOKIE_BASE,
  uniqueUserName,
} from "../utils/auth-helpers.js";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../utils/auth-validation.js";
import {sendEmail, passwordResetEmail} from "../utils/email.js";
import {authMiddleware} from "../middleware/requireAuth.js";
import {AppError} from "../middleware/errorHandler.js";
import {OAuth2Client} from "google-auth-library";
import {onboardingSchema} from "../utils/auth-validation.js";
import {calculateCalorieGoal} from "../utils/calorie-calculator.js";
import {RateLimiter, clientIp} from "../middleware/rateLimit.js";

const MINUTE = 60 * 1000;
// Failed password attempts, per address and per account. The per-account
// limit holds even when an attacker spreads attempts over many addresses.
const loginFailuresByIp = new RateLimiter(20, 15 * MINUTE);
const loginFailuresByEmail = new RateLimiter(8, 15 * MINUTE);
const registrationsByIp = new RateLimiter(10, 60 * MINUTE);
const googleSignInsByIp = new RateLimiter(30, 15 * MINUTE);
const resetRequestsByIp = new RateLimiter(10, 60 * MINUTE);
const resetRequestsByEmail = new RateLimiter(3, 60 * MINUTE);
const resetAttemptsByIp = new RateLimiter(20, 15 * MINUTE);

const RESET_TTL_MS = 30 * MINUTE;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

// Compared against when an email has no password, so a failed login takes
// the same time whether or not the account exists.
const UNUSED_HASH = bcrypt.hashSync(crypto.randomUUID(), 10);

const authRoute = new Hono();

authRoute.post("/register", async (c) => {
  const ipKey = clientIp(c);
  registrationsByIp.check(ipKey);
  registrationsByIp.hit(ipKey);

  const body = await c.req.json();
  const data = registerSchema.parse(body);

  const existingEmail = await findUserByEmail(data.email);

  if (existingEmail) {
    throw new AppError(400, "Email already exists", "EMAIL_EXISTS");
  }

  const existingUsername = await db
    .select()
    .from(users)
    .where(eq(users.userName, data.userName))
    .get();

  if (existingUsername) {
    throw new AppError(400, "Username already taken", "USERNAME_TAKEN");
  }

  const userId = crypto.randomUUID();
  const calorieGoal = calculateCalorieGoal({
    gender: data.gender,
    age: data.age,
    height: data.height,
    weight: data.weight,
    activityLevel: data.activityLevel,
    goal: data.goal,
  });

  const newUser = {
    id: userId,
    email: data.email,
    userName: data.userName,
    passwordHash: await hashPassword(data.password),
    gender: data.gender,
    age: data.age,
    height: data.height,
    weight: data.weight,
    goalWeight: data.goalWeight || null,
    activityLevel: data.activityLevel,
    goal: data.goal,
    calorieGoal,
    onboardingCompleted: true,
    createdAt: Date.now(),
  };

  await db.insert(users).values(newUser);
  await createSession(c, userId);

  return c.json({
    id: userId,
    email: data.email,
    userName: data.userName,
    createdAt: newUser.createdAt,
  });
});

authRoute.post("/login", async (c) => {
  const body = await c.req.json();
  const data = loginSchema.parse(body);

  const ipKey = clientIp(c);
  const emailKey = data.email.toLowerCase();
  loginFailuresByIp.check(ipKey);
  loginFailuresByEmail.check(emailKey);

  const user = await findUserByEmail(data.email);

  const passwordMatches = await bcrypt.compare(
    data.password,
    user?.passwordHash || UNUSED_HASH,
  );
  if (!user?.passwordHash || !passwordMatches) {
    loginFailuresByIp.hit(ipKey);
    loginFailuresByEmail.hit(emailKey);
    throw new AppError(401, "Invalid credentials", "INVALID_CREDENTIALS");
  }

  loginFailuresByEmail.reset(emailKey);
  await createSession(c, user.id);

  return c.json({
    id: user.id,
    email: user.email,
    userName: user.userName,
    createdAt: user.createdAt,
  });
});

authRoute.post("/logout", async (c) => {
  const sessionToken = getCookie(c, "session");

  if (sessionToken) {
    await db.delete(sessions).where(eq(sessions.token, hashToken(sessionToken)));
  }

  deleteCookie(c, "session", SESSION_COOKIE_BASE);
  return c.json({message: "Logged out"});
});

authRoute.get("/me", authMiddleware, async (c) => {
  const userId = c.get("userId");

  const user = await db
    .select({
      id: users.id,
      email: users.email,
      userName: users.userName,
      calorieGoal: users.calorieGoal,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .get();

  if (!user) {
    throw new AppError(404, "User not found", "USER_NOT_FOUND");
  }

  return c.json(user);
});

authRoute.post("/google", async (c) => {
  const ipKey = clientIp(c);
  googleSignInsByIp.check(ipKey);
  googleSignInsByIp.hit(ipKey);

  const {credential} = await c.req.json();

  if (!credential) {
    throw new AppError(400, "No credential provided", "NO_CREDENTIAL");
  }

  // Without an audience, verifyIdToken accepts tokens issued to any Google
  // app, so a token from another site could sign its user in here.
  // GOOGLE_CLIENT_ID is preferred; VITE_CLIENT_ID still works for existing deployments.
  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.VITE_CLIENT_ID;
  if (!clientId) {
    throw new AppError(
      500,
      "Google sign-in is not configured",
      "GOOGLE_NOT_CONFIGURED",
    );
  }
  const client = new OAuth2Client(clientId);

  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });
    payload = ticket.getPayload();
  } catch (err) {
    throw new AppError(401, "Invalid Google token", "INVALID_TOKEN");
  }

  if (!payload?.email) {
    throw new AppError(400, "No email in token", "NO_EMAIL");
  }

  // Accounts are matched by email, so an unverified address would let anyone
  // who controls a Google account with that address into the Kalora account.
  if (payload.email_verified !== true) {
    throw new AppError(401, "Google email not verified", "EMAIL_NOT_VERIFIED");
  }

  const email = payload.email.toLowerCase();
  let user = await findUserByEmail(email);

  if (!user) {
    const userId = crypto.randomUUID();
    const calorieGoal = calculateCalorieGoal({
      gender: "other",
      age: 25,
      height: 170,
      weight: 70,
      activityLevel: "moderate",
      goal: "maintain",
    });

    const newUser = {
      id: userId,
      email,
      userName: await uniqueUserName(email),
      passwordHash: "",
      gender: "other",
      age: 25,
      height: 170,
      weight: 70,
      goalWeight: null,
      activityLevel: "moderate",
      goal: "maintain",
      calorieGoal,
      onboardingCompleted: false,
      createdAt: Date.now(),
    };

    await db.insert(users).values(newUser);
    user = newUser;
  } else if (user.passwordHash) {
    // Kalora doesn't verify emails, so whoever registered this address with a
    // password may not own it. Google has verified it: the password is
    // removed and every other session ends, so a pre-registered account
    // can't be used to watch the owner's data.
    await db.update(users).set({passwordHash: ""}).where(eq(users.id, user.id));
    await revokeSessions(user.id);
  }

  await createSession(c, user.id);

  return c.json({
    id: user.id,
    email: user.email,
    userName: user.userName,
    needsOnboarding: !user.onboardingCompleted,
  });
});

// Same answer whether or not the account exists, so the form can't be used to
// find out who has an account. The email is sent in the background so the
// response time doesn't give it away either.
authRoute.post("/forgot-password", async (c) => {
  const ipKey = clientIp(c);
  resetRequestsByIp.check(ipKey);
  resetRequestsByIp.hit(ipKey);

  const {email} = forgotPasswordSchema.parse(await c.req.json());
  const response = {
    message: "If an account uses that email, a reset link is on its way.",
  };

  if (resetRequestsByEmail.blocked(email)) return c.json(response);
  resetRequestsByEmail.hit(email);

  const user = await findUserByEmail(email);
  if (!user) return c.json(response);

  const token = randomBytes(32).toString("base64url");
  await db.delete(passwordResets).where(eq(passwordResets.userId, user.id));
  await db.insert(passwordResets).values({
    tokenHash: hashToken(token),
    userId: user.id,
    createdAt: Date.now(),
  });

  // A fragment, not a query string: it never reaches server or CDN logs.
  const link = `${FRONTEND_URL}/reset-password#token=${token}`;
  sendEmail({to: user.email, ...passwordResetEmail(link, user.userName)}).catch(
    (err) => console.error("Password reset email failed:", err),
  );

  return c.json(response);
});

authRoute.post("/reset-password", async (c) => {
  const ipKey = clientIp(c);
  resetAttemptsByIp.check(ipKey);
  resetAttemptsByIp.hit(ipKey);

  const {token, password} = resetPasswordSchema.parse(await c.req.json());
  const reset = await db
    .select()
    .from(passwordResets)
    .where(eq(passwordResets.tokenHash, hashToken(token)))
    .get();

  if (!reset || Date.now() - reset.createdAt > RESET_TTL_MS) {
    if (reset) {
      await db.delete(passwordResets).where(eq(passwordResets.tokenHash, reset.tokenHash));
    }
    throw new AppError(
      400,
      "This reset link is invalid or has expired. Ask for a new one.",
      "INVALID_RESET_TOKEN",
    );
  }

  const user = await db.select().from(users).where(eq(users.id, reset.userId)).get();
  if (!user) throw new AppError(400, "This reset link is invalid.", "INVALID_RESET_TOKEN");

  await db.batch([
    db.update(users).set({passwordHash: await hashPassword(password)}).where(eq(users.id, user.id)),
    db.delete(passwordResets).where(eq(passwordResets.userId, user.id)),
    db.delete(sessions).where(eq(sessions.userId, user.id)),
  ]);
  loginFailuresByEmail.reset(user.email);
  await createSession(c, user.id);

  return c.json({
    id: user.id,
    email: user.email,
    userName: user.userName,
    createdAt: user.createdAt,
  });
});

authRoute.patch("/onboarding", authMiddleware, async (c) => {
  const userId = c.get("userId");
  const body = await c.req.json();
  const data = onboardingSchema.parse(body);

  const user = await db.select().from(users).where(eq(users.id, userId)).get();
  if (!user) {
    throw new AppError(404, "User not found", "USER_NOT_FOUND");
  }

  const calorieGoal = calculateCalorieGoal({
    gender: data.gender,
    age: data.age,
    height: data.height,
    weight: data.weight,
    activityLevel: data.activityLevel,
    goal: data.goal,
  });

  await db
    .update(users)
    .set({
      gender: data.gender,
      age: data.age,
      height: data.height,
      weight: data.weight,
      goalWeight: data.goalWeight || null,
      activityLevel: data.activityLevel,
      goal: data.goal,
      calorieGoal,
      onboardingCompleted: true,
    })
    .where(eq(users.id, userId));

  return c.json({id: user.id, email: user.email, userName: user.userName});
});

authRoute.get("/export", authMiddleware, async (c) => {
  const userId = c.get("userId");

  const user = await db
    .select({
      id: users.id,
      email: users.email,
      userName: users.userName,
      gender: users.gender,
      age: users.age,
      height: users.height,
      weight: users.weight,
      goalWeight: users.goalWeight,
      activityLevel: users.activityLevel,
      goal: users.goal,
      calorieGoal: users.calorieGoal,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .get();

  if (!user) {
    throw new AppError(404, "User not found", "USER_NOT_FOUND");
  }

  const logs = await db
    .select()
    .from(foodLogs)
    .where(eq(foodLogs.userId, userId))
    .all();

  return c.json({
    exportedAt: new Date().toISOString(),
    user,
    foodLogs: logs,
  });
});

authRoute.delete("/me", authMiddleware, async (c) => {
  const userId = c.get("userId");

  await db.batch([
    db.delete(foodLogs).where(eq(foodLogs.userId, userId)),
    db.delete(passwordResets).where(eq(passwordResets.userId, userId)),
    db.delete(sessions).where(eq(sessions.userId, userId)),
    db.delete(users).where(eq(users.id, userId)),
  ]);

  deleteCookie(c, "session", SESSION_COOKIE_BASE);
  return c.json({message: "Account deleted"});
});

export default authRoute;
