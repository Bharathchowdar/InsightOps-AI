import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'
import {
  LayoutDashboard, BrainCircuit, FolderKanban,
  AlertTriangle, Upload, RefreshCw,
  Activity, ArrowRight, Database
} from 'lucide-react'
import './App.css'

const API = 'http://127.0.0.1:8000'

export default function App() {
  const [page, setPage] = useState('Dashboard')
  const [dashboard, setDashboard] = useState(null)
  const [projects, setProjects] = useState([])
  const [question, setQuestion] = useState('')
  const [response, setResponse] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)

  async function loadData() {
    setLoading(true)
    setError('')

    try {
      const [dashboardResponse, projectsResponse] =
        await Promise.all([
          fetch(`${API}/api/dashboard`),
          fetch(`${API}/api/projects`)
        ])

      if (!dashboardResponse.ok || !projectsResponse.ok) {
        throw new Error('Cannot retrieve backend data.')
      }

      setDashboard(await dashboardResponse.json())
      setProjects(await projectsResponse.json())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  async function askAI(event) {
    event.preventDefault()
    if (!question.trim()) return

    setBusy(true)
    setError('')

    try {
      const res = await fetch(`${API}/api/investigate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question })
      })

      if (!res.ok) throw new Error('Investigation failed.')
      setResponse(await res.json())
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function uploadFile(event) {
    const file = event.target.files?.[0]
    if (!file) return

    setBusy(true)
    setError('')
    setNotice('')

    try {
      const form = new FormData()
      form.append('file', file)

      const res = await fetch(`${API}/api/upload`, {
        method: 'POST',
        body: form
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(
          typeof data.detail === 'string'
            ? data.detail : 'CSV upload failed.'
        )
      }

      setNotice(`${data.records} project records imported.`)
      setResponse(null)
      await loadData()
      setPage('Dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      event.target.value = ''
    }
  }

  const sections = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Projects', icon: FolderKanban },
    { name: 'AI Investigator', icon: BrainCircuit },
    { name: 'Data Upload', icon: Upload }
  ]

  const metrics = dashboard ? [
    {
      label: 'Total Projects',
      value: dashboard.total_projects,
      icon: FolderKanban
    },
    {
      label: 'Delayed Projects',
      value: dashboard.delayed_projects,
      icon: Activity
    },
    {
      label: 'Open Tickets',
      value: dashboard.open_tickets,
      icon: AlertTriangle
    },
    {
      label: 'High Risk',
      value: dashboard.high_risk_projects,
      icon: AlertTriangle
    }
  ] : []

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><Activity size={24}/></div>
          <div>
            <strong>InsightOps AI</strong>
            <small>Decision Intelligence</small>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>
        <nav className="navigation">
          {sections.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={page === name ? 'nav-active' : ''}
              onClick={() => setPage(name)}
            >
              <Icon size={18}/>
              {name}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="online-dot"/> Local Development
          <small>InsightOps AI v1.0</small>
        </div>
      </aside>

      <main className="main-area">
        <div className="topbar">
          <div>
            <div className="eyebrow">BUSINESS COMMAND CENTER</div>
            <h1>{page}</h1>
            <p>Understand performance. Detect risks. Take action.</p>
          </div>

          <button className="refresh-btn" onClick={loadData}>
            <RefreshCw size={16}/> Refresh
          </button>
        </div>

        {error && <div className="error-banner">{error}</div>}
        {notice && <div className="success-banner">{notice}</div>}
        {loading && <p>Loading information...</p>}

        {!loading && dashboard && (
          <>
            {page === 'Dashboard' && (
              <>
                <div className="demo-banner">
                  <Database size={16}/>
                  Local SQLite data. Initial records are synthetic.
                </div>

                <div className="metric-grid">
                  {metrics.map(({ label, value, icon: Icon }) => (
                    <div className="metric-card" key={label}>
                      <div className="metric-top">
                        <span>{label}</span>
                        <Icon size={19}/>
                      </div>
                      <strong>{value}</strong>
                      <small>Calculated from project records</small>
                    </div>
                  ))}
                </div>

                <div className="content-grid">
                  <section className="surface">
                    <div className="surface-header">
                      <div>
                        <h2>Team Performance</h2>
                        <p>Delayed projects by team</p>
                      </div>
                    </div>

                    <div className="chart-box">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={dashboard.teams}>
                          <CartesianGrid
                            strokeDasharray="4 4"
                            vertical={false}
                          />
                          <XAxis dataKey="team" />
                          <YAxis allowDecimals={false}/>
                          <Tooltip/>
                          <Bar
                            dataKey="delayed"
                            name="Delayed Projects"
                            fill="#6366f1"
                            radius={[7, 7, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </section>

                  <section className="surface">
                    <div className="surface-header">
                      <div>
                        <h2>Risk Overview</h2>
                        <p>Projects requiring attention</p>
                      </div>
                    </div>

                    <div className="risk-number">
                      {dashboard.delay_rate}%
                    </div>
                    <p className="muted">Delayed project rate</p>

                    <div className="progress-bg">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${dashboard.delay_rate}%`
                        }}
                      />
                    </div>

                    <div className="risk-divider"/>

                    <h3>Detected alerts</h3>
                    {dashboard.alerts.length === 0
                      ? <p>No delays detected.</p>
                      : dashboard.alerts.slice(0, 4).map(
                        (alert, index) => (
                          <div className="alert-row" key={index}>
                            <AlertTriangle size={18}/>
                            <div>
                              <strong>{alert.title}</strong>
                              <p>{alert.description}</p>
                            </div>
                          </div>
                        )
                      )
                    }
                  </section>
                </div>

                <section className="hero-cta">
                  <div>
                    <h2>Investigate business problems with AI</h2>
                    <p>
                      Explore delays, tickets and team-level risks.
                    </p>
                  </div>
                  <button onClick={() => setPage('AI Investigator')}>
                    Open Investigator <ArrowRight size={17}/>
                  </button>
                </section>
              </>
            )}

            {page === 'Projects' && (
              <section className="surface">
                <div className="surface-header">
                  <div>
                    <h2>Project Records</h2>
                    <p>{projects.length} records in the database</p>
                  </div>
                </div>

                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Project</th>
                        <th>Team</th>
                        <th>Status</th>
                        <th>Days Overdue</th>
                        <th>Tickets</th>
                        <th>Priority</th>
                      </tr>
                    </thead>
                    <tbody>
                      {projects.map(p => (
                        <tr key={p.id}>
                          <td><strong>{p.name}</strong></td>
                          <td>{p.team}</td>
                          <td>
                            <span className={
                              p.status === 'Delayed'
                                ? 'tag-danger' : 'tag-success'
                            }>
                              {p.status}
                            </span>
                          </td>
                          <td>{p.days_overdue}</td>
                          <td>{p.open_tickets}</td>
                          <td>{p.priority}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {page === 'AI Investigator' && (
              <section className="surface investigator-panel">
                <div className="ai-heading">
                  <div className="ai-symbol">
                    <BrainCircuit size={26}/>
                  </div>
                  <div>
                    <h2>AI Business Investigator</h2>
                    <p>
                      Ask questions about your loaded project data.
                    </p>
                  </div>
                </div>

                <div className="suggestions">
                  {[
                    'Why are projects delayed?',
                    'Which team has the most delays?',
                    'What should we investigate first?'
                  ].map(q => (
                    <button
                      key={q}
                      onClick={() => setQuestion(q)}
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <form onSubmit={askAI} className="ask-form">
                  <textarea
                    value={question}
                    onChange={e => setQuestion(e.target.value)}
                    placeholder="Ask about delays, risks or performance..."
                    rows={4}
                    maxLength={500}
                  />
                  <button disabled={busy || !question.trim()}>
                    {busy ? 'Analysing...' : 'Investigate'}
                    <ArrowRight size={17}/>
                  </button>
                </form>

                {response && (
                  <div className="answer-panel">
                    <span className="answer-label">{response.mode}</span>
                    <h3>Investigation Result</h3>
                    <p className="answer-text">{response.answer}</p>

                    <h3>Recommended next steps</h3>
                    <ul>
                      {response.recommendations.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                    <small>
                      Findings are indicators, not proof of causation.
                    </small>
                  </div>
                )}
              </section>
            )}

            {page === 'Data Upload' && (
              <section className="surface upload-panel">
                <Upload size={40}/>
                <h2>Import Project Data</h2>
                <p>
                  Upload a CSV containing project information.
                  This replaces the current demo records.
                </p>

                <label className="upload-label">
                  {busy ? 'Importing...' : 'Choose CSV File'}
                  <input
                    type="file"
                    accept=".csv"
                    onChange={uploadFile}
                    disabled={busy}
                    hidden
                  />
                </label>

                <h3>Required CSV columns</h3>
                <code>
                  name,team,status,days_overdue,open_tickets,priority
                </code>
                <p className="muted">
                  Status: Delayed, On Track or Completed.
                  Priority: Low, Medium or High.
                </p>
                <p className="muted">
                  Upload only synthetic or explicitly approved data.
                  Maximum 1 MB and 500 rows.
                </p>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  )
}