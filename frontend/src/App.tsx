import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { JobMap } from './components/JobMap'
import {
  formatApiError,
  jobCreateSchema,
  type JobFieldErrors,
} from './schemas/jobSchema'
import type { HealthStatus, Job, JobCreate, WorkMode } from './types'
import './App.css'

const INITIAL_FORM: JobCreate = {
  title: '',
  company: '',
  location_name: '',
  latitude: 13.7563,
  longitude: 100.5018,
  work_mode: 'Hybrid',
  salary_range: '',
}

function App() {
  const [health, setHealth] = useState<HealthStatus | null>(null)
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [modeFilter, setModeFilter] = useState<'' | WorkMode>('')
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null)

  const [form, setForm] = useState<JobCreate>(INITIAL_FORM)
  const [fieldErrors, setFieldErrors] = useState<JobFieldErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [draftCoords, setDraftCoords] = useState<{ lat: number; lng: number } | null>(null)

  const buildJobsUrl = (q: string, mode: '' | WorkMode) => {
    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())
    if (mode) params.set('work_mode', mode)
    const qs = params.toString()
    return `/api/jobs${qs ? `?${qs}` : ''}`
  }

  const refreshJobs = useCallback(async (q: string, mode: '' | WorkMode) => {
    try {
      const res = await fetch(buildJobsUrl(q, mode))
      if (!res.ok) throw new Error(`Failed to load jobs (HTTP ${res.status})`)
      const data = (await res.json()) as Job[]
      setJobs(data)
      setError(null)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load jobs')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetch('/api/health')
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return (await res.json()) as HealthStatus
      })
      .then(setHealth)
      .catch(() => setHealth(null))
  }, [])

  useEffect(() => {
    let active = true
    fetch(buildJobsUrl(search, modeFilter))
      .then(async (res) => {
        if (!res.ok) throw new Error(`Failed to load jobs (HTTP ${res.status})`)
        return (await res.json()) as Job[]
      })
      .then((data) => {
        if (!active) return
        setJobs(data)
        setError(null)
      })
      .catch((err: unknown) => {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Failed to load jobs')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [search, modeFilter])

  const handlePickLocation = useCallback((lat: number, lng: number) => {
    setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
    setDraftCoords({ lat, lng })
  }, [])

  const handleCreateJob = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    const parsed = jobCreateSchema.safeParse(form)
    if (!parsed.success) {
      const nextErrors: JobFieldErrors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof JobFieldErrors | undefined
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message
        }
      }
      setFieldErrors(nextErrors)
      return
    }

    setFieldErrors({})
    setSubmitting(true)
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      })
      if (!res.ok) {
        const errorBody: unknown = await res.json().catch(() => null)
        throw new Error(formatApiError(errorBody, res.status))
      }
      const created = (await res.json()) as Job
      setForm(INITIAL_FORM)
      setDraftCoords(null)
      setSelectedJobId(created.id)
      await refreshJobs(search, modeFilter)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create job')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteJob = async (id: number) => {
    setError(null)
    try {
      const res = await fetch(`/api/jobs/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error(`Failed to delete job (HTTP ${res.status})`)
      if (selectedJobId === id) setSelectedJobId(null)
      await refreshJobs(search, modeFilter)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete job')
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>Job Location</h1>
          <p className="subtitle">
            React + FastAPI + PostgreSQL via Nginx Reverse Proxy
          </p>
        </div>
        <div className="header-controls">
          <input
            type="search"
            placeholder="Search title, company, location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input"
          />
          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as '' | WorkMode)}
            className="select-input"
          >
            <option value="">All Modes</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Onsite">Onsite</option>
            <option value="Remote">Remote</option>
          </select>
          <span className={`status-badge ${health ? 'online' : 'offline'}`}>
            {health ? `API: ${health.status} • DB: ${health.database}` : 'API Offline'}
          </span>
        </div>
      </header>

      {error && <div className="error-banner">{error}</div>}

      <main className="main-grid">
        <aside className="sidebar">
          <section className="panel">
            <h2>Add Job Location</h2>
            <p className="hint">Click anywhere on the map to fill Latitude / Longitude.</p>
            <form onSubmit={handleCreateJob} noValidate className="job-form">
              <div>
                <input
                  maxLength={120}
                  placeholder="Job Title (e.g. Backend Engineer)"
                  className={fieldErrors.title ? 'input-error' : ''}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
                {fieldErrors.title && (
                  <span className="field-error">{fieldErrors.title}</span>
                )}
              </div>
              <div>
                <input
                  maxLength={120}
                  placeholder="Company"
                  className={fieldErrors.company ? 'input-error' : ''}
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                />
                {fieldErrors.company && (
                  <span className="field-error">{fieldErrors.company}</span>
                )}
              </div>
              <div>
                <input
                  maxLength={120}
                  placeholder="Location (e.g. Bangkok - Asok)"
                  className={fieldErrors.location_name ? 'input-error' : ''}
                  value={form.location_name}
                  onChange={(e) => setForm({ ...form, location_name: e.target.value })}
                />
                {fieldErrors.location_name && (
                  <span className="field-error">{fieldErrors.location_name}</span>
                )}
              </div>
              <div className="form-row">
                <select
                  value={form.work_mode}
                  onChange={(e) =>
                    setForm({ ...form, work_mode: e.target.value as WorkMode })
                  }
                >
                  <option value="Hybrid">Hybrid</option>
                  <option value="Onsite">Onsite</option>
                  <option value="Remote">Remote</option>
                </select>
                <div>
                  <input
                    maxLength={80}
                    placeholder="Salary (optional)"
                    className={fieldErrors.salary_range ? 'input-error' : ''}
                    value={form.salary_range ?? ''}
                    onChange={(e) => setForm({ ...form, salary_range: e.target.value })}
                  />
                  {fieldErrors.salary_range && (
                    <span className="field-error">{fieldErrors.salary_range}</span>
                  )}
                </div>
              </div>
              <div className="form-row">
                <div>
                  <input
                    type="number"
                    step="any"
                    min={-90}
                    max={90}
                    placeholder="Latitude"
                    className={fieldErrors.latitude ? 'input-error' : ''}
                    value={Number.isNaN(form.latitude) ? '' : form.latitude}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        latitude: e.target.value === '' ? Number.NaN : Number(e.target.value),
                      })
                    }
                  />
                  {fieldErrors.latitude && (
                    <span className="field-error">{fieldErrors.latitude}</span>
                  )}
                </div>
                <div>
                  <input
                    type="number"
                    step="any"
                    min={-180}
                    max={180}
                    placeholder="Longitude"
                    className={fieldErrors.longitude ? 'input-error' : ''}
                    value={Number.isNaN(form.longitude) ? '' : form.longitude}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        longitude: e.target.value === '' ? Number.NaN : Number(e.target.value),
                      })
                    }
                  />
                  {fieldErrors.longitude && (
                    <span className="field-error">{fieldErrors.longitude}</span>
                  )}
                </div>
              </div>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? 'Saving...' : 'Add Job'}
              </button>
            </form>
          </section>

          <section className="panel job-list-panel">
            <h2>Jobs ({jobs.length})</h2>
            {loading ? (
              <p className="muted">Loading jobs...</p>
            ) : jobs.length === 0 ? (
              <p className="muted">No job locations match your filter.</p>
            ) : (
              <ul className="job-list">
                {jobs.map((job) => (
                  <li
                    key={job.id}
                    className={`job-card ${job.id === selectedJobId ? 'selected' : ''}`}
                    onClick={() => setSelectedJobId(job.id)}
                  >
                    <div className="job-card-top">
                      <strong>{job.title}</strong>
                      <span className={`mode-tag mode-${job.work_mode.toLowerCase()}`}>
                        {job.work_mode}
                      </span>
                    </div>
                    <div className="job-meta">
                      <span>{job.company}</span> • <span>{job.location_name}</span>
                    </div>
                    {job.salary_range && (
                      <div className="job-salary">{job.salary_range}</div>
                    )}
                    <div className="job-card-actions">
                      <span className="coords">
                        {job.latitude.toFixed(4)}, {job.longitude.toFixed(4)}
                      </span>
                      <button
                        type="button"
                        className="btn-delete"
                        onClick={(e) => {
                          e.stopPropagation()
                          void handleDeleteJob(job.id)
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>

        <section className="map-panel">
          <JobMap
            jobs={jobs}
            selectedJobId={selectedJobId}
            draftCoords={draftCoords}
            onSelectJob={(job) => setSelectedJobId(job.id)}
            onPickLocation={handlePickLocation}
          />
        </section>
      </main>
    </div>
  )
}

export default App
