/**
 * Page Object Models for E2E Testing
 * Centralized selectors and interactions for web pages
 */

export class AuthPage {
  constructor(page) {
    this.page = page;
  }

  async goto() {
    await this.page.goto('/');
  }

  async navigateToLogin() {
    await this.page.click('a[href="/login"]');
  }

  async navigateToSignup() {
    await this.page.click('a[href="/signup"]');
  }

  async signup(email, password, userType = 'trainer') {
    await this.page.fill('input[name="email"]', email);
    await this.page.fill('input[name="password"]', password);
    await this.page.fill('input[name="confirmPassword"]', password);
    
    if (userType === 'trainer') {
      await this.page.click('input[value="trainer"]');
    } else {
      await this.page.click('input[value="client"]');
    }

    await this.page.click('button[type="submit"]');
    await this.page.waitForNavigation();
  }

  async login(email, password) {
    await this.page.fill('input[name="email"]', email);
    await this.page.fill('input[name="password"]', password);
    await this.page.click('button[type="submit"]');
    await this.page.waitForNavigation();
  }

  async setup2FA() {
    // Click setup 2FA button
    await this.page.click('button:has-text("Setup 2FA")');
    
    // Wait for QR code to appear
    await this.page.waitForSelector('img[alt="QR Code"]');
    
    // Get the secret from the page (in a real scenario, scan QR code)
    const secret = await this.page.textContent('[data-testid="totp-secret"]');
    
    return secret;
  }

  async verify2FA(totpCode) {
    await this.page.fill('input[name="totpCode"]', totpCode);
    await this.page.click('button[type="submit"]');
    await this.page.waitForNavigation();
  }

  async logout() {
    await this.page.click('button:has-text("Logout")');
    await this.page.waitForNavigation();
  }

  async isLoggedIn() {
    try {
      await this.page.waitForSelector('[data-testid="user-menu"]', { timeout: 2000 });
      return true;
    } catch {
      return false;
    }
  }
}

export class OnboardingPage {
  constructor(page) {
    this.page = page;
  }

  async gotoTrainerOnboarding() {
    await this.page.goto('/onboarding/trainer');
  }

  async gotoClientOnboarding() {
    await this.page.goto('/onboarding/client');
  }

  async completeTrainerProfile(data) {
    // First name
    await this.page.fill('input[name="firstName"]', data.firstName);
    
    // Last name
    await this.page.fill('input[name="lastName"]', data.lastName);
    
    // Specialization
    await this.page.selectOption('select[name="specialization"]', data.specialization);
    
    // Bio
    await this.page.fill('textarea[name="bio"]', data.bio);
    
    // Certification
    await this.page.fill('input[name="certification"]', data.certification);
    
    // Years of experience
    await this.page.fill('input[name="yearsOfExperience"]', data.yearsOfExperience);
    
    // Continue button
    await this.page.click('button:has-text("Continue")');
    await this.page.waitForNavigation();
  }

  async completeClientProfile(data) {
    // First name
    await this.page.fill('input[name="firstName"]', data.firstName);
    
    // Last name
    await this.page.fill('input[name="lastName"]', data.lastName);
    
    // Fitness goal
    await this.page.selectOption('select[name="fitnessGoal"]', data.fitnessGoal);
    
    // Current fitness level
    await this.page.selectOption('select[name="fitnessLevel"]', data.fitnessLevel);
    
    // Health conditions
    await this.page.fill('textarea[name="healthConditions"]', data.healthConditions);
    
    // Continue button
    await this.page.click('button:has-text("Continue")');
    await this.page.waitForNavigation();
  }

  async selectTrainer(trainerName) {
    await this.page.click(`text=${trainerName}`);
    await this.page.click('button:has-text("Select This Trainer")');
  }

  async isOnboardingComplete() {
    try {
      await this.page.waitForSelector('[data-testid="dashboard"]', { timeout: 2000 });
      return true;
    } catch {
      return false;
    }
  }
}

export class ProgramPage {
  constructor(page) {
    this.page = page;
  }

  async gotoPrograms() {
    await this.page.goto('/programs');
  }

  async createProgram(data) {
    await this.page.click('button:has-text("Create Program")');
    
    // Program name
    await this.page.fill('input[name="name"]', data.name);
    
    // Description
    await this.page.fill('textarea[name="description"]', data.description);
    
    // Duration
    await this.page.fill('input[name="duration"]', data.duration);
    
    // Difficulty
    await this.page.selectOption('select[name="difficulty"]', data.difficulty);
    
    // Save button
    await this.page.click('button:has-text("Save Program")');
    await this.page.waitForNavigation();
  }

  async addExerciseToProgram(exerciseData) {
    await this.page.click('button:has-text("Add Exercise")');
    
    // Exercise name
    await this.page.fill('input[name="exerciseName"]', exerciseData.name);
    
    // Sets
    await this.page.fill('input[name="sets"]', exerciseData.sets);
    
    // Reps
    await this.page.fill('input[name="reps"]', exerciseData.reps);
    
    // Weight
    await this.page.fill('input[name="weight"]', exerciseData.weight);
    
    // Save exercise
    await this.page.click('button:has-text("Add To Program")');
  }

  async publishProgram() {
    await this.page.click('button:has-text("Publish Program")');
    await this.page.click('button:has-text("Confirm")');
    await this.page.waitForNavigation();
  }

  async listPrograms() {
    await this.gotoPrograms();
    const programs = await this.page.locator('[data-testid="program-card"]').count();
    return programs;
  }
}

export class SessionPage {
  constructor(page) {
    this.page = page;
  }

  async gotoSessions() {
    await this.page.goto('/sessions');
  }

  async bookSession(data) {
    await this.page.click('button:has-text("Book Session")');
    
    // Select trainer
    await this.page.click(`text=${data.trainerName}`);
    
    // Select date
    await this.page.click('input[type="date"]');
    await this.page.fill('input[type="date"]', data.date);
    
    // Select time
    await this.page.selectOption('select[name="time"]', data.time);
    
    // Duration
    await this.page.selectOption('select[name="duration"]', data.duration);
    
    // Confirm booking
    await this.page.click('button:has-text("Confirm Booking")');
    await this.page.waitForNavigation();
  }

  async confirmSessionAsTrainer(sessionId) {
    await this.page.goto(`/trainer/sessions/${sessionId}`);
    await this.page.click('button:has-text("Confirm Session")');
  }

  async startLiveSession(sessionId) {
    await this.page.goto(`/trainer/sessions/${sessionId}`);
    await this.page.click('button:has-text("Start Session")');
  }

  async trackExercise(exerciseData) {
    await this.page.click('button:has-text("Add Exercise")');
    
    // Exercise selector
    await this.page.click('select[name="exercise"]');
    await this.page.click(`text=${exerciseData.name}`);
    
    // Actual sets
    await this.page.fill('input[name="actualSets"]', exerciseData.completedSets);
    
    // Actual reps
    await this.page.fill('input[name="actualReps"]', exerciseData.completedReps);
    
    // Weight used
    await this.page.fill('input[name="weightUsed"]', exerciseData.weightUsed);
    
    // Notes
    await this.page.fill('textarea[name="notes"]', exerciseData.notes || '');
    
    // Save
    await this.page.click('button:has-text("Save Exercise")');
  }

  async endSession() {
    await this.page.click('button:has-text("End Session")');
    await this.page.click('button:has-text("Confirm")');
    await this.page.waitForNavigation();
  }

  async isSessionLive() {
    try {
      await this.page.waitForSelector('[data-testid="live-indicator"]', { timeout: 2000 });
      return true;
    } catch {
      return false;
    }
  }
}

export class AnalyticsPage {
  constructor(page) {
    this.page = page;
  }

  async gotoAnalytics() {
    await this.page.goto('/analytics');
  }

  async gotoClientProgressReport() {
    await this.page.goto('/analytics/progress');
  }

  async gotoTrainerDashboard() {
    await this.page.goto('/trainer/analytics');
  }

  async getSessionCount() {
    const count = await this.page.textContent('[data-testid="session-count"]');
    return parseInt(count, 10);
  }

  async getTotalCaloriesBurned() {
    const calories = await this.page.textContent('[data-testid="total-calories"]');
    return parseInt(calories, 10);
  }

  async generateReport(format = 'pdf') {
    await this.page.click('button:has-text("Generate Report")');
    await this.page.selectOption('select[name="format"]', format);
    await this.page.click('button:has-text("Download")');
  }

  async isAnalyticsLoaded() {
    try {
      await this.page.waitForSelector('[data-testid="analytics-dashboard"]', { timeout: 3000 });
      return true;
    } catch {
      return false;
    }
  }

  async getChartData(chartSelector) {
    return await this.page.locator(chartSelector).getAttribute('data-chart');
  }
}

export class PaymentPage {
  constructor(page) {
    this.page = page;
  }

  async gotoPayment() {
    await this.page.goto('/payment');
  }

  async selectSubscriptionPlan(planName) {
    await this.page.click(`[data-testid="plan-${planName}"]`);
    await this.page.click('button:has-text("Select Plan")');
  }

  async enterPaymentDetails(cardData) {
    // Switch to Stripe iframe
    const frameHandle = await this.page.$('iframe[title*="Stripe"]');
    const frame = await frameHandle.contentFrame();
    
    if (frame) {
      // Fill card number
      await frame.fill('[placeholder*="card number"]', cardData.cardNumber);
      
      // Fill expiry
      await frame.fill('[placeholder*="MM"]', cardData.expMonth);
      await frame.fill('[placeholder*="YY"]', cardData.expYear);
      
      // Fill CVC
      await frame.fill('[placeholder*="CVC"]', cardData.cvc);
    }
  }

  async completePayment() {
    await this.page.click('button:has-text("Pay")');
    await this.page.waitForNavigation();
  }

  async isPaymentSuccessful() {
    try {
      await this.page.waitForSelector('[data-testid="payment-success"]', { timeout: 3000 });
      return true;
    } catch {
      return false;
    }
  }
}

export class NotificationPage {
  constructor(page) {
    this.page = page;
  }

  async gotoNotifications() {
    await this.page.goto('/notifications');
  }

  async getUnreadCount() {
    const badge = await this.page.textContent('[data-testid="notification-badge"]');
    return parseInt(badge, 10);
  }

  async markAsRead(notificationId) {
    await this.page.click(`[data-testid="notification-${notificationId}"]`);
  }

  async deleteNotification(notificationId) {
    const notification = this.page.locator(`[data-testid="notification-${notificationId}"]`);
    await notification.hover();
    await this.page.click(`[data-testid="delete-${notificationId}"]`);
  }

  async enableNotifications() {
    await this.page.click('[data-testid="notification-settings"]');
    await this.page.click('input[name="emailNotifications"]');
    await this.page.click('input[name="pushNotifications"]');
    await this.page.click('button:has-text("Save")');
  }
}
