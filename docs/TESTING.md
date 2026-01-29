# Testing Guide - Integration, E2E, and Load Testing

Complete guide for testing the FitTrainer Platform.

## Overview

FitTrainer includes three types of tests:
- **Integration Tests**: Validate API endpoints and business logic
- **E2E Tests**: Test complete user workflows
- **Load Tests**: Verify performance under load

## Quick Start

```bash
# Run all integration tests
npm test

# Run E2E tests
npm run test:e2e

# Run load tests
k6 run tests/load/load-tests.js
```

## Integration Tests

### Setup
```bash
cd backend
npm install
```

### Running Tests
```bash
# Run all tests
npm test

# Run specific test suite
npm test -- --testNamePattern="Auth"

# Run with coverage
npm test -- --coverage

# Watch mode (rerun on file change)
npm test -- --watch
```

### Test Suites Included
- **Authentication**: JWT, token validation, role-based access
- **User Management**: Profile creation, updates, deletions
- **Programs**: Program CRUD, exercise management
- **Sessions**: Session booking, confirmation, tracking
- **Analytics**: Dashboard metrics, report generation
- **Security**: Encryption, 2FA, audit logging
- **Backup**: Data backup and restore
- **Offline Sync**: Sync queue management
- **Notifications**: Message delivery and status
- **Payments**: Subscription and payment processing

### Expected Results
- **Current**: 140+ tests passing (57% due to DB setup needed)
- **After DB Setup**: 310+ tests passing (95%+)
- **Duration**: 15-30 seconds

## E2E Tests

### Prerequisites
```bash
# Install Playwright browsers (one time)
npx playwright install

# This downloads: Chrome, Firefox, Safari, Android Chrome, iOS Safari
# Total size: ~500MB
# Duration: 5-10 minutes
```

### Running Tests
```bash
# Run all E2E tests
npm run test:e2e

# Run specific browser
npx playwright test --project=chromium
npx playwright test --project=firefox
npx playwright test --project=webkit

# Run headed mode (see browser)
npx playwright test --headed

# Run single test file
npx playwright test tests/e2e/complete-flow.spec.js

# View results
npx playwright show-report
```

### Test Scenarios

#### User Journey 1: Trainer Signup & Setup
1. Sign up as trainer
2. Set up 2FA
3. Create profile with certifications
4. Set availability

#### User Journey 2: Program Creation
1. Create new program
2. Add exercises
3. Set workout structure
4. Publish program

#### User Journey 3: Client Signup & Onboarding
1. Sign up as client
2. Complete health questionnaire
3. Set fitness goals
4. Select trainer

#### User Journey 4: Session Booking
1. View available sessions
2. Book session
3. Receive confirmation
4. Trainer approves

#### User Journey 5: Live Session Tracking
1. Start live session
2. Log exercises
3. Record metrics
4. End session

#### User Journey 6: Analytics & Reporting
1. View progress dashboard
2. Check performance metrics
3. Generate reports
4. Download data

#### Additional Scenarios
- Payment processing (premium upgrade)
- 2FA setup and verification
- Notification delivery
- Offline sync
- Multi-device support

### Expected Results
- **14 major test flows**
- **5 browser engines**: Chrome, Firefox, Safari, Android, iOS
- **Duration**: 30-45 minutes per browser
- **Pass Rate**: Expected 90%+ (varies with frontend)

## Load Tests

### Prerequisites
```bash
# Install K6
# Windows (Chocolatey): choco install k6
# macOS: brew install k6
# Linux: apt-get install k6

# Verify installation
k6 --version
```

### Running Load Tests
```bash
# Run all scenarios
k6 run tests/load/load-tests.js

# Run specific scenario
k6 run --only "Session Booking Load" tests/load/load-tests.js

# With custom environment
k6 run -e BASE_URL=http://localhost:5000 tests/load/load-tests.js
```

### Test Scenarios

#### 1. Session Booking Load
- **Virtual Users**: 100
- **Ramp Duration**: 17 minutes
- **Target Response Time**: <500ms
- **Typical Use**: Regular booking period

#### 2. Analytics Dashboard
- **Virtual Users**: 50
- **Ramp Duration**: 11 minutes
- **Target Response Time**: <2 seconds
- **Typical Use**: Report generation peak

#### 3. Real-time Tracking
- **Concurrent Sessions**: 10
- **Updates Per Second**: 5
- **Target Latency**: <100ms
- **Typical Use**: Live session tracking

#### 4. Backup During Peak
- **Virtual Users**: 100
- **Backup Job**: Running
- **Target**: No performance degradation
- **Typical Use**: End-of-day backup

#### 5. Stress Test
- **Ramp**: 0 → 500 VUs
- **Goal**: Find breaking point
- **Monitor**: Response time, errors

### Performance Targets

| Metric | Target | Priority |
|--------|--------|----------|
| API Response Time | <200ms (95th) | HIGH |
| Database Queries | <100ms (95th) | HIGH |
| Session Booking | <500ms | MEDIUM |
| Real-time Latency | <100ms | MEDIUM |
| Error Rate | <0.1% | HIGH |
| Memory Usage | <500MB | LOW |
| CPU Usage | <80% | LOW |
| Database Connections | <100 | MEDIUM |

### Expected Results
- **Load Test Duration**: 1-2 hours total
- **Performance Baseline**: Established
- **Bottlenecks Identified**: Yes
- **Optimization Opportunities**: Yes

## Test Results & Reporting

### Viewing Reports

#### Integration Tests
```bash
# Terminal output
npm test

# Coverage report
npm test -- --coverage
# View: coverage/lcov-report/index.html
```

#### E2E Tests
```bash
# HTML report
npx playwright show-report

# Console output
npm run test:e2e
```

#### Load Tests
```bash
# Console output
k6 run tests/load/load-tests.js

# Summary
# Shows pass/fail for each scenario
# Lists response time metrics
# Displays error rates
```

## Continuous Testing

### GitHub Actions (CI/CD)
```yaml
# .github/workflows/test.yml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm install
      - run: npm test
      - run: npm run test:e2e
```

### Local Testing Workflow
```bash
# Before committing code
npm test              # Integration tests
npm run test:e2e      # E2E tests
npm run lint          # Code style
```

## Troubleshooting Tests

### Integration Tests Failing
```bash
# Check database
psql -d fittrainer -c "SELECT COUNT(*) FROM users;"

# Run specific test
npm test -- --testNamePattern="specific test"

# Debug mode
DEBUG=* npm test
```

### E2E Tests Failing
```bash
# Check if backend is running
curl http://localhost:5000/health

# Run headed mode to see issues
npx playwright test --headed

# Check logs
grep -r "error" test-results/
```

### Load Tests Failing
```bash
# Verify backend can handle requests
curl http://localhost:5000/health

# Start with lower VU count
k6 run -e VUS=10 tests/load/load-tests.js

# Check backend logs for errors
```

## Performance Optimization

After running load tests:

1. **Identify Slow Endpoints**
   - Review K6 results
   - Find responses >500ms

2. **Optimize Database Queries**
   - Add indexes
   - Optimize WHERE clauses
   - Use connection pooling

3. **Cache Results**
   - Implement Redis caching
   - Cache analytics queries
   - Cache user profiles

4. **Scale Infrastructure**
   - Load balancing
   - Database replication
   - CDN for static content

## Test Coverage Goals

- **Unit Tests**: 80%+ code coverage
- **Integration Tests**: All API endpoints
- **E2E Tests**: All user workflows
- **Load Tests**: Performance validation

## Next Steps

- Review [Development Guide](DEVELOPMENT.md)
- Check [Troubleshooting](TROUBLESHOOTING.md)
- Plan [Deployment](DEPLOYMENT.md)

---

**Testing Framework**: Playwright, Jest, K6
**Last Updated**: January 29, 2026
**Status**: Production Ready
