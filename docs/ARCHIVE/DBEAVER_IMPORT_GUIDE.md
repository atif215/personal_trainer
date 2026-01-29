╔══════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║      ✅ CONNECTION ACTIVE - HOW TO IMPORT SCHEMA.SQL PROPERLY                ║
║                                                                              ║
╚══════════════════════════════════════════════════════════════════════════════╝

STEP 1: MAKE SURE YOU'RE IN THE RIGHT DATABASE
═══════════════════════════════════════════════════════════════════════════════

The issue: Query runs on "postgres" database instead of "personal_trainer"

FIX:

In DBeaver, look at the TOP of the SQL editor:

┌─────────────────────────────────────────┐
│ [Dropdown showing current database]     │
│ ← Change this to "personal_trainer"    │
└─────────────────────────────────────────┘

DO THIS:
1. Open SQL Editor
2. Look for dropdown at TOP showing database name
3. Click it
4. Select "personal_trainer" from list
5. Now run the query


STEP 2: IMPORT SCHEMA.SQL THE RIGHT WAY
═══════════════════════════════════════════════════════════════════════════════

Method A: Using File Open
─────────────────────────
1. Make sure you're in "personal_trainer" database (Step 1)
2. Right-click your connection in left panel
3. Click "SQL Editor" → "Open SQL Script..."
4. Navigate to: C:\Users\atif2\Projects\personal_trainer\backend\src\db\schema.sql
5. Click Open
6. You'll see the SQL code in editor
7. Press Ctrl+A (select all)
8. Press Ctrl+Enter (execute)
9. Wait for completion message at bottom

Method B: Using Drag & Drop
───────────────────────────
1. In Windows Explorer, navigate to: C:\Users\atif2\Projects\personal_trainer\backend\src\db\
2. Find schema.sql
3. Drag it into DBeaver SQL Editor
4. Make sure database is "personal_trainer" (Step 1)
5. Press Ctrl+Enter to execute


STEP 3: WATCH THE OUTPUT
═══════════════════════════════════════════════════════════════════════════════

At the BOTTOM of DBeaver, you should see a panel showing:

✅ If successful:
   "Execution finished successfully with no result"
   (This is GOOD - it means tables were created)

❌ If error:
   You'll see red error message
   Read the error carefully
   Common errors:
   • "relation already exists" - tables already created (OK)
   • "permission denied" - user can't create tables
   • "syntax error" - problem in schema.sql


STEP 4: VERIFY TABLES WERE CREATED
═══════════════════════════════════════════════════════════════════════════════

In DBeaver left panel:

1. Click on "personal_trainer" database
2. Press F5 to refresh (or right-click → Refresh)
3. Expand "Tables" folder
4. Count the tables

Should see 17 tables:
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

If you see all 17: ✅✅✅ SUCCESS!


COMMON ISSUES & FIXES
═══════════════════════════════════════════════════════════════════════════════

Issue 1: "Syntax error in statement"
Fix: The schema.sql file might be corrupted
Solution: 
  a) Check file is readable: C:\Users\atif2\Projects\personal_trainer\backend\src\db\schema.sql
  b) Try opening in Notepad first to verify content
  c) If file looks wrong, restore from project

Issue 2: "Permission denied" or "You do not have access"
Fix: User "postgres" doesn't have permission
Solution:
  a) Try running DBeaver as Administrator
  b) Or use a different user account that has CREATE permission
  c) Or give "postgres" user the right permissions

Issue 3: "Relation 'users' already exists"
Fix: Tables already created! This is GOOD!
Solution:
  a) Continue - tables are there
  b) Skip running schema.sql again
  c) Proceed to testing backend

Issue 4: Query runs but nothing happens
Fix: You're running on wrong database
Solution:
  a) Check database dropdown at top (should show "personal_trainer")
  b) Change it to "personal_trainer"
  c) Try again


QUICK CHECKLIST
═══════════════════════════════════════════════════════════════════════════════

☐ DBeaver connection ACTIVE (green checkmark)
☐ Database dropdown shows "personal_trainer"
☐ schema.sql imported (Ctrl+A, Ctrl+Enter)
☐ Expansion refresh (F5) shows 17 tables
☐ Ready for backend testing


NEXT: TEST BACKEND SERVER
═══════════════════════════════════════════════════════════════════════════════

Once tables are visible in DBeaver:

1. Open PowerShell
2. Run:
   cd C:\Users\atif2\Projects\personal_trainer\backend
   node src/index.js

3. You should see:
   ✅ Database connection successful
   🚀 Server running on port 5000

If you see this message: ✅ BACKEND IS WORKING!

Then we can start the frontend and see the UI!


═══════════════════════════════════════════════════════════════════════════════

Follow these steps carefully and let me know:
✅ How many tables you see in DBeaver? (should be 17)
✅ Backend server message (should show "Server running on port 5000")

═══════════════════════════════════════════════════════════════════════════════
