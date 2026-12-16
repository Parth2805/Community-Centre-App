import { CONFIG } from '../lib/config.js'

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-6 text-sm text-slate-500">
        <p className="font-medium text-slate-700">{CONFIG.COMMUNITY_NAME}</p>
        <p>{CONFIG.CENTRE_ADDRESS}</p>
        <p>
          Temple: {CONFIG.TEMPLE_HOURS} · Hall: {CONFIG.HALL_CONTACT}
        </p>
        <p className="mt-2 text-xs text-slate-400">
          Made with ❤ for our community.
        </p>
      </div>
    </footer>
  )
}
