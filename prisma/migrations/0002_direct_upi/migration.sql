ALTER TABLE `Event` ADD COLUMN `upiId` VARCHAR(120) NULL, ADD COLUMN `upiName` VARCHAR(120) NULL;
ALTER TABLE `GiftReservation`
 ADD COLUMN `paymentAmount` DECIMAL(12,2) NULL,
 ADD COLUMN `paymentUpiId` VARCHAR(120) NULL,
 ADD COLUMN `paymentUpiName` VARCHAR(120) NULL,
 ADD COLUMN `paymentReference` VARCHAR(40) NULL,
 ADD COLUMN `paymentStatus` ENUM('NONE','PENDING','CONFIRMED','REJECTED') NOT NULL DEFAULT 'NONE',
 ADD COLUMN `paymentClaimedAt` DATETIME(3) NULL,
 ADD COLUMN `paymentConfirmedAt` DATETIME(3) NULL;
CREATE UNIQUE INDEX `GiftReservation_eventId_paymentReference_key` ON `GiftReservation`(`eventId`, `paymentReference`);
