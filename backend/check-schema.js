require('dotenv').config();
const db = require('./src/db/db');

(async () => {
  try {
    const result = await db.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'sessions' ORDER BY ordinal_position");
    console.log('📋 SESSIONS TABLE COLUMNS:');
    result.forEach(row => console.log('  -', row.column_name));
    
    console.log('\n📋 SAMPLE SESSION:');
    const sample = await db.oneOrNone('SELECT * FROM sessions LIMIT 1');
    if (sample) {
      console.log(sample);
    } else {
      console.log('❌ No sessions in database');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
})();
