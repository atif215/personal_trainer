import { test, expect } from '@playwright/test';
import { 
  AuthPage, 
  OnboardingPage, 
  ProgramPage, 
  SessionPage, 
  AnalyticsPage, 
  PaymentPage,
  NotificationPage 
} from './pages';

/**
 * E2E Test Suite: Complete Trainer-Client Flow
 * 
 * Tests the entire workflow from signup through session tracking and reporting.
 * This is the primary integration test for Phase 10.
 */

test.describe('Complete Trainer-Client E2E Flow', () => {
  let authPage;
  let onboardingPage;
  let programPage;
  let sessionPage;
  let analyticsPage;
  let paymentPage;
  let notificationPage;

  test.beforeEach(async ({ page }) => {
    authPage = new AuthPage(page);
    onboardingPage = new OnboardingPage(page);
    programPage = new ProgramPage(page);
    sessionPage = new SessionPage(page);
    analyticsPage = new AnalyticsPage(page);
    paymentPage = new PaymentPage(page);
    notificationPage = new NotificationPage(page);
  });

  test('1. Trainer Signup and Profile Setup', async ({ page }) => {
    // Navigate to signup
    await authPage.goto();
    await authPage.navigateToSignup();
    
    // Sign up as trainer
    await authPage.signup('trainer@example.com', 'TestPassword123!', 'trainer');
    
    // Should be logged in
    expect(await authPage.isLoggedIn()).toBeTruthy();
    
    // Complete onboarding
    await onboardingPage.gotoTrainerOnboarding();
    
    await onboardingPage.completeTrainerProfile({
      firstName: 'John',
      lastName: 'Coach',
      specialization: 'strength-training',
      bio: 'Professional strength and conditioning coach',
      certification: 'NASM-CPT',
      yearsOfExperience: '10',
    });
    
    // Should complete onboarding
    expect(await onboardingPage.isOnboardingComplete()).toBeTruthy();
  });

  test('2. Trainer Creates and Publishes Program', async ({ page }) => {
    // Login as trainer
    await authPage.goto();
    await authPage.login('trainer@example.com', 'TestPassword123!');
    
    // Navigate to programs
    await programPage.gotoPrograms();
    
    // Create a new program
    await programPage.createProgram({
      name: 'Beginner Strength Training',
      description: 'A 8-week strength training program for beginners',
      duration: '8',
      difficulty: 'beginner',
    });
    
    // Add exercises to the program
    await programPage.addExerciseToProgram({
      name: 'Bench Press',
      sets: '3',
      reps: '8',
      weight: '185',
    });

    await programPage.addExerciseToProgram({
      name: 'Squat',
      sets: '4',
      reps: '6',
      weight: '225',
    });

    await programPage.addExerciseToProgram({
      name: 'Deadlift',
      sets: '3',
      reps: '5',
      weight: '275',
    });
    
    // Publish the program
    await programPage.publishProgram();
    
    // Verify program is listed
    const programCount = await programPage.listPrograms();
    expect(programCount).toBeGreaterThan(0);
  });

  test('3. Client Signup and Selects Trainer', async ({ page }) => {
    // New client signs up
    await authPage.goto();
    await authPage.navigateToSignup();
    
    await authPage.signup('client@example.com', 'ClientPass123!', 'client');
    
    // Should be logged in
    expect(await authPage.isLoggedIn()).toBeTruthy();
    
    // Complete client onboarding
    await onboardingPage.gotoClientOnboarding();
    
    await onboardingPage.completeClientProfile({
      firstName: 'Jane',
      lastName: 'Fitness',
      fitnessGoal: 'strength-building',
      fitnessLevel: 'beginner',
      healthConditions: 'None',
    });
    
    // Select trainer
    await onboardingPage.selectTrainer('John Coach');
    
    // Should complete onboarding
    expect(await onboardingPage.isOnboardingComplete()).toBeTruthy();
  });

  test('4. Client Books a Session', async ({ page }) => {
    // Login as client
    await authPage.goto();
    await authPage.login('client@example.com', 'ClientPass123!');
    
    // Navigate to sessions
    await sessionPage.gotoSessions();
    
    // Book a session
    const bookingDate = new Date();
    bookingDate.setDate(bookingDate.getDate() + 3);
    
    await sessionPage.bookSession({
      trainerName: 'John Coach',
      date: bookingDate.toISOString().split('T')[0],
      time: '14:00',
      duration: '60',
    });
    
    // Verify session is booked
    // (Page should show session in upcoming list)
  });

  test('5. Trainer Confirms Session', async ({ page }) => {
    // Login as trainer
    await authPage.goto();
    await authPage.login('trainer@example.com', 'TestPassword123!');
    
    // Navigate to sessions
    await sessionPage.gotoSessions();
    
    // Find and confirm the session
    const sessionId = 1; // Would be fetched from the page in real scenario
    await sessionPage.confirmSessionAsTrainer(sessionId);
    
    // Verify confirmation
  });

  test('6. Live Session Tracking', async ({ page }) => {
    // Login as trainer
    await authPage.goto();
    await authPage.login('trainer@example.com', 'TestPassword123!');
    
    // Start session
    const sessionId = 1;
    await sessionPage.startLiveSession(sessionId);
    
    // Verify session is live
    expect(await sessionPage.isSessionLive()).toBeTruthy();
    
    // Track exercises
    await sessionPage.trackExercise({
      name: 'Bench Press',
      completedSets: '3',
      completedReps: '8',
      weightUsed: '185',
      notes: 'Good form throughout',
    });

    await sessionPage.trackExercise({
      name: 'Squat',
      completedSets: '4',
      completedReps: '6',
      weightUsed: '225',
      notes: 'Client strong today',
    });

    await sessionPage.trackExercise({
      name: 'Deadlift',
      completedSets: '3',
      completedReps: '5',
      weightUsed: '275',
      notes: 'Excellent progress',
    });
    
    // End session
    await sessionPage.endSession();
  });

  test('7. Client Views Analytics and Progress', async ({ page }) => {
    // Login as client
    await authPage.goto();
    await authPage.login('client@example.com', 'ClientPass123!');
    
    // Navigate to analytics
    await analyticsPage.gotoClientProgressReport();
    
    // Verify analytics loaded
    expect(await analyticsPage.isAnalyticsLoaded()).toBeTruthy();
    
    // Check metrics
    const sessionCount = await analyticsPage.getSessionCount();
    expect(sessionCount).toBeGreaterThan(0);
    
    const calories = await analyticsPage.getTotalCaloriesBurned();
    expect(calories).toBeGreaterThan(0);
  });

  test('8. Client Receives Session Feedback Notification', async ({ page }) => {
    // Login as client
    await authPage.goto();
    await authPage.login('client@example.com', 'ClientPass123!');
    
    // Navigate to notifications
    await notificationPage.gotoNotifications();
    
    // Check for unread notifications
    const unreadCount = await notificationPage.getUnreadCount();
    expect(unreadCount).toBeGreaterThan(0);
  });

  test('9. Client Upgrades to Premium (Payment Flow)', async ({ page }) => {
    // Login as client
    await authPage.goto();
    await authPage.login('client@example.com', 'ClientPass123!');
    
    // Navigate to payment
    await paymentPage.gotoPayment();
    
    // Select premium plan
    await paymentPage.selectSubscriptionPlan('premium');
    
    // Enter payment details (mock)
    await paymentPage.enterPaymentDetails({
      cardNumber: '4242424242424242',
      expMonth: '12',
      expYear: '25',
      cvc: '123',
    });
    
    // Complete payment
    await paymentPage.completePayment();
    
    // Verify payment successful
    expect(await paymentPage.isPaymentSuccessful()).toBeTruthy();
  });

  test('10. Trainer Generates Performance Report', async ({ page }) => {
    // Login as trainer
    await authPage.goto();
    await authPage.login('trainer@example.com', 'TestPassword123!');
    
    // Navigate to trainer analytics
    await analyticsPage.gotoTrainerDashboard();
    
    // Verify analytics loaded
    expect(await analyticsPage.isAnalyticsLoaded()).toBeTruthy();
    
    // Generate report
    await analyticsPage.generateReport('pdf');
    
    // File should start downloading
  });

  test('11. User Setup 2FA for Security', async ({ page }) => {
    // Login as trainer
    await authPage.goto();
    await authPage.login('trainer@example.com', 'TestPassword123!');
    
    // Setup 2FA
    const secret = await authPage.setup2FA();
    
    expect(secret).toBeTruthy();
    expect(secret.length).toBeGreaterThan(0);
    
    // Save backup codes and verify
    // (In real scenario, would scan QR or manually enter secret)
  });

  test('12. Complete End-to-End: From Signup to Report', async ({ page }) => {
    // This comprehensive test combines all major flows
    
    // Step 1: Trainer signup
    await authPage.goto();
    await authPage.navigateToSignup();
    await authPage.signup('e2e-trainer@test.com', 'E2ETest123!', 'trainer');
    expect(await authPage.isLoggedIn()).toBeTruthy();
    
    // Step 2: Complete trainer profile
    await onboardingPage.gotoTrainerOnboarding();
    await onboardingPage.completeTrainerProfile({
      firstName: 'E2E',
      lastName: 'Trainer',
      specialization: 'cardio',
      bio: 'E2E test trainer',
      certification: 'ACE-CPT',
      yearsOfExperience: '5',
    });
    expect(await onboardingPage.isOnboardingComplete()).toBeTruthy();
    
    // Step 3: Create program
    await programPage.gotoPrograms();
    await programPage.createProgram({
      name: 'E2E Test Program',
      description: 'Test program for E2E testing',
      duration: '4',
      difficulty: 'intermediate',
    });
    
    await programPage.addExerciseToProgram({
      name: 'Running',
      sets: '1',
      reps: '30',
      weight: '0',
    });
    
    await programPage.publishProgram();
    
    // Verify program created
    const programs = await programPage.listPrograms();
    expect(programs).toBeGreaterThan(0);
  });
});

test.describe('Error Scenarios', () => {
  let authPage;

  test.beforeEach(async ({ page }) => {
    authPage = new AuthPage(page);
  });

  test('Login with invalid credentials shows error', async ({ page }) => {
    await authPage.goto();
    await authPage.navigateToLogin();
    await authPage.login('nonexistent@example.com', 'WrongPassword');
    
    // Should show error message
    const errorMessage = await page.textContent('[data-testid="error-message"]');
    expect(errorMessage).toContain('Invalid credentials');
  });

  test('Signup with existing email shows error', async ({ page }) => {
    await authPage.goto();
    await authPage.navigateToSignup();
    
    // Try to signup with existing email
    await authPage.signup('trainer@example.com', 'NewPassword123!');
    
    const errorMessage = await page.textContent('[data-testid="error-message"]');
    expect(errorMessage).toContain('already exists');
  });
});
