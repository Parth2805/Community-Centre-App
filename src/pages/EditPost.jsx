import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import Spinner from '../components/Spinner.jsx'
import PostForm from '../components/PostForm.jsx'

export default function EditPost() {
  const { id } = useParams()
  const [post, setPost] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    supabase
      .from('posts')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setPost(data)
      })
  }, [id])

  if (error) return <p className="px-4 py-10 text-red-600">{error}</p>
  if (!post) return <Spinner label="Loading post…" />

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900">Edit post</h1>
      <p className="mb-6 text-sm text-slate-500">Update the details below and save.</p>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <PostForm post={post} />
      </div>
    </div>
  )
}
