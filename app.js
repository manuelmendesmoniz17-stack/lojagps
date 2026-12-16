(function () {
    "use strict";

    const KEYS = {
        products: "gps_products",
        users: "gps_users",
        session: "gps_session",
        cart: "gps_cart",
        orders: "gps_orders",
        gallery: "gps_gallery",
        serviceOrders: "gps_service_orders"
    };

    const SERVICE_OPTIONS = {
        "gps-moto": { name: "GPS para moto", price: 35000 },
        "gps-carro-sem-escuta": { name: "GPS para carro sem escuta", price: 50000 },
        "gps-carro-com-escuta": { name: "GPS para carro com escuta", price: 60000 },
        "alarme-carro": { name: "Alarme para carro", price: 60000 },
        diagnostico: { name: "Diagnóstico automóvel", price: null }
    };

    const starterProducts = [
        { id: "tk-100", name: "GPS TK-100", description: "Rastreador GPS para veículos.", price: 22000, stock: 8, image: "Img/TK-100.jpg" },
        { id: "mini-gps", name: "Mini GPS", description: "Rastreador compacto para veículos.", price: 68000, stock: 5, image: "Img/mini.jpg" },
        { id: "coban", name: "Rastreador Coban", description: "Localização e monitoramento do veículo.", price: 45000, stock: 6, image: "Img/Coban.jpg" },
        { id: "alarme-milano", name: "Alarme Milano", description: "Sistema de alarme para segurança automóvel.", price: 25000, stock: 4, image: "Img/Alarme.jpg" }
    ];

    function read(key, fallback) {
        try {
            const value = localStorage.getItem(key);
            return value === null ? fallback : JSON.parse(value);
        } catch (error) {
            console.error("Não foi possível ler os dados da loja.", error);
            return fallback;
        }
    }

    function write(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error("Não foi possível guardar os dados da loja.", error);
            alert("Não foi possível guardar os dados. O armazenamento do navegador pode estar cheio.");
            return false;
        }
    }

    function initialize() {
        if (localStorage.getItem(KEYS.products) === null) write(KEYS.products, starterProducts);
        if (localStorage.getItem(KEYS.orders) === null) write(KEYS.orders, []);
        if (localStorage.getItem(KEYS.cart) === null) write(KEYS.cart, []);
        if (localStorage.getItem(KEYS.serviceOrders) === null) write(KEYS.serviceOrders, []);
        const users = read(KEYS.users, []);
        if (!users.some(function (user) { return user.role === "admin"; })) {
            users.push({
                nome: "Administrador",
                utilizador: "admin",
                email: "admin@loja.local",
                senha: "admin123",
                role: "admin"
            });
            write(KEYS.users, users);
        }
    }

    function escapeHTML(value) {
        return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
        });
    }

    function money(value) {
        return Number(value || 0).toLocaleString("pt-PT") + " Kz";
    }

    function getSession() {
        return read(KEYS.session, null);
    }

    function navigateToLogin() {
        const next = encodeURIComponent(window.location.pathname.split("/").pop() || "index.html");
        window.location.href = "Login.html?next=" + next;
    }

    function requireRole(role) {
        const session = getSession();
        if (!session) {
            navigateToLogin();
            return false;
        }
        if (role && session.role !== role) {
            alert("Não tem permissão para aceder a esta página.");
            window.location.href = session.role === "admin" ? "admin.html" : "index.html";
            return false;
        }
        return true;
    }

    function renderNavigation() {
        const nav = document.querySelector("[data-app-nav]");
        if (!nav) return;
        const session = getSession();
        nav.innerHTML = '<a class="brand" href="index.html"><span class="brand-mark">EM</span><span class="brand-copy"><strong>ENG. MONIZ</strong><small>SEGURANÇA ELECTRÓNICA</small></span></a>' +
            '<div class="nav-links"><a href="index.html">Início</a><a href="Produtos.html">Produtos</a><a href="Serviços.html">Serviços</a><a href="contactos.html">Contactos</a>' +
            (session && session.role === "admin" ? '<a href="admin.html">Painel admin</a><a href="admin.html#pos-app">Venda balcão</a>' : '<a href="Carrinho.html">Carrinho</a>') + '</div>' +
            '<div class="nav-account">' + (session ? '<span class="nav-user">Olá, ' + escapeHTML(session.nome) + '</span><button type="button" class="link-button" data-logout>Sair</button>' :
                '<a href="Login.html">Entrar</a><a class="nav-register" href="registo.html">Criar conta</a>') + '</div>';
        const logout = nav.querySelector("[data-logout]");
        if (logout) logout.addEventListener("click", function () {
            localStorage.removeItem(KEYS.session);
            window.location.href = "index.html";
        });
    }

    function productCard(product) {
        return '<article class="product-card">' +
            '<img src="' + escapeHTML(product.image) + '" alt="' + escapeHTML(product.name) + '">' +
            '<div class="product-info"><h3>' + escapeHTML(product.name) + '</h3>' +
            '<p>' + escapeHTML(product.description) + '</p><p class="product-price">' + money(product.price) + '</p>' +
            '<p class="stock-label">' + (Number(product.stock) > 0 ? "Disponível: " + Number(product.stock) : "Esgotado") + '</p>' +
            '<button type="button" data-add-cart="' + escapeHTML(product.id) + '" ' + (Number(product.stock) <= 0 ? "disabled" : "") + '>Adicionar ao carrinho</button></div></article>';
    }

    function renderProducts() {
        const container = document.getElementById("product-list");
        if (!container) return;
        const products = read(KEYS.products, []);
        container.innerHTML = products.length ? products.map(productCard).join("") : '<p>Ainda não existem produtos disponíveis.</p>';
        container.querySelectorAll("[data-add-cart]").forEach(function (button) {
            button.addEventListener("click", function () {
                if (!getSession()) {
                    alert("Para comprar, crie uma conta ou entre na sua conta.");
                    navigateToLogin();
                    return;
                }
                if (getSession().role !== "customer") {
                    alert("A conta de administrador não pode efectuar compras.");
                    return;
                }
                const cart = read(KEYS.cart, []);
                const id = button.getAttribute("data-add-cart");
                const item = cart.find(function (entry) { return entry.id === id; });
                if (item) item.quantity += 1;
                else cart.push({ id: id, quantity: 1 });
                if (write(KEYS.cart, cart)) {
                    alert("Produto adicionado ao carrinho.");
                    renderNavigation();
                }
            });
        });
    }

    function renderCart() {
        const container = document.getElementById("cart-content");
        if (!container) return;
        const cart = read(KEYS.cart, []);
        const products = read(KEYS.products, []);
        let total = 0;
        const rows = cart.map(function (item) {
            const product = products.find(function (entry) { return entry.id === item.id; });
            if (!product) return "";
            total += Number(product.price) * Number(item.quantity);
            return '<article class="cart-row"><img src="' + escapeHTML(product.image) + '" alt=""><div><h3>' + escapeHTML(product.name) + '</h3>' +
                '<p>' + Number(item.quantity) + ' × ' + money(product.price) + '</p></div><button type="button" class="button-secondary" data-remove="' + escapeHTML(product.id) + '">Remover</button></article>';
        }).filter(Boolean);
        container.innerHTML = rows.length ? rows.join("") + '<h2 class="cart-total">Total: ' + money(total) + '</h2>' :
            '<p>O seu carrinho está vazio.</p><a class="button-link" href="Produtos.html">Ver produtos</a>';
        container.querySelectorAll("[data-remove]").forEach(function (button) {
            button.addEventListener("click", function () {
                write(KEYS.cart, cart.filter(function (item) { return item.id !== button.getAttribute("data-remove"); }));
                renderCart();
            });
        });
        const checkout = document.getElementById("checkout-btn");
        if (checkout) checkout.disabled = !rows.length;
    }

    function showCheckoutForm() {
        if (!requireRole("customer")) return;
        const section = document.getElementById("checkout-section");
        const session = getSession();
        document.getElementById("checkout-customer").value = session.nome || "";
        section.hidden = false;
        document.getElementById("checkout-btn").hidden = true;
        updateCheckoutPaymentDetails();
        section.scrollIntoView({ behavior: "smooth", block: "start" });
        document.getElementById("checkout-customer").focus();
    }

    function updateCheckoutPaymentDetails() {
        const method = document.getElementById("checkout-payment").value;
        document.getElementById("checkout-payment-details").textContent = method === "iban" ?
            "Faça a transferência por IBAN para: 0040." :
            "Faça o pagamento por Express para: 942-666-339.";
    }

    function renderCustomerOrders() {
        const target = document.getElementById("customer-orders");
        if (!target) return;
        const session = getSession();
        const orders = read(KEYS.orders, []).filter(function (order) {
            return order.channel === "online" && order.username === session.utilizador;
        }).reverse();
        document.getElementById("order-status").hidden = !orders.length;
        target.innerHTML = orders.map(function (order) {
            const labels = {
                pending_review: "A validar",
                approved: "Validado — a preparar entrega",
                rejected: "Não validado"
            };
            const detail = order.status === "approved" ?
                "Pagamento confirmado. A equipa entrará em contacto para combinar a entrega." :
                order.status === "rejected" ?
                    "O pagamento não foi validado. Contacte a loja para esclarecer o pedido." :
                    "O seu pedido está a ser validado. Será notificado nesta página assim que a validação for concluída.";
            return '<article class="service-order-card"><p class="eyebrow">' + escapeHTML(order.id) + ' · ' +
                escapeHTML(labels[order.status] || "A validar") + '</p><p>Total: ' + money(order.total) +
                ' · Entrega: ' + escapeHTML(order.deliveryType === "home" ? "Ao domicílio" : "Levantamento na loja") +
                '</p><p>' + escapeHTML(detail) + '</p></article>';
        }).join("");
    }

    function submitCheckout(event) {
        event.preventDefault();
        const form = document.getElementById("checkout-form");
        const feedback = document.getElementById("checkout-feedback");
        const file = form.elements.proof.files[0];
        if (!file || !file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) {
            alert("Anexe um comprovativo em formato de imagem (PNG, JPG ou outro) até 2 MB.");
            form.elements.proof.focus();
            return;
        }
        if (form.elements.deliveryType.value === "home" && !form.elements.address.value.trim()) {
            alert("Indique o endereço ou localização para a entrega ao domicílio.");
            form.elements.address.focus();
            return;
        }
        const cart = read(KEYS.cart, []);
        const products = read(KEYS.products, []);
        if (!cart.length) {
            alert("O seu carrinho está vazio.");
            renderCart();
            return;
        }
        for (const item of cart) {
            const product = products.find(function (entry) { return entry.id === item.id; });
            if (!product || Number(product.stock) < Number(item.quantity)) {
                alert("Stock insuficiente para " + (product ? product.name : "um dos produtos") + ". Actualize o carrinho.");
                return;
            }
        }
        const reader = new FileReader();
        reader.onload = function () {
            if (typeof reader.result !== "string") {
                alert("Não foi possível ler o comprovativo.");
                return;
            }
            const total = cart.reduce(function (sum, item) {
                const product = products.find(function (entry) { return entry.id === item.id; });
                return sum + Number(product.price) * Number(item.quantity);
            }, 0);
            const session = getSession();
            const orders = read(KEYS.orders, []);
            const order = {
                id: "PED-" + Date.now(),
                customer: form.elements.customer.value.trim(),
                username: session.utilizador,
                phone: form.elements.phone.value.trim(),
                address: form.elements.address.value.trim(),
                deliveryType: form.elements.deliveryType.value,
                paymentMethod: form.elements.paymentMethod.value,
                proof: { name: file.name, type: file.type, data: reader.result },
                status: "pending_review",
                channel: "online",
                date: new Date().toISOString(),
                total: total,
                items: cart.map(function (item) { return Object.assign({}, item); })
            };
            cart.forEach(function (item) {
                const product = products.find(function (entry) { return entry.id === item.id; });
                product.stock = Number(product.stock) - Number(item.quantity);
            });
            if (!write(KEYS.orders, orders.concat(order))) return;
            if (!write(KEYS.products, products)) {
                write(KEYS.orders, orders);
                return;
            }
            if (!write(KEYS.cart, [])) {
                const restoredProducts = read(KEYS.products, []);
                cart.forEach(function (item) {
                    const product = restoredProducts.find(function (entry) { return entry.id === item.id; });
                    if (product) product.stock = Number(product.stock) + Number(item.quantity);
                });
                write(KEYS.products, restoredProducts);
                write(KEYS.orders, orders);
                return;
            }
            feedback.textContent = "Pedido " + order.id + " enviado. O seu pedido está a ser validado; será notificado nesta página assim que a validação for concluída.";
            form.reset();
            document.getElementById("checkout-section").hidden = true;
            renderCart();
            renderCustomerOrders();
        };
        reader.onerror = function () {
            console.error("Falha ao ler o comprovativo da encomenda.");
            alert("Não foi possível ler o comprovativo. Tente novamente.");
        };
        reader.readAsDataURL(file);
    }

    function updateProductOrder(id, status) {
        const orders = read(KEYS.orders, []);
        const order = orders.find(function (item) { return item.id === id && item.channel === "online"; });
        if (!order || order.status !== "pending_review") {
            alert("Esta encomenda já foi processada ou não existe.");
            return;
        }
        if (status === "approved" && !order.proof) {
            alert("Não é possível validar uma encomenda sem comprovativo.");
            return;
        }
        if (status === "rejected") {
            const products = read(KEYS.products, []);
            const previousProducts = JSON.stringify(products);
            (order.items || []).forEach(function (item) {
                const product = products.find(function (entry) { return entry.id === item.id; });
                if (product) product.stock = Number(product.stock) + Number(item.quantity);
            });
            if (!write(KEYS.products, products)) return;
            order.status = status;
            order.reviewedAt = new Date().toISOString();
            if (!write(KEYS.orders, orders)) {
                write(KEYS.products, JSON.parse(previousProducts));
                return;
            }
            renderProductOrders();
            renderSales();
            updateAdminMetrics();
            return;
        }
        order.status = status;
        order.reviewedAt = new Date().toISOString();
        if (write(KEYS.orders, orders)) {
            renderProductOrders();
            renderSales();
            updateAdminMetrics();
        }
    }

    function renderProductOrders() {
        const target = document.getElementById("product-orders");
        if (!target) return;
        const labels = { pending_review: "Pendente de validação", approved: "Validado", rejected: "Rejeitado" };
        const orders = read(KEYS.orders, []).filter(function (order) { return order.channel === "online"; }).reverse();
        if (!orders.length) {
            target.innerHTML = "<p>Ainda não há encomendas online.</p>";
            return;
        }
        target.innerHTML = orders.map(function (order) {
            const proof = order.proof ?
                '<a href="' + escapeHTML(order.proof.data) + '" target="_blank" rel="noopener">Ver comprovativo (' + escapeHTML(order.proof.name) + ')</a>' :
                "<span>Sem comprovativo</span>";
            const payment = order.paymentMethod === "iban" ? "IBAN 0040" : "Express 942-666-339";
            return '<article class="service-order-card"><p class="eyebrow">' + escapeHTML(order.id) + ' · ' +
                escapeHTML(labels[order.status] || "Pendente") + '</p><h3>' + escapeHTML(order.customer) + '</h3>' +
                '<p>Telefone: ' + escapeHTML(order.phone) + ' · Total: ' + money(order.total) + '</p>' +
                '<p>Entrega: ' + escapeHTML(order.deliveryType === "home" ? "Ao domicílio" : "Levantamento na loja") +
                (order.address ? " · " + escapeHTML(order.address) : "") + '</p><p>Pagamento: ' + payment + '</p><p>' + proof + '</p>' +
                (order.status === "pending_review" ?
                    '<button type="button" data-approve-product-order="' + escapeHTML(order.id) + '">Validar pagamento</button> ' +
                    '<button type="button" class="button-danger" data-reject-product-order="' + escapeHTML(order.id) + '">Rejeitar e repor stock</button>' : "") +
                '</article>';
        }).join("");
        target.querySelectorAll("[data-approve-product-order]").forEach(function (button) {
            button.addEventListener("click", function () {
                updateProductOrder(button.getAttribute("data-approve-product-order"), "approved");
            });
        });
        target.querySelectorAll("[data-reject-product-order]").forEach(function (button) {
            button.addEventListener("click", function () {
                if (confirm("Rejeitar o pagamento e repor os produtos em stock?")) {
                    updateProductOrder(button.getAttribute("data-reject-product-order"), "rejected");
                }
            });
        });
    }

    function login() {
        const form = document.getElementById("login-form");
        if (!form) return;
        form.addEventListener("submit", function (event) {
            event.preventDefault();
            const identity = form.elements.utilizador.value.trim().toLowerCase();
            const password = form.elements.senha.value;
            const user = read(KEYS.users, []).find(function (entry) {
                return (entry.utilizador.toLowerCase() === identity || entry.email.toLowerCase() === identity) && entry.senha === password;
            });
            if (!user) {
                alert("Utilizador/e-mail ou palavra-passe incorrectos.");
                return;
            }
            write(KEYS.session, { nome: user.nome, utilizador: user.utilizador, role: user.role || "customer" });
            const requested = new URLSearchParams(window.location.search).get("next");
            window.location.href = user.role === "admin" ? "admin.html" : (requested === "Carrinho.html" ? "Carrinho.html" : "Produtos.html");
        });
    }

    function register() {
        const form = document.getElementById("register-form");
        if (!form) return;
        form.addEventListener("submit", function (event) {
            event.preventDefault();
            const values = {
                nome: form.elements.nome.value.trim(),
                utilizador: form.elements.utilizador.value.trim(),
                email: form.elements.email.value.trim().toLowerCase(),
                senha: form.elements.senha.value
            };
            if (values.senha !== form.elements.confirmar.value) {
                alert("As palavras-passe não coincidem.");
                form.elements.confirmar.focus();
                return;
            }
            const users = read(KEYS.users, []);
            if (users.some(function (user) {
                return user.utilizador.toLowerCase() === values.utilizador.toLowerCase() || user.email.toLowerCase() === values.email;
            })) {
                alert("Este nome de utilizador ou e-mail já está registado.");
                return;
            }
            users.push(Object.assign(values, { role: "customer" }));
            if (write(KEYS.users, users)) {
                alert("Conta de cliente criada. Já pode iniciar sessão.");
                window.location.href = "Login.html";
            }
        });
    }

    function renderAdmin() {
        if (!document.getElementById("admin-app") || !requireRole("admin")) return;
        const products = read(KEYS.products, []);
        const orders = read(KEYS.orders, []);
        const today = new Date().toISOString().slice(0, 10);
        const todayOrders = orders.filter(function (order) { return order.date.slice(0, 10) === today; });
        document.getElementById("metric-products").textContent = products.length;
        document.getElementById("metric-stock").textContent = products.reduce(function (sum, item) { return sum + Number(item.stock || 0); }, 0);
        document.getElementById("metric-orders").textContent = todayOrders.length;
        document.getElementById("metric-sales").textContent = money(todayOrders.reduce(function (sum, order) {
            return sum + (order.channel === "online" && order.status !== "approved" ? 0 : Number(order.total));
        }, 0));
        renderGalleryOptions();
        renderAdminProducts();
        renderSales();
        renderServiceOrders();
        renderProductOrders();
        bindPointOfSale();
        bindProductForm();
        bindGalleryUpload();
        document.getElementById("cancel-edit").addEventListener("click", resetProductForm);
    }

    function renderGalleryOptions(selected) {
        const select = document.getElementById("product-image");
        if (!select) return;
        const defaults = starterProducts.map(function (product) { return product.image; });
        const gallery = read(KEYS.gallery, []);
        const images = Array.from(new Set(defaults.concat(gallery.map(function (item) { return item.data; }))));
        select.innerHTML = images.map(function (image, index) {
            const label = image.startsWith("data:") ? (gallery.find(function (item) { return item.data === image; }) || {}).name || "Imagem carregada " + (index + 1) : image.split("/").pop();
            return '<option value="' + escapeHTML(image) + '">' + escapeHTML(label) + '</option>';
        }).join("");
        if (selected) select.value = selected;
    }

    function renderAdminProducts() {
        const target = document.getElementById("admin-products");
        const products = read(KEYS.products, []);
        target.innerHTML = products.length ? products.map(function (product) {
            return '<tr><td><img class="table-thumb" src="' + escapeHTML(product.image) + '" alt=""></td><td>' + escapeHTML(product.name) +
                '</td><td>' + money(product.price) + '</td><td>' + Number(product.stock) + '</td><td>' +
                '<button type="button" data-edit="' + escapeHTML(product.id) + '">Editar</button> ' +
                '<button type="button" class="button-danger" data-delete="' + escapeHTML(product.id) + '">Apagar</button></td></tr>';
        }).join("") : '<tr><td colspan="5">Ainda não há produtos.</td></tr>';
        target.querySelectorAll("[data-edit]").forEach(function (button) {
            button.addEventListener("click", function () { editProduct(button.getAttribute("data-edit")); });
        });
        target.querySelectorAll("[data-delete]").forEach(function (button) {
            button.addEventListener("click", function () { deleteProduct(button.getAttribute("data-delete")); });
        });
    }

    function bindProductForm() {
        const form = document.getElementById("product-form");
        form.addEventListener("submit", function (event) {
            event.preventDefault();
            const products = read(KEYS.products, []);
            const id = form.elements.productId.value;
            const existing = products.find(function (item) { return item.id === id; });
            const product = {
                id: id || "produto-" + Date.now(),
                name: form.elements.name.value.trim(),
                description: form.elements.description.value.trim(),
                price: Number(form.elements.price.value),
                stock: Number(form.elements.stock.value),
                image: form.elements.image.value
            };
            const index = products.findIndex(function (item) { return item.id === id; });
            if (index >= 0) products[index] = product;
            else products.push(product);
            if (write(KEYS.products, products)) {
                resetProductForm();
                renderAdminProducts();
                renderPosProducts();
                alert(existing ? "Produto actualizado." : "Produto adicionado.");
            }
        });
    }

    function editProduct(id) {
        const product = read(KEYS.products, []).find(function (item) { return item.id === id; });
        if (!product) return;
        const form = document.getElementById("product-form");
        form.elements.productId.value = product.id;
        form.elements.name.value = product.name;
        form.elements.description.value = product.description;
        form.elements.price.value = product.price;
        form.elements.stock.value = product.stock;
        renderGalleryOptions(product.image);
        document.getElementById("form-title").textContent = "Editar produto";
        document.getElementById("cancel-edit").hidden = false;
        form.scrollIntoView({ behavior: "smooth" });
    }

    function resetProductForm() {
        const form = document.getElementById("product-form");
        form.reset();
        form.elements.productId.value = "";
        document.getElementById("form-title").textContent = "Adicionar produto";
        document.getElementById("cancel-edit").hidden = true;
        renderGalleryOptions();
    }

    function deleteProduct(id) {
        if (!confirm("Tem a certeza de que pretende apagar este produto?")) return;
        const products = read(KEYS.products, []).filter(function (item) { return item.id !== id; });
        if (write(KEYS.products, products)) {
            renderAdminProducts();
            renderPosProducts();
        }
    }

    function bindGalleryUpload() {
        document.getElementById("gallery-files").addEventListener("change", function (event) {
            const files = Array.from(event.target.files || []);
            const gallery = read(KEYS.gallery, []);
            const supported = files.filter(function (file) { return file.type.startsWith("image/"); });
            if (supported.length !== files.length) alert("Alguns ficheiros não eram imagens e foram ignorados.");
            Promise.all(supported.map(function (file) {
                return new Promise(function (resolve, reject) {
                    const reader = new FileReader();
                    reader.onload = function () { resolve({ name: file.name, data: reader.result }); };
                    reader.onerror = function () { reject(new Error("Falha ao ler " + file.name)); };
                    reader.readAsDataURL(file);
                });
            })).then(function (images) {
                const next = gallery.concat(images);
                if (write(KEYS.gallery, next)) {
                    renderGalleryOptions();
                    alert(images.length + " imagem(ns) adicionada(s) à galeria.");
                }
            }).catch(function (error) {
                console.error("Falha ao carregar imagens da galeria.", error);
                alert("Não foi possível carregar uma ou mais imagens.");
            }).finally(function () { event.target.value = ""; });
        });
    }

    function renderSales() {
        const target = document.getElementById("daily-sales");
        const orders = read(KEYS.orders, []);
        const totals = {};
        const sales = orders.filter(function (order) {
            return order.channel !== "online" || order.status === "approved";
        });
        sales.forEach(function (order) {
            const day = order.date.slice(0, 10);
            totals[day] = (totals[day] || 0) + Number(order.total);
        });
        const days = Object.keys(totals).sort().reverse().slice(0, 14);
        target.innerHTML = days.length ? days.map(function (day) {
            return '<tr><td>' + new Date(day + "T00:00:00").toLocaleDateString("pt-PT") + '</td><td>' +
                sales.filter(function (order) { return order.date.slice(0, 10) === day; }).length +
                '</td><td>' + money(totals[day]) + '</td></tr>';
        }).join("") : '<tr><td colspan="3">Ainda não há vendas registadas.</td></tr>';
        const recent = document.getElementById("recent-orders");
        recent.innerHTML = orders.length ? orders.slice().reverse().slice(0, 10).map(function (order) {
            return '<tr><td>' + escapeHTML(order.id) + '</td><td>' + escapeHTML(order.customer) + '</td><td>' +
                new Date(order.date).toLocaleString("pt-PT") + '</td><td>' + money(order.total) + '</td><td>' +
                (order.channel === "presencial" ? "Presencial" : "Online") + '</td><td>' +
                (order.channel === "presencial" ? '<button type="button" data-print-order="' + escapeHTML(order.id) + '">Imprimir factura</button>' : "—") +
                '</td></tr>';
        }).join("") : '<tr><td colspan="6">Ainda não há encomendas.</td></tr>';
        recent.querySelectorAll("[data-print-order]").forEach(function (button) {
            button.addEventListener("click", function () { printInvoice(button.getAttribute("data-print-order")); });
        });
    }

    function renderServiceOrders() {
        const target = document.getElementById("service-orders");
        if (!target) return;
        const orders = read(KEYS.serviceOrders, []).slice().reverse();
        if (!orders.length) {
            target.innerHTML = "<p>Ainda não há pedidos de serviço.</p>";
            return;
        }
        target.innerHTML = orders.map(function (order) {
            const statusLabels = {
                pending_review: "Pendente de verificação",
                awaiting_quote: "A aguardar orçamento",
                approved: "Aprovado",
                rejected: "Rejeitado"
            };
            const canApprove = order.status === "pending_review" && order.proof;
            const proofLink = order.proof ?
                '<a href="' + escapeHTML(order.proof.data) + '" target="_blank" rel="noopener">Ver comprovativo (' + escapeHTML(order.proof.name) + ')</a>' :
                "<span>Sem comprovativo</span>";
            const displacement = order.displacement ? "<p>Deslocação: a combinar</p>" : "";
            return '<article class="service-order-card"><div><p class="eyebrow">' + escapeHTML(order.id) + ' · ' +
                escapeHTML(statusLabels[order.status] || "Pendente") + '</p><h3>' + escapeHTML(order.serviceName) + '</h3>' +
                '<p>Cliente: ' + escapeHTML(order.customer) + ' · Telefone: ' + escapeHTML(order.phone) + '</p>' +
                '<p>Viatura: ' + escapeHTML(order.vehicle) + ' · Local: ' + escapeHTML(order.location || "Não indicado") + '</p>' +
                '<p>Data preferida: ' + escapeHTML(order.preferredDate || "A combinar") + ' · Valor: ' +
                (order.amountDue ? money(order.amountDue) : "A orçamentar") + '</p>' +
                displacement + (order.notes ? '<p>Observações: ' + escapeHTML(order.notes) + '</p>' :
                "") + '<p>' + proofLink + '</p>' +
                (canApprove ? '<button type="button" data-approve-service="' + escapeHTML(order.id) + '">Confirmar pagamento e aprovar</button> ' : "") +
                (order.status === "pending_review" || order.status === "awaiting_quote" ?
                    '<button type="button" class="button-danger" data-reject-service="' + escapeHTML(order.id) + '">Rejeitar pedido</button>' : "") +
                '</div></article>';
        }).join("");
        target.querySelectorAll("[data-approve-service]").forEach(function (button) {
            button.addEventListener("click", function () { updateServiceOrder(button.getAttribute("data-approve-service"), "approved"); });
        });
        target.querySelectorAll("[data-reject-service]").forEach(function (button) {
            button.addEventListener("click", function () {
                if (confirm("Tem a certeza de que pretende rejeitar este pedido?")) {
                    updateServiceOrder(button.getAttribute("data-reject-service"), "rejected");
                }
            });
        });
    }

    function updateServiceOrder(id, status) {
        const orders = read(KEYS.serviceOrders, []);
        const order = orders.find(function (item) { return item.id === id; });
        if (!order) {
            alert("Não foi possível encontrar este pedido.");
            return;
        }
        if (status === "approved" && (!order.proof || order.status !== "pending_review")) {
            alert("Só é possível aprovar um pedido com comprovativo pendente de verificação.");
            return;
        }
        order.status = status;
        order.reviewedAt = new Date().toISOString();
        if (write(KEYS.serviceOrders, orders)) renderServiceOrders();
    }

    function bindServiceOrderForm() {
        const form = document.getElementById("service-order-form");
        if (!form) return;
        const serviceSelect = form.elements.serviceType;
        const proofInput = form.elements.proof;
        const total = document.getElementById("service-total");
        const hint = document.getElementById("service-payment-hint");
        function updateServicePrice() {
            const service = SERVICE_OPTIONS[serviceSelect.value];
            if (!service) {
                proofInput.required = false;
                hint.textContent = "Seleccione o serviço para consultar o valor e os dados de pagamento.";
                total.textContent = "Seleccione um serviço para ver o valor.";
                return;
            }
            const isQuoted = service.price === null;
            proofInput.required = !isQuoted;
            hint.textContent = isQuoted ?
                "O preço do diagnóstico e a deslocação são confirmados pela equipa. Aguarde o orçamento antes de pagar; comprovativo opcional nesta fase." :
                "Transfira " + money(service.price) + " por Express para 942 666 339 e anexe o comprovativo em PDF ou imagem até 2 MB.";
            total.textContent = service.price === null ? "Valor: a confirmar após avaliação." : "Total: " + money(service.price);
            if (form.elements.displacement.checked) total.textContent += " + deslocação a combinar";
        }
        serviceSelect.addEventListener("change", updateServicePrice);
        form.elements.displacement.addEventListener("change", updateServicePrice);
        form.addEventListener("submit", function (event) {
            event.preventDefault();
            const service = SERVICE_OPTIONS[serviceSelect.value];
            const feedback = document.getElementById("service-order-feedback");
            if (!service) {
                alert("Seleccione um serviço.");
                return;
            }
            const file = proofInput.files[0];
            const validTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
            if (file && (!validTypes.includes(file.type) || file.size > 2 * 1024 * 1024)) {
                alert("O comprovativo deve ser PDF, JPG, PNG ou WEBP e ter no máximo 2 MB.");
                return;
            }
            if (proofInput.required && !file) {
                alert("Anexe o comprovativo de pagamento para continuar.");
                proofInput.focus();
                return;
            }
            function saveOrder(proof) {
                const orders = read(KEYS.serviceOrders, []);
                const order = {
                    id: "SRV-" + Date.now(),
                    serviceType: serviceSelect.value,
                    serviceName: service.name,
                    customer: form.elements.customer.value.trim(),
                    phone: form.elements.phone.value.trim(),
                    vehicle: form.elements.vehicle.value.trim(),
                    preferredDate: form.elements.preferredDate.value,
                    location: form.elements.location.value.trim(),
                    displacement: form.elements.displacement.checked,
                    notes: form.elements.notes.value.trim(),
                    amountDue: service.price,
                    proof: proof,
                    status: proof ? "pending_review" : "awaiting_quote",
                    createdAt: new Date().toISOString()
                };
                if (write(KEYS.serviceOrders, orders.concat(order))) {
                    feedback.textContent = "Pedido " + order.id + " enviado. " +
                        (proof ? "Aguarde a verificação do pagamento antes de receber o serviço." :
                            "A equipa entrará em contacto para confirmar o orçamento.");
                    form.reset();
                    updateServicePrice();
                }
            }
            if (!file) {
                saveOrder(null);
                return;
            }
            const reader = new FileReader();
            reader.onload = function () {
                if (typeof reader.result !== "string") {
                    alert("Não foi possível ler o comprovativo.");
                    return;
                }
                saveOrder({ name: file.name, type: file.type, data: reader.result });
            };
            reader.onerror = function () {
                console.error("Falha ao ler o comprovativo do pedido.");
                alert("Não foi possível ler o comprovativo. Tente novamente.");
            };
            reader.readAsDataURL(file);
        });
        updateServicePrice();
    }

    function renderPosProducts(selected) {
        const select = document.getElementById("pos-item");
        if (!select) return;
        const products = read(KEYS.products, []);
        const productOptions = products.map(function (product) {
            return '<option value="product:' + escapeHTML(product.id) + '" ' + (Number(product.stock) < 1 ? "disabled" : "") + '>' +
                escapeHTML(product.name) + " — " + money(product.price) + " (stock: " + Number(product.stock) + ")</option>";
        }).join("");
        const serviceOptions = Object.keys(SERVICE_OPTIONS).map(function (id) {
            const service = SERVICE_OPTIONS[id];
            const price = service.price === null ? "preço a indicar" : money(service.price);
            return '<option value="service:' + escapeHTML(id) + '">' + escapeHTML(service.name) + " — " + price + '</option>';
        }).join("");
        select.innerHTML = '<option value="">Seleccione um produto ou serviço</option><optgroup label="Produtos">' +
            productOptions + '</optgroup><optgroup label="Serviços">' + serviceOptions + '</optgroup>';
        if (selected) select.value = selected;
    }

    function bindPointOfSale() {
        const form = document.getElementById("pos-form");
        if (!form) return;
        renderPosProducts();
        const cart = [];
        const itemsTarget = document.getElementById("pos-items");
        const itemSelect = form.elements.itemId;
        const customPriceField = document.getElementById("pos-custom-price-field");
        const customPriceInput = form.elements.customPrice;
        const total = document.getElementById("pos-total");
        const feedback = document.getElementById("pos-feedback");
        function cartTotal() {
            return cart.reduce(function (sum, item) { return sum + item.price * item.quantity; }, 0);
        }
        function renderPosCart() {
            itemsTarget.innerHTML = cart.length ? cart.map(function (item, index) {
                return '<tr><td>' + (item.type === "product" ? "Produto" : "Serviço") + '</td><td>' +
                    escapeHTML(item.name) + '</td><td>' + item.quantity + '</td><td>' + money(item.price) +
                    '</td><td>' + money(item.price * item.quantity) + '</td><td><button type="button" class="button-secondary" data-pos-remove="' +
                    index + '">Remover</button></td></tr>';
            }).join("") : '<tr><td colspan="6">Ainda não foram adicionados artigos.</td></tr>';
            itemsTarget.querySelectorAll("[data-pos-remove]").forEach(function (button) {
                button.addEventListener("click", function () {
                    cart.splice(Number(button.getAttribute("data-pos-remove")), 1);
                    renderPosCart();
                });
            });
            const amount = cartTotal();
            const received = Number(form.elements.payment.value);
            total.textContent = cart.length ? "Total: " + money(amount) +
                (received >= amount ? " · Troco: " + money(received - amount) : "") :
                "Adicione produtos ou serviços à venda.";
        }
        function updatePosTotal() {
            renderPosCart();
        }
        function updateSelectedItem() {
            const isDiagnostic = itemSelect.value === "service:diagnostico";
            customPriceField.hidden = !isDiagnostic;
            customPriceInput.required = isDiagnostic;
            updatePosTotal();
        }
        itemSelect.addEventListener("change", updateSelectedItem);
        form.elements.quantity.addEventListener("input", updatePosTotal);
        form.elements.payment.addEventListener("input", updatePosTotal);
        customPriceInput.addEventListener("input", updatePosTotal);
        document.getElementById("pos-add-item").addEventListener("click", function () {
            const selectedValue = itemSelect.value;
            const quantity = Number(form.elements.quantity.value);
            if (!selectedValue || !Number.isInteger(quantity) || quantity < 1) {
                alert("Seleccione um artigo e uma quantidade válida.");
                return;
            }
            const isProduct = selectedValue.indexOf("product:") === 0;
            const itemId = selectedValue.slice(selectedValue.indexOf(":") + 1);
            let item;
            if (isProduct) {
                const product = read(KEYS.products, []).find(function (entry) { return entry.id === itemId; });
                if (!product) {
                    alert("Não foi possível encontrar este produto.");
                    return;
                }
                const alreadyAdded = cart.filter(function (entry) {
                    return entry.type === "product" && entry.id === product.id;
                }).reduce(function (sum, entry) { return sum + entry.quantity; }, 0);
                if (Number(product.stock) < alreadyAdded + quantity) {
                    alert("Stock insuficiente para " + product.name + ". Disponível: " +
                        Math.max(0, Number(product.stock) - alreadyAdded) + ".");
                    return;
                }
                item = { type: "product", id: product.id, name: product.name, price: Number(product.price), quantity: quantity };
            } else {
                const service = SERVICE_OPTIONS[itemId];
                if (!service) {
                    alert("Seleccione um serviço válido.");
                    return;
                }
                const price = service.price === null ? Number(customPriceInput.value) : service.price;
                if (!Number.isFinite(price) || price <= 0) {
                    alert("Indique um preço válido para o diagnóstico combinado com o cliente.");
                    customPriceInput.focus();
                    return;
                }
                item = { type: "service", id: itemId, name: service.name, price: price, quantity: quantity };
            }
            cart.push(item);
            itemSelect.value = "";
            form.elements.quantity.value = "1";
            customPriceInput.value = "";
            customPriceField.hidden = true;
            customPriceInput.required = false;
            feedback.textContent = "";
            renderPosCart();
        });
        form.addEventListener("submit", function (event) {
            event.preventDefault();
            if (!cart.length) {
                alert("Adicione pelo menos um produto ou serviço à venda.");
                return;
            }
            const products = read(KEYS.products, []);
            const received = Number(form.elements.payment.value);
            const amount = cartTotal();
            if (!Number.isFinite(received) || received < amount) {
                alert("O valor recebido é inferior ao total de " + money(amount) + ".");
                return;
            }
            const productQuantities = {};
            cart.forEach(function (item) {
                if (item.type === "product") {
                    productQuantities[item.id] = (productQuantities[item.id] || 0) + item.quantity;
                }
            });
            for (const productId of Object.keys(productQuantities)) {
                const product = products.find(function (item) { return item.id === productId; });
                if (!product || Number(product.stock) < productQuantities[productId]) {
                    alert("O stock de um ou mais produtos mudou. Revise os artigos da venda.");
                    return;
                }
            }
            const order = {
                id: "BAL-" + Date.now(),
                customer: form.elements.customer.value.trim(),
                phone: form.elements.phone.value.trim(),
                date: new Date().toISOString(),
                total: amount,
                paymentReceived: received,
                change: received - amount,
                paymentMethod: "Dinheiro",
                channel: "presencial",
                status: "pago",
                items: cart.map(function (item) { return Object.assign({}, item); })
            };
            Object.keys(productQuantities).forEach(function (productId) {
                const product = products.find(function (item) { return item.id === productId; });
                product.stock = Number(product.stock) - productQuantities[productId];
            });
            const orders = read(KEYS.orders, []);
            if (!write(KEYS.products, products)) return;
            if (!write(KEYS.orders, orders.concat(order))) {
                product.stock = Number(product.stock) + quantity;
                write(KEYS.products, products);
                return;
            }
            feedback.textContent = "Venda " + order.id + " registada. Troco: " + money(order.change) + ". Pode imprimir a factura na lista abaixo.";
            form.reset();
            form.elements.quantity.value = "1";
            cart.length = 0;
            customPriceField.hidden = true;
            customPriceInput.required = false;
            renderPosCart();
            renderPosProducts();
            renderAdminProducts();
            renderSales();
            updateAdminMetrics();
        });
    }

    function updateAdminMetrics() {
        const products = read(KEYS.products, []);
        const orders = read(KEYS.orders, []);
        const today = new Date().toISOString().slice(0, 10);
        const todayOrders = orders.filter(function (order) { return order.date.slice(0, 10) === today; });
        document.getElementById("metric-products").textContent = products.length;
        document.getElementById("metric-stock").textContent = products.reduce(function (sum, item) { return sum + Number(item.stock || 0); }, 0);
        document.getElementById("metric-orders").textContent = todayOrders.length;
        document.getElementById("metric-sales").textContent = money(todayOrders.reduce(function (sum, order) {
            return sum + (order.channel === "online" && order.status !== "approved" ? 0 : Number(order.total));
        }, 0));
    }

    function printInvoice(id) {
        const order = read(KEYS.orders, []).find(function (item) { return item.id === id; });
        if (!order) {
            alert("Não foi possível encontrar esta venda.");
            return;
        }
        const printWindow = window.open("", "_blank", "width=720,height=800");
        if (!printWindow) {
            alert("Permita janelas pop-up para imprimir a factura.");
            return;
        }
        const items = (order.items || []).map(function (item) {
            const name = item.name || (read(KEYS.products, []).find(function (product) { return product.id === item.id; }) || {}).name || "Produto";
            return "<tr><td>" + escapeHTML(name) + "</td><td>" + Number(item.quantity) + "</td><td>" +
                money(item.price || 0) + "</td><td>" + money(Number(item.price || 0) * Number(item.quantity)) + "</td></tr>";
        }).join("");
        printWindow.document.write('<!doctype html><html lang="pt"><head><meta charset="utf-8"><title>Factura ' +
            escapeHTML(order.id) + '</title><style>body{font:15px Arial,sans-serif;max-width:760px;margin:40px auto;color:#172033}h1{color:#1457a6}table{width:100%;border-collapse:collapse;margin:24px 0}th,td{text-align:left;padding:10px;border-bottom:1px solid #ccd3de}.total{text-align:right;font-size:1.2em;font-weight:bold}.note{font-size:12px;color:#596579}@media print{button{display:none}}</style></head><body>' +
            '<h1>Factura / recibo de venda</h1><p><strong>Segurança Eletrónica</strong></p><p>Referência: ' +
            escapeHTML(order.id) + '<br>Data: ' + escapeHTML(new Date(order.date).toLocaleString("pt-PT")) +
            '<br>Cliente: ' + escapeHTML(order.customer) + '<br>Telefone: ' + escapeHTML(order.phone || "—") +
            '</p><table><thead><tr><th>Produto</th><th>Qtd.</th><th>Preço unitário</th><th>Subtotal</th></tr></thead><tbody>' +
            items + '</tbody></table><p class="total">Total: ' + money(order.total) + '</p><p>Pagamento: Dinheiro · Recebido: ' +
            money(order.paymentReceived || order.total) + ' · Troco: ' + money(order.change || 0) +
            '</p><p class="note">Documento simplificado de venda. Confirme com a contabilidade os requisitos de factura fiscal aplicáveis.</p><button onclick="window.print()">Imprimir</button></body></html>');
        printWindow.document.close();
    }

    initialize();
    document.addEventListener("DOMContentLoaded", function () {
        renderNavigation();
        login();
        register();
        bindServiceOrderForm();
        renderProducts();
        window.addEventListener("storage", function (event) {
            if (event.key === KEYS.orders && document.getElementById("customer-orders")) renderCustomerOrders();
        });
        if (document.getElementById("cart-content")) {
            if (requireRole("customer")) {
                renderCart();
                renderCustomerOrders();
                document.getElementById("checkout-btn").addEventListener("click", showCheckoutForm);
                document.getElementById("checkout-payment").addEventListener("change", updateCheckoutPaymentDetails);
                document.getElementById("checkout-delivery").addEventListener("change", function (event) {
                    const address = document.getElementById("checkout-address");
                    address.required = event.target.value === "home";
                });
                document.getElementById("checkout-form").addEventListener("submit", submitCheckout);
            }
        }
        renderAdmin();
    });
}());
