import { useEffect, useState } from 'react'
import * as assets from '../assets'
import ProjectEditor from '../components/ProjectEditor.jsx'
import SkillsEditor from '../components/SkillsEditor.jsx'
import { projectImage, resumeUrl } from '../data/projects.js'
import '../styles/admin.css'

async function request(path, method = 'GET', body) {
  const headers = { 'X-Portfolio-Admin': '1' }
  if (typeof body === 'string') headers['Content-Type'] = 'application/json'
  const response = await fetch('/api/admin/' + path, { method, body, headers })
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The admin server is unavailable. Start the Node server to edit your portfolio.')
  }
  const data = await response.json()
  if (!response.ok) {
    throw Object.assign(new Error(data.error || 'Request failed.'), { status: response.status })
  }
  return data
}

function Inbox() {
  const [items, setItems] = useState([])
  const [error, setError] = useState('')

  async function load(id) {
    if (id && !window.confirm('Delete this message-')) return
    setError('')
    try {
      setItems(await request(id ? 'messages/' + id : 'messages', id ? 'DELETE' : 'GET'))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <details className="admin-panel admin-inbox" onToggle={event => {
      if (event.currentTarget.open) load()
    }}>
      <summary>Contact inbox</summary>
      <div className="admin-row">
        <p>{items.length} messages</p>
        <button onClick={() => load()}>Refresh</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {items.map(item => (
        <article key={item.id}>
          <div className="admin-row">
            <h3>{item.subject}</h3>
            <button className="danger" onClick={() => load(item.id)}>Delete</button>
          </div>
          <small>{item.name} ? {new Date(item.received).toLocaleString()}</small>
          <a href={'mailto:' + item.email}>{item.email}</a>
          <p>{item.message}</p>
        </article>
      ))}
    </details>
  )
}

export default function Admin() {
  const [content, setContent] = useState(null)
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(true)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    request('session')
      .then(data => { if (active) setContent(data) })
      .catch(err => { if (active && err.status !== 401) setError(err.message) })
      .finally(() => { if (active) setBusy(false) })
    return () => { active = false }
  }, [])

  function edit(project) {
    setEditing(project)
    setMessage('')
    setError('')
  }

  async function submit(path, body, success, method = 'POST') {
    setBusy(true)
    setMessage('')
    setError('')
    try {
      const data = await request(path, method, body)
      setContent(data.signedOut ? null : data)
      setEditing(null)
      setMessage(success)
    } catch (err) {
      if (err.status === 401) setContent(null)
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function remove(project) {
    if (window.confirm(`Remove “${project.title}” from the live projects page?`)) {
      submit('projects/' + project.id, null, 'Project removed.', 'DELETE')
    }
  }

  const notice = error ? <p role="alert">{error}</p> : message && <p role="status">{message}</p>
  const resume = content?.resume
  const contact = content?.contact ?? {}

  return (
    <div className="admin-page">
      <title>Portfolio admin | Kavipriyan R</title>
      <meta name="robots" content="noindex" />
      <header className="admin-row">
        <a className="admin-brand" href="/"><img src={assets.kr} alt="KR" />Portfolio admin</a>
        {content && <button disabled={busy} onClick={() => submit('logout', null, 'Signed out.')}>Sign out</button>}
      </header>

      {!content ? (
        <form className="admin-panel admin-login" onSubmit={event => {
          event.preventDefault()
          submit('login', JSON.stringify({ password: event.currentTarget.password.value }), '')
        }}>
          <h1>Admin sign in</h1>
          <p>Manage your live projects and résumé.</p>
          <label>
            Password
            <input type="password" name="password" autoComplete="current-password" required />
          </label>
          {notice}
          <button className="primary" disabled={busy}>{busy ? 'Please wait…' : 'Sign in'}</button>
          <a href="/">← Back to portfolio</a>
        </form>
      ) : (
        <div className="admin-content">
          <div className="admin-row">
            <h1>Your portfolio</h1>
            <a href="/projects" target="_blank" rel="noreferrer">View live projects ↗</a>
          </div>
          {notice}
          <fieldset className="admin-grid" disabled={busy} aria-busy={busy}>
            <section className="admin-panel">
              {editing ? (
                <ProjectEditor project={editing} onCancel={() => edit(null)}
                  onSave={form => submit(editing.id ? 'projects/' + editing.id : 'projects', form, 'Project published.')} />
              ) : (
                <>
                  <div className="admin-row">
                    <h2>Projects ({content.projects.length})</h2>
                    <button className="primary" onClick={() => edit({})}>+ Add project</button>
                  </div>
                  {!content.projects.length && <p>Add your first project to publish it here.</p>}
                  {content.projects.map(project => (
                    <div className="admin-project" key={project.id}>
                      <img src={projectImage(project.image)} alt="" />
                      <div>
                        <h3>{project.title}</h3>
                        <a href={project.url} target="_blank" rel="noreferrer">Visit site ↗</a>
                      </div>
                      <button onClick={() => edit(project)}>Edit</button>
                      <button className="danger" onClick={() => remove(project)}>Delete</button>
                    </div>
                  ))}
                </>
              )}
            </section>
            <SkillsEditor skills={content.skills}
              onSave={items => submit('skills', JSON.stringify({ skills: items }), 'Homepage tech stack saved.')} />
            <form className="admin-panel admin-resume" key={resume?.updatedAt ?? 'new'}
              onSubmit={event => {
                event.preventDefault()
                submit('resume', new FormData(event.currentTarget), 'Résumé published on About and Contact.')
              }}>
              <h2>Résumé</h2>
              {resume ? (
                <>
                  <a href={resumeUrl(resume)} target="_blank" rel="noreferrer">View current PDF ↗</a>
                  <small>Updated {new Date(resume.updatedAt).toLocaleString()}</small>
                </>
              ) : <p>Upload a PDF to show a résumé link on About and Contact.</p>}
              <label>
                {resume ? 'Replace résumé' : 'Choose résumé'}
                <input type="file" name="resume" required accept="application/pdf,.pdf" />
                <small>Public PDF, up to 5 MB.</small>
              </label>
              <button className="primary" disabled={Boolean(editing)}>Publish résumé</button>
              {editing && <small>Finish editing the project first.</small>}
            </form>
            <Inbox />
            <form className="admin-panel" onSubmit={event => {
              event.preventDefault()
              const values = Object.fromEntries(new FormData(event.currentTarget))
              values.whatsapp = values.whatsapp.replace(/[ ()-]/g, '')
              submit('contact', JSON.stringify(values), 'Contact links published.')
            }}>
              <h2>Contact links</h2>
              <small>These details will be public.</small>
              <label>WhatsApp with country code
                <input type="tel" name="whatsapp" defaultValue={contact.whatsapp} />
              </label>
              <label>GitHub URL
                <input type="url" name="github" defaultValue={contact.github} />
              </label>
              <label>LinkedIn URL
                <input type="url" name="linkedin" defaultValue={contact.linkedin} />
              </label>
              <label>Email address
                <input type="email" name="email" defaultValue={contact.email} />
              </label>
              <button className="primary" disabled={Boolean(editing)}>Save contact links</button>
            </form>
          </fieldset>
        </div>
      )}
    </div>
  )
}
