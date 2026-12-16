import { useRef, useState } from 'react'
import { supabase } from '../lib/supabase.js'

// Uploads an image to the public `post-images` storage bucket and returns its
// public URL. Storage policies restrict writes to admins (see the SQL migration).
export default function ImageUploader({ value, onChange }) {
  const inputRef = useRef(null)
  const [preview, setPreview] = useState(value)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function handleFile(file) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.')
      return
    }
    setBusy(true)
    setError(null)
    const safeName = file.name.replace(/[^a-z0-9.\-_]/gi, '_').slice(-40)
    const path = `${Date.now()}-${safeName}`
    const { error: upErr } = await supabase.storage.from('post-images').upload(path, file, {
      upsert: false,
      cacheControl: '31536000',
      contentType: file.type,
    })
    if (upErr) {
      setError(upErr.message)
      setBusy(false)
      return
    }
    const { data } = supabase.storage.from('post-images').getPublicUrl(path)
    setPreview(data.publicUrl)
    onChange(data.publicUrl)
    setBusy(false)
  }

  return (
    <div>
      <div className="flex items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          {busy ? 'Uploading…' : value ? 'Change image' : 'Upload image'}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => {
              setPreview(null)
              onChange(null)
            }}
            className="text-sm font-medium text-rose-600 hover:underline"
          >
            Remove
          </button>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {preview && (
        <img src={preview} alt="Preview" className="mt-3 h-40 w-full rounded-lg object-cover" />
      )}
    </div>
  )
}
