require('dotenv').config();
const db = require('./src/db/db');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

(async () => {
  try {
    console.log('🔍 Checking if user exists...');
    const existing = await db.oneOrNone('SELECT id, email FROM users WHERE email = $1', ['john@example.com']);
    
    if (existing) {
      console.log('✅ User already exists:', existing.email);
      process.exit(0);
    }
    
    console.log('📝 Creating new user...');
    const userId = uuidv4();
    const passwordHash = await bcrypt.hash('password123', 10);
    
    await db.query(
      'INSERT INTO users (id, email, password_hash, first_name, last_name, role) VALUES ($1, $2, $3, $4, $5, $6)',
      [userId, 'john@example.com', passwordHash, 'John', 'Doe', 'client']
    );
    
    await db.query(
      'INSERT INTO client_profiles (id, user_id) VALUES ($1, $2)',
      [uuidv4(), userId]
    );
    
    console.log('✅ User created successfully!');
    console.log('📧 Email: john@example.com');
    console.log('🔑 Password: password123');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
})();
