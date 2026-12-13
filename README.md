
# ShopEasy - Full Stack E-commerce Store

## Project Overview

ShopEasy is a responsive full-stack e-commerce
application developed as Task 1 of the CodeAlpha
Full Stack Development Internship.

The application allows users to explore products,
manage their shopping cart, create accounts,
place orders and view their order history.

## Technologies Used

- HTML5
- CSS3
- JavaScript
- Node.js
- Express.js
- MySQL
- JWT Authentication
- bcryptjs
- REST API

## Features

- Responsive multipage website
- Dynamic product listings
- Product search and category filtering
- Product details page
- Shopping cart management
- User registration and login
- Password hashing
- JWT-based authentication
- Order processing
- Product stock management
- Order history
- MySQL database integration

## Installation

1. Clone the repository:

   git clone https://github.com/jeyavignesh32/CodeAlpha_Ecommerce.git

2. Open the project folder.

3. Execute backend/database.sql in MySQL Workbench.

4. Navigate to the backend folder:

   cd backend

5. Install dependencies:

   npm install

6. Create a .env file using .env.example
   and configure your MySQL credentials.

7. Generate a private JWT secret:

   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

8. Start the server:

   npm start

9. Open http://localhost:3000 in your browser.

## Database Tables

- users
- products
- orders
- order_items

## Payment Method

Cash on Delivery (Demo).
No real payment gateway is integrated.

## Developer

Jeyavignesh J

B.Tech Information Technology

## Internship

CodeAlpha - Full Stack Development Internship

Task 1: Simple E-commerce Store
