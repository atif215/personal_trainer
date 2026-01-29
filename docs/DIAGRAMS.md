# System Diagrams & Visual References

## User Journey Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    New User Journey                         │
└──────────────────┬──────────────────────────────────────────┘

                   ┌──────────────┐
                   │  Visit Site  │
                   └──────┬───────┘
                          │
                   ┌──────▼───────┐
                   │   Sign Up    │
                   └──────┬───────┘
                          │
           ┌──────────────┼──────────────┐
           │              │              │
      ┌────▼──┐      ┌────▼──┐     ┌────▼──┐
      │ Client│      │Trainer│     │ Admin  │
      └────┬──┘      └────┬──┘     └────┬──┘
           │              │             │
      ┌────▼──────┐  ┌────▼──────┐     │
      │ Complete  │  │ Complete  │     │
      │Profile    │  │Profile    │     │
      └────┬──────┘  └────┬──────┘     │
           │              │             │
      ┌────▼──────┐  ┌────▼──────┐     │
      │   Browse  │  │   Create  │     │
      │ Sessions  │  │ Sessions  │     │
      └────┬──────┘  └────┬──────┘     │
           │              │             │
      ┌────▼──────┐  ┌────▼──────┐     │
      │    Book   │  │   Manage  │     │
      │ Session   │  │  Clients  │     │
      └────┬──────┘  └────┬──────┘     │
           │              │             │
      ┌────▼──────┐  ┌────▼──────┐     │
      │   Track   │  │ Analytics │     │
      │ Progress  │  │ Dashboard │     │
      └──────────┘  └──────────┘     │
           │                           │
      Success! ◄────── Success! ◄─────┘
```

## Feature Matrix by User Role

```
┌─────────────────────────────────────────────────────────────┐
│                    Feature Availability                    │
├──────────────────┬──────────────┬──────────────┬────────────┤
│     Feature      │    Client    │   Trainer    │   Admin    │
├──────────────────┼──────────────┼──────────────┼────────────┤
│ Authentication   │      ✅      │      ✅      │     ✅     │
│ Profile Mgmt     │      ✅      │      ✅      │     ✅     │
│ Dashboard        │      ✅      │      ✅      │     ✅     │
│ Book Sessions    │      ✅      │      ❌      │     ❌     │
│ Create Sessions  │      ❌      │      ✅      │     ✅     │
│ Track Progress   │      ✅      │      ❌      │     ❌     │
│ View Progress    │      ✅      │      ✅      │     ✅     │
│ Gamification     │      ✅      │      ❌      │     ❌     │
│ Manage Clients   │      ❌      │      ✅      │     ✅     │
│ Manage Programs  │      ❌      │      ✅      │     ✅     │
│ Enroll Programs  │      ✅      │      ❌      │     ❌     │
│ Payments         │      ✅      │      ✅      │     ✅     │
│ Analytics        │      ❌      │      ✅      │     ✅     │
│ Reports          │      ❌      │      ✅      │     ✅     │
└──────────────────┴──────────────┴──────────────┴────────────┘
```

## Session Booking Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                  Session Booking Flow                       │
└──────────────────┬──────────────────────────────────────────┘

    ┌──────────────────────────────────┐
    │   Client Browses Sessions        │
    │   GET /api/sessions              │
    └──────────────┬───────────────────┘
                   │
    ┌──────────────▼───────────────────┐
    │ Display Available Sessions       │
    │ • 1:1 Sessions                   │
    │ • Small Groups                   │
    │ • Hybrid Sessions                │
    └──────────────┬───────────────────┘
                   │
    ┌──────────────▼───────────────────┐
    │   Client Selects Session         │
    │   POST /api/sessions/:id/request │
    └──────────────┬───────────────────┘
                   │
         ┌─────────▼─────────┐
         │                   │
    ┌────▼──────┐   ┌────────▼──────┐
    │ Validation│   │Add to Waitlist│
    │ Checks    │   │if Full        │
    └────┬──────┘   └────────┬──────┘
         │                   │
    ┌────▼─────────────────────────┐
    │ Create session_participant   │
    │ record in database           │
    └────┬──────────────────────────┘
         │
    ┌────▼─────────────────────────┐
    │ Send confirmation notification│
    └────┬──────────────────────────┘
         │
    ┌────▼─────────────────────────┐
    │ Update trainer's calendar    │
    │ (WebSocket broadcast)        │
    └────┬──────────────────────────┘
         │
    ┌────▼─────────────────────────┐
    │ Return success response      │
    └────┬──────────────────────────┘
         │
         └──► Session appears in
              "My Sessions" list
```

## Payment Processing Flow

```
┌─────────────────────────────────────────────────────────────┐
│                  Payment Processing Flow                    │
└──────────────────┬──────────────────────────────────────────┘

    ┌────────────────────────────────┐
    │ Client Selects Package         │
    │ POST /api/payments             │
    └────────────┬────────────────────┘
                 │
         ┌───────▼───────┐
         │               │
    ┌────▼───┐     ┌─────▼──────┐
    │ Card   │     │Bank/Cash   │
    └────┬───┘     └─────┬──────┘
         │               │
    ┌────▼─────┐    ┌────▼──────┐
    │ Stripe   │    │ Create    │
    │ Payment  │    │ Pending   │
    │ (future) │    │ Payment   │
    └────┬─────┘    └────┬──────┘
         │               │
    ┌────▼──────────────────────┐
    │ Status: pending / completed│
    └────┬──────────────────────┘
         │
    ┌────▼──────────────────────┐
    │ If trainer approval needed│
    │ Send notification to      │
    │ trainer                   │
    └────┬──────────────────────┘
         │
    ┌────▼──────────────────────┐
    │ POST /api/payments/:id/   │
    │ confirm (trainer)         │
    └────┬──────────────────────┘
         │
    ┌────▼──────────────────────┐
    │ Mark as completed         │
    │ Grant client access       │
    │ Send receipt              │
    └────┬──────────────────────┘
         │
         └──► Payment history updated
              Client portal unlocked
```

## Database Relationships

```
┌───────────────────────────────────────────────────────────────┐
│                    Database Schema                            │
└───────────────────────────────────────────────────────────────┘

                          ┌──────────┐
                          │  users   │
                          └────┬─────┘
                               │
        ┌──────────────┬────────┼────────┬──────────────┐
        │              │        │        │              │
    ┌───▼──┐    ┌────▼──┐  ┌───▼──┐ ┌──▼───┐    ┌─────▼──┐
    │client_│    │trainer│  │session│ │payments│  │program  │
    │profile│    │profile│  │       │ │        │  │         │
    └───┬──┘    └────┬──┘  └──┬─┬──┘ └──┬────┘  └────┬────┘
        │             │        │ │       │           │
        │             │    ┌───▼─▼──┐   │       ┌────▼───┐
        │             │    │session_ │   │       │program_ │
        │             │    │particip │   │       │enrollm  │
        │             │    └─────────┘   │       └────┬────┘
        │             │                  │            │
        │             │                  │            │
    ┌───▼─────────────────────┐      ┌────▼───┐      │
    │   progress_logs         │      │packages │      │
    └─────────────────────────┘      └─────────┘      │
                                                       │
    ┌────────────────┐    ┌─────────────────┐        │
    │ achievements   │    │ streaks         │        │
    └────────────────┘    └─────────────────┘        │
                                                       │
    ┌────────────────┐    ┌─────────────────┐        │
    │notifications   │    │audit_logs       │        │
    └────────────────┘    └─────────────────┘        │
```

## API Request/Response Cycle

```
┌──────────────────────────────────────────────────────────────┐
│              API Request/Response Cycle                      │
└──────────────────────────────────────────────────────────────┘

Client Browser                      Backend Server
      │                                   │
      │  1. GET /api/client/sessions     │
      │───────────────────────────────►  │
      │     + Authorization: Bearer ... │
      │                                   │
      │                            2. Verify JWT
      │                               ↓
      │                            3. Check role
      │                               ↓
      │                            4. Query database
      │                               ↓
      │                            5. Format response
      │                               ↓
      │  6. 200 OK                      │
      │  [{                             │
      │    id: "...",                   │
      │    session_type: "1:1",         │
      │    start_time: "2026-02-15..."  │
      │  }]                             │
      │  ◄─────────────────────────────  │
      │                                   │
      │  7. Parse JSON                   │
      │  8. Update UI                    │
      │  9. Display sessions             │
      │                                   │
```

## WebSocket Real-Time Communication

```
┌──────────────────────────────────────────────────────────────┐
│         WebSocket Real-Time Communication                    │
└──────────────────────────────────────────────────────────────┘

Client 1                    WebSocket Server                Client 2
  │                              │                            │
  │  1. Connect (ws://)         │                            │
  │─────────────────────────►   │                            │
  │                              │                            │
  │                        Session booked                    │
  │                              │◄───── Update calendar ───│
  │                              │                            │
  │  4. Broadcast message        │                            │
  │◄─────────────────────────────│                            │
  │  {type: "session_update"     │                            │
  │   session_id: "..."}         │                            │
  │                              │                            │
  │  5. Update UI                │  5. Update UI             │
  │     in real-time             │  in real-time             │
  │                              │                            │
```

## Gamification Progress Flow

```
┌──────────────────────────────────────────────────────────────┐
│                 Gamification Progress Flow                   │
└──────────────────────────────────────────────────────────────┘

Client Activity                 Gamification Engine
      │                              │
      │  Complete Session           │
      │──────────────────────────►  │
      │                             │ 1. Check achievement
      │                             │    criteria
      │                             │ 2. Award badge
      │                             │    (if applicable)
      │                             │ 3. Add points
      │                             │ 4. Update streak
      │                             │ 5. Update leaderboard
      │                             │ 6. Notify client
      │                             │
      │  +10 points!               │
      │  🏆 "First Session" badge  │
      │◄──────────────────────────  │
      │                             │
      │  View Achievements Page    │
      │──────────────────────────► │
      │                            │ Fetch achievements &
      │                            │ leaderboard from DB
      │                            │
      │  Your Badges: 5            │
      │  Points: 340               │
      │  Rank: #23                 │
      │◄──────────────────────────  │
```

## Authentication Flow

```
┌──────────────────────────────────────────────────────────────┐
│                  Authentication Flow                         │
└──────────────────────────────────────────────────────────────┘

1. Sign Up / Login
   └─► POST /api/auth/login
       {email, password}
           │
           ├─► Hash password with bcryptjs
           ├─► Compare with stored hash
           └─► If match:
               ├─► Generate JWT
               ├─► JWT = {userId, role, email}
               ├─► Sign with JWT_SECRET
               └─► Return token

2. Store Token
   └─► localStorage.setItem('token', token)

3. Use Token in Requests
   └─► GET /api/client/profile
       Headers: {Authorization: 'Bearer token'}
           │
           ├─► Extract token from header
           ├─► Verify signature with JWT_SECRET
           ├─► Check expiration
           ├─► Validate role if needed
           └─► Allow/Deny request

4. Token Expires
   └─► 7 days (default)
   └─► User must login again
```

## Deployment Architecture

```
┌──────────────────────────────────────────────────────────────┐
│              Production Deployment                           │
└──────────────────────────────────────────────────────────────┘

                         ┌──────────────┐
                         │  CDN/Cache   │
                         │ (CloudFlare) │
                         └──────┬───────┘
                                │
                         ┌──────▼───────┐
                         │Load Balancer │
                         │   (ALB)      │
                         └──────┬───────┘
                                │
                    ┌───────────┼───────────┐
                    │           │           │
            ┌───────▼────┐ ┌────▼───────┐ ┌▼────────────┐
            │  API Pod 1 │ │ API Pod 2  │ │ API Pod 3  │
            │(Node/Expr) │ │(Node/Expr) │ │(Node/Expr) │
            └───────┬────┘ └────┬───────┘ └┬────────────┘
                    │           │           │
                    └───────────┬───────────┘
                                │
                    ┌───────────▼───────────┐
                    │  Database (PostgreSQL)│
                    │  with Read Replicas   │
                    └───────────────────────┘
                                │
                    ┌───────────┴───────────┐
                    │                       │
            ┌───────▼──────┐         ┌─────▼────────┐
            │  S3 Storage  │         │  Redis Cache │
            │  (backups)   │         │              │
            └──────────────┘         └──────────────┘
```

## Class Diagram (Entity Relationships)

```
┌──────────────────────────────────────────────────────────────┐
│                   Entity Relationships                       │
└──────────────────────────────────────────────────────────────┘

┌─────────────────────┐
│       User          │
├─────────────────────┤
│ id (PK)             │
│ email               │
│ password_hash       │
│ first_name          │
│ last_name           │
│ role                │
│ created_at          │
└─────────────────────┘
        ▲   ▲   ▲
        │   │   │
    ┌───┘   │   └───┐
    │       │       │
┌───▼────────────┐  │  ┌─────────────────┐
│ClientProfile   │  │  │TrainerProfile   │
├────────────────┤  │  ├─────────────────┤
│health_question │  │  │certifications   │
│injury_history  │  │  │specializations  │
│fitness_goals   │  │  │hourly_rate      │
│experience_level│  │  │availability     │
└────────────────┘  │  └─────────────────┘
                    │
            ┌───────┴──────┐
            │              │
    ┌───────▼────┐  ┌──────▼──────┐
    │ Session    │  │ Package     │
    ├────────────┤  ├─────────────┤
    │id (PK)     │  │id (PK)      │
    │trainer_id  │  │trainer_id   │
    │start_time  │  │name         │
    │end_time    │  │price        │
    │location    │  │session_count│
    │session_type│  └─────────────┘
    └────┬───────┘
         │
    ┌────▼──────────────┐
    │SessionParticipant │
    ├───────────────────┤
    │id (PK)            │
    │session_id (FK)    │
    │client_id (FK)     │
    │attendance_status  │
    └───────────────────┘
```

These diagrams help visualize:
- User journeys and workflows
- Feature access by role
- Data flow between systems
- Real-time communication
- Database relationships
- System architecture
- Authentication process
- Deployment setup

