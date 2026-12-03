import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../../lib/firebase';
import { createRecord, removeRecord, updateRecord, logAudit } from '../../lib/firestoreService';
import { DEFAULT_CMS_SETTINGS } from '../../lib/defaultCatalog';
import {
  BlogPost,
  CmsSetting,
  PortfolioItem,
  ServiceItem,
  TestimonialItem,
  clampStr,
} from '../../types/domain';

interface AdminCmsTabProps {
  cmsSettings: Record<string, CmsSetting>;
  services: ServiceItem[];
  portfolio: PortfolioItem[];
  testimonials: TestimonialItem[];
  blogs: BlogPost[];
  actorUid: string;
  actorEmail: string;
  actorRole: string;
}

type CmsSubTab = 'sections' | 'services' | 'portfolio' | 'testimonials' | 'blogs';

export const AdminCmsTab: React.FC<AdminCmsTabProps> = ({
  cmsSettings,
  services,
  portfolio,
  testimonials,
  blogs,
  actorUid,
  actorEmail,
  actorRole,
}) => {
  const [subTab, setSubTab] = useState<CmsSubTab>('sections');
  const [saving, setSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const mergedHome = { ...DEFAULT_CMS_SETTINGS.home, ...cmsSettings.home };
  const mergedAbout = { ...DEFAULT_CMS_SETTINGS.about, ...cmsSettings.about };
  const mergedContact = { ...DEFAULT_CMS_SETTINGS.contact, ...cmsSettings.contact };
  const mergedSeo = { ...DEFAULT_CMS_SETTINGS.seo, ...cmsSettings.seo };
  const mergedCareers = { ...DEFAULT_CMS_SETTINGS.careers, ...cmsSettings.careers };

  const [homeForm, setHomeForm] = useState(mergedHome);
  const [aboutForm, setAboutForm] = useState(mergedAbout);
  const [contactForm, setContactForm] = useState(mergedContact);
  const [seoForm, setSeoForm] = useState(mergedSeo);
  const [careersForm, setCareersForm] = useState(mergedCareers);

  // Add Service state
  const [newSvc, setNewSvc] = useState({
    title: '',
    category: 'engineering' as ServiceItem['category'],
    categoryLabel: 'Engineering',
    summary: '',
    startingPrice: 45000,
  });

  // Add Portfolio state
  const [newPort, setNewPort] = useState({
    title: '',
    clientName: '',
    sector: '',
    metricLabel: '',
    summary: '',
  });

  // Add Testimonial state
  const [newTest, setNewTest] = useState({
    clientName: '',
    role: '',
    organization: '',
    quote: '',
    outcome: '',
    rating: 5,
  });

  // Add Blog state
  const [newBlog, setNewBlog] = useState({
    title: '',
    category: 'Digital Transformation',
    summary: '',
    content: '',
    author: 'Future Fusion Engineering Desk',
  });

  async function saveCmsSection(
    sectionKey: 'home' | 'about' | 'contact' | 'seo' | 'careers',
    payload: Partial<CmsSetting>
  ) {
    setSaving(true);
    setFeedbackMsg('');
    try {
      await setDoc(doc(db, 'cmsSettings', sectionKey), {
        ...payload,
        sectionKey,
        updatedAt: serverTimestamp(),
      });
      await logAudit(actorUid, actorEmail, actorRole, 'CMS_UPDATE', 'cmsSettings', sectionKey, `Updated ${sectionKey} CMS content`);
      setFeedbackMsg(`Saved ${sectionKey.toUpperCase()} content live to website.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `cmsSettings/${sectionKey}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddService(e: React.FormEvent) {
    e.preventDefault();
    if (!newSvc.title.trim()) return;
    setSaving(true);
    await createRecord(
      'services',
      'svc',
      {
        title: clampStr(newSvc.title, 140),
        category: newSvc.category,
        categoryLabel: clampStr(newSvc.categoryLabel, 80),
        summary: clampStr(newSvc.summary || 'Custom enterprise technology solution.', 600),
        startingPrice: Number(newSvc.startingPrice || 0),
        active: true,
        sortOrder: services.length + 1,
      },
      false
    );
    await logAudit(actorUid, actorEmail, actorRole, 'CREATE_SERVICE', 'services', newSvc.title, `Added service ${newSvc.title}`);
    setNewSvc({ title: '', category: 'engineering', categoryLabel: 'Engineering', summary: '', startingPrice: 45000 });
    setSaving(false);
    setFeedbackMsg('Service published to website.');
  }

  async function handleAddPortfolio(e: React.FormEvent) {
    e.preventDefault();
    if (!newPort.title.trim()) return;
    setSaving(true);
    await createRecord(
      'portfolio',
      'port',
      {
        title: clampStr(newPort.title, 160),
        clientName: clampStr(newPort.clientName, 120),
        sector: clampStr(newPort.sector, 100),
        metricLabel: clampStr(newPort.metricLabel, 120),
        summary: clampStr(newPort.summary, 800),
        imageUrl: '',
        published: true,
      },
      false
    );
    setNewPort({ title: '', clientName: '', sector: '', metricLabel: '', summary: '' });
    setSaving(false);
    setFeedbackMsg('Portfolio case study published.');
  }

  async function handleAddTestimonial(e: React.FormEvent) {
    e.preventDefault();
    if (!newTest.clientName.trim()) return;
    setSaving(true);
    await createRecord(
      'testimonials',
      'test',
      {
        clientName: clampStr(newTest.clientName, 120),
        role: clampStr(newTest.role, 120),
        organization: clampStr(newTest.organization, 140),
        quote: clampStr(newTest.quote, 800),
        outcome: clampStr(newTest.outcome, 200),
        rating: Number(newTest.rating || 5),
        published: true,
      },
      false
    );
    setNewTest({ clientName: '', role: '', organization: '', quote: '', outcome: '', rating: 5 });
    setSaving(false);
    setFeedbackMsg('Testimonial published.');
  }

  async function handleAddBlog(e: React.FormEvent) {
    e.preventDefault();
    if (!newBlog.title.trim()) return;
    setSaving(true);
    const slug = newBlog.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 180);
    await createRecord(
      'blogs',
      'blog',
      {
        title: clampStr(newBlog.title, 180),
        slug: slug || 'post',
        category: clampStr(newBlog.category, 80),
        summary: clampStr(newBlog.summary, 500),
        content: clampStr(newBlog.content, 8000),
        author: clampStr(newBlog.author, 120),
        published: true,
        publishedAt: new Date().toISOString().slice(0, 10),
      },
      false
    );
    setNewBlog({ title: '', category: 'Digital Transformation', summary: '', content: '', author: 'Future Fusion Engineering Desk' });
    setSaving(false);
    setFeedbackMsg('Blog article published.');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              ['sections', 'Pages & SEO'],
              ['services', `Services (${services.length})`],
              ['portfolio', `Portfolio (${portfolio.length})`],
              ['testimonials', `Testimonials (${testimonials.length})`],
              ['blogs', `Blogs (${blogs.length})`],
            ] as [CmsSubTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                subTab === id ? 'bg-white text-[#0B3D91] shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {feedbackMsg && (
          <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg">
            {feedbackMsg}
          </div>
        )}
      </div>

      {subTab === 'sections' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Home Page CMS */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Home Page Content</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Hero Headline</label>
              <input
                type="text"
                value={homeForm.headline || ''}
                onChange={(e) => setHomeForm({ ...homeForm, headline: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Hero Description</label>
              <textarea
                rows={3}
                value={homeForm.subheadline || ''}
                onChange={(e) => setHomeForm({ ...homeForm, subheadline: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Our Mission</label>
              <textarea
                rows={2}
                value={homeForm.mission || ''}
                onChange={(e) => setHomeForm({ ...homeForm, mission: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Our Vision</label>
              <textarea
                rows={2}
                value={homeForm.vision || ''}
                onChange={(e) => setHomeForm({ ...homeForm, vision: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => saveCmsSection('home', homeForm)}
              className="px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]"
            >
              Save Home Page
            </button>
          </div>

          {/* Contact & SEO CMS */}
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="text-base font-bold text-slate-900">Contact Information</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Primary Email</label>
                  <input
                    type="email"
                    value={contactForm.email || ''}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Support Email</label>
                  <input
                    type="email"
                    value={contactForm.supportEmail || ''}
                    onChange={(e) => setContactForm({ ...contactForm, supportEmail: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Phone / WhatsApp</label>
                  <input
                    type="text"
                    value={contactForm.phone || ''}
                    onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Office Hubs</label>
                  <input
                    type="text"
                    value={contactForm.address || ''}
                    onChange={(e) => setContactForm({ ...contactForm, address: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveCmsSection('contact', contactForm)}
                className="px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]"
              >
                Save Contact Info
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="text-base font-bold text-slate-900">SEO Settings</h3>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Meta Title</label>
                <input
                  type="text"
                  value={seoForm.seoTitle || ''}
                  onChange={(e) => setSeoForm({ ...seoForm, seoTitle: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Meta Description</label>
                <textarea
                  rows={2}
                  value={seoForm.seoDescription || ''}
                  onChange={(e) => setSeoForm({ ...seoForm, seoDescription: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveCmsSection('seo', seoForm)}
                className="px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]"
              >
                Save SEO Settings
              </button>
            </div>
          </div>

          {/* About & Career Page CMS */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">About Us Page</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">About Headline</label>
              <input
                type="text"
                value={aboutForm.headline || ''}
                onChange={(e) => setAboutForm({ ...aboutForm, headline: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">About Lead Narrative</label>
              <textarea
                rows={3}
                value={aboutForm.subheadline || ''}
                onChange={(e) => setAboutForm({ ...aboutForm, subheadline: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => saveCmsSection('about', aboutForm)}
              className="px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]"
            >
              Save About Us
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Career Page Banner</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Careers Headline</label>
              <input
                type="text"
                value={careersForm.headline || ''}
                onChange={(e) => setCareersForm({ ...careersForm, headline: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Careers Intro</label>
              <textarea
                rows={3}
                value={careersForm.subheadline || ''}
                onChange={(e) => setCareersForm({ ...careersForm, subheadline: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => saveCmsSection('careers', careersForm)}
              className="px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]"
            >
              Save Careers Page
            </button>
          </div>
        </div>
      )}

      {subTab === 'services' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddService} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit">
            <h3 className="text-base font-bold text-slate-900">Add Service Line</h3>
            <input
              type="text"
              required
              placeholder="Service Title"
              value={newSvc.title}
              onChange={(e) => setNewSvc({ ...newSvc, title: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={newSvc.category}
              onChange={(e) => setNewSvc({ ...newSvc, category: e.target.value as ServiceItem['category'] })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              <option value="engineering">Software &amp; Cloud</option>
              <option value="growth">Communication &amp; Marketing</option>
              <option value="specialized">AI, IoT &amp; Vertical Platforms</option>
            </select>
            <input
              type="text"
              placeholder="Category Label (e.g. Cloud Engineering)"
              value={newSvc.categoryLabel}
              onChange={(e) => setNewSvc({ ...newSvc, categoryLabel: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="number"
              placeholder="Starting Price (INR)"
              value={newSvc.startingPrice}
              onChange={(e) => setNewSvc({ ...newSvc, startingPrice: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <textarea
              rows={3}
              required
              placeholder="Service Summary"
              value={newSvc.summary}
              onChange={(e) => setNewSvc({ ...newSvc, summary: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              disabled={saving}
              className="w-full px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]"
            >
              Add Service
            </button>
          </form>

          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 font-bold text-sm text-slate-900">
              Published Services ({services.length})
            </div>
            <div className="divide-y divide-slate-200">
              {services.map((s) => (
                <div key={s.id} className="p-4 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-500">{s.categoryLabel}</div>
                    <div className="text-sm font-bold text-slate-900">{s.title}</div>
                    <p className="text-xs text-slate-600 mt-1">{s.summary}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateRecord('services', s.id, { active: !s.active })}
                      className={`px-2.5 py-1 text-xs font-semibold rounded border ${
                        s.active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {s.active ? 'Visible' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRecord('services', s.id)}
                      className="px-2.5 py-1 text-xs font-semibold text-red-700 border border-red-200 rounded hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'portfolio' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddPortfolio} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit">
            <h3 className="text-base font-bold text-slate-900">Add Portfolio Case Study</h3>
            <input
              type="text"
              required
              placeholder="Project Title"
              value={newPort.title}
              onChange={(e) => setNewPort({ ...newPort, title: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Client Name"
              value={newPort.clientName}
              onChange={(e) => setNewPort({ ...newPort, clientName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Industry Sector"
              value={newPort.sector}
              onChange={(e) => setNewPort({ ...newPort, sector: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Measurable Outcome (e.g. +140% Leads)"
              value={newPort.metricLabel}
              onChange={(e) => setNewPort({ ...newPort, metricLabel: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <textarea
              rows={3}
              required
              placeholder="Case Study Summary"
              value={newPort.summary}
              onChange={(e) => setNewPort({ ...newPort, summary: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button type="submit" disabled={saving} className="w-full px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg">
              Publish Case Study
            </button>
          </form>
          <div className="lg:col-span-2 space-y-3">
            {portfolio.map((p) => (
              <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-5 flex justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">{p.sector} · {p.clientName}</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">{p.title}</div>
                  <div className="text-xs font-semibold text-[#0B3D91] mt-1">{p.metricLabel}</div>
                  <p className="text-xs text-slate-600 mt-1">{p.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeRecord('portfolio', p.id)}
                  className="px-2.5 py-1 h-fit text-xs font-semibold text-red-700 border border-red-200 rounded hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'testimonials' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddTestimonial} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit">
            <h3 className="text-base font-bold text-slate-900">Add Client Testimonial</h3>
            <input
              type="text"
              required
              placeholder="Client Full Name"
              value={newTest.clientName}
              onChange={(e) => setNewTest({ ...newTest, clientName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Designation / Role"
              value={newTest.role}
              onChange={(e) => setNewTest({ ...newTest, role: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Organization"
              value={newTest.organization}
              onChange={(e) => setNewTest({ ...newTest, organization: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              placeholder="Concrete Outcome"
              value={newTest.outcome}
              onChange={(e) => setNewTest({ ...newTest, outcome: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <textarea
              rows={3}
              required
              placeholder="Testimonial Quote"
              value={newTest.quote}
              onChange={(e) => setNewTest({ ...newTest, quote: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button type="submit" disabled={saving} className="w-full px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg">
              Publish Testimonial
            </button>
          </form>
          <div className="lg:col-span-2 space-y-3">
            {testimonials.map((t) => (
              <div key={t.id} className="bg-white border border-slate-200 rounded-xl p-5 flex justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-slate-900">{t.clientName} · {t.role}, {t.organization}</div>
                  <p className="text-xs text-slate-600 mt-1">“{t.quote}”</p>
                  {t.outcome && <div className="text-xs font-semibold text-emerald-700 mt-1">{t.outcome}</div>}
                </div>
                <button
                  type="button"
                  onClick={() => removeRecord('testimonials', t.id)}
                  className="px-2.5 py-1 h-fit text-xs font-semibold text-red-700 border border-red-200 rounded hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'blogs' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddBlog} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit">
            <h3 className="text-base font-bold text-slate-900">Publish Blog Post</h3>
            <input
              type="text"
              required
              placeholder="Article Title"
              value={newBlog.title}
              onChange={(e) => setNewBlog({ ...newBlog, title: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Category"
              value={newBlog.category}
              onChange={(e) => setNewBlog({ ...newBlog, category: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Summary"
              value={newBlog.summary}
              onChange={(e) => setNewBlog({ ...newBlog, summary: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <textarea
              rows={4}
              required
              placeholder="Full Article Content"
              value={newBlog.content}
              onChange={(e) => setNewBlog({ ...newBlog, content: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button type="submit" disabled={saving} className="w-full px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg">
              Publish Article
            </button>
          </form>
          <div className="lg:col-span-2 space-y-3">
            {blogs.map((b) => (
              <div key={b.id} className="bg-white border border-slate-200 rounded-xl p-5 flex justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">{b.category} · {b.publishedAt || 'Draft'}</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">{b.title}</div>
                  <p className="text-xs text-slate-600 mt-1">{b.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeRecord('blogs', b.id)}
                  className="px-2.5 py-1 h-fit text-xs font-semibold text-red-700 border border-red-200 rounded hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
