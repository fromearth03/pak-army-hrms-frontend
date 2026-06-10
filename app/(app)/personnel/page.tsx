'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Plus, Search, Trash2, Edit2, Eye, ChevronLeft, ChevronRight } from 'lucide-react'
import { PAMottoBar } from '@/components/pa-banner'
import api from '@/lib/api'
import { toast } from 'sonner'

interface Personnel {
  id: number
  first_name: string
  last_name: string
  army_number: string
  status: string
  rank?: { name: string }
  unit?: { name: string }
}

interface Meta {
  current_page: number
  last_page: number
  total: number
  per_page: number
}

export default function PersonnelPage() {
  const { user } = useAuthStore()
  const isAdmin = user?.role?.toLowerCase() === 'admin'

  const [personnel, setPersonnel] = useState<Personnel[]>([])
  const [meta, setMeta] = useState<Meta>({ current_page: 1, last_page: 1, total: 0, per_page: 20 })
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [page, setPage] = useState(1)

  const fetchPersonnel = useCallback(async () => {
    setIsLoading(true)
    try {
      const params: Record<string, string | number> = { per_page: 20, page }
      if (search) params.search = search
      if (filterStatus) params.status = filterStatus
      const res = await api.get('/api/personnel', { params })
      setPersonnel(res.data.data ?? res.data)
      if (res.data.meta) setMeta(res.data.meta)
      else if (res.data.last_page) setMeta(res.data)
    } catch {
      toast.error('Failed to load personnel')
    } finally {
      setIsLoading(false)
    }
  }, [search, filterStatus, page])

  useEffect(() => {
    const timer = setTimeout(fetchPersonnel, 300)
    return () => clearTimeout(timer)
  }, [fetchPersonnel])

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this personnel record?')) return
    try {
      await api.delete(`/api/personnel/${id}`)
      toast.success('Personnel deleted')
      fetchPersonnel()
    } catch {
      toast.error('Failed to delete')
    }
  }

  const getStatusColor = (status: string) => {
    if (status === 'active') return 'bg-green-500/10 text-green-400 border-green-500/30'
    if (status === 'inactive') return 'bg-red-500/10 text-red-400 border-red-500/30'
    return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30'
  }

  return (
    <div className="space-y-6">
      <PAMottoBar />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-accent/30 to-accent/10 flex items-center justify-center border border-accent/30 shrink-0">
            <span className="text-xl">⚔</span>
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Personnel Records</h1>
            <p className="text-muted-foreground text-xs sm:text-sm">Pakistan Army personnel management</p>
          </div>
        </div>
        <div className="flex gap-2">
          {isAdmin && (
            <Link href="/personnel/add" className="flex-1 sm:flex-none">
              <Button className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">
                <Plus className="w-4 h-4 mr-2" />Add New
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by name, army number, rank..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-card border border-border text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => { setFilterStatus(e.target.value); setPage(1) }}
          className="px-4 py-2 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="on_leave">On Leave</option>
          <option value="retired">Retired</option>
          <option value="deceased">Deceased</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border overflow-hidden bg-card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-card-foreground/5 border-b border-border">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Name</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Army No.</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Rank</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Unit</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-foreground">Status</th>
                <th className="px-6 py-4 text-right text-sm font-semibold text-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">Loading...</td></tr>
              ) : personnel.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">No personnel found</td></tr>
              ) : (
                personnel.map((p) => (
                  <tr key={p.id} className="border-b border-border/50 hover:bg-card-foreground/5 transition">
                    <td className="px-6 py-4 text-sm text-foreground font-medium">{p.first_name} {p.last_name}</td>
                    <td className="px-6 py-4 text-sm text-accent font-mono">{p.army_number}</td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{p.rank?.name ?? '—'}</td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{p.unit?.name ?? '—'}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-block px-3 py-1 rounded text-xs font-medium border ${getStatusColor(p.status)} capitalize`}>
                        {p.status?.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/personnel/${p.id}`}>
                          <button className="p-2 rounded hover:bg-card-foreground/10 text-foreground transition" title="View"><Eye className="w-4 h-4" /></button>
                        </Link>
                        {isAdmin && (
                          <>
                            <Link href={`/personnel/${p.id}/edit`}>
                              <button className="p-2 rounded hover:bg-card-foreground/10 text-accent transition" title="Edit"><Edit2 className="w-4 h-4" /></button>
                            </Link>
                            <button onClick={() => handleDelete(p.id)} className="p-2 rounded hover:bg-red-500/20 text-red-400 transition" title="Delete"><Trash2 className="w-4 h-4" /></button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row items-center justify-between p-4 gap-4 rounded-xl bg-card border border-border text-sm text-muted-foreground shadow-sm">
        <span>Showing page {meta.current_page} of {meta.last_page} — {meta.total} records total</span>
        <div className="flex gap-2 w-full sm:w-auto">
          <button
            disabled={page <= 1}
            onClick={() => setPage(p => Math.max(1, p - 1))}
            className="flex-1 sm:flex-none flex justify-center items-center p-2 rounded-lg bg-card-foreground/5 border border-border/50 hover:bg-card-foreground/10 disabled:opacity-40 transition"
          ><ChevronLeft className="w-5 h-5" /></button>
          <button
            disabled={page >= meta.last_page}
            onClick={() => setPage(p => p + 1)}
            className="flex-1 sm:flex-none flex justify-center items-center p-2 rounded-lg bg-card-foreground/5 border border-border/50 hover:bg-card-foreground/10 disabled:opacity-40 transition"
          ><ChevronRight className="w-5 h-5" /></button>
        </div>
      </div>
    </div>
  )
}
