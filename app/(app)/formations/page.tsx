'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, Edit2, ChevronDown, ChevronRight } from 'lucide-react'
import api from '@/lib/api'
import { toast } from 'sonner'

interface Formation {
    id: number
    name: string
    code: string
    type: string
    location: string
    parent_id: number | null
    commanding_officer_id: number | null
    children?: Formation[]
}

function FormationNode({ node, depth, isAdmin, onDelete, onEdit }: { node: Formation; depth: number; isAdmin: boolean; onDelete: (id: number) => void; onEdit: (f: Formation) => void }) {
    const [open, setOpen] = useState(depth < 2)
    const hasChildren = (node.children?.length ?? 0) > 0
    return (
        <div>
            <div className={`flex items-center gap-2 py-2 px-4 rounded-lg hover:bg-card-foreground/5 transition`} style={{ paddingLeft: `${(depth + 1) * 16}px` }}>
                <button onClick={() => setOpen(!open)} className="text-muted-foreground w-5">
                    {hasChildren ? (open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />) : <span className="w-4" />}
                </button>
                <div className="flex-1">
                    <span className="text-sm font-medium text-foreground">{node.name}</span>
                    <span className="ml-2 text-[10px] text-accent font-mono uppercase">[{node.code}]</span>
                    <span className="ml-2 text-xs text-muted-foreground">({node.type})</span>
                    {node.location && <span className="ml-2 text-xs text-muted-foreground italic">— {node.location}</span>}
                </div>
                {isAdmin && (
                    <div className="flex gap-1">
                        <button onClick={() => onEdit(node)} className="p-1 rounded hover:bg-card-foreground/10 text-accent"><Edit2 className="w-3 h-3" /></button>
                        <button onClick={() => onDelete(node.id)} className="p-1 rounded hover:bg-red-500/20 text-red-400"><Trash2 className="w-3 h-3" /></button>
                    </div>
                )}
            </div>
            {open && hasChildren && node.children!.map(child => (
                <FormationNode key={child.id} node={child} depth={depth + 1} isAdmin={isAdmin} onDelete={onDelete} onEdit={onEdit} />
            ))}
        </div>
    )
}

const TYPES = ['GHQ', 'Corp', 'Division', 'Brigade', 'Battalion', 'Company', 'Platoon', 'Section']

export default function FormationsPage() {
    const { user } = useAuthStore()
    const isAdmin = user?.role?.toLowerCase() === 'admin'
    const [tree, setTree] = useState<Formation[]>([])
    const [flat, setFlat] = useState<Formation[]>([])
    const [showForm, setShowForm] = useState(false)
    const [editing, setEditing] = useState<Formation | null>(null)
    const [form, setForm] = useState({ name: '', code: '', type: '', location: '', parent_id: '', commanding_officer_id: '' })

    const load = useCallback(async () => {
        const [treeRes, flatRes] = await Promise.all([api.get('/api/formations/tree'), api.get('/api/formations')])
        setTree(treeRes.data.data ?? treeRes.data)
        setFlat(flatRes.data.data ?? flatRes.data)
    }, [])

    useEffect(() => { load().catch(() => toast.error('Failed to load formations')) }, [load])

    const handleDelete = async (id: number) => {
        if (!confirm('Delete this formation?')) return
        try { await api.delete(`/api/formations/${id}`); toast.success('Deleted'); load() }
        catch { toast.error('Failed to delete') }
    }

    const handleEdit = (f: Formation) => {
        setEditing(f)
        setForm({
            name: f.name,
            code: f.code ?? '',
            type: f.type,
            location: f.location ?? '',
            parent_id: String(f.parent_id ?? ''),
            commanding_officer_id: String(f.commanding_officer_id ?? '')
        })
        setShowForm(true)
        // Targeting the main overflow container in AppLayout
        document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        const payload = {
            ...form,
            parent_id: form.parent_id ? Number(form.parent_id) : null,
            commanding_officer_id: form.commanding_officer_id ? Number(form.commanding_officer_id) : null
        }
        try {
            if (editing) { await api.put(`/api/formations/${editing.id}`, payload); toast.success('Updated') }
            else { await api.post('/api/formations', payload); toast.success('Created') }
            setShowForm(false); setEditing(null); setForm({ name: '', code: '', type: '', location: '', parent_id: '', commanding_officer_id: '' }); load()
        } catch { toast.error('Failed to save') }
    }

    const inputCls = "w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-accent"

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Formations</h1>
                    <p className="text-muted-foreground text-sm">Organizational hierarchy — GHQ to Battalion</p>
                </div>
                {isAdmin && <Button onClick={() => { setEditing(null); setForm({ name: '', code: '', type: '', location: '', parent_id: '', commanding_officer_id: '' }); setShowForm(true); document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' }) }} className="bg-accent hover:bg-accent/90 text-accent-foreground"><Plus className="w-4 h-4 mr-2" />Add Formation</Button>}
            </div>

            {showForm && (
                <form onSubmit={handleSubmit} className="p-6 rounded-lg bg-card border border-border space-y-4">
                    <h2 className="font-semibold text-foreground">{editing ? 'Edit Formation' : 'New Formation'}</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div><label className="text-sm text-foreground font-medium">Name *</label><input required className={inputCls} value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} /></div>
                        <div><label className="text-sm text-foreground font-medium">Code (Identifier) *</label><input required className={inputCls} placeholder="e.g. X-CORPS" value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value }))} /></div>
                        <div><label className="text-sm text-foreground font-medium">Type *</label><select required className={inputCls} value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}><option value="">Select</option>{TYPES.map(t => <option key={t}>{t}</option>)}</select></div>
                        <div><label className="text-sm text-foreground font-medium">Location</label><input className={inputCls} value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} /></div>
                        <div><label className="text-sm text-foreground font-medium">Parent Formation</label><select className={inputCls} value={form.parent_id} onChange={e => setForm(p => ({ ...p, parent_id: e.target.value }))}><option value="">None (top-level)</option>{flat.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select></div>
                    </div>
                    <div className="flex gap-3"><Button type="submit" className="bg-accent text-accent-foreground">{editing ? 'Update' : 'Create'}</Button><Button type="button" onClick={() => setShowForm(false)} className="bg-muted text-muted-foreground">Cancel</Button></div>
                </form>
            )}

            <div className="rounded-lg bg-card border border-border overflow-hidden">
                <div className="px-6 py-4 border-b border-border bg-card-foreground/5">
                    <p className="text-sm font-semibold text-foreground">Hierarchy Tree</p>
                </div>
                <div className="py-2">
                    {tree.length === 0
                        ? <p className="text-muted-foreground text-sm px-6 py-4">No formations found</p>
                        : tree.map(node => <FormationNode key={node.id} node={node} depth={0} isAdmin={isAdmin} onDelete={handleDelete} onEdit={handleEdit} />)
                    }
                </div>
            </div>
        </div>
    )
}
