import { CONFIG } from '../lib/config.js'

export default function Footer() {
  return (
    <footer className="bg-white">
      {/* Signature gradient edge above the footer (approved design). */}
      <div className="strip h-1.5" aria-hidden="true" />
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-1 px-4 py-6 text-center text-sm text-slate-500">
        <span className="select-none text-xl text-orange-700/80" aria-hidden="true">
          ॐ
        </span>
        <p className="font-medium text-slate-700">{CONFIG.COMMUNITY_NAME}</p>
        <p>{CONFIG.CENTRE_ADDRESS}</p>
        <p className="mt-2 text-xs text-slate-400">Made with ❤ for our community.</p>
      </div>
    </footer>
  )
}
