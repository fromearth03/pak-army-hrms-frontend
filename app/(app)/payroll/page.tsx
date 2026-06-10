'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Plus, Check, Banknote, Loader2, ArrowLeft, Scale, Calculator } from 'lucide-react'
import Link from 'next/link'
import api from '@/lib/api'
import { toast } from 'sonner'

interface PayrollRecord {
    id: number
    personnel?: { id: number; first_name: string; last_name: string; army_number?: string }
    personnel_id?: number
    month: number
    year: number
    basic_pay?: string | number
    basic_salary?: string | number
    total_allowances?: string | number
    allowances?: string | number
    deductions?: string | number
    net_pay?: string | number
    net_salary?: string | number
    payment_status?: string
    status?: string
}

interface PayrollSummary {
    total_payout: number
    total_allowances: number
    total_deductions: number
    record_count: number
}

export default function PayrollPage() {
    const { user } = useAuthStore()
    const isAdmin = user?.role?.toLowerCase() === 'admin'
    const [records, setRecords] = useState<PayrollRecord[]>([])
    const [summary, setSummary] = useState<PayrollSummary | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [params, setParams] = useState({
        month: new Date().getMonth() + 1,
        year: new Date().getFullYear(),
        status: '',
    })

    const [showManualForm, setShowManualForm] = useState(false)
    const [personnel, setPersonnel] = useState<Array<{ id: number; first_name: string; last_name: string; army_number: string }>>([])
    const [manualForm, setManualForm] = useState({
        personnel_id: '',
        month: new Date().getMonth() + 1,
        year: new Date().getFullYear(),
        basic_pay: '',
        total_allowances: '',
        deductions: ''
    })

    const load = useCallback(async () => {
        setIsLoading(true)
        try {
            const [recordsRes, personnelRes] = await Promise.all([
                api.get('/api/payroll', { params }),
                api.get('/api/personnel')
            ])
            const data = recordsRes.data.data ?? recordsRes.data ?? []
            setRecords(data)

            // Calculate summary locally for perfect accuracy
            const calc = data.reduce((acc: any, r: any) => {
                const basic = Number(r.basic_pay || r.basic_salary || 0)
                const allow = Number(r.total_allowances || r.allowances || 0)
                const deduct = Number(r.deductions || 0)
                return {
                    total_payout: acc.total_payout + (basic + allow - deduct),
                    total_allowances: acc.total_allowances + allow,
                    total_deductions: acc.total_deductions + deduct
                }
            }, { total_payout: 0, total_allowances: 0, total_deductions: 0 })
            setSummary(calc)

            setPersonnel(personnelRes.data.data ?? personnelRes.data ?? [])
        } catch { }
        setIsLoading(false)
    }, [params])

    useEffect(() => { load() }, [load])

    const handleGenerate = async () => {
        if (!confirm(`Generate payroll for ${params.month}/${params.year}?`)) return
        try {
            await api.post('/api/payroll/generate', params)
            toast.success('Payroll generated successfully')
            load()
        } catch { toast.error('Generation failed') }
    }

    const handleManualSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            const basic = Number(manualForm.basic_pay)
            const allow = Number(manualForm.total_allowances)
            const deduct = Number(manualForm.deductions)
            const payload = {
                personnel_id: manualForm.personnel_id,
                month: manualForm.month,
                year: manualForm.year,
                basic_pay: basic,
                total_allowances: allow,
                deductions: deduct,
                net_pay: basic + allow - deduct,
                payment_status: 'Pending'
            }
            await api.post('/api/payroll', payload)
            toast.success('Manual entry added')
            setShowManualForm(false)
            load()
        } catch { toast.error('Failed to add entry') }
    }

    const handleMarkPaid = async (payroll: PayrollRecord) => {
        try {
            // STRIPPING: Sending only essential fields to prevent backend confusion
            // Do NOT send the nested 'personnel' object
            const payload = {
                personnel_id: payroll.personnel_id || payroll.personnel?.id,
                month: payroll.month,
                year: payroll.year,
                basic_pay: payroll.basic_pay || payroll.basic_salary,
                total_allowances: payroll.total_allowances || payroll.allowances,
                deductions: payroll.deductions,
                net_pay: payroll.net_pay || payroll.net_salary,
                payment_status: 'Paid',
                status: 'Paid'
            }

            console.log('CLEAN PAYROLL PAYLOAD:', payload)

            await api.put(`/api/payroll/${payroll.id}`, payload)
            toast.success('Marked as paid')
            load()
        } catch {
            toast.error('Update failed')
        }
    }

    const inputCls = "px-4 py-2 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-accent"

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Payroll Management</h1>
                    <p className="text-muted-foreground text-sm">Monthly salary distribution and records</p>
                </div>
                <div className="flex gap-3">
                    <Link href="/payroll/grades">
                        <Button variant="outline" className="bg-card border-border hover:bg-card-foreground/5">
                            <Scale className="w-4 h-4 mr-2" />Grades
                        </Button>
                    </Link>
                    {isAdmin && (
                        <>
                            <Button onClick={() => setShowManualForm(!showManualForm)} variant="outline" className="bg-card border-border hover:bg-card-foreground/5">
                                <Plus className="w-4 h-4 mr-2" />Add Entry
                            </Button>
                            <Button onClick={handleGenerate} className="bg-accent hover:bg-accent/90 text-accent-foreground shadow-lg shadow-accent/20">
                                <Check className="w-4 h-4 mr-2" />Generate All
                            </Button>
                        </>
                    )}
                </div>
            </div>
            {/* MANUAL ENTRY FORM */}
            {showManualForm && (
                <form onSubmit={handleManualSubmit} className="p-6 rounded-xl bg-card border border-border space-y-4 shadow-xl border-t-4 border-t-accent animate-in fade-in slide-in-from-top-4">
                    <h2 className="font-bold text-lg flex items-center gap-2 text-accent">
                        <Banknote className="w-5 h-5" />
                        New Manual Payroll Entry
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                            <label className="text-sm font-medium text-foreground">Personnel *</label>
                            <select required className={inputCls + " w-full mt-1"} value={manualForm.personnel_id} onChange={e => setManualForm(p => ({ ...p, personnel_id: e.target.value }))}>
                                <option value="">Select Soldier</option>
                                {personnel.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.army_number})</option>)}
                            </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="text-sm font-medium text-foreground">Month *</label>
                                <select className={inputCls + " w-full mt-1"} value={manualForm.month} onChange={e => setManualForm(p => ({ ...p, month: Number(e.target.value) }))}>
                                    {Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{new Date(0, i).toLocaleString('default', { month: 'long' })}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-foreground">Year *</label>
                                <select className={inputCls + " w-full mt-1"} value={manualForm.year} onChange={e => setManualForm(p => ({ ...p, year: Number(e.target.value) }))}>
                                    {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                                </select>
                            </div>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Basic Pay (Rs.) *</label>
                            <input required type="number" className={inputCls + " w-full mt-1"} value={manualForm.basic_pay} onChange={e => setManualForm(p => ({ ...p, basic_pay: e.target.value }))} placeholder="0.00" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Total Allowances (Rs.)</label>
                            <input type="number" className={inputCls + " w-full mt-1"} value={manualForm.total_allowances} onChange={e => setManualForm(p => ({ ...p, total_allowances: e.target.value }))} placeholder="0.00" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Total Deductions (Rs.)</label>
                            <input type="number" className={inputCls + " w-full mt-1"} value={manualForm.deductions} onChange={e => setManualForm(p => ({ ...p, deductions: e.target.value }))} placeholder="0.00" />
                        </div>
                        <div className="flex items-end">
                            <div className="p-2 rounded bg-accent/5 border border-accent/20 w-full text-center">
                                <p className="text-[10px] text-muted-foreground uppercase font-bold">Estimated Net Pay</p>
                                <p className="text-lg font-black text-accent">Rs. {(Number(manualForm.basic_pay) + Number(manualForm.total_allowances) - Number(manualForm.deductions)).toLocaleString()}</p>
                            </div>
                        </div>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <Button type="submit" className="bg-accent text-accent-foreground">Save Entry</Button>
                        <Button type="button" onClick={() => setShowManualForm(false)} className="bg-muted text-muted-foreground">Cancel</Button>
                    </div>
                </form>
            )}

            {/* FILTERS BAR */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-xl bg-card border border-border shadow-sm">
                <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase px-1">Month</label>
                    <select className={inputCls} value={params.month} onChange={e => setParams(p => ({ ...p, month: Number(e.target.value) }))}>
                        {Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{new Date(0, i).toLocaleString('default', { month: 'long' })}</option>)}
                    </select>
                </div>
                <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase px-1">Year</label>
                    <select className={inputCls} value={params.year} onChange={e => setParams(p => ({ ...p, year: Number(e.target.value) }))}>
                        {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                </div>
                <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase px-1">Status</label>
                    <select className={inputCls} value={params.status} onChange={e => setParams(p => ({ ...p, status: e.target.value }))}>
                        <option value="">All Status</option>
                        <option value="Paid">Paid</option>
                        <option value="Pending">Pending</option>
                    </select>
                </div>
                <div className="flex items-end">
                    <div className="p-2.5 rounded-lg bg-accent/5 border border-accent/20 w-full flex justify-between items-center">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase">Records</span>
                        <span className="font-black text-accent">{records.length}</span>
                    </div>
                </div>
            </div>

            {/* SUMMARY CARDS */}
            {summary && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-6 rounded-2xl bg-accent text-accent-foreground shadow-xl">
                        <p className="text-[10px] font-bold uppercase opacity-80">Total Monthly Payout</p>
                        <p className="text-3xl font-black mt-1">Rs. {Number(summary.total_payout || 0).toLocaleString()}</p>
                    </div>
                    <div className="p-6 rounded-2xl bg-card border border-border">
                        <p className="text-[10px] font-bold uppercase text-muted-foreground">Total Allowances</p>
                        <p className="text-2xl font-bold mt-1 text-green-500">+Rs. {Number(summary.total_allowances || 0).toLocaleString()}</p>
                    </div>
                    <div className="p-6 rounded-2xl bg-card border border-border">
                        <p className="text-[10px] font-bold uppercase text-muted-foreground">Total Deductions</p>
                        <p className="text-2xl font-bold mt-1 text-red-500">-Rs. {Number(summary.total_deductions || 0).toLocaleString()}</p>
                    </div>
                </div>
            )}

            <div className="rounded-lg border border-border overflow-hidden bg-card">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-card-foreground/5 border-b border-border">
                            <tr>
                                {['Personnel', 'Basic', 'Allowances', 'Deductions', 'Net Pay', 'Status', 'Actions'].map(h => (
                                    <th key={h} className="px-6 py-4 text-left text-sm font-semibold text-foreground">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? <tr><td colSpan={7} className="px-6 py-8 text-center text-muted-foreground"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></td></tr>
                                : records.length === 0 ? <tr><td colSpan={7} className="px-6 py-8 text-center text-muted-foreground">No records found</td></tr>
                                    : records.map(r => {
                                        const basic = Number(r.basic_pay || r.basic_salary || 0);
                                        const allow = Number(r.total_allowances || r.allowances || 0);
                                        const deduct = Number(r.deductions || 0);
                                        const net = Number(r.net_pay || r.net_salary || (basic + allow - deduct));
                                        const rawStatus = r.payment_status || r.status || 'Pending';
                                        const status = rawStatus.toLowerCase();

                                        return (
                                            <tr key={r.id} className="border-b border-border/50 hover:bg-card-foreground/5 transition">
                                                <td className="px-6 py-4 text-sm text-foreground font-medium">{r.personnel ? `${r.personnel.first_name} ${r.personnel.last_name}` : '—'}</td>
                                                <td className="px-6 py-4 text-sm text-muted-foreground">Rs. {basic.toLocaleString()}</td>
                                                <td className="px-6 py-4 text-sm text-green-400">+Rs. {allow.toLocaleString()}</td>
                                                <td className="px-6 py-4 text-sm text-red-400">-Rs. {deduct.toLocaleString()}</td>
                                                <td className="px-6 py-4 text-sm font-bold text-foreground">Rs. {net.toLocaleString()}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-3 py-1 rounded text-xs font-medium border ${status === 'paid' ? 'bg-green-500/10 text-green-400 border-green-500/30' : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30'} capitalize`}>
                                                        {rawStatus}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2">
                                                        {isAdmin && status !== 'paid' && (
                                                            <button onClick={() => handleMarkPaid(r)} className="p-2 rounded bg-green-500/10 hover:bg-green-500/20 text-green-400 border border-green-500/30 transition shadow-sm" title="Mark Paid">
                                                                <Check className="w-4 h-4" />
                                                            </button>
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
