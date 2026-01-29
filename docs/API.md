# API Documentation

## Base URL
- Development: `http://localhost:5000`
- Production: `https://api.personaltrainer.com`

## Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

## Response Format

### Success Response (2xx)
```json
{
  "data": { ... }
}
```

### Error Response (4xx, 5xx)
```json
{
  "error": "Error message",
  "timestamp": "2026-01-29T12:00:00Z",
  "path": "/api/endpoint"
}
```

## Public Endpoints

### POST /api/auth/signup
Create a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepassword123",
  "first_name": "John",
  "last_name": "Doe",
  "role": "client" // or "trainer"
}
```

**Response (201):**
```json
{
  "message": "User created successfully",
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "role": "client"
  }
}
```

### POST /api/auth/login
Authenticate user and get token.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepassword123"
}
```

**Response (200):**
```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "role": "client"
  }
}
```

### GET /api/auth/verify
Verify token validity.

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "valid": true,
  "user": {
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "role": "client",
    "email": "user@example.com"
  }
}
```

## Protected Endpoints

### Client Endpoints

#### GET /api/client/profile
Get client profile information.

**Response (200):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "user_id": "550e8400-e29b-41d4-a716-446655440001",
  "email": "client@example.com",
  "first_name": "John",
  "last_name": "Doe",
  "phone": "+1234567890",
  "health_questionnaire": { ... },
  "injury_history": "Previous shoulder injury",
  "fitness_goals": "Build muscle",
  "experience_level": "intermediate"
}
```

#### PUT /api/client/profile
Update client profile.

**Request Body:**
```json
{
  "fitness_goals": "Lose weight and build endurance",
  "experience_level": "advanced",
  "injury_history": "None"
}
```

**Response (200):** Updated profile object

#### GET /api/client/sessions
Get all upcoming sessions for the client.

**Response (200):**
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440002",
    "session_id": "550e8400-e29b-41d4-a716-446655440003",
    "client_id": "550e8400-e29b-41d4-a716-446655440001",
    "session_type": "1:1",
    "start_time": "2026-02-15T10:00:00Z",
    "end_time": "2026-02-15T11:00:00Z",
    "location": "Gym Studio A",
    "attendance_status": "scheduled"
  }
]
```

#### GET /api/client/progress
Get client progress logs.

**Query Parameters:**
- `limit` (default: 50) - Number of logs to return
- `offset` (default: 0) - Pagination offset

**Response (200):**
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440004",
    "client_id": "550e8400-e29b-41d4-a716-446655440001",
    "log_type": "body_metric",
    "data": { "weight": "180", "unit": "lbs" },
    "created_at": "2026-01-28T15:30:00Z"
  }
]
```

#### POST /api/client/progress
Add a new progress log.

**Request Body:**
```json
{
  "log_type": "body_metric", // body_metric, performance, photo, habit
  "data": {
    "weight": "179",
    "unit": "lbs"
  }
}
```

**Response (201):** Created progress log object

### Session Endpoints

#### GET /api/sessions
Get all available sessions.

**Query Parameters:**
- `filter` - Filter by session_type
- `from_date` - Sessions after this date
- `to_date` - Sessions before this date

**Response (200):**
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440005",
    "trainer_id": "550e8400-e29b-41d4-a716-446655440006",
    "session_type": "1:1",
    "start_time": "2026-02-15T10:00:00Z",
    "end_time": "2026-02-15T11:00:00Z",
    "location": "Gym Studio A",
    "participant_count": 1,
    "notes": "Strength training session"
  }
]
```

#### GET /api/sessions/:id
Get specific session details.

**Response (200):** Session object

#### POST /api/sessions/:id/request
Request to join a session.

**Response (201):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440007",
  "session_id": "550e8400-e29b-41d4-a716-446655440005",
  "client_id": "550e8400-e29b-41d4-a716-446655440001",
  "attendance_status": "scheduled"
}
```

**Error (400):**
```json
{
  "error": "Cancellation only allowed 24+ hours before session"
}
```

#### POST /api/sessions/:id/cancel
Cancel session participation.

**Response (200):**
```json
{
  "message": "Session cancelled successfully"
}
```

### Payment Endpoints

#### GET /api/payments/history
Get payment history.

**Response (200):**
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440008",
    "client_id": "550e8400-e29b-41d4-a716-446655440001",
    "package_id": "550e8400-e29b-41d4-a716-446655440009",
    "package_name": "10 Session Package",
    "amount": "500.00",
    "currency": "USD",
    "payment_method": "card",
    "status": "completed",
    "created_at": "2026-01-20T10:00:00Z"
  }
]
```

#### POST /api/payments
Create a new payment.

**Request Body:**
```json
{
  "package_id": "550e8400-e29b-41d4-a716-446655440009",
  "amount": "500.00",
  "payment_method": "card", // card, bank_transfer, cash
  "notes": "10 session package"
}
```

**Response (201):** Payment object

#### POST /api/payments/:id/confirm
Confirm offline payment (trainer only).

**Response (200):** Updated payment object

#### POST /api/payments/:id/refund
Process refund for payment.

**Request Body:**
```json
{
  "refund_amount": "100.00"
}
```

**Response (200):** Updated payment object

### Program Endpoints

#### GET /api/programs
Get all available programs.

**Response (200):**
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440010",
    "trainer_id": "550e8400-e29b-41d4-a716-446655440006",
    "name": "8-Week Strength Building",
    "description": "A comprehensive strength building program",
    "program_type": "strength",
    "difficulty_level": "intermediate",
    "duration_weeks": 8,
    "first_name": "John",
    "last_name": "Smith"
  }
]
```

#### POST /api/programs/:id/enroll
Enroll in a program.

**Response (201):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440011",
  "program_id": "550e8400-e29b-41d4-a716-446655440010",
  "client_id": "550e8400-e29b-41d4-a716-446655440001",
  "start_date": "2026-02-01T00:00:00Z",
  "is_completed": false
}
```

### Gamification Endpoints

#### GET /api/gamification/achievements
Get user achievements and badges.

**Response (200):**
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440012",
    "client_id": "550e8400-e29b-41d4-a716-446655440001",
    "badge_name": "First Session",
    "description": "Completed first training session",
    "points": 10,
    "earned_at": "2026-01-20T15:30:00Z"
  }
]
```

#### GET /api/gamification/leaderboard
Get global leaderboard.

**Query Parameters:**
- `limit` (default: 50) - Number of entries

**Response (200):**
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "first_name": "John",
    "last_name": "Doe",
    "total_points": 850,
    "badge_count": 12
  }
]
```

### Trainer Endpoints

#### GET /api/trainer/dashboard
Get trainer dashboard analytics.

**Response (200):**
```json
{
  "clientCount": 25,
  "upcomingSessions": [ ... ],
  "revenue": "12500.00"
}
```

#### GET /api/trainer/clients
Get all trainer clients.

**Response (200):**
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "email": "client@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "phone": "+1234567890"
  }
]
```

## Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK - Request successful |
| 201 | Created - Resource created |
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Invalid/missing token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource not found |
| 500 | Server Error - Internal error |

## Rate Limiting

Currently no rate limiting. Implement in production using:
- express-rate-limit
- Redis for distributed caching

## Pagination

For endpoints returning arrays, use:
```
?limit=20&offset=0
```

## Sorting

For endpoints supporting sorting:
```
?sort=created_at:desc
?sort=name:asc
```

## Filtering

For endpoints supporting filters:
```
?session_type=1:1
?status=completed
```

