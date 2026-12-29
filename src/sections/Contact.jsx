import { useState } from 'react'

export default function ContactForm() {
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  async function sendMessage(event) {
    event.preventDefault()
    const form = event.currentTarget
    const body = Object.fromEntries(new FormData(form))
    setStatus('sending')
    setError('')
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const result = await response.json()
      if (!response.ok || !result.sent) {
        setError(result.error || 'Please try again.')
        setStatus('')
        return
      }
      form.reset()
      setStatus('sent')
    } catch {
      setError('Could not send your message. Please try again later.')
      setStatus('')
    }
  }

  return (
    <form className="contact-form" onSubmit={sendMessage} onInput={() => {
      setStatus('')
      setError('')
    }}>
      <h2>Send a message</h2>
      <fieldset disabled={status === 'sending'}>
        <label>Your name
          <input name="name" autoComplete="name" placeholder="Full name" required maxLength={80} />
        </label>
        <label>Email address
          <input type="email" name="email" autoComplete="email" placeholder="you@example.com" required maxLength={254} />
        </label>
        <label>Subject
          <input name="subject" placeholder="What’s this about?" required maxLength={120} />
        </label>
        <label>Message
          <textarea name="message" placeholder="Tell me a little more…" rows="4" required maxLength={2000} />
        </label>
        <button type="submit">
          {status === 'sending' ? 'Sending…' : 'Send Message'}
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8">
            <path d="m2 10 20-8-8 20-3.5-8.5L2 10Zm8.5 3.5L22 2" />
          </svg>
        </button>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      {status === 'sent' && <p role="status">Thanks! I received your message.</p>}
    </form>
  )
}
