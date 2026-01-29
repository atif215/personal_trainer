-- FitTrainer Database Setup Script
-- This script loads all migrations in the correct order
-- Load this in DBeaver in the order shown below

-- ==============================================================================
-- STEP 1: Load Core Schema
-- ==============================================================================
-- File: backend/src/db/schema.sql
-- Run this first - contains all core tables (users, sessions, programs, etc)
-- Location: Copy entire contents of backend/src/db/schema.sql here

-- ==============================================================================
-- STEP 2: Load Fitness Trackers Migration
-- ==============================================================================
-- File: backend/src/db/migrations_fitness_trackers.sql
-- Run second - adds fitness tracker integration tables
-- Location: Copy entire contents of backend/src/db/migrations_fitness_trackers.sql here

-- ==============================================================================
-- STEP 3: Load Security & Compliance Migration
-- ==============================================================================
-- File: backend/src/db/migrations_security_compliance.sql
-- Run third - adds security and encryption tables
-- Location: Copy entire contents of backend/src/db/migrations_security_compliance.sql here

-- ==============================================================================
-- STEP 4: Verify All Tables Are Created
-- ==============================================================================
-- Run this query to verify all tables exist:
SELECT 
    table_name,
    table_schema
FROM 
    information_schema.tables 
WHERE 
    table_schema = 'public'
ORDER BY 
    table_name;

-- You should see 28+ tables including:
-- Core: users, client_profiles, trainer_profiles, sessions, programs, exercises, payments, packages, etc.
-- Phase 8: tracker_connections, health_metrics
-- Phase 9: encryption_keys, two_factor_setup, audit_logs, etc.
