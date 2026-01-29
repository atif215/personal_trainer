╔══════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║           🐘 DBEAVER DATABASE SETUP - QUICK GUIDE                            ║
║                                                                              ║
║                   For Personal Trainer Application                          ║
║                                                                              ║
╚══════════════════════════════════════════════════════════════════════════════╝

STEP 1: OPEN DBEAVER
═══════════════════════════════════════════════════════════════════════════════

1. Launch DBeaver
2. Look for your existing database connection
3. If you see "postgres" or "PostgreSQL" connection, right-click it
4. Select "Connect" to ensure it's active


STEP 2: CREATE DATABASE
═══════════════════════════════════════════════════════════════════════════════

Option A: Using DBeaver GUI
───────────────────────────
1. In DBeaver, right-click on "Databases" (under your connection)
2. Select "New Database..."
3. Name: personal_trainer
4. Click "Finish"

Option B: Using SQL Script
──────────────────────────
1. In DBeaver, open "SQL Editor" (File → New → SQL Script)
2. Paste this:
   
   CREATE DATABASE personal_trainer;

3. Press Ctrl+Enter or click Execute


STEP 3: CREATE TABLES
═══════════════════════════════════════════════════════════════════════════════

1. In DBeaver, expand your new "personal_trainer" database
2. Go to File → Open File
3. Navigate to: C:\Users\atif2\Projects\personal_trainer\backend\src\db\schema.sql
4. Open the schema.sql file (it will open in SQL Editor)
5. Select ALL (Ctrl+A)
6. Execute (Ctrl+Enter)
7. Wait for all tables to be created (should see messages in bottom panel)


STEP 4: VERIFY TABLES WERE CREATED
═══════════════════════════════════════════════════════════════════════════════

1. In DBeaver, expand personal_trainer database
2. Expand "Tables" folder
3. You should see these tables (17 total):

   ✅ users
   ✅ programs
   ✅ sessions
   ✅ payments
   ✅ packages
   ✅ content
   ✅ habits
   ✅ milestones
   ✅ notifications
   ✅ achievements
   ✅ analytics_snapshots
   ✅ session_metrics
   ✅ program_progression
   ✅ reports
   ✅ report_templates
   ✅ unlock_rules
   ✅ gamification_events

If all 17 show up: ✅ Database is ready!


STEP 5: VERIFY CONNECTION IN APPLICATION
═══════════════════════════════════════════════════════════════════════════════

Check file: C:\Users\atif2\Projects\personal_trainer\backend\.env

Verify these match your DBeaver connection:

DB_HOST=localhost        (or IP if DB is remote)
DB_PORT=5432            (default PostgreSQL port)
DB_NAME=personal_trainer (database name we just created)
DB_USER=postgres        (or your username)
DB_PASSWORD=password    (or your actual password)

If using different credentials, update the .env file


STEP 6: TEST THE BACKEND SERVER
═══════════════════════════════════════════════════════════════════════════════

1. Open PowerShell
2. Run:
   cd C:\Users\atif2\Projects\personal_trainer\backend
   node src/index.js

3. You should see:
   ✅ Database connection successful
   🚀 Server running on port 5000

If you see this, database is working! Press Ctrl+C to stop.


STEP 7: START THE APPLICATION
═══════════════════════════════════════════════════════════════════════════════

Terminal 1 (Backend):
   cd C:\Users\atif2\Projects\personal_trainer\backend
   node src/index.js
   
   Should show: ✅ Server running on port 5000

Terminal 2 (Frontend):
   cd C:\Users\atif2\Projects\personal_trainer\frontend\web
   npm start
   
   Should show: Compiled successfully
   Browser opens: http://localhost:3000


QUICK CHECKLIST
═══════════════════════════════════════════════════════════════════════════════

☐ DBeaver open and connected
☐ Database "personal_trainer" created
☐ schema.sql executed (17 tables created)
☐ All 17 tables visible in DBeaver
☐ .env file updated with correct credentials
☐ Backend server started successfully
☐ Frontend server started successfully
☐ Browser shows http://localhost:3000


TROUBLESHOOTING
═══════════════════════════════════════════════════════════════════════════════

Problem: "Connection refused" when starting backend
Solution: Check DBeaver can connect. Get credentials from DBeaver and update .env

Problem: "Database does not exist"
Solution: Verify you created database named "personal_trainer" (not "personaltrainer")

Problem: "Tables not created"
Solution: Re-run schema.sql. Check for errors in output panel.

Problem: "Cannot find module 'typescript'"
Solution: In frontend/web folder, run: npm install

Problem: Port 3000 already in use
Solution: Close other React servers or use: PORT=3001 npm start


═══════════════════════════════════════════════════════════════════════════════


GETTING "NO ACTIVE CONNECTION" ERROR?
═══════════════════════════════════════════════════════════════════════════════

This means DBeaver is disconnected from the database.

FIX 1: Activate the Connection
───────────────────────────────
1. In DBeaver left panel, find your PostgreSQL connection
2. Right-click it
3. Click "Connect"
4. Enter password when prompted
5. Wait for green checkmark to appear

FIX 2: Verify Connection Properties
────────────────────────────────────
1. Right-click connection → "Properties"
2. Check Server Host (usually localhost)
3. Check Port (usually 5432)
4. Check User name (usually postgres)
5. Click "Test Connection..."
6. Should show "Connected successfully"

FIX 3: If Still Not Connected
──────────────────────────────
Check if PostgreSQL service is running:

Windows PowerShell (as Admin):
  Get-Service postgres* | Select-Object Name, Status
  
Should show:
  Name     Status
  ----     ------
  postgres Running

If NOT running:
  Get-Service postgres* | Start-Service
  Then try connecting again in DBeaver


AFTER CONNECTION IS ACTIVE:
═══════════════════════════════════════════════════════════════════════════════

1. Verify database exists:
   - Expand "Databases" in DBeaver
   - Look for "personal_trainer"

2. If not there, create it:
   - Right-click "Databases"
   - New Database → Name: personal_trainer → Finish

3. Re-import schema.sql:
   - Right-click personal_trainer → SQL Editor → New SQL Script
   - Click "Open File" → select schema.sql
   - Ctrl+A, then Ctrl+Enter to execute

4. Verify 17 tables were created:
   - Expand personal_trainer → Tables
   - Should see all 17 tables


THEN UPDATE .env AND START BACKEND
═══════════════════════════════════════════════════════════════════════════════

Get credentials from DBeaver connection properties:
  DB_HOST=...
  DB_PORT=...
  DB_USER=...
  DB_PASSWORD=...

Edit: C:\Users\atif2\Projects\personal_trainer\backend\.env

Update with your DBeaver credentials.

Then:
  cd C:\Users\atif2\Projects\personal_trainer\backend
  node src/index.js

Should show: ✅ Server running on port 5000

═══════════════════════════════════════════════════════════════════════════════
