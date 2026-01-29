# Quick Start - FitTrainer Backend

**⏱️ Get the backend running in 5 minutes**

> **Note:** This is the root-level quick reference. For **full setup with frontend**, see [docs/SETUP.md](docs/SETUP.md).

---

## Prerequisites ✓

Before starting, make sure you have:

- **Node.js** 20+ ([Download](https://nodejs.org/))
- **PostgreSQL** 14+ ([Download](https://www.postgresql.org/download/))
- **Git** (optional, for version control)

Verify installations:
```bash
node --version    # Should be v20+
psql --version    # Should be psql (PostgreSQL) 14+
```

---

## Step 1: Database Setup (2 min)

```bash
# Create the database
createdb fittrainer_db

# Load the schema and tables
psql fittrainer_db < backend/src/db/schema.sql

# Verify tables were created
psql fittrainer_db -c "\dt"
# Should list 28+ tables like users, sessions, programs, etc.
```

**Troubleshooting:**
- Error: `createdb: command not found` → PostgreSQL not installed properly
- Error: `FATAL: Ident authentication failed` → Check credentials in .env

---

## Step 2: Install Dependencies (1 min)

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install
cd ..
```

---

## Step 3: Create Environment File (30 sec)

Create `.env` in the root directory:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=fittrainer_db
DB_USER=postgres
DB_PASSWORD=postgres

# JWT Authentication (generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
JWT_SECRET=your_jwt_secret_key_here_minimum_32_characters

# Admin Setup
ADMIN_EMAIL=admin@fittrainer.local

# Optional: Payment Integration
STRIPE_SECRET_KEY=sk_test_your_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_key
```

---

## Step 4: Start the Backend (1 min)

```bash
# From root directory
cd backend
npm run dev
```

**You should see:**
```
✅ Database connected
🚀 Server running on port 5000
```

**Test it works:**
```bash
# Open new terminal
curl http://localhost:5000/health

# Response:
# {"status":"ok","timestamp":"2024-01-15T10:30:45.123Z"}
```

---

## 🎮 Next: Test API Endpoints

### 1. Create Admin Account (Manual)

```bash
# This typically requires direct database insert or special endpoint
# For development, you can use the signup endpoint:

curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@fittrainer.local",
    "password": "SecurePassword123!",
    "first_name": "Admin",
    "last_name": "User",
    "role": "trainer"
  }'
```

### 2. Login & Get Token

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@fittrainer.local",
    "password": "SecurePassword123!"
  }'

# Response includes: {"access_token": "eyJhbGc...", "user": {...}}
# Save this token - you'll need it for other requests
```

### 3. Use the Token

```bash
# Save token (replace with actual token from login)
TOKEN="your_token_here"

# Get your profile
curl http://localhost:5000/api/trainer/profile \
  -H "Authorization: Bearer $TOKEN"

# Create a program
curl -X POST http://localhost:5000/api/trainer/programs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Strength Training",
    "description": "8-week strength program",
    "duration_weeks": 8
  }'
```

---

## 📚 Full Documentation

| Document | For |
|----------|-----|
| [docs/SETUP.md](docs/SETUP.md) | Complete setup guide (frontend + backend) |
| [docs/API.md](docs/API.md) | Full API endpoint reference |
| [docs/DATABASE.md](docs/DATABASE.md) | Database schema details |
| [docs/TESTING.md](docs/TESTING.md) | How to run tests |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Production deployment |
| [docs/SECURITY.md](docs/SECURITY.md) | Security & auth details |
| [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Common issues & fixes |

👉 **[See all docs](docs/README.md)**

---

## ⚡ Common Commands

```bash
# Backend development
cd backend
npm run dev           # Start with auto-reload
npm run build         # Compile TypeScript
npm test              # Run tests
npm run lint          # Check code style

# Database
psql fittrainer_db    # Open database shell
psql fittrainer_db -c "\dt"  # List tables
psql fittrainer_db -c "\d users"  # Show users table structure

# Project
npm install           # Install all dependencies
npm run clean         # Remove build artifacts
```

---

## 🔍 Backend File Structure

```
backend/
├── src/
│   ├── index.js              # Main server entry point
│   ├── middleware/           # Authentication, error handling
│   ├── routes/               # API endpoints
│   │   ├── auth.js           # Login, signup, JWT
│   │   ├── client.js         # Client profiles, sessions
│   │   ├── trainer.js        # Trainer dashboard, programs
│   │   ├── sessions.js       # Session booking, tracking
│   │   ├── analytics.js      # Reports & analytics
│   │   ├── payments.js       # Payment processing
│   │   ├── content.js        # Video/program content
│   │   └── (7 more routes)
│   ├── services/             # Business logic
│   │   ├── authService.js    # JWT, TOTP 2FA
│   │   ├── databaseService.js # DB queries
│   │   └── (more services)
│   └── db/
│       ├── schema.sql        # Database tables
│       └── migrations/       # Schema updates
├── tests/
│   ├── integration/          # API tests
│   └── unit/                 # Unit tests
├── jest.config.js
├── package.json
└── tsconfig.json
```

---

## 🚨 Troubleshooting

### Backend won't connect to database

```bash
# Error: ECONNREFUSED 127.0.0.1:5432

# 1. Check if PostgreSQL is running
pg_isready

# 2. Start PostgreSQL if stopped
# macOS:
brew services start postgresql

# Windows (Admin PowerShell):
pg_ctl -D "C:\Program Files\PostgreSQL\16\data" start

# Linux:
sudo systemctl start postgresql

# 3. Verify credentials in .env match your setup
psql -U postgres -d fittrainer_db
```

### Port 5000 already in use

```bash
# Find what's using it
# macOS/Linux:
lsof -i :5000

# Windows PowerShell:
netstat -ano | findstr :5000

# Kill it (get PID from above)
kill -9 <PID>        # macOS/Linux
Stop-Process -Id <PID> -Force  # Windows PowerShell

# Or use a different port
PORT=5001 npm run dev
```

### Module not found error

```bash
# Error: Cannot find module 'express'

# Solution: Reinstall dependencies
rm -rf node_modules backend/node_modules
npm install
cd backend && npm install && cd ..
```

### Database doesn't exist

```bash
# Error: database "fittrainer_db" does not exist

# Create it:
createdb fittrainer_db

# Load schema:
psql fittrainer_db < backend/src/db/schema.sql
```

---

## ✅ What's Included

### Backend Features
✅ **Authentication** - JWT tokens, TOTP 2FA, password reset  
✅ **Encryption** - AES-256-GCM for sensitive data  
✅ **Database** - PostgreSQL with 28+ tables, all indexes optimized  
✅ **API** - 50+ RESTful endpoints fully documented  
✅ **Security** - GDPR audit logs, rate limiting, CORS  
✅ **Testing** - 300+ tests (Jest, Supertest, Playwright)  
✅ **Logging** - Structured logging, error tracking  

### Database Tables (Pre-configured)
- **User Management**: users, profiles, preferences, permissions
- **Sessions**: sessions, session_participants, session_notes
- **Programs**: programs, exercises, program_enrollment
- **Payments**: packages, payments, payment_sessions, invoices
- **Tracking**: progress_logs, measurements, achievements
- **Content**: content, unlock_rules, video_metadata
- **Admin**: audit_logs, encryption_keys, integrations
- **+ 10 more** for notifications, habits, streaks, etc.

---

## 🎯 What's Next?

**To continue development:**
1. ✅ Backend is running ← You are here
2. **[Read API docs](docs/API.md)** - Understand all endpoints
3. **[Setup frontend](docs/SETUP.md#frontend)** - React web app (optional)
4. **[Run tests](docs/TESTING.md)** - Test everything works
5. **[Deploy](docs/DEPLOYMENT.md)** - Move to production

**Right now you can:**
- ✅ Test all backend endpoints with curl/Postman
- ✅ Connect external services to the API  
- ✅ Deploy this backend to production
- ✅ Build your own frontend/mobile app

---

## 🚀 Production Deployment

When ready to deploy:

1. Set `NODE_ENV=production`
2. Generate strong JWT_SECRET
3. Use external PostgreSQL database
4. Configure SSL certificates
5. Set up monitoring & backups

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for details.

---

**Done!** Your FitTrainer backend is ready. 🎉

**Need help?**  
→ Check [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md)  
→ Review [docs/API.md](docs/API.md) for endpoint details  
→ See [docs/README.md](docs/README.md) for full documentation
