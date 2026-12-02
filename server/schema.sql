-- Mandir XR Local MySQL Database Schema for XAMPP
CREATE DATABASE IF NOT EXISTS `mandir_xr_db` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `mandir_xr_db`;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `uid` VARCHAR(128) NOT NULL UNIQUE,
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `displayName` VARCHAR(255) DEFAULT 'Heritage Seeker',
  `photoURL` TEXT,
  `points` INT DEFAULT 100,
  `role` ENUM('user', 'tourist', 'volunteer', 'admin') DEFAULT 'user',
  `approvalStatus` ENUM('none', 'pending', 'approved', 'rejected') DEFAULT 'none',
  `exploredStates` LONGTEXT,
  `achievements` LONGTEXT,
  `createdAt` BIGINT NOT NULL,
  `lastLoginAt` BIGINT NOT NULL,
  `updatedAt` BIGINT NOT NULL
) ENGINE=InnoDB;

-- 2. Tasks Table
CREATE TABLE IF NOT EXISTS `tasks` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `taskId` VARCHAR(64) NOT NULL UNIQUE,
  `userId` VARCHAR(128) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT,
  `assignedAt` BIGINT NOT NULL,
  `completed` TINYINT(1) DEFAULT 0,
  INDEX `idx_user_task` (`userId`)
) ENGINE=InnoDB;

-- 3. Volunteer & Role Requests Table
CREATE TABLE IF NOT EXISTS `volunteer_requests` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` VARCHAR(128) NOT NULL,
  `role` VARCHAR(64) NOT NULL,
  `message` TEXT,
  `status` ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  `createdAt` BIGINT NOT NULL,
  INDEX `idx_user_vol` (`userId`)
) ENGINE=InnoDB;

-- 4. Blogs Table
CREATE TABLE IF NOT EXISTS `blogs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `blogId` VARCHAR(128) NOT NULL UNIQUE,
  `title` VARCHAR(255) NOT NULL,
  `author` VARCHAR(255) NOT NULL,
  `authorId` VARCHAR(128) NOT NULL,
  `excerpt` TEXT NOT NULL,
  `isPublic` TINYINT(1) DEFAULT 1,
  `likes` INT DEFAULT 0,
  `comments` INT DEFAULT 0,
  `createdAt` BIGINT NOT NULL,
  `updatedAt` BIGINT NOT NULL
) ENGINE=InnoDB;

-- 5. Blog Likes Table
CREATE TABLE IF NOT EXISTS `blog_likes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `blogId` VARCHAR(128) NOT NULL,
  `userId` VARCHAR(128) NOT NULL,
  UNIQUE KEY `uniq_blog_like` (`blogId`, `userId`)
) ENGINE=InnoDB;

-- 6. Blog Comments Table
CREATE TABLE IF NOT EXISTS `blog_comments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `commentId` VARCHAR(128) NOT NULL UNIQUE,
  `blogId` VARCHAR(128) NOT NULL,
  `author` VARCHAR(255) NOT NULL,
  `authorId` VARCHAR(128) NOT NULL,
  `text` TEXT NOT NULL,
  `createdAt` BIGINT NOT NULL,
  INDEX `idx_comment_blog` (`blogId`)
) ENGINE=InnoDB;

-- 7. Cart Table
CREATE TABLE IF NOT EXISTS `cart` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `cartItemId` VARCHAR(128) NOT NULL UNIQUE,
  `userId` VARCHAR(128) NOT NULL,
  `productId` INT NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `price` DECIMAL(10,2) NOT NULL,
  `category` VARCHAR(128),
  `state` VARCHAR(128),
  `description` TEXT,
  `image` TEXT,
  `quantity` INT DEFAULT 1,
  `addedAt` BIGINT NOT NULL,
  INDEX `idx_cart_user` (`userId`)
) ENGINE=InnoDB;

-- 8. Orders Table
CREATE TABLE IF NOT EXISTS `orders` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `orderId` VARCHAR(128) NOT NULL UNIQUE,
  `userId` VARCHAR(128) NOT NULL,
  `customerName` VARCHAR(255) NOT NULL,
  `customerEmail` VARCHAR(255) NOT NULL,
  `totalAmount` DECIMAL(10,2) NOT NULL,
  `items` LONGTEXT NOT NULL,
  `paymentStatus` VARCHAR(64) DEFAULT 'success',
  `createdAt` BIGINT NOT NULL,
  INDEX `idx_order_user` (`userId`)
) ENGINE=InnoDB;

-- 9. Temple 3D Models Table
CREATE TABLE IF NOT EXISTS `temple_models` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `modelId` VARCHAR(128) NOT NULL UNIQUE,
  `templeName` VARCHAR(255) NOT NULL,
  `modelUrl` TEXT NOT NULL,
  `thumbnailUrl` TEXT,
  `createdBy` VARCHAR(128) NOT NULL,
  `status` VARCHAR(64) DEFAULT 'completed',
  `description` TEXT,
  `createdAt` BIGINT NOT NULL
) ENGINE=InnoDB;

-- 10. Heritage Temples Master Table
CREATE TABLE IF NOT EXISTS `temples` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `templeId` VARCHAR(64) NOT NULL UNIQUE,
  `name` VARCHAR(255) NOT NULL,
  `state` VARCHAR(128) NOT NULL,
  `region` ENUM('North', 'South', 'East', 'West') NOT NULL DEFAULT 'North',
  `location` VARCHAR(255) NOT NULL,
  `image` TEXT,
  `modelUrl` TEXT,
  `category` VARCHAR(64) DEFAULT 'Historical Temple',
  `description` TEXT,
  `deity` VARCHAR(128),
  `builtYear` VARCHAR(64),
  `architecturalStyle` VARCHAR(128),
  `restorationBefore` TEXT,
  `restorationAfter` TEXT,
  `restorationBeforeYear` VARCHAR(32),
  `restorationAfterYear` VARCHAR(32),
  `restorationBeforeLabel` VARCHAR(128),
  `restorationAfterLabel` VARCHAR(128),
  `restorationText` TEXT,
  `restorationDetails` LONGTEXT,
  `createdAt` BIGINT NOT NULL,
  `updatedAt` BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Initial Seed Data

-- Demo User & Admin Account
INSERT INTO `users` (`uid`, `email`, `password`, `displayName`, `photoURL`, `points`, `role`, `approvalStatus`, `exploredStates`, `achievements`, `createdAt`, `lastLoginAt`, `updatedAt`)
VALUES 
  ('usr_1794646922368_1i20vno', 'demo@mandirxr.com', 'password123', 'Ayodhya Pilgrim', 'https://api.dicebear.com/7.x/bottts/svg?seed=demo', 200, 'volunteer', 'approved', '["Uttar Pradesh","Gujarat","Tamil Nadu"]', '["First Step","Heritage Scholar","Active Contributor"]', 1713800000000, 1713800000000, 1713800000000),
  ('usr_admin_default_999', 'admin@mandirxr.com', 'admin123', 'Temple Administrator', 'https://api.dicebear.com/7.x/bottts/svg?seed=admin', 500, 'admin', 'approved', '["Uttar Pradesh","Uttarakhand","Tamil Nadu","Rajasthan"]', '["Guardian of Heritage","Master Scholar"]', 1713800000000, 1713800000000, 1713800000000)
ON DUPLICATE KEY UPDATE `email` = VALUES(`email`);

-- Volunteer & Role Requests Seed
INSERT INTO `volunteer_requests` (`id`, `userId`, `role`, `message`, `status`, `createdAt`)
VALUES 
  (1, 'usr_1794646922368_1i20vno', 'volunteer', 'I want to help preserve temple art and assist devotees in AR navigation.', 'approved', 1713810000000)
ON DUPLICATE KEY UPDATE `status` = VALUES(`status`);

-- Tasks Seed
INSERT INTO `tasks` (`taskId`, `userId`, `title`, `description`, `assignedAt`, `completed`)
VALUES 
  ('tsk_1', 'usr_1794646922368_1i20vno', 'Document Kedarnath Inscriptions', 'Verify stone inscriptions around the outer sanctum for the 3D archive.', 1713850000000, 0),
  ('tsk_2', 'usr_1794646922368_1i20vno', 'Review Ayodhya Chariot Model', 'Inspect Nagara spire geometry and tag architectural hotspots.', 1713860000000, 1)
ON DUPLICATE KEY UPDATE `title` = VALUES(`title`);

-- 3D Temple Models Seed (Available local GLB models)
INSERT INTO `temple_models` (`modelId`, `templeName`, `modelUrl`, `thumbnailUrl`, `createdBy`, `status`, `description`, `createdAt`)
VALUES
  ('mdl_ram', 'Ram Janmabhoomi Mandir', '/models/RamMandir.glb', '/temples/ram-mandir.jpg', 'usr_admin_default_999', 'completed', 'Nagara style temple in Ayodhya dedicated to Lord Rama', 1713800000000),
  ('mdl_birla', 'Birla Mandir', '/models/BirlaMandir.glb', '/temples/birla-mandir.jpg', 'usr_admin_default_999', 'completed', 'Modern pure white marble Hindu temple in Jaipur', 1713800000000),
  ('mdl_kedarnath', 'Kedarnath Temple', '/models/kedarnathtemple.glb', '/temples/kedarnath.jpg', 'usr_admin_default_999', 'completed', 'Ancient shrine of Lord Shiva located in the Garhwal Himalayas', 1713800000000),
  ('mdl_meenakshi', 'Meenakshi Amman Temple', '/models/meenakshi.glb', '/temples/meenakshi.jpg', 'usr_admin_default_999', 'completed', 'Historic Dravidian architectural masterpiece located in Madurai', 1713800000000)
ON DUPLICATE KEY UPDATE `modelUrl` = VALUES(`modelUrl`);

-- Sample Seed Data for Blogs
INSERT INTO `blogs` (`blogId`, `title`, `author`, `authorId`, `excerpt`, `isPublic`, `likes`, `comments`, `createdAt`, `updatedAt`)
VALUES 
  ('blog_1', 'The Architectural Marvel of Konark Sun Temple', 'Ananya Sharma', 'artisan_1', 'Discover the intricate stone wheels and celestial alignments of Odisha\'s 13th-century chariot temple.', 1, 14, 2, 1713800000000, 1713800000000),
  ('blog_2', 'Living Traditions: The Chidambaram Nataraja Temple', 'Rajesh Iyer', 'artisan_2', 'An exploration of sacred geometry, bronze casting, and the cosmic dance preserved in Tamil Nadu.', 1, 9, 1, 1713900000000, 1713900000000),
  ('blog_3', 'Spiritual Rebirth of Kedarnath in the Himalayas', 'Vikram Negi', 'artisan_3', 'How traditional stone masonry and modern resilience restored the timeless shrine of Lord Shiva.', 1, 23, 3, 1714000000000, 1714000000000)
ON DUPLICATE KEY UPDATE `title` = VALUES(`title`);

INSERT INTO `blog_comments` (`commentId`, `blogId`, `author`, `authorId`, `text`, `createdAt`)
VALUES
  ('c_1', 'blog_1', 'Devotee Ravi', 'user_ravi', 'The sundial calculations in Konark are truly mind-blowing!', 1713810000000),
  ('c_2', 'blog_1', 'Meera K', 'user_meera', 'Beautifully written article. Can not wait to visit in person.', 1713820000000),
  ('c_3', 'blog_2', 'Suresh', 'user_suresh', 'Nataraja symbolism represents the entire cosmic cycle.', 1713910000000),
  ('c_4', 'blog_3', 'Pooja', 'user_pooja', 'Har Har Mahadev! Great to see it standing strong.', 1714010000000)
ON DUPLICATE KEY UPDATE `text` = VALUES(`text`);
