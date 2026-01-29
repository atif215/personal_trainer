require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const WebSocket = require('ws');
const http = require('http');

// Import routes
const authRoutes = require('./routes/auth');
const clientRoutes = require('./routes/client');
const onboardingRoutes = require('./routes/onboarding');
const trainerRoutes = require('./routes/trainer');
const sessionRoutes = require('./routes/session');
const paymentRoutes = require('./routes/payment');
const programRoutes = require('./routes/program');
const packageRoutes = require('./routes/packages');
const notificationRoutes = require('./routes/notification');
const gamificationRoutes = require('./routes/gamification');
const contentRoutes = require('./routes/content');
const unlockRulesRoutes = require('./routes/unlock-rules');
const habitRoutes = require('./routes/habits');
const milestoneRoutes = require('./routes/milestones');
const analyticsRoutes = require('./routes/analytics');
const integrationsRoutes = require('./routes/integrations');
const offlineSyncRoutes = require('./routes/offline-sync');
const securityRoutes = require('./routes/security');

// Import middleware
const errorHandler = require('./middleware/errorHandler');
const { authenticate } = require('./middleware/auth');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Dashboard route
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/dashboard.html');
});

// Public routes
app.use('/api/auth', authRoutes);

// Protected routes
app.use('/api/client', authenticate, clientRoutes);
app.use('/api/onboarding', authenticate, onboardingRoutes);
app.use('/api/trainer', authenticate, trainerRoutes);
app.use('/api/sessions', authenticate, sessionRoutes);
app.use('/api/payments', authenticate, paymentRoutes);
app.use('/api/packages', authenticate, packageRoutes);
app.use('/api/programs', authenticate, programRoutes);
app.use('/api/content', authenticate, contentRoutes);
app.use('/api/unlock-rules', authenticate, unlockRulesRoutes);
app.use('/api/notifications', authenticate, notificationRoutes);
app.use('/api/gamification', authenticate, gamificationRoutes);
app.use('/api/habits', authenticate, habitRoutes);
app.use('/api/milestones', authenticate, milestoneRoutes);
app.use('/api/analytics', authenticate, analyticsRoutes);
app.use('/api/integrations', authenticate, integrationsRoutes);
app.use('/api/offline', authenticate, offlineSyncRoutes);
app.use('/api/security', authenticate, securityRoutes);

// WebSocket for real-time updates
wss.on('connection', (ws) => {
  console.log('WebSocket client connected');
  
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      // Broadcast to all clients
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify(data));
        }
      });
    } catch (error) {
      console.error('WebSocket message error:', error);
    }
  });

  ws.on('close', () => {
    console.log('WebSocket client disconnected');
  });
});

// Error handling
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
});

module.exports = app;
