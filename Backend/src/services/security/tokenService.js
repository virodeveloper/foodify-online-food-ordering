import jwt from "jsonwebtoken";
import { UnauthorizedError } from "../../core/errors.js";

/**
 * Two narrow ports instead of one (Interface Segregation):
 *  - AuthService only issues tokens          -> TokenIssuer
 *  - the authenticate middleware only checks -> TokenVerifier
 * JwtTokenService happens to implement both.
 */
export class TokenIssuer {
  issue(payload) { throw new Error("TokenIssuer.issue() is not implemented"); }
}

export class TokenVerifier {
  /** Returns the payload or throws UnauthorizedError. */
  verify(token) { throw new Error("TokenVerifier.verify() is not implemented"); }
}

export class JwtTokenService {
  constructor({ secret, expiresIn = "7d" }) {
    if (!secret) throw new Error("JwtTokenService requires a secret");
    this.secret = secret;
    this.expiresIn = expiresIn;
  }

  issue(payload) {
    return jwt.sign(payload, this.secret, { expiresIn: this.expiresIn });
  }

  verify(token) {
    try {
      const { iat, exp, ...payload } = jwt.verify(token, this.secret);
      return payload;
    } catch {
      throw new UnauthorizedError("Invalid or expired token");
    }
  }
}
