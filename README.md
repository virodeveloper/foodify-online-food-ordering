# Foodify — Online Food Ordering System

Foodify is a full-stack food ordering website: customers browse a menu, fill a
cart, apply promo codes, check out and track their orders; staff manage the
menu, orders and promotions from an admin dashboard.

It is a university software-architecture project. The starting point was an
existing open-source project, which was then restructured around a layered
architecture and the SOLID principles, secured, tested at three levels and
deployed to AWS.

| | |
| --- | --- |
| **Live site (AWS)** | http://54.79.73.197/ |
| **Admin dashboard** | http://54.79.73.197/admin/ |
| **API health check** | http://54.79.73.197/api/health |
| **Source code** | https://github.com/virodeveloper/foodify-online-food-ordering |
| **Original project** | [VishalRMahajan/Nivala-Food-Ordering-Website](https://github.com/VishalRMahajan/Nivala-Food-Ordering-Website) (MIT) |

![Foodify home page](docs/screenshots/01-home.png)

## Features

**Customer website** ([`Frontend/`](Frontend))
- Menu with categories, search, veg / non-veg labels and sold-out items
- Sign-up and login (JWT); a guest's cart is kept when they sign in
- Cart saved to the account, promo codes, server-calculated totals
- Checkout with delivery details, cash on delivery or a simulated online payment
- Order history with live status

**Admin dashboard** ([`Admin/`](Admin), served at `/admin/`)
- Statistics: orders, revenue, customers, best sellers, last 7 days
- Add, re-price, mark sold out and remove menu items
- Order list with a status workflow (Processing → Out for delivery → Delivered / Cancelled)
- Promo codes: percentage, fixed amount or free delivery, with expiry dates

**REST API** ([`Backend/`](Backend))
- Node.js + Express + MongoDB, layered architecture with dependency injection
- Role-based access control, input validation, rate limiting, security headers

## Documentation

| Document | Contents |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture style, the six architecture principles applied, diagrams, data model, AWS deployment view, changes from the original |
| [docs/SOLID.md](docs/SOLID.md) | The five SOLID principles: before, after, files and proving tests |
| [docs/TESTING.md](docs/TESTING.md) | Unit, integration and system testing: strategy, test cases, results and screenshots |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Running locally, deploying to AWS, operating and removing the deployment |
| [docs/diagrams](docs/diagrams) | PNG copies of every diagram |
| [docs/screenshots](docs/screenshots) | Application and test-run screenshots |

## Architecture in one picture

![Layered architecture](docs/diagrams/02-layered-architecture.png)

Requests flow routes → middleware → controllers → services. Services depend on
repository *interfaces*; MongoDB repositories implement them and are plugged in
by one composition root, [`Backend/src/container.js`](Backend/src/container.js).
In production nginx serves both React apps and proxies `/api` to the API, so
the whole system has one public origin.

![AWS deployment](docs/diagrams/06-aws-deployment.png)

## Quick start

Requirements: Docker Desktop.

```bash
cp .env.example .env            # put a random value in JWT_SECRET
docker compose up -d --build
```

Open http://localhost:8080/ (customer site) and http://localhost:8080/admin/
(admin dashboard; the login is `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`).
Demo promo codes: `WELCOME10`, `FLAT200`, `FREEDEL`.

Running without Docker and deploying to AWS are described in
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Tests

```bash
./scripts/run-all-tests.sh      # all levels; output saved in docs/test-results/
```

| Level | Tool | Tests |
| --- | --- | --- |
| Unit (back end) | Vitest | 86 |
| Unit (front end) | Vitest + React Testing Library | 11 |
| Integration (API + MongoDB) | Vitest + Supertest + mongodb-memory-server | 46 |
| System (browser, whole stack) | Playwright | 16 |

Back-end statement coverage: 98.7 %. Details: [docs/TESTING.md](docs/TESTING.md).

## Repository layout

```
Backend/     REST API (Express, Mongoose) and its unit + integration tests
Frontend/    customer website (React + Vite)
Admin/       admin dashboard (React + Vite)
e2e/         system tests (Playwright) and report/diagram scripts
deploy/      nginx image for the web tier, AWS CloudFormation template
docs/        architecture, SOLID, testing and deployment documents
scripts/     run-all-tests.sh
docker-compose.yml
```

## Technology

React 18, Vite, React Router, Axios · Node.js 22, Express 4, Mongoose 8, zod,
JSON Web Tokens, bcrypt · MongoDB 7 · nginx · Docker Compose · AWS EC2, Elastic
IP, IAM, Systems Manager, CloudFormation · Vitest, Supertest, Playwright.

## Credits and licence

Foodify is based on **Nivala** by Vishal Mahajan, used and modified under the
MIT licence; the original commit history is preserved in this repository and
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#7-what-changed-from-the-original-project)
lists what was changed. Food photographs are served from Unsplash. Online
payment is simulated; no real payment is taken.

Released under the [MIT licence](LICENSE).
