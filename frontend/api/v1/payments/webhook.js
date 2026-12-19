import {
  constantTimeEqualHex,
  getSupabaseAdmin,
  hmacSha256Hex,
  readRawBody,
  sendError
} from '../../_lib/serverContext.js';

export const config = {
  api: {
    bodyParser: false
  }
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
    const signature = String(req.headers['x-razorpay-signature'] || '').trim();
    if (!webhookSecret || !signature) {
      return res.status(401).json({ status: 'invalid or missing signature' });
    }

    const rawPayload = await readRawBody(req);
    const expected = hmacSha256Hex(rawPayload, webhookSecret);
    if (!constantTimeEqualHex(expected, signature)) {
      return res.status(401).json({ status: 'invalid or missing signature' });
    }

    const event = JSON.parse(rawPayload || '{}');
    const eventName = String(event?.event || '');
    const paymentEntity = event?.payload?.payment?.entity;
    const orderEntity = event?.payload?.order?.entity;

    if (eventName === 'payment.captured' || eventName === 'order.paid') {
      const gatewayPaymentId = String(paymentEntity?.id || '').trim();
      const gatewayOrderId = String(paymentEntity?.order_id || orderEntity?.id || '').trim();

      if (gatewayPaymentId && gatewayOrderId) {
        const supabaseAdmin = getSupabaseAdmin();
        const { data: tx } = await supabaseAdmin
          .from('transactions')
          .select('*, donation:donations(*)')
          .eq('gateway_order_id', gatewayOrderId)
          .maybeSingle();

        const donation = tx ? (Array.isArray(tx.donation) ? tx.donation[0] : tx.donation) : null;
        if (tx && donation && tx.payment_status !== 'VERIFIED' && donation.status !== 'SUCCESS') {
          const expectedPaise = Math.round(Number(donation.amount || 0) * 100);
          const paidAmount = Number(paymentEntity?.amount ?? orderEntity?.amount_paid ?? expectedPaise);
          const currency = String(paymentEntity?.currency || orderEntity?.currency || 'INR');

          if (paidAmount === expectedPaise && currency === 'INR') {
            const { data: dup } = await supabaseAdmin
              .from('transactions')
              .select('id')
              .eq('gateway_payment_id', gatewayPaymentId)
              .maybeSingle();

            if (!dup) {
              const verifiedAt = new Date().toISOString();
              await supabaseAdmin
                .from('transactions')
                .update({
                  gateway_payment_id: gatewayPaymentId,
                  signature_hash: signature,
                  payment_status: 'VERIFIED',
                  verified_at: verifiedAt
                })
                .eq('id', tx.id)
                .neq('payment_status', 'VERIFIED');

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
                  action: 'WEBHOOK_PAYMENT_VERIFIED',
                  entity_name: 'Payment',
                  entity_id: donation.id,
                  details: `Webhook verified payment ${gatewayPaymentId} (${eventName})`
                });
              } catch {
                // Non-critical audit insert must never fail a verified webhook response
              }
            }
          }
        }
      }
    }

    return res.status(200).json({ status: 'webhook verified' });
  } catch (err) {
    return sendError(res, err);
  }
}
