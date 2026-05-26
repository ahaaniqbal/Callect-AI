// Typed localStorage layer, namespaced per orgId.
// All mock features go through here so swapping to a real backend = one import change.

const isBrowser = typeof window !== 'undefined'

function key(orgId: string, name: string) {
  return `lr_mock::${orgId}::${name}`
}

export function read<T>(orgId: string, name: string, seed: T): T {
  if (!isBrowser) return seed
  try {
    const raw = window.localStorage.getItem(key(orgId, name))
    if (!raw) {
      window.localStorage.setItem(key(orgId, name), JSON.stringify(seed))
      return seed
    }
    return JSON.parse(raw) as T
  } catch {
    return seed
  }
}

export function write<T>(orgId: string, name: string, data: T): T {
  if (isBrowser) {
    try { window.localStorage.setItem(key(orgId, name), JSON.stringify(data)) } catch {}
  }
  return data
}

export function update<T>(orgId: string, name: string, seed: T, mutate: (current: T) => T): T {
  const current = read(orgId, name, seed)
  const next = mutate(current)
  write(orgId, name, next)
  return next
}

export function reset(orgId: string, name?: string) {
  if (!isBrowser) return
  if (name) {
    window.localStorage.removeItem(key(orgId, name))
    return
  }
  // wipe all keys for this org
  const prefix = `lr_mock::${orgId}::`
  Object.keys(window.localStorage).forEach(k => {
    if (k.startsWith(prefix)) window.localStorage.removeItem(k)
  })
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`
}
