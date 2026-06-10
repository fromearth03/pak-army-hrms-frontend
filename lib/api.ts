import axios from 'axios'
export const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export const getStorageUrl = (path: string | null | undefined) => {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    // Remove leading slash if present
    const cleanPath = path.startsWith('/') ? path.substring(1) : path;
    return `${BASE_URL}/${cleanPath}`;
}

export const api = axios.create({
    baseURL: BASE_URL,
    headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
    },
})

// Attach Bearer token
api.interceptors.request.use((config) => {
    if (typeof window !== 'undefined') {
        const token = localStorage.getItem('auth_token')
        if (token) {
            config.headers.Authorization = `Bearer ${token}`
        }
    }
    return config
})

// Redirect on 401
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 && typeof window !== 'undefined') {
            const path = window.location.pathname;
            const isPublicRoute = path === '/login' || path === '/portal';

            console.error(`[API 401] Access Denied at ${error.config?.url}. Current Path: ${path}`);

            // Only clear state and redirect if it's a truly protected app route
            if (!isPublicRoute) {
                localStorage.removeItem('auth_token')
                localStorage.removeItem('auth_user')
                window.location.href = '/login'
            }
        }
        return Promise.reject(error)
    }
)

export default api
