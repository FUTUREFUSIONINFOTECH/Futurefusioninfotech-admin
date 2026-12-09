import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Briefcase,
  Building2,
  CheckCircle2,
  Cloud,
  Code2,
  Cpu,
  Download,
  Eye,
  Globe,
  GraduationCap,
  Handshake,
  HeartPulse,
  Layers,
  Lock,
  Mail,
  Menu,
  MessageSquare,
  Phone,
  Search,
  Server,
  ShieldCheck,
  Smartphone,
  Target,
  TrendingUp,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  DEFAULT_JOB_POSTS,
  DEFAULT_SERVICES,
  INDUSTRIES_CATALOG,
  IndustrySector,
  MEDIA_ASSETS,
  PROCESS_STAGES,
} from '../lib/defaultCatalog';
import { createRecord } from '../lib/firestoreService';
import {
  PartnerType,
  ServiceItem,
  clampStr,
  formatINR,
  normalizeEmail,
} from '../types/domain';

interface PublicWebsiteProps {
  onSwitchWorkspace: (target: 'public' | 'admin' | 'client') => void;
  initialService?: string;
}

type PublicView =
  | 'home'
  | 'about'
  | 'services'
  | 'industries'
  | 'process'
  | 'careers'
  | 'partners'
  | 'contact';

const CORE_FOCUS_AREAS = [
  {
    title: 'Software Development',
    description: 'Custom mobile apps, SaaS products, enterprise ERP/CRM systems, and web portals.',
  },
  {
    title: 'Communication Technologies',
    description: 'Bulk SMS, WhatsApp Business API, RCS messaging, and cloud IVR telephony.',
  },
  {
    title: 'Educational Solutions',
    description: 'Ed-Tech platforms, Learning Management Systems, and virtual classrooms.',
  },
  {
    title: 'Strategic Marketing Services',
    description: 'SEO, Google and Meta Ads, branding, and measurable lead generation.',
  },
  {
    title: 'Innovative Business Platforms',
    description: 'Tailored digital ecosystems connecting ideas, technology, and business growth.',
  },
];

const HOME_CORE_CAPABILITIES = [
  {
    category: 'Engineering',
    title: 'Mobile App Development',
    description: 'Custom Android and iOS applications engineered for high performance, intuitive UX, and seamless scalability.',
    icon: Smartphone,
  },
  {
    category: 'Product',
    title: 'SaaS Product Engineering',
    description: 'Multi-tenant software architecture, scalable backend systems, and rapid MVP engineering built for growth.',
    icon: Layers,
  },
  {
    category: 'Web',
    title: 'Website & Web Portal Development',
    description: 'Responsive corporate websites, custom business portals, and Progressive Web Apps tailored to your workflow.',
    icon: Code2,
  },
  {
    category: 'Messaging',
    title: 'Omnichannel Business Communication',
    description: 'Bulk SMS, official WhatsApp Business API, RCS rich messaging, and cloud IVR telephony platforms.',
    icon: MessageSquare,
  },
  {
    category: 'Intelligence',
    title: 'Artificial Intelligence & Automation',
    description: 'Conversational chatbots, machine learning models, and robotic process automation (RPA) to streamline operations.',
    icon: Bot,
  },
  {
    category: 'Infrastructure',
    title: 'Cloud Infrastructure & DevOps',
    description: 'AWS deployment, server management, automated backups, and hardened security for uninterrupted uptime.',
    icon: Cloud,
  },
];

const SERVICE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  svc_mobile_app: Smartphone,
  svc_saas_product: Layers,
  svc_web_portal: Code2,
  svc_cloud_devops: Cloud,
  svc_enterprise_software: Server,
  svc_omnichannel: MessageSquare,
  svc_ai_automation: Bot,
  svc_digital_marketing: TrendingUp,
  svc_robotics_iot: Cpu,
  svc_edtech: GraduationCap,
  svc_healthcare: HeartPulse,
  svc_cybersecurity: ShieldCheck,
};

const ABOUT_CORE_VALUES = [
  {
    title: 'Innovation & Excellence',
    description: 'Pursuing innovative ideas and maintaining high standards of delivery across every product and deployment.',
  },
  {
    title: 'Integrity & Transparency',
    description: 'Working with honesty, integrity, and clear communication throughout every project milestone.',
  },
  {
    title: 'Customer-First Approach',
    description: 'Keeping customer needs, usability, and measurable business outcomes at the centre of every decision.',
  },
  {
    title: 'Scalable & Future-Ready Solutions',
    description: 'Building modular, cloud-ready solutions engineered to scale cleanly and remain relevant over time.',
  },
];

const ABOUT_STRENGTHS = [
  { title: 'Innovation & Excellence', description: 'Modern architectures built with precision engineering.' },
  { title: 'Expert Team', description: 'Cross-functional engineers, designers, and strategists.' },
  { title: 'Scalable Growth', description: 'Systems designed to expand as your user base grows.' },
  { title: '24/7 Support', description: 'Dedicated maintenance, monitoring, and support channels.' },
  { title: 'Trusted Partnerships', description: 'Long-term collaboration with startups and enterprises.' },
  { title: 'Business Growth', description: 'Solutions aligned with customer acquisition and ROI.' },
  { title: 'Digital Transformation', description: 'End-to-end modernization from concept to deployment.' },
];

const GUIDING_STATEMENTS = [
  '“Together, we build a smarter, more connected digital future.”',
  '“Together, we turn innovative ideas into intelligent solutions.”',
  '“From Concept to Scalable Digital Reality.”',
];

const UPCOMING_CAREER_ROLES = [
  {
    id: 'job_mobile_dev',
    title: 'Mobile App Developer',
    description: 'React Native, TypeScript, and cross-platform Android & iOS application development.',
    statusLabel: 'Upcoming Opportunity · Full-Time',
    icon: Smartphone,
  },
  {
    id: 'job_fullstack_dev',
    title: 'Full Stack Developer',
    description: 'React, Node.js, scalable APIs, and multi-tenant database architecture.',
    statusLabel: 'Upcoming Opportunity · Full-Time',
    icon: Code2,
  },
  {
    id: 'job_frontend_dev',
    title: 'Frontend Developer',
    description: 'Modern, responsive, accessible web applications and interactive user interfaces.',
    statusLabel: 'Upcoming Opportunity · Full-Time',
    icon: Layers,
  },
  {
    id: 'job_backend_dev',
    title: 'Backend Developer',
    description: 'Server-side development, third-party API integration, cloud workflows, and databases.',
    statusLabel: 'Upcoming Opportunity · Full-Time',
    icon: Server,
  },
  {
    id: 'job_qa_tester',
    title: 'Software Tester',
    description: 'Application testing, quality assurance, compatibility checks, and test documentation.',
    statusLabel: 'Upcoming Opportunity · Full-Time',
    icon: CheckCircle2,
  },
  {
    id: 'job_bde',
    title: 'Business Development Executive',
    description: 'Client engagement, strategic partnerships, and multi-industry business growth.',
    statusLabel: 'Upcoming Opportunity · Growth',
    icon: Briefcase,
  },
];

export const PublicWebsite: React.FC<PublicWebsiteProps> = ({
  onSwitchWorkspace,
  initialService,
}) => {
  const { firebaseUser } = useAuth();
  const [view, setView] = useState<PublicView>(initialService ? 'contact' : 'home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Filters matching futurefusioninfotech.com
  const [serviceCatFilter, setServiceCatFilter] = useState<'all' | ServiceItem['category']>('all');
  const [industrySectorFilter, setIndustrySectorFilter] = useState<'all' | IndustrySector['sector']>('all');
  const [industryQuery, setIndustryQuery] = useState('');

  // Contact / Lead Enquiry Form (Synced directly to Admin Enquiry CRM)
  const [enquiryForm, setEnquiryForm] = useState({
    name: '',
    phone: '',
    email: '',
    company: '',
    service: initialService || DEFAULT_SERVICES[0].title,
    budget: '₹1,00,000 – ₹2,50,000',
    requirement: '',
  });
  const [enquiryBusy, setEnquiryBusy] = useState(false);
  const [enquiryResult, setEnquiryResult] = useState<{ ok: boolean; text: string } | null>(null);

  // Business Opportunity Form (Matching business-opportunities.html + Firestore)
  const [partnerForm, setPartnerForm] = useState({
    name: '',
    email: '',
    phone: '',
    partnerType: 'Channel Partner' as PartnerType,
    involvement: 'Full-time' as 'Full-time' | 'Part-time' | 'Project-based',
    currentRole: '',
    industry: '',
    technicalLevel: 'Medium' as 'Low' | 'Medium' | 'High',
    details: '',
  });
  const [partnerBusy, setPartnerBusy] = useState(false);
  const [partnerResult, setPartnerResult] = useState<{ ok: boolean; text: string } | null>(null);

  // Career Profile Form
  const [careerForm, setCareerForm] = useState({
    jobId: DEFAULT_JOB_POSTS[0].id,
    jobTitle: DEFAULT_JOB_POSTS[0].title,
    candidateName: '',
    email: '',
    phone: '',
    experienceYears: '2 Years',
    skills: '',
    resumeFileName: '',
    resumeSummary: '',
    portfolioUrl: '',
  });
  const [careerBusy, setCareerBusy] = useState(false);
  const [careerResult, setCareerResult] = useState<{ ok: boolean; text: string } | null>(null);

  const filteredServices = useMemo(() => {
    if (serviceCatFilter === 'all') return DEFAULT_SERVICES;
    return DEFAULT_SERVICES.filter((s) => s.category === serviceCatFilter);
  }, [serviceCatFilter]);

  const filteredIndustries = useMemo(() => {
    const q = industryQuery.trim().toLowerCase();
    return INDUSTRIES_CATALOG.filter((ind) => {
      const matchSector = industrySectorFilter === 'all' || ind.sector === industrySectorFilter;
      const matchQuery =
        !q ||
        ind.title.toLowerCase().includes(q) ||
        ind.description.toLowerCase().includes(q) ||
        ind.sectorLabel.toLowerCase().includes(q);
      return matchSector && matchQuery;
    });
  }, [industrySectorFilter, industryQuery]);

  function navigateTo(target: PublicView, preselectService?: string) {
    if (preselectService) {
      setEnquiryForm((prev) => ({ ...prev, service: preselectService }));
    }
    setView(target);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleEnquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    setEnquiryResult(null);
    if (
      enquiryForm.name.trim().length < 2 ||
      enquiryForm.email.trim().length < 4 ||
      enquiryForm.phone.trim().length < 6 ||
      enquiryForm.requirement.trim().length < 5
    ) {
      setEnquiryResult({
        ok: false,
        text: 'Please fill in your full name, mobile/WhatsApp number, email, and project details (min 5 characters).',
      });
      return;
    }

    setEnquiryBusy(true);
    try {
      const payload: Record<string, unknown> = {
        name: clampStr(enquiryForm.name, 120),
        email: normalizeEmail(clampStr(enquiryForm.email, 180)),
        phone: clampStr(enquiryForm.phone, 30),
        company: clampStr(enquiryForm.company, 140),
        service: clampStr(enquiryForm.service || 'General Enquiry', 140),
        budget: clampStr(enquiryForm.budget, 80),
        requirement: clampStr(enquiryForm.requirement, 2000),
        stage: 'New Lead',
        assignedToName: 'Unassigned',
        assignedUid: '',
        source: 'futurefusioninfotech.com Contact Form',
      };
      if (firebaseUser?.uid) {
        payload.customerUid = firebaseUser.uid;
      }
      await createRecord('enquiries', 'enq', payload);
      setEnquiryResult({
        ok: true,
        text: 'Thank you! Your enquiry has been submitted to our Admin CRM pipeline. Our team will reach out shortly.',
      });
      setEnquiryForm({
        name: '',
        phone: '',
        email: '',
        company: '',
        service: DEFAULT_SERVICES[0].title,
        budget: '₹1,00,000 – ₹2,50,000',
        requirement: '',
      });
    } catch (err: any) {
      setEnquiryResult({
        ok: false,
        text: err?.message || 'Unable to submit enquiry right now. Please try again or email futurefusioninfotech@gmail.com.',
      });
    } finally {
      setEnquiryBusy(false);
    }
  }

  async function handlePartnerSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPartnerResult(null);
    if (
      partnerForm.name.trim().length < 2 ||
      partnerForm.email.trim().length < 4 ||
      partnerForm.phone.trim().length < 6
    ) {
      setPartnerResult({
        ok: false,
        text: 'Please provide your name, email address, and contact number.',
      });
      return;
    }

    setPartnerBusy(true);
    try {
      await createRecord('partnerRegistrations', 'part', {
        name: clampStr(partnerForm.name, 120),
        email: normalizeEmail(clampStr(partnerForm.email, 180)),
        phone: clampStr(partnerForm.phone, 30),
        partnerType: partnerForm.partnerType,
        involvement: partnerForm.involvement,
        currentRole: clampStr(partnerForm.currentRole, 120),
        industry: clampStr(partnerForm.industry, 100),
        technicalLevel: partnerForm.technicalLevel,
        details: clampStr(partnerForm.details, 1500),
        status: 'Pending',
        enquiriesReferred: 0,
        commissionRate: 10,
        commissionEarned: 0,
      });
      setPartnerResult({
        ok: true,
        text: 'Thank you! Your business opportunity enquiry has been submitted successfully.',
      });
      setPartnerForm({
        name: '',
        email: '',
        phone: '',
        partnerType: 'Channel Partner',
        involvement: 'Full-time',
        currentRole: '',
        industry: '',
        technicalLevel: 'Medium',
        details: '',
      });
    } catch (err: any) {
      setPartnerResult({
        ok: false,
        text: err?.message || 'Unable to submit enquiry right now.',
      });
    } finally {
      setPartnerBusy(false);
    }
  }

  async function handleCareerSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCareerResult(null);
    if (
      careerForm.candidateName.trim().length < 2 ||
      careerForm.email.trim().length < 4 ||
      careerForm.phone.trim().length < 6
    ) {
      setCareerResult({
        ok: false,
        text: 'Please complete your name, email address, and phone number.',
      });
      return;
    }
    const safeResume =
      careerForm.resumeFileName.trim() ||
      `${careerForm.candidateName.trim().replace(/\s+/g, '_')}_Resume.pdf`;

    setCareerBusy(true);
    try {
      await createRecord('applications', 'app', {
        jobId: clampStr(careerForm.jobId, 128),
        jobTitle: clampStr(careerForm.jobTitle, 140),
        candidateName: clampStr(careerForm.candidateName, 120),
        email: normalizeEmail(clampStr(careerForm.email, 180)),
        phone: clampStr(careerForm.phone, 30),
        experienceYears: clampStr(careerForm.experienceYears, 40),
        skills: clampStr(careerForm.skills, 300),
        resumeFileName: clampStr(safeResume, 200),
        resumeSummary: clampStr(careerForm.resumeSummary, 2000),
        portfolioUrl: clampStr(careerForm.portfolioUrl, 300),
        stage: 'Applied',
      });
      setCareerResult({
        ok: true,
        text: `Thank you! Your profile for ${careerForm.jobTitle} has been received.`,
      });
      setCareerForm({
        jobId: DEFAULT_JOB_POSTS[0].id,
        jobTitle: DEFAULT_JOB_POSTS[0].title,
        candidateName: '',
        email: '',
        phone: '',
        experienceYears: '2 Years',
        skills: '',
        resumeFileName: '',
        resumeSummary: '',
        portfolioUrl: '',
      });
    } catch (err: any) {
      setCareerResult({
        ok: false,
        text: err?.message || 'Unable to submit your profile right now.',
      });
    } finally {
      setCareerBusy(false);
    }
  }

  const navItems: { id: PublicView; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'about', label: 'About' },
    { id: 'services', label: 'Services' },
    { id: 'industries', label: 'Industries' },
    { id: 'process', label: 'Process' },
    { id: 'careers', label: 'Careers' },
    { id: 'contact', label: 'Contact' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1e293b]">
      {/* Topbar matching futurefusioninfotech.com + Integrated Portals */}
      <div className="bg-[#0f172a] text-slate-300 text-xs border-b border-white/10">
        <div className="max-w-[1240px] w-[92%] mx-auto py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <a
              href="mailto:futurefusioninfotech@gmail.com"
              className="inline-flex items-center gap-1.5 text-slate-200 hover:text-[#00b4d8] transition-colors whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5 text-[#00b4d8]" />
              <span>futurefusioninfotech@gmail.com</span>
            </a>
            <a
              href="mailto:support@futurefusioninfotech.com"
              className="hidden sm:inline-flex items-center gap-1.5 text-slate-200 hover:text-[#00b4d8] transition-colors whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#00b4d8]" />
              <span>support@futurefusioninfotech.com</span>
            </a>
            <a
              href="tel:+919500553499"
              className="inline-flex items-center gap-1.5 text-slate-200 hover:text-[#00b4d8] transition-colors font-mono-tabular whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 text-[#00b4d8]" />
              <span>+91 95005 53499</span>
            </a>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden lg:inline text-slate-400 font-medium">
              Connecting Ideas. Creating Futures.
            </span>
            <span className="hidden lg:inline text-slate-600">·</span>
            <button
              type="button"
              onClick={() => onSwitchWorkspace('admin')}
              className="inline-flex items-center gap-1.5 text-slate-200 hover:text-[#00b4d8] font-semibold whitespace-nowrap"
            >
              <Lock className="w-3 h-3 text-[#00b4d8]" />
              <span>Admin Login</span>
            </button>
            <span className="text-slate-600">·</span>
            <button
              type="button"
              onClick={() => onSwitchWorkspace('client')}
              className="inline-flex items-center gap-1.5 text-[#7dd3fc] hover:text-white font-semibold whitespace-nowrap"
            >
              <UserCheck className="w-3 h-3" />
              <span>Client Portal</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Header matching futurefusioninfotech.com */}
      <header className="sticky top-0 z-40 bg-white/98 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1240px] w-[92%] mx-auto h-[76px] flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="shrink-0 flex items-center text-left"
            aria-label="Future Fusion Info Tech Home"
          >
            <img
              src={MEDIA_ASSETS.logoUrl}
              alt="Future Fusion Info Tech"
              referrerPolicy="no-referrer"
              className="h-[52px] w-[150px] object-contain"
            />
          </button>

          <nav className="hidden lg:flex items-center gap-6">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`relative py-2 text-[0.92rem] font-semibold whitespace-nowrap shrink-0 transition-colors font-display ${
                  view === item.id ? 'text-[#0b3d91]' : 'text-[#1e293b] hover:text-[#0b3d91]'
                }`}
              >
                {item.label}
                {view === item.id && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0b3d91]" />
                )}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={MEDIA_ASSETS.companyProfilePdf}
              download="Future-Fusion-Info-Tech-Company-Profile.pdf"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 bg-[#0b3d91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863] transition-colors whitespace-nowrap shrink-0 shadow-sm"
            >
              Company Profile <Download className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden w-11 h-11 rounded-lg border border-slate-200 text-[#0b3d91] flex items-center justify-center"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-6 py-4 space-y-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`block w-full text-left py-2 text-sm font-semibold ${
                  view === item.id ? 'text-[#0b3d91]' : 'text-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => navigateTo('partners')}
              className="block w-full text-left py-2 text-sm font-semibold text-slate-700"
            >
              Business Opportunities
            </button>
            <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onSwitchWorkspace('client')}
                className="py-2.5 bg-[#0b3d91] text-white text-xs font-semibold rounded-lg"
              >
                Client Portal
              </button>
              <button
                type="button"
                onClick={() => onSwitchWorkspace('admin')}
                className="py-2.5 border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg"
              >
                Admin Login
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* HOME VIEW — Matches https://futurefusioninfotech.com/ */}
        {view === 'home' && (
          <>
            {/* Hero Section */}
            <section className="relative min-h-[78vh] bg-[#0f172a] text-white flex items-center py-16 lg:py-20 overflow-hidden">
              <img
                src={MEDIA_ASSETS.heroBgFallback}
                alt="Future Fusion Info Tech"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(15, 23, 42, 0.92) 0%, rgba(11, 61, 145, 0.86) 60%, rgba(0, 119, 182, 0.82) 100%)',
                }}
              />

              <div className="relative z-10 max-w-[1080px] w-[92%] mx-auto">
                <p className="font-display text-[0.92rem] font-semibold tracking-[0.04em] text-[#7dd3fc] mb-3.5">
                  Connecting Ideas. Creating Futures.
                </p>
                <h1 className="text-[clamp(2.25rem,4.5vw,3.6rem)] font-bold leading-[1.18] tracking-[-0.02em] max-w-[820px] mb-4">
                  Welcome to <span className="text-[#7dd3fc]">Future Fusion Info Tech</span>
                </h1>
                <p className="text-[1.1rem] text-slate-200 max-w-[760px] mb-8 leading-[1.72]">
                  A forward-thinking technology company driving digital transformation through end-to-end software development, advanced communication technologies, educational solutions, strategic marketing services, and innovative business platforms.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 mb-12">
                  <button
                    type="button"
                    onClick={() => navigateTo('services')}
                    className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#0b3d91] text-white text-[0.98rem] font-semibold rounded-lg hover:bg-[#072863] transition-colors shadow-md whitespace-nowrap"
                  >
                    Explore Our Services <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('contact')}
                    className="inline-flex items-center gap-2 px-7 py-3.5 border border-white/55 bg-slate-900/40 text-white text-[0.98rem] font-semibold rounded-lg hover:bg-white hover:text-[#0b3d91] transition-colors whitespace-nowrap"
                  >
                    Contact Us
                  </button>
                  <a
                    href={MEDIA_ASSETS.companyProfilePdf}
                    download="Future-Fusion-Info-Tech-Company-Profile.pdf"
                    className="inline-flex items-center gap-2 px-5 py-3.5 border border-white/30 bg-slate-900/25 text-slate-100 text-[0.92rem] font-semibold rounded-lg hover:bg-white/15 transition-colors whitespace-nowrap"
                  >
                    Company Profile <Download className="w-4 h-4" />
                  </a>
                </div>

                {/* Mission & Vision Cards in Hero */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="bg-slate-900/65 backdrop-blur border border-white/15 rounded-xl p-6 flex gap-4 items-start">
                    <div className="w-[46px] h-[46px] min-w-[46px] rounded-[10px] bg-[#7dd3fc]/15 text-[#7dd3fc] flex items-center justify-center">
                      <Target className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base tracking-[0.04em] text-[#7dd3fc] font-bold mb-1.5">OUR MISSION</h3>
                      <p className="text-[0.94rem] text-slate-100 leading-relaxed">
                        To build an integrated digital ecosystem where cutting-edge technology, exceptional talent, and emerging opportunities converge to shape a smarter, more connected future.
                      </p>
                    </div>
                  </div>

                  <div className="bg-slate-900/65 backdrop-blur border border-white/15 rounded-xl p-6 flex gap-4 items-start">
                    <div className="w-[46px] h-[46px] min-w-[46px] rounded-[10px] bg-[#7dd3fc]/15 text-[#7dd3fc] flex items-center justify-center">
                      <Eye className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base tracking-[0.04em] text-[#7dd3fc] font-bold mb-1.5">OUR VISION</h3>
                      <p className="text-[0.94rem] text-slate-100 leading-relaxed">
                        To be recognized as a premier global hub for technology and business innovation, delivering transformative, high-impact solutions that empower organizations across diverse industries.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Core Focus Areas */}
            <section className="bg-[#f8fafc] border-b border-slate-200 py-20">
              <div className="max-w-[1240px] w-[92%] mx-auto">
                <div className="text-center max-w-[740px] mx-auto mb-12">
                  <span className="inline-block font-display text-[0.82rem] font-bold tracking-[0.08em] uppercase text-[#0b3d91] mb-2.5">
                    Core Focus Areas
                  </span>
                  <h2 className="text-[clamp(1.75rem,3.2vw,2.35rem)] text-[#0f172a] font-bold mb-3">
                    Innovative Solutions Built for Connected Growth
                  </h2>
                  <p className="text-[#475569] text-[1.02rem]">
                    Empowering enterprises, startups, healthcare providers, educational institutions, entrepreneurs, and working professionals.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {CORE_FOCUS_AREAS.map((area) => (
                    <div
                      key={area.title}
                      className="bg-white border border-slate-200 rounded-xl p-5 hover:border-[#0096c7] transition-colors"
                    >
                      <h3 className="text-[1.02rem] font-bold text-[#0f172a] mb-2">{area.title}</h3>
                      <p className="text-[0.88rem] text-[#475569] leading-relaxed">{area.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Company Overview */}
            <section className="bg-white py-20">
              <div className="max-w-[1240px] w-[92%] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-12 items-stretch">
                <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-[#072863] to-[#0096c7] min-h-[340px]">
                  <img
                    src={MEDIA_ASSETS.heroBgFallback}
                    alt="Future Fusion Info Tech Workspace"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex flex-col justify-center">
                  <span className="inline-block font-display text-[0.82rem] font-bold tracking-[0.08em] uppercase text-[#0b3d91] mb-2">
                    Company Overview
                  </span>
                  <h2 className="text-[clamp(1.75rem,3vw,2.2rem)] text-[#0f172a] font-bold mb-4">
                    From Concept to Scalable Digital Reality
                  </h2>
                  <p className="text-[1.06rem] font-medium text-[#1e293b] mb-3.5">
                    Together, we turn innovative ideas into intelligent solutions across 30 specialized industry sectors.
                  </p>
                  <p className="text-[#475569] mb-5">
                    Whether you are a startup launching an MVP, a clinic modernizing hospital operations, or an enterprise automating omnichannel customer outreach, our engineering and strategy teams deliver reliable, future-ready platforms.
                  </p>

                  <div className="space-y-4 mb-7">
                    <div className="flex gap-3.5 items-start">
                      <CheckCircle2 className="w-5 h-5 text-[#0b3d91] mt-0.5 shrink-0" />
                      <div>
                        <h4 className="text-base font-bold text-[#0f172a]">Innovation, Integrity &amp; Customer-First Delivery</h4>
                        <p className="text-[0.92rem] text-[#475569]">
                          Built on transparent execution, modern cloud architecture, and measurable business outcomes.
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-3.5 items-start">
                      <CheckCircle2 className="w-5 h-5 text-[#0b3d91] mt-0.5 shrink-0" />
                      <div>
                        <h4 className="text-base font-bold text-[#0f172a]">8-Stage Structured Delivery Process</h4>
                        <p className="text-[0.92rem] text-[#475569]">
                          From discovery and UI/UX prototyping to cybersecurity testing and 24/7 technical support.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3.5">
                    <button
                      type="button"
                      onClick={() => navigateTo('about')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0b3d91] text-white text-sm font-semibold rounded-lg hover:bg-[#072863]"
                    >
                      Read Our Full Story <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('process')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-200 text-[#0b3d91] bg-white text-sm font-semibold rounded-lg hover:bg-[#e8f0fe]"
                    >
                      View Work Process
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Core Capabilities */}
            <section className="bg-[#f8fafc] border-y border-slate-200 py-20">
              <div className="max-w-[1240px] w-[92%] mx-auto">
                <div className="text-center max-w-[740px] mx-auto mb-12">
                  <span className="inline-block font-display text-[0.82rem] font-bold tracking-[0.08em] uppercase text-[#0b3d91] mb-2.5">
                    Core Capabilities
                  </span>
                  <h2 className="text-[clamp(1.75rem,3.2vw,2.35rem)] text-[#0f172a] font-bold mb-3">
                    Technology &amp; Communication Solutions
                  </h2>
                  <p className="text-[#475569] text-[1.02rem]">
                    Specialized service lines covering custom engineering, AI automation, IoT, healthcare, Ed-Tech, and digital growth.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {HOME_CORE_CAPABILITIES.map((cap) => {
                    const Icon = cap.icon;
                    return (
                      <article
                        key={cap.title}
                        className="bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between space-y-4 hover:border-[#0096c7] transition-colors"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="w-11 h-11 rounded-[10px] bg-[#e8f0fe] text-[#0b3d91] flex items-center justify-center">
                              <Icon className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-semibold text-slate-500">{cap.category}</span>
                          </div>
                          <h3 className="text-lg font-bold text-[#0f172a]">{cap.title}</h3>
                          <p className="text-[0.94rem] text-[#475569] leading-relaxed">{cap.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigateTo('contact', cap.title)}
                          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0b3d91] hover:underline w-fit"
                        >
                          Enquire Now <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </article>
                    );
                  })}
                </div>

                <div className="text-center mt-10">
                  <button
                    type="button"
                    onClick={() => navigateTo('services')}
                    className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#0b3d91] text-white text-[0.98rem] font-semibold rounded-lg hover:bg-[#072863]"
                  >
                    Explore All Services <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </section>

            {/* Integrated Client & Admin Portal Section on futurefusioninfotech.com */}
            <section className="bg-white py-20">
              <div className="max-w-[1240px] w-[92%] mx-auto">
                <div className="text-center max-w-[740px] mx-auto mb-12">
                  <span className="inline-block font-display text-[0.82rem] font-bold tracking-[0.08em] uppercase text-[#0b3d91] mb-2.5">
                    Connected Portals
                  </span>
                  <h2 className="text-[clamp(1.75rem,3.2vw,2.35rem)] text-[#0f172a] font-bold mb-3">
                    Admin CRM &amp; Customer Project Portal
                  </h2>
                  <p className="text-[#475569] text-[1.02rem]">
                    Seamless digital project onboarding, quotation PDF approvals, Razorpay payments, GST invoices, and live feedback integrated directly with our website.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-[#f8fafc] border border-slate-200 rounded-xl p-7 flex flex-col justify-between space-y-5">
                    <div className="space-y-3">
                      <div className="text-xs font-bold uppercase tracking-wider text-[#0b3d91]">
                        client.futurefusioninfotech.com
                      </div>
                      <h3 className="text-xl font-bold text-[#0f172a]">Customer Portal Login</h3>
                      <p className="text-sm text-[#475569] leading-relaxed">
                        Sign in with your client account to view and manage one or multiple projects, track Total Project Value, Advance, and Balance, pay directly online via Razorpay, download GST invoices, and submit 5-star ratings and feedback.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => onSwitchWorkspace('client')}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0b3d91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]"
                      >
                        <UserCheck className="w-4 h-4" /> Open Client Portal
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTo('contact')}
                        className="px-4 py-2.5 border border-slate-300 bg-white text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50"
                      >
                        Request New Project
                      </button>
                    </div>
                  </div>

                  <div className="bg-[#0f172a] text-white rounded-xl p-7 flex flex-col justify-between space-y-5">
                    <div className="space-y-3">
                      <div className="text-xs font-bold uppercase tracking-wider text-[#7dd3fc]">
                        admin.futurefusioninfotech.com
                      </div>
                      <h3 className="text-xl font-bold text-white">Admin Console Login</h3>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        Authorized staff workspace for Dashboard analytics, Enquiry CRM, creating Client Portal logins, adding projects to client accounts, generating Project Quotation PDFs, and tracking Razorpay advance payments.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => onSwitchWorkspace('admin')}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-[#0b3d91] text-xs font-bold rounded-lg hover:bg-[#e8f0fe]"
                      >
                        <Lock className="w-4 h-4" /> Open Admin Portal
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Blue CTA Banner */}
            <section
              className="text-white py-16"
              style={{ background: 'linear-gradient(135deg, #0b3d91 0%, #0077b6 100%)' }}
            >
              <div className="max-w-[1240px] w-[92%] mx-auto flex flex-wrap items-center justify-between gap-7">
                <div className="max-w-[680px]">
                  <h2 className="text-[clamp(1.65rem,3vw,2.1rem)] font-bold mb-2.5">
                    Let&apos;s Turn Your Ideas Into Intelligent Solutions
                  </h2>
                  <p className="text-[#e0f2fe] text-[1.02rem]">
                    Explore sector-specific software, partner with our team on business opportunities, or schedule a technical consultation today.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => navigateTo('contact')}
                    className="px-6 py-3.5 bg-white text-[#0b3d91] text-[0.95rem] font-semibold rounded-lg hover:bg-[#e8f0fe]"
                  >
                    Contact Us Today
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('partners')}
                    className="px-6 py-3.5 border border-white/60 bg-slate-900/25 text-white text-[0.95rem] font-semibold rounded-lg hover:bg-white hover:text-[#0b3d91]"
                  >
                    Business Opportunities
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {/* ABOUT VIEW — Matches about.html */}
        {view === 'about' && (
          <>
            <section
              className="text-white py-16 border-b border-white/10"
              style={{ background: 'linear-gradient(135deg, #0f172a 0%, #072863 65%, #0c4a6e 100%)' }}
            >
              <div className="max-w-[1240px] w-[92%] mx-auto">
                <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-slate-400 mb-3.5">
                  <button type="button" onClick={() => navigateTo('home')} className="text-slate-300 hover:text-[#7dd3fc]">
                    Home
                  </button>
                  <span>/</span>
                  <span>About Us</span>
                </nav>
                <h1 className="text-[clamp(2rem,3.8vw,2.9rem)] font-bold mb-3 max-w-[780px]">
                  About Future Fusion Info Tech
                </h1>
                <p className="text-[1.06rem] text-slate-300 max-w-[720px] leading-relaxed">
                  Connecting Ideas. Creating Futures. Driving digital transformation through scalable software products, communication platforms, and trusted partnerships.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => navigateTo('services')}
                    className="px-5 py-2.5 bg-white text-[#0b3d91] text-sm font-semibold rounded-lg"
                  >
                    Explore Services
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('contact')}
                    className="px-5 py-2.5 border border-white/55 text-white text-sm font-semibold rounded-lg"
                  >
                    Partner With Us
                  </button>
                </div>
              </div>
            </section>

            <section className="bg-white py-20">
              <div className="max-w-[1240px] w-[92%] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-12 items-stretch">
                <div className="rounded-2xl overflow-hidden min-h-[360px]">
                  <img
                    src={MEDIA_ASSETS.heroBgFallback}
                    alt="Future Fusion Info Tech Workspace"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-col justify-center space-y-4">
                  <span className="font-display text-[0.82rem] font-bold tracking-[0.08em] uppercase text-[#0b3d91]">
                    Company Overview
                  </span>
                  <h2 className="text-3xl font-bold text-[#0f172a]">Connecting Ideas. Creating Futures.</h2>
                  <p className="text-[1.05rem] font-medium text-[#1e293b]">
                    Future Fusion Info Tech is a forward-thinking technology company committed to driving digital transformation through end-to-end software development, advanced communication technologies, educational solutions, strategic marketing services, and innovative business platforms.
                  </p>
                  <p className="text-[#475569]">
                    We empower enterprises, startups, healthcare providers, educational institutions, entrepreneurs, and working professionals to thrive in a connected world by delivering scalable digital products and intelligent, future-ready solutions.
                  </p>
                  <div className="space-y-3 pt-2">
                    <div className="flex gap-3 items-start">
                      <CheckCircle2 className="w-5 h-5 text-[#0b3d91] mt-0.5 shrink-0" />
                      <div>
                        <h4 className="font-bold text-[#0f172a]">End-to-End Digital Ecosystem</h4>
                        <p className="text-sm text-[#475569]">From mobile apps, SaaS platforms, and cloud infrastructure to automated WhatsApp, SMS, RCS, and IVR messaging.</p>
                      </div>
                    </div>
                    <div className="flex gap-3 items-start">
                      <CheckCircle2 className="w-5 h-5 text-[#0b3d91] mt-0.5 shrink-0" />
                      <div>
                        <h4 className="font-bold text-[#0f172a]">Multi-Industry Expertise</h4>
                        <p className="text-sm text-[#475569]">Delivering tailored solutions across 30 sectors including FinTech, Healthcare, Ed-Tech, Manufacturing, Retail, and Enterprise.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section
              className="text-white py-16"
              style={{ background: 'linear-gradient(135deg, #0f172a 0%, #072863 100%)' }}
            >
              <div className="max-w-[1240px] w-[92%] mx-auto space-y-8">
                <div className="text-center">
                  <span className="font-display text-[0.82rem] font-bold tracking-[0.08em] uppercase text-[#7dd3fc]">
                    Mission &amp; Vision
                  </span>
                  <h2 className="text-3xl font-bold mt-2">Purpose and Long-Term Direction</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-slate-900/60 border border-white/15 rounded-xl p-6 flex gap-4">
                    <Target className="w-6 h-6 text-[#7dd3fc] shrink-0 mt-1" />
                    <div>
                      <h3 className="text-[#7dd3fc] font-bold mb-1.5">OUR MISSION</h3>
                      <p className="text-sm text-slate-100 leading-relaxed">
                        To build an integrated digital ecosystem where cutting-edge technology, exceptional talent, and emerging opportunities converge to shape a smarter, more connected future.
                      </p>
                    </div>
                  </div>
                  <div className="bg-slate-900/60 border border-white/15 rounded-xl p-6 flex gap-4">
                    <Eye className="w-6 h-6 text-[#7dd3fc] shrink-0 mt-1" />
                    <div>
                      <h3 className="text-[#7dd3fc] font-bold mb-1.5">OUR VISION</h3>
                      <p className="text-sm text-slate-100 leading-relaxed">
                        To be recognized as a premier global hub for technology and business innovation, delivering transformative, high-impact solutions that empower organizations across diverse industries.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="bg-[#f8fafc] border-y border-slate-200 py-20">
              <div className="max-w-[1240px] w-[92%] mx-auto space-y-10">
                <div className="text-center max-w-[740px] mx-auto">
                  <span className="font-display text-[0.82rem] font-bold tracking-[0.08em] uppercase text-[#0b3d91]">
                    Core Values
                  </span>
                  <h2 className="text-3xl font-bold text-[#0f172a] mt-2">Principles That Guide Every Engagement</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {ABOUT_CORE_VALUES.map((val) => (
                    <div key={val.title} className="bg-white border border-slate-200 rounded-xl p-7">
                      <h3 className="text-lg font-bold text-[#0f172a] mb-2">{val.title}</h3>
                      <p className="text-sm text-[#475569] leading-relaxed">{val.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="bg-white py-20">
              <div className="max-w-[1240px] w-[92%] mx-auto space-y-12">
                <div className="text-center max-w-[740px] mx-auto">
                  <span className="font-display text-[0.82rem] font-bold tracking-[0.08em] uppercase text-[#0b3d91]">
                    Company Strengths &amp; Commitments
                  </span>
                  <h2 className="text-3xl font-bold text-[#0f172a] mt-2">What Sets Future Fusion Info Tech Apart</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {ABOUT_STRENGTHS.map((s) => (
                    <div key={s.title} className="bg-[#f8fafc] border border-slate-200 rounded-xl p-5">
                      <h3 className="font-bold text-[#0f172a] mb-1.5">{s.title}</h3>
                      <p className="text-sm text-[#475569]">{s.description}</p>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {GUIDING_STATEMENTS.map((stmt) => (
                    <div key={stmt} className="bg-[#0f172a] text-white rounded-xl p-6 text-center font-semibold text-sm">
                      {stmt}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {/* SERVICES VIEW — Matches services.html (12 Services) */}
        {view === 'services' && (
          <>
            <section
              className="text-white py-16"
              style={{ background: 'linear-gradient(135deg, #0f172a 0%, #072863 65%, #0c4a6e 100%)' }}
            >
              <div className="max-w-[1240px] w-[92%] mx-auto">
                <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-slate-400 mb-3.5">
                  <button type="button" onClick={() => navigateTo('home')} className="text-slate-300 hover:text-[#7dd3fc]">
                    Home
                  </button>
                  <span>/</span>
                  <span>Services</span>
                </nav>
                <h1 className="text-[clamp(2rem,3.8vw,2.9rem)] font-bold mb-3 max-w-[780px]">
                  Comprehensive Technology &amp; Digital Services
                </h1>
                <p className="text-[1.06rem] text-slate-300 max-w-[720px] leading-relaxed">
                  Twelve specialized engineering, AI automation, cloud infrastructure, omnichannel communication, and vertical platform solutions tailored for measurable scale.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => navigateTo('contact')}
                    className="px-5 py-2.5 bg-white text-[#0b3d91] text-sm font-semibold rounded-lg"
                  >
                    Request a Consultation
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('process')}
                    className="px-5 py-2.5 border border-white/55 text-white text-sm font-semibold rounded-lg"
                  >
                    See Our Work Process
                  </button>
                </div>
              </div>
            </section>

            <section className="bg-white py-16">
              <div className="max-w-[1240px] w-[92%] mx-auto space-y-10">
                <div className="flex flex-wrap justify-center gap-2.5">
                  {(
                    [
                      { id: 'all', label: 'All 12 Services' },
                      { id: 'engineering', label: 'Software & Cloud' },
                      { id: 'growth', label: 'Communication & Marketing' },
                      { id: 'specialized', label: 'AI, IoT & Vertical Platforms' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setServiceCatFilter(tab.id)}
                      className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                        serviceCatFilter === tab.id
                          ? 'bg-[#0b3d91] text-white border-[#0b3d91]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredServices.map((svc) => {
                    const Icon = SERVICE_ICONS[svc.id] || Code2;
                    return (
                      <article
                        key={svc.id}
                        className="bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between space-y-4 hover:border-[#0096c7] transition-colors"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="w-11 h-11 rounded-[10px] bg-[#e8f0fe] text-[#0b3d91] flex items-center justify-center">
                              <Icon className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-semibold text-slate-500">{svc.categoryLabel}</span>
                          </div>
                          <h2 className="text-lg font-bold text-[#0f172a]">{svc.title}</h2>
                          <p className="text-sm text-[#475569] leading-relaxed">{svc.summary}</p>
                        </div>
                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-xs text-slate-500 font-mono-tabular">
                            {svc.startingPrice ? `From ${formatINR(svc.startingPrice)}` : 'Custom Quote'}
                          </span>
                          <button
                            type="button"
                            onClick={() => navigateTo('contact', svc.title)}
                            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0b3d91] hover:underline"
                          >
                            Enquire Now <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </section>
          </>
        )}

        {/* INDUSTRIES VIEW — Matches industries.html (30 Sectors) */}
        {view === 'industries' && (
          <>
            <section
              className="text-white py-16"
              style={{ background: 'linear-gradient(135deg, #0f172a 0%, #072863 65%, #0c4a6e 100%)' }}
            >
              <div className="max-w-[1240px] w-[92%] mx-auto">
                <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-slate-400 mb-3.5">
                  <button type="button" onClick={() => navigateTo('home')} className="text-slate-300 hover:text-[#7dd3fc]">
                    Home
                  </button>
                  <span>/</span>
                  <span>Industries We Serve</span>
                </nav>
                <h1 className="text-[clamp(2rem,3.8vw,2.9rem)] font-bold mb-3 max-w-[780px]">
                  Tailored Digital Solutions Across Industries
                </h1>
                <p className="text-[1.06rem] text-slate-300 max-w-[720px] leading-relaxed">
                  From FinTech payment gateways and hospital management systems to smart IoT manufacturing and hospitality booking engines.
                </p>
              </div>
            </section>

            <section className="bg-white py-16">
              <div className="max-w-[1240px] w-[92%] mx-auto space-y-8">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="relative flex-1 min-w-[260px] max-w-md">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={industryQuery}
                        onChange={(e) => setIndustryQuery(e.target.value)}
                        placeholder="Search industries (e.g. FinTech, LMS, POS, IoT, ERP)..."
                        className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <span className="text-xs font-semibold text-slate-500 font-mono-tabular">
                      Showing {filteredIndustries.length} of {INDUSTRIES_CATALOG.length} sectors
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'all', label: 'All Sectors' },
                        { id: 'finance-enterprise', label: 'Finance & Enterprise' },
                        { id: 'tech-mobility', label: 'Tech, IoT & Mobility' },
                        { id: 'commerce-hospitality', label: 'Commerce & Hospitality' },
                        { id: 'health-education', label: 'Health & Education' },
                        { id: 'specialized', label: 'Community & Specialized' },
                      ] as const
                    ).map((sec) => (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setIndustrySectorFilter(sec.id)}
                        className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                          industrySectorFilter === sec.id
                            ? 'bg-[#0b3d91] text-white border-[#0b3d91]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {sec.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredIndustries.length === 0 ? (
                  <div className="bg-[#f8fafc] border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                    No matching industry sectors found. Clear the search filter to browse all 30 sectors.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredIndustries.map((ind) => (
                      <article
                        key={ind.id}
                        className="bg-[#f8fafc] border border-slate-200 rounded-xl p-6 space-y-2 hover:bg-white hover:border-[#0096c7] transition-colors"
                      >
                        <div className="text-xs font-semibold text-[#0b3d91]">{ind.sectorLabel}</div>
                        <h3 className="text-base font-bold text-[#0f172a]">{ind.title}</h3>
                        <p className="text-sm text-[#475569] leading-relaxed">{ind.description}</p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {/* PROCESS VIEW — Matches process.html (8 Stages) */}
        {view === 'process' && (
          <>
            <section
              className="text-white py-16"
              style={{ background: 'linear-gradient(135deg, #0f172a 0%, #072863 65%, #0c4a6e 100%)' }}
            >
              <div className="max-w-[1240px] w-[92%] mx-auto">
                <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-slate-400 mb-3.5">
                  <button type="button" onClick={() => navigateTo('home')} className="text-slate-300 hover:text-[#7dd3fc]">
                    Home
                  </button>
                  <span>/</span>
                  <span>Work Process</span>
                </nav>
                <h1 className="text-[clamp(2rem,3.8vw,2.9rem)] font-bold mb-3 max-w-[780px]">
                  From Concept to Scalable Digital Reality
                </h1>
                <p className="text-[1.06rem] text-slate-300 max-w-[720px] leading-relaxed">
                  Our structured eight-stage delivery process ensures clear roadmaps, reliable architecture, rigorous security testing, and long-term technical support.
                </p>
              </div>
            </section>

            <section className="bg-[#f8fafc] py-16">
              <div className="max-w-[1240px] w-[92%] mx-auto space-y-10">
                <div className="text-center max-w-[740px] mx-auto">
                  <span className="font-display text-[0.82rem] font-bold tracking-[0.08em] uppercase text-[#0b3d91]">
                    Work Process
                  </span>
                  <h2 className="text-3xl font-bold text-[#0f172a] mt-2">Eight Stages of Execution</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {PROCESS_STAGES.map((stage) => (
                    <article
                      key={stage.num}
                      className="bg-white border border-slate-200 rounded-xl p-7 flex gap-5 items-start hover:border-[#0096c7] transition-colors"
                    >
                      <div className="w-12 h-12 min-w-[48px] rounded-[10px] bg-[#e8f0fe] text-[#0b3d91] font-display text-xl font-extrabold flex items-center justify-center font-mono-tabular">
                        {stage.num}
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-[#0f172a] mb-1.5">{stage.title}</h3>
                        <p className="text-sm text-[#475569] leading-relaxed">{stage.description}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {/* CAREERS VIEW — Matches careers.html + optional Firestore profile submission */}
        {view === 'careers' && (
          <>
            <section
              className="text-white py-16"
              style={{ background: 'linear-gradient(135deg, #0f172a 0%, #072863 65%, #0c4a6e 100%)' }}
            >
              <div className="max-w-[1240px] w-[92%] mx-auto">
                <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-slate-400 mb-3.5">
                  <button type="button" onClick={() => navigateTo('home')} className="text-slate-300 hover:text-[#7dd3fc]">
                    Home
                  </button>
                  <span>/</span>
                  <span>Careers</span>
                </nav>
                <h1 className="text-[clamp(2rem,3.8vw,2.9rem)] font-bold mb-3 max-w-[780px]">
                  Build Your Career With Future Fusion
                </h1>
                <p className="text-[1.06rem] text-slate-300 max-w-[720px] leading-relaxed">
                  Join an ecosystem where technology, exceptional talent, and emerging opportunities converge to build scalable digital products.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href="mailto:futurefusioninfotech@gmail.com?subject=Career%20Profile%20Submission"
                    className="px-5 py-2.5 bg-white text-[#0b3d91] text-sm font-semibold rounded-lg"
                  >
                    Send Your Profile
                  </a>
                  <button
                    type="button"
                    onClick={() => navigateTo('partners')}
                    className="px-5 py-2.5 border border-white/55 text-white text-sm font-semibold rounded-lg"
                  >
                    Business Opportunities
                  </button>
                </div>
              </div>
            </section>

            <section className="bg-[#f8fafc] py-16">
              <div className="max-w-[1240px] w-[92%] mx-auto space-y-12">
                <div className="text-center max-w-[740px] mx-auto">
                  <span className="font-display text-[0.82rem] font-bold tracking-[0.08em] uppercase text-[#0b3d91]">
                    Upcoming Roles
                  </span>
                  <h2 className="text-3xl font-bold text-[#0f172a] mt-2">Technology &amp; Growth Teams</h2>
                  <p className="text-[#475569] mt-2">
                    We are preparing for upcoming opportunities across our engineering, testing, and business development teams.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {UPCOMING_CAREER_ROLES.map((roleItem) => {
                    const Icon = roleItem.icon;
                    return (
                      <article
                        key={roleItem.id}
                        className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 hover:border-[#0096c7] transition-colors"
                      >
                        <div className="w-12 h-12 rounded-[10px] bg-[#e8f0fe] text-[#0b3d91] flex items-center justify-center">
                          <Icon className="w-5 h-5" />
                        </div>
                        <h3 className="text-lg font-bold text-[#0f172a]">{roleItem.title}</h3>
                        <p className="text-sm text-[#475569]">{roleItem.description}</p>
                        <div className="text-xs font-semibold text-[#0b3d91]">{roleItem.statusLabel}</div>
                      </article>
                    );
                  })}
                </div>

                {/* Profile Submission Card */}
                <form
                  onSubmit={handleCareerSubmit}
                  className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl p-8 space-y-4"
                >
                  <div>
                    <h3 className="text-xl font-bold text-[#0f172a]">Submit Your Profile</h3>
                    <p className="text-xs text-[#475569] mt-1">
                      Interested in future openings? Submit your details below or email your profile to{' '}
                      <a href="mailto:futurefusioninfotech@gmail.com" className="text-[#0b3d91] font-semibold">
                        futurefusioninfotech@gmail.com
                      </a>.
                    </p>
                  </div>
                  {careerResult && (
                    <div
                      className={`p-3 rounded-lg text-xs font-semibold border ${
                        careerResult.ok
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-red-50 border-red-200 text-red-700'
                      }`}
                    >
                      {careerResult.text}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <select
                      value={careerForm.jobId}
                      onChange={(e) => {
                        const found = UPCOMING_CAREER_ROLES.find((r) => r.id === e.target.value);
                        setCareerForm({ ...careerForm, jobId: e.target.value, jobTitle: found?.title || 'Developer' });
                      }}
                      className="px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      {UPCOMING_CAREER_ROLES.map((r) => (
                        <option key={r.id} value={r.id}>{r.title}</option>
                      ))}
                    </select>
                    <input
                      required
                      placeholder="Full Name *"
                      value={careerForm.candidateName}
                      onChange={(e) => setCareerForm({ ...careerForm, candidateName: e.target.value })}
                      className="px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      required
                      type="email"
                      placeholder="Email Address *"
                      value={careerForm.email}
                      onChange={(e) => setCareerForm({ ...careerForm, email: e.target.value })}
                      className="px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      required
                      placeholder="Phone / WhatsApp *"
                      value={careerForm.phone}
                      onChange={(e) => setCareerForm({ ...careerForm, phone: e.target.value })}
                      className="px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      placeholder="Key Skills (React, Node.js, QA...)"
                      value={careerForm.skills}
                      onChange={(e) => setCareerForm({ ...careerForm, skills: e.target.value })}
                      className="px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      placeholder="Resume Link or Filename"
                      value={careerForm.resumeFileName}
                      onChange={(e) => setCareerForm({ ...careerForm, resumeFileName: e.target.value })}
                      className="px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={careerBusy}
                    className="px-6 py-3 bg-[#0b3d91] text-white text-sm font-semibold rounded-lg hover:bg-[#072863] disabled:opacity-50"
                  >
                    {careerBusy ? 'Submitting...' : 'Submit Career Profile'}
                  </button>
                </form>
              </div>
            </section>
          </>
        )}

        {/* BUSINESS OPPORTUNITIES VIEW — Matches business-opportunities.html */}
        {view === 'partners' && (
          <>
            <section
              className="text-white py-16"
              style={{ background: 'linear-gradient(135deg, #0f172a 0%, #072863 65%, #0c4a6e 100%)' }}
            >
              <div className="max-w-[1240px] w-[92%] mx-auto">
                <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-slate-400 mb-3.5">
                  <button type="button" onClick={() => navigateTo('home')} className="text-slate-300 hover:text-[#7dd3fc]">
                    Home
                  </button>
                  <span>/</span>
                  <span>Business Opportunities</span>
                </nav>
                <h1 className="text-[clamp(2rem,3.8vw,2.9rem)] font-bold mb-3 max-w-[780px]">
                  Explore a Business Opportunity With Us
                </h1>
                <p className="text-[1.06rem] text-slate-300 max-w-[720px] leading-relaxed">
                  Tell us about your partnership interests, preferred involvement, and experience. Our team will connect to discuss a suitable collaboration model.
                </p>
              </div>
            </section>

            <section className="bg-white py-16">
              <div className="max-w-[1240px] w-[92%] mx-auto grid grid-cols-1 lg:grid-cols-[0.8fr_1.45fr] gap-8 items-start">
                <div
                  className="text-white rounded-2xl p-8 space-y-5"
                  style={{ background: 'linear-gradient(145deg, #0f172a, #072863)' }}
                >
                  <div className="w-12 h-12 rounded-[10px] bg-white/15 text-[#7dd3fc] flex items-center justify-center">
                    <Handshake className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold">Trusted Partnerships</h3>
                  <p className="text-sm text-blue-100 leading-relaxed">
                    Share your details through the enquiry form. Our business team reviews every submission and responds promptly.
                  </p>
                  <ul className="space-y-3 text-sm text-slate-200">
                    <li className="flex gap-2.5"><CheckCircle2 className="w-4 h-4 text-[#7dd3fc] shrink-0 mt-0.5" /> Technology, franchise, and channel partnerships</li>
                    <li className="flex gap-2.5"><CheckCircle2 className="w-4 h-4 text-[#7dd3fc] shrink-0 mt-0.5" /> Full-time, part-time, or project-based involvement</li>
                    <li className="flex gap-2.5"><CheckCircle2 className="w-4 h-4 text-[#7dd3fc] shrink-0 mt-0.5" /> Multi-industry solutions across 30 sectors</li>
                  </ul>
                </div>

                <form
                  onSubmit={handlePartnerSubmit}
                  className="bg-[#f8fafc] border border-slate-200 rounded-2xl p-8 space-y-4"
                >
                  <h3 className="text-xl font-bold text-[#0f172a]">Business Opportunity Enquiry</h3>
                  {partnerResult && (
                    <div
                      className={`p-3 rounded-lg text-xs font-semibold border ${
                        partnerResult.ok
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-red-50 border-red-200 text-red-700'
                      }`}
                    >
                      {partnerResult.text}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Name *</label>
                      <input
                        required
                        placeholder="Enter your name"
                        value={partnerForm.name}
                        onChange={(e) => setPartnerForm({ ...partnerForm, name: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                      <input
                        required
                        type="email"
                        placeholder="name@example.com"
                        value={partnerForm.email}
                        onChange={(e) => setPartnerForm({ ...partnerForm, email: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Number *</label>
                      <input
                        required
                        placeholder="+91 XXXXX XXXXX"
                        value={partnerForm.phone}
                        onChange={(e) => setPartnerForm({ ...partnerForm, phone: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Partnership Model *</label>
                      <select
                        value={partnerForm.partnerType}
                        onChange={(e) => setPartnerForm({ ...partnerForm, partnerType: e.target.value as PartnerType })}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="Channel Partner">Channel Partner</option>
                        <option value="Franchise">Franchise</option>
                        <option value="Reseller">Reseller</option>
                        <option value="Referral Partner">Referral Partner</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Involvement *</label>
                      <select
                        value={partnerForm.involvement}
                        onChange={(e) => setPartnerForm({ ...partnerForm, involvement: e.target.value as 'Full-time' | 'Part-time' | 'Project-based' })}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="Full-time">Full-time</option>
                        <option value="Part-time">Part-time</option>
                        <option value="Project-based">Project-based</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Current Designation</label>
                      <input
                        placeholder="e.g. Developer, Business Owner"
                        value={partnerForm.currentRole}
                        onChange={(e) => setPartnerForm({ ...partnerForm, currentRole: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Additional Details</label>
                    <textarea
                      rows={3}
                      placeholder="Tell us what kind of opportunity you are looking for..."
                      value={partnerForm.details}
                      onChange={(e) => setPartnerForm({ ...partnerForm, details: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={partnerBusy}
                    className="w-full py-3 bg-[#0b3d91] text-white text-sm font-semibold rounded-lg hover:bg-[#072863] disabled:opacity-50"
                  >
                    {partnerBusy ? 'Submitting...' : 'Submit Business Enquiry'}
                  </button>
                </form>
              </div>
            </section>
          </>
        )}

        {/* CONTACT VIEW — Matches contact.html + Direct CRM Sync */}
        {view === 'contact' && (
          <>
            <section
              className="text-white py-16"
              style={{ background: 'linear-gradient(135deg, #0f172a 0%, #072863 65%, #0c4a6e 100%)' }}
            >
              <div className="max-w-[1240px] w-[92%] mx-auto">
                <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-slate-400 mb-3.5">
                  <button type="button" onClick={() => navigateTo('home')} className="text-slate-300 hover:text-[#7dd3fc]">
                    Home
                  </button>
                  <span>/</span>
                  <span>Contact Us</span>
                </nav>
                <h1 className="text-[clamp(2rem,3.8vw,2.9rem)] font-bold mb-3 max-w-[780px]">
                  Get In Touch With Us Today
                </h1>
                <p className="text-[1.06rem] text-slate-300 max-w-[720px] leading-relaxed">
                  Let&apos;s Turn Your Ideas Into Intelligent Solutions. Reach our team for consultations, service enquiries, technical support, or business partnerships.
                </p>
              </div>
            </section>

            <section className="bg-white py-16">
              <div className="max-w-[1240px] w-[92%] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1.35fr] gap-10 items-start">
                <div className="space-y-4">
                  <div className="flex items-start gap-4 p-5 bg-[#f8fafc] border border-slate-200 rounded-xl">
                    <div className="w-11 h-11 min-w-[44px] rounded-[10px] bg-[#0b3d91] text-white flex items-center justify-center">
                      <Globe className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#0f172a]">Official Website</h3>
                      <a
                        href="https://futurefusioninfotech.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-[#0b3d91] font-medium hover:underline"
                      >
                        https://futurefusioninfotech.com
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-5 bg-[#f8fafc] border border-slate-200 rounded-xl">
                    <div className="w-11 h-11 min-w-[44px] rounded-[10px] bg-[#0b3d91] text-white flex items-center justify-center">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#0f172a]">General &amp; Project Enquiries</h3>
                      <a href="mailto:futurefusioninfotech@gmail.com" className="text-sm text-[#475569] hover:text-[#0b3d91]">
                        futurefusioninfotech@gmail.com
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-5 bg-[#f8fafc] border border-slate-200 rounded-xl">
                    <div className="w-11 h-11 min-w-[44px] rounded-[10px] bg-[#0b3d91] text-white flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#0f172a]">Technical Support Email</h3>
                      <a href="mailto:support@futurefusioninfotech.com" className="text-sm text-[#475569] hover:text-[#0b3d91]">
                        support@futurefusioninfotech.com
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-5 bg-[#f8fafc] border border-slate-200 rounded-xl">
                    <div className="w-11 h-11 min-w-[44px] rounded-[10px] bg-[#0b3d91] text-white flex items-center justify-center">
                      <Phone className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#0f172a]">Phone &amp; WhatsApp</h3>
                      <a href="tel:+919500553499" className="text-sm text-[#475569] hover:text-[#0b3d91] font-mono-tabular">
                        +91 95005 53499
                      </a>
                    </div>
                  </div>

                  <div className="bg-[#0f172a] text-white rounded-xl p-6 space-y-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#7dd3fc]">
                      Existing Client or Staff?
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Access your assigned projects, Razorpay advance &amp; balance payments, GST invoices, and 5-star feedback directly in our portals.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onSwitchWorkspace('client')}
                        className="px-4 py-2 bg-white text-[#0b3d91] text-xs font-bold rounded-lg"
                      >
                        Client Portal
                      </button>
                      <button
                        type="button"
                        onClick={() => onSwitchWorkspace('admin')}
                        className="px-4 py-2 border border-slate-600 text-white text-xs font-semibold rounded-lg"
                      >
                        Admin Login
                      </button>
                    </div>
                  </div>
                </div>

                <form
                  onSubmit={handleEnquirySubmit}
                  className="bg-[#f8fafc] border border-slate-200 rounded-2xl p-8 space-y-4"
                >
                  <div>
                    <h3 className="text-xl font-bold text-[#0f172a]">Send Us an Enquiry</h3>
                    <p className="text-xs text-[#475569] mt-1">
                      Submissions flow directly into our Admin Enquiry CRM pipeline so we can prepare your Project Quotation PDF and Client Portal login.
                    </p>
                  </div>

                  {enquiryResult && (
                    <div
                      className={`p-3.5 rounded-lg text-xs font-semibold border ${
                        enquiryResult.ok
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-red-50 border-red-200 text-red-700'
                      }`}
                    >
                      {enquiryResult.text}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                      <input
                        required
                        placeholder="Enter your name"
                        value={enquiryForm.name}
                        onChange={(e) => setEnquiryForm({ ...enquiryForm, name: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile / WhatsApp Number *</label>
                      <input
                        required
                        placeholder="+91 XXXXX XXXXX"
                        value={enquiryForm.phone}
                        onChange={(e) => setEnquiryForm({ ...enquiryForm, phone: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                      <input
                        required
                        type="email"
                        placeholder="you@company.com"
                        value={enquiryForm.email}
                        onChange={(e) => setEnquiryForm({ ...enquiryForm, email: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Company / Organization</label>
                      <input
                        placeholder="Your business name"
                        value={enquiryForm.company}
                        onChange={(e) => setEnquiryForm({ ...enquiryForm, company: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Service / Solution Interested In</label>
                      <select
                        value={enquiryForm.service}
                        onChange={(e) => setEnquiryForm({ ...enquiryForm, service: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        {DEFAULT_SERVICES.map((s) => (
                          <option key={s.id} value={s.title}>{s.title}</option>
                        ))}
                        <option value="Business Partnership">Business Partnership</option>
                        <option value="Others">Others</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Estimated Budget</label>
                      <select
                        value={enquiryForm.budget}
                        onChange={(e) => setEnquiryForm({ ...enquiryForm, budget: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="₹35,000 – ₹1,00,000">₹35,000 – ₹1,00,000</option>
                        <option value="₹1,00,000 – ₹2,50,000">₹1,00,000 – ₹2,50,000</option>
                        <option value="₹2,50,000 – ₹5,00,000">₹2,50,000 – ₹5,00,000</option>
                        <option value="₹5,00,000+">₹5,00,000+</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Project Details / Message *</label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Tell us about your requirements..."
                      value={enquiryForm.requirement}
                      onChange={(e) => setEnquiryForm({ ...enquiryForm, requirement: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={enquiryBusy}
                    className="w-full py-3.5 bg-[#0b3d91] text-white text-sm font-semibold rounded-lg hover:bg-[#072863] transition-colors disabled:opacity-50"
                  >
                    {enquiryBusy ? 'Submitting Enquiry...' : 'Send Enquiry'}
                  </button>
                </form>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Footer matching futurefusioninfotech.com */}
      <footer className="bg-[#0f172a] text-slate-300 border-t border-white/10">
        <div className="max-w-[1240px] w-[92%] mx-auto py-14 grid grid-cols-1 md:grid-cols-4 gap-9">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#0b3d91] text-[#7dd3fc] flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-base font-bold text-white font-display">Future Fusion</div>
                <div className="text-[11px] tracking-[0.14em] text-[#7dd3fc] font-semibold">INFO TECH</div>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Connecting Ideas. Creating Futures. Together, we build a smarter, more connected digital future.
            </p>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Company</h4>
            <ul className="space-y-2 text-xs">
              <li><button type="button" onClick={() => navigateTo('home')} className="hover:text-[#7dd3fc]">Home</button></li>
              <li><button type="button" onClick={() => navigateTo('about')} className="hover:text-[#7dd3fc]">About Us</button></li>
              <li><button type="button" onClick={() => navigateTo('services')} className="hover:text-[#7dd3fc]">Services</button></li>
              <li><button type="button" onClick={() => navigateTo('industries')} className="hover:text-[#7dd3fc]">Industries We Serve</button></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Engagement &amp; Portals</h4>
            <ul className="space-y-2 text-xs">
              <li><button type="button" onClick={() => navigateTo('process')} className="hover:text-[#7dd3fc]">Work Process</button></li>
              <li><button type="button" onClick={() => navigateTo('careers')} className="hover:text-[#7dd3fc]">Careers</button></li>
              <li><button type="button" onClick={() => navigateTo('partners')} className="hover:text-[#7dd3fc]">Business Opportunities</button></li>
              <li><button type="button" onClick={() => onSwitchWorkspace('client')} className="text-[#7dd3fc] font-semibold hover:underline">Client Portal Login</button></li>
              <li><button type="button" onClick={() => onSwitchWorkspace('admin')} className="text-slate-200 font-semibold hover:text-[#7dd3fc]">Admin Portal Login</button></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Contact Information</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="https://futurefusioninfotech.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#7dd3fc]"
                >
                  futurefusioninfotech.com
                </a>
              </li>
              <li><a href="mailto:futurefusioninfotech@gmail.com" className="hover:text-[#7dd3fc]">futurefusioninfotech@gmail.com</a></li>
              <li><a href="mailto:support@futurefusioninfotech.com" className="hover:text-[#7dd3fc]">support@futurefusioninfotech.com</a></li>
              <li><a href="tel:+919500553499" className="font-mono-tabular hover:text-[#7dd3fc]">+91 95005 53499</a></li>
              <li>
                <a
                  href={MEDIA_ASSETS.companyProfilePdf}
                  download="Future-Fusion-Info-Tech-Company-Profile.pdf"
                  className="inline-flex items-center gap-1.5 text-[#7dd3fc] hover:underline"
                >
                  <Download className="w-3.5 h-3.5" /> Download Profile PDF
                </a>
              </li>
              <li>
                <a
                  href={MEDIA_ASSETS.demoShareHtml}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-slate-300 hover:text-[#7dd3fc] hover:underline"
                >
                  Share Demo Page (HTML)
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 py-4">
          <div className="max-w-[1240px] w-[92%] mx-auto flex flex-wrap justify-between items-center gap-3 text-xs text-slate-400">
            <p>© 2026 Future Fusion Info Tech. All Rights Reserved.</p>
            <p>Connecting Ideas. Creating Futures.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
