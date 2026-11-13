-- 1. Crea la tabella giacenza (prima di cancellare stock dal DB).
CREATE TABLE `StoreInventory` (
    `productId` INTEGER NOT NULL,
    `storeId`   INTEGER NOT NULL,
    `stock`     INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`productId`, `storeId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 2. Migra i dati: per ogni prodotto × tutti gli store, copia la stock esistente.
--    Se un prodotto ha stock=0 già, viene comunque creato (così l'admin lo vede "0").
INSERT INTO `StoreInventory` (`productId`, `storeId`, `stock`)
    SELECT p.`id`, s.`id`, p.`stock` FROM `Product` p CROSS JOIN `Store` s;

-- 3. Sposta stock → defaultStock (stesso valore, cambia solo il nome).
ALTER TABLE `Product` CHANGE COLUMN `stock` `defaultStock` INTEGER NOT NULL DEFAULT 0;

-- 4. Aggiungi il FK per StoreInventory su Product (dopo che stock esiste ancora).
ALTER TABLE `StoreInventory` ADD CONSTRAINT `StoreInventory_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `StoreInventory` ADD CONSTRAINT `StoreInventory_storeId_fkey` FOREIGN KEY (`storeId`) REFERENCES `Store`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
