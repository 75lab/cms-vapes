-- CreateTable: MenuGroup + MenuItem (gestione menù header/footer)
CREATE TABLE `MenuGroup` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL DEFAULT '',
    `position` INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `MenuItem` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `group_id` VARCHAR(191) NOT NULL,
    `label` VARCHAR(191) NOT NULL,
    `url` VARCHAR(500) NOT NULL,
    `sort` INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (`id`),
    INDEX `MenuItem_group_idx`(`group_id`),
    CONSTRAINT `MenuItem_group_id_fkey` FOREIGN KEY (`group_id`) REFERENCES `MenuGroup`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `MenuGroup` (`id`, `name`, `position`) VALUES
('header', 'Header', 0),
('footer-shop', 'Shop', 1),
('footer-assistenza', 'Assistenza', 2),
('footer-azienda', 'Azienda', 3);

INSERT INTO `MenuItem` (`group_id`, `label`, `url`, `sort`) VALUES
('header', 'Offerte', '#offerte', 0),
('header', 'Prodotti', '/prodotti', 1),
('header', 'Punti di Vendita', '#punti-vendita', 2),
('header', 'Recensioni', '#recensioni', 3),
('header', 'Chi Siamo', '#chi-siamo', 4),
('footer-shop', 'Box Mod', '/prodotti', 0),
('footer-shop', 'Liquidi', '/prodotti', 1),
('footer-shop', 'Pod System', '/prodotti', 2),
('footer-shop', 'Coils & Ricambi', '/prodotti', 3),
('footer-assistenza', 'Contatti', '#contatti', 0),
('footer-assistenza', 'Ritiro in negozio', '#contatti', 1),
('footer-assistenza', 'Resi e Rimborsi', '#contatti', 2),
('footer-assistenza', 'FAQ', '#contatti', 3),
('footer-assistenza', 'WhatsApp', 'https://wa.me/393332534530', 4),
('footer-azienda', 'Chi Siamo', '#chi-siamo', 0),
('footer-azienda', 'Punti di Vendita', '#punti-vendita', 1),
('footer-azienda', 'Privacy & Cookie', '#contatti', 2),
('footer-azienda', 'Termini e Condizioni', '#contatti', 3);
