-- Fix superadmin role
-- Run this SQL to update the superadmin user's role to 'superadmin'

-- Update the admin user (change email if different)
UPDATE users 
SET role = 'superadmin', 
    is_admin = true
WHERE email = 'admin@test.com';

-- Verify the change
SELECT id, email, first_name, last_name, role, is_admin 
FROM users 
WHERE email = 'admin@test.com';

-- If you have a different admin email, use this:
-- UPDATE users 
-- SET role = 'superadmin', 
--     is_admin = true
-- WHERE email = 'your-admin-email@example.com';
