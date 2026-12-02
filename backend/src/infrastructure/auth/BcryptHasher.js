const bcrypt = require('bcryptjs');
const IHasher = require('../../application/interfaces/IHasher');

class BcryptHasher extends IHasher {
  async hash(plainText, saltRounds = 10) {
    return bcrypt.hash(plainText, saltRounds);
  }

  async compare(plainText, hash) {
    return bcrypt.compare(plainText, hash);
  }
}

module.exports = new BcryptHasher();
