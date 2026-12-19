import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

function parsePermissions(raw) {
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== 'string') return [];
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

export function mapUserRow(row, fallbackUser = {}) {
  if (!row) return null;
  const roleName = row.role?.name || row.roles?.name || row.role || fallbackUser.role || 'DONOR';
  return {
    id: row.id,
    supabaseAuthId: row.supabase_auth_id || fallbackUser.supabaseAuthId || null,
    uniqueId: row.unique_id || fallbackUser.uniqueId || '',
    fullName: row.full_name || fallbackUser.fullName || '',
    email: row.email || fallbackUser.email || '',
    phone: row.phone || fallbackUser.phone || '',
    role: roleName,
    permissions: parsePermissions(row.permissions),
    active: row.active !== false,
    createdAt: row.created_at || fallbackUser.createdAt || null
  };
}

export function mapProgrammeRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    shortDescription: row.short_description,
    overview: row.overview,
    problemsAddressed: row.problems_addressed,
    objectives: row.objectives,
    activitiesServices: row.activities_services,
    targetBeneficiaries: row.target_beneficiaries,
    implementationApproach: row.implementation_approach,
    heroImageUrl: row.hero_image_url,
    published: row.published
  };
}

export function mapCampaignRow(row) {
  return {
    id: row.id,
    programmeId: row.programme_id,
    programme: row.programme?.title || '',
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    description: row.description,
    goalAmount: Number(row.goal_amount || 0),
    raisedAmount: Number(row.raised_amount || 0),
    status: row.status,
    featured: Boolean(row.featured),
    startDate: row.start_date,
    endDate: row.end_date,
    imageUrl: row.image_url
  };
}

export function mapInstitutionRow(row) {
  const imageUrl = row.hero_image_url || '';
  return {
    id: row.id,
    code: row.code,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline || '',
    introduction: row.introduction || '',
    missionObjectives: row.mission_objectives || '',
    services: row.services || '',
    activities: row.activities || '',
    contactEmail: row.contact_email || '',
    contactPhone: row.contact_phone || '',
    location: row.location || '',
    heroImageUrl: imageUrl,
    image: imageUrl
  };
}

export function mapNewsRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    summary: row.summary,
    content: row.content,
    imageUrl: row.image_url,
    published: row.published,
    publishedAt: row.published_at,
    date: row.published_at ? String(row.published_at).slice(0, 10) : ''
  };
}

export function mapImpactRow(row) {
  return {
    id: row.id,
    metricKey: row.metric_key,
    label: row.label,
    metricValue: Number(row.metric_value || 0),
    displaySuffix: row.display_suffix || ''
  };
}

export function mapGalleryRow(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category || '',
    src: row.file_url,
    mediaType: row.media_type || 'IMAGE',
    createdAt: row.created_at || null
  };
}

export function mapSuccessStoryRow(row) {
  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    location: row.location || '',
    imageUrl: row.image_url || '',
    published: row.published !== false,
    beneficiaryLabel: row.beneficiary_label || ''
  };
}

export function mapTestimonialRow(row) {
  return {
    id: row.id,
    authorName: row.author_name,
    roleLabel: row.role_label || '',
    quote: row.quote,
    published: row.published !== false
  };
}

export function mapVolunteerRow(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone || '',
    city: row.city || '',
    areaOfInterest: row.area_of_interest || '',
    availability: row.availability || '',
    motivation: row.motivation || '',
    status: row.status,
    appliedAt: row.applied_at || null
  };
}

export function mapPartnershipRow(row) {
  return {
    id: row.id,
    organisationName: row.organisation_name,
    contactPerson: row.contact_person,
    contactEmail: row.contact_email,
    contactPhone: row.contact_phone || '',
    partnershipType: row.partnership_type,
    proposalSummary: row.proposal_summary || '',
    status: row.status,
    createdAt: row.created_at || null
  };
}

export function mapContactMessageRow(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    subject: row.subject || '',
    message: row.message,
    status: row.status,
    createdAt: row.created_at || null
  };
}

export function mapSubscriberRow(row) {
  return {
    id: row.id,
    email: row.email,
    active: row.active,
    subscribedAt: row.subscribed_at || null
  };
}

export function mapAssistanceRequestRow(row) {
  return {
    id: row.id,
    referenceNumber: row.reference_number,
    verificationCode: row.verification_code || '',
    fullName: row.full_name,
    age: row.age || '',
    phone: row.phone || '',
    email: row.email || '',
    address: row.address || '',
    district: row.district || '',
    category: row.category,
    situation: row.situation,
    whyHelp: row.why_help || '',
    helpType: row.help_type || '',
    amount: Number(row.amount || 0),
    familyMembers: row.family_members || '',
    status: row.status,
    submittedAt: row.submitted_at || null,
    updates: Array.isArray(row.updates) ? row.updates : []
  };
}

export function mapHelpRequestRow(row) {
  return {
    id: row.id,
    displayName: row.display_name,
    category: row.category,
    categoryKey: row.category_key,
    location: row.location,
    urgency: row.urgency,
    status: row.status,
    verified: Boolean(row.verified),
    title: row.title,
    summary: row.summary || '',
    story: row.story || '',
    whyHelp: row.why_help || '',
    supportType: row.support_type || '',
    requiredAmount: Number(row.required_amount || 0),
    receivedAmount: Number(row.received_amount || 0),
    contributors: Number(row.contributors || 0),
    image: row.image_url || '',
    consent: Boolean(row.consent),
    appreciation: row.appreciation || '',
    completedAt: row.completed_at || null,
    updatedAt: row.updated_at ? String(row.updated_at).slice(0, 10) : '',
    updates: Array.isArray(row.updates) ? row.updates : []
  };
}

export function mapContributionRow(row) {
  return {
    id: row.id,
    requestId: row.help_request_id,
    helpRequestId: row.help_request_id,
    donorUserId: row.donor_user_id,
    donorName: row.donor_name,
    email: row.email,
    phone: row.phone || '',
    type: row.support_type || 'Financial Assistance',
    supportType: row.support_type || 'Financial Assistance',
    amount: Number(row.pledged_amount || 0),
    pledgedAmount: Number(row.pledged_amount || 0),
    message: row.message || '',
    anonymousPublic: Boolean(row.anonymous_public),
    status: row.status || 'PENDING_VERIFICATION',
    createdAt: row.created_at ? String(row.created_at).slice(0, 10) : ''
  };
}

async function findProgrammeId(item) {
  if (item.programmeId) return item.programmeId;
  const programmeName = item.programme?.trim();
  if (!programmeName) return null;
  const { data, error } = await supabase
    .from('programmes')
    .select('id')
    .eq('title', programmeName)
    .maybeSingle();
  if (error) throw error;
  return data?.id || null;
}

export function mapDonationRow(row) {
  return {
    id: row.id,
    donorUserId: row.donor_user_id,
    donorUniqueId: row.donor_unique_id,
    campaignId: row.campaign_id,
    programmeId: row.programme_id,
    donorName: row.donor_name,
    donorEmail: row.donor_email,
    donorPhone: row.donor_phone,
    amount: Number(row.amount || 0),
    frequency: row.frequency,
    purpose: row.purpose,
    status: row.status,
    anonymousPublic: Boolean(row.anonymous_public),
    createdAt: row.created_at ? String(row.created_at).slice(0, 10) : ''
  };
}

export function mapActivityRow(row) {
  const img = row.image_url || '';
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    date: row.activity_date,
    location: row.location,
    description: row.description,
    image: img,
    imageUrl: img,
    published: row.published !== false
  };
}

export const supabaseDataService = {
  isEnabled: () => isSupabaseConfigured && Boolean(supabase),

  async fetchUserProfile({ supabaseAuthId, email }) {
    if (!this.isEnabled()) return null;
    let query = supabase
      .from('users')
      .select('id, supabase_auth_id, unique_id, full_name, email, phone, permissions, active, created_at, role:roles(name)');

    if (supabaseAuthId) {
      query = query.eq('supabase_auth_id', supabaseAuthId);
    } else if (email) {
      query = query.eq('email', email.trim().toLowerCase());
    } else {
      return null;
    }

    const { data, error } = await query.maybeSingle();
    if (error || !data) return null;
    return mapUserRow(data);
  },

  async fetchProgrammes() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('programmes')
      .select('*')
      .order('id', { ascending: true });
    if (error) throw error;
    return (data || []).map(mapProgrammeRow);
  },

  async fetchCampaigns() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('campaigns')
      .select('*, programme:programmes(title)')
      .order('id', { ascending: true });
    if (error) throw error;
    return (data || []).map(mapCampaignRow);
  },

  async fetchInstitutions() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('institutions')
      .select('*')
      .order('id', { ascending: true });
    if (error) throw error;
    return (data || []).map(mapInstitutionRow);
  },

  async fetchNews() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('news')
      .select('*')
      .order('published_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(mapNewsRow);
  },

  async fetchImpactStats() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('impact_statistics')
      .select('*')
      .order('id', { ascending: true });
    if (error) throw error;
    return (data || []).map(mapImpactRow);
  },

  async fetchGallery() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('gallery')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(mapGalleryRow);
  },

  async fetchSuccessStories() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('success_stories')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(mapSuccessStoryRow);
  },

  async fetchTestimonials() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('testimonials')
      .select('*')
      .order('id', { ascending: false });
    if (error) throw error;
    return (data || []).map(mapTestimonialRow);
  },

  async fetchVolunteers() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase.from('volunteers').select('*').order('applied_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(mapVolunteerRow);
  },

  async fetchPartnerships() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase.from('partnerships').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(mapPartnershipRow);
  },

  async fetchContactMessages() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(mapContactMessageRow);
  },

  async fetchSubscribers() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase.from('newsletter_subscribers').select('*').order('subscribed_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(mapSubscriberRow);
  },

  async fetchAssistanceRequests() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('assistance_requests')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(mapAssistanceRequestRow);
  },

  async fetchContributions() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('contributions')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(mapContributionRow);
  },

  async fetchAllSiteSettings() {
    if (!this.isEnabled()) return {};
    const { data, error } = await supabase
      .from('site_settings')
      .select('setting_key, setting_value');
    if (error) throw error;
    return (data || []).reduce((acc, row) => {
      if (row?.setting_key) acc[row.setting_key] = row.setting_value;
      return acc;
    }, {});
  },

  async fetchSiteSetting(key) {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('site_settings')
      .select('setting_value')
      .eq('setting_key', key)
      .maybeSingle();
    if (error) throw error;
    return data?.setting_value ?? null;
  },

  async saveSiteSetting(key, value) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for website content updates.');
    const { data, error } = await supabase
      .from('site_settings')
      .upsert({ setting_key: key, setting_value: value }, { onConflict: 'setting_key' })
      .select('setting_key, setting_value')
      .single();
    if (error) throw error;
    return data.setting_value;
  },

  async uploadAdminImage(file) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for image uploads.');
    const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
    const extensionByType = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
    if (!file || !allowedTypes.has(file.type)) {
      throw new Error('Choose a JPEG, PNG, or WEBP image.');
    }
    if (file.size < 1 || file.size > 5 * 1024 * 1024) {
      throw new Error('Image files must be between 1 byte and 5 MB.');
    }

    const objectId = globalThis.crypto?.randomUUID?.()
      || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const path = `admin/${new Date().toISOString().slice(0, 10)}/${objectId}.${extensionByType[file.type]}`;
    const { error } = await supabase.storage
      .from('ngo-media')
      .upload(path, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false
      });
    if (error) throw error;

    const { data } = supabase.storage.from('ngo-media').getPublicUrl(path);
    if (!data?.publicUrl) throw new Error('Supabase did not return a public image URL.');
    return { publicUrl: data.publicUrl, path };
  },

  async updateContentCard(section, item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for website content updates.');
    const resolvedImage = item.heroImageUrl ?? item.imageUrl ?? item.image;
    const tableBySection = {
      programmes: {
        table: 'programmes',
        payload: {
          ...(item.title !== undefined ? { title: item.title } : {}),
          ...(resolvedImage !== undefined ? { hero_image_url: resolvedImage } : {}),
          ...(item.shortDescription !== undefined ? { short_description: item.shortDescription } : {})
        },
        map: mapProgrammeRow
      },
      institutions: {
        table: 'institutions',
        payload: {
          ...(item.name !== undefined ? { name: item.name } : {}),
          ...(resolvedImage !== undefined ? { hero_image_url: resolvedImage } : {}),
          ...(item.tagline !== undefined ? { tagline: item.tagline } : {}),
          ...(item.location !== undefined ? { location: item.location } : {})
        },
        map: mapInstitutionRow
      },
      campaigns: {
        table: 'campaigns',
        payload: {
          ...(item.title !== undefined ? { title: item.title } : {}),
          ...(resolvedImage !== undefined ? { image_url: resolvedImage } : {}),
          ...(item.summary !== undefined ? { summary: item.summary } : {})
        },
        select: '*, programme:programmes(title)',
        map: mapCampaignRow
      },
      news: {
        table: 'news',
        payload: {
          ...(item.title !== undefined ? { title: item.title } : {}),
          ...(resolvedImage !== undefined ? { image_url: resolvedImage } : {}),
          ...(item.summary !== undefined ? { summary: item.summary } : {})
        },
        map: mapNewsRow
      }
    };
    const config = tableBySection[section];
    if (!config || !item?.id) throw new Error('Unsupported content section or missing record ID.');
    const { data, error } = await supabase
      .from(config.table)
      .update(config.payload)
      .eq('id', item.id)
      .select(config.select || '*')
      .single();
    if (error) throw error;
    return config.map(data);
  },

  async createProgramme(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for website content updates.');
    const { data, error } = await supabase
      .from('programmes')
      .insert({
        slug: item.slug,
        title: item.title,
        short_description: item.shortDescription,
        overview: item.overview || null,
        problems_addressed: item.problemsAddressed || null,
        objectives: item.objectives || null,
        activities_services: item.activitiesServices || null,
        target_beneficiaries: item.targetBeneficiaries || null,
        implementation_approach: item.implementationApproach || null,
        hero_image_url: item.heroImageUrl || null,
        published: item.published !== false
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapProgrammeRow(data);
  },

  async updateProgramme(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for website content updates.');
    const { data, error } = await supabase
      .from('programmes')
      .update({
        slug: item.slug,
        title: item.title,
        short_description: item.shortDescription,
        overview: item.overview || null,
        problems_addressed: item.problemsAddressed || null,
        objectives: item.objectives || null,
        activities_services: item.activitiesServices || null,
        target_beneficiaries: item.targetBeneficiaries || null,
        implementation_approach: item.implementationApproach || null,
        hero_image_url: item.heroImageUrl || null,
        published: item.published !== false
      })
      .eq('id', item.id)
      .select('*')
      .single();
    if (error) throw error;
    return mapProgrammeRow(data);
  },

  async deleteProgramme(id) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for website content updates.');
    const { error } = await supabase.from('programmes').delete().eq('id', id);
    if (error) throw error;
  },

  async createInstitution(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for website content updates.');
    const toText = (val) => (Array.isArray(val) ? val.join(', ') : (val || null));
    const { data, error } = await supabase
      .from('institutions')
      .insert({
        code: item.code,
        slug: item.slug,
        name: item.name,
        tagline: item.tagline || null,
        introduction: item.introduction || null,
        mission_objectives: item.missionObjectives || null,
        services: toText(item.services),
        activities: toText(item.activities),
        contact_email: item.contactEmail || null,
        contact_phone: item.contactPhone || null,
        location: item.location || null,
        hero_image_url: item.heroImageUrl || item.image || null
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapInstitutionRow(data);
  },

  async updateInstitution(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for website content updates.');
    const toText = (val) => (Array.isArray(val) ? val.join(', ') : (val || null));
    const { data, error } = await supabase
      .from('institutions')
      .update({
        code: item.code,
        slug: item.slug,
        name: item.name,
        tagline: item.tagline || null,
        introduction: item.introduction || null,
        mission_objectives: item.missionObjectives || null,
        services: toText(item.services),
        activities: toText(item.activities),
        contact_email: item.contactEmail || null,
        contact_phone: item.contactPhone || null,
        location: item.location || null,
        hero_image_url: item.heroImageUrl || item.image || null
      })
      .eq('id', item.id)
      .select('*')
      .single();
    if (error) throw error;
    return mapInstitutionRow(data);
  },

  async deleteInstitution(id) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for website content updates.');
    const { error } = await supabase.from('institutions').delete().eq('id', id);
    if (error) throw error;
  },

  async createCampaign(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for website content updates.');
    const programmeId = await findProgrammeId(item);
    const { data, error } = await supabase
      .from('campaigns')
      .insert({
        programme_id: programmeId,
        slug: item.slug,
        title: item.title,
        summary: item.summary || null,
        description: item.description || null,
        goal_amount: Number(item.goalAmount || 0),
        raised_amount: Math.max(0, Number(item.raisedAmount || 0)),
        status: item.status || 'ACTIVE',
        featured: Boolean(item.featured),
        image_url: item.imageUrl || null
      })
      .select('*, programme:programmes(title)')
      .single();
    if (error) throw error;
    return mapCampaignRow(data);
  },

  async updateCampaign(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for website content updates.');
    const programmeId = await findProgrammeId(item);
    const { data, error } = await supabase
      .from('campaigns')
      .update({
        programme_id: programmeId,
        title: item.title,
        summary: item.summary || null,
        description: item.description || null,
        goal_amount: Number(item.goalAmount || 0),
        raised_amount: Math.max(0, Number(item.raisedAmount ?? 0)),
        status: item.status || 'ACTIVE',
        featured: Boolean(item.featured),
        image_url: item.imageUrl || null
      })
      .eq('id', item.id)
      .select('*, programme:programmes(title)')
      .single();
    if (error) throw error;
    return mapCampaignRow(data);
  },

  async resetAllCampaignsToZero() {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for campaign updates.');
    const { data, error } = await supabase
      .from('campaigns')
      .update({ raised_amount: 0, status: 'ACTIVE' })
      .gte('id', 0)
      .select('*, programme:programmes(title)');
    if (error) throw error;
    return (data || []).map(mapCampaignRow);
  },

  async deleteCampaign(id) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for website content updates.');
    const { error } = await supabase.from('campaigns').delete().eq('id', id);
    if (error) throw error;
  },

  async createNews(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for website content updates.');
    const { data, error } = await supabase
      .from('news')
      .insert({
        slug: item.slug,
        title: item.title,
        category: item.category,
        summary: item.summary || null,
        content: item.content,
        image_url: item.imageUrl || null,
        published: item.published !== false
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapNewsRow(data);
  },

  async updateNews(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for website content updates.');
    const { data, error } = await supabase
      .from('news')
      .update({
        slug: item.slug,
        title: item.title,
        category: item.category,
        summary: item.summary || null,
        content: item.content,
        image_url: item.imageUrl || null,
        published: item.published !== false
      })
      .eq('id', item.id)
      .select('*')
      .single();
    if (error) throw error;
    return mapNewsRow(data);
  },

  async deleteNews(id) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for website content updates.');
    const { error } = await supabase.from('news').delete().eq('id', id);
    if (error) throw error;
  },

  async saveGalleryItem(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for gallery management.');
    const record = {
      title: item.title,
      category: item.category || 'General',
      file_url: item.src,
      media_type: 'IMAGE'
    };
    const query = item.id
      ? supabase.from('gallery').update(record).eq('id', item.id)
      : supabase.from('gallery').insert(record);
    const { data, error } = await query.select('*').single();
    if (error) throw error;
    return mapGalleryRow(data);
  },

  async deleteGalleryItem(id) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for gallery management.');
    const { data: existing } = await supabase.from('gallery').select('file_url').eq('id', id).maybeSingle();
    const { error } = await supabase.from('gallery').delete().eq('id', id);
    if (error) throw error;

    const url = String(existing?.file_url || '');
    const marker = '/storage/v1/object/public/ngo-media/';
    const idx = url.indexOf(marker);
    if (idx !== -1) {
      const storagePath = decodeURIComponent(url.slice(idx + marker.length));
      if (storagePath) {
        await supabase.storage.from('ngo-media').remove([storagePath]).catch(() => {});
      }
    }
  },

  async createImpactStatistic(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for impact content updates.');
    const { data, error } = await supabase
      .from('impact_statistics')
      .insert({
        metric_key: item.metricKey,
        label: item.label,
        metric_value: Number(item.metricValue || 0),
        display_suffix: item.displaySuffix || ''
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapImpactRow(data);
  },

  async updateImpactStatistic(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for impact content updates.');
    if (item.id) {
      const { data, error } = await supabase
        .from('impact_statistics')
        .update({
          label: item.label,
          metric_value: Number(item.metricValue || 0),
          display_suffix: item.displaySuffix || '',
          updated_at: new Date().toISOString()
        })
        .eq('id', item.id)
        .select('*')
        .single();
      if (error) throw error;
      return mapImpactRow(data);
    }

    if (!item.metricKey) {
      throw new Error('Cannot identify which impact metric to update.');
    }

    const { data, error } = await supabase
      .from('impact_statistics')
      .upsert({
        metric_key: item.metricKey,
        label: item.label,
        metric_value: Number(item.metricValue || 0),
        display_suffix: item.displaySuffix || '',
        updated_at: new Date().toISOString()
      }, { onConflict: 'metric_key' })
      .select('*')
      .single();
    if (error) throw error;
    return mapImpactRow(data);
  },

  async deleteImpactStatistic(idOrItem) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for impact content updates.');
    const id = typeof idOrItem === 'object' && idOrItem !== null ? idOrItem.id : idOrItem;
    const metricKey = typeof idOrItem === 'object' && idOrItem !== null ? idOrItem.metricKey : null;
    if (id) {
      const { data, error } = await supabase.from('impact_statistics').delete().eq('id', id).select('id');
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Permission denied or metric record no longer exists in Supabase.');
      }
      return;
    }
    if (metricKey) {
      const { error } = await supabase.from('impact_statistics').delete().eq('metric_key', metricKey);
      if (error) throw error;
    }
  },

  async saveSuccessStory(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for impact content updates.');
    const cleanImage = item.imageUrl || null;
    if (cleanImage && cleanImage.length > 255) {
      throw new Error('Story image URL exceeds 255 characters. Please upload via Storage or pick a shorter URL.');
    }
    const record = {
      title: item.title,
      summary: item.summary,
      location: item.location || null,
      image_url: cleanImage,
      published: item.published !== false
    };
    const query = item.id
      ? supabase.from('success_stories').update(record).eq('id', item.id)
      : supabase.from('success_stories').insert(record);
    const { data, error } = await query.select('*').single();
    if (error) throw error;
    return mapSuccessStoryRow(data);
  },

  async deleteSuccessStory(id) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for impact content updates.');
    if (!id) return;
    const { data, error } = await supabase.from('success_stories').delete().eq('id', id).select('id');
    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error('Permission denied or story record no longer exists in Supabase.');
    }
  },

  async updateVolunteerStatus(id, status) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for volunteer management.');
    const { data, error } = await supabase
      .from('volunteers')
      .update({ status })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return mapVolunteerRow(data);
  },

  async updateVolunteer(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for volunteer management.');
    const { data, error } = await supabase
      .from('volunteers')
      .update({
        full_name: item.fullName,
        email: item.email,
        phone: item.phone || null,
        city: item.city || null,
        area_of_interest: item.areaOfInterest || null,
        availability: item.availability || null,
        status: item.status || 'PENDING'
      })
      .eq('id', item.id)
      .select('*')
      .single();
    if (error) throw error;
    return mapVolunteerRow(data);
  },

  async deleteVolunteer(id) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for volunteer management.');
    const { error } = await supabase.from('volunteers').delete().eq('id', id);
    if (error) throw error;
  },

  async updatePartnershipStatus(id, status) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for partnership management.');
    const { data, error } = await supabase
      .from('partnerships')
      .update({ status })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return mapPartnershipRow(data);
  },

  async updatePartnership(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for partnership management.');
    const { data, error } = await supabase
      .from('partnerships')
      .update({
        organisation_name: item.organisationName,
        contact_person: item.contactPerson,
        contact_email: item.contactEmail,
        contact_phone: item.contactPhone || null,
        partnership_type: item.partnershipType,
        proposal_summary: item.proposalSummary || null,
        status: item.status || 'NEW'
      })
      .eq('id', item.id)
      .select('*')
      .single();
    if (error) throw error;
    return mapPartnershipRow(data);
  },

  async deletePartnership(id) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for partnership management.');
    const { error } = await supabase.from('partnerships').delete().eq('id', id);
    if (error) throw error;
  },

  async updateContactMessageStatus(id, status) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for enquiry management.');
    const { data, error } = await supabase
      .from('contact_messages')
      .update({ status })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return mapContactMessageRow(data);
  },

  async updateContactMessage(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for enquiry management.');
    const { data, error } = await supabase
      .from('contact_messages')
      .update({
        name: item.name,
        email: item.email,
        phone: item.phone || null,
        subject: item.subject || null,
        message: item.message,
        status: item.status || 'UNREAD'
      })
      .eq('id', item.id)
      .select('*')
      .single();
    if (error) throw error;
    return mapContactMessageRow(data);
  },

  async deleteContactMessage(id) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for enquiry management.');
    const { error } = await supabase.from('contact_messages').delete().eq('id', id);
    if (error) throw error;
  },

  async updateSubscriberStatus(id, active) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for subscriber management.');
    const { data, error } = await supabase
      .from('newsletter_subscribers')
      .update({ active: Boolean(active) })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return mapSubscriberRow(data);
  },

  async deleteSubscriber(id) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for subscriber management.');
    const { error } = await supabase.from('newsletter_subscribers').delete().eq('id', id);
    if (error) throw error;
  },

  async createHelpRequest(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for help request management.');
    const { data, error } = await supabase
      .from('help_requests')
      .insert({
        id: item.id,
        display_name: item.displayName,
        category: item.category,
        category_key: item.categoryKey,
        location: item.location,
        urgency: item.urgency || 'MEDIUM',
        status: item.status || 'PUBLISHED',
        verified: ['VERIFIED', 'PUBLISHED', 'ASSISTANCE_IN_PROGRESS', 'PARTIALLY_FULFILLED', 'COMPLETED'].includes(item.status || 'PUBLISHED'),
        title: item.title,
        summary: item.summary || '',
        story: item.story || '',
        why_help: item.whyHelp || '',
        support_type: item.supportType || '',
        required_amount: Number(item.requiredAmount || 0),
        received_amount: Number(item.receivedAmount || 0),
        contributors: Number(item.contributors || 0),
        image_url: item.image || '/images/thisaigal/thisaigal_community_outreach2.jpeg',
        consent: item.consent !== false,
        updates: Array.isArray(item.updates) ? item.updates : ['Verified and published by trust team.']
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapHelpRequestRow(data);
  },

  async updateHelpRequest(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for help request management.');
    const status = item.status || 'PUBLISHED';
    const { data, error } = await supabase
      .from('help_requests')
      .update({
        display_name: item.displayName,
        category: item.category,
        category_key: item.categoryKey,
        location: item.location,
        urgency: item.urgency || 'MEDIUM',
        status,
        verified: ['VERIFIED', 'PUBLISHED', 'ASSISTANCE_IN_PROGRESS', 'PARTIALLY_FULFILLED', 'COMPLETED'].includes(status),
        title: item.title,
        summary: item.summary || '',
        story: item.story || '',
        why_help: item.whyHelp || '',
        support_type: item.supportType || '',
        required_amount: Number(item.requiredAmount || 0),
        received_amount: Number(item.receivedAmount || 0),
        contributors: Number(item.contributors || 0),
        image_url: item.image || '/images/thisaigal/thisaigal_community_outreach2.jpeg',
        consent: item.consent !== false,
        appreciation: item.appreciation || null,
        updates: Array.isArray(item.updates) ? item.updates : []
      })
      .eq('id', item.id)
      .select('*')
      .single();
    if (error) throw error;
    return mapHelpRequestRow(data);
  },

  async updateHelpRequestStatus(id, status) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for help request management.');
    const { data, error } = await supabase
      .from('help_requests')
      .update({ status, verified: ['VERIFIED', 'PUBLISHED', 'ASSISTANCE_IN_PROGRESS', 'PARTIALLY_FULFILLED', 'COMPLETED'].includes(status) })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return mapHelpRequestRow(data);
  },

  async deleteHelpRequest(id) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for help request management.');
    const { error } = await supabase.from('help_requests').delete().eq('id', id);
    if (error) throw error;
  },

  async updateAssistanceRequestStatus(id, status, note, currentUpdates = []) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for assistance request management.');
    const { data, error } = await supabase
      .from('assistance_requests')
      .update({ status, updates: [...currentUpdates, note] })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return mapAssistanceRequestRow(data);
  },

  async updateAssistanceRequest(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for assistance request management.');
    const { data, error } = await supabase
      .from('assistance_requests')
      .update({
        full_name: item.fullName,
        age: item.age || null,
        phone: item.phone || '',
        email: item.email || null,
        address: item.address || null,
        district: item.district || null,
        category: item.category,
        situation: item.situation,
        why_help: item.whyHelp || null,
        help_type: item.helpType || null,
        amount: Number(item.amount || 0),
        family_members: item.familyMembers || null,
        status: item.status || 'PENDING_VERIFICATION',
        updates: Array.isArray(item.updates) ? item.updates : []
      })
      .eq('id', item.id)
      .select('*')
      .single();
    if (error) throw error;
    return mapAssistanceRequestRow(data);
  },

  async deleteAssistanceRequest(id) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for assistance request management.');
    const { error } = await supabase.from('assistance_requests').delete().eq('id', id);
    if (error) throw error;
  },

  async submitContribution(record) {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('contributions')
      .insert({
        id: record.id,
        help_request_id: record.requestId || record.helpRequestId || null,
        donor_user_id: typeof record.donorUserId === 'number' ? record.donorUserId : null,
        donor_name: record.donorName,
        email: record.email,
        phone: record.phone || null,
        support_type: record.type || record.supportType || 'Financial Assistance',
        pledged_amount: Number(record.amount || record.pledgedAmount || 0),
        message: record.message || null,
        anonymous_public: Boolean(record.anonymousPublic),
        status: record.status || 'PENDING_VERIFICATION'
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapContributionRow(data);
  },

  async updateContributionStatus(id, status) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for contribution management.');
    const { data, error } = await supabase
      .from('contributions')
      .update({ status })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return mapContributionRow(data);
  },

  async updateContribution(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for contribution management.');
    const { data, error } = await supabase
      .from('contributions')
      .update({
        donor_name: item.donorName,
        email: item.email,
        phone: item.phone || null,
        support_type: item.type || item.supportType || 'Financial Assistance',
        pledged_amount: Number(item.amount ?? item.pledgedAmount ?? 0),
        message: item.message || null,
        anonymous_public: Boolean(item.anonymousPublic),
        status: item.status || 'PENDING_VERIFICATION'
      })
      .eq('id', item.id)
      .select('*')
      .single();
    if (error) throw error;
    return mapContributionRow(data);
  },

  async deleteContribution(id) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for contribution management.');
    const { error } = await supabase.from('contributions').delete().eq('id', id);
    if (error) throw error;
  },

  async fetchAdminUsers() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('users')
      .select('id, supabase_auth_id, unique_id, full_name, email, phone, permissions, active, created_at, role:roles(name)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map((row) => mapUserRow(row));
  },

  async updateAdminUserAccess(userId, { role, permissions, active }) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured.');
    let roleId;
    if (role) {
      const { data: roleRow, error: roleErr } = await supabase
        .from('roles')
        .select('id')
        .eq('name', role)
        .single();
      if (roleErr || !roleRow) throw roleErr || new Error('Role not found.');
      roleId = roleRow.id;
    }
    const payload = {
      ...(roleId ? { role_id: roleId } : {}),
      ...(permissions !== undefined
        ? { permissions: role === 'TRUST_STAFF' ? permissions.join(',') : '' }
        : {}),
      ...(typeof active === 'boolean' ? { active } : {})
    };
    const { data, error } = await supabase
      .from('users')
      .update(payload)
      .eq('id', userId)
      .select('id, supabase_auth_id, unique_id, full_name, email, phone, permissions, active, created_at, role:roles(name)')
      .single();
    if (error) throw error;
    return mapUserRow(data);
  },

  async fetchAuditLogs() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('audit_logs')
      .select('id, action, entity_name, entity_id, details, created_at, adminUser:users(email, role:roles(name))')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    return (data || []).map((row) => ({
      id: row.id,
      action: row.action,
      entityName: row.entity_name,
      entityId: row.entity_id,
      details: row.details,
      createdAt: row.created_at,
      adminUser: row.adminUser || null
    }));
  },

  async createDonation(payload) {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('donations')
      .insert({
        donor_user_id: typeof payload.donorUserId === 'number' ? payload.donorUserId : null,
        donor_unique_id: payload.donorUniqueId || null,
        campaign_id: payload.campaignId || null,
        programme_id: payload.programmeId || null,
        donor_name: payload.donorName,
        donor_email: payload.donorEmail,
        donor_phone: payload.donorPhone,
        amount: payload.amount,
        frequency: payload.frequency || 'ONE_TIME',
        purpose: payload.purpose || null,
        status: 'PENDING',
        anonymous_public: Boolean(payload.anonymousPublic)
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapDonationRow(data);
  },

  async fetchMyDonations(email) {
    if (!this.isEnabled() || !email) return null;
    const { data, error } = await supabase
      .from('donations')
      .select('*')
      .ilike('donor_email', email.trim())
      .order('created_at', { ascending: false });
    if (error) return null;
    return (data || []).map(mapDonationRow);
  },

  async submitVolunteer(payload) {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('volunteers')
      .insert({
        full_name: payload.fullName,
        email: payload.email,
        phone: payload.phone,
        city: payload.city || null,
        area_of_interest: payload.areaOfInterest || null,
        availability: payload.availability || null,
        motivation: payload.motivation || null,
        status: 'PENDING'
      })
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },

  async submitPartnership(payload) {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('partnerships')
      .insert({
        organisation_name: payload.organisationName,
        contact_person: payload.contactPerson,
        contact_email: payload.contactEmail,
        contact_phone: payload.contactPhone || null,
        partnership_type: payload.partnershipType,
        proposal_summary: payload.proposalSummary || null,
        status: 'NEW'
      })
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },

  async submitContact(payload) {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('contact_messages')
      .insert({
        name: payload.name,
        email: payload.email,
        phone: payload.phone || null,
        subject: payload.subject || null,
        message: payload.message,
        status: 'UNREAD'
      })
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },

  async subscribeNewsletter(email) {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('newsletter_subscribers')
      .upsert({ email: email.trim().toLowerCase(), active: true }, { onConflict: 'email' })
      .select('*')
      .single();
    if (error) throw error;
    return data;
  },

  async fetchHelpRequests() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('help_requests')
      .select('*')
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(mapHelpRequestRow);
  },

  async fetchActivities() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('activities')
      .select('*')
      .order('activity_date', { ascending: false });
    if (error) throw error;
    return (data || []).map(mapActivityRow);
  },

  async createActivity(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for activity management.');
    const { data, error } = await supabase
      .from('activities')
      .insert({
        id: item.id || `activity-${Date.now()}`,
        title: item.title,
        category: item.category || 'Community action',
        activity_date: item.date || new Date().toISOString().slice(0, 10),
        location: item.location || 'Villuppuram, Tamil Nadu',
        description: item.description || '',
        image_url: item.imageUrl || item.image || null,
        published: item.published !== false
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapActivityRow(data);
  },

  async updateActivity(item) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for activity management.');
    const { data, error } = await supabase
      .from('activities')
      .update({
        title: item.title,
        category: item.category || 'Community action',
        activity_date: item.date || new Date().toISOString().slice(0, 10),
        location: item.location || 'Villuppuram, Tamil Nadu',
        description: item.description || '',
        image_url: item.imageUrl || item.image || null,
        published: item.published !== false
      })
      .eq('id', item.id)
      .select('*')
      .single();
    if (error) throw error;
    return mapActivityRow(data);
  },

  async deleteActivity(id) {
    if (!this.isEnabled()) throw new Error('Supabase is not configured for activity management.');
    const { error } = await supabase.from('activities').delete().eq('id', id);
    if (error) throw error;
  },

  async fetchDonations() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('donations')
      .select('*, campaign:campaigns(title), programme:programmes(title), transactions(id, gateway_order_id, gateway_payment_id, payment_status, verified_at)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map((row) => {
      const tx = Array.isArray(row.transactions) ? row.transactions[0] : row.transactions;
      return {
        ...mapDonationRow(row),
        transactionId: tx?.id || null,
        campaign: row.campaign?.title || '',
        programme: row.programme?.title || '',
        gatewayOrderId: tx?.gateway_order_id || '',
        gatewayPaymentId: tx?.gateway_payment_id || '',
        transactionStatus: tx?.payment_status || row.status || 'PENDING',
        verifiedAt: tx?.verified_at || null
      };
    });
  },

  async fetchReportRecords() {
    if (!this.isEnabled()) return null;
    const [usersRes, donationsRes] = await Promise.all([
      supabase
        .from('users')
        .select('id, unique_id, full_name, email, phone, active, created_at, role:roles(name)')
        .order('created_at', { ascending: false }),
      supabase
        .from('donations')
        .select('id, donor_unique_id, donor_name, donor_email, donor_phone, amount, frequency, purpose, status, anonymous_public, created_at, campaign:campaigns(title), programme:programmes(title), transactions(id, gateway_order_id, gateway_payment_id, payment_status, verified_at)')
        .order('created_at', { ascending: false })
    ]);

    if (usersRes.error) throw usersRes.error;
    if (donationsRes.error) throw donationsRes.error;

    const signups = (usersRes.data || []).map((u) => ({
      id: u.id,
      memberId: u.unique_id || '',
      fullName: u.full_name || '',
      email: u.email || '',
      phone: u.phone || '',
      role: u.role?.name || 'DONOR',
      active: u.active !== false,
      signedUpAt: u.created_at || null
    }));

    const payments = (donationsRes.data || []).map((d) => {
      const tx = Array.isArray(d.transactions) ? d.transactions[0] : d.transactions;
      return {
        transactionId: tx?.id || `don-${d.id}`,
        donationId: d.id,
        donorUniqueId: d.donor_unique_id || '',
        donorName: d.donor_name || '',
        donorEmail: d.donor_email || '',
        donorPhone: d.donor_phone || '',
        anonymousPublic: Boolean(d.anonymous_public),
        amount: Number(d.amount || 0),
        frequency: d.frequency || 'ONE_TIME',
        donationStatus: d.status || 'PENDING',
        transactionStatus: tx?.payment_status || d.status || 'PENDING',
        purpose: d.purpose || '',
        campaign: d.campaign?.title || '',
        programme: d.programme?.title || '',
        gatewayOrderId: tx?.gateway_order_id || '',
        gatewayPaymentId: tx?.gateway_payment_id || '',
        createdAt: d.created_at || null,
        verifiedAt: tx?.verified_at || null
      };
    });

    return { signups, payments };
  },

  async submitAssistanceRequest(record) {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('assistance_requests')
      .insert({
        id: record.id,
        reference_number: record.referenceNumber,
        verification_code: record.verificationCode,
        applicant_user_id: typeof record.applicantUserId === 'number' ? record.applicantUserId : null,
        full_name: record.fullName,
        age: record.age || null,
        phone: record.phone,
        email: record.email || null,
        address: record.address || null,
        district: record.district || null,
        category: record.category,
        situation: record.situation,
        why_help: record.whyHelp || null,
        help_type: record.helpType || null,
        amount: Number(record.amount || 0),
        family_members: record.familyMembers || null,
        status: record.status || 'PENDING_VERIFICATION',
        submitted_at: record.submittedAt,
        updates: record.updates || []
      })
      .select('id, reference_number, status')
      .single();
    if (error) throw error;
    return data;
  },

  async lookupAssistanceRequest(referenceNumber, verifier) {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase.rpc('lookup_assistance_request', {
      p_reference_number: referenceNumber,
      p_verifier: verifier
    });
    if (error) return null;
    return data || null;
  }
};
