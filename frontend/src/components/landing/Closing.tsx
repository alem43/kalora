import { Link } from '@tanstack/react-router'
import logoImage from '../../images/logo_image.webp'
import logoText from '../../images/logo_text.webp'
import { Actions } from './Actions'
import { LandingPhoto } from './LandingPhoto'
import { SugarFall } from './SugarFall'
import { croissant } from './photos'

/** The day starts over: the next morning, under falling sugar. */
export function Closing() {
  return (
    <section
      aria-labelledby="closing-heading"
      className="relative isolate overflow-hidden bg-night text-paper"
    >
      <LandingPhoto
        photo={croissant}
        sizes="(min-width: 64rem) 70vw, 100vw"
        className="absolute inset-0 size-full object-cover object-[42%_100%] md:left-auto md:w-[78%] md:object-[50%_82%] md:[mask-image:linear-gradient(90deg,transparent,#000_36%)] lg:w-[70%]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,rgb(10_7_6/0.78)_0%,rgb(10_7_6/0.55)_40%,rgb(10_7_6/0.05)_58%,rgb(10_7_6/0.85)_100%)] md:bg-[linear-gradient(90deg,rgb(10_7_6/0.7)_0%,rgb(10_7_6/0.35)_45%,rgb(10_7_6/0)_70%)]"
      />
      <SugarFall className="pointer-events-none absolute inset-y-0 right-0 h-full w-full md:w-[70%]" />
      <div className="container-page relative flex min-h-[48rem] flex-col pt-14 pb-7 md:min-h-[clamp(36rem,calc(100svh-var(--shell-header-h)),50rem)] md:justify-between md:pt-[min(7vw,6rem)] md:pb-16">
        <h2
          id="closing-heading"
          data-reveal=""
          className="display text-[min(20vw,5.5rem)] leading-[0.96] md:text-[clamp(5rem,min(9vw,15svh),8.25rem)]"
        >
          Then it’s
          <br />
          breakfast
          <br />
          again.
        </h2>
        <div className="flex flex-1 flex-col justify-between gap-6 pt-6 md:flex-none md:pt-12">
          <p className="max-w-[36ch] text-lg leading-[1.45] md:text-xl">
            Log your first meal, whatever it is. Your daily target comes from
            your profile.
          </p>
          <Actions />
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  const link =
    'underline decoration-1 underline-offset-4 hover:decoration-2 pointer-coarse:py-2.5'
  return (
    <footer className="bg-paper py-9">
      <div className="container-page flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:gap-5">
          <span className="flex items-center gap-2.5">
            <img
              src={logoImage}
              alt=""
              width={120}
              height={155}
              className="h-8.5 w-auto"
            />
            <img
              src={logoText}
              alt="Kalora"
              width={330}
              height={129}
              className="h-5 w-auto"
            />
          </span>
          <span className="text-ink-soft">
            © {new Date().getFullYear()} Kalora. Notes are general guidance, not
            medical advice.
          </span>
        </div>
        <nav aria-label="Footer" className="flex gap-7 text-ink">
          <a href="mailto:begunicalem6@gmail.com" className={link}>
            Support
          </a>
          <Link to="/terms" className={link}>
            Terms
          </Link>
          <Link to="/privacy" className={link}>
            Privacy
          </Link>
        </nav>
      </div>
    </footer>
  )
}
