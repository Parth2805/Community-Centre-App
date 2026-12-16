import PostForm from '../components/PostForm.jsx'

export default function NewPost() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900">Create a post</h1>
      <p className="mb-6 text-sm text-slate-500">
        Share a notice, event or update with the community. Members will see it in the feed.
      </p>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <PostForm />
      </div>
    </div>
  )
}
