import api from './api'

export interface User {
  id: string
  name: string
  email: string
  role: 'admin' | 'viewer' | 'personnel'
  token: string
  army_number?: string
  badge_number?: string
}

export const authService = {
  login: async (email: string, password: string): Promise<User> => {
    const { data } = await api.post('/api/auth/login', { email, password })
    // Laravel returns: { token, user: { id, name, email, role } }
    const user: User = {
      id: String(data.user.id),
      name: data.user.name,
      email: data.user.email,
      role: data.user.role,
      token: data.token,
    }
    localStorage.setItem('auth_token', data.token)
    localStorage.setItem('auth_user', JSON.stringify(user))
    return user
  },

  logout: async () => {
    try {
      await api.post('/api/auth/logout')
    } catch {
      // ignore errors on logout
    } finally {
      localStorage.removeItem('auth_token')
      localStorage.removeItem('auth_user')
    }
  },

  getCurrentUser: (): User | null => {
    if (typeof window === 'undefined') return null
    const token = localStorage.getItem('auth_token')
    const userStr = localStorage.getItem('auth_user')
    if (!token || !userStr) return null
    try {
      return JSON.parse(userStr) as User
    } catch {
      return null
    }
  },

  isAuthenticated: (): boolean => {
    if (typeof window === 'undefined') return false
    return !!localStorage.getItem('auth_token')
  },
}
