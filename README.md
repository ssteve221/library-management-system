# Library Management System

A NestJS + Prisma + PostgreSQL API for a library's book catalog.

- [`api/`](api/) — the NestJS application, Prisma schema, migrations and seed script
- [`client/`](client/) — the React + Vite catalog UI (browse, search, genre filter, book details)
- [`api/prisma/schema.prisma`](api/prisma/schema.prisma) — `Role`, `BorrowStatus`, `BookingStatus`, `User`, `Genre`, `Book`, `Review`, `BorrowRequest`, `Space` and `Booking`
- [`api/prisma/seed.ts`](api/prisma/seed.ts) — seed data for 5 genres, 20 books, 3 users, 5 reviews and 5 spaces

## Schema Decisions

The data layer models `User` (with a `Role` enum of `PATRON` / `LIBRARIAN`), `Genre`, `Book`, and a stretch `Review` model. It also models borrowing and room reservations: `BorrowRequest` (with a `BorrowStatus` enum of `PENDING`, `APPROVED`, `REJECTED`, `RETURNED`) and `Space` / `Booking` (with a `BookingStatus` enum of `PENDING`, `CONFIRMED`, `CANCELLED`). The details are in [`api/README.md`](api/README.md#schema-decisions); this section covers the key choice: **why `Book` references `Genre` instead of embedding it.**

`Book` has a `genreId` foreign key and a `genre` relation, while `Genre` has the inverse `books` relation:

```prisma
model Genre {
  id          Int     @id @default(autoincrement())
  name        String  @unique
  description String?
  books       Book[]
}

model Book {
  id              Int      @id @default(autoincrement())
  title           String
  author          String
  isbn            String   @unique
  publishedYear   Int?
  totalCopies     Int      @default(1)
  genreId         Int
  genre           Genre    @relation(fields: [genreId], references: [id])
  reviews         Review[]

  @@index([genreId])
}
```

Reasons for the reference over an embedded genre:

1. **One source of truth.** A genre exists once and is shared by every book in it. Renaming "Science Fiction" or editing its description is a single row update. An embedded genre would be copied into every book, so a rename becomes a bulk update and copies can drift.
2. **Referential integrity.** PostgreSQL enforces that `genreId` points at an existing genre. An embedded string accepts any typo ("Sci-Fi", "sci fi", "Science-Fiction") with nothing to reject it.
3. **Efficient queries.** Listing a genre's books, counting books per genre, or rendering a genre menu is a relation query/join, and `@@index([genreId])` keeps it fast. Embedded strings would require scanning and matching text.
4. **It is genuinely one-to-many.** Many books belong to one genre. A foreign key expresses that relationship directly and normalizes the data; embedding is the document-store pattern that duplicates shared data.

Unique constraints (`Genre.name`, `Book.isbn`, `User.email`) prevent duplicate genres, editions and accounts, and `@@unique([bookId, userId])` allows at most one review per user per book. The seed script uses `upsert`, so it can be run repeatedly without creating duplicates.

### Prisma vs. a document database

Prisma makes relationships explicit: both sides of every relation, the foreign key, and the migration are declared up front, and PostgreSQL then enforces them. In a document database I would embed genre data or store raw IDs and rely on application code to keep copies consistent; the trade-off is a looser schema that accepts inconsistent documents. Prisma's generated client also provides typed `include`/`where` queries and compile-time checked relations, whereas document queries tend to be shaped and validated at runtime.

## Getting started

```bash
cd api
cp .env.example .env   # set DATABASE_URL and JWT_SECRET
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run start:dev
```

The seeded librarian account is `ada@example.com` / `password123`. Log in through `POST /auth/login` and send the returned token as a bearer token for book and genre mutations. A Postman collection for every endpoint is in [`docs/postman_collection.json`](docs/postman_collection.json).

## Client

The React + Vite client lives in [`client/`](client/). It provides:

- a responsive book grid with skeleton loading, error and empty states
- a genre filter and debounced title/author search
- a sort control for title or author
- a book detail page with full metadata and reviews
- a persisted reading list with a live navbar count, plus per-account merge on login
- login and register pages wired to the API, storing the JWT in `localStorage`
- protected routes for the reading list (borrow requests) and space booking
- a controlled space booking form with space, date and start/end time fields
- librarian-only admin pages for managing borrow requests and space bookings

```bash
cd client
npm install
npm run dev   # http://localhost:5173
```

`client/.env` sets `VITE_API_URL` to the NestJS backend (`http://localhost:3000` by default) and CORS is already enabled on the API. Run the API before starting the client.

Route map: `/` catalog, `/books/:id` detail, `/login`, `/register`, `/reading-list` (protected), `/space-booking` (protected), `/admin/borrow-requests` (librarian), `/admin/bookings` (librarian). Guest reading-list entries live under `library-reading-list`; on login they are merged into `library-reading-list:<email>` and the guest copy is cleared. Borrow requests and space bookings are stored by the API; the reading list itself stays in `localStorage` until a request is submitted.

See [`api/README.md`](api/README.md) for the full endpoint list, setup and test instructions.
