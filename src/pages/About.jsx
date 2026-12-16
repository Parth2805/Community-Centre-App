import { CONFIG } from '../lib/config.js'

function InfoCard({ title, children }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-orange-700">{title}</h3>
      <div className="mt-2 text-slate-700">{children}</div>
    </div>
  )
}

export default function About() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">About us</h1>
      <p className="mt-4 text-lg leading-relaxed text-slate-700">{CONFIG.ABOUT}</p>

      <div className="mt-8">
        <InfoCard title="Community Centre">
          <p>{CONFIG.CENTRE_ADDRESS}</p>
        </InfoCard>
      </div>

      <p className="mt-8 rounded-xl bg-orange-50 p-4 text-sm text-orange-900">
        This site keeps our community&apos;s news, events, polls and RSVPs in one place. If you know
        your way around, you can suggest ideas — but only admins can publish posts.
      </p>
    </div>
  )
}
