-- ThisaiGal NGO Platform: link an existing Supabase Auth account to SUPER_ADMIN
--
-- Run in Supabase Dashboard -> SQL Editor as the postgres/database owner.
-- Replace the email below only when changing the administrator account.
-- This script does NOT set or expose a password. Manage passwords in
-- Supabase Dashboard -> Authentication -> Users, or use the app reset flow.

BEGIN;

INSERT INTO public.roles (name)
VALUES ('SUPER_ADMIN')
ON CONFLICT (name) DO NOTHING;

DO $$
DECLARE
  v_email text := lower(trim('thisaigalfoundation@gmail.com'));
  v_auth_id uuid;
  v_full_name text;
  v_role_id bigint;
BEGIN
  SELECT au.id,
         COALESCE(NULLIF(au.raw_user_meta_data ->> 'full_name', ''), split_part(au.email, '@', 1))
    INTO v_auth_id, v_full_name
    FROM auth.users au
   WHERE lower(au.email) = v_email
   LIMIT 1;

  IF v_auth_id IS NULL THEN
    RAISE EXCEPTION 'No Supabase Auth user exists for %; create/invite the user first.', v_email;
  END IF;

  SELECT id INTO v_role_id
    FROM public.roles
   WHERE name = 'SUPER_ADMIN';

  UPDATE public.users
     SET supabase_auth_id = v_auth_id,
         email = v_email,
         full_name = COALESCE(NULLIF(full_name, ''), v_full_name),
         role_id = v_role_id,
         active = TRUE,
         updated_at = NOW()
   WHERE lower(email) = v_email
      OR supabase_auth_id = v_auth_id;

  IF NOT FOUND THEN
    INSERT INTO public.users (
      supabase_auth_id, unique_id, full_name, email, role_id, permissions, active
    ) VALUES (
      v_auth_id,
      'TC-ADM-' || to_char(CURRENT_DATE, 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
      COALESCE(v_full_name, 'Platform Administrator'),
      v_email,
      v_role_id,
      '',
      TRUE
    );
  END IF;
END $$;

COMMIT;

-- Verify the role link (safe to run after the transaction).
SELECT u.id, u.email, u.active, r.name AS role, u.supabase_auth_id
  FROM public.users u
  JOIN public.roles r ON r.id = u.role_id
 WHERE lower(u.email) = lower('thisaigalfoundation@gmail.com');
