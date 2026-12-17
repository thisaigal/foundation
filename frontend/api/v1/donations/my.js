import {
  getSupabaseAdmin,
  resolveAuthenticatedDbUser,
  sendError
} from '../../_lib/serverContext.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const authUser = await resolveAuthenticatedDbUser(req, supabaseAdmin);
    if (!authUser?.email) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    const { data, error } = await supabaseAdmin
      .from('donations')
      .select('*, transactions(gateway_order_id, gateway_payment_id, payment_status, verified_at)')
      .ilike('donor_email', authUser.email)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message || 'Unable to fetch donations.');
    }

    const rows = (data || []).map((row) => {
      const tx = Array.isArray(row.transactions) ? row.transactions[0] : row.transactions;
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
        gatewayOrderId: tx?.gateway_order_id || '',
        gatewayPaymentId: tx?.gateway_payment_id || '',
        verifiedAt: tx?.verified_at || null,
        createdAt: row.created_at
      };
    });

    return res.status(200).json(rows);
  } catch (err) {
    return sendError(res, err);
  }
}
