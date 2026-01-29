-- Personal Trainer Platform Database Schema
-- All currency values are in GBP (British Pounds) - £
-- Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  role VARCHAR(50) NOT NULL CHECK (role IN ('client', 'trainer', 'admin', 'assistant')),
  phone VARCHAR(20),
  profile_photo_url VARCHAR(500),
  is_active BOOLEAN DEFAULT true,
  two_factor_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Client profiles
CREATE TABLE IF NOT EXISTS client_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  health_questionnaire JSONB,
  injury_history TEXT,
  fitness_goals TEXT,
  experience_level VARCHAR(50),
  body_metrics JSONB,
  medical_waivers JSONB,
  emergency_contact JSONB,
  messaging_consent BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Trainer profiles
CREATE TABLE IF NOT EXISTS trainer_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  bio TEXT,
  certifications JSONB,
  specializations TEXT[],
  hourly_rate DECIMAL(10, 2),
  availability JSONB,
  buffer_time_minutes INT DEFAULT 15,
  travel_time_minutes INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Programs/Workouts (moved before sessions as sessions references programs)
CREATE TABLE IF NOT EXISTS programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  program_type VARCHAR(50) NOT NULL CHECK (program_type IN ('strength', 'cardio', 'rehab', 'hybrid')),
  difficulty_level VARCHAR(50) CHECK (difficulty_level IN ('beginner', 'intermediate', 'advanced')),
  duration_weeks INT,
  is_template BOOLEAN DEFAULT true,
  target_goals TEXT[],
  prerequisites TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Sessions
CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  program_id UUID REFERENCES programs(id) ON DELETE SET NULL,
  session_type VARCHAR(50) NOT NULL CHECK (session_type IN ('1:1', 'small_group', 'hybrid')),
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP NOT NULL,
  location VARCHAR(255),
  max_capacity INT,
  notes TEXT,
  is_approved BOOLEAN DEFAULT false,
  status VARCHAR(50) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled', 'no_show', 'rescheduled')),
  cancellation_reason TEXT,
  cancelled_by UUID REFERENCES users(id),
  cancellation_time TIMESTAMP,
  rescheduled_from UUID REFERENCES sessions(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Session participants
CREATE TABLE IF NOT EXISTS session_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  attendance_status VARCHAR(50) DEFAULT 'scheduled' CHECK (attendance_status IN ('scheduled', 'attended', 'no_show', 'cancelled')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(session_id, client_id)
);

-- Packages
CREATE TABLE IF NOT EXISTS packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  session_count INT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  duration_days INT NOT NULL,
  is_recurring BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Package subscriptions (client purchases of packages)
CREATE TABLE IF NOT EXISTS package_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
  start_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  end_date TIMESTAMP NOT NULL,
  initial_sessions INT NOT NULL,
  remaining_sessions INT NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'completed', 'cancelled')),
  auto_renew BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(client_id, package_id) -- Client can only have one active subscription per package at a time
);

-- Payments
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  package_id UUID REFERENCES packages(id) ON DELETE SET NULL,
  subscription_id UUID REFERENCES package_subscriptions(id) ON DELETE SET NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  payment_method VARCHAR(50) NOT NULL CHECK (payment_method IN ('card', 'bank_transfer', 'cash', 'other')),
  status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  transaction_id VARCHAR(255),
  confirmation_code VARCHAR(50),
  notes TEXT,
  refund_amount DECIMAL(10, 2) DEFAULT 0,
  refunded_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Payment sessions (tracks which sessions are using which package)
CREATE TABLE IF NOT EXISTS payment_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES package_subscriptions(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  sessions_used INT DEFAULT 1,
  is_no_show BOOLEAN DEFAULT false,
  deducted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(subscription_id, session_id)
);

-- Exercises
CREATE TABLE IF NOT EXISTS exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id UUID NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  muscle_groups TEXT[],
  difficulty_level VARCHAR(50) CHECK (difficulty_level IN ('beginner', 'intermediate', 'advanced')),
  sets INT,
  reps INT,
  weight_lb DECIMAL(8, 2),
  duration_seconds INT,
  rest_seconds INT DEFAULT 60,
  instructions TEXT,
  video_url VARCHAR(500),
  image_url VARCHAR(500),
  position INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Program enrollment
CREATE TABLE IF NOT EXISTS program_enrollment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id UUID NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_date TIMESTAMP NOT NULL,
  end_date TIMESTAMP,
  is_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(program_id, client_id)
);

-- Progress tracking
CREATE TABLE IF NOT EXISTS progress_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  log_type VARCHAR(50) NOT NULL CHECK (log_type IN ('body_metric', 'performance', 'photo', 'habit')),
  data JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Gamification
CREATE TABLE IF NOT EXISTS achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_name VARCHAR(255) NOT NULL,
  description TEXT,
  points INT DEFAULT 0,
  earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Streaks
CREATE TABLE IF NOT EXISTS streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  streak_type VARCHAR(50),
  current_count INT DEFAULT 0,
  best_count INT DEFAULT 0,
  last_activity TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255),
  message TEXT,
  type VARCHAR(50),
  is_read BOOLEAN DEFAULT false,
  action_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Audit logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  action VARCHAR(255) NOT NULL,
  resource_type VARCHAR(100),
  resource_id UUID,
  details JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Content (PDFs, Videos, Documents for programs)
CREATE TABLE IF NOT EXISTS content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id UUID NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  content_type VARCHAR(50) NOT NULL CHECK (content_type IN ('video', 'pdf', 'document', 'image', 'other')),
  file_url VARCHAR(500) NOT NULL,
  file_size_bytes INT,
  duration_seconds INT,
  section VARCHAR(100),
  position INT DEFAULT 0,
  is_published BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Unlock rules (time-based, completion-based, sequential)
CREATE TABLE IF NOT EXISTS unlock_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id UUID NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  content_id UUID NOT NULL REFERENCES content(id) ON DELETE CASCADE,
  rule_type VARCHAR(50) NOT NULL CHECK (rule_type IN ('time_based', 'completion_based', 'sequential', 'immediate')),
  unlock_trigger JSONB,
  unlock_date TIMESTAMP,
  requires_previous_content UUID REFERENCES content(id) ON DELETE SET NULL,
  completion_percentage_required INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(content_id)
);

-- Content access tracking (for clients accessing content)
CREATE TABLE IF NOT EXISTS content_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id UUID NOT NULL REFERENCES content(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  is_unlocked BOOLEAN DEFAULT false,
  unlocked_at TIMESTAMP,
  first_accessed_at TIMESTAMP,
  last_accessed_at TIMESTAMP,
  completion_percentage INT DEFAULT 0,
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(content_id, client_id)
);

-- Habits (for streak tracking and habit building)
CREATE TABLE IF NOT EXISTS habits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  frequency VARCHAR(50) NOT NULL CHECK (frequency IN ('daily', 'weekly', 'custom')),
  target_days_per_week INT DEFAULT 7,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Habit completions (daily/weekly logs)
CREATE TABLE IF NOT EXISTS habit_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Milestones (achievements and goals)
CREATE TABLE IF NOT EXISTS milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  program_id UUID REFERENCES programs(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  milestone_type VARCHAR(50) NOT NULL CHECK (milestone_type IN ('sessions_completed', 'total_duration', 'consistency', 'revenue_earned', 'custom')),
  target_value INT NOT NULL,
  current_value INT DEFAULT 0,
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP,
  reward_points INT DEFAULT 0,
  badge_reward VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Points/Leaderboard
CREATE TABLE IF NOT EXISTS leaderboard (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  total_points INT DEFAULT 0,
  lifetime_points INT DEFAULT 0,
  rank INT,
  level INT DEFAULT 1,
  monthly_points INT DEFAULT 0,
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(client_id)
);

-- Notification preferences (how clients want to be notified)
CREATE TABLE IF NOT EXISTS notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email_enabled BOOLEAN DEFAULT true,
  push_enabled BOOLEAN DEFAULT false,
  whatsapp_enabled BOOLEAN DEFAULT false,
  habit_reminders BOOLEAN DEFAULT true,
  milestone_alerts BOOLEAN DEFAULT true,
  session_reminders BOOLEAN DEFAULT true,
  promotional BOOLEAN DEFAULT false,
  quiet_hours_start TIME,
  quiet_hours_end TIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id)
);

-- Analytics & Reporting Tables
-- Analytics snapshots (aggregated metrics for reporting)
CREATE TABLE IF NOT EXISTS analytics_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id UUID REFERENCES users(id) ON DELETE CASCADE,
  client_id UUID REFERENCES users(id) ON DELETE CASCADE,
  period_start TIMESTAMP NOT NULL,
  period_end TIMESTAMP NOT NULL,
  sessions_completed INT DEFAULT 0,
  sessions_total INT DEFAULT 0,
  completion_rate DECIMAL(5, 2),
  average_attendance DECIMAL(5, 2),
  programs_enrolled INT DEFAULT 0,
  programs_completed INT DEFAULT 0,
  achievements_earned INT DEFAULT 0,
  revenue_total DECIMAL(10, 2),
  revenue_refunded DECIMAL(10, 2),
  net_revenue DECIMAL(10, 2),
  engagement_score DECIMAL(5, 2),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Session metrics (performance tracking per session)
CREATE TABLE IF NOT EXISTS session_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  performance_score DECIMAL(5, 2),
  effort_level VARCHAR(50) CHECK (effort_level IN ('low', 'medium', 'high')),
  focus_areas TEXT[],
  notes TEXT,
  recorded_at TIMESTAMP DEFAULT NOW()
);

-- Program progression tracking (weekly progress per client-program)
CREATE TABLE IF NOT EXISTS program_progression (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  program_id UUID NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  week_number INT NOT NULL,
  completion_percentage DECIMAL(5, 2),
  exercises_completed INT DEFAULT 0,
  total_exercises INT DEFAULT 0,
  adjustment_recommendations TEXT,
  last_updated TIMESTAMP DEFAULT NOW(),
  UNIQUE(client_id, program_id, week_number)
);

-- Report templates (customizable report layouts)
CREATE TABLE IF NOT EXISTS report_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  template_type VARCHAR(50) NOT NULL CHECK (template_type IN ('client_progress', 'trainer_revenue', 'program_effectiveness', 'engagement_analysis', 'custom')),
  fields JSONB,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Generated reports (history of generated reports)
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id UUID REFERENCES report_templates(id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  report_type VARCHAR(50) NOT NULL,
  period_start TIMESTAMP,
  period_end TIMESTAMP,
  data JSONB,
  file_format VARCHAR(20) CHECK (file_format IN ('pdf', 'csv', 'xlsx', 'json')),
  status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  file_path VARCHAR(500),
  file_size INT,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  generated_at TIMESTAMP,
  expires_at TIMESTAMP,
  is_automated BOOLEAN DEFAULT false,
  scheduled_for TIMESTAMP
);

-- Indexes
CREATE INDEX idx_analytics_snapshots_trainer_id ON analytics_snapshots(trainer_id);
CREATE INDEX idx_analytics_snapshots_client_id ON analytics_snapshots(client_id);
CREATE INDEX idx_analytics_snapshots_period ON analytics_snapshots(period_start, period_end);
CREATE INDEX idx_session_metrics_client_id ON session_metrics(client_id);
CREATE INDEX idx_session_metrics_session_id ON session_metrics(session_id);
CREATE INDEX idx_session_metrics_recorded_at ON session_metrics(recorded_at);
CREATE INDEX idx_program_progression_client_id ON program_progression(client_id);
CREATE INDEX idx_program_progression_program_id ON program_progression(program_id);
CREATE INDEX idx_program_progression_week ON program_progression(week_number);
CREATE INDEX idx_report_templates_type ON report_templates(template_type);
CREATE INDEX idx_report_templates_active ON report_templates(is_active);
CREATE INDEX idx_reports_user_id ON reports(user_id);
CREATE INDEX idx_reports_status ON reports(status);
CREATE INDEX idx_reports_type ON reports(report_type);
CREATE INDEX idx_reports_period ON reports(period_start, period_end);
CREATE INDEX idx_reports_created_at ON reports(created_at);
CREATE INDEX idx_reports_automated ON reports(is_automated);

-- Indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_sessions_trainer_id ON sessions(trainer_id);
CREATE INDEX idx_sessions_start_time ON sessions(start_time);
CREATE INDEX idx_sessions_status ON sessions(status);
CREATE INDEX idx_sessions_program_id ON sessions(program_id);
CREATE INDEX idx_session_participants_session_id ON session_participants(session_id);
CREATE INDEX idx_session_participants_client_id ON session_participants(client_id);
CREATE INDEX idx_programs_trainer_id ON programs(trainer_id);
CREATE INDEX idx_programs_is_template ON programs(is_template);
CREATE INDEX idx_exercises_program_id ON exercises(program_id);
CREATE INDEX idx_program_enrollment_client_id ON program_enrollment(client_id);
CREATE INDEX idx_program_enrollment_program_id ON program_enrollment(program_id);
CREATE INDEX idx_packages_trainer_id ON packages(trainer_id);
CREATE INDEX idx_packages_is_active ON packages(is_active);
CREATE INDEX idx_package_subscriptions_client_id ON package_subscriptions(client_id);
CREATE INDEX idx_package_subscriptions_status ON package_subscriptions(status);
CREATE INDEX idx_package_subscriptions_end_date ON package_subscriptions(end_date);
CREATE INDEX idx_payments_client_id ON payments(client_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_subscription_id ON payments(subscription_id);
CREATE INDEX idx_payment_sessions_subscription_id ON payment_sessions(subscription_id);
CREATE INDEX idx_payment_sessions_session_id ON payment_sessions(session_id);
CREATE INDEX idx_content_program_id ON content(program_id);
CREATE INDEX idx_content_section ON content(section);
CREATE INDEX idx_unlock_rules_program_id ON unlock_rules(program_id);
CREATE INDEX idx_unlock_rules_content_id ON unlock_rules(content_id);
CREATE INDEX idx_unlock_rules_type ON unlock_rules(rule_type);
CREATE INDEX idx_content_access_client_id ON content_access(client_id);
CREATE INDEX idx_content_access_content_id ON content_access(content_id);
CREATE INDEX idx_content_access_is_unlocked ON content_access(is_unlocked);
CREATE INDEX idx_progress_logs_client_id ON progress_logs(client_id);
CREATE INDEX idx_achievements_client_id ON achievements(client_id);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX idx_habits_client_id ON habits(client_id);
CREATE INDEX idx_habits_is_active ON habits(is_active);
CREATE INDEX idx_habit_completions_habit_id ON habit_completions(habit_id);
CREATE INDEX idx_habit_completions_client_id ON habit_completions(client_id);
CREATE INDEX idx_habit_completions_completed_at ON habit_completions(completed_at);
CREATE INDEX idx_milestones_client_id ON milestones(client_id);
CREATE INDEX idx_milestones_program_id ON milestones(program_id);
CREATE INDEX idx_milestones_type ON milestones(milestone_type);
CREATE INDEX idx_milestones_is_completed ON milestones(is_completed);
CREATE INDEX idx_leaderboard_total_points ON leaderboard(total_points DESC);
CREATE INDEX idx_leaderboard_monthly_points ON leaderboard(monthly_points DESC);
CREATE INDEX idx_leaderboard_rank ON leaderboard(rank);
CREATE INDEX idx_notification_prefs_user_id ON notification_preferences(user_id);
