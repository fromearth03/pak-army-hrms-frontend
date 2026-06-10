'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, TrendingUp, Loader2, Calendar, FileText, MessageSquare } from 'lucide-react'
import api from '@/lib/api'
import { toast } from 'sonner'

interface Promotion {
    id: number
    personnel: { id: number; first_name: string; last_name: string; army_number: string }
    from_rank: { id: number; name: string }
    to_rank: { id: number; name: string }
    promotion_type: string
    effective_date: string
    order_number: string
    remarks?: string
}

const TYPES = ['Regular', 'Accelerated', 'Acting', 'Local', 'Substantive']

export default function PromotionsPage() {
    const { user } = useAuthStore()
    const isAdmin = user?.role?.toLowerCase() === 'admin'
    const [promotions, setPromotions] = useState<Promotion[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [personnel, setPersonnel] = useState<Array<{ id: number; first_name: string; last_name: string; army_number: string }>>([])
    const [ranks, setRanks] = useState<Array<{ id: number; name: string }>>([])
    const [form, setForm] = useState({
        personnel_id: '',
        to_rank_id: '',
        promotion_type: 'Regular',
        effective_date: '',
        order_number: '',
        remarks: ''
    })

    const load = useCallback(async () => {
        setIsLoading(true)
        try {
            const res = await api.get('/api/promotions')
            const data = res.data.data ?? res.data ?? []
            setPromotions(data)
        } catch { toast.error('Failed to load promotions') }
        finally { setIsLoading(false) }
    }, [])

    useEffect(() => { load() }, [load])

    useEffect(() => {
        api.get('/api/personnel', { params: { per_page: 500 } }).then(res => setPersonnel(res.data.data ?? res.data ?? []))
        api.get('/api/ranks').then(res => setRanks(res.data.data ?? res.data ?? []))
    }, [])

    const handleDelete = async (id: number) => {
        if (!confirm('Cancel this promotion record?')) return
        try {
            await api.delete(`/api/promotions/${id}`)
            toast.success('Promotion record removed')
            load()
        } catch { toast.error('Failed to delete') }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            // Updated payload matches backend requirements exactly
            await api.post('/api/promotions', form)
            toast.success('Promotion recorded! Personnel rank updated automatically.')
            setShowForm(false)
            setForm({ personnel_id: '', to_rank_id: '', promotion_type: 'Regular', effective_date: '', order_number: '', remarks: '' })
            load()
        } catch { toast.error('Failed to record promotion') }
    }

    const inputCls = "w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-accent"

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Rank Promotions</h1>
                    <p className="text-muted-foreground text-sm">Official rank advancement and career growth records</p>
                </div>
                {isAdmin && (
                    <Button onClick={() => setShowForm(!showForm)} className="bg-accent hover:bg-accent/90 text-accent-foreground shadow-lg shadow-accent/20">
                        <Plus className="w-4 h-4 mr-2" />New Promotion
                    </Button>
                )}
            </div>

            {showForm && (
                <form onSubmit={handleSubmit} className="p-6 rounded-xl bg-card border border-border space-y-4 shadow-xl border-t-4 border-t-accent">
                    <h2 className="font-bold text-lg flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-accent" />
                        Record New Promotion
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
                            <label className="text-sm font-medium text-foreground">New Rank *</label>
                            <select required className={inputCls} value={form.to_rank_id} onChange={e => setForm(p => ({ ...p, to_rank_id: e.target.value }))}>
                                <option value="">Select Target Rank</option>
                                {ranks.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Promotion Type *</label>
                            <select className={inputCls} value={form.promotion_type} onChange={e => setForm(p => ({ ...p, promotion_type: e.target.value }))}>
                                {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Effective Date *</label>
                            <input required type="date" className={inputCls} value={form.effective_date} onChange={e => setForm(p => ({ ...p, effective_date: e.target.value }))} />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Order Number / Authority *</label>
                            <input required className={inputCls} value={form.order_number} onChange={e => setForm(p => ({ ...p, order_number: e.target.value }))} placeholder="e.g., PR-2026-001" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Remarks</label>
                            <input className={inputCls} value={form.remarks} onChange={e => setForm(p => ({ ...p, remarks: e.target.value }))} placeholder="Optional notes..." />
                        </div>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <Button type="submit" className="bg-accent text-accent-foreground">Submit Promotion</Button>
                        <Button type="button" onClick={() => setShowForm(false)} className="bg-muted text-muted-foreground">Cancel</Button>
                    </div>
                </form>
            )}

            <div className="rounded-lg border border-border overflow-hidden bg-card">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-card-foreground/5 border-b border-border">
                            <tr>
                                {['Personnel', 'Rank Path', 'Type', 'Date', 'Authority', 'Actions'].map(h => (
                                    <th key={h} className="px-6 py-4 text-left text-sm font-semibold text-foreground">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></td></tr>
                                : promotions.length === 0 ? <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">No promotion history found</td></tr>
                                    : promotions.map(p => (
                                        <tr key={p.id} className="border-b border-border/50 hover:bg-card-foreground/5 transition">
                                            <td className="px-6 py-4 text-sm text-foreground font-medium">
                                                <div className="flex items-center gap-2">
                                                    <TrendingUp className="w-4 h-4 text-green-400" />
                                                    <span>{p.personnel?.first_name} {p.personnel?.last_name}</span>
                                                </div>
                                                <p className="text-[10px] text-muted-foreground ml-6">{p.personnel?.army_number}</p>
                                            </td>
                                            <td className="px-6 py-4 text-sm">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-muted-foreground text-xs">{p.from_rank?.name || '—'}</span>
                                                    <span className="text-muted-foreground">→</span>
                                                    <span className="font-bold text-accent">{p.to_rank?.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-muted-foreground">
                                                <span className="px-2 py-0.5 rounded-full bg-accent/10 border border-accent/20 text-[10px] font-bold text-accent uppercase">
                                                    {p.promotion_type || (p as any).type}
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
                                                        <span className="font-medium text-foreground">{p.order_number || (p as any).authority_no}</span>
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
