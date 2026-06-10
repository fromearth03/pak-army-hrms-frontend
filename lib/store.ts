import { create } from 'zustand'
import { User, authService } from './auth'

interface AuthStore {
  user: User | null
  token: string | null
  isLoading: boolean
  error: string | null
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  initialize: () => void
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  token: null,
  isLoading: false,
  error: null,

  initialize: () => {
    const currentUser = authService.getCurrentUser()
    if (currentUser) {
      set({ user: currentUser, token: currentUser.token })
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null })
    try {
      const result = await authService.login(email, password)
      set({ user: result, token: result.token, isLoading: false, error: null })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Login failed'
      set({ error: msg, isLoading: false })
      throw error
    }
  },

  logout: async () => {
    await authService.logout()
    set({ user: null, token: null, error: null })
  },
}))
