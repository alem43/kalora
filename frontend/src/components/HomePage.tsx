import { useEffect, useRef } from 'react'
import { revealOnScroll } from '#/lib/stage'
import { AppPreview } from './landing/AppPreview'
import { BothCount } from './landing/BothCount'
import { CheckDemo } from './landing/CheckDemo'
import { Closing, Footer } from './landing/Closing'
import { Hero } from './landing/Hero'
import { OneDay } from './landing/OneDay'
import Navbar from './Navbar'

/*
 * One day of eating. The burger in the hero is dinner: it is logged, the whole
 * day passes by and still fits the goal, and at the end it is morning again.
 * The numbers come from landing/data.ts.
 */
const HomePage = () => {
  const main = useRef<HTMLElement>(null)
  useEffect(() => (main.current ? revealOnScroll(main.current) : undefined), [])

  return (
    <>
      <Navbar />
      <main id="main-content" ref={main} className="pt-(--shell-header-h)">
        <Hero />
        <OneDay />
        <CheckDemo />
        <BothCount />
        <AppPreview />
        <Closing />
      </main>
      <Footer />
    </>
  )
}

export default HomePage
