import {
  constantTimeEqualHex,
  hmacSha256Hex,
  readRawBody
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

  return res.status(200).json({ status: 'webhook verified' });
}
