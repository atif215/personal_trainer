-- Insert test user directly into database
-- Email: test@example.com
-- Password: password123 (hashed with bcrypt)

INSERT INTO users (id, email, password_hash, first_name, last_name, role, is_active, two_factor_enabled, created_at, updated_at)
VALUES (
  '550e8400-e29b-41d4-a716-446655440000',
  'test@example.com',
  -- bcrypt hash of 'password123'
  '$2a$10$9UqpBhzDtFgKL8.NvxEy7uPHuSxcM7EGNlWlKQ7TFEMvS/D7F8Kwu',
  'Test',
  'User',
  'client',
  true,
  false,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT (email) DO NOTHING;

-- Verify user was created
SELECT id, email, first_name, last_name, role FROM users WHERE email = 'test@example.com';
