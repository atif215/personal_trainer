#!/usr/bin/env node

/**
 * Create Test User - Direct Database Insert
 * This script directly inserts a test user into the database
 */

const db = require('./src/db/db');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

async function createTestUser() {
  try {
    console.log('\n📝 Creating test user...\n');

    const email = 'test@example.com';
    const password = 'password123';
    const first_name = 'Test';
    const last_name = 'User';
    const role = 'client';

    // Hash password
    const password_hash = await bcrypt.hash(password, 10);
    const userId = uuidv4();

    // Check if user already exists
    const existing = await db.oneOrNone(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existing) {
      console.log('⚠️  User already exists!\n');
      console.log('📋 Login Credentials:');
      console.log(`   Email: ${email}`);
      console.log(`   Password: ${password}\n`);
      process.exit(0);
    }

    // Insert user
    await db.query(
      'INSERT INTO users (id, email, password_hash, first_name, last_name, role) VALUES ($1, $2, $3, $4, $5, $6)',
      [userId, email, password_hash, first_name, last_name, role]
    );

    // Create client profile
    await db.query(
      'INSERT INTO client_profiles (id, user_id) VALUES ($1, $2)',
      [uuidv4(), userId]
    );

    console.log('✅ Test user created successfully!\n');
    console.log('📋 Login Credentials:');
    console.log(`   Email: ${email}`);
    console.log(`   Password: ${password}`);
    console.log(`   Role: ${role}\n`);

    // Verify user was created
    const user = await db.oneOrNone(
      'SELECT id, email, first_name, last_name, role FROM users WHERE email = $1',
      [email]
    );

    console.log('✅ Verified in database:');
    console.log(`   ID: ${user.id}`);
    console.log(`   Name: ${user.first_name} ${user.last_name}\n`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating test user:', error.message);
    process.exit(1);
  }
}

createTestUser();
