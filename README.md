<a href="https://kalora.vercel.app">
  <img src="docs/images/hero.jpg" alt="Kalora: Enjoy your food. Understand it. Make it fit your goals." width="100%" />
</a>

<h1 align="center">Kalora</h1>

<p align="center">
  A nutrition tracker for people who don't want a diet app.<br />
  Log what you eat by time, grams and calories, and see how it fits your day.
</p>

<p align="center">
  <a href="https://kalora.vercel.app"><b>Live app</b></a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#engineering-decisions">Engineering decisions</a> ·
  <a href="#running-locally">Run locally</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Performance-99-0cce6b?style=flat-square" alt="Lighthouse Performance 99" />
  <img src="https://img.shields.io/badge/Accessibility-96-0cce6b?style=flat-square" alt="Lighthouse Accessibility 96" />
  <img src="https://img.shields.io/badge/Best_Practices-96-0cce6b?style=flat-square" alt="Lighthouse Best Practices 96" />
  <img src="https://img.shields.io/badge/SEO-100-0cce6b?style=flat-square" alt="Lighthouse SEO 100" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-173A27?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React-173A27?style=flat-square&logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/TanStack_Start-173A27?style=flat-square" alt="TanStack Start" />
  <img src="https://img.shields.io/badge/Hono-173A27?style=flat-square&logo=hono&logoColor=white" alt="Hono" />
  <img src="https://img.shields.io/badge/Drizzle_ORM-173A27?style=flat-square&logo=drizzle&logoColor=white" alt="Drizzle ORM" />
  <img src="https://img.shields.io/badge/Turso-173A27?style=flat-square&logo=turso&logoColor=white" alt="Turso" />
  <img src="https://img.shields.io/badge/Vercel-173A27?style=flat-square&logo=vercel&logoColor=white" alt="Vercel" />
  <img src="https://img.shields.io/badge/Render-173A27?style=flat-square&logo=render&logoColor=white" alt="Render" />
</p>

---

## Why Kalora

Most calorie trackers label food as good or bad. Kalora doesn't. A burger, fries, a croissant and an avocado all get logged the same way: time, grams, calories, macros. You see what's on the plate and how it fits the target you set. The idea is to keep the foods you like and understand your portions, not to feel guilty about them.

<!--
DEMO: record a 10–20 s scroll through the dashboard and logging flow.
On GitHub: edit this README in the browser, drag the .mp4 into the editor,
and paste the generated link here (on its own line). Then delete this comment.
-->

## Features

| | |
|---|---|
| **Food logging** | Search a food, enter grams, get calories, protein, carbs, fat, fiber and sugar for that exact amount. |
| **"Should I eat this?"** | Check a food before eating it. Pick an amount and a meal. Nothing is saved unless you log it. |
| **Daily target** | Calorie goal calculated at registration from the user's profile (Mifflin-St Jeor equation). |
| **Today** | What is left of the goal in big letters, every food as a word sized by its calories, and each meal with its entries and notes. The ground follows the time of day. |
| **Meal notes** | Plain-language note on each meal, from transparent rules about protein, fiber, sugar, calories and time of day. Rule-based, not AI. |
| **Insights** | After five entries, the log is checked for three patterns: late-evening calories, low-protein breakfasts and weekend calories. |
| **Accounts** | Email/password or Google sign-in, with onboarding for new Google users. |

<!--
SCREENSHOTS: add files to docs/images/ and uncomment.

<p>
  <img src="docs/images/dashboard.png" alt="Daybook dashboard" width="66%" />
  <img src="docs/images/mobile.png" alt="Dashboard on mobile" width="32%" />
</p>
<p>
  <img src="docs/images/check-food.png" alt="Should I eat this?" width="49%" />
  <img src="docs/images/insights.png" alt="Insights" width="49%" />
</p>
-->

## Architecture

```mermaid
flowchart LR
    U[Browser] --> F["Frontend<br/>React · TanStack Start<br/>Vercel"]
    F -->|REST / JSON| A["API<br/>Hono · TypeScript<br/>Render"]
    U -.->|OAuth| G[Google]
    G -.-> A
    A --> D[("Turso / libSQL<br/>Drizzle ORM")]
    A --> N["USDA FoodData Central<br/>local index"]
```

```
kalora/
├── frontend/   # TanStack Start app, deployed to Vercel
└── backend/    # Hono API, deployed to Render
```

## Engineering decisions

**Generic-first food search.**
Problem: USDA search results are full of branded and restaurant items, so a search for "rice" doesn't show plain rice first.
Solution: a local index built from three USDA datasets (Foundation, SR Legacy, FNDDS) that ranks generic foods first. Searching for a brand by name still returns branded items.

**Unknown means unknown.**
Fiber and sugar are nullable in the schema. A food with no fiber data shows "unknown" instead of a misleading 0 g.

**Google onboarding that can't dead-end.**
Google users were being sent through the email registration endpoint and failing Zod validation. I split the flow, so a user who is signed in but hasn't finished onboarding can always complete it.

**Security without breaking auth.**
Security headers and a Content Security Policy, tuned so Google OAuth and API calls keep working. Client-side route guards keep signed-out users off authenticated pages.

**Measured performance.**
Aligned TanStack package versions, patched vulnerable dependencies, removed verified-unused code and packages, and optimized the favicon, logos and manifest. Each change was measured against a baseline and kept only if it held up.

**Safe releases.**
Every change goes to a Vercel preview first. Production database migrations need a backup and a rollback plan before they run.

## Performance

<img src="docs/images/lighthouse.png" alt="Lighthouse: Performance 99, Accessibility 96, Best Practices 96, SEO 100" width="420" />

Lighthouse on the production landing page, December 2026.

## Design

The interface is built around a "Daybook" idea: your day reads like a page, not a dashboard of widgets. It uses sharp geometry, strong type contrast and a restrained palette taken from the avocado logo.

![#FAFCF8](https://img.shields.io/badge/%23FAFCF8-FAFCF8?style=flat-square)
![#173A27](https://img.shields.io/badge/%23173A27-173A27?style=flat-square)
![#82B85A](https://img.shields.io/badge/%2382B85A-82B85A?style=flat-square)

Type: Asap for UI and body text, Amarante for headlines and big numbers. The two scroll effects on the landing page and all other animations respect `prefers-reduced-motion`.

## Running locally

Requires Node.js and a Turso database.

```bash
# API
cd backend
npm install
cp .env.example .env    # database URL/token, auth secrets, Google OAuth credentials
npm run dev

# Frontend (second terminal)
cd frontend
npm install
cp .env.example .env    # API base URL
npm run dev
```

## Disclaimer

Meal notes and insights are general guidance based on simple rules. They are not medical or dietary advice.

## Author

**Alem Begunić**, web developer, studying at the Faculty of Information Technology, Džemal Bijedić University of Mostar.

[LinkedIn](https://www.linkedin.com/in/alem-begunić-92024a403) · [Upwork](https://www.upwork.com/freelancers/~01abb632abe0959be4)
