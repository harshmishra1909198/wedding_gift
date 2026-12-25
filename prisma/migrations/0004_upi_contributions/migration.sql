-- CreateTable
CREATE TABLE `DirectContribution` (
    `id` VARCHAR(191) NOT NULL,
    `eventId` VARCHAR(191) NOT NULL,
    `wishlistItemId` VARCHAR(191) NULL,
    `guestName` VARCHAR(120) NOT NULL,
    `guestPhone` VARCHAR(10) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `upiId` VARCHAR(120) NOT NULL,
    `recipient` VARCHAR(120) NOT NULL,
    `reference` VARCHAR(12) NULL,
    `status` ENUM('NONE', 'PENDING', 'CONFIRMED', 'REJECTED') NOT NULL DEFAULT 'NONE',
    `expiresAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `DirectContribution_reference_key`(`reference`),
    INDEX `DirectContribution_wishlistItemId_status_expiresAt_idx`(`wishlistItemId`, `status`, `expiresAt`),
    INDEX `DirectContribution_eventId_status_idx`(`eventId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `DirectContribution` ADD CONSTRAINT `DirectContribution_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `Event`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DirectContribution` ADD CONSTRAINT `DirectContribution_wishlistItemId_fkey` FOREIGN KEY (`wishlistItemId`) REFERENCES `WishlistItem`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

