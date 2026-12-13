
// Global Variables

const $ = id => document.getElementById(id);

let products = [];
let cart = [];
let user = null;

const page = document.body.dataset.page;

try {
    const saved = JSON.parse(
        localStorage.getItem("shopeasy-cart") || "[]"
    );

    if (Array.isArray(saved)) {
        cart = saved.filter(item =>
            item &&
            Number.isSafeInteger(item.productId) &&
            item.productId > 0 &&
            Number.isSafeInteger(item.quantity) &&
            item.quantity > 0 &&
            item.quantity <= 99
        );
    }
} catch {
    cart = [];
}

// Currency Format

function money(value) {
    return Number(value).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR"
    });
}

// API Connection

async function api(url, method = "GET", data = {}) {

    const options = { method };

    if (method !== "GET") {

        options.headers = {
            "Content-Type": "application/json"
        };

        options.body = JSON.stringify(data);
    }

    const response = await fetch("/api" + url, options);

    const result = await response.json();

    if (!response.ok) {
        const error = new Error(result.message);
        error.status = response.status;
        throw error;
    }

    return result;
}

// Create HTML Elements

function element(tag, text, className) {

    const node = document.createElement(tag);

    if (text !== undefined) {
        node.textContent = text;
    }

    if (className) {
        node.className = className;
    }

    return node;
}

function button(text, action, className = "btn") {

    const node = element("button", text, className);

    node.type = "button";
    node.addEventListener("click", action);

    return node;
}

function link(text, href, className) {

    const node = element("a", text, className);

    node.href = href;

    return node;
}

// Common Navbar and Footer

function loadLayout() {

    $("header").innerHTML = `
        <nav class="navbar">

            <a href="/" class="logo">
                ShopEasy<span>.</span>
            </a>

            <div class="nav-links">

                <a href="/">Home</a>

                <a href="/products.html">Products</a>

                <a href="/cart.html">
                    Cart (<span id="cart-count">0</span>)
                </a>

                <a href="/login.html" id="account-link">
                    Login
                </a>

            </div>

        </nav>
    `;

    $("footer").textContent =
        "ShopEasy | CodeAlpha Full Stack Development Internship";

    updateCartCount();
}

// Retrieve Current User

async function loadUser() {

    try {

        user = await api("/me");

    } catch (error) {

        if (error.status !== 401) {
            throw error;
        }

        user = null;
    }

    $("account-link").textContent =
        user ? "My Account" : "Login";

    $("account-link").href =
        user ? "/account.html" : "/login.html";
}

// Shopping Cart Count

function updateCartCount() {

    $("cart-count").textContent = cart.reduce(
        (total, item) => total + item.quantity,
        0
    );
}

// Save Shopping Cart

function saveCart() {

    localStorage.setItem(
        "shopeasy-cart",
        JSON.stringify(cart)
    );

    updateCartCount();
}

// Add Product to Cart

function addToCart(product) {

    const existing = cart.find(
        item => item.productId === product.id
    );

    if ((existing?.quantity || 0) >= Math.min(product.stock, 99)) {

        alert("Insufficient stock.");

        return;
    }

    if (existing) {

        existing.quantity++;

    } else {

        cart.push({
            productId: product.id,
            quantity: 1
        });
    }

    saveCart();

    alert(product.name + " added to cart!");
}

// Display Products

function displayProducts() {

    const container = $("product-list");

    const search = $("search").value.toLowerCase();

    const category = $("category").value;

    const filtered = products.filter(product =>

        product.name.toLowerCase().includes(search) &&

        (!category || product.category === category)

    );

    container.replaceChildren();

    if (!filtered.length) {

        container.textContent = "No products found.";

        return;
    }

    filtered.forEach(product => {

        const card = element(
            "article",
            undefined,
            "product-card"
        );

        const url = "/product.html?id=" + product.id;

        const add = button(
            product.stock > 0 ? "Add to Cart" : "Out of Stock",
            () => addToCart(product)
        );

        add.disabled = product.stock <= 0;

        card.append(

            link(product.icon, url, "product-art"),

            element("p", product.category, "muted"),

            element("h3", product.name),

            element("p", money(product.price), "price"),

            element("p", product.stock + " in stock"),

            link("View Details", url, "btn secondary"),

            add
        );

        container.append(card);
    });
}

async function loadProducts() {

    products = await api("/products");

    $("search").addEventListener(
        "input",
        displayProducts
    );

    $("category").addEventListener(
        "change",
        displayProducts
    );

    displayProducts();
}

// Product Details Page

async function loadProductDetails() {

    const id = new URLSearchParams(
        window.location.search
    ).get("id");

    if (!id || !/^\d+$/.test(id)) {
        throw new Error("Product not found.");
    }

    const product = await api(
        "/products/" + encodeURIComponent(id)
    );

    const info = element(
        "div",
        undefined,
        "detail-info"
    );

    const add = button(
        product.stock > 0 ? "Add to Cart" : "Out of Stock",
        () => addToCart(product)
    );

    add.disabled = product.stock <= 0;

    info.append(

        element("h1", product.name),

        element("p", product.description),

        element("p", money(product.price), "price"),

        element("p", product.stock + " in stock"),

        add,

        link("View Cart", "/cart.html", "btn secondary")
    );

    $("product-detail").replaceChildren(

        element("div", product.icon, "product-art"),

        info
    );
}

// Change Quantity

function changeQuantity(id, amount) {

    const item = cart.find(
        item => item.productId === id
    );

    const product = products.find(
        product => product.id === id
    );

    if (!item || !product) return;

    if (
        amount > 0 &&
        item.quantity >= Math.min(product.stock, 99)
    ) {

        alert("Insufficient stock.");

        return;
    }

    item.quantity += amount;

    if (item.quantity <= 0) {

        cart = cart.filter(
            item => item.productId !== id
        );
    }

    saveCart();
    displayCart();
}

// Remove Cart Item

function removeItem(id) {

    cart = cart.filter(
        item => item.productId !== id
    );

    saveCart();
    displayCart();
}

// Display Shopping Cart

function displayCart() {

    const container = $("cart-list");

    container.replaceChildren();

    let total = 0;

    if (!cart.length) {

        container.append(

            element("p", "Your cart is empty."),

            link(
                "Continue Shopping",
                "/products.html",
                "btn"
            )
        );
    }

    cart.forEach(item => {

        const product = products.find(
            product => product.id === item.productId
        );

        const row = element(
            "div",
            undefined,
            "cart-row"
        );

        if (!product) {

            row.append(

                element("p", "Product unavailable."),

                button(
                    "Remove",
                    () => removeItem(item.productId),
                    "remove"
                )
            );

            container.append(row);

            return;
        }

        const subtotal = Number(product.price) * item.quantity;

        total += subtotal;

        const quantity = element(
            "div",
            undefined,
            "quantity"
        );

        quantity.append(

            button(
                "−",
                () => changeQuantity(product.id, -1),
                ""
            ),

            element("span", item.quantity),

            button(
                "+",
                () => changeQuantity(product.id, 1),
                ""
            )
        );

        row.append(

            element("span", product.icon, "cart-icon"),

            element("h3", product.name, "cart-info"),

            quantity,

            element("strong", money(subtotal)),

            button(
                "Remove",
                () => removeItem(product.id),
                "remove"
            )
        );

        container.append(row);
    });

    $("cart-total").textContent = money(total);
}

// Order Processing

async function loadCart() {

    products = await api("/products");

    displayCart();

    $("checkout-form").addEventListener(
        "submit",
        async event => {

            event.preventDefault();

            const status = $("checkout-status");

            if (!cart.length) {

                status.textContent = "Your cart is empty.";

                return;
            }

            if (!user) {

                alert("Please login first.");

                window.location.href = "/login.html";

                return;
            }

            const submit = event.target.querySelector(
                "button[type='submit']"
            );

            submit.disabled = true;

            try {

                const result = await api(
                    "/orders",
                    "POST",
                    {
                        items: cart,
                        address: $("address").value
                    }
                );

                cart = [];

                saveCart();

                alert(
                    "Order placed successfully! Order ID: " +
                    result.orderId
                );

                window.location.href = "/account.html";

            } catch (error) {

                status.textContent = error.message;

                status.className = "error";

                if (error.status === 401) {
                    window.location.href = "/login.html";
                }

            } finally {

                submit.disabled = false;
            }
        }
    );
}

// Login and Registration

function loadAuth(formId, endpoint) {

    const form = $(formId);

    form.addEventListener("submit", async event => {

        event.preventDefault();

        const data = Object.fromEntries(
            new FormData(form)
        );

        const submit = form.querySelector(
            "button[type='submit']"
        );

        submit.disabled = true;

        try {

            await api(endpoint, "POST", data);

            window.location.href = "/account.html";

        } catch (error) {

            $("auth-status").textContent = error.message;

            $("auth-status").className = "error";

        } finally {

            submit.disabled = false;
        }
    });
}

// User Account and Order History

async function loadAccount() {

    if (!user) {

        window.location.href = "/login.html";

        return;
    }

    $("welcome").textContent = "Welcome, " + user.name;

    $("profile-email").textContent = user.email;

    $("logout").addEventListener("click", async () => {

        try {

            await api("/logout", "POST");

            window.location.href = "/login.html";

        } catch (error) {

            $("profile-status").textContent = error.message;
        }
    });

    const orders = await api("/orders");

    $("orders").replaceChildren();

    if (!orders.length) {

        $("orders").textContent = "No orders yet.";

        return;
    }

    orders.forEach(order => {

        const card = element(
            "article",
            undefined,
            "order"
        );

        card.append(

            element("h3", "Order #" + order.id),

            element("p", "Status: " + order.status),

            element(
                "p",
                "Date: " +
                new Date(order.created_at).toLocaleString()
            )
        );

        order.items.forEach(item => {

            card.append(

                element(
                    "p",
                    item.product_name +
                    " × " +
                    item.quantity +
                    " — " +
                    money(Number(item.unit_price) * item.quantity)
                )
            );
        });

        card.append(

            element("strong", "Total: " + money(order.total)),

            element("p", "Address: " + order.address)
        );

        $("orders").append(card);
    });
}

// Initialize Current Page

async function start() {

    loadLayout();

    try {

        await loadUser();

        switch (page) {

            case "products":
                await loadProducts();
                break;

            case "product":
                await loadProductDetails();
                break;

            case "cart":
                await loadCart();
                break;

            case "login":
                loadAuth("login-form", "/login");
                break;

            case "register":
                loadAuth("register-form", "/register");
                break;

            case "account":
                await loadAccount();
                break;
        }

    } catch (error) {

        console.error(error);

        alert(error.message || "Something went wrong.");
    }
}

start();
