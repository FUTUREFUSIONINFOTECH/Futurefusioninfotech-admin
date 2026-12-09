import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  FolderKanban,
  LifeBuoy,
  LogOut,
  MessageSquarePlus,
  Receipt,
  ShieldCheck,
  Star,
  Upload,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PortalLoginView } from '../components/PortalLoginView';
import {
  printInvoiceDocument,
  printPaymentReceipt,
  printQuotationDocument,
} from '../lib/exportUtils';
import {
  createRecord,
  logAudit,
  sendNotification,
  subscribeMergedCustomerCollection,
  updateRecord,
} from '../lib/firestoreService';
import {
  Customer,
  Invoice,
  Payment,
  PaymentGateway,
  Project,
  ProjectFeedback,
  ProjectFile,
  Quotation,
  SuggestionType,
  SupportTicket,
  clampStr,
  computeProjectFinancials,
  formatINR,
  normalizeEmail,
  portalAppUrl,
  publicAssetPath,
} from '../types/domain';

interface CustomerPortalProps {
  onSwitchWorkspace: (target: 'public' | 'admin' | 'client') => void;
}

type ClientTab =
  | 'overview'
  | 'projects'
  | 'payments'
  | 'invoices'
  | 'quotations'
  | 'feedback'
  | 'support'
  | 'profile';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const CustomerPortal: React.FC<CustomerPortalProps> = ({ onSwitchWorkspace }) => {
  const { firebaseUser, profile, isStaff, emailVerified, loading, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<ClientTab>('overview');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('ALL');
  const [statusBanner, setStatusBanner] = useState('');

  const [customerAccounts, setCustomerAccounts] = useState<Customer[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [feedbacks, setFeedbacks] = useState<ProjectFeedback[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [files, setFiles] = useState<ProjectFile[]>([]);

  // Payment Gateway Checkout State
  const [payingQuote, setPayingQuote] = useState<Quotation | null>(null);
  const [payingRecord, setPayingRecord] = useState<Payment | null>(null);
  const [payingProject, setPayingProject] = useState<Project | null>(null);
  const [customPayAmount, setCustomPayAmount] = useState<number>(0);
  const [customPayType, setCustomPayType] = useState<'Advance' | 'Milestone' | 'Balance'>('Advance');
  const [selectedGateway, setSelectedGateway] = useState<PaymentGateway>('Razorpay');
  const [razorpayMethod, setRazorpayMethod] = useState<'UPI / QR' | 'Cards' | 'NetBanking' | 'Wallets'>('UPI / QR');
  const [payBusy, setPayBusy] = useState(false);
  const [lastReceiptPayment, setLastReceiptPayment] = useState<Payment | null>(null);

  // File Upload State
  const [fileForm, setFileForm] = useState({
    projectId: '',
    fileName: '',
    fileUrl: '',
    notes: '',
  });

  // Feedback State
  const [fbForm, setFbForm] = useState({
    projectId: '',
    communicationRating: 5,
    designRating: 5,
    deliveryRating: 5,
    supportRating: 5,
    suggestionType: 'Feature Request' as SuggestionType,
    message: '',
  });

  // Ticket State
  const [ticketForm, setTicketForm] = useState({
    projectId: '',
    subject: '',
    priority: 'Medium' as SupportTicket['priority'],
    category: 'Technical Support',
    description: '',
  });

  // Billing Profile Edit State
  const [profileForm, setProfileForm] = useState({
    contactName: '',
    phone: '',
    gstNumber: '',
    address: '',
    industry: '',
  });

  const primaryCustomer = customerAccounts[0] || null;

  useEffect(() => {
    if (!firebaseUser || !emailVerified) return;
    const uid = firebaseUser.uid;
    const email = normalizeEmail(firebaseUser.email || '');
    const noop = () => {};

    const unsubs = [
      subscribeMergedCustomerCollection<Customer>('customers', uid, email, setCustomerAccounts, 'email', noop),
      subscribeMergedCustomerCollection<Quotation>('quotations', uid, email, setQuotations, 'customerEmail', noop),
      subscribeMergedCustomerCollection<Project>('projects', uid, email, setProjects, 'customerEmail', noop),
      subscribeMergedCustomerCollection<Payment>('payments', uid, email, setPayments, 'customerEmail', noop),
      subscribeMergedCustomerCollection<Invoice>('invoices', uid, email, setInvoices, 'customerEmail', noop),
      subscribeMergedCustomerCollection<ProjectFeedback>('feedbacks', uid, email, setFeedbacks, 'customerEmail', noop),
      subscribeMergedCustomerCollection<SupportTicket>('supportTickets', uid, email, setTickets, 'customerEmail', noop),
      subscribeMergedCustomerCollection<ProjectFile>('projectFiles', uid, email, setFiles, 'customerEmail', noop),
    ];

    return () => unsubs.forEach((u) => u());
  }, [firebaseUser, emailVerified]);

  // Auto-claim customer account record on first verified sign-in
  useEffect(() => {
    if (!firebaseUser || !emailVerified || customerAccounts.length === 0) return;
    const normEmail = normalizeEmail(firebaseUser.email || '');
    customerAccounts.forEach((cust) => {
      if (!cust.customerUid && normalizeEmail(cust.email) === normEmail) {
        updateRecord('customers', cust.id, {
          customerUid: firebaseUser.uid,
          status: 'Active',
        }).catch(() => {});
      }
    });
  }, [firebaseUser, emailVerified, customerAccounts]);

  // Sync billing profile form when customer loads
  useEffect(() => {
    if (primaryCustomer) {
      setProfileForm({
        contactName: primaryCustomer.contactName || '',
        phone: primaryCustomer.phone || '',
        gstNumber: primaryCustomer.gstNumber || '',
        address: primaryCustomer.address || '',
        industry: primaryCustomer.industry || '',
      });
    }
  }, [primaryCustomer?.id]);

  // Portfolio-wide & per-project financial totals
  const portfolioSummary = useMemo(() => {
    return projects.reduce(
      (acc, proj) => {
        const fin = computeProjectFinancials(proj, payments);
        return {
          totalValue: acc.totalValue + fin.projectValue,
          totalPaid: acc.totalPaid + fin.totalPaid,
          totalBalance: acc.totalBalance + fin.balance,
        };
      },
      { totalValue: 0, totalPaid: 0, totalBalance: 0 }
    );
  }, [projects, payments]);

  const visibleProjects = useMemo(
    () => (selectedProjectId === 'ALL' ? projects : projects.filter((p) => p.id === selectedProjectId)),
    [projects, selectedProjectId]
  );

  const visibleQuotations = useMemo(
    () => (selectedProjectId === 'ALL' ? quotations : quotations.filter((q) => q.projectId === selectedProjectId)),
    [quotations, selectedProjectId]
  );

  const visiblePayments = useMemo(
    () => (selectedProjectId === 'ALL' ? payments : payments.filter((p) => p.projectId === selectedProjectId)),
    [payments, selectedProjectId]
  );

  const visibleInvoices = useMemo(
    () => (selectedProjectId === 'ALL' ? invoices : invoices.filter((i) => i.projectId === selectedProjectId)),
    [invoices, selectedProjectId]
  );

  const visibleFeedbacks = useMemo(
    () => (selectedProjectId === 'ALL' ? feedbacks : feedbacks.filter((f) => f.projectId === selectedProjectId)),
    [feedbacks, selectedProjectId]
  );

  const visibleFiles = useMemo(
    () => (selectedProjectId === 'ALL' ? files : files.filter((f) => f.projectId === selectedProjectId)),
    [files, selectedProjectId]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm font-semibold text-slate-600">Loading Customer Portal...</div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <PortalLoginView portalType="client" onSwitchWorkspace={onSwitchWorkspace} />;
  }

  if (!emailVerified) {
    return (
      <PortalLoginView
        portalType="client"
        onSwitchWorkspace={onSwitchWorkspace}
        verificationMode
      />
    );
  }

  const clientEmail = normalizeEmail(firebaseUser.email || '');

  function openProjectRazorpayCheckout(proj: Project) {
    const fin = computeProjectFinancials(proj, payments);
    const defaultAmt = fin.totalPaid === 0 && proj.advanceAmount > 0 ? proj.advanceAmount : fin.balance;
    setPayingQuote(null);
    setPayingRecord(null);
    setPayingProject(proj);
    setCustomPayAmount(Math.max(1, defaultAmt));
    setCustomPayType(fin.totalPaid === 0 ? 'Advance' : fin.balance === defaultAmt ? 'Balance' : 'Milestone');
    setSelectedGateway('Razorpay');
  }

  async function finalizePaymentSuccess(txnId: string) {
    if (!firebaseUser) return;
    const today = new Date().toISOString().slice(0, 10);

    if (payingRecord) {
      await updateRecord('payments', payingRecord.id, {
        status: 'Paid',
        gateway: selectedGateway,
        transactionId: txnId,
        paidAt: today,
      });
      const updated: Payment = {
        ...payingRecord,
        status: 'Paid',
        gateway: selectedGateway,
        transactionId: txnId,
        paidAt: today,
      };
      setLastReceiptPayment(updated);
      const proj = projects.find((p) => p.id === payingRecord.projectId);
      if (proj?.managerUid) {
        await sendNotification(
          proj.managerUid,
          '',
          `Payment Received (${selectedGateway})`,
          `${primaryCustomer?.companyName || firebaseUser.email} paid ${formatINR(payingRecord.amount)} for "${proj.title}" (Ref: ${payingRecord.referenceNo}).`,
          'payment'
        );
      }
      setStatusBanner(
        `Payment ${payingRecord.referenceNo} (${formatINR(payingRecord.amount)}) settled via ${selectedGateway} (ID: ${txnId}).`
      );
      setPayingRecord(null);
      return;
    }

    if (payingProject) {
      const amount = Math.max(1, Number(customPayAmount || 0));
      const refNo = `PAY-FFIT-${Math.floor(1000 + Math.random() * 9000)}`;
      const payload = {
        referenceNo: refNo,
        quotationId: '',
        invoiceId: '',
        projectId: payingProject.id,
        customerId: payingProject.customerId || primaryCustomer?.id || 'cust_portal',
        customerName: payingProject.customerName || primaryCustomer?.companyName || profile?.displayName || 'Client',
        customerEmail: clientEmail,
        customerUid: firebaseUser.uid,
        gateway: selectedGateway,
        paymentType: customPayType,
        amount,
        status: 'Paid' as const,
        transactionId: txnId,
        paymentLink: portalAppUrl('client'),
        paidAt: today,
      };
      const id = await createRecord('payments', 'pay', payload);
      setLastReceiptPayment({ ...payload, id });
      if (payingProject.managerUid) {
        await sendNotification(
          payingProject.managerUid,
          '',
          `${customPayType} Payment Received (${selectedGateway})`,
          `${payload.customerName} paid ${formatINR(amount)} on "${payingProject.title}" (Ref: ${refNo}).`,
          'payment'
        );
      }
      await logAudit(
        firebaseUser.uid,
        clientEmail,
        'customer',
        'CLIENT_PAYMENT_PAID',
        'payments',
        id,
        `Paid ${formatINR(amount)} via ${selectedGateway} for ${payingProject.title}`
      );
      setStatusBanner(
        `${customPayType} payment of ${formatINR(amount)} completed via ${selectedGateway} (Ref: ${refNo}).`
      );
      setPayingProject(null);
      return;
    }

    if (payingQuote) {
      const refNo = `PAY-FFIT-${Math.floor(1000 + Math.random() * 9000)}`;
      const payload = {
        referenceNo: refNo,
        quotationId: payingQuote.id,
        invoiceId: '',
        projectId: payingQuote.projectId || '',
        customerId: payingQuote.customerId,
        customerName: payingQuote.customerName,
        customerEmail: clientEmail,
        customerUid: firebaseUser.uid,
        gateway: selectedGateway,
        paymentType: 'Advance' as const,
        amount: payingQuote.advanceAmount,
        status: 'Paid' as const,
        transactionId: txnId,
        paymentLink: portalAppUrl('client'),
        paidAt: today,
      };
      const id = await createRecord('payments', 'pay', payload);
      setLastReceiptPayment({ ...payload, id });
      const linkedProj = projects.find((p) => p.id === payingQuote.projectId);
      if (linkedProj?.managerUid) {
        await sendNotification(
          linkedProj.managerUid,
          '',
          `Quotation Advance Paid (${selectedGateway})`,
          `${payingQuote.customerName} paid ${formatINR(payingQuote.advanceAmount)} advance for ${payingQuote.quotationNo}.`,
          'payment'
        );
      }
      setStatusBanner(
        `Advance payment of ${formatINR(payingQuote.advanceAmount)} completed via ${selectedGateway} (Ref: ${refNo}).`
      );
      setPayingQuote(null);
    }
  }

  async function handleCompletePaymentCheckout() {
    if (!firebaseUser) return;
    const checkoutAmount = payingProject
      ? Number(customPayAmount || 0)
      : payingQuote
      ? Number(payingQuote.advanceAmount || 0)
      : Number(payingRecord?.amount || 0);

    if (checkoutAmount <= 0) {
      setStatusBanner('Please enter a valid payment amount greater than ₹0.');
      return;
    }

    const rzpKey = import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined;

    if (selectedGateway === 'Razorpay' && rzpKey && rzpKey.trim().length > 0) {
      setPayBusy(true);
      const loaded = await loadRazorpayCheckoutScript();
      if (loaded && window.Razorpay) {
        const desc = payingProject
          ? `${payingProject.title} (${customPayType})`
          : payingQuote
          ? `Advance for ${payingQuote.quotationNo}`
          : `Payment ${payingRecord?.referenceNo || ''}`;

        const rzp = new window.Razorpay({
          key: rzpKey.trim(),
          amount: Math.round(checkoutAmount * 100),
          currency: 'INR',
          name: 'Future Fusion Info Tech',
          description: desc,
          prefill: {
            name: primaryCustomer?.contactName || profile?.displayName || '',
            email: firebaseUser.email || '',
            contact: primaryCustomer?.phone || '',
          },
          theme: { color: '#0B3D91' },
          handler: async (response: { razorpay_payment_id?: string }) => {
            try {
              await finalizePaymentSuccess(response.razorpay_payment_id || `pay_RZP_${Date.now()}`);
            } finally {
              setPayBusy(false);
            }
          },
          modal: {
            ondismiss: () => setPayBusy(false),
          },
        });
        rzp.open();
        return;
      }
    }

    // Razorpay Sandbox / Preview Checkout or alternate gateway confirmation
    setPayBusy(true);
    try {
      const prefix = selectedGateway === 'Razorpay' ? 'pay_RZP_TEST' : selectedGateway.replace(/\s+/g, '').toUpperCase();
      await finalizePaymentSuccess(`${prefix}_${Date.now()}`);
    } finally {
      setPayBusy(false);
    }
  }

  async function handleApproveQuotation(q: Quotation, nextStatus: 'Approved' | 'Rejected') {
    await updateRecord('quotations', q.id, { status: nextStatus });
    await logAudit(
      firebaseUser!.uid,
      clientEmail,
      'customer',
      `QUOTATION_${nextStatus.toUpperCase()}`,
      'quotations',
      q.id,
      `Customer ${nextStatus.toLowerCase()} quotation ${q.quotationNo}`
    );
    setStatusBanner(
      nextStatus === 'Approved'
        ? `Quotation ${q.quotationNo} approved. You can now pay your advance (${formatINR(q.advanceAmount)}) via Razorpay.`
        : `Quotation ${q.quotationNo} marked as Rejected.`
    );
    if (nextStatus === 'Approved') {
      setSelectedGateway('Razorpay');
      setPayingProject(null);
      setPayingRecord(null);
      setPayingQuote(q);
    }
  }

  async function handleRequestGstInvoice(proj: Project) {
    if (!firebaseUser) return;
    if (proj.managerUid) {
      await sendNotification(
        proj.managerUid,
        '',
        `GST Invoice Requested: ${proj.title}`,
        `${primaryCustomer?.companyName || clientEmail} requested a GST Tax Invoice for project "${proj.title}".`,
        'invoice'
      );
    }
    await logAudit(
      firebaseUser.uid,
      clientEmail,
      'customer',
      'REQUEST_GST_INVOICE',
      'projects',
      proj.id,
      `Requested GST invoice for ${proj.title}`
    );
    setStatusBanner(`GST Tax Invoice request submitted for "${proj.title}". Our accounts team has been notified.`);
  }

  async function handleFileUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser) return;
    const proj =
      projects.find((p) => p.id === (fileForm.projectId || (selectedProjectId !== 'ALL' ? selectedProjectId : projects[0]?.id)));
    if (!proj) return;

    await createRecord(
      'projectFiles',
      'file',
      {
        projectId: proj.id,
        projectTitle: proj.title,
        customerId: proj.customerId,
        customerEmail: clientEmail,
        customerUid: firebaseUser.uid,
        uploadedBy: primaryCustomer?.contactName || profile?.displayName || clientEmail || 'Client',
        uploaderRole: 'Customer',
        fileName: clampStr(fileForm.fileName, 200),
        fileType: 'Project Document',
        fileSizeLabel: 'Uploaded',
        fileUrl: clampStr(fileForm.fileUrl, 1000),
        notes: clampStr(fileForm.notes, 500),
      },
      false
    );
    setFileForm({ projectId: proj.id, fileName: '', fileUrl: '', notes: '' });
    setStatusBanner('File shared with your assigned Future Fusion engineering team.');
  }

  async function handleSubmitFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser) return;
    const proj =
      projects.find((p) => p.id === (fbForm.projectId || (selectedProjectId !== 'ALL' ? selectedProjectId : projects[0]?.id)));
    if (!proj) return;

    const fbId = await createRecord('feedbacks', 'fb', {
      projectId: proj.id,
      projectTitle: proj.title,
      customerId: proj.customerId,
      customerName: primaryCustomer?.companyName || profile?.displayName || proj.customerName,
      customerEmail: clientEmail,
      customerUid: firebaseUser.uid,
      projectManagerUid: proj.managerUid || firebaseUser.uid,
      projectManagerName: proj.managerName || 'Project Manager',
      communicationRating: fbForm.communicationRating,
      designRating: fbForm.designRating,
      deliveryRating: fbForm.deliveryRating,
      supportRating: fbForm.supportRating,
      suggestionType: fbForm.suggestionType,
      message: clampStr(fbForm.message, 2000),
      status: 'Open',
    });

    if (proj.managerUid) {
      await sendNotification(
        proj.managerUid,
        '',
        `New Project Feedback: ${fbForm.suggestionType}`,
        `${primaryCustomer?.companyName || 'Client'} submitted ${fbForm.suggestionType} on "${proj.title}" (Comm ${fbForm.communicationRating}/5, Delivery ${fbForm.deliveryRating}/5).`,
        'feedback'
      );
    }

    await logAudit(
      firebaseUser.uid,
      clientEmail,
      'customer',
      'SUBMIT_FEEDBACK',
      'feedbacks',
      fbId,
      `Submitted feedback on ${proj.title}`
    );
    setFbForm({ ...fbForm, message: '' });
    setStatusBanner('5-star rating & feedback submitted directly to your Project Manager.');
  }

  async function handleRaiseTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser) return;
    const proj =
      projects.find((p) => p.id === (ticketForm.projectId || (selectedProjectId !== 'ALL' ? selectedProjectId : projects[0]?.id)));
    const ticketNo = `TKT-${Math.floor(1000 + Math.random() * 9000)}`;

    await createRecord('supportTickets', 'tkt', {
      ticketNo,
      projectId: proj?.id || '',
      projectTitle: proj?.title || 'General Account',
      customerId: proj?.customerId || primaryCustomer?.id || '',
      customerName: primaryCustomer?.companyName || profile?.displayName || clientEmail || 'Client',
      customerEmail: clientEmail,
      customerUid: firebaseUser.uid,
      subject: clampStr(ticketForm.subject, 200),
      priority: ticketForm.priority,
      category: clampStr(ticketForm.category, 80),
      description: clampStr(ticketForm.description, 2000),
      status: 'Open',
      assignedTo: 'Support Desk',
    });
    setTicketForm({ projectId: proj?.id || '', subject: '', priority: 'Medium', category: 'Technical Support', description: '' });
    setStatusBanner(`Support ticket ${ticketNo} created. Our team will respond shortly.`);
  }

  async function handleSaveBillingProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!primaryCustomer) return;
    await updateRecord('customers', primaryCustomer.id, {
      contactName: clampStr(profileForm.contactName, 120),
      phone: clampStr(profileForm.phone, 30),
      gstNumber: clampStr(profileForm.gstNumber, 25),
      address: clampStr(profileForm.address, 300),
      industry: clampStr(profileForm.industry, 100),
    });
    setStatusBanner('Your billing & GST profile has been updated.');
  }

  const tabs: { id: ClientTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <CheckCircle2 className="w-4 h-4" /> },
    { id: 'projects', label: `My Projects (${projects.length})`, icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'payments', label: `Razorpay Payments (${visiblePayments.length})`, icon: <CreditCard className="w-4 h-4" /> },
    { id: 'invoices', label: `Invoices & Receipts (${visibleInvoices.length})`, icon: <Receipt className="w-4 h-4" /> },
    { id: 'quotations', label: `Quotations (${visibleQuotations.length})`, icon: <FileText className="w-4 h-4" /> },
    { id: 'feedback', label: 'Feedback & Rating', icon: <Star className="w-4 h-4" /> },
    { id: 'support', label: `Support (${tickets.length})`, icon: <LifeBuoy className="w-4 h-4" /> },
    { id: 'profile', label: 'Billing Profile', icon: <UserCog className="w-4 h-4" /> },
  ];

  const activeModalAmount = payingProject
    ? customPayAmount
    : payingQuote
    ? payingQuote.advanceAmount
    : payingRecord?.amount || 0;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img src={publicAssetPath('images/logo.webp')} alt="Future Fusion Info Tech" className="h-9 object-contain" />
          <div className="border-l border-slate-200 pl-3">
            <div className="text-sm font-bold text-slate-900">
              {primaryCustomer ? primaryCustomer.companyName : 'Client Workspace'}
            </div>
            <div className="text-xs text-slate-500">
              client.futurefusioninfotech.com
              {primaryCustomer?.portalClientId && (
                <span className="font-mono-tabular font-semibold text-[#0B3D91]">
                  {' '}· Client ID: {primaryCustomer.portalClientId}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-600 hidden sm:inline">{firebaseUser.email}</span>
          {isStaff && (
            <button
              type="button"
              onClick={() => onSwitchWorkspace('admin')}
              className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              Admin Console
            </button>
          )}
          <button
            type="button"
            onClick={() => onSwitchWorkspace('public')}
            className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            Company Website
          </button>
          <button
            type="button"
            onClick={signOut}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </header>

      <div className="max-w-7xl w-full mx-auto px-6 py-6 flex-1 space-y-6">
        {/* Multi-Project Workspace Switcher */}
        {projects.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Building2 className="w-4 h-4 text-[#0B3D91]" />
              <span>Active Project Scope:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedProjectId('ALL')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  selectedProjectId === 'ALL'
                    ? 'bg-[#0B3D91] text-white border-[#0B3D91]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                All Projects ({projects.length})
              </button>
              {projects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedProjectId(p.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    selectedProjectId === p.id
                      ? 'bg-[#0B3D91] text-white border-[#0B3D91]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {p.title}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-200/70 rounded-xl w-fit">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === t.id ? 'bg-white text-[#0B3D91] shadow-sm' : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {statusBanner && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl text-xs font-semibold flex flex-wrap items-center justify-between gap-3">
            <span>{statusBanner}</span>
            <div className="flex items-center gap-3">
              {lastReceiptPayment && (
                <button
                  type="button"
                  onClick={() => {
                    const projTitle = projects.find((p) => p.id === lastReceiptPayment.projectId)?.title;
                    printPaymentReceipt(lastReceiptPayment, projTitle);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-700 text-white rounded-md hover:bg-emerald-800"
                >
                  <Download className="w-3 h-3" /> Download Receipt PDF
                </button>
              )}
              <button type="button" onClick={() => setStatusBanner('')} className="underline">
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs font-semibold text-slate-500">Total Projects</div>
                <div className="text-2xl font-bold text-slate-900 mt-1 font-mono-tabular">{projects.length}</div>
                <div className="text-xs text-slate-500 mt-1">Single login · multi-project workspace</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs font-semibold text-slate-500">Total Project Value</div>
                <div className="text-2xl font-bold text-slate-900 mt-1 font-mono-tabular">
                  {formatINR(portfolioSummary.totalValue)}
                </div>
                <div className="text-xs text-slate-500 mt-1">Across all assigned projects</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs font-semibold text-slate-500">Total Advance &amp; Paid</div>
                <div className="text-2xl font-bold text-emerald-700 mt-1 font-mono-tabular">
                  {formatINR(portfolioSummary.totalPaid)}
                </div>
                <div className="text-xs text-slate-500 mt-1">Verified advances &amp; Razorpay settlements</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs font-semibold text-slate-500">Remaining Balance Due</div>
                <div className="text-2xl font-bold text-[#0B3D91] mt-1 font-mono-tabular">
                  {formatINR(portfolioSummary.totalBalance)}
                </div>
                <div className="text-xs text-slate-500 mt-1">Payable directly via Razorpay</div>
              </div>
            </div>

            {projects.length === 0 && quotations.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
                <h2 className="text-lg font-bold text-slate-900">Your Client Workspace Is Ready</h2>
                <p className="text-sm text-slate-600 max-w-xl mx-auto">
                  No projects or quotations are currently linked to <strong>{firebaseUser.email}</strong>. Once Future Fusion Info Tech assigns your project(s) to this email, all your projects, Razorpay payment controls, invoices, and feedback tools appear here automatically.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onSwitchWorkspace('public')}
                    className="px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg"
                  >
                    Submit a Project Enquiry
                  </button>
                  <a
                    href="https://futurefusioninfotech.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50"
                  >
                    Visit futurefusioninfotech.com
                  </a>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">
                    Your Assigned Projects ({visibleProjects.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('projects')}
                    className="text-xs font-semibold text-[#0B3D91] hover:underline"
                  >
                    Manage All Projects &amp; Files →
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {visibleProjects.map((p) => {
                    const fin = computeProjectFinancials(p, payments);
                    return (
                      <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                        <div className="flex justify-between items-start gap-3">
                          <div>
                            <div className="text-xs text-slate-500">
                              {p.category} · Deadline: {p.deadline || 'TBD'} · Status: <strong className="text-slate-800">{p.status}</strong>
                            </div>
                            <h3 className="text-base font-bold text-slate-900 mt-0.5">{p.title}</h3>
                            <div className="text-xs text-slate-500 mt-0.5">
                              Team: {p.assignedTeam || 'Engineering Pod'} · PM: {p.managerName || 'Future Fusion PM'}
                            </div>
                          </div>
                          <span className="font-mono-tabular text-xs font-bold text-[#0B3D91]">{p.progressPercent ?? 0}%</span>
                        </div>

                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-[#0B3D91]" style={{ width: `${p.progressPercent ?? 0}%` }} />
                        </div>

                        <div className="grid grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs font-mono-tabular">
                          <div>
                            <div className="text-[11px] text-slate-500 font-sans">Total Value</div>
                            <div className="font-bold text-slate-900">{formatINR(fin.projectValue)}</div>
                          </div>
                          <div>
                            <div className="text-[11px] text-slate-500 font-sans">Advance / Paid</div>
                            <div className="font-bold text-emerald-700">{formatINR(fin.totalPaid)}</div>
                          </div>
                          <div>
                            <div className="text-[11px] text-slate-500 font-sans">Balance Due</div>
                            <div className="font-bold text-[#0B3D91]">{formatINR(fin.balance)}</div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                          {fin.balance > 0 ? (
                            <button
                              type="button"
                              onClick={() => openProjectRazorpayCheckout(p)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863] whitespace-nowrap shrink-0"
                            >
                              <CreditCard className="w-3.5 h-3.5" /> Pay via Razorpay
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-3 py-2 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold rounded-lg">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Fully Paid
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setFbForm((prev) => ({ ...prev, projectId: p.id }));
                              setActiveTab('feedback');
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                          >
                            <Star className="w-3.5 h-3.5 text-amber-500" /> Rate &amp; Feedback
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedProjectId(p.id);
                              setActiveTab('invoices');
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                          >
                            <Receipt className="w-3.5 h-3.5 text-[#0B3D91]" /> Invoices
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Actionable Quotations & Pending Gateway Links */}
                {(visibleQuotations.some((q) => q.status === 'Sent') || visiblePayments.some((p) => p.status === 'Pending')) && (
                  <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                    <h3 className="text-base font-bold text-slate-900">Pending Approvals &amp; Razorpay Payment Links</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {visibleQuotations
                        .filter((q) => q.status === 'Sent')
                        .map((q) => (
                          <div key={q.id} className="border border-slate-200 rounded-lg p-4 flex items-center justify-between gap-4">
                            <div>
                              <div className="font-mono-tabular text-xs font-bold text-slate-900">{q.quotationNo}</div>
                              <div className="text-sm font-semibold text-slate-800">{q.service}</div>
                              <div className="text-xs text-slate-500 font-mono-tabular">
                                Total: {formatINR(q.total)} · Advance: {formatINR(q.advanceAmount)}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleApproveQuotation(q, 'Approved')}
                              className="px-3.5 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
                            >
                              Approve &amp; Pay
                            </button>
                          </div>
                        ))}
                      {visiblePayments
                        .filter((p) => p.status === 'Pending')
                        .map((p) => (
                          <div key={p.id} className="border border-slate-200 rounded-lg p-4 flex items-center justify-between gap-4">
                            <div>
                              <div className="font-mono-tabular text-xs font-bold text-slate-900">{p.referenceNo}</div>
                              <div className="text-xs text-slate-600">{p.paymentType} Payment Due · {p.gateway}</div>
                              <div className="text-sm font-bold text-slate-900 font-mono-tabular">{formatINR(p.amount)}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setPayingProject(null);
                                setPayingQuote(null);
                                setPayingRecord(p);
                                setSelectedGateway(p.gateway || 'Razorpay');
                              }}
                              className="px-3.5 py-2 bg-emerald-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
                            >
                              Pay via {p.gateway || 'Razorpay'}
                            </button>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* PROJECTS & FILES TAB */}
        {activeTab === 'projects' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              {visibleProjects.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
                  No projects found for the selected filter.
                </div>
              ) : (
                visibleProjects.map((p) => {
                  const fin = computeProjectFinancials(p, payments);
                  const projPayments = payments.filter((pay) => pay.projectId === p.id);
                  return (
                    <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <div className="text-xs text-slate-500">
                            {p.category} · Start: {p.startDate || 'Active'} · Deadline: {p.deadline || 'TBD'}
                          </div>
                          <h3 className="text-base font-bold text-slate-900 mt-0.5">{p.title}</h3>
                          <div className="text-xs text-slate-600 mt-1">
                            Team: {p.assignedTeam || 'Engineering Team'} · Project Manager: {p.managerName || 'Assigned PM'}
                          </div>
                        </div>
                        <span className="text-xs font-bold text-[#0B3D91] shrink-0">{p.status}</span>
                      </div>

                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#0B3D91]" style={{ width: `${p.progressPercent ?? 0}%` }} />
                      </div>

                      <div className="grid grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs font-mono-tabular">
                        <div>
                          <div className="text-[11px] text-slate-500 font-sans">Total Project Value</div>
                          <strong className="text-sm text-slate-900">{formatINR(fin.projectValue)}</strong>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-500 font-sans">Advance / Paid</div>
                          <strong className="text-sm text-emerald-700">{formatINR(fin.totalPaid)}</strong>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-500 font-sans">Remaining Balance</div>
                          <strong className="text-sm text-[#0B3D91]">{formatINR(fin.balance)}</strong>
                        </div>
                      </div>

                      {p.milestonesSummary && <p className="text-xs text-slate-600">{p.milestonesSummary}</p>}

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                        {fin.balance > 0 && (
                          <button
                            type="button"
                            onClick={() => openProjectRazorpayCheckout(p)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]"
                          >
                            <CreditCard className="w-3.5 h-3.5" /> Pay Amount (Razorpay)
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRequestGstInvoice(p)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50"
                        >
                          <Receipt className="w-3.5 h-3.5" /> Request GST Invoice
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFbForm((prev) => ({ ...prev, projectId: p.id }));
                            setActiveTab('feedback');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50"
                        >
                          <MessageSquarePlus className="w-3.5 h-3.5" /> Send Feedback &amp; Rating
                        </button>
                      </div>

                      {projPayments.length > 0 && (
                        <div className="text-xs text-slate-500 pt-1">
                          Transactions on this project: {projPayments.filter((x) => x.status === 'Paid').length} paid ·{' '}
                          {projPayments.filter((x) => x.status === 'Pending').length} pending
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="lg:col-span-5 space-y-4">
              <form onSubmit={handleFileUpload} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Upload className="w-4 h-4 text-[#0B3D91]" /> Share Project Assets &amp; Files
                </h3>
                <select
                  value={fileForm.projectId || (selectedProjectId !== 'ALL' ? selectedProjectId : projects[0]?.id || '')}
                  onChange={(e) => setFileForm({ ...fileForm, projectId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
                <input
                  required
                  placeholder="File Name (e.g. Brand_Assets_v2.zip)"
                  value={fileForm.fileName}
                  onChange={(e) => setFileForm({ ...fileForm, fileName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="url"
                  placeholder="Document / Drive / Figma URL (https://...)"
                  value={fileForm.fileUrl}
                  onChange={(e) => setFileForm({ ...fileForm, fileUrl: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <textarea
                  rows={2}
                  placeholder="Notes for engineering team..."
                  value={fileForm.notes}
                  onChange={(e) => setFileForm({ ...fileForm, notes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  disabled={projects.length === 0}
                  className="w-full py-2.5 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg disabled:opacity-50"
                >
                  Share File With Team
                </button>
              </form>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Shared Project Files ({visibleFiles.length})
                </h4>
                {visibleFiles.length === 0 ? (
                  <div className="text-xs text-slate-500 py-2">No files uploaded yet.</div>
                ) : (
                  visibleFiles.map((f) => (
                    <div key={f.id} className="text-xs border border-slate-200 rounded-lg p-3 flex justify-between items-center gap-2">
                      <div>
                        <div className="font-bold text-slate-900">{f.fileName}</div>
                        <div className="text-slate-500">{f.projectTitle}</div>
                      </div>
                      {f.fileUrl && (
                        <a href={f.fileUrl} target="_blank" rel="noopener noreferrer" className="text-[#0B3D91] font-semibold">
                          Open
                        </a>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* RAZORPAY PAYMENTS TAB */}
        {activeTab === 'payments' && (
          <div className="space-y-6">
            {/* Project Balances Ready to Pay */}
            {visibleProjects.some((p) => computeProjectFinancials(p, payments).balance > 0) && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Pay Project Advance or Balance via Razorpay</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Select any project with an outstanding balance to pay advance, milestone, or final balance directly via Razorpay (UPI, Cards, NetBanking, Wallets).
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {visibleProjects.map((p) => {
                    const fin = computeProjectFinancials(p, payments);
                    if (fin.balance <= 0) return null;
                    return (
                      <div key={p.id} className="border border-slate-200 rounded-lg p-4 space-y-3">
                        <div className="font-bold text-sm text-slate-900">{p.title}</div>
                        <div className="text-xs text-slate-600 space-y-1 font-mono-tabular">
                          <div className="flex justify-between">
                            <span className="font-sans text-slate-500">Total Value</span>
                            <span>{formatINR(fin.projectValue)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="font-sans text-slate-500">Paid So Far</span>
                            <span className="text-emerald-700">{formatINR(fin.totalPaid)}</span>
                          </div>
                          <div className="flex justify-between border-t border-slate-100 pt-1">
                            <span className="font-sans font-semibold text-slate-700">Balance Due</span>
                            <strong className="text-[#0B3D91]">{formatINR(fin.balance)}</strong>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openProjectRazorpayCheckout(p)}
                          className="w-full py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]"
                        >
                          Pay via Razorpay
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Payment Ledger */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Reference No</th>
                    <th className="py-3 px-4">Project</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Gateway</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action / Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {visiblePayments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-xs text-slate-500">
                        No payment transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    visiblePayments.map((p) => {
                      const projTitle = projects.find((pr) => pr.id === p.projectId)?.title || 'Project Account';
                      return (
                        <tr key={p.id}>
                          <td className="py-3 px-4 font-mono-tabular font-semibold">{p.referenceNo}</td>
                          <td className="py-3 px-4 text-xs text-slate-700">{projTitle}</td>
                          <td className="py-3 px-4 text-xs">{p.paymentType}</td>
                          <td className="py-3 px-4 text-xs font-semibold">{p.gateway}</td>
                          <td className="py-3 px-4 text-right font-mono-tabular font-bold">{formatINR(p.amount)}</td>
                          <td className="py-3 px-4 text-xs font-semibold">{p.status}</td>
                          <td className="py-3 px-4 text-right">
                            {p.status === 'Pending' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setPayingProject(null);
                                  setPayingQuote(null);
                                  setPayingRecord(p);
                                  setSelectedGateway(p.gateway || 'Razorpay');
                                }}
                                className="px-3 py-1.5 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg"
                              >
                                Pay via {p.gateway || 'Razorpay'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => printPaymentReceipt(p, projTitle)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-xs font-semibold rounded-lg hover:bg-slate-50"
                              >
                                <Download className="w-3.5 h-3.5" /> Receipt PDF
                              </button>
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
        )}

        {/* INVOICES & PAYMENT RECEIPTS TAB */}
        {activeTab === 'invoices' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">GST Tax Invoices &amp; Payment Receipts</h2>
                <p className="text-xs text-slate-500">
                  Download official GST invoices issued by our accounts desk or instant PDF receipts for your Razorpay transactions.
                </p>
              </div>
              {projects.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleRequestGstInvoice(visibleProjects[0] || projects[0])}
                  className="px-3.5 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863] whitespace-nowrap shrink-0"
                >
                  Request GST Tax Invoice
                </button>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Invoice No</th>
                    <th className="py-3 px-4">Project</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4 text-right">Subtotal</th>
                    <th className="py-3 px-4 text-right">GST</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Download</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {visibleInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-xs text-slate-500">
                        No GST invoices issued yet. Settled payment receipts are listed below.
                      </td>
                    </tr>
                  ) : (
                    visibleInvoices.map((inv) => {
                      const projTitle = projects.find((pr) => pr.id === inv.projectId)?.title || 'Account Invoice';
                      return (
                        <tr key={inv.id}>
                          <td className="py-3 px-4 font-mono-tabular font-bold">{inv.invoiceNo}</td>
                          <td className="py-3 px-4 text-xs text-slate-600">{projTitle}</td>
                          <td className="py-3 px-4 text-xs">{inv.invoiceType}</td>
                          <td className="py-3 px-4 text-right font-mono-tabular">{formatINR(inv.subtotal)}</td>
                          <td className="py-3 px-4 text-right font-mono-tabular">
                            {formatINR((inv.cgst || 0) + (inv.sgst || 0) + (inv.igst || 0))}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-tabular font-bold">{formatINR(inv.total)}</td>
                          <td className="py-3 px-4 text-xs font-semibold">{inv.status}</td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => printInvoiceDocument(inv)}
                              className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50"
                            >
                              Download PDF
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Settled Razorpay Receipts */}
            {visiblePayments.some((p) => p.status === 'Paid') && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Instant Digital Payment Receipts</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {visiblePayments
                    .filter((p) => p.status === 'Paid')
                    .map((p) => {
                      const projTitle = projects.find((pr) => pr.id === p.projectId)?.title || 'Project Account';
                      return (
                        <div key={p.id} className="border border-slate-200 rounded-lg p-4 flex items-center justify-between gap-3">
                          <div>
                            <div className="font-mono-tabular text-xs font-bold text-slate-900">
                              {p.referenceNo} · {p.gateway}
                            </div>
                            <div className="text-xs text-slate-600">{projTitle} ({p.paymentType})</div>
                            <div className="text-sm font-bold text-emerald-700 font-mono-tabular">{formatINR(p.amount)}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => printPaymentReceipt(p, projTitle)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-xs font-semibold rounded-lg hover:bg-slate-50"
                          >
                            <Download className="w-3.5 h-3.5" /> Receipt PDF
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* QUOTATIONS TAB */}
        {activeTab === 'quotations' && (
          <div className="space-y-4">
            {visibleQuotations.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                No quotations assigned to your account yet.
              </div>
            ) : (
              visibleQuotations.map((q) => (
                <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs text-slate-500 font-mono-tabular">
                      {q.quotationNo} · Valid until {q.validityDate} · Status: <strong>{q.status}</strong>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{q.service}</h3>
                    <div className="text-xs text-slate-600 font-mono-tabular">
                      Subtotal: {formatINR(q.subtotal)} + GST ({q.gstRate}%): {formatINR(q.gstAmount)} ={' '}
                      <strong className="text-slate-900">{formatINR(q.total)}</strong> · Advance Payable ({q.advancePercent ?? 40}%):{' '}
                      <strong className="text-[#0B3D91]">{formatINR(q.advanceAmount)}</strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => printQuotationDocument(q)}
                      className="px-3.5 py-2 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      Download PDF
                    </button>
                    {q.status === 'Sent' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleApproveQuotation(q, 'Approved')}
                          className="px-3.5 py-2 text-xs font-semibold bg-[#0B3D91] text-white rounded-lg hover:bg-[#072863]"
                        >
                          Approve Quotation
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApproveQuotation(q, 'Rejected')}
                          className="px-3.5 py-2 text-xs font-semibold text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {q.status === 'Approved' && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayingProject(null);
                          setPayingRecord(null);
                          setPayingQuote(q);
                          setSelectedGateway('Razorpay');
                        }}
                        className="px-3.5 py-2 text-xs font-semibold bg-emerald-700 text-white rounded-lg"
                      >
                        Pay Advance ({formatINR(q.advanceAmount)})
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* FEEDBACK & RATINGS TAB */}
        {activeTab === 'feedback' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleSubmitFeedback} className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">Project Feedback &amp; 5-Star Rating</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Rate any of your projects across Communication, Design, Delivery, and Support, and send suggestions directly to your assigned Project Manager.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Select Project</label>
                <select
                  value={fbForm.projectId || (selectedProjectId !== 'ALL' ? selectedProjectId : projects[0]?.id || '')}
                  onChange={(e) => setFbForm({ ...fbForm, projectId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(
                  [
                    ['communicationRating', 'Communication'],
                    ['designRating', 'Design'],
                    ['deliveryRating', 'Delivery'],
                    ['supportRating', 'Support'],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field} className="border border-slate-200 rounded-lg p-3 bg-slate-50">
                    <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                      <span>{label}</span>
                      <span className="font-mono-tabular text-slate-500">{fbForm[field]}/5</span>
                    </div>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setFbForm({ ...fbForm, [field]: star })}
                          className={`text-lg leading-none ${
                            fbForm[field] >= star ? 'text-amber-500' : 'text-slate-300'
                          }`}
                          aria-label={`${label} ${star} stars`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Suggestion Category</label>
                <select
                  value={fbForm.suggestionType}
                  onChange={(e) => setFbForm({ ...fbForm, suggestionType: e.target.value as SuggestionType })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="Feature Request">Feature Request</option>
                  <option value="Change Request">Change Request</option>
                  <option value="Bug Report">Bug Report</option>
                  <option value="Enhancement Request">Enhancement Request</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Feedback / Suggestion Details *</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Describe your experience, suggestion, or milestone feedback..."
                  value={fbForm.message}
                  onChange={(e) => setFbForm({ ...fbForm, message: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={projects.length === 0}
                className="w-full py-2.5 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                Submit Rating &amp; Feedback
              </button>
            </form>

            <div className="lg:col-span-6 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Your Submitted Feedback ({visibleFeedbacks.length})</h3>
              {visibleFeedbacks.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-6 text-xs text-slate-500">
                  You have not submitted feedback yet.
                </div>
              ) : (
                visibleFeedbacks.map((fb) => (
                  <div key={fb.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-[#0B3D91]">{fb.suggestionType}</span>
                      <span className="font-semibold text-slate-600">{fb.status}</span>
                    </div>
                    <div className="text-sm font-bold text-slate-900">{fb.projectTitle}</div>
                    <div className="text-xs text-slate-500 font-mono-tabular">
                      Comm {fb.communicationRating}/5 · Design {fb.designRating}/5 · Delivery {fb.deliveryRating}/5 · Support {fb.supportRating}/5
                    </div>
                    <p className="text-xs text-slate-600">{fb.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* SUPPORT TICKETS TAB */}
        {activeTab === 'support' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleRaiseTicket} className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit">
              <h3 className="text-base font-bold text-slate-900">Raise a Support Ticket</h3>
              <select
                value={ticketForm.projectId || (selectedProjectId !== 'ALL' ? selectedProjectId : projects[0]?.id || '')}
                onChange={(e) => setTicketForm({ ...ticketForm, projectId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="">General Account Support</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
              <input
                required
                placeholder="Subject *"
                value={ticketForm.subject}
                onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <select
                value={ticketForm.priority}
                onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value as SupportTicket['priority'] })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="Low">Low Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="High">High Priority</option>
                <option value="Critical">Critical Priority</option>
              </select>
              <textarea
                required
                rows={4}
                placeholder="Describe the issue..."
                value={ticketForm.description}
                onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <button type="submit" className="w-full py-2.5 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg">
                Submit Support Ticket
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {tickets.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-6 text-xs text-slate-500">
                  No support tickets raised yet.
                </div>
              ) : (
                tickets.map((t) => (
                  <div key={t.id} className="bg-white border border-slate-200 rounded-xl p-5 flex justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-500 font-mono-tabular">
                        {t.ticketNo} · {t.projectTitle || 'Account'} · {t.priority} · {t.status}
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 mt-0.5">{t.subject}</h4>
                      <p className="text-xs text-slate-600 mt-1">{t.description}</p>
                    </div>
                    {t.status !== 'Closed' && t.customerUid === firebaseUser.uid && (
                      <button
                        type="button"
                        onClick={() => updateRecord('supportTickets', t.id, { status: 'Closed' })}
                        className="px-3 py-1 h-fit text-xs font-semibold border border-slate-300 rounded-lg shrink-0"
                      >
                        Close Ticket
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* BILLING PROFILE TAB */}
        {activeTab === 'profile' && (
          <div className="max-w-2xl bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Client Account &amp; GST Billing Profile</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Keep your GSTIN and billing address updated for GST Tax Invoices and Razorpay receipts.
              </p>
            </div>

            {!primaryCustomer ? (
              <div className="text-sm text-slate-600">
                Signed in as <strong>{firebaseUser.email}</strong>. Your billing account profile will appear here as soon as our admin team adds your company record.
              </div>
            ) : (
              <form onSubmit={handleSaveBillingProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs">
                  <div>
                    <div className="text-slate-500">Company Name</div>
                    <div className="font-bold text-slate-900">{primaryCustomer.companyName}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Portal Client ID &amp; Email</div>
                    <div className="font-mono-tabular font-bold text-[#0B3D91]">
                      {primaryCustomer.portalClientId || 'Active'} · {primaryCustomer.email}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Contact Name</label>
                    <input
                      required
                      value={profileForm.contactName}
                      onChange={(e) => setProfileForm({ ...profileForm, contactName: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Phone / WhatsApp</label>
                    <input
                      required
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">GSTIN (for Tax Invoices)</label>
                    <input
                      placeholder="e.g. 29AABCV4819K1Z5"
                      value={profileForm.gstNumber}
                      onChange={(e) => setProfileForm({ ...profileForm, gstNumber: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Industry</label>
                    <input
                      value={profileForm.industry}
                      onChange={(e) => setProfileForm({ ...profileForm, industry: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Billing Address</label>
                  <textarea
                    rows={2}
                    value={profileForm.address}
                    onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]"
                >
                  Save Billing Profile
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Razorpay / Payment Gateway Checkout Modal */}
      {(payingProject || payingQuote || payingRecord) && (
        <div className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B3D91]">
                  <ShieldCheck className="w-4 h-4" /> Secure Razorpay Checkout
                </div>
                <h3 className="text-lg font-bold text-slate-900 mt-1">
                  {payingProject
                    ? payingProject.title
                    : payingQuote
                    ? `Advance for ${payingQuote.quotationNo}`
                    : `Pay ${payingRecord?.referenceNo}`}
                </h3>
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono-tabular shrink-0">
                {formatINR(activeModalAmount)}
              </div>
            </div>

            {payingProject && (
              <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                {(() => {
                  const fin = computeProjectFinancials(payingProject, payments);
                  const suggestedAdvance = payingProject.advanceAmount > 0 ? Math.min(payingProject.advanceAmount, fin.balance) : Math.round(fin.balance * 0.4);
                  return (
                    <>
                      <div className="text-xs text-slate-600 flex justify-between font-mono-tabular">
                        <span className="font-sans">Remaining Balance</span>
                        <strong>{formatINR(fin.balance)}</strong>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {suggestedAdvance > 0 && suggestedAdvance < fin.balance && (
                          <button
                            type="button"
                            onClick={() => {
                              setCustomPayAmount(suggestedAdvance);
                              setCustomPayType('Advance');
                            }}
                            className="px-2.5 py-1 text-[11px] font-semibold border border-slate-300 bg-white rounded hover:border-[#0B3D91]"
                          >
                            Advance ({formatINR(suggestedAdvance)})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setCustomPayAmount(fin.balance);
                            setCustomPayType('Balance');
                          }}
                          className="px-2.5 py-1 text-[11px] font-semibold border border-slate-300 bg-white rounded hover:border-[#0B3D91]"
                        >
                          Full Balance ({formatINR(fin.balance)})
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Amount (INR)</label>
                          <input
                            type="number"
                            min={1}
                            max={Math.max(fin.balance, fin.projectValue)}
                            value={customPayAmount}
                            onChange={(e) => setCustomPayAmount(Number(e.target.value))}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg font-mono-tabular bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Payment Type</label>
                          <select
                            value={customPayType}
                            onChange={(e) => setCustomPayType(e.target.value as 'Advance' | 'Milestone' | 'Balance')}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="Advance">Advance</option>
                            <option value="Milestone">Milestone</option>
                            <option value="Balance">Balance</option>
                          </select>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">Payment Gateway</label>
              <div className="grid grid-cols-2 gap-2">
                {(['Razorpay', 'Cashfree', 'PhonePe PG', 'PayU'] as PaymentGateway[]).map((gw) => (
                  <button
                    key={gw}
                    type="button"
                    onClick={() => setSelectedGateway(gw)}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-colors ${
                      selectedGateway === gw
                        ? 'border-[#0B3D91] bg-blue-50 text-[#0B3D91]'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {gw} {gw === 'Razorpay' ? '(Primary)' : ''}
                  </button>
                ))}
              </div>
            </div>

            {selectedGateway === 'Razorpay' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Razorpay Payment Method</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['UPI / QR', 'Cards', 'NetBanking', 'Wallets'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setRazorpayMethod(m)}
                      className={`py-1.5 px-2 text-[11px] font-semibold rounded border ${
                        razorpayMethod === m
                          ? 'border-[#0B3D91] bg-[#0B3D91] text-white'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                {!import.meta.env.VITE_RAZORPAY_KEY_ID && (
                  <p className="text-[11px] text-slate-500 mt-2">
                    Running in Razorpay Test/Sandbox checkout mode. Set <code>VITE_RAZORPAY_KEY_ID</code> to launch live Razorpay Checkout.
                  </p>
                )}
              </div>
            )}

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                disabled={payBusy}
                onClick={handleCompletePaymentCheckout}
                className="flex-1 py-2.5 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863] disabled:opacity-50"
              >
                {payBusy
                  ? 'Processing Payment...'
                  : `Pay ${formatINR(activeModalAmount)} via ${selectedGateway}`}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPayingProject(null);
                  setPayingQuote(null);
                  setPayingRecord(null);
                }}
                className="px-4 py-2.5 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
