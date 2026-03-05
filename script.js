const accessKey = "GrSdCktRI5iKIr5gOML8wv-rtPJiiCwzloHeoG1nsEg";

const state = {
    keyword: "",
    page: 1,
    totalPages: 0,
    images: [],
    allImages: [], // Store ALL images ever loaded (for favorites)
    filters: {
        orientation: "all",
        color: "all",
        sortBy: "relevant"
    },
    favorites: [],
    darkMode: false,
    hasSearched: false,
    currentView: 'grid',
    slideshowInterval: null,
    slideshowIndex: 0
};

const elements = {
    searchForm: document.getElementById("search-form"),
    searchBox: document.getElementById("search-box"),
    searchResult: document.getElementById("search-result"),
    showMorebtn: document.getElementById("show-more-btn"),
    loadingSpinner: document.getElementById("loading-spinner"),
    modal: document.getElementById("image-modal"),
    modalContent: document.querySelector(".modal-content"),
    toast: document.getElementById("toast"),
    themeToggle: document.getElementById("theme-toggle"),
    scrollTop: document.getElementById("scroll-top"),
    homeNav: document.getElementById("home-nav"),
    favoritesNav: document.getElementById("favorites-nav"),
    searchPage: document.getElementById("search-page"),
    favoritesPage: document.getElementById("favorites-page"),
    favoritesGrid: document.getElementById("favorites-grid"),
    favoritesCount: document.getElementById("favorites-count"),
    totalFavorites: document.getElementById("total-favorites"),
    totalLikes: document.getElementById("total-likes"),
    totalDownloads: document.getElementById("total-downloads"),
    favoritesSearch: document.getElementById("favorites-search"),
    clearFavorites: document.getElementById("clear-favorites"),
    orientationFilter: document.getElementById("orientation-filter"),
    colorFilter: document.getElementById("color-filter"),
    sortFilter: document.getElementById("sort-filter"),
    filtersBar: document.querySelector(".filters-bar"),
    confirmModal: document.getElementById("confirm-modal"),
    confirmMessage: document.getElementById("confirm-message"),
    confirmYes: document.getElementById("confirm-yes"),
    confirmNo: document.getElementById("confirm-no"),
    closeConfirm: document.querySelector(".close-confirm"),
    gridView: document.getElementById("grid-view"),
    masonryView: document.getElementById("masonry-view"),
    compactView: document.getElementById("compact-view"),
    slideshowControls: document.getElementById("slideshow-controls"),
    slideshowPrev: document.getElementById("slideshow-prev"),
    slideshowNext: document.getElementById("slideshow-next"),
    slideshowPlay: document.getElementById("slideshow-play"),
    slideshowStop: document.getElementById("slideshow-stop"),
    slideshowSpeed: document.getElementById("slideshow-speed")
};


class ImageSearchApp {
    constructor() {
        this.isLoading = false;
        this.suggestionsTimeout = null;
        this.confirmCallback = null;
        this.scrollTimeout = null;
        this.canLoadMore = true;
        this.loadSavedData();        
        this.init();
        this.bindEvents();
        this.applyTheme();
        this.toggleFiltersVisibility(false);
        this.toggleShowMoreButton(false);
        this.hideSlideshowControls();
    }

    loadSavedData() {
        const savedFavorites = JSON.parse(localStorage.getItem('favorites')) || [];
        state.favorites = savedFavorites;
        const savedAllImages = JSON.parse(localStorage.getItem('allImages')) || [];
        state.allImages = savedAllImages;
        state.darkMode = localStorage.getItem('darkMode') === 'true' || false;
       
        const savedView = localStorage.getItem('currentView');
        if (savedView && ['grid', 'masonry', 'compact'].includes(savedView)) {
            state.currentView = savedView;
        } 
        state.images = [];
    }

    init() {
        this.setupLazyLoading();
        this.updateFavoritesCount();
        this.setView(state.currentView, false);
    }

    bindEvents() {
        // Search form
        elements.searchForm.addEventListener("submit", (e) => {
            e.preventDefault();
            this.removeSuggestions();
            this.handleSearch(true);
        });

        // live search suggestions
        elements.searchBox.addEventListener("input", () => {
            clearTimeout(this.suggestionsTimeout);
            const query = elements.searchBox.value.trim();
            
            if (query.length >= 2) {
                this.suggestionsTimeout = setTimeout(() => {
                    this.getSuggestions(query);
                }, 300);
            } else {
                this.removeSuggestions();
            }
        });

        elements.searchBox.addEventListener("blur", () => {
            setTimeout(() => {
                this.removeSuggestions();
            }, 200);
        });
        elements.showMorebtn.addEventListener("click", () => {
            this.loadMore();
        });
        elements.themeToggle?.addEventListener("click", () => {
            this.toggleTheme();
        });

        elements.gridView?.addEventListener("click", () => {
            this.setView('grid');
        });

        elements.masonryView?.addEventListener("click", () => {
            this.setView('masonry');
        });

        elements.compactView?.addEventListener("click", () => {
            this.setView('compact');
        });

        elements.slideshowPrev?.addEventListener("click", () => {
            this.slideshowPrev();
        });

        elements.slideshowNext?.addEventListener("click", () => {
            this.slideshowNext();
        });

        elements.slideshowPlay?.addEventListener("click", () => {
            if (state.slideshowInterval) {
                this.slideshowStop();
            } else {
                this.slideshowPlay();
            }
        });

        elements.slideshowStop?.addEventListener("click", () => {
            this.slideshowStop();
            this.setView('grid');
        });

        elements.slideshowSpeed?.addEventListener("change", (e) => {
            if (state.currentView === 'slideshow' && state.slideshowInterval) {
                this.slideshowStop();
                this.slideshowPlay(parseInt(e.target.value));
            }
        });

        // scroll to top
        elements.scrollTop?.addEventListener("click", () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        // navigation
        elements.homeNav?.addEventListener("click", () => {
            this.showPage('search');
        });

        elements.favoritesNav?.addEventListener("click", () => {
            this.showPage('favorites');
        });

        elements.orientationFilter?.addEventListener("change", (e) => {
            if (state.hasSearched) {
                state.filters.orientation = e.target.value;
                this.handleSearch(true);
            }
        });

        elements.colorFilter?.addEventListener("change", (e) => {
            if (state.hasSearched) {
                state.filters.color = e.target.value;
                this.handleSearch(true);
            }
        });

        elements.sortFilter?.addEventListener("change", (e) => {
            if (state.hasSearched) {
                state.filters.sortBy = e.target.value;
                this.handleSearch(true);
            }
        });

        elements.favoritesSearch?.addEventListener("input", (e) => {
            this.searchFavorites(e.target.value);
        });

        elements.clearFavorites?.addEventListener("click", () => {
            this.showConfirmModal("Clear all favorites?", () => {
                this.clearAllFavorites();
            });
        });

        if (elements.confirmYes) {
            elements.confirmYes.addEventListener("click", () => {
                if (this.confirmCallback) {
                    this.confirmCallback();
                }
                this.closeConfirmModal();
            });
        }

        if (elements.confirmNo) {
            elements.confirmNo.addEventListener("click", () => {
                this.closeConfirmModal();
            });
        }

        if (elements.closeConfirm) {
            elements.closeConfirm.addEventListener("click", () => {
                this.closeConfirmModal();
            });
        }

        if (elements.confirmModal) {
            elements.confirmModal.addEventListener("click", (e) => {
                if (e.target === elements.confirmModal) {
                    this.closeConfirmModal();
                }
            });
        }

        window.addEventListener("scroll", () => {
            if (this.scrollTimeout) {
                clearTimeout(this.scrollTimeout);
            }
            this.scrollTimeout = setTimeout(() => {
                this.handleInfiniteScroll();
                this.toggleScrollTop();
            }, 100);
        });

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                this.closeModal();
                this.closeConfirmModal();
                this.removeSuggestions();
                if (state.currentView === 'slideshow') {
                    this.slideshowStop();
                    this.setView('grid');
                }
            }
            if (e.key === '1') this.setView('grid');
            if (e.key === '2') this.setView('masonry');
            if (e.key === '3') this.setView('compact');
            
            if (state.currentView === 'slideshow') {
                if (e.key === 'ArrowLeft') this.slideshowPrev();
                if (e.key === 'ArrowRight') this.slideshowNext();
                if (e.key === ' ') {
                    e.preventDefault();
                    if (state.slideshowInterval) {
                        this.slideshowStop();
                    } else {
                        this.slideshowPlay();
                    }
                }
            }
        });
        document.addEventListener("click", (e) => {
            if (!elements.searchForm.contains(e.target)) {
                this.removeSuggestions();
            }
        });
    }
    setView(view, savePreference = true) {
        if (state.currentView === 'slideshow') {
            this.slideshowStop();
        }

        state.currentView = view;
        
        if (savePreference) {
            localStorage.setItem('currentView', view);
        }
        
        elements.searchResult.classList.remove('grid-view', 'masonry-view', 'compact-view', 'slideshow-view');
        elements.searchResult.classList.add(`${view}-view`);
        
        elements.gridView?.classList.remove('active');
        elements.masonryView?.classList.remove('active');
        elements.compactView?.classList.remove('active');
        
        switch(view) {
            case 'grid':
                elements.gridView?.classList.add('active');
                this.hideSlideshowControls();
                break;
            case 'masonry':
                elements.masonryView?.classList.add('active');
                this.hideSlideshowControls();
                break;
            case 'compact':
                elements.compactView?.classList.add('active');
                this.hideSlideshowControls();
                break;
        }
        
        if (state.images.length > 0) {
            this.displayImages(state.images, false);
        }
    }

    showSlideshowControls() {
        if (elements.slideshowControls) {
            elements.slideshowControls.style.display = 'flex';
        }
    }

    hideSlideshowControls() {
        if (elements.slideshowControls) {
            elements.slideshowControls.style.display = 'none';
        }
    }

    startSlideshow() {
        if (state.images.length === 0) return;
        state.slideshowIndex = 0;
        this.showSlideshowImage(state.slideshowIndex);
    }

    showSlideshowImage(index) {
        if (state.images.length === 0) return;
        
        state.slideshowIndex = (index + state.images.length) % state.images.length;
        const image = state.images[state.slideshowIndex];
        
        elements.searchResult.innerHTML = '';
        
        const slideshowContainer = document.createElement('div');
        slideshowContainer.className = 'slideshow-container';
        
        const isFavorite = state.favorites.includes(image.id);
        
        slideshowContainer.innerHTML = `
            <div class="slideshow-image-wrapper">
                <img src="${image.urls.regular}" alt="${image.alt_description || 'Image'}" class="slideshow-image">
                <div class="slideshow-caption">
                    <div class="slideshow-photographer">
                        <span>${image.user.name}</span>
                    </div>
                    <div class="slideshow-stats">
                        <span>❤️ ${image.likes}</span>
                    </div>
                    <div class="slideshow-actions">
                        <button class="slideshow-action download" title="Download">⬇️</button>
                        <button class="slideshow-action favorite" title="${isFavorite ? 'Remove' : 'Favorite'}">
                            ${isFavorite ? '❤️' : '🤍'}
                        </button>
                    </div>
                </div>
            </div>
            <div class="slideshow-counter">
                ${state.slideshowIndex + 1} / ${state.images.length}
            </div>
        `;
        
        elements.searchResult.appendChild(slideshowContainer);
        
        slideshowContainer.querySelector('.download').addEventListener('click', (e) => {
            e.stopPropagation();
            this.downloadImage(image);
        });

        slideshowContainer.querySelector('.favorite').addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleFavorite(image);
            
            const btn = e.currentTarget;
            btn.innerHTML = state.favorites.includes(image.id) ? '❤️' : '🤍';
            btn.title = state.favorites.includes(image.id) ? 'Remove' : 'Favorite';
        });

        slideshowContainer.querySelector('.slideshow-image').addEventListener('click', () => {
            this.openModal(image);
        });
    }

    slideshowNext() {
        this.showSlideshowImage(state.slideshowIndex + 1);
    }

    slideshowPrev() {
        this.showSlideshowImage(state.slideshowIndex - 1);
    }

    slideshowPlay(speed = 3000) {
        if (state.slideshowInterval) {
            clearInterval(state.slideshowInterval);
        }
        state.slideshowInterval = setInterval(() => {
            this.slideshowNext();
        }, speed);
        
        if (elements.slideshowPlay) {
            elements.slideshowPlay.innerHTML = '⏸️';
            elements.slideshowPlay.title = 'Pause';
        }
    }

    slideshowStop() {
        if (state.slideshowInterval) {
            clearInterval(state.slideshowInterval);
            state.slideshowInterval = null;
        }
        
        if (elements.slideshowPlay) {
            elements.slideshowPlay.innerHTML = '▶️';
            elements.slideshowPlay.title = 'Play';
        }
    }

    showConfirmModal(message, callback) {
        if (elements.confirmMessage) {
            elements.confirmMessage.textContent = message;
        }
        this.confirmCallback = callback;
        elements.confirmModal.style.display = "block";
        document.body.style.overflow = "hidden";
    }

    closeConfirmModal() {
        elements.confirmModal.style.display = "none";
        document.body.style.overflow = "auto";
        this.confirmCallback = null;
    }

    toggleFiltersVisibility(show) {
        if (elements.filtersBar) {
            elements.filtersBar.style.display = show ? 'flex' : 'none';
        }
    }

    toggleShowMoreButton(show) {
        if (elements.showMorebtn) {
            elements.showMorebtn.style.display = show ? 'block' : 'none';
        }
    }

    async handleSearch(reset = true) {
        const query = elements.searchBox.value.trim();
        if (!query) {
            this.showToast("Please enter a search term", "error");
            return;
        }

        try {
            this.setLoading(true);
            
            if (reset) {
                this.clearResults();
                state.page = 1;
                state.images = [];
            }

            state.keyword = query;
            state.hasSearched = true;
            
            this.toggleFiltersVisibility(true);
            
            const images = await this.fetchImages();
            
            if (images.length === 0) {
                if (reset) {
                    this.showNoResults();
                }
                this.toggleShowMoreButton(false);
                return;
            }

            state.images = [...state.images, ...images];
            this.displayImages(images, true);
            
            if (state.page < state.totalPages) {
                this.toggleShowMoreButton(true);
            } else {
                this.toggleShowMoreButton(false);
            }
            
        } catch (error) {
            console.error("Search failed:", error);
            if (error.message !== "No images found") {
                this.showToast("Failed to fetch images", "error");
            }
        } finally {
            this.setLoading(false);
        }
    }

    async fetchImages() {
        const url = this.buildApiUrl();
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        state.totalPages = data.total_pages;
        
        return data.results || [];
    }

    buildApiUrl() {
        let url = `https://api.unsplash.com/search/photos?page=${state.page}&query=${state.keyword}&client_id=${accessKey}&per_page=20`;
        
        if (state.filters.orientation !== "all") {
            url += `&orientation=${state.filters.orientation}`;
        }
        
        if (state.filters.color !== "all") {
            url += `&color=${state.filters.color}`;
        }
        
        if (state.filters.sortBy === "latest") {
            url += `&order_by=latest`;
        }
        
        return url;
    }

    displayImages(images, append = false) {
        if (state.currentView === 'slideshow') {
            this.startSlideshow();
            return;
        }
        
        const fragment = document.createDocumentFragment();
        
        images.forEach((image, index) => {
            const card = this.createImageCard(image, index);
            fragment.appendChild(card);
        });
        
        if (append) {
            elements.searchResult.appendChild(fragment);
        } else {
            elements.searchResult.innerHTML = '';
            elements.searchResult.appendChild(fragment);
        }
    }

    createImageCard(image, index) {
        const card = document.createElement("div");
        card.className = "image-card";
        
        const isFavorite = state.favorites.includes(image.id);
        
        card.innerHTML = `
            <div class="image-container">
                <img src="${image.urls.small}" alt="${image.alt_description || 'Image'}" loading="lazy">
                <div class="image-overlay">
                    <div class="photographer-info">
                        <span>${image.user.name}</span>
                    </div>
                    <div class="image-stats">
                        <span>❤️ ${image.likes}</span>
                    </div>
                </div>
                <div class="image-actions">
                    <button class="action-btn download" title="Download">⬇️</button>
                    <button class="action-btn favorite" data-id="${image.id}" title="${isFavorite ? 'Remove' : 'Favorite'}">
                        ${isFavorite ? '❤️' : '🤍'}
                    </button>
                </div>
            </div>
        `;

        card.querySelector('.download').addEventListener('click', (e) => {
            e.stopPropagation();
            this.downloadImage(image);
        });

        card.querySelector('.favorite').addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleFavorite(image, card);
        });

        card.addEventListener('click', () => {
            this.openModal(image);
        });

        return card;
    }

    // Live search suggestions
    async getSuggestions(query) {
        try {
            const response = await fetch(`https://api.unsplash.com/search/collections?page=1&query=${query}&client_id=${accessKey}&per_page=10`);
            const data = await response.json();
            
            const uniqueSuggestions = [...new Set(data.results.map(r => r.title))];
            this.displaySuggestions(uniqueSuggestions.slice(0, 5));
            
        } catch (error) {
            console.error("Error fetching suggestions:", error);
        }
    }

    displaySuggestions(suggestions) {
        this.removeSuggestions();
        
        if (suggestions.length === 0) return;
        
        const dropdown = document.createElement('div');
        dropdown.className = 'suggestions-dropdown';
        
        suggestions.forEach(text => {
            const item = document.createElement('div');
            item.className = 'suggestion-item';
            item.textContent = text;
            item.addEventListener('click', () => {
                elements.searchBox.value = text;
                this.removeSuggestions();
                this.handleSearch(true);
            });
            dropdown.appendChild(item);
        });
        
        elements.searchForm.appendChild(dropdown);
    }

    removeSuggestions() {
        const existing = document.querySelector('.suggestions-dropdown');
        if (existing) existing.remove();
    }

    openModal(image) {
        elements.modal.style.display = "block";
        document.body.style.overflow = "hidden";
        
        const tags = image.tags?.map(tag => `<span class="tag">${tag.title}</span>`).join('') || '';
        const isFavorite = state.favorites.includes(image.id);
        
        elements.modalContent.innerHTML = `
            <button class="close-modal">&times;</button>
            <div class="modal-header">
                <h2>${image.alt_description || 'Image Details'}</h2>
            </div>
            <div class="modal-body">
                <img src="${image.urls.regular}" alt="${image.alt_description}" class="modal-image">
                <div class="modal-info">
                    <div class="modal-photographer">
                        <img src="${image.user.profile_image.large}" class="modal-avatar">
                        <div>
                            <h3>${image.user.name}</h3>
                            <p>${image.user.location || 'Location unknown'}</p>
                        </div>
                    </div>
                    <div class="modal-stats">
                        <div>❤️ ${image.likes}</div>
                    </div>
                    <div class="modal-tags">
                        ${tags}
                    </div>
                    <div class="modal-actions">
                        <button class="modal-btn download-btn">⬇️ Download</button>
                        <button class="modal-btn favorite-btn ${isFavorite ? 'primary' : ''}">
                            ${isFavorite ? '❤️ Remove' : '🤍 Favorite'}
                        </button>
                    </div>
                </div>
            </div>
        `;

        const closeBtn = elements.modal.querySelector('.close-modal');
        closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.closeModal();
        });

        elements.modal.addEventListener('click', (e) => {
            if (e.target === elements.modal) {
                this.closeModal();
            }
        });

        elements.modal.querySelector('.download-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            this.downloadImage(image);
        });

        elements.modal.querySelector('.favorite-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleFavorite(image);
            
            const btn = e.currentTarget;
            if (state.favorites.includes(image.id)) {
                btn.innerHTML = '❤️ Remove';
                btn.classList.add('primary');
            } else {
                btn.innerHTML = '🤍 Favorite';
                btn.classList.remove('primary');
            }
            
            setTimeout(() => {
                this.closeModal();
            }, 500);
        });
    }

    closeModal() {
        elements.modal.style.display = "none";
        document.body.style.overflow = "auto";
    }

    async downloadImage(image) {
        try {
            this.showToast("Downloading...", "info");
            
            const response = await fetch(image.urls.full);
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            
            const link = document.createElement('a');
            link.href = url;
            link.download = `image-${image.id}.jpg`;
            link.click();
            
            window.URL.revokeObjectURL(url);
            this.showToast("Download complete!", "success");
            
        } catch (error) {
            this.showToast("Download failed", "error");
        }
    }

    toggleFavorite(image, card = null) {
        const index = state.favorites.indexOf(image.id);
        
        if (index === -1) {
            state.favorites.push(image.id);
            
            const imageExists = state.allImages.some(img => img.id === image.id);
            if (!imageExists) {
                state.allImages.push(image);
            }
            
            this.showToast("Added to favorites", "success");
        } else {
            state.favorites.splice(index, 1);
            this.showToast("Removed from favorites", "info");
        }
        
        // save to localStorage
        localStorage.setItem('favorites', JSON.stringify(state.favorites));
        localStorage.setItem('allImages', JSON.stringify(state.allImages));
        this.updateFavoritesCount();        
        this.updateAllFavoriteButtons(image.id);
        if (elements.modal.style.display === 'block') {
            const modalFavBtn = elements.modal.querySelector('.favorite-btn');
            if (modalFavBtn) {
                modalFavBtn.innerHTML = state.favorites.includes(image.id) ? '❤️ Remove' : '🤍 Favorite';
                modalFavBtn.classList.toggle('primary', state.favorites.includes(image.id));
            }
        }
        
        // Re-render favorites page if c'est visible
        if (elements.favoritesPage.style.display === 'block') {
            this.renderFavorites();
        }
    }

    updateAllFavoriteButtons(imageId) {
        const isFavorite = state.favorites.includes(imageId);
        const favoriteButtons = document.querySelectorAll(`.action-btn.favorite[data-id="${imageId}"]`);
        
        favoriteButtons.forEach(btn => {
            btn.innerHTML = isFavorite ? '❤️' : '🤍';
            btn.title = isFavorite ? 'Remove' : 'Favorite';
        });
        
        const allCards = document.querySelectorAll('.image-card');
        allCards.forEach(card => {
            const img = card.querySelector('img');
            if (img && img.src.includes(imageId)) {
                const favBtn = card.querySelector('.favorite');
                if (favBtn) {
                    favBtn.innerHTML = isFavorite ? '❤️' : '🤍';
                    favBtn.title = isFavorite ? 'Remove' : 'Favorite';
                }
            }
        });
    }

    // light/dark mode
    toggleTheme() {
        state.darkMode = !state.darkMode;
        localStorage.setItem('darkMode', state.darkMode);
        this.applyTheme();
    }

    applyTheme() {
        if (state.darkMode) {
            document.body.classList.add('dark-theme');
            elements.themeToggle.innerHTML = '☀️';
        } else {
            document.body.classList.remove('dark-theme');
            elements.themeToggle.innerHTML = '🌙';
        }
    }

    // page navigation
    showPage(page) {
        if (page === 'search') {
            elements.searchPage.style.display = 'block';
            elements.favoritesPage.style.display = 'none';
            elements.homeNav.classList.add('active');
            elements.favoritesNav.classList.remove('active');
        } else {
            elements.searchPage.style.display = 'none';
            elements.favoritesPage.style.display = 'block';
            elements.homeNav.classList.remove('active');
            elements.favoritesNav.classList.add('active');
            this.renderFavorites();
        }
    }

    // favorites page
    renderFavorites() {
        if (!elements.favoritesGrid) return;
        
        const favoriteImages = state.allImages.filter(img => state.favorites.includes(img.id));

        if (favoriteImages.length === 0) {
            elements.favoritesGrid.innerHTML = `
                <div class="empty-favorites">
                    <div style="font-size: 4rem; margin-bottom: 1rem;">❤️</div>
                    <h3>No favorites yet</h3>
                    <p>Start adding images to your collection</p>
                    <button class="explore-btn" onclick="document.getElementById('home-nav').click()">
                        Explore Images
                    </button>
                </div>
            `;
            if (elements.clearFavorites) {
                elements.clearFavorites.style.display = 'none';
            }
        } else {
            elements.favoritesGrid.innerHTML = '';
            favoriteImages.forEach(image => {
                const card = this.createFavoriteCard(image);
                elements.favoritesGrid.appendChild(card);
            });
            if (elements.clearFavorites) {
                elements.clearFavorites.style.display = 'inline-block';
            }
        }

        this.updateFavoritesStats(favoriteImages);
    }

    createFavoriteCard(image) {
        const card = document.createElement('div');
        card.className = 'favorite-card';
        
        card.innerHTML = `
            <div class="image-container">
                <img src="${image.urls.small}" alt="${image.alt_description || 'Favorite'}">
                <span class="favorite-badge">❤️ Favorite</span>
                <button class="remove-favorite" data-id="${image.id}">✕</button>
                <div class="favorite-date">Added to favorites</div>
            </div>
            <div class="image-credit">
                <span>${image.user.name}</span>
            </div>
        `;

        card.addEventListener('click', (e) => {
            if (!e.target.closest('.remove-favorite')) {
                this.openModal(image);
            }
        });

        card.querySelector('.remove-favorite').addEventListener('click', (e) => {
            e.stopPropagation();
            this.removeFromFavorites(image.id);
        });

        return card;
    }

    removeFromFavorites(imageId) {
        state.favorites = state.favorites.filter(id => id !== imageId);
        
        localStorage.setItem('favorites', JSON.stringify(state.favorites));

        this.updateAllFavoriteButtons(imageId);        
        this.renderFavorites();
        this.updateFavoritesCount();
        this.showToast('Removed from favorites', 'info');
    }

    // Search f favorites
    searchFavorites(query) {
        const cards = document.querySelectorAll('.favorite-card');
        const searchTerm = query.toLowerCase();

        cards.forEach(card => {
            const credit = card.querySelector('.image-credit span').textContent.toLowerCase();
            card.style.display = credit.includes(searchTerm) || searchTerm === '' ? 'block' : 'none';
        });
    }

    clearAllFavorites() {
        if (state.favorites.length > 0) {
            state.favorites = [];
            localStorage.setItem('favorites', JSON.stringify([]));
            state.favorites.forEach(id => this.updateAllFavoriteButtons(id));
            
            this.renderFavorites();
            this.updateFavoritesCount();
            this.showToast('Favorites cleared', 'info');
        }
    }

    // updating counts
    updateFavoritesCount() {
        if (elements.favoritesCount) {
            elements.favoritesCount.textContent = state.favorites.length;
            elements.favoritesCount.classList.add('pop');
            setTimeout(() => {
                elements.favoritesCount.classList.remove('pop');
            }, 300);
        }
    }

    updateFavoritesStats(images) {
        if (elements.totalFavorites) {
            elements.totalFavorites.textContent = images.length;
        }
        
        const totalLikes = images.reduce((sum, img) => sum + (img.likes || 0), 0);
        
        if (elements.totalLikes) {
            elements.totalLikes.textContent = totalLikes;
        }
    }

    // Smooth scroll
    handleInfiniteScroll() {
        if (!this.canLoadMore) return;
        if (state.currentView === 'slideshow') return;
        if (this.isLoading) return;
        if (state.page >= state.totalPages) return;
        if (!state.hasSearched) return;
        
        const { scrollY, innerHeight } = window;
        const { scrollHeight } = document.documentElement;
        
        if (scrollY + innerHeight >= scrollHeight - 300) {
            this.canLoadMore = false;
            this.loadMore();
        }
    }

    toggleScrollTop() {
        if (window.scrollY > 500) {
            elements.scrollTop.classList.add('show');
        } else {
            elements.scrollTop.classList.remove('show');
        }
    }

    setupLazyLoading() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    if (img.dataset.src) {
                        img.src = img.dataset.src;
                        observer.unobserve(img);
                    }
                }
            });
        });

        setInterval(() => {
            document.querySelectorAll('img[data-src]').forEach(img => {
                observer.observe(img);
            });
        }, 500);
    }

    //  notifications
    showToast(message, type = "info") {
        elements.toast.textContent = message;
        elements.toast.className = `toast show ${type}`;
        
        setTimeout(() => {
            elements.toast.className = "toast";
        }, 2000);
    }

    // load 
    setLoading(isLoading) {
        this.isLoading = isLoading;
        elements.loadingSpinner.style.display = isLoading ? 'flex' : 'none';
        
        if (!isLoading) {
            setTimeout(() => {
                this.canLoadMore = true;
            }, 500);
        }
    }

    clearResults() {
        elements.searchResult.innerHTML = '';
    }

    showNoResults() {
        elements.searchResult.innerHTML = `
            <div class="no-results">
                <div style="font-size: 4rem; margin-bottom: 1rem;">🔍</div>
                <h3>No images found</h3>
                <p>We couldn't find any results for "<strong>${state.keyword}</strong>"</p>
                <p style="color: #64748b; margin-top: 0.5rem;">Try checking your spelling or use more general keywords</p>
                <div class="suggested-tags">
                    <button class="suggested-tag">nature</button>
                    <button class="suggested-tag">technology</button>
                    <button class="suggested-tag">people</button>
                    <button class="suggested-tag">architecture</button>
                    <button class="suggested-tag">animals</button>
                    <button class="suggested-tag">food</button>
                </div>
            </div>
        `;
        
        document.querySelectorAll('.suggested-tag').forEach(btn => {
            btn.addEventListener('click', () => {
                elements.searchBox.value = btn.textContent;
                this.handleSearch(true);
            });
        });
    }

    async loadMore() {
        if (this.isLoading) return;
        
        if (state.page < state.totalPages) {
            state.page++;
            await this.handleSearch(false);
        }
    }
}

// initialize
document.addEventListener('DOMContentLoaded', () => {
    new ImageSearchApp();
});