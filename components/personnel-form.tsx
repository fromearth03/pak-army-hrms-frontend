'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Save, Loader2 } from 'lucide-react'
import Link from 'next/link'
import api from '@/lib/api'
import { toast } from 'sonner'

interface Rank { id: number; name: string }
interface Unit { id: number; name: string }
interface Formation { id: number; name: string }

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
const ARMS = ['Infantry', 'Armour', 'Artillery', 'Engineers', 'Signals', 'Army Aviation', 'Medical Corps', 'Ordnance', 'EME', 'Intelligence Corps', 'Judge Advocate General', 'Education Corps', 'Military Lands', 'Remount Veterinary', 'Army Service Corps']
const POSTING_TYPES = ['Regimental', 'Staff', 'Training', 'Deputation', 'Ex-Pakistan']
const STATUSES = ['active', 'inactive', 'on_leave', 'retired', 'deceased']
const CATEGORIES = ['Commissioned Officer', 'Junior Commissioned Officer', 'Non-Commissioned Officer', 'Soldier']
const RELIGIONS = ['Islam', 'Christianity', 'Hinduism', 'Other']
const MARITAL_STATUSES = ['Single', 'Married', 'Divorced', 'Widowed']

export function PersonnelForm({ isEdit = false }: { isEdit?: boolean }) {
  const router = useRouter()
  const params = useParams()
  const id = params?.id

  const [ranks, setRanks] = useState<Rank[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [formations, setFormations] = useState<Formation[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isDataLoading, setIsDataLoading] = useState(true)

  const [form, setForm] = useState({
    first_name: '', last_name: '', badge_number: '', army_number: '', cnic: '',
    date_of_birth: '', date_of_joining: '', date_of_enrolment: '',
    arm_of_service: '', nationality: 'Pakistani', religion: '',
    marital_status: 'Single', blood_group: '', status: 'active',
    posting_type: 'Regimental', personnel_category: 'Soldier',
    education_level: '', pension_eligible_date: '', retirement_date: '',
    rank_id: '', unit_id: '', formation_id: '',
    profile_photo_path: '',
    // NOK Fields
    nok_name: '', nok_relationship: 'Father', nok_cnic: '', nok_phone: '', nok_address: '',
  })


  useEffect(() => {
    const loadRef = async () => {
      try {
        const [ranksRes, unitsRes, formRes] = await Promise.all([
          api.get('/api/ranks'),
          api.get('/api/units'),
          api.get('/api/formations'),
        ])
        setRanks(ranksRes.data.data ?? ranksRes.data ?? [])
        setUnits(unitsRes.data.data ?? unitsRes.data ?? [])
        setFormations(formRes.data.data ?? formRes.data ?? [])
      } catch { toast.error('Failed to load reference data') }
    }

    const loadPersonnel = async () => {
      if (isEdit && id) {
        try {
          // Parallel fetch to ensure NOK data is loaded regardless of main payload inclusion
          const [profileRes, nokRes] = await Promise.all([
            api.get(`/api/personnel/${id}`),
            api.get(`/api/personnel/${id}/nok`).catch(() => ({ data: { data: [] } }))
          ])

          const p = profileRes.data.data ?? profileRes.data
          const nokData = nokRes.data.data ?? nokRes.data
          const primaryNok = Array.isArray(nokData) ? nokData.find((n: any) => n.is_primary) || nokData[0] : null

          setForm({
            first_name: p.first_name ?? '',
            last_name: p.last_name ?? '',
            badge_number: p.badge_number ?? '',
            army_number: p.army_number ?? '',
            cnic: p.cnic ?? '',
            date_of_birth: p.date_of_birth?.split('T')[0] ?? '',
            date_of_joining: p.date_of_joining?.split('T')[0] ?? '',
            date_of_enrolment: p.date_of_enrolment?.split('T')[0] ?? '',
            arm_of_service: p.arm_of_service ?? '',
            nationality: p.nationality ?? 'Pakistani',
            religion: p.religion ?? '',
            marital_status: p.marital_status ?? 'Single',
            blood_group: p.blood_group ?? '',
            status: p.status ?? 'active',
            posting_type: p.posting_type ?? 'Regimental',
            personnel_category: p.personnel_category ?? 'Soldier',
            education_level: p.education_level ?? '',
            pension_eligible_date: p.pension_eligible_date?.split('T')[0] ?? '',
            retirement_date: p.retirement_date?.split('T')[0] ?? '',
            rank_id: String(p.rank_id ?? ''),
            unit_id: String(p.unit_id ?? ''),
            formation_id: String(p.formation_id ?? ''),
            profile_photo_path: p.profile_photo_path ?? '',
            // Extract primary NOK from either embedded data or separate fetch
            nok_name: primaryNok?.name ?? p.next_of_kins?.[0]?.name ?? p.next_of_kin?.[0]?.name ?? '',
            nok_relationship: primaryNok?.relationship ?? p.next_of_kins?.[0]?.relationship ?? p.next_of_kin?.[0]?.relationship ?? 'Father',
            nok_cnic: primaryNok?.cnic ?? p.next_of_kins?.[0]?.cnic ?? p.next_of_kin?.[0]?.cnic ?? '',
            nok_phone: primaryNok?.phone ?? primaryNok?.contact_number ?? p.next_of_kins?.[0]?.phone ?? '',
            nok_address: primaryNok?.address ?? p.next_of_kins?.[0]?.address ?? '',
          })
        } catch { toast.error('Failed to load personnel data') }
      }
      setIsDataLoading(false)
    }

    loadRef().then(loadPersonnel)
  }, [id, isEdit])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      const payload = {
        ...form,
        rank_id: form.rank_id ? Number(form.rank_id) : undefined,
        unit_id: form.unit_id ? Number(form.unit_id) : undefined,
        formation_id: form.formation_id ? Number(form.formation_id) : undefined,
      }
      if (isEdit && id) {
        await api.put(`/api/personnel/${id}`, payload)

        // Update Primary NOK
        if (form.nok_name) {
          const res = await api.get(`/api/personnel/${id}/nok`)
          const nokList = res.data.data || res.data || []
          const existingNok = Array.isArray(nokList) ? nokList.find((n: any) => n.is_primary) || nokList[0] : null

          const nokData = {
            name: form.nok_name,
            relationship: form.nok_relationship,
            cnic: form.nok_cnic,
            phone: form.nok_phone,
            address: form.nok_address,
            is_primary: true
          }
          if (existingNok) {
            await api.put(`/api/personnel/${id}/nok/${existingNok.id}`, nokData)
          } else {
            await api.post(`/api/personnel/${id}/nok`, nokData)
          }
        }

        toast.success('Personnel record and NOK updated successfully')
        router.push(`/personnel/${id}`)
      } else {
        const res = await api.post('/api/personnel', payload)
        const newRecord = res.data.data ?? res.data

        if (newRecord?.id) {
          // Create Primary NOK
          if (form.nok_name) {
            await api.post(`/api/personnel/${newRecord.id}/nok`, {
              name: form.nok_name,
              relationship: form.nok_relationship,
              cnic: form.nok_cnic,
              phone: form.nok_phone,
              address: form.nok_address,
              is_primary: true
            })
          }
          toast.success('Personnel enrollled with NOK records')
          router.push(`/personnel/${newRecord.id}`)
        } else {
          toast.success('Personnel created')
          router.push('/personnel')
        }
      }
    } catch (err: any) {
      console.error('Form Submission Error:', err)
      const errors = err.response?.data?.errors
      if (errors) {
        toast.error(Object.values(errors).flat().join(', '))
      } else {
        toast.error(err.response?.data?.message || 'Failed to save record')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const field = (key: string, value: string) => setForm(prev => ({ ...prev, [key]: value }))
  const inputCls = "w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent transition"
  const labelCls = "text-[10px] font-bold text-muted-foreground uppercase tracking-widest ml-1 mb-1 block"

  if (isDataLoading) return <div className="flex justify-center h-64 items-center"><Loader2 className="w-8 h-8 animate-spin text-accent" /></div>

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <Link href="/personnel"><button className="flex items-center gap-2 text-accent hover:text-accent/80 transition font-bold text-xs"><ArrowLeft className="w-4 h-4" /><span>BACK TO RECORDS</span></button></Link>

      <div>
        <h1 className="text-3xl font-black text-foreground">{isEdit ? 'Modify Personnel' : 'Enroll New Personnel'}</h1>
        <p className="text-muted-foreground mt-1">GHQ Personnel Command - Official Record Entry</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">

        {/* Identity & Personal Info */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-6 border-l-4 border-l-accent">
          <h2 className="text-sm font-bold text-foreground pl-3">Identity & Personal Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-1"><label className={labelCls}>First Name *</label><input required className={inputCls} value={form.first_name} onChange={e => field('first_name', e.target.value)} placeholder="Muhammad" /></div>
            <div className="space-y-1"><label className={labelCls}>Last Name *</label><input required className={inputCls} value={form.last_name} onChange={e => field('last_name', e.target.value)} placeholder="Hassan" /></div>
            <div className="space-y-1"><label className={labelCls}>Badge Number *</label><input required className={inputCls} value={form.badge_number} onChange={e => field('badge_number', e.target.value)} placeholder="B-XXXXXX" /></div>
            <div className="space-y-1"><label className={labelCls}>Army Number *</label><input required className={inputCls} value={form.army_number} onChange={e => field('army_number', e.target.value)} placeholder="PA-XXXXXX" /></div>
            <div className="space-y-1"><label className={labelCls}>CNIC Number</label><input className={inputCls} value={form.cnic} onChange={e => field('cnic', e.target.value)} placeholder="XXXXX-XXXXXXX-X" /></div>
            <div className="space-y-1"><label className={labelCls}>Nationality *</label><input required className={inputCls} value={form.nationality} onChange={e => field('nationality', e.target.value)} placeholder="Pakistani" /></div>
            <div className="space-y-1"><label className={labelCls}>Profile Photo URL</label><input className={inputCls} value={form.profile_photo_path} onChange={e => field('profile_photo_path', e.target.value)} placeholder="https://example.com/photo.jpg" /></div>
            <div className="space-y-1"><label className={labelCls}>Date of Birth *</label><input required type="date" className={inputCls} value={form.date_of_birth} onChange={e => field('date_of_birth', e.target.value)} /></div>
            <div className="space-y-1">
              <label className={labelCls}>Religion</label>
              <select className={inputCls} value={form.religion} onChange={e => field('religion', e.target.value)}>
                <option value="">Select Religion</option>
                {RELIGIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="space-y-1"><label className={labelCls}>Blood Group</label><select className={inputCls} value={form.blood_group} onChange={e => field('blood_group', e.target.value)}><option value="">Select Group</option>{BLOOD_GROUPS.map(g => <option key={g}>{g}</option>)}</select></div>
            <div className="space-y-1"><label className={labelCls}>Marital Status</label><select className={inputCls} value={form.marital_status} onChange={e => field('marital_status', e.target.value)}>{MARITAL_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            <div className="space-y-1"><label className={labelCls}>Education Level</label><input className={inputCls} value={form.education_level} onChange={e => field('education_level', e.target.value)} placeholder="Bachelors / Masters" /></div>
          </div>
        </div>

        {/* Service & Assignment Info */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-6 border-l-4 border-l-blue-500">
          <h2 className="text-sm font-bold text-foreground pl-3">Service & Assignment Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-1"><label className={labelCls}>Rank *</label><select required className={inputCls} value={form.rank_id} onChange={e => field('rank_id', e.target.value)}><option value="">Select Rank</option>{ranks.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
            <div className="space-y-1"><label className={labelCls}>Unit / Regiment *</label><select required className={inputCls} value={form.unit_id} onChange={e => field('unit_id', e.target.value)}><option value="">Select Unit</option>{units.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
            <div className="space-y-1"><label className={labelCls}>Parent Formation</label><select className={inputCls} value={form.formation_id} onChange={e => field('formation_id', e.target.value)}><option value="">Select Formation</option>{formations.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select></div>
            <div className="space-y-1"><label className={labelCls}>Arm of Service</label><select className={inputCls} value={form.arm_of_service} onChange={e => field('arm_of_service', e.target.value)}><option value="">Select Arm</option>{ARMS.map(a => <option key={a}>{a}</option>)}</select></div>
            <div className="space-y-1"><label className={labelCls}>Personnel Category</label><select className={inputCls} value={form.personnel_category} onChange={e => field('personnel_category', e.target.value)}>{CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
            <div className="space-y-1"><label className={labelCls}>Posting Type</label><select className={inputCls} value={form.posting_type} onChange={e => field('posting_type', e.target.value)}>{POSTING_TYPES.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
            <div className="space-y-1"><label className={labelCls}>Status *</label><select required className={inputCls} value={form.status} onChange={e => field('status', e.target.value)}>{STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
          </div>
        </div>

        {/* Primary Next of Kin */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-6 border-l-4 border-l-rose-500">
          <div className="flex items-center justify-between pl-3">
            <h2 className="text-sm font-bold text-foreground">Primary Next of Kin (Emergency Contact)</h2>
            <span className="text-[10px] bg-rose-500/10 text-rose-500 px-2 py-0.5 rounded-full font-black uppercase tracking-tighter shadow-sm border border-rose-500/20">DEPLOYMENT CRITICAL</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-1"><label className={labelCls}>Relative Full Name *</label><input required className={inputCls} value={form.nok_name} onChange={e => field('nok_name', e.target.value)} placeholder="Full Name" /></div>
            <div className="space-y-1">
              <label className={labelCls}>Relationship *</label>
              <select required className={inputCls} value={form.nok_relationship} onChange={e => field('nok_relationship', e.target.value)}>
                {['Father', 'Mother', 'Spouse', 'Son', 'Daughter', 'Brother', 'Sister'].map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="space-y-1"><label className={labelCls}>Contact Phone *</label><input required className={inputCls} value={form.nok_phone} onChange={e => field('nok_phone', e.target.value)} placeholder="03XX-XXXXXXX" /></div>
            <div className="space-y-1"><label className={labelCls}>Relative CNIC</label><input className={inputCls} value={form.nok_cnic} onChange={e => field('nok_cnic', e.target.value)} placeholder="XXXXX-XXXXXXX-X" /></div>
            <div className="md:col-span-2 space-y-1"><label className={labelCls}>Home/Emergency Address</label><input className={inputCls} value={form.nok_address} onChange={e => field('nok_address', e.target.value)} placeholder="Permanent Residential Address" /></div>
          </div>
        </div>

        {/* Lifecycle & Dates */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-6 border-l-4 border-l-yellow-500">
          <h2 className="text-sm font-bold text-foreground pl-3">Lifecycle & Important Dates</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="space-y-1"><label className={labelCls}>Date of Joining *</label><input required type="date" className={inputCls} value={form.date_of_joining} onChange={e => field('date_of_joining', e.target.value)} /></div>
            <div className="space-y-1"><label className={labelCls}>Date of Enrolment</label><input type="date" className={inputCls} value={form.date_of_enrolment} onChange={e => field('date_of_enrolment', e.target.value)} /></div>
            <div className="space-y-1"><label className={labelCls}>Pension Eligible</label><input type="date" className={inputCls} value={form.pension_eligible_date} onChange={e => field('pension_eligible_date', e.target.value)} /></div>
            <div className="space-y-1"><label className={labelCls}>Retirement Date</label><input type="date" className={inputCls} value={form.retirement_date} onChange={e => field('retirement_date', e.target.value)} /></div>
          </div>
        </div>

        <div className="flex gap-4 pt-4">
          <Button type="submit" disabled={isLoading} className="bg-accent hover:bg-accent/90 text-accent-foreground px-10 h-12 shadow-lg shadow-accent/20 font-black">
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
            {isLoading ? 'PROCESSING...' : isEdit ? 'UPDATE DOSSIER' : 'ENROLL PERSONNEL'}
          </Button>
          <Link href="/personnel">
            <Button type="button" variant="outline" className="h-12 px-8 font-bold">CANCEL</Button>
          </Link>
        </div>
      </form>
    </div>
  )
}
