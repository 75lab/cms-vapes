-- AlterTable: aggiunge colonna JSON per i blocchi del page builder.
-- `body` resta come backup fino alla verifica della conversione.
ALTER TABLE `Content` ADD COLUMN `content` JSON NULL;
