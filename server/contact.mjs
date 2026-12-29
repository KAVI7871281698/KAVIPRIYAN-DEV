import express from 'express'
import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { rateLimit } from 'express-rate-limit'

function validEmail(email) {
  return email.length <= 254 && /^[^\s@<>?&#]+@[^\s@<>?&#]+\.[^\s@<>?&#]+$/.test(email)
}

function profile(value, domain) {
  if (!value) return true
  if (!URL.canParse(value)) return false
  const url = new URL(value)
  return url.protocol === 'https:' && [domain, 'www.' + domain].includes(url.hostname)
    && !url.username && !url.password && url.pathname.length > 1
}

export function setupContact(app, root, read, save, replaceFile) {
  // Visitor messages must never be copied into the public build.
  const inbox = join(root === resolve('public') ? process.cwd() : root, 'portfolio-inbox.local')
  const messages = () => existsSync(inbox) ? JSON.parse(readFileSync(inbox, 'utf8')) : []
  const writeMessages = items => replaceFile(inbox, JSON.stringify(items))
  const json = express.json({ limit: '16kb' })

  app.post('/api/contact', rateLimit({
    windowMs: 15 * 60 * 1000, limit: 5,
    message: { error: 'Please wait a few minutes before sending another message.' },
  }), json, (req, res) => {
    const { name, email, subject, message } = req.body ?? {}
    if (![name, email, subject, message].every(value => typeof value === 'string' && value.trim())
        || name.length > 80 || subject.length > 120 || message.length > 2000 || !validEmail(email.trim())) {
      return res.status(400).json({ error: 'Check your email address and complete all fields.' })
    }
    const items = messages()
    if (items.length >= 1000) return res.status(503).json({ error: 'Inbox full. Please use another contact option.' })
    items.unshift({
      id: randomUUID(), received: Date.now(), name: name.trim(), email: email.trim(),
      subject: subject.trim(), message: message.trim(),
    })
    writeMessages(items)
    res.status(201).json({ sent: true })
  })

  const admin = express.Router()
  admin.get('/messages', (_req, res) => res.json(messages()))
  admin.delete('/messages/:id', (req, res) => {
    const remaining = messages().filter(item => item.id !== req.params.id)
    writeMessages(remaining)
    res.json(remaining)
  })
  admin.post('/contact', json, (req, res) => {
    const { github, linkedin, email, whatsapp } = req.body ?? {}
    if (![github, linkedin, email, whatsapp].every(value => typeof value === 'string' && value.length <= 512)
        || !profile(github, 'github.com') || !profile(linkedin, 'linkedin.com')
        || (email && !validEmail(email)) || (whatsapp && !/^\+?[1-9]\d{6,14}$/.test(whatsapp))) {
      return res.status(400).json({ error: 'Check profile URLs, email and the WhatsApp number with country code.' })
    }
    const data = read()
    data.contact = { github, linkedin, email, whatsapp }
    save(data)
    res.json(data)
  })
  return admin
}
