'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, Edit2, BookOpen, GraduationCap, Loader2, Calendar, Award, School, ClipboardList } from 'lucide-react'
import api from '@/lib/api'
import { toast } from 'sonner'

interface Course {
    id: number;
    name: string;
    category: string;
    duration_weeks: number;
    institution: string;
    description?: string
}

interface Enrollment {
    id: number
    personnel: { id: number; first_name: string; last_name: string; army_number: string }
    course: Course
    start_date: string
    end_date: string
    result: string
    merit_position?: number | string
    remarks?: string
}

const CATEGORIES = ['Basic', 'Professional', 'Specialized', 'Foreign', 'UN/Peacekeeping']
const RESULTS = ['Attending', 'Pass', 'Fail', 'Distinguished']

export default function CoursesPage() {
    const { user } = useAuthStore()
    const isAdmin = user?.role?.toLowerCase() === 'admin'

    const [activeTab, setActiveTab] = useState<'enrollments' | 'catalogue'>('enrollments')
    const [enrollments, setEnrollments] = useState<Enrollment[]>([])
    const [courses, setCourses] = useState<Course[]>([])
    const [isLoading, setIsLoading] = useState(true)

    const [showEnrollForm, setShowEnrollForm] = useState(false)
    const [showCourseForm, setShowCourseForm] = useState(false)

    const [personnel, setPersonnel] = useState<Array<{ id: number; first_name: string; last_name: string; army_number: string }>>([])

    // Forms
    const [enrollForm, setEnrollForm] = useState({
        personnel_id: '',
        course_id: '',
        start_date: new Date().toISOString().split('T')[0],
        end_date: '',
        result: 'Attending',
        merit_position: '',
        remarks: ''
    })

    const [courseForm, setCourseForm] = useState({
        name: '',
        institution: '',
        duration_weeks: '',
        category: 'Basic'
    })

    const load = useCallback(async () => {
        setIsLoading(true)
        try {
            const [enRes, coRes] = await Promise.all([
                api.get('/api/courses/enrollments'),
                api.get('/api/courses')
            ])
            setEnrollments(enRes.data.data ?? enRes.data ?? [])
            setCourses(coRes.data.data ?? coRes.data ?? [])
        } catch { toast.error('Failed to load training data') }
        finally { setIsLoading(false) }
    }, [])

    useEffect(() => { load() }, [load])

    useEffect(() => {
        api.get('/api/personnel', { params: { per_page: 500 } }).then(res => setPersonnel(res.data.data ?? res.data ?? []))
    }, [])

    const handleEnroll = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            await api.post('/api/courses/enroll', enrollForm)
            toast.success('Personnel enrolled successfully')
            setShowEnrollForm(false)
            load()
        } catch { toast.error('Failed to enroll') }
    }

    const handleAddCourse = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            await api.post('/api/courses', courseForm)
            toast.success('New course added to catalogue')
            setShowCourseForm(false)
            load()
        } catch { toast.error('Failed to add course') }
    }

    const handleUpdateResult = async (id: number, result: string) => {
        try {
            await api.put(`/api/courses/enrollment/${id}`, { result })
            toast.success('Course result updated')
            load()
        } catch { toast.error('Failed to update result') }
    }

    const inputCls = "w-full px-4 py-2 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-accent"

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Training & Courses</h1>
                    <p className="text-muted-foreground text-sm">Army course catalogue and professional development tracking</p>
                </div>
                {isAdmin && (
                    <div className="flex gap-2">
                        <Button onClick={() => { setActiveTab('catalogue'); setShowCourseForm(true); setShowEnrollForm(false) }} variant="outline" className="border-border bg-card">
                            <Plus className="w-4 h-4 mr-2" />Add Course
                        </Button>
                        <Button onClick={() => { setShowEnrollForm(true); setShowCourseForm(false) }} className="bg-accent hover:bg-accent/90 text-accent-foreground">
                            <GraduationCap className="w-4 h-4 mr-2" />Enroll Soldier
                        </Button>
                    </div>
                )}
            </div>

            {/* TAB NAVIGATION */}
            <div className="flex gap-1 p-1 bg-card-foreground/5 rounded-xl border border-border w-fit">
                <button onClick={() => setActiveTab('enrollments')} className={`px-4 py-2 rounded-lg text-sm font-bold transition ${activeTab === 'enrollments' ? 'bg-accent text-accent-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
                    Active Enrollments
                </button>
                <button onClick={() => setActiveTab('catalogue')} className={`px-4 py-2 rounded-lg text-sm font-bold transition ${activeTab === 'catalogue' ? 'bg-accent text-accent-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
                    Course Catalogue
                </button>
            </div>

            {/* ENROLLMENT FORM */}
            {showEnrollForm && (
                <form onSubmit={handleEnroll} className="p-6 rounded-xl bg-card border border-border space-y-4 shadow-xl border-t-4 border-t-accent animate-in fade-in slide-in-from-top-4">
                    <h2 className="font-bold text-lg flex items-center gap-2 text-accent">
                        <GraduationCap className="w-5 h-5" />
                        Enroll Personnel in Course
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="lg:col-span-1">
                            <label className="text-sm font-medium text-foreground">Personnel *</label>
                            <select required className={inputCls} value={enrollForm.personnel_id} onChange={e => setEnrollForm(p => ({ ...p, personnel_id: e.target.value }))}>
                                <option value="">Select Soldier</option>
                                {personnel.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.army_number})</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Course *</label>
                            <select required className={inputCls} value={enrollForm.course_id} onChange={e => setEnrollForm(p => ({ ...p, course_id: e.target.value }))}>
                                <option value="">Select Course</option>
                                {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Start Date *</label>
                            <input required type="date" className={inputCls} value={enrollForm.start_date} onChange={e => setEnrollForm(p => ({ ...p, start_date: e.target.value }))} />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Expected End Date</label>
                            <input type="date" className={inputCls} value={enrollForm.end_date} onChange={e => setEnrollForm(p => ({ ...p, end_date: e.target.value }))} />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Initial Result</label>
                            <select className={inputCls} value={enrollForm.result} onChange={e => setEnrollForm(p => ({ ...p, result: e.target.value }))}>
                                {RESULTS.map(r => <option key={r} value={r}>{r}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Merit Position</label>
                            <input type="number" className={inputCls} value={enrollForm.merit_position} onChange={e => setEnrollForm(p => ({ ...p, merit_position: e.target.value }))} placeholder="Optional position" />
                        </div>
                        <div className="lg:col-span-2">
                            <label className="text-sm font-medium text-foreground">Remarks</label>
                            <input className={inputCls} value={enrollForm.remarks} onChange={e => setEnrollForm(p => ({ ...p, remarks: e.target.value }))} placeholder="Optional notes..." />
                        </div>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <Button type="submit" className="bg-accent text-accent-foreground">Confirm Enrollment</Button>
                        <Button type="button" onClick={() => setShowEnrollForm(false)} className="bg-muted text-muted-foreground">Cancel</Button>
                    </div>
                </form>
            )}

            {/* COURSE CATALOGUE FORM */}
            {showCourseForm && (activeTab === 'catalogue' && (
                <form onSubmit={handleAddCourse} className="p-6 rounded-xl bg-card border border-border space-y-4 shadow-xl border-t-4 border-t-blue-500 animate-in fade-in slide-in-from-top-4">
                    <h2 className="font-bold text-lg flex items-center gap-2 text-blue-500">
                        <Plus className="w-5 h-5" />
                        Add New Course Definition
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="lg:col-span-2">
                            <label className="text-sm font-medium text-foreground">Course Name *</label>
                            <input required className={inputCls} value={courseForm.name} onChange={e => setCourseForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Basic Commando Course" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Institution *</label>
                            <input required className={inputCls} value={courseForm.institution} onChange={e => setCourseForm(p => ({ ...p, institution: e.target.value }))} placeholder="e.g. School of Infantry" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Duration (Weeks)</label>
                            <input type="number" className={inputCls} value={courseForm.duration_weeks} onChange={e => setCourseForm(p => ({ ...p, duration_weeks: e.target.value }))} placeholder="e.g. 12" />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-foreground">Category *</label>
                            <select required className={inputCls} value={courseForm.category} onChange={e => setCourseForm(p => ({ ...p, category: e.target.value }))}>
                                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <Button type="submit" className="bg-blue-500 text-white hover:bg-blue-600">Save Course</Button>
                        <Button type="button" onClick={() => setShowCourseForm(false)} className="bg-muted text-muted-foreground">Cancel</Button>
                    </div>
                </form>
            ))}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {isLoading ? <div className="col-span-full text-center py-20"><Loader2 className="w-10 h-10 animate-spin mx-auto text-accent" /></div>
                    : activeTab === 'enrollments' ? (
                        enrollments.length === 0 ? <div className="col-span-full text-center py-12 text-muted-foreground italic border-2 border-dashed border-border rounded-xl">No active enrollments found</div>
                            : enrollments.map((en, i) => (
                                <div key={i} className="p-5 rounded-xl bg-card border border-border space-y-4 shadow-sm hover:shadow-md transition group border-l-4 border-l-accent">
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center border border-accent/20"><BookOpen className="w-5 h-5 text-accent" /></div>
                                            <div>
                                                <h3 className="font-black text-foreground text-sm uppercase tracking-tight">{en.course?.name ?? 'Course'}</h3>
                                                <p className="text-[10px] text-muted-foreground font-bold uppercase">{en.course?.category ?? 'Professional'}</p>
                                            </div>
                                        </div>
                                        <span className={`px-2 py-1 rounded text-[10px] font-black border ${en.result === 'Distinguished' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30' :
                                            en.result === 'Pass' ? 'bg-green-500/10 text-green-400 border-green-500/30' :
                                                en.result === 'Attending' ? 'bg-blue-500/10 text-blue-400 border-blue-500/30' : 'bg-red-500/10 text-red-500 border-red-500/30'
                                            }`}>{en.result}</span>
                                    </div>

                                    <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-card-foreground/5 border border-border/50">
                                        <GraduationCap className="w-4 h-4 text-accent" />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-black text-foreground truncate">{en.personnel?.first_name} {en.personnel?.last_name}</p>
                                            <p className="text-[10px] text-muted-foreground tracking-widest">{en.personnel?.army_number}</p>
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <div className="flex justify-between text-[10px] text-muted-foreground px-1">
                                            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> Start: {new Date(en.start_date).toLocaleDateString()}</span>
                                            {en.end_date && <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> End: {new Date(en.end_date).toLocaleDateString()}</span>}
                                        </div>
                                        {en.merit_position && (
                                            <div className="flex items-center gap-1 text-[10px] text-yellow-500 font-bold bg-yellow-500/10 px-2 py-0.5 rounded w-fit capitalize">
                                                <Award className="w-3 h-3" /> Merit Position: {en.merit_position}
                                            </div>
                                        )}
                                    </div>

                                    {isAdmin && en.result === 'Attending' && (
                                        <div className="flex gap-2 pt-3 border-t border-border/50">
                                            <Button size="sm" onClick={() => handleUpdateResult(en.id, 'Pass')} className="h-7 text-[10px] font-black bg-green-500/10 text-green-400 hover:bg-green-500/20 border border-green-500/30">PASS</Button>
                                            <Button size="sm" onClick={() => handleUpdateResult(en.id, 'Distinguished')} className="h-7 text-[10px] font-black bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20 border border-yellow-500/30">DISTINGUISHED</Button>
                                            <Button size="sm" onClick={() => handleUpdateResult(en.id, 'Fail')} className="h-7 text-[10px] font-black bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/30 ml-auto">FAIL</Button>
                                        </div>
                                    )}
                                </div>
                            ))
                    ) : (
                        courses.length === 0 ? <div className="col-span-full text-center py-12 text-muted-foreground italic border-2 border-dashed border-border rounded-xl">No courses defined in catalogue</div>
                            : courses.map((course, i) => (
                                <div key={i} className="p-5 rounded-xl bg-card border border-border space-y-4 shadow-sm hover:shadow-md transition border-l-4 border-l-blue-500">
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center border border-blue-500/20"><School className="w-5 h-5 text-blue-400" /></div>
                                            <div>
                                                <h3 className="font-black text-foreground text-sm uppercase tracking-tight">{course.name}</h3>
                                                <p className="text-[10px] text-muted-foreground font-bold uppercase">{course.category}</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                            <MapPin className="w-3.5 h-3.5" />
                                            <span>{course.institution}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                            <Calendar className="w-3.5 h-3.5" />
                                            <span>{course.duration_weeks} Weeks</span>
                                        </div>
                                    </div>
                                    {isAdmin && (
                                        <div className="flex gap-2 pt-3 border-t border-border/50">
                                            <Button variant="ghost" size="sm" className="h-7 text-[10px] font-bold text-muted-foreground hover:text-red-400">
                                                <Trash2 className="w-3.5 h-3.5 mr-1" /> Remove
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            ))
                    )}
            </div>
        </div>
    )
}

function MapPin({ className }: { className?: string }) {
    return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>
}
