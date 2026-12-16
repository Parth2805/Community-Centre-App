// Controlled editor for the poll sub-settings (multi-choice, options, close time).
export default function PollOptionsEditor({ value, onChange }) {
  const { multi, options, closesAt } = value
  const field =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200'

  const set = (patch) => onChange({ ...value, ...patch })
  const setOption = (i, v) => set({ options: options.map((o, idx) => (idx === i ? v : o)) })

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={multi}
          onChange={(e) => set({ multi: e.target.checked })}
          className="h-4 w-4 rounded border-slate-300"
        />
        Allow multiple answers (otherwise one choice)
      </label>

      <div className="space-y-2">
        {options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              value={opt}
              onChange={(e) => setOption(i, e.target.value)}
              className={field}
              placeholder={`Option ${i + 1}`}
            />
            <button
              type="button"
              onClick={() => set({ options: options.filter((_, idx) => idx !== i) })}
              disabled={options.length <= 2}
              className="shrink-0 rounded-lg px-2 py-1 text-sm text-rose-600 hover:bg-rose-50 disabled:opacity-40"
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => set({ options: [...options, ''] })}
        className="text-sm font-medium text-orange-700 hover:underline"
      >
        + Add option
      </button>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Poll closes at (optional)</label>
        <input
          type="datetime-local"
          value={closesAt}
          onChange={(e) => set({ closesAt: e.target.value })}
          className={field}
        />
      </div>
    </div>
  )
}
