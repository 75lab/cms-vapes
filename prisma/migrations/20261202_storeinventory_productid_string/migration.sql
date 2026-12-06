-- Phase 0: Drop the existing FK constraint that references Product.id.
ALTER TABLE `StoreInventory` DROP FOREIGN KEY `StoreInventory_productId_fkey`;

-- Phase 1: Translate existing integer product IDs → ecigReference strings.
UPDATE `StoreInventory` si
  INNER JOIN `Product` p ON p.id = si.productId
SET si.productId = p.ecigReference
WHERE p.ecigReference IS NOT NULL;

-- Phase 2: Convert column type from INT to VARCHAR(255).
ALTER TABLE `StoreInventory` MODIFY COLUMN `productId` VARCHAR(255);

-- Phase 3: Recreate FK to Product.ecigReference.
ALTER TABLE `StoreInventory`
  ADD CONSTRAINT `StoreInventory_productId_fkey`
    FOREIGN KEY (`productId`) REFERENCES `Product`(`ecigReference`);
