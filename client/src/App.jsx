import { useEffect, useMemo, useRef, useState } from 'react'

const emptyStudent = { name: '', email: '', phone: '', age: '', course: '' }

function Icon({ name, size = 18, strokeWidth = 1.8 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    focusable: 'false',
  }

  switch (name) {
    case 'search':
      return <svg {...common}><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></svg>
    case 'plus':
      return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>
    case 'users':
      return <svg {...common}><path d="M16 20v-1.7a3.3 3.3 0 0 0-3.3-3.3H7.3A3.3 3.3 0 0 0 4 18.3V20" /><circle cx="10" cy="7" r="3.3" /><path d="M20 20v-1.7a3.3 3.3 0 0 0-2.5-3.2M16 3.9a3.3 3.3 0 0 1 0 6.3" /></svg>
    case 'book':
      return <svg {...common}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 1 4 16.5z" /><path d="M4 16.5A2.5 2.5 0 0 1 6.5 14H20M8 7h8M8 10h6" /></svg>
    case 'check':
      return <svg {...common}><path d="m5 12 4.2 4.2L19 6.5" /></svg>
    case 'refresh':
      return <svg {...common}><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.7 9A7 7 0 0 1 18 6.5L20 8M4 16l2-1.5A7 7 0 0 0 18.3 15" /></svg>
    case 'edit':
      return <svg {...common}><path d="m15 5 4 4M4 20l4.2-.8L19 8.4 15.6 5 4.8 15.8z" /><path d="M13.8 6.8 17.2 10.2" /></svg>
    case 'trash':
      return <svg {...common}><path d="M4 7h16M10 11v5M14 11v5M5.5 7l1 13h11l1-13M9 7V4h6v3" /></svg>
    case 'close':
      return <svg {...common}><path d="m6 6 12 12M18 6 6 18" /></svg>
    case 'arrow':
      return <svg {...common}><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
    case 'cap':
      return <svg {...common}><path d="m2.5 9.2 9.5-5 9.5 5-9.5 5z" /><path d="M6 11.1v5.1c3.6 2.7 8.4 2.7 12 0v-5.1M21.5 9.2v6" /></svg>
    default:
      return null
  }
}

function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'ST'
}

function avatarTone(id = 0) {
  const tones = ['tone-blue', 'tone-green', 'tone-gold', 'tone-rose', 'tone-violet']
  return tones[(Number(id) || 0) % tones.length]
}

function dateLabel(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(date)
}

function App() {
  const [students, setStudents] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [search, setSearch] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [apiStatus, setApiStatus] = useState('checking')
  const [dialog, setDialog] = useState(null)
  const [draft, setDraft] = useState(emptyStudent)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [toast, setToast] = useState(null)
  const nameInput = useRef(null)
  const toastTimer = useRef(null)

  const courseCount = useMemo(
    () => new Set(students.map((student) => student.course).filter(Boolean)).size,
    [students],
  )

  useEffect(() => {
    let active = true
    const checkHealth = async () => {
      try {
        const response = await fetch('/health')
        const body = await response.json()
        if (active) setApiStatus(response.ok && body.database === 'connected' ? 'connected' : 'offline')
      } catch {
        if (active) setApiStatus('offline')
      }
    }
    checkHealth()
    const timer = window.setInterval(checkHealth, 30000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [])

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setLoading(true)
      setLoadError('')
      try {
        const query = search.trim()
        const response = await fetch(`/api/students${query ? `?search=${encodeURIComponent(query)}` : ''}`, {
          signal: controller.signal,
        })
        const body = await response.json()
        if (!response.ok) throw new Error(body.message || 'Could not load student records.')
        if (active) {
          setStudents(body)
          if (!query) setTotalCount(body.length)
        }
      } catch (error) {
        if (active && error.name !== 'AbortError') setLoadError(error.message || 'Could not connect to the API.')
      } finally {
        if (active) setLoading(false)
      }
    }, search.trim() ? 220 : 0)

    return () => {
      active = false
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [search, refreshKey])

  useEffect(() => {
    if (dialog) window.setTimeout(() => nameInput.current?.focus(), 30)
  }, [dialog])

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  function notify(message, kind = 'success') {
    window.clearTimeout(toastTimer.current)
    setToast({ message, kind })
    toastTimer.current = window.setTimeout(() => setToast(null), 3600)
  }

  function openCreate() {
    setDraft(emptyStudent)
    setFormError('')
    setDialog({ mode: 'create', student: null })
  }

  function openEdit(student) {
    setDraft({
      name: student.name || '',
      email: student.email || '',
      phone: student.phone || '',
      age: String(student.age ?? ''),
      course: student.course || '',
    })
    setFormError('')
    setDialog({ mode: 'edit', student })
  }

  async function saveStudent(event) {
    event.preventDefault()
    setFormError('')
    setSaving(true)
    const isEdit = dialog.mode === 'edit'
    try {
      const response = await fetch(isEdit ? `/api/students/${dialog.student.id}` : '/api/students', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...draft, age: Number(draft.age) }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(Array.isArray(body.errors) ? body.errors.join(' · ') : body.message || 'Could not save this student.')
      }
      if (!isEdit) setTotalCount((count) => count + 1)
      setDialog(null)
      setRefreshKey((value) => value + 1)
      notify(isEdit ? 'Student details updated.' : 'Student added to the directory.')
    } catch (error) {
      setFormError(error.message || 'Could not save this student.')
    } finally {
      setSaving(false)
    }
  }

  async function removeStudent() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const response = await fetch(`/api/students/${deleteTarget.id}`, { method: 'DELETE' })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(body.message || 'Could not delete this student.')
      setDeleteTarget(null)
      setTotalCount((count) => Math.max(0, count - 1))
      setRefreshKey((value) => value + 1)
      notify('Student record deleted.')
    } catch (error) {
      setDeleteTarget(null)
      notify(error.message || 'Could not delete this student.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  const healthLabel = apiStatus === 'connected' ? 'Database connected' : apiStatus === 'offline' ? 'Connection issue' : 'Checking connection'

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="/" aria-label="Northstar Campus home">
          <span className="brand-mark"><Icon name="cap" size={23} strokeWidth={1.7} /></span>
          <span className="brand-copy"><strong>northstar</strong><small>CAMPUS ADMIN</small></span>
        </a>
        <span className="header-divider" aria-hidden="true" />
        <span className="header-section">Student directory</span>
        <div className="header-actions">
          <span className={`connection-pill connection-${apiStatus}`}><i />{healthLabel}</span>
          <span className="profile-chip" aria-label="Signed in as Campus Admin">CA</span>
        </div>
      </header>

      <main className="page-content">
        <section className="page-intro">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" />ACADEMIC ADMINISTRATION</div>
            <h1>Student directory</h1>
            <p>Keep every student record clear, current, and in one place.</p>
          </div>
          <button className="button button-primary add-button" onClick={openCreate}>
            <Icon name="plus" size={18} />
            <span>Add student</span>
          </button>
        </section>

        <section className="stat-grid" aria-label="Directory overview">
          <article className="stat-card">
            <div className="stat-icon stat-icon-blue"><Icon name="users" size={19} /></div>
            <div className="stat-label">Total students</div>
            <div className="stat-value">{loading && totalCount === 0 ? <span className="stat-skeleton" /> : totalCount.toLocaleString()}</div>
            <div className="stat-note">Registered in the directory</div>
          </article>
          <article className="stat-card">
            <div className="stat-icon stat-icon-green"><Icon name="check" size={19} /></div>
            <div className="stat-label">Students shown</div>
            <div className="stat-value">{loading && students.length === 0 && !loadError ? <span className="stat-skeleton" /> : students.length.toLocaleString()}</div>
            <div className="stat-note">{search ? 'Matching your search' : 'In the current view'}</div>
          </article>
          <article className="stat-card">
            <div className="stat-icon stat-icon-gold"><Icon name="book" size={19} /></div>
            <div className="stat-label">Courses represented</div>
            <div className="stat-value">{courseCount.toLocaleString()}</div>
            <div className="stat-note">Across students shown</div>
          </article>
        </section>

        <section className="directory-panel" aria-labelledby="directory-heading">
          <div className="panel-heading">
            <div>
              <div className="panel-title-line">
                <h2 id="directory-heading">All students</h2>
                <span className="record-count">{search ? `${students.length} found` : `${totalCount} records`}</span>
              </div>
              <p>Browse records or search by name, email, or course.</p>
            </div>
            <button className="button button-outline desktop-add" onClick={openCreate}>
              <Icon name="plus" size={17} /> Add student
            </button>
          </div>

          <div className="toolbar">
            <label className="search-box">
              <Icon name="search" size={19} />
              <span className="sr-only">Search students</span>
              <input
                type="search"
                maxLength="100"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, email, or course..."
              />
              {search && <button className="clear-search" type="button" aria-label="Clear search" onClick={() => setSearch('')}><Icon name="close" size={15} /></button>}
            </label>
            <div className="toolbar-right">
              <span className="sort-label"><span className="sort-dot" /> Live directory</span>
              <button className="icon-button refresh-button" type="button" title="Refresh student list" aria-label="Refresh student list" onClick={() => setRefreshKey((value) => value + 1)}>
                <Icon name="refresh" size={17} />
              </button>
            </div>
          </div>

          {loadError ? (
            <div className="load-error" role="alert">
              <div className="error-symbol">!</div>
              <div><strong>We couldn't load the directory.</strong><span>{loadError}</span></div>
              <button className="button button-outline" onClick={() => setRefreshKey((value) => value + 1)}>Try again</button>
            </div>
          ) : loading && students.length === 0 ? (
            <div className="loading-state" aria-label="Loading students">
              {[0, 1, 2].map((item) => <div className="loading-row" key={item}><span /><span /><span /></div>)}
            </div>
          ) : students.length === 0 ? (
            <div className="empty-state">
              <div className="empty-illustration"><Icon name={search ? 'search' : 'cap'} size={27} strokeWidth={1.6} /></div>
              <h3>{search ? 'No matching students' : 'Your directory is ready'}</h3>
              <p>{search ? 'Try a different name, email, or course.' : 'Add your first student to start building the directory.'}</p>
              {search ? <button className="button button-outline" onClick={() => setSearch('')}>Clear search</button> : <button className="button button-primary" onClick={openCreate}><Icon name="plus" size={17} /> Add first student</button>}
            </div>
          ) : (
            <>
              <div className="table-scroll">
                <table className="student-table">
                  <thead>
                    <tr><th scope="col">Student</th><th scope="col">Course</th><th scope="col">Phone</th><th scope="col">Age</th><th scope="col">Joined</th><th scope="col"><span className="sr-only">Actions</span></th></tr>
                  </thead>
                  <tbody>
                    {students.map((student) => (
                      <tr key={student.id}>
                        <td><div className="student-identity"><span className={`avatar ${avatarTone(student.id)}`}>{initials(student.name)}</span><span className="student-name-block"><strong>{student.name}</strong><small>{student.email}</small></span></div></td>
                        <td><span className="course-tag">{student.course}</span></td>
                        <td className="phone-cell">{student.phone}</td>
                        <td className="age-cell">{student.age}</td>
                        <td className="date-cell">{dateLabel(student.created_at)}</td>
                        <td><div className="row-actions"><button className="icon-button" type="button" aria-label={`Edit ${student.name}`} title="Edit student" onClick={() => openEdit(student)}><Icon name="edit" size={17} /></button><button className="icon-button delete-action" type="button" aria-label={`Delete ${student.name}`} title="Delete student" onClick={() => setDeleteTarget(student)}><Icon name="trash" size={17} /></button></div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mobile-student-list">
                {students.map((student) => (
                  <article className="mobile-student-card" key={student.id}>
                    <div className="mobile-student-top"><span className={`avatar ${avatarTone(student.id)}`}>{initials(student.name)}</span><div className="student-name-block"><strong>{student.name}</strong><small>{student.email}</small></div><div className="row-actions"><button className="icon-button" type="button" aria-label={`Edit ${student.name}`} onClick={() => openEdit(student)}><Icon name="edit" size={17} /></button><button className="icon-button delete-action" type="button" aria-label={`Delete ${student.name}`} onClick={() => setDeleteTarget(student)}><Icon name="trash" size={17} /></button></div></div>
                    <div className="mobile-student-meta"><span className="course-tag">{student.course}</span><span>{student.age} years</span><span>{student.phone}</span></div>
                  </article>
                ))}
              </div>
              <div className="table-footer"><span>Showing <strong>{students.length}</strong> {students.length === 1 ? 'student' : 'students'}{search ? ' matching your search' : ' in your directory'}</span><span className="footer-live"><i /> Up to date</span></div>
            </>
          )}
        </section>

        <footer className="page-footer"><span>Northstar Campus <span aria-hidden="true">·</span> Student administration</span><span>Records stay organized, one student at a time.</span></footer>
      </main>

      {dialog && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(null) }}>
          <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="student-dialog-title" onKeyDown={(event) => { if (event.key === 'Escape' && !saving) setDialog(null) }}>
            <div className="modal-heading">
              <div><div className="modal-kicker">STUDENT RECORD</div><h2 id="student-dialog-title">{dialog.mode === 'edit' ? 'Edit student' : 'Add a student'}</h2><p>{dialog.mode === 'edit' ? 'Update the details for this student.' : 'Enter the student’s details to add them to the directory.'}</p></div>
              <button className="icon-button modal-close" type="button" aria-label="Close dialog" onClick={() => setDialog(null)} disabled={saving}><Icon name="close" size={18} /></button>
            </div>
            <form className="student-form" onSubmit={saveStudent}>
              {formError && <div className="form-error" role="alert">{formError}</div>}
              <label className="form-field field-full"><span>Full name</span><input ref={nameInput} name="name" autoComplete="name" maxLength="100" placeholder="e.g. Aanya Sharma" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required minLength="3" /></label>
              <label className="form-field field-full"><span>Email address</span><input name="email" type="email" autoComplete="email" maxLength="150" placeholder="student@example.com" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} required /></label>
              <label className="form-field"><span>Mobile number</span><input name="phone" type="tel" inputMode="numeric" autoComplete="tel" maxLength="10" pattern="[6-9][0-9]{9}" placeholder="9876543210" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value.replace(/\D/g, '').slice(0, 10) })} required /></label>
              <label className="form-field"><span>Age</span><input name="age" type="number" min="15" max="60" placeholder="19" value={draft.age} onChange={(event) => setDraft({ ...draft, age: event.target.value })} required /></label>
              <label className="form-field field-full"><span>Course</span><input name="course" maxLength="50" placeholder="e.g. BCA" value={draft.course} onChange={(event) => setDraft({ ...draft, course: event.target.value })} required /></label>
              <div className="form-actions field-full"><button className="button button-outline" type="button" onClick={() => setDialog(null)} disabled={saving}>Cancel</button><button className="button button-primary" type="submit" disabled={saving}>{saving ? <><span className="button-spinner" /> Saving…</> : <>{dialog.mode === 'edit' ? 'Save changes' : 'Add student'}<Icon name="arrow" size={17} /></>}</button></div>
            </form>
            <div className="form-footnote"><Icon name="check" size={14} /> Email addresses must be unique.</div>
          </section>
        </div>
      )}

      {deleteTarget && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !deleting) setDeleteTarget(null) }}>
          <section className="modal-card delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-dialog-title" aria-describedby="delete-dialog-copy">
            <div className="delete-symbol"><Icon name="trash" size={21} /></div>
            <h2 id="delete-dialog-title">Delete this student?</h2>
            <p id="delete-dialog-copy">This will permanently remove <strong>{deleteTarget.name}</strong> and their record from the directory.</p>
            <div className="form-actions"><button className="button button-outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>Keep record</button><button className="button button-danger" onClick={removeStudent} disabled={deleting}>{deleting ? 'Deleting…' : 'Delete student'}</button></div>
          </section>
        </div>
      )}

      {toast && <div className={`toast toast-${toast.kind}`} role="status"><span className="toast-icon"><Icon name={toast.kind === 'error' ? 'close' : 'check'} size={16} /></span><span>{toast.message}</span><button type="button" aria-label="Dismiss notification" onClick={() => setToast(null)}><Icon name="close" size={15} /></button></div>}
    </div>
  )
}

export default App
