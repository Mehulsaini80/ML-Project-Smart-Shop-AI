// Get DOM elements for category prediction
const form = document.getElementById('predictionForm');
const resultsSection = document.getElementById('resultsSection');
const discountValue = document.getElementById('discountValue');
const platformBadge = document.getElementById('platformBadge');
const confidenceValue = document.getElementById('confidenceValue');
const originalPrice = document.getElementById('originalPrice');
const discountedPrice = document.getElementById('discountedPrice');
const savingsAmount = document.getElementById('savingsAmount');
const recommendationsList = document.getElementById('recommendationsList');
const modelName = document.getElementById('modelName');
const predictBtn = document.getElementById('predictBtn');

// Get DOM elements for product search
const searchForm = document.getElementById('searchForm');
const searchResultsSection = document.getElementById('searchResultsSection');
const bestDealContent = document.getElementById('bestDealContent');
const platformStatsContent = document.getElementById('platformStatsContent');
const productGrid = document.getElementById('productGrid');
const searchBtn = document.getElementById('searchBtn');

// Create error message element on page load
let errorDiv = document.createElement('div');
errorDiv.className = 'error-message';
errorDiv.style.display = 'none';
form.parentNode.insertBefore(errorDiv, form.nextSibling);

// Show error message
function showError(message) {
  errorDiv.textContent = '❌ ' + message;
  errorDiv.style.display = 'block';
  
  // Auto-hide after 8 seconds
  setTimeout(() => {
    errorDiv.style.display = 'none';
  }, 8000);
}

// Hide error message
function hideError() {
  errorDiv.style.display = 'none';
}

// Smooth scroll to results
function scrollToResults() {
  const offset = 80; // Account for fixed navbar
  const elementPosition = resultsSection.getBoundingClientRect().top;
  const offsetPosition = elementPosition + window.pageYOffset - offset;

  window.scrollTo({
    top: offsetPosition,
    behavior: 'smooth'
  });
}

// Form submission
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  // Hide any previous errors
  hideError();

  // Disable button and show loading
  predictBtn.disabled = true;
  predictBtn.innerHTML = '<span class="spinner"></span> <span>Analyzing...</span>';

  const formData = {
    category: document.getElementById('category').value,
    budget: parseFloat(document.getElementById('budget').value),
    platform: document.getElementById('platform').value || null
  };

  console.log('📄 Sending prediction request:', formData);

  try {
    const response = await fetch('/api/predict', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(formData)
    });

    console.log('📡 Response status:', response.status);

    // Check if response is ok
    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Server error:', errorText);
      throw new Error(`Server returned ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('✅ Response data:', data);

    if (data.success) {
      // Show results section first
      resultsSection.style.display = 'block';
      
      // Update discount
      discountValue.textContent = data.predicted_discount + '%';
      
      // Update platform
      platformBadge.textContent = data.best_platform;
      confidenceValue.textContent = data.platform_confidence + '%';
      
      // Update prices
      originalPrice.textContent = data.estimated_price.toFixed(2);
      discountedPrice.textContent = data.discounted_price.toFixed(2);
      savingsAmount.textContent = data.savings.toFixed(2);
      
      // Update model name
      modelName.textContent = data.model_used || 'ML Model';
      
      // Update recommendations
      recommendationsList.innerHTML = '';
      if (data.recommendations && data.recommendations.length > 0) {
        data.recommendations.forEach(item => {
          const li = document.createElement('li');
          li.textContent = item;
          recommendationsList.appendChild(li);
        });
      }
      
      // Scroll to results after a delay
      setTimeout(() => {
        scrollToResults();
      }, 400);
      
    } else {
      // Show error from API
      showError(data.error || 'Prediction failed. Please try again.');
    }
    
  } catch (err) {
    console.error('❌ Fetch error:', err);
    
    // User-friendly error messages
    let errorMessage = '';
    
    if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
      errorMessage = 'Cannot connect to server. Please ensure Flask is running on http://localhost:5000';
    } else if (err.message.includes('500')) {
      errorMessage = 'Server error. Please check if models are loaded correctly.';
    } else if (err.message.includes('404')) {
      errorMessage = 'API endpoint not found. Please check your Flask routes.';
    } else {
      errorMessage = 'An error occurred: ' + err.message;
    }
    
    showError(errorMessage);
    
  } finally {
    // Re-enable button
    predictBtn.disabled = false;
    predictBtn.innerHTML = '<i class="fas fa-chart-line"></i> <span>Predict Discount</span>';
  }
});

// Product search form submission
searchForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  // Hide any previous errors
  hideError();

  // Disable button and show loading
  searchBtn.disabled = true;
  searchBtn.innerHTML = '<span class="spinner"></span> <span>Searching...</span>';

  const formData = {
    product_name: document.getElementById('productName').value,
    max_price: document.getElementById('maxPrice').value || null,
    sort_by: document.getElementById('sortBy').value
  };

  try {
    const response = await fetch('/api/search', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(formData)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Server returned ${response.status}: ${errorText}`);
    }

    const data = await response.json();

    if (data.success) {
      // Show results section
      searchResultsSection.style.display = 'block';
      
      // Update best deal card
      if (data.best_deal) {
        bestDealContent.innerHTML = `
          <div class="price-item">
            <span class="price-label">${data.best_deal.platform}</span>
            <span class="price-value">₹${data.best_deal.sale_price.toFixed(2)}</span>
          </div>
          <div class="price-item">
            <span class="price-label">Discount</span>
            <span class="price-value">${data.best_deal.discount.toFixed(1)}%</span>
          </div>
          <a href="${data.best_deal.product_link}" target="_blank" class="btn-search" style="margin-top: 1rem; width: 100%; justify-content: center;">
            <i class="fas fa-external-link-alt"></i>
            <span>View Deal</span>
          </a>
        `;
      } else {
        bestDealContent.innerHTML = '<p style="color: var(--text-secondary);">No deals found</p>';
      }

      // Update platform stats
      if (data.best_platform) {
        platformStatsContent.innerHTML = `
          <div class="price-item">
            <span class="price-label">Best Platform</span>
            <span class="price-value" style="color: var(--accent-green); font-weight: bold;">${data.best_platform}</span>
          </div>
          ${data.platform_stats && data.platform_stats[data.best_platform] ? `
            <div class="price-item" style="margin-top: 0.5rem;">
              <span class="price-label">Avg Discount</span>
              <span class="price-value">${data.platform_stats[data.best_platform].avg_discount.toFixed(1)}%</span>
            </div>
          ` : ''}
        `;
      } else {
        platformStatsContent.innerHTML = '<p style="color: var(--text-secondary);">No platform statistics available</p>';
      }

      // Update single product - SHOW ONLY BEST DEAL
      if (data.products && data.products.length > 0) {
        const bestProduct = data.products[0]; // Get only the best product
        
        productGrid.innerHTML = `
          <div class="best-deal-showcase">
            <h3 style="text-align: center; color: var(--accent-green); font-size: 1.5rem; margin-bottom: 1.5rem;">
              <i class="fas fa-trophy"></i> Best Product Match
            </h3>
            
            <div class="product-name-highlight">
              ${bestProduct.name}
            </div>
            
            <div class="price-showcase">
              <div style="text-align: center;">
                <div class="price-label" style="color: var(--text-secondary); font-size: 0.9rem;">Original Price</div>
                <div class="price-original" style="font-size: 1.3rem; text-decoration: line-through; color: var(--text-secondary);">₹${bestProduct.mrp.toFixed(2)}</div>
              </div>
              
              <div style="text-align: center;">
                <div class="price-label" style="color: var(--text-secondary); font-size: 0.9rem;">Sale Price</div>
                <div class="price-sale" style="font-size: 2rem; font-weight: bold; color: var(--accent-green);">₹${bestProduct.sale_price.toFixed(2)}</div>
              </div>
              
              ${bestProduct.discount > 0 ? `
                <div class="discount-badge" style="padding: 12px 30px; font-size: 1.4rem;">
                  ${bestProduct.discount.toFixed(1)}% OFF
                </div>
              ` : ''}
            </div>
            
            <div class="platform-info" style="text-align: center; margin: 1.5rem 0;">
              <span class="platform-badge platform-${bestProduct.platform.toLowerCase()}" style="font-size: 1.2rem; padding: 10px 30px;">
                ${bestProduct.platform}
              </span>
            </div>
            
            <div style="text-align: center; color: var(--text-secondary); margin: 1rem 0;">
              <i class="fas fa-star" style="color: #ffa500;"></i>
              <span style="font-size: 1.1rem; margin-left: 0.5rem;">${bestProduct.rating.toFixed(1)} Rating</span>
            </div>
            
            ${bestProduct.savings > 0 ? `
              <div style="text-align: center; margin: 1rem 0;">
                <span style="color: var(--accent-green); font-size: 1.2rem; font-weight: bold;">
                  <i class="fas fa-piggy-bank"></i> You Save: ₹${bestProduct.savings.toFixed(2)}
                </span>
              </div>
            ` : ''}
            
            <a href="${bestProduct.product_link}" target="_blank" class="btn-buy-now">
              <i class="fas fa-shopping-cart"></i> Buy Now on ${bestProduct.platform}
            </a>
          </div>
        `;
      } else {
        productGrid.innerHTML = '<p style="text-align: center; color: var(--text-secondary); font-size: 1.1rem; padding: 2rem;">No products found. Try adjusting your search criteria.</p>';
      }

      // Scroll to results after a delay
      setTimeout(() => {
        searchResultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 400);
      
    } else {
      // Show error from API
      showError(data.error || 'Search failed. Please try again.');
    }
    
  } catch (err) {
    console.error('❌ Search error:', err);
    
    // User-friendly error messages
    let errorMessage = '';
    
    if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
      errorMessage = 'Cannot connect to server. Please check your internet connection.';
    } else if (err.message.includes('500')) {
      errorMessage = 'Server error occurred. Please try again later.';
    } else if (err.message.includes('400')) {
      errorMessage = 'Invalid search request. Please check your input.';
    } else {
      errorMessage = 'An error occurred: ' + err.message;
    }
    
    showError(errorMessage);
    
  } finally {
    // Re-enable button
    searchBtn.disabled = false;
    searchBtn.innerHTML = '<i class="fas fa-search-dollar"></i> <span>Search Products</span>';
  }
});