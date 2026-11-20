-- Content: add type ENUM + updatedAt

ALTER TABLE `Content`
  ADD COLUMN `type` ENUM('PAGE', 'ARTICLE') NOT NULL DEFAULT 'ARTICLE' AFTER `authorId`,
  ADD COLUMN `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

-- Index su type (già presente index su authorId, ma serve anche per filtering)
CREATE INDEX `Content_type` ON `Content`(`type`);

-- Index su published per filtrare contenuti pubblicati
CREATE INDEX `Content_published` ON `Content`(`published`);
