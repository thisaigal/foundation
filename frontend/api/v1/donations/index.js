import {
  generateGuestUniqueId,
  getSupabaseAdmin,
  readJsonBody,
  resolveAuthenticatedDbUser,
  sendError
} from '../../_lib/serverContext.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-\s()]{10,20}$/;

function normalizeDonation(row) {
  return {
    id: row.id,
    donorUserId: row.donor_user_id,
    campaignId: row.campaign_id,
    programmeId: row.programme_id,
    donorUniqueId: row.donor_unique_id,
    donorName: row.donor_name,
    donorEmail: row.donor_email,
    donorPhone: row.donor_phone,
    amount: Number(row.amount || 0),
    frequency: row.frequency,
    purpose: row.purpose,
    status: row.status,
    anonymousPublic: Boolean(row.anonymous_public),
    createdAt: row.created_at
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const body = await readJsonBody(req);
    const donorName = String(body.donorName || '').trim();
    const donorEmail = String(body.donorEmail || '').trim().toLowerCase();
    const donorPhone = String(body.donorPhone || '').trim();
    const amount = Number(body.amount);
    const frequency = String(body.frequency || 'ONE_TIME').trim().toUpperCase();
    const purpose = body.purpose ? String(body.purpose).trim().slice(0, 180) : 'General Humanitarian Support';
    const campaignId = body.campaignId ? Number(body.campaignId) : null;
    const programmeId = body.programmeId ? Number(body.programmeId) : null;
    const anonymousPublic = Boolean(body.anonymousPublic);

    if (donorName.length < 2) {
      return res.status(400).json({ message: 'Donor full name is required.' });
    }
    if (!EMAIL_RE.test(donorEmail)) {
      return res.status(400).json({ message: 'Valid donor email is required.' });
    }
    const phoneDigits = donorPhone.replace(/\D/g, '');
    if (!PHONE_RE.test(donorPhone) || phoneDigits.length < 10 || phoneDigits.length > 15) {
      return res.status(400).json({ message: 'Valid 10-15 digit phone number is required.' });
    }
    if (!Number.isFinite(amount) || amount < 1) {
      return res.status(400).json({ message: 'Valid donation amount (minimum ₹1) is required.' });
    }
    if (frequency !== 'ONE_TIME') {
      return res.status(400).json({ message: 'Only one-time donations are currently supported.' });
    }

    const supabaseAdmin = getSupabaseAdmin();
    const authUser = await resolveAuthenticatedDbUser(req, supabaseAdmin);

    let donorUserId = authUser?.id || null;
    let donorUniqueId = authUser?.unique_id || null;

    if (!donorUniqueId) {
      const existingUser = await supabaseAdmin
        .from('users')
        .select('id, unique_id')
        .ilike('email', donorEmail)
        .maybeSingle();
      if (existingUser.data) {
        donorUserId = donorUserId || existingUser.data.id;
        donorUniqueId = existingUser.data.unique_id || null;
      }
    }

    if (!donorUniqueId) {
      const priorGuest = await supabaseAdmin
        .from('donations')
        .select('donor_unique_id')
        .ilike('donor_email', donorEmail)
        .not('donor_unique_id', 'is', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      donorUniqueId = priorGuest.data?.donor_unique_id || generateGuestUniqueId();
    }

    const { data, error } = await supabaseAdmin
      .from('donations')
      .insert({
        donor_user_id: donorUserId,
        campaign_id: Number.isInteger(campaignId) && campaignId > 0 ? campaignId : null,
        programme_id: Number.isInteger(programmeId) && programmeId > 0 ? programmeId : null,
        donor_unique_id: donorUniqueId,
        donor_name: donorName,
        donor_email: donorEmail,
        donor_phone: donorPhone,
        amount: Number(amount.toFixed(2)),
        frequency,
        purpose,
        status: 'PENDING',
        anonymous_public: anonymousPublic
      })
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message || 'Unable to create donation record.');
    }

    return res.status(200).json(normalizeDonation(data));
  } catch (err) {
    return sendError(res, err);
  }
}
