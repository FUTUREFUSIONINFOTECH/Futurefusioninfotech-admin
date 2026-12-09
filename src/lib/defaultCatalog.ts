import heroArchImg from '../assets/images/ffit_hero_architecture_1796216976847.jpg';
import fintechImg from '../assets/images/ffit_portfolio_fintech_1796216977296.jpg';
import healthtechImg from '../assets/images/ffit_portfolio_healthtech_1796216976979.jpg';
import {
  BlogPost,
  CmsSetting,
  JobPost,
  PortfolioItem,
  ServiceItem,
  TestimonialItem,
  publicAssetPath,
} from '../types/domain';

export const MEDIA_ASSETS = {
  heroStudio: heroArchImg,
  fintechShowcase: fintechImg,
  healthtechShowcase: healthtechImg,
  logoUrl: publicAssetPath('images/logo.webp'),
  heroBgFallback: publicAssetPath('images/hero-bg.jpg'),
  companyProfilePdf: publicAssetPath('assets/aistudio/PROFILE_INFO_3b4c248f.pdf'),
  demoShareHtml: publicAssetPath('demo-share.html'),
};

export const DEFAULT_CMS_SETTINGS: Record<string, CmsSetting> = {
  home: {
    sectionKey: 'home',
    headline: 'Welcome to Future Fusion Info Tech',
    subheadline:
      'A forward-thinking technology company driving digital transformation through end-to-end software development, advanced communication technologies, educational solutions, strategic marketing services, and innovative business platforms.',
    mission:
      'To build an integrated digital ecosystem where cutting-edge technology, exceptional talent, and emerging opportunities converge to shape a smarter, more connected future.',
    vision:
      'To be recognized as a premier global hub for technology and business innovation, delivering transformative, high-impact solutions that empower organizations across diverse industries.',
  },
  about: {
    sectionKey: 'about',
    headline: 'From Concept to Scalable Digital Reality',
    subheadline:
      'Together, we turn innovative ideas into intelligent solutions across 30 specialized industry sectors.',
  },
  contact: {
    sectionKey: 'contact',
    email: 'futurefusioninfotech@gmail.com',
    supportEmail: 'support@futurefusioninfotech.com',
    phone: '+91 95005 53499',
    address: 'futurefusioninfotech.com · Bengaluru & Chennai Technology Hubs, India',
  },
  seo: {
    sectionKey: 'seo',
    seoTitle: 'Future Fusion Info Tech | Connecting Ideas. Creating Futures.',
    seoDescription:
      'End-to-end software development, SaaS engineering, AI automation, omnichannel messaging, Business CRM, and Customer Portal.',
    seoKeywords:
      'Future Fusion Info Tech, Mobile App Development, SaaS Product Engineering, Website Development, AI Automation, Cloud Services, Digital Transformation',
  },
  careers: {
    sectionKey: 'careers',
    headline: 'Build Your Career With Future Fusion',
    subheadline:
      'Join an ecosystem where technology, exceptional talent, and emerging opportunities converge to build scalable digital products.',
  },
};

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'svc_mobile_app',
    title: 'Mobile App Development',
    category: 'engineering',
    categoryLabel: '01 · Software & Cloud',
    summary:
      'Custom Android and iOS mobile applications engineered for high performance, intuitive user experience, and seamless scalability.',
    startingPrice: 75000,
    active: true,
    sortOrder: 1,
  },
  {
    id: 'svc_saas_product',
    title: 'SaaS Product Engineering',
    category: 'engineering',
    categoryLabel: '02 · Software & Cloud',
    summary:
      'Multi-tenant SaaS architecture, scalable APIs, subscription billing, and rapid MVP scaling from initial concept to launch.',
    startingPrice: 150000,
    active: true,
    sortOrder: 2,
  },
  {
    id: 'svc_web_portal',
    title: 'Website & Web Portal Development',
    category: 'engineering',
    categoryLabel: '03 · Software & Cloud',
    summary:
      'Responsive corporate websites, customer portals, and Progressive Web Apps (PWAs) built for speed, SEO, and reliability.',
    startingPrice: 35000,
    active: true,
    sortOrder: 3,
  },
  {
    id: 'svc_cloud_devops',
    title: 'Cloud Infrastructure & DevOps',
    category: 'engineering',
    categoryLabel: '04 · Software & Cloud',
    summary:
      'AWS deployment, server management, automated backups, SSL hardening, and CI/CD infrastructure for uninterrupted uptime.',
    startingPrice: 45000,
    active: true,
    sortOrder: 4,
  },
  {
    id: 'svc_enterprise_software',
    title: 'Custom Software & Enterprise Solutions',
    category: 'engineering',
    categoryLabel: '05 · Software & Cloud',
    summary:
      'Tailored ERP platforms, CRM systems, and intelligent workflow automation aligned with your enterprise operations.',
    startingPrice: 120000,
    active: true,
    sortOrder: 5,
  },
  {
    id: 'svc_omnichannel',
    title: 'Omnichannel Business Communication',
    category: 'growth',
    categoryLabel: '06 · Communication',
    summary:
      'High-throughput Bulk SMS & DLT-compliant OTPs, official WhatsApp Business API, verified RCS messaging, and cloud IVR telephony.',
    startingPrice: 25000,
    active: true,
    sortOrder: 6,
  },
  {
    id: 'svc_ai_automation',
    title: 'Artificial Intelligence & Automation',
    category: 'specialized',
    categoryLabel: '07 · AI & Automation',
    summary:
      'Intelligent conversational chatbots, custom machine learning models, and Robotic Process Automation (RPA) workflows.',
    startingPrice: 95000,
    active: true,
    sortOrder: 7,
  },
  {
    id: 'svc_digital_marketing',
    title: 'Strategic Digital Marketing & Branding',
    category: 'growth',
    categoryLabel: '08 · Digital Growth',
    summary:
      'Data-driven SEO, Google Ads, Meta Ads campaigns, brand positioning, and conversion-focused lead generation.',
    startingPrice: 20000,
    active: true,
    sortOrder: 8,
  },
  {
    id: 'svc_robotics_iot',
    title: 'Robotics & Smart IoT Solutions',
    category: 'specialized',
    categoryLabel: '09 · Specialized Tech',
    summary:
      'Robotics-based engineering projects, smart sensor telemetry, and embedded IoT automation systems.',
    startingPrice: 110000,
    active: true,
    sortOrder: 9,
  },
  {
    id: 'svc_edtech',
    title: 'Ed-Tech & E-Learning Platforms',
    category: 'specialized',
    categoryLabel: '10 · Education',
    summary:
      'Learning Management Systems (LMS), virtual classrooms, smart campus tools, and interactive assessment platforms.',
    startingPrice: 80000,
    active: true,
    sortOrder: 10,
  },
  {
    id: 'svc_healthcare',
    title: 'Healthcare Technology Solutions',
    category: 'specialized',
    categoryLabel: '11 · Healthcare',
    summary:
      'Hospital Information Management Systems (HIMS), telemedicine platforms, and digital patient engagement portals.',
    startingPrice: 125000,
    active: true,
    sortOrder: 11,
  },
  {
    id: 'svc_cybersecurity',
    title: 'Cybersecurity & Data Protection',
    category: 'engineering',
    categoryLabel: '12 · Security',
    summary:
      'Comprehensive security audits, end-to-end encryption architecture, access governance, and regulatory compliance readiness.',
    startingPrice: 55000,
    active: true,
    sortOrder: 12,
  },
];

export interface IndustrySector {
  id: number;
  sector:
    | 'finance-enterprise'
    | 'tech-mobility'
    | 'commerce-hospitality'
    | 'health-education'
    | 'specialized';
  sectorLabel: string;
  title: string;
  description: string;
}

export const INDUSTRIES_CATALOG: IndustrySector[] = [
  { id: 1, sector: 'finance-enterprise', sectorLabel: 'Finance & Enterprise', title: 'FinTech & Digital Payment Solutions', description: 'UPI integration, custom digital wallets, QR payment systems, secure payment gateways, and automated transaction platforms.' },
  { id: 2, sector: 'tech-mobility', sectorLabel: 'Tech, IoT & Mobility', title: 'Startups & Entrepreneurs', description: 'MVP development, scalable SaaS products, and end-to-end technical consulting.' },
  { id: 3, sector: 'tech-mobility', sectorLabel: 'Tech, IoT & Mobility', title: 'Custom R&D & Innovative Concept Projects', description: 'Transforming unique ideas, custom prototypes, patent-worthy tech concepts, and tailor-made solutions from scratch into market-ready products.' },
  { id: 4, sector: 'finance-enterprise', sectorLabel: 'Finance & Enterprise', title: 'Corporate Enterprises', description: 'Custom ERP, CRM platforms, and intelligent workflows and automation.' },
  { id: 5, sector: 'tech-mobility', sectorLabel: 'Tech, IoT & Mobility', title: 'GPS, Geofencing & Location-Based Solutions', description: 'Real-time vehicle tracking, live delivery tracking apps, geofencing alerts, and GIS mapping systems.' },
  { id: 6, sector: 'commerce-hospitality', sectorLabel: 'Commerce & Hospitality', title: 'E-Commerce & Retail', description: 'Custom online storefronts, payment gateway integration, and omni-channel digital marketing.' },
  { id: 7, sector: 'health-education', sectorLabel: 'Health & Education', title: 'Healthcare & Clinics', description: 'Digital health platforms, telemedicine apps, and hospital management systems (HIMS).' },
  { id: 8, sector: 'commerce-hospitality', sectorLabel: 'Commerce & Hospitality', title: 'Service-Based Businesses', description: 'Online booking portals, business messaging API automation, and lead-generation systems.' },
  { id: 9, sector: 'health-education', sectorLabel: 'Health & Education', title: 'Education & Ed-Tech Institutions', description: 'Learning Management Systems (LMS), virtual classrooms, and smart campus tools.' },
  { id: 10, sector: 'tech-mobility', sectorLabel: 'Tech, IoT & Mobility', title: 'Manufacturing & Industrial Automation', description: 'Smart IoT monitoring, robotics integration, and supply chain software.' },
  { id: 11, sector: 'commerce-hospitality', sectorLabel: 'Commerce & Hospitality', title: 'Real Estate & Construction', description: 'Property listing portals, CRM lead tracking, and project management apps.' },
  { id: 12, sector: 'specialized', sectorLabel: 'Community & Specialized', title: 'Media, Entertainment & Events', description: 'Event ticketing platforms, streaming apps, and promotional marketing campaigns.' },
  { id: 13, sector: 'commerce-hospitality', sectorLabel: 'Commerce & Hospitality', title: 'Hotel, Resort & Hospitality Management', description: 'Hotel booking engines, Property Management Systems (PMS), room check-in/check-out software, and automated guest messaging.' },
  { id: 14, sector: 'specialized', sectorLabel: 'Community & Specialized', title: 'Non-Profit Organizations & NGOs', description: 'Donor management portals, crowdfunding platforms, and community outreach tools.' },
  { id: 15, sector: 'finance-enterprise', sectorLabel: 'Finance & Enterprise', title: 'Banking, NBFC & Insurance', description: 'Digital KYC onboarding, loan management portals, and automated SMS/RCS alerts.' },
  { id: 16, sector: 'tech-mobility', sectorLabel: 'Tech, IoT & Mobility', title: 'Automotive & EV Sector', description: 'Dealer management systems (DMS), service booking apps, and connected vehicle dashboards.' },
  { id: 17, sector: 'tech-mobility', sectorLabel: 'Tech, IoT & Mobility', title: 'Logistics, Transportation & Fleet Management', description: 'Real-time fleet telematics, delivery route optimization, and warehouse software.' },
  { id: 18, sector: 'tech-mobility', sectorLabel: 'Tech, IoT & Mobility', title: 'Biometric, Facial Recognition & Access Control Systems', description: 'Fingerprint and AI facial recognition attendance systems, smart door access, and automated payroll integration.' },
  { id: 19, sector: 'specialized', sectorLabel: 'Community & Specialized', title: 'Agriculture & Agri-Tech', description: 'Smart farming IoT sensors, supply chain marketplaces, and farm management tools.' },
  { id: 20, sector: 'health-education', sectorLabel: 'Health & Education', title: 'Pharmaceuticals & Biotech', description: 'Inventory compliance tracking, clinical data software, and medical rep CRM apps.' },
  { id: 21, sector: 'commerce-hospitality', sectorLabel: 'Commerce & Hospitality', title: 'Restaurant, Café & Cloud Kitchen Management', description: 'Restaurant POS billing software, QR digital menu cards, online food ordering apps, and table reservation systems.' },
  { id: 22, sector: 'commerce-hospitality', sectorLabel: 'Commerce & Hospitality', title: 'Fitness, Wellness & Beauty', description: 'Salon/gym appointment apps, membership management, and automated appointment reminders.' },
  { id: 23, sector: 'finance-enterprise', sectorLabel: 'Finance & Enterprise', title: 'Legal & Consulting Firms', description: 'Case management software, secure document vaults, and client billing portals.' },
  { id: 24, sector: 'specialized', sectorLabel: 'Community & Specialized', title: 'Energy, Utilities & Renewables', description: 'Smart grid monitoring, solar tracking dashboards, and automated billing systems.' },
  { id: 25, sector: 'tech-mobility', sectorLabel: 'Tech, IoT & Mobility', title: 'Telecommunications', description: 'Customer self-care apps, IVR/cloud telephony platforms, and automated billing workflows.' },
  { id: 26, sector: 'commerce-hospitality', sectorLabel: 'Commerce & Hospitality', title: 'Textiles, Apparel & Fashion', description: 'B2B wholesale portals, inventory tracking, and D2C brand marketing.' },
  { id: 27, sector: 'specialized', sectorLabel: 'Community & Specialized', title: 'Sports & Recreation', description: 'Academy management software, tournament scheduling apps, and fan engagement platforms.' },
  { id: 28, sector: 'specialized', sectorLabel: 'Community & Specialized', title: 'Matrimony & Community Portals', description: 'Custom matchmaking apps, marriage bureau websites, and community networking platforms.' },
  { id: 29, sector: 'finance-enterprise', sectorLabel: 'Finance & Enterprise', title: 'Jewellery, Gold & Chit Fund Software', description: 'Jewellery shop billing, gold saving scheme apps, and chit fund/pawn accounting software.' },
  { id: 30, sector: 'finance-enterprise', sectorLabel: 'Finance & Enterprise', title: 'HR, Recruitment & Workforce Management', description: 'HRMS platforms, automated payroll software, job portals, and employee attendance apps.' },
];

export const PROCESS_STAGES = [
  { num: '01', title: 'Discovery & Requirement Analysis', description: 'Understanding business goals, target audience, technical needs, and project scope to build a clear roadmap.' },
  { num: '02', title: 'Strategy & Solution Architecture', description: 'Selecting the right technology stack, designing scalable system architecture, and planning project milestones.' },
  { num: '03', title: 'UI/UX Design & Prototyping', description: 'Creating intuitive wireframes, interactive prototypes, and modern user interfaces focused on seamless user experience.' },
  { num: '04', title: 'Agile Development & Integration', description: 'Writing clean, secure code and integrating APIs, databases, payment gateways, or third-party tools with regular progress updates.' },
  { num: '05', title: 'Quality Assurance & Security Testing', description: 'Conducting rigorous performance, compatibility, bug-free, and cybersecurity checks before final release.' },
  { num: '06', title: 'Deployment & Long-Term Support', description: 'Launching smoothly on cloud or app stores, providing team training, and offering continuous maintenance, updates, and 24/7 technical support.' },
  { num: '07', title: 'Development & Customization', description: 'Building tailored solutions to match unique business needs with flexible and scalable technology.' },
  { num: '08', title: 'Integration with Modern Technologies', description: 'Leveraging AI, cloud, IoT, and advanced tools to create smarter and more connected solutions.' },
];

export const DEFAULT_PORTFOLIO: PortfolioItem[] = [
  {
    id: 'port_fintech_ledger',
    title: 'Multi-Rail UPI & Treasury Reconciliation Platform',
    clientName: 'VervePay Financial Services',
    sector: 'FinTech & Digital Payments',
    metricLabel: '99.98% Settlement Accuracy · 4.2s Reconciliation',
    summary: 'Built a real-time payment operations hub integrating Razorpay, Cashfree, and automated GST settlement exports for enterprise merchants.',
    imageUrl: fintechImg,
    published: true,
  },
  {
    id: 'port_clinic_hims',
    title: 'Multi-Branch Hospital HIMS & WhatsApp Appointment Engine',
    clientName: 'Nurture Care Multispeciality Clinics',
    sector: 'Healthcare & Telemedicine',
    metricLabel: '-42% Patient No-Shows in 90 Days',
    summary: 'Deployed an end-to-end patient scheduling, electronic medical records, and automated WhatsApp Business API reminder system across 6 clinics.',
    imageUrl: healthtechImg,
    published: true,
  },
  {
    id: 'port_campus_lms',
    title: 'Hybrid Ed-Tech LMS & Live Cohort Portal',
    clientName: 'Apex Engineering Academy',
    sector: 'Education & Ed-Tech',
    metricLabel: '18,400 Active Learners · 94% Completion Rate',
    summary: 'Engineered a multi-tenant learning portal with live video classrooms, automated fee receipts, and mobile assessment apps.',
    imageUrl: heroArchImg,
    published: true,
  },
];

export const DEFAULT_TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'test_verve',
    clientName: 'Rajeshwar Kulkarni',
    role: 'Chief Operating Officer',
    organization: 'VervePay Financial Services',
    quote:
      'Future Fusion Info Tech replaced three disconnected spreadsheets and manual billing scripts with one unified treasury and quotation platform.',
    outcome: 'Cut monthly invoicing turnaround from 4 days to 2 hours',
    rating: 5,
    published: true,
  },
  {
    id: 'test_nurture',
    clientName: 'Dr. Meenakshi Sundaram',
    role: 'Medical Director',
    organization: 'Nurture Care Clinics',
    quote:
      'Their engineering team understood clinical workflows from day one and delivered our HIMS portal plus WhatsApp reminders ahead of schedule.',
    outcome: '42% reduction in missed outpatient appointments',
    rating: 5,
    published: true,
  },
  {
    id: 'test_apex',
    clientName: 'Karthik Subramanian',
    role: 'Founder',
    organization: 'Apex Engineering Academy',
    quote:
      'Having real-time visibility into quotations, milestone advances, and build progress inside the client portal gave our leadership total clarity.',
    outcome: 'Scaled cleanly to 18,400+ concurrent student enrollments',
    rating: 5,
    published: true,
  },
];

export const DEFAULT_BLOGS: BlogPost[] = [
  {
    id: 'blog_whatsapp_automation',
    title: 'How WhatsApp Business API & DLT SMS Cut Lead Response Time Under 90 Seconds',
    slug: 'whatsapp-business-api-lead-automation',
    category: 'Omnichannel Communication',
    summary: 'Connecting website enquiry forms directly to CRM pipelines and automated WhatsApp confirmations eliminates lead leakage.',
    content:
      'Modern B2B buyers expect immediate confirmation when submitting a project enquiry. By routing every web enquiry straight into a structured CRM pipeline and triggering instant WhatsApp Business API acknowledgements, organizations convert up to 3x more qualified prospects into scheduled discovery calls.',
    author: 'Future Fusion Engineering Desk',
    published: true,
    publishedAt: '2026-11-18',
  },
  {
    id: 'blog_gst_billing_architecture',
    title: 'Designing Automated GST Quotation-to-Advance Billing Workflows for Indian SaaS Agencies',
    slug: 'automated-gst-quotation-advance-billing',
    category: 'Enterprise ERP',
    summary: 'How transparent 40% advance milestone links and automatic CGST/SGST calculation accelerate project kickoffs.',
    content:
      'When customers receive an interactive quotation online, approve scope in one click, and complete their 40% advance through Razorpay, Cashfree, or PhonePe PG, project mobilization moves from weeks of email back-and-forth to same-day kickoff.',
    author: 'Future Fusion Product Team',
    published: true,
    publishedAt: '2026-11-05',
  },
];

export const DEFAULT_JOB_POSTS: JobPost[] = [
  {
    id: 'job_mobile_dev',
    title: 'Mobile App Developer',
    department: 'Mobile Engineering',
    employmentType: 'Full-Time',
    location: 'Bengaluru / Hybrid',
    experience: '2–5 Years',
    description: 'React Native, TypeScript, and cross-platform Android & iOS application development.',
    status: 'Open',
  },
  {
    id: 'job_fullstack_dev',
    title: 'Full Stack Developer',
    department: 'Platform Engineering',
    employmentType: 'Full-Time',
    location: 'Bengaluru / Remote',
    experience: '2–4 Years',
    description: 'React, TypeScript, Node.js, scalable APIs, and multi-tenant database architecture.',
    status: 'Open',
  },
  {
    id: 'job_frontend_dev',
    title: 'Frontend Developer',
    department: 'UI/UX Engineering',
    employmentType: 'Full-Time',
    location: 'Chennai / Hybrid',
    experience: '1–3 Years',
    description: 'Modern, responsive, accessible web applications and interactive user interfaces.',
    status: 'Open',
  },
  {
    id: 'job_backend_dev',
    title: 'Backend Developer',
    department: 'Cloud & APIs',
    employmentType: 'Full-Time',
    location: 'Bengaluru / Hybrid',
    experience: '2–5 Years',
    description: 'Server-side development, third-party API integration, cloud workflows, and databases.',
    status: 'Upcoming',
  },
  {
    id: 'job_qa_tester',
    title: 'Software Tester',
    department: 'Quality Assurance',
    employmentType: 'Full-Time',
    location: 'Chennai / Hybrid',
    experience: '1–3 Years',
    description: 'Application testing, quality assurance, compatibility checks, and test documentation.',
    status: 'Upcoming',
  },
  {
    id: 'job_bde',
    title: 'Business Development Executive',
    department: 'Growth & Partnerships',
    employmentType: 'Full-Time',
    location: 'Bengaluru / Field',
    experience: '1–4 Years',
    description: 'Client engagement, strategic partnerships, and multi-industry business growth.',
    status: 'Open',
  },
];
