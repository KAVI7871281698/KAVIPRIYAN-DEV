import * as assets from '../assets'
import { skills } from './skills.js'

export const technologyIcons = new Map([
  ...skills.map(({ name, icon }) => [name.toLowerCase(), icon]),
  ['html', assets.html],
  ['css', assets.css],
  ['javascript', assets.javascript],
])

const builtInImages = {
  farmSignals: assets.farmSignals,
  coffeeShop: assets.coffeeShop,
}

export function projectImage(image) {
  return builtInImages[image] ?? image
}

export function resumeUrl(resume) {
  return `/resume.pdf?v=${resume.updatedAt}`
}
