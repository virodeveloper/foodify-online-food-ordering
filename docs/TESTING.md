# Foodify — Testing

Foodify is tested at three levels. Every level is automated and can be run
with one command; the raw output of the last run is kept in
[`docs/test-results`](test-results) and as images in
[`docs/screenshots`](screenshots).

| Level | What is tested | Tool | Tests | Where |
| --- | --- | --- | --- | --- |
| **Unit** (back end) | One class at a time, with in-memory fakes. No database, no HTTP. | Vitest | 86 | [`Backend/tests/unit`](../Backend/tests/unit) |
| **Unit** (front end) | Pure cart functions and the `FoodItem` component | Vitest + React Testing Library | 11 | [`Frontend/src/**/*.test.*`](../Frontend/src) |
| **Integration** | The real API over HTTP: routes → middleware → controllers → services → repositories → a real MongoDB | Vitest + Supertest + mongodb-memory-server | 46 | [`Backend/tests/integration`](../Backend/tests/integration) |
| **System** | The whole deployed stack through a real browser: nginx + both React apps + API + MongoDB | Playwright (Chromium) | 16 | [`e2e/tests`](../e2e/tests) |
| | | **Total** | **159** | |

Back-end coverage from the unit + integration run: **98.7 % of statements,
94.8 % of branches**.

## How to run

```bash
# everything, saving the output to docs/test-results/
docker compose up -d --build        # the system tests need a running stack
./scripts/run-all-tests.sh

# one level at a time
cd Backend  && npm run test:unit
cd Backend  && npm run test:integration
cd Backend  && npm run test:coverage      # HTML report in Backend/coverage/
cd Frontend && npm test
cd e2e      && npm test                   # HTML report: npm run report

# system tests against the AWS deployment (URL read from the CloudFormation stack)
./scripts/test-aws.sh
```

First-time setup: `npm install` in `Backend`, `Frontend` and `e2e`, then
`npx playwright install chromium` in `e2e`.

## 1. Unit testing

Because services receive their dependencies through the constructor
(see [SOLID.md](SOLID.md), Dependency Inversion), each one is tested alone with
in-memory repositories and small fakes. The 86 back-end unit tests run in
under half a second.

| File | Subject | Examples of what is checked |
| --- | --- | --- |
| [`pricing.test.js`](../Backend/tests/unit/pricing.test.js) | Discount strategies, `PricingService` | 10 % of Rs 1,350 = Rs 135; flat discount; free delivery; a discount can never make the total negative; minimum order flag; a new strategy works without changing `PricingService` (OCP) |
| [`authService.test.js`](../Backend/tests/unit/authService.test.js) | `AuthService`, bcrypt and JWT adapters | Password is stored hashed; duplicate email → conflict; wrong password and unknown email give the same error; only admins pass `loginAdmin`; tampered and expired tokens are rejected |
| [`orderService.test.js`](../Backend/tests/unit/orderService.test.js) | `OrderService`, order state machine | Prices come from the database, not the client; duplicate lines merged; unavailable item refused; cart emptied after order; below-minimum order refused and cart kept; expired / inactive / unknown promo; cash vs online payment; legal and illegal status changes; any `PaymentProcessor` subclass can be plugged in (LSP) |
| [`cartFoodPromo.test.js`](../Backend/tests/unit/cartFoodPromo.test.js) | `CartService`, `FoodService`, `PromoService` | Quantity increments and decrements; item removed at zero; unknown food refused; promo code normalised to upper case; percentage must be 1–100 |
| [`middlewareAndDashboard.test.js`](../Backend/tests/unit/middlewareAndDashboard.test.js) | `authenticate`, `authorize`, `validate`, error handler, config, `DashboardService`, seeder | Missing / wrong token → 401; wrong role → 403; unknown fields stripped; unexpected errors hide internal details; production refuses to start without `JWT_SECRET`; revenue excludes cancelled orders; seeding is idempotent |
| [`repositories.inMemory.test.js`](../Backend/tests/unit/repositories.inMemory.test.js) | In-memory repositories | Runs the shared repository contract (see below) |
| [`cart.test.js`](../Frontend/src/utils/cart.test.js) | Front-end cart helpers | Counting, adding, removing, order payload, rupee formatting, menu filter |
| [`FoodItem.test.jsx`](../Frontend/src/components/FoodItem/FoodItem.test.jsx) | `FoodItem` React component | Renders name and price; add button calls the store; quantity stepper; sold-out item cannot be added |

![Back-end unit tests](screenshots/tests-1-backend-unit.png)

![Front-end unit tests](screenshots/tests-4-frontend-unit.png)

## 2. Integration testing

Integration tests start a **real MongoDB server in memory**, build the real
Express application with the MongoDB repositories and call it over HTTP with
Supertest. Nothing is mocked, so they prove the layers work together: routing,
authentication, authorisation, validation, business rules, Mongoose schemas and
indexes.

| File | Area | Examples of what is checked |
| --- | --- | --- |
| [`auth.api.test.js`](../Backend/tests/integration/auth.api.test.js) | Health, sign-up, login, profile | 201 + token on register; bcrypt hash in the database; `role: "admin"` in the request body is ignored; 400 on bad email / short password; 409 on duplicate; 401 on wrong password or forged token; 403 for a customer on the admin login; security headers; 429 after 100 login attempts |
| [`menuAndCart.api.test.js`](../Backend/tests/integration/menuAndCart.api.test.js) | Menu and cart | Public menu with category and search filters; add / edit / remove need an admin token (401 anonymous, 403 customer); cart is per user and persists; a `userId` in the body cannot touch someone else's cart |
| [`checkoutAndAdmin.api.test.js`](../Backend/tests/integration/checkoutAndAdmin.api.test.js) | Promo codes, checkout, orders, dashboard | Server-side quote; order placed, stored and cart emptied; tampered `amount` / `price` ignored; seven kinds of invalid checkout → 400; customers see only their own orders; status moves Processing → Out for delivery → Delivered and cannot skip (409); dashboard totals match the orders placed |
| [`repositories.mongo.test.js`](../Backend/tests/integration/repositories.mongo.test.js) | MongoDB repositories | Runs the shared repository contract against MongoDB |

**Repository contract tests.** One suite,
[`tests/contract/repositoryContracts.js`](../Backend/tests/contract/repositoryContracts.js),
runs against both the in-memory and the MongoDB repositories. Passing both
proves the two are interchangeable (Liskov Substitution), which is what makes
the fast unit tests trustworthy.

![Integration tests](screenshots/tests-2-backend-integration.png)

Coverage of the back end (unit + integration together):

![Coverage summary](screenshots/tests-3-backend-coverage.png)

![Coverage HTML report](screenshots/tests-coverage-report.png)

## 3. System testing

System tests treat Foodify as a black box. Playwright opens Chromium, goes to
the public URL and uses the site as a customer and as an administrator would.
They run against the Docker stack locally and, unchanged, against the AWS
deployment (`BASE_URL`). Each run creates its own customers, dishes and promo
codes, so it does not depend on existing data.

| ID | Scenario | Expected result | Status |
| --- | --- | --- | --- |
| ST-01 | Open the home page | Foodify title, hero, categories and at least 20 dishes are shown | Pass |
| ST-02 | Click the Pizza category; search "biryani" | Only the 3 pizzas, then only the 2 biryanis, are listed | Pass |
| ST-03 | Sign up, log out, sign up again with the same email | First sign-up succeeds; second shows "An account with this email already exists" | Pass |
| ST-04 | Log in with a wrong, then the right password | "Invalid email or password", then "Login Successful" | Pass |
| ST-05 | Add 2 burgers + fries, apply an unknown and then a valid promo, remove an item | Subtotal Rs 1,350, delivery Rs 150, total Rs 1,500; unknown code rejected; WELCOME10 gives − Rs 135 → Rs 1,365; totals update after removal | Pass |
| ST-06 | Try to check out below the minimum and without a login | Checkout button disabled below Rs 300; then the login dialog opens | Pass |
| ST-07 | Guest fills cart, signs up, checks out with cash on delivery | Cart survives sign-up; form pre-filled; order appears in My Orders as "Order Processing", Rs 850; cart is empty | Pass |
| ST-08 | Order with FLAT200 and the demo online payment | Gateway shows Rs 1,300; order is listed as "Paid online" | Pass |
| ST-09 | Add to cart, clear the browser session, log in again | The saved cart is restored from the account | Pass |
| ST-10 | Open an admin page without logging in; try a wrong password | Redirected to the admin login; "Invalid email or password" | Pass |
| ST-11 | Log in to the admin panel with a customer account | "This account is not an administrator" | Pass |
| ST-12 | Admin logs in | Dashboard shows statistics, revenue chart and order status counts | Pass |
| ST-13 | Admin adds a dish; customer site; admin removes it | The dish appears on the public menu, then disappears | Pass |
| ST-14 | Admin creates a 50 % promo code; customer applies it | Rs 1,100 pizza is discounted by Rs 550; code is then deleted | Pass |
| ST-15 | Customer places an order; admin moves it to Out for delivery, then Delivered | Admin sees the order with the right customer and total; only legal next statuses are offered; the customer's page shows each new status; the status is locked once delivered | Pass |
| ST-16 | Call admin API endpoints without a token | Health is OK; order list, statistics, remove food and change status all return 401 | Pass |

![System tests](screenshots/tests-5-system-e2e.png)

![Playwright HTML report](screenshots/tests-playwright-report.png)

### System tests against the AWS deployment

The same Playwright suite runs against the live site with one command, which
reads the public URL from the CloudFormation stack:

```bash
./scripts/test-aws.sh
```

Output of the latest run against http://54.79.73.197/ (saved in
[`docs/test-results/6-system-e2e-aws.txt`](test-results/6-system-e2e-aws.txt)):

![System tests against AWS](screenshots/tests-6-system-e2e-aws.png)

### Application screenshots taken during the system test run

| | |
| --- | --- |
| ![Home](screenshots/01-home.png) Home page | ![Category filter](screenshots/02-menu-category-filter.png) Category filter |
| ![Search](screenshots/03-menu-search.png) Search | ![Sign up](screenshots/04-signup-form.png) Sign-up form |
| ![Invalid login](screenshots/05-login-invalid.png) Wrong password rejected | ![Cart](screenshots/06-cart-with-promo.png) Cart with promo code |
| ![Checkout](screenshots/07-checkout.png) Checkout | ![My orders](screenshots/08-my-orders.png) My orders |
| ![Demo payment](screenshots/09-demo-payment.png) Demo payment gateway | ![Admin login](screenshots/10-admin-login.png) Admin login |
| ![Dashboard](screenshots/11-admin-dashboard.png) Admin dashboard | ![Add item](screenshots/12-admin-add-item.png) Add menu item |
| ![Menu list](screenshots/13-admin-menu-list.png) Menu management | ![Promo codes](screenshots/14-admin-promo-codes.png) Promo codes |
| ![Orders](screenshots/15-admin-orders.png) Order management | ![Delivered](screenshots/16-order-delivered.png) Customer sees "Delivered" |

## Problems in the original code that the tests now guard against

These were found by reading the original code; each one now has tests that
fail if it comes back.

| Problem in the original project | Fix | Guarded by |
| --- | --- | --- |
| Admin endpoints had no authentication | `authenticate` + `authorize("admin")` on every admin route | Integration tests (401 / 403 cases), ST-10, ST-11, ST-16 |
| The API stored whatever total the browser sent | Server-side pricing in `PricingService` | Unit + integration "tampered amount" tests, ST-05 |
| Promo check ignored the expiry date and the active flag | `PromoService.getUsable` | Unit + integration promo tests |
| A `userId` in the request body decided whose cart was changed | Identity comes only from the verified token | Integration test "uses the identity in the token" |
| A malformed id would make Mongoose throw a `CastError` (HTTP 500) | Repositories validate ids and return `null` | Repository contract tests |
| Customer and admin apps on one origin would share one `token` key in `localStorage` | Separate storage keys per app | ST-11, ST-15 (both apps used in one run) |
