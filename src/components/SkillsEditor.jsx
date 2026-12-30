import { useEffect, useState } from 'react'
import { defaultSkills, getSkillIcon, skillIconOptions } from '../data/skills.js'

function copySkills(skills) {
  return (skills ?? defaultSkills).map(skill => ({ ...skill }))
}

export default function SkillsEditor({ skills, onSave }) {
  const [items, setItems] = useState(() => copySkills(skills))

  useEffect(() => setItems(copySkills(skills)), [skills])

  function update(index, key, value) {
    setItems(current => current.map((item, itemIndex) =>
      itemIndex === index ? { ...item, [key]: value } : item))
  }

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
      <p>These items appear in the technology row on your home page. Choose a supplied logo or use no logo.</p>
      <div className="admin-skills-list">
        {items.map((item, index) => (
          <div className="admin-skill-row" key={index}>
            <label>
              Technology name
              <input value={item.name} onChange={event => update(index, 'name', event.target.value)}
                required maxLength={40} placeholder="TypeScript" />
            </label>
            <label>
              Logo
              <select value={item.icon ?? ''} onChange={event => update(index, 'icon', event.target.value)}>
                {skillIconOptions.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
            <span className="admin-skill-preview">
              {getSkillIcon(item.icon)
                ? <img src={getSkillIcon(item.icon)} alt="" />
                : <span aria-hidden="true">No logo</span>}
            </span>
            <button type="button" className="danger" aria-label={`Remove ${item.name || 'technology'}`}
              onClick={() => setItems(current => current.filter((_skill, itemIndex) => itemIndex !== index))}>
              Remove
            </button>
          </div>
        ))}
      </div>
      <button className="primary">Save tech stack</button>
    </form>
  )
}
