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

// Create error message element on page load
let errorDiv = document.createElement('div');
errorDiv.className = 'error-message';
errorDiv.style.display = 'none';
form.parentNode.insertBefore(errorDiv, form.nextSibling);

// Show error message
function showError(message) {
  errorDiv.textContent = '❌ ' + message;
  errorDiv.style.display = 'block';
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
  const offset = 80;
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
  hideError();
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

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Server error:', errorText);
      throw new Error(`Server returned ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('✅ Response data:', data);

    if (data.success) {
      resultsSection.style.display = 'block';
      discountValue.textContent = data.predicted_discount + '%';
      platformBadge.textContent = data.best_platform;
      confidenceValue.textContent = data.platform_confidence + '%';
      originalPrice.textContent = data.estimated_price.toFixed(2);
      discountedPrice.textContent = data.discounted_price.toFixed(2);
      savingsAmount.textContent = data.savings.toFixed(2);
      modelName.textContent = data.model_used || 'ML Model';
      
      recommendationsList.innerHTML = '';
      if (data.recommendations && data.recommendations.length > 0) {
        data.recommendations.forEach(item => {
          const li = document.createElement('li');
          li.textContent = item;
          recommendationsList.appendChild(li);
        });
      }
      
      console.log('🎯 Calling fetchSmartRecommendations');
      fetchSmartRecommendations(data.best_platform, formData.category, formData.budget);
      
      setTimeout(() => {
        scrollToResults();
      }, 400);
    } else {
      showError(data.error || 'Prediction failed. Please try again.');
    }
    
  } catch (err) {
    console.error('❌ Fetch error:', err);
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
    predictBtn.disabled = false;
    predictBtn.innerHTML = '<i class="fas fa-chart-line"></i> <span>Predict Discount</span>';
  }
});

// SMART RECOMMENDATIONS
async function fetchSmartRecommendations(platform, category, budget) {
  console.log('\n🎯 FETCHING RECOMMENDATIONS');
  console.log('Platform:', platform);
  console.log('Category:', category);
  console.log('Budget: ₹' + budget.toLocaleString());
  
  const smartRecommendations = document.getElementById('smartRecommendations');
  const recommendationsGrid = document.getElementById('recommendationsGrid');
  const recPlatform = document.getElementById('recPlatform');
  
  // Show section
  smartRecommendations.style.display = 'block';
  recPlatform.textContent = platform;
  
  // Show loading state
  recommendationsGrid.innerHTML = `
    <div style="grid-column: 1 / -1; text-align: center; padding: 2rem;">
      <i class="fas fa-spinner fa-spin" style="font-size: 2rem; color: var(--accent-purple);"></i>
      <p style="color: var(--text-secondary); margin-top: 1rem;">Loading AI recommendations...</p>
    </div>
  `;
  
  try {
    const response = await fetch('/api/recommendations', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        platform: platform,
        category: category,
        budget: budget
      })
    });
    
    console.log('📡 Response status:', response.status);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log('📦 Received data:', data);
    console.log('📊 Products count:', data.products ? data.products.length : 0);
    
    if (data.success && data.products && data.products.length > 0) {
      console.log('✅ Displaying products...');
      displayRecommendations(data.products, budget);
    } else {
      console.log('⚠️ No products found');
      recommendationsGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
          <i class="fas fa-box-open" style="font-size: 3rem; color: var(--accent-purple); opacity: 0.5; margin-bottom: 1rem;"></i>
          <p style="color: var(--text-secondary); font-size: 1.1rem;">
            No products found in this category within your budget.
          </p>
        </div>
      `;
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
    recommendationsGrid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
        <i class="fas fa-exclamation-triangle" style="font-size: 3rem; color: var(--accent-red); margin-bottom: 1rem;"></i>
        <p style="color: var(--text-secondary);">Error: ${error.message}</p>
      </div>
    `;
  }
}

function displayRecommendations(products, userBudget) {
  const recommendationsGrid = document.getElementById('recommendationsGrid');
  
  console.log('🖥️ DISPLAY FUNCTION CALLED');
  console.log('Products received:', products);
  console.log('Number of products:', products ? products.length : 0);
  
  if (!products || products.length === 0) {
    recommendationsGrid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 2rem;">
        <p style="color: var(--text-secondary);">No products available.</p>
      </div>
    `;
    return;
  }
  
  // Create header
  let html = `
    <div style="grid-column: 1 / -1; text-align: center; margin-bottom: 1.5rem; padding: 15px; background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%); border-radius: 10px;">
      <p style="font-size: 1.3rem; font-weight: bold; color: var(--accent-green); margin: 0;">
        🤖 AI Found ${products.length} Perfect ${products[0].category || 'Products'} For You!
      </p>
    </div>
  `;
  
  // Create product cards
  products.forEach((product, index) => {
    const name = product.product_name || 'Unknown Product';
    const originalPrice = parseFloat(product.price) || 0;
    const discPrice = parseFloat(product.discounted_price) || originalPrice;
    const percent = parseFloat(product.discount_percent) || 0;
    const rating = parseFloat(product.rating) || 4.0;
    const stock = parseInt(product.stock) || 0;
    
    // Color based on discount
    let borderColor = '#667eea';
    if (percent > 30) borderColor = '#10b981';
    else if (percent > 20) borderColor = '#f59e0b';
    
    html += `
      <div style="
        grid-column: 1 / -1;
        padding: 20px; 
        margin-bottom: 15px; 
        background: var(--bg-dark); 
        border-left: 4px solid ${borderColor}; 
        border-radius: 12px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        transition: transform 0.2s;
      " onmouseover="this.style.transform='translateX(5px)'" onmouseout="this.style.transform='translateX(0)'">
        
        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 10px; flex-wrap: wrap; gap: 10px;">
          <strong style="font-size: 1.15rem; color: var(--text-primary); flex: 1; min-width: 200px;">
            ${index + 1}. ${name}
          </strong>
          <span style="color: #ffa500; font-size: 1rem; white-space: nowrap;">
            ★ ${rating.toFixed(1)}
          </span>
        </div>
        
        ${stock < 50 ? `
          <div style="color: #ef4444; font-size: 0.85rem; margin-bottom: 8px; font-weight: 500;">
            ⚠️ Only ${stock} left in stock - Hurry!
          </div>
        ` : ''}
        
        <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 10px;">
          ${percent > 0 ? `
            <span style="color: var(--text-secondary); font-size: 0.95rem; text-decoration: line-through;">
              ₹${originalPrice.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}
            </span>
          ` : ''}
          
          <span style="color: var(--accent-green); font-weight: bold; font-size: 1.4rem;">
            ₹${discPrice.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}
          </span>
          
          ${percent > 0 ? `
            <span style="
              background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); 
              padding: 6px 14px; 
              border-radius: 20px; 
              color: white; 
              font-size: 0.9rem;
              font-weight: bold;
              box-shadow: 0 2px 8px rgba(56, 239, 125, 0.3);
            ">
              ${percent.toFixed(0)}% OFF
            </span>
          ` : ''}
        </div>
        
        ${percent > 0 ? `
          <div style="margin-top: 10px; color: var(--accent-green); font-size: 0.95rem; font-weight: 500;">
            💰 You save: ₹${(originalPrice - discPrice).toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}
          </div>
        ` : ''}
        
        ${discPrice <= userBudget ? `
          <div style="margin-top: 8px; color: #10b981; font-size: 0.85rem;">
            ✓ Within your budget
          </div>
        ` : `
          <div style="margin-top: 8px; color: #f59e0b; font-size: 0.85rem;">
            ⚠️ Slightly over budget by ₹${(discPrice - userBudget).toLocaleString('en-IN', {maximumFractionDigits: 0})}
          </div>
        `}
      </div>
    `;
  });
  
  recommendationsGrid.innerHTML = html;
  console.log('✅ Display complete!');
}