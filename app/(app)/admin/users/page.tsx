'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, Shield, UserCircle, Loader2, X } from 'lucide-react'
import api from '@/lib/api'
import { toast } from 'sonner'

interface UserRecord {
  id: number
  name: string
  email: string
  role: string
  created_at: string
}

export default function UsersAdminPage() {
  const { user: currentUser } = useAuthStore()
  const [users, setUsers] = useState<UserRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'viewer', army_number: '', cnic: '' })
  const [isSaving, setIsSaving] = useState(false)

  const loadUsers = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await api.get('/api/users')
      setUsers(res.data.data ?? res.data ?? [])
    } catch {
      toast.error('Failed to load users')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    try {
      await api.post('/api/users', formData)
      toast.success('User created successfully')
      setShowForm(false)
      setFormData({ name: '', email: '', password: '', role: 'viewer', army_number: '', cnic: '' })
      loadUsers()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create user')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteUser = async (targetUser: UserRecord) => {
    // Security Rule: Admin cannot delete another Admin
    if (targetUser.role.toLowerCase() === 'admin') {
      toast.error('Security Violation: Administrative accounts cannot be deleted by other admins.')
      return
    }

    if (!confirm(`Are you sure you want to delete ${targetUser.name}?`)) return

    try {
      await api.delete(`/api/users/${targetUser.id}`)
      toast.success('User deleted successfully')
      loadUsers()
    } catch {
      toast.error('Deletion failed')
    }
  }

  if (currentUser?.role?.toLowerCase() !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <Shield className="w-12 h-12 text-red-500 opacity-20" />
        <p className="text-red-400 font-bold uppercase tracking-widest text-xs">Access Denied: GHQ Admin Credentials Required</p>
      </div>
    )
  }

  const inputCls = "w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-accent"

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">User Management</h1>
          <p className="text-muted-foreground text-sm">Configure system access and security roles</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="bg-accent hover:bg-accent/90 text-accent-foreground">
          <Plus className="w-4 h-4 mr-2" />
          Create New User
        </Button>
      </div>

      {showForm && (
        <div className="p-6 rounded-xl bg-card border border-border shadow-xl animate-in fade-in slide-in-from-top-4 relative group">
          <button onClick={() => setShowForm(false)} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
            <UserCircle className="w-5 h-5 text-accent" />
            Provision New Account
          </h2>
          <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-muted-foreground uppercase">Full Name</label>
              <input required className={inputCls} value={formData.name} onChange={e => setFormData(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Maj Gen Ahmed" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-muted-foreground uppercase">Email Address</label>
              <input required type="email" className={inputCls} value={formData.email} onChange={e => setFormData(p => ({ ...p, email: e.target.value }))} placeholder="user@army.local" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-muted-foreground uppercase">Initial Password</label>
              <input required type="password" className={inputCls} value={formData.password} onChange={e => setFormData(p => ({ ...p, password: e.target.value }))} placeholder="••••••••" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-muted-foreground uppercase">Army Number</label>
              <input className={inputCls} value={formData.army_number} onChange={e => setFormData(p => ({ ...p, army_number: e.target.value }))} placeholder="PA-XXXXXX" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-muted-foreground uppercase">CNIC Number</label>
              <input className={inputCls} value={formData.cnic} onChange={e => setFormData(p => ({ ...p, cnic: e.target.value }))} placeholder="XXXXX-XXXXXXX-X" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-muted-foreground uppercase">System Role</label>
              <select className={inputCls} value={formData.role} onChange={e => setFormData(p => ({ ...p, role: e.target.value }))}>
                <option value="viewer">Viewer (Read Only)</option>
                <option value="admin">Administrator (Full Access)</option>
              </select>
            </div>
            <div className="lg:col-span-4 flex gap-3 pt-2">
              <Button type="submit" disabled={isSaving} className="bg-accent text-accent-foreground px-8">
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm & Provison Account'}
              </Button>
              <Button type="button" onClick={() => setShowForm(false)} variant="outline">Cancel</Button>
            </div>
          </form>
        </div>
      )}

      <div className="rounded-xl border border-border overflow-hidden bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-card-foreground/5 border-b border-border">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest">User Profile</th>
                <th className="px-6 py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest">Access Level</th>
                <th className="px-6 py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest">Registered</th>
                <th className="px-6 py-4 text-right text-xs font-bold text-muted-foreground uppercase tracking-widest">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-accent mx-auto" />
                    <p className="text-xs text-muted-foreground mt-2">Retrieving system accounts...</p>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-muted-foreground text-sm">No user accounts found</td>
                </tr>
              ) : users.map((u) => {
                const isAdmin = u.role.toLowerCase() === 'admin'
                return (
                  <tr key={u.id} className="hover:bg-card-foreground/5 transition group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${isAdmin ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-blue-500/10 text-blue-500 border border-blue-500/20'}`}>
                          {u.name[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-foreground">{u.name}</p>
                          <p className="text-xs text-muted-foreground">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase border ${isAdmin ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                        }`}>
                        {isAdmin ? <Shield className="w-3 h-3" /> : <UserCircle className="w-3 h-3" />}
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-muted-foreground">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {!isAdmin ? (
                          <button
                            onClick={() => handleDeleteUser(u)}
                            className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white transition group/btn"
                            title="Delete Viewer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <div className="p-2 text-muted-foreground/30" title="Admin accounts are protected">
                            <Shield className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
