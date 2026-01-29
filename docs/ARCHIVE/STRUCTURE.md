# Mono-repo Root Configuration

Root project configuration and shared documentation.

## Project Structure

```
personal_trainer/
├── backend/                    # Node.js/Express API
│   ├── src/
│   ├── package.json
│   ├── tsconfig.json
│   ├── .eslintrc.json
│   ├── .prettierrc.json
│   ├── jest.config.js
│   └── .env.example
│
├── frontend/
│   ├── web/                   # React web application
│   │   ├── src/
│   │   ├── public/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── .eslintrc.json
│   │   ├── .prettierrc.json
│   │   └── tailwind.config.js
│   │
│   └── mobile/               # React Native mobile app
│       ├── src/
│       ├── ios/
│       ├── android/
│       ├── package.json
│       ├── tsconfig.json
│       ├── .eslintrc.json
│       └── .prettierrc.json
│
├── docs/                      # Documentation
│   ├── API.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── DEVELOPMENT.md
│   ├── GIT_WORKFLOW.md
│   └── ...
│
├── .github/
│   └── workflows/            # CI/CD pipelines
│       ├── ci.yml
│       └── deploy.yml
│
├── .husky/                   # Git hooks
│   └── pre-commit
│
├── Configuration Files
├── .gitignore
├── .gitattributes
├── .editorconfig
├── .env.example
└── README.md
```

## Setup Instructions

See [DEVELOPMENT_SETUP.md](./DEVELOPMENT_SETUP.md) for complete setup guide.

### Quick Start

```bash
# Clone repository
git clone <repo-url>
cd personal_trainer

# Install backend
cd backend && npm install && cd ..

# Install frontend
cd frontend/web && npm install && cd ../..

# Setup environment
cd backend && cp .env.example .env && cd ..

# Initialize database
cd backend && npm run migrate && cd ..

# Run development servers
# Terminal 1: Backend
cd backend && npm run dev

# Terminal 2: Frontend
cd frontend/web && npm start
```

## Available Scripts

### Root Level
- Global setup: See individual package.json files

### Backend (`backend/`)
```bash
npm run dev              # Development server
npm run start            # Production server
npm test                 # Run tests
npm run lint             # Check code quality
npm run lint:fix         # Fix linting issues
npm run format           # Format code
npm run migrate          # Run migrations
npm run seed             # Seed database
```

### Frontend Web (`frontend/web/`)
```bash
npm start                # Development server
npm run build            # Build for production
npm test                 # Run tests
npm run lint             # Check code quality
npm run lint:fix         # Fix linting issues
npm run format           # Format code
```

### Frontend Mobile (`frontend/mobile/`)
```bash
npm start                # Metro bundler
npm run android          # Run on Android
npm run ios              # Run on iOS
npm run build:android    # Build APK
npm run build:ios        # Build IPA
npm test                 # Run tests
npm run lint             # Check code quality
```

## Code Quality Tools

### ESLint
- **Purpose:** Code quality and consistency
- **Config:** `.eslintrc.json` in each package
- **Run:** `npm run lint`

### Prettier
- **Purpose:** Code formatting
- **Config:** `.prettierrc.json` in each package
- **Run:** `npm run format`

### Jest
- **Purpose:** Unit and integration testing
- **Config:** `jest.config.js` in backend
- **Run:** `npm test`

### Husky
- **Purpose:** Git hooks for code quality
- **Hooks:** `.husky/pre-commit`
- **Runs:** Automatically on `git commit`

## Git Workflow

See [docs/GIT_WORKFLOW.md](./docs/GIT_WORKFLOW.md) for:
- Branch naming conventions
- Commit message format
- PR requirements
- Deployment process

## CI/CD Pipeline

Automated checks on every push and PR:
- **Code Quality:** ESLint checks
- **Formatting:** Prettier verification
- **Testing:** Jest unit tests
- **Build:** Compilation verification

See [.github/workflows/](./.github/workflows/) for pipeline configuration.

## Documentation

- [API Documentation](./docs/API.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [Database Schema](./docs/DATABASE.md)
- [Development Guide](./docs/DEVELOPMENT.md)
- [Git Workflow](./docs/GIT_WORKFLOW.md)
- [Setup Instructions](./DEVELOPMENT_SETUP.md)

## Requirements

- **Node.js:** 18.0.0 or higher
- **npm:** 9.0.0 or higher
- **PostgreSQL:** 12 or higher
- **Git:** Latest version

## Environment Configuration

Each package has an `.env.example` file. Copy to `.env` and configure:

### Backend
```bash
cd backend
cp .env.example .env
# Edit .env with your configuration
```

## IDE Recommendations

- **VS Code** with extensions:
  - ESLint
  - Prettier
  - ES7+ React/Redux/React-Native snippets
  - Thunder Client (REST testing)

## Support & Troubleshooting

See [DEVELOPMENT_SETUP.md](./DEVELOPMENT_SETUP.md#troubleshooting) for:
- Database connection issues
- Port conflicts
- npm installation problems
- Test failures

## License

[Add your license here]

## Contributing

1. Create feature branch: `git checkout -b feature/your-feature`
2. Make changes and commit: `git commit -m "feat: description"`
3. Push: `git push origin feature/your-feature`
4. Open Pull Request

See [Git Workflow](./docs/GIT_WORKFLOW.md) for detailed guidelines.
