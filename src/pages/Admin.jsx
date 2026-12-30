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
  const [loaded, setLoaded] = useState(false)

  async function load(id) {
    if (id && !window.confirm('Delete this message?')) return
    setError('')
    try {
      setItems(await request(id ? 'messages/' + id : 'messages', id ? 'DELETE' : 'GET'))
      setLoaded(true)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <details className="admin-panel admin-inbox" onToggle={event => {
      if (event.currentTarget.open) load()
    }}>
      <summary>
        <span>Contact inbox</span>
        <span className="admin-inbox-count">{items.length}</span>
      </summary>
      <div className="admin-row admin-inbox-tools">
        <p>{items.length} messages</p>
        <button type="button" onClick={() => load()}>Refresh</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!items.length && !error && loaded && <p className="admin-empty">Your inbox is empty.</p>}
      {items.map(item => (
        <article key={item.id}>
          <div className="admin-row">
            <h3>{item.subject}</h3>
            <button type="button" className="danger" onClick={() => load(item.id)}>Delete</button>
          </div>
          <small>{item.name} · {new Date(item.received).toLocaleString()}</small>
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
    if (window.confirm('Remove "' + project.title + '" from the live projects page?')) {
      submit('projects/' + project.id, null, 'Project removed.', 'DELETE')
    }
  }

  function moveProject(project, direction) {
    const projects = [...content.projects]
    const index = projects.findIndex(item => item.id === project.id)
    const nextIndex = index + direction
    if (index < 0 || nextIndex < 0 || nextIndex >= projects.length) return
    ;[projects[index], projects[nextIndex]] = [projects[nextIndex], projects[index]]
    submit('projects/order', JSON.stringify({ ids: projects.map(item => item.id) }), 'Project order saved.')
  }

  const notice = error ? <p className="admin-notice" role="alert">{error}</p>
    : message && <p className="admin-notice" role="status">{message}</p>
  const resume = content?.resume
  const contact = content?.contact ?? {}

  return (
    <div className="admin-page">
      <title>Portfolio admin | Kavipriyan R</title>
      <meta name="robots" content="noindex" />
      <header className="admin-topbar">
        <a className="admin-brand" href="/">
          <img src={assets.kr} alt="" />
          <span><strong>Portfolio</strong><small>Admin workspace</small></span>
        </a>
        <div className="admin-header-actions">
          <a className="admin-view-site" href="/" target="_blank" rel="noreferrer">
            View website <span aria-hidden="true">↗</span>
          </a>
          {content && <button className="admin-signout" disabled={busy}
            onClick={() => submit('logout', null, 'Signed out.')}>Sign out</button>}
        </div>
      </header>

      {!content ? (
        <form className="admin-panel admin-login" onSubmit={event => {
          event.preventDefault()
          submit('login', JSON.stringify({ password: event.currentTarget.password.value }), '')
        }}>
          <span className="admin-login-mark"><img src={assets.kr} alt="" /></span>
          <p className="admin-eyebrow">PRIVATE AREA</p>
          <h1>Admin sign in</h1>
          <p>Sign in to manage your projects, homepage and contact details.</p>
          <label>
            Admin password
            <input type="password" name="password" autoComplete="current-password" required />
          </label>
          {notice}
          <button className="primary" disabled={busy}>{busy ? 'Please wait…' : 'Sign in'}</button>
          <a href="/">Back to portfolio</a>
        </form>
      ) : (
        <div className="admin-content">
          <div className="admin-intro">
            <p className="admin-eyebrow">PORTFOLIO CONTROL CENTER</p>
            <h1>Manage your portfolio</h1>
            <p>Update your work and public profile from one place.</p>
          </div>
          {notice}
          <fieldset className="admin-dashboard" disabled={busy} aria-busy={busy}>
            <section className="admin-panel admin-projects">
              {editing ? (
                <ProjectEditor project={editing} onCancel={() => edit(null)}
                  onSave={form => submit(editing.id ? 'projects/' + editing.id : 'projects', form, 'Project published.')} />
              ) : (
                <>
                  <div className="admin-panel-heading">
                    <div>
                      <p className="admin-eyebrow">YOUR WORK</p>
                      <h2>Projects <span className="admin-count">{content.projects.length}</span></h2>
                    </div>
                    <button type="button" className="primary" onClick={() => edit({})}>+ Add project</button>
                  </div>
                  {!content.projects.length && (
                    <p className="admin-empty">Your published projects will appear here. Add your first project to get started.</p>
                  )}
                  {content.projects.map((project, index) => (
                    <div className="admin-project" key={project.id}>
                      <img src={projectImage(project.image)} alt="" />
                      <div className="admin-project-info">
                        <span className="admin-project-position">Position {index + 1}</span>
                        <h3>{project.title}</h3>
                        <a href={project.url} target="_blank" rel="noreferrer">
                          Open project <span aria-hidden="true">↗</span>
                        </a>
                      </div>
                      <div className="admin-project-actions">
                        <div className="admin-project-order" aria-label={`Order controls for ${project.title}`}>
                          <button type="button" aria-label={`Move ${project.title} up`} title="Move up"
                            disabled={index === 0}
                            onClick={() => moveProject(project, -1)}>↑</button>
                          <button type="button" aria-label={`Move ${project.title} down`} title="Move down"
                            disabled={index === content.projects.length - 1}
                            onClick={() => moveProject(project, 1)}>↓</button>
                        </div>
                        <button type="button" onClick={() => edit(project)}>Edit</button>
                        <button type="button" className="danger" onClick={() => remove(project)}>Delete</button>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </section>

            <SkillsEditor skills={content.skills}
              onSave={items => submit('skills', JSON.stringify({ skills: items }), 'Homepage tech stack saved.')} />

            <aside className="admin-sidebar" aria-label="Portfolio settings">
              <form className="admin-panel admin-resume" key={resume?.updatedAt ?? 'new'}
                onSubmit={event => {
                  event.preventDefault()
                  submit('resume', new FormData(event.currentTarget), 'Résumé published on About and Contact.')
                }}>
                <div className="admin-panel-heading">
                  <div>
                    <p className="admin-eyebrow">DOCUMENT</p>
                    <h2>Résumé</h2>
                  </div>
                  {resume && <span className="admin-status">Published</span>}
                </div>
                {resume ? (
                  <>
                    <a href={resumeUrl(resume)} target="_blank" rel="noreferrer">
                      View current PDF <span aria-hidden="true">↗</span>
                    </a>
                    <small>Updated {new Date(resume.updatedAt).toLocaleString()}</small>
                  </>
                ) : <p>Publish a PDF to show it on your About and Contact pages.</p>}
                <label>
                  {resume ? 'Replace résumé' : 'Choose résumé PDF'}
                  <input type="file" name="resume" required accept="application/pdf,.pdf" />
                  <small>PDF file, up to 5 MB.</small>
                </label>
                <button className="primary" disabled={Boolean(editing)}>Publish résumé</button>
                {editing && <small>Finish editing the project first.</small>}
              </form>

              <form className="admin-panel admin-contact" onSubmit={event => {
                event.preventDefault()
                const values = Object.fromEntries(new FormData(event.currentTarget))
                values.whatsapp = values.whatsapp.replace(/[ ()-]/g, '')
                submit('contact', JSON.stringify(values), 'Contact links published.')
              }}>
                <div className="admin-panel-heading">
                  <div>
                    <p className="admin-eyebrow">PUBLIC PROFILE</p>
                    <h2>Contact links</h2>
                  </div>
                </div>
                <p className="admin-help">These details are visible to visitors.</p>
                <label>WhatsApp number
                  <input type="tel" name="whatsapp" defaultValue={contact.whatsapp} placeholder="+91 98765 43210" />
                  <small>Include your country code.</small>
                </label>
                <label>GitHub profile
                  <input type="url" name="github" defaultValue={contact.github} placeholder="https://github.com/username" />
                </label>
                <label>LinkedIn profile
                  <input type="url" name="linkedin" defaultValue={contact.linkedin} placeholder="https://linkedin.com/in/username" />
                </label>
                <label>Contact email
                  <input type="email" name="email" defaultValue={contact.email} placeholder="you@example.com" />
                </label>
                <button className="primary" disabled={Boolean(editing)}>Save contact links</button>
              </form>

              <Inbox />
            </aside>
          </fieldset>
        </div>
      )}
    </div>
  )
}
