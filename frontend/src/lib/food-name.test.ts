import { describe, expect, it } from 'vitest'
import { photographOf } from './light'
import { shortFoodName } from './food-name'

describe('shortFoodName', () => {
  it.each([
    ['Croissants, butter', 'Croissants'],
    [
      'Chicken, broilers or fryers, breast, meat only, cooked, roasted',
      'Chicken breast',
    ],
    ['Potato, french fries, fast food', 'French fries'],
    ['Avocados, raw, all commercial varieties', 'Avocados'],
    ['Cheeseburger, NFS', 'Cheeseburger'],
    ['Cheese, parmesan, grated', 'Parmesan cheese'],
    ['Soup, lentil', 'Lentil soup'],
    ['Bread, french or vienna (includes sourdough)', 'French bread'],
    ['Yogurt, Greek, plain, lowfat', 'Greek yogurt'],
    ['Pasta, cooked', 'Pasta'],
    ['Nuts, walnuts, english', 'Walnuts'],
    ['Beef, ground, 80% lean meat / 20% fat, raw', 'Ground beef'],
    ['Tomatoes, red, ripe, raw, year round average', 'Tomatoes'],
    ['Coffee, brewed', 'Coffee'],
    ['Honey', 'Honey'],
    ['Milk, whole', 'Whole milk'],
    ['Nuts, NFS', 'Nuts'],
  ])('%s', (full, short) => expect(shortFoodName(full)).toBe(short))

  it('never returns an empty name', () => {
    expect(shortFoodName(' (x) ')).toBe('(x)')
  })
})

describe('photographOf', () => {
  it('finds the foods that have a photograph and no others', () => {
    expect(photographOf('Croissants')).toBe('croissant')
    expect(photographOf('Cheeseburger')).toBe('burger')
    expect(photographOf('Chicken breast')).toBe('chicken')
    expect(photographOf('Chicken soup')).toBeUndefined()
    expect(photographOf('Pasta')).toBeUndefined()
  })
})
