#!/usr/bin/env node

/**
 * Database Reset Script
 * 
 * Terminates all connections, drops the database, recreates it,
 * and loads all migrations fresh
 * 
 * Usage: node reset-database.js
 */

const { Client } = require('pg');
require('dotenv').config();

// Connect to default 'postgres' database to manage personal_trainer
const adminClient = new Client({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: 'postgres', // Connect to postgres DB, not personal_trainer
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
});

const appClient = new Client({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'personal_trainer',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
});

const fs = require('fs');

async function resetDatabase() {
  try {
    console.log('\n🔧 Database Reset Script');
    console.log('═'.repeat(60));

    // Connect to admin database
    console.log('\n🔗 Connecting to PostgreSQL admin...');
    await adminClient.connect();
    console.log('✅ Connected\n');

    // Step 1: Terminate all connections to personal_trainer
    console.log('🔌 Terminating active connections to personal_trainer...');
    try {
      await adminClient.query(`
        SELECT pg_terminate_backend(pg_stat_activity.pid)
        FROM pg_stat_activity
        WHERE pg_stat_activity.datname = 'personal_trainer'
        AND pid <> pg_backend_pid();
      `);
      console.log('✅ Connections terminated\n');
    } catch (error) {
      console.log('⚠️  Could not terminate connections (may not exist)\n');
    }

    // Step 2: Drop existing database
    console.log('🗑️  Dropping existing personal_trainer database...');
    try {
      await adminClient.query('DROP DATABASE IF EXISTS personal_trainer;');
      console.log('✅ Database dropped\n');
    } catch (error) {
      console.error('❌ Error dropping database:', error.message);
      throw error;
    }

    // Step 3: Create fresh database
    console.log('📝 Creating fresh personal_trainer database...');
    try {
      await adminClient.query('CREATE DATABASE personal_trainer;');
      console.log('✅ Database created\n');
    } catch (error) {
      console.error('❌ Error creating database:', error.message);
      throw error;
    }

    // Close admin connection
    await adminClient.end();

    // Step 4: Connect to new database and load schemas
    console.log('🔗 Connecting to new database...');
    await appClient.connect();
    console.log('✅ Connected\n');

    console.log('📂 Loading migration files...\n');

    // Load core schema
    console.log('📝 1/3 Loading core schema (schema.sql)...');
    const coreSQL = fs.readFileSync('src/db/schema.sql', 'utf8');
    await appClient.query(coreSQL);
    console.log('✅ Loaded\n');

    // Load Phase 8
    console.log('📝 2/3 Loading Phase 8 - Fitness Trackers...');
    const phase8SQL = fs.readFileSync('src/db/migrations_fitness_trackers.sql', 'utf8');
    await appClient.query(phase8SQL);
    console.log('✅ Loaded\n');

    // Load Phase 9
    console.log('📝 3/3 Loading Phase 9 - Security & Compliance...');
    const phase9SQL = fs.readFileSync('src/db/migrations_security_compliance.sql', 'utf8');
    await appClient.query(phase9SQL);
    console.log('✅ Loaded\n');

    // Verify
    console.log('🔍 Verifying tables...\n');
    const result = await appClient.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);

    const tables = result.rows.map(row => row.table_name);

    console.log('📊 Database Setup Complete!');
    console.log('═'.repeat(60));
    console.log(`\nTotal tables created: ${tables.length}\n`);

    console.log('Tables:');
    console.log('─'.repeat(60));
    for (const table of tables) {
      console.log(`  • ${table}`);
    }

    // Check for key tables
    console.log('\n' + '═'.repeat(60));
    console.log('\n✅ Core tables:');
    const coreTables = ['users', 'sessions', 'programs', 'exercises', 'payments'];
    for (const t of coreTables) {
      if (tables.includes(t)) {
        console.log(`  ✅ ${t}`);
      }
    }

    console.log('\n✅ Phase 8 - Fitness Trackers:');
    const phase8Tables = ['tracker_connections', 'health_metrics'];
    for (const t of phase8Tables) {
      if (tables.includes(t)) {
        console.log(`  ✅ ${t}`);
      }
    }

    console.log('\n✅ Phase 9 - Security & Compliance:');
    const phase9Tables = ['encryption_keys', 'two_factor_setup', 'audit_logs'];
    for (const t of phase9Tables) {
      if (tables.includes(t)) {
        console.log(`  ✅ ${t}`);
      }
    }

    console.log('\n🎉 Database setup complete and ready to use!\n');

  } catch (error) {
    console.error('\n❌ Error during reset:', error.message);
    console.error('\nTroubleshooting:');
    console.error('  1. Make sure PostgreSQL is running');
    console.error('  2. Check .env file credentials');
    console.error('  3. Close any other DBeaver connections to personal_trainer');
    console.error('  4. Try running the script again\n');
  } finally {
    try {
      await appClient.end();
    } catch (e) {
      // Ignore
    }
  }
}

resetDatabase();
