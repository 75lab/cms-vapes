-- Rename colonna storeId → ecigId (con default 0 per preservare righe esistenti).

ALTER TABLE StoreInventory CHANGE COLUMN `storeId` `ecigId` INT DEFAULT 0;
