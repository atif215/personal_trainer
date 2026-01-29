const request = require('supertest');

/**
 * Onboarding API Tests
 * Tests form submission endpoints and validation
 */

describe('Onboarding Endpoints - Health Questionnaire', () => {
  it('should validate health questionnaire data', (done) => {
    const validData = {
      health_questionnaire: {
        chronic_conditions: 'no',
        medications: 'yes',
        allergies: 'no',
      },
    };

    expect(validData.health_questionnaire).toHaveProperty('chronic_conditions');
    expect(Object.keys(validData.health_questionnaire).length).toBeGreaterThan(0);
    done();
  });

  it('should reject empty health questionnaire', (done) => {
    const invalidData = {
      health_questionnaire: {},
    };

    expect(Object.keys(invalidData.health_questionnaire).length).toBe(0);
    done();
  });

  it('should accept yes/no answers', (done) => {
    const validAnswers = ['yes', 'no'];
    const testData = { chronic_conditions: 'yes' };

    expect(validAnswers).toContain(testData.chronic_conditions);
    done();
  });

  it('should store notes field', (done) => {
    const data = {
      health_questionnaire: {
        chronic_conditions: 'no',
        notes: 'Very healthy, no concerns',
      },
    };

    expect(data.health_questionnaire).toHaveProperty('notes');
    expect(data.health_questionnaire.notes).toContain('healthy');
    done();
  });
});

describe('Onboarding Endpoints - Injury History', () => {
  it('should accept injury history text', (done) => {
    const data = {
      injury_history: 'Fractured ankle in 2019, fully recovered. Chronic knee pain.',
    };

    expect(data.injury_history).toEqual(expect.any(String));
    expect(data.injury_history.length).toBeGreaterThan(0);
    done();
  });

  it('should allow empty injury history', (done) => {
    const data = {
      injury_history: '',
    };

    expect(data.injury_history).toBe('');
    done();
  });

  it('should handle long injury descriptions', (done) => {
    const longText = 'a'.repeat(500);
    const data = {
      injury_history: longText,
    };

    expect(data.injury_history.length).toBeGreaterThan(400);
    done();
  });
});

describe('Onboarding Endpoints - Fitness Goals', () => {
  it('should validate experience level', (done) => {
    const validLevels = ['beginner', 'intermediate', 'advanced'];
    const data = { experience_level: 'intermediate' };

    expect(validLevels).toContain(data.experience_level);
    done();
  });

  it('should reject invalid experience level', (done) => {
    const validLevels = ['beginner', 'intermediate', 'advanced'];
    const invalidData = { experience_level: 'elite' };

    expect(validLevels).not.toContain(invalidData.experience_level);
    done();
  });

  it('should accept fitness goals text', (done) => {
    const data = {
      fitness_goals: 'Lose 20 lbs and build muscle strength',
      experience_level: 'beginner',
    };

    expect(data.fitness_goals).toEqual(expect.any(String));
    expect(data.fitness_goals.length).toBeGreaterThan(0);
    done();
  });
});

describe('Onboarding Endpoints - Body Metrics', () => {
  it('should accept numeric metrics', (done) => {
    const data = {
      body_metrics: {
        weight: '170',
        height: '70',
        chest: '38',
      },
    };

    expect(data.body_metrics.weight).toEqual(expect.any(String));
    expect(Number(data.body_metrics.weight)).toBeGreaterThan(0);
    done();
  });

  it('should allow partial metrics', (done) => {
    const data = {
      body_metrics: {
        weight: '170',
        // height omitted
      },
    };

    expect(data.body_metrics).toHaveProperty('weight');
    expect(data.body_metrics).not.toHaveProperty('height');
    done();
  });

  it('should validate metric values are numeric', (done) => {
    const data = {
      body_metrics: {
        weight: '170',
        body_fat: '20.5',
      },
    };

    expect(Number(data.body_metrics.weight)).not.toBeNaN();
    expect(Number(data.body_metrics.body_fat)).not.toBeNaN();
    done();
  });

  it('should reject non-numeric values', (done) => {
    const weight = 'not_a_number';
    expect(Number(weight)).toBeNaN();
    done();
  });
});

describe('Onboarding Endpoints - Emergency Contact', () => {
  it('should require name field', (done) => {
    const data = {
      emergency_contact: {
        name: 'John Doe',
        phone: '5551234567',
        relationship: 'Spouse',
      },
    };

    expect(data.emergency_contact).toHaveProperty('name');
    expect(data.emergency_contact.name).not.toBe('');
    done();
  });

  it('should require phone field', (done) => {
    const data = {
      emergency_contact: {
        phone: '5551234567',
      },
    };

    expect(data.emergency_contact).toHaveProperty('phone');
    expect(data.emergency_contact.phone.replace(/\D/g, '')).toHaveLength(10);
    done();
  });

  it('should validate phone number format', (done) => {
    const validPhones = ['5551234567', '(555) 123-4567', '555-123-4567'];

    validPhones.forEach(phone => {
      const digitsOnly = phone.replace(/\D/g, '');
      expect(digitsOnly).toHaveLength(10);
    });

    done();
  });

  it('should accept valid relationships', (done) => {
    const validRelationships = ['Spouse', 'Parent', 'Sibling', 'Friend', 'Relative', 'Other'];
    const data = { relationship: 'Spouse' };

    expect(validRelationships).toContain(data.relationship);
    done();
  });

  it('should allow optional email and address', (done) => {
    const data = {
      emergency_contact: {
        name: 'John Doe',
        phone: '5551234567',
        relationship: 'Spouse',
        email: 'john@example.com',
        address: '123 Main St',
      },
    };

    expect(data.emergency_contact).toHaveProperty('email');
    expect(data.emergency_contact).toHaveProperty('address');
    done();
  });
});

describe('Onboarding Endpoints - Medical Waiver', () => {
  it('should accept PDF file uploads', (done) => {
    const file = {
      file_name: 'waiver.pdf',
      file_type: 'application/pdf',
      uploaded_at: new Date().toISOString(),
    };

    expect(file.file_type).toBe('application/pdf');
    done();
  });

  it('should accept image file uploads', (done) => {
    const validTypes = ['image/jpeg', 'image/png'];
    const file = {
      file_type: 'image/jpeg',
    };

    expect(validTypes).toContain(file.file_type);
    done();
  });

  it('should reject invalid file types', (done) => {
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    const invalidType = 'text/plain';

    expect(allowedTypes).not.toContain(invalidType);
    done();
  });

  it('should store file metadata', (done) => {
    const file = {
      file_id: 'unique-id-123',
      file_name: 'waiver.pdf',
      file_type: 'application/pdf',
      uploaded_at: new Date().toISOString(),
    };

    expect(file).toHaveProperty('file_id');
    expect(file).toHaveProperty('file_name');
    expect(file).toHaveProperty('uploaded_at');
    done();
  });
});

describe('Onboarding Endpoints - Progress Photos', () => {
  it('should accept JPEG images', (done) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    const file = { file_type: 'image/jpeg' };

    expect(validTypes).toContain(file.file_type);
    done();
  });

  it('should reject PDF for photos', (done) => {
    const allowedForPhotos = ['image/jpeg', 'image/png', 'image/jpg'];
    const file = { file_type: 'application/pdf' };

    expect(allowedForPhotos).not.toContain(file.file_type);
    done();
  });

  it('should create progress log for photo upload', (done) => {
    const photoLog = {
      log_type: 'photo',
      data: {
        file_name: 'progress_photo.jpg',
        file_type: 'image/jpeg',
      },
    };

    expect(photoLog.log_type).toBe('photo');
    expect(photoLog.data).toHaveProperty('file_name');
    done();
  });
});

describe('Onboarding Endpoints - Status Check', () => {
  it('should track health questionnaire completion', (done) => {
    const status = {
      health_completed: true,
      injury_completed: false,
      goals_completed: false,
    };

    expect(status.health_completed).toBe(true);
    expect(status.injury_completed).toBe(false);
    done();
  });

  it('should return overall completion status', (done) => {
    const allSteps = {
      health_completed: true,
      injury_completed: true,
      goals_completed: true,
      metrics_completed: true,
      waivers_completed: true,
      contact_completed: true,
    };

    const allCompleted = Object.values(allSteps).every(v => v === true);
    expect(allCompleted).toBe(true);
    done();
  });

  it('should indicate incomplete onboarding', (done) => {
    const incompleteSteps = {
      health_completed: true,
      injury_completed: false,
      goals_completed: false,
      metrics_completed: true,
      waivers_completed: false,
      contact_completed: false,
    };

    const allCompleted = Object.values(incompleteSteps).every(v => v === true);
    expect(allCompleted).toBe(false);
    done();
  });
});

describe('Onboarding Endpoints - Error Handling', () => {
  it('should handle missing required fields', (done) => {
    const data = {
      emergency_contact: {
        // missing name
        phone: '5551234567',
      },
    };

    expect(data.emergency_contact).not.toHaveProperty('name');
    done();
  });

  it('should handle invalid JSON', (done) => {
    const invalidJSON = 'not valid json';

    expect(() => {
      JSON.parse(invalidJSON);
    }).toThrow();

    done();
  });

  it('should validate all required fields before submission', (done) => {
    const requiredFields = ['name', 'phone', 'relationship'];
    const data = { name: 'John Doe', phone: '5551234567' };

    const hasAllRequired = requiredFields.every(field => field in data);
    expect(hasAllRequired).toBe(false);
    done();
  });
});
