CREATE TABLE `CashfreeContribution` (
  `id` VARCHAR(191) NOT NULL,
  `eventId` VARCHAR(191) NOT NULL,
  `orderId` VARCHAR(45) NOT NULL,
  `guestName` VARCHAR(120) NOT NULL,
  `guestPhone` VARCHAR(20) NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  `gatewayPaymentId` VARCHAR(120) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `paidAt` DATETIME(3) NULL,
  UNIQUE INDEX `CashfreeContribution_orderId_key`(`orderId`),
  INDEX `CashfreeContribution_eventId_status_idx`(`eventId`, `status`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `CashfreeContribution` ADD CONSTRAINT `CashfreeContribution_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `Event`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
