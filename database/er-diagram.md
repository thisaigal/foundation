# Database ER Diagram (`ngo_platform_db`)

- **Roles & Users**: `roles (1) -> (*) users`, `users (1) -> (*) audit_logs`, `users (1) -> (*) news`
- **Programmes & Campaigns**: `programmes (1) -> (*) campaigns`, `programmes (1) -> (*) success_stories`
- **Donations & Payments**: `campaigns (1) -> (*) donations`, `users (1) -> (*) donations`, `donations (1) -> (1) transactions`
- **Institutions & Media**: `institutions (1) -> (*) gallery`
- **Engagement**: `volunteers`, `partnerships`, `contact_messages`, `testimonials`, `newsletter_subscribers`, `impact_statistics`, `media_files`
