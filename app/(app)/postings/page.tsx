'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, MapPin, Loader2, Calendar, FileText, MessageSquare } from 'lucide-react'
import api from '@/lib/api'
import { toast } from 'sonner'

interface Posting {
    id: number
    personnel: { id: number; first_name: string; last_name: string; army_number: string }
    from_formation: { id: number; name: string }
    to_formation: { id: number; name: string }
    posting_type: string
    effective_date: string
    posting_order_number: string
    remarks?: string
}

const TYPES = ['Regimental', 'Staff', 'Training', 'Deputation', 'Ex-Pakistan']

export default function PostingsPage() {
    const { user } = useAuthStore()
    const isAdmin = user?.role?.toLowerCase() === 'admin'
    const [postings, setPostings] = useState<Posting[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [personnel, setPersonnel] = useState<Array<{ id: number; first_name: string; last_name: string; army_number: string }>>([])
    const [formations, setFormations] = useState<Array<{ id: number; name: string }>>([])
    const [form, setForm] = useState({
        personnel_id: '',
        to_formation_id: '',
        posting_type: 'Regimental',
        effective_date: '',
        posting_order_number: '',
        remarks: ''
    })

    const load = useCallback(async () => {
        setIsLoading(true)
        try {
            const res = await api.get('/api/postings')
            const data = res.data.data ?? res.data ?? []
            setPostings(data)
        } catch { toast.error('Failed to load postings') }
        finally { setIsLoading(false) }
    }, [])

    useEffect(() => { load() }, [load])

    useEffect(() => {
        api.get('/api/personnel', { params: { per_page: 500 } }).then(res => setPersonnel(res.data.data ?? res.data ?? []))
        api.get('/api/formations').then(res => setFormations(res.data.data ?? res.data ?? []))
    }, [])

    const handleDelete = async (id: number) => {
        if (!confirm('Cancel this posting record?')) return
        try {
            await api.delete(`/api/postings/${id}`)
            toast.success('Posting record removed')
            load()
        } catch { toast.error('Failed to delete') }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            // Updated payload matches backend requirements exactly
            await api.post('/api/postings', form)
            toast.success('Posting recorded! Personnel current location updated automatically.')
            setShowForm(false)
            setForm({ personnel_id: '', to_formation_id: '', posting_type: 'Regimental', effective_date: '', posting_order_number: '', remarks: '' })
            load()
        } catch { toast.error('Failed to record posting') }
    }

    const inputCls = "w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-accent"

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Postings & Transfers</h1>
                    <p className="text-muted-foreground text-sm">Official personnel deployment and formation transfers</p>
                </div>
                {isAdmin && (
                    <Button onClick={() => setShowForm(!showForm)} className="bg-accent hover:bg-accent/90 text-accent-foreground shadow-lg shadow-accent/20">
                        <Plus className="w-4 h-4 mr-2" />New Posting
                    </Button>
                )}
            </div>

            {showForm && (
                <form onSubmit={handleSubmit} className="p-6 rounded-xl bg-card border border-border space-y-4 shadow-xl border-t-4 border-t-accent">
                    <h2 className="font-bold text-lg flex items-center gap-2">
                        <MapPin className="w-5 h-5 text-accent" />
                        Record New Posting / Transfer
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                            <label className="text-sm font-medium text-foreground">Personnel *</label>
                            <select required className={inputCls} value={form.personnel_id} onChange={e => setForm(p => ({ ...p, personnel_id: e.target.value }))}>
                                <option value="">Select Soldier</option>
                                {personnel.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.army_number || p.id})</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Target Formation *</label>
                            <select required className={inputCls} value={form.to_formation_id} onChange={e => setForm(p => ({ ...p, to_formation_id: e.target.value }))}>
                                <option value="">Select Formation</option>
                                {formations.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Posting Type *</label>
                            <select className={inputCls} value={form.posting_type} onChange={e => setForm(p => ({ ...p, posting_type: e.target.value }))}>
                                {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Effective Date *</label>
                            <input required type="date" className={inputCls} value={form.effective_date} onChange={e => setForm(p => ({ ...p, effective_date: e.target.value }))} />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Order Number / Authority *</label>
                            <input required className={inputCls} value={form.posting_order_number} onChange={e => setForm(p => ({ ...p, posting_order_number: e.target.value }))} placeholder="e.g., POST-2026-X12" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Remarks</label>
                            <input className={inputCls} value={form.remarks} onChange={e => setForm(p => ({ ...p, remarks: e.target.value }))} placeholder="Optional notes..." />
                        </div>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <Button type="submit" className="bg-accent text-accent-foreground">Submit Posting</Button>
                        <Button type="button" onClick={() => setShowForm(false)} className="bg-muted text-muted-foreground">Cancel</Button>
                    </div>
                </form>
            )}

            <div className="rounded-lg border border-border overflow-hidden bg-card">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-card-foreground/5 border-b border-border">
                            <tr>
                                {['Personnel', 'Deployment Flow', 'Type', 'Date', 'Authority', 'Actions'].map(h => (
                                    <th key={h} className="px-6 py-4 text-left text-sm font-semibold text-foreground">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></td></tr>
                                : postings.length === 0 ? <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">No posting history found</td></tr>
                                    : postings.map(p => (
                                        <tr key={p.id} className="border-b border-border/50 hover:bg-card-foreground/5 transition">
                                            <td className="px-6 py-4 text-sm text-foreground font-medium">
                                                <div className="flex items-center gap-2">
                                                    <MapPin className="w-4 h-4 text-accent" />
                                                    <span>{p.personnel?.first_name} {p.personnel?.last_name}</span>
                                                </div>
                                                <p className="text-[10px] text-muted-foreground ml-6">{p.personnel?.army_number}</p>
                                            </td>
                                            <td className="px-6 py-4 text-sm">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-muted-foreground text-xs">{p.from_formation?.name || '—'}</span>
                                                    <span className="text-muted-foreground">→</span>
                                                    <span className="font-bold text-accent">{p.to_formation?.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-muted-foreground">
                                                <span className="px-2 py-0.5 rounded-full bg-accent/10 border border-accent/20 text-[10px] font-bold text-accent uppercase">
                                                    {p.posting_type || (p as any).type}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-muted-foreground">
                                                <div className="flex items-center gap-2">
                                                    <Calendar className="w-3.5 h-3.5" />
                                                    {new Date(p.effective_date).toLocaleDateString()}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-muted-foreground">
                                                <div className="flex flex-col">
                                                    <div className="flex items-center gap-2">
                                                        <FileText className="w-3.5 h-3.5" />
                                                        <span className="font-medium text-foreground">{p.posting_order_number || (p as any).authority_no}</span>
                                                    </div>
                                                    {p.remarks && (
                                                        <div className="flex items-center gap-2 text-[10px] mt-1 italic">
                                                            <MessageSquare className="w-3 h-3" />
                                                            {p.remarks}
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                {isAdmin && (
                                                    <button onClick={() => handleDelete(p.id)} className="p-2 rounded hover:bg-red-500/20 text-red-400 transition" title="Delete record">
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
