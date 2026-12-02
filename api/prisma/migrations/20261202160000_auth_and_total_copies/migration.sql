-- AlterTable: add bcrypt password hash for authentication.
-- Existing rows get an unusable empty hash until the seed (or a password reset) runs.
ALTER TABLE "User" ADD COLUMN "password" TEXT NOT NULL DEFAULT '';
ALTER TABLE "User" ALTER COLUMN "password" DROP DEFAULT;

-- AlterTable: rename the catalog stock column to match the API DTO.
ALTER TABLE "Book" RENAME COLUMN "copiesAvailable" TO "totalCopies";
