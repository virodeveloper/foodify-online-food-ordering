# Foodify — SOLID principles in the code

All five SOLID principles are implemented in the back end
([`Backend/src`](../Backend/src)). For each principle this document shows the
problem in the original code, what Foodify does instead, the files to open and
the tests that prove it.

JavaScript has no `interface` keyword. Where an interface is needed, Foodify
uses an **abstract class** whose methods throw `"not implemented"` until a
subclass overrides them (see [`repositories/ports.js`](../Backend/src/repositories/ports.js)).

| | Principle | One-line summary in Foodify |
| --- | --- | --- |
| **S** | Single Responsibility | Controllers speak HTTP, services hold rules, repositories store data |
| **O** | Open/Closed | New discount types and payment methods are added as new classes |
| **L** | Liskov Substitution | MongoDB and in-memory repositories pass one shared contract test suite |
| **I** | Interface Segregation | Small role interfaces: accounts vs carts, token issuer vs verifier |
| **D** | Dependency Inversion | Services depend on ports; `container.js` picks the implementations |

```mermaid
classDiagram
    direction LR

    class OrderService {
        +quote(items, promoCode)
        +placeOrder(userId, checkout)
        +updateStatus(orderId, status)
    }
    class PricingService {
        +quote(lines, promo)
    }
    class PromoService {
        +getUsable(code)
    }

    class DiscountStrategy {
        <<abstract>>
        +type
        +calculate(input) number
        +validateValue(value)
    }
    class PercentageDiscount
    class FlatAmountDiscount
    class FreeDeliveryDiscount
    class DiscountStrategyRegistry {
        +register(strategy)
        +get(type)
    }

    class PaymentProcessor {
        <<abstract>>
        +method
        +charge(request) result
    }
    class CashOnDeliveryProcessor
    class SimulatedOnlinePaymentProcessor
    class PaymentProcessorRegistry {
        +register(processor)
        +get(method)
    }

    class OrderRepository {
        <<interface>>
    }
    class FoodRepository {
        <<interface>>
    }
    class CartRepository {
        <<interface>>
    }
    class MongoOrderRepository
    class InMemoryOrderRepository

    OrderService --> PricingService
    OrderService --> PromoService
    OrderService --> PaymentProcessorRegistry
    OrderService ..> OrderRepository
    OrderService ..> FoodRepository
    OrderService ..> CartRepository
    PricingService --> DiscountStrategyRegistry
    DiscountStrategyRegistry o-- DiscountStrategy
    PaymentProcessorRegistry o-- PaymentProcessor
    DiscountStrategy <|-- PercentageDiscount
    DiscountStrategy <|-- FlatAmountDiscount
    DiscountStrategy <|-- FreeDeliveryDiscount
    PaymentProcessor <|-- CashOnDeliveryProcessor
    PaymentProcessor <|-- SimulatedOnlinePaymentProcessor
    OrderRepository <|.. MongoOrderRepository
    OrderRepository <|.. InMemoryOrderRepository
```

---

## S — Single Responsibility Principle

> A class should have one reason to change.

**Before.** One function in the original `userController.js` parsed the HTTP
request, validated the input, queried MongoDB, hashed the password, created the
JWT and wrote the HTTP response. A change to the database, to the hashing
algorithm, to the validation rules or to the response format all meant editing
the same function.

```js
// original Backend/controllers/userController.js (shortened)
const registerUser = async (req, res) => {
  const { name, password, email } = req.body;
  if (!name || !password || !email) return res.status(400).json({ ... });   // validation
  const exists = await userModel.findOne({ email });                        // database
  if (!validator.isEmail(email)) return res.status(400).json({ ... });      // validation
  const hashedPassword = await bcrypt.hash(password, await bcrypt.genSalt(10)); // hashing
  const user = await new userModel({ name, email, password: hashedPassword }).save(); // database
  const token = jwt.sign({ ... }, process.env.JWT_SECRET, { expiresIn: "10d" });      // tokens
  return res.status(201).json({ success: true, token });                    // HTTP
};
```

**After.** The same feature is split so that each piece has exactly one job:

| Responsibility | Class / module | Changes when... |
| --- | --- | --- |
| Is the request well-formed? | [`validators/schemas.js`](../Backend/src/validators/schemas.js) `registerSchema` | the input rules change |
| HTTP in and out | [`AuthController`](../Backend/src/controllers/AuthController.js) | the API format changes |
| Registration and login rules | [`AuthService`](../Backend/src/services/AuthService.js) | the business rule changes |
| Storing users | [`MongoUserAccountRepository`](../Backend/src/repositories/mongo/MongoUserAccountRepository.js) | the database changes |
| Hashing passwords | [`BcryptPasswordHasher`](../Backend/src/services/security/passwordHasher.js) | the algorithm changes |
| Signing tokens | [`JwtTokenService`](../Backend/src/services/security/tokenService.js) | the token format changes |
| Turning errors into responses | [`errorHandler`](../Backend/src/middleware/errorHandler.js) | the error format changes |

```js
// Backend/src/controllers/AuthController.js: only HTTP
register = async (req, res) => {
  const session = await this.authService.register(req.body);
  res.status(201).json({ success: true, message: "User Registered", ...session });
};
```

Other examples: [`PricingService`](../Backend/src/services/pricing/PricingService.js)
only calculates bills; [`DashboardService`](../Backend/src/services/DashboardService.js)
only builds reports; [`core/orderStatus.js`](../Backend/src/core/orderStatus.js)
only knows the order lifecycle.

**Proof:** each class has its own focused unit tests, e.g.
[`tests/unit/pricing.test.js`](../Backend/tests/unit/pricing.test.js) tests
pricing with no HTTP, database or users involved.

---

## O — Open/Closed Principle

> Open for extension, closed for modification.

**Before.** Discount types were an `if / else if` chain inside the React cart
page. A new kind of promotion meant editing that component (and nothing on the
server checked it at all).

```js
// original Frontend/src/pages/Cart/Cart.jsx
if (promo.data.discountType === "percentage") {
  setDiscount((getTotalCartAmount() * promo.data.discount) / 100);
} else if (promo.data.discountType === "amount") {
  setDiscount(promo.data.discount);
}
```

**After.** The **Strategy pattern**. Every discount type is a class with the
same `calculate()` method, kept in a registry:
[`services/pricing/discountStrategies.js`](../Backend/src/services/pricing/discountStrategies.js)

```js
export class PercentageDiscount extends DiscountStrategy {
  get type() { return "percentage"; }
  calculate({ subtotal, value }) { return Math.round((subtotal * value) / 100); }
}

export class FlatAmountDiscount extends DiscountStrategy {
  get type() { return "amount"; }
  calculate({ value }) { return value; }
}
```

`PricingService` asks the registry for the strategy and never names a type:

```js
const strategy = this.discountStrategies.get(promo.discountType);
const raw = strategy.calculate({ subtotal, deliveryFee, value: promo.discount });
```

**The extension that proves it.** A third promotion, *free delivery*, was added
by writing one new class and one line in `container.js`. `PricingService`,
`PromoService`, `OrderService`, the routes and the validators were not touched;
the admin panel shows the new type automatically because it reads the list from
`GET /api/promo/types`.

```js
export class FreeDeliveryDiscount extends DiscountStrategy {
  get type() { return "free_delivery"; }
  calculate({ deliveryFee }) { return deliveryFee; }
}
```

```js
// Backend/src/container.js: the only edit needed to switch it on
new DiscountStrategyRegistry([
  new PercentageDiscount(),
  new FlatAmountDiscount(),
  new FreeDeliveryDiscount(),
]);
```

The same design is used for payment methods
([`services/payment/paymentProcessors.js`](../Backend/src/services/payment/paymentProcessors.js):
`CashOnDeliveryProcessor`, `SimulatedOnlinePaymentProcessor`) and, as data
instead of classes, for the order status table.

**Proof:** `pricing.test.js` → *"OCP: a brand-new discount type works without
changing PricingService"* defines a new strategy inside the test and prices an
order with it.

---

## L — Liskov Substitution Principle

> Anything that works with a base type must work, unchanged, with every subtype.

**Where it matters.** Services receive "a repository" and must behave the same
whether it is the MongoDB one or the in-memory one; `OrderService` receives "a
payment processor" and must never ask which one it is.

**How it is kept true.**

1. Every implementation returns the **same shapes**: plain objects with a
   string `_id`; `null` (not an exception) when something is not found; a
   boolean from `delete`. A malformed id returns `null` from MongoDB exactly as
   it does from memory, instead of throwing a `CastError`.
2. Every payment processor returns `{ paid, reference }`. Cash on delivery does
   not throw or need a special case; it simply returns `paid: false`.
3. The error classes (`NotFoundError`, `ValidationError`, ...) all extend
   `AppError`, and the error handler treats them uniformly through
   `statusCode` and `code`.

**Proof by machine.** One contract test suite,
[`tests/contract/repositoryContracts.js`](../Backend/tests/contract/repositoryContracts.js),
is executed twice:

```js
// tests/unit/repositories.inMemory.test.js
describeRepositoryContract("in-memory", () => createInMemoryRepositories());

// tests/integration/repositories.mongo.test.js
describeRepositoryContract("MongoDB", async () => { await database.clear(); return createMongoRepositories(); });
```

Both runs pass the same 15 expectations, so the two families are
interchangeable. In `orderService.test.js`, *"LSP/OCP: any PaymentProcessor
subclass can be plugged in unchanged"* swaps in a processor that did not exist
when `OrderService` was written.

---

## I — Interface Segregation Principle

> Clients should not be forced to depend on methods they do not use.

**Before.** Every controller imported the whole Mongoose `userModel` — the
login code, the cart code and the order code could all read and write any
field of any user, including password hashes.

**After.** Interfaces are split by the *role* the client needs:

| Narrow interface | Methods | Used by | Does not get |
| --- | --- | --- | --- |
| `UserAccountRepository` | `findByEmail`, `findById`, `create`, `count` | `AuthService`, `DashboardService` | any cart method |
| `CartRepository` | `getCart`, `saveCart`, `clearCart` | `CartService`, `OrderService` | passwords, emails, roles |
| `TokenIssuer` | `issue(payload)` | `AuthService` | `verify` |
| `TokenVerifier` | `verify(token)` | `authenticate` middleware | `issue` |

Accounts and carts live in the **same MongoDB collection**, yet they are two
interfaces with two small implementations
([`MongoUserAccountRepository`](../Backend/src/repositories/mongo/MongoUserAccountRepository.js),
[`MongoCartRepository`](../Backend/src/repositories/mongo/MongoCartRepository.js)).
`OrderService` needs to empty the cart after checkout, so it is given a
`CartRepository` — it has no way to reach a user's password hash, and the
account repository never returns `cartData`.

```js
// Backend/src/middleware/authenticate.js: needs one method, gets one method
export const createAuthenticate = (tokenVerifier) => (req, _res, next) => {
  ...
  req.user = tokenVerifier.verify(token);
```

`JwtTokenService` happens to implement both token roles, but each client is
written against only the half it uses; the unit tests pass a one-method fake
(`{ issue: ... }` or `{ verify: ... }`).

**Proof:** `authService.test.js` builds `AuthService` with
`tokenIssuer = { issue }` only; `middlewareAndDashboard.test.js` builds the
middleware with `{ verify }` only; the contract test *"never exposes the cart
on an account"*.

---

## D — Dependency Inversion Principle

> High-level policy should not depend on low-level detail; both depend on
> abstractions.

**Before.** Business code imported its infrastructure directly, so it could not
run without a live MongoDB and could not be changed without editing it:

```js
// original controllers
import userModel from "../models/userModel.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
```

**After.** Services import **no** infrastructure. They receive abstractions
through their constructors:

```js
// Backend/src/services/AuthService.js
export class AuthService {
  constructor({ users, passwordHasher, tokenIssuer }) { ... }
}
```

The dependency arrows point *inwards*: `MongoUserAccountRepository` depends on
the `UserAccountRepository` port defined next to the business layer, not the
other way round. The only file that names concrete classes is the composition
root, [`container.js`](../Backend/src/container.js):

```js
const passwordHasher = new BcryptPasswordHasher(config.bcryptRounds);
const tokenService   = new JwtTokenService({ secret: config.jwtSecret, ... });
const authService    = new AuthService({ users, passwordHasher, tokenIssuer: tokenService });
```

What this buys:

- **Swap the database** — pass different repositories to `buildContainer`.
  The unit tests do exactly that with the in-memory set.
- **Swap an algorithm** — replace `BcryptPasswordHasher` in one line.
- **Control time** — `clock` is injected, so tests for promo expiry and the
  dashboard use a fixed date.
- **Fast tests** — 86 unit tests run in well under a second with no database.

**Proof:** `grep -REn "^import .*(mongoose|bcrypt|jsonwebtoken|express)" Backend/src/services`
only matches the two adapter files in `services/security/`; no business service
imports a framework or driver.
