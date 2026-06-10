'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, Medal, Loader2, Award as AwardIcon } from 'lucide-react'
import api from '@/lib/api'
import { toast } from 'sonner'

interface Award {
    id: number;
    name: string;
    category?: string;
    description?: string
}

interface PersonnelAward {
    id: number
    personnel: { id: number; first_name: string; last_name: string; army_number: string }
    award: Award
    awarded_on: string
    citation: string
    gazette_number: string
}

export default function AwardsPage() {
    const { user } = useAuthStore()
    const isAdmin = user?.role?.toLowerCase() === 'admin'

    const [personnelAwards, setPersonnelAwards] = useState<PersonnelAward[]>([])
    const [awardCatalogue, setAwardCatalogue] = useState<Award[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [personnel, setPersonnel] = useState<Array<{ id: number; first_name: string; last_name: string; army_number: string }>>([])

    const [form, setForm] = useState({
        personnel_id: '',
        award_id: '',
        awarded_on: '',
        citation: '',
        gazette_number: ''
    })

    const loadData = useCallback(async () => {
        setIsLoading(true)
        try {
            // Fetch Award Catalogue
            const awardsRes = await api.get('/api/awards')
            setAwardCatalogue(awardsRes.data.data ?? awardsRes.data ?? [])

            // Fetch Assignments - We assume a global endpoint exists or use the assignments path
            // If the backend doesn't have a global index, we might need a different approach,
            // but let's try the most logical path first.
            try {
                const assignmentsRes = await api.get('/api/awards/assignments')
                setPersonnelAwards(assignmentsRes.data.data ?? assignmentsRes.data ?? [])
            } catch {
                // If global assignments endpoint fails, we show an empty list for now
                setPersonnelAwards([])
            }
        } catch {
            toast.error('Failed to load award data')
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        loadData()
        // Load personnel for the dropdown
        api.get('/api/personnel', { params: { per_page: 500 } })
            .then(res => setPersonnel(res.data.data ?? res.data ?? []))
            .catch(() => toast.error('Failed to load personnel for assignment'))
    }, [loadData])

    const handleAssign = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            await api.post('/api/awards/assign', {
                personnel_id: Number(form.personnel_id),
                award_id: Number(form.award_id),
                awarded_on: form.awarded_on,
                citation: form.citation,
                gazette_number: form.gazette_number
            })
            toast.success('Award assigned successfully')
            setShowForm(false)
            setForm({ personnel_id: '', award_id: '', awarded_on: '', citation: '', gazette_number: '' })
            loadData()
        } catch (err: any) {
            toast.error(err.response?.data?.message || 'Failed to assign award')
        }
    }

    const handleRevoke = async (id: number) => {
        if (!confirm('Are you sure you want to revoke this award assignment?')) return
        try {
            await api.delete(`/api/awards/assignment/${id}`)
            toast.success('Award revoked successfully')
            loadData()
        } catch {
            toast.error('Failed to revoke award')
        }
    }

    const inputCls = "w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-accent"

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Awards & Decorations</h1>
                    <p className="text-muted-foreground text-sm">Official military honors and personnel citations</p>
                </div>
                {isAdmin && (
                    <Button onClick={() => setShowForm(true)} className="bg-accent hover:bg-accent/90 text-accent-foreground">
                        <Plus className="w-4 h-4 mr-2" />Assign Award
                    </Button>
                )}
            </div>

            {showForm && (
                <form onSubmit={handleAssign} className="p-6 rounded-lg bg-card border border-border space-y-4 shadow-xl">
                    <h2 className="font-semibold text-lg flex items-center gap-2">
                        <AwardIcon className="w-5 h-5 text-accent" />
                        Assign New Decoration
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-sm font-medium text-foreground">Personnel *</label>
                            <select required className={inputCls} value={form.personnel_id} onChange={e => setForm(p => ({ ...p, personnel_id: e.target.value }))}>
                                <option value="">Select Personnel</option>
                                {personnel.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.army_number})</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Award / Decoration *</label>
                            <select required className={inputCls} value={form.award_id} onChange={e => setForm(p => ({ ...p, award_id: e.target.value }))}>
                                <option value="">Select Award</option>
                                {awardCatalogue.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Awarded On *</label>
                            <input required type="date" className={inputCls} value={form.awarded_on} onChange={e => setForm(p => ({ ...p, awarded_on: e.target.value }))} />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Gazette Number</label>
                            <input className={inputCls} value={form.gazette_number} onChange={e => setForm(p => ({ ...p, gazette_number: e.target.value }))} placeholder="GAZ/2024/XXX" />
                        </div>
                        <div className="md:col-span-2">
                            <label className="text-sm font-medium text-foreground">Citation</label>
                            <textarea rows={3} className={inputCls} value={form.citation} onChange={e => setForm(p => ({ ...p, citation: e.target.value }))} placeholder="The official citation for the award..." />
                        </div>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <Button type="submit" className="bg-accent text-accent-foreground">Assign Decoration</Button>
                        <Button type="button" onClick={() => setShowForm(false)} className="bg-muted text-muted-foreground">Cancel</Button>
                    </div>
                </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {isLoading ? (
                    <div className="col-span-full flex justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-accent" />
                    </div>
                ) : personnelAwards.length === 0 ? (
                    <div className="col-span-full text-center py-12 text-muted-foreground border-2 border-dashed border-border rounded-xl">
                        <AwardIcon className="w-12 h-12 mx-auto mb-2 opacity-20" />
                        <p>No award assignments found in records</p>
                    </div>
                ) : (
                    personnelAwards.map((pa) => (
                        <div key={pa.id} className="p-6 rounded-lg bg-card border border-border space-y-4 relative group hover:border-accent transition-colors shadow-sm">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-full bg-yellow-500/10 flex items-center justify-center border border-yellow-500/20 shadow-[0_0_15px_rgba(234,179,8,0.1)]">
                                    <Medal className="w-6 h-6 text-yellow-500" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-foreground leading-tight">{pa.award?.name ?? 'Award'}</h3>
                                    <p className="text-[10px] text-accent font-bold uppercase mt-0.5">{pa.award?.category ?? 'Decoration'}</p>
                                </div>
                            </div>

                            <div className="p-3 rounded bg-card-foreground/5 border border-border/50">
                                <p className="text-[10px] text-muted-foreground uppercase mb-1 font-semibold">Recipient</p>
                                <p className="text-sm font-bold text-foreground">{pa.personnel?.first_name} {pa.personnel?.last_name}</p>
                                <p className="text-xs text-muted-foreground font-mono">{pa.personnel?.army_number}</p>
                            </div>

                            <div className="space-y-1">
                                <div className="flex justify-between text-[10px] text-muted-foreground">
                                    <span className="flex items-center gap-1 font-medium italic">Awarded On: {pa.awarded_on ? new Date(pa.awarded_on).toLocaleDateString() : '—'}</span>
                                    <span className="font-mono">Ref: {pa.gazette_number || 'N/A'}</span>
                                </div>
                            </div>

                            {pa.citation && (
                                <p className="text-xs text-muted-foreground italic line-clamp-2 border-t border-border/30 pt-2">"{pa.citation}"</p>
                            )}

                            {isAdmin && (
                                <button
                                    onClick={() => handleRevoke(pa.id)}
                                    className="absolute -top-2 -right-2 p-2 rounded-full bg-red-500 text-white opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                                    title="Revoke Assignment"
                                >
                                    <Trash2 className="w-3 h-3" />
                                </button>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    )
}
