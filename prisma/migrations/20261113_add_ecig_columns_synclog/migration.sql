-- AlterTable
ALTER TABLE `Product` ADD COLUMN `ecigCategoria` VARCHAR(191) NULL,
    ADD COLUMN `ecigFornitore` VARCHAR(191) NULL,
    ADD COLUMN `ecigMarca` VARCHAR(191) NULL,
    ADD COLUMN `ecigReference` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `Store` ADD COLUMN `ecigId` INTEGER NULL,
    ADD COLUMN `ecigStoreName` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `SyncLog` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `storeId` INTEGER NULL,
    `action` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'success',
    `itemCount` INTEGER NULL,
    `error` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `Product_ecigReference_key` ON `Product`(`ecigReference`);

-- AddForeignKey
ALTER TABLE `SyncLog` ADD CONSTRAINT `SyncLog_storeId_fkey` FOREIGN KEY (`storeId`) REFERENCES `Store`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
