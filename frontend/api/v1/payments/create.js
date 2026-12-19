import {
  callRazorpay,
  enforceRateLimit,
  getRazorpayCredentials,
  getSupabaseAdmin,
  readJsonBody,
  resolveAuthenticatedDbUser,
  sendError,
  verifyCheckoutToken
} from '../../_lib/serverContext.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    enforceRateLimit(req, { keyPrefix: 'payments-create', max: 30, windowMs: 60 * 1000 });
    const body = await readJsonBody(req);
    const donationId = Number(body.donationId);
    const checkoutToken = String(body.checkoutToken || '').trim();
    if (!Number.isInteger(donationId) || donationId <= 0) {
      return res.status(400).json({ message: 'Valid donationId is required.' });
    }

    const { keyId } = getRazorpayCredentials();
    const supabaseAdmin = getSupabaseAdmin();

    const { data: donation, error: donationErr } = await supabaseAdmin
      .from('donations')
      .select('*')
      .eq('id', donationId)
      .maybeSingle();

    if (donationErr) throw new Error(donationErr.message);
    if (!donation) {
      return res.status(404).json({ message: `Donation not found: ${donationId}` });
    }

    const hasValidToken = verifyCheckoutToken(donationId, checkoutToken);
    if (!hasValidToken) {
      const authUser = await resolveAuthenticatedDbUser(req, supabaseAdmin);
      const isOwner = authUser?.email
        && donation.donor_email
        && authUser.email.toLowerCase() === donation.donor_email.toLowerCase();
      if (!isOwner) {
        return res.status(403).json({ message: 'Checkout authorization token is missing or expired. Please start the donation again.' });
      }
    }
    if (donation.status === 'SUCCESS') {
      return res.status(400).json({ message: 'Donation has already been paid and verified.' });
    }
    if (donation.frequency !== 'ONE_TIME') {
      return res.status(400).json({ message: 'Only one-time donations are currently supported.' });
    }

    const amountPaise = Math.round(Number(donation.amount) * 100);
    if (!Number.isInteger(amountPaise) || amountPaise < 100) {
      return res.status(400).json({ message: 'Donation amount must be a valid INR amount.' });
    }

    const { data: existingTx, error: txFetchErr } = await supabaseAdmin
      .from('transactions')
      .select('*')
      .eq('donation_id', donationId)
      .maybeSingle();

    if (txFetchErr) throw new Error(txFetchErr.message);

    if (existingTx) {
      if (existingTx.payment_status === 'VERIFIED') {
        return res.status(400).json({ message: 'Donation order has already been verified.' });
      }
      if (existingTx.gateway_order_id && existingTx.gateway_order_id.startsWith('order_')) {
        return res.status(200).json({
          donationId: donation.id,
          gatewayOrderId: existingTx.gateway_order_id,
          keyId,
          amount: amountPaise,
          currency: 'INR',
          donorName: donation.donor_name,
          donorEmail: donation.donor_email,
          donorPhone: donation.donor_phone
        });
      }
    }

    const gatewayOrder = await callRazorpay('/orders', {
      method: 'POST',
      body: {
        amount: amountPaise,
        currency: 'INR',
        receipt: `donation-${donationId}`,
        notes: { donation_id: String(donationId) }
      }
    });

    if (
      !gatewayOrder?.id
      || !gatewayOrder.id.startsWith('order_')
      || Number(gatewayOrder.amount) !== amountPaise
      || gatewayOrder.currency !== 'INR'
    ) {
      throw new Error('Razorpay returned an invalid order response.');
    }

    if (existingTx) {
      const { error: updErr } = await supabaseAdmin
        .from('transactions')
        .update({ gateway_order_id: gatewayOrder.id, payment_status: 'CREATED' })
        .eq('id', existingTx.id);
      if (updErr) throw new Error(updErr.message);
    } else {
      const { error: insErr } = await supabaseAdmin
        .from('transactions')
        .insert({
          donation_id: donationId,
          gateway_order_id: gatewayOrder.id,
          payment_status: 'CREATED'
        });
      if (insErr) {
        if (insErr.code === '23505') {
          const { data: racedTx } = await supabaseAdmin
            .from('transactions')
            .select('gateway_order_id')
            .eq('donation_id', donationId)
            .maybeSingle();
          if (racedTx?.gateway_order_id?.startsWith('order_')) {
            return res.status(200).json({
              donationId: donation.id,
              gatewayOrderId: racedTx.gateway_order_id,
              keyId,
              amount: amountPaise,
              currency: 'INR',
              donorName: donation.donor_name,
              donorEmail: donation.donor_email,
              donorPhone: donation.donor_phone
            });
          }
        }
        throw new Error(insErr.message);
      }
    }

    return res.status(200).json({
      donationId: donation.id,
      gatewayOrderId: gatewayOrder.id,
      keyId,
      amount: amountPaise,
      currency: 'INR',
      donorName: donation.donor_name,
      donorEmail: donation.donor_email,
      donorPhone: donation.donor_phone
    });
  } catch (err) {
    return sendError(res, err);
  }
}
