-- AlterTable: flag per la pagina home del sito e per le voci di menu.
ALTER TABLE `Content` ADD COLUMN `isHomepage` BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE `Content` ADD COLUMN `inMenu` BOOLEAN NOT NULL DEFAULT false;
