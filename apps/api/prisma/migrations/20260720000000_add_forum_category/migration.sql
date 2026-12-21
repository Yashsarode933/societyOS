-- CreateEnum
CREATE TYPE "ForumCategory" AS ENUM ('GENERAL', 'HELP', 'ANNOUNCEMENT', 'SUGGESTION');

-- AlterTable
ALTER TABLE "ForumPost" ADD COLUMN     "category" "ForumCategory" NOT NULL DEFAULT 'GENERAL';

-- DropForeignKey
ALTER TABLE "SecurityPatrol" DROP CONSTRAINT "SecurityPatrol_guardId_fkey";

-- AddForeignKey
ALTER TABLE "SecurityPatrol" ADD CONSTRAINT "SecurityPatrol_guardId_fkey" FOREIGN KEY ("guardId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
