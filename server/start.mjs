import express from 'express'
import { resolve } from 'node:path'
import { createPortfolioApp } from './portfolio.mjs'

const host = process.env.HOST || '127.0.0.1'
const production = process.env.NODE_ENV === 'production'
if (production && !(process.env.ADMIN_PASSWORD?.length >= 16)) {
  throw new Error('Set ADMIN_PASSWORD to at least 16 characters before starting production.')
}

const app = createPortfolioApp({
  password: process.env.ADMIN_PASSWORD,
  directory: process.env.PORTFOLIO_DIR,
})
// The portfolio Nginx host replaces forwarded headers before proxying locally.
if (production && host === '127.0.0.1') app.set('trust proxy', 'loopback')
app.use(express.static('dist'))
app.get(['/', '/about', '/projects', '/contact', '/admin'], (_req, res) => {
  res.sendFile(resolve('dist/index.html'))
})
const port = Number(process.env.PORT || 3000)
app.listen(port, host, () => console.log(`Portfolio running on port ${port}`))
