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
  return {
    id: row.id,
    code: row.code,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    introduction: row.introduction,
    missionObjectives: row.mission_objectives,
    services: row.services,
    activities: row.activities,
    contactEmail: row.contact_email,
    contactPhone: row.contact_phone,
    location: row.location,
    heroImageUrl: row.hero_image_url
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
    publishedAt: row.published_at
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
      .eq('published', true)
      .order('id', { ascending: true });
    if (error || !data?.length) return null;
    return data.map(mapProgrammeRow);
  },

  async fetchCampaigns() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('campaigns')
      .select('*')
      .order('id', { ascending: true });
    if (error || !data?.length) return null;
    return data.map(mapCampaignRow);
  },

  async fetchInstitutions() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('institutions')
      .select('*')
      .order('id', { ascending: true });
    if (error || !data?.length) return null;
    return data.map(mapInstitutionRow);
  },

  async fetchNews() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('news')
      .select('*')
      .eq('published', true)
      .order('published_at', { ascending: false });
    if (error || !data?.length) return null;
    return data.map(mapNewsRow);
  },

  async fetchImpactStats() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('impact_statistics')
      .select('*')
      .order('id', { ascending: true });
    if (error || !data?.length) return null;
    return data.map(mapImpactRow);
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
    if (error || !data?.length) return null;
    return data.map((row) => ({
      id: row.id,
      displayName: row.display_name,
      category: row.category,
      categoryKey: row.category_key,
      location: row.location,
      urgency: row.urgency,
      status: row.status,
      verified: Boolean(row.verified),
      title: row.title,
      summary: row.summary,
      story: row.story,
      whyHelp: row.why_help,
      supportType: row.support_type,
      requiredAmount: Number(row.required_amount || 0),
      receivedAmount: Number(row.received_amount || 0),
      contributors: Number(row.contributors || 0),
      image: row.image_url,
      consent: Boolean(row.consent),
      appreciation: row.appreciation || '',
      completedAt: row.completed_at || null,
      updatedAt: row.updated_at ? String(row.updated_at).slice(0, 10) : '',
      updates: Array.isArray(row.updates) ? row.updates : []
    }));
  },

  async fetchActivities() {
    if (!this.isEnabled()) return null;
    const { data, error } = await supabase
      .from('activities')
      .select('*')
      .eq('published', true)
      .order('activity_date', { ascending: false });
    if (error || !data?.length) return null;
    return data.map((row) => ({
      id: row.id,
      title: row.title,
      category: row.category,
      date: row.activity_date,
      location: row.location,
      description: row.description,
      image: row.image_url
    }));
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
