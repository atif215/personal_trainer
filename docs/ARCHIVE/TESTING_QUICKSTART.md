# 🚀 QUICK START - Testing Current Functionality

## Overview
This guide shows how to test all the functionality built so far in the Personal Trainer application.

---

## ✅ Pre-Requisites

### System Requirements
- Node.js v18 or higher
- PostgreSQL database (running locally or remote)
- npm v9 or higher

### Check Installation
```bash
node -v      # Should be v18+
npm -v       # Should be v9+
psql -V      # Should show PostgreSQL version
```

---

## 📦 Step 1: Install Dependencies

### Backend Dependencies
```bash
cd backend/
npm install
```

**Expected Output:**
```
✅ Installed 400+ packages
✅ 0 vulnerabilities
```

### Frontend Dependencies
```bash
cd ../frontend/web/
npm install --legacy-peer-deps
```

**Expected Output:**
```
✅ Installed 1400+ packages
✅ Some warnings about deprecated packages (normal)
```

---

## 🗄️ Step 2: Database Setup

### Start PostgreSQL
**On Windows:**
```bash
# If using PostgreSQL service
services.msc  # Find PostgreSQL and ensure it's running

# Or via command line:
pg_ctl -D "C:\Program Files\PostgreSQL\15\data" start
```

**On Mac/Linux:**
```bash
# Start PostgreSQL
brew services start postgresql
# or
sudo service postgresql start
```

### Create Database (if not exists)
```bash
psql -U postgres -c "CREATE DATABASE personal_trainer;"
```

### Apply Schema
```bash
cd backend/
psql -U postgres -d personal_trainer < src/db/schema.sql
```

**Expected Output:**
```
CREATE TABLE
CREATE INDEX
... (multiple times)
✅ Schema applied successfully
```

### Verify Database Connection
Check `backend/src/db/db.js` - it should show:
```
DB_HOST: localhost
DB_PORT: 5432
DB_NAME: personal_trainer
DB_USER: postgres
DB_PASSWORD: password
```

If using different credentials, create a `.env` file:
```bash
cd backend/
# Create .env file
echo "DB_HOST=localhost" > .env
echo "DB_PORT=5432" >> .env
echo "DB_NAME=personal_trainer" >> .env
echo "DB_USER=postgres" >> .env
echo "DB_PASSWORD=your_password" >> .env
echo "JWT_SECRET=your_secret_key" >> .env
```

---

## 🧪 Step 3: Run Tests

### Backend Unit & Integration Tests
```bash
cd backend/
npm test
```

**What This Tests:**
- ✅ Authentication (register, login, token)
- ✅ Authorization (role-based access)
- ✅ Database operations
- ✅ API routes
- ✅ Analytics calculations
- ✅ Error handling

**Expected Output:**
```
PASS  src/routes/__tests__/auth.integration.test.js
PASS  src/routes/__tests__/program.test.js
PASS  src/routes/__tests__/session.test.js
...
Test Suites: 14 passed
Tests: 110+ passed
```

### Frontend Component Tests
```bash
cd frontend/web/
npm test -- --coverage --watchAll=false
```

**What This Tests:**
- ✅ Component rendering
- ✅ State management
- ✅ User interactions
- ✅ API integration
- ✅ Error handling

**Expected Output:**
```
PASS  src/components/__tests__/AnalyticsComponents.test.jsx
  ClientAnalyticsDashboard
    ✓ renders dashboard
    ✓ fetches and displays metrics
    ✓ handles errors
...
Test Suites: 1 passed
Tests: 60+ passed
```

---

## 🖥️ Step 4: Run Application

### Terminal 1: Start Backend Server
```bash
cd backend/
npm run dev
```

**Expected Output:**
```
> nodemon src/index.js

[nodemon] watching extensions: js,json
[nodemon] restarting due to changes...
[nodemon] starting `node src/index.js`
✅ Database connection successful
🚀 Server running on port 5000
```

**Server will be available at:** `http://localhost:5000`

### Terminal 2: Start Frontend Dev Server
```bash
cd frontend/web/
npm start
```

**Expected Output:**
```
> react-scripts start

webpack compiled successfully
Compiled successfully!

You can now view personal-trainer-web in the browser.
  Local:            http://localhost:3000
```

**Frontend will be available at:** `http://localhost:3000`

---

## 🧪 Step 5: Manual Testing

### Test Login Flow
1. Open browser: `http://localhost:3000`
2. Click "Register" or "Login"
3. Register new account:
   - Email: `test@example.com`
   - Password: `Test@123456`
   - Role: `Client` or `Trainer`
4. Submit - should redirect to dashboard
5. Verify token is stored in browser localStorage

### Test Client Dashboard
1. Login as client
2. Navigate to `/client/dashboard` (if route exists)
3. Verify components display:
   - ✅ Engagement score (0-100)
   - ✅ KPI cards (Sessions, Programs, Achievements, Habits)
   - ✅ Charts render without errors
   - ✅ Date range selector works
4. Check browser console for errors (should be empty)

### Test Analytics
1. Login as trainer
2. Navigate to analytics section
3. Verify displays:
   - ✅ Revenue metrics in GBP
   - ✅ Client list
   - ✅ Program performance
   - ✅ Charts rendering
4. Try generating a report:
   - Select report type: "Client Progress"
   - Select period: "30 days"
   - Select format: "CSV"
   - Click Generate
   - Verify status updates

### Test API Endpoints (using curl or Postman)

#### Register User
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test@123456",
    "firstName": "John",
    "lastName": "Doe",
    "role": "client"
  }'
```

#### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test@123456"
  }'
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": 1,
    "email": "test@example.com",
    "role": "client"
  }
}
```

#### Get Client Analytics
```bash
curl -X GET http://localhost:5000/api/analytics/clients/1/progress \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

#### Get Trainer Revenue
```bash
curl -X GET http://localhost:5000/api/analytics/trainers/1/revenue \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## 📋 Testing Checklist

### Backend Tests ✅
- [ ] Run `npm test` in backend/
- [ ] All tests pass (14+ test files)
- [ ] No console errors
- [ ] Database connection works
- [ ] Authentication endpoints respond correctly
- [ ] Analytics calculations return correct structure
- [ ] Reports generate without errors

### Frontend Build ✅
- [ ] Run `npm run build` in frontend/web/
- [ ] Build completes without errors
- [ ] Build output size is reasonable
- [ ] No critical warnings

### Server Startup ✅
- [ ] Backend starts with `npm run dev`
- [ ] Database connection shows "✅ successful"
- [ ] Server listens on port 5000
- [ ] No startup errors

### Frontend Startup ✅
- [ ] Frontend starts with `npm start`
- [ ] No compilation errors
- [ ] Dev server runs on port 3000
- [ ] Page loads in browser
- [ ] No console errors

### UI Navigation ✅
- [ ] Home page loads
- [ ] Navigation menu works
- [ ] Login/Register pages accessible
- [ ] Dashboard loads after login
- [ ] All routes accessible
- [ ] No "404 Not Found" errors
- [ ] Responsive design works (F12 -> mobile view)

### Feature Testing ✅
- [ ] User registration works
- [ ] User login works
- [ ] Token authentication works
- [ ] Program creation/viewing works
- [ ] Session scheduling works
- [ ] Analytics dashboard displays data
- [ ] Reports can be generated
- [ ] Gamification features visible
- [ ] Habits/Milestones work

### Error Handling ✅
- [ ] Invalid login shows error
- [ ] 404 pages display properly
- [ ] Network errors handled gracefully
- [ ] Form validation shows error messages
- [ ] API errors don't crash UI

---

## 🐛 Troubleshooting

### Database Connection Error
**Error:** `Error: connect ECONNREFUSED 127.0.0.1:5432`

**Solution:**
```bash
# Check PostgreSQL is running
psql --version

# Start PostgreSQL
# Windows: services.msc -> PostgreSQL
# Mac: brew services start postgresql
# Linux: sudo service postgresql start

# Verify database exists
psql -U postgres -l | grep personal_trainer
```

### Port Already in Use
**Error:** `Error: listen EADDRINUSE :::5000`

**Solution:**
```bash
# Find process using port 5000
netstat -ano | findstr :5000  # Windows
lsof -i :5000  # Mac/Linux

# Kill process
taskkill /PID <PID> /F  # Windows
kill -9 <PID>  # Mac/Linux
```

### Test Failures
**Error:** `Tests failed to run`

**Solution:**
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Clear Jest cache
npm test -- --clearCache

# Run tests again
npm test
```

### Frontend Build Errors
**Error:** `Webpack compilation failed`

**Solution:**
```bash
# Install with legacy peer deps flag
npm install --legacy-peer-deps

# Clear npm cache
npm cache clean --force

# Rebuild
npm start
```

---

## 📊 Expected Test Results

### Backend Tests Summary
```
Test Suites: 14 passed, 14 total
Tests:       110+ passed, 110+ total
Snapshots:   0 total
Time:        15-30s
```

### Frontend Tests Summary
```
Test Suites: 1 passed, 1 total
Tests:       60+ passed, 60+ total
Coverage:    >70% across components
Time:        10-20s
```

### Server Startup
```
✅ Database connection successful
🚀 Server running on port 5000
📊 WebSocket server ready
```

### Frontend Startup
```
webpack compiled successfully
Compiled in 2s
You can now view personal-trainer-web in the browser.
  Local: http://localhost:3000
```

---

## 🎯 Next Steps After Testing

### If All Tests Pass ✅
1. Document test results
2. Create bug report for any issues found
3. Plan Phase 8 features
4. Review code coverage
5. Performance optimization

### If Tests Fail ❌
1. Check error messages carefully
2. Review troubleshooting section
3. Check database connectivity
4. Review test logs
5. Create detailed bug reports
6. Contact development team

---

## 📚 Additional Resources

- **API Documentation:** See [API.md](docs/API.md)
- **Architecture Overview:** See [ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Database Schema:** See [backend/src/db/schema.sql](backend/src/db/schema.sql)
- **Test Files:** Check [backend/src/routes/__tests__](backend/src/routes/__tests__)
- **Component Examples:** Check [frontend/web/src/components](frontend/web/src/components)

---

## 💡 Tips for Testing

1. **Keep Terminals Separate:** Use different terminal tabs for backend, frontend, and commands
2. **Check Browser Console:** Press F12 to see JavaScript errors
3. **Clear Cache:** Hard refresh (Ctrl+Shift+R) if UI seems stale
4. **Test with Different Roles:** Try as client and trainer accounts
5. **Use Postman:** For detailed API testing with saved requests
6. **Check Network Tab:** See API call details in browser Dev Tools
7. **Read Error Messages:** Usually contain helpful troubleshooting info

---

## 🎉 Success Indicators

You'll know everything is working when you see:

✅ Backend tests pass (110+ cases)  
✅ Frontend tests pass (60+ cases)  
✅ No console errors  
✅ Login flow works  
✅ Dashboard displays data  
✅ Charts render  
✅ All routes accessible  
✅ Reports generate  
✅ Navigation works  

---

**Ready to test?** Start with Step 1 and work through systematically. Let us know if you hit any issues!

**Current Date:** January 29, 2026  
**Status:** Ready for Comprehensive Testing  
**Estimated Testing Time:** 2-3 hours for full validation
