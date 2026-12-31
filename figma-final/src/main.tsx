import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import {Capacitor} from '@capacitor/core'
import './index.css'
import './jacked-v8.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

// A web-only offline install for Safari/iPhone and PC; native Android keeps its existing shell.
if ('serviceWorker' in navigator && location.protocol === 'https:' && !Capacitor.isNativePlatform()) {
  void navigator.serviceWorker.register('./sw.js').catch(() => {})
}
