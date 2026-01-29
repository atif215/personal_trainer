/**
 * K6 Load Testing Scripts
 * 
 * Run with: k6 run tests/load/session-booking-load.js
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend, Counter, Gauge } from 'k6/metrics';

// Define metrics
const bookingErrors = new Counter('booking_errors');
const bookingDuration = new Trend('booking_duration');
const successRate = new Rate('success_rate');
const activeVUs = new Gauge('active_vus');

// Base URL
const BASE_URL = 'http://localhost:5000/api';

/**
 * Session Booking Load Test
 * Simulates 100 concurrent users booking sessions
 * 
 * Run: k6 run tests/load/session-booking-load.js
 */
export const sessionBookingConfig = {
  stages: [
    { duration: '2m', target: 20 },   // Ramp up to 20 users
    { duration: '5m', target: 50 },   // Ramp up to 50 users
    { duration: '5m', target: 100 },  // Ramp up to 100 users
    { duration: '3m', target: 100 },  // Stay at 100 users
    { duration: '2m', target: 0 },    // Ramp down to 0 users
  ],
};

export function sessionBookingLoadTest() {
  // Track active VUs
  activeVUs.set(__VU);

  // Step 1: Login
  const loginRes = http.post(`${BASE_URL}/auth/login`, JSON.stringify({
    email: `user-${__VU}@load-test.com`,
    password: 'LoadTestPassword123!',
  }), {
    headers: { 'Content-Type': 'application/json' },
  });

  check(loginRes, {
    'login successful': (r) => r.status === 200,
    'login has token': (r) => r.json('token') !== null,
  }) || bookingErrors.add(1);

  if (loginRes.status !== 200) {
    return; // Skip rest if login fails
  }

  const token = loginRes.json('token');
  const userId = loginRes.json('user.id');

  // Step 2: Get available slots
  group('Get available slots', () => {
    const slotsRes = http.get(`${BASE_URL}/sessions/available-slots`, {
      headers: { 'Authorization': `Bearer ${token}` },
      params: { query: { trainerId: userId } },
    });

    check(slotsRes, {
      'slots retrieved': (r) => r.status === 200,
      'has available slots': (r) => r.json().length > 0,
    }) || bookingErrors.add(1);
  });

  sleep(1);

  // Step 3: Book session
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 3);

  const startTime = Date.now();

  group('Book session', () => {
    const bookRes = http.post(`${BASE_URL}/sessions`, JSON.stringify({
      trainerId: userId,
      clientId: userId,
      scheduledDate: futureDate.toISOString(),
      duration: 60,
      status: 'pending',
    }), {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const duration = Date.now() - startTime;
    bookingDuration.add(duration);

    check(bookRes, {
      'booking successful': (r) => r.status === 201,
      'booking has ID': (r) => r.json('id') !== null,
      'response time < 500ms': (r) => duration < 500,
    }) || bookingErrors.add(1);

    if (bookRes.status === 201) {
      successRate.add(1);
    } else {
      successRate.add(0);
    }
  });

  sleep(2);
}

/**
 * Analytics Dashboard Load Test
 * Simulates 50 trainers viewing analytics simultaneously
 * 
 * Run: k6 run tests/load/analytics-load.js
 */
export const analyticsConfig = {
  stages: [
    { duration: '1m', target: 10 },   // Ramp up to 10
    { duration: '3m', target: 50 },   // Ramp up to 50
    { duration: '5m', target: 50 },   // Stay at 50
    { duration: '2m', target: 0 },    // Ramp down
  ],
  thresholds: {
    'analytics_load_duration': ['p(95)<2000', 'p(99)<3000'],
  },
};

const analyticsLoadDuration = new Trend('analytics_load_duration');
const analyticsErrors = new Counter('analytics_errors');

export function analyticsLoadTest() {
  activeVUs.set(__VU);

  // Login
  const loginRes = http.post(`${BASE_URL}/auth/login`, JSON.stringify({
    email: `trainer-${__VU}@load-test.com`,
    password: 'LoadTestPassword123!',
  }), {
    headers: { 'Content-Type': 'application/json' },
  });

  if (loginRes.status !== 200) {
    analyticsErrors.add(1);
    return;
  }

  const token = loginRes.json('token');

  // Load trainer analytics dashboard
  const startTime = Date.now();

  group('Load analytics dashboard', () => {
    const dashboardRes = http.get(`${BASE_URL}/analytics/sessions`, {
      headers: { 'Authorization': `Bearer ${token}` },
      params: { query: { period: 'month', limit: 100 } },
    });

    const duration = Date.now() - startTime;
    analyticsLoadDuration.add(duration);

    check(dashboardRes, {
      'dashboard loaded': (r) => r.status === 200,
      'has data': (r) => r.json().length > 0,
      'load time < 2s': (r) => duration < 2000,
    }) || analyticsErrors.add(1);
  });

  sleep(3);

  // Load client progress reports
  const reportStartTime = Date.now();

  group('Load progress report', () => {
    const reportRes = http.get(`${BASE_URL}/analytics/user`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });

    const duration = Date.now() - reportStartTime;
    analyticsLoadDuration.add(duration);

    check(reportRes, {
      'report loaded': (r) => r.status === 200,
      'has metrics': (r) => r.json('totalSessions') !== null,
    }) || analyticsErrors.add(1);
  });

  sleep(2);
}

/**
 * Real-time Session Tracking Load Test
 * Simulates 10 concurrent live sessions with 5 updates per second
 * 
 * Run: k6 run tests/load/session-tracking-load.js
 */
export const sessionTrackingConfig = {
  scenarios: {
    sessionTracking: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 5 },   // 5 concurrent sessions
        { duration: '2m', target: 10 },   // 10 concurrent sessions
        { duration: '3m', target: 10 },   // Maintain
        { duration: '30s', target: 0 },   // Ramp down
      ],
    },
  },
  thresholds: {
    'tracking_update_duration': ['p(95)<100', 'p(99)<200'],
  },
};

const trackingUpdateDuration = new Trend('tracking_update_duration');
const trackingErrors = new Counter('tracking_errors');

export function sessionTrackingTest() {
  activeVUs.set(__VU);

  // Login
  const loginRes = http.post(`${BASE_URL}/auth/login`, JSON.stringify({
    email: `trainer-session-${__VU}@load-test.com`,
    password: 'LoadTestPassword123!',
  }), {
    headers: { 'Content-Type': 'application/json' },
  });

  if (loginRes.status !== 200) {
    trackingErrors.add(1);
    return;
  }

  const token = loginRes.json('token');

  // Get or create active session
  const sessionsRes = http.get(`${BASE_URL}/sessions/active`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });

  if (sessionsRes.status !== 200 || sessionsRes.json().length === 0) {
    trackingErrors.add(1);
    return;
  }

  const sessionId = sessionsRes.json()[0].id;

  // Simulate 5 exercise updates (as if 5 per second)
  for (let i = 0; i < 5; i++) {
    const startTime = Date.now();

    group('Track exercise update', () => {
      const updateRes = http.post(
        `${BASE_URL}/sessions/${sessionId}/exercises`,
        JSON.stringify({
          exerciseId: (i % 3) + 1,
          completedSets: 1,
          completedReps: (i + 1) * 2,
          weightUsed: 100 + (i * 10),
          notes: `Update ${i + 1}`,
          duration: 30,
        }),
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const duration = Date.now() - startTime;
      trackingUpdateDuration.add(duration);

      check(updateRes, {
        'update successful': (r) => r.status === 201,
        'update fast': (r) => duration < 100,
      }) || trackingErrors.add(1);
    });

    sleep(0.2); // 200ms between updates (5 per second)
  }

  sleep(2);
}

/**
 * Backup During Peak Usage Load Test
 * Tests system performance when backup runs during high load
 * 
 * Run: k6 run tests/load/backup-peak-load.js
 */
export const backupPeakConfig = {
  stages: [
    { duration: '1m', target: 30 },    // Build up load
    { duration: '3m', target: 100 },   // Peak load
    { duration: '2m', target: 100 },   // Backup starts here
    { duration: '2m', target: 0 },     // Ramp down
  ],
  thresholds: {
    'backup_peak_duration': ['p(95)<1000', 'p(99)<2000'],
  },
};

const backupPeakDuration = new Trend('backup_peak_duration');
const backupPeakErrors = new Counter('backup_peak_errors');

export function backupPeakTest() {
  activeVUs.set(__VU);

  // Login
  const loginRes = http.post(`${BASE_URL}/auth/login`, JSON.stringify({
    email: `user-backup-${__VU}@load-test.com`,
    password: 'LoadTestPassword123!',
  }), {
    headers: { 'Content-Type': 'application/json' },
  });

  if (loginRes.status !== 200) {
    backupPeakErrors.add(1);
    return;
  }

  const token = loginRes.json('token');

  // Perform regular operations during peak load
  const startTime = Date.now();

  group('Operation during backup', () => {
    const opRes = http.get(`${BASE_URL}/analytics/user`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });

    const duration = Date.now() - startTime;
    backupPeakDuration.add(duration);

    check(opRes, {
      'operation successful': (r) => r.status === 200,
      'acceptable latency': (r) => duration < 1000,
    }) || backupPeakErrors.add(1);
  });

  sleep(1);
}

/**
 * Stress Test - Ramp to Breaking Point
 * Gradually increases load until the system breaks
 * 
 * Run: k6 run tests/load/stress-test.js
 */
export const stressConfig = {
  stages: [
    { duration: '2m', target: 50 },    // 50 users
    { duration: '2m', target: 100 },   // 100 users
    { duration: '2m', target: 200 },   // 200 users
    { duration: '2m', target: 500 },   // 500 users
    { duration: '1m', target: 0 },     // Ramp down
  ],
  thresholds: {
    'stress_error_rate': ['rate<0.1'], // Accept up to 10% errors
    'stress_duration': ['p(95)<2000'],
  },
};

const stressErrorRate = new Rate('stress_error_rate');
const stressDuration = new Trend('stress_duration');

export function stressTest() {
  activeVUs.set(__VU);

  const startTime = Date.now();

  const res = http.post(`${BASE_URL}/sessions`, JSON.stringify({
    trainerId: Math.floor(Math.random() * 100) + 1,
    clientId: Math.floor(Math.random() * 1000) + 1,
    scheduledDate: new Date().toISOString(),
    duration: 60,
  }), {
    headers: { 'Content-Type': 'application/json' },
  });

  const duration = Date.now() - startTime;
  stressDuration.add(duration);

  const isSuccess = res.status === 201 || res.status === 200;
  stressErrorRate.add(!isSuccess);

  check(res, {
    'request successful or acceptable': (r) =>
      r.status === 201 || r.status === 200 || r.status === 400,
  });

  sleep(1);
}

// Default export configuration
export const options = backupPeakConfig;
export default backupPeakTest;
