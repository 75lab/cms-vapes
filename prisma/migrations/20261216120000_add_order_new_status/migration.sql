-- Nuovo stato NEW per gli ordini (carrello attivo con prodotti) + campi
-- prenotazione (negozio di ritiro e data) sulla conferma della prenotazione.
-- NEW è aggiunto in coda all'enum: gli enum MySQL/MariaDB sono salvati per
-- ordinal, quindi i valori esistenti (PENDING/PAID/SHIPPED/CANCELLED) non
-- vengono rimappati.

ALTER TABLE `Order`
    ADD COLUMN `pickupDate` DATETIME(3) NULL,
    ADD COLUMN `storeId` INTEGER NULL,
    MODIFY `status` ENUM('PENDING', 'PAID', 'SHIPPED', 'CANCELLED', 'NEW') NOT NULL DEFAULT 'NEW';