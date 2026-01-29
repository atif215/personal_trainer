require('dotenv').config();
const db = require('./src/db/db');

(async () => {
  try {
    console.log('\n📊 CHECKING TEST USERS IN DATABASE\n');
    
    // Check users table
    console.log('1️⃣  USERS TABLE:');
    const users = await db.query('SELECT id, email, first_name, last_name, role FROM users WHERE email ILIKE \'%john%\' OR email ILIKE \'%test%\'');
    if (users.length > 0) {
      console.table(users);
    } else {
      console.log('❌ No test users found');
    }
    
    // For each user, check if they have a profile
    if (users.length > 0) {
      for (const user of users) {
        console.log(`\n2️⃣  CLIENT PROFILES for ${user.email}:`);
        const clientProfile = await db.oneOrNone(
          'SELECT id, user_id FROM client_profiles WHERE user_id = $1',
          [user.id]
        );
        if (clientProfile) {
          console.table([clientProfile]);
        } else {
          console.log('❌ No client profile found');
        }
        
        console.log(`\n3️⃣  TRAINER PROFILES for ${user.email}:`);
        const trainerProfile = await db.oneOrNone(
          'SELECT id, user_id FROM trainer_profiles WHERE user_id = $1',
          [user.id]
        );
        if (trainerProfile) {
          console.table([trainerProfile]);
        } else {
          console.log('❌ No trainer profile found');
        }
        
        console.log(`\n4️⃣  SESSIONS for ${user.email}:`);
        const sessions = await db.query(
          'SELECT id, user_id, status, scheduled_date FROM sessions WHERE user_id = $1 LIMIT 5',
          [user.id]
        );
        if (sessions.length > 0) {
          console.table(sessions);
        } else {
          console.log('❌ No sessions found');
        }
      }
    }
    
    // Summary
    console.log('\n📈 SUMMARY:');
    const userCount = await db.oneOrNone('SELECT COUNT(*) as count FROM users');
    const clientCount = await db.oneOrNone('SELECT COUNT(*) as count FROM client_profiles');
    const trainerCount = await db.oneOrNone('SELECT COUNT(*) as count FROM trainer_profiles');
    const sessionCount = await db.oneOrNone('SELECT COUNT(*) as count FROM sessions');
    
    console.log(`Total Users: ${userCount.count}`);
    console.log(`Total Client Profiles: ${clientCount.count}`);
    console.log(`Total Trainer Profiles: ${trainerCount.count}`);
    console.log(`Total Sessions: ${sessionCount.count}`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
})();
