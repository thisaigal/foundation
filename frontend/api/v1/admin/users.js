import crypto from 'node:crypto';
import {
  deleteSupabaseAuthUsersByIdentity,
  getSupabaseAdmin,
  readJsonBody,
  requireAuthorizedAdmin,
  sendError,
  validateMandatoryPhone,
  verifyRealEmailAddress
} from '../../_lib/serverContext.js';

function mapDbUser(row) {
  const roleName = typeof row.role === 'string' ? row.role : row.role?.name || 'DONOR';
  const permissions = Array.isArray(row.permissions)
    ? row.permissions
    : String(row.permissions || '').split(',').map((p) => p.trim()).filter(Boolean);
  return {
    id: row.id,
    supabaseAuthId: row.supabase_auth_id || null,
    uniqueId: row.unique_id || '',
    fullName: row.full_name || '',
    email: row.email || '',
    phone: row.phone || '',
    role: roleName,
    permissions,
    active: row.active !== false,
    createdAt: row.created_at || null
  };
}

function generateMemberId(role) {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const prefix = role === 'SUPER_ADMIN'
    ? 'ADM'
    : role === 'ASSISTANCE_APPLICANT'
      ? 'APP'
      : role === 'DONOR'
        ? 'DNR'
        : 'STF';
  return `TC-${prefix}-${year}-${suffix}`;
}

export default async function handler(req, res) {
  try {
    const supabaseAdmin = getSupabaseAdmin();
    const admin = await requireAuthorizedAdmin(req, supabaseAdmin, {
      superAdminOnly: true
    });

    if (req.method === 'GET') {
      const { data, error } = await supabaseAdmin
        .from('users')
        .select('id, supabase_auth_id, unique_id, full_name, email, phone, permissions, active, created_at, role:roles(name)')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return res.status(200).json((data || []).map(mapDbUser));
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const fullName = String(body.fullName || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const phone = String(body.phone || '').trim();
      const role = String(body.role || 'TRUST_STAFF').trim().toUpperCase();
      const permissions = Array.isArray(body.permissions) ? body.permissions : [];

      if (fullName.length < 2) {
        return res.status(400).json({ message: 'Valid full name is required.' });
      }
      const verifiedEmail = await verifyRealEmailAddress(email);
      const verifiedPhone = validateMandatoryPhone(phone);

      const { data: roleRow, error: roleErr } = await supabaseAdmin
        .from('roles')
        .select('id, name')
        .eq('name', role)
        .maybeSingle();
      if (roleErr || !roleRow) {
        return res.status(400).json({ message: `Unknown role: ${role}` });
      }

      const { data: existing } = await supabaseAdmin
        .from('users')
        .select('id')
        .ilike('email', verifiedEmail)
        .maybeSingle();
      if (existing) {
        return res.status(409).json({ message: 'An account with this email already exists.' });
      }

      // Clean up any orphaned Supabase Auth record left over after a prior user deletion
      await deleteSupabaseAuthUsersByIdentity(supabaseAdmin, { email: verifiedEmail });

      const { data: invited, error: inviteErr } = await supabaseAdmin.auth.admin.inviteUserByEmail(verifiedEmail, {
        data: { full_name: fullName, phone: verifiedPhone, role }
      });
      if (inviteErr) {
        return res.status(400).json({ message: inviteErr.message || 'Could not invite user via Supabase Auth.' });
      }

      const supabaseAuthId = invited?.user?.id || null;
      const permStr = role === 'TRUST_STAFF' ? permissions.join(',') : '';

      const { data: syncedRow } = supabaseAuthId
        ? await supabaseAdmin.from('users').select('id').eq('supabase_auth_id', supabaseAuthId).maybeSingle()
        : { data: null };

      let saved;
      if (syncedRow) {
        const { data: updated, error: updErr } = await supabaseAdmin
          .from('users')
          .update({
            full_name: fullName,
            phone: verifiedPhone,
            role_id: roleRow.id,
            permissions: permStr,
            active: true
          })
          .eq('id', syncedRow.id)
          .select('id, supabase_auth_id, unique_id, full_name, email, phone, permissions, active, created_at, role:roles(name)')
          .single();
        if (updErr) throw new Error(updErr.message);
        saved = updated;
      } else {
        const { data: inserted, error: insErr } = await supabaseAdmin
          .from('users')
          .insert({
            supabase_auth_id: supabaseAuthId,
            unique_id: generateMemberId(role),
            full_name: fullName,
            email: verifiedEmail,
            phone: verifiedPhone,
            role_id: roleRow.id,
            permissions: permStr,
            active: true
          })
          .select('id, supabase_auth_id, unique_id, full_name, email, phone, permissions, active, created_at, role:roles(name)')
          .single();
        if (insErr) throw new Error(insErr.message);
        saved = inserted;
      }

      await supabaseAdmin.from('audit_logs').insert({
        admin_user_id: admin.id,
        action: 'USER_INVITED_BY_ADMIN',
        entity_name: 'User',
        entity_id: saved.id,
        details: `Invited ${email} as ${role}`
      });

      return res.status(200).json({
        ...mapDbUser(saved),
        message: `Invitation email sent to ${email} (${role}).`
      });
    }

    if (req.method === 'PATCH' || req.method === 'PUT') {
      const body = await readJsonBody(req);
      const userId = Number(body.id);
      if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ message: 'Valid user ID is required.' });
      }

      const isSelf = Number(admin.id) === userId;
      const updates = {};
      if (body.fullName !== undefined) updates.full_name = String(body.fullName).trim();
      if (body.phone !== undefined) updates.phone = String(body.phone).trim() || null;

      if (body.role !== undefined && !isSelf) {
        const nextRole = String(body.role).trim().toUpperCase();
        const { data: roleRow, error: roleErr } = await supabaseAdmin
          .from('roles')
          .select('id')
          .eq('name', nextRole)
          .maybeSingle();
        if (roleErr || !roleRow) {
          return res.status(400).json({ message: `Unknown role: ${nextRole}` });
        }
        updates.role_id = roleRow.id;
        if (body.permissions !== undefined) {
          updates.permissions = nextRole === 'TRUST_STAFF'
            ? (Array.isArray(body.permissions) ? body.permissions.join(',') : String(body.permissions))
            : '';
        }
      } else if (body.permissions !== undefined && !isSelf) {
        updates.permissions = Array.isArray(body.permissions) ? body.permissions.join(',') : String(body.permissions);
      }

      if (typeof body.active === 'boolean' && !isSelf) {
        updates.active = body.active;
      }

      const { data: updated, error } = await supabaseAdmin
        .from('users')
        .update(updates)
        .eq('id', userId)
        .select('id, supabase_auth_id, unique_id, full_name, email, phone, permissions, active, created_at, role:roles(name)')
        .single();
      if (error) throw new Error(error.message);

      if (updated?.supabase_auth_id && (body.fullName !== undefined || body.phone !== undefined || body.role !== undefined)) {
        await supabaseAdmin.auth.admin.updateUserById(updated.supabase_auth_id, {
          user_metadata: {
            full_name: updated.full_name,
            phone: updated.phone || '',
            role: updated.role?.name || 'DONOR'
          }
        }).catch(() => {});
      }

      await supabaseAdmin.from('audit_logs').insert({
        admin_user_id: admin.id,
        action: 'USER_UPDATED_BY_ADMIN',
        entity_name: 'User',
        entity_id: userId,
        details: `Updated user ${updated.email} (role=${updated.role?.name}, active=${updated.active})`
      });

      return res.status(200).json(mapDbUser(updated));
    }

    if (req.method === 'DELETE') {
      const url = new URL(req.url, 'http://localhost');
      const body = req.headers['content-type']?.includes('json') ? await readJsonBody(req).catch(() => ({})) : {};
      const userId = Number(url.searchParams.get('id') || body.id);
      if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({ message: 'Valid user ID is required.' });
      }
      if (Number(admin.id) === userId) {
        return res.status(400).json({ message: 'You cannot delete your own administrator account.' });
      }

      const { data: target } = await supabaseAdmin
        .from('users')
        .select('id, email, supabase_auth_id')
        .eq('id', userId)
        .maybeSingle();

      if (!target) {
        return res.status(404).json({ message: 'User account not found.' });
      }

      await deleteSupabaseAuthUsersByIdentity(supabaseAdmin, {
        supabaseAuthId: target.supabase_auth_id,
        email: target.email
      });

      const { error: delErr } = await supabaseAdmin.from('users').delete().eq('id', userId);
      if (delErr) throw new Error(delErr.message);

      try {
        await supabaseAdmin.from('audit_logs').insert({
          admin_user_id: admin.id,
          action: 'USER_DELETED_BY_ADMIN',
          entity_name: 'User',
          entity_id: null,
          details: `Permanently deleted account ${target.email} from database and Supabase Auth`
        });
      } catch {
        // Ignore non-critical audit insert failures
      }

      return res.status(200).json({ deleted: true, id: userId, email: target.email });
    }

    return res.status(405).json({ message: 'Method not allowed' });
  } catch (err) {
    return sendError(res, err);
  }
}
