require('dotenv').config();
const db = require('./src/db/db');

(async () => {
  try {
    console.log('\n\n========================================');
    console.log('📊 TEST USERS IN DATABASE');
    console.log('========================================\n');
    
    // Get all users
    const users = await db.query('SELECT id, email, first_name, last_name, role, created_at FROM users ORDER BY created_at DESC');
    
    console.log(`✅ Found ${users.length} users total:\n`);
    
    for (let i = 0; i < users.length; i++) {
      const user = users[i];
      console.log(`${i + 1}. ${user.email}`);
      console.log(`   Name: ${user.first_name} ${user.last_name}`);
      console.log(`   Role: ${user.role}`);
      console.log(`   ID: ${user.id}`);
      console.log(`   Created: ${user.created_at}`);
      
      // Check client profile
      const clientProfile = await db.oneOrNone(
        'SELECT id FROM client_profiles WHERE user_id = $1',
        [user.id]
      );
      if (clientProfile) {
        console.log(`   ✅ Has CLIENT PROFILE`);
      }
      
      // Check trainer profile
      const trainerProfile = await db.oneOrNone(
        'SELECT id FROM trainer_profiles WHERE user_id = $1',
        [user.id]
      );
      if (trainerProfile) {
        console.log(`   ✅ Has TRAINER PROFILE`);
      }
      
      console.log('');
    }
    
    // Summary by table
    console.log('\n========================================');
    console.log('📈 DATABASE SUMMARY');
    console.log('========================================\n');
    
    const userCount = await db.oneOrNone('SELECT COUNT(*) as count FROM users');
    const clientCount = await db.oneOrNone('SELECT COUNT(*) as count FROM client_profiles');
    const trainerCount = await db.oneOrNone('SELECT COUNT(*) as count FROM trainer_profiles');
    const sessionCount = await db.oneOrNone('SELECT COUNT(*) as count FROM sessions');
    const programCount = await db.oneOrNone('SELECT COUNT(*) as count FROM programs');
    
    console.log(`👥 USERS TABLE: ${userCount.count} records`);
    console.log(`👤 CLIENT PROFILES: ${clientCount.count} records`);
    console.log(`🏋️ TRAINER PROFILES: ${trainerCount.count} records`);
    console.log(`📅 SESSIONS: ${sessionCount.count} records`);
    console.log(`📋 PROGRAMS: ${programCount.count} records`);
    
    console.log('\n========================================\n');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
})();
