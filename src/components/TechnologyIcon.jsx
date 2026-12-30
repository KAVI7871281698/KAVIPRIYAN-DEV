import { useEffect, useState } from 'react'
import { getSkillIcon } from '../data/skills.js'
import { searchTechnologyIcon } from '../utils/technologyIcon.js'

export default function TechnologyIcon({ name, icon: savedIcon }) {
  const [icon, setIcon] = useState(savedIcon || '')

  useEffect(() => {
    if (savedIcon) {
      setIcon(savedIcon)
      return
    }

    const controller = new AbortController()
    setIcon('')
    searchTechnologyIcon(name, controller.signal)
      .then(found => {
        if (!controller.signal.aborted) setIcon(found)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [name, savedIcon])

  const src = getSkillIcon(icon) || (typeof icon === 'string' && /^(https?:\/\/|\/|data:image\/)/.test(icon) ? icon : null)
  return src ? <img src={src} alt="" aria-hidden="true" /> : null
}
