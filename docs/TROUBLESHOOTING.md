# TROUBLESHOOTING - FitTrainer Platform

Common issues and solutions for development, testing, and production.

---

## Backend Issues

### 1. Backend Won't Start

**Error:** `Error: connect ECONNREFUSED 127.0.0.1:5432`

**Cause:** PostgreSQL is not running

**Solution:**

```bash
# macOS - Check if running
brew services list | grep postgres

# macOS - Start PostgreSQL
brew services start postgresql

# Windows - Start PostgreSQL (Admin PowerShell)
pg_ctl -D "C:\Program Files\PostgreSQL\16\data" start

# Linux - Start PostgreSQL
sudo systemctl start postgresql

# Verify it's running
pg_isready
# Output: accepting connections
```

---

### 2. Database Connection Failed

**Error:** `Error: password authentication failed for user "postgres"`

**Cause:** Wrong credentials in `.env`

**Solution:**

```bash
# 1. Check your .env file
cat .env
# Should show: DB_PASSWORD=your_password

# 2. Verify credentials work
psql -U postgres -d fittrainer_db -c "SELECT 1;"

# 3. If password is wrong, reset it
psql -U postgres -c "ALTER USER postgres WITH PASSWORD 'new_password';"

# 4. Update .env with new password
# Edit .env: DB_PASSWORD=new_password

# 5. Restart backend
npm run dev
```

---

### 3. "Port 5000 Already in Use"

**Error:** `Error: listen EADDRINUSE :::5000`

**Cause:** Another process is using port 5000

**Solution:**

```bash
# macOS/Linux - Find process using port 5000
lsof -i :5000
# Output: node    12345  user    123u  IPv6  0x123   0t0  TCP *:5000

# Kill the process
kill -9 12345

# Windows (PowerShell) - Find process
netstat -ano | findstr :5000
# Output: TCP  0.0.0.0:5000  0.0.0.0:0  LISTENING  12345

# Kill the process
Stop-Process -Id 12345 -Force

# Alternative: Use different port
PORT=5001 npm run dev
```

---

### 4. Database "fittrainer_db" Does Not Exist

**Error:** `Error: database "fittrainer_db" does not exist`

**Cause:** Database not created

**Solution:**

```bash
# Create the database
createdb fittrainer_db

# Load schema
psql fittrainer_db < backend/src/db/schema.sql

# Verify tables were created
psql fittrainer_db -c "\dt"
# Should show: users, sessions, programs, payments, etc.

# If schema loading failed, check:
cat backend/src/db/schema.sql | head -50
# Ensure file is not empty and contains CREATE TABLE statements
```

---

### 5. Module Not Found Error

**Error:** `Error: Cannot find module 'express'`

**Cause:** Dependencies not installed

**Solution:**

```bash
# Clear node_modules and reinstall
rm -rf node_modules backend/node_modules

# Reinstall dependencies
npm install
cd backend && npm install && cd ..

# Verify installation
npm list express
# Should show: express@latest

# If still fails, check npm version
npm --version
# Should be 9+

# Update npm if needed
npm install -g npm@latest
```

---

### 6. JWT_SECRET Not Set

**Error:** `Error: JWT_SECRET is required`

**Cause:** Environment variable missing

**Solution:**

```bash
# Generate a strong secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Output: a1b2c3d4e5f6g7h8...

# Add to .env
echo "JWT_SECRET=a1b2c3d4e5f6g7h8..." >> .env

# Verify it's set
cat .env | grep JWT_SECRET

# Restart backend
npm run dev
```

---

### 7. Syntax Error in Route Files

**Error:** `SyntaxError: Unexpected token ...`

**Cause:** TypeScript not compiled or syntax error

**Solution:**

```bash
# Check for syntax errors
cd backend
npm run lint

# Fix common issues
npm run lint -- --fix

# Build TypeScript (if using TS)
npm run build

# Try starting again
npm run dev

# If still failing, check the specific file
node -c src/routes/auth.js  # Check syntax
```

---

### 8. CORS Error from Frontend

**Error:** `Access to XMLHttpRequest blocked by CORS policy`

**Cause:** CORS not properly configured

**Solution:**

```bash
# Check CORS configuration in backend/src/middleware/cors.js
cat backend/src/middleware/cors.js

# Should allow frontend origin:
# origin: ['http://localhost:3000', 'https://yourdomain.com']

# If frontend is on different port, add it:
# Open backend/.env and add:
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001

# Restart backend
npm run dev
```

---

## Database Issues

### 1. Can't Connect to Database Remotely

**Error:** `Error: connect ETIMEDOUT`

**Cause:** Network/firewall blocking connection

**Solution:**

```bash
# Test local connection first
psql -U postgres -d fittrainer_db

# If local works but remote doesn't:
# 1. Check firewall
# 2. Check database host in .env is correct
# 3. Verify database is listening on correct IP

psql -h YOUR_DB_HOST -U postgres -d fittrainer_db

# For AWS RDS, verify:
# - Security group allows port 5432
# - Database endpoint is correct
# - Database is publicly accessible (if needed)
```

---

### 2. Table "users" Does Not Exist

**Error:** `Error: relation "users" does not exist`

**Cause:** Schema not loaded

**Solution:**

```bash
# Check what tables exist
psql fittrainer_db -c "\dt"

# If empty, load schema
psql fittrainer_db < backend/src/db/schema.sql

# Verify again
psql fittrainer_db -c "\dt users"
# Should show users table

# If still failing, check schema.sql content
head -100 backend/src/db/schema.sql
# Should have: CREATE TABLE users (...)
```

---

### 3. Foreign Key Constraint Violation

**Error:** `Error: insert or update on table "X" violates foreign key constraint`

**Cause:** Referenced row doesn't exist

**Solution:**

```bash
# Example: Can't create session without user
INSERT INTO sessions (trainer_id, ...) VALUES (999, ...);
-- Error: foreign key

# Fix: Create user first
INSERT INTO users (id, email, ...) VALUES (999, 'trainer@example.com', ...);

# Then create session
INSERT INTO sessions (trainer_id, ...) VALUES (999, ...);

# To check foreign keys
psql fittrainer_db -c "\d sessions"
# Look for: "trainer_id" REFERENCES users(id)
```

---

### 4. Unique Constraint Violation

**Error:** `Error: duplicate key value violates unique constraint "users_email_key"`

**Cause:** Email already exists

**Solution:**

```bash
# Check existing email
psql fittrainer_db -c "SELECT email FROM users WHERE email = 'test@example.com';"

# If exists, use different email
# Or delete the user first
psql fittrainer_db -c "DELETE FROM users WHERE email = 'test@example.com';"

# Then try again with new email
INSERT INTO users (email, ...) VALUES ('newtest@example.com', ...);
```

---

### 5. Lock Wait Timeout

**Error:** `Error: Aborting statement due to lock timeout`

**Cause:** Another query is holding a lock

**Solution:**

```bash
# Check active connections
psql fittrainer_db -c "SELECT * FROM pg_stat_activity WHERE state = 'active';"

# Kill blocking queries (if safe)
psql fittrainer_db -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'active';"

# Restart database service
sudo systemctl restart postgresql  # Linux
brew services restart postgresql   # macOS

# Wait a few seconds and try again
```

---

## Testing Issues

### 1. Tests Timeout

**Error:** `Jest did not exit one second after the test run has completed.`

**Cause:** Database connection not closed

**Solution:**

```javascript
// In test files, add:
afterAll(async () => {
  await db.pool.end();  // Close database connection
});

// Also check for open HTTP connections
afterEach(async () => {
  // Close any open requests
  await server.close();
});
```

---

### 2. Test Database Conflicts

**Error:** `Error: database "fittrainer_test" already exists`

**Cause:** Previous test didn't clean up

**Solution:**

```bash
# Drop test database
dropdb fittrainer_test

# Create fresh test database
createdb fittrainer_test
psql fittrainer_test < backend/src/db/schema.sql

# Run tests
npm test
```

---

### 3. Tests Can't Find Module

**Error:** `Cannot find module '../src/services/userService'`

**Cause:** Incorrect import path

**Solution:**

```bash
# Check actual file path
find backend -name "userService*"

# Update test import to match:
// Wrong:
const userService = require('../src/services/user-service');

// Right:
const userService = require('../src/services/userService');

# Also ensure:
# - File exists
# - Path is relative to test file location
# - No typos
```

---

## API Issues

### 1. Endpoint Returns 404

**Error:** `Error: 404 Not Found`

**Cause:** Route not defined or wrong URL

**Solution:**

```bash
# Check defined routes
grep -r "app.post\|app.get\|app.put\|app.delete" backend/src/routes/

# Verify URL matches exactly:
# Server expects: /api/auth/login
# You're calling: /api/auth/login/ (with trailing slash)

# Remove trailing slash and retry
curl http://localhost:5000/api/auth/login  # ✓ Correct
curl http://localhost:5000/api/auth/login/ # ✗ Wrong

# If route exists but still 404:
# Check middleware order - auth middleware might block it
```

---

### 2. Authentication Fails (401 Unauthorized)

**Error:** `Error: 401 Unauthorized`

**Cause:** Missing or invalid token

**Solution:**

```bash
# Make sure you're sending Authorization header:
curl http://localhost:5000/api/user/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Get a valid token first:
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password"}'

# Response includes: {"access_token": "eyJhbGc..."}

# Use that token:
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password"}' | jq -r '.access_token')

curl http://localhost:5000/api/user/profile \
  -H "Authorization: Bearer $TOKEN"
```

---

### 3. Request Returns 500 Error

**Error:** `Error: 500 Internal Server Error`

**Cause:** Server error (check logs)

**Solution:**

```bash
# Check backend logs
npm run dev
# Look for error messages

# Check specific endpoint error
curl -v http://localhost:5000/api/endpoint 2>&1 | grep -A 10 "error"

# Common causes:
# 1. Database query failed
# 2. Null pointer exception
# 3. Unhandled promise rejection
# 4. Missing error handler

# Enable detailed logging
DEBUG=* npm run dev

# Check request/response
curl -v -X POST http://localhost:5000/api/endpoint \
  -H "Content-Type: application/json" \
  -d '{...}'
```

---

### 4. Request Timeout

**Error:** `Error: request timeout`

**Cause:** Server too slow to respond

**Solution:**

```bash
# Check if server is running
curl http://localhost:5000/health

# If not responding:
# 1. Check if process exists
ps aux | grep node

# 2. Start it
npm run dev

# 3. Check for slow queries
# Monitor database performance:
psql fittrainer_db -c "\timing on"
# Run query and check timing

# 4. Add indexes if needed
psql fittrainer_db < backend/src/db/migrations/add-indexes.sql
```

---

## Deployment Issues

### 1. Container Won't Start on AWS

**Error:** `Task failed to start` (in ECS console)

**Solution:**

```bash
# Check CloudWatch logs
aws logs tail /ecs/fittrainer-api --follow

# Common issues:
# 1. Wrong environment variables
aws ecs describe-task-definition --task-definition fittrainer-api:1 \
  | jq '.taskDefinition.containerDefinitions[0].environment'

# 2. Port already in use
# 3. Database unreachable
# 4. Wrong image URI

# Redeploy with logging enabled
aws ecs update-service \
  --cluster fittrainer \
  --service fittrainer-api \
  --force-new-deployment
```

---

### 2. Database Connection from ECS

**Error:** `Error: getaddrinfo ENOTFOUND fittrainer-db.xxxxx.rds.amazonaws.com`

**Solution:**

```bash
# 1. Verify RDS endpoint
aws rds describe-db-instances \
  --db-instance-identifier fittrainer-db \
  --query 'DBInstances[0].Endpoint.Address'

# 2. Check RDS is available
psql -h fittrainer-db.xxxxx.rds.amazonaws.com -U postgres

# 3. Verify ECS task has network access
# - Check VPC/subnets
# - Check security groups allow outbound 5432
aws ec2 describe-security-groups --group-ids sg-xxxxx

# 4. Update task with correct endpoint
aws ecs update-service \
  --cluster fittrainer \
  --service fittrainer-api \
  --force-new-deployment
```

---

### 3. SSL Certificate Issues

**Error:** `ERR_SSL_PROTOCOL_ERROR` or `SSL_ERROR_HANDSHAKE_FAILURE_ALERT`

**Solution:**

```bash
# Verify certificate is installed
aws elbv2 describe-listeners --load-balancer-arn arn:aws:... \
  --query 'Listeners[?Port==`443`].Certificates'

# Check certificate validity
openssl s_client -connect yourdomain.com:443

# If expired, renew:
# 1. Request new certificate in ACM
# 2. Validate domain ownership
# 3. Update listener with new certificate

# If self-signed, update ECS to allow insecure
NODE_ENV=development npm run dev  # Use HTTP instead
```

---

## Performance Issues

### 1. High CPU Usage

**Cause:** Inefficient code or too many connections

**Solution:**

```bash
# Monitor CPU
aws cloudwatch get-metric-statistics \
  --namespace AWS/ECS \
  --metric-name CPUUtilization \
  --start-time 2024-01-15T10:00:00Z \
  --end-time 2024-01-15T11:00:00Z \
  --period 60 \
  --statistics Average

# Fix:
# 1. Add database indexes
# 2. Cache frequently used queries
# 3. Optimize slow queries
# 4. Scale horizontally (add more instances)
```

---

### 2. High Memory Usage

**Cause:** Memory leak or large data operations

**Solution:**

```bash
# Monitor memory
aws cloudwatch get-metric-statistics \
  --namespace AWS/ECS \
  --metric-name MemoryUtilization \
  --start-time 2024-01-15T10:00:00Z \
  --end-time 2024-01-15T11:00:00Z \
  --period 60 \
  --statistics Average

# Fix:
# 1. Use streaming for large responses
# 2. Implement pagination
# 3. Check for circular references
# 4. Use memory profiler:

node --inspect src/index.js
# Open chrome://inspect in Chrome
```

---

### 3. Slow Queries

**Cause:** Missing indexes or N+1 queries

**Solution:**

```bash
# Enable slow query log
psql fittrainer_db -c "ALTER SYSTEM SET log_min_duration_statement = 1000;"
sudo systemctl restart postgresql

# Check slow queries
psql fittrainer_db -c "SELECT * FROM pg_stat_statements ORDER BY mean_time DESC LIMIT 10;"

# Add missing indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_sessions_trainer_id ON sessions(trainer_id);

# Optimize query (example)
-- Before: N+1 queries
SELECT * FROM sessions;
-- Then loop and query user for each

-- After: Single query with join
SELECT s.*, u.* FROM sessions s JOIN users u ON s.trainer_id = u.id;
```

---

## 📞 Getting Help

If you can't find the solution here:

1. **Check logs first**
   - Backend: Terminal output from `npm run dev`
   - Database: `psql` messages
   - Tests: Jest output

2. **Google the error message**
   - Include the exact error text
   - Add technology name (PostgreSQL, Node.js, etc.)

3. **Stack Overflow**
   - Tag: `node.js`, `postgresql`, `express`
   - Include minimal reproducible example

4. **GitHub Issues**
   - Search existing issues
   - Create new issue with details

5. **Team**
   - Ask in Slack/Discord
   - Schedule debugging session

---

**Last Updated:** When production cleanup was completed  
**Status:** ✅ Production Ready
