import * as assets from '../assets'

const icons = {
  flutter: assets.flutter,
  python: assets.python,
  django: assets.django,
  react: assets.react,
  node: assets.node,
  firebase: assets.firebase,
  docker: assets.docker,
  javascript: assets.javascript,
  html: assets.html,
  css: assets.css,
}

export const defaultSkills = [
  { name: 'Flutter', icon: 'flutter' },
  { name: 'Python', icon: 'python' },
  { name: 'Django', icon: 'django' },
  { name: 'React', icon: 'react' },
  { name: 'Node.js', icon: 'node' },
]

export function getSkillIcon(icon) {
  if (icons[icon]) return icons[icon]
  if (typeof icon !== 'string' || !/^[a-z0-9-]+:[a-z0-9-]+$/i.test(icon)) return null
  const [prefix, name] = icon.split(':')
  return `https://api.iconify.design/${encodeURIComponent(prefix)}/${encodeURIComponent(name)}.svg?height=64`
}

export const skills = defaultSkills.map(skill => ({
  ...skill,
  icon: getSkillIcon(skill.icon),
}))
