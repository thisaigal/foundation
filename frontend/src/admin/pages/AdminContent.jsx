import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  BANNER_POSTERS,
  DEFAULT_ANNUAL_REPORTS,
  DEFAULT_PARTNER_NETWORK,
  DEFAULT_POLICIES,
  DEFAULT_VISION_MISSION,
  URGENT_DONATION_REQUIREMENTS
} from '../../data/platformData';
import { sanitizeImageUrl, sanitizeNavigationLink } from '../../utils/security';
import { supabaseDataService } from '../../services/supabaseDataService';
import ImageInput from '../components/ImageInput';
import { AdminImpactContent } from './AdminModules';

const CARD_SECTIONS = [
  {
    key: 'institutions',
    label: 'Institution cards',
    usage: 'Displayed in "Our Institutions" on the Homepage and /institutions.',
    imageKey: 'heroImageUrl',
    fallbackImage: '/images/nature/forest-background.jpg',
    descriptionKey: 'tagline',
    nameKey: 'name'
  },
  {
    key: 'programmes',
    label: 'Programme cards',
    usage: 'Displayed in "Core Humanitarian Programmes" on the Homepage and /programmes.',
    imageKey: 'heroImageUrl',
    fallbackImage: '/images/community/community-food-support.jpg',
    descriptionKey: 'shortDescription',
    nameKey: 'title'
  },
  {
    key: 'campaigns',
    label: 'Campaign cards',
    usage: 'Displayed in Featured Campaign on the Homepage and /campaigns.',
    imageKey: 'imageUrl',
    fallbackImage: '/images/thisaigal/thisaigal_community_outreach2.jpeg',
    descriptionKey: 'summary',
    nameKey: 'title'
  },
  {
    key: 'news',
    label: 'News cards',
    usage: 'Displayed in "Latest News & Events" on the Homepage and /news.',
    imageKey: 'imageUrl',
    fallbackImage: '/images/volunteering/volunteers-helping.jpg',
    descriptionKey: 'summary',
    nameKey: 'title'
  },
  {
    key: 'activities',
    label: 'Activity cards',
    usage: 'Displayed in "Our activities" on /activities.',
    imageKey: 'imageUrl',
    fallbackImage: '/images/thisaigal/thisaigal_community_outreach2.jpeg',
    descriptionKey: 'description',
    nameKey: 'title'
  }
];

const CTA_LINK_PRESETS = [
  { label: 'Donate (General)', value: '/donate' },
  { label: 'Donate — Monsoon Shelter Campaign', value: '/donate?campaign=1' },
  { label: 'Donate — School Kits Campaign', value: '/donate?campaign=2' },
  { label: 'All Campaigns', value: '/campaigns' },
  { label: 'Help Requests', value: '/help-requests' },
  { label: 'Request Assistance', value: '/request-assistance' },
  { label: 'Become a Volunteer', value: '/get-involved/volunteer' },
  { label: 'Our Institutions', value: '/institutions' },
  { label: 'Our Programmes', value: '/programmes' }
];

const EMPTY_POSTER = {
  id: '',
  eyebrow: 'Featured Initiative',
  title: '',
  description: '',
  location: 'Villuppuram, Tamil Nadu',
  urgentNote: 'Help close the remaining goal',
  ctaText: 'Support Campaign',
  ctaLink: '/donate',
  imageUrl: '/images/thisaigal/thisaigal_community_outreach2.jpeg',
  active: true
};

const EMPTY_URGENT_CARD = {
  id: '',
  eyebrow: 'Urgent need',
  title: '',
  summary: '',
  goalAmount: 100000,
  raisedAmount: 0,
  imageUrl: '/images/thisaigal/thisaigal_community_outreach2.jpeg',
  link: '/donate',
  active: true
};

const EMPTY_PARTNER_ITEM = {
  id: '',
  name: '',
  category: '',
  url: ''
};

const EMPTY_ANNUAL_REPORT = {
  id: '',
  fiscalYear: '',
  title: '',
  summary: '',
  documentUrl: ''
};

const VALID_TABS = new Set([
  'posters',
  'banner',
  'vision',
  'urgent',
  'partners',
  'annual_reports',
  'policies',
  'impact',
  'institutions',
  'programmes',
  'campaigns',
  'news',
  'activities'
]);

const POLICY_KEYS = [
  { key: 'privacy-policy', label: 'Privacy Policy' },
  { key: 'terms', label: 'Terms & Conditions' },
  { key: 'donation-policy', label: 'Donation & Refund Policy' },
  { key: 'child-safeguarding', label: 'Child Safeguarding Policy' },
  { key: 'accessibility', label: 'Accessibility Statement' }
];

function Field({ label, ...props }) {
  return (
    <label className="form-label small fw-semibold mb-2 w-100">
      {label}
      <input className="form-control mt-1" {...props} />
    </label>
  );
}

const makeSlug = (text) => String(text || '')
  .trim()
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '') || `item-${Date.now()}`;

export default function AdminContent({ initialTab = 'posters' }) {
  const auth = useAuth();
  const resolvedInitialTab = (() => {
    try {
      const tabParam = new URLSearchParams(window.location.search).get('tab');
      if (tabParam && VALID_TABS.has(tabParam)) {
        return tabParam;
      }
    } catch {
      // ignore URL parsing errors
    }
    return initialTab;
  })();
  const [active, setActive] = useState(resolvedInitialTab);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      const tabParam = new URLSearchParams(window.location.search).get('tab');
      if (tabParam && VALID_TABS.has(tabParam)) {
        setActive(tabParam);
        return;
      }
    } catch {
      // ignore URL parsing errors
    }
    setActive(initialTab);
  }, [initialTab]);
  const section = CARD_SECTIONS.find((item) => item.key === active);
  const items = section ? auth[section.key] : [];
  const [draft, setDraft] = useState(null);
  const [posterDraft, setPosterDraft] = useState(null);
  const [urgentDraft, setUrgentDraft] = useState(null);
  const [partnerDraft, setPartnerDraft] = useState(null);
  const [annualReportDraft, setAnnualReportDraft] = useState(null);
  const [visionDraft, setVisionDraft] = useState(null);
  const [valueDraft, setValueDraft] = useState({ id: '', title: '', desc: '' });
  const [selectedPolicyKey, setSelectedPolicyKey] = useState('privacy-policy');
  const [policyDraft, setPolicyDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [rotationSeconds, setRotationSeconds] = useState(auth.homeBanner?.rotationSeconds || 3);
  const [autoRotate, setAutoRotate] = useState(auth.homeBanner?.autoRotate !== false);

  const orderedPosters = [...(auth.bannerPosters || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const urgentCards = auth.urgentDonations || [];
  const partnerItems = auth.partnerNetwork || [];
  const annualReportItems = auth.annualReports || [];
  const currentVisionMission = { ...DEFAULT_VISION_MISSION, ...(auth.visionMission || {}) };

  useEffect(() => {
    setRotationSeconds(auth.homeBanner?.rotationSeconds || 3);
    setAutoRotate(auth.homeBanner?.autoRotate !== false);
  }, [auth.homeBanner]);

  useEffect(() => {
    setVisionDraft({ ...DEFAULT_VISION_MISSION, ...(auth.visionMission || {}) });
  }, [auth.visionMission]);

  const notify = (text) => {
    setError('');
    setMessage(text);
  };

  const switchTab = (key) => {
    setActive(key);
    setDraft(null);
    setPosterDraft(null);
    setUrgentDraft(null);
    setPartnerDraft(null);
    setAnnualReportDraft(null);
    if (key === 'vision') {
      setVisionDraft({ ...DEFAULT_VISION_MISSION, ...(auth.visionMission || {}) });
    }
    setError('');
  };

  const openNewCard = () => {
    setError('');
    if (active === 'institutions') {
      setDraft({
        id: null,
        code: '',
        slug: '',
        name: '',
        tagline: '',
        location: 'Villuppuram, Tamil Nadu',
        contactEmail: '',
        contactPhone: '',
        introduction: '',
        missionObjectives: '',
        services: '',
        activities: '',
        heroImageUrl: '/images/thisaigal/thisaigal_tanuvas_seminar.jpeg'
      });
    } else if (active === 'programmes') {
      setDraft({
        id: null,
        slug: '',
        title: '',
        shortDescription: '',
        overview: '',
        problemsAddressed: '',
        objectives: '',
        activitiesServices: '',
        targetBeneficiaries: '',
        implementationApproach: '',
        heroImageUrl: '/images/community/community-food-support.jpg',
        published: true
      });
    } else if (active === 'campaigns') {
      setDraft({
        id: null,
        title: '',
        programme: 'Emergency & Community Support',
        summary: '',
        goalAmount: 100000,
        status: 'ACTIVE',
        featured: false,
        imageUrl: '/images/thisaigal/thisaigal_community_outreach2.jpeg'
      });
    } else if (active === 'news') {
      setDraft({
        id: null,
        title: '',
        category: 'Latest News',
        summary: '',
        content: '',
        imageUrl: '/images/volunteering/volunteers-helping.jpg',
        published: true
      });
    } else if (active === 'activities') {
      setDraft({
        id: null,
        title: '',
        category: 'Community outreach',
        date: new Date().toISOString().slice(0, 10),
        location: 'Villuppuram, Tamil Nadu',
        description: '',
        imageUrl: '/images/thisaigal/thisaigal_community_outreach2.jpeg',
        published: true
      });
    }
  };

  const saveCardItem = async (e) => {
    e.preventDefault();
    if (!section || !draft) return;
    setError('');
    setSaving(true);
    const isNew = !draft.id;
    try {
      let saved;
      if (active === 'institutions') {
        const cleanCode = String(draft.code || '').trim().toUpperCase();
        const cleanName = String(draft.name || '').trim();
        if (!cleanCode || !cleanName) {
          throw new Error('Institution code and full name are required.');
        }
        const payload = {
          ...draft,
          code: cleanCode,
          slug: String(draft.slug || '').trim() || makeSlug(cleanCode),
          name: cleanName,
          tagline: String(draft.tagline || '').trim(),
          location: String(draft.location || 'Villuppuram, Tamil Nadu').trim(),
          contactEmail: String(draft.contactEmail || '').trim(),
          contactPhone: String(draft.contactPhone || '').trim(),
          introduction: String(draft.introduction || '').trim(),
          missionObjectives: String(draft.missionObjectives || '').trim(),
          heroImageUrl: sanitizeImageUrl(draft.heroImageUrl || draft.image, section.fallbackImage)
        };
        saved = isNew
          ? await supabaseDataService.createInstitution(payload)
          : await supabaseDataService.updateInstitution(payload);
      } else if (active === 'programmes') {
        const cleanTitle = String(draft.title || '').trim();
        if (!cleanTitle || !String(draft.shortDescription || '').trim()) {
          throw new Error('Programme title and short description are required.');
        }
        const payload = {
          ...draft,
          title: cleanTitle,
          slug: String(draft.slug || '').trim() || `${makeSlug(cleanTitle)}${isNew ? `-${Date.now()}` : ''}`,
          shortDescription: String(draft.shortDescription || '').trim(),
          overview: String(draft.overview || '').trim(),
          problemsAddressed: String(draft.problemsAddressed || '').trim(),
          objectives: String(draft.objectives || '').trim(),
          activitiesServices: String(draft.activitiesServices || '').trim(),
          targetBeneficiaries: String(draft.targetBeneficiaries || '').trim(),
          implementationApproach: String(draft.implementationApproach || '').trim(),
          heroImageUrl: sanitizeImageUrl(draft.heroImageUrl, section.fallbackImage),
          published: draft.published !== false
        };
        saved = isNew
          ? await supabaseDataService.createProgramme(payload)
          : await supabaseDataService.updateProgramme(payload);
      } else if (active === 'campaigns') {
        const cleanTitle = String(draft.title || '').trim();
        if (!cleanTitle) throw new Error('Campaign title is required.');
        const payload = {
          ...draft,
          title: cleanTitle,
          slug: draft.slug || `${makeSlug(cleanTitle)}-${Date.now()}`,
          summary: String(draft.summary || cleanTitle).trim(),
          goalAmount: Number(draft.goalAmount || 100000),
          imageUrl: sanitizeImageUrl(draft.imageUrl, section.fallbackImage)
        };
        saved = isNew
          ? await supabaseDataService.createCampaign(payload)
          : await supabaseDataService.updateCampaign(payload);
      } else if (active === 'news') {
        const cleanTitle = String(draft.title || '').trim();
        if (!cleanTitle) throw new Error('News headline is required.');
        const cleanSummary = String(draft.summary || cleanTitle).trim();
        const payload = {
          ...draft,
          title: cleanTitle,
          slug: draft.slug || `${makeSlug(cleanTitle)}-${Date.now()}`,
          category: String(draft.category || 'Latest News').trim(),
          summary: cleanSummary,
          content: String(draft.content || cleanSummary).trim(),
          imageUrl: sanitizeImageUrl(draft.imageUrl, section.fallbackImage),
          published: draft.published !== false
        };
        saved = isNew
          ? await supabaseDataService.createNews(payload)
          : await supabaseDataService.updateNews(payload);
      } else if (active === 'activities') {
        const cleanTitle = String(draft.title || '').trim();
        if (!cleanTitle) throw new Error('Activity title is required.');
        const img = sanitizeImageUrl(draft.imageUrl || draft.image, section.fallbackImage);
        const payload = {
          ...draft,
          title: cleanTitle,
          category: String(draft.category || 'Community outreach').trim(),
          date: draft.date || new Date().toISOString().slice(0, 10),
          location: String(draft.location || 'Villuppuram, Tamil Nadu').trim(),
          description: String(draft.description || cleanTitle).trim(),
          imageUrl: img,
          image: img,
          published: draft.published !== false
        };
        saved = isNew
          ? await supabaseDataService.createActivity(payload)
          : await supabaseDataService.updateActivity(payload);
      }

      const setter = auth[`set${active[0].toUpperCase()}${active.slice(1)}`];
      setter((current) => (
        isNew
          ? [saved, ...current]
          : current.map((item) => (String(item.id) === String(saved.id) ? { ...item, ...saved } : item))
      ));
      setDraft(null);
      notify(isNew ? 'New card created and published on the website.' : 'Card updated and saved to Supabase.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save this card.');
    } finally {
      setSaving(false);
    }
  };

  const deleteCardItem = async (item) => {
    setError('');
    setSaving(true);
    try {
      if (active === 'institutions') await supabaseDataService.deleteInstitution(item.id);
      else if (active === 'programmes') await supabaseDataService.deleteProgramme(item.id);
      else if (active === 'campaigns') await supabaseDataService.deleteCampaign(item.id);
      else if (active === 'news') await supabaseDataService.deleteNews(item.id);
      else if (active === 'activities') await supabaseDataService.deleteActivity(item.id);

      const setter = auth[`set${active[0].toUpperCase()}${active.slice(1)}`];
      setter((current) => current.filter((entry) => String(entry.id) !== String(item.id)));
      if (draft && String(draft.id) === String(item.id)) setDraft(null);
      notify('Card deleted successfully.');
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this card.');
    } finally {
      setSaving(false);
    }
  };

  const saveBanner = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await supabaseDataService.saveSiteSetting('home_banner', draft || auth.homeBanner);
      auth.setHomeBanner(saved);
      setDraft(null);
      notify('Homepage hero banner saved to Supabase.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save the homepage banner.');
    } finally {
      setSaving(false);
    }
  };

  const persistVisionMission = async (nextData, successText = 'Vision, Mission & Values updated on website.') => {
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...DEFAULT_VISION_MISSION,
        ...nextData,
        aboutImageUrl: sanitizeImageUrl(nextData.aboutImageUrl, DEFAULT_VISION_MISSION.aboutImageUrl),
        values: Array.isArray(nextData.values) ? nextData.values : DEFAULT_VISION_MISSION.values
      };
      const saved = await supabaseDataService.saveSiteSetting('vision_mission', payload);
      const merged = { ...DEFAULT_VISION_MISSION, ...(saved && typeof saved === 'object' ? saved : payload) };
      auth.setVisionMission(merged);
      setVisionDraft(merged);
      auth.recordAudit?.('VISION_MISSION_UPDATED', 'SiteSettings', 'Updated homepage and About page Vision, Mission & Values.');
      notify(successText);
    } catch (saveError) {
      setError(saveError.message || 'Could not save Vision & Mission.');
    } finally {
      setSaving(false);
    }
  };

  const saveVisionMissionForm = async (e) => {
    e.preventDefault();
    await persistVisionMission(visionDraft || currentVisionMission);
  };

  const saveValueItem = async (e) => {
    e.preventDefault();
    if (!valueDraft.title.trim() || !valueDraft.desc.trim()) {
      setError('Please enter both a value title and description.');
      return;
    }
    const base = visionDraft || currentVisionMission;
    const existingValues = Array.isArray(base.values) ? base.values : [];
    const nextItem = {
      id: valueDraft.id || `val-${Date.now()}`,
      title: valueDraft.title.trim(),
      desc: valueDraft.desc.trim()
    };
    const nextValues = valueDraft.id
      ? existingValues.map((v, idx) => ((v.id || `idx-${idx}`) === valueDraft.id ? nextItem : v))
      : [...existingValues, nextItem];
    setValueDraft({ id: '', title: '', desc: '' });
    await persistVisionMission({ ...base, values: nextValues }, valueDraft.id ? 'Core value updated.' : 'Core value added.');
  };

  const deleteValueItem = async (targetKey) => {
    const base = visionDraft || currentVisionMission;
    const existingValues = Array.isArray(base.values) ? base.values : [];
    const nextValues = existingValues.filter((v, idx) => (v.id || `idx-${idx}`) !== targetKey);
    await persistVisionMission({ ...base, values: nextValues }, 'Core value deleted.');
  };

  const saveRotationSettings = async (e) => {
    e.preventDefault();
    const safeSeconds = Math.max(1, Math.min(30, Number(rotationSeconds) || 3));
    const updated = { ...auth.homeBanner, rotationSeconds: safeSeconds, autoRotate };
    setSaving(true);
    try {
      const saved = await supabaseDataService.saveSiteSetting('home_banner', updated);
      auth.setHomeBanner(saved);
      setRotationSeconds(safeSeconds);
      notify(`Poster rotation saved: ${autoRotate ? `changes every ${safeSeconds}s` : 'auto-rotation paused'}.`);
    } catch (saveError) {
      setError(saveError.message || 'Could not save poster rotation settings.');
    } finally {
      setSaving(false);
    }
  };

  const savePosters = async (nextPosters, successMessage) => {
    setSaving(true);
    try {
      const saved = await supabaseDataService.saveSiteSetting('banner_posters', nextPosters);
      auth.setBannerPosters(Array.isArray(saved) ? saved : nextPosters);
      notify(successMessage);
      return true;
    } catch (saveError) {
      setError(saveError.message || 'Could not save homepage posters.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const savePoster = async (e) => {
    e.preventDefault();
    if (!posterDraft?.title?.trim() || !posterDraft?.description?.trim()) {
      setError('Please enter both a poster title and description.');
      return;
    }
    const isNew = !posterDraft.id;
    const normalized = {
      ...EMPTY_POSTER,
      ...posterDraft,
      id: isNew ? `poster-${Date.now()}` : posterDraft.id,
      title: posterDraft.title.trim(),
      eyebrow: posterDraft.eyebrow?.trim() || 'Featured Initiative',
      description: posterDraft.description.trim(),
      location: posterDraft.location?.trim() || '',
      urgentNote: posterDraft.urgentNote?.trim() || '',
      ctaText: posterDraft.ctaText?.trim() || 'Support Campaign',
      ctaLink: sanitizeNavigationLink(posterDraft.ctaLink, '/donate'),
      imageUrl: sanitizeImageUrl(posterDraft.imageUrl, '/images/thisaigal/thisaigal_community_outreach2.jpeg')
    };

    const next = isNew
      ? [...orderedPosters, { ...normalized, order: orderedPosters.length + 1 }]
      : orderedPosters.map((item) => (item.id === normalized.id ? { ...item, ...normalized } : item));
    if (await savePosters(next, isNew ? 'New banner poster saved to the homepage carousel.' : 'Banner poster updated.')) {
      setPosterDraft(null);
    }
  };

  const saveUrgentCardsList = async (nextCards, successMessage) => {
    setSaving(true);
    try {
      const saved = await supabaseDataService.saveSiteSetting('urgent_donations', nextCards);
      auth.setUrgentDonations(Array.isArray(saved) ? saved : nextCards);
      notify(successMessage);
      return true;
    } catch (saveError) {
      setError(saveError.message || 'Could not save urgent donation cards.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveUrgentCard = async (e) => {
    e.preventDefault();
    if (!urgentDraft?.title?.trim() || !urgentDraft?.summary?.trim()) {
      setError('Please enter a title and summary for the Urgent Donation card.');
      return;
    }
    const isNew = !urgentDraft.id;
    const normalized = {
      ...EMPTY_URGENT_CARD,
      ...urgentDraft,
      id: isNew ? `urgent-${Date.now()}` : urgentDraft.id,
      eyebrow: urgentDraft.eyebrow?.trim() || 'Urgent need',
      title: urgentDraft.title.trim(),
      summary: urgentDraft.summary.trim(),
      goalAmount: Math.max(0, Number(urgentDraft.goalAmount || 0)),
      raisedAmount: Math.max(0, Number(urgentDraft.raisedAmount || 0)),
      imageUrl: sanitizeImageUrl(urgentDraft.imageUrl, '/images/thisaigal/thisaigal_community_outreach2.jpeg'),
      link: sanitizeNavigationLink(urgentDraft.link, '/donate'),
      active: urgentDraft.active !== false
    };
    const next = isNew
      ? [normalized, ...urgentCards]
      : urgentCards.map((item) => (item.id === normalized.id ? normalized : item));
    if (await saveUrgentCardsList(next, isNew ? 'New Urgent Donation card added.' : 'Urgent Donation card updated.')) {
      setUrgentDraft(null);
    }
  };

  const deleteUrgentCard = async (id) => {
    const next = urgentCards.filter((item) => item.id !== id);
    if (await saveUrgentCardsList(next, 'Urgent Donation card deleted.')) {
      if (urgentDraft?.id === id) setUrgentDraft(null);
    }
  };

  const savePartnersList = async (nextPartners, successMessage) => {
    setSaving(true);
    try {
      const saved = await supabaseDataService.saveSiteSetting('partner_network', nextPartners);
      const resolved = Array.isArray(saved) ? saved : nextPartners;
      auth.setPartnerNetwork(resolved);
      auth.recordAudit?.('PARTNER_NETWORK_UPDATED', 'SiteSettings', successMessage);
      notify(successMessage);
      return true;
    } catch (saveError) {
      setError(saveError.message || 'Could not save Partner & Institutional Network.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const savePartnerItem = async (e) => {
    e.preventDefault();
    if (!partnerDraft?.name?.trim()) {
      setError('Partner organisation name is required.');
      return;
    }
    const isNew = !partnerDraft.id;
    const normalized = {
      id: isNew ? `partner-${Date.now()}` : partnerDraft.id,
      name: partnerDraft.name.trim(),
      category: String(partnerDraft.category || '').trim(),
      url: partnerDraft.url?.trim() ? sanitizeNavigationLink(partnerDraft.url, '') : ''
    };
    const next = isNew
      ? [...partnerItems, normalized]
      : partnerItems.map((item) => (item.id === normalized.id ? normalized : item));
    if (await savePartnersList(next, isNew ? 'Partner added to Collaborations network.' : 'Partner updated.')) {
      setPartnerDraft(null);
    }
  };

  const deletePartnerItem = async (id) => {
    const next = partnerItems.filter((item) => item.id !== id);
    if (await savePartnersList(next, 'Partner removed from network.')) {
      if (partnerDraft?.id === id) setPartnerDraft(null);
    }
  };

  const saveAnnualReportsList = async (nextReports, successMessage) => {
    setSaving(true);
    try {
      const saved = await supabaseDataService.saveSiteSetting('annual_reports', nextReports);
      const resolved = Array.isArray(saved) ? saved : nextReports;
      auth.setAnnualReports(resolved);
      auth.recordAudit?.('ANNUAL_REPORTS_UPDATED', 'SiteSettings', successMessage);
      notify(successMessage);
      return true;
    } catch (saveError) {
      setError(saveError.message || 'Could not save Annual Reports.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveAnnualReportItem = async (e) => {
    e.preventDefault();
    if (!annualReportDraft?.title?.trim() || !annualReportDraft?.summary?.trim()) {
      setError('Report title and summary are required.');
      return;
    }
    const isNew = !annualReportDraft.id;
    const normalized = {
      id: isNew ? `report-${Date.now()}` : annualReportDraft.id,
      fiscalYear: String(annualReportDraft.fiscalYear || '').trim(),
      title: annualReportDraft.title.trim(),
      summary: annualReportDraft.summary.trim(),
      documentUrl: annualReportDraft.documentUrl?.trim() ? sanitizeNavigationLink(annualReportDraft.documentUrl, '') : ''
    };
    const next = isNew
      ? [normalized, ...annualReportItems]
      : annualReportItems.map((item) => (item.id === normalized.id ? normalized : item));
    if (await saveAnnualReportsList(next, isNew ? 'Annual report added to website.' : 'Annual report updated.')) {
      setAnnualReportDraft(null);
    }
  };

  const deleteAnnualReportItem = async (id) => {
    const next = annualReportItems.filter((item) => item.id !== id);
    if (await saveAnnualReportsList(next, 'Annual report deleted.')) {
      if (annualReportDraft?.id === id) setAnnualReportDraft(null);
    }
  };

  const currentPolicies = { ...DEFAULT_POLICIES, ...(auth.policiesContent || {}) };
  const activePolicy = policyDraft || {
    ...DEFAULT_POLICIES[selectedPolicyKey],
    ...(currentPolicies[selectedPolicyKey] || {})
  };

  const selectPolicyForEdit = (key) => {
    setSelectedPolicyKey(key);
    setPolicyDraft({
      ...DEFAULT_POLICIES[key],
      ...(currentPolicies[key] || {})
    });
    setError('');
  };

  const savePolicyDocument = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const nextDoc = {
        ...activePolicy,
        title: String(activePolicy.title || '').trim(),
        subtitle: String(activePolicy.subtitle || '').trim(),
        lastUpdated: String(activePolicy.lastUpdated || '').trim(),
        processSteps: Array.isArray(activePolicy.processSteps)
          ? activePolicy.processSteps.map((s) => String(s || '').trim()).filter(Boolean)
          : String(activePolicy.processSteps || '').split('\n').map((s) => s.trim()).filter(Boolean),
        sections: (Array.isArray(activePolicy.sections) ? activePolicy.sections : [])
          .map((sec) => ({
            heading: String(sec?.heading || '').trim(),
            body: String(sec?.body || '').trim()
          }))
          .filter((sec) => sec.heading || sec.body)
      };
      const updatedMap = {
        ...currentPolicies,
        [selectedPolicyKey]: nextDoc
      };
      const saved = await supabaseDataService.saveSiteSetting('policies_content', updatedMap);
      const resolved = { ...DEFAULT_POLICIES, ...(saved && typeof saved === 'object' ? saved : updatedMap) };
      auth.setPoliciesContent(resolved);
      setPolicyDraft(resolved[selectedPolicyKey]);
      auth.recordAudit?.('POLICY_UPDATED', 'SiteSettings', `Updated ${selectedPolicyKey} policy page.`);
      notify(`${nextDoc.title} updated on public website.`);
    } catch (saveError) {
      setError(saveError.message || 'Could not save policy content.');
    } finally {
      setSaving(false);
    }
  };

  const resetPoliciesToDefaults = async () => {
    setSaving(true);
    try {
      const saved = await supabaseDataService.saveSiteSetting('policies_content', DEFAULT_POLICIES);
      const resolved = { ...DEFAULT_POLICIES, ...(saved && typeof saved === 'object' ? saved : {}) };
      auth.setPoliciesContent(resolved);
      setPolicyDraft(resolved[selectedPolicyKey]);
      notify('All five governance & safety policies restored to defaults.');
    } catch (saveError) {
      setError(saveError.message || 'Could not restore default policies.');
    } finally {
      setSaving(false);
    }
  };

  const banner = draft || auth.homeBanner;
  const activePosterCount = orderedPosters.filter((p) => p.active !== false).length;

  return (
    <div>
      <div className="mb-4">
        <span className="admin-eyebrow">Website content studio</span>
        <h2 className="fw-bold text-ngo-primary mb-1">Homepage, Posters &amp; Cards Manager</h2>
        <p className="text-muted mb-0">
          Add, edit, upload images, or delete cards shown across the public website. All changes sync with Supabase.
        </p>
      </div>

      {message && <div className="alert alert-success py-2">{message}</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="d-flex flex-wrap gap-2 mb-4">
        <button type="button" className={`btn ${active === 'posters' ? 'btn-ngo-primary' : 'btn-outline-secondary'}`} onClick={() => switchTab('posters')}>
          Banner posters ({activePosterCount})
        </button>
        <button type="button" className={`btn ${active === 'banner' ? 'btn-ngo-primary' : 'btn-outline-secondary'}`} onClick={() => switchTab('banner')}>
          Homepage hero text
        </button>
        <button type="button" className={`btn ${active === 'vision' ? 'btn-ngo-primary' : 'btn-outline-secondary'}`} onClick={() => switchTab('vision')}>
          Vision, Mission &amp; Values
        </button>
        <button type="button" className={`btn ${active === 'urgent' ? 'btn-ngo-primary' : 'btn-outline-secondary'}`} onClick={() => switchTab('urgent')}>
          Urgent Donation cards ({urgentCards.length})
        </button>
        <button type="button" className={`btn ${active === 'partners' ? 'btn-ngo-primary' : 'btn-outline-secondary'}`} onClick={() => switchTab('partners')}>
          Partner Network ({partnerItems.length})
        </button>
        <button type="button" className={`btn ${active === 'annual_reports' ? 'btn-ngo-primary' : 'btn-outline-secondary'}`} onClick={() => switchTab('annual_reports')}>
          Annual Reports ({annualReportItems.length})
        </button>
        <button type="button" className={`btn ${active === 'policies' ? 'btn-ngo-primary' : 'btn-outline-secondary'}`} onClick={() => switchTab('policies')}>
          Governance Policies (5)
        </button>
        <button type="button" className={`btn ${active === 'impact' ? 'btn-ngo-primary' : 'btn-outline-secondary'}`} onClick={() => switchTab('impact')}>
          Impact &amp; Stories
        </button>
        {CARD_SECTIONS.map((item) => (
          <button
            type="button"
            key={item.key}
            className={`btn ${active === item.key ? 'btn-ngo-primary' : 'btn-outline-secondary'}`}
            onClick={() => switchTab(item.key)}
          >
            {item.label} ({(auth[item.key] || []).length})
          </button>
        ))}
      </div>

      {active === 'impact' && (
        <AdminImpactContent embedded />
      )}

      {active === 'policies' && (
        <div>
          <div className="card ngo-card p-3 mb-4 d-flex flex-row justify-content-between align-items-center flex-wrap gap-2">
            <div>
              <h5 className="fw-bold text-ngo-primary mb-0">Governance, Legal &amp; Safeguarding Policies</h5>
              <div className="small text-muted">Edit Privacy Policy, Terms &amp; Conditions, Donation &amp; Refund Policy, Child Safeguarding, and Accessibility Statement.</div>
            </div>
            <button type="button" className="btn btn-outline-secondary btn-sm" disabled={saving} onClick={resetPoliciesToDefaults}>
              Reset All Policies to Defaults
            </button>
          </div>

          <div className="d-flex flex-wrap gap-2 mb-4">
            {POLICY_KEYS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`btn btn-sm ${selectedPolicyKey === item.key ? 'btn-ngo-teal' : 'btn-outline-primary'}`}
                onClick={() => selectPolicyForEdit(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <form className="card ngo-card p-4" onSubmit={savePolicyDocument}>
            <div className="row g-3">
              <div className="col-md-5">
                <Field
                  label="Policy Title *"
                  required
                  value={activePolicy.title || ''}
                  onChange={(e) => setPolicyDraft({ ...activePolicy, title: e.target.value })}
                />
              </div>
              <div className="col-md-3">
                <Field
                  label="Last Reviewed"
                  value={activePolicy.lastUpdated || ''}
                  onChange={(e) => setPolicyDraft({ ...activePolicy, lastUpdated: e.target.value })}
                />
              </div>
              <div className="col-md-4">
                <Field
                  label="Subtitle"
                  value={activePolicy.subtitle || ''}
                  onChange={(e) => setPolicyDraft({ ...activePolicy, subtitle: e.target.value })}
                />
              </div>
              <div className="col-12">
                <label className="form-label small fw-semibold w-100">
                  Verified Process &amp; Security Safeguard Steps (one step per line)
                  <textarea
                    rows="4"
                    className="form-control mt-1"
                    value={Array.isArray(activePolicy.processSteps) ? activePolicy.processSteps.join('\n') : (activePolicy.processSteps || '')}
                    onChange={(e) => setPolicyDraft({ ...activePolicy, processSteps: e.target.value.split('\n') })}
                  />
                </label>
              </div>
              <div className="col-12">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="small fw-semibold">Policy Sections</span>
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    onClick={() => setPolicyDraft({
                      ...activePolicy,
                      sections: [...(activePolicy.sections || []), { heading: '', body: '' }]
                    })}
                  >
                    + Add Section
                  </button>
                </div>
                <div className="d-grid gap-3">
                  {(activePolicy.sections || []).map((sec, idx) => (
                    <div key={idx} className="p-3 rounded border bg-light">
                      <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                        <input
                          className="form-control form-control-sm fw-semibold"
                          placeholder="Section Heading"
                          value={sec.heading || ''}
                          onChange={(e) => {
                            const nextSecs = (activePolicy.sections || []).map((s, i) => (i === idx ? { ...s, heading: e.target.value } : s));
                            setPolicyDraft({ ...activePolicy, sections: nextSecs });
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => {
                            const nextSecs = (activePolicy.sections || []).filter((_, i) => i !== idx);
                            setPolicyDraft({ ...activePolicy, sections: nextSecs });
                          }}
                        >
                          Remove
                        </button>
                      </div>
                      <textarea
                        rows="3"
                        className="form-control form-control-sm"
                        placeholder="Section body paragraphs (never include private bank accounts or sensitive tax numbers)..."
                        value={sec.body || ''}
                        onChange={(e) => {
                          const nextSecs = (activePolicy.sections || []).map((s, i) => (i === idx ? { ...s, body: e.target.value } : s));
                          setPolicyDraft({ ...activePolicy, sections: nextSecs });
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <button type="submit" className="btn btn-ngo-primary mt-3" disabled={saving}>
              {saving ? 'Saving...' : `Publish ${activePolicy.title || 'Policy'}`}
            </button>
          </form>
        </div>
      )}

      {active === 'posters' && (
        <div>
          <div className="card ngo-card p-3 p-md-4 mb-4">
            <div className="row g-3 align-items-end justify-content-between">
              <div className="col-lg-7">
                <form className="row g-2 align-items-end" onSubmit={saveRotationSettings}>
                  <div className="col-sm-4">
                    <label className="form-label small fw-semibold mb-1">Change every (seconds)</label>
                    <input type="number" min="1" max="30" className="form-control" value={rotationSeconds} onChange={(e) => setRotationSeconds(e.target.value)} />
                  </div>
                  <div className="col-sm-4">
                    <div className="form-check mb-2">
                      <input id="autoRotateCheck" type="checkbox" className="form-check-input" checked={autoRotate} onChange={(e) => setAutoRotate(e.target.checked)} />
                      <label htmlFor="autoRotateCheck" className="form-check-label small fw-semibold">Auto-rotate posters</label>
                    </div>
                  </div>
                  <div className="col-sm-4">
                    <button type="submit" className="btn btn-ngo-teal w-100" disabled={saving}>Apply timing</button>
                  </div>
                </form>
              </div>
              <div className="col-lg-5 d-flex flex-wrap justify-content-lg-end gap-2">
                <button type="button" className="btn btn-ngo-primary" onClick={() => setPosterDraft({ ...EMPTY_POSTER })}>
                  + Add new poster
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => savePosters(BANNER_POSTERS, 'Default homepage posters saved.')}>
                  Reset defaults
                </button>
              </div>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-lg-7">
              <div className="row g-3">
                {orderedPosters.map((poster, index) => (
                  <div className="col-md-6" key={poster.id}>
                    <div className={`card ngo-card overflow-hidden h-100 ${poster.active === false ? 'opacity-75' : ''}`}>
                      <div className="position-relative">
                        <img src={poster.imageUrl || '/images/thisaigal/thisaigal_community_outreach2.jpeg'} alt={poster.title} className="admin-photo-preview" />
                        <span className="badge bg-dark position-absolute top-0 start-0 m-2">#{index + 1}</span>
                        <span className={`badge position-absolute top-0 end-0 m-2 ${poster.active === false ? 'bg-secondary' : 'bg-success'}`}>
                          {poster.active === false ? 'Paused' : 'Active'}
                        </span>
                      </div>
                      <div className="p-3 d-flex flex-column flex-grow-1">
                        <div className="section-eyebrow mb-1">{poster.eyebrow}</div>
                        <h5 className="fw-bold mb-1 text-ngo-primary">{poster.title}</h5>
                        <p className="small text-muted mb-2 flex-grow-1">{poster.description}</p>
                        <div className="d-flex flex-wrap gap-1 mt-auto">
                          <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setPosterDraft({ ...poster })}>Edit</button>
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            onClick={() => savePosters(orderedPosters.map((i) => (i.id === poster.id ? { ...i, active: i.active === false } : i)), 'Poster visibility saved.')}
                          >
                            {poster.active === false ? 'Activate' : 'Pause'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => savePosters(orderedPosters.filter((i) => i.id !== poster.id).map((i, idx) => ({ ...i, order: idx + 1 })), 'Poster deleted.')}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-lg-5">
              {posterDraft ? (
                <form className="card ngo-card p-4 sticky-top" style={{ top: 20 }} onSubmit={savePoster}>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h4 className="fw-bold text-ngo-primary mb-0">{posterDraft.id ? 'Modify Banner Poster' : 'Add New Banner Poster'}</h4>
                    <button type="button" className="btn-close" aria-label="Close editor" onClick={() => setPosterDraft(null)} />
                  </div>
                  <div className="row g-2">
                    <div className="col-sm-6"><Field label="Eyebrow label" value={posterDraft.eyebrow || ''} onChange={(e) => setPosterDraft({ ...posterDraft, eyebrow: e.target.value })} /></div>
                    <div className="col-sm-6"><Field label="Location" value={posterDraft.location || ''} onChange={(e) => setPosterDraft({ ...posterDraft, location: e.target.value })} /></div>
                  </div>
                  <Field label="Poster title *" required value={posterDraft.title || ''} onChange={(e) => setPosterDraft({ ...posterDraft, title: e.target.value })} />
                  <label className="form-label small fw-semibold mb-2 w-100">
                    Description *
                    <textarea className="form-control mt-1" rows="3" required value={posterDraft.description || ''} onChange={(e) => setPosterDraft({ ...posterDraft, description: e.target.value })} />
                  </label>
                  <div className="row g-2">
                    <div className="col-sm-6"><Field label="Button text" value={posterDraft.ctaText || ''} onChange={(e) => setPosterDraft({ ...posterDraft, ctaText: e.target.value })} /></div>
                    <div className="col-sm-6"><Field label="Button link" value={posterDraft.ctaLink || ''} onChange={(e) => setPosterDraft({ ...posterDraft, ctaLink: e.target.value })} /></div>
                  </div>
                  <label className="form-label small fw-semibold mb-2 w-100">
                    Quick destination preset
                    <select
                      className="form-select form-select-sm mt-1"
                      value={CTA_LINK_PRESETS.some((p) => p.value === posterDraft.ctaLink) ? posterDraft.ctaLink : ''}
                      onChange={(e) => { if (e.target.value) setPosterDraft({ ...posterDraft, ctaLink: e.target.value }); }}
                    >
                      <option value="">Choose a destination page...</option>
                      {CTA_LINK_PRESETS.map((preset) => <option key={preset.value} value={preset.value}>{preset.label}</option>)}
                    </select>
                  </label>
                  <ImageInput label="Poster image URL or upload" value={posterDraft.imageUrl} onChange={(url) => setPosterDraft({ ...posterDraft, imageUrl: url })} onError={setError} />
                  <div className="form-check my-2">
                    <input id="posterActiveCheck" type="checkbox" className="form-check-input" checked={posterDraft.active !== false} onChange={(e) => setPosterDraft({ ...posterDraft, active: e.target.checked })} />
                    <label htmlFor="posterActiveCheck" className="form-check-label small fw-semibold">Show on homepage banner</label>
                  </div>
                  <div className="d-flex gap-2">
                    <button type="submit" className="btn btn-ngo-primary flex-grow-1" disabled={saving}>{posterDraft.id ? 'Save poster' : 'Publish poster'}</button>
                    <button type="button" className="btn btn-outline-secondary" onClick={() => setPosterDraft(null)}>Cancel</button>
                  </div>
                </form>
              ) : (
                <div className="card ngo-card p-4 text-muted">
                  Click <strong>Edit</strong> on any poster or <strong>+ Add new poster</strong> to create a slide.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {active === 'banner' && (
        <div className="card ngo-card p-4">
          <h4 className="fw-bold text-ngo-primary">Homepage hero headline &amp; description</h4>
          <p className="text-muted small">Displayed on the left side of the top hero section on the Homepage.</p>
          <form onSubmit={saveBanner}>
            <div className="row g-3">
              <div className="col-md-6"><Field label="Eyebrow" value={banner.eyebrow || ''} onChange={(e) => setDraft({ ...banner, eyebrow: e.target.value })} /></div>
              <div className="col-md-6"><ImageInput label="Fallback banner image" value={banner.imageUrl || ''} onChange={(url) => setDraft({ ...banner, imageUrl: url })} onError={setError} /></div>
              <div className="col-12"><Field label="Headline" value={banner.headline || ''} onChange={(e) => setDraft({ ...banner, headline: e.target.value })} /></div>
              <div className="col-12">
                <label className="form-label small fw-semibold w-100">
                  Description
                  <textarea className="form-control mt-1" rows="3" value={banner.description || ''} onChange={(e) => setDraft({ ...banner, description: e.target.value })} />
                </label>
              </div>
            </div>
            <button type="submit" className="btn btn-ngo-primary mt-2" disabled={saving}>Save banner</button>
          </form>
        </div>
      )}

      {active === 'vision' && (
        <div className="row g-4">
          <div className="col-lg-7">
            <form className="card ngo-card p-4" onSubmit={saveVisionMissionForm}>
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                <div>
                  <h4 className="fw-bold text-ngo-primary mb-0">Vision, Mission &amp; Organisation Intro</h4>
                  <div className="small text-muted">Changes appear immediately on Homepage and /about/vision-mission.</div>
                </div>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  disabled={saving}
                  onClick={() => persistVisionMission(DEFAULT_VISION_MISSION, 'Default Vision & Mission restored.')}
                >
                  Reset defaults
                </button>
              </div>
              <div className="row g-3">
                <div className="col-md-6">
                  <Field
                    label="About Section Eyebrow"
                    value={(visionDraft || currentVisionMission).aboutEyebrow || ''}
                    onChange={(e) => setVisionDraft({ ...(visionDraft || currentVisionMission), aboutEyebrow: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <ImageInput
                    label="Homepage About Photo"
                    value={(visionDraft || currentVisionMission).aboutImageUrl || ''}
                    onChange={(url) => setVisionDraft({ ...(visionDraft || currentVisionMission), aboutImageUrl: url })}
                    onError={setError}
                    previewHeight={100}
                  />
                </div>
                <div className="col-12">
                  <Field
                    label="Organisation Headline"
                    value={(visionDraft || currentVisionMission).aboutHeadline || ''}
                    onChange={(e) => setVisionDraft({ ...(visionDraft || currentVisionMission), aboutHeadline: e.target.value })}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold w-100">
                    Organisation Description
                    <textarea
                      rows="3"
                      className="form-control mt-1"
                      value={(visionDraft || currentVisionMission).aboutDescription || ''}
                      onChange={(e) => setVisionDraft({ ...(visionDraft || currentVisionMission), aboutDescription: e.target.value })}
                    />
                  </label>
                </div>
                <div className="col-md-6">
                  <Field
                    label="Trust Motto"
                    value={(visionDraft || currentVisionMission).motto || ''}
                    onChange={(e) => setVisionDraft({ ...(visionDraft || currentVisionMission), motto: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <Field
                    label="Trust Pledge"
                    value={(visionDraft || currentVisionMission).pledge || ''}
                    onChange={(e) => setVisionDraft({ ...(visionDraft || currentVisionMission), pledge: e.target.value })}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold w-100">
                    Operational Philosophy
                    <textarea
                      rows="2"
                      className="form-control mt-1"
                      value={(visionDraft || currentVisionMission).operationalPhilosophy || ''}
                      onChange={(e) => setVisionDraft({ ...(visionDraft || currentVisionMission), operationalPhilosophy: e.target.value })}
                    />
                  </label>
                </div>
                <div className="col-md-6">
                  <Field
                    label="Vision Heading"
                    value={(visionDraft || currentVisionMission).visionTitle || 'Our Vision'}
                    onChange={(e) => setVisionDraft({ ...(visionDraft || currentVisionMission), visionTitle: e.target.value })}
                  />
                  <label className="form-label small fw-semibold w-100 mb-2">
                    Homepage Vision Summary
                    <textarea
                      rows="3"
                      className="form-control mt-1"
                      value={(visionDraft || currentVisionMission).homeVisionText || ''}
                      onChange={(e) => setVisionDraft({ ...(visionDraft || currentVisionMission), homeVisionText: e.target.value })}
                    />
                  </label>
                  <label className="form-label small fw-semibold w-100">
                    Full Vision Statement (/about/vision-mission)
                    <textarea
                      rows="3"
                      className="form-control mt-1"
                      value={(visionDraft || currentVisionMission).visionStatement || ''}
                      onChange={(e) => setVisionDraft({ ...(visionDraft || currentVisionMission), visionStatement: e.target.value })}
                    />
                  </label>
                </div>
                <div className="col-md-6">
                  <Field
                    label="Mission Heading"
                    value={(visionDraft || currentVisionMission).missionTitle || 'Our Mission'}
                    onChange={(e) => setVisionDraft({ ...(visionDraft || currentVisionMission), missionTitle: e.target.value })}
                  />
                  <label className="form-label small fw-semibold w-100 mb-2">
                    Homepage Mission Summary
                    <textarea
                      rows="3"
                      className="form-control mt-1"
                      value={(visionDraft || currentVisionMission).homeMissionText || ''}
                      onChange={(e) => setVisionDraft({ ...(visionDraft || currentVisionMission), homeMissionText: e.target.value })}
                    />
                  </label>
                  <label className="form-label small fw-semibold w-100">
                    Full Mission Statement (/about/vision-mission)
                    <textarea
                      rows="3"
                      className="form-control mt-1"
                      value={(visionDraft || currentVisionMission).missionStatement || ''}
                      onChange={(e) => setVisionDraft({ ...(visionDraft || currentVisionMission), missionStatement: e.target.value })}
                    />
                  </label>
                </div>
              </div>
              <button type="submit" className="btn btn-ngo-primary mt-3" disabled={saving}>
                {saving ? 'Saving...' : 'Save Vision & Mission'}
              </button>
            </form>
          </div>

          <div className="col-lg-5">
            <div className="card ngo-card p-4 mb-4">
              <h5 className="fw-bold text-ngo-primary mb-2">Our Values &amp; Approach (/about/values)</h5>
              <form className="mb-3" onSubmit={saveValueItem}>
                <Field
                  label="Value Title *"
                  required
                  value={valueDraft.title}
                  onChange={(e) => setValueDraft({ ...valueDraft, title: e.target.value })}
                  placeholder="e.g. Transparency"
                />
                <label className="form-label small fw-semibold w-100 mb-2">
                  Description *
                  <textarea
                    rows="2"
                    required
                    className="form-control mt-1"
                    value={valueDraft.desc}
                    onChange={(e) => setValueDraft({ ...valueDraft, desc: e.target.value })}
                  />
                </label>
                <div className="d-flex gap-2">
                  <button type="submit" className="btn btn-ngo-teal btn-sm" disabled={saving}>
                    {valueDraft.id ? 'Save Value Changes' : '+ Add Value'}
                  </button>
                  {valueDraft.id && (
                    <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setValueDraft({ id: '', title: '', desc: '' })}>
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="d-grid gap-2">
                {((visionDraft || currentVisionMission).values || []).map((val, idx) => {
                  const key = val.id || `idx-${idx}`;
                  return (
                    <div key={key} className="p-3 rounded border bg-light">
                      <div className="fw-bold text-ngo-primary">{val.title}</div>
                      <div className="small text-muted mb-2">{val.desc}</div>
                      <div className="d-flex gap-2">
                        <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setValueDraft({ id: key, title: val.title, desc: val.desc })}>
                          Edit
                        </button>
                        <button type="button" className="btn btn-outline-danger btn-sm" disabled={saving} onClick={() => deleteValueItem(key)}>
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {active === 'partners' && (
        <div>
          <div className="card ngo-card p-3 mb-4 d-flex flex-row justify-content-between align-items-center flex-wrap gap-2">
            <div>
              <h5 className="fw-bold text-ngo-primary mb-0">Collaborations · Partner &amp; Institutional Network</h5>
              <div className="small text-muted">Displayed in the Partner &amp; Institutional Network section on the Homepage.</div>
            </div>
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-ngo-primary btn-sm" onClick={() => setPartnerDraft({ ...EMPTY_PARTNER_ITEM })}>
                + Add Partner
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => savePartnersList(DEFAULT_PARTNER_NETWORK, 'Default Partner Network restored.')}
              >
                Reset defaults
              </button>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-lg-7">
              <div className="row g-3">
                {partnerItems.map((partner) => (
                  <div className="col-md-6" key={partner.id || partner.name}>
                    <div className="card ngo-card p-3 h-100 d-flex flex-column">
                      {partner.category && (
                        <span className="badge bg-light text-ngo-secondary border align-self-start mb-1">{partner.category}</span>
                      )}
                      <h5 className="fw-bold text-ngo-primary mb-1">{partner.name}</h5>
                      {partner.url && <div className="small text-muted mb-2 text-truncate">{partner.url}</div>}
                      <div className="d-flex gap-2 mt-auto pt-2">
                        <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setPartnerDraft({ ...EMPTY_PARTNER_ITEM, ...partner })}>Edit</button>
                        <button type="button" className="btn btn-outline-danger btn-sm" disabled={saving} onClick={() => deletePartnerItem(partner.id)}>Delete</button>
                      </div>
                    </div>
                  </div>
                ))}
                {partnerItems.length === 0 && (
                  <div className="col-12">
                    <div className="card ngo-card p-4 text-muted">No partner organisations added yet.</div>
                  </div>
                )}
              </div>
            </div>
            <div className="col-lg-5">
              {partnerDraft ? (
                <form className="card ngo-card p-4 sticky-top" style={{ top: 20 }} onSubmit={savePartnerItem}>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h4 className="fw-bold text-ngo-primary mb-0">{partnerDraft.id ? 'Edit Partner' : 'Add Partner'}</h4>
                    <button type="button" className="btn-close" aria-label="Close" onClick={() => setPartnerDraft(null)} />
                  </div>
                  <Field
                    label="Partner Organisation Name *"
                    required
                    value={partnerDraft.name || ''}
                    onChange={(e) => setPartnerDraft({ ...partnerDraft, name: e.target.value })}
                    placeholder="e.g. TANUVAS Training Centre"
                  />
                  <Field
                    label="Category / Collaboration Role"
                    value={partnerDraft.category || ''}
                    onChange={(e) => setPartnerDraft({ ...partnerDraft, category: e.target.value })}
                    placeholder="e.g. Skill & Livelihood Partner"
                  />
                  <Field
                    label="Website or Page Link (optional)"
                    value={partnerDraft.url || ''}
                    onChange={(e) => setPartnerDraft({ ...partnerDraft, url: e.target.value })}
                    placeholder="/get-involved/partnerships or https://..."
                  />
                  <div className="d-flex gap-2 mt-2">
                    <button type="submit" className="btn btn-ngo-primary flex-grow-1" disabled={saving}>{partnerDraft.id ? 'Save Partner' : 'Add Partner'}</button>
                    <button type="button" className="btn btn-outline-secondary" onClick={() => setPartnerDraft(null)}>Cancel</button>
                  </div>
                </form>
              ) : (
                <div className="card ngo-card p-4 text-muted">
                  Click <strong>Edit</strong> on any partner card or <strong>+ Add Partner</strong> to manage Collaborations on the Homepage.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {active === 'annual_reports' && (
        <div>
          <div className="card ngo-card p-3 mb-4 d-flex flex-row justify-content-between align-items-center flex-wrap gap-2">
            <div>
              <h5 className="fw-bold text-ngo-primary mb-0">Annual Reports &amp; Audited Disclosures (/impact/reports)</h5>
              <div className="small text-muted">Add, edit, attach PDF links, or delete annual reports shown on the Annual Reports page.</div>
            </div>
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-ngo-primary btn-sm" onClick={() => setAnnualReportDraft({ ...EMPTY_ANNUAL_REPORT })}>
                + Add Annual Report
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => saveAnnualReportsList(DEFAULT_ANNUAL_REPORTS, 'Default Annual Reports restored.')}
              >
                Reset defaults
              </button>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-lg-7">
              <div className="d-grid gap-3">
                {annualReportItems.map((rep) => (
                  <div className="card ngo-card p-4" key={rep.id || rep.title}>
                    {rep.fiscalYear && (
                      <span className="badge bg-light text-ngo-secondary border align-self-start mb-2">{rep.fiscalYear}</span>
                    )}
                    <h5 className="fw-bold text-ngo-primary mb-1">{rep.title}</h5>
                    <p className="small text-muted mb-2">{rep.summary}</p>
                    {rep.documentUrl && <div className="small text-muted mb-2 text-truncate">Document: {rep.documentUrl}</div>}
                    <div className="d-flex gap-2">
                      <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setAnnualReportDraft({ ...EMPTY_ANNUAL_REPORT, ...rep })}>Edit</button>
                      <button type="button" className="btn btn-outline-danger btn-sm" disabled={saving} onClick={() => deleteAnnualReportItem(rep.id)}>Delete</button>
                    </div>
                  </div>
                ))}
                {annualReportItems.length === 0 && (
                  <div className="card ngo-card p-4 text-muted">No annual reports published yet. Click &ldquo;+ Add Annual Report&rdquo; to publish one.</div>
                )}
              </div>
            </div>
            <div className="col-lg-5">
              {annualReportDraft ? (
                <form className="card ngo-card p-4 sticky-top" style={{ top: 20 }} onSubmit={saveAnnualReportItem}>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h4 className="fw-bold text-ngo-primary mb-0">{annualReportDraft.id ? 'Edit Annual Report' : 'Add Annual Report'}</h4>
                    <button type="button" className="btn-close" aria-label="Close" onClick={() => setAnnualReportDraft(null)} />
                  </div>
                  <Field
                    label="Financial Year (e.g. 2025–2026)"
                    value={annualReportDraft.fiscalYear || ''}
                    onChange={(e) => setAnnualReportDraft({ ...annualReportDraft, fiscalYear: e.target.value })}
                    placeholder="2025–2026"
                  />
                  <Field
                    label="Report Title *"
                    required
                    value={annualReportDraft.title || ''}
                    onChange={(e) => setAnnualReportDraft({ ...annualReportDraft, title: e.target.value })}
                    placeholder="e.g. 2025–2026 Annual Activity & Impact Report"
                  />
                  <label className="form-label small fw-semibold w-100 mb-2">
                    Summary / Audited Highlights *
                    <textarea
                      className="form-control mt-1"
                      rows="4"
                      required
                      value={annualReportDraft.summary || ''}
                      onChange={(e) => setAnnualReportDraft({ ...annualReportDraft, summary: e.target.value })}
                    />
                  </label>
                  <Field
                    label="Report PDF / Document URL (optional)"
                    value={annualReportDraft.documentUrl || ''}
                    onChange={(e) => setAnnualReportDraft({ ...annualReportDraft, documentUrl: e.target.value })}
                    placeholder="https://... or /docs/annual-report-2025-26.pdf"
                  />
                  <div className="d-flex gap-2 mt-2">
                    <button type="submit" className="btn btn-ngo-primary flex-grow-1" disabled={saving}>{annualReportDraft.id ? 'Save Report' : 'Publish Report'}</button>
                    <button type="button" className="btn btn-outline-secondary" onClick={() => setAnnualReportDraft(null)}>Cancel</button>
                  </div>
                </form>
              ) : (
                <div className="card ngo-card p-4 text-muted">
                  Click <strong>Edit</strong> on any report or <strong>+ Add Annual Report</strong> to manage public disclosures.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {active === 'urgent' && (
        <div>
          <div className="card ngo-card p-3 mb-4 d-flex flex-row justify-content-between align-items-center flex-wrap gap-2">
            <div>
              <h5 className="fw-bold text-ngo-primary mb-0">Urgent Donation Requirements Cards</h5>
              <div className="small text-muted">Displayed in the &ldquo;Urgent Donation Requirements&rdquo; section on the public Homepage.</div>
            </div>
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-ngo-primary btn-sm" onClick={() => setUrgentDraft({ ...EMPTY_URGENT_CARD })}>
                + Add Urgent Card
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => saveUrgentCardsList(URGENT_DONATION_REQUIREMENTS, 'Default Urgent Donation cards restored.')}
              >
                Reset defaults
              </button>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-lg-7">
              <div className="row g-3">
                {urgentCards.map((card) => (
                  <div className="col-md-6" key={card.id}>
                    <div className={`card ngo-card overflow-hidden h-100 ${card.active === false ? 'opacity-75' : ''}`}>
                      <img src={card.imageUrl || '/images/thisaigal/thisaigal_community_outreach2.jpeg'} alt={card.title} className="admin-photo-preview" />
                      <div className="p-3 d-flex flex-column flex-grow-1">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="section-eyebrow">{card.eyebrow || 'Urgent need'}</span>
                          <span className={`badge ${card.active === false ? 'bg-secondary' : 'bg-success'}`}>{card.active === false ? 'Hidden' : 'Live'}</span>
                        </div>
                        <h5 className="fw-bold text-ngo-primary mb-1">{card.title}</h5>
                        <p className="small text-muted flex-grow-1 mb-2">{card.summary}</p>
                        <div className="small mb-2">
                          Raised <strong>₹{Number(card.raisedAmount || 0).toLocaleString('en-IN')}</strong> / Goal <strong>₹{Number(card.goalAmount || 0).toLocaleString('en-IN')}</strong>
                        </div>
                        <div className="d-flex gap-2 mt-auto">
                          <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setUrgentDraft({ ...card })}>Edit</button>
                          <button type="button" className="btn btn-outline-danger btn-sm" disabled={saving} onClick={() => deleteUrgentCard(card.id)}>Delete</button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="col-lg-5">
              {urgentDraft ? (
                <form className="card ngo-card p-4 sticky-top" style={{ top: 20 }} onSubmit={saveUrgentCard}>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h4 className="fw-bold text-ngo-primary mb-0">{urgentDraft.id ? 'Edit Urgent Donation Card' : 'Add Urgent Donation Card'}</h4>
                    <button type="button" className="btn-close" aria-label="Close" onClick={() => setUrgentDraft(null)} />
                  </div>
                  <Field label="Badge / Eyebrow" value={urgentDraft.eyebrow || ''} onChange={(e) => setUrgentDraft({ ...urgentDraft, eyebrow: e.target.value })} placeholder="Urgent relief" />
                  <Field label="Card Title *" required value={urgentDraft.title || ''} onChange={(e) => setUrgentDraft({ ...urgentDraft, title: e.target.value })} />
                  <label className="form-label small fw-semibold mb-2 w-100">
                    Summary *
                    <textarea className="form-control mt-1" rows="3" required value={urgentDraft.summary || ''} onChange={(e) => setUrgentDraft({ ...urgentDraft, summary: e.target.value })} />
                  </label>
                  <div className="row g-2">
                    <div className="col-sm-6"><Field label="Goal Amount (₹)" type="number" min="0" value={urgentDraft.goalAmount ?? 0} onChange={(e) => setUrgentDraft({ ...urgentDraft, goalAmount: e.target.value })} /></div>
                    <div className="col-sm-6"><Field label="Raised Amount (₹)" type="number" min="0" value={urgentDraft.raisedAmount ?? 0} onChange={(e) => setUrgentDraft({ ...urgentDraft, raisedAmount: e.target.value })} /></div>
                  </div>
                  <Field label="Donate Button Link" value={urgentDraft.link || '/donate'} onChange={(e) => setUrgentDraft({ ...urgentDraft, link: e.target.value })} />
                  <ImageInput label="Card Image (URL, Library, or Upload)" value={urgentDraft.imageUrl} onChange={(url) => setUrgentDraft({ ...urgentDraft, imageUrl: url })} onError={setError} />
                  <div className="form-check my-2">
                    <input id="urgentCardActive" type="checkbox" className="form-check-input" checked={urgentDraft.active !== false} onChange={(e) => setUrgentDraft({ ...urgentDraft, active: e.target.checked })} />
                    <label htmlFor="urgentCardActive" className="form-check-label small fw-semibold">Show on public Homepage</label>
                  </div>
                  <div className="d-flex gap-2 mt-2">
                    <button type="submit" className="btn btn-ngo-primary flex-grow-1" disabled={saving}>{urgentDraft.id ? 'Save card' : 'Add card'}</button>
                    <button type="button" className="btn btn-outline-secondary" onClick={() => setUrgentDraft(null)}>Cancel</button>
                  </div>
                </form>
              ) : (
                <div className="card ngo-card p-4 text-muted">
                  Click <strong>Edit</strong> on any Urgent Donation card or <strong>+ Add Urgent Card</strong> to add a new requirement card.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {section && (
        <div>
          <div className="card ngo-card p-3 mb-4 d-flex flex-row justify-content-between align-items-center flex-wrap gap-2">
            <div>
              <h5 className="fw-bold text-ngo-primary mb-0 text-capitalize">{section.label}</h5>
              <div className="small text-muted">{section.usage}</div>
            </div>
            <button type="button" className="btn btn-ngo-primary btn-sm" onClick={openNewCard}>
              + Add {section.label.replace(' cards', '')}
            </button>
          </div>

          <div className="row g-4">
            <div className="col-lg-7">
              <div className="row g-3">
                {items.map((item) => {
                  const previewImg = sanitizeImageUrl(item[section.imageKey] || item.image, section.fallbackImage);
                  return (
                    <div className="col-md-6" key={item.id}>
                      <div className="card ngo-card overflow-hidden h-100">
                        <img src={previewImg} alt={item[section.nameKey]} className="admin-photo-preview" />
                        <div className="p-3 d-flex flex-column flex-grow-1">
                          {item.code && <span className="badge bg-light text-ngo-secondary border align-self-start mb-1">{item.code}</span>}
                          <h5 className="fw-bold mb-1">{item[section.nameKey]}</h5>
                          {item.location && <div className="small text-muted mb-1">{item.location}</div>}
                          <p className="small text-muted mb-3 flex-grow-1">{item[section.descriptionKey]}</p>
                          <div className="d-flex gap-2 mt-auto">
                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm"
                              onClick={() => setDraft({ ...item, [section.imageKey]: item[section.imageKey] || item.image || section.fallbackImage })}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              disabled={saving}
                              onClick={() => deleteCardItem(item)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {items.length === 0 && (
                  <div className="col-12">
                    <div className="card ngo-card p-4 text-muted">No cards yet. Click &ldquo;+ Add&rdquo; to create one.</div>
                  </div>
                )}
              </div>
            </div>
            <div className="col-lg-5">
              {draft ? (
                <form className="card ngo-card p-4 sticky-top" style={{ top: 20 }} onSubmit={saveCardItem}>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h4 className="fw-bold text-ngo-primary mb-0">{draft.id ? `Edit ${section.label}` : `Add ${section.label}`}</h4>
                    <button type="button" className="btn-close" aria-label="Close" onClick={() => setDraft(null)} />
                  </div>
                  {active === 'institutions' && (
                    <div className="row g-2">
                      <div className="col-sm-4"><Field label="Code *" required value={draft.code || ''} onChange={(e) => setDraft({ ...draft, code: e.target.value })} placeholder="CEDIS" /></div>
                      <div className="col-sm-8"><Field label="Location" value={draft.location || ''} onChange={(e) => setDraft({ ...draft, location: e.target.value })} placeholder="Villuppuram, Tamil Nadu" /></div>
                    </div>
                  )}
                  <Field
                    label={active === 'institutions' ? 'Institution Name *' : 'Title *'}
                    required
                    value={draft[section.nameKey] || ''}
                    onChange={(e) => setDraft({ ...draft, [section.nameKey]: e.target.value })}
                  />
                  {active === 'campaigns' && (
                    <div className="row g-2">
                      <div className="col-sm-4"><Field label="Programme" value={draft.programme || ''} onChange={(e) => setDraft({ ...draft, programme: e.target.value })} /></div>
                      <div className="col-sm-4"><Field label="Goal Amount (₹)" type="number" min="0" value={draft.goalAmount ?? 0} onChange={(e) => setDraft({ ...draft, goalAmount: e.target.value })} /></div>
                      <div className="col-sm-4"><Field label="Raised Amount (₹)" type="number" min="0" value={draft.raisedAmount ?? 0} onChange={(e) => setDraft({ ...draft, raisedAmount: e.target.value })} /></div>
                    </div>
                  )}
                  {(active === 'news' || active === 'activities') && (
                    <Field label="Category" value={draft.category || ''} onChange={(e) => setDraft({ ...draft, category: e.target.value })} />
                  )}
                  {active === 'activities' && (
                    <div className="row g-2">
                      <div className="col-sm-5"><Field label="Date" type="date" value={draft.date || ''} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></div>
                      <div className="col-sm-7"><Field label="Location" value={draft.location || ''} onChange={(e) => setDraft({ ...draft, location: e.target.value })} /></div>
                    </div>
                  )}
                  <ImageInput
                    label="Card Image (URL, Library, or Upload)"
                    value={draft[section.imageKey] || draft.image || ''}
                    onChange={(url) => setDraft({ ...draft, [section.imageKey]: url, ...((active === 'institutions' || active === 'activities') ? { image: url } : {}) })}
                    onError={setError}
                  />
                  <label className="form-label small fw-semibold w-100 mb-2">
                    {active === 'institutions' ? 'Tagline' : 'Description / Summary'}
                    <textarea
                      className="form-control mt-1"
                      rows="3"
                      value={draft[section.descriptionKey] || ''}
                      onChange={(e) => setDraft({ ...draft, [section.descriptionKey]: e.target.value })}
                    />
                  </label>
                  {active === 'institutions' && (
                    <>
                      <Field label="URL Slug (e.g. cedis)" value={draft.slug || ''} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} />
                      <div className="row g-2">
                        <div className="col-sm-6"><Field label="Contact Email" value={draft.contactEmail || ''} onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })} /></div>
                        <div className="col-sm-6"><Field label="Contact Phone" value={draft.contactPhone || ''} onChange={(e) => setDraft({ ...draft, contactPhone: e.target.value })} /></div>
                      </div>
                      <label className="form-label small fw-semibold w-100 mb-2">
                        Introduction
                        <textarea className="form-control mt-1" rows="3" value={draft.introduction || ''} onChange={(e) => setDraft({ ...draft, introduction: e.target.value })} />
                      </label>
                      <label className="form-label small fw-semibold w-100 mb-2">
                        Mission &amp; Objectives
                        <textarea className="form-control mt-1" rows="2" value={draft.missionObjectives || ''} onChange={(e) => setDraft({ ...draft, missionObjectives: e.target.value })} />
                      </label>
                      <Field
                        label="Services (comma-separated)"
                        value={Array.isArray(draft.services) ? draft.services.join(', ') : (draft.services || '')}
                        onChange={(e) => setDraft({ ...draft, services: e.target.value })}
                      />
                      <Field
                        label="Key Activities (comma-separated)"
                        value={Array.isArray(draft.activities) ? draft.activities.join(', ') : (draft.activities || '')}
                        onChange={(e) => setDraft({ ...draft, activities: e.target.value })}
                      />
                    </>
                  )}
                  {active === 'programmes' && (
                    <>
                      <Field label="URL Slug" value={draft.slug || ''} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} />
                      <label className="form-label small fw-semibold w-100 mb-2">
                        Overview <span className="text-muted fw-normal">(Enter for paragraphs)</span>
                        <textarea className="form-control mt-1" rows="3" value={draft.overview || ''} onChange={(e) => setDraft({ ...draft, overview: e.target.value })} />
                      </label>
                      <label className="form-label small fw-semibold w-100 mb-2">
                        Problems Addressed
                        <textarea className="form-control mt-1" rows="2" value={draft.problemsAddressed || ''} onChange={(e) => setDraft({ ...draft, problemsAddressed: e.target.value })} />
                      </label>
                      <label className="form-label small fw-semibold w-100 mb-2">
                        Objectives
                        <textarea className="form-control mt-1" rows="2" value={draft.objectives || ''} onChange={(e) => setDraft({ ...draft, objectives: e.target.value })} />
                      </label>
                      <label className="form-label small fw-semibold w-100 mb-2">
                        Activities &amp; Services
                        <textarea className="form-control mt-1" rows="2" value={draft.activitiesServices || ''} onChange={(e) => setDraft({ ...draft, activitiesServices: e.target.value })} />
                      </label>
                      <Field label="Target Beneficiaries" value={draft.targetBeneficiaries || ''} onChange={(e) => setDraft({ ...draft, targetBeneficiaries: e.target.value })} />
                      <label className="form-label small fw-semibold w-100 mb-2">
                        Implementation Approach
                        <textarea className="form-control mt-1" rows="2" value={draft.implementationApproach || ''} onChange={(e) => setDraft({ ...draft, implementationApproach: e.target.value })} />
                      </label>
                    </>
                  )}
                  <div className="d-flex gap-2 mt-2">
                    <button type="submit" className="btn btn-ngo-primary flex-grow-1" disabled={saving}>{draft.id ? 'Save changes' : 'Add & publish'}</button>
                    <button type="button" className="btn btn-outline-secondary" onClick={() => setDraft(null)}>Cancel</button>
                  </div>
                </form>
              ) : (
                <div className="card ngo-card p-4 text-muted">
                  Select <strong>Edit</strong> on any card to update its title, description, or image—or click <strong>+ Add</strong> to create a new card.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
