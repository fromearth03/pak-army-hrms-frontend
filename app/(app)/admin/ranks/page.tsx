'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, Edit2, Save } from 'lucide-react'
import api from '@/lib/api'
import { toast } from 'sonner'

interface Rank { id: number; name: string; abbreviation: string; level: number; category: string }

export default function RanksAdminPage() {
  const { user } = useAuthStore()
  const [ranks, setRanks] = useState<Rank[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Rank | null>(null)
  const [form, setForm] = useState({ name: '', abbreviation: '', level: 0, category: 'Officer' })

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await api.get('/api/ranks')
      setRanks(res.data.data ?? res.data)
    } catch { toast.error('Failed to load ranks') }
    finally { setIsLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  if (user?.role?.toLowerCase() !== 'admin') return <div className="text-center py-12 text-red-400">Access denied. Admin only.</div>

  const handleDelete = async (id: number) => {
    if (!confirm('Delete rank?')) return
    try { await api.delete(`/api/ranks/${id}`); toast.success('Deleted'); load() }
    catch { toast.error('Failed to delete') }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editing) { await api.put(`/api/ranks/${editing.id}`, form); toast.success('Updated') }
      else { await api.post('/api/ranks', form); toast.success('Created') }
      setShowForm(false); setEditing(null); load()
    } catch { toast.error('Failed to save') }
  }

  const inputCls = "w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-accent"

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-3xl font-bold text-foreground">Manage Ranks</h1><p className="text-muted-foreground mt-1">Configure military rank structure</p></div>
        <Button onClick={() => { setEditing(null); setShowForm(true) }} className="bg-accent hover:bg-accent/90 text-accent-foreground"><Plus className="w-4 h-4 mr-2" />Add Rank</Button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="p-6 rounded-lg bg-card border border-border space-y-4">
          <h2 className="font-semibold text-foreground">{editing ? 'Edit Rank' : 'New Rank'}</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div><label className="text-xs font-semibold text-muted-foreground uppercase">Name</label><input required className={inputCls} value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} /></div>
            <div><label className="text-xs font-semibold text-muted-foreground uppercase">Abbr</label><input required className={inputCls} value={form.abbreviation} onChange={e => setForm(p => ({ ...p, abbreviation: e.target.value }))} /></div>
            <div><label className="text-xs font-semibold text-muted-foreground uppercase">Level</label><input required type="number" className={inputCls} value={form.level} onChange={e => setForm(p => ({ ...p, level: Number(e.target.value) }))} /></div>
            <div><label className="text-xs font-semibold text-muted-foreground uppercase">Category</label><select className={inputCls} value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
              {['Officer', 'JCO', 'Other Ranks'].map(c => <option key={c} value={c}>{c}</option>)}
            </select></div>
          </div>
          <div className="flex gap-3"><Button type="submit" className="bg-accent text-accent-foreground">Save</Button><Button type="button" onClick={() => setShowForm(false)} className="bg-muted text-muted-foreground">Cancel</Button></div>
        </form>
      )}

      <div className="rounded-lg border border-border overflow-hidden bg-card">
        <table className="w-full">
          <thead className="bg-card-foreground/5 border-b border-border">
            <tr>{['Rank Name', 'Abbreviation', 'Category', 'Level', 'Actions'].map(h => <th key={h} className="px-6 py-4 text-left text-sm font-semibold text-foreground">{h}</th>)}</tr>
          </thead>
          <tbody>
            {isLoading ? <tr><td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">Loading...</td></tr>
              : ranks.length === 0 ? <tr><td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">No ranks found</td></tr>
                : ranks.map(rank => (
                  <tr key={rank.id} className="border-b border-border/50 hover:bg-card-foreground/5 transition">
                    <td className="px-6 py-4 text-sm text-foreground font-medium">{rank.name}</td>
                    <td className="px-6 py-4 text-sm text-muted-foreground"><span className="px-2 py-1 rounded bg-card border border-border text-xs">{rank.abbreviation}</span></td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{rank.category}</td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{rank.level}</td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button onClick={() => { setEditing(rank); setForm({ ...rank }); setShowForm(true) }} className="p-2 text-accent"><Edit2 className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(rank.id)} className="p-2 text-red-400"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

