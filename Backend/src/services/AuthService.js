import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "../core/errors.js";

const toPublicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

/**
 * Registration and login rules. Knows nothing about Express, MongoDB, bcrypt
 * or JWT: it receives a UserAccountRepository, a PasswordHasher and a
 * TokenIssuer from the composition root (Dependency Inversion).
 */
export class AuthService {
  constructor({ users, passwordHasher, tokenIssuer }) {
    this.users = users;
    this.passwordHasher = passwordHasher;
    this.tokenIssuer = tokenIssuer;
  }

  async register({ name, email, password, role = "user" }) {
    if (await this.users.findByEmail(email)) {
      throw new ConflictError("An account with this email already exists");
    }
    const user = await this.users.create({
      name,
      email,
      password: await this.passwordHasher.hash(password),
      role,
    });
    return this.#session(user);
  }

  async login({ email, password }) {
    const user = await this.users.findByEmail(email);
    // Same message for "no such user" and "wrong password" so the API does
    // not reveal which emails are registered.
    if (!user || !(await this.passwordHasher.verify(password, user.password))) {
      throw new UnauthorizedError("Invalid email or password");
    }
    return this.#session(user);
  }

  async loginAdmin(credentials) {
    const session = await this.login(credentials);
    if (session.user.role !== "admin") {
      throw new ForbiddenError("This account is not an administrator");
    }
    return session;
  }

  async getProfile(userId) {
    const user = await this.users.findById(userId);
    if (!user) throw new NotFoundError("User not found");
    return toPublicUser(user);
  }

  #session(user) {
    const publicUser = toPublicUser(user);
    return { token: this.tokenIssuer.issue(publicUser), user: publicUser };
  }
}
