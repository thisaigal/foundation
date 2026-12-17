import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { hasPermission } from '../../utils/rbac';
import StatCard from '../components/StatCard';

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

const WORKSPACE_CARDS = [
  {
    to: '/admin/assistance-requests',
    permission: 'ASSISTANCE_INTAKE',
    title: 'Assistance Applications',
    desc: 'See who applied for urgent help, review their contact & story, accept or reject, and optionally publish as an Urgent Donation card.'
  },
  {
    to: '/admin/urgent-donations',
    permission: 'HELP_REQUESTS',
    title: 'Urgent Donation Cards',
    desc: 'Add, edit, reorder, or delete the Urgent Donation Requirements cards displayed on the public Homepage.'
  },
  {
    to: '/admin/content',
    permission: 'CONTENT',
    title: 'Content Studio',
    desc: 'Edit homepage hero text, rotating 3-second banner posters, and cards across Programmes, Institutions, Campaigns, and News.'
  },
  {
    to: '/admin/institutions',
    permission: 'INSTITUTIONS',
    title: 'Institutions',
    desc: 'Add, edit, or delete specialised NGO institutions (CEDIS, SAYN, BCT, SUGAM) and update their photos and details.'
  },
  {
    to: '/admin/programmes',
    permission: 'PROGRAMMES',
    title: 'Programmes',
    desc: 'Add, edit, or delete humanitarian programmes and update programme cover images.'
  },
  {
    to: '/admin/campaigns',
    permission: 'CAMPAIGNS',
    title: 'Campaigns',
    desc: 'Manage fundraising campaigns, funding goals, featured status, and campaign images.'
  },
  {
    to: '/admin/activities',
    permission: 'CONTENT',
    title: 'Activity Cards',
    desc: 'Add, edit, change photos, or delete the field activity cards displayed on /activities.'
  },
  {
    to: '/admin/donations',
    permission: 'DONATIONS',
    title: 'Donations & Lookup',
    desc: 'Inspect verified donations and search donor payment history by Unique ID, Receipt, or Email.'
  },
  {
    to: '/admin/volunteers',
    permission: 'VOLUNTEERS',
    title: 'Volunteers & Inbox',
    desc: 'Approve or reject volunteer applications and review CSR partnerships and contact enquiries.'
  }
];

export default function Dashboard() {
  const {
    user,
    donations,
    volunteers,
    campaigns,
    institutions,
    programmes,
    assistanceRequests,
    urgentDonations
  } = useAuth();

  const successful = donations.filter((d) => d.status === 'SUCCESS');
  const totalAmount = successful.reduce((sum, d) => sum + Number(d.amount || 0), 0);
  const pendingIntake = assistanceRequests.filter((r) => r.status === 'PENDING_VERIFICATION').length;
  const activeUrgentCards = (urgentDonations || []).filter((u) => u.active !== false).length;
  const visibleGuides = WORKSPACE_CARDS.filter((card) => hasPermission(user, card.permission));

  return (
    <div>
      <div className="d-flex justify-content-between align-items-end mb-4 flex-wrap gap-2">
        <div>
          <span className="admin-eyebrow">Live operational overview</span>
          <h2 className="fw-bold text-ngo-primary mb-1">Dashboard Overview</h2>
          <p className="text-muted mb-0">
            Structured control centre for urgent aid intake, public website cards, donations, and community enquiries.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          {hasPermission(user, 'ASSISTANCE_INTAKE') && (
            <Link to="/admin/assistance-requests" className="btn btn-ngo-primary">
              Review Applications ({pendingIntake} pending)
            </Link>
          )}
          {hasPermission(user, 'CONTENT') && (
            <Link to="/admin/content" className="btn btn-outline-primary">
              Open Content Studio
            </Link>
          )}
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-md-6 col-xl-2">
          <StatCard label="Verified Donations" value={money(totalAmount)} sub={`${successful.length} successful`} />
        </div>
        <div className="col-md-6 col-xl-2">
          <StatCard label="Aid Applications" value={assistanceRequests.length} sub={`${pendingIntake} pending review`} />
        </div>
        <div className="col-md-6 col-xl-2">
          <StatCard label="Urgent Cards" value={activeUrgentCards} sub="Live on Homepage" />
        </div>
        <div className="col-md-6 col-xl-2">
          <StatCard label="Institutions" value={institutions.length} sub={`${programmes.length} programmes`} />
        </div>
        <div className="col-md-6 col-xl-2">
          <StatCard label="Active Campaigns" value={campaigns.filter((c) => c.status === 'ACTIVE').length} sub={`${campaigns.length} total`} />
        </div>
        <div className="col-md-6 col-xl-2">
          <StatCard label="Volunteers" value={volunteers.length} sub="Applications" />
        </div>
      </div>

      <div className="card ngo-card p-4 mb-4">
        <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
          <div>
            <h4 className="fw-bold text-ngo-primary mb-1">Admin Modules &amp; What Each Section Does</h4>
            <p className="text-muted small mb-0">Select any section below to add, edit, update images, or remove records.</p>
          </div>
        </div>
        <div className="row g-3">
          {visibleGuides.map((guide) => (
            <div className="col-md-6 col-xl-3" key={guide.to}>
              <Link to={guide.to} className="card h-100 p-3 text-decoration-none border bg-light">
                <div className="fw-bold text-ngo-primary mb-1">{guide.title} &rarr;</div>
                <p className="small text-muted mb-0">{guide.desc}</p>
              </Link>
            </div>
          ))}
        </div>
      </div>

      <div className="row g-4">
        <div className="col-xl-6">
          <div className="card ngo-card p-4 h-100">
            <div className="d-flex justify-content-between mb-3">
              <div>
                <h4 className="fw-bold text-ngo-primary mb-1">Campaign Performance</h4>
                <p className="text-muted small mb-0">Raised amount compared across active campaigns.</p>
              </div>
              <Link to="/admin/campaigns" className="small text-ngo-secondary fw-semibold">Manage</Link>
            </div>
            {campaigns.length > 0 ? campaigns.map((campaign) => (
              <div className="mb-3" key={campaign.id}>
                <div className="d-flex justify-content-between small mb-1">
                  <span className="fw-semibold">{campaign.title}</span>
                  <span>{money(campaign.raisedAmount)} / {money(campaign.goalAmount)}</span>
                </div>
                <div className="progress" style={{ height: 9 }}>
                  <div
                    className="progress-bar"
                    style={{ width: `${Math.min((Number(campaign.raisedAmount || 0) / Number(campaign.goalAmount || 1)) * 100, 100)}%` }}
                  />
                </div>
              </div>
            )) : <div className="text-muted small">No campaigns added yet.</div>}
          </div>
        </div>

        <div className="col-xl-6">
          <div className="card ngo-card p-4 h-100">
            <div className="d-flex justify-content-between mb-3">
              <div>
                <h4 className="fw-bold text-ngo-primary mb-1">Recent Donations</h4>
                <p className="text-muted small mb-0">Latest contributions recorded by the platform.</p>
              </div>
              <Link to="/admin/donations" className="small text-ngo-secondary fw-semibold">View all</Link>
            </div>
            {donations.length > 0 ? (
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Donor</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {donations.slice(0, 5).map((d) => (
                      <tr key={d.id}>
                        <td>
                          {d.donorName || 'Anonymous'}
                          <div className="small text-muted">{d.donorEmail}</div>
                        </td>
                        <td>{money(d.amount)}</td>
                        <td>
                          <span className={`badge ${d.status === 'SUCCESS' ? 'bg-success' : d.status === 'PENDING' ? 'bg-warning text-dark' : 'bg-danger'}`}>
                            {d.status}
                          </span>
                        </td>
                        <td>{d.createdAt || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-muted py-3">No donations recorded yet.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
