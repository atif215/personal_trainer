const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const db = require('../db/db');
const { v4: uuidv4 } = require('uuid');

// Sign up
router.post(
  '/signup',
  [
    body('email').isEmail(),
    body('password').isLength({ min: 8 }),
    body('first_name').notEmpty(),
    body('last_name').notEmpty(),
    body('role').isIn(['client', 'trainer']),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password, first_name, last_name, role } = req.body;

      // Check if user exists
      const existingUser = await db.oneOrNone('SELECT id FROM users WHERE email = $1', [email]);
      if (existingUser) {
        return res.status(400).json({ error: 'Email already registered' });
      }

      // Hash password
      const password_hash = await bcrypt.hash(password, 10);
      const userId = uuidv4();

      // Create user
      await db.query(
        'INSERT INTO users (id, email, password_hash, first_name, last_name, role) VALUES ($1, $2, $3, $4, $5, $6)',
        [userId, email, password_hash, first_name, last_name, role]
      );

      // Create profile based on role
      if (role === 'client') {
        await db.query(
          'INSERT INTO client_profiles (id, user_id) VALUES ($1, $2)',
          [uuidv4(), userId]
        );
      } else if (role === 'trainer') {
        await db.query(
          'INSERT INTO trainer_profiles (id, user_id) VALUES ($1, $2)',
          [uuidv4(), userId]
        );
      }

      // Generate token
      const token = jwt.sign(
        { userId, role, email },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: process.env.JWT_EXPIRATION || '7d' }
      );

      res.status(201).json({
        message: 'User created successfully',
        token,
        user: { 
          id: userId,
          userId, 
          email, 
          first_name,
          last_name,
          role 
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// Login
router.post(
  '/login',
  [
    body('email').isEmail(),
    body('password').notEmpty(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password } = req.body;

      const user = await db.oneOrNone(
        'SELECT id, email, password_hash, role FROM users WHERE email = $1',
        [email]
      );

      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password_hash);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      // Fetch full user data
      const fullUser = await db.oneOrNone(
        'SELECT id, email, first_name, last_name, role FROM users WHERE id = $1',
        [user.id]
      );

      const token = jwt.sign(
        { userId: user.id, role: user.role, email: user.email },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: process.env.JWT_EXPIRATION || '7d' }
      );

      res.json({
        message: 'Login successful',
        token,
        user: { 
          id: fullUser.id,
          userId: fullUser.id,
          email: fullUser.email, 
          first_name: fullUser.first_name,
          last_name: fullUser.last_name,
          role: fullUser.role 
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// Verify token
router.get('/verify', (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    res.json({ valid: true, user: decoded });
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

module.exports = router;
