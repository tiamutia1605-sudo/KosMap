CREATE DATABASE IF NOT EXISTS kosmap CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE kosmap;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('tenant','owner','admin') NOT NULL DEFAULT 'tenant',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS kos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  owner_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(160) NOT NULL,
  address VARCHAR(255) NOT NULL,
  description TEXT,
  price INT UNSIGNED NOT NULL,
  facilities JSON NOT NULL,
  image_url VARCHAR(500),
  location POINT NOT NULL SRID 4326,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  SPATIAL INDEX idx_kos_location (location),
  INDEX idx_kos_price (price),
  CONSTRAINT fk_kos_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS kamar (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  kos_id BIGINT UNSIGNED NOT NULL,
  room_number VARCHAR(40) NOT NULL,
  price INT UNSIGNED NOT NULL,
  available BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE KEY uq_room (kos_id, room_number),
  CONSTRAINT fk_room_kos FOREIGN KEY (kos_id) REFERENCES kos(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS riwayat_sewa (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tenant_id BIGINT UNSIGNED NOT NULL,
  kos_id BIGINT UNSIGNED NOT NULL,
  kamar_id BIGINT UNSIGNED NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NULL,
  status ENUM('booking','aktif','selesai','dibatalkan') NOT NULL DEFAULT 'booking',
  source ENUM('booking','qr') NOT NULL DEFAULT 'booking',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_rental_tenant (tenant_id),
  INDEX idx_rental_kos (kos_id),
  CONSTRAINT fk_rental_tenant FOREIGN KEY (tenant_id) REFERENCES users(id),
  CONSTRAINT fk_rental_kos FOREIGN KEY (kos_id) REFERENCES kos(id),
  CONSTRAINT fk_rental_room FOREIGN KEY (kamar_id) REFERENCES kamar(id)
);

CREATE TABLE IF NOT EXISTS transaksi (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  kos_id BIGINT UNSIGNED NOT NULL,
  tenant_id BIGINT UNSIGNED NULL,
  rental_id BIGINT UNSIGNED NULL,
  description VARCHAR(255) NOT NULL,
  amount INT UNSIGNED NOT NULL,
  payment_method ENUM('cash','transfer','qris') NOT NULL DEFAULT 'cash',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_transaction_kos (kos_id),
  CONSTRAINT fk_transaction_kos FOREIGN KEY (kos_id) REFERENCES kos(id),
  CONSTRAINT fk_transaction_tenant FOREIGN KEY (tenant_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_transaction_rental FOREIGN KEY (rental_id) REFERENCES riwayat_sewa(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS favorites (
  tenant_id BIGINT UNSIGNED NOT NULL,
  kos_id BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (tenant_id, kos_id),
  CONSTRAINT fk_favorite_tenant FOREIGN KEY (tenant_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_favorite_kos FOREIGN KEY (kos_id) REFERENCES kos(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reviews (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tenant_id BIGINT UNSIGNED NOT NULL,
  kos_id BIGINT UNSIGNED NOT NULL,
  rental_id BIGINT UNSIGNED NOT NULL UNIQUE,
  rating TINYINT UNSIGNED NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_review_tenant FOREIGN KEY (tenant_id) REFERENCES users(id),
  CONSTRAINT fk_review_kos FOREIGN KEY (kos_id) REFERENCES kos(id),
  CONSTRAINT fk_review_rental FOREIGN KEY (rental_id) REFERENCES riwayat_sewa(id)
);

CREATE TABLE IF NOT EXISTS messages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sender_id BIGINT UNSIGNED NOT NULL,
  recipient_id BIGINT UNSIGNED NOT NULL,
  kos_id BIGINT UNSIGNED NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_messages_thread (sender_id, recipient_id, kos_id),
  CONSTRAINT fk_message_sender FOREIGN KEY (sender_id) REFERENCES users(id),
  CONSTRAINT fk_message_recipient FOREIGN KEY (recipient_id) REFERENCES users(id),
  CONSTRAINT fk_message_kos FOREIGN KEY (kos_id) REFERENCES kos(id)
);
