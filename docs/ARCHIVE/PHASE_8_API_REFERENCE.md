# Phase 8: Complete API Reference

## Base URL
```
http://localhost:5000/api
```

## Authentication
All endpoints require JWT Bearer token in Authorization header:
```
Authorization: Bearer <jwt_token>
```

---

## TRACKER INTEGRATION ENDPOINTS

### 1. Get OAuth Authorization URL
```
GET /integrations/trackers/auth-url/:platform

Parameters:
  platform (path): "fitbit" | "garmin" | "apple_healthkit"

Response (200):
{
  "success": true,
  "authUrl": "https://www.fitbit.com/oauth2/authorize?...",
  "platform": "fitbit"
}

Example:
GET /integrations/trackers/auth-url/fitbit
```

### 2. OAuth Callback Handler
```
GET /integrations/trackers/callback/:platform

Query Parameters:
  code (string): Authorization code from OAuth provider
  state (string): CSRF protection state
  error (string, optional): Error from provider

Response (200):
{
  "success": true,
  "connection": {
    "id": "uuid",
    "user_id": "uuid",
    "platform": "fitbit",
    "is_active": true,
    "last_sync_at": "2026-01-29T10:30:00Z",
    "created_at": "2026-01-29T10:00:00Z"
  },
  "message": "Successfully connected fitbit"
}

Response (400):
{
  "success": false,
  "error": "Authorization failed"
}
```

### 3. Manually Sync Tracker Data
```
POST /integrations/trackers/sync/:trackerId

Parameters:
  trackerId (path): UUID of tracker connection

Response (200):
{
  "success": true,
  "platform": "fitbit",
  "metricsStored": 6,
  "data": {
    "steps": 8524,
    "distance": 6.3,
    "calories_burned": 520,
    "heart_rate": 72,
    "sleep_duration": 480,
    "source_platform": "fitbit",
    "synced_at": "2026-01-29T10:30:00Z"
  }
}

Response (400):
{
  "success": false,
  "error": "Tracker connection not found"
}
```

### 4. Get User's Tracker Connections
```
GET /integrations/trackers

Response (200):
{
  "success": true,
  "connections": [
    {
      "id": "uuid",
      "platform": "fitbit",
      "is_active": true,
      "last_sync_at": "2026-01-29T10:30:00Z",
      "created_at": "2026-01-29T10:00:00Z"
    },
    {
      "id": "uuid",
      "platform": "garmin",
      "is_active": true,
      "last_sync_at": "2026-01-28T15:20:00Z",
      "created_at": "2026-01-20T08:00:00Z"
    }
  ],
  "count": 2
}
```

### 5. Disconnect Tracker
```
DELETE /integrations/trackers/:trackerId

Parameters:
  trackerId (path): UUID of tracker connection

Response (200):
{
  "success": true,
  "platform": "fitbit",
  "message": "Successfully disconnected fitbit"
}

Response (400):
{
  "success": false,
  "error": "Tracker connection not found"
}
```

### 6. Get Aggregated Health Summary
```
GET /integrations/health-summary

Query Parameters:
  days (number, optional): Number of days to summarize (default: 7)

Response (200):
{
  "success": true,
  "days": 7,
  "summary": [
    {
      "metric_type": "steps",
      "avg_value": 8000,
      "max_value": 12000,
      "min_value": 4000,
      "data_points": 7,
      "unit": "count",
      "last_recorded": "2026-01-29T10:30:00Z"
    },
    {
      "metric_type": "heart_rate",
      "avg_value": 72,
      "max_value": 120,
      "min_value": 60,
      "data_points": 168,
      "unit": "bpm",
      "last_recorded": "2026-01-29T10:30:00Z"
    },
    {
      "metric_type": "sleep_duration",
      "avg_value": 480,
      "max_value": 540,
      "min_value": 360,
      "data_points": 7,
      "unit": "minutes",
      "last_recorded": "2026-01-29T08:00:00Z"
    }
  ]
}
```

---

## NUTRITION INTEGRATION ENDPOINTS

### 1. Get OAuth Authorization URL
```
GET /integrations/nutrition/auth-url/:platform

Parameters:
  platform (path): "myfitnesspal" | "cronometer"

Response (200):
{
  "success": true,
  "authUrl": "https://api.myfitnesspal.com/oauth/authorize?...",
  "platform": "myfitnesspal"
}
```

### 2. OAuth Callback Handler
```
GET /integrations/nutrition/callback/:platform

Query Parameters:
  code (string): Authorization code from OAuth provider
  state (string): CSRF protection state

Response (200):
{
  "success": true,
  "connection": {
    "id": "uuid",
    "user_id": "uuid",
    "platform": "myfitnesspal",
    "is_active": true,
    "last_sync_at": "2026-01-29T10:30:00Z",
    "created_at": "2026-01-29T10:00:00Z"
  },
  "message": "Successfully connected myfitnesspal"
}
```

### 3. Manually Sync Nutrition Data
```
POST /integrations/nutrition/sync/:connectionId

Parameters:
  connectionId (path): UUID of nutrition connection

Response (200):
{
  "success": true,
  "platform": "myfitnesspal",
  "mealsSynced": 4,
  "meals": [
    {
      "id": "uuid",
      "meal_type": "breakfast",
      "meal_name": "Oatmeal with berries",
      "calories": 400,
      "protein_g": 12,
      "carbs_g": 65,
      "fat_g": 8,
      "fiber_g": 8
    }
  ]
}
```

### 4. Get User's Nutrition Connections
```
GET /integrations/nutrition

Response (200):
{
  "success": true,
  "connections": [
    {
      "id": "uuid",
      "platform": "myfitnesspal",
      "is_active": true,
      "last_sync_at": "2026-01-29T10:30:00Z",
      "created_at": "2026-01-29T10:00:00Z"
    }
  ],
  "count": 1
}
```

### 5. Get Meals for Specific Date
```
GET /integrations/nutrition/meals/:date

Parameters:
  date (path): Date in format "2026-01-29"

Response (200):
{
  "success": true,
  "date": "2026-01-29",
  "meals": [
    {
      "id": "uuid",
      "meal_type": "breakfast",
      "meal_name": "Oatmeal",
      "calories": 400,
      "protein_g": 12,
      "carbs_g": 65,
      "fat_g": 8,
      "logged_at": "2026-01-29T07:30:00Z"
    },
    {
      "id": "uuid",
      "meal_type": "lunch",
      "meal_name": "Chicken salad",
      "calories": 500,
      "protein_g": 45,
      "carbs_g": 30,
      "fat_g": 20,
      "logged_at": "2026-01-29T12:30:00Z"
    }
  ],
  "totals": {
    "totalCalories": 900,
    "totalProtein": 57,
    "totalCarbs": 95,
    "totalFat": 28,
    "mealCount": 2
  }
}
```

### 6. Get Nutrition Summary for Date Range
```
GET /integrations/nutrition/summary

Query Parameters:
  startDate (string): Start date in format "2026-01-01"
  endDate (string): End date in format "2026-01-31"

Response (200):
{
  "success": true,
  "startDate": "2026-01-01",
  "endDate": "2026-01-31",
  "summary": [
    {
      "date": "2026-01-29",
      "meal_count": 4,
      "total_calories": 2000,
      "total_protein": 150,
      "total_carbs": 250,
      "total_fat": 65,
      "total_fiber": 30
    },
    {
      "date": "2026-01-28",
      "meal_count": 3,
      "total_calories": 1800,
      "total_protein": 140,
      "total_carbs": 220,
      "total_fat": 60,
      "total_fiber": 28
    }
  ]
}
```

### 7. Manually Log Meal
```
POST /integrations/nutrition/log-meal

Body:
{
  "meal_type": "breakfast|lunch|dinner|snack",
  "meal_name": "Oatmeal with berries",
  "calories": 400,
  "protein_g": 12,
  "carbs_g": 65,
  "fat_g": 8,
  "logged_at": "2026-01-29T07:30:00Z" (optional)
}

Response (200):
{
  "success": true,
  "meal": {
    "id": "uuid",
    "user_id": "uuid",
    "meal_type": "breakfast",
    "meal_name": "Oatmeal with berries",
    "calories": 400,
    "protein_g": 12,
    "carbs_g": 65,
    "fat_g": 8,
    "logged_at": "2026-01-29T07:30:00Z",
    "created_at": "2026-01-29T10:30:00Z"
  }
}
```

### 8. Disconnect Nutrition App
```
DELETE /integrations/nutrition/:connectionId

Parameters:
  connectionId (path): UUID of nutrition connection

Response (200):
{
  "success": true,
  "platform": "myfitnesspal",
  "message": "Successfully disconnected myfitnesspal"
}
```

---

## OFFLINE SYNC ENDPOINTS

### 1. Add Item to Sync Queue
```
POST /offline/sync-queue

Body:
{
  "actionType": "workout_log|nutrition_log|session_log|habit_complete|program_update",
  "resourceType": "workout|nutrition|session|habit|program",
  "resourceId": "uuid" (optional),
  "payload": {
    // Action-specific data
  }
}

Response (200):
{
  "success": true,
  "item": {
    "id": "uuid",
    "user_id": "uuid",
    "action_type": "workout_log",
    "resource_type": "workout",
    "sync_status": "pending",
    "created_at": "2026-01-29T10:30:00Z"
  },
  "message": "Added to sync queue"
}

Example Payloads:

Workout Log:
{
  "actionType": "workout_log",
  "resourceType": "workout",
  "payload": {
    "workout_type": "running",
    "duration_minutes": 30,
    "intensity": "high",
    "calories_burned": 300,
    "notes": "Morning run"
  }
}

Nutrition Log:
{
  "actionType": "nutrition_log",
  "resourceType": "nutrition",
  "payload": {
    "meal_type": "breakfast",
    "meal_name": "Oatmeal",
    "calories": 400,
    "protein_g": 12,
    "carbs_g": 65,
    "fat_g": 8,
    "logged_at": "2026-01-29T07:30:00Z"
  }
}
```

### 2. Trigger Sync
```
POST /offline/sync

Response (200):
{
  "success": true,
  "result": {
    "itemsSynced": 5,
    "results": [
      {
        "id": "uuid",
        "status": "synced",
        "actionType": "workout_log"
      },
      {
        "id": "uuid",
        "status": "failed",
        "actionType": "nutrition_log",
        "error": "Server error"
      }
    ]
  }
}
```

### 3. Get Sync Status
```
GET /offline/sync-status

Response (200):
{
  "success": true,
  "status": {
    "pending": 3,
    "synced": 47,
    "failed": 2
  }
}
```

### 4. Get Failed Items
```
GET /offline/failed-items

Response (200):
{
  "success": true,
  "items": [
    {
      "id": "uuid",
      "action_type": "nutrition_log",
      "resource_type": "nutrition",
      "sync_status": "failed",
      "retry_count": 3,
      "error_message": "Network timeout",
      "updated_at": "2026-01-29T10:30:00Z"
    }
  ],
  "count": 1
}
```

### 5. Retry Failed Item
```
POST /offline/retry/:itemId

Parameters:
  itemId (path): UUID of failed sync item

Response (200):
{
  "success": true,
  "result": {
    "itemsSynced": 1,
    "results": [
      {
        "id": "uuid",
        "status": "synced",
        "actionType": "nutrition_log"
      }
    ]
  }
}
```

---

## ANALYTICS ENDPOINTS

### 1. Get Client Engagement Metrics
```
GET /offline/analytics/client-engagement

Query Parameters:
  startDate (string): "2026-01-01"
  endDate (string): "2026-01-31"

Response (200):
{
  "success": true,
  "reportType": "client_engagement",
  "startDate": "2026-01-01",
  "endDate": "2026-01-31",
  "metrics": [
    {
      "client_id": "uuid",
      "first_name": "John",
      "email": "john@example.com",
      "sessions_attended": 10,
      "sessions_completed": 8,
      "habits_logged": 25,
      "milestones_reached": 3,
      "last_activity": "2026-01-29T15:30:00Z"
    }
  ],
  "count": 1
}
```

### 2. Get Revenue Metrics
```
GET /offline/analytics/revenue

Query Parameters:
  startDate (string): "2026-01-01"
  endDate (string): "2026-01-31"

Response (200):
{
  "success": true,
  "reportType": "revenue",
  "startDate": "2026-01-01",
  "endDate": "2026-01-31",
  "metrics": [
    {
      "payment_date": "2026-01-29",
      "transaction_count": 5,
      "daily_revenue": 500.00,
      "completed_revenue": 450.00,
      "pending_revenue": 50.00
    }
  ],
  "totalRevenue": 4500.00,
  "count": 31
}
```

### 3. Get Program Completion Metrics
```
GET /offline/analytics/program-completion

Query Parameters:
  startDate (string): "2026-01-01"
  endDate (string): "2026-01-31"

Response (200):
{
  "success": true,
  "reportType": "program_completion",
  "metrics": [
    {
      "program_id": "uuid",
      "name": "12-Week Fat Loss",
      "enrollments": 10,
      "completions": 8,
      "completion_rate": 80.00,
      "avg_duration_days": 84
    }
  ],
  "count": 3
}
```

### 4. Get Session Statistics
```
GET /offline/analytics/session-stats

Query Parameters:
  startDate (string): "2026-01-01"
  endDate (string): "2026-01-31"

Response (200):
{
  "success": true,
  "reportType": "session_stats",
  "metrics": [
    {
      "session_type": "1:1",
      "total_sessions": 45,
      "completed_sessions": 43,
      "cancelled_sessions": 2,
      "no_show_sessions": 0,
      "avg_duration_hours": 1.5,
      "unique_clients": 15
    }
  ],
  "count": 2
}
```

### 5. Get Trainer Performance
```
GET /offline/analytics/trainer-performance

Query Parameters:
  startDate (string): "2026-01-01"
  endDate (string): "2026-01-31"

Response (200):
{
  "success": true,
  "reportType": "trainer_performance",
  "metrics": {
    "sessions_completed": 45,
    "active_clients": 15,
    "total_revenue": 4500.00,
    "avg_rating": 4.8,
    "achievements_awarded": 23
  }
}
```

### 6. Export as CSV
```
POST /offline/analytics/export/csv

Body:
{
  "reportType": "revenue|client_engagement|program_completion|session_stats",
  "startDate": "2026-01-01",
  "endDate": "2026-01-31"
}

Response (200):
{
  "success": true,
  "export": {
    "id": "uuid",
    "export_type": "csv",
    "report_type": "revenue",
    "file_path": "/tmp/report_revenue_1234567890.csv",
    "file_size_bytes": 2048,
    "generation_status": "completed",
    "completed_at": "2026-01-29T10:30:00Z"
  }
}
```

### 7. Export as PDF
```
POST /offline/analytics/export/pdf

Body:
{
  "reportType": "revenue|client_engagement|program_completion|session_stats",
  "startDate": "2026-01-01",
  "endDate": "2026-01-31"
}

Response (200):
{
  "success": true,
  "export": {
    "id": "uuid",
    "export_type": "pdf",
    "report_type": "revenue",
    "file_path": "/tmp/report_revenue_1234567890.pdf",
    "file_size_bytes": 15360,
    "generation_status": "completed",
    "completed_at": "2026-01-29T10:30:00Z"
  }
}
```

### 8. Get Weekly Report
```
GET /offline/analytics/weekly-report

Response (200):
{
  "success": true,
  "reportType": "weekly",
  "report": {
    "period": "2026-01-22 to 2026-01-29",
    "summary": {
      "sessionsCompleted": 10,
      "activeClients": 8,
      "totalRevenue": 900,
      "topClients": [...]
    },
    "metrics": {...}
  }
}
```

### 9. Get Monthly Report
```
GET /offline/analytics/monthly-report

Response (200):
{
  "success": true,
  "reportType": "monthly",
  "report": {
    "period": "2026-01-01 to 2026-01-31",
    "summary": {
      "sessionsCompleted": 45,
      "activeClients": 15,
      "totalRevenue": 4500,
      "topPrograms": [...]
    },
    "engagementMetrics": {
      "totalClients": 20,
      "avgSessionsPerClient": 2
    }
  }
}
```

### 10. Schedule Automated Report
```
POST /offline/analytics/schedule

Body:
{
  "reportType": "revenue|client_engagement|program_completion|session_stats",
  "frequency": "daily|weekly|monthly",
  "email": "trainer@example.com"
}

Response (200):
{
  "success": true,
  "schedule": {
    "id": "uuid",
    "user_id": "uuid",
    "report_type": "revenue",
    "frequency": "weekly",
    "email_recipients": ["trainer@example.com"],
    "next_generation_at": "2026-02-02T06:00:00Z",
    "is_active": true,
    "created_at": "2026-01-29T10:30:00Z"
  },
  "message": "Scheduled revenue report for weekly delivery to trainer@example.com"
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "error": "Missing required parameters: startDate, endDate"
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "error": "Invalid or expired token"
}
```

### 404 Not Found
```json
{
  "success": false,
  "error": "Tracker connection not found"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "error": "Internal server error"
}
```

---

## Rate Limits

- Fitbit: 150 requests/hour
- Garmin: 1440 requests/day  
- MyFitnessPal: 100 requests/hour
- Cronometer: 60 requests/minute
- Sync Queue: 1000 items/sync operation
- Export: 10 concurrent exports/user

---

## Data Models

### Health Metric
```json
{
  "id": "uuid",
  "user_id": "uuid",
  "metric_type": "steps|heart_rate|sleep_duration|...",
  "metric_value": 8000,
  "unit": "count|bpm|minutes|...",
  "recorded_at": "2026-01-29T10:30:00Z",
  "source_platform": "fitbit|garmin|apple_healthkit"
}
```

### Nutrition Log
```json
{
  "id": "uuid",
  "user_id": "uuid",
  "meal_type": "breakfast|lunch|dinner|snack",
  "meal_name": "Oatmeal with berries",
  "calories": 400,
  "protein_g": 12,
  "carbs_g": 65,
  "fat_g": 8,
  "fiber_g": 8,
  "logged_at": "2026-01-29T07:30:00Z",
  "source_platform": "myfitnesspal|cronometer|manual"
}
```

### Sync Queue Item
```json
{
  "id": "uuid",
  "user_id": "uuid",
  "action_type": "workout_log|nutrition_log|...",
  "resource_type": "workout|nutrition|...",
  "payload": {},
  "sync_status": "pending|syncing|synced|failed",
  "retry_count": 0,
  "error_message": null,
  "created_at": "2026-01-29T10:30:00Z"
}
```

---

End of Phase 8 API Reference
