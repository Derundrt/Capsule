// Application State
let currentPage = 'main';
let currentOutfitIndex = 0;
let viewedOutfits = 0;
let likedOutfits = [];
let userWardrobe = [];
let generatedOutfits = [];
let currentCard = null;
let isDragging = false;
let startX = 0;
let startY = 0;
let currentX = 0;
let currentY = 0;
let processingItems = [];
let currentFilterCategory = 'all';
let savedFiltersVisible = false;
let searchDebounceTimer = null;

// File Upload State
let uploadedFiles = [];
let maxFileSize = 5 * 1024 * 1024; // 5MB
let allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];

// AI Analysis Data
const aiAnalysisData = {
  colors: ["Черный", "Белый", "Серый", "Синий", "Красный", "Зеленый", "Коричневый", "Бежевый"],
  styles: ["Повседневный", "Деловой", "Спортивный", "Элегантный", "Классический"],
  materials: ["Хлопок", "Джинса", "Кожа", "Трикотаж", "Шерсть", "Синтетика"],
  clothingTypes: {
    "Верх": ["Рубашка", "Футболка", "Свитер", "Блузка", "Топ"],
    "Низ": ["Джинсы", "Брюки", "Юбка", "Шорты", "Спортивки"],
    "Обувь": ["Кроссовки", "Туфли", "Ботинки", "Сапоги", "Сандалии"],
    "Верхняя одежда": ["Куртка", "Пальто", "Пиджак", "Кардиган"],
    "Аксессуары": ["Сумка", "Ремень", "Шарф", "Шапка"]
  },
  outfitNames: {
    business: ["Деловая встреча", "Офисный стиль", "Презентация", "Переговоры"],
    casual: ["Прогулка по городу", "Выходной день", "Встреча с друзьями", "Шоппинг"],
    elegant: ["Вечерний выход", "Ужин в ресторане", "Театр", "Особый случай"]
  }
};

// Initialize App
document.addEventListener('DOMContentLoaded', function() {
  try {
    updateStats();
    updateFavorites();
    loadUserWardrobe();
    setupFileUpload();
    setupCategoryFilters();
    setupSavedPageFilters();
    
    // Initialize pages
    showPage('main');
  } catch (error) {
    console.error('Error initializing app:', error);
  }
});

// Main Functions
function createWardrobe() {
  showPage('upload');
}

function selectFiles() {
  document.getElementById('file-input').click();
}

// Header Icon Functions
function showProfile() {
  alert('Профиль пользователя будет добавлен в следующих версиях! 👤');
}

function showNotifications() {
  alert('Уведомления будут добавлены в следующих версиях! 🔔');
}

// Page Navigation - Removed duplicate function

// Start Swiping
function startSwiping() {
  if (userWardrobe.length < 3) {
    showInsufficientItemsMessage();
    return;
  }
  
  generateOutfitsFromWardrobe();
  showPage('swipe');
  initializeSwipeCards();
}

function showInsufficientItemsMessage() {
  showPage('swipe');
  const cardStack = document.getElementById('card-stack');
  cardStack.innerHTML = `
    <div class="insufficient-items">
      <h3>Добавьте больше одежды</h3>
      <p>Для создания образов нужно минимум 3 предмета одежды в вашем гардеробе</p>
      <p>Текущее количество: ${userWardrobe.length}</p>
      <button class="start-btn" onclick="showPage('upload')">
        Добавить одежду
      </button>
    </div>
  `;
}

// Generate Outfits from User Wardrobe
function generateOutfitsFromWardrobe() {
  generatedOutfits = [];
  
  const upperItems = userWardrobe.filter(item => item.category === 'Верх');
  const lowerItems = userWardrobe.filter(item => item.category === 'Низ');
  const shoeItems = userWardrobe.filter(item => item.category === 'Обувь');
  const outerwearItems = userWardrobe.filter(item => item.category === 'Верхняя одежда');
  const accessoryItems = userWardrobe.filter(item => item.category === 'Аксессуары');
  
  // Generate basic combinations (Upper + Lower + Shoes)
  upperItems.forEach(upper => {
    lowerItems.forEach(lower => {
      shoeItems.forEach(shoes => {
        if (isStyleCompatible(upper, lower, shoes)) {
          const outfit = createOutfitFromItems([upper, lower, shoes]);
          generatedOutfits.push(outfit);
          
          // Add variations with outerwear
          outerwearItems.forEach(outerwear => {
            if (isStyleCompatible(upper, lower, shoes, outerwear)) {
              const outfitWithOuterwear = createOutfitFromItems([upper, lower, shoes, outerwear]);
              generatedOutfits.push(outfitWithOuterwear);
            }
          });
          
          // Add variations with accessories
          accessoryItems.forEach(accessory => {
            const outfitWithAccessory = createOutfitFromItems([upper, lower, shoes, accessory]);
            generatedOutfits.push(outfitWithAccessory);
          });
        }
      });
    });
  });
  
  // Shuffle outfits for variety
  generatedOutfits = shuffleArray(generatedOutfits);
  currentOutfitIndex = 0;
}

function isStyleCompatible(...items) {
  const styles = items.map(item => item.aiAnalysis.style);
  
  // Business styles go together
  const businessStyles = ['Деловой', 'Классический', 'Элегантный'];
  const casualStyles = ['Повседневный', 'Спортивный'];
  
  const hasBusinessStyle = styles.some(style => businessStyles.includes(style));
  const hasCasualStyle = styles.some(style => casualStyles.includes(style));
  
  // Don't mix business and casual
  if (hasBusinessStyle && hasCasualStyle) {
    return Math.random() > 0.7; // Allow some mixing with low probability
  }
  
  return true;
}

function createOutfitFromItems(items) {
  const styles = items.map(item => item.aiAnalysis.style);
  const colors = items.map(item => item.aiAnalysis.color);
  
  // Determine outfit style
  let outfitStyle = 'casual';
  if (styles.includes('Деловой') || styles.includes('Классический')) {
    outfitStyle = 'business';
  } else if (styles.includes('Элегантный')) {
    outfitStyle = 'elegant';
  }
  
  // Generate outfit name
  const nameOptions = aiAnalysisData.outfitNames[outfitStyle];
  const name = nameOptions[Math.floor(Math.random() * nameOptions.length)];
  
  // Create description
  const description = items.map(item => `${item.aiAnalysis.color} ${item.aiAnalysis.type.toLowerCase()}`).join(' + ');
  
  return {
    name: name,
    items: items,
    description: description,
    style: outfitStyle,
    isGenerated: true
  };
}

function shuffleArray(array) {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

// Initialize Swipe Cards
function initializeSwipeCards() {
  const cardStack = document.getElementById('card-stack');
  cardStack.innerHTML = '';
  
  if (generatedOutfits.length === 0) {
    showInsufficientItemsMessage();
    return;
  }
  
  // Create next 3 cards for better UX
  for (let i = 0; i < Math.min(3, generatedOutfits.length - currentOutfitIndex); i++) {
    const outfit = generatedOutfits[currentOutfitIndex + i];
    const card = createOutfitCard(outfit, i);
    cardStack.appendChild(card);
  }
  
  // Set current card
  currentCard = cardStack.querySelector('.outfit-card');
  if (currentCard) {
    setupCardEvents(currentCard);
  }
  
  updateCounter();
}

// Create Outfit Card
function createOutfitCard(outfit, stackIndex) {
  const card = document.createElement('div');
  card.className = 'outfit-card';
  card.style.zIndex = 10 - stackIndex;
  card.style.transform = `scale(${1 - stackIndex * 0.05}) translateY(${stackIndex * 5}px)`;
  
  // Create outfit collage
  const outfitImageHtml = createOutfitCollageHtml(outfit.items);
  
  card.innerHTML = `
    <div class="outfit-image">
      ${outfitImageHtml}
    </div>
    <div class="outfit-info">
      <div class="outfit-name">${outfit.name}</div>
      <div class="outfit-category">${outfit.style}</div>
      <div class="outfit-description">${outfit.description}</div>
    </div>
    <div class="swipe-feedback feedback-like">❤️</div>
    <div class="swipe-feedback feedback-nope">✕</div>
  `;
  
  return card;
}

function createOutfitCollageHtml(items) {
  // Create a 2x2 grid of items
  const maxItems = 4;
  let html = '';
  
  for (let i = 0; i < maxItems; i++) {
    const item = items[i];
    if (item) {
      html += `
        <div class="outfit-item-image">
          <img src="${item.images[0].data}" alt="${item.name}">
        </div>
      `;
    } else {
      html += `
        <div class="outfit-item-image">
          <span style="font-size: 0.7rem; color: #999;">+</span>
        </div>
      `;
    }
  }
  
  return html;
}

// Setup Card Events
function setupCardEvents(card) {
  // Mouse events
  card.addEventListener('mousedown', handleStart);
  card.addEventListener('mousemove', handleMove);
  card.addEventListener('mouseup', handleEnd);
  card.addEventListener('mouseleave', handleEnd);
  
  // Touch events
  card.addEventListener('touchstart', handleStart, { passive: false });
  card.addEventListener('touchmove', handleMove, { passive: false });
  card.addEventListener('touchend', handleEnd);
}

// Handle Start (Mouse/Touch)
function handleStart(e) {
  e.preventDefault();
  isDragging = true;
  currentCard.classList.add('dragging');
  
  const clientX = e.clientX || e.touches[0].clientX;
  const clientY = e.clientY || e.touches[0].clientY;
  
  startX = clientX;
  startY = clientY;
  currentX = clientX;
  currentY = clientY;
}

// Handle Move (Mouse/Touch)
function handleMove(e) {
  if (!isDragging || !currentCard) return;
  
  e.preventDefault();
  
  const clientX = e.clientX || e.touches[0].clientX;
  const clientY = e.clientY || e.touches[0].clientY;
  
  currentX = clientX;
  currentY = clientY;
  
  const deltaX = currentX - startX;
  const deltaY = currentY - startY;
  
  const rotation = deltaX * 0.1;
  const opacity = Math.max(0.5, 1 - Math.abs(deltaX) / 300);
  
  currentCard.style.transform = `translate(${deltaX}px, ${deltaY}px) rotate(${rotation}deg)`;
  currentCard.style.opacity = opacity;
  
  // Show feedback
  const likeFeedback = currentCard.querySelector('.feedback-like');
  const nopeFeedback = currentCard.querySelector('.feedback-nope');
  
  if (deltaX > 50) {
    likeFeedback.style.opacity = Math.min(1, deltaX / 100);
    nopeFeedback.style.opacity = 0;
    currentCard.style.borderColor = '#4CAF50';
  } else if (deltaX < -50) {
    nopeFeedback.style.opacity = Math.min(1, Math.abs(deltaX) / 100);
    likeFeedback.style.opacity = 0;
    currentCard.style.borderColor = '#F44336';
  } else {
    likeFeedback.style.opacity = 0;
    nopeFeedback.style.opacity = 0;
    currentCard.style.borderColor = 'transparent';
  }
}

// Handle End (Mouse/Touch)
function handleEnd(e) {
  if (!isDragging || !currentCard) return;
  
  isDragging = false;
  currentCard.classList.remove('dragging');
  
  const deltaX = currentX - startX;
  const threshold = 100;
  
  if (Math.abs(deltaX) > threshold) {
    // Card swiped
    if (deltaX > 0) {
      swipeRight();
    } else {
      swipeLeft();
    }
  } else {
    // Return to center
    currentCard.style.transform = '';
    currentCard.style.opacity = '';
    currentCard.style.borderColor = '';
    
    // Hide feedback
    currentCard.querySelector('.feedback-like').style.opacity = 0;
    currentCard.querySelector('.feedback-nope').style.opacity = 0;
  }
}

// Swipe Right (Like)
function swipeRight() {
  if (!currentCard) return;
  
  const outfit = generatedOutfits[currentOutfitIndex];
  likedOutfits.push(outfit);
  
  currentCard.classList.add('swiped-right');
  nextCard();
}

// Swipe Left (Dislike)
function swipeLeft() {
  if (!currentCard) return;
  
  currentCard.classList.add('swiped-left');
  nextCard();
}

// Next Card - Fixed
function nextCard() {
  viewedOutfits++;
  currentOutfitIndex++;
  
  setTimeout(() => {
    if (currentOutfitIndex >= generatedOutfits.length) {
      showCompletionMessage();
      return;
    }
    
    const cardStack = document.getElementById('card-stack');
    if (currentCard) {
      try {
        cardStack.removeChild(currentCard);
      } catch (error) {
        console.warn('Card already removed');
      }
    }
    
    // Add new card at the back
    const nextOutfitIndex = currentOutfitIndex + 2;
    if (nextOutfitIndex < generatedOutfits.length) {
      const newCard = createOutfitCard(generatedOutfits[nextOutfitIndex], 2);
      cardStack.appendChild(newCard);
    }
    
    // Update current card
    currentCard = cardStack.querySelector('.outfit-card');
    if (currentCard) {
      setupCardEvents(currentCard);
      // Animate other cards forward
      const cards = cardStack.querySelectorAll('.outfit-card');
      cards.forEach((card, index) => {
        card.style.zIndex = 10 - index;
        card.style.transform = `scale(${1 - index * 0.05}) translateY(${index * 5}px)`;
      });
    }
    
    updateCounter();
  }, 300);
}

// Button Actions
function likeCard() {
  swipeRight();
}

function rejectCard() {
  swipeLeft();
}

// Update Counter
function updateCounter() {
  document.getElementById('current-count').textContent = currentOutfitIndex + 1;
  document.getElementById('total-count').textContent = generatedOutfits.length;
}

// Show Completion Message
function showCompletionMessage() {
  const cardStack = document.getElementById('card-stack');
  cardStack.innerHTML = `
    <div class="completion-message" style="
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
      text-align: center;
      background: var(--background-color);
      border-radius: var(--border-radius);
      box-shadow: var(--shadow);
      padding: 2rem;
    ">
      <h2 style="color: var(--primary-color); margin-bottom: 1rem;">🎉 Готово!</h2>
      <p style="margin-bottom: 2rem; color: var(--text-color);">Вы просмотрели все образы!</p>
      <p style="margin-bottom: 2rem; color: var(--gray-dark);">Понравилось: ${likedOutfits.length} из ${generatedOutfits.length}</p>
      <div style="display: flex; gap: 1rem;">
        <button class="start-btn" onclick="restartSwiping()">Начать заново</button>
        <button class="btn" onclick="showPage('favorites')" style="
          background: var(--accent-color);
          color: white;
          border: none;
          padding: 1rem 2rem;
          border-radius: var(--border-radius-small);
          cursor: pointer;
        ">Смотреть избранное</button>
      </div>
    </div>
  `;
}

// Restart Swiping
function restartSwiping() {
  currentOutfitIndex = 0;
  viewedOutfits = 0;
  initializeSwipeCards();
}

// Update Favorites
function updateFavorites() {
  const favoritesGrid = document.getElementById('favorites-grid');
  const emptyFavorites = document.getElementById('empty-favorites');
  
  if (likedOutfits.length === 0) {
    favoritesGrid.style.display = 'none';
    emptyFavorites.style.display = 'block';
  } else {
    favoritesGrid.style.display = 'grid';
    emptyFavorites.style.display = 'none';
    
    favoritesGrid.innerHTML = likedOutfits.map(outfit => `
      <div class="favorite-card" onclick="showOutfitModal('${outfit.name}')">
        <div class="favorite-image" style="background: ${outfit.color};">
          ${outfit.name}
        </div>
        <div class="favorite-info">
          <div class="favorite-name">${outfit.name}</div>
          <div class="favorite-category">${outfit.category}</div>
          <div class="favorite-description">${outfit.description}</div>
        </div>
      </div>
    `).join('');
  }
}

// Update Stats
function updateStats() {
  document.getElementById('viewed-count').textContent = viewedOutfits;
  document.getElementById('liked-count').textContent = likedOutfits.length;
  
  const matchRate = viewedOutfits > 0 ? Math.round((likedOutfits.length / viewedOutfits) * 100) : 0;
  document.getElementById('match-rate').textContent = matchRate + '%';
  
  updateUserWardrobeDisplay();
}

function updateUserWardrobeDisplay() {
  const wardrobeGrid = document.getElementById('user-wardrobe-grid');
  if (!wardrobeGrid) return;
  
  if (userWardrobe.length === 0) {
    wardrobeGrid.innerHTML = `
      <div class="empty-wardrobe">
        <h3>Ваш гардероб пуст</h3>
        <p>Добавьте фотографии своей одежды, чтобы AI мог создавать персональные образы</p>
        <button class="start-btn" onclick="showPage('upload')">
          Добавить одежду
        </button>
      </div>
    `;
    return;
  }
  
  // Filter items based on current category
  const filteredItems = currentFilterCategory === 'all' 
    ? userWardrobe 
    : userWardrobe.filter(item => item.category === currentFilterCategory);
  
  wardrobeGrid.innerHTML = filteredItems.map(item => `
    <div class="wardrobe-item" onclick="showItemDetail('${item.id}')">
      <div class="wardrobe-item-image">
        <img src="${item.images[0].data}" alt="${item.name}">
      </div>
      <div class="wardrobe-item-info">
        <div class="wardrobe-item-name">${item.name}</div>
        <div class="wardrobe-item-category">${item.category}</div>
        <div class="ai-characteristics">
          ${item.aiAnalysis.color} • ${item.aiAnalysis.material} • ${item.aiAnalysis.style}
        </div>
      </div>
    </div>
  `).join('');
}

function setupCategoryFilters() {
  const filterButtons = document.querySelectorAll('.filter-btn');
  filterButtons.forEach(btn => {
    btn.addEventListener('click', function() {
      // Remove active class from all buttons
      filterButtons.forEach(b => b.classList.remove('active'));
      // Add active class to clicked button
      this.classList.add('active');
      
      // Update current filter
      currentFilterCategory = this.dataset.category;
      
      // Update display
      updateUserWardrobeDisplay();
    });
  });
}

function showItemDetail(itemId) {
  const item = userWardrobe.find(i => i.id == itemId);
  if (!item) return;
  
  const modal = document.getElementById('outfit-modal');
  const modalBody = document.getElementById('modal-body');
  
  modalBody.innerHTML = `
    <div class="item-detail">
      <div class="item-image" style="margin-bottom: 1rem;">
        <img src="${item.images[0].data}" alt="${item.name}" style="width: 100%; max-height: 300px; object-fit: cover; border-radius: 8px;">
      </div>
      <h3 style="margin-bottom: 0.5rem;">${item.name}</h3>
      <div class="item-category" style="margin-bottom: 1rem; color: #666; text-transform: uppercase; font-size: 0.8rem;">${item.category}</div>
      <div class="ai-analysis-details">
        <h4 style="margin-bottom: 0.5rem;">AI Анализ:</h4>
        <p><strong>Тип:</strong> ${item.aiAnalysis.type}</p>
        <p><strong>Цвет:</strong> ${item.aiAnalysis.color}</p>
        <p><strong>Материал:</strong> ${item.aiAnalysis.material}</p>
        <p><strong>Стиль:</strong> ${item.aiAnalysis.style}</p>
      </div>
    </div>
  `;
  
  modal.classList.add('active');
}

// Show Outfit Modal
function showOutfitModal(outfitName) {
  const outfit = likedOutfits.find(o => o.name === outfitName);
  if (!outfit) return;
  
  const modal = document.getElementById('outfit-modal');
  const modalBody = document.getElementById('modal-body');
  
  modalBody.innerHTML = `
    <div class="outfit-image" style="background: ${outfit.color}; height: 300px; margin-bottom: 1rem; border-radius: var(--border-radius-small);">
      ${outfit.name}
    </div>
    <h3 style="margin-bottom: 0.5rem;">${outfit.name}</h3>
    <div class="outfit-category" style="margin-bottom: 1rem;">${outfit.category}</div>
    <p style="color: var(--gray-dark);">${outfit.description}</p>
  `;
  
  modal.classList.add('active');
}

// Close Modal
function closeModal() {
  document.getElementById('outfit-modal').classList.remove('active');
}

// Corrected File Upload Setup
function setupFileUpload() {
  const fileInput = document.getElementById('file-input');
  const dropZone = document.getElementById('drop-zone');
  
  if (!fileInput || !dropZone) {
    console.warn('Upload elements not found');
    return;
  }
  
  try {
    // File input change handler
    fileInput.addEventListener('change', function(e) {
      const files = Array.from(e.target.files);
      files.forEach(file => processFile(file));
    });
    
    // Drag and drop handlers
    dropZone.addEventListener('dragover', function(e) {
      e.preventDefault();
      dropZone.classList.add('dragover');
    });
    
    dropZone.addEventListener('dragleave', function(e) {
      e.preventDefault();
      if (!dropZone.contains(e.relatedTarget)) {
        dropZone.classList.remove('dragover');
      }
    });
    
    dropZone.addEventListener('drop', function(e) {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      const files = Array.from(e.dataTransfer.files);
      files.forEach(file => processFile(file));
    });
    
    console.log('File upload setup completed successfully');
  } catch (error) {
    console.error('Error setting up file upload:', error);
  }
}

// Process individual files
function processFile(file) {
  if (!file.type.startsWith('image/')) {
    showToast('Пожалуйста, выберите файл изображения');
    return;
  }
  
  if (file.size > 5 * 1024 * 1024) {
    showToast('Файл слишком большой (максимум 5MB)');
    return;
  }
  
  const reader = new FileReader();
  reader.onload = function(e) {
    const imageData = e.target.result;
    displayImagePreview(imageData, file.name);
  };
  reader.onerror = function() {
    showToast('Ошибка при чтении файла');
  };
  reader.readAsDataURL(file);
}

// Display image preview with form
function displayImagePreview(imageData, filename) {
  const previewContainer = document.getElementById('preview-container');
  if (!previewContainer) {
    console.error('Preview container not found');
    return;
  }
  
  const previewId = Date.now() + Math.random();
  
  // Simulate AI analysis
  const aiAnalysis = simulateAIAnalysis();
  
  const previewHtml = `
    <div class="preview-item" id="preview-${previewId}">
      <img src="${imageData}" class="preview-image" alt="${filename}">
      <div class="preview-info">
        <div class="ai-analysis-result">
          <strong>AI Анализ:</strong> ${aiAnalysis.color} ${aiAnalysis.type}<br>
          <small>Материал: ${aiAnalysis.material}, Стиль: ${aiAnalysis.style}</small>
        </div>
        <div class="preview-fields">
          <div class="preview-field">
            <label>Название:</label>
            <input type="text" id="name-${previewId}" value="${aiAnalysis.color} ${aiAnalysis.type.toLowerCase()}" placeholder="Название предмета">
          </div>
          <div class="preview-field">
            <label>Категория:</label>
            <select id="category-${previewId}">
              <option value="Верх" ${aiAnalysis.category === 'Верх' ? 'selected' : ''}>Верх</option>
              <option value="Низ" ${aiAnalysis.category === 'Низ' ? 'selected' : ''}>Низ</option>
              <option value="Обувь" ${aiAnalysis.category === 'Обувь' ? 'selected' : ''}>Обувь</option>
              <option value="Верхняя одежда" ${aiAnalysis.category === 'Верхняя одежда' ? 'selected' : ''}>Верхняя одежда</option>
              <option value="Аксессуары" ${aiAnalysis.category === 'Аксессуары' ? 'selected' : ''}>Аксессуары</option>
            </select>
          </div>
        </div>
        <button class="save-preview-btn" onclick="saveClothingItemFromPreview('${previewId}', '${imageData}', '${filename}')">
          Сохранить предмет
        </button>
      </div>
    </div>
  `;
  
  previewContainer.innerHTML += previewHtml;
}

// Save clothing item from preview
function saveClothingItemFromPreview(previewId, imageData, filename) {
  const name = document.getElementById(`name-${previewId}`).value.trim();
  const category = document.getElementById(`category-${previewId}`).value;
  
  if (!name) {
    showToast('Пожалуйста, введите название предмета');
    return;
  }
  
  // Simulate AI analysis again for consistency
  const aiAnalysis = simulateAIAnalysis();
  
  const wardrobeItem = {
    id: Date.now() + Math.random(),
    name: name,
    category: category,
    images: [{ data: imageData, name: filename }],
    aiAnalysis: aiAnalysis,
    dateAdded: new Date().toISOString()
  };
  
  userWardrobe.push(wardrobeItem);
  saveUserWardrobe();
  
  // Remove preview item
  const previewElement = document.getElementById(`preview-${previewId}`);
  if (previewElement) {
    previewElement.remove();
  }
  
  showToast('Предмет успешно добавлен в ваш гардероб!');
  updateUserWardrobeDisplay();
  updateWardrobeSummary();
}

// Toast notification function
function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: var(--primary-color);
    color: white;
    padding: 12px 20px;
    border-radius: var(--border-radius-small);
    box-shadow: var(--shadow);
    z-index: 1000;
    transform: translateX(100%);
    transition: var(--transition);
  `;
  
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.style.transform = 'translateX(0)';
  }, 100);
  
  setTimeout(() => {
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 300);
  }, 3000);
}

// File Validation Function
function validateFile(file) {
  // Check file type
  if (!allowedTypes.includes(file.type)) {
    showNotification(`Неподдерживаемый тип файла: ${file.name}`, 'error');
    return false;
  }
  
  // Check file size
  if (file.size > maxFileSize) {
    showNotification(`Файл слишком большой: ${file.name} (макс. 5MB)`, 'error');
    return false;
  }
  
  return true;
}







function simulateAIAnalysis() {
  const colors = aiAnalysisData.colors;
  const styles = aiAnalysisData.styles;
  const materials = aiAnalysisData.materials;
  
  // Randomly select from each category
  const color = colors[Math.floor(Math.random() * colors.length)];
  const style = styles[Math.floor(Math.random() * styles.length)];
  const material = materials[Math.floor(Math.random() * materials.length)];
  
  // Select clothing type from random category
  const categories = Object.keys(aiAnalysisData.clothingTypes);
  const randomCategory = categories[Math.floor(Math.random() * categories.length)];
  const types = aiAnalysisData.clothingTypes[randomCategory];
  const type = types[Math.floor(Math.random() * types.length)];
  
  return {
    color: color,
    style: style,
    material: material,
    type: type,
    category: randomCategory
  };
}

function detectCategoryFromType(type) {
  for (const [category, types] of Object.entries(aiAnalysisData.clothingTypes)) {
    if (types.includes(type)) {
      return category;
    }
  }
  return 'Верх'; // Default
}



function updateWardrobeSummary() {
  const summaryElement = document.getElementById('wardrobe-summary');
  if (summaryElement && userWardrobe.length > 0) {
    summaryElement.innerHTML = `
      <div style="background: var(--color-very-light); padding: 2rem; border-radius: var(--border-radius); text-align: center; margin-top: 2rem;">
        <h3>Ваш гардероб: ${userWardrobe.length} предметов</h3>
        <p style="color: var(--text-secondary); margin-bottom: 1.5rem;">Предметы успешно добавлены в ваш гардероб!</p>
        <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
          <button class="start-btn" onclick="showPage('wardrobe')">
            Посмотреть гардероб
          </button>
          ${userWardrobe.length >= 3 ? '<button class="start-btn" onclick="startSwiping()">Создать образы</button>' : '<button class="btn" onclick="resetUploadArea()" style="background: var(--secondary-color); color: var(--color-white); border: none; padding: 1rem 2rem; border-radius: var(--border-radius-small); cursor: pointer;">Добавить еще</button>'}
        </div>
      </div>
    `;
    summaryElement.style.display = 'block';
  } else if (summaryElement) {
    summaryElement.style.display = 'none';
  }
}

// Modal Functions
function closeAddClothesModal() {
  const modal = document.getElementById('add-clothes-modal');
  if (modal) {
    modal.classList.remove('active');
  }
}

function saveUserWardrobe() {
  try {
    // Use in-memory storage instead of localStorage due to sandboxed environment
    // In a real app, this would save to localStorage or a backend
    console.log('Wardrobe saved:', userWardrobe);
  } catch (error) {
    console.log('Storage not available, using in-memory storage');
  }
}

function loadUserWardrobe() {
  try {
    // Use in-memory storage instead of localStorage due to sandboxed environment  
    // In a real app, this would load from localStorage or a backend
    userWardrobe = userWardrobe || [];
  } catch (error) {
    userWardrobe = [];
  }
}

function showSettings() {
  alert('Настройки будут добавлены в следующих версиях! ⚙️');
}

// Close modals on background click
document.getElementById('outfit-modal').addEventListener('click', function(e) {
  if (e.target === this) {
    closeModal();
  }
});

document.getElementById('add-clothes-modal').addEventListener('click', function(e) {
  if (e.target === this) {
    closeAddClothesModal();
  }
});

// Buy button alert
document.addEventListener('click', function(e) {
  if (e.target.classList.contains('buy-btn')) {
    alert('Перенаправление в интернет-магазин будет добавлено в будущих версиях! 🛒');
  }
});

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
  if (currentPage === 'swipe' && currentCard && generatedOutfits.length > 0) {
    if (e.key === 'ArrowLeft') {
      rejectCard();
    } else if (e.key === 'ArrowRight') {
      likeCard();
    }
  }
});

// Prevent context menu on long press (mobile)
document.addEventListener('contextmenu', function(e) {
  if (e.target.closest('.outfit-card')) {
    e.preventDefault();
  }
});

// Update stats when wardrobe changes
// New Functions for Saved Clothes Page
function showPage(pageId) {
  try {
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
      page.classList.remove('active');
    });
    
    // Show selected page
    const targetPage = document.getElementById(pageId + '-page');
    if (targetPage) {
      targetPage.classList.add('active');
    } else {
      console.error(`Page not found: ${pageId}`);
      return;
    }
    
    currentPage = pageId;
    
    // Update navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    
    const activeBtn = document.querySelector(`[data-page="${pageId}"]`);
    if (activeBtn) {
      activeBtn.classList.add('active');
    }
    
    // Update page content based on page
    switch (pageId) {
      case 'favorites':
        updateFavorites();
        break;
      case 'wardrobe':
        updateStats();
        updateUserWardrobeDisplay();
        break;
      case 'saved':
        updateSavedClothesDisplay();
        break;
      case 'upload':
        resetUploadArea();
        break;
    }
  } catch (error) {
    console.error('Error showing page:', error);
  }
}

// Setup category filters
function setupSavedPageFilters() {
  // This function is kept for compatibility but not used in this version
  console.log('Saved page filters setup completed');
}



// Show Notification Function
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: ${type === 'error' ? 'var(--color-danger)' : type === 'success' ? 'var(--color-success)' : 'var(--color-accent)'};
    color: white;
    padding: 12px 20px;
    border-radius: var(--border-radius-small);
    box-shadow: var(--shadow);
    z-index: 1000;
    transform: translateX(100%);
    transition: var(--transition);
  `;
  
  document.body.appendChild(notification);
  
  // Animate in
  setTimeout(() => {
    notification.style.transform = 'translateX(0)';
  }, 100);
  
  // Remove after delay
  setTimeout(() => {
    notification.style.transform = 'translateX(100%)';
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 300);
  }, 3000);
}

// Reset Upload Area
function resetUploadArea() {
  const previewContainer = document.getElementById('preview-container');
  if (previewContainer) {
    previewContainer.innerHTML = '';
  }
  
  const fileInput = document.getElementById('file-input');
  if (fileInput) {
    fileInput.value = '';
  }
  
  processingItems = [];
  updateWardrobeSummary();
}

function refreshStats() {
  updateStats();
  updateUserWardrobeDisplay();
  updateWardrobeSummary();
}