'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Search, UserCircle, ShieldCheck, ArrowRight, Loader2 } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const { login, isLoading, error } = useAuthStore()

  const [view, setView] = useState<'admin' | 'personnel'>('admin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [localError, setLocalError] = useState('')
  const [isSearching, setIsSearching] = useState(false)

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError('')
    if (!email || !password) {
      setLocalError('Please enter both email and password')
      return
    }
    try {
      await login(email, password)
      const user = useAuthStore.getState().user

      if (user?.role === 'personnel') {
        const id = user.army_number || user.badge_number || user.id
        router.push(`/portal?id=${encodeURIComponent(id)}`)
      } else {
        router.push('/dashboard')
      }
    } catch {
      setLocalError('Invalid credentials.')
    }
  }

  const handlePersonnelSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!identifier) return
    setIsSearching(true)
    // Redirect to the portal with the identifier as a query param
    router.push(`/portal?id=${encodeURIComponent(identifier)}`)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-2">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-accent to-accent/60 flex items-center justify-center border-2 border-accent/30 shadow-lg shadow-accent/10">
              <span className="text-2xl font-bold text-accent-foreground">⚔</span>
            </div>
            <div className="text-4xl">🇵🇰</div>
          </div>
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-1 tracking-tight">Pakistan Army</h1>
            <h2 className="text-lg text-accent font-semibold">Human Resource Management</h2>
          </div>
          <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest bg-card border border-border px-3 py-1 rounded-full inline-block">
            General Headquarters • Rawalpindi
          </p>
        </div>

        {/* View Toggle */}
        <div className="flex p-1 bg-card border border-border rounded-xl">
          <button
            onClick={() => setView('admin')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition ${view === 'admin' ? 'bg-accent text-accent-foreground shadow-lg' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <ShieldCheck className="w-4 h-4" />
            Administrative Login
          </button>
          <button
            onClick={() => setView('personnel')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition ${view === 'personnel' ? 'bg-accent text-accent-foreground shadow-lg' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <UserCircle className="w-4 h-4" />
            Personnel Portal
          </button>
        </div>

        {view === 'admin' ? (
          <form onSubmit={handleAdminLogin} className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="space-y-2">
              <label className="text-xs font-bold text-muted-foreground uppercase px-1">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@army.local"
                className="w-full px-4 py-3 rounded-xl bg-card border border-border text-foreground placeholder-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent transition shadow-sm"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-muted-foreground uppercase px-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl bg-card border border-border text-foreground placeholder-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent transition shadow-sm"
              />
            </div>

            {(localError || error) && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-medium">
                {localError || error}
              </div>
            )}

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full py-6 rounded-xl bg-accent text-accent-foreground font-bold hover:bg-accent/90 transition shadow-lg shadow-accent/20"
            >
              {isLoading ? <Loader2 className="animate-spin mr-2" /> : <ShieldCheck className="w-4 h-4 mr-2" />}
              Sign In to GHQ Access
            </Button>
          </form>
        ) : (
          <form onSubmit={handlePersonnelSearch} className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="p-4 rounded-xl bg-accent/5 border border-accent/20 space-y-2">
              <p className="text-xs text-accent font-bold flex items-center gap-2">
                <Search className="w-3 h-3" />
                Self-Service Lookup
              </p>
              <p className="text-[11px] text-muted-foreground">
                Personnel can access their complete service record, payroll, and history using their official identifier.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-muted-foreground uppercase px-1">Personnel Identifier</label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                placeholder="Army No / CNIC / Badge No"
                className="w-full px-4 py-3 rounded-xl bg-card border border-border text-foreground placeholder-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent transition shadow-sm"
              />
            </div>

            <Button
              type="submit"
              disabled={isSearching}
              className="w-full py-6 rounded-xl bg-accent text-accent-foreground font-bold hover:bg-accent/90 transition shadow-lg shadow-accent/20"
            >
              {isSearching ? <Loader2 className="animate-spin mr-2" /> : <Search className="w-4 h-4 mr-2" />}
              Access My Service Record
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>

            <p className="text-[10px] text-muted-foreground text-center">
              This access is restricted and monitored. For official use only.
            </p>
          </form>
        )}

        {/* Credentials hint for demo */}
        {view === 'admin' && (
          <div className="space-y-3 pt-6 border-t border-border">
            <p className="text-[10px] text-muted-foreground text-center uppercase font-bold tracking-widest">Authentication Profiles</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2 rounded-lg bg-card/50 border border-border">
                <p className="text-[10px] text-foreground"><span className="text-accent font-bold">Admin:</span> admin@army.local</p>
              </div>
              <div className="p-2 rounded-lg bg-card/50 border border-border">
                <p className="text-[10px] text-foreground"><span className="text-accent font-bold">Viewer:</span> viewer@army.local</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
