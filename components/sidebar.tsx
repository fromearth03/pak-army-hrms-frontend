'use client'

import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { useAuthStore } from '@/lib/store'
import { LayoutDashboard, Users, LogOut, Shield, UserCog, FileText, X } from 'lucide-react'

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, logout } = useAuthStore()

  const handleLogout = () => {
    logout()
    router.push('/login')
  }

  const isActive = (path: string) => pathname === path

  const menuItems = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/personnel', label: 'Personnel', icon: Users },
    { href: '/formations', label: 'Formations', icon: Shield },
    { href: '/leaves', label: 'Leaves', icon: FileText },
    { href: '/payroll', label: 'Payroll', icon: FileText },
    { href: '/acrs', label: 'ACRs', icon: FileText },
    { href: '/promotions', label: 'Promotions', icon: Shield },
    { href: '/postings', label: 'Postings', icon: Shield },
    { href: '/medical', label: 'Medical', icon: Shield },
    { href: '/awards', label: 'Awards', icon: Shield },
    { href: '/courses', label: 'Training', icon: FileText },
    { href: '/operations', label: 'Operations', icon: LayoutDashboard },
    { href: '/disciplinary', label: 'Disciplinary', icon: Shield },
    { href: '/reports', label: 'Reports', icon: FileText },
    ...(user?.role?.toLowerCase() === 'admin'
      ? [
        { href: '/admin/ranks', label: 'Admin Ranks', icon: Shield },
        { href: '/admin/units', label: 'Admin Units', icon: UserCog },
        { href: '/admin/users', label: 'Admin Users', icon: Shield },
      ]
      : []),
  ]

  return (
    <aside className="w-64 bg-sidebar border-r border-sidebar-border h-screen flex flex-col shadow-2xl lg:shadow-none">
      {/* Logo */}
      <div className="p-6 border-b border-sidebar-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-sidebar-primary/20 flex items-center justify-center border-2 border-sidebar-primary shrink-0">
            <span className="text-lg">⚔</span>
          </div>
          <h1 className="text-sm font-bold text-sidebar-foreground">
            <div className="leading-tight">Pakistan</div>
            <div className="leading-tight text-sidebar-primary">Army</div>
          </h1>
        </div>
        {onClose && (
          <button onClick={onClose} className="lg:hidden p-2 text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto custom-scrollbar">
        {menuItems.map((item) => {
          const Icon = item.icon
          const active = isActive(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`flex items-center gap-3 px-4 py-2 rounded-lg transition ${active
                ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                : 'text-sidebar-foreground hover:bg-sidebar-accent/50'
                }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-sm font-medium">{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* User Info and Logout */}
      <div className="p-4 border-t border-sidebar-border space-y-3 bg-sidebar-accent/5">
        <div className="px-4 py-3 rounded-lg bg-sidebar-accent/20 border border-sidebar-accent/30">
          <p className="text-[10px] uppercase font-bold text-sidebar-foreground/70 mb-1 tracking-widest">Logged Account</p>
          <p className="text-sm font-bold text-sidebar-accent truncate">{user?.name || user?.email || 'User'}</p>
          <p className="text-[10px] text-sidebar-foreground/50 capitalize font-medium">{user?.role || 'Viewer'}</p>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sidebar-accent/10 hover:bg-sidebar-accent/20 text-sidebar-foreground transition border border-sidebar-accent/30 shadow-sm"
        >
          <LogOut className="w-4 h-4 text-sidebar-accent" />
          <span className="text-sm font-bold">Logout Session</span>
        </button>
      </div>
    </aside>
  )
}
