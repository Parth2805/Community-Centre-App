import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
// Register the service worker (vite-plugin-pwa) — required for Web Push.
// `immediate: true` installs it as soon as the page loads so push
// subscriptions are available without waiting for the first navigation.
import { registerSW } from 'virtual:pwa-register'
registerSW({ immediate: true })
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
)
