import React, { useState } from 'react';
import { downloadCSV, downloadExcel, printReportDocument } from '../../lib/exportUtils';
import { createRecord, logAudit, removeRecord, updateRecord } from '../../lib/firestoreService';
import {
  ApplicationStage,
  AuditLog,
  Customer,
  Enquiry,
  JobApplication,
  JobPost,
  PartnerRegistration,
  Payment,
  Project,
  Invoice,
  USER_ROLE_LABELS,
  UserProfile,
  UserRole,
  clampStr,
  formatINR,
} from '../../types/domain';

interface AdminGrowthTabProps {
  mode: 'careers' | 'partners' | 'reports' | 'users';
  jobs: JobPost[];
  applications: JobApplication[];
  partners: PartnerRegistration[];
  enquiries: Enquiry[];
  customers: Customer[];
  projects: Project[];
  payments: Payment[];
  invoices: Invoice[];
  users: UserProfile[];
  auditLogs: AuditLog[];
  actorUid: string;
  actorEmail: string;
  actorRole: string;
}

type ReportType =
  | 'Lead Report'
  | 'Revenue Report'
  | 'Service Report'
  | 'Project Report'
  | 'Customer Report'
  | 'Payment Report'
  | 'GST Report';

export const AdminGrowthTab: React.FC<AdminGrowthTabProps> = ({
  mode,
  jobs,
  applications,
  partners,
  enquiries,
  customers,
  projects,
  payments,
  invoices,
  users,
  auditLogs,
  actorUid,
  actorEmail,
  actorRole,
}) => {
  const [careerSub, setCareerSub] = useState<'applications' | 'vacancies'>('applications');
  const [selectedReport, setSelectedReport] = useState<ReportType>('Lead Report');
  const [newJob, setNewJob] = useState({
    title: '',
    department: 'Engineering',
    employmentType: 'Full-Time',
    location: 'Bengaluru / Hybrid',
    experience: '2–4 Years',
    description: '',
    status: 'Open' as JobPost['status'],
  });

  async function handleAddJob(e: React.FormEvent) {
    e.preventDefault();
    await createRecord(
      'jobPosts',
      'job',
      {
        title: clampStr(newJob.title, 140),
        department: clampStr(newJob.department, 80),
        employmentType: clampStr(newJob.employmentType, 60),
        location: clampStr(newJob.location, 100),
        experience: clampStr(newJob.experience, 80),
        description: clampStr(newJob.description, 1500),
        status: newJob.status,
      },
      false
    );
    setNewJob({ title: '', department: 'Engineering', employmentType: 'Full-Time', location: 'Bengaluru / Hybrid', experience: '2–4 Years', description: '', status: 'Open' });
  }

  if (mode === 'careers') {
    return (
      <div className="space-y-6">
        <div className="flex gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setCareerSub('applications')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md ${
              careerSub === 'applications' ? 'bg-white text-[#0B3D91] shadow-sm' : 'text-slate-600'
            }`}
          >
            Candidate Applications ({applications.length})
          </button>
          <button
            type="button"
            onClick={() => setCareerSub('vacancies')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md ${
              careerSub === 'vacancies' ? 'bg-white text-[#0B3D91] shadow-sm' : 'text-slate-600'
            }`}
          >
            Job Vacancies ({jobs.length})
          </button>
        </div>

        {careerSub === 'applications' ? (
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Applied Role</th>
                  <th className="py-3 px-4">Skills &amp; Resume</th>
                  <th className="py-3 px-4">Interview Date</th>
                  <th className="py-3 px-4">Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{app.candidateName}</div>
                      <div className="text-xs text-slate-500">{app.email} · {app.phone}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">{app.jobTitle}</div>
                      <div className="text-xs text-slate-500">{app.experienceYears || 'N/A'}</div>
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <div className="text-xs font-semibold text-slate-700">{app.resumeFileName}</div>
                      <div className="text-xs text-slate-500 line-clamp-1">{app.skills}</div>
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="date"
                        defaultValue={app.interviewDate || ''}
                        onBlur={(e) => updateRecord('applications', app.id, { interviewDate: e.target.value })}
                        className="px-2 py-1 text-xs border border-slate-300 rounded"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={app.stage}
                        onChange={(e) =>
                          updateRecord('applications', app.id, { stage: e.target.value as ApplicationStage })
                        }
                        className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-md bg-white"
                      >
                        <option value="Applied">Applied</option>
                        <option value="Shortlisted">Shortlisted</option>
                        <option value="Interview">Interview</option>
                        <option value="Selected">Selected</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form onSubmit={handleAddJob} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 h-fit">
              <h3 className="text-base font-bold text-slate-900">Post New Vacancy</h3>
              <input required placeholder="Job Title *" value={newJob.title} onChange={(e) => setNewJob({ ...newJob, title: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input required placeholder="Department" value={newJob.department} onChange={(e) => setNewJob({ ...newJob, department: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input required placeholder="Location" value={newJob.location} onChange={(e) => setNewJob({ ...newJob, location: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input placeholder="Experience" value={newJob.experience} onChange={(e) => setNewJob({ ...newJob, experience: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <select value={newJob.status} onChange={(e) => setNewJob({ ...newJob, status: e.target.value as JobPost['status'] })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
                <option value="Open">Open</option>
                <option value="Upcoming">Upcoming</option>
                <option value="Closed">Closed</option>
              </select>
              <textarea required rows={3} placeholder="Role Description *" value={newJob.description} onChange={(e) => setNewJob({ ...newJob, description: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <button type="submit" className="w-full px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg">Publish Job Post</button>
            </form>
            <div className="lg:col-span-2 space-y-3">
              {jobs.map((j) => (
                <div key={j.id} className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-500">{j.department} · {j.location} · {j.employmentType}</div>
                    <h4 className="text-sm font-bold text-slate-900 mt-0.5">{j.title}</h4>
                    <p className="text-xs text-slate-600 mt-1">{j.description}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={j.status}
                      onChange={(e) => updateRecord('jobPosts', j.id, { status: e.target.value })}
                      className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-md"
                    >
                      <option value="Open">Open</option>
                      <option value="Upcoming">Upcoming</option>
                      <option value="Closed">Closed</option>
                    </select>
                    <button type="button" onClick={() => removeRecord('jobPosts', j.id)} className="px-2.5 py-1 text-xs text-red-700 border border-red-200 rounded">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (mode === 'partners') {
    return (
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4">Partner &amp; Contact</th>
              <th className="py-3 px-4">Model &amp; Involvement</th>
              <th className="py-3 px-4 text-right">Enquiries Referred</th>
              <th className="py-3 px-4 text-right">Commission (%)</th>
              <th className="py-3 px-4 text-right">Commission Earned</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {partners.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="py-3 px-4">
                  <div className="font-bold text-slate-900">{p.name}</div>
                  <div className="text-xs text-slate-500">{p.email} · {p.phone}</div>
                </td>
                <td className="py-3 px-4 text-xs text-slate-700">
                  <div className="font-semibold">{p.partnerType}</div>
                  <div className="text-slate-500">{p.involvement} · {p.industry || 'Multi-sector'}</div>
                </td>
                <td className="py-3 px-4 text-right">
                  <input
                    type="number"
                    min={0}
                    defaultValue={p.enquiriesReferred ?? 0}
                    onBlur={(e) => updateRecord('partnerRegistrations', p.id, { enquiriesReferred: Number(e.target.value) })}
                    className="w-20 px-2 py-1 text-xs text-right font-mono-tabular border border-slate-300 rounded"
                  />
                </td>
                <td className="py-3 px-4 text-right">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    defaultValue={p.commissionRate ?? 10}
                    onBlur={(e) => updateRecord('partnerRegistrations', p.id, { commissionRate: Number(e.target.value) })}
                    className="w-20 px-2 py-1 text-xs text-right font-mono-tabular border border-slate-300 rounded"
                  />
                </td>
                <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-emerald-700">
                  {formatINR(p.commissionEarned ?? 0)}
                </td>
                <td className="py-3 px-4">
                  <select
                    value={p.status}
                    onChange={(e) => updateRecord('partnerRegistrations', p.id, { status: e.target.value })}
                    className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-md bg-white"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Active">Active</option>
                    <option value="Declined">Declined</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (mode === 'reports') {
    const buildReportData = (type: ReportType): { headers: string[]; rows: (string | number)[][] } => {
      switch (type) {
        case 'Lead Report':
          return {
            headers: ['Lead Name', 'Company', 'Email', 'Service', 'Budget', 'Stage', 'Assigned To'],
            rows: enquiries.map((e) => [e.name, e.company || '-', e.email, e.service, e.budget || '-', e.stage, e.assignedToName || 'Unassigned']),
          };
        case 'Revenue Report':
          return {
            headers: ['Project', 'Customer', 'Project Value', 'Advance Collected', 'Balance', 'Status'],
            rows: projects.map((p) => [p.title, p.customerName, p.projectValue, p.advanceAmount, p.balanceAmount, p.status]),
          };
        case 'Service Report': {
          const map = new Map<string, number>();
          enquiries.forEach((e) => map.set(e.service, (map.get(e.service) || 0) + 1));
          return {
            headers: ['Service Line', 'Enquiries Received'],
            rows: Array.from(map.entries()).map(([svc, cnt]) => [svc, cnt]),
          };
        }
        case 'Project Report':
          return {
            headers: ['Project Title', 'Category', 'Customer', 'Start Date', 'Deadline', 'Progress %', 'Status'],
            rows: projects.map((p) => [p.title, p.category, p.customerName, p.startDate || '-', p.deadline || '-', p.progressPercent ?? 0, p.status]),
          };
        case 'Customer Report':
          return {
            headers: ['Company Name', 'Contact', 'Email', 'Phone', 'GSTIN', 'Industry', 'Status'],
            rows: customers.map((c) => [c.companyName, c.contactName, c.email, c.phone, c.gstNumber || 'Unregistered', c.industry || '-', c.status]),
          };
        case 'Payment Report':
          return {
            headers: ['Reference No', 'Customer', 'Gateway', 'Type', 'Amount', 'Status', 'Paid Date'],
            rows: payments.map((p) => [p.referenceNo, p.customerName, p.gateway, p.paymentType, p.amount, p.status, p.paidAt || '-']),
          };
        case 'GST Report':
          return {
            headers: ['Invoice No', 'Type', 'Customer', 'Customer GSTIN', 'Taxable Subtotal', 'CGST', 'SGST', 'IGST', 'Total'],
            rows: invoices.map((i) => [i.invoiceNo, i.invoiceType, i.customerName, i.customerGst || 'Unregistered', i.subtotal, i.cgst || 0, i.sgst || 0, i.igst || 0, i.total]),
          };
      }
    };

    const { headers, rows } = buildReportData(selectedReport);
    const reportTypes: ReportType[] = [
      'Lead Report',
      'Revenue Report',
      'Service Report',
      'Project Report',
      'Customer Report',
      'Payment Report',
      'GST Report',
    ];

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
            {reportTypes.map((rt) => (
              <button
                key={rt}
                type="button"
                onClick={() => setSelectedReport(rt)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
                  selectedReport === rt ? 'bg-white text-[#0B3D91] shadow-sm' : 'text-slate-600'
                }`}
              >
                {rt}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => printReportDocument(selectedReport, headers, rows)}
              className="px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-lg hover:bg-slate-50"
            >
              Export PDF
            </button>
            <button
              type="button"
              onClick={() => downloadExcel(selectedReport.replace(/\s+/g, '_'), selectedReport, headers, rows)}
              className="px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-lg hover:bg-slate-50"
            >
              Export Excel
            </button>
            <button
              type="button"
              onClick={() => downloadCSV(selectedReport.replace(/\s+/g, '_'), headers, rows)}
              className="px-3.5 py-2 text-xs font-semibold bg-[#0B3D91] text-white rounded-lg hover:bg-[#072863]"
            >
              Export CSV
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                {headers.map((h) => (
                  <th key={h} className="py-3 px-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={headers.length} className="py-8 text-center text-slate-500">
                    No records available for {selectedReport}.
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    {r.map((cell, cIdx) => (
                      <td key={cIdx} className="py-3 px-4 font-mono-tabular text-xs text-slate-800">
                        {String(cell)}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // USERS & AUDIT LOGS
  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-base font-bold text-slate-900">User Management &amp; Role-Based Access Control</h3>
          <p className="text-xs text-slate-500">Assign any of the 9 platform roles to authenticated users.</p>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4">User</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {users.map((u) => (
              <tr key={u.uid} className="hover:bg-slate-50">
                <td className="py-3 px-4 font-semibold text-slate-900">{u.displayName}</td>
                <td className="py-3 px-4 text-xs text-slate-600">{u.email}</td>
                <td className="py-3 px-4">
                  <select
                    value={u.role}
                    onChange={async (e) => {
                      const nextRole = e.target.value as UserRole;
                      await updateRecord('users', u.uid, { role: nextRole });
                      await logAudit(actorUid, actorEmail, actorRole, 'ROLE_CHANGE', 'users', u.uid, `Changed ${u.email} role to ${nextRole}`);
                    }}
                    className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-md bg-white"
                  >
                    {(Object.keys(USER_ROLE_LABELS) as UserRole[]).map((r) => (
                      <option key={r} value={r}>{USER_ROLE_LABELS[r]}</option>
                    ))}
                  </select>
                </td>
                <td className="py-3 px-4">
                  <select
                    value={u.status}
                    onChange={(e) => updateRecord('users', u.uid, { status: e.target.value })}
                    className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-md bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-base font-bold text-slate-900">Audit Logs ({auditLogs.length})</h3>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4">Actor</th>
              <th className="py-3 px-4">Action</th>
              <th className="py-3 px-4">Entity</th>
              <th className="py-3 px-4">Summary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {auditLogs.slice(0, 20).map((log) => (
              <tr key={log.id} className="hover:bg-slate-50">
                <td className="py-2.5 px-4 font-medium text-slate-800">{log.actorEmail}</td>
                <td className="py-2.5 px-4 font-mono-tabular font-semibold text-[#0B3D91]">{log.action}</td>
                <td className="py-2.5 px-4 text-slate-600">{log.entityType}</td>
                <td className="py-2.5 px-4 text-slate-700">{log.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
