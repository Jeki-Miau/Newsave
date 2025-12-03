const API_KEY = 'ba8b1f8d5d6248a79a9e07517c0ec568'; 
const BASE_URL = 'https://newsapi.org/v2';

let currentPage = 1;
let currentCategory = 'general';
let currentQuery = '';
let isLoading = false;
let totalResults = 0;
let articlesLoaded = 0;
let apiRequestCount = 0;
const MAX_REQUESTS_PER_DAY = 100;

const newsContainer = document.getElementById('newsContainer');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const filterBtns = document.querySelectorAll('.filter-btn');
const loadMoreBtn = document.getElementById('loadMoreBtn');
const loadingIndicator = document.getElementById('loadingIndicator');
const trendingList = document.getElementById('trendingList');
const sourcesGrid = document.getElementById('sourcesGrid');
const videoGrid = document.getElementById('videoGrid');
const apiUsageBar = document.getElementById('apiUsageBar');
const apiUsageText = document.getElementById('apiUsageText');
const newsletterEmail = document.getElementById('newsletterEmail');
const subscribeBtn = document.getElementById('subscribeBtn');
const categoryCards = document.querySelectorAll('.category-card');

const categoryTranslations = {
    'general': 'General',
    'technology': 'Technology',
    'business': 'Business',
    'sports': 'Sports',
    'entertainment': 'Entertainment',
    'health': 'Health',
    'science': 'Science'
};

const popularSources = [
    { name: 'BBC News', code: 'bbc-news', country: 'GB', logo: 'BBC' },
    { name: 'CNN', code: 'cnn', country: 'US', logo: 'CNN' },
    { name: 'Reuters', code: 'reuters', country: 'US', logo: 'RTS' },
    { name: 'Associated Press', code: 'associated-press', country: 'US', logo: 'AP' },
    { name: 'The New York Times', code: 'the-new-york-times', country: 'US', logo: 'NYT' },
    { name: 'The Guardian', code: 'the-guardian-uk', country: 'GB', logo: 'GUA' },
    { name: 'Bloomberg', code: 'bloomberg', country: 'US', logo: 'BBG' },
    { name: 'Al Jazeera', code: 'al-jazeera-english', country: 'QA', logo: 'AJ' }
];

const videoNewsData = [
    { title: 'Latest AI Technology 2024', source: 'TechNews', duration: '5:30', category: 'technology' },
    { title: 'Global Market Updates Today', source: 'Business Daily', duration: '7:15', category: 'business' },
    { title: 'Weekly Sports Highlights', source: 'Sports Channel', duration: '8:45', category: 'sports' },
    { title: 'International Music Concert', source: 'Entertainment TV', duration: '6:20', category: 'entertainment' },
    { title: 'Health & Wellness Tips', source: 'Health Today', duration: '4:50', category: 'health' },
    { title: 'Space Discovery Updates', source: 'Science Network', duration: '9:10', category: 'science' }
];

document.addEventListener('DOMContentLoaded', () => {
    updateApiUsage();
    
    fetchNews();
    fetchTrendingNews();
    loadPopularSources();
    loadVideoNews();
    
    searchBtn.addEventListener('click', performSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performSearch();
    });
    
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCategory = btn.dataset.category;
            currentPage = 1;
            currentQuery = '';
            searchInput.value = '';
            fetchNews();
        });
    });
    
    categoryCards.forEach(card => {
        card.addEventListener('click', () => {
            const category = card.dataset.category;
            filterBtns.forEach(b => b.classList.remove('active'));
            document.querySelector(`.filter-btn[data-category="${category}"]`).classList.add('active');
            currentCategory = category;
            currentPage = 1;
            currentQuery = '';
            searchInput.value = '';
            fetchNews();
            
            document.querySelector('.news-section').scrollIntoView({ behavior: 'smooth' });
        });
    });
    
    loadMoreBtn.addEventListener('click', loadMoreNews);
    
    subscribeBtn.addEventListener('click', subscribeNewsletter);
    
    document.querySelectorAll('.footer-links a[data-category]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const category = e.target.dataset.category;
            filterBtns.forEach(b => b.classList.remove('active'));
            document.querySelector(`.filter-btn[data-category="${category}"]`).classList.add('active');
            currentCategory = category;
            currentPage = 1;
            currentQuery = '';
            searchInput.value = '';
            fetchNews();
            
            document.querySelector('.news-section').scrollIntoView({ behavior: 'smooth' });
        });
    });
    
    if (typeof bootstrap !== 'undefined' && bootstrap.Tooltip) {
        const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        tooltipTriggerList.map(function (tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl);
        });
    }
});

function updateApiUsage() {
    apiRequestCount++;
    const percentage = Math.min((apiRequestCount / MAX_REQUESTS_PER_DAY) * 100, 100);
    apiUsageBar.style.width = `${percentage}%`;
    apiUsageText.textContent = `${apiRequestCount}/${MAX_REQUESTS_PER_DAY} requests`;
    
    if (percentage > 80) {
        apiUsageBar.style.background = '#ef4444';
    } else if (percentage > 60) {
        apiUsageBar.style.background = '#f59e0b';
    }
}

function performSearch() {
    const query = searchInput.value.trim();
    if (query === currentQuery && query !== '') return;
    
    currentQuery = query;
    currentPage = 1;
    
    filterBtns.forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.category === 'general') {
            btn.classList.add('active');
        }
    });
    
    currentCategory = 'general';
    
    fetchNews();
}

async function fetchNews() {
    if (isLoading) return;
    
    isLoading = true;
    showLoading(true, newsContainer);
    hideLoadMoreButton();
    
    try {
        let url;
        
        if (currentQuery) {
            url = `${BASE_URL}/everything?q=${encodeURIComponent(currentQuery)}&page=${currentPage}&pageSize=12&apiKey=${API_KEY}&sortBy=publishedAt&language=en`;
        } else {
            url = `${BASE_URL}/top-headlines?category=${currentCategory}&page=${currentPage}&pageSize=12&apiKey=${API_KEY}&country=us`;
        }
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        
        const data = await response.json();
        updateApiUsage();
        
        if (currentPage === 1) {
            newsContainer.innerHTML = '';
            articlesLoaded = 0;
        }
        
        totalResults = data.totalResults || 0;
        articlesLoaded += data.articles?.length || 0;
        
        if (data.articles && data.articles.length > 0) {
            displayNews(data.articles);
            
            if (articlesLoaded < totalResults) {
                showLoadMoreButton();
            } else {
                hideLoadMoreButton();
            }
        } else {
            if (currentPage === 1) {
                showEmptyState('No news found for these criteria.');
            }
            hideLoadMoreButton();
        }
    } catch (error) {
        console.error('Error fetching news:', error);
        showErrorState('Failed to load news. Please try again later.');
        hideLoadMoreButton();
    } finally {
        isLoading = false;
        showLoading(false, newsContainer);
    }
}

async function fetchTrendingNews() {
    try {
        const url = `${BASE_URL}/top-headlines?country=us&pageSize=10&apiKey=${API_KEY}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        
        const data = await response.json();
        updateApiUsage();
        
        if (data.articles && data.articles.length > 0) {
            displayTrendingNews(data.articles.slice(0, 5));
        } else {
            trendingList.innerHTML = '<p class="text-center text-muted">No trending news available</p>';
        }
    } catch (error) {
        console.error('Error fetching trending news:', error);
        trendingList.innerHTML = '<p class="text-center text-muted">Failed to load trending news</p>';
    }
}

function loadPopularSources() {
    sourcesGrid.innerHTML = '';
    
    popularSources.forEach((source, index) => {
        const sourceCard = document.createElement('div');
        sourceCard.className = 'source-card';
        sourceCard.innerHTML = `
            <div class="source-logo">${source.logo}</div>
            <h4>${source.name}</h4>
            <p>${source.country === 'GB' ? 'United Kingdom' : source.country === 'QA' ? 'Qatar' : 'United States'}</p>
            <span class="badge ${index % 4 === 0 ? 'bg-primary' : index % 4 === 1 ? 'bg-success' : index % 4 === 2 ? 'bg-warning' : 'bg-info'}">
                ${index % 4 === 0 ? 'International' : index % 4 === 1 ? 'Breaking News' : index % 4 === 2 ? 'Financial' : 'General News'}
            </span>
        `;
        
        sourceCard.addEventListener('click', () => {
            currentQuery = source.name;
            currentPage = 1;
            currentCategory = 'general';
            searchInput.value = source.name;
            performSearch();
        });
        
        sourcesGrid.appendChild(sourceCard);
    });
}

function loadVideoNews() {
    videoGrid.innerHTML = '';
    
    videoNewsData.forEach(video => {
        const videoCard = document.createElement('div');
        videoCard.className = 'video-card';
        videoCard.innerHTML = `
            <div class="video-thumbnail" style="background: linear-gradient(45deg, ${getCategoryColor(video.category)}, ${getCategoryColor(video.category, true)})">
                <i class="fas fa-play-circle"></i>
            </div>
            <div class="video-content">
                <h4 class="video-title">${video.title}</h4>
                <div class="d-flex justify-content-between">
                    <span class="video-source">${video.source}</span>
                    <span class="video-duration">${video.duration}</span>
                </div>
                <small class="text-muted">${video.category.charAt(0).toUpperCase() + video.category.slice(1)}</small>
            </div>
        `;
        
        videoCard.addEventListener('click', () => {
            alert(`Playing video: "${video.title}"`);
        });
        
        videoGrid.appendChild(videoCard);
    });
}

function getCategoryColor(category, light = false) {
    const colors = {
        technology: light ? '#4cc9f0' : '#4361ee',
        business: light ? '#f59e0b' : '#d97706',
        sports: light ? '#ef4444' : '#dc2626',
        entertainment: light ? '#8b5cf6' : '#7c3aed',
        health: light ? '#10b981' : '#059669',
        science: light ? '#ec4899' : '#db2777'
    };
    
    return colors[category] || (light ? '#4cc9f0' : '#4361ee');
}

function displayTrendingNews(articles) {
    trendingList.innerHTML = '';
    
    articles.forEach((article, index) => {
        const trendingItem = document.createElement('div');
        trendingItem.className = 'trending-item';
        
        const rankColors = ['#4361ee', '#3f37c9', '#4cc9f0', '#7209b7', '#f72585'];
        const rankColor = rankColors[index] || '#4361ee';
        
        const title = article.title ? 
            (article.title.length > 80 ? article.title.substring(0, 80) + '...' : article.title) :
            'Title not available';
        
        trendingItem.innerHTML = `
            <div class="trending-rank" style="background: ${rankColor}">#${index + 1} Trending</div>
            <div class="trending-content">
                <h4 class="trending-title">${title}</h4>
                <p class="trending-source">${article.source?.name || 'Unknown source'}</p>
            </div>
        `;
        
        trendingItem.addEventListener('click', () => {
            if (article.url) {
                window.open(article.url, '_blank');
            }
        });
        
        trendingList.appendChild(trendingItem);
    });
}

function displayNews(articles) {
    articles.forEach(article => {
        const newsCard = createNewsCard(article);
        newsContainer.appendChild(newsCard);
    });
}

function createNewsCard(article) {
    const card = document.createElement('div');
    card.className = 'news-card';
    
    const date = new Date(article.publishedAt);
    const formattedDate = date.toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
    
    const categoryText = currentQuery ? 
        (article.source?.name || 'News') : 
        categoryTranslations[currentCategory] || 'General';
    
    const imageUrl = article.urlToImage || 
        `https://images.unsplash.com/photo-1588681664899-f142ff2dc9b1?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1074&q=80&text=${encodeURIComponent(categoryText)}`;
    
    const description = article.description ? 
        (article.description.length > 150 ? article.description.substring(0, 150) + '...' : article.description) :
        'Description not available. Please read the full article.';
    
    const title = article.title ? 
        (article.title.length > 100 ? article.title.substring(0, 100) + '...' : article.title) :
        'Title not available';
    
    card.innerHTML = `
        <img src="${imageUrl}" alt="${title}" class="news-image" onerror="this.src='https://images.unsplash.com/photo-1588681664899-f142ff2dc9b1?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1074&q=80'">
        <div class="news-content">
            <span class="news-category">${categoryText}</span>
            <h3 class="news-title">${title}</h3>
            <p class="news-description">${description}</p>
            <div class="news-footer">
                <span class="news-source">${article.source?.name || 'Source'}</span>
                <span>${formattedDate}</span>
            </div>
        </div>
    `;
    
    card.addEventListener('click', () => {
        if (article.url) {
            window.open(article.url, '_blank');
        }
    });
    
    return card;
}

function loadMoreNews() {
    currentPage++;
    fetchNews();
}

function showEmptyState(message) {
    newsContainer.innerHTML = `
        <div class="empty-state">
            <i class="fas fa-newspaper"></i>
            <h3>${message}</h3>
            <p>${currentQuery ? `No results for "${currentQuery}". Try other keywords.` : 'Try selecting a different category.'}</p>
        </div>
    `;
}

function showErrorState(errorMessage) {
    newsContainer.innerHTML = `
        <div class="empty-state">
            <i class="fas fa-exclamation-triangle"></i>
            <h3>Failed to load news</h3>
            <p>${errorMessage}</p>
            <button class="filter-btn mt-3" onclick="location.reload()" style="background: var(--primary-color); color: white;">
                <i class="fas fa-redo"></i> Reload
            </button>
        </div>
    `;
}

function showLoading(show, container) {
    if (show) {
        if (container === newsContainer) {
            container.innerHTML = '<div class="loading"><div class="loading-spinner"></div><p>Loading latest news...</p></div>';
        }
    }
}

function showLoadMoreButton() {
    loadMoreBtn.style.display = 'flex';
}

function hideLoadMoreButton() {
    loadMoreBtn.style.display = 'none';
}

function subscribeNewsletter() {
    const email = newsletterEmail.value.trim();
    
    if (!email) {
        alert('Please enter your email address.');
        return;
    }
    
    if (!validateEmail(email)) {
        alert('Please enter a valid email address.');
        return;
    }
    
    newsletterEmail.value = '';
    alert('Thank you! You have successfully subscribed to NewsWave newsletter.');
    
    const originalText = subscribeBtn.textContent;
    subscribeBtn.innerHTML = '<i class="fas fa-check"></i> Subscribed!';
    subscribeBtn.disabled = true;
    
    setTimeout(() => {
        subscribeBtn.innerHTML = originalText;
        subscribeBtn.disabled = false;
    }, 3000);
}

// Function to validate email
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function simulateApiRequest() {
    updateApiUsage();
}

setTimeout(() => {
    simulateApiRequest();
    simulateApiRequest();
}, 1000);