-- Coach platform tables. ADDITIVE ONLY (2 new tables), safe to run twice.
--   npm run setup-db

-- Coaches have their own login here; they are NOT rows in the app's User table.
CREATE TABLE IF NOT EXISTS `Coach` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `email` varchar(190) NOT NULL,
  `passwordHash` varchar(100) NOT NULL,
  `avatarUrl` varchar(500) DEFAULT NULL,
  `bio` varchar(300) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `inviteCode` varchar(16) NOT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `lastLoginAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `Coach_email_key` (`email`),
  UNIQUE KEY `Coach_inviteCode_key` (`inviteCode`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One coach per athlete (athleteId is unique).
CREATE TABLE IF NOT EXISTS `CoachAthlete` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `coachId` int(11) NOT NULL,
  `athleteId` int(11) NOT NULL,
  `status` varchar(16) NOT NULL DEFAULT 'active',
  `joinedAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `CoachAthlete_athleteId_key` (`athleteId`),
  KEY `CoachAthlete_coachId_status_idx` (`coachId`, `status`),
  CONSTRAINT `CoachAthlete_coachId_fkey` FOREIGN KEY (`coachId`) REFERENCES `Coach` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `CoachAthlete_athleteId_fkey` FOREIGN KEY (`athleteId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
