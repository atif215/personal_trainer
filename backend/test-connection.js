require('dotenv').config();
const db = require('./src/db/db');

(async () => {
  try {
    console.log('\n🔌 Testing database connection...\n');
    
    const result = await db.oneOrNone('SELECT 1 as status');
    console.log('✅ Connection successful!');
    
    // Get database info
    const dbInfo = await db.oneOrNone('SELECT current_database() as db, current_user as user');
    console.log('📊 Database:', dbInfo.db);
    console.log('👤 User:', dbInfo.user);
    
    // Count tables
    const tableCount = await db.oneOrNone("SELECT COUNT(*) as count FROM information_schema.tables WHERE table_schema = 'public'");
    console.log('📋 Tables:', tableCount.count);
    
    // Count users
    const userCount = await db.oneOrNone('SELECT COUNT(*) as count FROM users');
    console.log('👥 Users:', userCount.count);
    
    console.log('\n✅ All systems operational!\n');
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Connection failed:', error.message, '\n');
    process.exit(1);
  }
})();
