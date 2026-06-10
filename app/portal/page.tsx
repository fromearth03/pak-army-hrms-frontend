'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
    Loader2, ArrowLeft, User, Shield, Briefcase, FileText,
    CreditCard, Heart, Award, GraduationCap, Activity,
    MapPin, AlertTriangle, ListChecks, Calendar, ArrowRight
} from 'lucide-react'
import api, { getStorageUrl } from '@/lib/api'
import { toast } from 'sonner'

export default function PortalPageWrapper() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="w-8 h-8 animate-spin text-accent" /></div>}>
            <PortalPage />
        </Suspense>
    )
}

function PortalPage() {
    const searchParams = useSearchParams()
    const router = useRouter()
    const identifier = searchParams.get('id')

    const [data, setData] = useState<any>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [activeTab, setActiveTab] = useState('overview')

    useEffect(() => {
        if (!identifier) {
            router.push('/login')
            return
        }

        const fetchData = async () => {
            try {
                const token = localStorage.getItem('auth_token');
                console.log('Portal fetching data. Identifier:', identifier, 'Token present:', !!token);

                const res = await api.get(`/api/personnel/search/full`, { params: { identifier } })
                setData(res.data.data ?? res.data)
            } catch (err: any) {
                console.error('Portal data fetch error:', err);
                const status = err.response?.status;
                if (status === 404) {
                    toast.error('Personnel record not found.');
                    router.push('/login');
                } else if (status === 401) {
                    toast.error('Unauthorized access. This record may be restricted.');
                    // No automatic redirect, let the user see the error
                } else if (status === 403) {
                    toast.error('Access Forbidden. Insufficient permissions.');
                } else {
                    toast.error('Failed to load portal data. Check the identifier.');
                }
            } finally {
                setIsLoading(false)
            }
        }

        fetchData()
    }, [identifier, router])

    if (isLoading) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-background space-y-4">
                <div className="w-16 h-16 rounded-full border-4 border-accent/20 border-t-accent animate-spin" />
                <div className="text-center">
                    <p className="text-foreground font-bold italic">Authenticating GHQ Access...</p>
                    <p className="text-xs text-muted-foreground uppercase tracking-widest mt-1">Retrieving Encrypted Dossier</p>
                </div>
            </div>
        )
    }

    if (!data) return null

    const tabs = [
        { id: 'overview', label: 'Service Profile', icon: User },
        { id: 'history', label: 'Career History', icon: Briefcase },
        { id: 'finance', label: 'Payroll & Allowances', icon: CreditCard },
        { id: 'professional', label: 'ACR & Courses', icon: FileText },
        { id: 'medical', label: 'Health & Medical', icon: Activity },
        { id: 'honors', label: 'Awards & Honors', icon: Award },
        { id: 'operational', label: 'Operations & Discipline', icon: Shield },
    ]

    const Section = ({ title, icon: Icon, children }: { title: string, icon: any, children: React.ReactNode }) => (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center gap-3 border-b border-border pb-4">
                <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center border border-accent/20">
                    <Icon className="w-5 h-5 text-accent" />
                </div>
                <h2 className="text-xl font-bold text-foreground">{title}</h2>
            </div>
            {children}
        </div>
    )

    const InfoCard = ({ label, value, subValue }: { label: string, value: any, subValue?: any }) => (
        <div className="p-4 rounded-xl bg-card border border-border shadow-sm hover:border-accent/40 transition-colors">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">{label}</p>
            <p className="text-sm font-bold text-foreground">{value || '—'}</p>
            {subValue && <p className="text-[10px] text-accent mt-0.5">{subValue}</p>}
        </div>
    )

    return (
        <div className="min-h-screen bg-background pb-20">
            {/* Top Bar */}
            <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
                <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
                    <button onClick={() => router.push('/login')} className="flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-accent transition">
                        <ArrowLeft className="w-4 h-4" />
                        Exit Portal
                    </button>
                    <div className="flex items-center gap-4">
                        <div className="text-right hidden sm:block">
                            <p className="text-xs font-bold text-foreground">{data.rank?.name || 'Personnel'} {data.first_name} {data.last_name}</p>
                            <p className="text-[10px] text-accent font-mono">ARMY: {data.army_number} | BADGE: {data.badge_number}</p>
                        </div>
                        {data.profile_photo_path ? (
                            <img src={getStorageUrl(data.profile_photo_path) || ''} alt={data.first_name} className="w-10 h-10 rounded-full object-cover border border-accent/20" />
                        ) : (
                            <div className="w-10 h-10 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center font-bold text-accent">
                                {data.first_name[0]}{data.last_name[0]}
                            </div>
                        )}
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* Sidebar / Tabs Navigation */}
                <aside className="lg:col-span-1 space-y-6">
                    <div className="p-6 rounded-2xl bg-card border border-border shadow-lg border-t-4 border-t-accent">
                        <div className="flex lg:flex-col items-center gap-4">
                            {data.profile_photo_path ? (
                                <img src={getStorageUrl(data.profile_photo_path) || ''} alt={data.first_name} className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-accent/20 shrink-0" />
                            ) : (
                                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-accent/10 flex items-center justify-center border border-accent/20 shrink-0">
                                    <User className="w-8 h-8 sm:w-10 sm:h-10 text-accent" />
                                </div>
                            )}
                            <div className="text-left lg:text-center min-w-0">
                                <h3 className="text-base sm:text-lg font-bold text-foreground leading-tight truncate">{data.first_name} {data.last_name}</h3>
                                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1 truncate">{data.rank?.name || 'Soldier'} • {data.unit?.name || 'Unit'}</p>
                                <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-green-500/10 text-green-400 border border-green-500/20 text-[9px] font-bold uppercase">
                                    {data.status || 'Active'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Mobile Tabs Scrollable */}
                    <div className="overflow-x-auto pb-2 -mx-4 px-4 lg:mx-0 lg:px-0 lg:overflow-visible custom-scrollbar">
                        <nav className="flex lg:flex-col gap-2 min-w-max lg:min-w-0 bg-card/50 lg:bg-card p-1 lg:p-2 rounded-2xl lg:border border-border">
                            {tabs.map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex items-center gap-3 px-4 py-2.5 lg:py-3 rounded-xl text-[11px] lg:text-xs font-bold transition-all whitespace-nowrap ${activeTab === tab.id
                                        ? 'bg-accent text-accent-foreground shadow-md'
                                        : 'text-muted-foreground hover:bg-card-foreground/5'
                                        }`}
                                >
                                    <tab.icon className={`w-4 h-4 shrink-0 ${activeTab === tab.id ? 'text-accent-foreground' : 'text-accent'}`} />
                                    {tab.label}
                                </button>
                            ))}
                        </nav>
                    </div>
                </aside>

                {/* Content Area */}
                <div className="lg:col-span-3 space-y-8">

                    {/* tab: overview */}
                    {activeTab === 'overview' && (
                        <Section title="Consolidated Service Profile" icon={User}>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                <InfoCard label="Army Number" value={data.army_number} />
                                <InfoCard label="Badge Number" value={data.badge_number} />
                                <InfoCard label="CNIC" value={data.cnic} />
                                <InfoCard label="Full Name" value={`${data.first_name} ${data.last_name}`} />
                                <InfoCard label="Date of Birth" value={data.date_of_birth} />
                                <InfoCard label="Date of Joining" value={data.date_of_joining} />
                                <InfoCard label="Nationality" value={data.nationality} />
                                <InfoCard label="Religion" value={data.religion} />
                                <InfoCard label="Education" value={data.education_level} />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="p-6 rounded-2xl bg-accent/5 border border-accent/20">
                                    <h4 className="text-xs font-bold text-accent uppercase mb-3 flex items-center gap-2">
                                        <MapPin className="w-3 h-3" /> Current Assignment
                                    </h4>
                                    <div className="space-y-2">
                                        <p className="text-xl font-bold text-foreground">{data.unit?.name || 'No Unit Assigned'}</p>
                                        <p className="text-sm text-muted-foreground">{data.formation?.name || 'No Formation Assigned'}</p>
                                        <div className="pt-2">
                                            <span className="px-2 py-1 rounded bg-accent/10 border border-accent/20 text-[10px] text-accent font-bold uppercase">
                                                Stationed: {data.posting_type || 'Permanent'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="p-6 rounded-2xl bg-card border border-border">
                                    <h4 className="text-xs font-bold text-muted-foreground uppercase mb-3 flex items-center gap-2">
                                        <Heart className="w-3 h-3 text-rose-500" /> Next of Kin
                                    </h4>
                                    {(data.next_of_kins || data.next_of_kin) ? (
                                        <div className="space-y-1">
                                            <p className="text-sm font-bold text-foreground">{(data.next_of_kins?.[0] || data.next_of_kin?.[0] || data.next_of_kin).name}</p>
                                            <p className="text-xs text-muted-foreground">{(data.next_of_kins?.[0] || data.next_of_kin?.[0] || data.next_of_kin).relationship} • {(data.next_of_kins?.[0] || data.next_of_kin?.[0] || data.next_of_kin).phone || (data.next_of_kins?.[0] || data.next_of_kin?.[0] || data.next_of_kin).contact_number}</p>
                                        </div>
                                    ) : <p className="text-xs italic text-muted-foreground">No primary NOK recorded.</p>}
                                </div>
                            </div>
                        </Section>
                    )}

                    {/* tab: history */}
                    {activeTab === 'history' && (
                        <Section title="Career & Deployment Chronology" icon={Briefcase}>
                            <div className="space-y-6">
                                <div className="space-y-4">
                                    <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest border-l-4 border-accent pl-2">Service Events</h3>
                                    <div className="relative border-l border-border ml-3 space-y-6 pb-2">
                                        {(data.service_histories || []).map((h: any, i: number) => (
                                            <div key={i} className="relative pl-8">
                                                <div className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full bg-accent ring-4 ring-background" />
                                                <div className="p-4 rounded-xl bg-card border border-border shadow-sm">
                                                    <span className="text-[10px] font-bold text-accent uppercase mb-1 block">{h.changed_at || h.date || 'Event Date'}</span>
                                                    <h4 className="font-bold text-foreground capitalize">{(h.event_type || h.event || '').replace('_', ' ')}</h4>
                                                    <p className="text-xs text-muted-foreground mt-1">{h.description}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest border-l-4 border-blue-500 pl-2">Promotion Timeline</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {(data.promotions || data.promotion_history || []).map((p: any, i: number) => (
                                            <div key={i} className="p-4 rounded-xl bg-card border border-border flex items-center justify-between shadow-sm">
                                                <div>
                                                    <p className="font-bold text-foreground text-sm">{p.to_rank?.name || p.rank?.name || 'New Rank'}</p>
                                                    <p className="text-[10px] text-muted-foreground">Promoted: {p.effective_date || p.promotion_date}</p>
                                                </div>
                                                <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                                                    <ArrowRight className="w-4 h-4 text-blue-500" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-4 pt-4">
                                    <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest border-l-4 border-yellow-500 pl-2">Leave History</h3>
                                    <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-xs min-w-[400px]">
                                                <thead>
                                                    <tr className="bg-muted text-muted-foreground font-bold">
                                                        <th className="p-3">Type</th>
                                                        <th className="p-3">From</th>
                                                        <th className="p-3">To</th>
                                                        <th className="p-3 text-right">Status</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-border">
                                                    {(data.leaves || []).map((l: any, i: number) => (
                                                        <tr key={i} className="hover:bg-card-foreground/5 transition">
                                                            <td className="p-3 font-semibold">{l.leave_type}</td>
                                                            <td className="p-3">{l.start_date}</td>
                                                            <td className="p-3">{l.end_date}</td>
                                                            <td className="p-3 text-right">
                                                                <span className="px-2 py-0.5 rounded-full bg-green-500/10 text-green-400 text-[9px] font-bold uppercase">{l.status}</span>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </Section>
                    )}

                    {/* tab: finance */}
                    {activeTab === 'finance' && (
                        <Section title="Payroll & Remuneration" icon={CreditCard}>
                            {data.payroll_records?.length > 0 ? (() => {
                                const latest = data.payroll_records[0];
                                return (
                                    <div className="space-y-6">
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            <div className="p-6 rounded-2xl bg-accent text-accent-foreground shadow-xl">
                                                <p className="text-[10px] font-bold uppercase opacity-80">Net Monthly Salary</p>
                                                <p className="text-3xl font-black mt-1 text-accent-foreground">Rs. {Number(latest.net_pay || latest.net_salary).toLocaleString()}</p>
                                                <p className="text-[10px] mt-2 opacity-60">Cycle: {latest.month} {latest.year}</p>
                                            </div>
                                            <InfoCard label="Basic Salary" value={`Rs. ${Number(latest.basic_pay || latest.basic_salary).toLocaleString()}`} />
                                            <InfoCard label="Total Allowances" value={`Rs. ${Number(latest.total_allowances || latest.allowances).toLocaleString()}`} />
                                        </div>

                                        <div className="p-6 rounded-2xl bg-card border border-border">
                                            <h3 className="text-xs font-bold text-muted-foreground uppercase mb-4">Deductions & Benefits</h3>
                                            <div className="space-y-3">
                                                <div className="flex justify-between items-center text-sm border-b border-border/50 pb-2">
                                                    <span className="text-muted-foreground">Mandatory Deductions</span>
                                                    <span className="font-bold text-red-500">- Rs. {Number(latest.deductions).toLocaleString()}</span>
                                                </div>
                                                <div className="flex justify-between items-center text-sm pt-2">
                                                    <span className="text-muted-foreground">Pay Grade</span>
                                                    <span className="font-bold text-accent">{latest.pay_grade || 'Default'}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )
                            })() : (
                                <div className="p-12 text-center rounded-2xl border border-dashed border-border opacity-50">
                                    <CreditCard className="w-12 h-12 mx-auto mb-2" />
                                    <p>No current payroll data found</p>
                                </div>
                            )}
                        </Section>
                    )}

                    {/* tab: professional */}
                    {activeTab === 'professional' && (
                        <Section title="Performance & Training" icon={FileText}>
                            <div className="grid grid-cols-1 gap-6">
                                <div className="space-y-4">
                                    <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">ACR Records (Confidential Reports)</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {(data.acrs || []).map((acr: any, i: number) => (
                                            <div key={i} className="p-5 rounded-2xl bg-card border border-border hover:border-accent transition group">
                                                <div className="flex justify-between items-start mb-4">
                                                    <div>
                                                        <p className="text-lg font-bold text-foreground">Year {acr.year}</p>
                                                        <p className="text-xs text-muted-foreground italic">Graded by {acr.reporting_officer || acr.grading_officer}</p>
                                                    </div>
                                                    <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${acr.overall_grade === 'outstanding' ? 'bg-yellow-500/10 text-yellow-500' : 'bg-accent/10 text-accent'
                                                        }`}>
                                                        {acr.overall_grade || acr.grading}
                                                    </div>
                                                </div>
                                                <p className="text-xs text-muted-foreground line-clamp-3 italic">"{acr.remarks}"</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Military Courses & Training</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {(data.courses || []).map((c: any, i: number) => (
                                            <div key={i} className="p-4 rounded-xl bg-card border border-border flex items-center justify-between">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                                                        <GraduationCap className="w-5 h-5 text-green-500" />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold text-foreground">{c.name}</p>
                                                        <p className="text-[10px] text-muted-foreground">Result: <span className="text-accent uppercase font-black">{c.result}</span></p>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-[10px] font-bold text-muted-foreground">{c.completion_date}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </Section>
                    )}

                    {/* tab: medical */}
                    {activeTab === 'medical' && (
                        <Section title="Medical Fitness & Health" icon={Activity}>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                                <div className="p-4 rounded-xl bg-card border border-border text-center">
                                    <p className="text-[10px] font-bold text-muted-foreground uppercase mb-1">Blood Group</p>
                                    <p className="text-xl font-bold text-red-500">{data.blood_group}</p>
                                </div>
                                <div className="p-4 rounded-xl bg-card border border-border text-center">
                                    <p className="text-[10px] font-bold text-muted-foreground uppercase mb-1">Medical Cat</p>
                                    <p className="text-xl font-bold text-accent">AYE-1</p>
                                </div>
                                <div className="col-span-2 p-4 rounded-xl bg-green-500/10 border border-green-500/20 text-center flex items-center justify-center gap-3">
                                    <Shield className="w-5 h-5 text-green-500" />
                                    <p className="text-sm font-bold text-green-500">FULLY FIT FOR FIELD SERVICE</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Medical Checkup History</h3>
                                <div className="bg-card border border-border rounded-2xl overflow-hidden">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="bg-card-foreground/5 text-[10px] font-bold uppercase text-muted-foreground border-b border-border">
                                                <th className="p-4">Date</th>
                                                <th className="p-4">Category</th>
                                                <th className="p-4">Unit MO / Board</th>
                                                <th className="p-4">Findings</th>
                                            </tr>
                                        </thead>
                                        <tbody className="text-sm divide-y divide-border">
                                            {(data.medical_records || []).map((m: any, i: number) => (
                                                <tr key={i} className="hover:bg-card-foreground/5 transition">
                                                    <td className="p-4 font-bold">{m.examined_at || m.checkup_date}</td>
                                                    <td className="p-4"><span className="px-2 py-0.5 rounded bg-accent/10 text-accent font-black">{m.medical_category}</span></td>
                                                    <td className="p-4 text-xs text-muted-foreground">{m.examined_by || 'CMH Rawalpindi'}</td>
                                                    <td className="p-4 text-xs italic">"{m.description || m.fitness_status || 'Fit'}"</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </Section>
                    )}

                    {/* tab: honors */}
                    {activeTab === 'honors' && (
                        <Section title="Awards & Citations" icon={Award}>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {(data.awards || []).map((a: any, i: number) => (
                                    <div key={i} className="p-6 rounded-2xl bg-card border border-border space-y-4 relative group shadow-sm">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-full bg-yellow-500/10 flex items-center justify-center border border-yellow-500/20 shadow-[0_0_15px_rgba(234,179,8,0.1)]">
                                                <Award className="w-6 h-6 text-yellow-500" />
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-foreground">{a.award?.name || a.name || 'Honor/Award'}</h3>
                                                <p className="text-[10px] text-accent font-bold uppercase">{a.award?.category || a.category || 'Decoration'}</p>
                                            </div>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-[10px] text-muted-foreground">Awarded On: <span className="text-foreground font-bold">{a.awarded_on || a.date_awarded}</span></p>
                                            <p className="text-[10px] text-muted-foreground">Gazette No: <span className="text-foreground font-mono">{a.gazette_number || a.gazette_no || 'N/A'}</span></p>
                                        </div>
                                        <p className="text-xs text-muted-foreground italic line-clamp-3">"{a.citation || 'Distinguished services to the state.'}"</p>
                                    </div>
                                ))}
                            </div>
                        </Section>
                    )}

                    {/* tab: operational */}
                    {activeTab === 'operational' && (
                        <Section title="Operational Service & Conduct" icon={Shield}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                    <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                                        <MapPin className="w-4 h-4 text-blue-400" /> Operations / Deployments
                                    </h3>
                                    <div className="space-y-3">
                                        {(data.operations || []).map((o: any, i: number) => (
                                            <div key={i} className="p-4 rounded-xl bg-card border border-border-blue-500/30 border">
                                                <p className="text-sm font-bold text-foreground">Operation: {o.operation?.name || o.operation_name}</p>
                                                <p className="text-xs text-muted-foreground">{o.joined_at || o.start_date} to {o.left_at || o.end_date || 'Present'}</p>
                                                {o.role && <p className="text-[10px] text-accent font-bold mt-1 uppercase">Role: {o.role}</p>}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                                        <AlertTriangle className="w-4 h-4 text-red-400" /> Disciplinary Actions
                                    </h3>
                                    <div className="space-y-3">
                                        {(data.disciplinary_records || []).map((d: any, i: number) => (
                                            <div key={i} className="p-4 rounded-xl bg-card border border-red-500/30 border">
                                                <div className="flex justify-between items-start">
                                                    <p className="text-sm font-bold text-foreground">{d.offence_type || d.offence}</p>
                                                    <span className="text-[10px] font-black text-red-500 uppercase">{d.punishment || d.verdict || 'Pending'}</span>
                                                </div>
                                                <p className="text-xs text-muted-foreground mt-1">Ref: {d.gazette_number || d.gazette_no} • {d.date_of_offence || d.disciplinary_date}</p>
                                            </div>
                                        ))}
                                        {(data.disciplinary_records || []).length === 0 && (
                                            <div className="p-6 text-center rounded-xl bg-green-500/5 border border-green-500/20 text-green-500">
                                                <Shield className="w-6 h-6 mx-auto mb-2" />
                                                <p className="text-xs font-bold">EXEMPLARY CONDUCT RECORD</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </Section>
                    )}

                </div>
            </main>

            {/* Float helper */}
            <div className="fixed bottom-6 right-6 z-50">
                <Button className="rounded-full h-12 w-12 bg-accent shadow-xl shadow-accent/40" onClick={() => window.print()}>
                    <ListChecks className="w-6 h-6" />
                </Button>
            </div>
        </div>
    )
}
