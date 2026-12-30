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

export const skillIconOptions = [
  { value: '', label: 'No logo' },
  { value: 'flutter', label: 'Flutter' },
  { value: 'python', label: 'Python' },
  { value: 'django', label: 'Django' },
  { value: 'react', label: 'React' },
  { value: 'node', label: 'Node.js' },
  { value: 'firebase', label: 'Firebase' },
  { value: 'docker', label: 'Docker' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
]

export const defaultSkills = [
  { name: 'Flutter', icon: 'flutter' },
  { name: 'Python', icon: 'python' },
  { name: 'Django', icon: 'django' },
  { name: 'React', icon: 'react' },
  { name: 'Node.js', icon: 'node' },
]

export function getSkillIcon(icon) {
  return icons[icon] ?? null
}

export const skills = defaultSkills.map(skill => ({
  ...skill,
  icon: getSkillIcon(skill.icon),
}))
