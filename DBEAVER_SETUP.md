# Database Setup with DBeaver

This guide will help you load the FitTrainer database migrations using DBeaver.

## Prerequisites

✅ DBeaver is installed  
❓ PostgreSQL database server (can be local or remote)

---

## Option 1: Quick Setup (Recommended for Testing)

If you don't have PostgreSQL installed, you can:

### A. Use WSL (Windows Subsystem for Linux)
```bash
# In PowerShell or WSL terminal
wsl
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo service postgresql start
```

### B. Use Online PostgreSQL Service
- Create account at [ElephantSQL](https://www.elephantsql.com/) (free tier)
- Get connection string
- Use that in DBeaver instead of localhost

### C. Install PostgreSQL Locally
Download from: https://www.postgresql.org/download/

---

## Setup Steps in DBeaver

### Step 1: Create a Connection
1. Open DBeaver
2. Click **Database** → **New Database Connection**
3. Select **PostgreSQL** → **Next**
4. Fill in:
   - **Host:** localhost (or your server)
   - **Port:** 5432
   - **Database:** postgres (initially)
   - **User:** postgres
   - **Password:** password (or your password)
5. Click **Test Connection** → **OK** → **Finish**

### Step 2: Create Database
1. Right-click on connection → **SQL Editor** → **New SQL Script**
2. Paste this command:
```sql
CREATE DATABASE fittrainer_db;
```
3. Execute (Ctrl+Enter)

### Step 3: Load Schema Files in Order

#### 3a. Load Core Schema (schema.sql)
1. File → **Open File** → Select `backend/src/db/schema.sql`
2. Click **Execute** (or Ctrl+Alt+X)
3. Wait for completion (should see "1000+ lines executed")

#### 3b. Load Phase 8 - Fitness Trackers
1. File → **Open File** → Select `backend/src/db/migrations_fitness_trackers.sql`
2. Execute
3. Wait for completion

#### 3c. Load Phase 9 - Security & Compliance
1. File → **Open File** → Select `backend/src/db/migrations_security_compliance.sql`
2. Execute
3. Wait for completion

### Step 4: Verify Tables

Run this query in DBeaver:

```sql
-- Count total tables
SELECT COUNT(*) as total_tables
FROM information_schema.tables 
WHERE table_schema = 'public';

-- List all tables
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;
```

Expected results:
- **Total tables:** 28+ (including tracker_connections, health_metrics, encryption_keys, audit_logs, etc.)

---

## Verify from Terminal

After loading all migrations, you can verify from your terminal:

```bash
cd c:\Users\atif2\Projects\personal_trainer\backend
npm install  # Install dependencies if needed
node verify-database.js
```

This will show:
```
✅ Connected successfully!

📊 Database Verification Report
════════════════════════════════════════════════════════════════

Total tables found: 28+

📋 CORE SCHEMA (schema.sql):
  ✅ users
  ✅ client_profiles
  ✅ trainer_profiles
  ...
  Status: 15/15 tables

🏃 PHASE 8 - FITNESS TRACKERS (migrations_fitness_trackers.sql):
  ✅ tracker_connections
  ✅ health_metrics
  Status: 2/2 tables

🔒 PHASE 9 - SECURITY & COMPLIANCE (migrations_security_compliance.sql):
  ✅ encryption_keys
  ✅ two_factor_setup
  ✅ audit_logs
  ...
  Status: 8/8 tables

🎉 All migrations loaded successfully!
```

---

## Update Backend Configuration

Before starting the backend, ensure your `.env` file matches your database connection:

Create `backend/.env` from `.env.example`:
```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=fittrainer_db
DB_USER=postgres
DB_PASSWORD=password
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRATION=7d
```

---

## Troubleshooting

### "Connection refused" error in DBeaver
- PostgreSQL is not running
- Wrong host/port

### "Database does not exist" error
- Create the database first (Step 2)
- Run `CREATE DATABASE fittrainer_db;`

### Tables not appearing after script execution
- Check error messages in DBeaver output
- Ensure scripts ran without errors
- Try opening each script individually

### Still issues?
See [docs/TROUBLESHOOTING.md](../docs/TROUBLESHOOTING.md#database-issues)
