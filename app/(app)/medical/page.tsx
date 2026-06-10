'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, Edit2, Activity, AlertCircle, Loader2, Calendar, UserPlus, Stethoscope } from 'lucide-react'
import api from '@/lib/api'
import { toast } from 'sonner'

interface MedicalRecord {
    id: number
    personnel: { id: number; first_name: string; last_name: string; army_number: string }
    examined_at: string
    medical_category: string
    fitness_status: string
    examined_by: string
    hospital_name?: string
    diagnosis?: string
    treatment?: string
    follow_up_date?: string
    height_cm?: number
    weight_kg?: number
    blood_pressure?: string
}

const CATEGORIES = ['A1', 'A2', 'A3', 'B1', 'B2', 'C']
const FITNESS_STATUSES = ['Fit', 'Temporarily Unfit', 'Permanently Unfit']

export default function MedicalPage() {
    const { user } = useAuthStore()
    const isAdmin = user?.role?.toLowerCase() === 'admin'
    const [records, setRecords] = useState<MedicalRecord[]>([])
    const [unfitReport, setUnfitReport] = useState<MedicalRecord[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [editing, setEditing] = useState<MedicalRecord | null>(null)
    const [personnel, setPersonnel] = useState<Array<{ id: number; first_name: string; last_name: string; army_number: string }>>([])
    const [form, setForm] = useState({
        personnel_id: '',
        examined_at: new Date().toISOString().split('T')[0],
        medical_category: 'A1',
        fitness_status: 'Fit',
        examined_by: '',
        hospital_name: '',
        diagnosis: '',
        treatment: '',
        follow_up_date: '',
        height_cm: '',
        weight_kg: '',
        blood_pressure: ''
    })

    const load = useCallback(async () => {
        setIsLoading(true)
        try {
            const [allRes, unfitRes] = await Promise.all([
                api.get('/api/medical'),
                api.get('/api/medical/unfit-report')
            ])
            setRecords(allRes.data.data ?? allRes.data ?? [])
            setUnfitReport(unfitRes.data.data ?? unfitRes.data ?? [])
        } catch { toast.error('Failed to load medical records') }
        finally { setIsLoading(false) }
    }, [])

    useEffect(() => { load() }, [load])

    useEffect(() => {
        api.get('/api/personnel', { params: { per_page: 500 } }).then(res => setPersonnel(res.data.data ?? res.data ?? []))
    }, [])

    const handleDelete = async (id: number) => {
        if (!confirm('Permanently delete this medical record?')) return
        try {
            await api.delete(`/api/medical/${id}`)
            toast.success('Record deleted')
            load()
        } catch { toast.error('Failed to delete') }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            if (editing) {
                await api.put(`/api/medical/${editing.id}`, form)
                toast.success('Medical report updated')
            } else {
                await api.post('/api/medical', form)
                toast.success('New medical record created')
            }
            setShowForm(false)
            setEditing(null)
            setForm({
                personnel_id: '', examined_at: new Date().toISOString().split('T')[0],
                medical_category: 'A1', fitness_status: 'Fit',
                examined_by: '', hospital_name: '', diagnosis: '',
                treatment: '', follow_up_date: '', height_cm: '', weight_kg: '', blood_pressure: ''
            })
            load()
        } catch { toast.error('Failed to save record') }
    }

    const inputCls = "w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-accent"

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Medical Records</h1>
                    <p className="text-muted-foreground text-sm">Army health monitoring and fitness categorization</p>
                </div>
                {isAdmin && (
                    <Button onClick={() => setShowForm(!showForm)} className="bg-accent hover:bg-accent/90 text-accent-foreground shadow-lg shadow-accent/20">
                        <Plus className="w-4 h-4 mr-2" />Add Record
                    </Button>
                )}
            </div>

            {unfitReport.length > 0 && (
                <div className="p-5 rounded-xl bg-red-500/10 border border-red-500/30 shadow-sm">
                    <div className="flex items-center gap-2 mb-3 text-red-400">
                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                        <h2 className="font-bold text-lg uppercase tracking-wider">Unfit Personnel Report</h2>
                    </div>
                    <div className="flex gap-3 flex-wrap">
                        {unfitReport.map(r => (
                            <div key={r.id} className="px-3 py-1.5 bg-red-500/20 border border-red-500/30 rounded-lg text-xs font-medium text-red-300 flex items-center gap-2">
                                <span className="bg-red-500 text-white px-1.5 py-0.5 rounded text-[10px]">{r.fitness_status === 'Permanently Unfit' ? 'P' : 'T'}</span>
                                {r.personnel?.army_number} - {r.personnel?.first_name} {r.personnel?.last_name}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {showForm && (
                <form onSubmit={handleSubmit} className="p-6 rounded-xl bg-card border border-border space-y-4 shadow-xl border-t-4 border-t-accent">
                    <h2 className="font-bold text-lg flex items-center gap-2">
                        <Stethoscope className="w-5 h-5 text-accent" />
                        {editing ? 'Modify Examination Record' : 'Record New Medical Checkup'}
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="lg:col-span-1">
                            <label className="text-sm font-medium text-foreground">Personnel *</label>
                            <select required className={inputCls} value={form.personnel_id} onChange={e => setForm(p => ({ ...p, personnel_id: e.target.value }))}>
                                <option value="">Select Soldier</option>
                                {personnel.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.army_number})</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Medical Category *</label>
                            <select className={inputCls} value={form.medical_category} onChange={e => setForm(p => ({ ...p, medical_category: e.target.value }))}>
                                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Fitness Status *</label>
                            <select className={inputCls} value={form.fitness_status} onChange={e => setForm(p => ({ ...p, fitness_status: e.target.value }))}>
                                {FITNESS_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Examination Date *</label>
                            <input required type="date" className={inputCls} value={form.examined_at} onChange={e => setForm(p => ({ ...p, examined_at: e.target.value }))} />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Medical Officer *</label>
                            <input required className={inputCls} value={form.examined_by} onChange={e => setForm(p => ({ ...p, examined_by: e.target.value }))} placeholder="Dr. Name / Rank" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Hospital / CMH</label>
                            <input className={inputCls} value={form.hospital_name} onChange={e => setForm(p => ({ ...p, hospital_name: e.target.value }))} placeholder="Optional hospital name" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Blood Pressure</label>
                            <input className={inputCls} value={form.blood_pressure} onChange={e => setForm(p => ({ ...p, blood_pressure: e.target.value }))} placeholder="120/80" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Follow-up Date</label>
                            <input type="date" className={inputCls} value={form.follow_up_date} onChange={e => setForm(p => ({ ...p, follow_up_date: e.target.value }))} />
                        </div>
                        <div className="lg:col-span-2">
                            <label className="text-sm font-medium text-foreground">Diagnosis</label>
                            <textarea rows={2} className={inputCls} value={form.diagnosis} onChange={e => setForm(p => ({ ...p, diagnosis: e.target.value }))} placeholder="Describe medical condition..." />
                        </div>
                        <div className="lg:col-span-2">
                            <label className="text-sm font-medium text-foreground">Treatment / Recommendations</label>
                            <textarea rows={2} className={inputCls} value={form.treatment} onChange={e => setForm(p => ({ ...p, treatment: e.target.value }))} placeholder="Prescribed treatment..." />
                        </div>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <Button type="submit" className="bg-accent text-accent-foreground">Save Medical Report</Button>
                        <Button type="button" onClick={() => { setShowForm(false); setEditing(null) }} className="bg-muted text-muted-foreground">Cancel</Button>
                    </div>
                </form>
            )}

            <div className="rounded-lg border border-border overflow-hidden bg-card">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-card-foreground/5 border-b border-border">
                            <tr>
                                {['Personnel', 'Cat.', 'Examined At', 'Fitness', 'Assessment', 'Actions'].map(h => (
                                    <th key={h} className="px-6 py-4 text-left text-sm font-semibold text-foreground">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></td></tr>
                                : records.length === 0 ? <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">No medical history found</td></tr>
                                    : records.map(r => (
                                        <tr key={r.id} className="border-b border-border/50 hover:bg-card-foreground/5 transition">
                                            <td className="px-6 py-4 text-sm text-foreground font-medium">
                                                <div className="flex items-center gap-2">
                                                    <Activity className="w-4 h-4 text-accent" />
                                                    <span>{r.personnel?.first_name} {r.personnel?.last_name}</span>
                                                </div>
                                                <p className="text-[10px] text-muted-foreground ml-6">{r.personnel?.army_number}</p>
                                            </td>
                                            <td className="px-6 py-4 text-sm font-black text-accent">{r.medical_category}</td>
                                            <td className="px-6 py-4 text-sm text-muted-foreground">
                                                {r.examined_at ? new Date(r.examined_at).toLocaleDateString() : '—'}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`px-2 py-1 rounded text-[10px] uppercase font-black border ${r.fitness_status === 'Fit' ? 'bg-green-500/10 text-green-400 border-green-500/30' : 'bg-red-500/10 text-red-500 border-red-500/30'}`}>
                                                    {r.fitness_status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-xs text-muted-foreground max-w-xs truncate">
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-foreground">{r.examined_by}</span>
                                                    <span className="text-[10px] italic">{r.diagnosis || 'Routine checkup'}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                {isAdmin && (
                                                    <div className="flex gap-1">
                                                        <button onClick={() => { setEditing(r); setForm({ ...r, personnel_id: String(r.personnel?.id) } as any); setShowForm(true) }} className="p-1.5 rounded hover:bg-card-foreground/10 text-accent transition" title="Edit">
                                                            <Edit2 className="w-4 h-4" />
                                                        </button>
                                                        <button onClick={() => handleDelete(r.id)} className="p-1.5 rounded hover:bg-red-500/20 text-red-400 transition" title="Delete">
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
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
