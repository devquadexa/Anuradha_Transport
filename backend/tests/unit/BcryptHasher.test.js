const env = require('../../src/config/env');
const hasher = require('../../src/infrastructure/auth/BcryptHasher');

describe('BcryptHasher', () => {
  const originalNodeEnv = env.nodeEnv;

  afterEach(() => {
    env.nodeEnv = originalNodeEnv;
  });

  it('hashes passwords with bcrypt and verifies matching passwords', async () => {
    const hashed = await hasher.hash('Secret@123');

    expect(hashed).toMatch(/^\$2[aby]\$10\$/);
    await expect(hasher.compare('Secret@123', hashed)).resolves.toBe(true);
    await expect(hasher.compare('WrongPass', hashed)).resolves.toBe(false);
  });

  it('supports legacy plain-text hashes outside production', async () => {
    env.nodeEnv = 'development';

    await expect(hasher.compare('legacy-pass', 'legacy-pass')).resolves.toBe(true);
    await expect(hasher.compare('wrong-pass', 'legacy-pass')).resolves.toBe(false);
  });

  it('rejects non-bcrypt hashes in production', async () => {
    env.nodeEnv = 'production';

    await expect(hasher.compare('legacy-pass', 'legacy-pass')).resolves.toBe(false);
  });

  it('returns false for empty or non-string inputs', async () => {
    await expect(hasher.compare('Secret@123', '')).resolves.toBe(false);
    await expect(hasher.compare(null, '$2b$10$invalid')).resolves.toBe(false);
  });
});

