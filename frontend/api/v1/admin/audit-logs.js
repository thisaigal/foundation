import {
  getSupabaseAdmin,
  readJsonBody,
  requireAuthorizedAdmin,
  sendError
} from '../../_lib/serverContext.js';

const STORAGE_BUCKET = 'ngo-media';
const FREE_DB_LIMIT_BYTES = 500 * 1024 * 1024;
const FREE_STORAGE_LIMIT_BYTES = 1024 * 1024 * 1024;

const ANALYZED_TABLES = [
  { table: 'donations', label: 'Donations', adminPath: '/admin/donations', avgRowBytes: 760 },
  { table: 'transactions', label: 'Gateway Transactions', adminPath: '/admin/donations', avgRowBytes: 520 },
  { table: 'users', label: 'Users & Staff', adminPath: '/admin/users', avgRowBytes: 640 },
  { table: 'audit_logs', label: 'Audit Logs', adminPath: '/admin/audit-logs', avgRowBytes: 480 },
  { table: 'assistance_requests', label: 'Assistance Requests', adminPath: '/admin/assistance-requests', avgRowBytes: 1200 },
  { table: 'help_requests', label: 'Public Help Requests', adminPath: '/admin/help-requests', avgRowBytes: 1400 },
  { table: 'contributions', label: 'Help Pledges', adminPath: '/admin/contributions', avgRowBytes: 520 },
  { table: 'volunteers', label: 'Volunteers', adminPath: '/admin/volunteers', avgRowBytes: 680 },
  { table: 'partnerships', label: 'Partnerships', adminPath: '/admin/partnerships', avgRowBytes: 780 },
  { table: 'contact_messages', label: 'Contact Enquiries', adminPath: '/admin/enquiries', avgRowBytes: 720 },
  { table: 'newsletter_subscribers', label: 'Newsletter Subscribers', adminPath: '/admin/subscribers', avgRowBytes: 240 },
  { table: 'programmes', label: 'Programmes', adminPath: '/admin/programmes', avgRowBytes: 2400 },
  { table: 'institutions', label: 'Institutions', adminPath: '/admin/institutions', avgRowBytes: 1800 },
  { table: 'campaigns', label: 'Campaigns', adminPath: '/admin/campaigns', avgRowBytes: 1400 },
  { table: 'news', label: 'News & Events', adminPath: '/admin/news', avgRowBytes: 2200 },
  { table: 'activities', label: 'Activities', adminPath: '/admin/activities', avgRowBytes: 900 },
  { table: 'gallery', label: 'Photo Gallery', adminPath: '/admin/gallery', avgRowBytes: 450 },
  { table: 'success_stories', label: 'Success Stories', adminPath: '/admin/impact', avgRowBytes: 950 },
  { table: 'impact_statistics', label: 'Impact Statistics', adminPath: '/admin/impact', avgRowBytes: 220 },
  { table: 'site_settings', label: 'CMS Site Settings', adminPath: '/admin/content', avgRowBytes: 3500 }
];

async function listBucketFilesRecursive(supabaseAdmin, bucket, prefix = '') {
  const files = [];
  let offset = 0;
  const limit = 100;

  while (true) {
    const { data, error } = await supabaseAdmin.storage.from(bucket).list(prefix, {
      limit,
      offset,
      sortBy: { column: 'name', order: 'asc' }
    });
    if (error || !Array.isArray(data) || data.length === 0) break;

    for (const entry of data) {
      if (!entry?.name) continue;
      const fullPath = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.id === null || entry.metadata === null) {
        const nested = await listBucketFilesRecursive(supabaseAdmin, bucket, fullPath);
        files.push(...nested);
      } else {
        const { data: pub } = supabaseAdmin.storage.from(bucket).getPublicUrl(fullPath);
        files.push({
          name: entry.name,
          path: fullPath,
          sizeBytes: Number(entry.metadata?.size || 0),
          mimeType: entry.metadata?.mimetype || 'application/octet-stream',
          updatedAt: entry.updated_at || entry.created_at || null,
          publicUrl: pub?.publicUrl || ''
        });
      }
    }

    if (data.length < limit) break;
    offset += limit;
  }

  return files;
}

async function collectReferencedUrls(supabaseAdmin) {
  const [gallery, news, progs, camps, insts, stories, acts, settings] = await Promise.all([
    supabaseAdmin.from('gallery').select('file_url'),
    supabaseAdmin.from('news').select('image_url'),
    supabaseAdmin.from('programmes').select('hero_image_url'),
    supabaseAdmin.from('campaigns').select('image_url'),
    supabaseAdmin.from('institutions').select('hero_image_url'),
    supabaseAdmin.from('success_stories').select('image_url'),
    supabaseAdmin.from('activities').select('image_url'),
    supabaseAdmin.from('site_settings').select('setting_value')
  ]);

  const chunks = [];
  for (const res of [gallery, news, progs, camps, insts, stories, acts]) {
    for (const row of res?.data || []) {
      chunks.push(JSON.stringify(row));
    }
  }
  for (const row of settings?.data || []) {
    chunks.push(JSON.stringify(row));
  }
  return chunks.join('\n');
}

async function buildStorageReport(supabaseAdmin) {
  const [tableStats, bucketFiles, refBlob] = await Promise.all([
    Promise.all(
      ANALYZED_TABLES.map(async (item) => {
        try {
          const { count, error } = await supabaseAdmin
            .from(item.table)
            .select('*', { count: 'exact', head: true });
          const rowCount = error ? 0 : Number(count || 0);
          return {
            table: item.table,
            label: item.label,
            adminPath: item.adminPath,
            rows: rowCount,
            estimatedBytes: rowCount * item.avgRowBytes
          };
        } catch {
          return {
            table: item.table,
            label: item.label,
            adminPath: item.adminPath,
            rows: 0,
            estimatedBytes: 0
          };
        }
      })
    ),
    listBucketFilesRecursive(supabaseAdmin, STORAGE_BUCKET),
    collectReferencedUrls(supabaseAdmin)
  ]);

  let totalRows = 0;
  let estimatedDbBytes = 256 * 1024; // Base schema & index overhead
  for (const t of tableStats) {
    totalRows += t.rows;
    estimatedDbBytes += t.estimatedBytes;
  }

  let totalStorageBytes = 0;
  const analyzedFiles = bucketFiles.map((file) => {
    totalStorageBytes += file.sizeBytes;
    const inUse = Boolean(
      (file.path && refBlob.includes(file.path))
      || (file.publicUrl && refBlob.includes(file.publicUrl))
    );
    return { ...file, inUse };
  });

  const unusedFiles = analyzedFiles.filter((f) => !f.inUse);
  const unusedBytes = unusedFiles.reduce((sum, f) => sum + f.sizeBytes, 0);

  tableStats.sort((a, b) => b.rows - a.rows);
  analyzedFiles.sort((a, b) => b.sizeBytes - a.sizeBytes);

  return {
    plan: 'Supabase Free Plan',
    limits: {
      dbBytes: FREE_DB_LIMIT_BYTES,
      storageBytes: FREE_STORAGE_LIMIT_BYTES
    },
    database: {
      totalRows,
      estimatedBytes: estimatedDbBytes,
      percentUsed: Number(((estimatedDbBytes / FREE_DB_LIMIT_BYTES) * 100).toFixed(3)),
      tables: tableStats
    },
    storage: {
      bucket: STORAGE_BUCKET,
      fileCount: analyzedFiles.length,
      totalBytes: totalStorageBytes,
      unusedFileCount: unusedFiles.length,
      unusedBytes,
      percentUsed: Number(((totalStorageBytes / FREE_STORAGE_LIMIT_BYTES) * 100).toFixed(3)),
      files: analyzedFiles
    }
  };
}

export default async function handler(req, res) {
  try {
    const supabaseAdmin = getSupabaseAdmin();
    const admin = await requireAuthorizedAdmin(req, supabaseAdmin, { superAdminOnly: true });
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET') {
      if (url.searchParams.get('view') === 'storage') {
        const report = await buildStorageReport(supabaseAdmin);
        return res.status(200).json(report);
      }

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

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      if (body.action !== 'CLEANUP_STORAGE') {
        return res.status(400).json({ message: 'Unsupported action.' });
      }

      const target = String(body.target || '').trim().toUpperCase();
      let summary = '';

      if (target === 'OLD_AUDIT_LOGS') {
        const { data: logs } = await supabaseAdmin
          .from('audit_logs')
          .select('id')
          .order('created_at', { ascending: false })
          .range(25, 2000);
        const idsToDelete = (logs || []).map((r) => r.id).filter(Boolean);
        if (idsToDelete.length > 0) {
          const { error } = await supabaseAdmin.from('audit_logs').delete().in('id', idsToDelete);
          if (error) throw new Error(error.message);
        }
        summary = `Removed ${idsToDelete.length} older audit log entries (kept latest 25).`;
      } else if (target === 'PENDING_DONATIONS') {
        const { data: stale } = await supabaseAdmin
          .from('donations')
          .select('id')
          .in('status', ['PENDING', 'FAILED', 'CANCELLED']);
        const ids = (stale || []).map((d) => d.id).filter(Boolean);
        if (ids.length > 0) {
          await supabaseAdmin.from('transactions').delete().in('donation_id', ids);
          const { error } = await supabaseAdmin.from('donations').delete().in('id', ids);
          if (error) throw new Error(error.message);
        }
        summary = `Removed ${ids.length} pending/failed donation attempt(s) and linked transactions.`;
      } else if (target === 'READ_ENQUIRIES') {
        const { data: readRows } = await supabaseAdmin
          .from('contact_messages')
          .select('id')
          .neq('status', 'UNREAD');
        const ids = (readRows || []).map((r) => r.id).filter(Boolean);
        if (ids.length > 0) {
          const { error } = await supabaseAdmin.from('contact_messages').delete().in('id', ids);
          if (error) throw new Error(error.message);
        }
        summary = `Removed ${ids.length} read/resolved contact enquiry message(s).`;
      } else if (target === 'UNREFERENCED_MEDIA') {
        const report = await buildStorageReport(supabaseAdmin);
        const paths = report.storage.files.filter((f) => !f.inUse).map((f) => f.path);
        if (paths.length > 0) {
          const { error } = await supabaseAdmin.storage.from(STORAGE_BUCKET).remove(paths);
          if (error) throw new Error(error.message);
        }
        summary = `Deleted ${paths.length} unused uploaded file(s) from ${STORAGE_BUCKET} bucket.`;
      } else if (target === 'DELETE_MEDIA_FILE') {
        const filePath = String(body.path || '').trim().replace(/^\/+/, '');
        if (!filePath || filePath.includes('..')) {
          return res.status(400).json({ message: 'Valid storage file path is required.' });
        }
        const { error } = await supabaseAdmin.storage.from(STORAGE_BUCKET).remove([filePath]);
        if (error) throw new Error(error.message);
        summary = `Deleted ${filePath} from ${STORAGE_BUCKET} bucket.`;
      } else {
        return res.status(400).json({ message: `Unknown cleanup target: ${target}` });
      }

      try {
        await supabaseAdmin.from('audit_logs').insert({
          admin_user_id: admin.id,
          action: 'STORAGE_CLEANUP',
          entity_name: 'DatabaseStorage',
          entity_id: null,
          details: summary
        });
      } catch {
        // Ignore audit failure
      }

      const updated = await buildStorageReport(supabaseAdmin);
      return res.status(200).json({ message: summary, report: updated });
    }

    if (req.method === 'DELETE') {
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
