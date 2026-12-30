import express from 'express'
import { setupContact } from './contact.mjs'
import { rateLimit } from 'express-rate-limit'
import multer from 'multer'
import { parse } from 'cookie'
import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import sharp from 'sharp'
import { PDFDocument } from 'pdf-lib'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fileSize: 5 * 1024 * 1024, fields: 6, fieldSize: 4096 },
})

const skillIcons = new Set(['', 'flutter', 'python', 'django', 'react', 'node', 'firebase', 'docker', 'javascript', 'html', 'css'])

function invalid(message) {
  throw Object.assign(new Error(message), { status: 400 })
}

function field(value, label, max) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    invalid(`Enter a ${label} up to ${max} characters.`)
  }
  return value.trim()
}

function projectFields(body) {
  const url = field(body.url, 'project URL', 2048)
  if (!URL.canParse(url) || !['http:', 'https:'].includes(new URL(url).protocol)) {
    invalid('Use an http or https project link.')
  }
  const technologies = field(body.technologies, 'technology list', 200)
    .split(',').map(item => item.trim()).filter(Boolean)
  if (!technologies.length) invalid('Add at least one technology.')
  return {
    title: field(body.title, 'title', 80),
    description: field(body.description, 'description', 500),
    technologies,
    url: new URL(url).href,
    requiresLogin: body.requiresLogin === 'on',
  }
}

function skillFields(value) {
  if (!Array.isArray(value) || value.length > 12) invalid('Add up to 12 technologies.')
  const names = new Set()
  return value.map(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) invalid('Check the technology list.')
    const name = field(item.name, 'technology name', 40)
    const icon = item.icon ?? ''
    if (typeof icon !== 'string' || icon.length > 100 || (!skillIcons.has(icon) && !/^[a-z0-9-]+:[a-z0-9-]+$/i.test(icon))) {
      invalid('Choose a valid technology icon.')
    }
    const key = name.toLowerCase()
    if (names.has(key)) invalid('Technology names must be unique.')
    names.add(key)
    return { name, icon }
  })
}

async function projectImage(file) {
  if (!file) return null
  try {
    const image = sharp(file.buffer, { limitInputPixels: 24000000 })
    const { format } = await image.metadata()
    if (['jpeg', 'png', 'webp'].includes(format)) {
      return await image.rotate().resize({ width: 1600, height: 1200, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 88 }).toBuffer()
    }
  } catch {
    // Invalid or oversized image.
  }
  invalid('Choose a valid JPG, PNG or WebP image under 24 megapixels.')
}

function replaceFile(path, data) {
  const temp = path + '.' + randomUUID() + '.tmp'
  writeFileSync(temp, data)
  renameSync(temp, path)
}

export function createPortfolioApp({ password, directory = 'public' }) {
  const app = express()
  app.disable('x-powered-by')
  const root = resolve(directory)
  const metadata = join(root, 'portfolio.json')
  const uploads = join(root, 'uploads')
  const resume = join(root, 'resume.pdf')
  mkdirSync(uploads, { recursive: true })
  if (!existsSync(metadata)) {
    if (!existsSync(resume) && existsSync('public/resume.pdf')) copyFileSync('public/resume.pdf', resume)
    if (existsSync('public/uploads')) cpSync('public/uploads', uploads, { recursive: true, force: false })
    copyFileSync('public/portfolio.json', metadata)
  }
  const read = () => JSON.parse(readFileSync(metadata, 'utf8'))
  const save = data => replaceFile(metadata, JSON.stringify(data, null, 2) + '\n')

  app.get('/portfolio.json', (_req, res) => res.set('Cache-Control', 'no-store').json(read()))
  app.use('/uploads', express.static(uploads, { index: false, fallthrough: false }))
  app.get('/resume.pdf', (_req, res) => {
    if (!read().resume) return res.sendStatus(404)
    res.set({ 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' }).sendFile(resume)
  })

  const admin = express.Router()
  const contactAdmin = setupContact(app, root, read, save, replaceFile)
  const sessions = new Map()
  const lifetime = 8 * 60 * 60 * 1000
  const cookieName = 'portfolio_session'
  app.use('/api/admin', admin)

  admin.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
      && ['localhost', '127.0.0.1', '[::1]'].includes(req.hostname)
    const minimum = local ? 8 : 16
    if (!password || password.length < minimum) {
      return res.status(503).json({ error: `Set ADMIN_PASSWORD to at least ${minimum} characters on the server and restart.` })
    }
    if (req.method !== 'GET') {
      const origin = req.get('origin')
      if (req.get('X-Portfolio-Admin') !== '1' || !URL.canParse(origin) || new URL(origin).host !== req.get('host')) {
        return res.status(403).json({ error: 'Use the admin page on the same site.' })
      }
    }
    req.token = parse(req.headers.cookie || '')[cookieName]
    next()
  })

  admin.post('/login', rateLimit({
    windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true,
    message: { error: 'Too many sign-in attempts. Try again in 15 minutes.' },
  }), express.json({ limit: '2kb' }), (req, res) => {
    const input = Buffer.from(typeof req.body?.password === 'string' ? req.body.password : '')
    const secret = Buffer.from(password)
    if (input.length !== secret.length || !timingSafeEqual(input, secret)) {
      return res.status(401).json({ error: 'Incorrect password.' })
    }
    for (const [key, expires] of sessions) {
      if (expires <= Date.now()) sessions.delete(key)
    }
    const token = randomBytes(32).toString('hex')
    sessions.set(token, Date.now() + lifetime)
    res.cookie(cookieName, token, {
      httpOnly: true, sameSite: 'strict', path: '/api/admin', maxAge: lifetime,
      secure: req.get('origin').startsWith('https:'),
    }).json(read())
  })

  admin.use((req, res, next) => {
    if (!(sessions.get(req.token) > Date.now())) {
      return res.status(401).json({ error: 'Please sign in.' })
    }
    next()
  })
  admin.use(contactAdmin)
  admin.get('/session', (_req, res) => res.json(read()))
  admin.post('/logout', (req, res) => {
    sessions.delete(req.token)
    res.clearCookie(cookieName, { path: '/api/admin' }).json({ signedOut: true })
  })

  function removeUpload(image) {
    if (/^\/uploads\/[a-f0-9-]+\.webp$/.test(image)) {
      rmSync(join(root, image), { force: true })
    }
  }

  admin.post('/projects/order', express.json({ limit: '8kb' }), (req, res) => {
    const data = read()
    const ids = req.body?.ids
    const currentIds = data.projects.map(project => project.id)
    if (!Array.isArray(ids) || ids.length !== currentIds.length || ids.some(id => typeof id !== 'string')
      || new Set(ids).size !== currentIds.length || ids.some(id => !currentIds.includes(id))) {
      invalid('Project order is out of date. Reload the page and try again.')
    }
    const projectsById = new Map(data.projects.map(project => [project.id, project]))
    data.projects = ids.map(id => projectsById.get(id))
    save(data)
    res.json(data)
  })

  admin.post(['/projects', '/projects/:id'], upload.single('image'), async (req, res) => {
    const fields = projectFields(req.body)
    const image = await projectImage(req.file)
    const data = read()
    const existing = data.projects.find(project => project.id === req.params.id)
    if (req.params.id && !existing) invalid('Project no longer exists. Reload the page.')
    if (!existing && !image) invalid('Choose a project image.')
    const oldImage = existing?.image
    const project = existing || { id: randomUUID() }
    Object.assign(project, fields)
    if (image) {
      const name = randomUUID() + '.webp'
      writeFileSync(join(uploads, name), image)
      project.image = '/uploads/' + name
    }
    if (!existing) data.projects.unshift(project)
    save(data)
    if (image && oldImage) removeUpload(oldImage)
    res.json(data)
  })

  admin.delete('/projects/:id', (req, res) => {
    const data = read()
    const index = data.projects.findIndex(project => project.id === req.params.id)
    if (index < 0) invalid('Project no longer exists. Reload the page.')
    const [removed] = data.projects.splice(index, 1)
    save(data)
    removeUpload(removed.image)
    res.json(data)
  })

  admin.post('/resume', upload.single('resume'), async (req, res) => {
    const bytes = req.file?.buffer
    if (!bytes || !bytes.subarray(0, 5).equals(Buffer.from('%PDF-'))) invalid('Choose a PDF file.')
    const pdf = await PDFDocument.load(bytes).catch(() => null)
    if (!pdf || !pdf.getPageCount()) invalid('Choose a readable PDF without a password.')
    const data = read()
    replaceFile(resume, bytes)
    data.resume = { updatedAt: Date.now(), size: bytes.length }
    save(data)
    res.json(data)
  })

  admin.post('/skills', express.json({ limit: '8kb' }), (req, res) => {
    const data = read()
    data.skills = skillFields(req.body?.skills)
    save(data)
    res.json(data)
  })

  admin.use((_req, res) => res.status(404).json({ error: 'Unknown admin endpoint.' }))
  app.use((error, _req, res, _next) => {
    if (error instanceof multer.MulterError) {
      return res.status(400).json({ error: 'Upload one file up to 5 MB.' })
    }
    const status = error.status || 500
    res.status(status).json({ error: status === 400 ? error.message : 'Unable to complete the request.' })
  })
  return app
}
