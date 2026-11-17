-- ============================================================
-- Migration: 20261117_add_supplier_model
-- Author: Claude Code (auto-generated)
-- Purpose: Aggiunge modello Supplier + FK supplierId su Product
-- ============================================================

-- 1. Crea Brand se non esiste (già presente nel DB da drift precedente)
CREATE TABLE IF NOT EXISTS `Brand` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `Brand_name_key`(`name`),
    UNIQUE INDEX `Brand_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 2. Crea Supplier (nuova entità)
CREATE TABLE IF NOT EXISTS `Supplier` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `Supplier_name_key`(`name`),
    UNIQUE INDEX `Supplier_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 3. Aggiunge supplierId a Product e FK
ALTER TABLE `Product` ADD COLUMN `supplierId` INTEGER NULL;

-- 4. FK supplierId → Supplier (se Supplier esiste già, l'IF NOT EXISTS sopra lo ha creato)
ALTER TABLE `Product` ADD CONSTRAINT `Product_supplierId_fkey`
    FOREIGN KEY (`supplierId`) REFERENCES `Supplier`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- 5. Indice per lookup
CREATE INDEX `Product_supplierId_fkey` ON `Product`(`supplierId`);
