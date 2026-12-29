import { useSyncExternalStore } from 'react'

const darkMode = window.matchMedia('(prefers-color-scheme: dark)')

function subscribe(onChange) {
  darkMode.addEventListener('change', onChange)
  return () => darkMode.removeEventListener('change', onChange)
}

export default function useTheme() {
  return useSyncExternalStore(subscribe, () => darkMode.matches ? 'dark' : 'light')
}
