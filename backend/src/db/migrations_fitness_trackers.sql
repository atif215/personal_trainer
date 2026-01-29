-- Phase 8: Integration & Offline Support - Database Schema Extensions

-- Tracker connections (OAuth tokens for health trackers)
CREATE TABLE IF NOT EXISTS tracker_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  platform VARCHAR(50) NOT NULL CHECK (platform IN ('apple_healthkit', 'fitbit', 'garmin')),
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_expires_at TIMESTAMP,
  is_active BOOLEAN DEFAULT true,
  last_sync_at TIMESTAMP,
  connection_metadata JSONB, -- Platform-specific data
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, platform)
);

-- Health metrics from trackers
CREATE TABLE IF NOT EXISTS health_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tracker_id UUID REFERENCES tracker_connections(id) ON DELETE CASCADE,
  metric_type VARCHAR(100) NOT NULL CHECK (metric_type IN ('steps', 'distance', 'calories_burned', 'heart_rate', 'vo2_max', 'sleep_duration', 'sleep_quality', 'workout_type', 'workout_duration', 'workout_intensity', 'weight', 'heart_rate_variability')),
  metric_value DECIMAL(10, 2) NOT NULL,
  unit VARCHAR(50), -- steps, km, kcal, bpm, ml/kg/min, minutes, kg, etc.
  recorded_at TIMESTAMP NOT NULL,
  source_platform VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index for efficient querying
CREATE INDEX IF NOT EXISTS idx_health_metrics_user_date ON health_metrics(user_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_health_metrics_type ON health_metrics(metric_type);

-- Nutrition app connections (OAuth tokens for nutrition apps)
CREATE TABLE IF NOT EXISTS nutrition_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  platform VARCHAR(50) NOT NULL CHECK (platform IN ('myfitnesspal', 'cronometer')),
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_expires_at TIMESTAMP,
  is_active BOOLEAN DEFAULT true,
  last_sync_at TIMESTAMP,
  connection_metadata JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, platform)
);

-- Nutrition logs
CREATE TABLE IF NOT EXISTS nutrition_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  nutrition_connection_id UUID REFERENCES nutrition_connections(id) ON DELETE CASCADE,
  meal_type VARCHAR(50) CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  meal_name VARCHAR(255),
  logged_at TIMESTAMP NOT NULL,
  calories DECIMAL(10, 2),
  protein_g DECIMAL(10, 2),
  carbs_g DECIMAL(10, 2),
  fat_g DECIMAL(10, 2),
  fiber_g DECIMAL(10, 2),
  sugar_g DECIMAL(10, 2),
  sodium_mg DECIMAL(10, 2),
  hydration_ml DECIMAL(10, 2),
  nutrients JSONB, -- Additional micronutrients
  source_platform VARCHAR(50),
  is_synced BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_nutrition_logs_user_date ON nutrition_logs(user_id, logged_at DESC);

-- Offline sync queue
CREATE TABLE IF NOT EXISTS offline_sync_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action_type VARCHAR(100) NOT NULL, -- 'session_log', 'workout_log', 'nutrition_log', 'habit_complete'
  resource_type VARCHAR(100) NOT NULL,
  resource_id UUID,
  payload JSONB NOT NULL, -- Full data to sync
  sync_status VARCHAR(50) DEFAULT 'pending' CHECK (sync_status IN ('pending', 'syncing', 'synced', 'failed')),
  retry_count INT DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  synced_at TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sync_queue_user_status ON offline_sync_queue(user_id, sync_status);

-- Analytics exports
CREATE TABLE IF NOT EXISTS analytics_exports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  export_type VARCHAR(50) NOT NULL CHECK (export_type IN ('csv', 'pdf')),
  report_type VARCHAR(100) NOT NULL CHECK (report_type IN ('client_engagement', 'revenue', 'program_completion', 'session_stats', 'trainer_performance')),
  start_date DATE,
  end_date DATE,
  file_path VARCHAR(500),
  file_url VARCHAR(500),
  file_size_bytes INT,
  generation_status VARCHAR(50) DEFAULT 'pending' CHECK (generation_status IN ('pending', 'generating', 'completed', 'failed')),
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP,
  expires_at TIMESTAMP
);

-- Report schedules (for automated reports)
CREATE TABLE IF NOT EXISTS report_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  report_type VARCHAR(100) NOT NULL CHECK (report_type IN ('client_engagement', 'revenue', 'program_completion', 'session_stats', 'trainer_performance')),
  frequency VARCHAR(50) NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly')),
  day_of_week INT, -- 0 (Sunday) to 6 (Saturday) for weekly reports
  day_of_month INT, -- 1-31 for monthly reports
  hour_of_day INT DEFAULT 6, -- UTC hour (0-23)
  email_recipients TEXT[], -- Email addresses to send to
  include_charts BOOLEAN DEFAULT true,
  include_summary BOOLEAN DEFAULT true,
  is_active BOOLEAN DEFAULT true,
  last_generated_at TIMESTAMP,
  next_generation_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Offline content cache metadata
CREATE TABLE IF NOT EXISTS content_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content_id UUID REFERENCES content(id) ON DELETE CASCADE,
  file_path VARCHAR(500),
  file_size_bytes INT,
  mime_type VARCHAR(100),
  cached_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_accessed_at TIMESTAMP,
  expires_at TIMESTAMP,
  is_deleted BOOLEAN DEFAULT false
);

-- Health metrics aggregation (daily summary)
CREATE TABLE IF NOT EXISTS daily_health_summary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  summary_date DATE NOT NULL,
  total_steps INT,
  total_distance_km DECIMAL(10, 2),
  total_calories_burned DECIMAL(10, 2),
  avg_heart_rate INT,
  max_heart_rate INT,
  min_heart_rate INT,
  sleep_duration_minutes INT,
  sleep_quality_score DECIMAL(3, 1),
  workouts_count INT,
  total_workout_minutes INT,
  total_meal_calories DECIMAL(10, 2),
  total_protein_g DECIMAL(10, 2),
  total_carbs_g DECIMAL(10, 2),
  total_fat_g DECIMAL(10, 2),
  total_fiber_g DECIMAL(10, 2),
  total_hydration_ml DECIMAL(10, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, summary_date)
);

-- Permissions and audit logging for integrations
CREATE TABLE IF NOT EXISTS integration_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action VARCHAR(100) NOT NULL, -- 'connect', 'sync', 'disconnect', 'revoke'
  platform VARCHAR(100),
  status VARCHAR(50) CHECK (status IN ('success', 'failure')),
  details JSONB,
  ip_address INET,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create additional indexes for performance
CREATE INDEX IF NOT EXISTS idx_tracker_connections_user ON tracker_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_nutrition_connections_user ON nutrition_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_report_schedules_next_gen ON report_schedules(next_generation_at) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_daily_health_summary_user_date ON daily_health_summary(user_id, summary_date DESC);
