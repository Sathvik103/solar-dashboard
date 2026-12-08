import Image from 'next/image'
import { PHOTOS } from '@/lib/photos'

/**
 * Sign-in and sign-up: one photographic frame that fills the screen, the form card floating on it.
 */
export default function AuthFrame({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  const photo = PHOTOS.raysOverPanels
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 pb-6 sm:px-6 lg:px-8">
      <div className="relative isolate grid min-h-[calc(100svh-100px)] overflow-hidden rounded-[36px] shadow-[var(--shadow-float)] lg:grid-cols-[1.1fr_minmax(0,460px)]">
        <Image src={photo.src} alt={photo.alt} fill priority sizes="(min-width: 1280px) 1216px, 100vw" className="ken-burns -z-10 object-cover" />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(6_14_24/0.55)_0%,rgb(6_14_24/0.15)_55%,rgb(6_14_24/0.35)_100%)]"
        />
        <div className="hidden flex-col justify-between p-12 text-white lg:flex">
          <p className="rise max-w-[480px] text-[52px] leading-[1.02] tracking-[-0.04em]">
            Numbers you can trace, <span className="text-white/65">for the roof you have.</span>
          </p>
          <ul className="rise flex flex-wrap gap-2 text-[13px] [animation-delay:300ms]">
            {['TGSPDCL LT-I tariff', 'PM Surya Ghar subsidy', 'Live Open-Meteo weather', 'Neural 24 h forecast'].map((t) => (
              <li key={t} className="rounded-full border border-white/25 bg-white/12 px-3.5 py-1.5 backdrop-blur-md">
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex items-center justify-center p-4 sm:p-8 lg:p-6">
          <div className="rise w-full max-w-[420px] rounded-3xl bg-card/95 p-8 shadow-[var(--shadow-float)] backdrop-blur-xl [animation-delay:150ms] sm:p-9">
            <h1 className="text-[36px] leading-[1.05] font-normal tracking-[-0.04em]">{title}</h1>
            <p className="mt-2.5 text-[14.5px] leading-6 text-muted-foreground">{description}</p>
            <div className="mt-7">{children}</div>
          </div>
        </div>
        <a
          href={photo.href}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-4 left-12 hidden text-[11px] text-white/65 hover:text-white lg:block"
        >
          Photo: {photo.credit} / Unsplash
        </a>
      </div>
    </div>
  )
}
