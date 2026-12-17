export default function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const supabaseUrl = Boolean((process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim());
  const supabaseServiceKey = Boolean((process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim());
  const razorpayKeyId = Boolean((process.env.RAZORPAY_KEY_ID || '').trim());
  const razorpayKeySecret = Boolean((process.env.RAZORPAY_KEY_SECRET || '').trim());

  return res.status(200).json({
    ok: supabaseUrl && supabaseServiceKey && razorpayKeyId && razorpayKeySecret,
    runtime: 'vercel-serverless',
    supabaseConfigured: supabaseUrl && supabaseServiceKey,
    razorpayConfigured: razorpayKeyId && razorpayKeySecret
  });
}
