'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Plus, CheckCircle, XCircle, Trash2, Calendar, LayoutList, Loader2, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import api from '@/lib/api'
import { toast } from 'sonner'

interface LeaveRecord {
    id: number
    personnel?: { id: number; first_name: string; last_name: string }
    personnel_id?: number
    leave_type: string
    start_date: string
    end_date: string
    status: string
    leave_status?: string
    reason?: string
}

export default function LeavesPage() {
    const { user } = useAuthStore()
    const isAdmin = user?.role?.toLowerCase() === 'admin'

    const [leaves, setLeaves] = useState<LeaveRecord[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [personnel, setPersonnel] = useState<Array<{ id: number; first_name: string; last_name: string; army_number: string }>>([])
    const [form, setForm] = useState({ personnel_id: '', leave_type: 'Annual', start_date: '', end_date: '', reason: '' })

    const load = useCallback(async () => {
        setIsLoading(true)
        try {
            const [leavesRes, personnelRes] = await Promise.all([
                api.get('/api/leaves'),
                api.get('/api/personnel')
            ])
            const data = leavesRes.data.data ?? leavesRes.data ?? []
            setLeaves(data)
            setPersonnel(personnelRes.data.data ?? personnelRes.data ?? [])
        } catch {
            toast.error('Failed to load leaves')
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => { load() }, [load])

    const handleApprove = async (leave: LeaveRecord) => {
        try {
            // STRIPPING: Only send what the backend strictly needs for status update
            // Do NOT send the nested 'personnel' object
            const payload = {
                personnel_id: leave.personnel_id || leave.personnel?.id,
                leave_type: leave.leave_type,
                start_date: leave.start_date,
                end_date: leave.end_date,
                status: 'Approved',
                leave_status: 'Approved',
                approval_status: 'Approved'
            }

            console.log('CLEAN PAYLOAD:', payload)

            const res = await api.put(`/api/leaves/${leave.id}`, payload)
            toast.success('Leave approved successfully')
            load()
        } catch (error) {
            toast.error('Failed to update status')
        }
    }

    const handleReject = async (leave: LeaveRecord) => {
        try {
            const payload = {
                personnel_id: leave.personnel_id || leave.personnel?.id,
                leave_type: leave.leave_type,
                start_date: leave.start_date,
                end_date: leave.end_date,
                status: 'Rejected',
                leave_status: 'Rejected',
                approval_status: 'Rejected'
            }
            await api.put(`/api/leaves/${leave.id}`, payload)
            toast.error('Leave rejected')
            load()
        } catch { toast.error('Failed to update status') }
    }

    const handleDelete = async (id: number) => {
        if (!confirm('Permanently delete this leave record?')) return
        try {
            await api.delete(`/api/leaves/${id}`)
            toast.success('Record deleted')
            load()
        } catch { toast.error('Delete failed') }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            await api.post('/api/leaves', { ...form, status: 'Pending' })
            toast.success('Leave application submitted')
            setShowForm(false)
            load()
        } catch { toast.error('Submission failed') }
    }

    const statusColor = (status: string = '') => {
        const s = status?.toLowerCase() || ''
        if (s === 'approved') return 'bg-green-500/10 text-green-400 border-green-500/30'
        if (s === 'rejected') return 'bg-red-500/10 text-red-500 border-red-500/30'
        return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30'
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Leave Management</h1>
                    <p className="text-muted-foreground text-sm">Track and approve personnel leave applications</p>
                </div>
                <Button onClick={() => setShowForm(!showForm)} className="bg-accent hover:bg-accent/90 text-accent-foreground">
                    <Plus className="w-4 h-4 mr-2" />New Leave
                </Button>
            </div>

            {showForm && (
                <form onSubmit={handleSubmit} className="p-6 rounded-xl bg-card border border-border space-y-4 shadow-xl border-t-4 border-t-accent">
                    <h2 className="font-bold text-lg flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-accent" />
                        Apply for Leave
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div>
                            <label className="text-sm font-medium text-foreground">Personnel *</label>
                            <select required className="w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground" value={form.personnel_id} onChange={e => setForm(p => ({ ...p, personnel_id: e.target.value }))}>
                                <option value="">Select Soldier</option>
                                {personnel.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.army_number})</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Type</label>
                            <select className="w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground" value={form.leave_type} onChange={e => setForm(p => ({ ...p, leave_type: e.target.value }))}>
                                {['Annual', 'Sick', 'Casual', 'Study', 'Emergency'].map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Start Date *</label>
                            <input required type="date" className="w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground" value={form.start_date} onChange={e => setForm(p => ({ ...p, start_date: e.target.value }))} />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">End Date *</label>
                            <input required type="date" className="w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground" value={form.end_date} onChange={e => setForm(p => ({ ...p, end_date: e.target.value }))} />
                        </div>
                        <div className="lg:col-span-4">
                            <label className="text-sm font-medium text-foreground">Reason / Remarks</label>
                            <input className="w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground" value={form.reason} onChange={e => setForm(p => ({ ...p, reason: e.target.value }))} placeholder="Optional reason for leave..." />
                        </div>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <Button type="submit" className="bg-accent text-accent-foreground">Submit Application</Button>
                        <Button type="button" onClick={() => setShowForm(false)} className="bg-muted text-muted-foreground">Cancel</Button>
                    </div>
                </form>
            )}

            <div className="rounded-lg border border-border overflow-hidden bg-card">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-card-foreground/5 border-b border-border">
                            <tr>
                                {['Personnel', 'Type', 'Start', 'End', 'Status', 'Actions'].map(h => <th key={h} className="px-6 py-4 text-left text-sm font-semibold text-foreground">{h}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></td></tr>
                                : leaves.length === 0 ? <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">No leaves found</td></tr>
                                    : leaves.map(l => {
                                        const rawStatus = l.status || l.leave_status || 'Pending'
                                        const status = rawStatus.toLowerCase()
                                        return (
                                            <tr key={l.id} className="border-b border-border/50 hover:bg-card-foreground/5 transition">
                                                <td className="px-6 py-4 text-sm text-foreground font-medium">{l.personnel ? `${l.personnel.first_name} ${l.personnel.last_name}` : '—'}</td>
                                                <td className="px-6 py-4 text-sm text-muted-foreground">{l.leave_type}</td>
                                                <td className="px-6 py-4 text-sm text-muted-foreground">{l.start_date}</td>
                                                <td className="px-6 py-4 text-sm text-muted-foreground">{l.end_date}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-3 py-1 rounded text-xs font-medium border ${statusColor(status)} capitalize`}>
                                                        {rawStatus}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2">
                                                        {isAdmin && status === 'pending' && (
                                                            <>
                                                                <button onClick={() => handleApprove(l)} className="flex items-center gap-1 px-3 py-1 rounded bg-green-500/10 hover:bg-green-500/20 text-green-400 border border-green-500/30 transition shadow-sm" title="Approve">
                                                                    <CheckCircle className="w-3.5 h-3.5" /><span className="text-[10px] font-black uppercase">Approve</span>
                                                                </button>
                                                                <button onClick={() => handleReject(l)} className="flex items-center gap-1 px-3 py-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 transition shadow-sm" title="Reject">
                                                                    <XCircle className="w-3.5 h-3.5" /><span className="text-[10px] font-black uppercase">Reject</span>
                                                                </button>
                                                            </>
                                                        )}
                                                        {isAdmin && (
                                                            <button onClick={() => handleDelete(l.id)} className="p-2 rounded hover:bg-red-500/20 text-red-400 opacity-50 hover:opacity-100 transition" title="Delete">
                                                                <Trash2 className="w-4 h-4" />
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
