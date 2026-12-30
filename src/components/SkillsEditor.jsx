import { useEffect, useState } from 'react'
import { defaultSkills, getSkillIcon } from '../data/skills.js'

function copySkills(skills) {
  return (skills ?? defaultSkills).map(skill => ({ ...skill }))
}

export default function SkillsEditor({ skills, onSave }) {
  const [items, setItems] = useState(() => copySkills(skills))
  const [lookup, setLookup] = useState({})

  useEffect(() => setItems(copySkills(skills)), [skills])

  useEffect(() => {
    const timers = []
    const controllers = []

    items.forEach((item, index) => {
      const name = item.name.trim()
      if (!name || item.icon) return

      const controller = new AbortController()
      controllers.push(controller)
      setLookup(current => ({ ...current, [index]: 'searching' }))
      timers.push(setTimeout(async () => {
        try {
          const query = encodeURIComponent(name)
          let response = await fetch(`https://api.iconify.design/search?query=${query}&prefix=logos&limit=32`, {
            signal: controller.signal,
          })
          let data = response.ok ? await response.json() : { icons: [] }
          if (!data.icons?.length && !controller.signal.aborted) {
            response = await fetch(`https://api.iconify.design/search?query=${query}&limit=32`, {
              signal: controller.signal,
            })
            data = response.ok ? await response.json() : { icons: [] }
          }
          const icon = data.icons?.[0] || ''
          if (controller.signal.aborted) return
          setItems(current => current.map((entry, entryIndex) =>
            entryIndex === index && entry.name.trim() === name && !entry.icon
              ? { ...entry, icon }
              : entry))
          setLookup(current => ({ ...current, [index]: icon ? 'found' : 'missing' }))
        } catch {
          if (!controller.signal.aborted) setLookup(current => ({ ...current, [index]: 'missing' }))
        }
      }, 450))
    })

    return () => {
      timers.forEach(clearTimeout)
      controllers.forEach(controller => controller.abort())
    }
  }, [items])

  function update(index, key, value) {
    setItems(current => current.map((item, itemIndex) => itemIndex === index
      ? { ...item, [key]: value, ...(key === 'name' ? { icon: '' } : {}) }
      : item))
    if (key === 'name') setLookup(current => ({ ...current, [index]: '' }))
  }

  const resolvingIcon = items.some((item, index) =>
    item.name.trim() && !item.icon && lookup[index] !== 'missing')

  return (
    <form className="admin-panel admin-skills" onSubmit={event => {
      event.preventDefault()
      onSave(items)
    }}>
      <div className="admin-row">
        <h2>Homepage tech stack</h2>
        <button type="button" onClick={() => setItems(current => [...current, { name: '', icon: '' }])}
          disabled={items.length >= 12}>
          + Add technology
        </button>
      </div>
      <p>These items appear in the technology row on your home page. Icons are searched online from each technology name.</p>
      <div className="admin-skills-list">
        {items.map((item, index) => (
          <div className="admin-skill-row" key={index}>
            <label>
              Technology name
              <input value={item.name} onChange={event => update(index, 'name', event.target.value)}
                required maxLength={40} placeholder="TypeScript" />
            </label>
            <div className="admin-skill-icon-field">
              <span>Icon</span>
              <span className="admin-skill-preview" aria-label={lookup[index] === 'searching' ? 'Searching for icon' : undefined}>
                {getSkillIcon(item.icon)
                  ? <img src={getSkillIcon(item.icon)} alt="" />
                  : <span aria-hidden="true">{lookup[index] === 'searching' ? '…' : '—'}</span>}
              </span>
              {lookup[index] === 'searching' && <small>Searching online…</small>}
              {lookup[index] === 'missing' && <small>No matching icon found</small>}
            </div>
            <button type="button" className="danger" aria-label={`Remove ${item.name || 'technology'}`}
              onClick={() => setItems(current => current.filter((_skill, itemIndex) => itemIndex !== index))}>
              Remove
            </button>
          </div>
        ))}
      </div>
      <button className="primary" disabled={resolvingIcon}>Save tech stack</button>
    </form>
  )
}
