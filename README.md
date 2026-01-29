# FitTrainer - Personal Training Platform

🏋️ **Transform fitness. Deliver results. Scale your impact.**

A comprehensive, enterprise-grade platform for personal trainers to manage clients, sessions, payments, progress tracking, and business analytics.

---

## ⚡ Quick Start

**👉 First time here?** Start with the [QUICKSTART guide](docs/QUICKSTART.md) - 5 minutes to running.

**📚 Full documentation** is in the [docs/ folder](docs/README.md).

---

## 🎯 What This Platform Does

✅ **Client Management** - Onboarding, profiles, preferences, history
✅ **Session Booking** - 1:1, small group, hybrid training programs
✅ **Payment Processing** - Cards, bank transfers, cash, package subscriptions
✅ **Progress Tracking** - Workouts, measurements, achievements, gamification
✅ **Trainer Analytics** - Revenue, client retention, performance reports
✅ **Integrations** - Fitness trackers, nutrition apps, calendar sync
✅ **Real-time Features** - Notifications, messaging, live session tracking
✅ **Security** - JWT auth, 2FA, AES-256 encryption, GDPR-compliant audit logs

---

## 🏗️ Technology Stack

| Layer | Technologies |
|-------|--------------|
| **Backend** | Node.js 24, Express.js |
| **Database** | PostgreSQL 18 (28+ tables, GBP currency) |
| **Authentication** | JWT + TOTP 2FA |
| **Encryption** | AES-256-GCM |
| **Testing** | Jest, Supertest, Playwright, K6 |
| **Deployment** | Docker-ready, AWS-compatible |

---

## 📖 Documentation

| Document | Purpose |
|----------|---------|
| [QUICKSTART.md](docs/QUICKSTART.md) | 5-minute setup |
| [SETUP.md](docs/SETUP.md) | Detailed installation |
| [API.md](docs/API.md) | Complete API reference |
| [DATABASE.md](docs/DATABASE.md) | Schema & tables |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design |
| [TESTING.md](docs/TESTING.md) | Testing guide |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md) | Production deployment |
| [SECURITY.md](docs/SECURITY.md) | Security & compliance |
| [TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Common issues |

👉 **[Full Documentation Index](docs/README.md)**
│   │   │   ├── trainer.js           # Trainer dashboard
│   │   │   ├── session.js           # Session booking
│   │   │   ├── payment.js           # Payment processing
│   │   │   ├── program.js           # Training programs
│   │   │   ├── notification.js      # Notifications
│   │   │   └── gamification.js      # Achievements & rewards
│   │   └── db/
│   │       ├── db.js                # Database connection
│   │       └── schema.sql           # PostgreSQL schemas
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   └── web/
│       ├── src/
│       │   ├── App.jsx              # Main app component
│       │   ├── pages/               # Page components
│       │   │   ├── Login.jsx
│       │   │   ├── ClientDashboard.jsx
│       │   │   ├── TrainerDashboard.jsx
│       │   │   ├── SessionBooking.jsx
│       │   │   ├── ProgressTracking.jsx
│       │   │   ├── Gamification.jsx
│       │   │   └── Programs.jsx
│       │   ├── components/          # Reusable components
│       │   └── services/            # API service
│       ├── package.json
│       ├── tailwind.config.js
│       └── tsconfig.json
│
├── docs/                            # Documentation
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v16+)
- PostgreSQL (v12+)
- npm or yarn

### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your database and API credentials
   ```

3. **Initialize database:**
   ```bash
   # Create database
   createdb personal_trainer
   
   # Run migrations (using psql)
   psql personal_trainer < src/db/schema.sql
   ```

4. **Start the server:**
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:5000`

### Frontend Setup

1. **Navigate to web directory:**
   ```bash
   cd frontend/web
   npm install
   ```

2. **Create environment file:**
   ```bash
   echo "REACT_APP_API_URL=http://localhost:5000" > .env
   ```

3. **Start the development server:**
   ```bash
   npm start
   ```

The web app will be available at `http://localhost:3000`

## 🔑 Key Features

### Client Features
✅ User authentication & profile management
✅ Session booking with calendar view
✅ Payment processing (card, bank transfer, cash)
✅ Progress tracking (photos, metrics, performance)
✅ Gamification (badges, points, streaks, leaderboards)
✅ Program enrollment and tracking
✅ WhatsApp messaging integration
✅ Notifications and reminders
✅ Fitness tracker integration

### Trainer Features
✅ Trainer dashboard with analytics
✅ Client management & segmentation
✅ Session scheduling with buffers
✅ Payment tracking & revenue forecasting
✅ Program & content management
✅ Bulk messaging capabilities
✅ Performance summaries & reporting
✅ Referral tracking

## 📡 API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/verify` - Verify token

### Client Routes
- `GET /api/client/profile` - Get client profile
- `PUT /api/client/profile` - Update profile
- `GET /api/client/sessions` - Get upcoming sessions
- `GET /api/client/progress` - Get progress logs
- `POST /api/client/progress` - Add progress log

### Session Routes
- `GET /api/sessions` - Get available sessions
- `GET /api/sessions/:id` - Get session details
- `POST /api/sessions/:id/request` - Request session
- `POST /api/sessions/:id/cancel` - Cancel session

### Payment Routes
- `GET /api/payments/history` - Payment history
- `POST /api/payments` - Create payment
- `POST /api/payments/:id/confirm` - Confirm offline payment
- `POST /api/payments/:id/refund` - Process refund

### Program Routes
- `GET /api/programs` - Get all programs
- `GET /api/programs/:id` - Get program details
- `POST /api/programs` - Create program (trainer only)
- `POST /api/programs/:id/enroll` - Enroll in program

### Gamification Routes
- `GET /api/gamification/achievements` - Get achievements
- `GET /api/gamification/streaks` - Get streaks
- `GET /api/gamification/leaderboard` - Get leaderboard

## 🔐 Security Features

- JWT authentication with refresh tokens
- Password hashing with bcryptjs
- GDPR-compliant data handling
- Two-factor authentication support
- Role-based access control
- Audit logging for all actions
- Encrypted storage for sensitive health data
- CORS protection

## 📊 Database Schema

### Core Tables
- **users** - All users (clients, trainers, admins)
- **client_profiles** - Client-specific data
- **trainer_profiles** - Trainer-specific data
- **sessions** - Training sessions
- **session_participants** - Client participation in sessions
- **packages** - Training packages
- **payments** - Payment records
- **programs** - Training programs
- **program_enrollment** - Client program enrollment
- **progress_logs** - Progress tracking
- **achievements** - Gamification badges
- **streaks** - Habit streaks
- **notifications** - User notifications
- **audit_logs** - Action logging

## 🧪 Testing

Run tests with:
```bash
npm test
npm run test:watch
```

## 📦 Deployment

### Backend Deployment (Heroku/AWS)

1. Set environment variables on your hosting platform
2. Connect your repository
3. Deploy with `npm start`

### Frontend Deployment (Vercel/Netlify)

1. Build: `npm run build`
2. Deploy the `build/` directory
3. Set environment variable: `REACT_APP_API_URL`

## 🔄 Real-Time Features

- WebSocket support for live calendar updates
- Real-time notifications
- Instant message delivery
- Live leaderboard updates

## 📱 Mobile App (In Progress)

React Native implementation for iOS and Android with:
- Push notifications
- Offline access to content
- Multi-device syncing
- Native performance

## 🚨 Error Handling

Standardized error responses:
```json
{
  "error": "User-friendly error message",
  "timestamp": "2026-01-29T12:00:00Z",
  "path": "/api/endpoint"
}
```

## 📝 Documentation

See `/docs` folder for:
- API documentation
- Database schema details
- Setup guides
- Architecture decisions

## 🤝 Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Submit a pull request

## 📄 License

Proprietary - All rights reserved

## 👥 Support

For issues or feature requests, contact the development team.

---

**Launch Scope (v1.0):**
✅ All client portal features
✅ Trainer dashboards and analytics
✅ Session booking and payments
✅ Progress tracking and gamification
✅ Multi-device syncing
✅ WhatsApp messaging
✅ Notification system

**Future Roadmap (v2.0+):**
- Multi-trainer/location management
- Advanced program adjustments
- Session resource management
- Timezone-aware reminders
- AI-powered coaching
- Advanced integrations

