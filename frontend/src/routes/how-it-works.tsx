import type { ReactNode } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { LegalPage, LegalSectionBlock } from '#/components/LegalPage'

export const Route = createFileRoute('/how-it-works')({
  head: () => ({
    meta: [
      { title: 'How Kalora calculates · Kalora' },
      {
        name: 'description',
        content:
          'How Kalora estimates your daily calorie goal, where its nutrition data comes from, and the rules and sources behind its meal notes.',
      },
    ],
  }),
  component: RouteComponent,
})

const LAST_UPDATED = 'December 2, 2026'

const SECTIONS = [
  { id: 'calorie-goal', title: 'Your calorie goal' },
  { id: 'food-data', title: 'Food data' },
  { id: 'meal-notes', title: 'Meal notes' },
  { id: 'sources', title: 'Sources' },
] as const

function Section({
  id,
  children,
}: {
  id: (typeof SECTIONS)[number]['id']
  children: ReactNode
}) {
  const index = SECTIONS.findIndex((s) => s.id === id)
  return (
    <LegalSectionBlock id={id} number={index + 1} title={SECTIONS[index].title}>
      {children}
    </LegalSectionBlock>
  )
}

function RouteComponent() {
  return (
    <LegalPage
      title="How Kalora calculates"
      updated={LAST_UPDATED}
      sections={SECTIONS}
    >
      <Section id="calorie-goal">
        <p>Your goal is an estimate, not a measurement.</p>
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>
            <strong>Resting energy.</strong> Kalora uses the Mifflin–St Jeor
            equation: 10 × weight (kg) + 6.25 × height (cm) − 5 × age (years),
            then +5 for men or −161 for women. In a study of 337 adults, it came
            within 10% of measured resting energy for about 8 in 10 people.
          </li>
          <li>
            <strong>Activity.</strong> That number is multiplied by a standard
            activity factor: 1.2 (sedentary), 1.375 (light), 1.55 (moderate),
            1.725 (active) or 1.9 (very active).
          </li>
          <li>
            <strong>Your goal.</strong> Kalora subtracts 500 kcal to lose
            weight, or adds 300 kcal to gain weight and 250 kcal to build
            muscle. Weight change slows over time as your body adapts, so the
            same deficit won’t keep producing the same weekly loss.
          </li>
          <li>
            <strong>“Other”.</strong> The equation was developed for men and
            women only. If you chose “Other”, Kalora uses the midpoint of the
            two (−78). This midpoint hasn’t been tested in research.
          </li>
          <li>
            <strong>Minimum.</strong> Kalora never sets a goal below 1,200 kcal
            a day. US clinical guidelines treat 1,000–1,200 kcal for women and
            1,200–1,500 kcal for men as low-calorie diets for medically guided
            weight loss. Talk to a doctor before eating less than your goal.
          </li>
        </ol>
      </Section>

      <Section id="food-data">
        <p>
          Nutrition values come from USDA FoodData Central: its Foundation, SR
          Legacy and FNDDS datasets. Values are per 100 g, and Kalora scales
          them to the grams you enter.
        </p>
        <p>
          When USDA doesn’t report a nutrient for a food, Kalora shows “—”
          instead of 0. When only some foods in a meal or day report it, the
          total is shown as “at least” that amount.
        </p>
        <p>
          Sugar is USDA’s total sugars. It includes sugar that occurs naturally
          in fruit and milk, so it isn’t the same as added sugar.
        </p>
      </Section>

      <Section id="meal-notes">
        <p>
          Notes come from fixed rules, not from AI, and they aren’t medical
          advice. Each rule and its source:
        </p>
        <ul>
          <li>
            <strong>25 g of protein or more:</strong> studies link meals with
            about 25–30 g of protein to feeling full for longer.
          </li>
          <li>
            <strong>Under 15 g of protein</strong> (meals, not snacks): a
            suggestion to add a protein food. Protein is the most filling of the
            macronutrients in controlled studies.
          </li>
          <li>
            <strong>Fiber:</strong> the amount, against the 25 g a day the
            European Food Safety Authority advises for adults. A low-fiber note
            appears only when every food in the meal reports fiber.
          </li>
          <li>
            <strong>10 g of total sugars or more:</strong> the amount, with the
            current US dietary guideline of under 10 g of added sugar per meal.
            Kalora can’t tell added sugar from natural sugar.
          </li>
          <li>
            <strong>Every meal:</strong> its share of your daily calorie goal.
          </li>
          <li>
            <strong>After 10:00 PM</strong> (meals of a quarter of your goal or
            more): a small lab study found eating later in the day made people
            feel hungrier. Whether this affects weight over time isn’t known.
          </li>
        </ul>
      </Section>

      <Section id="sources">
        <ul>
          <li>
            <a href="https://pubmed.ncbi.nlm.nih.gov/23631843/">
              Frankenfield 2013: accuracy of resting metabolic rate equations
            </a>
          </li>
          <li>
            <a href="https://www.ncbi.nlm.nih.gov/books/NBK2004/">
              NHLBI clinical guidelines on overweight and obesity
            </a>
          </li>
          <li>
            <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3880593">
              Hall et al. 2011: energy imbalance and body weight
            </a>
          </li>
          <li>
            <a href="https://www.sciencedaily.com/releases/2015/04/150430124835.htm">
              Leidy et al. 2015: protein in weight loss and maintenance
            </a>
          </li>
          <li>
            <a href="https://www.efsa.europa.eu/en/press/news/nda100326">
              EFSA dietary reference values: 25 g fibre a day
            </a>
          </li>
          <li>
            <a href="https://aafp.org/afp/2026/0700/practice-guidelines-dietary-guidelines">
              Dietary Guidelines for Americans 2025–2030 (AAFP summary)
            </a>
          </li>
          <li>
            <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10184753/">
              Vujović et al. 2022: late isocaloric eating
            </a>
          </li>
          <li>
            <a href="https://fdc.nal.usda.gov/">USDA FoodData Central</a>
          </li>
        </ul>
      </Section>
    </LegalPage>
  )
}
