'use client'

import { useEffect, useState } from 'react'
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Users, UserCheck, UserX, TrendingUp } from 'lucide-react'
import { PAMottoBar } from '@/components/pa-banner'
import api from '@/lib/api'
import { toast } from 'sonner'

interface DashboardData {
  total_personnel: number
  active?: number
  inactive?: number
  on_leave?: number
  by_rank: Array<{ rank_name: string; personnel_count: number }>
  by_unit: Array<{ unit_name: string; personnel_count: number }>
  by_status: Array<{ status: string; count: number }>
  recent_entries: Array<{
    id: number;
    full_name?: string;
    name?: string;
    first_name?: string;
    last_name?: string;
    badge_number: string;
    rank?: string;
    unit?: string;
    created_at?: string;
    date_of_joining?: string;
  }>
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/api/dashboard')
        setData(res.data)
      } catch {
        toast.error('Failed to load dashboard data')
      } finally {
        setIsLoading(false)
      }
    }
    fetchDashboard()
  }, [])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-accent" />
      </div>
    )
  }

  // Pre-process counts from by_status if the top-level active/inactive are missing
  const getCount = (status: string) => {
    if (!data) return 0
    const match = data.by_status?.find(s => s.status.toLowerCase() === status.toLowerCase())
    return match ? match.count : 0
  }

  const activeCount = data?.active ?? getCount('Active')
  const inactiveCount = data?.inactive ?? getCount('Inactive')
  const leaveCount = data?.on_leave ?? getCount('On Leave')

  const statusChartData = [
    { name: 'Active', value: activeCount, color: '#34d399' },
    { name: 'Inactive', value: inactiveCount, color: '#ef4444' },
    { name: 'On Leave', value: leaveCount, color: '#fbbf24' },
  ]

  const totalVisible = statusChartData.reduce((a, b) => a + b.value, 0)

  return (
    <div className="space-y-6">
      <PAMottoBar />

      {/* Header */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-accent/30 to-accent/10 flex items-center justify-center border-2 border-accent">
              <span className="text-2xl">⚔</span>
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Pakistan Army Command Center</h1>
              <p className="text-muted-foreground text-sm">GHQ Rawalpindi - Real-time Personnel Status</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-3xl mb-1">🇵🇰</div>
            <p className="text-xs text-accent font-semibold">PAKISTAN</p>
          </div>
        </div>
        <div className="h-1 bg-gradient-to-r from-accent via-accent/50 to-transparent rounded-full"></div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-6 rounded-lg bg-card border border-border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Total Personnel</p>
              <p className="text-3xl font-bold text-foreground">{data?.total_personnel ?? 0}</p>
            </div>
            <Users className="w-10 h-10 text-accent" />
          </div>
        </div>
        <div className="p-6 rounded-lg bg-card border border-border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Active</p>
              <p className="text-3xl font-bold text-green-400">{activeCount}</p>
            </div>
            <UserCheck className="w-10 h-10 text-green-400" />
          </div>
        </div>
        <div className="p-6 rounded-lg bg-card border border-border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Inactive</p>
              <p className="text-3xl font-bold text-red-400">{inactiveCount}</p>
            </div>
            <UserX className="w-10 h-10 text-red-400" />
          </div>
        </div>
        <div className="p-6 rounded-lg bg-card border border-border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-1">On Leave</p>
              <p className="text-3xl font-bold text-yellow-400">{leaveCount}</p>
            </div>
            <TrendingUp className="w-10 h-10 text-yellow-400" />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* By Rank */}
        <div className="p-6 rounded-lg bg-card border border-border">
          <h2 className="text-lg font-semibold text-foreground mb-4">Personnel by Rank</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data?.by_rank ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3f5f" />
              <XAxis dataKey="rank_name" tick={{ fill: '#a0aec0', fontSize: 11 }} angle={-30} textAnchor="end" height={60} />
              <YAxis tick={{ fill: '#a0aec0', fontSize: 12 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1a1f2e', border: '1px solid #2a3f5f' }} />
              <Bar dataKey="personnel_count" fill="#d4af37" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Status Distribution */}
        <div className="p-6 rounded-lg bg-card border border-border">
          <h2 className="text-lg font-semibold text-foreground mb-4">Status Distribution</h2>
          <div className="flex flex-col gap-4">
            {totalVisible > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={statusChartData} cx="50%" cy="50%" outerRadius={80} dataKey="value" labelLine={false} label={false}>
                    {statusChartData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#1a1f2e', border: '1px solid #2a3f5f' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[220px] flex items-center justify-center border border-dashed border-border rounded-xl text-xs text-muted-foreground uppercase font-bold tracking-widest">
                No Status Data Available
              </div>
            )}
            <div className="grid grid-cols-3 gap-3">
              {statusChartData.map((s) => (
                <div key={s.name} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }} />
                  <div className="text-xs">
                    <p className="text-muted-foreground">{s.name}</p>
                    <p className="font-semibold text-foreground">{s.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* By Unit */}
        <div className="p-6 rounded-lg bg-card border border-border">
          <h2 className="text-lg font-semibold text-foreground mb-4">Personnel by Unit</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data?.by_unit ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3f5f" />
              <XAxis dataKey="unit_name" tick={{ fill: '#a0aec0', fontSize: 11 }} angle={-30} textAnchor="end" height={60} />
              <YAxis tick={{ fill: '#a0aec0', fontSize: 12 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1a1f2e', border: '1px solid #2a3f5f' }} />
              <Bar dataKey="personnel_count" fill="#60a5fa" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Entries */}
        <div className="p-6 rounded-lg bg-card border border-border">
          <h2 className="text-lg font-semibold text-foreground mb-4">Recent Entries</h2>
          <div className="space-y-3">
            {(data?.recent_entries ?? []).length === 0 && (
              <p className="text-muted-foreground text-sm">No recent entries</p>
            )}
            {(data?.recent_entries ?? []).map((entry) => (
              <div key={entry.id} className="flex items-center gap-3 p-3 rounded-lg bg-card-foreground/5 border border-border/50">
                <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center border border-accent/30 text-sm italic font-bold text-accent">⚔</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">
                    {entry.full_name || entry.name || `${entry.first_name || ''} ${entry.last_name || ''}`.trim() || 'Personnel'}
                  </p>
                  <p className="text-[10px] text-accent font-mono uppercase tracking-tighter">
                    {entry.badge_number} | {entry.rank || 'Unranked'}
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate">{entry.unit || 'No Unit Assigned'}</p>
                </div>
                <p className="text-[10px] font-mono text-muted-foreground shrink-0 bg-card px-2 py-1 rounded border border-border">
                  {entry.date_of_joining || (entry.created_at ? new Date(entry.created_at).toLocaleDateString() : '—')}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
