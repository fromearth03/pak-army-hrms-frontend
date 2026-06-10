'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, Gavel, Scale, AlertTriangle, Loader2, Calendar, ShieldAlert, CheckCircle2, XCircle, Info } from 'lucide-react'
import api from '@/lib/api'
import { toast } from 'sonner'

interface Disciplinary {
    id: number
    personnel: { id: number; first_name: string; last_name: string; army_number: string }
    date_of_offence: string
    offence_type: string
    description: string
    court_martial: boolean
    verdict: 'Pending' | 'Guilty' | 'Acquitted'
    punishment: string
    punishment_date: string | null
    remarks: string
}

const OFFENCES = ['Absence Without Leave (AWOL)', 'Disobeying Orders', 'Negligence of Duty', 'Misconduct', 'Financial Irregularity', 'Desertion', 'Insubordination', 'Loss of Equipment']
const VERDICTS = ['Pending', 'Guilty', 'Acquitted']

export default function DisciplinaryPage() {
    const { user } = useAuthStore()
    const isAdmin = user?.role?.toLowerCase() === 'admin'
    const [records, setRecords] = useState<Disciplinary[]>([])
    const [activeCases, setActiveCases] = useState<Disciplinary[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)

    // Verdict Dialog State
    const [verdictTarget, setVerdictTarget] = useState<Disciplinary | null>(null)
    const [verdictForm, setVerdictForm] = useState({ verdict: 'Guilty', punishment: '', punishment_date: '', remarks: '' })

    const [personnel, setPersonnel] = useState<Array<{ id: number; first_name: string; last_name: string; army_number: string }>>([])
    const [form, setForm] = useState({
        personnel_id: '',
        date_of_offence: '',
        offence_type: OFFENCES[0],
        description: '',
        court_martial: false,
        verdict: 'Pending',
        remarks: ''
    })

    const load = useCallback(async () => {
        setIsLoading(true)
        try {
            const [allRes, activeRes] = await Promise.all([
                api.get('/api/disciplinary'),
                api.get('/api/disciplinary/active-cases').catch(() => ({ data: { data: [] } }))
            ])
            setRecords(allRes.data.data ?? allRes.data ?? [])
            setActiveCases(activeRes.data.data ?? activeRes.data ?? [])
        } catch { toast.error('Failed to load disciplinary records') }
        finally { setIsLoading(false) }
    }, [])

    useEffect(() => { load() }, [load])

    useEffect(() => {
        api.get('/api/personnel', { params: { per_page: 500 } }).then(res => setPersonnel(res.data.data ?? res.data ?? []))
    }, [])

    const handleDelete = async (id: number) => {
        if (!confirm('Permanently strike this record from the military database?')) return
        try { await api.delete(`/api/disciplinary/${id}`); toast.success('Record expunged'); load() }
        catch { toast.error('Failed to delete') }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            await api.post('/api/disciplinary', form)
            toast.success('Incident logged successfully')
            setShowForm(false)
            setForm({ personnel_id: '', date_of_offence: '', offence_type: OFFENCES[0], description: '', court_martial: false, verdict: 'Pending', remarks: '' })
            load()
        } catch { toast.error('Failed to record incident') }
    }

    const handleReachVerdict = async () => {
        if (!verdictTarget) return
        try {
            const payload = {
                ...verdictTarget,
                ...verdictForm
            }
            await api.put(`/api/disciplinary/${verdictTarget.id}`, payload)
            toast.success('Verdict recorded and finalized')
            setVerdictTarget(null)
            load()
        } catch { toast.error('Failed to update verdict') }
    }

    const inputCls = "w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-accent transition placeholder:text-muted-foreground/50"

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Disciplinary Records</h1>
                    <p className="text-muted-foreground text-sm tracking-wide uppercase font-semibold text-[10px]">Military Conduct & Legal Proceedings Command</p>
                </div>
                {isAdmin && (
                    <Button onClick={() => setShowForm(!showForm)} className="bg-accent hover:bg-accent/90 text-accent-foreground font-black tracking-tighter">
                        <Plus className="w-4 h-4 mr-2" />LOG NEW INCIDENT
                    </Button>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    {showForm && (
                        <form onSubmit={handleSubmit} className="p-8 rounded-2xl bg-card border border-border space-y-6 shadow-2xl border-t-8 border-t-accent animate-in fade-in zoom-in duration-200">
                            <div className="flex items-center justify-between">
                                <h2 className="font-black text-xl text-foreground flex items-center gap-3 uppercase tracking-tighter">
                                    <Gavel className="w-6 h-6 text-accent" /> Incident Registration
                                </h2>
                                <div className="flex items-center gap-2 px-3 py-1 bg-red-500/10 rounded-full border border-red-500/20">
                                    <input type="checkbox" className="w-4 h-4 rounded border-border text-accent focus:ring-accent" checked={form.court_martial} onChange={e => setForm(p => ({ ...p, court_martial: e.target.checked }))} />
                                    <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">Court Martial</span>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-muted-foreground uppercase ml-1">Defendant Personnel *</label>
                                    <select required className={inputCls} value={form.personnel_id} onChange={e => setForm(p => ({ ...p, personnel_id: e.target.value }))}>
                                        <option value="">Select Soldier</option>
                                        {personnel.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.army_number})</option>)}
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-muted-foreground uppercase ml-1">Date of Offence *</label>
                                    <input required type="date" className={inputCls} value={form.date_of_offence} onChange={e => setForm(p => ({ ...p, date_of_offence: e.target.value }))} />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-muted-foreground uppercase ml-1">Offence Categorization *</label>
                                    <select className={inputCls} value={form.offence_type} onChange={e => setForm(p => ({ ...p, offence_type: e.target.value }))}>
                                        {OFFENCES.map(t => <option key={t} value={t}>{t}</option>)}
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-muted-foreground uppercase ml-1">Initial Status</label>
                                    <select className={inputCls} value={form.verdict} onChange={e => setForm(p => ({ ...p, verdict: e.target.value as any }))}>
                                        {VERDICTS.map(s => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </div>
                                <div className="md:col-span-2 space-y-1">
                                    <label className="text-[10px] font-black text-muted-foreground uppercase ml-1">Behavioral Description & Incident Details</label>
                                    <textarea rows={3} className={inputCls} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Provide specific details regarding the violation..." />
                                </div>
                                <div className="md:col-span-2 space-y-1">
                                    <label className="text-[10px] font-black text-muted-foreground uppercase ml-1">Additional Administrative Remarks</label>
                                    <textarea rows={2} className={inputCls} value={form.remarks} onChange={e => setForm(p => ({ ...p, remarks: e.target.value }))} />
                                </div>
                            </div>
                            <div className="flex gap-3 pt-2">
                                <Button type="submit" className="bg-accent text-accent-foreground font-black px-10">AUTHORIZE LOG</Button>
                                <Button type="button" onClick={() => setShowForm(false)} className="bg-muted text-muted-foreground font-bold">CANCEL</Button>
                            </div>
                        </form>
                    )}

                    <div className="rounded-xl border border-border overflow-hidden bg-card shadow-sm border-l-4 border-l-muted">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-card-foreground/5 border-b border-border">
                                    <tr>
                                        {['Personnel', 'Offence', 'Date', 'Verdict', 'Type', 'Actions'].map(h => <th key={h} className="px-6 py-4 text-[10px] font-black uppercase text-muted-foreground tracking-widest">{h}</th>)}
                                    </tr>
                                </thead>
                                <tbody>
                                    {isLoading ? (
                                        <tr><td colSpan={6} className="px-6 py-20 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-accent" /></td></tr>
                                    ) : records.length === 0 ? (
                                        <tr><td colSpan={6} className="px-6 py-12 text-center text-muted-foreground italic">No disciplinary history found in records.</td></tr>
                                    ) : records.map(r => (
                                        <tr key={r.id} className="border-b border-border/50 hover:bg-card-foreground/5 transition group">
                                            <td className="px-6 py-4">
                                                <p className="font-bold text-sm text-foreground">{r.personnel.first_name} {r.personnel.last_name}</p>
                                                <p className="text-[10px] font-mono text-muted-foreground tracking-tighter uppercase">{r.personnel.army_number}</p>
                                            </td>
                                            <td className="px-6 py-4">
                                                <p className="text-xs font-semibold text-foreground">{r.offence_type}</p>
                                                {r.description && <p className="text-[9px] text-muted-foreground truncate max-w-[150px]">{r.description}</p>}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                                                    <Calendar className="w-3 h-3 text-accent" />
                                                    {new Date(r.date_of_offence).toLocaleDateString()}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col gap-1">
                                                    <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase text-center border w-fit ${r.verdict === 'Guilty' ? 'bg-red-500/10 text-red-500 border-red-500/30' :
                                                            r.verdict === 'Acquitted' ? 'bg-green-500/10 text-green-500 border-green-500/30' :
                                                                'bg-yellow-500/10 text-yellow-500 border-yellow-500/30'}`}>
                                                        {r.verdict}
                                                    </span>
                                                    {r.punishment && <span className="text-[9px] font-bold text-red-400 italic">Award: {r.punishment}</span>}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                {r.court_martial ? (
                                                    <span className="flex items-center gap-1 text-[9px] font-black text-red-500 bg-red-500/5 border border-red-500/10 px-1.5 py-0.5 rounded uppercase">
                                                        <ShieldAlert className="w-3 h-3" /> Court Martial
                                                    </span>
                                                ) : (
                                                    <span className="text-[9px] font-bold text-muted-foreground/60 uppercase">Standard</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 relative">
                                                <div className="flex items-center gap-2">
                                                    {r.verdict === 'Pending' && isAdmin && (
                                                        <button onClick={() => {
                                                            setVerdictTarget(r)
                                                            setVerdictForm({ verdict: 'Guilty', punishment: '', punishment_date: new Date().toISOString().split('T')[0], remarks: r.remarks || '' })
                                                        }} className="p-2 rounded bg-accent/5 hover:bg-accent/20 text-accent transition" title="Finalize Case">
                                                            <CheckCircle2 className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                    {isAdmin && (
                                                        <button onClick={() => handleDelete(r.id)} className="p-2 rounded hover:bg-red-500/20 text-red-400 transition" title="Delete">
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <div className="space-y-6">
                    {/* Active Inquiries Report Panel */}
                    <div className="p-8 rounded-2xl bg-card border border-border shadow-md relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none text-red-500"><AlertTriangle className="w-16 h-16" /></div>
                        <h2 className="font-black text-foreground flex items-center gap-3 mb-6 uppercase tracking-widest text-xs border-b border-border pb-3">
                            <Scale className="w-5 h-5 text-accent" /> Active Legal Overview
                        </h2>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/10">
                                <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Total Convictions</p>
                                <p className="text-3xl font-black text-red-500 mt-1">{records.filter(r => r.verdict === 'Guilty').length}</p>
                            </div>
                            <div className="p-4 rounded-xl bg-accent/5 border border-accent/10">
                                <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Pending Inquiries</p>
                                <p className="text-3xl font-black text-accent mt-1">{activeCases.length}</p>
                            </div>
                        </div>
                    </div>

                    <div className="p-8 rounded-2xl bg-card border border-border shadow-md">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="font-black text-foreground flex items-center gap-3 uppercase tracking-widest text-xs border-b border-border pb-3 flex-1">
                                <AlertTriangle className="w-4 h-4 text-red-400" /> Active Proceedings
                            </h2>
                            <span className="text-[9px] font-black bg-red-400 text-white px-2 py-0.5 rounded-full ml-2 shadow-sm">{activeCases.length}</span>
                        </div>

                        {activeCases.length === 0 ? (
                            <div className="text-center py-10 space-y-2 opacity-50">
                                <CheckCircle2 className="w-6 h-6 mx-auto text-green-500" />
                                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tighter">Command Legal Record Clear</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {activeCases.map(c => (
                                    <div key={c.id} className="p-4 rounded-xl bg-card-foreground/5 border-l-4 border-l-accent border-border/50 group hover:border-accent group transition">
                                        <div className="flex justify-between items-start mb-1">
                                            <p className="font-black text-xs text-foreground uppercase tracking-tighter">{c.personnel.last_name}</p>
                                            {c.court_martial && <ShieldAlert className="w-3 h-3 text-red-500" />}
                                        </div>
                                        <p className="text-[9px] font-mono text-muted-foreground">{c.personnel.army_number}</p>
                                        <div className="mt-3 flex items-center justify-between">
                                            <p className="text-[10px] font-bold text-accent uppercase">{c.offence_type.split(' ')[0]}</p>
                                            <p className="text-[9px] text-muted-foreground">{new Date(c.date_of_offence).toLocaleDateString()}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Verdict Modal */}
            {verdictTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="w-full max-w-lg p-8 rounded-2xl bg-card border border-border shadow-2xl space-y-6">
                        <div className="flex justify-between items-center mb-2">
                            <h3 className="text-lg font-black text-foreground uppercase tracking-tighter">Reach Final Verdict</h3>
                            <button onClick={() => setVerdictTarget(null)}><XCircle className="w-5 h-5 text-muted-foreground hover:text-foreground transition" /></button>
                        </div>

                        <div className="p-4 rounded-xl bg-accent/5 border border-border flex gap-4">
                            <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center font-black text-accent">{verdictTarget.personnel.last_name[0]}</div>
                            <div>
                                <p className="text-sm font-black text-foreground uppercase">{verdictTarget.personnel.first_name} {verdictTarget.personnel.last_name}</p>
                                <p className="text-[10px] font-mono text-muted-foreground">{verdictTarget.personnel.army_number} | {verdictTarget.offence_type}</p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-[10px] font-black text-muted-foreground uppercase ml-1">Final Verdict *</label>
                                <select className={inputCls} value={verdictForm.verdict} onChange={e => setVerdictForm(v => ({ ...v, verdict: e.target.value as any }))}>
                                    <option value="Guilty">Guilty</option>
                                    <option value="Acquitted">Acquitted</option>
                                </select>
                            </div>

                            {verdictForm.verdict === 'Guilty' && (
                                <>
                                    <div className="space-y-1 animate-in slide-in-from-top-2">
                                        <label className="text-[10px] font-black text-muted-foreground uppercase ml-1">Punishment Awarded *</label>
                                        <input required className={inputCls} value={verdictForm.punishment} onChange={e => setVerdictForm(v => ({ ...v, punishment: e.target.value }))} placeholder="e.g. 14 Days Rigorous Imprisonment" />
                                    </div>
                                    <div className="space-y-1 animate-in slide-in-from-top-2">
                                        <label className="text-[10px] font-black text-muted-foreground uppercase ml-1">Date of Award</label>
                                        <input required type="date" className={inputCls} value={verdictForm.punishment_date} onChange={e => setVerdictForm(v => ({ ...v, punishment_date: e.target.value }))} />
                                    </div>
                                </>
                            )}

                            <div className="space-y-1">
                                <label className="text-[10px] font-black text-muted-foreground uppercase ml-1">Final Closing Remarks</label>
                                <textarea rows={2} className={inputCls} value={verdictForm.remarks} onChange={e => setVerdictForm(v => ({ ...v, remarks: e.target.value }))} placeholder="Legal justification or additional context..." />
                            </div>
                        </div>

                        <div className="flex gap-3 pt-4">
                            <Button onClick={handleReachVerdict} className="bg-accent text-accent-foreground font-black flex-1 shadow-lg shadow-accent/20">FINALIZE PROCEEDINGS</Button>
                            <Button onClick={() => setVerdictTarget(null)} variant="outline" className="font-bold flex-1">CANCEL</Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
