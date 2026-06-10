'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, Edit2, MapPin, Save, Users, User } from 'lucide-react'
import api from '@/lib/api'
import { toast } from 'sonner'

interface Unit {
  id: number
  name: string
  location: string
  personnel_count?: number
  commander_name?: string
  formation?: { name: string }
}

export default function UnitsAdminPage() {
  const { user } = useAuthStore()
  const [units, setUnits] = useState<Unit[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Unit | null>(null)
  const [form, setForm] = useState({ name: '', location: '', commander_name: '', formation_id: '' })
  const [formations, setFormations] = useState<Array<{ id: number; name: string }>>([])

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await api.get('/api/units')
      setUnits(res.data.data ?? res.data)
    } catch { toast.error('Failed to load units') }
    finally { setIsLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    api.get('/api/formations').then(res => setFormations(res.data.data ?? res.data))
  }, [])

  if (user?.role?.toLowerCase() !== 'admin') return <div className="text-center py-12 text-red-400">Access denied. Admin only.</div>

  const handleDelete = async (id: number) => {
    if (!confirm('Delete unit?')) return
    try { await api.delete(`/api/units/${id}`); toast.success('Deleted'); load() }
    catch { toast.error('Failed to delete') }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editing) { await api.put(`/api/units/${editing.id}`, form); toast.success('Updated') }
      else { await api.post('/api/units', form); toast.success('Created') }
      setShowForm(false); setEditing(null); load()
    } catch { toast.error('Failed to save') }
  }

  const inputCls = "w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-accent"

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-3xl font-bold text-foreground">Manage Units</h1><p className="text-muted-foreground mt-1">Configure military units and assign to formations</p></div>
        <Button onClick={() => { setEditing(null); setShowForm(true) }} className="bg-accent hover:bg-accent/90 text-accent-foreground"><Plus className="w-4 h-4 mr-2" />Add Unit</Button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="p-6 rounded-lg bg-card border border-border space-y-4 shadow-xl">
          <h2 className="font-semibold text-foreground">{editing ? 'Edit Unit' : 'New Unit'}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="text-xs font-semibold text-muted-foreground uppercase">Unit Name</label><input required className={inputCls} value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} /></div>
            <div><label className="text-xs font-semibold text-muted-foreground uppercase">Location</label><input required className={inputCls} value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} /></div>
            <div><label className="text-xs font-semibold text-muted-foreground uppercase">Commander Name</label><input className={inputCls} value={form.commander_name} onChange={e => setForm(p => ({ ...p, commander_name: e.target.value }))} /></div>
            <div><label className="text-xs font-semibold text-muted-foreground uppercase">Parent Formation</label>
              <select className={inputCls} value={form.formation_id} onChange={e => setForm(p => ({ ...p, formation_id: e.target.value }))}>
                <option value="">Select Formation</option>{formations.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select></div>
          </div>
          <div className="flex gap-3"><Button type="submit" className="bg-accent text-accent-foreground">Save Unit</Button><Button type="button" onClick={() => setShowForm(false)} className="bg-muted text-muted-foreground">Cancel</Button></div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {isLoading ? <div className="col-span-full text-center py-12 text-muted-foreground">Loading units...</div>
          : units.length === 0 ? <div className="col-span-full text-center py-12 text-muted-foreground">No units found</div>
            : units.map(unit => (
              <div key={unit.id} className="p-6 rounded-lg bg-card border border-border space-y-4 group relative">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-bold text-foreground truncate">{unit.name}</h3>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1"><MapPin className="w-3 h-3 text-accent" /> {unit.location}</div>
                    <p className="text-[10px] text-accent font-medium uppercase mt-2 tracking-tighter">{unit.formation?.name ?? 'No Parent Formation'}</p>
                  </div>
                  <div className="opacity-0 group-hover:opacity-100 flex gap-2 transition">
                    <button onClick={() => { setEditing(unit); setForm({ name: unit.name, location: unit.location, commander_name: unit.commander_name || '', formation_id: '' }); setShowForm(true) }} className="p-2 text-accent"><Edit2 className="w-4 h-4" /></button>
                    <button onClick={() => handleDelete(unit.id)} className="p-2 text-red-400"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border/50">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded bg-accent/10 flex items-center justify-center"><Users className="w-4 h-4 text-accent" /></div>
                    <div><p className="text-[10px] text-muted-foreground uppercase">Personnel</p><p className="text-sm font-bold text-foreground">{unit.personnel_count ?? 0}</p></div>
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded bg-blue-500/10 flex items-center justify-center"><User className="w-4 h-4 text-blue-400" /></div>
                    <div className="min-w-0"><p className="text-[10px] text-muted-foreground uppercase">Commander</p><p className="text-sm font-semibold text-foreground truncate">{unit.commander_name || 'N/A'}</p></div>
                  </div>
                </div>
              </div>
            ))}
      </div>
    </div>
  )
}

