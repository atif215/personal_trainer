#!/bin/bash

# Phase 11 Integration & Testing Commands
# Complete set of commands for Phase 11 execution

# ============================================================
# 1. BACKEND STARTUP
# ============================================================

# Check if backend is running
curl http://localhost:5000/health

# Start backend if not running
cd backend && npm start

# ============================================================
# 2. INTEGRATION TESTS
# ============================================================

# Run all integration tests
npm test

# Run specific test suite
npm test -- --testNamePattern="Auth"

# Run integration tests with coverage
npm test -- --coverage

# ============================================================
# 3. E2E TESTS (with Playwright)
# ============================================================

# Install Playwright browsers (first time only)
npx playwright install

# Run all E2E tests
npm run test:e2e

# Run E2E tests on specific browser
npx playwright test --project=chromium

# Run E2E tests in headed mode (visible browser)
npx playwright test --headed

# Run single E2E test file
npx playwright test tests/e2e/complete-flow.spec.js

# ============================================================
# 4. LOAD TESTING
# ============================================================

# Install K6 (if not already installed)
# On Windows: choco install k6
# On Mac: brew install k6
# On Linux: apt-get install k6

# Run load tests
k6 run tests/load/load-tests.js

# Run with custom environment
k6 run -e BASE_URL=http://localhost:5000 tests/load/load-tests.js

# ============================================================
# 5. TEST REPORTS
# ============================================================

# View Playwright HTML report
npx playwright show-report

# Generate test coverage report
npm test -- --coverage

# ============================================================
# 6. QUICK VALIDATION
# ============================================================

# Health check
curl http://localhost:5000/health

# Check database connection
npm test -- src/db/db.test.js

# Validate all routes are registered
npm test -- src/routes/

# ============================================================
# 7. DEBUGGING
# ============================================================

# Run test with verbose output
npm test -- --verbose

# Run test with debug mode
DEBUG=* npm test

# Run single test for debugging
npm test -- --testNamePattern="specific test name"

# Generate detailed error report
npm test -- --json > test-report.json

# ============================================================
# 8. DATABASE SETUP (if needed)
# ============================================================

# Create test database
createdb personal_trainer_test

# Run migrations
npm run migrate

# Seed test data
npm run seed

# ============================================================
# 9. COMPLETE TEST SUITE
# ============================================================

# Run all tests sequentially
npm test && npm run test:e2e && k6 run tests/load/load-tests.js

# Run all tests with coverage
npm test -- --coverage && npm run test:e2e

# ============================================================
# 10. PERFORMANCE VALIDATION
# ============================================================

# Check API response times
time curl http://localhost:5000/health

# Load test with increasing VUs
k6 run -e VUS=100 tests/load/load-tests.js

# Stress test
k6 run --stage 5m:0 --stage 5m:50 --stage 5m:100 --stage 5m:0 tests/load/load-tests.js
