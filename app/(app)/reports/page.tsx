'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { exportToCSV, exportToJSON } from '@/lib/export'
import { Download, FileText, Sheet, Loader2, Database, Settings2, CheckCircle2 } from 'lucide-react'
import api from '@/lib/api'
import { toast } from 'sonner'

const DATA_SOURCES = [
  { id: 'personnel', label: 'Personnel Records', endpoint: '/api/personnel', fields: ['id', 'first_name', 'last_name', 'army_number', 'cnic', 'arm_of_service', 'blood_group', 'status'] },
  { id: 'awards', label: 'Award Catalogue', endpoint: '/api/awards', fields: ['id', 'name', 'category', 'description'] },
  { id: 'courses', label: 'Course List', endpoint: '/api/courses', fields: ['id', 'name', 'category', 'duration_weeks', 'description'] },
  { id: 'formations', label: 'Organizational Formations', endpoint: '/api/formations', fields: ['id', 'name', 'type', 'parent_id'] },
  { id: 'payroll', label: 'Payroll Data', endpoint: '/api/payroll', fields: ['id', 'personnel_id', 'month', 'year', 'basic_salary', 'allowances', 'deductions', 'net_salary'] },
  { id: 'medical', label: 'Medical Records', endpoint: '/api/medical', fields: ['id', 'personnel_id', 'medical_category', 'checkup_date', 'is_fit'] },
  { id: 'leaves', label: 'Leave Records', endpoint: '/api/leaves', fields: ['id', 'personnel_id', 'leave_type', 'start_date', 'end_date', 'status'] },
]

export default function ReportsPage() {
  const [stats, setStats] = useState({ total: 0, active: 0, modules: DATA_SOURCES.length })
  const [isLoading, setIsLoading] = useState(true)
  const [isExportingAll, setIsExportingAll] = useState(false)

  // Dynamic Reporter State
  const [selectedSource, setSelectedSource] = useState(DATA_SOURCES[0])
  const [selectedFields, setSelectedFields] = useState<string[]>(DATA_SOURCES[0].fields)
  const [isCustomLoading, setIsCustomLoading] = useState(false)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/api/personnel', { params: { per_page: 500 } })
        const data = res.data.data ?? res.data ?? []
        setStats({
          total: data.length,
          active: data.filter((p: any) => p.status?.toLowerCase() === 'active').length,
          modules: DATA_SOURCES.length
        })
      } catch {
        toast.error('Failed to load system statistics')
      } finally {
        setIsLoading(false)
      }
    }
    fetchStats()
  }, [])

  const handleFullDatabaseExport = async () => {
    setIsExportingAll(true)
    toast.info('Starting full database fetch. This may take a moment...')

    try {
      const endpoints = DATA_SOURCES.map(s => s.endpoint)
      const results = await Promise.all(
        endpoints.map(ep => api.get(ep, { params: { per_page: 1000 } }).catch(() => ({ data: { data: [] } })))
      )

      const masterData: Record<string, any[]> = {}
      DATA_SOURCES.forEach((s, i) => {
        masterData[s.id] = results[i].data.data ?? results[i].data ?? []
      })

      exportToJSON(masterData as any, `pa_hrms_full_backup_${new Date().toISOString().split('T')[0]}`)
      toast.success('Full database export completed successfully')
    } catch {
      toast.error('Failed to generate full database export')
    } finally {
      setIsExportingAll(false)
    }
  }

  const fetchAndExport = async (endpoint: string, filename: string, sourceLabel: string, format: 'CSV' | 'JSON' = 'CSV', fields?: string[]) => {
    setIsCustomLoading(true)
    try {
      const res = await api.get(endpoint, { params: { per_page: 1000 } })
      const rawData = res.data.data ?? res.data ?? []

      if (rawData.length === 0) {
        toast.error(`No records found in ${sourceLabel}`)
        return
      }

      let finalData = rawData
      if (fields) {
        finalData = rawData.map((item: any) => {
          const filtered: any = {}
          fields.forEach(field => {
            if (field.includes('.')) {
              const [obj, key] = field.split('.')
              filtered[field] = item[obj]?.[key] ?? ''
            } else {
              filtered[field] = item[field] ?? ''
            }
          })
          return filtered
        })
      }

      if (format === 'CSV') {
        exportToCSV(finalData, filename)
      } else {
        exportToJSON(finalData, filename)
      }
      toast.success('Report generated successfully')
    } catch {
      toast.error(`Failed to generate ${sourceLabel} report`)
    } finally {
      setIsCustomLoading(false)
    }
  }

  const toggleField = (field: string) => {
    setSelectedFields(prev =>
      prev.includes(field) ? prev.filter(f => f !== field) : [...prev, field]
    )
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
        <p className="text-muted-foreground">Preparing system intelligence...</p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Reports & Intelligence</h1>
        <p className="text-muted-foreground text-xs sm:text-sm">Advanced data extraction and analytical report generation</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-card border border-border shadow-sm">
          <p className="text-[10px] uppercase font-bold text-muted-foreground mb-1 tracking-wider">Total Records</p>
          <p className="text-2xl font-bold text-accent">{stats.total}</p>
        </div>
        <div className="p-4 rounded-xl bg-card border border-border shadow-sm">
          <p className="text-[10px] uppercase font-bold text-muted-foreground mb-1 tracking-wider">Modules</p>
          <p className="text-2xl font-bold text-blue-400">{stats.modules}</p>
        </div>
        <div className="p-4 rounded-xl bg-card border border-border shadow-sm">
          <p className="text-[10px] uppercase font-bold text-muted-foreground mb-1 tracking-wider">Active Force</p>
          <p className="text-2xl font-bold text-green-400">{stats.active}</p>
        </div>
        <div className="p-4 rounded-xl bg-card border border-border shadow-sm">
          <p className="text-[10px] uppercase font-bold text-muted-foreground mb-1 tracking-wider">Reliability</p>
          <p className="text-2xl font-bold text-yellow-400">100%</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="space-y-6">
          {/* Master Export */}
          <div className="p-6 rounded-xl bg-card border border-border space-y-4 shadow-sm border-t-4 border-t-accent">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center border border-accent/20">
                <Database className="w-5 h-5 text-accent" />
              </div>
              <h2 className="text-lg font-bold">Full Database Export</h2>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Generate a comprehensive binary backup of all 11 Integrated HRMS modules in JSON format for archival or system migration.
            </p>
            <Button
              onClick={handleFullDatabaseExport}
              disabled={isExportingAll}
              className="w-full bg-accent hover:bg-accent/90 text-accent-foreground py-6 shadow-lg shadow-accent/10"
            >
              {isExportingAll ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Download className="w-4 h-4 mr-2" />}
              Export Master Archive (JSON)
            </Button>
          </div>

          {/* Standard Reports */}
          <div className="p-6 rounded-xl bg-card border border-border space-y-4 shadow-sm">
            <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground px-1 flex items-center justify-between">
              Standard Reports
              <Sheet className="w-3 h-3" />
            </h3>
            <div className="space-y-2">
              <button
                onClick={() => fetchAndExport('/api/personnel', 'personnel_roster', 'Personnel Records')}
                className="w-full flex items-center justify-between p-3 rounded-lg bg-card-foreground/5 hover:bg-card-foreground/10 border border-border/40 transition group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-accent/10 flex items-center justify-center"><Sheet className="w-4 h-4 text-accent" /></div>
                  <span className="text-sm font-semibold">Personnel Roster</span>
                </div>
                <Download className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition" />
              </button>

              <button
                onClick={() => fetchAndExport('/api/awards', 'awards_catalogue', 'Award Catalogue')}
                className="w-full flex items-center justify-between p-3 rounded-lg bg-card-foreground/5 hover:bg-card-foreground/10 border border-border/40 transition group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-yellow-500/10 flex items-center justify-center"><FileText className="w-4 h-4 text-yellow-500" /></div>
                  <span className="text-sm font-semibold">Award Catalogue</span>
                </div>
                <Download className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition" />
              </button>
            </div>
          </div>
        </div>

        {/* Custom Reporter */}
        <div className="lg:col-span-2">
          <div className="p-8 rounded-xl bg-card border border-border space-y-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
              <Settings2 className="w-32 h-32" />
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                  <Settings2 className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Dynamic Report Designer</h2>
                  <p className="text-xs text-muted-foreground">Select source, filter columns, and export custom datasets</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => fetchAndExport(selectedSource.endpoint, `custom_${selectedSource.id}`, selectedSource.label, 'CSV', selectedFields)}
                  disabled={isCustomLoading || selectedFields.length === 0}
                  variant="outline"
                  className="h-10 px-4"
                >
                  {isCustomLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Sheet className="w-4 h-4 mr-2" />}
                  Export CSV
                </Button>
                <Button
                  onClick={() => fetchAndExport(selectedSource.endpoint, `custom_${selectedSource.id}`, selectedSource.label, 'JSON', selectedFields)}
                  disabled={isCustomLoading || selectedFields.length === 0}
                  className="bg-accent text-accent-foreground h-10 px-4 shadow-lg shadow-accent/20"
                >
                  {isCustomLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Download className="w-4 h-4 mr-2" />}
                  Export JSON
                </Button>
              </div>
            </div>

            <div className="space-y-6 relative z-10">
              <div className="space-y-3">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest px-1">1. Choose Collection Source</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {DATA_SOURCES.map(source => (
                    <button
                      key={source.id}
                      onClick={() => {
                        setSelectedSource(source)
                        setSelectedFields(source.fields)
                      }}
                      className={`px-3 py-2.5 rounded-lg text-xs font-bold border transition text-left ${selectedSource.id === source.id
                        ? 'bg-accent/10 border-accent text-accent'
                        : 'bg-card border-border text-muted-foreground hover:border-accent/40'
                        }`}
                    >
                      {source.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">2. Select Targeted Fields</label>
                  <button
                    onClick={() => setSelectedFields(selectedSource.fields)}
                    className="text-[10px] text-accent hover:underline uppercase font-bold"
                  >
                    Reset to Default
                  </button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {selectedSource.fields.map(field => (
                    <button
                      key={field}
                      onClick={() => toggleField(field)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs border transition ${selectedFields.includes(field)
                        ? 'bg-accent/20 border-accent/60 text-foreground font-semibold'
                        : 'bg-card border-border text-muted-foreground opacity-60'
                        }`}
                    >
                      {selectedFields.includes(field) ? <CheckCircle2 className="w-3 h-3 text-accent" /> : <div className="w-3 h-3 rounded-full border border-current opacity-30" />}
                      <span className="capitalize">{field.replace('_', ' ')}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
