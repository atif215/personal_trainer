# SECURITY - FitTrainer Platform

Complete security documentation for authentication, encryption, and compliance.

---

## 🔒 Authentication & Authorization

### JWT Tokens

The platform uses **JSON Web Tokens (JWT)** for stateless authentication:

```javascript
// Token structure
{
  "header": { "alg": "HS256", "typ": "JWT" },
  "payload": {
    "user_id": 123,
    "email": "user@example.com",
    "role": "trainer|client",
    "iat": 1674518400,
    "exp": 1674604800  // 24-hour expiration
  },
  "signature": "HMACSHA256(...)"
}
```

**Key Details:**
- Generated on login
- Valid for 24 hours
- Revoked on logout
- Required for all authenticated endpoints

### TOTP 2FA (Two-Factor Authentication)

**Time-based One-Time Passwords** for enhanced security:

```bash
# User setup during login
1. Request login with email/password
2. Server validates credentials
3. Server sends TOTP challenge (QR code)
4. User scans with authenticator app (Google Authenticator, Authy, etc.)
5. User enters 6-digit code
6. Server validates TOTP code
7. JWT token issued only after TOTP verification
```

**Authenticator Apps Supported:**
- Google Authenticator
- Microsoft Authenticator
- Authy
- 1Password
- LastPass

**Implementation:**
```javascript
// Backend: speakeasy + qrcode npm packages
const token = speakeasy.generateSecret({
  name: 'FitTrainer (' + user.email + ')',
  issuer: 'FitTrainer'
});
const qrCode = qrcode.toDataURL(token.otpauth_url);

// User scans QR code and enters code
const verified = speakeasy.totp.verify({
  secret: user.totp_secret,
  encoding: 'base32',
  token: userEnteredCode,
  window: 2  // Allow ±2 time windows
});
```

---

## 🔐 Encryption

### Password Hashing

**bcrypt** with salt rounds = 12:

```javascript
// Hashing (never store plain passwords)
const hashedPassword = await bcrypt.hash(plainPassword, 12);

// Verification
const isValid = await bcrypt.compare(plainPassword, hashedPassword);
```

**Why bcrypt?**
- Automatically salts passwords
- Slow by design (resistant to brute-force)
- Industry standard since 2006
- Used by major platforms (Airbnb, Dropbox, etc.)

### Data Encryption (AES-256-GCM)

**Advanced Encryption Standard** for sensitive data at rest:

```javascript
const crypto = require('crypto');

// Encrypt sensitive data
function encrypt(plaintext, encryptionKey) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(encryptionKey), iv);
  
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag();
  
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

// Decrypt
function decrypt(ciphertext, encryptionKey) {
  const parts = ciphertext.split(':');
  const iv = Buffer.from(parts[0], 'hex');
  const authTag = Buffer.from(parts[1], 'hex');
  const encrypted = parts[2];
  
  const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(encryptionKey), iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}
```

**What's Encrypted?**
- Bank account numbers
- Payment card last 4 digits
- Social security numbers (if stored)
- API keys
- Sensitive personal data

**What's NOT Encrypted?** (but hashed/tokenized)
- Passwords (bcrypt hashed)
- Email addresses (never stored plain)
- Phone numbers (partially masked)

---

## 🛡️ API Security

### CORS (Cross-Origin Resource Sharing)

**Configure allowed domains:**

```javascript
// backend/src/middleware/cors.js
const cors = require('cors');

app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

### Rate Limiting

**Protect against brute-force attacks:**

```javascript
const rateLimit = require('express-rate-limit');

// Login attempts: 5 per 15 minutes
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many login attempts, try again later'
});

// API calls: 100 per hour
const apiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 100,
  keyGenerator: (req) => req.user?.id || req.ip
});

app.post('/api/auth/login', loginLimiter, authController.login);
app.use('/api/', apiLimiter);
```

### HTTPS/TLS

**Always use HTTPS in production:**

```bash
# Generate self-signed certificate (development only)
openssl req -x509 -newkey rsa:4096 -nodes -out cert.pem -keyout key.pem -days 365

# In production, use:
# - Let's Encrypt (free)
# - AWS Certificate Manager
# - Digicert
# - Sectigo
```

### SQL Injection Prevention

**Use parameterized queries:**

```javascript
// ❌ UNSAFE - SQL Injection vulnerable
const result = await db.query(`SELECT * FROM users WHERE email = '${email}'`);

// ✅ SAFE - Parameterized
const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
```

---

## 🔑 Key Management

### JWT Secret

**Generate strong secret:**

```bash
# Use this command
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Output: a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f
```

**Store securely:**
- ✅ Environment variable (`.env`)
- ✅ AWS Secrets Manager
- ✅ HashiCorp Vault
- ❌ Hardcoded in source
- ❌ Git repository
- ❌ Configuration files

### Encryption Keys

**Rotate encryption keys periodically:**

```javascript
// Database: `encryption_keys` table
{
  "id": 1,
  "key": "...",
  "algorithm": "aes-256-gcm",
  "created_at": "2024-01-01",
  "is_active": true,
  "rotated_at": "2024-02-15"
}
```

---

## 📋 GDPR Compliance

### Data Collection

**Consent required for:**
- ✅ Email marketing
- ✅ Analytics tracking
- ✅ Third-party integrations
- ✅ Cookies

### Data Access

Users can request and download their data:

```javascript
// GET /api/user/data-export
// Returns JSON with all user data
{
  "user": { ... },
  "sessions": [ ... ],
  "payments": [ ... ],
  "progress_logs": [ ... ]
}
```

### Data Deletion

Users can request account deletion:

```javascript
// POST /api/user/delete-account
// 1. Anonymizes personal data
// 2. Retains financial records (7 years required)
// 3. Deletes session history (optional)
// 4. Issues deletion confirmation
```

### Audit Logging

**Track all data access:**

```javascript
// audit_logs table
{
  "id": 1,
  "user_id": 123,
  "action": "access_payment_data",
  "resource": "payments",
  "resource_id": 456,
  "ip_address": "192.168.1.1",
  "timestamp": "2024-01-15T10:30:45Z",
  "details": { ... }
}
```

---

## 🚨 Security Headers

**Add these to all responses:**

```javascript
// backend/src/middleware/security-headers.js
app.use((req, res, next) => {
  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');
  
  // Prevent MIME type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');
  
  // Enable XSS protection
  res.setHeader('X-XSS-Protection', '1; mode=block');
  
  // Content Security Policy
  res.setHeader('Content-Security-Policy', "default-src 'self'");
  
  // Referrer Policy
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // HSTS (force HTTPS)
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  
  next();
});
```

---

## 🔍 Input Validation

**Always validate user input:**

```javascript
const { body, validationResult } = require('express-validator');

// Validation middleware
const validateEmail = body('email')
  .isEmail()
  .normalizeEmail()
  .custom(async (value) => {
    const user = await User.findOne({ email: value });
    if (user) throw new Error('Email already registered');
  });

const validatePassword = body('password')
  .isLength({ min: 12 })
  .matches(/[A-Z]/)      // At least one uppercase
  .matches(/[a-z]/)      // At least one lowercase
  .matches(/[0-9]/)      // At least one number
  .matches(/[!@#$%^&*]/); // At least one special character

// In routes
app.post('/api/auth/signup',
  validateEmail,
  validatePassword,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors });
    next();
  }
);
```

---

## 🧪 Security Testing

### Penetration Testing Checklist

- [ ] SQL Injection attempts
- [ ] Cross-Site Scripting (XSS)
- [ ] Cross-Site Request Forgery (CSRF)
- [ ] Broken authentication
- [ ] Sensitive data exposure
- [ ] XML External Entity (XXE)
- [ ] Broken access control
- [ ] Using components with known vulnerabilities
- [ ] Insufficient logging & monitoring
- [ ] Server-side template injection

### Run Security Tests

```bash
# Check dependencies for known vulnerabilities
npm audit

# Fix vulnerabilities
npm audit fix

# Check for hardcoded secrets
npm install -g snyk
snyk test

# OWASP dependency check
npm install --save-dev npm-check
npm-check --production
```

---

## 🚀 Security Checklist

### Before Deploying to Production

- [ ] JWT secret is strong (use generator above)
- [ ] 2FA is enabled for admin accounts
- [ ] All passwords are bcrypt hashed
- [ ] Sensitive data is AES-256 encrypted
- [ ] HTTPS is enabled
- [ ] Security headers are set
- [ ] CORS is configured correctly
- [ ] Rate limiting is active
- [ ] Input validation is enforced
- [ ] Audit logging is enabled
- [ ] Error messages don't leak sensitive info
- [ ] Dependencies are up to date
- [ ] No hardcoded secrets in code
- [ ] Environment variables are used for config
- [ ] Database backups are configured
- [ ] Monitoring & alerting is set up
- [ ] Privacy policy is published
- [ ] GDPR deletion/export is implemented

---

## 🔗 Additional Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [Express.js Security](https://expressjs.com/en/advanced/best-practice-security.html)
- [PostgreSQL Security](https://www.postgresql.org/docs/current/sql-syntax.html)
- [GDPR Compliance](https://gdpr-info.eu/)
- [Let's Encrypt (Free SSL)](https://letsencrypt.org/)

---

## 📞 Security Issues

Found a security vulnerability?

**⚠️ DO NOT** post to public issue tracker

**Instead:**
1. Email security@fittrainer.local
2. Include: description, steps to reproduce, impact
3. Allow 48 hours for response
4. Responsible disclosure period: 90 days

---

**Last Updated:** When production cleanup was completed
**Status:** ✅ Production Ready
