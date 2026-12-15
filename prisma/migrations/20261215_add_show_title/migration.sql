-- AlterTable: controllo della visualizzazione del titolo della pagina. Default off.
ALTER TABLE `Content` ADD COLUMN `showTitle` BOOLEAN NOT NULL DEFAULT false;
