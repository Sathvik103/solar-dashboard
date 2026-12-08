/**
 * Glass card on the landing hero: an illustrated clear day on a 3 kW Hyderabad roof. The sun travels
 * its arc on a loop and the hourly bars grow in. Values are an idealised clear-sky shape, labelled.
 */
const HOURS = [0.05, 0.22, 0.46, 0.7, 0.88, 0.98, 1, 0.95, 0.82, 0.62, 0.38, 0.14]

export default function HeroWidget() {
  return (
    <figure className="drift w-full max-w-[340px] rounded-3xl border border-white/25 bg-white/14 p-5 text-white shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)] backdrop-blur-xl">
      <div className="flex items-start justify-between gap-3">
        <figcaption className="text-[15px] leading-5">
          A clear day on a<br />3 kW Hyderabad roof
        </figcaption>
        <span className="rounded-full bg-white/18 px-2.5 py-1 text-[11px]">Illustration</span>
      </div>
      <svg viewBox="0 0 300 120" className="mt-3 w-full" aria-hidden>
        <path d="M20 112 Q150 -30 280 112" fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={2} strokeDasharray="1 7" strokeLinecap="round" />
        <circle r={7} fill="#ffe08a" className="orbit" style={{ offsetPath: "path('M20 112 Q150 -30 280 112')" }} />
        {HOURS.map((h, i) => (
          <rect
            key={i}
            x={36 + i * 20}
            width={11}
            rx={5.5}
            y={112 - h * 62}
            height={h * 62}
            fill="#f4c23d"
            fillOpacity={0.55 + h * 0.4}
            className="grow-bar"
            style={{ animationDelay: `${600 + i * 60}ms`, transformBox: 'fill-box' }}
          />
        ))}
      </svg>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-[12px]">
        {[
          ['Peak', '2.4', 'kW'],
          ['Day total', '14.6', 'kWh'],
          ['Saves', '₹139', '/day'],
        ].map(([k, v, u]) => (
          <div key={k} className="rounded-xl bg-white/12 px-3 py-2">
            <dt className="text-white/70">{k}</dt>
            <dd className="num mt-0.5 whitespace-nowrap text-[17px]">
              {v} <span className="text-[11px] text-white/70">{u}</span>
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  )
}
