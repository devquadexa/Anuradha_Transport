const bcrypt = require('bcryptjs');
const IHasher = require('../../application/interfaces/IHasher');
const env = require('../../config/env');

const BCRYPT_HASH_REGEX = /^\$2[aby]\$\d{2}\$/;
const SALT_ROUNDS = 10;

/**
 * Bcrypt password hasher implementing IHasher.
 * In non-production environments, falls back to plain-text comparison for
 * legacy dev rows created before bcrypt hashing was enabled.
 */
class BcryptHasher extends IHasher {
  async hash(plainText) {
    return bcrypt.hash(plainText, SALT_ROUNDS);
  }

  async compare(plainText, hash) {
    if (typeof plainText !== 'string' || typeof hash !== 'string' || !hash) {
      return false;
    }

    if (BCRYPT_HASH_REGEX.test(hash)) {
      return bcrypt.compare(plainText, hash);
    }

    if (env.nodeEnv !== 'production') {
      return plainText === hash;
    }

    return false;
  }
}

module.exports = new BcryptHasher();
