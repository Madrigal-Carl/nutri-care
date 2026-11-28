-- MySQL dump 10.13  Distrib 8.4.8, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: nutri_care
-- ------------------------------------------------------
-- Server version	8.4.8

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `barangays`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `barangays` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key',
  `municipality_id` bigint unsigned NOT NULL COMMENT 'Municipality the barangay belongs to',
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Barangay name, unique within its municipality',
  `created_at` timestamp NULL DEFAULT NULL COMMENT 'When the row was created',
  `updated_at` timestamp NULL DEFAULT NULL COMMENT 'When the row was last changed',
  `deleted_at` timestamp NULL DEFAULT NULL COMMENT 'Archived when set; archived barangays are hidden but restorable',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_barangays_municipality_name` (`municipality_id`,`name`),
  CONSTRAINT `fk_barangays_municipality_id` FOREIGN KEY (`municipality_id`) REFERENCES `municipalities` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017*/ /*!50003 TRIGGER `trg_barangays_before_update` BEFORE UPDATE ON `barangays` FOR EACH ROW BEGIN
  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL
     AND (EXISTS (SELECT 1 FROM guardians WHERE barangay_id = NEW.id AND deleted_at IS NULL)
       OR EXISTS (SELECT 1 FROM users WHERE barangay_id = NEW.id AND is_active = 1)
       OR EXISTS (SELECT 1 FROM guardians g JOIN puroks p ON p.id = g.purok_id
                   WHERE p.barangay_id = NEW.id AND g.deleted_at IS NULL)) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Barangay is in use by active guardians or users and cannot be archived.';
  ELSEIF NEW.deleted_at IS NULL
     AND (OLD.deleted_at IS NOT NULL OR NEW.municipality_id <> OLD.municipality_id)
     AND EXISTS (SELECT 1 FROM municipalities WHERE id = NEW.municipality_id AND deleted_at IS NOT NULL) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Municipality is archived. Restore the municipality first.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `bmi_for_age_standards`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bmi_for_age_standards` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key',
  `sex` enum('male','female') COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Sex the cut-offs apply to',
  `age_months` smallint unsigned NOT NULL COMMENT 'Age in completed months, 0-144',
  `severe_low` decimal(5,2) NOT NULL COMMENT '-3 SD: below this BMI is Severely Wasted',
  `low` decimal(5,2) NOT NULL COMMENT '-2 SD: below this BMI is Wasted',
  `high` decimal(5,2) NOT NULL COMMENT 'Normal up to: +2 SD if age <= 60 months, else +1 SD',
  `very_high` decimal(5,2) NOT NULL COMMENT 'Overweight up to: +3 SD if age <= 60 months, else +2 SD',
  `source` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'WHO 2006 Child Growth Standards or WHO 2007 Growth Reference',
  `updated_by` bigint unsigned DEFAULT NULL COMMENT 'NULL = official WHO value; set = admin who changed it',
  `change_note` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Reason for the change, required by the app when editing',
  `created_at` timestamp NULL DEFAULT NULL COMMENT 'When the row was created',
  `updated_at` timestamp NULL DEFAULT NULL COMMENT 'When the row was last changed',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_standards_sex_age` (`sex`,`age_months`),
  KEY `fk_bmi_for_age_standards_updated_by` (`updated_by`),
  CONSTRAINT `fk_bmi_for_age_standards_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_standards_age` CHECK ((`age_months` between 0 and 144)),
  CONSTRAINT `chk_standards_order` CHECK (((`severe_low` < `low`) and (`low` < `high`) and (`high` < `very_high`))),
  CONSTRAINT `chk_standards_range` CHECK (((`severe_low` between 5 and 40) and (`low` between 5 and 40) and (`high` between 5 and 40) and (`very_high` between 5 and 40)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `cache`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cache` (
  `key` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `value` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `expiration` bigint NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `cache_locks`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cache_locks` (
  `key` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expiration` bigint NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_locks_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `children`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `children` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key',
  `child_code` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Human-readable code NC-YYYY-NNNN, generated by the app',
  `guardian_id` bigint unsigned NOT NULL COMMENT 'The guardian responsible for the child',
  `first_name` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Child first name',
  `middle_name` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Child middle name (optional)',
  `last_name` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Child last name',
  `sex` enum('male','female') COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Sex, selects the WHO cut-off table',
  `birth_date` date NOT NULL COMMENT 'Birth date; must give an age of 0-144 months at registration (trigger)',
  `registered_by` bigint unsigned NOT NULL COMMENT 'User who registered the child',
  `created_at` timestamp NULL DEFAULT NULL COMMENT 'When the row was created',
  `updated_at` timestamp NULL DEFAULT NULL COMMENT 'When the row was last changed',
  `deleted_at` timestamp NULL DEFAULT NULL COMMENT 'Archived when set; excluded from views and reports',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_children_code` (`child_code`),
  KEY `fk_children_guardian_id` (`guardian_id`),
  KEY `fk_children_registered_by` (`registered_by`),
  CONSTRAINT `fk_children_guardian_id` FOREIGN KEY (`guardian_id`) REFERENCES `guardians` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_children_registered_by` FOREIGN KEY (`registered_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017*/ /*!50003 TRIGGER `trg_children_before_insert` BEFORE INSERT ON `children` FOR EACH ROW BEGIN
  IF NEW.birth_date > CURDATE() THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Birth date cannot be in the future.';
  ELSEIF TIMESTAMPDIFF(MONTH, NEW.birth_date, CURDATE()) > 144 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Child must be 12 years old or younger at registration.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017*/ /*!50003 TRIGGER `trg_children_before_update` BEFORE UPDATE ON `children` FOR EACH ROW BEGIN
  IF NEW.birth_date > CURDATE() THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Birth date cannot be in the future.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `failed_jobs`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `failed_jobs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `uuid` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `connection` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `queue` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payload` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `exception` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `failed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`),
  KEY `failed_jobs_connection_queue_failed_at_index` (`connection`,`queue`,`failed_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `guardians`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `guardians` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key',
  `first_name` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Guardian first name',
  `last_name` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Guardian last name',
  `contact_number` varchar(11) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Mobile number, format 09XXXXXXXXX',
  `purok_id` bigint unsigned NOT NULL COMMENT 'Purok the guardian lives in; gives the barangay and municipality',
  `address_line` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'House no., street or landmark (optional)',
  `barangay_id` bigint unsigned NOT NULL COMMENT 'Barangay whose health workers manage this record (may differ from where the guardian lives)',
  `created_at` timestamp NULL DEFAULT NULL COMMENT 'When the row was created',
  `updated_at` timestamp NULL DEFAULT NULL COMMENT 'When the row was last changed',
  `deleted_at` timestamp NULL DEFAULT NULL COMMENT 'Archived when set; blocked by trigger while the guardian has active children',
  PRIMARY KEY (`id`),
  KEY `fk_guardians_purok_id` (`purok_id`),
  KEY `fk_guardians_barangay_id` (`barangay_id`),
  KEY `idx_guardians_name` (`last_name`,`first_name`),
  CONSTRAINT `fk_guardians_barangay_id` FOREIGN KEY (`barangay_id`) REFERENCES `barangays` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_guardians_purok_id` FOREIGN KEY (`purok_id`) REFERENCES `puroks` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_guardians_contact` CHECK (regexp_like(`contact_number`,_utf8mb4'^09[0-9]{9}$'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017*/ /*!50003 TRIGGER `trg_guardians_before_insert` BEFORE INSERT ON `guardians` FOR EACH ROW BEGIN
  IF EXISTS (SELECT 1 FROM puroks WHERE id = NEW.purok_id AND deleted_at IS NOT NULL) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Purok is archived. Choose an active purok.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017*/ /*!50003 TRIGGER `trg_guardians_before_update` BEFORE UPDATE ON `guardians` FOR EACH ROW BEGIN
  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL
     AND EXISTS (SELECT 1 FROM children WHERE guardian_id = NEW.id AND deleted_at IS NULL) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Guardian has active children and cannot be archived.';
  ELSEIF NEW.deleted_at IS NULL
     AND (NEW.purok_id <> OLD.purok_id OR OLD.deleted_at IS NOT NULL)
     AND EXISTS (SELECT 1 FROM puroks WHERE id = NEW.purok_id AND deleted_at IS NOT NULL) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Purok is archived. Choose an active purok.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `job_batches`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `job_batches` (
  `id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `total_jobs` int NOT NULL,
  `pending_jobs` int NOT NULL,
  `failed_jobs` int NOT NULL,
  `failed_job_ids` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `options` mediumtext COLLATE utf8mb4_unicode_ci,
  `cancelled_at` int DEFAULT NULL,
  `created_at` int NOT NULL,
  `finished_at` int DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `jobs`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `jobs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `queue` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payload` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `attempts` smallint unsigned NOT NULL,
  `reserved_at` int unsigned DEFAULT NULL,
  `available_at` int unsigned NOT NULL,
  `created_at` int unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `jobs_queue_index` (`queue`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `measurements`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `measurements` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key',
  `child_id` bigint unsigned NOT NULL COMMENT 'The child that was measured',
  `recorded_by` bigint unsigned NOT NULL COMMENT 'User who recorded the measurement',
  `measured_on` date NOT NULL COMMENT 'Date of the weigh-in (not in the future, not before birth: trigger)',
  `weight_kg` decimal(5,2) NOT NULL COMMENT 'Weight in kilograms, 1-150',
  `height_cm` decimal(5,1) NOT NULL COMMENT 'Length or height in centimetres, 40-200',
  `bmi` decimal(5,2) GENERATED ALWAYS AS (round((`weight_kg` / pow((`height_cm` / 100),2)),2)) STORED COMMENT 'Body mass index, generated: weight / (height in m)^2',
  `notes` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Optional remarks from the health worker',
  `created_at` timestamp NULL DEFAULT NULL COMMENT 'When the row was created',
  `updated_at` timestamp NULL DEFAULT NULL COMMENT 'When the row was last changed',
  `deleted_at` timestamp NULL DEFAULT NULL COMMENT 'Archived when set; no longer counts toward status or next check-up',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_measurements_child_date` (`child_id`,`measured_on`),
  KEY `fk_measurements_recorded_by` (`recorded_by`),
  CONSTRAINT `fk_measurements_child_id` FOREIGN KEY (`child_id`) REFERENCES `children` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_measurements_recorded_by` FOREIGN KEY (`recorded_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_measurements_height` CHECK ((`height_cm` between 40 and 200)),
  CONSTRAINT `chk_measurements_weight` CHECK ((`weight_kg` between 1 and 150))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017*/ /*!50003 TRIGGER `trg_measurements_before_insert` BEFORE INSERT ON `measurements` FOR EACH ROW BEGIN
  DECLARE v_birth DATE;
  SELECT birth_date INTO v_birth FROM children WHERE id = NEW.child_id;
  IF NEW.measured_on > CURDATE() THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Measurement date cannot be in the future.';
  ELSEIF NEW.measured_on < v_birth THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Measurement date cannot be before the birth date.';
  ELSEIF TIMESTAMPDIFF(MONTH, v_birth, NEW.measured_on) > 144 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Child is older than 12 years on this date.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017*/ /*!50003 TRIGGER `trg_measurements_before_update` BEFORE UPDATE ON `measurements` FOR EACH ROW BEGIN
  DECLARE v_birth DATE;
  SELECT birth_date INTO v_birth FROM children WHERE id = NEW.child_id;
  IF NEW.measured_on > CURDATE() THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Measurement date cannot be in the future.';
  ELSEIF NEW.measured_on < v_birth THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Measurement date cannot be before the birth date.';
  ELSEIF TIMESTAMPDIFF(MONTH, v_birth, NEW.measured_on) > 144 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Child is older than 12 years on this date.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `migrations`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `migrations` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `migration` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `batch` int NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `model_has_permissions`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `model_has_permissions` (
  `permission_id` bigint unsigned NOT NULL,
  `model_type` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `model_id` bigint unsigned NOT NULL,
  PRIMARY KEY (`permission_id`,`model_id`,`model_type`),
  KEY `model_has_permissions_model_id_model_type_index` (`model_id`,`model_type`),
  CONSTRAINT `model_has_permissions_permission_id_foreign` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `model_has_roles`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `model_has_roles` (
  `role_id` bigint unsigned NOT NULL,
  `model_type` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `model_id` bigint unsigned NOT NULL,
  PRIMARY KEY (`role_id`,`model_id`,`model_type`),
  KEY `model_has_roles_model_id_model_type_index` (`model_id`,`model_type`),
  CONSTRAINT `model_has_roles_role_id_foreign` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `municipalities`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `municipalities` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key',
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Municipality name, unique within Marinduque',
  `created_at` timestamp NULL DEFAULT NULL COMMENT 'When the row was created',
  `updated_at` timestamp NULL DEFAULT NULL COMMENT 'When the row was last changed',
  `deleted_at` timestamp NULL DEFAULT NULL COMMENT 'Archived when set; blocked by trigger while it has active barangays',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_municipalities_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017*/ /*!50003 TRIGGER `trg_municipalities_before_update` BEFORE UPDATE ON `municipalities` FOR EACH ROW BEGIN
  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL
     AND EXISTS (SELECT 1 FROM barangays WHERE municipality_id = NEW.id AND deleted_at IS NULL) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Municipality has active barangays and cannot be archived.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `nutritional_statuses`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `nutritional_statuses` (
  `id` tinyint unsigned NOT NULL COMMENT 'Primary key (fixed ids 1-5)',
  `code` char(2) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Fixed code returned by fn_classify_bmi: SW, W, N, OW, OB',
  `label` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Display label, editable by the admin',
  `needs_assistance` tinyint(1) NOT NULL DEFAULT '0' COMMENT '1 = priority child, re-measured on the shorter interval',
  `checkup_interval_days` smallint unsigned NOT NULL COMMENT 'Days until the next check-up after a measurement with this status',
  `sort_order` tinyint unsigned NOT NULL COMMENT 'Order from most underweight to most overweight; used to detect worsening',
  `created_at` timestamp NULL DEFAULT NULL COMMENT 'When the row was created',
  `updated_at` timestamp NULL DEFAULT NULL COMMENT 'When the row was last changed',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_nutritional_statuses_code` (`code`),
  CONSTRAINT `chk_statuses_interval` CHECK ((`checkup_interval_days` between 7 and 365))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `password_reset_tokens`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `password_reset_tokens` (
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `token` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `permissions`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `permissions` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `guard_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `permissions_name_guard_name_unique` (`name`,`guard_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `puroks`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `puroks` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key',
  `barangay_id` bigint unsigned NOT NULL COMMENT 'Barangay the purok belongs to',
  `name` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Purok name, e.g. "Purok 2"; unique within its barangay',
  `created_at` timestamp NULL DEFAULT NULL COMMENT 'When the row was created',
  `updated_at` timestamp NULL DEFAULT NULL COMMENT 'When the row was last changed',
  `deleted_at` timestamp NULL DEFAULT NULL COMMENT 'Archived when set; blocked by trigger while guardians live there',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_puroks_barangay_name` (`barangay_id`,`name`),
  CONSTRAINT `fk_puroks_barangay_id` FOREIGN KEY (`barangay_id`) REFERENCES `barangays` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017*/ /*!50003 TRIGGER `trg_puroks_before_update` BEFORE UPDATE ON `puroks` FOR EACH ROW BEGIN
  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL
     AND EXISTS (SELECT 1 FROM guardians WHERE purok_id = NEW.id AND deleted_at IS NULL) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Purok has active guardians and cannot be archived.';
  ELSEIF NEW.deleted_at IS NULL
     AND (OLD.deleted_at IS NOT NULL OR NEW.barangay_id <> OLD.barangay_id)
     AND EXISTS (SELECT 1 FROM barangays WHERE id = NEW.barangay_id AND deleted_at IS NOT NULL) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Barangay is archived. Restore the barangay first.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `role_has_permissions`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `role_has_permissions` (
  `permission_id` bigint unsigned NOT NULL,
  `role_id` bigint unsigned NOT NULL,
  PRIMARY KEY (`permission_id`,`role_id`),
  KEY `role_has_permissions_role_id_foreign` (`role_id`),
  CONSTRAINT `role_has_permissions_permission_id_foreign` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE,
  CONSTRAINT `role_has_permissions_role_id_foreign` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `roles`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `guard_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `roles_name_guard_name_unique` (`name`,`guard_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `sessions`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sessions` (
  `id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` bigint unsigned DEFAULT NULL,
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` text COLLATE utf8mb4_unicode_ci,
  `payload` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_activity` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `sessions_user_id_index` (`user_id`),
  KEY `sessions_last_activity_index` (`last_activity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `users`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT COMMENT 'Primary key',
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Full name shown on records the user created',
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Login email, unique',
  `barangay_id` bigint unsigned DEFAULT NULL COMMENT 'Barangay a health worker serves; NULL for administrators',
  `is_active` tinyint(1) NOT NULL DEFAULT '1' COMMENT '0 = deactivated: cannot log in, but stays referenced by records',
  `email_verified_at` timestamp NULL DEFAULT NULL COMMENT 'Set when the invite link is used; NULL = pending',
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Bcrypt hash; random until the invite is accepted',
  `remember_token` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT '"Remember me" session token',
  `last_login_at` timestamp NULL DEFAULT NULL COMMENT 'Last successful login, shown on the health workers page',
  `created_at` timestamp NULL DEFAULT NULL COMMENT 'When the account was created',
  `updated_at` timestamp NULL DEFAULT NULL COMMENT 'When the account was last changed',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `fk_users_barangay_id` (`barangay_id`),
  CONSTRAINT `fk_users_barangay_id` FOREIGN KEY (`barangay_id`) REFERENCES `barangays` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Temporary view structure for view `vw_barangay_status_summary`
--

SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_barangay_status_summary` AS SELECT 
 1 AS `barangay_id`,
 1 AS `barangay`,
 1 AS `children`,
 1 AS `sw`,
 1 AS `w`,
 1 AS `n`,
 1 AS `ow`,
 1 AS `ob`,
 1 AS `priority_children`,
 1 AS `overdue_followups`,
 1 AS `pct_needs_assistance`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vw_child_latest_status`
--

SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_child_latest_status` AS SELECT 
 1 AS `child_id`,
 1 AS `child_code`,
 1 AS `first_name`,
 1 AS `middle_name`,
 1 AS `last_name`,
 1 AS `sex`,
 1 AS `birth_date`,
 1 AS `guardian_id`,
 1 AS `barangay_id`,
 1 AS `registered_by`,
 1 AS `measurement_id`,
 1 AS `measured_on`,
 1 AS `weight_kg`,
 1 AS `height_cm`,
 1 AS `bmi`,
 1 AS `age_months`,
 1 AS `status_code`,
 1 AS `status_label`,
 1 AS `needs_assistance`,
 1 AS `sort_order`,
 1 AS `checkup_interval_days`,
 1 AS `next_checkup_on`,
 1 AS `is_overdue`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vw_measurement_assessments`
--

SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_measurement_assessments` AS SELECT 
 1 AS `measurement_id`,
 1 AS `child_id`,
 1 AS `recorded_by`,
 1 AS `measured_on`,
 1 AS `weight_kg`,
 1 AS `height_cm`,
 1 AS `bmi`,
 1 AS `age_months`,
 1 AS `status_code`,
 1 AS `status_label`,
 1 AS `needs_assistance`,
 1 AS `sort_order`,
 1 AS `checkup_interval_days`*/;
SET character_set_client = @saved_cs_client;

--
-- Dumping routines for database 'nutri_care_e2e'
--
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
CREATE FUNCTION `fn_classify_bmi`(
    p_sex ENUM('male','female') CHARSET utf8mb4 COLLATE utf8mb4_unicode_ci,
    p_age_months INT,
    p_bmi DECIMAL(5,2)
) RETURNS char(2) CHARSET utf8mb4 COLLATE utf8mb4_unicode_ci
    READS SQL DATA
    DETERMINISTIC
BEGIN
  DECLARE v_severe_low, v_low, v_high, v_very_high DECIMAL(5,2);

  SELECT severe_low, low, high, very_high
    INTO v_severe_low, v_low, v_high, v_very_high
    FROM bmi_for_age_standards
   WHERE sex = p_sex AND age_months = p_age_months;

  IF v_low IS NULL OR p_bmi IS NULL THEN
    RETURN NULL;
  END IF;

  RETURN CASE
    WHEN p_bmi <  v_severe_low THEN 'SW'   -- below -3 SD
    WHEN p_bmi <  v_low        THEN 'W'    -- -3 SD to below -2 SD
    WHEN p_bmi <= v_high       THEN 'N'    -- up to +1 SD (+2 SD under 5)
    WHEN p_bmi <= v_very_high  THEN 'OW'   -- up to +2 SD (+3 SD under 5)
    ELSE 'OB'
  END;
END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Final view structure for view `vw_barangay_status_summary`
--

/*!50001 DROP VIEW IF EXISTS `vw_barangay_status_summary`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 SQL SECURITY DEFINER */
/*!50001 VIEW `vw_barangay_status_summary` AS select `b`.`id` AS `barangay_id`,`b`.`name` AS `barangay`,count(`s`.`child_id`) AS `children`,coalesce(sum((`s`.`status_code` = 'SW')),0) AS `sw`,coalesce(sum((`s`.`status_code` = 'W')),0) AS `w`,coalesce(sum((`s`.`status_code` = 'N')),0) AS `n`,coalesce(sum((`s`.`status_code` = 'OW')),0) AS `ow`,coalesce(sum((`s`.`status_code` = 'OB')),0) AS `ob`,coalesce(sum(`s`.`needs_assistance`),0) AS `priority_children`,coalesce(sum(`s`.`is_overdue`),0) AS `overdue_followups`,round(((100 * sum(`s`.`needs_assistance`)) / nullif(count(`s`.`child_id`),0)),1) AS `pct_needs_assistance` from (`barangays` `b` left join `vw_child_latest_status` `s` on((`s`.`barangay_id` = `b`.`id`))) where (`b`.`deleted_at` is null) group by `b`.`id`,`b`.`name` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vw_child_latest_status`
--

/*!50001 DROP VIEW IF EXISTS `vw_child_latest_status`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 SQL SECURITY DEFINER */
/*!50001 VIEW `vw_child_latest_status` AS select `c`.`id` AS `child_id`,`c`.`child_code` AS `child_code`,`c`.`first_name` AS `first_name`,`c`.`middle_name` AS `middle_name`,`c`.`last_name` AS `last_name`,`c`.`sex` AS `sex`,`c`.`birth_date` AS `birth_date`,`c`.`guardian_id` AS `guardian_id`,`g`.`barangay_id` AS `barangay_id`,`c`.`registered_by` AS `registered_by`,`l`.`measurement_id` AS `measurement_id`,`l`.`measured_on` AS `measured_on`,`l`.`weight_kg` AS `weight_kg`,`l`.`height_cm` AS `height_cm`,`l`.`bmi` AS `bmi`,`l`.`age_months` AS `age_months`,`l`.`status_code` AS `status_code`,`l`.`status_label` AS `status_label`,coalesce(`l`.`needs_assistance`,0) AS `needs_assistance`,`l`.`sort_order` AS `sort_order`,`l`.`checkup_interval_days` AS `checkup_interval_days`,(`l`.`measured_on` + interval `l`.`checkup_interval_days` day) AS `next_checkup_on`,coalesce(((`l`.`measured_on` + interval `l`.`checkup_interval_days` day) < curdate()),0) AS `is_overdue` from ((`children` `c` join `guardians` `g` on(((`g`.`id` = `c`.`guardian_id`) and (`g`.`deleted_at` is null)))) left join (select `ma`.`measurement_id` AS `measurement_id`,`ma`.`child_id` AS `child_id`,`ma`.`recorded_by` AS `recorded_by`,`ma`.`measured_on` AS `measured_on`,`ma`.`weight_kg` AS `weight_kg`,`ma`.`height_cm` AS `height_cm`,`ma`.`bmi` AS `bmi`,`ma`.`age_months` AS `age_months`,`ma`.`status_code` AS `status_code`,`ma`.`status_label` AS `status_label`,`ma`.`needs_assistance` AS `needs_assistance`,`ma`.`sort_order` AS `sort_order`,`ma`.`checkup_interval_days` AS `checkup_interval_days`,row_number() OVER (PARTITION BY `ma`.`child_id` ORDER BY `ma`.`measured_on` desc )  AS `rn` from `vw_measurement_assessments` `ma`) `l` on(((`l`.`child_id` = `c`.`id`) and (`l`.`rn` = 1)))) where (`c`.`deleted_at` is null) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vw_measurement_assessments`
--

/*!50001 DROP VIEW IF EXISTS `vw_measurement_assessments`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 SQL SECURITY DEFINER */
/*!50001 VIEW `vw_measurement_assessments` AS select `a`.`measurement_id` AS `measurement_id`,`a`.`child_id` AS `child_id`,`a`.`recorded_by` AS `recorded_by`,`a`.`measured_on` AS `measured_on`,`a`.`weight_kg` AS `weight_kg`,`a`.`height_cm` AS `height_cm`,`a`.`bmi` AS `bmi`,`a`.`age_months` AS `age_months`,`a`.`status_code` AS `status_code`,`ns`.`label` AS `status_label`,coalesce(`ns`.`needs_assistance`,0) AS `needs_assistance`,`ns`.`sort_order` AS `sort_order`,`ns`.`checkup_interval_days` AS `checkup_interval_days` from ((select `m`.`id` AS `measurement_id`,`m`.`child_id` AS `child_id`,`m`.`recorded_by` AS `recorded_by`,`m`.`measured_on` AS `measured_on`,`m`.`weight_kg` AS `weight_kg`,`m`.`height_cm` AS `height_cm`,`m`.`bmi` AS `bmi`,timestampdiff(MONTH,`c`.`birth_date`,`m`.`measured_on`) AS `age_months`,`fn_classify_bmi`(`c`.`sex`,timestampdiff(MONTH,`c`.`birth_date`,`m`.`measured_on`),`m`.`bmi`) AS `status_code` from ((`measurements` `m` join `children` `c` on(((`c`.`id` = `m`.`child_id`) and (`c`.`deleted_at` is null)))) join `guardians` `g` on(((`g`.`id` = `c`.`guardian_id`) and (`g`.`deleted_at` is null)))) where (`m`.`deleted_at` is null)) `a` left join `nutritional_statuses` `ns` on((`ns`.`code` = `a`.`status_code`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed
