import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  QueryConstraint,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from './firebase';
import {
  DEFAULT_BLOGS,
  DEFAULT_CMS_SETTINGS,
  DEFAULT_JOB_POSTS,
  DEFAULT_PORTFOLIO,
  DEFAULT_SERVICES,
  DEFAULT_TESTIMONIALS,
} from './defaultCatalog';
import { clampStr, makeSafeId } from '../types/domain';

export function subscribeCollection<T extends { id: string }>(
  collectionName: string,
  onData: (items: T[]) => void,
  constraints: QueryConstraint[] = [],
  onErrorFallback?: () => void
): () => void {
  const ref = collection(db, collectionName);
  const q = constraints.length > 0 ? query(ref, ...constraints) : ref;
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({ ...(d.data() as Omit<T, 'id'>), id: d.id }) as T);
      onData(list);
    },
    (error) => {
      if (onErrorFallback) {
        onErrorFallback();
      } else {
        handleFirestoreError(error, OperationType.LIST, collectionName);
      }
    }
  );
}

export async function createRecord(
  collectionName: string,
  idPrefix: string,
  payload: Record<string, unknown>,
  includeCreatedAt = true
): Promise<string> {
  const id = makeSafeId(idPrefix);
  const data = {
    ...payload,
    ...(includeCreatedAt ? { createdAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, collectionName, id), data);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `${collectionName}/${id}`);
  }
}

export async function createRecordWithId(
  collectionName: string,
  id: string,
  payload: Record<string, unknown>,
  includeCreatedAt = true
): Promise<void> {
  const data = {
    ...payload,
    ...(includeCreatedAt ? { createdAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, collectionName, id), data);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `${collectionName}/${id}`);
  }
}

export async function updateRecord(
  collectionName: string,
  id: string,
  patch: Record<string, unknown>
): Promise<void> {
  try {
    await updateDoc(doc(db, collectionName, id), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${collectionName}/${id}`);
  }
}

export async function removeRecord(collectionName: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, collectionName, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${collectionName}/${id}`);
  }
}

export async function logAudit(
  actorUid: string,
  actorEmail: string,
  actorRole: string,
  action: string,
  entityType: string,
  entityId: string,
  summary: string
): Promise<void> {
  if (!actorUid || !actorEmail) return;
  const id = makeSafeId('aud');
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      actorUid,
      actorEmail: clampStr(actorEmail, 180),
      actorRole: clampStr(actorRole, 50),
      action: clampStr(action, 100),
      entityType: clampStr(entityType, 60),
      entityId: clampStr(entityId, 128),
      summary: clampStr(summary, 400),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Audit log write skipped:', err);
  }
}

export async function sendNotification(
  recipientUid: string,
  recipientEmail: string,
  title: string,
  message: string,
  type: 'feedback' | 'quotation' | 'payment' | 'invoice' | 'enquiry' | 'ticket' | 'career' | 'partner'
): Promise<void> {
  if (!recipientUid) return;
  const id = makeSafeId('notif');
  try {
    await setDoc(doc(db, 'notifications', id), {
      recipientUid,
      recipientEmail: clampStr(recipientEmail, 180),
      title: clampStr(title, 160),
      message: clampStr(message, 600),
      type,
      isRead: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Notification send failed:', err);
  }
}

export async function seedSampleWorkspaceData(adminUid: string, adminEmail: string): Promise<void> {
  // 1. Seed CMS if empty
  const cmsSnap = await getDocs(collection(db, 'cmsSettings'));
  if (cmsSnap.empty) {
    for (const [key, setting] of Object.entries(DEFAULT_CMS_SETTINGS)) {
      await setDoc(doc(db, 'cmsSettings', key), {
        ...setting,
        updatedAt: serverTimestamp(),
      });
    }
  }

  // 2. Seed Services if empty
  const svcSnap = await getDocs(collection(db, 'services'));
  if (svcSnap.empty) {
    for (const s of DEFAULT_SERVICES) {
      const { id, ...rest } = s;
      await setDoc(doc(db, 'services', id), {
        ...rest,
        updatedAt: serverTimestamp(),
      });
    }
  }

  // 3. Seed Portfolio, Testimonials, Blogs, JobPosts if empty
  const portSnap = await getDocs(collection(db, 'portfolio'));
  if (portSnap.empty) {
    for (const p of DEFAULT_PORTFOLIO) {
      const { id, ...rest } = p;
      await setDoc(doc(db, 'portfolio', id), { ...rest, updatedAt: serverTimestamp() });
    }
  }

  const testSnap = await getDocs(collection(db, 'testimonials'));
  if (testSnap.empty) {
    for (const t of DEFAULT_TESTIMONIALS) {
      const { id, ...rest } = t;
      await setDoc(doc(db, 'testimonials', id), { ...rest, updatedAt: serverTimestamp() });
    }
  }

  const blogSnap = await getDocs(collection(db, 'blogs'));
  if (blogSnap.empty) {
    for (const b of DEFAULT_BLOGS) {
      const { id, ...rest } = b;
      await setDoc(doc(db, 'blogs', id), { ...rest, updatedAt: serverTimestamp() });
    }
  }

  const jobSnap = await getDocs(collection(db, 'jobPosts'));
  if (jobSnap.empty) {
    for (const j of DEFAULT_JOB_POSTS) {
      const { id, ...rest } = j;
      await setDoc(doc(db, 'jobPosts', id), { ...rest, updatedAt: serverTimestamp() });
    }
  }

  // 4. Seed Business CRM & ERP sample records if customers collection is empty
  const custSnap = await getDocs(collection(db, 'customers'));
  if (custSnap.empty) {
    await setDoc(doc(db, 'customers', 'cust_vervepay'), {
      companyName: 'VervePay Financial Services Pvt Ltd',
      contactName: 'Rajeshwar Kulkarni',
      email: 'rajeshwar@vervepay.in',
      phone: '+91 98450 11223',
      gstNumber: '29AABCV4819K1Z5',
      address: 'HSR Layout Sector 2, Bengaluru, Karnataka 560102',
      industry: 'FinTech & Digital Payment Solutions',
      customerUid: adminUid,
      ownerUid: adminUid,
      status: 'Active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'customers', 'cust_nurturecare'), {
      companyName: 'Nurture Care Multispeciality Clinics',
      contactName: 'Dr. Meenakshi Sundaram',
      email: 'director@nurturecare.org',
      phone: '+91 98401 44556',
      gstNumber: '33AAACN8821M1Z2',
      address: 'Adyar, Chennai, Tamil Nadu 600020',
      industry: 'Healthcare & Clinics',
      customerUid: adminUid,
      ownerUid: adminUid,
      status: 'Active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'customers', 'cust_apexacademy'), {
      companyName: 'Apex Engineering Academy',
      contactName: 'Karthik Subramanian',
      email: 'karthik@apexacademy.edu.in',
      phone: '+91 97909 33221',
      gstNumber: '33AADCA5102L1Z8',
      address: 'RS Puram, Coimbatore, Tamil Nadu 641002',
      industry: 'Education & Ed-Tech Institutions',
      customerUid: adminUid,
      ownerUid: adminUid,
      status: 'Onboarding',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Enquiries
    await setDoc(doc(db, 'enquiries', 'enq_001'), {
      name: 'Siddharth Menon',
      email: 'siddharth@keralamedtech.com',
      phone: '+91 98951 22019',
      company: 'Kerala MedTech Labs',
      service: 'Healthcare Technology Solutions',
      budget: '₹1,50,000 – ₹3,00,000',
      requirement: 'Need HIMS diagnostic portal with WhatsApp report delivery and online slot booking.',
      stage: 'Quotation Sent',
      assignedToName: 'Aravind Krishnan',
      assignedUid: adminUid,
      customerUid: '',
      notes: 'Demo completed; quotation sent for ₹1,80,000 + GST.',
      source: 'Website Contact Form',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'enquiries', 'enq_002'), {
      name: 'Priya Nair',
      email: 'priya@urbanfleet.co.in',
      phone: '+91 99002 77812',
      company: 'UrbanFleet Mobility',
      service: 'Mobile App Development',
      budget: '₹2,50,000+',
      requirement: 'Android & iOS driver telematics and geofencing fleet tracker with live alerts.',
      stage: 'Meeting Scheduled',
      assignedToName: 'Nandini Rao',
      assignedUid: adminUid,
      customerUid: '',
      notes: 'Architecture call scheduled for Friday 11:00 AM.',
      source: 'Website Contact Form',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'enquiries', 'enq_003'), {
      name: 'Vikram Deshmukh',
      email: 'vikram@goldvaultjewels.in',
      phone: '+91 98201 66114',
      company: 'GoldVault Jewellers',
      service: 'Custom Software & Enterprise Solutions',
      budget: '₹1,00,000 – ₹1,50,000',
      requirement: 'Gold saving scheme app + GST jewellery billing ERP integration.',
      stage: 'New Lead',
      assignedToName: 'Unassigned',
      assignedUid: '',
      customerUid: '',
      notes: '',
      source: 'Website Contact Form',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Projects
    await setDoc(doc(db, 'projects', 'proj_verve_portal'), {
      title: 'VervePay Merchant Settlement & API Console',
      category: 'Software Development',
      customerId: 'cust_vervepay',
      customerName: 'VervePay Financial Services Pvt Ltd',
      customerEmail: 'rajeshwar@vervepay.in',
      customerUid: adminUid,
      projectValue: 180000,
      advanceAmount: 72000,
      balanceAmount: 108000,
      startDate: '2026-10-15',
      deadline: '2026-12-28',
      assignedTeam: 'Rohan (Lead), Sneha (UI/UX), Vikram (Backend)',
      managerName: 'Nalini Devi',
      managerUid: adminUid,
      progressPercent: 72,
      status: 'In Progress',
      milestonesSummary: 'Discovery & Architecture complete; Razorpay webhook reconciliation in QA testing.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'projects', 'proj_nurture_hims'), {
      title: 'Nurture Care HIMS & WhatsApp Patient Portal',
      category: 'Website Development',
      customerId: 'cust_nurturecare',
      customerName: 'Nurture Care Multispeciality Clinics',
      customerEmail: 'director@nurturecare.org',
      customerUid: adminUid,
      projectValue: 100000,
      advanceAmount: 40000,
      balanceAmount: 60000,
      startDate: '2026-11-01',
      deadline: '2026-12-18',
      assignedTeam: 'Deepak (Full Stack), Kavya (QA)',
      managerName: 'Nalini Devi',
      managerUid: adminUid,
      progressPercent: 88,
      status: 'Testing',
      milestonesSummary: 'UAT sign-off underway across 6 clinic reception desks.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'projects', 'proj_apex_app'), {
      title: 'Apex Academy Mobile LMS App',
      category: 'Mobile App',
      customerId: 'cust_apexacademy',
      customerName: 'Apex Engineering Academy',
      customerEmail: 'karthik@apexacademy.edu.in',
      customerUid: adminUid,
      projectValue: 140000,
      advanceAmount: 56000,
      balanceAmount: 84000,
      startDate: '2026-08-10',
      deadline: '2026-10-20',
      assignedTeam: 'Pranav (Mobile), Ananya (Cloud)',
      managerName: 'Nalini Devi',
      managerUid: adminUid,
      progressPercent: 100,
      status: 'Completed',
      milestonesSummary: 'Published to Google Play and Apple App Store with 18,400 active students.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Quotations
    await setDoc(doc(db, 'quotations', 'quot_2026_104'), {
      quotationNo: 'FFIT-QT-2026-104',
      customerId: 'cust_nurturecare',
      customerName: 'Nurture Care Multispeciality Clinics',
      customerEmail: 'director@nurturecare.org',
      customerUid: adminUid,
      projectId: 'proj_nurture_hims',
      service: 'Healthcare Technology Solutions',
      items: [
        { description: 'HIMS Web Portal & Doctor Scheduling', quantity: 1, unitPrice: 65000, amount: 65000 },
        { description: 'WhatsApp Business API Appointment Bot', quantity: 1, unitPrice: 35000, amount: 35000 },
      ],
      subtotal: 100000,
      gstRate: 18,
      gstAmount: 18000,
      total: 118000,
      advancePercent: 40,
      advanceAmount: 47200,
      validityDate: '2026-12-30',
      status: 'Sent',
      notes: '40% advance upon quotation approval; 60% upon UAT delivery.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'quotations', 'quot_2026_103'), {
      quotationNo: 'FFIT-QT-2026-103',
      customerId: 'cust_vervepay',
      customerName: 'VervePay Financial Services Pvt Ltd',
      customerEmail: 'rajeshwar@vervepay.in',
      customerUid: adminUid,
      projectId: 'proj_verve_portal',
      service: 'SaaS Product Engineering',
      items: [
        { description: 'Multi-Rail Merchant Reconciliation Engine', quantity: 1, unitPrice: 180000, amount: 180000 },
      ],
      subtotal: 180000,
      gstRate: 18,
      gstAmount: 32400,
      total: 212400,
      advancePercent: 40,
      advanceAmount: 84960,
      validityDate: '2026-12-15',
      status: 'Approved',
      notes: 'Approved via Client Portal.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Payments
    await setDoc(doc(db, 'payments', 'pay_001'), {
      referenceNo: 'PAY-FFIT-9081',
      quotationId: 'quot_2026_103',
      invoiceId: 'inv_2026_201',
      projectId: 'proj_verve_portal',
      customerId: 'cust_vervepay',
      customerName: 'VervePay Financial Services Pvt Ltd',
      customerEmail: 'rajeshwar@vervepay.in',
      customerUid: adminUid,
      gateway: 'Razorpay',
      paymentType: 'Advance',
      amount: 84960,
      status: 'Paid',
      transactionId: 'pay_RZP_991827364',
      paymentLink: 'https://client.futurefusioninfotech.com/pay/PAY-FFIT-9081',
      paidAt: '2026-10-16',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'payments', 'pay_002'), {
      referenceNo: 'PAY-FFIT-9082',
      quotationId: 'quot_2026_104',
      invoiceId: 'inv_2026_202',
      projectId: 'proj_nurture_hims',
      customerId: 'cust_nurturecare',
      customerName: 'Nurture Care Multispeciality Clinics',
      customerEmail: 'director@nurturecare.org',
      customerUid: adminUid,
      gateway: 'Cashfree',
      paymentType: 'Advance',
      amount: 47200,
      status: 'Pending',
      transactionId: '',
      paymentLink: 'https://client.futurefusioninfotech.com/pay/PAY-FFIT-9082',
      paidAt: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Invoices
    await setDoc(doc(db, 'invoices', 'inv_2026_201'), {
      invoiceNo: 'FFIT-INV-2026-201',
      invoiceType: 'GST Invoice',
      customerId: 'cust_vervepay',
      customerName: 'VervePay Financial Services Pvt Ltd',
      customerEmail: 'rajeshwar@vervepay.in',
      customerGst: '29AABCV4819K1Z5',
      customerUid: adminUid,
      projectId: 'proj_verve_portal',
      quotationId: 'quot_2026_103',
      items: [
        { description: 'Advance Milestone (40%) — VervePay Merchant Portal', quantity: 1, unitPrice: 72000, amount: 72000 },
      ],
      subtotal: 72000,
      cgst: 6480,
      sgst: 6480,
      igst: 0,
      total: 84960,
      status: 'Paid',
      dueDate: '2026-10-20',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'invoices', 'inv_2026_202'), {
      invoiceNo: 'FFIT-PI-2026-202',
      invoiceType: 'Proforma Invoice',
      customerId: 'cust_nurturecare',
      customerName: 'Nurture Care Multispeciality Clinics',
      customerEmail: 'director@nurturecare.org',
      customerGst: '33AAACN8821M1Z2',
      customerUid: adminUid,
      projectId: 'proj_nurture_hims',
      quotationId: 'quot_2026_104',
      items: [
        { description: 'Advance Milestone (40%) — Nurture Care HIMS', quantity: 1, unitPrice: 40000, amount: 40000 },
      ],
      subtotal: 40000,
      cgst: 3600,
      sgst: 3600,
      igst: 0,
      total: 47200,
      status: 'Issued',
      dueDate: '2026-12-15',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Project Feedbacks
    await setDoc(doc(db, 'feedbacks', 'fb_001'), {
      projectId: 'proj_nurture_hims',
      projectTitle: 'Nurture Care HIMS & WhatsApp Patient Portal',
      customerId: 'cust_nurturecare',
      customerName: 'Nurture Care Multispeciality Clinics',
      customerUid: adminUid,
      projectManagerUid: adminUid,
      projectManagerName: 'Nalini Devi',
      communicationRating: 5,
      designRating: 5,
      deliveryRating: 4,
      supportRating: 5,
      suggestionType: 'Feature Request',
      message: 'Please add an automated morning WhatsApp digest for doctors listing their scheduled appointments by 7:30 AM.',
      status: 'Open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Support Tickets
    await setDoc(doc(db, 'supportTickets', 'tkt_001'), {
      ticketNo: 'TKT-4091',
      projectId: 'proj_verve_portal',
      projectTitle: 'VervePay Merchant Settlement & API Console',
      customerId: 'cust_vervepay',
      customerName: 'VervePay Financial Services Pvt Ltd',
      customerUid: adminUid,
      subject: 'Configure production webhook secret for Razorpay payout alerts',
      priority: 'High',
      category: 'Integration',
      description: 'We have generated our live Razorpay webhook secret and need it rotated on the staging-to-prod cluster.',
      status: 'In Progress',
      assignedTo: 'Vikram (Backend)',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Career Applications
    await setDoc(doc(db, 'applications', 'app_001'), {
      jobId: 'job_fullstack_dev',
      jobTitle: 'Full Stack Developer',
      candidateName: 'Aaravindhan S',
      email: 'aarav.dev@example.com',
      phone: '+91 98409 88210',
      experienceYears: '3.5 Years',
      skills: 'React, TypeScript, Node.js, PostgreSQL, Firebase',
      resumeFileName: 'Aaravindhan_FullStack_Resume.pdf',
      resumeSummary: 'Built multi-tenant SaaS dashboards and payment integrations at two Bengaluru startups.',
      portfolioUrl: 'https://github.com/aarav-demo',
      stage: 'Interview',
      interviewDate: '2026-12-06',
      notes: 'Strong TypeScript and API design skills.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Partner Registrations
    await setDoc(doc(db, 'partnerRegistrations', 'part_001'), {
      name: 'Ramesh Babu Associates',
      email: 'ramesh@rbchannel.in',
      phone: '+91 94430 55112',
      partnerType: 'Channel Partner',
      involvement: 'Full-time',
      currentRole: 'IT Consultancy Director',
      industry: 'IT / Software',
      technicalLevel: 'Medium',
      details: 'Serving 45 SME manufacturing and retail clients across Tamil Nadu needing ERP and WhatsApp API.',
      status: 'Active',
      enquiriesReferred: 7,
      commissionRate: 12,
      commissionEarned: 43200,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await logAudit(
      adminUid,
      adminEmail,
      'super_admin',
      'SEED_WORKSPACE',
      'system',
      'workspace',
      'Initialized Future Fusion Info Tech CRM, ERP, CMS, and Customer Portal baseline records.'
    );
  }
}

export function whereByCustomerOrEmail(uid: string, email: string): QueryConstraint[] {
  if (uid) {
    return [where('customerUid', '==', uid)];
  }
  return [where('customerEmail', '==', email)];
}

export function subscribeMergedCustomerCollection<T extends { id: string }>(
  collectionName: string,
  uid: string,
  email: string,
  onData: (items: T[]) => void,
  emailField = 'customerEmail',
  onErrorFallback?: () => void
): () => void {
  const normEmail = email.trim().toLowerCase();
  let uidDocs: T[] = [];
  let emailDocs: T[] = [];

  const emit = () => {
    const map = new Map<string, T>();
    uidDocs.forEach((d) => map.set(d.id, d));
    emailDocs.forEach((d) => map.set(d.id, d));
    onData(Array.from(map.values()));
  };

  const unsubUid = subscribeCollection<T>(
    collectionName,
    (items) => {
      uidDocs = items;
      emit();
    },
    [where('customerUid', '==', uid)],
    onErrorFallback
  );

  let unsubEmail = () => {};
  if (normEmail) {
    unsubEmail = subscribeCollection<T>(
      collectionName,
      (items) => {
        emailDocs = items;
        emit();
      },
      [where(emailField, '==', normEmail)],
      onErrorFallback
    );
  }

  return () => {
    unsubUid();
    unsubEmail();
  };
}

export { orderBy, where };

