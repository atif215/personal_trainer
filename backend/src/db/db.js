const pgPromise = require('pg-promise');

const pgp = pgPromise({
  capSQL: true,
});

const connection = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'personal_trainer',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
};

const db = pgp(connection);

// Test connection
db.connect()
  .then((obj) => {
    console.log('✅ Database connection successful');
    obj.done();
  })
  .catch((error) => {
    console.error('❌ Database connection failed:', error.message);
  });

module.exports = db;
