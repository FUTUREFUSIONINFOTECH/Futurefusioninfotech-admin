export type UserRole =
  | 'super_admin'
  | 'sales_manager'
  | 'sales_executive'
  | 'project_manager'
  | 'developer'
  | 'accountant'
  | 'hr'
  | 'support'
  | 'customer';

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  sales_manager: 'Sales Manager',
  sales_executive: 'Sales Executive',
  project_manager: 'Project Manager',
  developer: 'Developer',
  accountant: 'Accountant',
  hr: 'HR',
  support: 'Support Team',
  customer: 'Customer',
};

export interface RolePermissionSet {
  dashboard: boolean;
  cms: boolean;
  enquiries: boolean;
  customers: boolean;
  projects: boolean;
  quotations: boolean;
  payments: boolean;
  invoices: boolean;
  feedbacks: boolean;
  careers: boolean;
  partners: boolean;
  reports: boolean;
  users: boolean;
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissionSet> = {
  super_admin: {
    dashboard: true, cms: true, enquiries: true, customers: true, projects: true,
    quotations: true, payments: true, invoices: true, feedbacks: true, careers: true,
    partners: true, reports: true, users: true,
  },
  sales_manager: {
    dashboard: true, cms: true, enquiries: true, customers: true, projects: true,
    quotations: true, payments: false, invoices: false, feedbacks: true, careers: false,
    partners: true, reports: true, users: false,
  },
  sales_executive: {
    dashboard: true, cms: false, enquiries: true, customers: true, projects: false,
    quotations: true, payments: false, invoices: false, feedbacks: false, careers: false,
    partners: true, reports: false, users: false,
  },
  project_manager: {
    dashboard: true, cms: false, enquiries: false, customers: true, projects: true,
    quotations: false, payments: false, invoices: false, feedbacks: true, careers: false,
    partners: false, reports: true, users: false,
  },
  developer: {
    dashboard: true, cms: false, enquiries: false, customers: false, projects: true,
    quotations: false, payments: false, invoices: false, feedbacks: true, careers: false,
    partners: false, reports: false, users: false,
  },
  accountant: {
    dashboard: true, cms: false, enquiries: false, customers: true, projects: false,
    quotations: true, payments: true, invoices: true, feedbacks: false, careers: false,
    partners: true, reports: true, users: false,
  },
  hr: {
    dashboard: true, cms: true, enquiries: false, customers: false, projects: false,
    quotations: false, payments: false, invoices: false, feedbacks: false, careers: true,
    partners: false, reports: false, users: false,
  },
  support: {
    dashboard: true, cms: false, enquiries: false, customers: true, projects: true,
    quotations: false, payments: false, invoices: false, feedbacks: true, careers: false,
    partners: false, reports: false, users: false,
  },
  customer: {
    dashboard: false, cms: false, enquiries: false, customers: false, projects: false,
    quotations: false, payments: false, invoices: false, feedbacks: false, careers: false,
    partners: false, reports: false, users: false,
  },
};

export interface UserProfile {
  id?: string;
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  department?: string;
  phone?: string;
  status: 'active' | 'inactive';
  createdAt?: any;
  updatedAt?: any;
}

export interface CmsSetting {
  id?: string;
  sectionKey: 'home' | 'about' | 'contact' | 'seo' | 'careers';
  headline?: string;
  subheadline?: string;
  mission?: string;
  vision?: string;
  email?: string;
  supportEmail?: string;
  phone?: string;
  address?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  updatedAt?: any;
}

export interface ServiceItem {
  id: string;
  title: string;
  category: 'engineering' | 'growth' | 'specialized';
  categoryLabel: string;
  summary: string;
  startingPrice?: number;
  active: boolean;
  sortOrder: number;
  updatedAt?: any;
}

export interface PortfolioItem {
  id: string;
  title: string;
  clientName: string;
  sector: string;
  metricLabel: string;
  summary: string;
  imageUrl?: string;
  published: boolean;
  updatedAt?: any;
}

export interface TestimonialItem {
  id: string;
  clientName: string;
  role: string;
  organization: string;
  quote: string;
  outcome?: string;
  rating: number;
  published: boolean;
  updatedAt?: any;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  category: string;
  summary: string;
  content: string;
  author: string;
  published: boolean;
  publishedAt?: string;
  updatedAt?: any;
}

export interface JobPost {
  id: string;
  title: string;
  department: string;
  employmentType: string;
  location: string;
  experience?: string;
  description: string;
  status: 'Open' | 'Upcoming' | 'Closed';
  updatedAt?: any;
}

export type LeadStage =
  | 'New Lead'
  | 'Contacted'
  | 'Meeting Scheduled'
  | 'Quotation Sent'
  | 'Negotiation'
  | 'Won'
  | 'Lost';

export const LEAD_STAGES: LeadStage[] = [
  'New Lead',
  'Contacted',
  'Meeting Scheduled',
  'Quotation Sent',
  'Negotiation',
  'Won',
  'Lost',
];

export interface Enquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  company?: string;
  service: string;
  budget?: string;
  requirement: string;
  stage: LeadStage;
  assignedToName?: string;
  assignedUid?: string;
  customerUid?: string;
  notes?: string;
  source?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface Customer {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  gstNumber?: string;
  address?: string;
  industry?: string;
  customerUid?: string;
  ownerUid?: string;
  portalClientId?: string;
  portalUsername?: string;
  portalEnabled?: boolean;
  status: 'Active' | 'Onboarding' | 'Inactive';
  createdAt?: any;
  updatedAt?: any;
}

export type ProjectCategory = 'Website Development' | 'Mobile App' | 'Software Development';
export type ProjectStatus = 'Pending' | 'In Progress' | 'Testing' | 'Delivered' | 'Completed';

export const PROJECT_STATUSES: ProjectStatus[] = [
  'Pending',
  'In Progress',
  'Testing',
  'Delivered',
  'Completed',
];

export interface Project {
  id: string;
  title: string;
  category: ProjectCategory;
  customerId: string;
  customerName: string;
  customerEmail?: string;
  customerUid?: string;
  projectValue: number;
  advanceAmount: number;
  balanceAmount: number;
  startDate?: string;
  deadline?: string;
  assignedTeam?: string;
  managerName?: string;
  managerUid?: string;
  progressPercent?: number;
  status: ProjectStatus;
  milestonesSummary?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export type QuotationStatus = 'Draft' | 'Sent' | 'Approved' | 'Rejected';

export interface Quotation {
  id: string;
  quotationNo: string;
  customerId: string;
  customerName: string;
  customerEmail?: string;
  customerUid?: string;
  projectId?: string;
  service: string;
  items?: LineItem[];
  subtotal: number;
  gstRate: number;
  gstAmount: number;
  total: number;
  advancePercent?: number;
  advanceAmount: number;
  validityDate: string;
  status: QuotationStatus;
  notes?: string;
  createdAt?: any;
  updatedAt?: any;
}

export type PaymentGateway = 'Razorpay' | 'Cashfree' | 'PhonePe PG' | 'PayU';
export type PaymentStatus = 'Paid' | 'Pending' | 'Failed' | 'Refunded';

export interface Payment {
  id: string;
  referenceNo: string;
  quotationId?: string;
  invoiceId?: string;
  projectId?: string;
  customerId: string;
  customerName: string;
  customerEmail?: string;
  customerUid?: string;
  gateway: PaymentGateway;
  paymentType: 'Advance' | 'Milestone' | 'Balance';
  amount: number;
  status: PaymentStatus;
  transactionId?: string;
  paymentLink?: string;
  paidAt?: string;
  createdAt?: any;
  updatedAt?: any;
}

export type InvoiceType = 'GST Invoice' | 'Proforma Invoice' | 'Receipt Voucher' | 'Payment Receipt';

export interface Invoice {
  id: string;
  invoiceNo: string;
  invoiceType: InvoiceType;
  customerId: string;
  customerName: string;
  customerEmail?: string;
  customerGst?: string;
  customerUid?: string;
  projectId?: string;
  quotationId?: string;
  items?: LineItem[];
  subtotal: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  total: number;
  status: 'Issued' | 'Paid' | 'Partially Paid' | 'Cancelled';
  dueDate?: string;
  createdAt?: any;
  updatedAt?: any;
}

export type SuggestionType = 'Feature Request' | 'Change Request' | 'Bug Report' | 'Enhancement Request';

export interface ProjectFeedback {
  id: string;
  projectId: string;
  projectTitle: string;
  customerId?: string;
  customerName: string;
  customerEmail?: string;
  customerUid: string;
  projectManagerUid?: string;
  projectManagerName?: string;
  communicationRating: number;
  designRating: number;
  deliveryRating: number;
  supportRating: number;
  suggestionType: SuggestionType;
  message: string;
  status: 'Open' | 'Reviewed' | 'Actioned';
  createdAt?: any;
  updatedAt?: any;
}

export interface SupportTicket {
  id: string;
  ticketNo: string;
  projectId?: string;
  projectTitle?: string;
  customerId?: string;
  customerName: string;
  customerEmail?: string;
  customerUid: string;
  subject: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  category?: string;
  description: string;
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  assignedTo?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface ProjectFile {
  id: string;
  projectId: string;
  projectTitle?: string;
  customerId?: string;
  customerEmail?: string;
  customerUid: string;
  uploadedBy: string;
  uploaderRole?: string;
  fileName: string;
  fileType?: string;
  fileSizeLabel?: string;
  fileUrl?: string;
  notes?: string;
  createdAt?: any;
}

export type ApplicationStage = 'Applied' | 'Shortlisted' | 'Interview' | 'Selected' | 'Rejected';

export interface JobApplication {
  id: string;
  jobId?: string;
  jobTitle: string;
  candidateName: string;
  email: string;
  phone: string;
  experienceYears?: string;
  skills?: string;
  resumeFileName: string;
  resumeSummary?: string;
  portfolioUrl?: string;
  stage: ApplicationStage;
  interviewDate?: string;
  notes?: string;
  createdAt?: any;
  updatedAt?: any;
}

export type PartnerType = 'Franchise' | 'Reseller' | 'Referral Partner' | 'Channel Partner';

export interface PartnerRegistration {
  id: string;
  name: string;
  email: string;
  phone: string;
  partnerType: PartnerType;
  involvement: 'Full-time' | 'Part-time' | 'Project-based';
  currentRole?: string;
  industry?: string;
  technicalLevel?: 'Low' | 'Medium' | 'High';
  details?: string;
  status: 'Pending' | 'Approved' | 'Active' | 'Declined';
  enquiriesReferred?: number;
  commissionRate?: number;
  commissionEarned?: number;
  createdAt?: any;
  updatedAt?: any;
}

export interface NotificationItem {
  id: string;
  recipientUid: string;
  recipientEmail?: string;
  title: string;
  message: string;
  type: 'feedback' | 'quotation' | 'payment' | 'invoice' | 'enquiry' | 'ticket' | 'career' | 'partner';
  isRead: boolean;
  createdAt?: any;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorRole?: string;
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
  createdAt?: any;
}

export function clampStr(val: string | undefined, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function normalizeEmail(email: string | undefined): string {
  return (email || '').trim().toLowerCase();
}

export function resolveLoginEmail(identifier: string): string {
  const cleaned = identifier.trim().toLowerCase();
  if (!cleaned) return '';
  if (cleaned.includes('@')) return cleaned;
  const safeUser = cleaned.replace(/[^a-z0-9._-]/g, '');
  if (!safeUser) return '';
  return `${safeUser}@portal.futurefusioninfotech.com`;
}

export function publicAssetPath(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${clean}`;
}

export function portalAppUrl(
  portal?: 'admin' | 'client',
  extraQuery?: Record<string, string>
): string {
  if (typeof window === 'undefined') return '';
  const basePath = window.location.pathname.replace(/\/(index\.html|demo-share\.html)?$/i, '');
  const normalizedDir = basePath.endsWith('/') ? basePath : `${basePath}/`;
  const url = new URL(`${window.location.origin}${normalizedDir}`);
  if (portal) {
    url.searchParams.set('portal', portal);
  }
  if (extraQuery) {
    Object.entries(extraQuery).forEach(([k, v]) => url.searchParams.set(k, v));
  }
  return url.toString();
}

export function computeProjectFinancials(
  project: Project,
  payments: Payment[]
): {
  projectValue: number;
  totalPaid: number;
  balance: number;
  settledCount: number;
} {
  const projectValue = Number(project.projectValue || 0);
  const projectPayments = payments.filter(
    (p) => p.projectId === project.id && p.status === 'Paid'
  );
  const advanceOnline = projectPayments
    .filter((p) => p.paymentType === 'Advance')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const nonAdvanceOnline = projectPayments
    .filter((p) => p.paymentType !== 'Advance')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const effectiveAdvance = Math.max(Number(project.advanceAmount || 0), advanceOnline);
  const totalPaid = Math.min(projectValue, effectiveAdvance + nonAdvanceOnline);
  const balance = Math.max(0, projectValue - totalPaid);

  return {
    projectValue,
    totalPaid,
    balance,
    settledCount: projectPayments.length,
  };
}

