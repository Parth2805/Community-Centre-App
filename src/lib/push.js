import { supabase } from './supabase.js'

// VAPID public key — safe to ship to the browser (only the private key is
// secret, and it lives in the notify-new-post Edge Function settings).
const VAPID_PUBLIC = import.meta.env.VITE_VAPID_PUBLIC

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)))
}

// Ask for permission (if needed), subscribe this device to Web Push and
// store the subscription in Supabase. Safe to call repeatedly — an existing
// subscription is reused instead of creating a duplicate.
// Returns 'subscribed' | 'denied' | 'unsupported' | 'misconfigured'.
export async function subscribeToPush(userId) {
  if (typeof Notification === 'undefined') return 'unsupported'
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return 'unsupported'
  if (!VAPID_PUBLIC) return 'misconfigured'
  if (Notification.permission === 'denied') return 'denied'

  const registration = await navigator.serviceWorker.ready
  if (Notification.permission === 'default') {
    const perm = await Notification.requestPermission()
    if (perm !== 'granted') return 'denied'
  }

  let subscription = await registration.pushManager.getSubscription()
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC),
    })
  }

  const json = subscription.toJSON()
  const { error } = await supabase
    .from('push_subscriptions')
    .upsert(
      {
        user_id: userId,
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
      },
      { onConflict: 'endpoint' }
    )
  if (error) throw new Error(error.message)
  return 'subscribed'
}

// Called when a member revokes notification permission: drop the local
// subscription and this user's rows server-side.
export async function unsubscribeFromPush(userId) {
  if ('serviceWorker' in navigator && 'PushManager' in window) {
    try {
      const registration = await navigator.serviceWorker.ready
      const subscription = await registration.pushManager.getSubscription()
      if (subscription) await subscription.unsubscribe()
    } catch {
      /* service worker not ready — nothing to unsubscribe locally */
    }
  }
  await supabase.from('push_subscriptions').delete().eq('user_id', userId)
}