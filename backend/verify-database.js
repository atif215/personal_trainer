#!/usr/bin/env node

/**
 * Database Verification Script
 * Connects to PostgreSQL and verifies all migration tables exist
 * 
 * Usage: node verify-database.js
 * 
 * Environment variables:
 *   DB_HOST (default: localhost)
 *   DB_PORT (default: 5432)
 *   DB_NAME (default: personal_trainer)
 *   DB_USER (default: postgres)
 *   DB_PASSWORD (default: password)
 */

const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'personal_trainer',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
});

// Core tables that should always exist
const CORE_TABLES = [
  'users',
  'client_profiles',
  'trainer_profiles',
  'sessions',
  'programs',
  'exercises',
  'payments',
  'packages',
  'progress_logs',
  'achievements',
  'notifications',
  'habits',
  'content',
  'integrations',
  'offline_sync_queue',
];

// Phase 8: Fitness Trackers tables
const PHASE8_TABLES = [
  'tracker_connections',
  'health_metrics',
];

// Phase 9: Security & Compliance tables
const PHASE9_TABLES = [
  'encryption_keys',
  'two_factor_setup',
  'audit_logs',
];

async function verifydatabase() {
  try {
    console.log('\n🔗 Connecting to database...');
    await client.connect();
    console.log('✅ Connected successfully!\n');

    // Get all tables
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);

    const existingTables = result.rows.map(row => row.table_name);

    console.log('📊 Database Verification Report');
    console.log('═'.repeat(60));
    console.log(`\nTotal tables found: ${existingTables.length}\n`);

    // Check core tables
    console.log('📋 CORE SCHEMA (schema.sql):');
    let coreCount = 0;
    for (const table of CORE_TABLES) {
      if (existingTables.includes(table)) {
        console.log(`  ✅ ${table}`);
        coreCount++;
      } else {
        console.log(`  ❌ ${table} (MISSING)`);
      }
    }
    console.log(`  Status: ${coreCount}/${CORE_TABLES.length} tables\n`);

    // Check Phase 8 tables
    console.log('🏃 PHASE 8 - FITNESS TRACKERS (migrations_fitness_trackers.sql):');
    let phase8Count = 0;
    for (const table of PHASE8_TABLES) {
      if (existingTables.includes(table)) {
        console.log(`  ✅ ${table}`);
        phase8Count++;
      } else {
        console.log(`  ⚠️  ${table} (NOT LOADED)`);
      }
    }
    console.log(`  Status: ${phase8Count}/${PHASE8_TABLES.length} tables\n`);

    // Check Phase 9 tables
    console.log('🔒 PHASE 9 - SECURITY & COMPLIANCE (migrations_security_compliance.sql):');
    let phase9Count = 0;
    for (const table of PHASE9_TABLES) {
      if (existingTables.includes(table)) {
        console.log(`  ✅ ${table}`);
        phase9Count++;
      } else {
        console.log(`  ⚠️  ${table} (NOT LOADED)`);
      }
    }
    console.log(`  Status: ${phase9Count}/${PHASE9_TABLES.length} tables\n`);

    // Summary
    console.log('═'.repeat(60));
    console.log('\n📈 SUMMARY:');
    console.log(`  • Core tables:        ${coreCount}/${CORE_TABLES.length} ✅`);
    console.log(`  • Phase 8 tables:     ${phase8Count}/${PHASE8_TABLES.length}`);
    console.log(`  • Phase 9 tables:     ${phase9Count}/${PHASE9_TABLES.length}`);
    
    const allLoaded = 
      coreCount === CORE_TABLES.length && 
      phase8Count === PHASE8_TABLES.length && 
      phase9Count === PHASE9_TABLES.length;

    if (allLoaded) {
      console.log('\n🎉 All migrations loaded successfully!\n');
    } else if (coreCount === CORE_TABLES.length) {
      console.log('\n⚠️  Core schema loaded. Optional migrations not yet loaded.\n');
      console.log('To load Phase 8 and 9 migrations, run in DBeaver:');
      console.log('  1. Open: backend/src/db/migrations_fitness_trackers.sql');
      console.log('  2. Open: backend/src/db/migrations_security_compliance.sql\n');
    } else {
      console.log('\n❌ Core schema not loaded. Database setup incomplete.\n');
      console.log('To complete setup:');
      console.log('  1. Open DBeaver');
      console.log('  2. Create new SQL script');
      console.log('  3. Copy contents of backend/src/db/schema.sql');
      console.log('  4. Execute the script\n');
    }

    // Show all tables
    console.log('All tables in database:');
    console.log('─'.repeat(60));
    for (const table of existingTables) {
      console.log(`  • ${table}`);
    }
    console.log('');

  } catch (error) {
    console.error('\n❌ Error connecting to database:', error.message);
    console.error('\nTroubleshooting:');
    console.error('  1. Make sure PostgreSQL is running');
    console.error('  2. Check DB_HOST, DB_PORT, DB_USER, DB_PASSWORD in .env');
    console.error('  3. Create database: createdb personal_trainer');
    console.error('  4. Load schema: psql personal_trainer < backend/src/db/schema.sql\n');
  } finally {
    await client.end();
  }
}

verifydatabase();
