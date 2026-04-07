// script.js - Complete modular, production-ready Vanilla JS
// Senior Developer: Built as a complete Coconut & Oil Shop Billing System
// Features: All requested + bonus (stock tracking, auto-search, charts, shortcuts)

let currentCart = [];
let currentBillData = null;
let chartInstance = null;

// Storage keys
const STORAGE = {
    PRODUCTS: 'coco_products',
    TRANSACTIONS: 'coco_transactions',
    SHOP: 'coco_shop'
};

// Default shop
const DEFAULT_SHOP = {
    name: "CocoFresh Coconut Shop",
    address: "123 Coconut Street, Coimbatore, Tamil Nadu",
    phone: "9876543210"
};

// Default products (bonus: stock included)
const DEFAULT_PRODUCTS = [
    { id: 1, name: "Coconut", unit: "pcs", price: 28, stock: 500 },
    { id: 2, name: "Coconut Oil 1L", unit: "bottle", price: 185, stock: 120 },
    { id: 3, name: "Coconut Oil 500ml", unit: "bottle", price: 98, stock: 200 },
    { id: 4, name: "Coconut Oil 250ml", unit: "bottle", price: 52, stock: 300 }
];

// ============== STORAGE HELPERS ==============
function loadStorage(key, defaultValue) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : defaultValue;
    } catch (e) {
        console.error("Storage load error:", e);
        return defaultValue;
    }
}

function saveStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
        console.error("Storage save error:", e);
    }
}

// ============== SHOP MANAGEMENT ==============
function loadShopDetails() {
    return loadStorage(STORAGE.SHOP, DEFAULT_SHOP);
}

function saveShopDetails() {
    const shop = {
        name: document.getElementById('shop-name').value.trim() || DEFAULT_SHOP.name,
        address: document.getElementById('shop-address').value.trim() || DEFAULT_SHOP.address,
        phone: document.getElementById('shop-phone').value.trim() || DEFAULT_SHOP.phone
    };
    saveStorage(STORAGE.SHOP, shop);
    renderShopHeader();
    closeShopModal();
    alert("✅ Shop details updated!");
}

function renderShopHeader() {
    const shop = loadShopDetails();
    document.getElementById('shop-name-display').textContent = shop.name;
    document.getElementById('shop-address-display').innerHTML = `${shop.address} • <strong>${shop.phone}</strong>`;
}

// ============== PRODUCT MANAGEMENT ==============
function loadProducts() {
    let products = loadStorage(STORAGE.PRODUCTS, DEFAULT_PRODUCTS);
    // Ensure all have stock field (migration safety)
    products = products.map(p => ({ ...p, stock: p.stock !== undefined ? p.stock : 100 }));
    return products;
}

function saveProducts(products) {
    saveStorage(STORAGE.PRODUCTS, products);
}

function renderProducts() {
    const products = loadProducts();
    const tbody = document.getElementById('product-body');
    tbody.innerHTML = '';

    products.forEach(product => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${product.name}</strong></td>
            <td>${product.unit}</td>
            <td>₹${product.price}</td>
            <td><span class="stock-badge ${product.stock < 20 ? 'low' : ''}">${product.stock}</span></td>
            <td>
                <button onclick="editProduct(${product.id})" class="btn-secondary" style="padding:4px 10px;font-size:0.8rem;">Edit</button>
                <button onclick="deleteProduct(${product.id})" class="btn-danger" style="padding:4px 10px;font-size:0.8rem;">Delete</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function showAddProductModal() {
    document.getElementById('modal-product-title').textContent = 'Add New Product';
    document.getElementById('editing-product-id').value = '';
    document.getElementById('modal-product-name').value = '';
    document.getElementById('modal-product-unit').value = 'pcs';
    document.getElementById('modal-product-price').value = '25';
    document.getElementById('modal-product-stock').value = '100';
    document.getElementById('product-modal').style.display = 'flex';
}

function editProduct(id) {
    const products = loadProducts();
    const product = products.find(p => p.id === id);
    if (!product) return;

    document.getElementById('modal-product-title').textContent = 'Edit Product';
    document.getElementById('editing-product-id').value = id;
    document.getElementById('modal-product-name').value = product.name;
    document.getElementById('modal-product-unit').value = product.unit;
    document.getElementById('modal-product-price').value = product.price;
    document.getElementById('modal-product-stock').value = product.stock;
    document.getElementById('product-modal').style.display = 'flex';
}

function saveProduct() {
    const id = parseInt(document.getElementById('editing-product-id').value);
    const name = document.getElementById('modal-product-name').value.trim();
    const unit = document.getElementById('modal-product-unit').value.trim();
    const price = parseFloat(document.getElementById('modal-product-price').value);
    const stock = parseInt(document.getElementById('modal-product-stock').value);

    if (!name || isNaN(price)) {
        alert("❌ Name and Price are required");
        return;
    }

    let products = loadProducts();

    if (id) {
        // Edit
        const index = products.findIndex(p => p.id === id);
        if (index > -1) {
            products[index].name = name;
            products[index].unit = unit;
            products[index].price = price;
            products[index].stock = stock;
        }
    } else {
        // Add new
        const maxId = products.length ? Math.max(...products.map(p => p.id)) : 0;
        products.push({
            id: maxId + 1,
            name,
            unit,
            price,
            stock
        });
    }

    saveProducts(products);
    closeProductModal();
    renderProducts();
    populateProductSelect(); // refresh billing dropdown
}

function deleteProduct(id) {
    if (!confirm("Delete this product permanently?")) return;
    let products = loadProducts().filter(p => p.id !== id);
    saveProducts(products);
    renderProducts();
    populateProductSelect();
}

function closeProductModal() {
    document.getElementById('product-modal').style.display = 'none';
}

// ============== BILLING LOGIC ==============
function populateProductSelect() {
    const select = document.getElementById('product-select');
    const products = loadProducts();
    select.innerHTML = `<option value="">Select product...</option>`;
    products.forEach(p => {
        select.innerHTML += `<option value="${p.id}">${p.name} (₹${p.price})</option>`;
    });
}

function showSuggestions() {
    const input = document.getElementById('product-search-input');
    const query = input.value.toLowerCase().trim();
    const dropdown = document.getElementById('product-suggestions');
    dropdown.innerHTML = '';

    if (!query) {
        dropdown.style.display = 'none';
        return;
    }

    const products = loadProducts().filter(p => 
        p.name.toLowerCase().includes(query)
    );

    if (products.length === 0) {
        dropdown.style.display = 'none';
        return;
    }

    products.forEach(product => {
        const div = document.createElement('div');
        div.textContent = `${product.name} - ₹${product.price} (${product.stock} left)`;
        div.onclick = () => {
            input.value = product.name;
            dropdown.style.display = 'none';
            // Auto fill select
            const select = document.getElementById('product-select');
            select.value = product.id;
            document.getElementById('quantity-input').focus();
        };
        dropdown.appendChild(div);
    });
    dropdown.style.display = 'block';
}

function addProductFromSearch() {
    const input = document.getElementById('product-search-input').value.trim();
    const products = loadProducts();
    const matched = products.find(p => p.name.toLowerCase() === input.toLowerCase());
    if (matched) {
        document.getElementById('product-select').value = matched.id;
        addItemToCart();
        document.getElementById('product-search-input').value = '';
    }
}

function addItemToCart() {
    const productId = parseInt(document.getElementById('product-select').value);
    const qty = parseFloat(document.getElementById('quantity-input').value);

    if (!productId || !qty || qty <= 0) {
        alert("Please select a product and quantity");
        return;
    }

    const products = loadProducts();
    const product = products.find(p => p.id === productId);
    if (!product) return;

    // Stock check (bonus feature)
    if (product.stock < qty) {
        if (!confirm(`⚠️ Only ${product.stock} ${product.unit} left in stock.\nContinue anyway?`)) return;
    }

    // Add to cart
    const existing = currentCart.find(item => item.id === productId);
    if (existing) {
        existing.qty += qty;
    } else {
        currentCart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            qty: qty,
            unit: product.unit
        });
    }

    renderCart();
    document.getElementById('quantity-input').value = 1;
    document.getElementById('product-select').value = '';
}

function renderCart() {
    const tbody = document.getElementById('cart-body');
    tbody.innerHTML = '';

    let subtotal = 0;

    currentCart.forEach((item, index) => {
        const amount = item.price * item.qty;
        subtotal += amount;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${item.name}</td>
            <td>${item.qty} ${item.unit}</td>
            <td>₹${item.price}</td>
            <td>₹${amount.toFixed(2)}</td>
            <td><button onclick="removeFromCart(${index})" class="btn-danger" style="padding:2px 8px;font-size:0.75rem;">×</button></td>
        `;
        tbody.appendChild(row);
    });

    document.getElementById('cart-subtotal').textContent = `₹${subtotal.toFixed(2)}`;
    document.getElementById('summary-subtotal').textContent = `₹${subtotal.toFixed(2)}`;

    calculateDiscount();
}

function removeFromCart(index) {
    currentCart.splice(index, 1);
    renderCart();
}

function calculateDiscount() {
    const subtotalEl = document.getElementById('summary-subtotal');
    const subtotal = parseFloat(subtotalEl.textContent.replace('₹', '')) || 0;

    const type = document.getElementById('discount-type').value;
    const value = parseFloat(document.getElementById('discount-value').value) || 0;

    let discountAmount = 0;
    if (type === 'percentage') {
        discountAmount = subtotal * (value / 100);
    } else {
        discountAmount = Math.min(value, subtotal);
    }

    const finalTotal = Math.max(0, subtotal - discountAmount);

    document.getElementById('discount-amount-display').textContent = `- ₹${discountAmount.toFixed(2)}`;
    document.getElementById('final-total').textContent = `₹${finalTotal.toFixed(2)}`;
}

function clearCart() {
    if (confirm("Clear entire cart?")) {
        currentCart = [];
        renderCart();
    }
}

// ============== BILL GENERATION ==============
function generateBill() {
    const customerName = document.getElementById('customer-name').value.trim();
    const mobile = document.getElementById('customer-mobile').value.trim();

    if (currentCart.length === 0) {
        alert("❌ Add at least one product to generate bill");
        return;
    }
    if (!customerName) {
        alert("Please enter customer name");
        return;
    }
    if (mobile && mobile.length !== 10) {
        alert("Mobile number must be 10 digits");
        return;
    }

    const subtotal = parseFloat(document.getElementById('summary-subtotal').textContent.replace('₹', ''));
    const discountType = document.getElementById('discount-type').value;
    const discountValue = parseFloat(document.getElementById('discount-value').value) || 0;
    const discountAmount = discountType === 'percentage' 
        ? subtotal * (discountValue / 100) 
        : Math.min(discountValue, subtotal);
    const finalTotal = subtotal - discountAmount;
    const paymentStatus = document.getElementById('payment-status').value;

    // Generate unique bill number
    const transactions = loadTransactions();
    const lastBillNo = transactions.length ? Math.max(...transactions.map(t => parseInt(t.billNo.split('-')[1] || 0))) : 0;
    const billNo = `COC-${String(lastBillNo + 1).padStart(4, '0')}`;

    const now = new Date();
    const billDate = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const billTime = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    const shop = loadShopDetails();

    // Bill object
    currentBillData = {
        billNo,
        date: now.toISOString(),
        displayDate: `${billDate} ${billTime}`,
        customerName,
        mobile: mobile || '—',
        items: [...currentCart],
        subtotal: parseFloat(subtotal.toFixed(2)),
        discountAmount: parseFloat(discountAmount.toFixed(2)),
        finalTotal: parseFloat(finalTotal.toFixed(2)),
        paymentStatus,
        shop
    };

    // Deduct stock (bonus)
    deductStockFromBill();

    // Save transaction
    saveTransaction(currentBillData);

    // Show modal
    renderInvoicePreview();
    document.getElementById('bill-modal').style.display = 'flex';

    // Reset cart
    currentCart = [];
    renderCart();
    document.getElementById('customer-name').value = '';
    document.getElementById('customer-mobile').value = '';
}

function deductStockFromBill() {
    let products = loadProducts();
    currentBillData.items.forEach(cartItem => {
        const product = products.find(p => p.id === cartItem.id);
        if (product) {
            product.stock = Math.max(0, product.stock - cartItem.qty);
        }
    });
    saveProducts(products);
    renderProducts(); // refresh UI
}

function loadTransactions() {
    return loadStorage(STORAGE.TRANSACTIONS, []);
}

function saveTransaction(bill) {
    const transactions = loadTransactions();
    transactions.unshift(bill); // newest first
    saveStorage(STORAGE.TRANSACTIONS, transactions);
    renderPreviousBills();
    updateSalesReport();
}

function renderInvoicePreview() {
    const preview = document.getElementById('invoice-preview');
    const bill = currentBillData;

    let itemsHTML = '';
    bill.items.forEach(item => {
        itemsHTML += `
            <tr>
                <td>${item.name}</td>
                <td>${item.qty} ${item.unit}</td>
                <td>₹${item.price}</td>
                <td>₹${(item.price * item.qty).toFixed(2)}</td>
            </tr>`;
    });

    preview.innerHTML = `
        <div style="text-align:center;margin-bottom:20px;">
            <h1 style="margin:0;color:#10b981;">🥥 ${bill.shop.name}</h1>
            <p style="margin:4px 0 0 0;font-size:0.95rem;">${bill.shop.address} | 📞 ${bill.shop.phone}</p>
            <p style="margin-top:15px;font-size:1.1rem;"><strong>BILL #${bill.billNo}</strong></p>
            <p style="margin:0;font-size:0.9rem;">${bill.displayDate}</p>
        </div>
        
        <div style="display:flex;justify-content:space-between;margin:20px 0;">
            <div>
                <strong>Customer:</strong><br>
                ${bill.customerName}<br>
                ${bill.mobile}
            </div>
            <div style="text-align:right;">
                <strong>Payment:</strong><br>
                ${bill.paymentStatus === 'Paid' ? '✅ PAID' : '⏳ NOT PAID'}
            </div>
        </div>
        
        <table style="width:100%;border-collapse:collapse;margin:20px 0;">
            <thead>
                <tr style="background:#f8fafc;">
                    <th style="text-align:left;padding:10px;border-bottom:2px solid #ddd;">Item</th>
                    <th style="padding:10px;border-bottom:2px solid #ddd;">Qty</th>
                    <th style="padding:10px;border-bottom:2px solid #ddd;">Rate</th>
                    <th style="text-align:right;padding:10px;border-bottom:2px solid #ddd;">Amount</th>
                </tr>
            </thead>
            <tbody>${itemsHTML}</tbody>
        </table>
        
        <div style="text-align:right;margin-top:10px;">
            <p>Subtotal: <strong>₹${bill.subtotal}</strong></p>
            <p>Discount: <strong>- ₹${bill.discountAmount}</strong></p>
            <p style="font-size:1.4rem;margin-top:10px;border-top:2px solid #10b981;padding-top:10px;">
                Total: <strong>₹${bill.finalTotal}</strong>
            </p>
        </div>
        
        <div style="margin-top:40px;text-align:center;font-size:0.8rem;color:#666;">
            Thank you for shopping with CocoFresh!<br>
            Have a fresh day! 🥥
        </div>
    `;
}

// ============== PDF & PRINT ==============
function printBill() {
    const printContents = document.getElementById('invoice-preview').innerHTML;
    const originalContents = document.body.innerHTML;

    document.body.innerHTML = `
        <div style="max-width:800px;margin:40px auto;padding:20px;">${printContents}</div>
    `;
    window.print();
    document.body.innerHTML = originalContents;
    // Re-attach script & styles (quick reload)
    location.reload();
}

function downloadPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });

    const bill = currentBillData;
    let y = 20;

    // Header
    doc.setFontSize(22);
    doc.setTextColor(16, 185, 129);
    doc.text(`🥥 ${bill.shop.name}`, 20, y);
    y += 10;
    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text(bill.shop.address, 20, y);
    y += 5;
    doc.text(`Phone: ${bill.shop.phone}`, 20, y);
    y += 15;

    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text(`BILL #${bill.billNo}`, 20, y);
    doc.text(bill.displayDate, 140, y);
    y += 12;

    // Customer
    doc.text(`Customer: ${bill.customerName}`, 20, y);
    y += 6;
    doc.text(`Mobile: ${bill.mobile}`, 20, y);
    y += 6;
    doc.text(`Payment: ${bill.paymentStatus}`, 20, y);
    y += 15;

    // Table header
    doc.setFillColor(240, 240, 240);
    doc.rect(20, y, 170, 10, 'F');
    doc.setFontSize(10);
    doc.text("ITEM", 25, y + 7);
    doc.text("QTY", 95, y + 7);
    doc.text("RATE", 125, y + 7);
    doc.text("AMOUNT", 165, y + 7, { align: "right" });
    y += 12;

    // Items
    bill.items.forEach(item => {
        doc.text(item.name, 25, y);
        doc.text(`${item.qty} ${item.unit}`, 95, y);
        doc.text(`₹${item.price}`, 125, y);
        doc.text(`₹${(item.price * item.qty).toFixed(2)}`, 165, y, { align: "right" });
        y += 8;
    });

    y += 8;
    // Totals
    doc.text(`Subtotal`, 120, y);
    doc.text(`₹${bill.subtotal}`, 165, y, { align: "right" });
    y += 8;
    doc.text(`Discount`, 120, y);
    doc.text(`- ₹${bill.discountAmount}`, 165, y, { align: "right" });
    y += 12;

    doc.setFontSize(18);
    doc.text(`TOTAL ₹${bill.finalTotal}`, 20, y + 8);

    // Footer
    doc.setFontSize(10);
    doc.text("Thank you! 🥥 Visit again", 20, y + 35);

    doc.save(`CocoBill_${bill.billNo}.pdf`);
    closeModal();
}

// ============== WHATSAPP ==============
function sendViaWhatsApp() {
    const bill = currentBillData;
    const message = encodeURIComponent(
        `Hello ${bill.customerName},\n\n` +
        `Your bill #${bill.billNo} amount is ₹${bill.finalTotal}.\n` +
        `Payment Status: ${bill.paymentStatus}\n\n` +
        `Thank you for shopping at CocoFresh! 🥥\n` +
        `Date: ${bill.displayDate}`
    );

    const phone = bill.mobile.replace(/\D/g, '');
    if (!phone) {
        alert("No mobile number to send WhatsApp");
        return;
    }

    window.open(`https://wa.me/91${phone}?text=${message}`, '_blank');
    closeModal();
}

function closeModal() {
    document.getElementById('bill-modal').style.display = 'none';
    currentBillData = null;
}

// ============== PREVIOUS BILLS ==============
function renderPreviousBills(filteredTransactions = null) {
    const transactions = filteredTransactions || loadTransactions();
    const tbody = document.getElementById('bill-list-body');
    tbody.innerHTML = '';

    transactions.forEach(bill => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><strong>${bill.billNo}</strong></td>
            <td>${new Date(bill.date).toLocaleDateString('en-IN')}</td>
            <td>${bill.customerName}</td>
            <td>${bill.mobile}</td>
            <td>₹${bill.finalTotal}</td>
            <td><span class="status-badge ${bill.paymentStatus === 'Paid' ? 'paid' : 'pending'}">${bill.paymentStatus}</span></td>
            <td>
                <button onclick="viewBillDetail('${bill.billNo}')" class="btn-secondary" style="font-size:0.8rem;">View</button>
            </td>
        `;
        tbody.appendChild(row);
    });

    if (transactions.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:40px;color:#64748b;">No bills found</td></tr>`;
    }
}

function filterBills() {
    const mobileFilter = document.getElementById('bill-search-mobile').value.trim().toLowerCase();
    const dateFilter = document.getElementById('bill-search-date').value;

    let transactions = loadTransactions();

    if (mobileFilter) {
        transactions = transactions.filter(t => t.mobile.toLowerCase().includes(mobileFilter));
    }
    if (dateFilter) {
        transactions = transactions.filter(t => t.date.startsWith(dateFilter));
    }

    renderPreviousBills(transactions);
}

function viewBillDetail(billNo) {
    const transactions = loadTransactions();
    const bill = transactions.find(b => b.billNo === billNo);
    if (!bill) return;

    currentBillData = bill; // reuse for preview
    renderInvoicePreview();
    document.getElementById('bill-modal').style.display = 'flex';
}

// ============== SALES REPORT ==============
function updateSalesReport() {
    const transactions = loadTransactions();

    let totalBills = transactions.length;
    let totalRevenue = 0;
    let paidAmount = 0;
    let pendingAmount = 0;

    transactions.forEach(t => {
        totalRevenue += t.finalTotal;
        if (t.paymentStatus === 'Paid') paidAmount += t.finalTotal;
        else pendingAmount += t.finalTotal;
    });

    document.getElementById('total-bills').textContent = totalBills;
    document.getElementById('total-revenue').textContent = `₹${totalRevenue.toFixed(0)}`;
    document.getElementById('paid-amount').textContent = `₹${paidAmount.toFixed(0)}`;
    document.getElementById('pending-amount').textContent = `₹${pendingAmount.toFixed(0)}`;

    // Bonus: Simple Chart.js sales trend
    renderSalesChart(transactions.slice(0, 7).reverse());
}

function renderSalesChart(recentBills) {
    const ctx = document.getElementById('sales-chart');
    if (chartInstance) chartInstance.destroy();

    const labels = recentBills.map(b => b.billNo);
    const amounts = recentBills.map(b => b.finalTotal);

    chartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels.length ? labels : ['No data'],
            datasets: [{
                label: 'Bill Amount ₹',
                data: amounts.length ? amounts : [0],
                backgroundColor: '#10b981',
                borderColor: '#059669',
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, grid: { color: '#e2e8f0' } },
                x: { grid: { color: '#e2e8f0' } }
            }
        }
    });
}

// ============== DATA MANAGEMENT ==============
function exportData() {
    const data = {
        products: loadProducts(),
        transactions: loadTransactions(),
        shop: loadShopDetails(),
        exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `coco-billing-backup-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    alert("✅ Full backup downloaded!");
}

function backupTransactions() {
    exportData();
}

function clearAllData() {
    if (confirm("⚠️ This will delete ALL bills and products. Irreversible!\nContinue?")) {
        localStorage.removeItem(STORAGE.PRODUCTS);
        localStorage.removeItem(STORAGE.TRANSACTIONS);
        localStorage.removeItem(STORAGE.SHOP);
        currentCart = [];
        location.reload();
    }
}

// ============== OPTIONAL MONGODB ==============
function showMongoInstructions() {
    const toast = document.getElementById('mongo-toast');
    toast.style.display = 'block';
    // Example fetch (commented for production - no real backend here)
    // fetch('YOUR_API_URL/api/transactions', { method:'POST', body: JSON.stringify(currentBillData) })
}

// ============== KEYBOARD SHORTCUTS ==============
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        if (e.ctrlKey && e.key === 'b') {
            e.preventDefault();
            if (document.getElementById('billing-section').classList.contains('active')) {
                generateBill();
            }
        }
        if (e.ctrlKey && e.key === 'p' && currentBillData) {
            e.preventDefault();
            printBill();
        }
        if (e.ctrlKey && e.key === 's') {
            e.preventDefault();
            // Save current bill if in modal
            if (currentBillData) closeModal();
        }
    });
}

// ============== NAVIGATION ==============
function navigateTo(section) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(section + '-section').classList.add('active');
    
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.getElementById('nav-' + section).classList.add('active');

    if (section === 'products') renderProducts();
    if (section === 'bills') renderPreviousBills();
    if (section === 'reports') updateSalesReport();
}

// ============== DARK MODE ==============
function setupDarkMode() {
    const toggle = document.getElementById('dark-toggle');
    const saved = localStorage.getItem('darkMode') === 'true';

    if (saved) document.documentElement.setAttribute('data-theme', 'dark');
    toggle.textContent = saved ? '☀️' : '🌙';

    toggle.addEventListener('click', () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        if (isDark) {
            document.documentElement.removeAttribute('data-theme');
            toggle.textContent = '🌙';
            localStorage.setItem('darkMode', 'false');
        } else {
            document.documentElement.setAttribute('data-theme', 'dark');
            toggle.textContent = '☀️';
            localStorage.setItem('darkMode', 'true');
        }
    });
}

// ============== INIT ==============
function init() {
    console.log('%c🚀 CocoBill System initialized - Production Ready', 'color:#10b981;font-weight:700;font-size:13px');

    // Load everything
    renderShopHeader();
    populateProductSelect();
    renderProducts();
    renderPreviousBills();
    updateSalesReport();

    // Event listeners
    document.getElementById('shop-settings-btn').addEventListener('click', () => {
        const shop = loadShopDetails();
        document.getElementById('shop-name').value = shop.name;
        document.getElementById('shop-address').value = shop.address;
        document.getElementById('shop-phone').value = shop.phone;
        document.getElementById('shop-modal').style.display = 'flex';
    });

    document.getElementById('product-search-input').addEventListener('input', showSuggestions);

    // Close modals when clicking outside
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    });

    setupDarkMode();
    setupKeyboardShortcuts();

    // Current date in header
    const dateEl = document.getElementById('current-date');
    setInterval(() => {
        dateEl.textContent = new Intl.DateTimeFormat('en-IN', {
            weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
        }).format(new Date());
    }, 1000);

    console.log('%c✅ All systems operational. Ready for shop use!', 'color:#10b981');
}

// Launch the system
window.onload = init;