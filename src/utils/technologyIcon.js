export async function searchTechnologyIcon(name, signal) {
  const cleanName = name.trim()
  if (!cleanName) return ''

  const search = async prefix => {
    const params = new URLSearchParams({ query: cleanName, limit: '32' })
    if (prefix) params.set('prefix', prefix)
    const response = await fetch(`https://api.iconify.design/search?${params}`, { signal })
    if (!response.ok) return ''
    const data = await response.json()
    return data.icons?.[0] || ''
  }

  return await search('logos') || await search('')
}
