# Architecture Overview

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Client Layer                           │
├─────────────────────────────────────────────────────────────┤
│  Web App (React)    │  Mobile App (React Native)            │
│  • Responsive UI    │  • iOS & Android                      │
│  • PWA Support      │  • Offline Support                    │
│  • Tailwind CSS     │  • Native Performance                 │
└──────────┬──────────┴─────────────────────────┬─────────────┘
           │                                    │
           └────────────────┬───────────────────┘
                            │
                    HTTP/WebSocket
                            │
┌────────────────────────────▼────────────────────────────────┐
│                    API Gateway Layer                        │
│  • CORS & Authentication                                   │
│  • Rate Limiting & Caching                                 │
│  • Request Validation                                      │
└────────────────────────────┬────────────────────────────────┘
                             │
┌────────────────────────────▼────────────────────────────────┐
│              Backend Server (Node.js/Express)              │
├────────────────────────────────────────────────────────────┤
│  Middleware Layer                                          │
│  ├─ Authentication (JWT)                                  │
│  ├─ Authorization (Role-based)                            │
│  └─ Error Handling                                        │
│                                                            │
│  API Routes Layer                                          │
│  ├─ /api/auth (authentication)                            │
│  ├─ /api/client (client features)                         │
│  ├─ /api/trainer (trainer features)                       │
│  ├─ /api/sessions (session management)                    │
│  ├─ /api/payments (payments)                              │
│  ├─ /api/programs (programs)                              │
│  ├─ /api/gamification (achievements)                      │
│  └─ /api/notifications (notifications)                    │
│                                                            │
│  Business Logic Layer                                      │
│  ├─ Session management                                    │
│  ├─ Payment processing                                    │
│  ├─ Progress tracking                                     │
│  ├─ Gamification engine                                   │
│  └─ Notifications                                         │
│                                                            │
│  WebSocket Layer (Real-time)                              │
│  ├─ Live calendar updates                                 │
│  ├─ Real-time notifications                               │
│  └─ Live leaderboard                                      │
└────────────────────────────┬────────────────────────────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
        ▼                    ▼                    ▼
    Database            Cloud Services        External APIs
    (PostgreSQL)        (AWS S3, Firebase)     (Stripe, etc.)
```

## Component Architecture

### Frontend (React)

```
App
├── Pages
│   ├── Login
│   ├── ClientDashboard
│   ├── TrainerDashboard
│   ├── SessionBooking
│   ├── ProgressTracking
│   ├── Gamification
│   └── Programs
├── Components
│   ├── Navbar
│   ├── ProtectedRoute
│   ├── SessionCard
│   ├── ProgressChart
│   └── ...
├── Services
│   ├── api.js (Axios config)
│   └── auth.js (Auth helpers)
└── Utilities
    └── ...
```

### Backend (Express)

```
Express Server
├── Middleware
│   ├── auth.js (JWT validation)
│   └── errorHandler.js
├── Routes
│   ├── auth.js
│   ├── client.js
│   ├── trainer.js
│   ├── session.js
│   ├── payment.js
│   ├── program.js
│   ├── notification.js
│   └── gamification.js
├── Database
│   ├── db.js (connection)
│   └── schema.sql (DDL)
├── Services (future)
│   ├── sessionService.js
│   ├── paymentService.js
│   └── ...
└── Utils (future)
    ├── validators.js
    ├── helpers.js
    └── ...
```

## Data Flow

### Session Booking Flow

```
Client Frontend
    ↓
[Browse Sessions Page]
    ↓
GET /api/sessions
    ↓
Backend fetches available sessions
    ↓
Display sessions to client
    ↓
User clicks "Book Session"
    ↓
POST /api/sessions/:id/request
    ↓
Backend:
- Validates session exists
- Checks client not already enrolled
- Creates session_participant record
- Logs audit entry
- Broadcasts WebSocket update
    ↓
Frontend updates UI
    ↓
Session appears in "My Sessions"
```

### Payment Flow

```
Client Frontend
    ↓
[Select Package]
    ↓
POST /api/payments
    ↓
Backend:
- Creates payment record (status: pending)
- Charges card or requests bank transfer
    ↓
If card:
- Return payment confirmation
- Update status: completed

If bank transfer/cash:
- Trainer confirms payment
- POST /api/payments/:id/confirm
- Update status: completed
    ↓
Frontend shows confirmation
    ↓
Package access granted
```

### Progress Tracking Flow

```
Client Frontend
    ↓
[Add Progress Log]
    ↓
POST /api/client/progress
    ↓
Backend:
- Validates log_type
- Creates progress_log record
- Evaluates achievements
- Awards badges if criteria met
    ↓
Frontend updates progress view
    ↓
GET /api/gamification/achievements
    ↓
Display new badges if earned
```

## Security Architecture

```
┌─────────────────────────────────┐
│    Client Application           │
└────────────┬────────────────────┘
             │
             │ HTTPS/WSS
             │
┌────────────▼────────────────────┐
│    API Gateway (future)         │
│ - Rate limiting                 │
│ - CORS validation               │
│ - DDoS protection               │
└────────────┬────────────────────┘
             │
┌────────────▼────────────────────┐
│    Express Server               │
│ - Helmet.js (security headers)  │
│ - CORS middleware               │
└────────────┬────────────────────┘
             │
┌────────────▼────────────────────┐
│    Auth Middleware              │
│ - JWT validation                │
│ - Token refresh                 │
│ - Session validation            │
└────────────┬────────────────────┘
             │
┌────────────▼────────────────────┐
│    Authorization Checks         │
│ - Role-based access control     │
│ - Resource ownership validation │
└────────────┬────────────────────┘
             │
┌────────────▼────────────────────┐
│    Database                     │
│ - Encrypted sensitive data      │
│ - Row-level security (future)   │
│ - Audit logging                 │
└─────────────────────────────────┘
```

## Deployment Architecture

### Development

```
Local Machine
├── Backend (npm run dev)
├── Frontend (npm start)
└── PostgreSQL (local or Docker)
```

### Production

```
┌──────────────────────────────┐
│    CDN (CloudFlare)          │
│    - Static assets           │
│    - Caching                 │
└────────────┬─────────────────┘
             │
┌────────────▼─────────────────┐
│    Load Balancer             │
│    (ALB/ELB)                 │
└────────────┬─────────────────┘
             │
    ┌────────┴────────┐
    │                 │
┌───▼──┐          ┌───▼──┐
│  API │          │  API │
│Pod 1 │          │Pod 2 │
└───┬──┘          └───┬──┘
    │                 │
    └────────┬────────┘
             │
    ┌────────▼────────┐
    │  Database       │
    │  PostgreSQL     │
    │  (RDS/managed)  │
    └─────────────────┘
```

## Data Storage Strategy

```
PostgreSQL (Relational)
├── User data
├── Sessions & bookings
├── Payments
├── Program enrollment
├── Audit logs
└── Transactional data

S3 (Cloud Storage)
├── Profile photos
├── Progress photos
├── PDF content
├── Videos
└── Documents

Redis (Cache)
├── Session tokens
├── User preferences
├── Leaderboard
└── Rate limiting

Firebase (Push Notifications)
└── Device tokens & notifications
```

## Scalability Considerations

1. **Database Sharding** - Partition by client_id for large datasets
2. **Read Replicas** - For analytics and reporting queries
3. **Caching Layer** - Redis for frequent queries
4. **API Caching** - ETag and Last-Modified headers
5. **CDN** - Static assets and API responses
6. **Microservices** (future) - Separate payment, notification, analytics services
7. **Message Queue** - AWS SQS/RabbitMQ for async operations

## Monitoring & Observability

```
┌────────────────┐
│   Application  │
│   Monitoring   │
└────────┬───────┘
         │
    ┌────┴─────┐
    │           │
┌───▼───┐  ┌───▼───┐
│Logs   │  │Metrics│
│(ELK)  │  │CloudWatch
└───┬───┘  └───┬───┘
    │          │
    └────┬─────┘
         │
    ┌────▼────┐
    │ Alerts  │
    │(PagerD.)
    └─────────┘
```

## Error Handling Strategy

```
Client Request
    ↓
Try-Catch Block
    ↓
├─ Validation Error (400)
├─ Authentication Error (401)
├─ Authorization Error (403)
├─ Not Found Error (404)
├─ Business Logic Error (400/422)
└─ Server Error (500)
    ↓
Structured Error Response
    ├─ Error message
    ├─ Error code
    ├─ Timestamp
    └─ Request path
    ↓
Audit Log Entry
    ↓
Client receives error
    ↓
User-friendly message displayed
```

## Technology Justification

| Technology | Reason |
|-----------|--------|
| Node.js/Express | Fast, event-driven, JavaScript ecosystem |
| React | Component-based, large community, extensive tools |
| PostgreSQL | ACID compliance, complex queries, relational data |
| JWT | Stateless authentication, scalable |
| WebSocket | Real-time features without polling |
| Tailwind CSS | Rapid UI development, responsive design |
| AWS S3 | Reliable file storage, CDN integration |
| Firebase | Push notifications, real-time database option |

