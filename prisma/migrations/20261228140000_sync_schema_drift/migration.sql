-- Sync della deriva schema.prisma ↔ migrations (DB produzione vuoto del 28/12/2026).
-- Applicata live su giuseppen20 (db6ouclt6mya0u) e marked applied; senza la
-- statement finale RENAME INDEX (l'indice non esiste più in MySQL 8 dopo il
-- DROP FOREIGN KEY; l'indice richiesto è già creato dall'ADD CONSTRAINT).

-- DropForeignKey
ALTER TABLE `OrderItem` DROP FOREIGN KEY `OrderItem_productId_fkey`;

-- DropForeignKey
ALTER TABLE `Product` DROP FOREIGN KEY `Product_storeId_fkey`;

-- DropForeignKey
ALTER TABLE `StoreInventory` DROP FOREIGN KEY `StoreInventory_productId_fkey`;

-- DropForeignKey
ALTER TABLE `StoreInventory` DROP FOREIGN KEY `StoreInventory_storeId_fkey`;

-- AlterTable
ALTER TABLE `MenuItem` MODIFY `url` VARCHAR(191) NOT NULL;

-- AlterTable
ALTER TABLE `Order` ADD COLUMN `publicCode` VARCHAR(12) NOT NULL;

-- AlterTable
ALTER TABLE `Product` DROP COLUMN `defaultStock`,
    ADD COLUMN `brandId` INTEGER NULL,
    ADD COLUMN `ean` VARCHAR(191) NULL,
    ADD COLUMN `ecigImageUrl` VARCHAR(191) NULL,
    MODIFY `ecigReference` VARCHAR(191) NOT NULL;

-- AlterTable
ALTER TABLE `Store` ADD COLUMN `ecigCodiceFiscale` VARCHAR(191) NULL,
    ADD COLUMN `ecigPartitaIva` VARCHAR(191) NULL,
    ADD COLUMN `ecigProvincia` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `StoreInventory` DROP PRIMARY KEY,
    MODIFY `productId` VARCHAR(191) NOT NULL,
    ADD PRIMARY KEY (`productId`, `ecigId`);

-- AlterTable
ALTER TABLE `SyncLog` MODIFY `error` TEXT NULL;

-- CreateIndex
CREATE UNIQUE INDEX `Order_publicCode_key` ON `Order`(`publicCode`);

-- CreateIndex
CREATE INDEX `Product_brandId_fkey` ON `Product`(`brandId`);

-- CreateIndex
CREATE UNIQUE INDEX `Store_ecigId_key` ON `Store`(`ecigId`);

-- CreateIndex
CREATE INDEX `Store_ecigId_idx` ON `Store`(`ecigId`);

-- AddForeignKey
ALTER TABLE `Product` ADD CONSTRAINT `Product_brandId_fkey` FOREIGN KEY (`brandId`) REFERENCES `Brand`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Product` ADD CONSTRAINT `Product_storeId_fkey` FOREIGN KEY (`storeId`) REFERENCES `Store`(`ecigId`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StoreInventory` ADD CONSTRAINT `StoreInventory_ecigId_fkey` FOREIGN KEY (`ecigId`) REFERENCES `Store`(`ecigId`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `StoreInventory` ADD CONSTRAINT `StoreInventory_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`ecigReference`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderItem` ADD CONSTRAINT `OrderItem_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`ecigReference`) ON DELETE RESTRICT ON UPDATE RESTRICT;