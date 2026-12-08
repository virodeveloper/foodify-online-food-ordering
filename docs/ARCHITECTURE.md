# Foodify — Software Architecture

This document describes how Foodify is built, the architecture principles it
follows and where each one can be seen in the code. Diagrams are written in
Mermaid (GitHub renders them); PNG copies are in [`docs/diagrams`](diagrams).

- [1. System overview](#1-system-overview)
- [2. Architecture style: layered, with ports and adapters](#2-architecture-style-layered-with-ports-and-adapters)
- [3. Architecture principles applied](#3-architecture-principles-applied)
- [4. Runtime view: placing an order](#4-runtime-view-placing-an-order)
- [5. Data model](#5-data-model)
- [6. Deployment view (AWS)](#6-deployment-view-aws)
- [7. What changed from the original project](#7-what-changed-from-the-original-project)

The SOLID principles have their own document: [SOLID.md](SOLID.md).

---

## 1. System overview

Foodify is an online food ordering system with three applications that share
one REST API:

| Part | Technology | Folder | Used by |
| --- | --- | --- | --- |
| Customer website | React 18 + Vite | [`Frontend/`](../Frontend) | Customers: menu, cart, checkout, order tracking |
| Admin dashboard | React 18 + Vite | [`Admin/`](../Admin) | Staff: statistics, menu, orders, promo codes |
| REST API | Node.js + Express | [`Backend/`](../Backend) | Both websites |
| Database | MongoDB (Mongoose) | — | The API only |

```mermaid
flowchart LR
    customer([Customer])
    staff([Restaurant admin])

    subgraph foodify [Foodify system]
        web[Customer website<br/>React SPA]
        admin[Admin dashboard<br/>React SPA]
        api[REST API<br/>Node.js + Express]
        db[(MongoDB)]
    end

    photos[[Unsplash image CDN]]

    customer -->|browse, order, track| web
    staff -->|manage menu, orders, promos| admin
    web -->|HTTPS/JSON + JWT| api
    admin -->|HTTPS/JSON + admin JWT| api
    api -->|Mongoose| db
    web -.->|food photos| photos
    admin -.->|food photos| photos
```

## 2. Architecture style: layered, with ports and adapters

The API is a **layered architecture**. A request travels down through the
layers and each layer only talks to the one directly below it. The business
layer does not depend on the database layer: it depends on **ports**
(interfaces) which the data-access layer implements (**adapters**). In the
diagram, solid arrows mean "calls / depends on". The dotted arrows from the
ports mean "is implemented by": the source-code dependency runs the other way,
from the data-access classes *up* to the interfaces (dependency inversion).

```mermaid
flowchart TB
    root[container.js<br/>composition root]

    subgraph presentation [Presentation layer]
        routes[routes/index.js<br/>URL to handler mapping]
        mw[middleware/<br/>authenticate, authorize, validate, errorHandler]
        ctrl[controllers/<br/>HTTP in, HTTP out]
    end

    subgraph business [Business layer]
        svc[services/<br/>AuthService, FoodService, CartService,<br/>OrderService, PromoService, DashboardService]
        pricing[services/pricing/<br/>PricingService + discount strategies]
        payment[services/payment/<br/>payment processors]
        core[core/<br/>errors, order state machine]
    end

    subgraph ports [Ports = interfaces]
        repoPorts[repositories/ports.js<br/>FoodRepository, UserAccountRepository,<br/>CartRepository, OrderRepository, PromoRepository]
        secPorts[PasswordHasher,<br/>TokenIssuer, TokenVerifier]
    end

    subgraph data [Data access layer]
        mongoRepos[repositories/mongo/<br/>Mongo*Repository]
        memRepos[repositories/memory/<br/>InMemory*Repository, used by tests]
        sec[BcryptPasswordHasher,<br/>JwtTokenService]
        models[models/<br/>Mongoose schemas]
    end

    db[(MongoDB)]

    root -. builds and injects every layer .-> routes
    routes --> mw --> ctrl --> svc
    svc --> pricing
    svc --> payment
    svc --> core
    svc -->|depends on| repoPorts
    svc -->|depends on| secPorts
    repoPorts -. implemented by .-> mongoRepos
    repoPorts -. implemented by .-> memRepos
    secPorts -. implemented by .-> sec
    mongoRepos --> models --> db
```

Folder map of [`Backend/`](../Backend):

```
Backend/
├── server.js                 process entry: config -> DB -> container -> listen
├── src/
│   ├── app.js                builds the Express app from a container
│   ├── container.js          composition root (dependency injection)
│   ├── config/               env.js (all settings), db.js (connection)
│   ├── core/                 errors, asyncHandler, order status state machine
│   ├── routes/               URL table + guards per route
│   ├── middleware/           authenticate, authorize, validate, errorHandler
│   ├── validators/           zod schemas for every request body
│   ├── controllers/          one class per resource
│   ├── services/             business rules
│   │   ├── pricing/          PricingService, discount strategies
│   │   ├── payment/          payment processors
│   │   └── security/         password hashing, JWT
│   ├── repositories/
│   │   ├── ports.js          repository interfaces
│   │   ├── mongo/            MongoDB implementations
│   │   └── memory/           in-memory implementations (unit tests)
│   ├── models/               Mongoose schemas
│   └── seed/                 demo menu, promo codes, first admin
└── tests/                    unit, contract and integration tests
```

The two React apps follow the same idea on a smaller scale:
`pages/ + components/` (view) → `context/StoreContext.jsx` (state) →
`api/` (the only code that knows URLs and HTTP) → `utils/` (pure functions).

## 3. Architecture principles applied

Six principles were applied deliberately. Each row says what the principle
means here and where to look in the code.

### 3.1 Separation of concerns (layered architecture)

Each layer has one kind of work and knows nothing about the others' details.

| Concern | Where | What it must not do |
| --- | --- | --- |
| HTTP routing and guards | [`routes/index.js`](../Backend/src/routes/index.js) | contain logic |
| Input validation | [`validators/schemas.js`](../Backend/src/validators/schemas.js), [`middleware/validate.js`](../Backend/src/middleware/validate.js) | touch the database |
| HTTP translation | [`controllers/`](../Backend/src/controllers) | contain business rules |
| Business rules | [`services/`](../Backend/src/services) | know about Express, MongoDB, bcrypt or JWT |
| Persistence | [`repositories/mongo/`](../Backend/src/repositories/mongo) | contain business rules |
| Error-to-response mapping | [`middleware/errorHandler.js`](../Backend/src/middleware/errorHandler.js) | — (the only place that does it) |

In the original code one controller function did all six jobs.

### 3.2 Modularity: high cohesion, low coupling

Code that changes together lives together, and modules talk through small
interfaces. Pricing is one module (`services/pricing/`), payment is another
(`services/payment/`), security a third (`services/security/`). `OrderService`
uses all three without knowing how any of them works inside. A module can be
replaced or tested alone: the 86 unit tests run with no database and no HTTP
server.

### 3.3 Dependency injection and inversion of control

No class creates its own collaborators. Everything is passed in through the
constructor, and one file — the composition root,
[`container.js`](../Backend/src/container.js) — decides which concrete classes
are used:

```js
const orderService = new OrderService({
  orders, foods, carts,            // repository ports
  promoService, pricing, payments, // other business modules
  clock,                           // even "now" is injected, so tests control time
});
```

Because of this the integration tests build the same app with MongoDB
repositories, the unit tests build it with in-memory repositories, and
production code never contains an `if (test)` branch.

### 3.4 Single source of truth and externalised configuration

- **Configuration**: every setting is read from environment variables in one
  module, [`config/env.js`](../Backend/src/config/env.js), and handed to the
  rest of the code as a frozen object. Nothing else reads `process.env`. The
  same Docker image runs on a laptop and on AWS; only the `.env` file differs.
- **Prices**: the amount a customer pays is calculated in one place,
  [`PricingService`](../Backend/src/services/pricing/PricingService.js), from
  prices stored in the database. The browser only displays the server's quote.
  (The original calculated the total in React and the API stored whatever
  number the browser sent.)
- **Order lifecycle**: the legal status changes are one table in
  [`core/orderStatus.js`](../Backend/src/core/orderStatus.js).

### 3.5 Security by design (defence in depth)

Security is enforced in several independent layers, so one mistake does not
open the system:

| Layer | Control |
| --- | --- |
| Network (AWS) | Security group opens port 80 only; no SSH; MongoDB is not published outside the Docker network |
| Reverse proxy | nginx is the only public entry point; security headers |
| API edge | `helmet` headers, JSON body limit, rate limit on login/sign-up |
| Authentication | JWT signed with a secret from the environment; passwords hashed with bcrypt |
| Authorisation | `authorize("admin")` on every admin route (role-based access control) |
| Input | zod validation strips unknown fields: a client cannot send `role: "admin"` or its own `userId` |
| Business | Prices, discounts and totals are computed on the server |
| Errors | Unknown errors become a generic 500; no stack traces or database messages leave the server |
| Secrets | `.env` files are git-ignored; production refuses to start without `JWT_SECRET` |

The original project left every admin endpoint (add/remove food, list all
orders, change order status, promo CRUD) open to anyone without a login. Each
of these now has an integration test proving a 401/403.

### 3.6 Scalability through statelessness, and portability through containers

The API keeps no session data in memory: identity travels in the JWT and all
state is in MongoDB. Any number of API containers could therefore run behind a
load balancer without sticky sessions. The whole system is described as code —
[`docker-compose.yml`](../docker-compose.yml) for the containers and
[`deploy/aws/cloudformation.yml`](../deploy/aws/cloudformation.yml) for the AWS
resources — so an environment can be recreated from the repository alone. A
`/api/health` endpoint reports whether the API and its database are up and is
used by Docker health checks.

### Also applied

- **DRY** — `asyncHandler` and the central error handler removed the
  `try/catch` + `res.status(500)` block that every original controller
  repeated; `OrderSummary` is one React component used by both the cart and
  checkout pages.
- **Fail fast** — invalid configuration stops the process at start-up; invalid
  requests are rejected before any service code runs.
- **Testability as a design goal** — see [TESTING.md](TESTING.md).

## 4. Runtime view: placing an order

```mermaid
sequenceDiagram
    actor C as Customer
    participant W as React website
    participant N as nginx
    participant R as Routes + middleware
    participant OC as OrderController
    participant OS as OrderService
    participant PS as PromoService
    participant PR as PricingService
    participant PP as PaymentProcessor
    participant DB as Repositories / MongoDB

    C->>W: Click "Place Order"
    W->>N: POST /api/order/place (JWT, items, address, promoCode, paymentMethod)
    N->>R: proxy
    R->>R: authenticate (verify JWT), validate body (zod)
    R->>OC: place(req, res)
    OC->>OS: placeOrder(userId, body)
    OS->>DB: foods.findByIds(ids)
    DB-->>OS: foods with real prices
    OS->>PS: getUsable(promoCode)
    PS->>DB: promos.findByCode
    PS-->>OS: promo (active, not expired)
    OS->>PR: quote(lines, promo)
    PR-->>OS: subtotal, discount, delivery fee, total
    OS->>PP: charge(total, orderId)
    PP-->>OS: paid?, reference
    OS->>DB: orders.create(order snapshot)
    OS->>DB: carts.clearCart(userId)
    OS-->>OC: order
    OC-->>W: 201 { order }
    W-->>C: "Order Placed Successfully", My Orders page
```

Order status is a small state machine; the admin panel only offers the legal
next steps and the API rejects anything else with `409 Conflict`:

```mermaid
stateDiagram-v2
    [*] --> Processing: order placed
    Processing --> OutForDelivery
    Processing --> Cancelled
    OutForDelivery --> Delivered
    OutForDelivery --> Cancelled
    Delivered --> [*]
    Cancelled --> [*]

    Processing: Order Processing
    OutForDelivery: Out for delivery
```

## 5. Data model

```mermaid
erDiagram
    USER ||--o{ ORDER : places
    USER {
        ObjectId _id
        string name
        string email UK
        string password "bcrypt hash"
        string role "user or admin"
        object cartData "foodId to quantity"
    }
    FOOD {
        ObjectId _id
        string name
        string description
        number price
        string image "URL"
        string category
        string serve
        string type "Veg or Non-Veg"
        boolean isAvailable
    }
    ORDER {
        ObjectId _id
        string orderId UK
        string userId FK
        array items "snapshot: foodId, name, price, quantity"
        number subtotal
        number discount
        number deliveryFee
        number amount
        string promoCode
        object address
        string status
        date date
        string paymentMethod
        boolean payment
        string paymentReference
    }
    PROMO {
        ObjectId _id
        string promoCode UK
        number discount
        string discountType "percentage, amount, free_delivery"
        date expiryDate
        boolean isActive
    }
    ORDER }o--o| PROMO : "may use"
    ORDER }o--|{ FOOD : "snapshots"
```

An order stores a **snapshot** of each item (name and price at the time of
purchase), so editing or deleting a menu item later never changes history.

## 6. Deployment view (AWS)

```mermaid
flowchart TB
    user([Browser])

    subgraph aws [AWS region]
        eip[Elastic IP<br/>public address]
        subgraph sg [Security group: port 80]
            subgraph ec2 [EC2 + Docker Compose]
                nginx[web container<br/>nginx :80<br/>/ and /admin static files<br/>/api reverse proxy]
                api[api container<br/>Node.js :4000]
                mongo[(mongo container<br/>MongoDB :27017)]
                vol[[Docker volume on EBS<br/>mongo-data]]
            end
        end
        ssm[AWS Systems Manager<br/>shell access without SSH]
        cfn[CloudFormation stack<br/>creates all of the above]
    end

    gh[(GitHub repository)]

    user -->|HTTP :80| eip --> nginx
    nginx -->|/api/*| api
    api --> mongo
    mongo --- vol
    ssm -.-> ec2
    cfn -.-> ec2
    gh -.->|git clone on first boot| ec2
```

| AWS service | Role |
| --- | --- |
| **EC2** (t3.micro) | Runs the three containers |
| **EBS** (20 GB gp3, encrypted) | Disk, holds the MongoDB volume |
| **Elastic IP** | Stable public address that survives restarts |
| **Security Group** | Firewall: only port 80 is reachable |
| **IAM role + Systems Manager** | Remote administration with no SSH key or open port 22 |
| **CloudFormation** | Infrastructure as code: one template creates and deletes everything |

Only nginx is published. The API and MongoDB are reachable only on the private
Docker network, so the database cannot be reached from the internet.

Step-by-step instructions: [DEPLOYMENT.md](DEPLOYMENT.md).

**Known limits of this deployment** (acceptable for a course project, and the
first things to change for real use): a single instance is a single point of
failure; MongoDB runs on the same machine instead of a managed service; and the
site is served over plain HTTP because HTTPS needs a domain name (or CloudFront
in front).

## 7. What changed from the original project

Foodify is a modification of the open-source
[Nivala food ordering website](https://github.com/VishalRMahajan/Nivala-Food-Ordering-Website)
(MIT licence). The git history of this repository keeps the original commits,
so every change is visible with `git log` / `git diff 81bb37c`.

| Area | Original (Nivala) | Foodify |
| --- | --- | --- |
| Backend structure | Routes call controllers that do validation, business logic and Mongoose queries | Layered: routes → controllers → services → repository ports → MongoDB, wired in a composition root |
| Admin API security | No authentication on any admin endpoint | JWT + role check on every admin endpoint |
| Identity | `userId` written into `req.body` | Verified identity on `req.user`; body cannot spoof it |
| Order total | Calculated in the browser and trusted by the API | Calculated on the server from database prices |
| Promo codes | Expiry and active flag never checked; discount maths in React | Checked on the server; discount types are pluggable strategies |
| Payment | Every order marked paid | Payment strategies: cash on delivery and a simulated online gateway |
| Order status | Any value could be written | State machine with legal transitions |
| Validation | A few `if` checks | zod schema on every request |
| Errors | `try/catch` in every function, internal errors sent to the client | Typed errors + one error handler |
| Admin panel | Logo page, add/list/orders/promo | Dashboard with statistics, availability toggle, price edit, guarded routes |
| Customer site | Totals computed in the browser, page reload after login | API layer, server quote, search, guest cart kept on login, order history |
| Tests | None | 86 unit, 46 integration, 11 front-end unit and 16 browser system tests |
| Deployment | Vercel + Render | Docker Compose on AWS EC2 via CloudFormation |
| Branding | Nivala, Indian regional menu, ₹ | Foodify, new menu and categories, Rs |
