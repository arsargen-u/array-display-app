import { db } from '../store/db'

// Cached so a set keeps working offline after its first use
async function loadPhoto(url) {
  try {
    const cache = window.caches ? await caches.open('ready-pictures') : null
    let res = await cache?.match(url)
    if (!res) {
      res = await fetch(url, { signal: AbortSignal.timeout(10000) })
      if (!res.ok) return null
      await cache?.put(url, res.clone())
    }
    const blob = await res.blob()
    return await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = e => resolve(e.target.result)
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  } catch { return null }
}

/** Returns { [label]: imageData }. A user's own library photo replaces the built-in one. */
export async function resolveReadyImages(set, labels) {
  const own = await db.libraryImages.filter(img => img.source !== 'wiki_seed').toArray()
  const entries = await Promise.all(labels.map(async label => {
    const item = set.items[label]
    const mine = (item.url || item.replaceable) &&
      own.find(img => img.label.toLowerCase() === label.toLowerCase())
    return [label, mine?.imageData ?? item.drawn ?? await loadPhoto(item.url)]
  }))
  return Object.fromEntries(entries.filter(([, image]) => image))
}
