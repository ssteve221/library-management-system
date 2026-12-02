<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

This API is the data layer for a library management system. It uses Prisma ORM against a hosted PostgreSQL database and models the book catalog described below.

## Schema Decisions

The Prisma schema lives in [`prisma/schema.prisma`](prisma/schema.prisma) and defines seven models: `User`, `Genre`, `Book`, `Review`, `BorrowRequest`, `Space`, and `Booking`, plus the `Role`, `BorrowStatus`, and `BookingStatus` enums.

**Book references Genre through `genreId` instead of embedding a genre name or object in the book row.** A genre is its own entity, so it gets a stable primary key, a unique `name`, and an optional `description`. `Book.genreId` is a foreign key with `genre` / `books` relations on both sides, which means:

- **One source of truth.** Renaming "Science Fiction" or updating its description happens once, not once per book. With an embedded genre, every book carrying a copy of the name would need a bulk update and could drift out of sync.
- **Referential integrity.** PostgreSQL rejects a book pointing at a genre that does not exist. An embedded string can be any typo ("Sci-Fi", "sci fi", "Science-Fiction") with nothing to stop it.
- **Cheap filtering and grouping.** Listing every book in a genre, counting books per genre, or building a genre navigation menu is a join or an `include`, and `@@index([genreId])` keeps lookups fast. Embedded values would require scanning and matching strings.
- **Genres are shared, books are many.** This is a one-to-many relationship in the domain: many books belong to one genre. A relational foreign key expresses that directly; embedding would duplicate the genre for every book, which is the document-database pattern rather than the relational one.

`Genre.name` is `@unique`, so genres cannot be duplicated, and `Book.isbn` is `@unique`, so the same edition cannot be inserted twice. The optional `publishedYear` reflects that older or unknown editions may not have a year.

`User.role` uses the `Role` enum (`PATRON`, `LIBRARIAN`) so invalid roles cannot be stored. `Review` is the optional stretch relation: it links a `Book` and a `User` with a `rating` and optional `comment`, and `@@unique([bookId, userId])` allows at most one review per user per book. Reviews cascade conceptually from their parent records; the seed script upserts them by that composite key.

`BorrowRequest` links a `User` and a `Book` through foreign keys and tracks `status`, `requestedAt`, optional `dueDate` and `returnedAt`, and a `fineAmount`. Approving a request without a due date sets one 14 days out; marking it `RETURNED` runs the pure `calculateFine` helper with a rate of `0.5` per started late day. `Space` and `Booking` model room reservations: a booking stores a date (`@db.Date`) and `HH:mm` start/end strings, and `@@index([spaceId, date])` backs the overlap lookup. The service runs a `findFirst` query for any non-cancelled booking that overlaps the requested window and throws `ConflictException` before creating a new one.

**Prisma vs. a document database:** the biggest difference is that relationships are declared and enforced up front. In a document database I would embed genre names or keep `genreId` strings and join them in application code, trusting the app to keep copies consistent. Prisma required me to define both sides of each relation, choose the foreign keys, and run a migration, but in exchange PostgreSQL enforces the shape of the data and the generated client gives typed `include`/`where` queries for free. Schema changes also become explicit migration files rather than implicit variations in stored documents.

## Database setup

Copy the example environment file and point `DATABASE_URL` at your hosted PostgreSQL database (for example Neon, Supabase, or Prisma Postgres):

```bash
$ cp .env.example .env
# edit .env so DATABASE_URL contains your real connection string
```

`.env` is git-ignored, and `.env.example` only contains placeholders. Then generate the client, apply the schema, and seed the catalog:

```bash
$ npm install
$ npm run db:generate
$ npm run db:migrate    # creates prisma/migrations and applies them
$ npm run db:seed       # inserts 5 genres, 20 books, 3 users, reviews and 5 spaces
```

`prisma db seed` runs `prisma/seed.ts` through `tsx`, as configured in `prisma.config.ts`. The seed is idempotent: it uses `upsert` on unique fields, so running it again updates the same rows instead of creating duplicates. In production, apply committed migrations with `npm run db:deploy`. Seeded accounts all use the password `password123`: `ada@example.com` is a `LIBRARIAN`, while `grace@example.com` and `alan@example.com` are `PATRON`s.

## API

All routes are served from `PORT` (default `3000`). Auth, catalog and space reads are public; book and genre mutations require `Authorization: Bearer <access_token>` from a `LIBRARIAN`. Borrow requests and bookings require a signed-in user, while their admin list/update routes require the `LIBRARIAN` role.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Create a `PATRON` account and return a JWT. |
| POST | `/auth/login` | Public | Verify email/password and return a JWT. |
| GET | `/genres` | Public | List genres with book counts. |
| GET | `/genres/:id` | Public | Get one genre and its books. |
| POST | `/genres` | Librarian | Create a genre. |
| PATCH | `/genres/:id` | Librarian | Update a genre. |
| DELETE | `/genres/:id` | Librarian | Delete an empty genre (409 if it still has books). |
| GET | `/books` | Public | List books with `?genreId=&search=&page=&limit=` filters and pagination. |
| GET | `/books/:id` | Public | Get one book with its genre and reviews. |
| POST | `/books` | Librarian | Create a book. |
| PATCH | `/books/:id` | Librarian | Update a book. |
| DELETE | `/books/:id` | Librarian | Delete a book and its reviews. |
| POST | `/borrow-requests` | Signed in | Create a borrow request for a book. |
| GET | `/borrow-requests/mine` | Signed in | List the current user's borrow requests. |
| GET | `/borrow-requests` | Librarian | List all requests, with an optional `?status=` filter. |
| PATCH | `/borrow-requests/:id` | Librarian | Update status; `RETURNED` calculates `fineAmount` from the due date. |
| GET | `/spaces` | Public | List active bookable spaces. |
| POST | `/bookings` | Signed in | Create a booking after a server-side overlap check (409 on conflict). |
| GET | `/bookings/mine` | Signed in | List the current user's bookings. |
| GET | `/bookings` | Librarian | List all bookings, with an optional `?status=` filter. |
| PATCH | `/bookings/:id` | Librarian | Confirm or cancel a booking. |

`JWT_SECRET` signs and verifies tokens; set it in `.env` (see `.env.example`) and keep it out of version control. Passwords are hashed with bcrypt before they are stored. A ready-to-run Postman collection covering every endpoint lives at [`../docs/postman_collection.json`](../docs/postman_collection.json); run **Login** first so the collection captures the token.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

The Vitest suite includes `src/borrow-requests/fine-calculator.spec.ts`, which covers an on-time return (no charge) and a late return (daily charge).

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

To add it to this project, run this and approve the code it prints at [observe.nestjs.com/link](https://observe.nestjs.com/link) - signing up for free if you have no account:

```bash
$ npx @nestjs/observe link
```

It installs `@nestjs/observe`, wires it into `AppModule` and `main.ts`, and writes the app key and secret into `.env`, which every `nest start` script (`start`, `start:dev`, `start:debug`) then loads. In production, set `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment instead.

Or do it by hand:

```bash
$ npm install @nestjs/observe
```

Then follow the [setup guide](https://docs.nestjs.com/observability/sdk) - it takes a single import and an app key.

The free plan needs no payment details and covers 300,000 events a month. You can also browse the [live demo](https://www.observe-demo.nestjs.com/dashboard) first - the whole dashboard over a busy service's data, with nothing to install.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observe](https://observe.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
