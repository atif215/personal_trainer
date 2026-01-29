#!/usr/bin/env node

/**
 * Interactive Database Setup & Verification
 * 
 * This script helps you set up the FitTrainer database step by step
 * Usage: node setup-database.js
 */

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'personal_trainer',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
});

// SQL file paths
const SCHEMA_FILES = {
  core: 'src/db/schema.sql',
  phase8: 'src/db/migrations_fitness_trackers.sql',
  phase9: 'src/db/migrations_security_compliance.sql',
};

async function setupDatabase() {
  try {
    console.log('\n🔗 Connecting to database...');
    await client.connect();
    console.log('✅ Connected successfully!\n');

    // Check if tables exist
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public';
    `);

    const existingTables = result.rows.map(row => row.table_name);
    const needsSetup = existingTables.length === 0;

    console.log('📊 Current Database Status');
    console.log('═'.repeat(60));
    console.log(`Tables found: ${existingTables.length}\n`);

    if (needsSetup) {
      console.log('❌ Database is empty. Starting full setup...\n');
      await loadAllSchemas();
    } else {
      console.log('✅ Database has ' + existingTables.length + ' tables.\n');
      console.log('To reload all migrations (fresh setup), run:');
      console.log('  1. In DBeaver: Right-click database → Delete');
      console.log('  2. Create new database: CREATE DATABASE personal_trainer;');
      console.log('  3. Run this script again\n');
      await verifyTables(existingTables);
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error('\nTroubleshooting:');
    console.error('  1. Make sure PostgreSQL is running');
    console.error('  2. Check .env file for DB_HOST, DB_PORT, DB_USER, DB_PASSWORD');
    console.error('  3. Create database in DBeaver: CREATE DATABASE personal_trainer;\n');
  } finally {
    await client.end();
  }
}

async function loadAllSchemas() {
  console.log('🚀 Loading all schema files...\n');

  try {
    // Load core schema
    console.log('📝 1/3 Loading core schema (schema.sql)...');
    const coreSQL = fs.readFileSync(SCHEMA_FILES.core, 'utf8');
    await client.query(coreSQL);
    console.log('✅ Core schema loaded\n');

    // Load Phase 8
    console.log('📝 2/3 Loading Phase 8 - Fitness Trackers (migrations_fitness_trackers.sql)...');
    const phase8SQL = fs.readFileSync(SCHEMA_FILES.phase8, 'utf8');
    await client.query(phase8SQL);
    console.log('✅ Phase 8 loaded\n');

    // Load Phase 9
    console.log('📝 3/3 Loading Phase 9 - Security & Compliance (migrations_security_compliance.sql)...');
    const phase9SQL = fs.readFileSync(SCHEMA_FILES.phase9, 'utf8');
    await client.query(phase9SQL);
    console.log('✅ Phase 9 loaded\n');

    // Verify
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);

    const tables = result.rows.map(row => row.table_name);
    console.log('🎉 Setup complete! Total tables: ' + tables.length);
    console.log('\nTables created:');
    console.log('─'.repeat(60));
    for (const table of tables.sort()) {
      console.log(`  • ${table}`);
    }
    console.log('');

  } catch (error) {
    console.error('❌ Error loading schemas:', error.message);
  }
}

async function verifyTables(existingTables) {
  const CORE_TABLES = [
    'users', 'client_profiles', 'trainer_profiles', 'sessions',
    'programs', 'exercises', 'payments', 'packages',
    'progress_logs', 'achievements', 'notifications', 'habits',
    'content', 'integrations', 'offline_sync_queue',
  ];

  const PHASE8_TABLES = ['tracker_connections', 'health_metrics'];
  const PHASE9_TABLES = ['encryption_keys', 'two_factor_setup', 'audit_logs'];

  console.log('📋 Checking table completeness...\n');

  let missingCore = CORE_TABLES.filter(t => !existingTables.includes(t));
  let missingPhase8 = PHASE8_TABLES.filter(t => !existingTables.includes(t));
  let missingPhase9 = PHASE9_TABLES.filter(t => !existingTables.includes(t));

  if (missingCore.length > 0) {
    console.log('⚠️  Missing core tables:');
    for (const table of missingCore) {
      console.log(`  • ${table}`);
    }
    console.log('');
  }

  if (missingPhase8.length > 0) {
    console.log('⚠️  Missing Phase 8 tables:');
    for (const table of missingPhase8) {
      console.log(`  • ${table}`);
    }
    console.log('');
  }

  if (missingPhase9.length > 0) {
    console.log('⚠️  Missing Phase 9 tables:');
    for (const table of missingPhase9) {
      console.log(`  • ${table}`);
    }
    console.log('');
  }

  if (missingCore.length === 0 && missingPhase8.length === 0 && missingPhase9.length === 0) {
    console.log('✅ All required tables are present!\n');
  }
}

setupDatabase();
