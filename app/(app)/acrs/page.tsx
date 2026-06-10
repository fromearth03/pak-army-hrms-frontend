'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, Edit2, FileCheck } from 'lucide-react'
import api from '@/lib/api'
import { toast } from 'sonner'

interface ACR {
    id: number
    personnel: { id: number; first_name: string; last_name: string; army_number: string }
    year: number
    professional_ability: number
    leadership: number
    personal_qualities: number
    staff_duties: number
    physical_fitness: number
    overall_grade: string
    remarks: string
}

const GRADES = ['Outstanding', 'Excellent', 'Good', 'Satisfactory', 'Unsatisfactory']

export default function ACRsPage() {
    const { user } = useAuthStore()
    const isAdmin = user?.role?.toLowerCase() === 'admin'
    const [acrs, setAcrs] = useState<ACR[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [editing, setEditing] = useState<ACR | null>(null)
    const [personnel, setPersonnel] = useState<Array<{ id: number; first_name: string; last_name: string }>>([])
    const [form, setForm] = useState({
        personnel_id: '', year: new Date().getFullYear(),
        professional_ability: 5, leadership: 5, personal_qualities: 5, staff_duties: 5, physical_fitness: 5,
        overall_grade: 'Good', remarks: ''
    })

    const load = useCallback(async () => {
        setIsLoading(true)
        try {
            const res = await api.get('/api/acrs')
            setAcrs(res.data.data ?? res.data)
        } catch { toast.error('Failed to load ACRs') }
        finally { setIsLoading(false) }
    }, [])

    useEffect(() => { load() }, [load])

    useEffect(() => {
        api.get('/api/personnel', { params: { per_page: 500 } })
            .then(res => setPersonnel(res.data.data ?? res.data))
            .catch(() => { })
    }, [])

    const handleDelete = async (id: number) => {
        if (!confirm('Delete this ACR?')) return
        try { await api.delete(`/api/acrs/${id}`); toast.success('Deleted'); load() }
        catch { toast.error('Failed to delete') }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            if (editing) { await api.put(`/api/acrs/${editing.id}`, form); toast.success('Updated') }
            else { await api.post('/api/acrs', form); toast.success('ACR recorded') }
            setShowForm(false); setEditing(null); load()
        } catch { toast.error('Failed to save') }
    }

    const inputCls = "w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
    const rangeCls = "w-full accent-accent"

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Annual Confidential Reports</h1>
                    <p className="text-muted-foreground text-sm">Performance appraisal and professional grading</p>
                </div>
                {isAdmin && <Button onClick={() => setShowForm(true)} className="bg-accent hover:bg-accent/90 text-accent-foreground"><Plus className="w-4 h-4 mr-2" />Add ACR</Button>}
            </div>

            {showForm && (
                <form onSubmit={handleSubmit} className="p-6 rounded-lg bg-card border border-border space-y-6">
                    <h2 className="font-semibold text-foreground">{editing ? 'Edit ACR' : 'New Performance Appraisal'}</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                            <div><label className="text-sm font-medium text-foreground">Personnel *</label>
                                <select required className={inputCls} value={form.personnel_id} onChange={e => setForm(p => ({ ...p, personnel_id: e.target.value }))}>
                                    <option value="">Select</option>{personnel.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                                </select></div>
                            <div><label className="text-sm font-medium text-foreground">Year *</label>
                                <input type="number" className={inputCls} value={form.year} onChange={e => setForm(p => ({ ...p, year: Number(e.target.value) }))} /></div>
                            <div><label className="text-sm font-medium text-foreground">Overall Grade</label>
                                <select className={inputCls} value={form.overall_grade} onChange={e => setForm(p => ({ ...p, overall_grade: e.target.value }))}>
                                    {GRADES.map(g => <option key={g}>{g}</option>)}
                                </select></div>
                        </div>

                        <div className="space-y-4">
                            {[
                                { label: 'Professional Ability', key: 'professional_ability' },
                                { label: 'Leadership', key: 'leadership' },
                                { label: 'Personal Qualities', key: 'personal_qualities' },
                                { label: 'Staff Duties', key: 'staff_duties' },
                                { label: 'Physical Fitness', key: 'physical_fitness' },
                            ].map(f => (
                                <div key={f.key}>
                                    <div className="flex justify-between text-xs mb-1"><span>{f.label}</span><span className="font-bold text-accent">{(form as any)[f.key]}/9</span></div>
                                    <input type="range" min="1" max="9" className={rangeCls} value={(form as any)[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: Number(e.target.value) }))} />
                                </div>
                            ))}
                        </div>

                        <div className="md:col-span-2"><label className="text-sm font-medium text-foreground">Remarks</label>
                            <textarea rows={3} className={inputCls} value={form.remarks} onChange={e => setForm(p => ({ ...p, remarks: e.target.value }))} placeholder="Detailed performance observations..." /></div>
                    </div>
                    <div className="flex gap-3"><Button type="submit" className="bg-accent text-accent-foreground">{editing ? 'Update' : 'Save Report'}</Button><Button type="button" onClick={() => setShowForm(false)} className="bg-muted text-muted-foreground">Cancel</Button></div>
                </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {isLoading ? <div className="col-span-full py-12 text-center text-muted-foreground">Loading ACRs...</div>
                    : acrs.length === 0 ? <div className="col-span-full py-12 text-center text-muted-foreground">No reports found</div>
                        : acrs.map(acr => (
                            <div key={acr.id} className="p-5 rounded-lg bg-card border border-border space-y-4 relative group">
                                <div className="flex justify-between items-start">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded bg-accent/10 flex items-center justify-center border border-accent/20"><FileCheck className="w-5 h-5 text-accent" /></div>
                                        <div>
                                            <h3 className="font-bold text-foreground">{acr.personnel.first_name} {acr.personnel.last_name}</h3>
                                            <p className="text-xs text-muted-foreground">{acr.personnel.army_number} • {acr.year}</p>
                                        </div>
                                    </div>
                                    <span className={`text-[10px] uppercase font-bold px-2 py-1 rounded border ${acr.overall_grade === 'Outstanding' ? 'bg-green-500/10 text-green-400 border-green-500/30' :
                                        acr.overall_grade === 'Average' ? 'bg-yellow-500/10 text-yellow-500/30' : 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                                        }`}>{acr.overall_grade}</span>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    {[
                                        { l: 'Professional', v: acr.professional_ability },
                                        { l: 'Leadership', v: acr.leadership },
                                        { l: 'Physical', v: acr.physical_fitness }
                                    ].map(s => (
                                        <div key={s.l} className="p-2 rounded bg-card-foreground/5 border border-border/50">
                                            <p className="text-[10px] text-muted-foreground uppercase">{s.l}</p>
                                            <div className="h-1 bg-border rounded-full mt-1 overflow-hidden"><div className="h-full bg-accent" style={{ width: `${(s.v / 9) * 100}%` }} /></div>
                                        </div>
                                    ))}
                                </div>

                                {isAdmin && (
                                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition flex gap-1">
                                        <button onClick={() => { setEditing(acr); setForm({ ...acr, personnel_id: String(acr.personnel.id) }); setShowForm(true) }} className="p-1.5 rounded bg-card/80 border border-border text-accent"><Edit2 className="w-3 h-3" /></button>
                                        <button onClick={() => handleDelete(acr.id)} className="p-1.5 rounded bg-card/80 border border-border text-red-400"><Trash2 className="w-3 h-3" /></button>
                                    </div>
                                )}
                            </div>
                        ))}
            </div>
        </div>
    )
}
