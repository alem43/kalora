/**
 * USDA names run from the general to the particular: "Cheese, parmesan,
 * grated". `shortFoodName` turns them into what a person would call the food,
 * for the big words on the Today page. The full name is always shown with the
 * meal, so a short name may leave detail out.
 */

/** Shelf labels, not foods: the food is the next part of the name. */
const SHELF =
  /^(fish|beverages?|snacks?|candies|babyfood|fast foods?|nuts|seeds|spices|restaurant|desserts?|alcoholic beverages?|carbonated beverages?|game meat|crustaceans|mollusks|cereals( ready-to-eat)?)$/i

/** Foods whose kind goes in front: "Soup, lentil" is lentil soup. */
const KIND_FIRST =
  /^(cheese|breads?|soup|salad dressing|oil|rice|milk|yogurt|juice|pie|sauce|cakes?|cookies?|muffins?|pizza|sausage|beans|tea|coffee|flour|ice creams?|squash|peppers?|crackers?|pancakes?|bagels?|pasta|noodles|puddings?|soft drink|butter)$/i

const MEAT = /^(beef|pork|chicken|turkey|lamb|veal|duck|goose)$/i
const CUT =
  /\b(ground|breast|thigh|wing|drumstick|tenderloin|sirloin|short ?ribs|ribs|brisket|bacon|ham|liver|shoulder|loin|leg|chuck|round|rib)\b/i

const POTATO = /^potato(es)?$/i
const POTATO_DISH =
  /\b(french fries|hash browns?|mashed|baked|boiled|roasted)\b/i

/** Words that say how a food was handled, not which food it is. */
const HANDLING =
  /^(raw|cooked|plain|regular|commercial.*|prepared.*|fresh|frozen.*|canned.*|dried|dry.*|salted|unsalted|enriched|unenriched|nfs|ns as to.*|all .*|with(out)? .*|made .*|from .*|home.*|ready.*|low.*|reduced.*|fat.*|toasted|grated|shredded|sliced|year round.*|as .*|industrial.*|table|average.*|brewed.*|\d.*)$/i

const sentence = (s: string) =>
  /[a-z]/.test(s)
    ? s.charAt(0).toUpperCase() + s.slice(1)
    : s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()

/** Keeps a proper name's capital, "Greek", and lowers the rest. */
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

export function shortFoodName(description: string): string {
  const parts = description
    .replace(/\s*\([^)]*\)?/g, '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
  if (parts.length === 0) return description.trim()

  if (parts.length > 1 && SHELF.test(parts[0]) && !HANDLING.test(parts[1]))
    parts.shift()
  const [first, ...rest] = parts

  if (MEAT.test(first)) {
    for (const part of rest) {
      const cut = CUT.exec(part)?.[1].toLowerCase()
      if (!cut) continue
      if (cut === 'bacon' || cut === 'ham') return sentence(cut)
      return cut === 'ground'
        ? `Ground ${first.toLowerCase()}`
        : `${sentence(first)} ${cut}`
    }
    return sentence(first)
  }

  if (POTATO.test(first)) {
    const dish = rest
      .map((part) => POTATO_DISH.exec(part)?.[1].toLowerCase())
      .find(Boolean)
    if (dish === 'french fries' || dish?.startsWith('hash'))
      return sentence(dish)
    return dish ? `${sentence(dish)} ${first.toLowerCase()}` : sentence(first)
  }

  if (KIND_FIRST.test(first)) {
    const kind = rest
      .map((part) => part.split(/ or | and\/or |\/| with | in /)[0].trim())
      .find((part) => part.split(' ').length <= 2 && !HANDLING.test(part))
    if (kind) {
      const noun = first.toLowerCase()
      return kind.toLowerCase().includes(noun)
        ? sentence(kind)
        : `${sentence(kind)} ${lowerFirst(noun)}`
    }
  }

  // "Pasta with tomato-based sauce and meat, home recipe" is pasta.
  const name = first.length > 26 ? first.split(/ with | made | or /)[0] : first
  return sentence(name)
}
