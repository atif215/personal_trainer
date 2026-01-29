require('dotenv').config();
const db = require('./src/db/db');

(async () => {
  try {
    const result = await db.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'users' ORDER BY ordinal_position");
    console.log('📋 USERS TABLE COLUMNS:');
    console.log('');
    result.forEach((row, i) => console.log(`  ${i + 1}. ${row.column_name}`));
    
    console.log('\n📋 SAMPLE USER RECORD:');
    const sample = await db.oneOrNone('SELECT * FROM users LIMIT 1');
    if (sample) {
      console.log(JSON.stringify(sample, null, 2));
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
})();
