# Phase 10: Get Started - Commands Reference

**Quick copy-paste commands to start Phase 10 testing**

---

## 1️⃣ Start Backend Server

```bash
# Navigate to backend directory
cd c:\Users\atif2\Projects\personal_trainer\backend

# Start the server
npm start

# Server will run on http://localhost:5000
```

**Expected Output:**
```
Server running on port 5000
Connected to PostgreSQL database
All services initialized
```

---

## 2️⃣ Install Test Dependencies (if not already installed)

```bash
# In backend directory
npm install --save-dev @playwright/test @axe-core/playwright

# Should complete with:
# "added X packages in Y seconds"
```

---

## 3️⃣ Run E2E Tests (Playwright)

### Run All E2E Tests (All Browsers)
```bash
npx playwright test tests/e2e
```

### Run E2E Tests with UI (Interactive)
```bash
npx playwright test --ui
```

### Run Specific E2E Test
```bash
npx playwright test -g "Trainer Signup"
```

### Run E2E Tests in Debug Mode
```bash
npx playwright test --debug
```

### Run with Headed Browser (See What's Happening)
```bash
npx playwright test --headed
```

---

## 4️⃣ Run Integration Tests (Jest)

### Run All Integration Tests
```bash
npm test tests/integration
```

### Run Specific Integration Test
```bash
npm test -- -t "Session Booking"
```

### Run with Coverage Report
```bash
npm test -- tests/integration --coverage
```

### Run in Watch Mode (Auto-rerun on file changes)
```bash
npm test -- tests/integration --watch
```

---

## 5️⃣ View Test Reports

### View E2E Test Report (HTML)
```bash
npx playwright show-report
```

### View Coverage Report
```bash
npm run test:coverage
# Then open: coverage/lcov-report/index.html
```

---

## 6️⃣ Install K6 for Load Testing

### Windows (Chocolatey)
```bash
choco install k6
```

### Windows (Using winget)
```bash
winget install grafana.k6
```

### Verify Installation
```bash
k6 version
```

---

## 7️⃣ Run Load Tests (K6)

### Session Booking Load Test (100 VUs)
```bash
k6 run tests/load/load-tests.js --vus=100 --duration=10m
```

### Analytics Dashboard Load Test (50 VUs)
```bash
k6 run tests/load/load-tests.js --stage "1m:0 2m:50 5m:50 2m:0"
```

### Stress Test (Ramp to 500 VUs)
```bash
k6 run tests/load/load-tests.js --vus=500 --duration=15m
```

### Run with Verbose Output
```bash
k6 run tests/load/load-tests.js -v
```

### Export Results to JSON
```bash
k6 run tests/load/load-tests.js --out json=results.json
```

---

## 🎯 Complete Test Execution Sequence

### Step-by-Step Quick Test Run

```bash
# Terminal 1: Start backend server
cd c:\Users\atif2\Projects\personal_trainer\backend
npm start

# Wait 5 seconds for server to fully start...

# Terminal 2: Run quick E2E test
cd c:\Users\atif2\Projects\personal_trainer
npx playwright test tests/e2e/complete-flow.spec.js -g "Trainer Signup" --headed

# Terminal 2: Run integration tests
npm test tests/integration

# Terminal 2: View reports
npx playwright show-report
```

---

## 📊 Full Comprehensive Test Run

```bash
# Start backend (Terminal 1)
cd c:\Users\atif2\Projects\personal_trainer\backend
npm start

# Wait for server initialization...

# Run all tests (Terminal 2)
cd c:\Users\atif2\Projects\personal_trainer

# E2E Tests
echo "=== E2E Tests ===" 
npx playwright test tests/e2e

# Integration Tests
echo "=== Integration Tests ==="
npm test tests/integration

# View Results
echo "=== View Reports ==="
npx playwright show-report
npm run test:coverage

# Load Tests (requires k6 installation)
echo "=== Load Tests ==="
k6 run tests/load/load-tests.js --vus=50 --duration=5m
```

---

## 🔧 Common Commands Grouped

### Test Execution
```bash
# All E2E tests
npx playwright test tests/e2e

# All integration tests
npm test tests/integration

# All load tests
k6 run tests/load/load-tests.js

# Specific E2E test
npx playwright test -g "test name"

# Specific integration test
npm test -- -t "test name"
```

### Debugging
```bash
# E2E debug mode
npx playwright test --debug

# E2E with browser visible
npx playwright test --headed

# Integration test watch mode
npm test -- --watch

# K6 verbose output
k6 run tests/load/load-tests.js -v
```

### Reporting
```bash
# E2E HTML report
npx playwright show-report

# Test coverage
npm run test:coverage

# K6 results to file
k6 run tests/load/load-tests.js --out json=results.json
```

---

## ⚡ Quick Start (5-Minute Test)

```bash
# Terminal 1 (keep running)
cd backend && npm start

# Terminal 2 (run tests)
# Wait 3 seconds for backend...
npx playwright test tests/e2e/complete-flow.spec.js -g "Trainer Signup"
npx playwright show-report
```

---

## 📈 Performance Testing Workflow

```bash
# 1. Install K6 (one time)
choco install k6

# 2. Run session booking load test
k6 run tests/load/load-tests.js --vus=100 --duration=10m

# 3. Check results in console output
# Look for:
# - http_req_duration (response time)
# - http_reqs_rate (throughput)
# - errors (failed requests)

# 4. Export for analysis
k6 run tests/load/load-tests.js --out json=booking-results.json
```

---

## 🎨 Browser Compatibility Testing

```bash
# Test in Chromium only
npx playwright test --project=chromium

# Test in Firefox only
npx playwright test --project=firefox

# Test in Safari only
npx playwright test --project=webkit

# Test in mobile Chrome
npx playwright test --project="Mobile Chrome"

# Test in mobile Safari
npx playwright test --project="Mobile Safari"

# Test in all browsers/devices
npx playwright test
```

---

## 📱 Mobile Testing

```bash
# Run on emulated Android
npx playwright test --project="Mobile Chrome"

# Run on emulated iPhone
npx playwright test --project="Mobile Safari"

# Run with specific device settings
npx playwright test --project="Pixel 5"
```

---

## 🔍 Test-Specific Commands

### E2E Tests
```bash
# By test name
npx playwright test -g "Trainer"
npx playwright test -g "Session"
npx playwright test -g "Analytics"

# By file
npx playwright test tests/e2e/complete-flow.spec.js

# With screenshots
npx playwright test --screenshot=only-on-failure

# With video
npx playwright test --video=on
```

### Integration Tests
```bash
# By test name
npm test -- -t "Authentication"
npm test -- -t "Program"
npm test -- -t "Session"

# By file
npm test tests/integration/api-integration.test.js

# With coverage
npm test -- --coverage
```

### Load Tests
```bash
# Different VU levels
k6 run tests/load/load-tests.js --vus=10 --duration=1m    # Light
k6 run tests/load/load-tests.js --vus=50 --duration=5m    # Medium
k6 run tests/load/load-tests.js --vus=100 --duration=10m  # Heavy
k6 run tests/load/load-tests.js --vus=500 --duration=15m  # Stress
```

---

## 📊 Viewing Results

```bash
# E2E report
npx playwright show-report

# Coverage report (if available)
npm run test:coverage
# Then open: coverage/lcov-report/index.html

# K6 export analysis
# Results in console or saved JSON file
# Look for:
# - Summary statistics
# - p50, p95, p99 latencies
# - Error counts
# - Throughput metrics
```

---

## 🛠️ Troubleshooting Commands

### Backend Issues
```bash
# Check if port 5000 is in use
netstat -ano | findstr :5000

# Kill process on port 5000
taskkill /PID {PID} /F

# Check backend logs
npm start 2>&1 | tail -20
```

### Test Issues
```bash
# Clear Playwright browser cache
rm -r ~/.cache/ms-playwright -Force

# Update Playwright
npx playwright install

# Check Node version (should be >= 18)
node --version

# Check npm version (should be >= 9)
npm --version
```

### K6 Issues
```bash
# Check K6 installation
k6 version

# Run K6 with verbose output
k6 run tests/load/load-tests.js -v

# Test connection to backend
curl http://localhost:5000/health
```

---

## 📝 Example Workflow

```bash
# 1. Navigate to project
cd c:\Users\atif2\Projects\personal_trainer

# 2. Start backend (keep terminal open)
Start-Process PowerShell -ArgumentList "cd .\backend; npm start"

# 3. Wait 5 seconds for startup
Start-Sleep -Seconds 5

# 4. Run quick E2E test
npx playwright test tests/e2e/complete-flow.spec.js -g "Trainer" --headed

# 5. If passes, run all E2E
npx playwright test tests/e2e

# 6. Run integration tests
npm test tests/integration

# 7. View reports
npx playwright show-report

# 8. Run load test (if k6 installed)
k6 run tests/load/load-tests.js --vus=50 --duration=3m

# 9. Stop backend (Ctrl+C in first terminal)
```

---

## 💾 Save These Commands

### Bookmark These
- Quick E2E: `npx playwright test tests/e2e`
- Quick Integration: `npm test tests/integration`
- Quick Load: `k6 run tests/load/load-tests.js --vus=50 --duration=5m`
- Show Reports: `npx playwright show-report`

---

## ⏱️ Time Estimates

| Test Type | Time | VUs |
|-----------|------|-----|
| Single E2E | 2-5 min | 1 |
| All E2E | 10-15 min | 1 |
| All Integration | 5-10 min | 1 |
| Quick Load | 5-10 min | 50 |
| Full Load | 15-20 min | 100-500 |
| **Total All** | **45-60 min** | **Varies** |

---

## 🚀 Start Right Now

```bash
# Copy and paste this to start
cd c:\Users\atif2\Projects\personal_trainer\backend
npm start
# Wait 3 seconds, then in new terminal:
cd c:\Users\atif2\Projects\personal_trainer
npx playwright test tests/e2e -g "Trainer Signup" --headed
```

---

**Save this file for quick reference!**

Last Updated: January 29, 2026

