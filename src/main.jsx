import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

function render(target, onSite = false) {
  ReactDOM.createRoot(target).render(
    <React.StrictMode>
      <App onSite={onSite} />
    </React.StrictMode>,
  )
}

// Keep the theme and the assessment in the same document without sharing CSS.
const host = document.getElementById('mae-quiz-app')
const quizStyle = document.getElementById('mae-quiz-styles')
if (host && quizStyle && !host.shadowRoot) {
  const shadow = host.attachShadow({ mode: 'open' })
  const fallback = document.createElement('slot')
  const sheet = document.createElement('link')
  sheet.rel = 'stylesheet'
  sheet.href = quizStyle.href
  sheet.onload = () => {
    const root = document.createElement('div')
    root.className = 'mae-quiz'
    fallback.replaceWith(root)
    render(root, true)
  }
  shadow.append(fallback, sheet)
} else if (!quizStyle && document.getElementById('root')) {
  render(document.getElementById('root'))
}
