
import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from 'recharts';
import {
  initializeCsrf,
  loginUser,
  registerUser,
  getCurrentUser,
  getDashboardStats,
  getApplications,
  getApplication,
  logoutUser,
  createApplication,
  updateApplication,
  deleteApplication,
  updateProfile,
changePassword,
} from './services/api';
import './App.css';

const EMPTY_STATS = {
  totalApplications: 0,
  interviews: 0,
  assessments: 0,
  offers: 0,
  rejections: 0,
  applicationsThisMonth: 0,
  interviewRate: 0,
  offerRate: 0,
  statusCounts: {},
  recentApplications: [],
  upcomingInterviews: [],
};


function getInterviewCountdown(interviewDate) {
  if (!interviewDate) return null;

  const dateKey = String(interviewDate).slice(0, 10);
  const [year, month, day] = dateKey.split('-').map(Number);

  if (!year || !month || !day) return null;

  const interviewDay = Date.UTC(year, month - 1, day);

  const today = new Date();
  const todayDay = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const daysRemaining = Math.round(
    (interviewDay - todayDay) / (1000 * 60 * 60 * 24)
  );

  if (daysRemaining < 0) return null;
  if (daysRemaining === 0) return 'Today!';
  if (daysRemaining === 1) return 'Tomorrow';

  return `${daysRemaining} Days to Go`;
}


function App() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [applications, setApplications] = useState([]);
  const [page, setPage] = useState('dashboard');
  const [selectedApplicationId, setSelectedApplicationId] = useState(null);
  const [applicationToEdit, setApplicationToEdit] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadDashboard() {
    const [statsData, applicationsData] = await Promise.all([
      getDashboardStats(),
      getApplications({ page: 1, limit: 5, sortBy: 'appliedDate', order: 'desc' }),
    ]);

    setStats(statsData.stats);
    setApplications(applicationsData.applications || []);
  }

  useEffect(() => {
    async function initialize() {
      try {
        await initializeCsrf();
        const result = await getCurrentUser();
        setUser(result.user || result);
        await loadDashboard();
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    initialize();
  }, []);

  async function handleAuth(event) {
    event.preventDefault();
    setError('');
    setBusy(true);

    const form = new FormData(event.currentTarget);
    const name = form.get('name');
    const email = form.get('email');
    const password = form.get('password');

    try {
      await initializeCsrf();

      if (authMode === 'register') {
        await registerUser({ name, email, password });
      } else {
        await loginUser({ email, password });
      }

      const result = await getCurrentUser();
      setUser(result.user || result);
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await logoutUser();
      setUser(null);
      setStats(EMPTY_STATS);
      setApplications([]);
      setPage('dashboard');
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return <div className="loading-screen">Loading CareerTrack...</div>;
  }

  if (!user) {
    return (
      <main className="auth-page">
        <div className="auth-card">
          <div className="brand-mark">C</div>
          <p className="eyebrow">YOUR CAREER, ORGANIZED</p>
          <h1>{authMode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
          <p className="muted">
            {authMode === 'login'
              ? 'Sign in to manage your job applications.'
              : 'Start tracking your career journey today.'}
          </p>

          {error && <div className="alert">{error}</div>}

          <form onSubmit={handleAuth}>
            {authMode === 'register' && (
              <label>
                Full name
                <input name="name" placeholder="Your name" required maxLength={100} />
              </label>
            )}

            <label>
              Email address
              <input name="email" type="email" placeholder="you@example.com" required />
            </label>

            <label>
              Password
              <input name="password" type="password" placeholder="Enter your password" required />
            </label>

            <button className="primary-button full-button" disabled={busy}>
              {busy ? 'Please wait...' : authMode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <p className="auth-switch">
            {authMode === 'login' ? "Don't have an account?" : 'Already have an account?'}
            <button onClick={() => {
              setAuthMode(authMode === 'login' ? 'register' : 'login');
              setError('');
            }}>
              {authMode === 'login' ? 'Create account' : 'Sign in'}
            </button>
          </p>
        </div>
      </main>
    );
  }

 const statusChartData = Object.entries(stats.statusCounts || {})
  .filter(([, count]) => count > 0)
  .map(([name, value]) => ({ name, value }));



const chartColors = [
  '#4776E6',
  '#8B5CF6',
  '#F59E0B',
  '#10B981',
  '#EF4444',
  '#64748B',
];

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-mark">C</span>
          <span>CareerTrack</span>
        </div>

        <p className="nav-heading">WORKSPACE</p>

        <button className={`nav-link ${page === 'dashboard' ? 'active' : ''}`}
          onClick={() => setPage('dashboard')}>
          <span>▦</span> Dashboard
        </button>

        <button className={`nav-link ${page === 'applications' ? 'active' : ''}`}
          onClick={() => setPage('applications')}>
          <span>▤</span> Applications
        </button>

        <button
  className={`nav-link ${page === 'pipeline' ? 'active' : ''}`}
  onClick={() => setPage('pipeline')}
>
  <span>▥</span> Pipeline
</button>

<button
  className={`nav-link ${page === 'calendar' ? 'active' : ''}`}
  onClick={() => setPage('calendar')}
>
  <span>▦</span> Calendar
</button>

<button
  className={`nav-link ${page === 'settings' ? 'active' : ''}`}
  onClick={() => setPage('settings')}
>
  <span>⚙</span> Profile & Settings
</button>




        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">{(user.name || 'U').charAt(0).toUpperCase()}</div>
            <div className="profile-info">
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </div>
          </div>
          <button className="logout-button" onClick={handleLogout}>↪ Sign out</button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="eyebrow">CAREER WORKSPACE</span>
          
<h1>
  {page === 'dashboard'
    ? 'Dashboard'
    : page === 'pipeline'
      ? 'Application Pipeline'
      : page === 'calendar'
        ? 'Application Calendar'
        : page === 'application-detail'
          ? 'Application Details'
          : page === 'settings'
            ? 'Profile & Settings'
            : 'Applications'}
</h1>

          </div>
          <div className="topbar-date">
            {new Date().toLocaleDateString('en-IN', {
              day: 'numeric', month: 'long', year: 'numeric',
            })}
          </div>
        </header>

        {error && <div className="alert">{error}</div>}

       
{page === 'dashboard' && (
  <div className="dashboard-v2">

    <section className="dashboard-hero">
      <div>
        <span className="hero-eyebrow">YOUR CAREER COMMAND CENTER</span>
        <h2>Welcome back, {user.name?.split(' ')[0] || 'there'}!</h2>
        <p>
          Track your opportunities, monitor your progress
          and take control of your job search.
        </p>
      </div>
      <button
        className="hero-button"
        onClick={() => setPage('applications')}
      >
        Manage applications →
      </button>
    </section>

    <section className="dashboard-metrics">
      <article className="metric-card">
        <span>Total applications</span>
        <h2>{stats.totalApplications}</h2>
        <small>All tracked opportunities</small>
      </article>

      <article className="metric-card">
        <span>Interviews</span>
        <h2>{stats.interviews}</h2>
        <small>Applications at interview stage</small>
      </article>

      <article className="metric-card">
        <span>Offers received</span>
        <h2>{stats.offers}</h2>
        <small>Current offer-stage applications</small>
      </article>

      <article className="metric-card">
        <span>Interview rate</span>
        <h2>{stats.interviewRate || 0}%</h2>
        <small>Interviews / total applications</small>
      </article>
    </section>

    <section className="dashboard-panels">

      <article className="dashboard-panel">
        <div className="panel-heading">
          <div>
            <h3>Application pipeline</h3>
            <p>Distribution across your job search</p>
          </div>
        </div>

        {statusChartData.length > 0 ? (
          <div className="pipeline-chart">
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={statusChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={65}
                  outerRadius={100}
                  paddingAngle={4}
                >
                  {statusChartData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={chartColors[index % chartColors.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="dashboard-empty">
            Your application pipeline will appear here
            once you add applications.
          </div>
        )}
      </article>

     
<article className="dashboard-panel">
  <div className="panel-heading">
    <div>
      <h3>Upcoming interviews</h3>
      <p>Your next scheduled opportunities</p>
    </div>
  </div>

  {stats.upcomingInterviews?.length > 0 ? (
    <div className="upcoming-list">
      {stats.upcomingInterviews.map((item) => {
        const countdown = getInterviewCountdown(item.interviewDate);

        return (
          <div className="upcoming-item" key={item._id}>
            <div className="interview-date">
              {new Date(item.interviewDate).toLocaleDateString(
                'en-IN',
                { day: '2-digit', month: 'short' }
              )}
            </div>

            <div className="interview-info">
              <strong>{item.companyName}</strong>
              <p>{item.jobTitle}</p>
              <small>
                {new Date(item.interviewDate).toLocaleTimeString(
                  'en-IN',
                  { hour: '2-digit', minute: '2-digit' }
                )}
              </small>
            </div>

            {countdown && (
              <div className="interview-countdown">
                <strong>{countdown}</strong>
              </div>
            )}
          </div>
        );
      })}
    </div>
  ) : (
    <div className="dashboard-empty">
      <span>📅</span>
      <strong>No upcoming interviews</strong>
      <p>
        Add an interview date to an application
        with Interview status to see it here.
      </p>
    </div>
  )}
</article>


    </section>

    <section className="dashboard-panels">

      <article className="dashboard-panel">
        <div className="panel-heading">
          <div>
            <h3>Career performance</h3>
            <p>Your current job-search metrics</p>
          </div>
        </div>

        <div className="performance-list">
          <div>
            <span>Applications this month</span>
            <strong>{stats.applicationsThisMonth}</strong>
          </div>
          <div>
            <span>Offer rate</span>
            <strong>{stats.offerRate || 0}%</strong>
          </div>
          <div>
            <span>Assessments</span>
            <strong>{stats.assessments}</strong>
          </div>
          <div>
            <span>Rejected applications</span>
            <strong>{stats.rejections}</strong>
          </div>
        </div>
      </article>

      <article className="dashboard-panel">
        <div className="panel-heading">
          <div>
            <h3>Job search action center</h3>
            <p>Things worth paying attention to</p>
          </div>
        </div>

        <div className="action-list">
          {stats.totalApplications === 0 ? (
            <p>Start by adding your first job application.</p>
          ) : (
            <>
              {stats.interviews === 0 && (
                <p>Review your applications and improve your interview opportunities.</p>
              )}
              {stats.assessments > 0 && (
                <p>You have {stats.assessments} assessment-stage applications to follow up on.</p>
              )}
              {stats.interviews > 0 && (
                <p>You have {stats.interviews} applications currently at interview stage.</p>
              )}
              {stats.offers > 0 && (
                <p>Congratulations! You have {stats.offers} offer-stage applications.</p>
              )}
            </>
          )}
        </div>
      </article>

    </section>

    <section className="dashboard-panel recent-panel">
      <div className="panel-heading">
        <div>
          <h3>Recent applications</h3>
          <p>Your latest job-search activity</p>
        </div>
        <button
          className="text-button"
          onClick={() => setPage('applications')}
        >
          View all →
        </button>
      </div>

      <ApplicationTable
        applications={applications}
        onEdit={null}
      />
    </section>

  </div>
)}

{page === 'applications' && (
  <ApplicationsPage
    onRefresh={loadDashboard}
    applicationToEdit={applicationToEdit}
    onEditHandled={() => setApplicationToEdit(null)}
    onViewApplication={(application) => {
      setSelectedApplicationId(application._id);
      setPage('application-detail');
    }}
  />
)}
        
        {page === 'pipeline' && (
  <KanbanBoard onRefresh={loadDashboard} />
)}

{page === 'calendar' && (
  <ApplicationCalendar
    onViewApplication={(application) => {
      setSelectedApplicationId(application._id);
      setPage('application-detail');
    }}
  />
)}

{page === 'application-detail' && (
  <ApplicationDetailPage
    applicationId={selectedApplicationId}
    onBack={() => setPage('applications')}
    onEdit={(application) => {
      setApplicationToEdit(application);
      setPage('applications');
    }}
    onDeleted={async () => {
      await loadDashboard();
      setSelectedApplicationId(null);
      setPage('applications');
    }}
  />
)}

{page === 'settings' && (
  <ProfileSettings
    user={user}
    stats={stats}
    onProfileUpdated={(updatedUser) => setUser(updatedUser)}
  />
)}

      </main>
    </div>
  );
}



function ApplicationTable({ applications, onEdit, onDelete, onView }) {
  if (!applications.length) {
    return <div className="empty-state">No applications yet. Your next opportunity starts here!</div>;
  }

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>COMPANY</th>
            <th>POSITION</th>
            <th>DATE APPLIED</th>
            <th>STATUS</th>
            {onEdit && <th>ACTIONS</th>}
          </tr>
        </thead>
        <tbody>
          {applications.map((application) => (
            <tr key={application._id}>
              <td>
  <button
    type="button"
    className="text-button"
    onClick={() => onView?.(application)}
  >
    {application.companyName}
  </button>
</td>
              <td>{application.jobTitle}</td>
              <td>{new Date(application.appliedDate).toLocaleDateString('en-IN')}</td>
              <td><span className={`status status-${application.status.toLowerCase()}`}>
                {application.status}
              </span></td>
            {(onEdit || onDelete) && (
  <td>
    <div className="table-actions">
      {onEdit && (
        <button
          className="text-button"
          onClick={() => onEdit(application)}
        >
          Edit
        </button>
      )}

      {onDelete && (
        <button
          className="delete-button"
          onClick={() => onDelete(application)}
        >
          Delete
        </button>
      )}
    </div>
  </td>
)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ApplicationsPage({
  onRefresh,
  onViewApplication,
  applicationToEdit,
  onEditHandled,
}) {
  const [applications, setApplications] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [editingApplication, setEditingApplication] = useState(null);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const result = await getApplications({
        search,
        status,
        page,
        limit: 10,
        sortBy: 'appliedDate',
        order: 'desc',
      });
      setApplications(result.applications || []);
      setPagination(result.pagination || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
async function handleCreateApplication(event) {
  event.preventDefault();
  setSaving(true);
  setFormError('');

  const formData = new FormData(event.currentTarget);
  const applicationData = Object.fromEntries(
  [...formData.entries()].filter(([, value]) => value !== '')
);

  try {
    await createApplication(applicationData);
    setShowForm(false);
    await load();
    await onRefresh();
  } catch (err) {
    setFormError(err.message || 'Failed to create application.');
  } finally {
    setSaving(false);
  }
}

async function handleUpdateApplication(event) {
  event.preventDefault();
  setSaving(true);
  setFormError('');

  const formData = new FormData(event.currentTarget);
  const applicationData = Object.fromEntries(
    [...formData.entries()].filter(([, value]) => value !== '')
  );

  try {
    await updateApplication(editingApplication._id, applicationData);
    setShowForm(false);
    setEditingApplication(null);
    await load();
    await onRefresh();
  } catch (err) {
    setFormError(err.message || 'Failed to update application.');
  } finally {
    setSaving(false);
  }
}
async function handleDeleteApplication(application) {
  const confirmed = window.confirm(
    `Are you sure you want to delete ${application.companyName} - ${application.jobTitle}?`
  );

  if (!confirmed) return;

  try {
    await deleteApplication(application._id);
    await load();
    await onRefresh();
  } catch (err) {
    alert(err.message || 'Failed to delete application.');
  }
}


  useEffect(() => {
    load();
  }, [search, status, page]);

  useEffect(() => {
  if (applicationToEdit) {
    setEditingApplication(applicationToEdit);
    setShowForm(true);
    setFormError('');
    onEditHandled?.();
  }
}, [applicationToEdit]);

  return (
    <section className="content-card">
      <div className="section-heading">
  <div>
    <h2>All applications</h2>
    <p>Manage and monitor your job search</p>
  </div>

  <button
    className="primary-button"
    onClick={() => {
  setShowForm(true);
  setFormError('');
}}
  >
    + Add Application
  </button>
</div>

{showForm && (
  <form
  className="content-card application-form"
  onSubmit={editingApplication ? handleUpdateApplication : handleCreateApplication}
>
    <div className="section-heading">
      <div>
        <h2>{editingApplication ? 'Edit Application' : 'Add New Application'}</h2>
<p>
  {editingApplication
    ? 'Update your job application details.'
    : 'Enter the details of your job application.'}
</p>      </div>
      <button type="button" className="text-button" onClick={() => setShowForm(false)}>
        Cancel
      </button>
    </div>

    {formError && <div className="alert">{formError}</div>}

    <div className="form-grid">
      <label>
        Company Name *
        <input
  name="companyName"
  required
  maxLength={120}
  placeholder="e.g. Google"
  defaultValue={editingApplication?.companyName || ''}
/>
      </label>

      <label>
        Job Title *
        <input
  name="jobTitle"
  required
  maxLength={120}
  placeholder="e.g. Software Developer"
  defaultValue={editingApplication?.jobTitle || ''}
/>
      </label>

      <label>
        Location
        <input
  name="location"
  placeholder="e.g. Chennai"
  defaultValue={editingApplication?.location || ''}
/>
      </label>

      <label>
        Job Type
        <select
  name="jobType"
  defaultValue={editingApplication?.jobType || ''}
>
          <option value="">Select job type</option>
          {['Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance'].map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </label>

      <label>
        Job URL
        <input
  name="jobUrl"
  type="url"
  placeholder="https://example.com/job"
  defaultValue={editingApplication?.jobUrl || ''}
/>
      </label>

      <label>
        Salary
        <input
  name="salary"
  placeholder="e.g. ₹5 LPA"
  defaultValue={editingApplication?.salary || ''}
/>
      </label>

      <label>
        Applied Date
        <input
  name="appliedDate"
  type="date"
  defaultValue={
    editingApplication?.appliedDate
      ? new Date(editingApplication.appliedDate).toISOString().slice(0, 10)
      : ''
  }
/>
      </label>

      <label>
        Status
        <select
  name="status"
  defaultValue={editingApplication?.status || 'Applied'}
>
          {['Applied', 'Interview', 'Assessment', 'Offer', 'Rejected', 'Withdrawn'].map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </label>

      <label>
        Interview Date
        <input
  name="interviewDate"
  type="date"
  defaultValue={
    editingApplication?.interviewDate
      ? new Date(editingApplication.interviewDate).toISOString().slice(0, 10)
      : ''
  }
/>
      </label>

      <label className="full-field">
        Notes
        <textarea
  name="notes"
  rows="3"
  placeholder="Add any notes about this application..."
  defaultValue={editingApplication?.notes || ''}
/>
      </label>
    </div>

    <button type="submit" className="primary-button" disabled={saving}>
      {saving
  ? 'Saving...'
  : editingApplication
    ? 'Update Application'
    : 'Save Application'}
    </button>
  </form>
)}

      <div className="filters">
        <input
          placeholder="Search company, role or location..."
          value={search}
          onChange={(event) => { setSearch(event.target.value); setPage(1); }}
        />
        <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {['Applied', 'Interview', 'Assessment', 'Offer', 'Rejected', 'Withdrawn'].map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </div>

      {error && <div className="alert">{error}</div>}
      {loading ? <div className="empty-state">Loading applications...</div> :
       <ApplicationTable
  applications={applications}
  onView={onViewApplication}
  onEdit={(application) => {
    setEditingApplication(application);
    setShowForm(true);
    setFormError('');
  }}
  onDelete={handleDeleteApplication}
/>}

      <div className="pagination">
        <span>{pagination.total || 0} applications</span>
        <div>
          <button disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
          <span>Page {page} of {Math.max(pagination.totalPages || 0, 1)}</span>
          <button disabled={page >= (pagination.totalPages || 1)}
            onClick={() => setPage((value) => value + 1)}>Next</button>
        </div>
      </div>
    </section>
  );
}


const PIPELINE_STATUSES = [
  'Applied',
  'Interview',
  'Assessment',
  'Offer',
  'Rejected',
  'Withdrawn',
];


function ApplicationDetailPage({
  applicationId,
  onBack,
  onEdit,
  onDeleted,
}) {
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadApplication() {
      setLoading(true);
      setError('');

      try {
        const result = await getApplication(applicationId);

        if (active) {
          setApplication(result.application);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load application.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadApplication();

    return () => {
      active = false;
    };
  }, [applicationId]);

  if (loading) {
    return (
      <section className="content-card">
        Loading application details...
      </section>
    );
  }

  if (error || !application) {
    return (
      <section className="content-card">
        <button className="text-button" onClick={onBack}>
          ← Back to applications
        </button>
        <div className="alert">
          {error || 'Application not found.'}
        </div>
      </section>
    );
  }

  const activity = [...(application.activity || [])].reverse();

  function formatDate(value) {
    if (!value) return 'Not provided';

    return new Date(value).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  }

  return (
    <section className="application-detail-page">
      <button className="text-button" onClick={onBack}>
        ← Back to applications
      </button>

     <div className="content-card detail-hero">
  <div>
    <span className="eyebrow">APPLICATION DETAILS</span>
    <h2>{application.companyName}</h2>
    <p>{application.jobTitle}</p>
  </div>

  <div className="detail-header-actions">
    <span className={`status status-${application.status.toLowerCase()}`}>
      {application.status}
    </span>

    <button
      type="button"
      className="primary-button"
      onClick={() => onEdit(application)}
    >
      Edit Application
    </button>

    <button
      type="button"
      className="delete-button"
      onClick={async () => {
        const confirmed = window.confirm(
          `Delete ${application.companyName} - ${application.jobTitle}?`
        );

        if (!confirmed) return;

        try {
          await deleteApplication(application._id);
          await onDeleted();
        } catch (err) {
          alert(err.message || 'Failed to delete application.');
        }
      }}
    >
      Delete Application
    </button>
  </div>
</div>

      <div className="detail-grid">
        <article className="content-card">
          <h3>Application information</h3>

          <div className="detail-info-list">
            <div>
              <span>Company</span>
              <strong>{application.companyName}</strong>
            </div>

            <div>
              <span>Job title</span>
              <strong>{application.jobTitle}</strong>
            </div>

            <div>
              <span>Location</span>
              <strong>{application.location || 'Not provided'}</strong>
            </div>

            <div>
              <span>Job type</span>
              <strong>{application.jobType || 'Not provided'}</strong>
            </div>

            <div>
              <span>Salary</span>
              <strong>{application.salary || 'Not provided'}</strong>
            </div>

            <div>
              <span>Applied date</span>
              <strong>{formatDate(application.appliedDate)}</strong>
            </div>

            <div>
              <span>Interview date</span>
              <strong>{formatDate(application.interviewDate)}</strong>
            </div>
          </div>

          {application.jobUrl && (
            <a
              className="text-button"
              href={application.jobUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              View job posting ↗
            </a>
          )}
        </article>

        <article className="content-card">
          <h3>Notes</h3>
          <p className="detail-notes">
            {application.notes || 'No notes added yet.'}
          </p>
        </article>
      </div>

      <article className="content-card detail-activity">
        <h3>Application activity</h3>
        <p>Your application history and updates.</p>

        {activity.length > 0 ? (
          <div className="activity-timeline">
            {activity.map((event, index) => (
              <div className="activity-item" key={`${event.createdAt}-${index}`}>
                <span className="activity-dot" />

                <div>
                  <strong>{event.message}</strong>
                  <small>{formatDate(event.createdAt)}</small>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            No activity history available for this application yet.
          </div>
        )}
      </article>
    </section>
  );
}


function KanbanBoard({ onRefresh }) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [draggedId, setDraggedId] = useState(null);

  async function loadBoard() {
    setLoading(true);
    setError('');

    try {
      const result = await getApplications({
        page: 1,
        limit: 100,
        sortBy: 'appliedDate',
        order: 'desc',
      });

      setApplications(result.applications || []);
    } catch (err) {
      setError(err.message || 'Unable to load the pipeline.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBoard();
  }, []);

  async function handleDrop(event, newStatus) {
    event.preventDefault();

    const applicationId =
      event.dataTransfer.getData('text/plain') || draggedId;

    setDraggedId(null);

    if (!applicationId) return;

    const application = applications.find(
      (item) => item._id === applicationId
    );

    if (!application || application.status === newStatus) return;

    const previousApplications = applications;

    // Update the board immediately for a responsive experience.
    setApplications((current) =>
      current.map((item) =>
        item._id === applicationId
          ? { ...item, status: newStatus }
          : item
      )
    );

    setUpdatingId(applicationId);
    setError('');

    try {
      await updateApplication(applicationId, {
        status: newStatus,
      });

      await onRefresh();
    } catch (err) {
      setApplications(previousApplications);
      setError(err.message || 'Could not update application status.');
    } finally {
      setUpdatingId(null);
    }
  }

  function handleDragStart(event, application) {
    setDraggedId(application._id);
    event.dataTransfer.setData('text/plain', application._id);
    event.dataTransfer.effectAllowed = 'move';
  }

  if (loading) {
    return (
      <div className="kanban-loading">
        Loading your application pipeline...
      </div>
    );
  }

  return (
    <section className="kanban-page">
      <div className="kanban-intro">
        <div>
          <h2>Your job search pipeline</h2>
          <p>
            Drag an application into another column to update its status.
            Changes are saved to your account.
          </p>
        </div>

        <button className="text-button" onClick={loadBoard}>
          ↻ Refresh
        </button>
      </div>

      {error && <div className="alert">{error}</div>}

      <div className="kanban-summary">
        <div>
          <span>Total opportunities</span>
          <strong>{applications.length}</strong>
        </div>

        {PIPELINE_STATUSES.map((status) => (
          <div key={status}>
            <span>{status}</span>
            <strong>
              {applications.filter(
                (item) => item.status === status
              ).length}
            </strong>
          </div>
        ))}
      </div>

      <div className="kanban-board">
        {PIPELINE_STATUSES.map((status) => {
          const columnApplications = applications.filter(
            (item) => item.status === status
          );

          return (
            <div
              className={`kanban-column kanban-${status.toLowerCase()}`}
              key={status}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => handleDrop(event, status)}
            >
              <div className="kanban-column-heading">
                <div>
                  <span className="kanban-status-dot" />
                  <h3>{status}</h3>
                </div>

                <span className="kanban-count">
                  {columnApplications.length}
                </span>
              </div>

              <div className="kanban-cards">
                {columnApplications.map((application) => (
                  <article
                    className={`kanban-card ${
                      draggedId === application._id ? 'is-dragging' : ''
                    }`}
                    key={application._id}
                    draggable={updatingId !== application._id}
                    onDragStart={(event) =>
                      handleDragStart(event, application)
                    }
                    onDragEnd={() => setDraggedId(null)}
                  >
                    <div className="kanban-card-top">
                      <span className="kanban-company">
                        {application.companyName}
                      </span>

                      <span className="kanban-grip" title="Drag to move">
                        ⠿
                      </span>
                    </div>

                    <h4>{application.jobTitle}</h4>

                    {application.location && (
                      <p className="kanban-location">
                        <span>⌖</span> {application.location}
                      </p>
                    )}

                    <div className="kanban-card-footer">
                      <span>
                        Applied{' '}
                        {application.appliedDate
                          ? new Date(
                              application.appliedDate
                            ).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                            })
                          : '—'}
                      </span>

                      {updatingId === application._id && (
                        <span className="kanban-saving">Saving...</span>
                      )}
                    </div>
                  </article>
                ))}

                {columnApplications.length === 0 && (
                  <div className="kanban-empty">
                    Drop applications here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="kanban-hint">
        Tip: Drag a card between columns to change its application status.
        You can still edit all other details from the Applications page.
      </p>
    </section>
  );
}


function ApplicationCalendar({ onViewApplication }) {
  const [applications, setApplications] = useState([]);
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadApplications() {
      try {
        setLoading(true);
        setError('');

        const result = await getApplications({
          page: 1,
          limit: 100,
          sortBy: 'appliedDate',
          order: 'asc',
        });

        if (!cancelled) {
          setApplications(result.applications || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load calendar events.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadApplications();

    return () => {
      cancelled = true;
    };
  }, []);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthLabel = currentMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const todayKey = [
    new Date().getFullYear(),
    String(new Date().getMonth() + 1).padStart(2, '0'),
    String(new Date().getDate()).padStart(2, '0'),
  ].join('-');

  function getDateKey(value) {
    if (!value) return null;

    const datePart = String(value).slice(0, 10);

    return /^\d{4}-\d{2}-\d{2}$/.test(datePart)
      ? datePart
      : null;
  }

  const eventsByDate = {};

  applications.forEach((application) => {
    const appliedKey = getDateKey(application.appliedDate);

    if (appliedKey) {
      eventsByDate[appliedKey] ??= [];
      eventsByDate[appliedKey].push({
        application,
        type: 'applied',
        label: 'Applied',
      });
    }

    const interviewKey = getDateKey(application.interviewDate);

    if (interviewKey) {
      eventsByDate[interviewKey] ??= [];
      eventsByDate[interviewKey].push({
        application,
        type: 'interview',
        label: 'Interview',
      });
    }
  });

  function changeMonth(offset) {
    setCurrentMonth(new Date(year, month + offset, 1));
  }

  function goToToday() {
    setCurrentMonth(new Date());
  }

  if (loading) {
    return <div className="calendar-message">Loading calendar...</div>;
  }

  if (error) {
    return <div className="calendar-message calendar-error">{error}</div>;
  }

  return (
    <section className="calendar-page">
      <div className="calendar-header">
        <div>
          <h2>Application Calendar</h2>
          <p>Track your application and interview dates.</p>
        </div>

        <div className="calendar-controls">
          <button onClick={goToToday} className="calendar-today-btn">
            Today
          </button>

          <button
            onClick={() => changeMonth(-1)}
            className="calendar-nav-btn"
            aria-label="Previous month"
          >
            ‹
          </button>

          <h3>{monthLabel}</h3>

          <button
            onClick={() => changeMonth(1)}
            className="calendar-nav-btn"
            aria-label="Next month"
          >
            ›
          </button>
        </div>
      </div>

      <div className="calendar-legend">
        <span><i className="legend-dot applied-dot" /> Application date</span>
        <span><i className="legend-dot interview-dot" /> Interview date</span>
      </div>

      <div className="calendar-grid">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div className="calendar-weekday" key={day}>
            {day}
          </div>
        ))}

        {Array.from({ length: firstDay }, (_, index) => (
          <div className="calendar-day empty-day" key={`empty-${index}`} />
        ))}

        {Array.from({ length: daysInMonth }, (_, index) => {
          const day = index + 1;
          const dateKey = [
            year,
            String(month + 1).padStart(2, '0'),
            String(day).padStart(2, '0'),
          ].join('-');

          const events = eventsByDate[dateKey] || [];
          const isToday = dateKey === todayKey;

          return (
            <div
              className={`calendar-day ${isToday ? 'today' : ''}`}
              key={dateKey}
            >
              <span className="calendar-day-number">{day}</span>

              <div className="calendar-events">
                {events.map((event) => (
                  <button
                    key={`${event.application._id}-${event.type}`}
                    className={`calendar-event ${event.type}-event`}
                    title={`${event.label}: ${event.application.companyName} – ${event.application.jobTitle}`}
                    onClick={() => onViewApplication(event.application)}
                  >
                    <strong>{event.type === 'interview' ? '● ' : '○ '}</strong>
                    {event.application.companyName}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="calendar-summary">
        <span>{applications.length} applications loaded</span>
        <span>
          {Object.values(eventsByDate).reduce(
            (total, events) => total + events.length,
            0
          )} calendar events
        </span>
      </div>
    </section>
  );
}


function ProfileSettings({ user, stats, onProfileUpdated }) {
  const [name, setName] = useState(user.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    setName(user.name || '');
  }, [user.name]);

  async function handleProfileSubmit(event) {
    event.preventDefault();
    setSavingProfile(true);
    setProfileMessage('');
    setProfileError('');

    try {
      const result = await updateProfile({ name });
      onProfileUpdated(result.user);
      setProfileMessage('Your profile was updated successfully.');
    } catch (err) {
      setProfileError(err.message || 'Unable to update your profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setPasswordMessage('');
    setPasswordError('');

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setSavingPassword(true);

    try {
      const result = await changePassword({
        currentPassword,
        newPassword,
      });

      setPasswordMessage(result.message || 'Password changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordError(err.message || 'Unable to change your password.');
    } finally {
      setSavingPassword(false);
    }
  }

  const metrics = [
    ['Total Applications', stats.totalApplications || 0],
    ['Interviews', stats.interviews || 0],
    ['Assessments', stats.assessments || 0],
    ['Offers Received', stats.offers || 0],
    ['Rejected', stats.rejections || 0],
    ['Applications This Month', stats.applicationsThisMonth || 0],
  ];

  return (
    <section className="settings-page">
      <div className="settings-intro">
        <h2>Account overview</h2>
        <p>Manage your personal information and track your career progress.</p>
      </div>

      <article className="content-card settings-profile-card">
        <div className="settings-section-heading">
          <div>
            <h3>Personal Information</h3>
            <p>Update the details associated with your account.</p>
          </div>
          <div className="settings-avatar">
            {(user.name || 'U').charAt(0).toUpperCase()}
          </div>
        </div>

        <form onSubmit={handleProfileSubmit}>
          <div className="settings-form-grid">
            <label>
              Full Name
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={100}
                required
              />
            </label>

            <label>
              Email Address
              <input value={user.email || ''} readOnly disabled />
            </label>

            <label>
              Account Created
              <input
                value={
                  user.createdAt
                    ? new Date(user.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                      })
                    : 'Not available'
                }
                readOnly
                disabled
              />
            </label>
          </div>

          {profileMessage && (
            <p className="settings-success">{profileMessage}</p>
          )}
          {profileError && (
            <p className="settings-error">{profileError}</p>
          )}

          <button
            className="primary-button"
            type="submit"
            disabled={savingProfile}
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </article>

      <article className="content-card settings-password-card">
        <h3>Change Password</h3>
        <p>Verify your current password before choosing a new one.</p>

        <form onSubmit={handlePasswordSubmit}>
          <div className="settings-form-grid">
            <label>
              Current Password
              <input
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
            </label>

            <label>
              New Password
              <input
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                required
              />
            </label>

            <label>
              Confirm New Password
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                required
              />
            </label>
          </div>

          {passwordMessage && (
            <p className="settings-success">{passwordMessage}</p>
          )}
          {passwordError && (
            <p className="settings-error">{passwordError}</p>
          )}

          <button
            className="primary-button"
            type="submit"
            disabled={savingPassword}
          >
            {savingPassword ? 'Updating...' : 'Change Password'}
          </button>
        </form>
      </article>

      <div className="settings-intro settings-stats-heading">
        <h2>My Career Statistics</h2>
        <p>Your application performance at a glance.</p>
      </div>

      <div className="settings-stats-grid">
        {metrics.map(([label, value]) => (
          <article className="metric-card" key={label}>
            <span>{label}</span>
            <h2>{value}</h2>
          </article>
        ))}

        <article className="metric-card">
          <span>Interview Rate</span>
          <h2>{stats.interviewRate || 0}%</h2>
        </article>

        <article className="metric-card">
          <span>Offer Rate</span>
          <h2>{stats.offerRate || 0}%</h2>
        </article>
      </div>
    </section>
  );
}


export default App;
