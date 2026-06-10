'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, Edit2, Shield, Users, Calendar, MapPin, Loader2, ChevronDown, ChevronUp, UserMinus, Activity } from 'lucide-react'
import api from '@/lib/api'
import { toast } from 'sonner'

interface Operation {
    id: number
    name: string
    type: string
    location: string
    start_date: string
    end_date: string | null
    status: string
    description: string
    deployments?: Deployment[]
}

interface Deployment {
    id: number
    personnel: { id: number; first_name: string; last_name: string; army_number: string }
    start_date: string
    end_date: string | null
    role: string
}

const OP_TYPES = ['Counter-Terrorism', 'Border Security', 'UN Peacekeeping', 'Internal Security', 'Natural Disaster Relief', 'Training Exercise', 'Foreign Deployment']

export default function OperationsPage() {
    const { user } = useAuthStore()
    const isAdmin = user?.role?.toLowerCase() === 'admin'
    const [operations, setOperations] = useState<Operation[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [expandedOpId, setExpandedOpId] = useState<number | null>(null)
    const [isDetailLoading, setIsDetailLoading] = useState(false)

    const [showForm, setShowForm] = useState(false)
    const [showDeployForm, setShowDeployForm] = useState<number | null>(null)

    const [personnel, setPersonnel] = useState<Array<{ id: number; first_name: string; last_name: string; army_number: string }>>([])
    const [form, setForm] = useState({ name: '', type: OP_TYPES[0], location: '', start_date: '', description: '', status: 'Active' })
    const [deployForm, setDeployForm] = useState({ personnel_id: '', role: '', start_date: new Date().toISOString().split('T')[0] })

    const load = useCallback(async () => {
        setIsLoading(true)
        try {
            const res = await api.get('/api/operations')
            setOperations(res.data.data ?? res.data ?? [])
        } catch { toast.error('Failed to load operations') }
        finally { setIsLoading(false) }
    }, [])

    useEffect(() => { load() }, [load])

    useEffect(() => {
        api.get('/api/personnel', { params: { per_page: 500 } }).then(res => setPersonnel(res.data.data ?? res.data ?? []))
    }, [])

    const fetchOpDetails = async (id: number) => {
        if (expandedOpId === id) {
            setExpandedOpId(null)
            return
        }

        setIsDetailLoading(true)
        setExpandedOpId(id)
        try {
            const res = await api.get(`/api/operations/${id}`)
            const detail = res.data.data ?? res.data

            // Map potential variations in relationship names and date fields based on DB schema
            const rawList = detail.personnel_operations ?? detail.deployments ?? []
            const mappedDeployments = (Array.isArray(rawList) ? rawList : []).map((d: any) => ({
                ...d,
                start_date: d.start_date ?? d.joined_at ?? d.created_at,
                end_date: d.end_date ?? d.left_at,
                role: d.role ? String(d.role) : 'Personnel'
            }))

            setOperations(prev => prev.map(op => op.id === id ? { ...op, deployments: mappedDeployments } : op))
        } catch {
            toast.error('Failed to fetch tactical roster')
            setExpandedOpId(null)
        } finally {
            setIsDetailLoading(false)
        }
    }

    const handleDelete = async (id: number) => {
        if (!confirm('Permanently decommission this operation?')) return
        try { await api.delete(`/api/operations/${id}`); toast.success('Operation removed'); load() }
        catch { toast.error('Failed to delete') }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            await api.post('/api/operations', form)
            toast.success('New operational theatre created')
            setShowForm(false)
            load()
        } catch { toast.error('Failed to launch operation') }
    }

    const handleDeploy = async (opId: number) => {
        try {
            await api.post(`/api/operations/${opId}/deploy`, deployForm)
            toast.success('Personnel deployed to mission')
            setShowDeployForm(null)
            // Refresh details
            const res = await api.get(`/api/operations/${opId}`)
            const detail = res.data.data ?? res.data
            setOperations(prev => prev.map(op => op.id === opId ? { ...op, deployments: detail.deployments ?? [] } : op))
        } catch { toast.error('Failed to deploy') }
    }

    const handleEndDeployment = async (opId: number, deploymentId: number) => {
        if (!confirm('End this personnel deployment?')) return
        try {
            await api.put(`/api/operations/deployment/${deploymentId}/end`, { end_date: new Date().toISOString().split('T')[0] })
            toast.success('Deployment terminated')
            // Refresh details
            const res = await api.get(`/api/operations/${opId}`)
            const detail = res.data.data ?? res.data
            setOperations(prev => prev.map(op => op.id === opId ? { ...op, deployments: detail.deployments ?? [] } : op))
        } catch { toast.error('Failed to end deployment') }
    }

    const inputCls = "w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-accent transition"

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Operations & Deployments</h1>
                    <p className="text-muted-foreground text-sm">Strategic mission management and personnel theatre tracking</p>
                </div>
                {isAdmin && (
                    <Button onClick={() => setShowForm(!showForm)} className="bg-accent hover:bg-accent/90 text-accent-foreground shadow-lg shadow-accent/20 font-bold">
                        <Plus className="w-4 h-4 mr-2" />Commence Mission
                    </Button>
                )}
            </div>

            {showForm && (
                <form onSubmit={handleSubmit} className="p-6 rounded-xl bg-card border border-border space-y-4 shadow-xl border-t-4 border-t-accent animate-in fade-in slide-in-from-top-4">
                    <h2 className="font-bold text-lg flex items-center gap-2 text-accent uppercase tracking-tight">
                        <Shield className="w-5 h-5" /> Launch New Theatre of Operations
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="lg:col-span-2">
                            <label className="text-[10px] font-bold text-muted-foreground uppercase ml-1 block mb-1">Operation Name *</label>
                            <input required className={inputCls} value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Zarb-e-Azb / Al-Meezan" />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold text-muted-foreground uppercase ml-1 block mb-1">Mission Type *</label>
                            <select className={inputCls} value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}>
                                {OP_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-[10px] font-bold text-muted-foreground uppercase ml-1 block mb-1">Operational Area *</label>
                            <input required className={inputCls} value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} placeholder="Theatre Location" />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold text-muted-foreground uppercase ml-1 block mb-1">Commencement Date *</label>
                            <input required type="date" className={inputCls} value={form.start_date} onChange={e => setForm(p => ({ ...p, start_date: e.target.value }))} />
                        </div>
                        <div className="lg:col-span-3">
                            <label className="text-[10px] font-bold text-muted-foreground uppercase ml-1 block mb-1">Strategic Description</label>
                            <textarea rows={2} className={inputCls} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Mission objectives and scope..." />
                        </div>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <Button type="submit" className="bg-accent text-accent-foreground font-bold">ACTIVATE MISSION</Button>
                        <Button type="button" onClick={() => setShowForm(false)} className="bg-muted text-muted-foreground">CANCEL</Button>
                    </div>
                </form>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {isLoading ? <div className="col-span-full text-center py-20"><Loader2 className="w-10 h-10 animate-spin mx-auto text-accent" /></div>
                    : operations.length === 0 ? <div className="col-span-full text-center py-12 text-muted-foreground italic border-2 border-dashed border-border rounded-xl">No active operational records found.</div>
                        : operations.map(op => (
                            <div key={op.id} className="rounded-xl bg-card border border-border overflow-hidden shadow-sm hover:shadow-md transition group border-l-4 border-l-accent">
                                <div className="p-6 border-b border-border bg-card-foreground/5 relative">
                                    <div className="flex justify-between items-start">
                                        <div className="space-y-1">
                                            <h3 className="text-xl font-black text-foreground uppercase tracking-tighter">{op.name}</h3>
                                            <div className="flex items-center gap-4">
                                                <span className="flex items-center gap-1 text-[10px] font-bold text-muted-foreground uppercase"><MapPin className="w-3 h-3 text-accent" /> {op.location}</span>
                                                <span className="flex items-center gap-1 text-[10px] font-bold text-muted-foreground uppercase"><Calendar className="w-3 h-3 text-accent" /> {new Date(op.start_date).toLocaleDateString()}</span>
                                                <span className="text-[10px] font-black text-accent bg-accent/10 px-2 py-0.5 rounded uppercase">{op.type}</span>
                                            </div>
                                        </div>
                                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase border ${op.status === 'Active' ? 'bg-green-500/10 text-green-400 border-green-500/30 shadow-[0_0_10px_rgba(34,197,94,0.1)]' : 'bg-blue-500/10 text-blue-400 border-blue-500/30'}`}>
                                            {op.status}
                                        </span>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-4 leading-relaxed font-medium line-clamp-2">{op.description}</p>

                                    {isAdmin && (
                                        <button onClick={() => handleDelete(op.id)} className="absolute top-4 right-4 p-2 text-red-400/20 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition" title="Decommission">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>

                                <div className="p-6 space-y-4">
                                    <div className="flex items-center justify-between">
                                        <button
                                            onClick={() => fetchOpDetails(op.id)}
                                            className="text-sm font-bold text-foreground flex items-center gap-2 hover:text-accent transition group"
                                        >
                                            <Users className={`w-4 h-4 ${expandedOpId === op.id ? 'text-accent' : 'text-muted-foreground'}`} />
                                            Deployed Roster
                                            {expandedOpId === op.id ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                            {expandedOpId === op.id && isDetailLoading && <Loader2 className="w-3 h-3 animate-spin" />}
                                        </button>
                                        {isAdmin && (
                                            <Button size="sm" variant="outline" onClick={() => setShowDeployForm(op.id)} className="h-7 text-[10px] font-bold border-accent/20 text-accent hover:bg-accent/10">
                                                <Plus className="w-3 h-3 mr-1" /> DEPLOY PERSONNEL
                                            </Button>
                                        )}
                                    </div>

                                    {showDeployForm === op.id && (
                                        <div className="p-4 rounded-xl bg-card-foreground/5 border border-border/50 space-y-4 animate-in slide-in-from-top-2">
                                            <h5 className="text-[10px] font-black text-accent uppercase tracking-widest px-1">Assignment Authority</h5>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                <select className={inputCls} style={{ fontSize: '12px' }} value={deployForm.personnel_id} onChange={e => setDeployForm(p => ({ ...p, personnel_id: e.target.value }))}>
                                                    <option value="">Select Soldier</option>
                                                    {personnel.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.army_number})</option>)}
                                                </select>
                                                <input className={inputCls} style={{ fontSize: '12px' }} placeholder="Operational Role (e.g. Commander)" value={deployForm.role} onChange={e => setDeployForm(p => ({ ...p, role: e.target.value }))} />
                                            </div>
                                            <div className="flex gap-2">
                                                <Button size="sm" onClick={() => handleDeploy(op.id)} className="h-8 text-[10px] font-black bg-accent">CONFIRM DEPLOYMENT</Button>
                                                <Button size="sm" onClick={() => setShowDeployForm(null)} variant="ghost" className="h-8 text-[10px] font-black text-muted-foreground">CANCEL</Button>
                                            </div>
                                        </div>
                                    )}

                                    <div className="space-y-3 transition-all">
                                        {expandedOpId === op.id ? (
                                            (op.deployments ?? []).length === 0 ? (
                                                <p className="text-[10px] text-muted-foreground italic text-center py-8 border border-dashed border-border rounded-xl bg-card-foreground/[0.02]">
                                                    {isDetailLoading ? 'Retrieving strategic assets...' : 'No personnel currently deployed to this theatre.'}
                                                </p>
                                            ) : (
                                                <div className="grid grid-cols-1 gap-2">
                                                    {op.deployments!.map(d => (
                                                        <div key={d.id} className="p-3 rounded-lg bg-card-foreground/5 border border-border/50 flex items-center justify-between group hover:border-accent/40 transition shadow-sm">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-8 h-8 rounded bg-accent/10 border border-accent/20 flex items-center justify-center text-[10px] font-black text-accent">
                                                                    {d.personnel.first_name[0]}{d.personnel.last_name[0]}
                                                                </div>
                                                                <div>
                                                                    <p className="text-xs font-black text-foreground uppercase truncate max-w-[120px]">{d.personnel.first_name} {d.personnel.last_name}</p>
                                                                    <p className="text-[10px] text-muted-foreground font-mono tracking-tighter">{d.personnel.army_number}</p>
                                                                </div>
                                                            </div>
                                                            <div className="text-right flex items-center gap-4">
                                                                <div className="hidden sm:block">
                                                                    <p className="text-[10px] font-black text-accent uppercase tracking-tighter">{d.role}</p>
                                                                    <p className="text-[9px] text-muted-foreground">Since: {new Date(d.start_date).toLocaleDateString()}</p>
                                                                </div>
                                                                {isAdmin && !d.end_date && (
                                                                    <button onClick={() => handleEndDeployment(op.id, d.id)} className="p-1.5 rounded hover:bg-red-500/10 text-red-400 transition shadow-inner border border-transparent hover:border-red-500/20" title="End Deployment">
                                                                        <UserMinus className="w-3.5 h-3.5" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )
                                        ) : (
                                            <p className="text-[10px] text-muted-foreground italic text-center py-4 border border-dashed border-border rounded-xl cursor-pointer hover:bg-accent/5 hover:border-accent/30 transition font-medium" onClick={() => fetchOpDetails(op.id)}>
                                                Click to view tactical deployment roster
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
            </div>
        </div>
    )
}
