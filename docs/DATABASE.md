# DATABASE - FitTrainer Platform

Complete database schema documentation and table reference.

---

## 📋 Overview

FitTrainer uses **PostgreSQL 16+** with professional schema organization:

| Component | Files | Tables | Purpose |
|-----------|-------|--------|---------|
| **Core Schema** | `schema.sql` (1000+ lines) | 20+ | Main functionality |
| **Fitness Integration** | `migrations_fitness_trackers.sql` (204 lines) | 2 | Tracker sync (Apple, Fitbit, Garmin) |
| **Security & GDPR** | `migrations_security_compliance.sql` (328 lines) | 8+ | Encryption, 2FA, audit logs |
| **Total** | 3 files | 28+ | Complete platform |

---

## 🚀 Quick Setup

```bash
# Create database
createdb fittrainer_db

# Load all migrations in order
psql fittrainer_db < backend/src/db/schema.sql
psql fittrainer_db < backend/src/db/migrations_fitness_trackers.sql
psql fittrainer_db < backend/src/db/migrations_security_compliance.sql

# Verify
psql fittrainer_db -c "\dt"
```

**See [MIGRATIONS.md](MIGRATIONS.md) for detailed setup guide.**

---

## 📁 Schema Files

### 1. schema.sql (Core - 1000+ lines)

**Primary database structure with all foundational tables:**

Core functionality:
- User management & authentication
- Client & trainer profiles  
- Session booking & tracking
- Training programs & exercises
- Payment & subscription management
- Progress tracking & metrics
- Content delivery
- Offline sync
- Notifications

**Load first (required):**
```bash
psql fittrainer_db < backend/src/db/schema.sql
```

### 2. migrations_fitness_trackers.sql (204 lines)

**Fitness tracker integrations (Apple HealthKit, Fitbit, Garmin):**

Tables:
- `tracker_connections` - OAuth token storage & sync status
- `health_metrics` - Steps, heart rate, sleep, calories, etc.

**Load after core schema:**
```bash
psql fittrainer_db < backend/src/db/migrations_fitness_trackers.sql
```

### 3. migrations_security_compliance.sql (328 lines)

**Security, encryption, & GDPR compliance:**

Tables:
- `encryption_keys` - AES-256-GCM key management
- `two_factor_setup` - TOTP 2FA configuration
- `audit_logs` - Complete audit trail (GDPR required)
- + 5 more security tables

**Load after core schema:**
```bash
psql fittrainer_db < backend/src/db/migrations_security_compliance.sql
```

---

## 📊 Core Tables (schema.sql)

### User Management

#### users
| user_id | UUID | UNIQUE FK | Reference to users |
| bio | TEXT | | Professional bio |
| certifications | JSONB | | Training certifications |
| specializations | TEXT[] | | Array of specialties |
| hourly_rate | DECIMAL(10,2) | | Trainer hourly rate |
| availability | JSONB | | Weekly availability |
| buffer_time_minutes | INT | DEFAULT 15 | Buffer between sessions |
| travel_time_minutes | INT | DEFAULT 0 | Travel time between locations |
| created_at | TIMESTAMP | DEFAULT NOW | |
| updated_at | TIMESTAMP | DEFAULT NOW | |

### sessions
Individual training sessions.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | UUID | PRIMARY KEY | Session identifier |
| trainer_id | UUID | NOT NULL FK | Reference to trainer |
| session_type | VARCHAR(50) | NOT NULL, CHECK | '1:1', 'small_group', 'hybrid' |
| start_time | TIMESTAMP | NOT NULL | Session start time |
| end_time | TIMESTAMP | NOT NULL | Session end time |
| location | VARCHAR(255) | | Session location |
| notes | TEXT | | Session description/notes |
| is_approved | BOOLEAN | DEFAULT false | Approval status |
| status | VARCHAR(50) | DEFAULT 'scheduled', CHECK | scheduled, completed, cancelled, no_show |
| created_at | TIMESTAMP | DEFAULT NOW | |
| updated_at | TIMESTAMP | DEFAULT NOW | |

**Indexes:**
- trainer_id, start_time

### session_participants
Links clients to sessions they're participating in.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | UUID | PRIMARY KEY | Participant record ID |
| session_id | UUID | NOT NULL FK | Reference to session |
| client_id | UUID | NOT NULL FK | Reference to client user |
| attendance_status | VARCHAR(50) | DEFAULT 'scheduled', CHECK | scheduled, attended, no_show, cancelled |
| created_at | TIMESTAMP | DEFAULT NOW | |
| updated_at | TIMESTAMP | DEFAULT NOW | |
| | | UNIQUE(session_id, client_id) | Prevent duplicates |

**Indexes:**
- session_id, client_id

### packages
Training packages/memberships offered by trainers.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | UUID | PRIMARY KEY | Package identifier |
| trainer_id | UUID | NOT NULL FK | Reference to trainer |
| name | VARCHAR(255) | NOT NULL | Package name |
| description | TEXT | | Package description |
| session_count | INT | | Number of included sessions |
| price | DECIMAL(10,2) | NOT NULL | Package price |
| duration_days | INT | | Validity period in days |
| is_recurring | BOOLEAN | DEFAULT false | Auto-renew enabled |
| created_at | TIMESTAMP | DEFAULT NOW | |
| updated_at | TIMESTAMP | DEFAULT NOW | |

### payments
Payment records for packages and sessions.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | UUID | PRIMARY KEY | Payment identifier |
| client_id | UUID | NOT NULL FK | Reference to client |
| package_id | UUID | FK | Reference to package |
| amount | DECIMAL(10,2) | NOT NULL | Payment amount |
| currency | VARCHAR(3) | DEFAULT 'USD' | Currency code |
| payment_method | VARCHAR(50) | NOT NULL, CHECK | 'card', 'bank_transfer', 'cash' |
| status | VARCHAR(50) | DEFAULT 'pending', CHECK | pending, completed, failed, refunded |
| transaction_id | VARCHAR(255) | | Payment processor ID |
| notes | TEXT | | Payment notes |
| created_at | TIMESTAMP | DEFAULT NOW | |
| updated_at | TIMESTAMP | DEFAULT NOW | |

**Indexes:**
- client_id, status

### programs
Training programs/courses.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | UUID | PRIMARY KEY | Program identifier |
| trainer_id | UUID | NOT NULL FK | Reference to trainer |
| name | VARCHAR(255) | NOT NULL | Program name |
| description | TEXT | | Program description |
| program_type | VARCHAR(50) | NOT NULL, CHECK | 'strength', 'cardio', 'rehab', 'hybrid' |
| difficulty_level | VARCHAR(50) | | beginner, intermediate, advanced |
| duration_weeks | INT | | Program duration |
| created_at | TIMESTAMP | DEFAULT NOW | |
| updated_at | TIMESTAMP | DEFAULT NOW | |

### program_enrollment
Tracks client enrollment in programs.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | UUID | PRIMARY KEY | Enrollment record ID |
| program_id | UUID | NOT NULL FK | Reference to program |
| client_id | UUID | NOT NULL FK | Reference to client |
| start_date | TIMESTAMP | NOT NULL | Enrollment start date |
| end_date | TIMESTAMP | | Enrollment end date |
| is_completed | BOOLEAN | DEFAULT false | Completion status |
| created_at | TIMESTAMP | DEFAULT NOW | |
| updated_at | TIMESTAMP | DEFAULT NOW | |
| | | UNIQUE(program_id, client_id) | One enrollment per client |

### progress_logs
Client progress tracking entries.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | UUID | PRIMARY KEY | Log identifier |
| client_id | UUID | NOT NULL FK | Reference to client |
| log_type | VARCHAR(50) | NOT NULL, CHECK | 'body_metric', 'performance', 'photo', 'habit' |
| data | JSONB | NOT NULL | Flexible log data |
| created_at | TIMESTAMP | DEFAULT NOW | |
| updated_at | TIMESTAMP | DEFAULT NOW | |

**Indexes:**
- client_id, created_at

### achievements
Gamification badges and achievements.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | UUID | PRIMARY KEY | Achievement identifier |
| client_id | UUID | NOT NULL FK | Reference to client |
| badge_name | VARCHAR(255) | NOT NULL | Badge name |
| description | TEXT | | Badge description |
| points | INT | DEFAULT 0 | Points awarded |
| earned_at | TIMESTAMP | DEFAULT NOW | Award date |

**Indexes:**
- client_id

### streaks
Habit streaks for gamification.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | UUID | PRIMARY KEY | Streak identifier |
| client_id | UUID | NOT NULL FK | Reference to client |
| streak_type | VARCHAR(50) | | Type of streak |
| current_count | INT | DEFAULT 0 | Current streak count |
| best_count | INT | DEFAULT 0 | Best streak count |
| last_activity | TIMESTAMP | | Last activity date |
| created_at | TIMESTAMP | DEFAULT NOW | |
| updated_at | TIMESTAMP | DEFAULT NOW | |

### notifications
User notifications.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | UUID | PRIMARY KEY | Notification identifier |
| user_id | UUID | NOT NULL FK | Reference to user |
| title | VARCHAR(255) | | Notification title |
| message | TEXT | | Notification message |
| type | VARCHAR(50) | | Notification type |
| is_read | BOOLEAN | DEFAULT false | Read status |
| action_url | VARCHAR(500) | | URL to related resource |
| created_at | TIMESTAMP | DEFAULT NOW | |

**Indexes:**
- user_id

### audit_logs
System audit trail for compliance and debugging.

| Column | Type | Constraints | Description |
|--------|------|-----------|-------------|
| id | UUID | PRIMARY KEY | Log entry identifier |
| user_id | UUID | FK | Reference to user who performed action |
| action | VARCHAR(255) | NOT NULL | Action description |
| resource_type | VARCHAR(100) | | Type of resource affected |
| resource_id | UUID | | ID of affected resource |
| details | JSONB | | Additional details |
| created_at | TIMESTAMP | DEFAULT NOW | |

**Indexes:**
- user_id, created_at

## Relationships

```
users (1) ──── (1) client_profiles
users (1) ──── (1) trainer_profiles
users (1) ──── (N) sessions (as trainer)
users (1) ──── (N) session_participants
users (1) ──── (N) packages
users (1) ──── (N) payments
users (1) ──── (N) programs
users (1) ──── (N) progress_logs
users (1) ──── (N) achievements
users (1) ──── (N) streaks
users (1) ──── (N) notifications
users (1) ──── (N) audit_logs

sessions (1) ──── (N) session_participants
packages (1) ──── (N) payments
programs (1) ──── (N) program_enrollment
```

## Query Examples

### Get client sessions
```sql
SELECT s.*, sp.attendance_status
FROM sessions s
JOIN session_participants sp ON s.id = sp.session_id
WHERE sp.client_id = 'client-uuid'
ORDER BY s.start_time DESC;
```

### Get trainer revenue
```sql
SELECT SUM(amount) as total_revenue
FROM payments p
JOIN packages pkg ON p.package_id = pkg.id
WHERE pkg.trainer_id = 'trainer-uuid'
AND p.status = 'completed'
AND MONTH(p.created_at) = MONTH(CURRENT_DATE);
```

### Get top performers
```sql
SELECT u.id, u.first_name, u.last_name, COUNT(a.id) as badge_count, SUM(a.points) as total_points
FROM users u
LEFT JOIN achievements a ON u.id = a.client_id
WHERE u.role = 'client'
GROUP BY u.id
ORDER BY total_points DESC
LIMIT 10;
```

### Get upcoming sessions for trainer
```sql
SELECT s.*, COUNT(sp.id) as participant_count
FROM sessions s
LEFT JOIN session_participants sp ON s.id = sp.session_id
WHERE s.trainer_id = 'trainer-uuid'
AND s.start_time >= CURRENT_TIMESTAMP
GROUP BY s.id
ORDER BY s.start_time ASC;
```

## Performance Considerations

1. **Indexes** - All foreign keys and frequently queried columns are indexed
2. **JSON Fields** - Used for flexible data (questionnaires, metrics, etc.)
3. **Partitioning** - Consider partitioning large tables like progress_logs and audit_logs by date
4. **Soft Deletes** - Consider adding soft delete support for compliance
5. **Archiving** - Archive old data periodically (e.g., sessions older than 1 year)

## Backup & Recovery

```bash
# Backup database
pg_dump personal_trainer > backup.sql

# Restore database
psql personal_trainer < backup.sql
```

