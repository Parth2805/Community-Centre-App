export function formatDate(value) {
  if (!value) return null
  return new Date(value).toLocaleDateString('en-CA', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function formatDateTime(value) {
  if (!value) return null
  return new Date(value).toLocaleString('en-CA', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

// datetime-local input needs YYYY-MM-DDTHH:MM in the LOCAL timezone.
export function toLocalInputValue(value) {
  if (!value) return ''
  const d = new Date(value)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function isPast(value) {
  return value ? new Date(value).getTime() < Date.now() : false
}
