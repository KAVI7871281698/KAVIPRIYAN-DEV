import express from 'express'
import { resolve } from 'node:path'
import { createPortfolioApp } from './portfolio.mjs'

const app = createPortfolioApp({
  password: process.env.ADMIN_PASSWORD,
  directory: process.env.PORTFOLIO_DIR,
})
app.use(express.static('dist'))
app.get(['/', '/about', '/projects', '/contact', '/admin'], (_req, res) => {
  res.sendFile(resolve('dist/index.html'))
})
const port = Number(process.env.PORT || 3000)
app.listen(port, process.env.HOST || '127.0.0.1', () => console.log(`Portfolio running on port ${port}`))
