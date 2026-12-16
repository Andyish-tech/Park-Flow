-- DropForeignKey
ALTER TABLE `users` DROP FOREIGN KEY `users_facilityId_fkey`;

-- DropForeignKey
ALTER TABLE `parking_slots` DROP FOREIGN KEY `parking_slots_facilityId_fkey`;

-- DropForeignKey
ALTER TABLE `vehicles` DROP FOREIGN KEY `vehicles_facilityId_fkey`;

-- DropForeignKey
ALTER TABLE `parking_sessions` DROP FOREIGN KEY `parking_sessions_vehicleId_fkey`;

-- DropForeignKey
ALTER TABLE `parking_sessions` DROP FOREIGN KEY `parking_sessions_parkingSlotId_fkey`;

-- DropForeignKey
ALTER TABLE `parking_sessions` DROP FOREIGN KEY `parking_sessions_checkedInById_fkey`;

-- DropForeignKey
ALTER TABLE `payments` DROP FOREIGN KEY `payments_sessionId_fkey`;

-- DropForeignKey
ALTER TABLE `payments` DROP FOREIGN KEY `payments_processedById_fkey`;

-- DropForeignKey
ALTER TABLE `pricing_rules` DROP FOREIGN KEY `pricing_rules_facilityId_fkey`;

-- DropForeignKey
ALTER TABLE `audit_logs` DROP FOREIGN KEY `audit_logs_facilityId_fkey`;

-- DropForeignKey
ALTER TABLE `audit_logs` DROP FOREIGN KEY `audit_logs_userId_fkey`;

-- DropIndex
DROP INDEX `users_facilityId_role_isActive_idx` ON `users`;

-- DropIndex
DROP INDEX `facilities_isActive_name_idx` ON `facilities`;

-- DropIndex
DROP INDEX `parking_slots_facilityId_status_idx` ON `parking_slots`;

-- DropIndex
DROP INDEX `parking_slots_facilityId_code_key` ON `parking_slots`;

-- DropIndex
DROP INDEX `vehicles_facilityId_type_idx` ON `vehicles`;

-- DropIndex
DROP INDEX `vehicles_facilityId_plateNumber_key` ON `vehicles`;

-- DropIndex
DROP INDEX `parking_sessions_ticketNumber_key` ON `parking_sessions`;

-- DropIndex
DROP INDEX `payments_sessionId_key` ON `payments`;

-- DropIndex
DROP INDEX `payments_transactionRef_key` ON `payments`;

-- DropIndex
DROP INDEX `payments_status_createdAt_idx` ON `payments`;

-- DropIndex
DROP INDEX `pricing_rules_facilityId_isActive_vehicleType_idx` ON `pricing_rules`;

-- DropIndex
DROP INDEX `audit_logs_facilityId_createdAt_idx` ON `audit_logs`;

-- DropIndex
DROP INDEX `audit_logs_userId_createdAt_idx` ON `audit_logs`;

-- DropIndex
DROP INDEX `audit_logs_entityType_entityId_idx` ON `audit_logs`;

-- AlterTable
ALTER TABLE `users` DROP COLUMN `isActive`,
    DROP COLUMN `name`,
    ADD COLUMN `fullName` VARCHAR(120) NOT NULL,
    ADD COLUMN `status` ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
    ADD COLUMN `tokenVersion` INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `facilities` DROP COLUMN `isActive`,
    ADD COLUMN `description` VARCHAR(500) NULL,
    ADD COLUMN `location` VARCHAR(150) NOT NULL,
    ADD COLUMN `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE';

-- AlterTable
ALTER TABLE `parking_slots` DROP COLUMN `code`,
    DROP COLUMN `vehicleType`,
    ADD COLUMN `slotNumber` VARCHAR(30) NOT NULL,
    ADD COLUMN `slotType` ENUM('STANDARD', 'COMPACT', 'ACCESSIBLE', 'MOTORCYCLE') NOT NULL DEFAULT 'STANDARD',
    MODIFY `status` ENUM('AVAILABLE', 'OCCUPIED', 'MAINTENANCE') NOT NULL DEFAULT 'AVAILABLE';

-- AlterTable
ALTER TABLE `vehicles` DROP COLUMN `phoneNumber`,
    DROP COLUMN `plateNumber`,
    DROP COLUMN `type`,
    ADD COLUMN `customerPhone` VARCHAR(32) NULL,
    ADD COLUMN `photoReference` VARCHAR(255) NULL,
    ADD COLUMN `registrationNumber` VARCHAR(24) NOT NULL,
    ADD COLUMN `vehicleType` ENUM('MOTORCYCLE', 'CAR', 'SUV', 'VAN', 'TRUCK', 'OTHER') NOT NULL;

-- AlterTable
ALTER TABLE `parking_sessions` DROP COLUMN `checkedInById`,
    DROP COLUMN `ticketNumber`,
    ADD COLUMN `activeSlotKey` VARCHAR(30) NULL,
    ADD COLUMN `activeVehicleKey` VARCHAR(30) NULL,
    ADD COLUMN `attendantId` VARCHAR(30) NULL,
    ADD COLUMN `calculatedAmount` DECIMAL(12, 2) NULL,
    ADD COLUMN `durationMinutes` INTEGER NULL,
    ADD COLUMN `paidAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    ADD COLUMN `ticketReference` VARCHAR(40) NOT NULL,
    MODIFY `entryPhotoPath` VARCHAR(255) NULL,
    MODIFY `exitPhotoPath` VARCHAR(255) NULL;

-- AlterTable
ALTER TABLE `payments` DROP COLUMN `paidAt`,
    DROP COLUMN `processedById`,
    DROP COLUMN `transactionRef`,
    ADD COLUMN `metadata` JSON NULL,
    ADD COLUMN `paymentReference` VARCHAR(50) NOT NULL,
    ADD COLUMN `receiptNumber` VARCHAR(50) NULL,
    ADD COLUMN `responsibleUserId` VARCHAR(30) NULL,
    ADD COLUMN `transactionDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    MODIFY `method` ENUM('CASH', 'MOBILE_MONEY') NOT NULL,
    MODIFY `status` ENUM('PENDING', 'SUCCESS', 'FAILED', 'VOIDED') NOT NULL DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE `pricing_rules` DROP COLUMN `effectiveFrom`,
    DROP COLUMN `isActive`,
    DROP COLUMN `ratePerHour`,
    ADD COLUMN `active` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `effectiveDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `hourlyRate` DECIMAL(12, 2) NOT NULL,
    ADD COLUMN `minimumBillableDuration` INTEGER NOT NULL DEFAULT 60,
    ADD COLUMN `minimumCharge` DECIMAL(12, 2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `audit_logs` DROP COLUMN `createdAt`,
    ADD COLUMN `description` VARCHAR(500) NOT NULL,
    ADD COLUMN `timestamp` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

-- CreateIndex
CREATE INDEX `users_facilityId_role_status_idx` ON `users`(`facilityId`, `role`, `status`);

-- CreateIndex
CREATE INDEX `facilities_status_name_idx` ON `facilities`(`status`, `name`);

-- CreateIndex
CREATE INDEX `parking_slots_facilityId_status_slotType_idx` ON `parking_slots`(`facilityId`, `status`, `slotType`);

-- CreateIndex
CREATE UNIQUE INDEX `parking_slots_facilityId_slotNumber_key` ON `parking_slots`(`facilityId`, `slotNumber`);

-- CreateIndex
CREATE UNIQUE INDEX `parking_slots_id_facilityId_key` ON `parking_slots`(`id`, `facilityId`);

-- CreateIndex
CREATE INDEX `vehicles_facilityId_vehicleType_idx` ON `vehicles`(`facilityId`, `vehicleType`);

-- CreateIndex
CREATE UNIQUE INDEX `vehicles_facilityId_registrationNumber_key` ON `vehicles`(`facilityId`, `registrationNumber`);

-- CreateIndex
CREATE UNIQUE INDEX `vehicles_id_facilityId_key` ON `vehicles`(`id`, `facilityId`);

-- CreateIndex
CREATE UNIQUE INDEX `parking_sessions_ticketReference_key` ON `parking_sessions`(`ticketReference`);

-- CreateIndex
CREATE UNIQUE INDEX `parking_sessions_activeVehicleKey_key` ON `parking_sessions`(`activeVehicleKey`);

-- CreateIndex
CREATE UNIQUE INDEX `parking_sessions_activeSlotKey_key` ON `parking_sessions`(`activeSlotKey`);

-- CreateIndex
CREATE UNIQUE INDEX `payments_paymentReference_key` ON `payments`(`paymentReference`);

-- CreateIndex
CREATE UNIQUE INDEX `payments_receiptNumber_key` ON `payments`(`receiptNumber`);

-- CreateIndex
CREATE INDEX `payments_sessionId_status_idx` ON `payments`(`sessionId`, `status`);

-- CreateIndex
CREATE INDEX `payments_status_transactionDate_idx` ON `payments`(`status`, `transactionDate`);

-- CreateIndex
CREATE INDEX `pricing_rules_facilityId_active_vehicleType_effectiveDate_idx` ON `pricing_rules`(`facilityId`, `active`, `vehicleType`, `effectiveDate`);

-- CreateIndex
CREATE INDEX `audit_logs_facilityId_timestamp_idx` ON `audit_logs`(`facilityId`, `timestamp`);

-- CreateIndex
CREATE INDEX `audit_logs_userId_timestamp_idx` ON `audit_logs`(`userId`, `timestamp`);

-- CreateIndex
CREATE INDEX `audit_logs_entityType_entityId_timestamp_idx` ON `audit_logs`(`entityType`, `entityId`, `timestamp`);

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_facilityId_fkey` FOREIGN KEY (`facilityId`) REFERENCES `facilities`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `parking_slots` ADD CONSTRAINT `parking_slots_facilityId_fkey` FOREIGN KEY (`facilityId`) REFERENCES `facilities`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vehicles` ADD CONSTRAINT `vehicles_facilityId_fkey` FOREIGN KEY (`facilityId`) REFERENCES `facilities`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `parking_sessions` ADD CONSTRAINT `parking_sessions_vehicleId_facilityId_fkey` FOREIGN KEY (`vehicleId`, `facilityId`) REFERENCES `vehicles`(`id`, `facilityId`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `parking_sessions` ADD CONSTRAINT `parking_sessions_parkingSlotId_facilityId_fkey` FOREIGN KEY (`parkingSlotId`, `facilityId`) REFERENCES `parking_slots`(`id`, `facilityId`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `parking_sessions` ADD CONSTRAINT `parking_sessions_attendantId_fkey` FOREIGN KEY (`attendantId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `payments_sessionId_fkey` FOREIGN KEY (`sessionId`) REFERENCES `parking_sessions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `payments_responsibleUserId_fkey` FOREIGN KEY (`responsibleUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pricing_rules` ADD CONSTRAINT `pricing_rules_facilityId_fkey` FOREIGN KEY (`facilityId`) REFERENCES `facilities`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_facilityId_fkey` FOREIGN KEY (`facilityId`) REFERENCES `facilities`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

