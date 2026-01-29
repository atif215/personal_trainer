# Development Setup Guide

## Prerequisites

- **Node.js:** v18+ ([download](https://nodejs.org))
- **npm:** v9+ (comes with Node.js)
- **PostgreSQL:** v12+ ([download](https://www.postgresql.org/download/))
- **Git:** Latest version ([download](https://git-scm.com))

## Initial Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd personal_trainer
```

### 2. Install Dependencies

#### Backend
```bash
cd backend
npm install
```

#### Frontend (Web)
```bash
cd frontend/web
npm install
```

### 3. Configure Environment Variables

#### Backend (.env)
```bash
cd backend
cp .env.example .env
```

Edit `.env` with your configuration:
```
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://user:password@localhost:5432/personal_trainer
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRY=7d

# Email Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password

# Stripe Configuration (optional)
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_PUBLIC_KEY=your_stripe_public_key

# AWS S3 Configuration (optional)
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_S3_BUCKET=your_bucket_name
AWS_REGION=us-east-1
```

### 4. Initialize Database

```bash
cd backend

# Create database
psql -U postgres -c "CREATE DATABASE personal_trainer;"

# Run migrations
npm run migrate

# (Optional) Seed with test data
npm run seed
```

### 5. Setup Git Hooks

Husky pre-commit hooks are automatically configured:

```bash
# If not auto-installed, run:
npm install husky --save-dev
npx husky install
```

## Running the Application

### Backend
```bash
cd backend
npm run dev
```
Server runs on `http://localhost:5000`

### Frontend
```bash
cd frontend/web
npm start
```
App runs on `http://localhost:3000`

## Available Scripts

### Backend
```bash
npm start          # Run production server
npm run dev        # Run with auto-reload (nodemon)
npm test           # Run all tests
npm run test:watch # Run tests in watch mode
npm run test:coverage # Run with coverage report
npm run lint       # Check code quality
npm run lint:fix   # Auto-fix linting issues
npm run format     # Format code with Prettier
npm run format:check # Check if code is formatted
npm run migrate    # Run database migrations
npm run seed       # Seed database with test data
```

### Frontend
```bash
npm start          # Start development server
npm run build      # Build for production
npm test           # Run all tests
npm run test:coverage # Run with coverage report
npm run eject      # Eject from Create React App (⚠️ irreversible)
npm run lint       # Check code quality
npm run lint:fix   # Auto-fix linting issues
npm run format     # Format code with Prettier
npm run format:check # Check if code is formatted
```

## Code Quality Tools

### ESLint
- Checks code quality and style consistency
- Run: `npm run lint`
- Auto-fix: `npm run lint:fix`

### Prettier
- Formats code consistently
- Run: `npm run format`
- Check: `npm run format:check`

### Jest
- Unit and integration testing
- Run: `npm test`
- With coverage: `npm run test:coverage`

### Husky
- Pre-commit hooks for code quality
- Automatically runs on `git commit`
- Check: `.husky/pre-commit`

## Git Workflow

See [GIT_WORKFLOW.md](./GIT_WORKFLOW.md) for:
- Branch naming conventions
- Commit message format
- PR process
- Deployment workflow

## Troubleshooting

### Database Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```
**Solution:** Ensure PostgreSQL is running
```bash
# macOS
brew services start postgresql

# Windows
net start PostgreSQL-x64-14

# Linux
sudo systemctl start postgresql
```

### Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::5000
```
**Solution:** Kill process on port
```bash
# Windows (PowerShell)
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# macOS/Linux
lsof -ti:5000 | xargs kill -9
```

### npm install Fails
```bash
# Clear npm cache
npm cache clean --force

# Remove node_modules and package-lock.json
rm -rf node_modules package-lock.json

# Reinstall
npm install
```

### Tests Fail
```bash
# Ensure test database exists
psql -U postgres -c "CREATE DATABASE personal_trainer_test;"

# Run tests with verbose output
npm test -- --verbose
```

## IDE Setup (VS Code)

### Recommended Extensions
- ES7+ React/Redux/React-Native snippets
- Prettier - Code formatter
- ESLint
- Thunder Client or REST Client
- PostgreSQL Client (optional)

### Settings (.vscode/settings.json)
```json
{
  "editor.formatOnSave": true,
  "[javascript]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode",
    "editor.codeActionsOnSave": {
      "source.fixAll.eslint": true
    }
  },
  "[jsx]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode",
    "editor.codeActionsOnSave": {
      "source.fixAll.eslint": true
    }
  },
  "prettier.singleQuote": true,
  "prettier.printWidth": 100
}
```

## CI/CD Pipeline

Automated checks run on:
- Push to branches
- Pull requests

See [.github/workflows/](./.github/workflows/) for details:
- `ci.yml` - Code quality, linting, testing
- `deploy.yml` - Production deployment

## Database Schema

PostgreSQL database with 15 tables:
- users
- client_profiles
- trainer_profiles
- sessions
- session_participants
- packages
- payments
- programs
- program_enrollment
- progress_logs
- achievements
- streaks
- notifications
- audit_logs
- feedback

See [docs/DATABASE.md](./docs/DATABASE.md) for schema details.

## Architecture

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for:
- System design
- API endpoints
- Authentication flow
- Data models

## Testing

### Backend Tests
- Location: `backend/src/**/*.test.js`
- Framework: Jest + Supertest
- Coverage: 70% minimum

### Frontend Tests
- Location: `frontend/web/src/**/*.test.jsx`
- Framework: Jest + React Testing Library
- Coverage: 70% minimum

## Deployment

See [docs/SETUP.md](./docs/SETUP.md) for:
- Heroku deployment
- AWS deployment
- Docker setup
- Environment configuration

## Support

For issues or questions:
1. Check [FAQ](./docs/DEVELOPMENT.md)
2. Review [API documentation](./docs/API.md)
3. Check [git workflow](./docs/GIT_WORKFLOW.md)
4. Open an issue with detailed description

