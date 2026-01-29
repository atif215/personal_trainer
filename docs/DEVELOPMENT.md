# Development Checklist & Guidelines

## Pre-Launch Checklist

### Environment Setup
- [ ] PostgreSQL installed and running
- [ ] Node.js 16+ installed
- [ ] npm/yarn configured
- [ ] .env files created for backend and frontend
- [ ] Database created: `createdb personal_trainer`
- [ ] Schema loaded: `psql personal_trainer < schema.sql`

### Backend Setup
- [ ] `npm install` completed in `backend/`
- [ ] Port 5000 available (or configured in .env)
- [ ] Database credentials in .env correct
- [ ] `npm run dev` starts without errors
- [ ] `curl http://localhost:5000/health` returns OK

### Frontend Setup
- [ ] `npm install` completed in `frontend/web/`
- [ ] REACT_APP_API_URL configured in .env
- [ ] `npm start` opens localhost:3000
- [ ] Can create account (signup works)
- [ ] Can login (JWT token obtained)

### Feature Testing
- [ ] User can sign up as client
- [ ] User can sign up as trainer
- [ ] User can login with correct credentials
- [ ] User cannot login with wrong password
- [ ] Can navigate between pages (after login)
- [ ] Can view client dashboard (as client)
- [ ] Can view trainer dashboard (as trainer)
- [ ] Can view sessions list
- [ ] Can book a session
- [ ] Can add progress log
- [ ] Can view achievements
- [ ] Can view leaderboard

### Data Persistence
- [ ] Data survives page refresh
- [ ] Sessions appear after logout/login
- [ ] Progress logs persist
- [ ] Achievements remain after logout
- [ ] Payments recorded in database

### Error Handling
- [ ] Invalid email shows error
- [ ] Short password shows error
- [ ] Wrong login credentials show error
- [ ] API errors display user-friendly messages
- [ ] Network errors handled gracefully
- [ ] Console has no JavaScript errors

### Security
- [ ] No API keys in frontend code
- [ ] No passwords logged to console
- [ ] JWT tokens stored in localStorage
- [ ] Protected routes require authentication
- [ ] Trainer endpoints require trainer role
- [ ] Client endpoints require client role

---

## Code Quality Checklist

### React Components
- [ ] Components are functional (not class-based)
- [ ] Use hooks (useState, useEffect, useContext)
- [ ] Props are validated or typed
- [ ] No console.log in production code
- [ ] Components are reusable
- [ ] Proper key props in lists
- [ ] Error boundaries in place

### JavaScript/Node.js
- [ ] Use async/await instead of .then()
- [ ] Proper error handling (try/catch)
- [ ] No var, use const/let
- [ ] Functions are single responsibility
- [ ] Comments for complex logic
- [ ] No hardcoded values (use .env)

### CSS/Styling
- [ ] Responsive design works on mobile
- [ ] No inline styles
- [ ] Use Tailwind utilities
- [ ] Consistent spacing and sizing
- [ ] Dark mode ready (optional)
- [ ] Accessibility (alt text, ARIA labels)

### Database
- [ ] All queries use parameterized values
- [ ] No SQL injection vulnerabilities
- [ ] Proper foreign key relationships
- [ ] Indexes on frequently queried columns
- [ ] Comments explaining complex queries

---

## Performance Checklist

### Frontend
- [ ] Images optimized (compressed, right size)
- [ ] No unused dependencies
- [ ] Lazy loading for large lists
- [ ] No memory leaks (cleanup in useEffect)
- [ ] Page load time < 3 seconds
- [ ] Lighthouse score > 80

### Backend
- [ ] API response time < 200ms (average)
- [ ] Database queries optimized
- [ ] No N+1 queries
- [ ] Caching implemented (if needed)
- [ ] Connection pooling configured
- [ ] Proper logging (not too verbose)

### Database
- [ ] Indexes created for WHERE clauses
- [ ] No full table scans
- [ ] Regular maintenance run
- [ ] Backup strategy in place

---

## Security Checklist

### Authentication
- [ ] Passwords hashed with bcryptjs
- [ ] JWT secret is strong and random
- [ ] Tokens have expiration time
- [ ] Refresh token mechanism (if needed)
- [ ] No sensitive data in JWT payload

### API Security
- [ ] CORS configured correctly
- [ ] Helmet headers enabled
- [ ] Input validation on all endpoints
- [ ] Rate limiting enabled
- [ ] SQL injection protection (parameterized)
- [ ] XSS protection (HTML escaping)
- [ ] CSRF protection (if needed)

### Data Protection
- [ ] Sensitive data encrypted at rest
- [ ] HTTPS enforced in production
- [ ] Secrets not in Git
- [ ] .env files not committed
- [ ] Database backups encrypted
- [ ] Audit logs maintained

### Access Control
- [ ] Role-based access control enforced
- [ ] Users can only access their own data
- [ ] Trainer can only modify their own sessions
- [ ] Admin actions properly logged

---

## Testing Checklist

### Manual Testing
- [ ] Complete user flow: signup → book → progress → achievement
- [ ] All buttons clickable
- [ ] All forms validate
- [ ] All pages load
- [ ] All links work
- [ ] No broken images/resources

### API Testing
- [ ] Test all endpoints with Postman/Insomnia
- [ ] Verify response status codes
- [ ] Check response data structure
- [ ] Test error scenarios
- [ ] Verify pagination works
- [ ] Test sorting/filtering

### Browser Testing
- [ ] Works in Chrome
- [ ] Works in Firefox
- [ ] Works in Safari
- [ ] Responsive on mobile (375px+)
- [ ] Touch interactions work
- [ ] No console errors

### Device Testing
- [ ] Desktop (1920x1080)
- [ ] Tablet (768x1024)
- [ ] Mobile (375x667)
- [ ] Different browsers
- [ ] Different network speeds

---

## Deployment Checklist

### Pre-Deployment
- [ ] All tests passing
- [ ] No console errors
- [ ] No console.log statements
- [ ] Environment variables configured
- [ ] Database backup taken
- [ ] Code reviewed
- [ ] Security audit completed

### Backend Deployment
- [ ] NODE_ENV=production
- [ ] Database credentials set
- [ ] JWT_SECRET configured
- [ ] Secrets not in code
- [ ] Error logging configured
- [ ] Monitoring set up
- [ ] Health check endpoint working

### Frontend Deployment
- [ ] Build optimized
- [ ] REACT_APP_API_URL set correctly
- [ ] No hardcoded localhost
- [ ] Sourcemaps generated
- [ ] Service worker configured
- [ ] SEO tags added

### Post-Deployment
- [ ] Verify API is running
- [ ] Verify frontend loads
- [ ] Test login workflow
- [ ] Monitor error logs
- [ ] Check performance metrics
- [ ] Backup database

---

## Git Workflow

### Commits
- [ ] Clear, descriptive commit messages
- [ ] One logical change per commit
- [ ] Atomic commits (buildable)
- [ ] No debugging code committed

### Branches
- [ ] Create feature branch from main
- [ ] Branch name describes feature
- [ ] Keep branches up to date
- [ ] Delete merged branches

### Pull Requests
- [ ] PR description explains changes
- [ ] Related issues linked
- [ ] Tests pass
- [ ] Code reviewed
- [ ] Approved before merge

### Tags
- [ ] Tag releases: v1.0.0
- [ ] Semantic versioning
- [ ] Release notes included

---

## Documentation Checklist

### Code Documentation
- [ ] README.md updated
- [ ] API endpoints documented
- [ ] Database schema explained
- [ ] Architecture documented
- [ ] Setup guide complete
- [ ] Troubleshooting guide included

### Inline Documentation
- [ ] Complex functions commented
- [ ] Magic numbers explained
- [ ] Edge cases documented
- [ ] Dependencies listed

### User Documentation
- [ ] Getting started guide
- [ ] Feature documentation
- [ ] FAQ section
- [ ] Support contact info

---

## Monitoring & Maintenance

### Daily Tasks
- [ ] Check error logs
- [ ] Monitor API response times
- [ ] Verify backups completed
- [ ] Check database health

### Weekly Tasks
- [ ] Review performance metrics
- [ ] Check user feedback
- [ ] Update dependencies
- [ ] Review security logs

### Monthly Tasks
- [ ] Security audit
- [ ] Database optimization
- [ ] Capacity planning
- [ ] Release notes preparation

---

## Issue Tracking Template

### Bug Report
```
**Title**: Short description
**Environment**: Browser/OS/Node version
**Steps to Reproduce**: 
1. 
2. 
3. 

**Expected**: 
**Actual**: 
**Screenshots**: 
**Severity**: Critical/High/Medium/Low
```

### Feature Request
```
**Title**: Feature name
**Description**: What and why
**Acceptance Criteria**:
- [ ] 
- [ ] 

**Effort**: 1-2-3-5-8 (story points)
```

---

## Common Issues & Solutions

### Backend Won't Start
```bash
# Check if port is in use
lsof -i :5000

# Check database connection
psql -U postgres -h localhost

# Check .env file exists
ls -la backend/.env
```

### Frontend Can't Connect to API
```bash
# Verify backend is running
curl http://localhost:5000/health

# Check REACT_APP_API_URL
echo $REACT_APP_API_URL

# Check browser console for CORS errors
```

### Database Connection Failed
```bash
# Start PostgreSQL
brew services start postgresql  # macOS

# Check credentials in .env
grep DB_ backend/.env

# Test connection
psql personal_trainer
```

### Tests Failing
```bash
# Clear npm cache
npm cache clean --force

# Reinstall dependencies
rm -rf node_modules
npm install

# Run tests with verbose output
npm test -- --verbose
```

---

## Performance Optimization Tips

### Frontend
- Use React.memo for expensive components
- Implement virtual scrolling for large lists
- Lazy load routes with React.lazy
- Code splitting with dynamic imports
- Image optimization with next/image or sharp

### Backend
- Implement caching (Redis)
- Database query optimization
- Add indexes to frequently searched columns
- Use connection pooling
- Implement rate limiting

### Database
- Regular VACUUM and ANALYZE
- Monitor slow queries
- Archive old data
- Partitioning for large tables

---

## Release Process

1. **Development**
   - Create feature branch
   - Implement feature
   - Write tests
   - Code review

2. **Testing**
   - Manual testing
   - Automated tests
   - Performance testing
   - Security testing

3. **Staging**
   - Deploy to staging
   - User acceptance testing
   - Final security review
   - Performance verification

4. **Production**
   - Tag release
   - Deploy to production
   - Monitor errors
   - Collect feedback

5. **Post-Release**
   - Fix critical bugs
   - Gather user feedback
   - Plan improvements
   - Schedule next release

---

## Success Metrics

Track these metrics to measure project health:

- **Performance**
  - API response time
  - Page load time
  - Uptime percentage

- **Quality**
  - Bug count
  - Test coverage
  - Security vulnerabilities

- **Usage**
  - Daily active users
  - Feature usage
  - Error rate

- **Business**
  - Session completion rate
  - Payment success rate
  - User retention rate

---

This checklist ensures quality, security, and reliability of the Personal Trainer Platform.

