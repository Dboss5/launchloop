INSERT INTO "Category" ("id", "slug", "name", "description") VALUES
  ('cat-ai', 'ai', 'AI tools', 'Assistants, agents and products built on language models.'),
  ('cat-developer-tools', 'developer-tools', 'Developer tools', 'Build, test, ship and observe software.'),
  ('cat-productivity', 'productivity', 'Productivity', 'Notes, tasks, calendars and getting through the day.'),
  ('cat-design', 'design', 'Design', 'Create interfaces, images and brand assets.'),
  ('cat-marketing', 'marketing', 'Marketing', 'Reach people, measure it and grow.'),
  ('cat-analytics', 'analytics', 'Analytics', 'Understand how a product and business are doing.'),
  ('cat-finance', 'finance', 'Finance', 'Invoicing, bookkeeping and money operations.'),
  ('cat-customer-support', 'customer-support', 'Customer support', 'Help desks, feedback and community.'),
  ('cat-no-code', 'no-code', 'No-code', 'Build and automate without programming.'),
  ('cat-education', 'education', 'Education', 'Teach, learn and practice.')
ON CONFLICT ("slug") DO NOTHING;
