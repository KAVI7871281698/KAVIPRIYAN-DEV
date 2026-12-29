import * as assets from '../assets'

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
