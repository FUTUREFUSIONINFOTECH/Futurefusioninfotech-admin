import React, { useState } from 'react';
import { Check, Copy, ExternalLink, FolderPlus, KeyRound, MessageCircle, UserPlus } from 'lucide-react';
import { provisionClientAuthAccount } from '../../lib/firebase';
import { createRecord, logAudit, updateRecord } from '../../lib/firestoreService';
import {
  Customer,
  Enquiry,
  Invoice,
  LEAD_STAGES,
  LeadStage,
  Payment,
  Project,
  ProjectCategory,
  Quotation,
  SupportTicket,
  UserProfile,
  clampStr,
  computeProjectFinancials,
  formatINR,
  normalizeEmail,
  portalAppUrl,
} from '../../types/domain';

interface AdminCrmTabProps {
  mode: 'enquiries' | 'customers';
  enquiries: Enquiry[];
  customers: Customer[];
  projects: Project[];
  quotations: Quotation[];
  invoices: Invoice[];
  payments: Payment[];
  tickets: SupportTicket[];
  staffUsers: UserProfile[];
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  onNavigateTab?: (tab: string) => void;
}

export const AdminCrmTab: React.FC<AdminCrmTabProps> = ({
  mode,
  enquiries,
  customers,
  projects,
  quotations,
  invoices,
  payments,
  tickets,
  staffUsers,
  actorUid,
  actorEmail,
  actorRole,
  onNavigateTab,
}) => {
  const [stageFilter, setStageFilter] = useState<'ALL' | LeadStage>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showNewEnquiry, setShowNewEnquiry] = useState(false);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [showAddProjectForClient, setShowAddProjectForClient] = useState(false);
  const [bannerMsg, setBannerMsg] = useState('');
  const [copiedId, setCopiedId] = useState('');

  const [enqForm, setEnqForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    service: 'Website & Web Portal Development',
    budget: '₹50,000 – ₹1,50,000',
    requirement: '',
  });

  const [custForm, setCustForm] = useState({
    companyName: '',
    contactName: '',
    email: '',
    portalUsername: '',
    initialPassword: '',
    phone: '',
    gstNumber: '',
    address: '',
    industry: 'Corporate Enterprises',
    portalEnabled: true,
  });

  const [quickProjForm, setQuickProjForm] = useState({
    title: '',
    category: 'Website Development' as ProjectCategory,
    projectValue: 100000,
    advanceAmount: 0,
    deadline: '2026-12-31',
    assignedTeam: 'Full Stack Engineering Squad',
    milestonesSummary: 'Discovery, UI/UX Design, Development, QA Testing, Production Launch',
  });

  const salesExecs = staffUsers.filter((u) =>
    ['super_admin', 'sales_manager', 'sales_executive'].includes(u.role)
  );

  function generatePortalClientId(): string {
    return `FFIT-CL-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  async function handleAddEnquiry(e: React.FormEvent) {
    e.preventDefault();
    const id = await createRecord('enquiries', 'enq', {
      name: clampStr(enqForm.name, 120),
      email: normalizeEmail(clampStr(enqForm.email, 180)),
      phone: clampStr(enqForm.phone, 30),
      company: clampStr(enqForm.company, 140),
      service: clampStr(enqForm.service, 140),
      budget: clampStr(enqForm.budget, 80),
      requirement: clampStr(enqForm.requirement, 2000),
      stage: 'New Lead',
      assignedToName: 'Unassigned',
      assignedUid: '',
      customerUid: '',
      notes: '',
      source: 'CRM Manual Entry',
    });
    await logAudit(actorUid, actorEmail, actorRole, 'CREATE_ENQUIRY', 'enquiries', id, `Created lead ${enqForm.name}`);
    setEnqForm({ name: '', email: '', phone: '', company: '', service: 'Website & Web Portal Development', budget: '₹50,000 – ₹1,50,000', requirement: '' });
    setShowNewEnquiry(false);
    setBannerMsg(`Lead "${enqForm.name}" added to Enquiry CRM.`);
  }

  async function handleConvertLeadToCustomer(enq: Enquiry) {
    const cleanEmail = normalizeEmail(enq.email);
    const existing = customers.find((c) => normalizeEmail(c.email) === cleanEmail);
    let createdOrExisting = existing;

    if (!existing) {
      const matchedUser = staffUsers.find((u) => normalizeEmail(u.email) === cleanEmail);
      const portalClientId = generatePortalClientId();
      const custId = await createRecord('customers', 'cust', {
        companyName: clampStr(enq.company || enq.name, 160),
        contactName: clampStr(enq.name, 120),
        email: clampStr(cleanEmail, 180),
        phone: clampStr(enq.phone, 30),
        gstNumber: '',
        address: '',
        industry: clampStr(enq.service, 100),
        customerUid: matchedUser?.uid || enq.customerUid || '',
        ownerUid: actorUid,
        portalClientId,
        portalEnabled: true,
        status: 'Active',
      });
      await logAudit(
        actorUid,
        actorEmail,
        actorRole,
        'CREATE_CLIENT_LOGIN',
        'customers',
        custId,
        `Converted lead ${enq.name} (${cleanEmail}) & created Client Portal login ${portalClientId}`
      );
      createdOrExisting = {
        id: custId,
        companyName: enq.company || enq.name,
        contactName: enq.name,
        email: cleanEmail,
        phone: enq.phone,
        portalClientId,
        portalEnabled: true,
        status: 'Active',
      };
    }

    await updateRecord('enquiries', enq.id, { stage: 'Won' });
    if (createdOrExisting) {
      setSelectedCustomer(createdOrExisting);
      setBannerMsg(
        `Client Portal login provisioned for ${createdOrExisting.companyName} (${createdOrExisting.email}). Open Customers & Logins to add projects to their account.`
      );
    }
  }

  async function handleAddCustomer(e: React.FormEvent) {
    e.preventDefault();
    const cleanEmail = normalizeEmail(custForm.email);
    const cleanUsername = clampStr(
      (custForm.portalUsername || cleanEmail.split('@')[0] || '').toLowerCase().replace(/[^a-z0-9._-]/g, ''),
      60
    );
    const matchedUser = staffUsers.find((u) => normalizeEmail(u.email) === cleanEmail);
    const portalClientId = generatePortalClientId();

    let linkedUid = matchedUser?.uid || '';
    let authStatusMsg = '';

    if (custForm.initialPassword.trim().length >= 6 && !linkedUid) {
      const provisioned = await provisionClientAuthAccount(
        cleanEmail,
        custForm.initialPassword,
        custForm.contactName
      );
      if (provisioned.uid) {
        linkedUid = provisioned.uid;
        authStatusMsg = provisioned.verificationSent
          ? ' Password login provisioned & verification email sent to client.'
          : ' Password login provisioned in Firebase Auth.';
      } else if (provisioned.error) {
        authStatusMsg = ` (${provisioned.error})`;
      }
    }

    const id = await createRecord('customers', 'cust', {
      companyName: clampStr(custForm.companyName, 160),
      contactName: clampStr(custForm.contactName, 120),
      email: clampStr(cleanEmail, 180),
      phone: clampStr(custForm.phone, 30),
      gstNumber: clampStr(custForm.gstNumber, 25),
      address: clampStr(custForm.address, 300),
      industry: clampStr(custForm.industry, 100),
      customerUid: linkedUid,
      ownerUid: actorUid,
      portalClientId,
      portalUsername: cleanUsername,
      portalEnabled: custForm.portalEnabled,
      status: 'Active',
    });

    await logAudit(
      actorUid,
      actorEmail,
      actorRole,
      'CREATE_CLIENT_LOGIN',
      'customers',
      id,
      `Created Client Login ${portalClientId} for ${custForm.companyName} (${cleanEmail})`
    );
    setSelectedCustomer({
      id,
      companyName: custForm.companyName,
      contactName: custForm.contactName,
      email: cleanEmail,
      phone: custForm.phone,
      gstNumber: custForm.gstNumber,
      address: custForm.address,
      industry: custForm.industry,
      customerUid: linkedUid,
      portalClientId,
      portalUsername: cleanUsername,
      portalEnabled: custForm.portalEnabled,
      status: 'Active',
    });
    setBannerMsg(
      `Client Portal login ${portalClientId} created for ${cleanEmail}.${authStatusMsg} You can now add one or more projects directly to this client's account.`
    );
    setCustForm({
      companyName: '',
      contactName: '',
      email: '',
      portalUsername: '',
      initialPassword: '',
      phone: '',
      gstNumber: '',
      address: '',
      industry: 'Corporate Enterprises',
      portalEnabled: true,
    });
    setShowNewCustomer(false);
    setShowAddProjectForClient(true);
  }

  async function handleAddProjectToClient(e: React.FormEvent) {
    e.preventDefault();
    const client = activeTimelineCustomer;
    if (!client) return;

    const totalVal = Number(quickProjForm.projectValue || 0);
    const adv = Number(quickProjForm.advanceAmount || 0);
    const cleanEmail = normalizeEmail(client.email);

    const projId = await createRecord('projects', 'proj', {
      title: clampStr(quickProjForm.title, 180),
      category: quickProjForm.category,
      customerId: client.id,
      customerName: clampStr(client.companyName, 160),
      customerEmail: cleanEmail,
      customerUid: client.customerUid || '',
      projectValue: totalVal,
      advanceAmount: adv,
      balanceAmount: Math.max(totalVal - adv, 0),
      startDate: new Date().toISOString().slice(0, 10),
      deadline: quickProjForm.deadline,
      assignedTeam: clampStr(quickProjForm.assignedTeam, 300),
      managerName: actorEmail.split('@')[0] || 'Project Manager',
      managerUid: actorUid,
      progressPercent: 5,
      status: 'Pending',
      milestonesSummary: clampStr(quickProjForm.milestonesSummary, 800),
    });

    await logAudit(
      actorUid,
      actorEmail,
      actorRole,
      'ASSIGN_PROJECT_TO_CLIENT',
      'projects',
      projId,
      `Added project "${quickProjForm.title}" (${formatINR(totalVal)}) to client ${client.companyName}`
    );
    setQuickProjForm({
      title: '',
      category: 'Website Development',
      projectValue: 100000,
      advanceAmount: 0,
      deadline: '2026-12-31',
      assignedTeam: 'Full Stack Engineering Squad',
      milestonesSummary: 'Discovery, UI/UX Design, Development, QA Testing, Production Launch',
    });
    setShowAddProjectForClient(false);
    setBannerMsg(`Project added to ${client.companyName}'s Client Portal account.`);
  }

  function copyClientPortalInvite(c: Customer) {
    const portalUrl = portalAppUrl('client');
    const loginIdentifier = c.portalUsername ? `${c.portalUsername} (or ${c.email})` : c.email;
    const msg = `Future Fusion Info Tech — Client Portal Access\nPortal Link: ${portalUrl}\nClient ID: ${c.portalClientId || 'Active Account'}\nLogin Username / Email: ${loginIdentifier}\nInstructions: Open the Client Portal link and sign in with your Username/Email & Password or Google (${c.email}) to manage your projects, quotations, Razorpay payments, GST invoices, and feedback.`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(msg).catch(() => {});
    }
    setCopiedId(c.id);
    setTimeout(() => setCopiedId(''), 3000);
  }

  if (mode === 'enquiries') {
    const filtered = enquiries.filter((e) => {
      const stageMatch = stageFilter === 'ALL' || e.stage === stageFilter;
      const q = searchTerm.trim().toLowerCase();
      const textMatch =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.service.toLowerCase().includes(q) ||
        (e.company || '').toLowerCase().includes(q);
      return stageMatch && textMatch;
    });

    return (
      <div className="space-y-6">
        {bannerMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between">
            <span>{bannerMsg}</span>
            <div className="flex items-center gap-3">
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('customers')}
                  className="underline font-bold"
                >
                  Open Customers &amp; Logins
                </button>
              )}
              <button type="button" onClick={() => setBannerMsg('')} className="text-emerald-700 hover:underline">
                Dismiss
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setStageFilter('ALL')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
                stageFilter === 'ALL' ? 'bg-white text-[#0B3D91] shadow-sm' : 'text-slate-600'
              }`}
            >
              All ({enquiries.length})
            </button>
            {LEAD_STAGES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
                  stageFilter === st ? 'bg-white text-[#0B3D91] shadow-sm' : 'text-slate-600'
                }`}
              >
                {st} ({enquiries.filter((e) => e.stage === st).length})
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <input
              type="search"
              placeholder="Search leads..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg w-52"
            />
            <button
              type="button"
              onClick={() => setShowNewEnquiry(!showNewEnquiry)}
              className="px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863] whitespace-nowrap"
            >
              {showNewEnquiry ? 'Close Form' : 'New Lead'}
            </button>
          </div>
        </div>

        {showNewEnquiry && (
          <form onSubmit={handleAddEnquiry} className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <input required placeholder="Contact Name *" value={enqForm.name} onChange={(e) => setEnqForm({ ...enqForm, name: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input required type="email" placeholder="Email Address *" value={enqForm.email} onChange={(e) => setEnqForm({ ...enqForm, email: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input required placeholder="Phone / WhatsApp *" value={enqForm.phone} onChange={(e) => setEnqForm({ ...enqForm, phone: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Company Name" value={enqForm.company} onChange={(e) => setEnqForm({ ...enqForm, company: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Service Interested In" value={enqForm.service} onChange={(e) => setEnqForm({ ...enqForm, service: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Estimated Budget" value={enqForm.budget} onChange={(e) => setEnqForm({ ...enqForm, budget: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <textarea required rows={2} placeholder="Requirement summary *" value={enqForm.requirement} onChange={(e) => setEnqForm({ ...enqForm, requirement: e.target.value })} className="md:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <button type="submit" className="px-4 py-2 bg-[#0B3D91] text-white text-sm font-semibold rounded-lg h-fit self-end">
              Save Lead
            </button>
          </form>
        )}

        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Lead &amp; Contact</th>
                <th className="py-3 px-4">Service &amp; Budget</th>
                <th className="py-3 px-4">Requirement</th>
                <th className="py-3 px-4">Assigned Sales Exec</th>
                <th className="py-3 px-4">Pipeline Stage</th>
                <th className="py-3 px-4 text-right">Onboard Client</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 text-sm">
                    No enquiries match this stage or search query.
                  </td>
                </tr>
              ) : (
                filtered.map((enq) => {
                  const alreadyCustomer = customers.some(
                    (c) => normalizeEmail(c.email) === normalizeEmail(enq.email)
                  );
                  return (
                    <tr key={enq.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 align-top">
                        <div className="font-semibold text-slate-900">{enq.name}</div>
                        <div className="text-xs text-slate-500">{enq.company || 'Individual'} · {enq.phone}</div>
                        <div className="text-xs text-slate-500">{enq.email}</div>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="font-medium text-slate-800">{enq.service}</div>
                        <div className="text-xs text-slate-500 font-mono-tabular">{enq.budget || 'Not specified'}</div>
                      </td>
                      <td className="py-3 px-4 align-top max-w-xs">
                        <p className="text-xs text-slate-600 line-clamp-2">{enq.requirement}</p>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <select
                          value={enq.assignedToName || 'Unassigned'}
                          onChange={(e) => {
                            const execName = e.target.value;
                            const matched = salesExecs.find((s) => s.displayName === execName);
                            updateRecord('enquiries', enq.id, {
                              assignedToName: execName,
                              assignedUid: matched?.uid || actorUid,
                            });
                          }}
                          className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                        >
                          <option value="Unassigned">Unassigned</option>
                          <option value="Aravind Krishnan">Aravind Krishnan</option>
                          <option value="Nandini Rao">Nandini Rao</option>
                          {salesExecs.map((s) => (
                            <option key={s.uid} value={s.displayName}>
                              {s.displayName}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <select
                          value={enq.stage}
                          onChange={(e) =>
                            updateRecord('enquiries', enq.id, { stage: e.target.value })
                          }
                          className="px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded-md bg-white"
                        >
                          {LEAD_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 align-top text-right">
                        <button
                          type="button"
                          onClick={() => handleConvertLeadToCustomer(enq)}
                          className="px-3 py-1.5 text-xs font-semibold text-[#0B3D91] border border-[#0B3D91]/30 rounded-md hover:bg-[#0B3D91] hover:text-white transition-colors whitespace-nowrap"
                        >
                          {alreadyCustomer ? 'Client Account Active' : 'Create Client Login'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // CUSTOMERS & CLIENT PORTAL LOGINS MODULE
  const filteredCustomers = customers.filter((c) => {
    const q = searchTerm.trim().toLowerCase();
    return (
      !q ||
      c.companyName.toLowerCase().includes(q) ||
      c.contactName.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.portalClientId || '').toLowerCase().includes(q) ||
      (c.gstNumber || '').toLowerCase().includes(q)
    );
  });

  const activeTimelineCustomer = selectedCustomer
    ? customers.find((c) => c.id === selectedCustomer.id) || selectedCustomer
    : filteredCustomers[0] || null;

  const custProjects = activeTimelineCustomer
    ? projects.filter(
        (p) =>
          p.customerId === activeTimelineCustomer.id ||
          normalizeEmail(p.customerEmail) === normalizeEmail(activeTimelineCustomer.email)
      )
    : [];
  const custQuotations = activeTimelineCustomer
    ? quotations.filter(
        (q) =>
          q.customerId === activeTimelineCustomer.id ||
          normalizeEmail(q.customerEmail) === normalizeEmail(activeTimelineCustomer.email)
      )
    : [];
  const custInvoices = activeTimelineCustomer
    ? invoices.filter(
        (i) =>
          i.customerId === activeTimelineCustomer.id ||
          normalizeEmail(i.customerEmail) === normalizeEmail(activeTimelineCustomer.email)
      )
    : [];
  const custPayments = activeTimelineCustomer
    ? payments.filter(
        (p) =>
          p.customerId === activeTimelineCustomer.id ||
          normalizeEmail(p.customerEmail) === normalizeEmail(activeTimelineCustomer.email)
      )
    : [];
  const custTickets = activeTimelineCustomer
    ? tickets.filter(
        (t) =>
          t.customerId === activeTimelineCustomer.id ||
          t.customerName === activeTimelineCustomer.companyName
      )
    : [];
  const custEnquiries = activeTimelineCustomer
    ? enquiries.filter((e) => normalizeEmail(e.email) === normalizeEmail(activeTimelineCustomer.email))
    : [];

  return (
    <div className="space-y-6">
      {bannerMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between">
          <span>{bannerMsg}</span>
          <button type="button" onClick={() => setBannerMsg('')} className="underline ml-4">
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <input
          type="search"
          placeholder="Search client name, email, Client ID, or GSTIN..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="px-3.5 py-2 text-xs border border-slate-300 rounded-lg w-72"
        />
        <button
          type="button"
          onClick={() => setShowNewCustomer(!showNewCustomer)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]"
        >
          <UserPlus className="w-4 h-4" />
          <span>{showNewCustomer ? 'Close Form' : 'Create Client Login'}</span>
        </button>
      </div>

      {showNewCustomer && (
        <form onSubmit={handleAddCustomer} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Provision New Client Account &amp; Portal Login</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter the client&apos;s email and an optional initial password (min 6 chars) so they can sign in with Email/Password or Google.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input required placeholder="Company / Client Business Name *" value={custForm.companyName} onChange={(e) => setCustForm({ ...custForm, companyName: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input required placeholder="Primary Contact Name *" value={custForm.contactName} onChange={(e) => setCustForm({ ...custForm, contactName: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input required type="email" placeholder="Client Login Email (Email/Google) *" value={custForm.email} onChange={(e) => setCustForm({ ...custForm, email: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Portal Username (e.g. vervepay)" value={custForm.portalUsername} onChange={(e) => setCustForm({ ...custForm, portalUsername: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input type="password" minLength={6} placeholder="Initial Password (Optional, min 6)" value={custForm.initialPassword} onChange={(e) => setCustForm({ ...custForm, initialPassword: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input required placeholder="Phone / WhatsApp *" value={custForm.phone} onChange={(e) => setCustForm({ ...custForm, phone: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="GST Number (Optional)" value={custForm.gstNumber} onChange={(e) => setCustForm({ ...custForm, gstNumber: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Industry Vertical" value={custForm.industry} onChange={(e) => setCustForm({ ...custForm, industry: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Registered Billing Address" value={custForm.address} onChange={(e) => setCustForm({ ...custForm, address: e.target.value })} className="md:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 px-3 py-2 border border-slate-200 rounded-lg bg-slate-50">
              <input
                type="checkbox"
                checked={custForm.portalEnabled}
                onChange={(e) => setCustForm({ ...custForm, portalEnabled: e.target.checked })}
                className="accent-[#0B3D91]"
              />
              Enable Client Portal Access Immediately
            </label>
          </div>
          <button type="submit" className="px-5 py-2.5 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]">
            Create Client Login &amp; Save Account
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden h-fit">
          <div className="px-5 py-3.5 bg-slate-50 font-bold text-xs text-slate-600 flex justify-between">
            <span>Client Accounts ({filteredCustomers.length})</span>
            <span className="text-slate-400">Multi-Project Ready</span>
          </div>
          {filteredCustomers.length === 0 ? (
            <div className="p-6 text-xs text-slate-500">No customers found. Click &ldquo;Create Client Login&rdquo; above to add a client.</div>
          ) : (
            filteredCustomers.map((c) => {
              const count = projects.filter(
                (p) => p.customerId === c.id || normalizeEmail(p.customerEmail) === normalizeEmail(c.email)
              ).length;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCustomer(c)}
                  className={`w-full text-left p-4 transition-colors ${
                    activeTimelineCustomer?.id === c.id ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900">{c.companyName}</span>
                    <span className="text-xs font-mono-tabular font-semibold text-[#0B3D91]">
                      {count} {count === 1 ? 'Project' : 'Projects'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {c.contactName} · {c.email}
                  </div>
                  <div className="text-xs font-mono-tabular text-slate-500 mt-0.5">
                    Login ID: {c.portalClientId || 'FFIT-CL'} · {c.status}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          {!activeTimelineCustomer ? (
            <div className="text-sm text-slate-500">Select a client account to manage their portal login and assign projects.</div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{activeTimelineCustomer.companyName}</h3>
                  <div className="text-xs text-slate-500 mt-1">
                    {activeTimelineCustomer.contactName} · {activeTimelineCustomer.email} · {activeTimelineCustomer.phone}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {activeTimelineCustomer.address || 'Address pending'} · GSTIN:{' '}
                    <span className="font-mono-tabular">{activeTimelineCustomer.gstNumber || 'N/A'}</span>
                  </div>
                </div>
                <select
                  value={activeTimelineCustomer.status}
                  onChange={(e) => updateRecord('customers', activeTimelineCustomer.id, { status: e.target.value })}
                  className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Active">Active</option>
                  <option value="Onboarding">Onboarding</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              {/* Client Portal Login & Invite Card */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-[#0B3D91]" />
                    <span className="text-xs font-bold text-slate-900">Client Portal Login Credentials</span>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700">
                    {activeTimelineCustomer.customerUid ? 'Verified & Linked' : 'Provisioned for Portal Sign-In'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-slate-500">Client Portal ID</div>
                    <div className="font-mono-tabular font-bold text-slate-900">
                      {activeTimelineCustomer.portalClientId || 'FFIT-CL-ACTIVE'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Login Username / Email</div>
                    <div className="font-mono-tabular font-bold text-slate-900 truncate">
                      {activeTimelineCustomer.portalUsername
                        ? `${activeTimelineCustomer.portalUsername} · ${activeTimelineCustomer.email}`
                        : activeTimelineCustomer.email}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => copyClientPortalInvite(activeTimelineCustomer)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 text-xs font-semibold rounded-lg hover:bg-slate-100"
                  >
                    {copiedId === activeTimelineCustomer.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === activeTimelineCustomer.id ? 'Invite Copied' : 'Copy Login Details'}</span>
                  </button>
                  <a
                    href={`https://wa.me/${activeTimelineCustomer.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                      `Hello ${activeTimelineCustomer.contactName}, your Future Fusion Info Tech Client Portal login is ready! Open ${portalAppUrl('client')} and sign in using ${activeTimelineCustomer.portalUsername || activeTimelineCustomer.email} (Client ID: ${activeTimelineCustomer.portalClientId || 'Active'}).`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-emerald-200 text-emerald-700 text-xs font-semibold rounded-lg hover:bg-emerald-50"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Share on WhatsApp
                  </a>
                  <a
                    href={`mailto:${activeTimelineCustomer.email}?subject=${encodeURIComponent('Your Future Fusion Client Portal Login')}&body=${encodeURIComponent(
                      `Hello ${activeTimelineCustomer.contactName},\n\nYour Client Portal login has been created.\nPortal URL: ${portalAppUrl('client')}\nLogin Username / Email: ${activeTimelineCustomer.portalUsername ? `${activeTimelineCustomer.portalUsername} (or ${activeTimelineCustomer.email})` : activeTimelineCustomer.email}\nClient ID: ${activeTimelineCustomer.portalClientId || 'Active'}\n\nSign in with your Username/Email & Password or Google (${activeTimelineCustomer.email}) to view all your projects, quotations, Razorpay payments, invoices, and feedback.`
                    )}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 text-xs font-semibold rounded-lg hover:bg-slate-100"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Email Invite
                  </a>
                </div>
              </div>

              {/* Add Project Directly to This Client Account */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Assigned Client Projects ({custProjects.length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowAddProjectForClient(!showAddProjectForClient)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>{showAddProjectForClient ? 'Cancel' : 'Add Project to Account'}</span>
                  </button>
                </div>

                {showAddProjectForClient && (
                  <form onSubmit={handleAddProjectToClient} className="bg-blue-50/40 border border-blue-200 rounded-xl p-4 space-y-3">
                    <div className="text-xs font-bold text-[#0B3D91]">
                      Assign New Project to {activeTimelineCustomer.companyName}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        required
                        placeholder="Project Title *"
                        value={quickProjForm.title}
                        onChange={(e) => setQuickProjForm({ ...quickProjForm, title: e.target.value })}
                        className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                      <select
                        value={quickProjForm.category}
                        onChange={(e) => setQuickProjForm({ ...quickProjForm, category: e.target.value as ProjectCategory })}
                        className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      >
                        <option value="Website Development">Website Development</option>
                        <option value="Mobile App">Mobile App</option>
                        <option value="Software Development">Software Development</option>
                      </select>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Total Project Value (₹)</label>
                        <input
                          type="number"
                          required
                          min={0}
                          value={quickProjForm.projectValue}
                          onChange={(e) => setQuickProjForm({ ...quickProjForm, projectValue: Number(e.target.value) })}
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-mono-tabular"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Advance Already Paid (₹)</label>
                        <input
                          type="number"
                          required
                          min={0}
                          value={quickProjForm.advanceAmount}
                          onChange={(e) => setQuickProjForm({ ...quickProjForm, advanceAmount: Number(e.target.value) })}
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-mono-tabular"
                        />
                      </div>
                      <input
                        type="date"
                        value={quickProjForm.deadline}
                        onChange={(e) => setQuickProjForm({ ...quickProjForm, deadline: e.target.value })}
                        className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                      <input
                        placeholder="Assigned Team"
                        value={quickProjForm.assignedTeam}
                        onChange={(e) => setQuickProjForm({ ...quickProjForm, assignedTeam: e.target.value })}
                        className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <button type="submit" className="px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg">
                      Save &amp; Link Project to Client Login
                    </button>
                  </form>
                )}

                {custProjects.length === 0 ? (
                  <p className="text-xs text-slate-500">No projects added to this client account yet.</p>
                ) : (
                  <div className="space-y-2">
                    {custProjects.map((p) => {
                      const fin = computeProjectFinancials(p, payments);
                      return (
                        <div key={p.id} className="border border-slate-200 rounded-lg p-3.5 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <div>
                              <span className="font-bold text-slate-900">{p.title}</span>
                              <span className="text-slate-500 ml-2">· {p.category} · {p.status}</span>
                            </div>
                            <span className="font-mono-tabular font-bold text-[#0B3D91]">{p.progressPercent ?? 0}%</span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-xs font-mono-tabular bg-slate-50 rounded p-2">
                            <div>Value: <strong>{formatINR(fin.projectValue)}</strong></div>
                            <div>Paid: <strong className="text-emerald-700">{formatINR(fin.totalPaid)}</strong></div>
                            <div>Balance: <strong className="text-amber-700">{formatINR(fin.balance)}</strong></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Customer Lifecycle Timeline
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    ['1. Enquiries', `${custEnquiries.length} logged`],
                    ['2. Quotations', `${custQuotations.length} issued`],
                    ['3. Projects', `${custProjects.length} linked`],
                    ['4. Invoices', `${custInvoices.length} generated`],
                    ['5. Payments', `${formatINR(custPayments.filter((p) => p.status === 'Paid').reduce((s, p) => s + p.amount, 0))} paid`],
                    ['6. Support', `${custTickets.length} tickets`],
                  ].map(([title, val]) => (
                    <div key={title} className="border border-slate-200 rounded-lg p-3 bg-slate-50">
                      <div className="text-xs font-semibold text-slate-600">{title}</div>
                      <div className="text-sm font-bold text-slate-900 mt-1 font-mono-tabular">{val}</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
