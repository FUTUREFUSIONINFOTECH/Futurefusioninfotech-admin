import React, { useState } from 'react';
import { createRecord, logAudit, updateRecord } from '../../lib/firestoreService';
import {
  Customer,
  PROJECT_STATUSES,
  Payment,
  Project,
  ProjectCategory,
  ProjectFeedback,
  ProjectStatus,
  SupportTicket,
  clampStr,
  computeProjectFinancials,
  formatINR,
  normalizeEmail,
} from '../../types/domain';

interface AdminOperationsTabProps {
  mode: 'projects' | 'feedbacks' | 'tickets';
  projects: Project[];
  customers: Customer[];
  payments: Payment[];
  feedbacks: ProjectFeedback[];
  tickets: SupportTicket[];
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  onNavigateTab?: (tab: string) => void;
}

export const AdminOperationsTab: React.FC<AdminOperationsTabProps> = ({
  mode,
  projects,
  customers,
  payments,
  feedbacks,
  tickets,
  actorUid,
  actorEmail,
  actorRole,
  onNavigateTab,
}) => {
  const [showNewProject, setShowNewProject] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'ALL' | ProjectStatus>('ALL');
  const [clientFilter, setClientFilter] = useState<string>('ALL');
  const [feedbackSubTab, setFeedbackSubTab] = useState<'feedbacks' | 'tickets'>(
    mode === 'tickets' ? 'tickets' : 'feedbacks'
  );

  const [projForm, setProjForm] = useState({
    title: '',
    category: 'Website Development' as ProjectCategory,
    customerId: customers[0]?.id || '',
    projectValue: 100000,
    advanceAmount: 0,
    startDate: new Date().toISOString().slice(0, 10),
    deadline: '2026-12-31',
    assignedTeam: 'Full Stack Engineering Squad',
    managerName: 'Nalini Devi',
    milestonesSummary: 'Discovery, UI/UX, Core Engineering, QA Testing, Production Launch',
  });

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    const customer = customers.find((c) => c.id === projForm.customerId) || customers[0];
    const totalVal = Number(projForm.projectValue || 0);
    const adv = Number(projForm.advanceAmount || 0);
    const cleanEmail = normalizeEmail(customer?.email);

    const id = await createRecord('projects', 'proj', {
      title: clampStr(projForm.title, 180),
      category: projForm.category,
      customerId: customer?.id || 'cust_general',
      customerName: customer?.companyName || 'Direct Client',
      customerEmail: cleanEmail,
      customerUid: customer?.customerUid || '',
      projectValue: totalVal,
      advanceAmount: adv,
      balanceAmount: Math.max(totalVal - adv, 0),
      startDate: projForm.startDate,
      deadline: projForm.deadline,
      assignedTeam: clampStr(projForm.assignedTeam, 300),
      managerName: clampStr(projForm.managerName, 120),
      managerUid: actorUid,
      progressPercent: 10,
      status: 'Pending',
      milestonesSummary: clampStr(projForm.milestonesSummary, 800),
    });
    await logAudit(actorUid, actorEmail, actorRole, 'CREATE_PROJECT', 'projects', id, `Created project ${projForm.title} for ${customer?.companyName || 'client'}`);
    setProjForm({ ...projForm, title: '' });
    setShowNewProject(false);
  }

  if (mode === 'projects') {
    const filtered = projects.filter((p) => {
      const matchStatus = statusFilter === 'ALL' || p.status === statusFilter;
      const matchClient =
        clientFilter === 'ALL' ||
        p.customerId === clientFilter ||
        normalizeEmail(p.customerEmail) === normalizeEmail(customers.find((c) => c.id === clientFilter)?.email);
      return matchStatus && matchClient;
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setStatusFilter('ALL')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                  statusFilter === 'ALL' ? 'bg-white text-[#0B3D91] shadow-sm' : 'text-slate-600'
                }`}
              >
                All ({projects.length})
              </button>
              {PROJECT_STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                    statusFilter === st ? 'bg-white text-[#0B3D91] shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {st} ({projects.filter((p) => p.status === st).length})
                </button>
              ))}
            </div>

            <select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">All Clients ({customers.length})</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.companyName}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowNewProject(!showNewProject)}
            className="px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]"
          >
            {showNewProject ? 'Close Form' : 'Add Project to Client'}
          </button>
        </div>

        {showNewProject && (
          <form onSubmit={handleCreateProject} className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <input required placeholder="Project Title *" value={projForm.title} onChange={(e) => setProjForm({ ...projForm, title: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <select value={projForm.category} onChange={(e) => setProjForm({ ...projForm, category: e.target.value as ProjectCategory })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg">
              <option value="Website Development">Website Development</option>
              <option value="Mobile App">Mobile App</option>
              <option value="Software Development">Software Development</option>
            </select>
            <select value={projForm.customerId || customers[0]?.id || ''} onChange={(e) => setProjForm({ ...projForm, customerId: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg">
              {customers.length === 0 ? (
                <option value="">Create a Client Account first</option>
              ) : (
                customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName} ({c.email})
                  </option>
                ))
              )}
            </select>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Total Project Value (INR)</label>
              <input type="number" required value={projForm.projectValue} onChange={(e) => setProjForm({ ...projForm, projectValue: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Advance Paid Offline (INR, 0 if paying via Razorpay)</label>
              <input type="number" required min={0} value={projForm.advanceAmount} onChange={(e) => setProjForm({ ...projForm, advanceAmount: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Deadline</label>
              <input type="date" value={projForm.deadline} onChange={(e) => setProjForm({ ...projForm, deadline: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <input placeholder="Assigned Team Members" value={projForm.assignedTeam} onChange={(e) => setProjForm({ ...projForm, assignedTeam: e.target.value })} className="md:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <button type="submit" disabled={customers.length === 0} className="px-4 py-2 bg-[#0B3D91] text-white text-sm font-semibold rounded-lg disabled:opacity-50">
              Assign Project to Client
            </button>
          </form>
        )}

        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Project &amp; Category</th>
                <th className="py-3 px-4">Client Account</th>
                <th className="py-3 px-4 text-right">Project Value</th>
                <th className="py-3 px-4 text-right">Advance / Paid</th>
                <th className="py-3 px-4 text-right">Balance</th>
                <th className="py-3 px-4">Timeline &amp; Team</th>
                <th className="py-3 px-4">Progress</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Billing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-xs text-slate-500">
                    No projects match the selected filter.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const fin = computeProjectFinancials(p, payments);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{p.title}</div>
                        <div className="text-xs text-slate-500">{p.category}</div>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <div className="font-semibold text-slate-800">{p.customerName}</div>
                        <div className="text-slate-500">{p.customerEmail}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular font-semibold">{formatINR(fin.projectValue)}</td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-emerald-700">{formatINR(fin.totalPaid)}</td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-amber-700 font-semibold">{formatINR(fin.balance)}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <div>{p.startDate} → {p.deadline}</div>
                        <div className="text-slate-500 truncate max-w-[180px]">{p.assignedTeam}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            value={p.progressPercent ?? 0}
                            onChange={(e) =>
                              updateRecord('projects', p.id, { progressPercent: Number(e.target.value) })
                            }
                            className="w-20 accent-[#0B3D91]"
                          />
                          <span className="text-xs font-mono-tabular font-semibold">{p.progressPercent ?? 0}%</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={p.status}
                          onChange={(e) => {
                            const next = e.target.value as ProjectStatus;
                            updateRecord('projects', p.id, {
                              status: next,
                              progressPercent: next === 'Completed' ? 100 : p.progressPercent ?? 50,
                            });
                          }}
                          className="px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded-md bg-white"
                        >
                          {PROJECT_STATUSES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {onNavigateTab && (
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onNavigateTab('quotations')}
                              className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-100 whitespace-nowrap"
                            >
                              Quote PDF
                            </button>
                            <button
                              type="button"
                              onClick={() => onNavigateTab('payments')}
                              className="px-2.5 py-1 text-xs font-semibold text-[#0B3D91] border border-[#0B3D91]/30 rounded hover:bg-blue-50 whitespace-nowrap"
                            >
                              Razorpay
                            </button>
                          </div>
                        )}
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

  // Unified Feedback & Support Tickets view
  const renderStars = (n: number) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n));
  const avgRating =
    feedbacks.length > 0
      ? (
          feedbacks.reduce(
            (s, f) => s + (f.communicationRating + f.designRating + f.deliveryRating + f.supportRating) / 4,
            0
          ) / feedbacks.length
        ).toFixed(1)
      : '5.0';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setFeedbackSubTab('feedbacks')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md ${
              feedbackSubTab === 'feedbacks' ? 'bg-white text-[#0B3D91] shadow-sm' : 'text-slate-600'
            }`}
          >
            Client Ratings &amp; Feedback ({feedbacks.length})
          </button>
          <button
            type="button"
            onClick={() => setFeedbackSubTab('tickets')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md ${
              feedbackSubTab === 'tickets' ? 'bg-white text-[#0B3D91] shadow-sm' : 'text-slate-600'
            }`}
          >
            Support Tickets ({tickets.length})
          </button>
        </div>

        <div className="text-xs font-mono-tabular font-semibold text-slate-700">
          Avg Rating: {avgRating}/5.0 · {feedbacks.filter((f) => f.status === 'Open').length} Open Feedback
        </div>
      </div>

      {feedbackSubTab === 'feedbacks' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {feedbacks.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-xs text-slate-500">
              No client feedback or ratings submitted yet.
            </div>
          ) : (
            feedbacks.map((fb) => (
              <div key={fb.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#0B3D91]">{fb.suggestionType}</div>
                    <h4 className="text-sm font-bold text-slate-900">{fb.projectTitle}</h4>
                    <div className="text-xs text-slate-500">From: {fb.customerName} · PM: {fb.projectManagerName || 'Assigned PM'}</div>
                  </div>
                  <select
                    value={fb.status}
                    onChange={(e) => updateRecord('feedbacks', fb.id, { status: e.target.value })}
                    className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-md bg-white"
                  >
                    <option value="Open">Open</option>
                    <option value="Reviewed">Reviewed</option>
                    <option value="Actioned">Actioned</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div>
                    <div className="text-slate-500">Communication</div>
                    <div className="text-amber-600 font-semibold">{renderStars(fb.communicationRating)}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Design</div>
                    <div className="text-amber-600 font-semibold">{renderStars(fb.designRating)}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Delivery</div>
                    <div className="text-amber-600 font-semibold">{renderStars(fb.deliveryRating)}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Support</div>
                    <div className="text-amber-600 font-semibold">{renderStars(fb.supportRating)}</div>
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{fb.message}</p>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Ticket No</th>
                <th className="py-3 px-4">Customer &amp; Project</th>
                <th className="py-3 px-4">Subject &amp; Description</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Assigned To</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {tickets.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono-tabular font-semibold text-slate-900">{t.ticketNo}</td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{t.customerName}</div>
                    <div className="text-xs text-slate-500">{t.projectTitle || 'General Support'}</div>
                  </td>
                  <td className="py-3 px-4 max-w-sm">
                    <div className="font-semibold text-slate-800">{t.subject}</div>
                    <div className="text-xs text-slate-500 line-clamp-2">{t.description}</div>
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold">{t.priority}</td>
                  <td className="py-3 px-4">
                    <input
                      type="text"
                      defaultValue={t.assignedTo || ''}
                      onBlur={(e) => updateRecord('supportTickets', t.id, { assignedTo: e.target.value })}
                      placeholder="Assign engineer"
                      className="px-2.5 py-1 text-xs border border-slate-300 rounded-md w-36"
                    />
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={t.status}
                      onChange={(e) => updateRecord('supportTickets', t.id, { status: e.target.value })}
                      className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-md bg-white"
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
