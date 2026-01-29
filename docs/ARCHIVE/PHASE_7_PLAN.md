# Phase 7: Analytics & Reporting

## 📊 Overview
Phase 7 introduces comprehensive analytics and reporting capabilities to the Personal Trainer Platform. This phase enables trainers to analyze client progress, generate performance reports, and make data-driven decisions about program adjustments.

---

## 🎯 Objectives

1. **Client Performance Analytics** - Track and visualize client progress metrics
2. **Trainer Revenue Analytics** - Monitor earnings, subscriptions, and payments
3. **Program Effectiveness** - Measure program completion rates and success metrics
4. **Gamification Analytics** - Track achievement participation and engagement
5. **Reporting System** - Generate downloadable reports in multiple formats
6. **Real-time Dashboards** - Live metrics and KPIs for trainers and admins

---

## 📋 Implementation Plan

### Phase 7a: Database Schema Extensions

#### New Tables Required:
```sql
-- Analytics aggregation table
CREATE TABLE analytics_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id UUID REFERENCES users(id),
  client_id UUID REFERENCES users(id),
  period_start TIMESTAMP NOT NULL,
  period_end TIMESTAMP NOT NULL,
  sessions_completed INT DEFAULT 0,
  sessions_total INT DEFAULT 0,
  completion_rate DECIMAL(5,2),
  average_attendance DECIMAL(5,2),
  programs_enrolled INT DEFAULT 0,
  programs_completed INT DEFAULT 0,
  achievements_earned INT DEFAULT 0,
  revenue_total DECIMAL(10,2),
  revenue_refunded DECIMAL(10,2),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Report templates
CREATE TABLE report_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  template_type VARCHAR(50), -- 'client_progress', 'trainer_revenue', 'program_effectiveness'
  fields JSONB, -- JSON array of fields to include
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Generated reports
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id UUID REFERENCES report_templates(id),
  user_id UUID REFERENCES users(id),
  report_type VARCHAR(50),
  period_start TIMESTAMP,
  period_end TIMESTAMP,
  data JSONB, -- Report content
  file_format VARCHAR(20), -- 'pdf', 'csv', 'json', 'xlsx'
  status VARCHAR(50), -- 'pending', 'processing', 'completed', 'failed'
  file_path VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  generated_at TIMESTAMP,
  expires_at TIMESTAMP
);

-- Session metrics
CREATE TABLE session_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES sessions(id),
  client_id UUID REFERENCES users(id),
  performance_score DECIMAL(5,2), -- 0-100
  effort_level VARCHAR(50), -- 'low', 'medium', 'high'
  focus_areas TEXT[], -- Array of focus areas worked on
  notes TEXT,
  recorded_at TIMESTAMP DEFAULT NOW()
);

-- Program progression tracking
CREATE TABLE program_progression (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES users(id),
  program_id UUID REFERENCES programs(id),
  week_number INT,
  completion_percentage DECIMAL(5,2),
  adjustment_recommendations TEXT,
  last_updated TIMESTAMP DEFAULT NOW()
);
```

---

### Phase 7b: Backend Analytics Service

#### File: `backend/src/services/analyticsService.js` (NEW - 500+ lines)

**Core Functions:**

1. **Client Progress Analytics**
   - `getClientProgressMetrics(clientId, startDate, endDate)` - Comprehensive progress data
   - `getSessionCompletionRate(clientId, period)` - Session completion percentage
   - `getAverageSessionAttendance(clientId, period)` - Attendance tracking
   - `getProgramProgressBreakdown(clientId)` - Per-program metrics

2. **Trainer Revenue Analytics**
   - `getTrainerRevenue(trainerId, period)` - Total revenue, refunds, net
   - `getSubscriptionMetrics(trainerId)` - Active, expired, renewal rates
   - `getPaymentMethodBreakdown(trainerId)` - Payment method statistics
   - `getMonthlRevenueTrend(trainerId, months)` - Historical revenue trend

3. **Program Effectiveness**
   - `getProgramCompletionRate(programId)` - Overall completion percentage
   - `getProgramAverageProgress(programId)` - Average client progress
   - `getTopPerformingPrograms(trainerId)` - Programs by engagement
   - `getProgramDropoutAnalysis(programId)` - Why clients drop out

4. **Gamification Analytics**
   - `getAchievementParticipation(trainerId)` - Achievement unlock rates
   - `getStreakStatistics(clientId)` - Habit streak metrics
   - `getLeaderboardMetrics(trainerId)` - Client rankings and engagement
   - `getEngagementScore(clientId)` - Overall engagement metric

5. **Report Generation**
   - `generateClientProgressReport(clientId, templateId, format)` - Client report
   - `generateTrainerRevenueReport(trainerId, period, format)` - Revenue report
   - `generateProgramAnalysisReport(programId, format)` - Program metrics
   - `scheduleReportGeneration(reportData, schedule)` - Automated reports

---

### Phase 7c: Backend API Routes

#### File: `backend/src/routes/analytics.js` (NEW - 800+ lines)

**Endpoints:**

```javascript
// Client Analytics
GET /api/analytics/clients/:client_id/progress - Client progress metrics
GET /api/analytics/clients/:client_id/sessions - Session statistics
GET /api/analytics/clients/:client_id/programs - Program progress
GET /api/analytics/clients/:client_id/achievements - Achievement data
GET /api/analytics/clients/:client_id/comparison - Week-over-week comparison

// Trainer Analytics
GET /api/analytics/trainers/:trainer_id/revenue - Revenue metrics
GET /api/analytics/trainers/:trainer_id/clients - Client list with metrics
GET /api/analytics/trainers/:trainer_id/programs - Program performance
GET /api/analytics/trainers/:trainer_id/engagement - Client engagement metrics
GET /api/analytics/trainers/:trainer_id/retention - Client retention analysis

// Program Analytics
GET /api/analytics/programs/:program_id/effectiveness - Program metrics
GET /api/analytics/programs/:program_id/participants - Participant stats
GET /api/analytics/programs/:program_id/dropout - Dropout analysis
GET /api/analytics/programs/:program_id/feedback - Client feedback summary

// Reports
GET /api/reports - List available reports
POST /api/reports/generate - Generate new report
GET /api/reports/:report_id - Get report data
GET /api/reports/:report_id/download - Download report file
DELETE /api/reports/:report_id - Delete old report

// Report Templates
GET /api/report-templates - List templates
POST /api/report-templates - Create custom template
GET /api/report-templates/:template_id - Get template details
PUT /api/report-templates/:template_id - Update template
DELETE /api/report-templates/:template_id - Delete template
```

---

### Phase 7d: Frontend Analytics Dashboard Components

#### Component Files:

1. **ClientAnalyticsDashboard.jsx**
   - Progress charts (weekly, monthly, yearly)
   - Session attendance rate
   - Program completion percentage
   - Achievement progress
   - Workout history timeline

2. **TrainerAnalyticsDashboard.jsx**
   - Revenue metrics (total, refunds, net)
   - Client acquisition funnel
   - Subscription status breakdown
   - Top performing programs
   - Revenue trends (line chart)
   - Client engagement heatmap

3. **ProgramPerformanceAnalytics.jsx**
   - Enrollment stats
   - Completion rate percentage
   - Dropout analysis (reasons, timing)
   - Average client progress per week
   - Feedback summary
   - Comparative metrics vs other programs

4. **AnalyticsReportGenerator.jsx**
   - Report template selection
   - Date range picker
   - Output format selector (PDF, CSV, Excel)
   - Custom field selection
   - Schedule automated reports
   - Report history and downloads

5. **GamificationAnalytics.jsx**
   - Achievement unlock timeline
   - Streaks leaderboard
   - Engagement scoring
   - Participation rates by achievement
   - Recommendation suggestions

#### New Chart Library:
- Install: `npm install recharts chart.js react-chartjs-2`
- Create reusable chart components for all analytics visualizations

---

### Phase 7e: Data Visualization

#### Technologies:
- **Recharts** - React charts with responsive design
- **Chart.js** - Advanced charting capabilities
- **Date Range Picker** - For filtering analytics by period

#### Visualization Types:
1. **Line Charts** - Revenue trends, progress over time
2. **Bar Charts** - Comparison between clients/programs
3. **Pie Charts** - Payment method breakdown, achievement categories
4. **Heat Maps** - Client engagement patterns, session frequency
5. **Area Charts** - Cumulative progress, revenue accumulation
6. **Scatter Plots** - Correlation analysis (effort vs results)

---

### Phase 7f: Report Generation & Export

#### Supported Formats:
1. **PDF** - Professional report with charts and branding
2. **CSV** - Data export for spreadsheet analysis
3. **Excel (.xlsx)** - Formatted spreadsheet with formulas
4. **JSON** - Raw data for API consumption

#### Libraries:
- `pdfkit` - PDF generation
- `exceljs` - Excel file creation
- `csv-writer` - CSV export

#### Report Types:
1. **Client Progress Report**
   - Session stats, program completion, achievements
   - Trend analysis, recommendations

2. **Trainer Revenue Report**
   - Monthly/yearly revenue breakdown
   - Payment methods, refund analysis
   - Client acquisition cost, lifetime value

3. **Program Effectiveness Report**
   - Enrollment vs completion metrics
   - Client satisfaction, dropout reasons
   - Recommendations for improvements

4. **Gamification Report**
   - Achievement participation rates
   - Engagement score analysis
   - Leaderboard snapshots

---

### Phase 7g: Testing

#### Test Files to Create:

1. **backend/src/services/__tests__/analyticsService.test.js** (400+ lines)
   - Unit tests for all analytics calculations
   - Mock data for various scenarios
   - Edge cases (no data, single data point, etc.)

2. **backend/src/routes/__tests__/analytics.test.js** (600+ lines)
   - Integration tests for all analytics endpoints
   - Authorization checks (client can only see own data)
   - Report generation workflow tests
   - Performance tests (large datasets)

3. **frontend/web/src/components/__tests__/AnalyticsComponents.test.jsx** (500+ lines)
   - Dashboard rendering tests
   - Chart component tests
   - Data filtering and date range tests
   - Export functionality tests

---

## 📁 File Structure

```
backend/
├── src/
│   ├── services/
│   │   ├── analyticsService.js (NEW)
│   │   └── __tests__/
│   │       └── analyticsService.test.js (NEW)
│   ├── routes/
│   │   ├── analytics.js (NEW)
│   │   └── __tests__/
│   │       └── analytics.test.js (NEW)
│   └── db/
│       └── schema.sql (MODIFIED - add 5 new tables)

frontend/
├── web/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ClientAnalyticsDashboard.jsx (NEW)
│   │   │   ├── TrainerAnalyticsDashboard.jsx (NEW)
│   │   │   ├── ProgramPerformanceAnalytics.jsx (NEW)
│   │   │   ├── AnalyticsReportGenerator.jsx (NEW)
│   │   │   ├── GamificationAnalytics.jsx (NEW)
│   │   │   ├── charts/
│   │   │   │   ├── ProgressChart.jsx (NEW)
│   │   │   │   ├── RevenueChart.jsx (NEW)
│   │   │   │   ├── CompletionChart.jsx (NEW)
│   │   │   │   └── EngagementHeatmap.jsx (NEW)
│   │   │   └── __tests__/
│   │   │       └── AnalyticsComponents.test.jsx (NEW)
│   │   ├── pages/
│   │   │   ├── ClientAnalytics.jsx (NEW)
│   │   │   ├── TrainerAnalytics.jsx (NEW)
│   │   │   └── ProgramAnalytics.jsx (NEW)
│   │   └── services/
│   │       └── analyticsApi.js (NEW)
│   └── package.json (MODIFIED - add recharts, exceljs, pdfkit)

Documentation/
├── PHASE_7_PLAN.md (THIS FILE)
├── PHASE_7_COMPLETION.md (TO BE CREATED)
└── API_ANALYTICS_REFERENCE.md (NEW)
```

---

## ✅ Deliverables

1. **Database:** 5 new tables with proper indices and relationships
2. **Backend:** 1 service file + 1 route file (1,500+ lines total)
3. **Frontend:** 5 components + 4 chart utilities (2,000+ lines total)
4. **Tests:** 3 test files (1,500+ lines)
5. **Documentation:** API reference, usage guide
6. **Dependencies:** Recharts, ExcelJS, PDFKit

---

## 🚀 Success Criteria

- ✅ All analytics endpoints return accurate data
- ✅ Reports generate successfully in all formats
- ✅ Charts display correctly with responsive design
- ✅ Performance metrics calculated correctly
- ✅ Authorization properly enforced (users see only their data)
- ✅ 100% test coverage for analytics service
- ✅ Frontend dashboards load within 2 seconds
- ✅ Report generation completes within 30 seconds

---

## 📅 Estimated Timeline

- **Total Estimated Time:** 40-50 hours
- Database Schema: 2 hours
- Analytics Service: 8 hours
- API Routes: 8 hours
- Frontend Components: 15 hours
- Testing: 10 hours
- Documentation: 3 hours

---

## 🔗 Related Documentation

- [ROADMAP.md](../docs/ROADMAP.md) - Full project roadmap
- [DATABASE.md](../docs/DATABASE.md) - Database schema details
- [API.md](../docs/API.md) - API documentation
- [PHASE_5_COMPLETION.md](./PHASE_5_COMPLETION.md) - Previous phase completion
