import { CONFIG } from '../lib/config.js'
import CtaBand from '../components/CtaBand.jsx'

export default function About() {
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    CONFIG.CENTRE_ADDRESS
  )}`

  return (
    <>
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="relative">
          <span
            className="pointer-events-none absolute -top-10 right-0 select-none text-[130px] leading-none text-orange-800 opacity-[0.05]"
            aria-hidden="true"
          >
            ॐ
          </span>
          <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">ॐ · About</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">About us</h1>

          <div className="mt-5 rounded-xl border-l-4 border-orange-500 bg-white p-4 shadow-sm">
            <p
              className="text-lg text-orange-900"
              style={{ fontFamily: "'Nirmala UI', 'Mangal', 'Noto Serif Devanagari', serif" }}
            >
              सेवा परमो धर्मः
            </p>
            <p className="mt-1 text-sm italic text-slate-500">&quot;Service is the highest duty.&quot;</p>
          </div>

          <p className="mt-5 text-lg leading-relaxed text-slate-700">{CONFIG.ABOUT}</p>

          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-orange-700">
              📍 Community Centre
            </h3>
            <p className="mt-2 text-slate-700">{CONFIG.CENTRE_ADDRESS}</p>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-block text-sm font-semibold text-orange-600 hover:text-orange-700"
            >
              Get directions →
            </a>
          </div>

          <p className="mt-8 rounded-xl bg-orange-50 p-4 text-sm text-orange-900">
            This site keeps our community&apos;s news, events, polls and RSVPs in one place. If you
            know your way around, you can suggest ideas — but only admins can publish posts.
          </p>
        </div>
      </div>

      <CtaBand />
    </>
  )
}