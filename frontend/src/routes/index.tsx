import { createFileRoute } from '@tanstack/react-router'
import HomePage from '#/components/HomePage'

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'Kalora · Enjoy your food. Understand it.' },
      {
        name: 'description',
        content:
          'Kalora logs what you eat with its time, grams and calories, so the food you love fits the goals you set.',
      },
    ],
  }),
  component: HomePage,
})
