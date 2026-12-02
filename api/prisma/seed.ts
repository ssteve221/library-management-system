import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const seedPassword = 'password123';

const genres = [
  { name: 'Science Fiction', description: 'Speculative futures shaped by science and technology.' },
  { name: 'Fantasy', description: 'Stories set in imaginary worlds with magic and myth.' },
  { name: 'Mystery', description: 'Crimes, clues and the investigators who solve them.' },
  { name: 'Historical Fiction', description: 'Fiction grounded in real periods and events.' },
  { name: 'Non-Fiction', description: 'Factual books on science, history and ideas.' },
] as const;

const users = [
  { email: 'ada@example.com', name: 'Ada Lovelace', role: Role.LIBRARIAN },
  { email: 'grace@example.com', name: 'Grace Hopper', role: Role.PATRON },
  { email: 'alan@example.com', name: 'Alan Turing', role: Role.PATRON },
] as const;

type SeedBook = {
  isbn: string;
  title: string;
  author: string;
  publishedYear: number;
  totalCopies: number;
  genre: (typeof genres)[number]['name'];
};

const books: SeedBook[] = [
  { isbn: '9780441013593', title: 'Dune', author: 'Frank Herbert', publishedYear: 1965, totalCopies: 3, genre: 'Science Fiction' },
  { isbn: '9780553293357', title: 'Foundation', author: 'Isaac Asimov', publishedYear: 1951, totalCopies: 2, genre: 'Science Fiction' },
  { isbn: '9780345391803', title: 'The Hitchhiker’s Guide to the Galaxy', author: 'Douglas Adams', publishedYear: 1979, totalCopies: 4, genre: 'Science Fiction' },
  { isbn: '9780441478125', title: 'The Left Hand of Darkness', author: 'Ursula K. Le Guin', publishedYear: 1969, totalCopies: 1, genre: 'Science Fiction' },
  { isbn: '9780547928227', title: 'The Hobbit', author: 'J. R. R. Tolkien', publishedYear: 1937, totalCopies: 4, genre: 'Fantasy' },
  { isbn: '9780593099322', title: 'A Wizard of Earthsea', author: 'Ursula K. Le Guin', publishedYear: 1968, totalCopies: 2, genre: 'Fantasy' },
  { isbn: '9780553103540', title: 'A Game of Thrones', author: 'George R. R. Martin', publishedYear: 1996, totalCopies: 3, genre: 'Fantasy' },
  { isbn: '9780441172719', title: 'The Name of the Wind', author: 'Patrick Rothfuss', publishedYear: 2007, totalCopies: 2, genre: 'Fantasy' },
  { isbn: '9780062073488', title: 'Murder on the Orient Express', author: 'Agatha Christie', publishedYear: 1934, totalCopies: 3, genre: 'Mystery' },
  { isbn: '9780345391804', title: 'The Big Sleep', author: 'Raymond Chandler', publishedYear: 1939, totalCopies: 1, genre: 'Mystery' },
  { isbn: '9780307474278', title: 'The Girl with the Dragon Tattoo', author: 'Stieg Larsson', publishedYear: 2005, totalCopies: 2, genre: 'Mystery' },
  { isbn: '9780679720218', title: 'The Name of the Rose', author: 'Umberto Eco', publishedYear: 1980, totalCopies: 1, genre: 'Mystery' },
  { isbn: '9780441172710', title: 'The Pillars of the Earth', author: 'Ken Follett', publishedYear: 1989, totalCopies: 3, genre: 'Historical Fiction' },
  { isbn: '9780679783268', title: 'Pride and Prejudice', author: 'Jane Austen', publishedYear: 1813, totalCopies: 5, genre: 'Historical Fiction' },
  { isbn: '9780679731726', title: 'The Remains of the Day', author: 'Kazuo Ishiguro', publishedYear: 1989, totalCopies: 2, genre: 'Historical Fiction' },
  { isbn: '9780156012195', title: 'The Little Prince', author: 'Antoine de Saint-Exupéry', publishedYear: 1943, totalCopies: 3, genre: 'Historical Fiction' },
  { isbn: '9780735211292', title: 'Atomic Habits', author: 'James Clear', publishedYear: 2018, totalCopies: 5, genre: 'Non-Fiction' },
  { isbn: '9780062316097', title: 'Sapiens', author: 'Yuval Noah Harari', publishedYear: 2011, totalCopies: 4, genre: 'Non-Fiction' },
  { isbn: '9780393609394', title: 'The Gene', author: 'Siddhartha Mukherjee', publishedYear: 2016, totalCopies: 2, genre: 'Non-Fiction' },
  { isbn: '9780553380163', title: 'A Brief History of Time', author: 'Stephen Hawking', publishedYear: 1988, totalCopies: 3, genre: 'Non-Fiction' },
];

const reviews = [
  { bookIsbn: '9780441013593', userEmail: 'grace@example.com', rating: 5, comment: 'The world-building still sets the standard.' },
  { bookIsbn: '9780441013593', userEmail: 'alan@example.com', rating: 4, comment: 'Dense, but worth it.' },
  { bookIsbn: '9780547928227', userEmail: 'grace@example.com', rating: 5, comment: 'A perfect adventure.' },
  { bookIsbn: '9780062073488', userEmail: 'alan@example.com', rating: 4, comment: 'A clever, tidy puzzle.' },
  { bookIsbn: '9780062316097', userEmail: 'grace@example.com', rating: 3, comment: 'Broad rather than deep.' },
] as const;

const spaces = [
  { name: 'Study Room A', description: 'A quiet room for small group study.', capacity: 4 },
  { name: 'Study Room B', description: 'A quiet room with a whiteboard.', capacity: 4 },
  { name: 'Meeting Room', description: 'A larger room for meetings and workshops.', capacity: 8 },
  { name: 'Computer Lab', description: 'Workstations with library software and internet access.', capacity: 12 },
  { name: 'Quiet Pod', description: 'A single-person booth for focused work.', capacity: 1 },
] as const;

async function main() {
  const genreByName = new Map<string, number>();

  for (const genre of genres) {
    const row = await prisma.genre.upsert({
      where: { name: genre.name },
      update: { description: genre.description },
      create: genre,
    });
    genreByName.set(row.name, row.id);
  }

  const userByEmail = new Map<string, number>();
  const passwordHash = await bcrypt.hash(seedPassword, 10);

  for (const user of users) {
    const row = await prisma.user.upsert({
      where: { email: user.email },
      update: { name: user.name, role: user.role, password: passwordHash },
      create: { ...user, password: passwordHash },
    });
    userByEmail.set(row.email, row.id);
  }

  const bookByIsbn = new Map<string, number>();

  for (const { genre, ...book } of books) {
    const genreId = genreByName.get(genre);

    if (genreId === undefined) {
      throw new Error(`Unknown genre "${genre}" for book "${book.title}".`);
    }

    const row = await prisma.book.upsert({
      where: { isbn: book.isbn },
      update: { ...book, genreId },
      create: { ...book, genreId },
    });
    bookByIsbn.set(row.isbn, row.id);
  }

  for (const review of reviews) {
    const bookId = bookByIsbn.get(review.bookIsbn);
    const userId = userByEmail.get(review.userEmail);

    if (bookId === undefined || userId === undefined) {
      throw new Error(`Review references an unknown book or user: ${review.bookIsbn} / ${review.userEmail}.`);
    }

    await prisma.review.upsert({
      where: { bookId_userId: { bookId, userId } },
      update: { rating: review.rating, comment: review.comment },
      create: { bookId, userId, rating: review.rating, comment: review.comment },
    });
  }

  for (const space of spaces) {
    await prisma.space.upsert({
      where: { name: space.name },
      update: { description: space.description, capacity: space.capacity, isActive: true },
      create: space,
    });
  }

  const [genreCount, bookCount, userCount, reviewCount, spaceCount] = await Promise.all([
    prisma.genre.count(),
    prisma.book.count(),
    prisma.user.count(),
    prisma.review.count(),
    prisma.space.count(),
  ]);

  console.log(
    `Seed complete: ${genreCount} genres, ${bookCount} books, ${userCount} users, ${reviewCount} reviews, ${spaceCount} spaces.`,
  );
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
