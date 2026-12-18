import {
  generateGuestUniqueId,
  getSupabaseAdmin,
  readJsonBody,
  requireAuthorizedAdmin,
  sendError
} from '../../_lib/serverContext.js';

function normalizeDonationRecord(row) {
  const tx = Array.isArray(row.transactions) ? row.transactions[0] : row.transactions;
  return {
    id: row.id,
    donorUserId: row.donor_user_id,
    campaignId: row.campaign_id,
    programmeId: row.programme_id,
    donorUniqueId: row.donor_unique_id || '',
    donorName: row.donor_name,
    donorEmail: row.donor_email,
    donorPhone: row.donor_phone,
    amount: Number(row.amount || 0),
    frequency: row.frequency || 'ONE_TIME',
    purpose: row.purpose || '',
    status: row.status || 'PENDING',
    anonymousPublic: Boolean(row.anonymous_public),
    campaign: row.campaign?.title || '',
    programme: row.programme?.title || '',
    transactionId: tx?.id || null,
    gatewayOrderId: tx?.gateway_order_id || '',
    gatewayPaymentId: tx?.gateway_payment_id || '',
    transactionStatus: tx?.payment_status || row.status || 'PENDING',
    verifiedAt: tx?.verified_at || null,
    createdAt: row.created_at
  };
}

const SELECT_QUERY = '*, campaign:campaigns(title), programme:programmes(title), transactions(id, gateway_order_id, gateway_payment_id, payment_status, verified_at)';

export default async function handler(req, res) {
  try {
    const supabaseAdmin = getSupabaseAdmin();
    const admin = await requireAuthorizedAdmin(req, supabaseAdmin, {
      requiredPermission: 'DONATIONS',
      allowedRoles: ['DONATION_MANAGER']
    });

    if (req.method === 'GET') {
      const { data, error } = await supabaseAdmin
        .from('donations')
        .select(SELECT_QUERY)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return res.status(200).json((data || []).map(normalizeDonationRecord));
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const donorName = String(body.donorName || '').trim();
      const donorEmail = String(body.donorEmail || '').trim().toLowerCase();
      const donorPhone = String(body.donorPhone || '').trim();
      const amount = Number(body.amount);
      if (donorName.length < 2 || !donorEmail || !donorPhone || !Number.isFinite(amount) || amount < 1) {
        return res.status(400).json({ message: 'Valid donor name, email, phone, and amount (>= 1) are required.' });
      }
      const status = ['PENDING', 'SUCCESS', 'FAILED', 'REFUNDED'].includes(String(body.status || '').toUpperCase())
        ? String(body.status).toUpperCase()
        : 'SUCCESS';

      const { data: inserted, error } = await supabaseAdmin
        .from('donations')
        .insert({
          donor_unique_id: String(body.donorUniqueId || '').trim() || generateGuestUniqueId(),
          campaign_id: body.campaignId ? Number(body.campaignId) : null,
          programme_id: body.programmeId ? Number(body.programmeId) : null,
          donor_name: donorName,
          donor_email: donorEmail,
          donor_phone: donorPhone,
          amount: Number(amount.toFixed(2)),
          frequency: String(body.frequency || 'ONE_TIME').toUpperCase(),
          purpose: String(body.purpose || 'General Humanitarian Support').trim().slice(0, 180),
          status,
          anonymous_public: Boolean(body.anonymousPublic)
        })
        .select(SELECT_QUERY)
        .single();

      if (error) throw new Error(error.message);

      if (body.gatewayPaymentId || body.gatewayOrderId || status === 'SUCCESS') {
        await supabaseAdmin.from('transactions').insert({
          donation_id: inserted.id,
          gateway_order_id: String(body.gatewayOrderId || `MANUAL-ORD-${inserted.id}`).trim(),
          gateway_payment_id: body.gatewayPaymentId ? String(body.gatewayPaymentId).trim() : null,
          payment_status: status === 'SUCCESS' ? 'VERIFIED' : 'CREATED',
          verified_at: status === 'SUCCESS' ? new Date().toISOString() : null
        });
      }

      const { data: reloaded } = await supabaseAdmin
        .from('donations')
        .select(SELECT_QUERY)
        .eq('id', inserted.id)
        .single();

      await supabaseAdmin.from('audit_logs').insert({
        admin_user_id: admin.id,
        action: 'DONATION_CREATED_BY_ADMIN',
        entity_name: 'Donation',
        entity_id: inserted.id,
        details: `Recorded donation for ${donorName} (₹${amount.toFixed(2)})`
      });

      return res.status(200).json(normalizeDonationRecord(reloaded || inserted));
    }

    if (req.method === 'PATCH' || req.method === 'PUT') {
      const body = await readJsonBody(req);
      const id = Number(body.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: 'Valid donation ID is required.' });
      }

      const updates = {};
      if (body.donorName !== undefined) updates.donor_name = String(body.donorName).trim();
      if (body.donorEmail !== undefined) updates.donor_email = String(body.donorEmail).trim().toLowerCase();
      if (body.donorPhone !== undefined) updates.donor_phone = String(body.donorPhone).trim();
      if (body.donorUniqueId !== undefined) updates.donor_unique_id = String(body.donorUniqueId).trim() || null;
      if (body.amount !== undefined) {
        const amt = Number(body.amount);
        if (!Number.isFinite(amt) || amt <= 0) {
          return res.status(400).json({ message: 'Donation amount must be greater than 0.' });
        }
        updates.amount = Number(amt.toFixed(2));
      }
      if (body.frequency !== undefined) updates.frequency = String(body.frequency).trim().toUpperCase();
      if (body.purpose !== undefined) updates.purpose = String(body.purpose).trim().slice(0, 180);
      if (body.status !== undefined) updates.status = String(body.status).trim().toUpperCase();
      if (body.anonymousPublic !== undefined) updates.anonymous_public = Boolean(body.anonymousPublic);
      if (body.campaignId !== undefined) updates.campaign_id = body.campaignId ? Number(body.campaignId) : null;
      if (body.programmeId !== undefined) updates.programme_id = body.programmeId ? Number(body.programmeId) : null;

      const { data: updated, error } = await supabaseAdmin
        .from('donations')
        .update(updates)
        .eq('id', id)
        .select(SELECT_QUERY)
        .single();
      if (error) throw new Error(error.message);

      if (body.gatewayOrderId !== undefined || body.gatewayPaymentId !== undefined || body.status !== undefined) {
        const { data: existingTx } = await supabaseAdmin
          .from('transactions')
          .select('id, gateway_order_id, gateway_payment_id, payment_status, verified_at')
          .eq('donation_id', id)
          .maybeSingle();

        const nextStatus = updates.status || updated.status;
        if (existingTx) {
          await supabaseAdmin
            .from('transactions')
            .update({
              ...(body.gatewayOrderId !== undefined ? { gateway_order_id: String(body.gatewayOrderId).trim() || existingTx.gateway_order_id } : {}),
              ...(body.gatewayPaymentId !== undefined ? { gateway_payment_id: String(body.gatewayPaymentId).trim() || null } : {}),
              ...(body.status !== undefined ? {
                payment_status: nextStatus === 'SUCCESS' ? 'VERIFIED' : (nextStatus === 'PENDING' ? 'CREATED' : nextStatus),
                verified_at: nextStatus === 'SUCCESS' ? (existingTx.verified_at || new Date().toISOString()) : null
              } : {})
            })
            .eq('id', existingTx.id);
        } else if (body.gatewayOrderId || body.gatewayPaymentId || nextStatus === 'SUCCESS') {
          await supabaseAdmin.from('transactions').insert({
            donation_id: id,
            gateway_order_id: String(body.gatewayOrderId || `MANUAL-ORD-${id}`).trim(),
            gateway_payment_id: body.gatewayPaymentId ? String(body.gatewayPaymentId).trim() : null,
            payment_status: nextStatus === 'SUCCESS' ? 'VERIFIED' : 'CREATED',
            verified_at: nextStatus === 'SUCCESS' ? new Date().toISOString() : null
          });
        }
      }

      const { data: refreshed } = await supabaseAdmin
        .from('donations')
        .select(SELECT_QUERY)
        .eq('id', id)
        .single();

      await supabaseAdmin.from('audit_logs').insert({
        admin_user_id: admin.id,
        action: 'DONATION_UPDATED_BY_ADMIN',
        entity_name: 'Donation',
        entity_id: id,
        details: `Updated donation #${id} (${updated.donor_name}, status=${updated.status})`
      });

      return res.status(200).json(normalizeDonationRecord(refreshed || updated));
    }

    if (req.method === 'DELETE') {
      const url = new URL(req.url, 'http://localhost');
      const body = req.headers['content-type']?.includes('json') ? await readJsonBody(req).catch(() => ({})) : {};
      const singleId = url.searchParams.get('id') || body.id;
      const ids = Array.isArray(body.ids)
        ? body.ids.map(Number).filter((n) => Number.isInteger(n) && n > 0)
        : (singleId ? [Number(singleId)].filter((n) => Number.isInteger(n) && n > 0) : []);

      if (ids.length === 0) {
        return res.status(400).json({ message: 'Valid donation ID(s) are required.' });
      }

      const { data: existingList } = await supabaseAdmin
        .from('donations')
        .select('id, status, amount, campaign_id')
        .in('id', ids);

      await supabaseAdmin.from('transactions').delete().in('donation_id', ids);
      const { error } = await supabaseAdmin.from('donations').delete().in('id', ids);
      if (error) throw new Error(error.message);

      const decrements = new Map();
      for (const item of existingList || []) {
        if (item.status === 'SUCCESS' && item.campaign_id) {
          decrements.set(item.campaign_id, (decrements.get(item.campaign_id) || 0) + Number(item.amount || 0));
        }
      }
      for (const [campaignId, delta] of decrements.entries()) {
        const { data: camp } = await supabaseAdmin
          .from('campaigns')
          .select('id, raised_amount')
          .eq('id', campaignId)
          .maybeSingle();
        if (camp) {
          const nextRaised = Math.max(0, Number(camp.raised_amount || 0) - delta);
          await supabaseAdmin
            .from('campaigns')
            .update({ raised_amount: Number(nextRaised.toFixed(2)) })
            .eq('id', camp.id);
        }
      }

      await supabaseAdmin.from('audit_logs').insert({
        admin_user_id: admin.id,
        action: ids.length > 1 ? 'DONATIONS_BULK_DELETED_BY_ADMIN' : 'DONATION_DELETED_BY_ADMIN',
        entity_name: 'Donation',
        entity_id: ids.length === 1 ? ids[0] : null,
        details: ids.length > 1
          ? `Bulk deleted ${ids.length} donation records`
          : `Deleted donation record #${ids[0]} (status=${existingList?.[0]?.status || 'UNKNOWN'})`
      });

      return res.status(200).json({ deleted: true, ids, id: ids.length === 1 ? ids[0] : undefined });
    }

    return res.status(405).json({ message: 'Method not allowed' });
  } catch (err) {
    return sendError(res, err);
  }
}
