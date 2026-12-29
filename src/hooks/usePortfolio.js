import { useEffect, useState } from 'react'

export default function usePortfolio() {
  const [portfolio, setPortfolio] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    async function refresh() {
      try {
        const response = await fetch('/portfolio.json', {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!response.ok) throw new Error()
        setPortfolio(await response.json())
      } catch {
        if (!controller.signal.aborted) setPortfolio(current => current ?? { error: true })
      }
    }
    refresh()
    window.addEventListener('focus', refresh)
    return () => {
      controller.abort()
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return portfolio
}
