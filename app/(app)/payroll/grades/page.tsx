'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, Edit2, Scale, Loader2, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import api from '@/lib/api'
import { toast } from 'sonner'

interface PayrollGrade {
    id: number
    rank_id: number
    rank?: { name: string }
    basic_pay: number
    ration_allowance: number
    transport_allowance: number
    house_rent_allowance: number
    medical_allowance: number
    field_allowance: number
    dearness_allowance: number
}

export default function PayrollGradesPage() {
    const { user } = useAuthStore()
    const isAdmin = user?.role?.toLowerCase() === 'admin'

    const [grades, setGrades] = useState<PayrollGrade[]>([])
    const [ranks, setRanks] = useState<Array<{ id: number; name: string }>>([])
    const [isLoading, setIsLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [editing, setEditing] = useState<PayrollGrade | null>(null)
    const [form, setForm] = useState({
        rank_id: '',
        basic_pay: '',
        ration_allowance: '',
        transport_allowance: '',
        house_rent_allowance: '',
        medical_allowance: '',
        field_allowance: '',
        dearness_allowance: ''
    })

    const load = useCallback(async () => {
        setIsLoading(true)
        // Load Ranks
        api.get('/api/ranks')
            .then(res => {
                const data = res.data.data ?? res.data ?? []
                console.log('Ranks API Response:', data)
                setRanks(data)
            })
            .catch(err => {
                console.error('Ranks Load Failed:', err)
                toast.error('Failed to load ranks')
            })

        // Load Grades
        api.get('/api/payroll-grades')
            .then(res => setGrades(res.data.data ?? res.data ?? []))
            .catch(() => setGrades([]))
            .finally(() => setIsLoading(false))
    }, [])

    useEffect(() => { load() }, [load])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            const payload = {
                rank_id: Number(form.rank_id),
                basic_pay: Number(form.basic_pay),
                ration_allowance: Number(form.ration_allowance),
                transport_allowance: Number(form.transport_allowance),
                house_rent_allowance: Number(form.house_rent_allowance),
                medical_allowance: Number(form.medical_allowance),
                field_allowance: Number(form.field_allowance),
                dearness_allowance: Number(form.dearness_allowance)
            }
            if (editing) {
                await api.put(`/api/payroll-grades/${editing.id}`, payload)
                toast.success('Grade updated')
            } else {
                await api.post('/api/payroll-grades', payload)
                toast.success('Grade created')
            }
            setShowForm(false)
            setEditing(null)
            load()
        } catch { toast.error('Failed to save grade') }
    }

    const handleDelete = async (id: number) => {
        if (!confirm('Delete this salary grade?')) return
        try {
            await api.delete(`/api/payroll-grades/${id}`)
            toast.success('Grade deleted')
            load()
        } catch { toast.error('Failed to delete') }
    }

    const inputCls = "w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-accent"

    const calculateTotal = (f: typeof form) => {
        return Number(f.basic_pay || 0) +
            Number(f.ration_allowance || 0) +
            Number(f.transport_allowance || 0) +
            Number(f.house_rent_allowance || 0) +
            Number(f.medical_allowance || 0) +
            Number(f.field_allowance || 0) +
            Number(f.dearness_allowance || 0)
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Link href="/payroll">
                        <Button variant="ghost" size="icon" className="rounded-full">
                            <ArrowLeft className="w-5 h-5" />
                        </Button>
                    </Link>
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">Salary Grades</h1>
                        <p className="text-muted-foreground text-sm">Official rank-based pay scales and allowances</p>
                    </div>
                </div>
                {isAdmin && (
                    <Button onClick={() => {
                        setEditing(null);
                        setForm({
                            rank_id: '', basic_pay: '', ration_allowance: '', transport_allowance: '',
                            house_rent_allowance: '', medical_allowance: '', field_allowance: '', dearness_allowance: ''
                        });
                        setShowForm(true)
                    }} className="bg-accent hover:bg-accent/90 text-accent-foreground">
                        <Plus className="w-4 h-4 mr-2" />Add Grade
                    </Button>
                )}
            </div>

            {showForm && (
                <form onSubmit={handleSubmit} className="p-6 rounded-xl bg-card border border-border space-y-4 shadow-xl border-t-4 border-t-accent">
                    <div className="flex justify-between items-center">
                        <h2 className="font-bold text-lg flex items-center gap-2 text-foreground">
                            <Scale className="w-5 h-5 text-accent" />
                            {editing ? 'Modify Scale' : 'Define New Scale'}
                        </h2>
                        <div className="text-right">
                            <p className="text-[10px] uppercase font-bold text-muted-foreground">Estimated Total</p>
                            <p className="text-xl font-black text-accent">Rs. {calculateTotal(form).toLocaleString()}</p>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="md:col-span-2">
                            <label className="text-sm font-medium text-foreground">Army Rank *</label>
                            <select required className={inputCls} value={form.rank_id} onChange={e => setForm(p => ({ ...p, rank_id: e.target.value }))}>
                                <option value="">Select Rank</option>
                                {ranks.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                            </select>
                        </div>
                        <div className="md:col-span-2">
                            <label className="text-sm font-medium text-foreground">Basic Pay (Rs.) *</label>
                            <input required type="number" className={inputCls} value={form.basic_pay} onChange={e => setForm(p => ({ ...p, basic_pay: e.target.value }))} placeholder="0.00" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground text-[10px] uppercase font-bold text-blue-400">Ration</label>
                            <input type="number" className={inputCls} value={form.ration_allowance} onChange={e => setForm(p => ({ ...p, ration_allowance: e.target.value }))} placeholder="0" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground text-[10px] uppercase font-bold text-blue-400">Transport</label>
                            <input type="number" className={inputCls} value={form.transport_allowance} onChange={e => setForm(p => ({ ...p, transport_allowance: e.target.value }))} placeholder="0" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground text-[10px] uppercase font-bold text-blue-400">House Rent</label>
                            <input type="number" className={inputCls} value={form.house_rent_allowance} onChange={e => setForm(p => ({ ...p, house_rent_allowance: e.target.value }))} placeholder="0" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground text-[10px] uppercase font-bold text-blue-400">Medical</label>
                            <input type="number" className={inputCls} value={form.medical_allowance} onChange={e => setForm(p => ({ ...p, medical_allowance: e.target.value }))} placeholder="0" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground text-[10px] uppercase font-bold text-blue-400">Field</label>
                            <input type="number" className={inputCls} value={form.field_allowance} onChange={e => setForm(p => ({ ...p, field_allowance: e.target.value }))} placeholder="0" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground text-[10px] uppercase font-bold text-blue-400">Dearness</label>
                            <input type="number" className={inputCls} value={form.dearness_allowance} onChange={e => setForm(p => ({ ...p, dearness_allowance: e.target.value }))} placeholder="0" />
                        </div>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <Button type="submit" className="bg-accent text-accent-foreground">Save scale</Button>
                        <Button type="button" onClick={() => setShowForm(false)} className="bg-muted text-muted-foreground">Cancel</Button>
                    </div>
                </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {isLoading ? (
                    <div className="col-span-full flex justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-accent" />
                    </div>
                ) : grades.length === 0 ? (
                    <div className="col-span-full text-center py-12 text-muted-foreground border-2 border-dashed border-border rounded-xl">
                        <Scale className="w-12 h-12 mx-auto mb-2 opacity-20" />
                        <p>No pay grades defined for ranks</p>
                    </div>
                ) : (
                    grades.map(g => {
                        const total = (Number(g.basic_pay) || 0) + (Number(g.ration_allowance) || 0) + (Number(g.transport_allowance) || 0) + (Number(g.house_rent_allowance) || 0) + (Number(g.medical_allowance) || 0) + (Number(g.field_allowance) || 0) + (Number(g.dearness_allowance) || 0);
                        return (
                            <div key={g.id} className="p-6 rounded-xl bg-card border border-border hover:border-accent transition-colors relative group shadow-sm border-l-4 border-l-accent text-foreground">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="space-y-1">
                                        <h3 className="text-xl font-bold text-foreground">{g.rank?.name || 'Rank Undefined'}</h3>
                                        <p className="text-[10px] text-accent font-black uppercase tracking-wider">Salary Grade</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[10px] uppercase font-bold text-muted-foreground">Monthly Total</p>
                                        <p className="text-lg font-black text-foreground">Rs. {total.toLocaleString()}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div className="p-2 rounded bg-card-foreground/5 border border-border/50">
                                        <span className="block text-[10px] text-muted-foreground uppercase font-bold">Basic</span>
                                        <span className="text-xs font-bold text-foreground">Rs. {Number(g.basic_pay || 0).toLocaleString()}</span>
                                    </div>
                                    <div className="p-2 rounded bg-card-foreground/5 border border-border/50">
                                        <span className="block text-[10px] text-muted-foreground uppercase font-bold">Allowances</span>
                                        <span className="text-xs font-bold text-green-400">Rs. {(total - (Number(g.basic_pay) || 0)).toLocaleString()}</span>
                                    </div>
                                </div>

                                {isAdmin && (
                                    <div className="absolute top-4 left-1/2 -translate-x-1/2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => {
                                            setEditing(g);
                                            setForm({
                                                rank_id: g.rank_id.toString(),
                                                basic_pay: g.basic_pay.toString(),
                                                ration_allowance: g.ration_allowance.toString(),
                                                transport_allowance: g.transport_allowance.toString(),
                                                house_rent_allowance: g.house_rent_allowance.toString(),
                                                medical_allowance: g.medical_allowance.toString(),
                                                field_allowance: g.field_allowance.toString(),
                                                dearness_allowance: g.dearness_allowance.toString()
                                            });
                                            setShowForm(true);
                                        }} className="p-2 rounded-full bg-accent text-accent-foreground shadow-lg">
                                            <Edit2 className="w-3.5 h-3.5" />
                                        </button>
                                        <button onClick={() => handleDelete(g.id)} className="p-2 rounded-full bg-red-500 text-white shadow-lg">
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        )
                    })
                )}
            </div>
        </div>
    )
}
