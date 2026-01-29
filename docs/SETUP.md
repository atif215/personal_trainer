# Setup Guide - Personal Trainer Platform

## Prerequisites
- Node.js 16+
- PostgreSQL 12+
- npm or yarn
- Git

## Step-by-Step Setup

### 1. Backend Setup

```bash
# Navigate to backend
cd backend

# Install dependencies
npm install

# Create .env file from template
cp .env.example .env

# Edit .env and add:
DB_HOST=localhost
DB_PORT=5432
DB_NAME=personal_trainer
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_secure_secret
PORT=5000
NODE_ENV=development
```

### 2. Database Setup

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE personal_trainer;

# Connect to the database
\c personal_trainer

# Run schema
\i src/db/schema.sql

# Verify tables created
\dt
```

### 3. Start Backend Server

```bash
npm run dev
```

You should see:
```
🚀 Server running on port 5000
📊 Health check: http://localhost:5000/health
```

### 4. Frontend Setup

```bash
# Navigate to web frontend
cd frontend/web

# Install dependencies
npm install

# Create environment file
echo "REACT_APP_API_URL=http://localhost:5000" > .env

# Start development server
npm start
```

The app will open at `http://localhost:3000`

## Testing the Platform

### 1. Register Test Accounts

**As Client:**
- Email: `client@example.com`
- Password: `password123`
- Role: Client

**As Trainer:**
- Email: `trainer@example.com`
- Password: `password123`
- Role: Trainer

### 2. Test Client Workflow

1. Log in as client
2. Go to "Sessions" to view available sessions
3. Book a session
4. Track progress in "Progress"
5. View achievements in "Achievements"
6. Enroll in training programs in "Programs"

### 3. Test Trainer Workflow

1. Log in as trainer
2. View dashboard with analytics
3. See all client bookings
4. Manage sessions and payments

## API Testing with cURL

### Health Check
```bash
curl http://localhost:5000/health
```

### Sign Up
```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "client@example.com",
    "password": "password123",
    "first_name": "John",
    "last_name": "Doe",
    "role": "client"
  }'
```

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "client@example.com",
    "password": "password123"
  }'
```

Save the token from response, then:

### Get Client Profile
```bash
curl http://localhost:5000/api/client/profile \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Common Issues & Solutions

### Database Connection Failed
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```
**Solution:** Ensure PostgreSQL is running
```bash
# macOS
brew services start postgresql

# Windows
net start postgresql-x64-XX

# Linux
sudo systemctl start postgresql
```

### Port Already in Use
```
Error: listen EADDRINUSE :::5000
```
**Solution:** Change PORT in .env or kill existing process
```bash
# Find process on port 5000
lsof -i :5000

# Kill process (macOS/Linux)
kill -9 <PID>

# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

### CORS Error
**Solution:** Check .env and ensure backend is running on correct port

### JWT Verification Failed
**Solution:** Ensure token is properly sent in Authorization header
```
Authorization: Bearer <token>
```

## Development Workflow

1. **Backend changes:**
   ```bash
   cd backend
   npm run dev
   ```
   Server auto-restarts with nodemon

2. **Frontend changes:**
   ```bash
   cd frontend/web
   npm start
   ```
   Browser auto-refreshes with hot reload

3. **Database changes:**
   ```bash
   # Update schema.sql, then reset:
   psql personal_trainer < backend/src/db/schema.sql
   ```

## Production Deployment

### Backend (Heroku)
```bash
cd backend
git push heroku main
```

Set environment variables on Heroku:
```bash
heroku config:set DB_HOST=xxx
heroku config:set DB_PASSWORD=xxx
# ... other variables
```

### Frontend (Vercel)
```bash
npm install -g vercel
vercel
```

Set `REACT_APP_API_URL` to your production API URL

## Monitoring & Logs

### Backend Logs
```bash
# In backend directory with npm run dev
# Logs appear in terminal

# Production logs (Heroku)
heroku logs --tail
```

### Database Queries
```bash
# Connect and run queries
psql personal_trainer

# View users
SELECT * FROM users;

# View recent sessions
SELECT * FROM sessions ORDER BY created_at DESC LIMIT 10;

# Check payments
SELECT * FROM payments;
```

## Next Steps

1. ✅ Install & setup complete
2. 📊 Customize database with real data
3. 🎨 Update branding in frontend
4. 🔗 Integrate third-party services (Stripe, AWS, Firebase)
5. 📱 Build React Native mobile app
6. 🚀 Deploy to production

For more details, see [README.md](../README.md)
