import {
  callRazorpay,
  constantTimeEqualHex,
  enforceRateLimit,
  getRazorpayCredentials,
  getSupabaseAdmin,
  hmacSha256Hex,
  readJsonBody,
  sendError
} from '../../_lib/serverContext.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    enforceRateLimit(req, { keyPrefix: 'payments-verify', max: 30, windowMs: 60 * 1000 });
    const body = await readJsonBody(req);
    const donationId = Number(body.donationId);
    const gatewayOrderId = String(body.gatewayOrderId || '').trim();
    const gatewayPaymentId = String(body.gatewayPaymentId || '').trim();
    const signature = String(body.signature || '').trim();

    if (!Number.isInteger(donationId) || donationId <= 0 || !gatewayOrderId || !gatewayPaymentId || !signature) {
      return res.status(400).json({ message: 'donationId, gatewayOrderId, gatewayPaymentId, and signature are required.' });
    }

    const { keySecret } = getRazorpayCredentials();
    const supabaseAdmin = getSupabaseAdmin();

    const { data: duplicateTx } = await supabaseAdmin
      .from('transactions')
      .select('id')
      .eq('gateway_payment_id', gatewayPaymentId)
      .maybeSingle();

    if (duplicateTx) {
      return res.status(400).json({ message: 'Duplicate payment ID detected.' });
    }

    const { data: tx, error: txErr } = await supabaseAdmin
      .from('transactions')
      .select('*, donation:donations(*)')
      .eq('gateway_order_id', gatewayOrderId)
      .maybeSingle();

    if (txErr) throw new Error(txErr.message);
    if (!tx) {
      return res.status(404).json({ message: `Order not found: ${gatewayOrderId}` });
    }

    const donation = Array.isArray(tx.donation) ? tx.donation[0] : tx.donation;
    if (!donation || Number(donation.id) !== donationId) {
      return res.status(400).json({ message: 'Donation ID does not match payment order.' });
    }
    if (tx.payment_status === 'VERIFIED' || donation.status === 'SUCCESS') {
      return res.status(400).json({ message: 'Donation order has already been verified.' });
    }

    const expectedSig = hmacSha256Hex(`${gatewayOrderId}|${gatewayPaymentId}`, keySecret);
    if (!constantTimeEqualHex(expectedSig, signature)) {
      return res.status(400).json({ message: 'Invalid payment signature.' });
    }

    let gatewayPayment = await callRazorpay(`/payments/${encodeURIComponent(gatewayPaymentId)}`);
    const expectedAmountPaise = Math.round(Number(donation.amount) * 100);

    if (
      !gatewayPayment
      || gatewayPayment.id !== gatewayPaymentId
      || gatewayPayment.order_id !== gatewayOrderId
      || Number(gatewayPayment.amount) !== expectedAmountPaise
      || gatewayPayment.currency !== 'INR'
    ) {
      return res.status(400).json({ message: 'Razorpay payment is not captured for this donation.' });
    }

    if (gatewayPayment.status === 'authorized') {
      gatewayPayment = await callRazorpay(`/payments/${encodeURIComponent(gatewayPaymentId)}/capture`, {
        method: 'POST',
        body: { amount: expectedAmountPaise, currency: 'INR' }
      });
    }

    if (!gatewayPayment || gatewayPayment.status !== 'captured') {
      return res.status(400).json({ message: 'Razorpay payment is not captured for this donation.' });
    }

    const verifiedAt = new Date().toISOString();
    const { data: updatedTx, error: updTxErr } = await supabaseAdmin
      .from('transactions')
      .update({
        gateway_payment_id: gatewayPaymentId,
        signature_hash: signature,
        payment_status: 'VERIFIED',
        verified_at: verifiedAt
      })
      .eq('id', tx.id)
      .select('*')
      .single();

    if (updTxErr) throw new Error(updTxErr.message);

    const { data: updatedDonation } = await supabaseAdmin
      .from('donations')
      .update({ status: 'SUCCESS' })
      .eq('id', donation.id)
      .eq('status', 'PENDING')
      .select('id')
      .maybeSingle();

    if (updatedDonation && donation.campaign_id) {
      const { data: camp } = await supabaseAdmin
        .from('campaigns')
        .select('id, raised_amount')
        .eq('id', donation.campaign_id)
        .maybeSingle();
      if (camp) {
        const nextRaised = Number(camp.raised_amount || 0) + Number(donation.amount || 0);
        await supabaseAdmin
          .from('campaigns')
          .update({ raised_amount: Number(nextRaised.toFixed(2)) })
          .eq('id', camp.id);
      }
    }

    try {
      await supabaseAdmin.from('audit_logs').insert({
        admin_user_id: donation.donor_user_id || null,
        action: 'PAYMENT_VERIFIED',
        entity_name: 'Payment',
        entity_id: donation.id,
        details: `Verified gateway payment ${gatewayPaymentId}`
      });
    } catch {
      // Non-critical audit insert must never fail a verified payment response
    }

    return res.status(200).json({
      id: updatedTx.id,
      donationId: donation.id,
      gatewayOrderId: updatedTx.gateway_order_id,
      gatewayPaymentId: updatedTx.gateway_payment_id,
      paymentStatus: updatedTx.payment_status,
      verifiedAt: updatedTx.verified_at
    });
  } catch (err) {
    return sendError(res, err);
  }
}
