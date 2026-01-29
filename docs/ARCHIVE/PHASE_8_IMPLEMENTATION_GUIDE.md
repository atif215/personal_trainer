# Phase 8: Integration & Offline Support - Implementation Guide

## Overview
Phase 8 adds comprehensive fitness tracker integration, nutrition app integration, offline-first capabilities, and advanced analytics & reporting to the Personal Trainer platform.

## 1. Fitness Tracker Integration

### Supported Platforms
- **Apple HealthKit** (iOS native)
- **Fitbit** (via REST API)
- **Garmin Connect** (via REST API)

### Features

#### OAuth Integration
```javascript
// Get authorization URL
GET /api/integrations/trackers/auth-url/:platform
Response: { authUrl, platform }

// OAuth callback handling
GET /api/integrations/trackers/callback/:platform?code=...&state=...
Response: { connection details, success message }
```

#### Data Synchronization
```javascript
// Manually sync tracker data
POST /api/integrations/trackers/sync/:trackerId
Response: { platform, metricsStored, data }

// Get connected trackers
GET /api/integrations/trackers
Response: { connections[], count }

// Disconnect tracker
DELETE /api/integrations/trackers/:trackerId
Response: { success, platform }

// Get health metrics summary
GET /api/integrations/health-summary?days=7
Response: { days, summary[] }
```

### Tracked Metrics
- **Activity**: Steps, distance, calories burned, workouts
- **Heart Health**: Heart rate (avg, max, min), VO2 max, heart rate variability
- **Sleep**: Duration, quality score, sleep patterns
- **Body**: Weight, body composition

### Implementation

**Tracker Service Setup:**
```javascript
const TrackerIntegrationService = require('./services/trackerIntegrationService');
const trackerService = new TrackerIntegrationService(db);

// OAuth flow
const authUrl = trackerService.getAuthorizationUrl('fitbit', userId);
const connection = await trackerService.exchangeCodeForToken('fitbit', code, userId, state);

// Auto-sync
const syncResult = await trackerService.syncTrackerData(userId, trackerId);
```

**Environment Configuration:**
```bash
# .env file
FITBIT_CLIENT_ID=your_client_id
FITBIT_CLIENT_SECRET=your_secret
FITBIT_REDIRECT_URI=http://localhost:5000/api/integrations/trackers/callback/fitbit

GARMIN_CLIENT_ID=your_client_id
GARMIN_CLIENT_SECRET=your_secret
GARMIN_REDIRECT_URI=http://localhost:5000/api/integrations/trackers/callback/garmin
```

## 2. Nutrition App Integration

### Supported Platforms
- **MyFitnessPal** (REST API)
- **Cronometer** (REST API)

### Features

#### OAuth Integration & Data Sync
```javascript
// Get authorization URL
GET /api/integrations/nutrition/auth-url/:platform
Response: { authUrl, platform }

// OAuth callback
GET /api/integrations/nutrition/callback/:platform?code=...

// Manual sync
POST /api/integrations/nutrition/sync/:connectionId
Response: { platform, mealsSynced, meals[] }

// Get connections
GET /api/integrations/nutrition
Response: { connections[], count }

// Get meals for date
GET /api/integrations/nutrition/meals/2026-01-29
Response: { date, meals[], totals }

// Get nutrition summary
GET /api/integrations/nutrition/summary?startDate=2026-01-01&endDate=2026-01-31
Response: { summary[] }

// Manual meal logging
POST /api/integrations/nutrition/log-meal
Body: { meal_type, meal_name, calories, protein_g, carbs_g, fat_g, logged_at }

// Disconnect app
DELETE /api/integrations/nutrition/:connectionId
Response: { success, platform }
```

### Tracked Metrics
- **Meals**: Type, name, timestamp
- **Macronutrients**: Calories, protein, carbs, fat, fiber, sugar
- **Micronutrients**: Vitamins, minerals (if available)
- **Hydration**: Water intake in ml

### Daily Nutrition Summary
```json
{
  "total_calories": 2000,
  "total_protein_g": 150,
  "total_carbs_g": 250,
  "total_fat_g": 65,
  "total_fiber_g": 30,
  "total_hydration_ml": 2500,
  "meal_count": 4
}
```

## 3. Offline Support & Sync

### Architecture

**Frontend (Service Workers)**
```javascript
// Register service worker for caching
navigator.serviceWorker.register('/service-worker.js');

// Detect offline status
window.addEventListener('offline', () => {
  // Queue changes for sync
  await queueOfflineAction('workout_log', workoutData);
});

window.addEventListener('online', () => {
  // Trigger background sync
  await sync();
});
```

**Offline Storage (IndexedDB)**
```javascript
// Store data locally when offline
const db = await idb.openDB('personaltrainer');
await db.add('syncQueue', {
  action: 'workout_log',
  payload: workoutData,
  timestamp: Date.now()
});
```

### Sync Queue API

```javascript
// Add to sync queue
POST /api/offline/sync-queue
Body: { actionType, resourceType, resourceId, payload }
Response: { item, message }

// Trigger sync
POST /api/offline/sync
Response: { result: { itemsSynced, results[] } }

// Check sync status
GET /api/offline/sync-status
Response: { status: { pending, synced, failed } }

// Get failed items
GET /api/offline/failed-items
Response: { items[], count }

// Retry failed item
POST /api/offline/retry/:itemId
Response: { result }
```

### Conflict Resolution Strategy

**Last-Write-Wins (LWW):**
- Server timestamp is authoritative
- Recent client updates override older server data
- Full sync on conflicts ensures data consistency

**Example:**
```
Client offline update: 2026-01-29 10:00:00
Server data update: 2026-01-29 10:30:00 (from another device)
Resolution: Server timestamp wins, client receives update
```

### Data Sync Flow

```
1. User makes offline change (UI)
   ↓
2. Data stored in IndexedDB
   ↓
3. Added to sync queue
   ↓
4. (Later) User comes online
   ↓
5. Background sync triggered
   ↓
6. Items sent to server
   ↓
7. Server processes & validates
   ↓
8. Client receives confirmation
   ↓
9. Local IndexedDB updated
   ↓
10. UI reflects server state
```

## 4. Analytics & Reporting

### Analytics Endpoints

#### Client Engagement
```javascript
GET /api/offline/analytics/client-engagement?startDate=2026-01-01&endDate=2026-01-31
Response: {
  metrics: [
    {
      client_id: "uuid",
      first_name: "John",
      sessions_attended: 10,
      sessions_completed: 8,
      habits_logged: 25,
      milestones_reached: 3,
      last_activity: "2026-01-29T10:30:00Z"
    }
  ]
}
```

#### Revenue Report
```javascript
GET /api/offline/analytics/revenue?startDate=2026-01-01&endDate=2026-01-31
Response: {
  metrics: [
    {
      payment_date: "2026-01-29",
      transaction_count: 5,
      daily_revenue: 500.00,
      completed_revenue: 450.00,
      pending_revenue: 50.00
    }
  ],
  totalRevenue: 5000.00
}
```

#### Program Completion
```javascript
GET /api/offline/analytics/program-completion?startDate=2026-01-01&endDate=2026-01-31
Response: {
  metrics: [
    {
      program_id: "uuid",
      name: "12-Week Fat Loss",
      enrollments: 10,
      completions: 8,
      completion_rate: 80,
      avg_duration_days: 84
    }
  ]
}
```

#### Session Statistics
```javascript
GET /api/offline/analytics/session-stats?startDate=2026-01-01&endDate=2026-01-31
Response: {
  metrics: [
    {
      session_type: "1:1",
      total_sessions: 45,
      completed_sessions: 43,
      cancelled_sessions: 2,
      no_show_sessions: 0,
      avg_duration_hours: 1.5,
      unique_clients: 15
    }
  ]
}
```

#### Trainer Performance
```javascript
GET /api/offline/analytics/trainer-performance?startDate=2026-01-01&endDate=2026-01-31
Response: {
  metrics: {
    sessions_completed: 45,
    active_clients: 15,
    total_revenue: 4500.00,
    avg_rating: 4.8,
    achievements_awarded: 23
  }
}
```

### Report Export

#### CSV Export
```javascript
POST /api/offline/analytics/export/csv
Body: {
  reportType: "revenue|client_engagement|program_completion|session_stats",
  startDate: "2026-01-01",
  endDate: "2026-01-31"
}
Response: {
  export: {
    id: "uuid",
    export_type: "csv",
    file_path: "/tmp/report.csv",
    file_size_bytes: 2048,
    completed_at: "2026-01-29T10:30:00Z"
  }
}
```

#### PDF Export
```javascript
POST /api/offline/analytics/export/pdf
Body: {
  reportType: "revenue|client_engagement|program_completion|session_stats",
  startDate: "2026-01-01",
  endDate: "2026-01-31"
}
Response: {
  export: {
    id: "uuid",
    export_type: "pdf",
    file_path: "/tmp/report.pdf",
    file_size_bytes: 15360,
    completed_at: "2026-01-29T10:30:00Z"
  }
}
```

### Automated Reports

#### Weekly Report
```javascript
GET /api/offline/analytics/weekly-report
Response: {
  period: "2026-01-22 to 2026-01-29",
  summary: {
    sessionsCompleted: 10,
    activeClients: 8,
    totalRevenue: 900,
    topClients: [...]
  }
}
```

#### Monthly Report
```javascript
GET /api/offline/analytics/monthly-report
Response: {
  period: "2026-01-01 to 2026-01-31",
  summary: {
    sessionsCompleted: 45,
    activeClients: 15,
    totalRevenue: 4500,
    topPrograms: [...]
  },
  engagementMetrics: {
    totalClients: 20,
    avgSessionsPerClient: 2
  }
}
```

#### Schedule Automated Report
```javascript
POST /api/offline/analytics/schedule
Body: {
  reportType: "revenue|client_engagement|program_completion|session_stats",
  frequency: "daily|weekly|monthly",
  email: "trainer@example.com"
}
Response: {
  schedule: {
    id: "uuid",
    report_type: "revenue",
    frequency: "weekly",
    next_generation_at: "2026-02-02T06:00:00Z",
    is_active: true
  }
}
```

## 5. Database Schema Extensions

New tables created in Phase 8:

### tracker_connections
Stores OAuth tokens and connection info for fitness trackers.

### health_metrics
Stores aggregated health data (steps, heart rate, sleep, etc.).

### nutrition_connections
Stores OAuth tokens for nutrition apps.

### nutrition_logs
Stores meal and nutrition data.

### offline_sync_queue
Tracks pending offline changes for sync.

### analytics_exports
Stores generated reports (CSV, PDF).

### report_schedules
Configuration for automated reports.

### daily_health_summary
Aggregated daily health metrics.

See [schema_phase8_extensions.sql](../backend/src/db/schema_phase8_extensions.sql) for full definitions.

## 6. Testing

### Unit Tests
```bash
npm test -- phase8.integration.test.js
```

**Coverage:**
- Tracker OAuth flow validation
- Health metrics aggregation
- Nutrition data parsing
- Offline sync queue operations
- Analytics calculation accuracy
- Report generation

### Integration Tests
```bash
npm test -- phase8.integration.test.js --testNamePattern="End-to-End"
```

**Scenarios:**
- Complete offline workflow with sync
- Multi-platform tracker integration
- Nutrition app data aggregation
- Report generation with exports
- Automated report scheduling

### Manual Testing

**Tracker Integration:**
1. Connect to Fitbit via OAuth
2. Verify health data syncs
3. Check aggregated metrics in UI
4. Disconnect and verify cleanup

**Offline Support:**
1. Go offline (network disabled)
2. Log workout/meal offline
3. Verify data in IndexedDB
4. Come back online
5. Verify sync completes
6. Check server data updated

**Analytics:**
1. Generate revenue report (CSV)
2. Verify calculations
3. Generate program completion report (PDF)
4. Schedule weekly email report
5. Verify next scheduled time

## 7. Configuration

### Environment Variables

```bash
# Fitness Trackers
FITBIT_CLIENT_ID=your_id
FITBIT_CLIENT_SECRET=your_secret
FITBIT_REDIRECT_URI=http://localhost:5000/api/integrations/trackers/callback/fitbit

GARMIN_CLIENT_ID=your_id
GARMIN_CLIENT_SECRET=your_secret
GARMIN_REDIRECT_URI=http://localhost:5000/api/integrations/trackers/callback/garmin

# Nutrition Apps
MFP_CLIENT_ID=your_id
MFP_CLIENT_SECRET=your_secret
MFP_REDIRECT_URI=http://localhost:5000/api/integrations/nutrition/callback/myfitnesspal

CRONOMETER_CLIENT_ID=your_id
CRONOMETER_CLIENT_SECRET=your_secret
CRONOMETER_REDIRECT_URI=http://localhost:5000/api/integrations/nutrition/callback/cronometer

# Email (for automated reports)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
```

## 8. Frontend Integration

### Service Worker Setup
```javascript
// service-worker.js
const CACHE_NAME = 'personal-trainer-v1';
const API_ENDPOINTS = ['/api/sessions', '/api/programs', '/api/content'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(API_ENDPOINTS);
    })
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method === 'GET') {
    event.respondWith(
      caches.match(event.request).then(response => {
        return response || fetch(event.request);
      })
    );
  } else {
    // Queue POST/PUT/DELETE for sync
    event.respondWith(queueForSync(event.request));
  }
});

self.addEventListener('sync', event => {
  if (event.tag === 'sync-offline') {
    event.waitUntil(syncOfflineChanges());
  }
});
```

### React Integration
```javascript
import { useOfflineSync } from './hooks/useOfflineSync';
import { useHealthMetrics } from './hooks/useHealthMetrics';
import { useAnalytics } from './hooks/useAnalytics';

function TrainerDashboard() {
  const { syncStatus, pendingItems, sync } = useOfflineSync();
  const { health, loading } = useHealthMetrics();
  const { revenue, engagement } = useAnalytics();

  return (
    <>
      <SyncIndicator status={syncStatus} pending={pendingItems} onSync={sync} />
      <HealthMetricsDisplay data={health} />
      <AnalyticsDashboard revenue={revenue} engagement={engagement} />
    </>
  );
}
```

## 9. API Rate Limits

- Fitbit: 150 requests/hour
- Garmin: 1440 requests/day
- MyFitnessPal: 100 requests/hour
- Cronometer: 60 requests/minute

## 10. Security Considerations

- ✅ OAuth 2.0 for all third-party integrations
- ✅ Encrypted token storage (encrypted in database)
- ✅ HTTPS only for all API calls
- ✅ Data validation on sync operations
- ✅ Audit logging for all integrations
- ✅ HIPAA compliance for health data
- ✅ User consent for data sharing

## 11. Performance Optimization

- Batch sync operations (up to 100 items per sync)
- Indexed database queries for fast retrieval
- Automatic cleanup of old synced items (>30 days)
- Lazy load analytics dashboards
- Compress PDF exports
- Cache health metrics summaries (1 hour TTL)

## 12. Troubleshooting

### OAuth Token Expired
- Automatic refresh using refresh token
- Manual refresh via `/api/integrations/trackers/sync/:trackerId`

### Sync Failures
- Automatic retry with exponential backoff
- Max 5 retries before marking as failed
- Manual retry via `/api/offline/retry/:itemId`

### Missing Data
- Manual sync via dedicated endpoints
- Check sync status with `/api/offline/sync-status`
- Review failed items with `/api/offline/failed-items`

## 13. Next Steps (Phase 9)

- Real-time analytics dashboard with WebSocket updates
- AI-powered fitness recommendations
- Social features (leaderboards, challenges)
- Advanced ML-based progress predictions
- Mobile app deep linking
