-- Phase 0: Drop the existing FK constraint that references Product.id.
-- MySQL 8 non supporta DROP FOREIGN KEY IF EXISTS: su DB coerente la FK è
-- sempre presente (creata dalle migration precedenti), quindi il drop secco basta.
ALTER TABLE `OrderItem` DROP FOREIGN KEY `OrderItem_productId_fkey`;

-- Phase 1: Translate existing integer product IDs → ecigReference strings.
UPDATE `OrderItem` oi
  INNER JOIN `Product` p ON p.id = oi.productId
SET oi.productId = p.ecigReference
WHERE p.ecigReference IS NOT NULL;

-- Phase 2: Convert column type from INT to VARCHAR(255).
ALTER TABLE `OrderItem` MODIFY COLUMN `productId` VARCHAR(255);

-- Phase 3: Recreate FK to Product.ecigReference (if not already present).
ALTER TABLE `OrderItem`
  ADD CONSTRAINT `OrderItem_productId_fkey`
    FOREIGN KEY (`productId`) REFERENCES `Product`(`ecigReference`);
