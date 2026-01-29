╔══════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║              🐘 POSTGRESQL SETUP QUICK START                                 ║
║                                                                              ║
║                     For Personal Trainer App                                ║
║                                                                              ║
╚══════════════════════════════════════════════════════════════════════════════╝

INSTALLATION (Choose One):

╭─ OPTION 1: Windows Installer (Easiest) ────────────────────────────────────╮
│                                                                             │
│ 1. Go to: https://www.postgresql.org/download/windows/                    │
│ 2. Click "Download the installer"                                         │
│ 3. Download PostgreSQL 15 or 16 (latest)                                  │
│ 4. Run installer and follow these EXACT settings:                         │
│                                                                             │
│    Installation Directory: C:\Program Files\PostgreSQL\16                 │
│    Super user: postgres                                                    │
│    Password:   password (or your choice)                                  │
│    Port:       5432 (default)                                             │
│    Locale:     [Your Locale]                                              │
│                                                                             │
│ 5. Check "Launch Stack Builder at exit" (optional)                        │
│ 6. Click Finish                                                            │
│ 7. PostgreSQL automatically starts as Windows Service                     │
│                                                                             │
╰─────────────────────────────────────────────────────────────────────────────╯

╭─ OPTION 2: Windows Subsystem for Linux (WSL) ──────────────────────────────╮
│                                                                             │
│ 1. Open PowerShell (run as admin)                                         │
│ 2. Enable WSL:                                                             │
│    wsl --install                                                           │
│ 3. Restart computer                                                        │
│ 4. Open Ubuntu terminal                                                    │
│ 5. Run:                                                                    │
│    sudo apt update                                                         │
│    sudo apt install postgresql postgresql-contrib                         │
│    sudo service postgresql start                                           │
│                                                                             │
╰─────────────────────────────────────────────────────────────────────────────╯

VERIFY INSTALLATION:

Open PowerShell and run:
  psql --version

You should see something like:
  psql (PostgreSQL) 16.0

If not found, add to PATH:
  PowerShell (as admin):
  [System.Environment]::SetEnvironmentVariable(
    "PATH",
    "$([System.Environment]::GetEnvironmentVariable('PATH', 'Machine'));C:\Program Files\PostgreSQL\16\bin",
    "Machine"
  )
  Close and reopen PowerShell

═══════════════════════════════════════════════════════════════════════════════

CREATE DATABASE:

1. Open PowerShell (NOT as admin)

2. Connect to PostgreSQL:
   psql -U postgres -h localhost
   
   When prompted for password, enter: password

3. You should see:
   postgres=#

4. Create the database. Copy and paste this entire block:

   CREATE DATABASE personal_trainer;
   \c personal_trainer
   \i 'C:/Users/atif2/Projects/personal_trainer/backend/src/db/schema.sql'
   \q

5. Verify creation by running:
   psql -U postgres -h localhost personal_trainer -c "SELECT version();"
   
   You should see PostgreSQL version information.

═══════════════════════════════════════════════════════════════════════════════

VERIFY DATABASE CONTENTS:

1. Connect to the database:
   psql -U postgres -h localhost personal_trainer

2. List tables:
   \dt

   You should see:
   public | users
   public | programs
   public | sessions
   ... (and 14 more tables)

3. Check one table:
   SELECT COUNT(*) FROM users;

   Should return:
   count
   -------
       0

4. Exit:
   \q

═══════════════════════════════════════════════════════════════════════════════

COMMON ISSUES & SOLUTIONS:

Issue 1: "psql: could not translate host name "localhost" to address"
Solution:
  Try connecting to 127.0.0.1 instead:
  psql -U postgres -h 127.0.0.1

Issue 2: "password authentication failed"
Solution:
  1. Check you're using the password you set during install
  2. If forgot password, reinstall PostgreSQL
  3. Update backend/.env with correct password:
     DB_PASSWORD=your_actual_password

Issue 3: "database "personal_trainer" does not exist"
Solution:
  Run the CREATE DATABASE command again (see above)

Issue 4: "could not open file schema.sql"
Solution:
  Make sure path uses forward slashes (/) not backslashes
  Or use Windows path with escaping:
  \i 'C:\\Users\\atif2\\Projects\\personal_trainer\\backend\\src\\db\\schema.sql'

Issue 5: PostgreSQL service not running
Solution (Windows):
  PowerShell (as Admin):
  Get-Service postgres* | Start-Service
  
  Verify:
  Get-Service postgres* | Select-Object Name, Status
  
  Should show "Running"

═══════════════════════════════════════════════════════════════════════════════

AFTER DATABASE IS SET UP:

1. Update backend/.env if needed:
   DB_PASSWORD=password (or your chosen password)

2. Run tests again:
   cd C:\Users\atif2\Projects\personal_trainer\backend
   npm test

3. Expected result:
   Test Suites: 15 passed (or mostly passed)
   Tests: 324+ passed (instead of 141)

4. Then start servers:
   Terminal 1: npm run dev
   Terminal 2: cd ../frontend/web && npm start

═══════════════════════════════════════════════════════════════════════════════

KEEP POSTGRESQL RUNNING:

For Windows:
  PostgreSQL runs automatically as a service. No action needed.
  To manually control:
  PowerShell (as Admin):
  Get-Service postgres* | Stop-Service    # Stop
  Get-Service postgres* | Start-Service   # Start

For WSL:
  Ubuntu terminal:
  sudo service postgresql start           # Start
  sudo service postgresql stop            # Stop
  sudo service postgresql status          # Check status

═══════════════════════════════════════════════════════════════════════════════

Need Help?

PostgreSQL documentation: https://www.postgresql.org/docs/
psql commands reference: https://www.postgresql.org/docs/current/app-psql.html
Windows specific help: https://www.postgresql.org/download/windows/

═══════════════════════════════════════════════════════════════════════════════
