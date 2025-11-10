// ===== ADMIN PANEL JAVASCRIPT =====

// Tab switching
const menuItems = document.querySelectorAll('.menu-item');
const tabContents = document.querySelectorAll('.tab-content');

menuItems.forEach(item => {
    item.addEventListener('click', () => {
        const tabName = item.getAttribute('data-tab');

        // Remove active class from all menu items and tabs
        menuItems.forEach(mi => mi.classList.remove('active'));
        tabContents.forEach(tc => tc.classList.remove('active'));

        // Add active class to clicked item and corresponding tab
        item.classList.add('active');
        document.getElementById(tabName).classList.add('active');

        // Load data for specific tabs
        if (tabName === 'users') {
            loadUsers();
        } else if (tabName === 'products') {
            loadProducts();
        } else if (tabName === 'predictions') {
            loadPredictionHistory();
            loadPlatforms();
        } else if (tabName === 'analytics') {
            loadAnalytics();
        } else if (tabName === 'card-generator') {
            loadProductCards();  // ✅ ADD THIS LINE 
        }
    });
});

// Load dashboard data on page load
window.addEventListener('DOMContentLoaded', () => {
    loadDashboard();
    loadProductCards(); 
});

// ===== DATE FORMATTER HELPER =====
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    
    try {
        const date = new Date(dateString);
        
        // Check if date is valid
        if (isNaN(date.getTime())) return 'Invalid Date';
        
        // Format: DD/MM/YYYY HH:MM AM/PM
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        
        let hours = date.getHours();
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12 || 12;
        
        return `${day}/${month}/${year} ${hours}:${minutes} ${ampm}`;
    } catch (error) {
        console.error('Error formatting date:', error);
        return 'Invalid Date';
    }
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
}

// ===== LOAD DASHBOARD STATS =====
async function loadDashboard() {
    console.log('🔄 Loading dashboard...');

    try {
        const response = await fetch('/api/admin/stats', {
            credentials: 'include'
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        console.log('📊 Dashboard data:', data);

        if (data.success) {
            // Update stats with animation
            document.getElementById('totalUsers').textContent = data.stats.users || 0;
            document.getElementById('totalProducts').textContent = data.stats.products || 0;
            document.getElementById('totalPredictions').textContent = data.stats.predictions || 0;

            // Display recent predictions
            if (data.recent_predictions && data.recent_predictions.length > 0) {
                const tbody = document.getElementById('recentPredictions');
                tbody.innerHTML = data.recent_predictions.map(pred => `
        <tr>
            <td>${pred.user_email || 'Anonymous'}</td>
            <td>${pred.category}</td>
            <td>₹${parseFloat(pred.budget).toFixed(2)}</td>
            <td>${pred.platform || 'Auto'}</td>
            <td>${parseFloat(pred.predicted_discount).toFixed(1)}%</td>
            <td>${pred.predicted_platform}</td>
            <td>${new Date(pred.created_at).toLocaleString()}</td>
        </tr>
    `).join('');
            } else {
                document.getElementById('recentPredictions').innerHTML =
                    '<tr><td colspan="7" style="text-align: center;">No predictions yet</td></tr>';
            }

            console.log('✅ Dashboard loaded successfully');
        } else {
            console.error('❌ Error in dashboard response:', data.error);
            showNotification(data.error || 'Failed to load dashboard', 'error');
        }
    } catch (error) {
        console.error('❌ Error loading dashboard:', error);
        showNotification('Error loading dashboard: ' + error.message, 'error');

        // Show zeros instead of leaving it blank
        document.getElementById('totalUsers').textContent = '0';
        document.getElementById('totalProducts').textContent = '0';
        document.getElementById('totalPredictions').textContent = '0';
    }
}

// ===== LOAD USERS =====
async function loadUsers() {
    try {
        const response = await fetch('/api/admin/users', {
            credentials: 'include'
        });

        const data = await response.json();

        if (data.success) {
            const tbody = document.getElementById('usersTable');
            if (data.users && data.users.length > 0) {
                tbody.innerHTML = data.users.map(user => `
                    <tr>
                        <td>${user.id}</td>
                        <td>${user.name}</td>
                        <td>${user.email}</td>
                        <td>${formatDate(user.created_at)}</td>  <!-- ✅ CHANGED THIS LINE -->
                        <td>
                            <button class="action-btn btn-delete" onclick="deleteUser(${user.id})">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </td>
                    </tr>
                `).join('');
            } else {
                tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No users found</td></tr>';
            }
        }
    } catch (error) {
        console.error('Error loading users:', error);
        showNotification('Error loading users', 'error');
    }
}
// ===== DELETE USER =====
async function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user?')) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/users/${userId}`, {
            method: 'DELETE',
            credentials: 'include'
        });

        const data = await response.json();

        if (data.success) {
            showNotification('User deleted successfully', 'success');
            loadUsers();
            loadDashboard(); // Refresh stats
        } else {
            showNotification(data.error || 'Failed to delete user', 'error');
        }
    } catch (error) {
        console.error('Error deleting user:', error);
        showNotification('Error deleting user', 'error');
    }
}




// ===== LOAD PRODUCTS ===== (UPDATED TO MATCH YOUR TABLE)
async function loadProducts() {
    console.log('🔄 Loading products...');

    try {
        const response = await fetch('/api/admin/products', {
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        console.log('📡 Response status:', response.status);

        const data = await response.json();
        console.log('📦 Products data:', data);

        if (data.success) {
            const tbody = document.getElementById('productsTable');
            if (data.products && data.products.length > 0) {
                tbody.innerHTML = data.products.map(product => `
                    <tr>
                        <td>${product.id}</td>
                        <td>${product.name || 'N/A'}</td>
                        <td>${product.category || 'N/A'}</td>
                        <td>${product.platform || 'N/A'}</td>
                        <td>₹${product.price ? parseFloat(product.price).toFixed(2) : '0.00'}</td>
                        <td>${product.discount_percent ? parseFloat(product.discount_percent).toFixed(0) : '0'}%</td>
                        <td>${product.rating ? parseFloat(product.rating).toFixed(1) : '0.0'} ⭐</td>
                        <td>${product.stock || 0}</td>
                        <td>
                            <button class="action-btn btn-edit" onclick="editProduct(${product.id})">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="action-btn btn-delete" onclick="deleteProduct(${product.id})">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </td>
                    </tr>
                `).join('');

                console.log(`✅ Loaded ${data.products.length} products successfully`);
                showNotification(`Loaded ${data.products.length} products`, 'success');
            } else {
                tbody.innerHTML = '<tr><td colspan="9" style="text-align: center;">No products found</td></tr>';
                console.log('⚠️ No products in database');
            }
        } else {
            console.error('❌ Error in response:', data.error);
            const tbody = document.getElementById('productsTable');
            tbody.innerHTML = `<tr><td colspan="9" style="text-align: center; color: var(--accent-pink);">Error: ${data.error}</td></tr>`;
            showNotification(data.error || 'Failed to load products', 'error');
        }
    } catch (error) {
        console.error('❌ Error loading products:', error);
        const tbody = document.getElementById('productsTable');
        tbody.innerHTML = `<tr><td colspan="9" style="text-align: center; color: var(--accent-pink);">Error: ${error.message}</td></tr>`;
        showNotification('Error loading products: ' + error.message, 'error');
    }
}







// Handle edit form submissions
const editCategoryForm = document.getElementById('editCategoryForm');
if (editCategoryForm) {
    editCategoryForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const formData = new FormData(editCategoryForm);
        const categoryData = Object.fromEntries(formData.entries());
        const oldCategory = editCategoryForm.dataset.oldCategory;

        try {
            const response = await fetch(`/api/admin/categories/${encodeURIComponent(oldCategory)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(categoryData)
            });

            const data = await response.json();

            if (data.success) {
                showNotification(data.message, 'success');
                closeEditCategoryModal();
                loadCategories();
            } else {
                showNotification(data.error || 'Failed to update category', 'error');
            }
        } catch (error) {
            console.error('Error updating category:', error);
            showNotification('Error updating category', 'error');
        }
    });
}

const editPlatformForm = document.getElementById('editPlatformForm');
if (editPlatformForm) {
    editPlatformForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const formData = new FormData(editPlatformForm);
        const platformData = Object.fromEntries(formData.entries());
        const oldPlatform = editPlatformForm.dataset.oldPlatform;

        try {
            const response = await fetch(`/api/admin/platforms/${encodeURIComponent(oldPlatform)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(platformData)
            });

            const data = await response.json();

            if (data.success) {
                showNotification(data.message, 'success');
                closeEditPlatformModal();
                loadPlatforms();
            } else {
                showNotification(data.error || 'Failed to update platform', 'error');
            }
        } catch (error) {
            console.error('Error updating platform:', error);
            showNotification('Error updating platform', 'error');
        }
    });
}

function editPlatform(platformName) {
    const modal = document.getElementById('editPlatformModal');
    const form = document.getElementById('editPlatformForm');
    const input = form.querySelector('input[name="name"]');

    // Set current platform name in the input
    input.value = platformName;

    // Store the old platform name for the API call
    form.dataset.oldPlatform = platformName;

    modal.classList.add('active');
}


// ===== DELETE PRODUCT =====
async function deleteProduct(productId) {
    if (!confirm('Are you sure you want to delete this product?')) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/products/${productId}`, {
            method: 'DELETE',
            credentials: 'include'
        });

        const data = await response.json();

        if (data.success) {
            showNotification('Product deleted successfully', 'success');
            loadProducts();
            loadDashboard(); // Refresh stats
        } else {
            showNotification(data.error || 'Failed to delete product', 'error');
        }
    } catch (error) {
        console.error('Error deleting product:', error);
        showNotification('Error deleting product', 'error');
    }
}

// ===== CLOSE EDIT PRODUCT MODAL =====
function closeEditProductModal() {
    const modal = document.getElementById('editProductModal');
    modal.classList.remove('active');
    document.getElementById('editProductForm').reset();
    console.log('✅ Edit product modal closed');
}

// ===== EDIT PRODUCT FORM SUBMIT HANDLER =====
const editProductForm = document.getElementById('editProductForm');
if (editProductForm) {
    editProductForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        console.log('📤 Submitting product update...');

        const formData = new FormData(editProductForm);
        const productData = Object.fromEntries(formData.entries());
        const productId = productData.product_id;

        try {
            const response = await fetch(`/api/admin/products/${productId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(productData)
            });

            const data = await response.json();

            if (data.success) {
                showNotification('Product updated successfully', 'success');
                closeEditProductModal();
                loadProducts();
                loadDashboard(); // Refresh stats
                console.log('✅ Product updated successfully');
            } else {
                showNotification(data.error || 'Failed to update product', 'error');
            }
        } catch (error) {
            console.error('❌ Error updating product:', error);
            showNotification('Error updating product', 'error');
        }
    });
}

// ===== EDIT PRODUCT =====
async function editProduct(productId) {
    console.log(`📝 Editing product ID: ${productId}`);

    try {
        const response = await fetch(`/api/admin/products/${productId}`, {
            credentials: 'include'
        });

        const data = await response.json();

        if (data.success && data.product) {
            const product = data.product;

            // Populate form fields
            document.getElementById('editProductId').value = product.id;
            document.getElementById('editProductName').value = product.name || '';
            document.getElementById('editProductCategory').value = product.category || '';
            document.getElementById('editProductPlatform').value = product.platform || '';
            document.getElementById('editProductPrice').value = product.price || 0;
            document.getElementById('editProductDiscountedPrice').value = product.discounted_price || 0;
            document.getElementById('editProductDiscount').value = product.discount_percent || 0;
            document.getElementById('editProductRating').value = product.rating || 4.0;
            document.getElementById('editProductStock').value = product.stock || 0;

            // Show modal
            const modal = document.getElementById('editProductModal');
            modal.classList.add('active');

            console.log('✅ Product loaded for editing');
        } else {
            showNotification(data.error || 'Failed to load product details', 'error');
        }
    } catch (error) {
        console.error('❌ Error fetching product:', error);
        showNotification('Error loading product details', 'error');
    }
}

// ===== SHOW ADD PRODUCT MODAL =====
function showAddProductModal() {
    const modal = document.getElementById('addProductModal');
    modal.classList.add('active');
}

// ===== CLOSE ADD PRODUCT MODAL =====
function closeAddProductModal() {
    const modal = document.getElementById('addProductModal');
    modal.classList.remove('active');
    document.getElementById('addProductForm').reset();
}

// ===== ADD PRODUCT FORM SUBMIT =====
const addProductForm = document.getElementById('addProductForm');
if (addProductForm) {
    addProductForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const formData = new FormData(addProductForm);
        const productData = Object.fromEntries(formData.entries());

        try {
            const response = await fetch('/api/admin/products/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(productData)
            });

            const data = await response.json();

            if (data.success) {
                showNotification('Product added successfully', 'success');
                closeAddProductModal();
                loadProducts();
                loadDashboard();
            } else {
                showNotification(data.error || 'Failed to add product', 'error');
            }
        } catch (error) {
            console.error('Error adding product:', error);
            showNotification('Error adding product', 'error');
        }
    });
}

// ===== LOAD PREDICTION HISTORY =====
async function loadPredictionHistory() {
    const tbody = document.getElementById('predictionsTable');
    tbody.innerHTML = '<tr><td colspan="8" style="text-align: center;">No predictions available</td></tr>';
}

// ===== LOAD ANALYTICS =====
async function loadAnalytics() {
    console.log('📊 Loading analytics...');

    try {
        // Fetch all products to calculate distribution
        const response = await fetch('/api/admin/products', {
            credentials: 'include'
        });

        const data = await response.json();

        if (data.success && data.products && data.products.length > 0) {
            const products = data.products;

            // Calculate category distribution
            const categoryCount = {};
            const platformCount = {};

            products.forEach(product => {
                // Count categories
                const category = product.category || 'Unknown';
                categoryCount[category] = (categoryCount[category] || 0) + 1;

                // Count platforms
                const platform = product.platform || 'Unknown';
                platformCount[platform] = (platformCount[platform] || 0) + 1;
            });

            // Display category distribution
            const categoryChart = document.getElementById('categoryChart');
            const totalProducts = products.length;

            let categoryHTML = '<div style="padding: 20px;"><h4 style="margin-bottom: 15px;">Category Distribution</h4>';

            Object.entries(categoryCount)
                .sort((a, b) => b[1] - a[1]) // Sort by count descending
                .forEach(([category, count]) => {
                    const percentage = (count / totalProducts * 100).toFixed(1);
                    categoryHTML += `
                        <div style="margin-bottom: 15px;">
                            <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                                <span style="color: var(--text-primary);">${category}</span>
                                <span style="color: var(--accent-purple);">${count} products (${percentage}%)</span>
                            </div>
                            <div style="background: rgba(102, 126, 234, 0.2); border-radius: 10px; height: 10px; overflow: hidden;">
                                <div style="background: var(--primary-gradient); height: 100%; width: ${percentage}%; border-radius: 10px; transition: width 0.5s ease;"></div>
                            </div>
                        </div>
                    `;
                });

            categoryHTML += '</div>';
            categoryChart.innerHTML = categoryHTML;

            // Display platform distribution
            const platformChart = document.getElementById('platformChart');

            let platformHTML = '<div style="padding: 20px;"><h4 style="margin-bottom: 15px;">Platform Distribution</h4>';

            Object.entries(platformCount)
                .sort((a, b) => b[1] - a[1]) // Sort by count descending
                .forEach(([platform, count]) => {
                    const percentage = (count / totalProducts * 100).toFixed(1);
                    platformHTML += `
                        <div style="margin-bottom: 15px;">
                            <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                                <span style="color: var(--text-primary);">${platform}</span>
                                <span style="color: var(--success-color);">${count} products (${percentage}%)</span>
                            </div>
                            <div style="background: rgba(0, 242, 254, 0.2); border-radius: 10px; height: 10px; overflow: hidden;">
                                <div style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); height: 100%; width: ${percentage}%; border-radius: 10px; transition: width 0.5s ease;"></div>
                            </div>
                        </div>
                    `;
                });

            platformHTML += '</div>';
            platformChart.innerHTML = platformHTML;

            console.log('✅ Analytics loaded successfully');
            showNotification('Analytics updated', 'success');

        } else {
            // No products available
            document.getElementById('categoryChart').innerHTML = `
                <div class="chart-placeholder">
                    <i class="fas fa-chart-pie"></i>
                    <p>No product data available</p>
                </div>
            `;
            document.getElementById('platformChart').innerHTML = `
                <div class="chart-placeholder">
                    <i class="fas fa-chart-bar"></i>
                    <p>No product data available</p>
                </div>
            `;
        }

    } catch (error) {
        console.error('❌ Error loading analytics:', error);
        showNotification('Error loading analytics', 'error');
    }
}

// Add this function after loadPredictionHistory()
async function loadPredictionHistory() {
    try {
        const response = await fetch('/api/admin/stats', {
            credentials: 'include'
        });

        const data = await response.json();

        if (data.success) {
            const tbody = document.getElementById('predictionsTable');
            if (data.recent_predictions && data.recent_predictions.length > 0) {
                tbody.innerHTML = data.recent_predictions.map((pred, index) => `
                    <tr>
                        <td>${index + 1}</td>
                        <td>${pred.user_email || 'Anonymous'}</td>
                        <td>${pred.category}</td>
                        <td>₹${pred.budget}</td>
                        <td>${pred.platform || 'Auto'}</td>
                        <td>${pred.predicted_discount}%</td>
                        <td>${pred.predicted_platform}</td>
                        <td>${new Date(pred.created_at).toLocaleDateString()}</td>
                    </tr>
                `).join('');
            } else {
                tbody.innerHTML = '<tr><td colspan="8" style="text-align: center;">No predictions yet</td></tr>';
            }
        }
    } catch (error) {
        console.error('Error loading predictions:', error);
        showNotification('Error loading predictions', 'error');
    }
}





// ===== NOTIFICATION SYSTEM =====
function showNotification(message, type = 'success') {
    const notification = document.getElementById('notification');
    const notificationText = document.getElementById('notificationText');

    notificationText.textContent = message;
    notification.className = `notification ${type}`;
    notification.classList.add('show');

    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

// ===== SEARCH FUNCTIONALITY =====
const searchUsers = document.getElementById('searchUsers');
if (searchUsers) {
    searchUsers.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        const rows = document.querySelectorAll('#usersTable tr');

        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(searchTerm) ? '' : 'none';
        });
    });
}

const searchProducts = document.getElementById('searchProducts');
if (searchProducts) {
    searchProducts.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        const rows = document.querySelectorAll('#productsTable tr');

        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(searchTerm) ? '' : 'none';
        });
    });
}

const searchPredictions = document.getElementById('searchPredictions');
if (searchPredictions) {
    searchPredictions.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        const rows = document.querySelectorAll('#predictionsTable tr');

        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(searchTerm) ? '' : 'none';
        });
    });
}

// ===== CARD GENERATOR FUNCTIONALITY =====
let productCards = [];

// Update preview on input
document.addEventListener('DOMContentLoaded', function() {
    const cardInputs = ['cardProductUrl', 'cardImageUrl', 'cardProductName', 'cardPrice', 'cardRating', 'cardDiscount', 'cardPlatform', 'cardCategory'];
    cardInputs.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener('input', updateCardPreview);
        }
    });
});

function updateCardPreview() {
    const productUrl = document.getElementById('cardProductUrl')?.value || '';
    const imageUrl = document.getElementById('cardImageUrl')?.value || '';
    const productName = document.getElementById('cardProductName')?.value || '';
    const price = document.getElementById('cardPrice')?.value || '';
    const rating = document.getElementById('cardRating')?.value || '4.5';
    const discount = document.getElementById('cardDiscount')?.value || '';
    const platform = document.getElementById('cardPlatform')?.value || '';
    const category = document.getElementById('cardCategory')?.value || '';

    const previewContainer = document.getElementById('cardPreviewContainer'); 
    if (!previewContainer) return;

    if (!imageUrl && !productName && !price) {
        previewContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-box" style="font-size: 4rem; color: #ccc; margin-bottom: 20px;"></i>
                <p>Fill the form to see preview</p>
            </div>
        `;
        return;
    }

    previewContainer.innerHTML = `
        <div class="product-card-preview">
            <div class="image-container">
                ${platform ? `<div class="card-platform-badge">${platform}</div>` : ''}
                ${discount ? `<div class="card-discount-badge">${discount}% OFF</div>` : ''}
                ${imageUrl ? `<img src="${imageUrl}" alt="${productName}" onerror="this.outerHTML='<i class=\\'fas fa-image\\' style=\\'font-size: 5rem; color: #ccc;\\'></i>'">` : '<i class="fas fa-image" style="font-size: 5rem; color: #ccc;"></i>'}
            </div>
            <div class="card-info">
                <div class="card-name">${productName || 'Product Name'}</div>
                ${rating ? `<span class="card-rating">⭐ ${rating}</span>` : ''}
                <div class="card-price">${price || '₹0'}</div>
                <a href="${productUrl || '#'}" class="buy-btn" ${productUrl ? 'target="_blank"' : 'onclick="return false"'}>
                    🛒 Buy Now
                </a>
            </div>
        </div>
    `;
}

function showCardAlert(message, type = 'success') {
    const alert = document.getElementById('cardAlert');
    if (!alert) return;
    
    alert.className = `card-alert ${type} show`;
    alert.textContent = message;
    setTimeout(() => {
        alert.classList.remove('show');
    }, 3000);
}

async function addProductCard() {
    const productUrl = document.getElementById('cardProductUrl')?.value.trim();
    const imageUrl = document.getElementById('cardImageUrl')?.value.trim();
    const productName = document.getElementById('cardProductName')?.value.trim();
    const price = document.getElementById('cardPrice')?.value.trim();
    const rating = document.getElementById('cardRating')?.value.trim() || '4.5';
    const discount = document.getElementById('cardDiscount')?.value.trim() || '0';
    const platform = document.getElementById('cardPlatform')?.value.trim();
    const category = document.getElementById('cardCategory')?.value.trim();

    if (!productUrl || !imageUrl || !productName || !price || !platform || !category) {
        showCardAlert('Please fill all required fields (including platform and category)!', 'error');
        return;
    } 

    try {
        const response = await fetch('/api/admin/product-cards/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
            product_url: productUrl,
            image_url: imageUrl,
            product_name: productName,
            price: price,
            rating: rating,
            discount: parseInt(discount) || 0,
            platform: platform,
            category: category 
        })
        });

        const data = await response.json();

        if (data.success) {
            showCardAlert('Product card saved successfully! 🎉', 'success');
            clearCardForm();
            loadProductCards(); // Reload cards from database
        } else {
            showCardAlert(data.error || 'Failed to save product card', 'error');
        }
    } catch (error) {
        console.error('Error adding product card:', error);
        showCardAlert('Error saving product card', 'error');
    }
}

function clearCardForm() {
    const fields = ['cardProductUrl', 'cardImageUrl', 'cardProductName', 'cardPrice', 'cardDiscount'];
    fields.forEach(id => {
        const element = document.getElementById(id);
        if (element) element.value = '';
    });
    const ratingField = document.getElementById('cardRating');
    if (ratingField) ratingField.value = '4.5';
    const platformField = document.getElementById('cardPlatform');
    if (platformField) platformField.value = '';
    const categoryField = document.getElementById('cardCategory');
    if (categoryField) categoryField.value = '';
    updateCardPreview(); 
}

async function removeProductCard(id) {
    if (!confirm('Are you sure you want to remove this product card?')) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/product-cards/${id}`, {
            method: 'DELETE',
            credentials: 'include'
        });

        const data = await response.json();

        if (data.success) {
            showCardAlert('Product card removed!', 'success');
            loadProductCards(); // Reload cards from database
        } else {
            showCardAlert(data.error || 'Failed to remove card', 'error');
        }
    } catch (error) {
        console.error('Error removing product card:', error);
        showCardAlert('Error removing product card', 'error');
    }
}

function generateCardHTML(product) {
    return `<div class="product-card" style="max-width: 350px; background: white; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); overflow: hidden; font-family: Arial, sans-serif;">
  <div style="padding: 30px; text-align: center; background: #f9f9f9; position: relative;">
    ${product.platform ? `<div style="position: absolute; top: 15px; left: 15px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 6px 12px; border-radius: 6px; font-size: 0.85rem; font-weight: 600; box-shadow: 0 2px 8px rgba(0,0,0,0.2);">${product.platform}</div>` : ''}
    ${product.discount ? `<div style="position: absolute; top: 15px; right: 15px; background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 8px 14px; border-radius: 6px; font-size: 0.95rem; font-weight: 700; box-shadow: 0 2px 10px rgba(240, 147, 251, 0.4);">${product.discount}% OFF</div>` : ''}
    <img src="${product.imageUrl}" alt="${product.productName}" style="width: 100%; max-width: 250px; height: auto; object-fit: contain;">
  </div>
  <div style="padding: 20px;">
    <h3 style="font-size: 18px; color: #212121; margin: 0 0 10px 0; font-weight: 500;">${product.productName}</h3>
    <div style="display: inline-block; background: #388e3c; color: white; padding: 4px 8px; border-radius: 4px; font-size: 13px; font-weight: 600; margin-bottom: 15px;">★ ${product.rating}</div>
    <div style="font-size: 28px; color: #212121; font-weight: 500; margin-bottom: 15px;">${product.price}</div>
    <a href="${product.productUrl}" target="_blank" style="display: block; width: 100%; background: #ff9f00; color: white; text-align: center; padding: 14px; border-radius: 6px; text-decoration: none; font-size: 16px; font-weight: 600; box-sizing: border-box;">🛒 Buy Now</a>
  </div>
</div>`;
} 

function copyCardHTML(product) {
    const html = generateCardHTML(product);
    navigator.clipboard.writeText(html).then(() => {
        showCardAlert('HTML copied to clipboard! 📋', 'success');
    }).catch(err => {
        showCardAlert('Failed to copy! Please try again.', 'error');
    });
}

function copyAllProductCards() {
    if (productCards.length === 0) {
        showCardAlert('No product cards to copy!', 'error');
        return;
    }
    const allHTML = productCards.map(p => generateCardHTML(p)).join('\n\n');
    navigator.clipboard.writeText(allHTML).then(() => {
        showCardAlert(`Copied ${productCards.length} product cards! 📋`, 'success');
    }).catch(err => {
        showCardAlert('Failed to copy! Please try again.', 'error');
    });
}


function renderProductCards() {
    const savedCardsSection = document.getElementById('savedCardsSection');
    const savedCardsGrid = document.getElementById('savedCardsGrid');
    const cardCount = document.getElementById('cardCount');

    if (!savedCardsSection || !savedCardsGrid || !cardCount) return;

    if (productCards.length === 0) {
        savedCardsSection.style.display = 'none';
        return;
    }

    savedCardsSection.style.display = 'block';
    cardCount.textContent = productCards.length;

    savedCardsGrid.innerHTML = productCards.map(product => `
        <div class="saved-card-item">
            <div style="position: relative;">
                <img src="${product.imageUrl}" alt="${product.productName}" class="card-image" 
                    onerror="this.outerHTML='<div class=card-image style=display:flex;align-items:center;justify-content:center;><i class=fas fa-image style=font-size:3rem;color:#ccc;></i></div>'">
                ${product.platform ? `<div style="position: absolute; top: 10px; left: 10px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 4px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: 600;">${product.platform}</div>` : ''}
                ${product.discount ? `<div style="position: absolute; top: 10px; right: 10px; background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 4px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: 700;">${product.discount}% OFF</div>` : ''}
            </div>
            <div class="card-details">
                <h4>${product.productName}</h4>
                <div style="color: #888; font-size: 0.9rem;">⭐ ${product.rating}</div>
                <div class="price">${product.price}</div>
                <div class="card-actions">
                    <button class="btn-copy" onclick="copyCardHTML(productCards.find(p => p.id === ${product.id}))">
                        <i class="fas fa-copy"></i> Copy HTML
                    </button>
                    <a href="${product.productUrl}" target="_blank" class="btn-test" style="text-decoration: none; display: flex; align-items: center; justify-content: center;">
                        <i class="fas fa-external-link-alt"></i> Test
                    </a>
                    <button class="btn-delete" onclick="removeProductCard(${product.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}  // ✅ THIS CLOSING BRACE WAS MISSING!

// ===== LOAD PRODUCT CARDS FROM DATABASE =====


// ===== LOAD PRODUCT CARDS FROM DATABASE =====
async function loadProductCards() {
    try {
        const response = await fetch('/api/admin/product-cards', {
            credentials: 'include'
        });

        const data = await response.json();

        if (data.success) {
            // Convert database format to frontend format
            productCards = data.cards.map(card => ({
            id: card.id,
            productUrl: card.product_url,
            imageUrl: card.image_url,
            productName: card.product_name,
            price: card.price,
            rating: card.rating,
            discount: card.discount || 0,
            platform: card.platform || '',
            category: card.category || '' 
        }));
            
            renderProductCards();
            console.log(`✅ Loaded ${productCards.length} product cards from database`);
        } else {
            console.error('Failed to load product cards:', data.error);
        }
    } catch (error) {
        console.error('Error loading product cards:', error);
    }
}
