-- AlterTable: pagina (Content) associata allo store come home page del cliente.
ALTER TABLE `Store` ADD COLUMN `homepageContentId` INTEGER NULL;

-- AddForeignKey
ALTER TABLE `Store` ADD CONSTRAINT `Store_homepageContentId_fkey` FOREIGN KEY (`homepageContentId`) REFERENCES `Content`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;