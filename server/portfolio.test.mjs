import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { randomUUID } from 'node:crypto'
import { PDFDocument } from 'pdf-lib'
import { createPortfolioApp } from './portfolio.mjs'

test('admin edits persist, uploads are validated and public reads need no session', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'portfolio-test-'))
  const password = randomUUID()
  let server
  async function start() {
    const app = createPortfolioApp({ directory, password })
    await new Promise(resolve => { server = app.listen(0, '127.0.0.1', resolve) })
    return 'http://127.0.0.1:' + server.address().port
  }
  const stop = () => new Promise(resolve => server.close(resolve))
  t.after(async () => {
    await stop()
    rmSync(directory, { recursive: true, force: true })
  })
  let origin = await start()
  let cookie = ''
  const admin = (path, body, method = 'POST', host = origin) => fetch(origin + '/api/admin/' + path, {
    method, body,
    headers: {
      origin: host, cookie, 'X-Portfolio-Admin': '1',
      ...(typeof body === 'string' && { 'Content-Type': 'application/json' }),
    },
  })
  const login = () => admin('login', JSON.stringify({ password }))
  assert.equal((await admin('projects')).status, 401)
  assert.equal((await admin('login', '{}')).status, 401)
  const signedIn = await login()
  assert.equal(signedIn.status, 200)
  const session = signedIn.headers.get('set-cookie')
  assert.match(session, /HttpOnly/)
  cookie = session.split(';')[0]
  assert.equal((await admin('projects', null, 'POST', 'https://example.org')).status, 403)

  const contact = { whatsapp: '+15550102030', email: 'test@example.com', github: 'https://github.com/example', linkedin: '' }
  assert.equal((await admin('contact', JSON.stringify({ ...contact, github: 'javascript:alert(1)' }))).status, 400)
  assert.equal((await admin('contact', JSON.stringify(contact))).status, 200)
  const send = message => fetch(origin + '/api/contact', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(message),
  })
  const inquiry = { name: 'Visitor', email: 'visitor@example.com', subject: 'Web project', message: 'Private inquiry' }
  assert.equal((await send({ ...inquiry, email: 'bad' })).status, 400)
  assert.equal((await send(inquiry)).status, 201)
  assert.equal((await fetch(origin + '/api/admin/messages')).status, 401)
  const published = await (await fetch(origin + '/portfolio.json')).json()
  assert.deepEqual(published.contact, contact)
  assert.ok(!JSON.stringify(published).includes(inquiry.message))

  const project = new FormData()
  project.set('title', 'Sample')
  project.set('description', 'Testing a project.')
  project.set('technologies', 'React, Vite')
  project.set('url', 'javascript:alert(1)')
  assert.equal((await admin('projects', project)).status, 400)
  project.set('url', 'https://example.org')
  project.set('image', new Blob(['not an image']), 'file.png')
  assert.equal((await admin('projects', project)).status, 400)
  project.set('image', new Blob([readFileSync('src/assets/images/coffee-shop.jpg')]), 'test.jpg')
  const created = await admin('projects', project)
  assert.equal(created.status, 200)
  const [item] = (await created.json()).projects
  assert.deepEqual(item.technologies, ['React', 'Vite'])
  assert.equal((await fetch(origin + item.image)).headers.get('content-type'), 'image/webp')
  project.delete('image')
  project.set('title', 'Changed')
  const edited = await admin('projects/' + item.id, project)
  assert.equal((await edited.json()).projects[0].image, item.image)

  project.set('image', new Blob([readFileSync('src/assets/images/coffee-shop.jpg')]), 'replacement.jpg')
  const updated = await admin('projects/' + item.id, project)
  const [replacement] = (await updated.json()).projects
  assert.notEqual(replacement.image, item.image)
  assert.equal((await fetch(origin + item.image)).status, 404)
  assert.equal((await fetch(origin + replacement.image)).status, 200)

  const form = new FormData()
  form.set('resume', new Blob(['Not a PDF']), 'resume.pdf')
  assert.equal((await admin('resume', form)).status, 400)
  const pdf = await PDFDocument.create()
  for (const count of [1, 2]) {
    pdf.addPage()
    const bytes = await pdf.save()
    form.set('resume', new Blob([bytes]), 'resume.pdf')
    assert.equal((await admin('resume', form)).status, 200)
    const publicPDF = await fetch(origin + '/resume.pdf')
    assert.equal((await PDFDocument.load(await publicPDF.arrayBuffer())).getPageCount(), count)
  }
  assert.equal((await admin('logout')).status, 200)
  assert.equal((await admin('projects/' + item.id, null, 'DELETE')).status, 401)
  await stop()
  origin = await start()
  const saved = await (await fetch(origin + '/portfolio.json')).json()
  assert.equal(saved.projects[0].title, 'Changed')
  assert.ok(saved.resume.updatedAt)
  cookie = (await login()).headers.get('set-cookie').split(';')[0]
  const [received] = await (await admin('messages', null, 'GET')).json()
  assert.equal(received.message, inquiry.message)
  assert.deepEqual(await (await admin('messages/' + received.id, null, 'DELETE')).json(), [])
  assert.equal((await admin('projects/' + item.id, null, 'DELETE')).status, 200)
  assert.equal((await fetch(origin + replacement.image)).status, 404)
})
