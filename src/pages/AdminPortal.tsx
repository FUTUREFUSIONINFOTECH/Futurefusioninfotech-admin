import React, { useEffect, useState } from 'react';
import {
  Bell,
  Briefcase,
  Building2,
  ClipboardList,
  Clock3,
  CreditCard,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Globe,
  Handshake,
  LayoutDashboard,
  LogOut,
  MessageSquareHeart,
  MessageSquareMore,
  Receipt,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  seedSampleWorkspaceData,
  subscribeCollection,
  updateRecord,
  where,
} from '../lib/firestoreService';
import { AdminDashboardTab } from '../components/admin/AdminDashboardTab';
import { AdminCrmTab } from '../components/admin/AdminCrmTab';
import { AdminOperationsTab } from '../components/admin/AdminOperationsTab';
import { AdminFinanceTab } from '../components/admin/AdminFinanceTab';
import { PortalLoginView } from '../components/PortalLoginView';
import {
  Customer,
  Enquiry,
  Invoice,
  JobApplication,
  NotificationItem,
  Payment,
  Project,
  ProjectFeedback,
  Quotation,
  SupportTicket,
  USER_ROLE_LABELS,
  UserProfile,
} from '../types/domain';

interface AdminPortalProps {
  onSwitchWorkspace: (target: 'public' | 'admin' | 'client') => void;
}

type AdminTab =
  | 'dashboard'
  | 'enquiries'
  | 'customers'
  | 'projects'
  | 'quotations'
  | 'payments'
  | 'invoices'
  | 'feedbacks'
  | 'tickets'
  | 'cms'
  | 'careers'
  | 'partners'
  | 'reports'
  | 'users'
  | 'automation';

const UPCOMING_MODULE_INFO: Record<
  'cms' | 'careers' | 'partners' | 'reports' | 'users' | 'automation',
  { title: string; summary: string; roadmapPhase: string; plannedFeatures: string[] }
> = {
  cms: {
    title: 'Website CMS',
    summary:
      'Your primary company website is hosted at futurefusioninfotech.com. No-code CMS syncing for landing pages, blogs, and SEO metadata is scheduled for a future phase.',
    roadmapPhase: 'Under Development — Coming Soon',
    plannedFeatures: [
      'Direct content sync with futurefusioninfotech.com',
      'Portfolio case studies and testimonial publishing',
      'SEO meta title & OpenGraph editor',
    ],
  },
  careers: {
    title: 'Careers & Hiring',
    summary:
      'Vacancy publishing, candidate resume screening, and interview scheduling workflows are currently under development.',
    roadmapPhase: 'Under Development — Coming Soon',
    plannedFeatures: [
      'Job vacancy builder with department filters',
      'Resume parser and candidate pipeline (Applied to Selected)',
      'Automated interview calendar invites',
    ],
  },
  partners: {
    title: 'Partner Network & Commissions',
    summary:
      'Franchise, Reseller, Referral, and Channel Partner onboarding with commission ledger tracking is planned for an upcoming release.',
    roadmapPhase: 'Under Development — Coming Soon',
    plannedFeatures: [
      'Partner portal registration & referral code attribution',
      'Tiered commission calculation on settled invoices',
      'Partner payout statements',
    ],
  },
  reports: {
    title: 'Reports & GST Exports',
    summary:
      'Consolidated financial reports, GST filing exports, and multi-period lead analytics are currently under development.',
    roadmapPhase: 'Under Development — Coming Soon',
    plannedFeatures: [
      'Monthly GSTR-1 & GST tax summary export',
      'Sales conversion & project profitability ledger',
      'Scheduled PDF and Excel exports',
    ],
  },
  users: {
    title: 'Team Roles & Audit Control',
    summary:
      'Granular multi-department role provisioning and compliance audit trails are currently under development.',
    roadmapPhase: 'Under Development — Coming Soon',
    plannedFeatures: [
      'Department RBAC presets (Sales, PM, Accounts, HR, Support)',
      'Activity audit log filters and session controls',
      'Team workload & project assignment rules',
    ],
  },
  automation: {
    title: 'WhatsApp & Email Automation',
    summary:
      'Automated WhatsApp Business API alerts, quotation follow-up reminders, and Razorpay payment nudges are currently under development.',
    roadmapPhase: 'Under Development — Coming Soon',
    plannedFeatures: [
      'Official WhatsApp Business API template triggers',
      'Automated advance payment reminders on approved quotes',
      'Client milestone status email digests',
    ],
  },
};

export const AdminPortal: React.FC<AdminPortalProps> = ({ onSwitchWorkspace }) => {
  const { firebaseUser, profile, role, permissions, isStaff, isAdmin, emailVerified, loading, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [showNotifs, setShowNotifs] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [feedbacks, setFeedbacks] = useState<ProjectFeedback[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (!firebaseUser || !emailVerified || !isStaff) return;

    const unsubs: (() => void)[] = [];
    const uid = firebaseUser.uid;
    const noop = () => {};

    if (isAdmin) {
      unsubs.push(subscribeCollection<Enquiry>('enquiries', setEnquiries, [], noop));
      unsubs.push(subscribeCollection<Customer>('customers', setCustomers, [], noop));
      unsubs.push(subscribeCollection<Project>('projects', setProjects, [], noop));
      unsubs.push(subscribeCollection<Quotation>('quotations', setQuotations, [], noop));
      unsubs.push(subscribeCollection<Payment>('payments', setPayments, [], noop));
      unsubs.push(subscribeCollection<Invoice>('invoices', setInvoices, [], noop));
      unsubs.push(subscribeCollection<ProjectFeedback>('feedbacks', setFeedbacks, [], noop));
      unsubs.push(subscribeCollection<SupportTicket>('supportTickets', setTickets, [], noop));
      unsubs.push(subscribeCollection<JobApplication>('applications', setApplications, [], noop));
      unsubs.push(subscribeCollection<UserProfile & { id: string }>('users', setUsers, [], noop));
      unsubs.push(subscribeCollection<NotificationItem>('notifications', setNotifications, [], noop));
    } else {
      unsubs.push(subscribeCollection<Enquiry>('enquiries', setEnquiries, [where('assignedUid', '==', uid)], noop));
      unsubs.push(subscribeCollection<Project>('projects', setProjects, [where('managerUid', '==', uid)], noop));
      unsubs.push(subscribeCollection<ProjectFeedback>('feedbacks', setFeedbacks, [where('projectManagerUid', '==', uid)], noop));
      unsubs.push(subscribeCollection<NotificationItem>('notifications', setNotifications, [where('recipientUid', '==', uid)], noop));
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [firebaseUser, emailVerified, isStaff, isAdmin]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm font-semibold text-slate-600">Loading Admin Console...</div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <PortalLoginView portalType="admin" onSwitchWorkspace={onSwitchWorkspace} />;
  }

  if (!emailVerified) {
    return (
      <PortalLoginView
        portalType="admin"
        onSwitchWorkspace={onSwitchWorkspace}
        verificationMode
      />
    );
  }

  if (!isStaff) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 space-y-5">
          <h2 className="text-xl font-bold text-slate-900">Customer Account Detected</h2>
          <p className="text-sm text-slate-600">
            You are signed in as <strong>{firebaseUser.email}</strong> with the <strong>{USER_ROLE_LABELS[role]}</strong> role. Staff access is required for the Admin CRM console.
          </p>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => onSwitchWorkspace('client')}
              className="w-full py-2.5 px-4 bg-[#0B3D91] text-white text-sm font-semibold rounded-lg"
            >
              Go to Customer Portal
            </button>
            <button
              type="button"
              onClick={() => onSwitchWorkspace('public')}
              className="w-full py-2.5 px-4 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg"
            >
              Return to Public Website
            </button>
            <button
              type="button"
              onClick={signOut}
              className="w-full py-2 text-xs text-slate-500 hover:text-slate-900"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeNavItems: { id: AdminTab; label: string; icon: React.ReactNode; allowed: boolean; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" />, allowed: permissions.dashboard },
    { id: 'enquiries', label: 'Enquiry CRM', icon: <ClipboardList className="w-4 h-4" />, allowed: permissions.enquiries, badge: enquiries.filter((e) => e.stage === 'New Lead').length },
    { id: 'customers', label: 'Customers & Logins', icon: <Building2 className="w-4 h-4" />, allowed: permissions.customers },
    { id: 'projects', label: 'Projects', icon: <FolderKanban className="w-4 h-4" />, allowed: permissions.projects },
    { id: 'quotations', label: 'Project Quotation PDF', icon: <FileText className="w-4 h-4" />, allowed: permissions.quotations },
    { id: 'payments', label: 'Advance Payment', icon: <CreditCard className="w-4 h-4" />, allowed: permissions.payments },
    { id: 'invoices', label: 'Invoices & Receipts', icon: <Receipt className="w-4 h-4" />, allowed: permissions.invoices },
    { id: 'feedbacks', label: 'Feedback & Support', icon: <MessageSquareHeart className="w-4 h-4" />, allowed: permissions.feedbacks, badge: feedbacks.filter((f) => f.status === 'Open').length },
  ];

  const upcomingNavItems: { id: keyof typeof UPCOMING_MODULE_INFO; label: string; icon: React.ReactNode }[] = [
    { id: 'cms', label: 'Website CMS', icon: <Globe className="w-4 h-4" /> },
    { id: 'careers', label: 'Careers & Hiring', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'partners', label: 'Partner Network', icon: <Handshake className="w-4 h-4" /> },
    { id: 'reports', label: 'Reports & Exports', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'users', label: 'Team Roles & Audit', icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'automation', label: 'WhatsApp & Email Auto', icon: <MessageSquareMore className="w-4 h-4" /> },
  ];

  const unreadNotifs = notifications.filter((n) => !n.isRead).length;

  async function handleSeedSample() {
    if (!firebaseUser) return;
    setSeeding(true);
    try {
      await seedSampleWorkspaceData(firebaseUser.uid, firebaseUser.email || '');
    } finally {
      setSeeding(false);
    }
  }

  const isUpcomingTab = (tab: AdminTab): tab is keyof typeof UPCOMING_MODULE_INFO =>
    tab in UPCOMING_MODULE_INFO;

  const activeBreadcrumbLabel =
    activeNavItems.find((i) => i.id === activeTab)?.label ||
    upcomingNavItems.find((i) => i.id === activeTab)?.label ||
    activeTab;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-950 text-slate-200 flex flex-col shrink-0 border-r border-slate-800">
        <div className="p-5 border-b border-slate-800">
          <div className="text-sm font-bold text-white font-display">Future Fusion CRM</div>
          <div className="text-xs text-slate-400 mt-0.5 truncate">admin.futurefusioninfotech.com</div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-4">
          <div className="space-y-1">
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Core CRM &amp; ERP
            </div>
            {activeNavItems
              .filter((item) => item.allowed)
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    activeTab === item.id
                      ? 'bg-[#0B3D91] text-white'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="font-mono-tabular text-[11px] bg-slate-800 text-sky-300 px-1.5 py-0.5 rounded">
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
          </div>

          <div className="space-y-1 pt-2 border-t border-slate-800">
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Upcoming Modules
            </div>
            {upcomingNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === item.id
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="text-[10px] font-semibold text-amber-300/90 shrink-0">
                  Soon
                </span>
              </button>
            ))}
          </div>
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <div className="text-xs font-semibold text-white truncate">{profile?.displayName}</div>
          <div className="text-[11px] text-sky-300">{USER_ROLE_LABELS[role]}</div>
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => onSwitchWorkspace('public')}
              className="flex-1 py-1.5 px-2 text-[11px] font-semibold bg-slate-900 text-slate-200 rounded border border-slate-700 hover:bg-slate-800 text-center"
            >
              Website
            </button>
            <button
              type="button"
              onClick={() => onSwitchWorkspace('client')}
              className="flex-1 py-1.5 px-2 text-[11px] font-semibold bg-slate-900 text-slate-200 rounded border border-slate-700 hover:bg-slate-800"
            >
              Client Portal
            </button>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs text-slate-400 hover:text-white"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="text-sm font-semibold text-slate-800">
            Admin Console / <span className="text-[#0B3D91]">{activeBreadcrumbLabel}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSwitchWorkspace('public')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 text-[#0B3D91]" /> Company Website
            </button>
            {isAdmin && customers.length === 0 && (
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedSample}
                className="px-3.5 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863] whitespace-nowrap"
              >
                {seeding ? 'Populating Data...' : 'Initialize Sample CRM & ERP Data'}
              </button>
            )}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifs(!showNotifs)}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <Bell className="w-4 h-4 text-slate-700" />
                <span className="font-mono-tabular">{unreadNotifs}</span>
              </button>
              {showNotifs && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 font-bold text-xs text-slate-900 flex justify-between">
                    <span>Notifications ({notifications.length})</span>
                    <button type="button" onClick={() => setShowNotifs(false)} className="text-slate-400 hover:text-slate-700">
                      Close
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-xs text-slate-500">No notifications yet.</div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className={`p-3 text-xs ${n.isRead ? 'bg-white' : 'bg-blue-50/50'}`}>
                          <div className="font-bold text-slate-900">{n.title}</div>
                          <p className="text-slate-600 mt-0.5">{n.message}</p>
                          {!n.isRead && (
                            <button
                              type="button"
                              onClick={() => updateRecord('notifications', n.id, { isRead: true })}
                              className="text-[#0B3D91] font-semibold mt-1"
                            >
                              Mark as read
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-y-auto">
          {activeTab === 'dashboard' && (
            <AdminDashboardTab
              enquiries={enquiries}
              quotations={quotations}
              projects={projects}
              payments={payments}
              customers={customers}
              applications={applications}
              onNavigateTab={(t) => setActiveTab(t as AdminTab)}
            />
          )}
          {(activeTab === 'enquiries' || activeTab === 'customers') && (
            <AdminCrmTab
              mode={activeTab}
              enquiries={enquiries}
              customers={customers}
              projects={projects}
              quotations={quotations}
              invoices={invoices}
              payments={payments}
              tickets={tickets}
              staffUsers={users}
              actorUid={firebaseUser.uid}
              actorEmail={firebaseUser.email || ''}
              actorRole={role}
              onNavigateTab={(t) => setActiveTab(t as AdminTab)}
            />
          )}
          {(activeTab === 'projects' || activeTab === 'feedbacks' || activeTab === 'tickets') && (
            <AdminOperationsTab
              mode={activeTab}
              projects={projects}
              customers={customers}
              payments={payments}
              feedbacks={feedbacks}
              tickets={tickets}
              actorUid={firebaseUser.uid}
              actorEmail={firebaseUser.email || ''}
              actorRole={role}
              onNavigateTab={(t) => setActiveTab(t as AdminTab)}
            />
          )}
          {(activeTab === 'quotations' || activeTab === 'payments' || activeTab === 'invoices') && (
            <AdminFinanceTab
              mode={activeTab}
              quotations={quotations}
              payments={payments}
              invoices={invoices}
              customers={customers}
              projects={projects}
              actorUid={firebaseUser.uid}
              actorEmail={firebaseUser.email || ''}
              actorRole={role}
            />
          )}
          {isUpcomingTab(activeTab) && (
            <div className="max-w-2xl bg-white border border-slate-200 rounded-xl p-8 space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                  <Clock3 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-700">
                    {UPCOMING_MODULE_INFO[activeTab].roadmapPhase}
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {UPCOMING_MODULE_INFO[activeTab].title}
                  </h2>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                {UPCOMING_MODULE_INFO[activeTab].summary}
              </p>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="text-xs font-bold text-slate-800">Planned Capabilities</div>
                <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                  {UPCOMING_MODULE_INFO[activeTab].plannedFeatures.map((feat) => (
                    <li key={feat}>{feat}</li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('dashboard')}
                  className="px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]"
                >
                  Back to Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('customers')}
                  className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50"
                >
                  Manage Client Logins
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('quotations')}
                  className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50"
                >
                  Create Quotation PDF
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
