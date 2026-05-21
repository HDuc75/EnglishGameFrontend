import axios from 'axios'
import { getAuth, clearAuth } from '@/auth/authStore'

const baseURL = import.meta.env.VITE_API_BASE_URL || ''

export const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json'
  }
})

api.interceptors.request.use((config) => {
  const auth = getAuth()

  if (auth?.token) {
    
    config.headers = config.headers ?? {}
    ;(config.headers as any).Authorization = `Bearer ${auth.token}`
  }

  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err?.response?.status

    if (status === 401) {
      try {
        clearAuth()
      } catch {
        // ignore
      }

   
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }

    return Promise.reject(err)
  }
)
