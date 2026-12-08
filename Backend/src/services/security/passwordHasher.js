import bcrypt from "bcryptjs";

/** Port: how passwords are hashed is a detail AuthService does not know. */
export class PasswordHasher {
  async hash(plainText) { throw new Error("PasswordHasher.hash() is not implemented"); }
  async verify(plainText, hash) { throw new Error("PasswordHasher.verify() is not implemented"); }
}

export class BcryptPasswordHasher extends PasswordHasher {
  constructor(rounds = 10) {
    super();
    this.rounds = rounds;
  }

  async hash(plainText) {
    return bcrypt.hash(plainText, this.rounds);
  }

  async verify(plainText, hash) {
    return bcrypt.compare(plainText, hash);
  }
}
