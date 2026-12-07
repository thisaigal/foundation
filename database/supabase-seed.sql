-- ============================================================================
-- NGO-PLATFORM (TrustConnect) — Supabase PostgreSQL Seed Data
-- ============================================================================
-- Safe to re-run (uses ON CONFLICT DO NOTHING).
-- ============================================================================

INSERT INTO public.roles (name) VALUES
  ('SUPER_ADMIN'),
  ('TRUST_STAFF'),
  ('DONOR'),
  ('ASSISTANCE_APPLICANT'),
  ('CONTENT_ADMIN'),
  ('DONATION_MANAGER'),
  ('VOLUNTEER_MANAGER'),
  ('PARTNERSHIP_MANAGER')
ON CONFLICT (name) DO NOTHING;

-- Default Super Admin (BCrypt hash for: Admin@2026) — link to Supabase Auth when created
INSERT INTO public.users (unique_id, full_name, email, phone, password_hash, role_id, permissions, active)
SELECT
  'TC-ADM-2026-0001',
  'Platform Super Admin',
  'admin@ngoplatform.org',
  '9842300001',
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
  r.id,
  '',
  TRUE
FROM public.roles r
WHERE r.name = 'SUPER_ADMIN'
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.institutions (code, slug, name, tagline, introduction, mission_objectives, services, activities, contact_email, location) VALUES
  ('CEDIS', 'cedis', 'Centre for Entrepreneurship Development & Incubation Support', 'Empowering grassroots founders and women entrepreneurs', 'CEDIS equips aspiring rural and urban entrepreneurs with business incubation, mentorship, and market-linkage support.', 'Build sustainable micro-enterprises and women-led collectives.', 'Business Incubation, Micro-Enterprise Mentoring, FPO & Market Linkage', 'Entrepreneurship Bootcamps, Women FPO Packaging Workshops', 'cedis@ngoplatform.org', 'Villuppuram, Tamil Nadu'),
  ('SAYN', 'sayn', 'SAYN Yoga & Naturopathic Wellness Centre', 'Holistic preventive health and natural healing', 'SAYN provides accessible yoga therapy, naturopathic consultations, and community wellness camps.', 'Promote preventive wellness for senior citizens and underserved families.', 'Yoga Therapy, Naturopathic Care, Senior Wellness Camps', 'Daily Morning Yoga, Community Health Screenings', 'sayn@ngoplatform.org', 'Villuppuram, Tamil Nadu'),
  ('BCT', 'bct', 'Brain Care Tec Dyslexia Academy', 'Inclusive learning support for neurodivergent children', 'BCT Dyslexia Academy offers specialized screening, remedial education, and teacher sensitization for children with learning differences.', 'Ensure every child with dyslexia learns with confidence and dignity.', 'Dyslexia Screening, Remedial Tutoring, Parent Counseling', 'Remedial Learning Labs, Inclusive Educator Workshops', 'bct@ngoplatform.org', 'Chennai & Villuppuram, Tamil Nadu'),
  ('SUGAM', 'sugam', 'Sustainable Growth & Advancement Mission', 'Community resilience, ecology, and rural livelihoods', 'SUGAM drives grassroots climate action, clean water stewardship, and rural self-reliance initiatives.', 'Advance sustainable rural development and environmental conservation.', 'Watershed Stewardship, Sapling Drives, Rural Livelihood Training', 'Green Village Drives, Farmer Capacity Building', 'sugam@ngoplatform.org', 'Tamil Nadu')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.programmes (slug, title, short_description, overview, target_beneficiaries, published) VALUES
  ('child-protection', 'Child Protection', 'Safeguarding children from abuse, neglect, and unsafe labor.', 'Comprehensive child rights advocacy, family strengthening, and safe spaces.', 'Vulnerable children & adolescents', TRUE),
  ('education-learning', 'Education & Learning', 'Scholarships, stationery kits, and remedial learning support.', 'Bridging learning gaps and preventing school dropouts.', 'School-going children from low-income families', TRUE),
  ('health-nutrition', 'Health & Nutrition', 'Preventive health camps, maternal care, and nutrition kits.', 'Accessible primary healthcare and nutrition security.', 'Children, mothers & elderly residents', TRUE),
  ('women-empowerment', 'Women Empowerment', 'Legal advocacy, leadership, and safe livelihood pathways.', 'Supporting women rights, counseling, and self-help collectives.', 'Rural & urban women', TRUE),
  ('youth-development', 'Youth Development', 'Civic leadership, Yuva Samvad forums, and career readiness.', 'Equipping youth for leadership and community service.', 'Youth aged 16–25', TRUE),
  ('skill-development-livelihoods', 'Skill Development & Livelihoods', 'Vocational training in tailoring, hospitality, and IT.', 'Industry-aligned training for wage and self-employment.', 'Unemployed youth & homemakers', TRUE),
  ('environment-climate-action', 'Environment & Climate Action', 'Tree planting, biodiversity care, and plastic-free drives.', 'Community-led ecological conservation.', 'Local communities & schools', TRUE),
  ('water-sanitation-hygiene', 'Water, Sanitation & Hygiene', 'Clean drinking water access and menstrual hygiene awareness.', 'WASH infrastructure and school hygiene education.', 'Rural schools & settlements', TRUE),
  ('rural-development', 'Rural Development', 'Women Farmer Producer Organizations (FPO) and village infrastructure.', 'Strengthening rural incomes and cooperative resilience.', 'Smallholder farmers & rural families', TRUE),
  ('disability-inclusion', 'Disability Inclusion', 'Assistive devices, inclusive schooling, and livelihood aids.', 'Removing barriers for persons with disabilities.', 'Persons with disabilities', TRUE),
  ('sports-cultural-development', 'Sports & Cultural Development', 'Community sports, arts, and youth cultural festivals.', 'Nurturing teamwork, confidence, and heritage.', 'Children & youth', TRUE),
  ('emergency-community-support', 'Emergency & Community Support', 'Disaster relief, shelter repair, and urgent medical aid.', 'Rapid-response relief during floods, accidents, and crises.', 'Crisis-affected households', TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.impact_statistics (metric_key, label, metric_value, display_suffix) VALUES
  ('lives_reached', 'Lives Reached', 14200, '+'),
  ('active_volunteers', 'Active Volunteers', 340, '+'),
  ('programmes_running', 'Core Programmes', 12, ''),
  ('institutions_operated', 'Specialised Institutions', 4, '')
ON CONFLICT (metric_key) DO NOTHING;

INSERT INTO public.help_requests (id, display_name, category, category_key, location, urgency, status, verified, title, summary, story, why_help, support_type, required_amount, received_amount, contributors, image_url, consent, updates) VALUES
  ('hr-1001', 'Meena’s family', 'Medical Assistance', 'medical', 'Villuppuram, Tamil Nadu', 'URGENT', 'PUBLISHED', TRUE, 'Support Meena’s cardiac treatment', 'A verified family needs help with hospital treatment and essential medicines for their mother.', 'Meena is a 52-year-old homemaker receiving cardiac care. Her family has managed the first tests but needs support for the next stage of treatment and medicines.', 'The family has limited income and the treatment schedule cannot be postponed.', 'Medical expenses and medicines', 180000.00, 92000.00, 18, '/images/elderly-care/elderly-care-support.jpg', TRUE, '["Trust coordinator completed hospital verification.", "First medicine support was released to the family."]'::jsonb),
  ('hr-1002', 'Ravi & two children', 'Children’s Education', 'education', 'Chennai, Tamil Nadu', 'HIGH', 'PUBLISHED', TRUE, 'Keep two children in school', 'Help cover school fees, uniforms, and learning materials for two first-generation learners.', 'Ravi works seasonal jobs and is currently unable to cover the upcoming term costs for his children. Continued schooling will help both children stay on track.', 'A short-term income gap has placed school fees and essential supplies out of reach.', 'Education fees and school kits', 65000.00, 28000.00, 9, '/images/thisaigal/thisaigal_children_kits.jpeg', TRUE, '["School verified the enrolment details."]'::jsonb),
  ('hr-1003', 'Vazhudareddy senior citizens group', 'Food Assistance', 'food', 'Vazhudareddy, Villuppuram', 'MEDIUM', 'ASSISTANCE_IN_PROGRESS', TRUE, 'Monthly nutrition kits for elders', 'Sponsor staple food and nutrition kits for 24 elderly residents living alone.', 'The community group supports older residents who have no dependable monthly food support. Local volunteers coordinate distribution and check-ins.', 'Regular nutrition support is needed while the community builds a sustainable local fund.', 'Food and groceries', 72000.00, 51000.00, 14, '/images/community/community-food-support.jpg', TRUE, '["Two monthly distributions completed.", "The next distribution is scheduled for December."]'::jsonb),
  ('hr-1004', 'Suresh’s household', 'Emergency Support', 'emergency', 'Cuddalore, Tamil Nadu', 'URGENT', 'COMPLETED', TRUE, 'Emergency shelter repair completed', 'A family received roofing sheets, dry bedding, and emergency ration support after monsoon damage.', 'After heavy rains damaged the family’s roof, the trust verified the need and coordinated material support with local volunteers.', 'The family needed safe shelter and basic supplies immediately after the storm.', 'Shelter materials and food', 50000.00, 50000.00, 21, '/images/thisaigal/thisaigal_community_outreach2.jpeg', TRUE, '["Roof repair completed and verified by the field team."]'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.activities (id, title, category, activity_date, location, description, image_url, published) VALUES
  ('activity-1', 'Community medical assistance camp', 'Medical assistance', '2026-11-16', 'Villuppuram, Tamil Nadu', 'Screening, medicine guidance, and case referrals for families who need ongoing support.', '/images/elderly-care/elderly-care-support.jpg', TRUE),
  ('activity-2', 'School kit distribution drive', 'Educational support', '2026-11-08', 'Vazhudareddy, Villuppuram', 'Volunteers delivered verified stationery kits and learning materials to partner schools.', '/images/thisaigal/thisaigal_stationery_drive.jpeg', TRUE),
  ('activity-3', 'Monthly food support distribution', 'Food distribution', '2026-10-28', 'Villuppuram district', 'Nutrition kits were distributed through a community volunteer network to elderly residents and vulnerable families.', '/images/community/community-food-support.jpg', TRUE)
ON CONFLICT (id) DO NOTHING;
