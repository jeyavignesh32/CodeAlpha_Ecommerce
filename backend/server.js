
// Import Packages

require("dotenv").config();

const express = require("express");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const path = require("path");

// Create Express Application

const app = express();

const PORT = process.env.PORT || 3000;

const SECRET = process.env.JWT_SECRET;

if (
    !SECRET ||
    SECRET.length < 32 ||
    SECRET.startsWith("replace_with")
) {

    throw new Error(
        "Set a random JWT_SECRET of at least 32 characters."
    );
}

// MySQL Database Connection

const db = mysql.createPool({

    host: process.env.DB_HOST || "localhost",

    port: Number(process.env.DB_PORT || 3306),

    user: process.env.DB_USER || "root",

    password: process.env.DB_PASSWORD || "",

    database: process.env.DB_NAME || "shopeasy",

    connectionLimit: 10,

    charset: "utf8mb4",

    allowPublicKeyRetrieval: true

});

// Middleware

app.use(express.json({ limit: "20kb" }));

app.use(cookieParser());

app.use("/api", (req, res, next) => {

    res.set("Cache-Control", "no-store");

    if (
        ["POST", "PUT", "DELETE", "PATCH"].includes(req.method) &&
        !req.is("application/json")
    ) {

        return res.status(415).json({
            message: "Send JSON data."
        });
    }

    next();
});

// Connect Frontend

app.use(
    express.static(
        path.join(__dirname, "../frontend")
    )
);
// Connect Frontend

app.use(
    express.static(
        path.join(__dirname, "../frontend")
    )
);

app.get("/products", (req, res) => {
    res.redirect("/products.html");
});

app.get("/cart", (req, res) => {
    res.redirect("/cart.html");
});

app.get("/login", (req, res) => {
    res.redirect("/login.html");
});

app.get("/register", (req, res) => {
    res.redirect("/register.html");
});

app.get("/account", (req, res) => {
    res.redirect("/account.html");
});

// Async Error Handling

const asyncRoute = fn => (req, res, next) =>

    Promise.resolve(
        fn(req, res, next)
    ).catch(next);

// Cookie Configuration

const cookieOptions = {

    httpOnly: true,

    sameSite: "strict",

    secure: process.env.NODE_ENV === "production",

    path: "/"

};

// Generate Authentication Token

function signIn(res, user) {

    const token = jwt.sign(

        { id: user.id },

        SECRET,

        {
            expiresIn: "1d",
            algorithm: "HS256"
        }

    );

    res.cookie("shop_token", token, {

        ...cookieOptions,

        maxAge: 86400000

    });
}

// Authentication Middleware

function auth(req, res, next) {

    try {

        req.user = jwt.verify(

            req.cookies.shop_token,

            SECRET,

            {
                algorithms: ["HS256"]
            }
        );

        next();

    } catch {

        res.status(401).json({
            message: "Please login first."
        });
    }
}

// GET All Products

app.get("/api/products", asyncRoute(async (req, res) => {

    const [rows] = await db.query(

        "SELECT * FROM products ORDER BY id"

    );

    res.json(rows);

}));

// GET Single Product

app.get("/api/products/:id", asyncRoute(async (req, res) => {

    const [rows] = await db.execute(

        "SELECT * FROM products WHERE id = ?",

        [req.params.id]

    );

    if (!rows.length) {

        return res.status(404).json({
            message: "Product not found."
        });
    }

    res.json(rows[0]);

}));

// User Registration

app.post("/api/register", asyncRoute(async (req, res) => {

    const { name, email, password } = req.body || {};

    if (

        typeof name !== "string" ||

        !name.trim() ||

        name.trim().length > 100 ||

        typeof email !== "string" ||

        email.length > 254 ||

        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||

        typeof password !== "string" ||

        password.length < 8 ||

        Buffer.byteLength(password, "utf8") > 72

    ) {

        return res.status(400).json({

            message:
                "Enter a valid name, email and password of at least 8 characters and at most 72 bytes."

        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const hash = await bcrypt.hash(password, 12);

    try {

        const [result] = await db.execute(

            `INSERT INTO users
            (name, email, password_hash)
            VALUES (?, ?, ?)`,

            [
                name.trim(),
                normalizedEmail,
                hash
            ]

        );

        signIn(res, {
            id: result.insertId
        });

        res.status(201).json({

            message: "Registration successful."

        });

    } catch (error) {

        if (error.code === "ER_DUP_ENTRY") {

            return res.status(409).json({

                message: "Email already registered."

            });
        }

        throw error;
    }

}));

// User Login

app.post("/api/login", asyncRoute(async (req, res) => {

    const { email, password } = req.body || {};

    if (

        typeof email !== "string" ||

        typeof password !== "string" ||

        Buffer.byteLength(password, "utf8") > 72

    ) {

        return res.status(400).json({

            message: "Invalid login details."

        });
    }

    const [rows] = await db.execute(

        "SELECT * FROM users WHERE email = ?",

        [email.trim().toLowerCase()]

    );

    if (

        !rows.length ||

        !(await bcrypt.compare(
            password,
            rows[0].password_hash
        ))

    ) {

        return res.status(401).json({

            message: "Invalid email or password."

        });
    }

    signIn(res, rows[0]);

    res.json({

        message: "Login successful."

    });

}));

// User Logout

app.post("/api/logout", (req, res) => {

    res.clearCookie(
        "shop_token",
        cookieOptions
    );

    res.json({

        message: "Logged out."

    });

});

// Retrieve User Profile

app.get("/api/me", auth, asyncRoute(async (req, res) => {

    const [rows] = await db.execute(

        "SELECT id, name, email FROM users WHERE id = ?",

        [req.user.id]

    );

    if (!rows.length) {

        return res.status(401).json({

            message: "Account not found."

        });
    }

    res.json(rows[0]);

}));

// Place Order

app.post("/api/orders", auth, asyncRoute(async (req, res) => {

    const { items, address } = req.body || {};

    if (

        !Array.isArray(items) ||

        !items.length ||

        items.length > 50 ||

        typeof address !== "string" ||

        address.trim().length < 10 ||

        address.trim().length > 500

    ) {

        return res.status(400).json({

            message: "Provide cart items and a complete delivery address."

        });
    }

    const quantities = new Map();

    for (const item of items) {

        if (

            !item ||

            !Number.isSafeInteger(item.productId) ||

            item.productId < 1 ||

            !Number.isSafeInteger(item.quantity) ||

            item.quantity < 1 ||

            item.quantity > 99

        ) {

            return res.status(400).json({

                message: "Invalid cart item."

            });
        }

        const qty = (

            quantities.get(item.productId) || 0

        ) + item.quantity;

        if (qty > 99) {

            return res.status(400).json({

                message: "Maximum quantity is 99 per product."

            });
        }

        quantities.set(
            item.productId,
            qty
        );
    }

    const connection = await db.getConnection();

    try {

        await connection.beginTransaction();

        let totalPaise = 0;

        const lines = [];

        for (
            const [id, qty] of
            [...quantities.entries()].sort((a, b) => a[0] - b[0])
        ) {

            const [rows] = await connection.execute(

                "SELECT * FROM products WHERE id = ? FOR UPDATE",

                [id]

            );

            if (!rows.length || rows[0].stock < qty) {

                const error = new Error(
                    "Product unavailable or insufficient stock."
                );

                error.status = 400;

                throw error;
            }

            const product = rows[0];

            totalPaise +=

                Math.round(Number(product.price) * 100) * qty;

            lines.push({
                product,
                qty
            });
        }

        const total = (totalPaise / 100).toFixed(2);

        // Insert Order

        const [order] = await connection.execute(

            `INSERT INTO orders
            (user_id, total, address)
            VALUES (?, ?, ?)`,

            [
                req.user.id,
                total,
                address.trim()
            ]

        );

        // Insert Order Items

        for (const { product, qty } of lines) {

            await connection.execute(

                `INSERT INTO order_items
                (order_id, product_id, product_name,
                quantity, unit_price)
                VALUES (?, ?, ?, ?, ?)`,

                [
                    order.insertId,
                    product.id,
                    product.name,
                    qty,
                    product.price
                ]

            );

            // Update Product Stock

            await connection.execute(

                "UPDATE products SET stock = stock - ? WHERE id = ?",

                [
                    qty,
                    product.id
                ]

            );
        }

        await connection.commit();

        res.status(201).json({

            message: "Order placed successfully.",

            orderId: order.insertId,

            total

        });

    } catch (error) {

        await connection.rollback();

        throw error;

    } finally {

        connection.release();
    }

}));

// Retrieve Order History

app.get("/api/orders", auth, asyncRoute(async (req, res) => {

    const [orders] = await db.execute(

        `SELECT id, total, address, status, created_at
        FROM orders
        WHERE user_id = ?
        ORDER BY id DESC`,

        [req.user.id]

    );

    const [items] = await db.execute(

        `SELECT oi.order_id,
                oi.product_name,
                oi.quantity,
                oi.unit_price
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        WHERE o.user_id = ?`,

        [req.user.id]

    );

    res.json(

        orders.map(order => ({

            ...order,

            items: items.filter(
                item => item.order_id === order.id
            )

        }))

    );

}));

// API Not Found

app.use("/api", (req, res) => {

    res.status(404).json({

        message: "API not found."

    });

});

// Error Handling

app.use((error, req, res, next) => {

    if (!error.status || error.status >= 500) {

        console.error(error);
    }

    res.status(error.status || 500).json({

        message:

            error.status && error.status < 500

                ? error.message

                : "Server error. Check the backend terminal."

    });

});

// Start Server

db.query("SELECT 1")

    .then(() => {

        app.listen(PORT, () => {

            console.log("MySQL connected successfully.");

            console.log(
                `ShopEasy running at http://localhost:${PORT}`
            );

        });

    })

    .catch(error => {

        console.error(
            "Database connection failed:",
            error.message
        );

        process.exit(1);

    });
