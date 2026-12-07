USE ngo_platform_db;

INSERT INTO roles (name) VALUES
  ('SUPER_ADMIN'),
  ('CONTENT_ADMIN'),
  ('DONATION_MANAGER'),
  ('VOLUNTEER_MANAGER'),
  ('PARTNERSHIP_MANAGER');

-- Default demo Super Admin (BCrypt hash for: Admin@2026)
INSERT INTO users (full_name, email, password_hash, role_id, active)
VALUES ('Platform Super Admin', 'admin@ngoplatform.org', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 1, TRUE);

INSERT INTO institutions (code, slug, name, tagline, introduction, mission_objectives, services, activities, contact_email, location) VALUES
  ('CEDIS', 'cedis', 'Centre for Entrepreneurship Development & Incubation Support', 'Empowering grassroots founders and women entrepreneurs', 'CEDIS equips aspiring rural and urban entrepreneurs with business incubation, mentorship, and market-linkage support.', 'Build sustainable micro-enterprises and women-led collectives.', 'Business Incubation, Micro-Enterprise Mentoring, FPO & Market Linkage', 'Entrepreneurship Bootcamps, Women FPO Packaging Workshops', 'cedis@ngoplatform.org', 'Villuppuram, Tamil Nadu'),
  ('SAYN', 'sayn', 'SAYN Yoga & Naturopathic Wellness Centre', 'Holistic preventive health and natural healing', 'SAYN provides accessible yoga therapy, naturopathic consultations, and community wellness camps.', 'Promote preventive wellness for senior citizens and underserved families.', 'Yoga Therapy, Naturopathic Care, Senior Wellness Camps', 'Daily Morning Yoga, Community Health Screenings', 'sayn@ngoplatform.org', 'Villuppuram, Tamil Nadu'),
  ('BCT', 'bct', 'Brain Care Tec Dyslexia Academy', 'Inclusive learning support for neurodivergent children', 'BCT Dyslexia Academy offers specialized screening, remedial education, and teacher sensitization for children with learning differences.', 'Ensure every child with dyslexia learns with confidence and dignity.', 'Dyslexia Screening, Remedial Tutoring, Parent Counseling', 'Remedial Learning Labs, Inclusive Educator Workshops', 'bct@ngoplatform.org', 'Chennai & Villuppuram, Tamil Nadu'),
  ('SUGAM', 'sugam', 'Sustainable Growth & Advancement Mission', 'Community resilience, ecology, and rural livelihoods', 'SUGAM drives grassroots climate action, clean water stewardship, and rural self-reliance initiatives.', 'Advance sustainable rural development and environmental conservation.', 'Watershed Stewardship, Sapling Drives, Rural Livelihood Training', 'Green Village Drives, Farmer Capacity Building', 'sugam@ngoplatform.org', 'Tamil Nadu');

INSERT INTO programmes (slug, title, short_description, overview, target_beneficiaries, published) VALUES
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
  ('emergency-community-support', 'Emergency & Community Support', 'Disaster relief, shelter repair, and urgent medical aid.', 'Rapid-response relief during floods, accidents, and crises.', 'Crisis-affected households', TRUE);

INSERT INTO impact_statistics (metric_key, label, metric_value, display_suffix) VALUES
  ('lives_reached', 'Lives Reached', 14200, '+'),
  ('active_volunteers', 'Active Volunteers', 340, '+'),
  ('programmes_running', 'Core Programmes', 12, ''),
  ('institutions_operated', 'Specialised Institutions', 4, '');
