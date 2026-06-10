'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import {
  ArrowLeft, Edit2, Trash2, Calendar, Medal,
  BookOpen, Heart, Activity, Shield, GraduationCap,
  Briefcase, Loader2
} from 'lucide-react'
import api, { getStorageUrl } from '@/lib/api'
import { toast } from 'sonner'

interface PersonnelDetail {
  id: number
  first_name: string
  last_name: string
  badge_number: string
  army_number: string
  cnic: string
  date_of_birth: string
  date_of_joining: string
  date_of_enrolment: string
  arm_of_service: string
  nationality: string
  religion: string
  marital_status: string
  personnel_category: string
  education_level: string
  blood_group: string
  status: string
  posting_type: string
  pension_eligible_date: string
  retirement_date: string
  profile_photo_path?: string
  rank?: { name: string; category: string }
  unit?: { name: string }
  formation?: { name: string }
  service_histories?: Array<{ event_type?: string; event?: string; description: string; created_at: string; changed_at?: string }>
  next_of_kins?: Array<{ name: string; relationship: string; phone: string; is_primary: boolean; contact_number?: string }>
  next_of_kin?: Array<{ name: string; relationship: string; phone: string; is_primary: boolean; contact_number?: string }>
  personnel_awards?: Array<{ award: { name: string }; awarded_on: string }>
  awards?: Array<{ award: { name: string }; awarded_on: string }>
  personnel_courses?: Array<{ course: { name: string }; result: string; completion_date: string }>
  courses?: Array<{ course: { name: string }; result: string; completion_date: string }>
}

export default function ViewPersonnelPage() {
  const router = useRouter()
  const { id } = useParams()
  const { user } = useAuthStore()
  const isAdmin = user?.role?.toLowerCase() === 'admin'

  const [record, setRecord] = useState<PersonnelDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadFullDossier = async () => {
      setIsLoading(true)
      try {
        const [recordRes, nokRes, awardsRes, coursesRes] = await Promise.all([
          api.get(`/api/personnel/${id}`),
          api.get(`/api/personnel/${id}/nok`).catch(() => ({ data: { data: [] } })),
          api.get(`/api/personnel/${id}/awards`).catch(() => ({ data: { data: [] } })),
          api.get(`/api/personnel/${id}/courses`).catch(() => ({ data: { data: [] } })),
        ])

        const mainRecord = recordRes.data.data ?? recordRes.data
        const nokData = nokRes.data.data ?? nokRes.data
        const awardsData = awardsRes.data.data ?? awardsRes.data
        const coursesData = coursesRes.data.data ?? coursesRes.data

        setRecord({
          ...mainRecord,
          next_of_kins: mainRecord.next_of_kins?.length ? mainRecord.next_of_kins : (mainRecord.next_of_kin?.length ? mainRecord.next_of_kin : (Array.isArray(nokData) ? nokData : [])),
          personnel_awards: mainRecord.personnel_awards?.length ? mainRecord.personnel_awards : (mainRecord.awards?.length ? mainRecord.awards : (Array.isArray(awardsData) ? awardsData : [])),
          personnel_courses: mainRecord.personnel_courses?.length ? mainRecord.personnel_courses : (mainRecord.courses?.length ? mainRecord.courses : (Array.isArray(coursesData) ? coursesData : [])),
        })
      } catch (err) {
        console.error('Failed to load dossier:', err)
        toast.error('Failed to load full personnel dossier')
      } finally {
        setIsLoading(false)
      }
    }

    if (id) loadFullDossier()
  }, [id])

  const handleDelete = async () => {
    if (!confirm('Permanently delete this personnel record from GHQ database?')) return
    try {
      await api.delete(`/api/personnel/${id}`)
      toast.success('Record purged successfully')
      router.push('/personnel')
    } catch { toast.error('Failed to delete record') }
  }

  const getStatusColor = (status: string) => {
    if (status === 'active') return 'bg-green-500/10 text-green-400 border-green-500/30'
    if (status === 'inactive') return 'bg-red-500/10 text-red-400 border-red-500/30'
    return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30'
  }

  if (isLoading) return <div className="flex justify-center h-64 items-center"><Loader2 className="w-10 h-10 animate-spin text-accent" /></div>

  if (!record) return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link href="/personnel"><button className="flex items-center gap-2 text-accent hover:text-accent/80 transition"><ArrowLeft className="w-4 h-4" /><span>Back</span></button></Link>
      <div className="text-center py-12 bg-card border border-border rounded-xl"><p className="text-muted-foreground font-bold">Personnel Record Not Found</p></div>
    </div>
  )

  const InfoCard = ({ label, value }: { label: string, value: any }) => (
    <div className="p-4 rounded-xl bg-card border border-border shadow-sm hover:border-accent/40 transition-colors">
      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">{label}</p>
      <p className="text-sm font-bold text-foreground truncate">{value || '—'}</p>
    </div>
  )

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20">
      <div className="flex items-center justify-between">
        <Link href="/personnel"><button className="flex items-center gap-2 text-accent hover:text-accent/80 transition font-bold text-xs"><ArrowLeft className="w-4 h-4" />BACK TO RECORDS</button></Link>
        <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase border ${getStatusColor(record.status)}`}>
          Status: {record.status?.replace('_', ' ')}
        </div>
      </div>

      {/* Header Profile */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 p-8 rounded-3xl bg-card border border-border shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1 bg-accent h-full" />
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          {record.profile_photo_path ? (
            <img src={getStorageUrl(record.profile_photo_path) || ''} alt={record.first_name} className="w-24 h-24 rounded-2xl object-cover border border-accent/20 shadow-inner shrink-0" />
          ) : (
            <div className="w-24 h-24 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center text-4xl shadow-inner shrink-0 font-black text-accent/40">
              {record.first_name[0]}{record.last_name[0]}
            </div>
          )}
          <div className="text-center sm:text-left space-y-3">
            <div>
              <h1 className="text-3xl font-black text-foreground">{record.first_name} {record.last_name}</h1>
              <div className="flex items-center justify-center sm:justify-start gap-2 text-accent font-mono text-xs mt-1">
                <span className="font-bold">{record.army_number}</span>
                <span className="text-muted-foreground">•</span>
                <span>Badge: {record.badge_number}</span>
              </div>
            </div>
            <div className="flex items-center justify-center sm:justify-start gap-3 flex-wrap">
              <span className="px-3 py-1 rounded-lg bg-card-foreground/5 border border-border text-xs font-bold text-foreground">{record.rank?.name || 'Unranked'}</span>
              <span className="px-3 py-1 rounded-lg bg-card-foreground/5 border border-border text-xs font-bold text-foreground">{record.personnel_category}</span>
              <span className="px-3 py-1 rounded-lg bg-card-foreground/5 border border-border text-xs font-bold text-foreground">{record.unit?.name || 'No Unit'}</span>
            </div>
          </div>
        </div>
        {isAdmin && (
          <div className="flex gap-2 w-full md:w-auto">
            <Link href={`/personnel/${record.id}/edit`} className="flex-1 md:flex-none">
              <Button className="w-full bg-accent hover:bg-accent/90 text-accent-foreground font-bold"><Edit2 className="w-4 h-4 mr-2" />EDIT RECORD</Button>
            </Link>
            <button onClick={handleDelete} className="p-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30 transition shadow-sm">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Details */}
        <div className="lg:col-span-2 space-y-8">

          <section className="space-y-4">
            <h2 className="text-xs font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
              <Shield className="w-4 h-4 text-accent" /> Identity & Service Metadata
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <InfoCard label="Army Number" value={record.army_number} />
              <InfoCard label="Badge Number" value={record.badge_number} />
              <InfoCard label="CNIC" value={record.cnic} />
              <InfoCard label="Category" value={record.personnel_category} />
              <InfoCard label="Arm of Service" value={record.arm_of_service} />
              <InfoCard label="Posting Type" value={record.posting_type} />
              <InfoCard label="Nationality" value={record.nationality} />
              <InfoCard label="Religion" value={record.religion} />
              <InfoCard label="Marital Status" value={record.marital_status} />
              <InfoCard label="Blood Group" value={record.blood_group} />
              <InfoCard label="Education" value={record.education_level} />
              <InfoCard label="Rank Group" value={record.rank?.category} />
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xs font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
              <Calendar className="w-4 h-4 text-accent" /> Service Chronology
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-card border border-border flex items-center gap-4">
                <div className="p-3 rounded-xl bg-accent/10 border border-accent/20"><Calendar className="w-5 h-5 text-accent" /></div>
                <div>
                  <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Date of Joining</p>
                  <p className="font-bold text-foreground">{record.date_of_joining ? new Date(record.date_of_joining).toLocaleDateString(undefined, { dateStyle: 'long' }) : '—'}</p>
                </div>
              </div>
              <div className="p-5 rounded-2xl bg-card border border-border flex items-center gap-4">
                <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20"><Briefcase className="w-5 h-5 text-blue-500" /></div>
                <div>
                  <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Enrolment Date</p>
                  <p className="font-bold text-foreground">{record.date_of_enrolment ? new Date(record.date_of_enrolment).toLocaleDateString(undefined, { dateStyle: 'long' }) : '—'}</p>
                </div>
              </div>
              <div className="p-5 rounded-2xl bg-card border border-border flex items-center gap-4">
                <div className="p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20"><Activity className="w-5 h-5 text-yellow-500" /></div>
                <div>
                  <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Pension Eligibility</p>
                  <p className="font-bold text-foreground">{record.pension_eligible_date ? new Date(record.pension_eligible_date).toLocaleDateString(undefined, { dateStyle: 'long' }) : '—'}</p>
                </div>
              </div>
              <div className="p-5 rounded-2xl bg-card border border-border flex items-center gap-4">
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20"><Trash2 className="w-5 h-5 text-red-500" /></div>
                <div>
                  <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Retirement Date</p>
                  <p className="font-bold text-foreground">{record.retirement_date ? new Date(record.retirement_date).toLocaleDateString(undefined, { dateStyle: 'long' }) : '—'}</p>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xs font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
              <Activity className="w-4 h-4 text-accent" /> Recent Activity History
            </h2>
            <div className="bg-card border border-border rounded-2xl overflow-hidden p-2">
              {(record.service_histories ?? []).length === 0 ? (
                <p className="text-xs italic text-muted-foreground p-6 text-center">No recent service history events recorded.</p>
              ) : (
                <div className="space-y-1">
                  {record.service_histories!.slice(0, 5).map((h, i) => (
                    <div key={i} className="flex items-center gap-4 p-4 rounded-xl hover:bg-card-foreground/5 transition">
                      <div className="w-2 h-2 rounded-full bg-accent shrink-0" />
                      <div className="flex-1">
                        <p className="text-sm font-bold text-foreground capitalize">{(h.event_type || h.event || '').replace('_', ' ')}</p>
                        <p className="text-[10px] text-muted-foreground">{h.description}</p>
                      </div>
                      <span className="text-[10px] font-mono text-muted-foreground">{new Date(h.changed_at || h.created_at).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right Column - Secondary Tabs */}
        <div className="space-y-8">
          <section className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-6">
            <h3 className="text-xs font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2"><Heart className="w-4 h-4 text-rose-500" /> Next of Kin</h3>
            {((record.next_of_kins || record.next_of_kin) ?? []).length === 0 ? (
              <p className="text-xs italic text-muted-foreground">No NOK records found.</p>
            ) : (
              <div className="space-y-3">
                {((record.next_of_kins || record.next_of_kin) ?? []).map((nok: any, i: number) => (
                  <div key={i} className="p-4 rounded-xl bg-card-foreground/5 border border-border/50">
                    <p className="text-sm font-bold text-foreground">{nok.name} {nok.is_primary && <span className="text-[9px] px-2 py-0.5 rounded-full bg-accent/10 text-accent ml-2">PRIMARY</span>}</p>
                    <p className="text-[10px] text-muted-foreground mt-1 underline underline-offset-4 decoration-border">{nok.relationship} • {nok.phone || nok.contact_number}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
            <h3 className="text-xs font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2"><Medal className="w-4 h-4 text-yellow-500" /> Military Honors</h3>
            {(record.personnel_awards ?? []).length === 0 ? (
              <p className="text-xs italic text-muted-foreground">No awards/medals cited.</p>
            ) : (
              <div className="space-y-2">
                {record.personnel_awards!.map((a, i) => (
                  <div key={i} className="flex justify-between items-center p-2 rounded-lg hover:bg-card-foreground/5 transition">
                    <div className="flex items-center gap-3">
                      <Medal className="w-3 h-3 text-yellow-500" />
                      <span className="text-xs font-bold text-foreground">{a.award.name}</span>
                    </div>
                    <span className="text-[10px] font-mono text-muted-foreground">{new Date(a.awarded_on).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
            <h3 className="text-xs font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2"><GraduationCap className="w-4 h-4 text-green-500" /> Courses Completed</h3>
            {(record.personnel_courses ?? []).length === 0 ? (
              <p className="text-xs italic text-muted-foreground">No specialized training recorded.</p>
            ) : (
              <div className="space-y-2">
                {record.personnel_courses!.map((c, i) => (
                  <div key={i} className="flex justify-between items-center p-2 rounded-lg hover:bg-card-foreground/5 transition">
                    <div className="flex items-center gap-3">
                      <BookOpen className="w-3 h-3 text-green-500" />
                      <span className="text-xs font-bold text-foreground">{c.course.name}</span>
                    </div>
                    <span className={`text-[9px] font-black px-2 py-0.5 rounded shadow-sm uppercase ${c.result === 'pass' || c.result === 'distinguished' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>{c.result}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
