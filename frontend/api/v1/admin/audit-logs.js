import {
  getSupabaseAdmin,
  readJsonBody,
  requireAuthorizedAdmin,
  sendError
} from '../../_lib/serverContext.js';

export default async function handler(req, res) {
  try {
    const supabaseAdmin = getSupabaseAdmin();
    await requireAuthorizedAdmin(req, supabaseAdmin, { superAdminOnly: true });

    if (req.method === 'GET') {
      const { data, error } = await supabaseAdmin
        .from('audit_logs')
        .select('id, action, entity_name, entity_id, details, created_at, adminUser:users(email, role:roles(name))')
        .order('created_at', { ascending: false })
        .limit(300);

      if (error) throw new Error(error.message);
      return res.status(200).json((data || []).map((row) => ({
        id: row.id,
        action: row.action,
        entityName: row.entity_name,
        entityId: row.entity_id,
        details: row.details,
        createdAt: row.created_at,
        adminUser: row.adminUser || null
      })));
    }

    if (req.method === 'DELETE') {
      const url = new URL(req.url, 'http://localhost');
      const body = req.headers['content-type']?.includes('json') ? await readJsonBody(req).catch(() => ({})) : {};
      const singleId = url.searchParams.get('id') || body.id;
      const ids = Array.isArray(body.ids)
        ? body.ids.map(Number).filter((n) => Number.isInteger(n) && n > 0)
        : (singleId ? [Number(singleId)].filter((n) => Number.isInteger(n) && n > 0) : []);

      if (ids.length === 0) {
        return res.status(400).json({ message: 'Valid audit log ID(s) are required.' });
      }

      const { error } = await supabaseAdmin.from('audit_logs').delete().in('id', ids);
      if (error) throw new Error(error.message);

      return res.status(200).json({ deleted: true, ids });
    }

    return res.status(405).json({ message: 'Method not allowed' });
  } catch (err) {
    return sendError(res, err);
  }
}
