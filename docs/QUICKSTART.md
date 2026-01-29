# Quick Start Guide

Get FitTrainer running in 5 minutes.

## Prerequisites

- Node.js 24.x installed
- PostgreSQL 18.x running
- npm 10.x installed

## Installation Steps

### 1. Clone & Install (2 min)
```bash
cd personal_trainer
npm install
cd backend && npm install
cd ..
```

### 2. Database Setup (2 min)
```bash
# Create database
createdb fittrainer

# Create tables (run schema)
psql -d fittrainer -f backend/src/db/schema.sql
```

### 3. Environment Configuration (1 min)
```bash
# Copy example env file
cp backend/.env.example backend/.env

# Edit backend/.env with your settings
# Required: DB_HOST, DB_USER, DB_PASSWORD, JWT_SECRET
```

### 4. Start Backend (Optional - 1 min)
```bash
cd backend
npm start
# Server will run on http://localhost:5000
```

## Verification

Check if setup was successful:

```bash
# Check backend health
curl http://localhost:5000/health

# Expected response:
# {"status":"OK","timestamp":"2026-01-29T14:00:00.000Z"}
```

## Next Steps

- Read the full [Setup Guide](SETUP.md)
- Check the [Architecture Overview](ARCHITECTURE.md)
- Review the [API Reference](API.md)

## Common Issues

**"Cannot connect to database"**
- Verify PostgreSQL is running
- Check connection settings in `.env`
- Ensure database is created: `createdb fittrainer`

**"Port 5000 already in use"**
- Change port in `.env` with `PORT=3000`
- Or kill existing process on port 5000

**"Module not found errors"**
- Run `npm install` again
- Delete `node_modules/` and reinstall

See [Troubleshooting Guide](TROUBLESHOOTING.md) for more help.

---

**Total Setup Time**: ~5 minutes
**Support**: See TROUBLESHOOTING.md
