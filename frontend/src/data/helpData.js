export const REQUEST_STATUSES = ['PENDING_VERIFICATION', 'UNDER_REVIEW', 'VERIFIED', 'PUBLISHED', 'ASSISTANCE_IN_PROGRESS', 'PARTIALLY_FULFILLED', 'COMPLETED', 'REJECTED'];

export const HELP_REQUESTS = [
  {
    id: 'hr-1001', displayName: 'Meena’s family', category: 'Medical Assistance', categoryKey: 'medical', location: 'Villuppuram, Tamil Nadu', urgency: 'URGENT', status: 'PUBLISHED', verified: true,
    title: 'Support Meena’s cardiac treatment', summary: 'A verified family needs help with hospital treatment and essential medicines for their mother.',
    story: 'Meena is a 52-year-old homemaker receiving cardiac care. Her family has managed the first tests but needs support for the next stage of treatment and medicines.',
    whyHelp: 'The family has limited income and the treatment schedule cannot be postponed.', supportType: 'Medical expenses and medicines', requiredAmount: 180000, receivedAmount: 92000, contributors: 18,
    image: '/images/elderly-care/elderly-care-support.jpg', consent: true, updatedAt: '2026-11-28', updates: ['Trust coordinator completed hospital verification.', 'First medicine support was released to the family.']
  },
  {
    id: 'hr-1002', displayName: 'Ravi & two children', category: 'Children’s Education', categoryKey: 'education', location: 'Chennai, Tamil Nadu', urgency: 'HIGH', status: 'PUBLISHED', verified: true,
    title: 'Keep two children in school', summary: 'Help cover school fees, uniforms, and learning materials for two first-generation learners.',
    story: 'Ravi works seasonal jobs and is currently unable to cover the upcoming term costs for his children. Continued schooling will help both children stay on track.',
    whyHelp: 'A short-term income gap has placed school fees and essential supplies out of reach.', supportType: 'Education fees and school kits', requiredAmount: 65000, receivedAmount: 28000, contributors: 9,
    image: '/images/thisaigal/thisaigal_children_kits.jpeg', consent: true, updatedAt: '2026-11-24', updates: ['School verified the enrolment details.']
  },
  {
    id: 'hr-1003', displayName: 'Vazhudareddy senior citizens group', category: 'Food Assistance', categoryKey: 'food', location: 'Vazhudareddy, Villuppuram', urgency: 'MEDIUM', status: 'ASSISTANCE_IN_PROGRESS', verified: true,
    title: 'Monthly nutrition kits for elders', summary: 'Sponsor staple food and nutrition kits for 24 elderly residents living alone.',
    story: 'The community group supports older residents who have no dependable monthly food support. Local volunteers coordinate distribution and check-ins.',
    whyHelp: 'Regular nutrition support is needed while the community builds a sustainable local fund.', supportType: 'Food and groceries', requiredAmount: 72000, receivedAmount: 51000, contributors: 14,
    image: '/images/community/community-food-support.jpg', consent: true, updatedAt: '2026-11-20', updates: ['Two monthly distributions completed.', 'The next distribution is scheduled for December.']
  },
  {
    id: 'hr-1004', displayName: 'Suresh’s household', category: 'Emergency Support', categoryKey: 'emergency', location: 'Cuddalore, Tamil Nadu', urgency: 'URGENT', status: 'COMPLETED', verified: true,
    title: 'Emergency shelter repair completed', summary: 'A family received roofing sheets, dry bedding, and emergency ration support after monsoon damage.',
    story: 'After heavy rains damaged the family’s roof, the trust verified the need and coordinated material support with local volunteers.',
    whyHelp: 'The family needed safe shelter and basic supplies immediately after the storm.', supportType: 'Shelter materials and food', requiredAmount: 50000, receivedAmount: 50000, contributors: 21,
    image: '/images/thisaigal/thisaigal_community_outreach2.jpeg', consent: true, updatedAt: '2026-10-18', completedAt: '2026-10-18',
    appreciation: 'Thanks to the kindness of our supporters, this family received safe shelter materials and essential supplies. We sincerely thank everyone who contributed.', updates: ['Roof repair completed and verified by the field team.']
  }
];

export const ACTIVITIES = [
  { id: 'activity-1', title: 'Community medical assistance camp', category: 'Medical assistance', date: '2026-11-16', location: 'Villuppuram, Tamil Nadu', description: 'Screening, medicine guidance, and case referrals for families who need ongoing support.', image: '/images/elderly-care/elderly-care-support.jpg' },
  { id: 'activity-2', title: 'School kit distribution drive', category: 'Educational support', date: '2026-11-08', location: 'Vazhudareddy, Villuppuram', description: 'Volunteers delivered verified stationery kits and learning materials to partner schools.', image: '/images/thisaigal/thisaigal_stationery_drive.jpeg' },
  { id: 'activity-3', title: 'Monthly food support distribution', category: 'Food distribution', date: '2026-10-28', location: 'Villuppuram district', description: 'Nutrition kits were distributed through a community volunteer network to elderly residents and vulnerable families.', image: '/images/community/community-food-support.jpg' }
];
