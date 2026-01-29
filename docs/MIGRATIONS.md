# Database Migration Guide

Professional database schema organization and versioning for FitTrainer Platform.

---

## 📁 Migration Files Organization

All database schema files are located in `backend/src/db/`:

### Core Schema
- **`schema.sql`** (Primary - 1000+ lines)
  - Main database structure
  - 20+ core tables
  - All foundational relationships
  - Primary keys, indexes, constraints

### Extension Migrations
- **`migrations_fitness_trackers.sql`** (Phase 8 - 204 lines)
  - Fitness tracker integrations
  - Tables: `tracker_connections`, `health_metrics`
  - Apple HealthKit, Fitbit, Garmin support
  - Health data synchronization

- **`migrations_security_compliance.sql`** (Phase 9 - 328 lines)
  - Security & encryption
  - Tables: `encryption_keys`, `two_factor_setup`, `audit_logs`, etc.
  - GDPR compliance features
  - Security key rotation

---

## 🚀 Initial Database Setup

### Step 1: Create Database

```bash
createdb fittrainer_db
```

### Step 2: Load Core Schema (Required)

```bash
# Load main database structure
psql fittrainer_db < backend/src/db/schema.sql
```

### Step 3: Load Extensions (Optional - Based on Features)

```bash
# Add fitness tracker integration (recommended)
psql fittrainer_db < backend/src/db/migrations_fitness_trackers.sql

# Add security & compliance features (recommended for production)
psql fittrainer_db < backend/src/db/migrations_security_compliance.sql
```

### Step 4: Verify Installation

```bash
# List all tables
psql fittrainer_db -c "\dt"

# Should see 28+ tables including:
# - users, client_profiles, trainer_profiles
# - sessions, programs, exercises
# - tracker_connections, health_metrics (if Phase 8 loaded)
# - encryption_keys, audit_logs (if Phase 9 loaded)
```

---

## 📊 Table Organization by Migration

### Core Schema (schema.sql)
| Table | Purpose |
|-------|---------|
| `users` | User accounts & authentication |
| `client_profiles` | Client data & metrics |
| `trainer_profiles` | Trainer qualifications |
| `sessions` | Training sessions |
| `programs` | Training programs |
| `exercises` | Exercise library |
| `payments` | Payment transactions |
| `packages` | Service packages |
| `progress_logs` | Client progress tracking |
| `achievements` | Badges & achievements |
| `notifications` | User notifications |
| `habits` | Habit tracking |
| `content` | Video/learning content |
| `integrations` | Third-party integrations |
| `offline_sync_queue` | Offline data sync |
| `+ 13 more` | (See schema.sql) |

### Fitness Trackers (migrations_fitness_trackers.sql)
| Table | Purpose |
|-------|---------|
| `tracker_connections` | Connected fitness devices (Apple, Fitbit, Garmin) |
| `health_metrics` | Health data from trackers (steps, heart rate, sleep, etc.) |

### Security & Compliance (migrations_security_compliance.sql)
| Table | Purpose |
|-------|---------|
| `encryption_keys` | AES-256 key management & rotation |
| `two_factor_setup` | TOTP 2FA configuration |
| `audit_logs` | GDPR compliance audit trail |
| `email_templates` | Email configuration |
| `notification_settings` | User notification preferences |
| `+ 3 more` | (See migration file) |

---

## 🔄 Migration Best Practices

### 1. Always Load Core Schema First

```bash
# ✅ CORRECT - Core first
psql fittrainer_db < backend/src/db/schema.sql
psql fittrainer_db < backend/src/db/migrations_fitness_trackers.sql
psql fittrainer_db < backend/src/db/migrations_security_compliance.sql

# ❌ WRONG - Extensions first
psql fittrainer_db < backend/src/db/migrations_fitness_trackers.sql  # Will fail - missing foreign keys
```

### 2. Idempotent Design

All migration files use `CREATE TABLE IF NOT EXISTS`:

```sql
-- Safe to run multiple times
CREATE TABLE IF NOT EXISTS tracker_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ...
);
```

### 3. Add Indexes for Performance

```bash
# After loading migrations, add indexes
psql fittrainer_db -c "
CREATE INDEX idx_tracker_connections_user_id ON tracker_connections(user_id);
CREATE INDEX idx_health_metrics_user_id ON health_metrics(user_id);
CREATE INDEX idx_health_metrics_recorded_at ON health_metrics(recorded_at);
"
```

---

## 🗄️ File Contents Summary

### schema.sql (Core - 1000+ lines)
```
✓ Core user & authentication tables
✓ Client/trainer profile management
✓ Session booking & tracking
✓ Program & exercise library
✓ Payment & subscription management
✓ Progress tracking & achievements
✓ Content delivery & access control
✓ Offline sync queue
✓ Notification system
✓ All foreign keys & constraints
✓ Performance indexes
✓ Triggers for timestamps
```

### migrations_fitness_trackers.sql (204 lines)
```
✓ Tracker OAuth token storage (Apple, Fitbit, Garmin)
✓ Health metrics data (steps, calories, heart rate, sleep, etc.)
✓ Sync status tracking
✓ Platform-specific metadata
✓ Connection management (active/inactive)
✓ Data integrity constraints
```

### migrations_security_compliance.sql (328 lines)
```
✓ Encryption key versioning & rotation
✓ 2FA/TOTP setup & verification
✓ Audit logging (all data access)
✓ Email template management
✓ Notification preferences
✓ Session management
✓ GDPR compliance features
✓ Access control management
```

---

## 🔒 Security Features by Migration

### Core Schema
- User authentication fields
- Password hashing (bcrypt) - NOT stored in DB
- JWT token management
- Role-based access control

### Security & Compliance Migration
- Encryption key management (AES-256-GCM)
- TOTP 2FA secret storage
- Comprehensive audit logging
- GDPR data export/deletion support

---

## 📝 SQL File Comments

All migration files are heavily commented:

```sql
-- ============================================================================
-- 1. ENCRYPTION KEY MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS encryption_keys (
    id SERIAL PRIMARY KEY,
    key_version INTEGER NOT NULL UNIQUE,
    key_hash VARCHAR(64) NOT NULL,
    algorithm VARCHAR(20) DEFAULT 'AES-256-GCM',
    ...
);

-- ============================================================================
-- 2. TWO-FACTOR AUTHENTICATION
-- ============================================================================
```

**Comment conventions:**
- Section headers with separators
- Inline comments for complex constraints
- UNIQUE constraints explained
- Foreign key relationships noted

---

## 🔄 Update Existing Database

### Add Fitness Trackers to Existing DB

```bash
# Add tracker integration without rebuilding
psql fittrainer_db < backend/src/db/migrations_fitness_trackers.sql

# No data loss - existing tables unchanged
# New tables added with proper foreign keys
```

### Add Security & Compliance to Existing DB

```bash
# Add encryption & audit features
psql fittrainer_db < backend/src/db/migrations_security_compliance.sql

# Enable 2FA, encryption key rotation, audit logging
```

---

## 🧪 Testing Migrations

### Test in Development

```bash
# Create test database
createdb fittrainer_test

# Load all migrations
psql fittrainer_test < backend/src/db/schema.sql
psql fittrainer_test < backend/src/db/migrations_fitness_trackers.sql
psql fittrainer_test < backend/src/db/migrations_security_compliance.sql

# Run tests
npm test

# Drop test database
dropdb fittrainer_test
```

### Verify Table Creation

```bash
# Check all tables loaded
psql fittrainer_db -c "\dt"

# Check specific migration tables
psql fittrainer_db -c "\dt public.tracker*"
psql fittrainer_db -c "\dt public.encryption*"
psql fittrainer_db -c "\dt public.audit*"
```

---

## 📊 Migration Statistics

| File | Lines | Tables | Features |
|------|-------|--------|----------|
| **schema.sql** | 1000+ | 20+ | Core functionality |
| **migrations_fitness_trackers.sql** | 204 | 2 | Tracker integration |
| **migrations_security_compliance.sql** | 328 | 8+ | Security & GDPR |
| **Total** | 1500+ | 28+ | Full platform |

---

## 🚀 Production Deployment

### For Production Environment

```bash
# 1. Create production database
createdb fittrainer_db -E UTF8 -l en_US.UTF-8

# 2. Load all migrations in order
psql fittrainer_db < backend/src/db/schema.sql
psql fittrainer_db < backend/src/db/migrations_fitness_trackers.sql
psql fittrainer_db < backend/src/db/migrations_security_compliance.sql

# 3. Create indexes
psql fittrainer_db < backend/src/db/indexes.sql (if separate file)

# 4. Backup schema
pg_dump --schema-only fittrainer_db > schema_backup.sql

# 5. Configure backups
# See docs/DEPLOYMENT.md for RDS backup setup
```

---

## 🔍 Viewing Migration Files

### Quick View

```bash
# See all SQL files
ls -lh backend/src/db/*.sql

# View file sizes
wc -l backend/src/db/*.sql
```

### Full Content

```bash
# View schema.sql (main schema)
less backend/src/db/schema.sql

# View fitness trackers migration
less backend/src/db/migrations_fitness_trackers.sql

# View security migration
less backend/src/db/migrations_security_compliance.sql
```

---

## ❓ FAQ

**Q: Do I need all migrations?**  
A: No. Core schema.sql is required. Fitness trackers & security are optional but recommended for production.

**Q: Can I apply migrations in any order?**  
A: No. Always load schema.sql first, then migrations in this order:
1. schema.sql (required)
2. migrations_fitness_trackers.sql (optional)
3. migrations_security_compliance.sql (optional)

**Q: Can I update migrations after deployment?**  
A: Yes. All files use `CREATE TABLE IF NOT EXISTS` for safety. New tables can be added without losing data.

**Q: How do I roll back a migration?**  
A: Since they use `IF NOT EXISTS`, rollback requires manual table deletion (not recommended). Better to:
1. Backup database first
2. Test in staging
3. Deploy with confidence

**Q: Where's the data?**  
A: These files define schema (structure) only. Data lives in the PostgreSQL database after running these migrations.

---

## 📚 Related Documentation

- [docs/DATABASE.md](../docs/DATABASE.md) - Full table descriptions
- [docs/API.md](../docs/API.md) - How these tables are used
- [docs/SECURITY.md](../docs/SECURITY.md) - Security implementation
- [docs/SETUP.md](../docs/SETUP.md) - Initial setup guide

---

**Version:** 1.0.0  
**Last Updated:** January 29, 2026  
**Status:** ✅ Production Ready
