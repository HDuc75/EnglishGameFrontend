import { StartGameResponse } from '@/types/api'

const KEY = 'englishgame.sessions'

type Store = Record<string, StartGameResponse>

function read(): Store {
  const raw = sessionStorage.getItem(KEY)
  if (!raw) return {}
  try {
    return JSON.parse(raw) as Store
  } catch {
    return {}
  }
}

function write(store: Store) {
  sessionStorage.setItem(KEY, JSON.stringify(store))
}

export function saveSession(s: StartGameResponse) {
  const store = read()
  store[s.sessionId] = s
  write(store)
}

export function getSession(sessionId: string): StartGameResponse | null {
  const store = read()
  return store[sessionId] ?? null
}
