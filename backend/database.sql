
-- Create Database

CREATE DATABASE IF NOT EXISTS shopeasy
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE shopeasy;

-- Users Table

CREATE TABLE IF NOT EXISTS users (

    id INT AUTO_INCREMENT PRIMARY KEY,

    name VARCHAR(100) NOT NULL,

    email VARCHAR(254) NOT NULL UNIQUE,

    password_hash VARCHAR(255) NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

);

-- Products Table

CREATE TABLE IF NOT EXISTS products (

    id INT AUTO_INCREMENT PRIMARY KEY,

    name VARCHAR(100) NOT NULL,

    description TEXT NOT NULL,

    category VARCHAR(50) NOT NULL,

    price DECIMAL(10, 2) NOT NULL,

    stock INT NOT NULL DEFAULT 0,

    icon VARCHAR(20) NOT NULL

);

-- Orders Table

CREATE TABLE IF NOT EXISTS orders (

    id INT AUTO_INCREMENT PRIMARY KEY,

    user_id INT NOT NULL,

    total DECIMAL(12, 2) NOT NULL,

    address VARCHAR(500) NOT NULL,

    status VARCHAR(30) NOT NULL DEFAULT 'Placed',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id)

);

-- Order Items Table

CREATE TABLE IF NOT EXISTS order_items (

    id INT AUTO_INCREMENT PRIMARY KEY,

    order_id INT NOT NULL,

    product_id INT NOT NULL,

    product_name VARCHAR(100) NOT NULL,

    quantity INT NOT NULL,

    unit_price DECIMAL(10, 2) NOT NULL,

    FOREIGN KEY (order_id) REFERENCES orders(id),

    FOREIGN KEY (product_id) REFERENCES products(id)

);

-- Insert Sample Products

INSERT IGNORE INTO products
(id, name, description, category, price, stock, icon)

VALUES

(
    1,
    'Headphones',
    'Wireless over-ear headphones with comfortable ear cushions.',
    'Electronics',
    1499,
    30,
    '🎧'
),

(
    2,
    'Smart Watch',
    'Track your daily activity and check notifications.',
    'Electronics',
    2499,
    25,
    '⌚'
),

(
    3,
    'Shoes',
    'Lightweight casual shoes for everyday use.',
    'Fashion',
    999,
    40,
    '👟'
),

(
    4,
    'Laptop',
    'A portable laptop for study, coding and everyday work.',
    'Electronics',
    45999,
    10,
    '💻'
),

(
    5,
    'Backpack',
    'A roomy backpack with a padded laptop compartment.',
    'Fashion',
    799,
    35,
    '🎒'
),

(
    6,
    'Water Bottle',
    'Reusable stainless steel bottle for daily hydration.',
    'Home',
    499,
    50,
    '🧴'
);

-- Display Tables

SHOW TABLES;

SELECT * FROM products;
