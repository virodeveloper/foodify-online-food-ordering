import { beforeEach, describe, expect, it } from "vitest";
import { ConflictError, ForbiddenError, NotFoundError, UnauthorizedError } from "../../src/core/errors.js";
import { createInMemoryRepositories } from "../../src/repositories/memory/inMemoryRepositories.js";
import { AuthService } from "../../src/services/AuthService.js";
import { BcryptPasswordHasher, PasswordHasher } from "../../src/services/security/passwordHasher.js";
import { JwtTokenService } from "../../src/services/security/tokenService.js";

/** Test double: proves AuthService only relies on the PasswordHasher contract. */
class FakeHasher extends PasswordHasher {
  async hash(plain) { return `hashed:${plain}`; }
  async verify(plain, hash) { return hash === `hashed:${plain}`; }
}

const fakeTokens = { issue: (payload) => `token-for-${payload.email}` };

describe("AuthService", () => {
  let users;
  let auth;

  beforeEach(() => {
    users = createInMemoryRepositories().users;
    auth = new AuthService({ users, passwordHasher: new FakeHasher(), tokenIssuer: fakeTokens });
  });

  it("registers a customer, hashes the password and returns a session", async () => {
    const session = await auth.register({ name: "Ali", email: "ali@example.com", password: "secret123" });

    expect(session.token).toBe("token-for-ali@example.com");
    expect(session.user).toEqual({ id: expect.any(String), name: "Ali", email: "ali@example.com", role: "user" });

    const stored = await users.findByEmail("ali@example.com");
    expect(stored.password).toBe("hashed:secret123");
  });

  it("never returns the password hash to the caller", async () => {
    const session = await auth.register({ name: "Ali", email: "ali@example.com", password: "secret123" });
    expect(JSON.stringify(session)).not.toContain("hashed:");
  });

  it("rejects a duplicate email", async () => {
    await auth.register({ name: "Ali", email: "ali@example.com", password: "secret123" });
    await expect(
      auth.register({ name: "Other", email: "ALI@example.com", password: "another123" })
    ).rejects.toThrow(ConflictError);
  });

  it("logs in with correct credentials", async () => {
    await auth.register({ name: "Ali", email: "ali@example.com", password: "secret123" });
    const session = await auth.login({ email: "ali@example.com", password: "secret123" });
    expect(session.user.email).toBe("ali@example.com");
  });

  it("gives the same error for a wrong password and an unknown email", async () => {
    await auth.register({ name: "Ali", email: "ali@example.com", password: "secret123" });

    const wrongPassword = await auth.login({ email: "ali@example.com", password: "nope" }).catch((e) => e);
    const unknownEmail = await auth.login({ email: "ghost@example.com", password: "nope" }).catch((e) => e);

    expect(wrongPassword).toBeInstanceOf(UnauthorizedError);
    expect(unknownEmail).toBeInstanceOf(UnauthorizedError);
    expect(wrongPassword.message).toBe(unknownEmail.message);
  });

  it("only lets administrators use the admin login", async () => {
    await auth.register({ name: "Ali", email: "ali@example.com", password: "secret123" });
    await auth.register({ name: "Boss", email: "boss@example.com", password: "secret123", role: "admin" });

    await expect(auth.loginAdmin({ email: "ali@example.com", password: "secret123" })).rejects.toThrow(ForbiddenError);
    const session = await auth.loginAdmin({ email: "boss@example.com", password: "secret123" });
    expect(session.user.role).toBe("admin");
  });

  it("returns a profile and fails for an unknown user", async () => {
    const { user } = await auth.register({ name: "Ali", email: "ali@example.com", password: "secret123" });
    expect(await auth.getProfile(user.id)).toMatchObject({ name: "Ali" });
    await expect(auth.getProfile("missing")).rejects.toThrow(NotFoundError);
  });
});

describe("security adapters", () => {
  it("BcryptPasswordHasher produces a salted hash that verifies", async () => {
    const hasher = new BcryptPasswordHasher(4);
    const hash = await hasher.hash("secret123");

    expect(hash).not.toBe("secret123");
    expect(await hasher.hash("secret123")).not.toBe(hash);
    expect(await hasher.verify("secret123", hash)).toBe(true);
    expect(await hasher.verify("wrong", hash)).toBe(false);
  });

  it("JwtTokenService round-trips a payload and rejects tampering", () => {
    const tokens = new JwtTokenService({ secret: "s3cret" });
    const token = tokens.issue({ id: "1", role: "admin" });

    expect(tokens.verify(token)).toEqual({ id: "1", role: "admin" });
    expect(() => tokens.verify(`${token}x`)).toThrow(UnauthorizedError);
    expect(() => new JwtTokenService({ secret: "other" }).verify(token)).toThrow(UnauthorizedError);
  });

  it("JwtTokenService rejects an expired token", () => {
    const tokens = new JwtTokenService({ secret: "s3cret", expiresIn: -1 });
    expect(() => tokens.verify(tokens.issue({ id: "1" }))).toThrow(UnauthorizedError);
  });
});
