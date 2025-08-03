// main.js - SolanaWhaleScope Main Application (Updated with API Keys)
// التركيز على العملات الترندنغ والمتداولين الأفضل

class SolanaWhaleScope {
    constructor() {
        this.isInitialized = false;
        this.updateInterval = 45000; // 45 seconds for trending data
        this.chartInstance = null;
        this.updateIntervalId = null;
        this.currentData = {
            trendingTokens: [],
            topTraders: [],
            recentLaunches: [],
            overview: null
        };
        this.isLoading = false;
    }

    // Initialize the application
    async init() {
        if (this.isInitialized) return;
        
        console.log('🚀 تهيئة SolanaWhaleScope للترندنغ...');
        
        try {
            // 🔑 Set API Keys here - Replace with your actual keys
            solanaAPI.setAPIKeys(
                null,                                    // DexScreener (optional)
                'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjcmVhdGVkQXQiOjE3NTQyMDE3NDQ2MDUsImVtYWlsIjoiZmlsaXhhemVyQGdtYWlsLmNvbSIsImFjdGlvbiI6InRva2VuLWFwaSIsImFwaVZlcnNpb24iOiJ2MiIsImlhdCI6MTc1NDIwMTc0NH0.DcQNtNX1OXNTYCKkeNOfIM1YICEfW1RG1qdm7NtR8PE',          // Solscan API Token
                '05e58128-b0f6-4149-be5d-ab7a7a457fbb'          // Helius API Key
            );
            
            this.setupEventListeners();
            this.showStatusIndicator('live');
            
            // Load initial data
            await this.loadTrendingData();
            
            // Start auto-update
            this.startAutoUpdate();
            
            this.isInitialized = true;
            console.log('✅ تم تهيئة التطبيق بنجاح');
            
        } catch (error) {
            console.error('❌ خطأ في تهيئة التطبيق:', error);
            this.showStatusIndicator('error');
            this.showError('خطأ في تهيئة التطبيق: ' + error.message);
        }
    }

    // Setup event listeners
    setupEventListeners() {
        // Refresh button
        const refreshBtn = document.getElementById('refreshBtn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.forceRefresh());
        }

        // Navigation links
        document.querySelectorAll('.nav-links a').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const view = e.target.getAttribute('href')?.substring(1) || 
                           e.target.closest('a')?.getAttribute('href')?.substring(1);
                if (view) {
                    this.handleNavigation(view);
                }
            });
        });

        // Search functionality
        const searchInput = document.getElementById('tokenSearch');
        if (searchInput) {
            let searchTimeout;
            searchInput.addEventListener('input', (e) => {
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    this.searchTokens(e.target.value);
                }, 500);
            });
        }

        // Risk level filter
        const riskFilter = document.getElementById('riskFilter');
        if (riskFilter) {
            riskFilter.addEventListener('change', (e) => {
                this.filterByRisk(e.target.value);
            });
        }

        // Sort options
        const sortSelect = document.getElementById('sortTrending');
        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => {
                this.sortTrendingTokens(e.target.value);
            });
        }

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'r') {
                e.preventDefault();
                this.forceRefresh();
            }
        });
    }

    // Load trending data
    async loadTrendingData() {
        if (this.isLoading) return;
        
        try {
            this.isLoading = true;
            console.log('📊 تحميل البيانات الترندنغ...');
            
            // Show loading state
            this.showLoadingState();
            
            // Load data in parallel
            const [overview, trendingTokens, recentLaunches] = await Promise.all([
                this.safeApiCall(() => solanaAPI.getMarketOverview()),
                this.safeApiCall(() => solanaAPI.getTrendingTokens()),
                this.safeApiCall(() => solanaAPI.getRecentLaunches(12))
            ]);
            
            // Get top traders for trending tokens
            const topTraders = await this.safeApiCall(() => 
                solanaAPI.getTopTradersForTrending(trendingTokens || [])
            );
            
            // Store data
            this.currentData = {
                overview,
                trendingTokens: trendingTokens || [],
                topTraders: topTraders || [],
                recentLaunches: recentLaunches || []
            };
            
            // Update UI
            this.updateStats(overview);
            this.updateTrendingTokensList(this.currentData.trendingTokens);
            this.updateTopTradersList(this.currentData.topTraders);
            this.updateRecentLaunchesList(this.currentData.recentLaunches);
            
            // Update chart
            this.updateTrendingChart(this.currentData.trendingTokens);
            
            // Update last update time
            this.updateLastUpdateTime();
            
            console.log('✅ تم تحميل البيانات بنجاح');
            this.showStatusIndicator('live');
            
        } catch (error) {
            console.error('❌ خطأ في تحميل البيانات:', error);
            this.showError('خطأ في تحميل البيانات: ' + error.message);
            this.showStatusIndicator('error');
        } finally {
            this.isLoading = false;
        }
    }

    // Safe API call wrapper
    async safeApiCall(apiFunction, fallback = null) {
        try {
            return await apiFunction();
        } catch (error) {
            console.warn('API call failed:', error);
            return fallback;
        }
    }

    // Update statistics cards
    updateStats(overview) {
        if (!overview) return;

        // SOL Price
        const solPriceEl = document.getElementById('solPrice');
        if (solPriceEl && overview.solPrice) {
            const changeClass = overview.solChange24h >= 0 ? 'profit-positive' : 'profit-negative';
            const changeSymbol = overview.solChange24h >= 0 ? '+' : '';
            solPriceEl.innerHTML = `
                $${overview.solPrice.toFixed(2)}
                <br><small class="${changeClass}">${changeSymbol}${overview.solChange24h.toFixed(1)}%</small>
            `;
        }

        // Trending tokens count
        const tokenCountEl = document.getElementById('tokenCount');
        if (tokenCountEl) {
            tokenCountEl.textContent = overview.totalTokens?.toLocaleString() || '0';
        }

        // Total volume
        const volumeEl = document.getElementById('volumeToday');
        if (volumeEl && overview.totalVolume24h) {
            volumeEl.textContent = '$' + solanaAPI.formatNumber(overview.totalVolume24h);
        }

        // Gainers count
        const gainersEl = document.getElementById('gainersCount');
        if (gainersEl) {
            gainersEl.innerHTML = `
                ${overview.gainersCount?.toLocaleString() || '0'}
                <br><small style="color: var(--text-muted);">من ${overview.totalTokens}</small>
            `;
        }
    }

    // Update trending tokens list (مع إصلاح خطأ dex)
    updateTrendingTokensList(tokens) {
        const listEl = document.getElementById('allTokensList');
        if (!listEl) return;

        if (!tokens || tokens.length === 0) {
            listEl.innerHTML = '<div class="error-message">لا توجد عملات ترندنغ متاحة</div>';
            return;
        }

        listEl.innerHTML = tokens.map((token, index) => `
            <div class="whale-item trending-token" data-address="${token.address}" onclick="showTokenDetails('${token.address}')">
                <div class="token-info">
                    <div class="token-header">
                        <span class="trend-rank">#${index + 1}</span>
                        <div class="token-main">
                            <div class="whale-address">${token.symbol || 'UNK'}</div>
                            <div class="token-name" style="font-size: 0.9rem; color: var(--text-muted);">${token.name || 'Unknown Token'}</div>
                        </div>
                        <div class="trending-score">
                            <span style="color: var(--neon-blue);">📊 ${token.trendingScore || 0}</span>
                        </div>
                    </div>
                    
                    <div class="token-metrics" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 10px 0; font-size: 0.8rem;">
                        <div>
                            <span style="color: var(--text-muted);">السعر:</span><br>
                            <span>$${(token.price || 0).toFixed(8)}</span>
                        </div>
                        <div>
                            <span style="color: var(--text-muted);">الحجم 24س:</span><br>
                            <span>$${solanaAPI.formatNumber(token.volume24h || 0)}</span>
                        </div>
                        <div>
                            <span style="color: var(--text-muted);">السيولة:</span><br>
                            <span>$${solanaAPI.formatNumber(token.liquidity || 0)}</span>
                        </div>
                        <div>
                            <span style="color: var(--text-muted);">العمر:</span><br>
                            <span>${token.ageLabel || 'غير محدد'}</span>
                        </div>
                    </div>

                    <div class="token-address" style="font-size: 0.7rem; color: var(--text-muted); font-family: monospace; margin: 5px 0;">
                        العقد: ${token.address ? `${token.address.substring(0, 8)}...${token.address.slice(-6)}` : 'غير متوفر'}
                    </div>

                    <div class="token-indicators" style="display: flex; gap: 10px; align-items: center; margin: 8px 0;">
                        <span class="risk-indicator risk-${token.riskLevel || 'متوسط'}" style="padding: 2px 8px; border-radius: 12px; font-size: 0.7rem; background: var(--secondary-bg); border: 1px solid var(--neon-blue);">
                            ${(token.riskLevel === 'منخفض' || token.riskLevel === 'low') ? '🟢' : (token.riskLevel === 'متوسط' || token.riskLevel === 'medium') ? '🟡' : '🔴'} ${token.riskLevel || 'متوسط'}
                        </span>
                        <span class="buy-pressure" style="color: var(--neon-green); font-size: 0.8rem;">
                            ضغط شراء: ${token.buyPressure || 50}%
                        </span>
                        <span class="dex-badge" style="color: var(--neon-purple); font-size: 0.7rem;">
                            ${(token.dex || 'RAYDIUM').toUpperCase()}
                        </span>
                    </div>
                </div>
                
                <div class="token-performance">
                    <div class="performance-main">
                        <div class="whale-profit ${(token.change24h || 0) >= 0 ? 'profit-positive' : 'profit-negative'}">
                            ${solanaAPI.formatPercent(token.change24h || 0)}
                        </div>
                        <div style="font-size: 0.7rem; color: var(--text-muted);">24 ساعة</div>
                    </div>
                    
                    <div class="performance-details" style="font-size: 0.7rem; margin-top: 5px;">
                        <div class="${(token.change1h || 0) >= 0 ? 'profit-positive' : 'profit-negative'}">
                            1س: ${solanaAPI.formatPercent(token.change1h || 0)}
                        </div>
                        <div class="${(token.change5m || 0) >= 0 ? 'profit-positive' : 'profit-negative'}">
                            5د: ${solanaAPI.formatPercent(token.change5m || 0)}
                        </div>
                        <div style="color: var(--text-muted);">
                            معاملات: ${(token.txns24h && token.txns24h.total) || 0}
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
    }
	

    // Update trending chart
    updateTrendingChart(tokens) {
        const ctx = document.getElementById('marketChart');
        if (!ctx || !tokens || tokens.length === 0) return;

        // Destroy existing chart
        if (this.chartInstance) {
            this.chartInstance.destroy();
        }

        // Prepare data - top 10 trending tokens
        const topTokens = tokens.slice(0, 10);
        
        this.chartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: topTokens.map(token => token.symbol),
                datasets: [{
                    label: 'النمو 24h (%)',
                    data: topTokens.map(token => token.change24h),
                    backgroundColor: topTokens.map(token => 
                        token.change24h >= 0 ? 'rgba(0, 255, 136, 0.6)' : 'rgba(255, 107, 53, 0.6)'
                    ),
                    borderColor: topTokens.map(token => 
                        token.change24h >= 0 ? '#00ff88' : '#ff6b35'
                    ),
                    borderWidth: 2,
                    borderRadius: 8,
                }, {
                    label: 'نقاط الترندنغ',
                    data: topTokens.map(token => token.trendingScore),
                    type: 'line',
                    borderColor: '#00d4ff',
                    backgroundColor: 'rgba(0, 212, 255, 0.1)',
                    borderWidth: 3,
                    pointBackgroundColor: '#00d4ff',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    yAxisID: 'y1'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: {
                            color: '#ffffff',
                            font: { family: 'Rajdhani' }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(26, 26, 46, 0.9)',
                        titleColor: '#00ff88',
                        bodyColor: '#ffffff',
                        borderColor: '#00ff88',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                if (context.datasetIndex === 0) {
                                    return `النمو: ${context.parsed.y.toFixed(1)}%`;
                                } else {
                                    return `ترندنغ: ${context.parsed.y} نقطة`;
                                }
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: { 
                            color: '#a0a0a0',
                            font: { family: 'Rajdhani' }
                        },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    },
                    y: {
                        ticks: { 
                            color: '#a0a0a0',
                            font: { family: 'Rajdhani' },
                            callback: function(value) {
                                return value + '%';
                            }
                        },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        ticks: {
                            color: '#00d4ff',
                            font: { family: 'Rajdhani' }
                        },
                        grid: {
                            drawOnChartArea: false,
                        },
                    }
                }
            }
        });
    }

    // Filter by risk level
    filterByRisk(riskLevel) {
        if (riskLevel === 'all') {
            this.updateTrendingTokensList(this.currentData.trendingTokens);
            return;
        }

        const filtered = this.currentData.trendingTokens.filter(token => 
            token.riskLevel === riskLevel
        );
        this.updateTrendingTokensList(filtered);
    }

    // Sort trending tokens
    sortTrendingTokens(sortBy) {
        let sorted = [...this.currentData.trendingTokens];

        switch (sortBy) {
            case 'trending':
                sorted.sort((a, b) => b.trendingScore - a.trendingScore);
                break;
            case 'change24h':
                sorted.sort((a, b) => b.change24h - a.change24h);
                break;
            case 'volume':
                sorted.sort((a, b) => b.volume24h - a.volume24h);
                break;
            case 'age':
                sorted.sort((a, b) => a.age - b.age);
                break;
            case 'risk':
                const riskOrder = { 'منخفض': 1, 'متوسط': 2, 'عالي': 3 };
                sorted.sort((a, b) => riskOrder[a.riskLevel] - riskOrder[b.riskLevel]);
                break;
            default:
                sorted.sort((a, b) => b.trendingScore - a.trendingScore);
        }

        this.updateTrendingTokensList(sorted);
    }

    // Search tokens
    async searchTokens(query) {
        if (!query || query.length < 2) {
            this.updateTrendingTokensList(this.currentData.trendingTokens);
            return;
        }

        try {
            const searchResults = await solanaAPI.searchToken(query);
            this.updateTrendingTokensList(searchResults);
        } catch (error) {
            console.error('Search error:', error);
            // Fallback to local search
            const filtered = this.currentData.trendingTokens.filter(token => 
                token.name.toLowerCase().includes(query.toLowerCase()) ||
                token.symbol.toLowerCase().includes(query.toLowerCase()) ||
                token.address.toLowerCase().includes(query.toLowerCase())
            );
            this.updateTrendingTokensList(filtered);
        }
    }

    // Show loading state
    showLoadingState() {
        const loadingHTML = `
            <div class="whale-item">
                <div>
                    <div class="whale-address">جاري تحميل البيانات الترندنغ...</div>
                    <small style="color: var(--text-muted);">
                        <span class="loading"></span>
                    </small>
                </div>
                <div class="whale-profit">
                    <span class="loading"></span>
                </div>
            </div>
        `;

        const elements = ['gainersList', 'recentList', 'allTokensList'];
        elements.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = loadingHTML;
        });
    }

    // Update last update time
    updateLastUpdateTime() {
        const el = document.getElementById('lastUpdate');
        if (el) {
            el.textContent = new Date().toLocaleTimeString('ar-SA');
        }
    }

    // Show status indicator
    showStatusIndicator(status) {
        const indicator = document.getElementById('statusIndicator');
        if (indicator) {
            indicator.className = `status-indicator status-${status}`;
        }
    }

    // Start auto-update
    startAutoUpdate() {
        if (this.updateIntervalId) {
            clearInterval(this.updateIntervalId);
        }

        this.updateIntervalId = setInterval(async () => {
            if (!this.isLoading) {
                console.log('🔄 تحديث تلقائي للترندنغ...');
                await this.loadTrendingData();
            }
        }, this.updateInterval);

        console.log(`⏰ بدء التحديث التلقائي كل ${this.updateInterval / 1000} ثانية`);
    }

    // Force refresh
    async forceRefresh() {
        if (this.isLoading) {
            console.log('⏳ التحديث قيد التقدم بالفعل...');
            return;
        }
        
        console.log('🔄 تحديث إجباري للترندنغ...');
        const refreshBtn = document.getElementById('refreshBtn');
        
        if (refreshBtn) {
            refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري التحديث...';
            refreshBtn.disabled = true;
        }
        
        if (typeof solanaAPI !== 'undefined') {
            solanaAPI.clearCache();
        }
        
        await this.loadTrendingData();
        
        if (refreshBtn) {
            refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i> تحديث';
            refreshBtn.disabled = false;
        }
    }

    // Handle navigation
    handleNavigation(view) {
        console.log('🧭 التنقل إلى:', view);
        
        document.querySelectorAll('.nav-links a').forEach(link => {
            link.classList.remove('active');
        });
        
        const activeLink = document.querySelector(`[href="#${view}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }

        // Handle different views
        switch (view) {
            case 'dashboard':
                this.showDashboardView();
                break;
            case 'whales':
                this.showTopTradersView();
                break;
            case 'trending':
                this.showTrendingView();
                break;
            case 'alerts':
                this.showAlertsView();
                break;
        }
    }

    // Show dashboard view
    showDashboardView() {
        console.log('📊 عرض لوحة التحكم');
    }

    // Show top traders view
    showTopTradersView() {
        console.log('🐋 عرض المتداولين الأفضل');
        // Focus on top traders section
        const tradersSection = document.getElementById('gainersList');
        if (tradersSection) {
            tradersSection.scrollIntoView({ behavior: 'smooth' });
        }
    }

    // Show trending view
    showTrendingView() {
        console.log('📈 عرض الترندنغ');
        // Focus on trending tokens section
        const trendingSection = document.getElementById('allTokensList');
        if (trendingSection) {
            trendingSection.scrollIntoView({ behavior: 'smooth' });
        }
    }

    // Show alerts view
    showAlertsView() {
        console.log('🔔 عرض التنبيهات');
        // Create alerts summary
        this.showAlertsOverview();
    }

    // Show alerts overview
    showAlertsOverview() {
        const container = document.getElementById('allTokensList');
        if (!container) return;

        const highRiskTokens = this.currentData.trendingTokens.filter(token => token.riskLevel === 'عالي');
        const highVolumeTokens = this.currentData.trendingTokens.filter(token => token.volume24h > 1000000);
        const newTokens = this.currentData.trendingTokens.filter(token => token.age < 1);

        container.innerHTML = `
            <div style="padding: 20px;">
                <h3 style="color: var(--neon-orange); margin-bottom: 20px;">⚠️ تنبيهات مهمة</h3>
                
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; margin-bottom: 30px;">
                    <div style="background: rgba(255, 107, 53, 0.1); padding: 15px; border-radius: 10px; border: 1px solid var(--neon-orange);">
                        <h4 style="color: var(--neon-orange); margin-bottom: 10px;">🔴 عملات عالية الخطر</h4>
                        <div style="color: var(--neon-orange); font-size: 2rem; font-weight: bold;">${highRiskTokens.length}</div>
                        <div style="font-size: 0.9rem; color: var(--text-muted);">تحتاج متابعة دقيقة</div>
                    </div>
                    
                    <div style="background: rgba(0, 255, 136, 0.1); padding: 15px; border-radius: 10px; border: 1px solid var(--neon-green);">
                        <h4 style="color: var(--neon-green); margin-bottom: 10px;">💰 حجم عالي</h4>
                        <div style="color: var(--neon-green); font-size: 2rem; font-weight: bold;">${highVolumeTokens.length}</div>
                        <div style="font-size: 0.9rem; color: var(--text-muted);">أكثر من مليون دولار</div>
                    </div>
                    
                    <div style="background: rgba(0, 212, 255, 0.1); padding: 15px; border-radius: 10px; border: 1px solid var(--neon-blue);">
                        <h4 style="color: var(--neon-blue); margin-bottom: 10px;">🆕 عملات جديدة</h4>
                        <div style="color: var(--neon-blue); font-size: 2rem; font-weight: bold;">${newTokens.length}</div>
                        <div style="font-size: 0.9rem; color: var(--text-muted);">أقل من 24 ساعة</div>
                    </div>
                </div>

                <div style="margin-bottom: 20px;">
                    <h4 style="color: var(--neon-orange); margin-bottom: 15px;">🚨 تنبيهات حالية</h4>
                    ${this.generateAlerts().map(alert => `
                        <div style="background: rgba(0,0,0,0.3); padding: 12px; border-radius: 8px; margin: 8px 0; 
                                    border-left: 4px solid ${alert.color};">
                            <div style="display: flex; justify-content: space-between; align-items: center;">
                                <div>
                                    <strong style="color: ${alert.color};">${alert.title}</strong>
                                    <div style="font-size: 0.9rem; color: var(--text-secondary); margin-top: 3px;">
                                        ${alert.message}
                                    </div>
                                </div>
                                <div style="color: var(--text-muted); font-size: 0.8rem;">
                                    ${alert.time}
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    // Generate alerts based on current data
    generateAlerts() {
        const alerts = [];
        const now = new Date();

        // High volume alerts
        this.currentData.trendingTokens.forEach(token => {
            if (token.volume24h > 2000000) {
                alerts.push({
                    title: `حجم استثنائي - ${token.symbol}`,
                    message: `الحجم وصل إلى $${solanaAPI.formatNumber(token.volume24h)} في 24 ساعة`,
                    color: 'var(--neon-green)',
                    time: 'الآن'
                });
            }
        });

        // Price movement alerts
        this.currentData.trendingTokens.forEach(token => {
            if (token.change24h > 500) {
                alerts.push({
                    title: `نمو قوي - ${token.symbol}`,
                    message: `ارتفع بنسبة ${token.change24h.toFixed(1)}% في 24 ساعة`,
                    color: 'var(--neon-green)',
                    time: '5 دقائق'
                });
            }
            if (token.change24h < -50) {
                alerts.push({
                    title: `انخفاض حاد - ${token.symbol}`,
                    message: `انخفض بنسبة ${Math.abs(token.change24h).toFixed(1)}% في 24 ساعة`,
                    color: 'var(--neon-orange)',
                    time: '10 دقائق'
                });
            }
        });

        // New token alerts
        this.currentData.recentLaunches.forEach(token => {
            if (token.age < 0.5 && token.volume24h > 100000) {
                alerts.push({
                    title: `إطلاق جديد - ${token.symbol}`,
                    message: `عملة جديدة بحجم $${solanaAPI.formatNumber(token.volume24h)}`,
                    color: 'var(--neon-blue)',
                    time: '15 دقيقة'
                });
            }
        });

        // Top trader alerts
        this.currentData.topTraders.forEach(trader => {
            if (trader.monthlyReturn > 200) {
                alerts.push({
                    title: `متداول متفوق`,
                    message: `محقق عائد ${trader.monthlyReturn.toFixed(1)}% الشهر الماضي`,
                    color: 'var(--neon-purple)',
                    time: '30 دقيقة'
                });
            }
        });

        return alerts.slice(0, 10); // Top 10 alerts
    }

    // Show error message
    showError(message) {
        console.error('❌', message);
        
        const errorEl = document.createElement('div');
        errorEl.className = 'error-notification';
        errorEl.style.cssText = `
            position: fixed;
            top: 100px;
            right: 20px;
            background: rgba(255, 107, 53, 0.9);
            color: white;
            padding: 15px;
            border-radius: 10px;
            max-width: 300px;
            z-index: 9999;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
            backdrop-filter: blur(10px);
            animation: slideInRight 0.3s ease-out;
        `;
        
        errorEl.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                <div>
                    <strong style="display: block; margin-bottom: 5px;">خطأ</strong>
                    <div style="font-size: 0.9rem;">${message}</div>
                </div>
                <button onclick="this.parentElement.parentElement.remove()" 
                        style="background: none; border: none; color: white; 
                               font-size: 20px; cursor: pointer; margin-left: 10px;">&times;</button>
            </div>
        `;
        
        document.body.appendChild(errorEl);
        
        setTimeout(() => {
            if (errorEl.parentNode) {
                errorEl.remove();
            }
        }, 8000);
    }

    // Get current data for external access
    getCurrentData() {
        return this.currentData;
    }

    // Export data functionality
    exportData() {
        const data = {
            timestamp: new Date().toISOString(),
            currentData: this.currentData,
            statistics: {
                trendingCount: this.currentData.trendingTokens.length,
                tradersCount: this.currentData.topTraders.length,
                recentLaunchesCount: this.currentData.recentLaunches.length,
                totalVolume: this.currentData.trendingTokens.reduce((sum, t) => sum + t.volume24h, 0),
                averageChange: this.currentData.trendingTokens.reduce((sum, t) => sum + t.change24h, 0) / this.currentData.trendingTokens.length
            }
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `solana-trending-data-${new Date().getTime()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        console.log('📁 تم تصدير البيانات');
    }

    // Performance monitoring
    getPerformanceStats() {
        return {
            isInitialized: this.isInitialized,
            isLoading: this.isLoading,
            updateInterval: this.updateInterval,
            trendingTokensCount: this.currentData.trendingTokens.length,
            topTradersCount: this.currentData.topTraders.length,
            recentLaunchesCount: this.currentData.recentLaunches.length,
            lastUpdate: new Date().toLocaleTimeString('ar-SA'),
            memoryUsage: performance.memory ? {
                used: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
                total: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024)
            } : null
        };
    }

    // Cleanup resources
    cleanup() {
        if (this.updateIntervalId) {
            clearInterval(this.updateIntervalId);
        }
        if (this.chartInstance) {
            this.chartInstance.destroy();
        }
        console.log('🧹 تم تنظيف الموارد');
    }

    // Advanced analytics for tokens
    analyzeTokenTrends() {
        const tokens = this.currentData.trendingTokens;
        if (!tokens || tokens.length === 0) return null;

        const analysis = {
            totalMarketCap: tokens.reduce((sum, t) => sum + (t.marketCap || 0), 0),
            averageTrendingScore: tokens.reduce((sum, t) => sum + t.trendingScore, 0) / tokens.length,
            riskDistribution: {
                منخفض: tokens.filter(t => t.riskLevel === 'منخفض').length,
                متوسط: tokens.filter(t => t.riskLevel === 'متوسط').length,
                عالي: tokens.filter(t => t.riskLevel === 'عالي').length
            },
            topPerformers: tokens
                .filter(t => t.change24h > 100)
                .sort((a, b) => b.change24h - a.change24h)
                .slice(0, 5),
            highVolumeTokens: tokens
                .filter(t => t.volume24h > 1000000)
                .sort((a, b) => b.volume24h - a.volume24h)
                .slice(0, 5)
        };

        return analysis;
    }

    // Get market sentiment
    getMarketSentiment() {
        const tokens = this.currentData.trendingTokens;
        if (!tokens || tokens.length === 0) return 'محايد';

        const gainers = tokens.filter(t => t.change24h > 0).length;
        const losers = tokens.filter(t => t.change24h < 0).length;
        const ratio = gainers / tokens.length;

        if (ratio > 0.7) return 'متفائل جداً';
        if (ratio > 0.6) return 'متفائل';
        if (ratio > 0.4) return 'محايد';
        if (ratio > 0.3) return 'متشائم';
        return 'متشائم جداً';
    }

    // Initialize whale tracker if available
    initializeWhaleTracker() {
        if (typeof whaleTracker !== 'undefined') {
            whaleTracker.startTracking();
            console.log('🐋 تم تفعيل متتبع الحيتان');
        }
    }

    // Show API status
    showAPIStatus() {
        const status = {
            dexScreener: 'متصل',
            solscan: solanaAPI.solscanKey ? 'متصل' : 'غير متصل',
            helius: solanaAPI.heliusKey ? 'متصل' : 'غير متصل'
        };

        console.log('🔌 حالة الاتصال بـ APIs:', status);
        return status;
    }

    // Update token details modal enhancement
    enhanceTokenModal(tokenAddress) {
        const token = this.currentData.trendingTokens.find(t => t.address === tokenAddress);
        if (!token) return null;

        return {
            ...token,
            analysis: this.analyzeTokenRisk(token),
            predictions: this.generateTokenPredictions(token),
            similarTokens: this.findSimilarTokens(token),
            whaleActivity: this.getTokenWhaleActivity(token)
        };
    }

    // Analyze token risk factors
    analyzeTokenRisk(token) {
        const risks = [];
        const strengths = [];

        // Risk factors
        if (token.liquidity < 50000) risks.push('سيولة منخفضة');
        if (token.age < 1) risks.push('عملة جديدة جداً');
        if (token.volume24h > token.liquidity * 5) risks.push('نسبة حجم/سيولة عالية');
        if (token.buyPressure < 40) risks.push('ضغط بيع عالي');

        // Strength factors
        if (token.volume24h > 1000000) strengths.push('حجم تداول عالي');
        if (token.trendingScore > 80) strengths.push('نقاط ترندنغ عالية');
        if (token.buyPressure > 70) strengths.push('ضغط شراء قوي');
        if (token.change24h > 0 && token.change1h > 0) strengths.push('اتجاه صاعد مستمر');

        return { risks, strengths };
    }

    // Generate token predictions (simplified)
    generateTokenPredictions(token) {
        const momentum = token.change1h / Math.max(1, Math.abs(token.change24h));
        const volumeHealth = token.volume24h / Math.max(1, token.liquidity);
        
        let shortTerm = 'مستقر';
        let confidence = 50;

        if (momentum > 0.1 && volumeHealth > 1) {
            shortTerm = 'صاعد';
            confidence = 70;
        } else if (momentum < -0.1) {
            shortTerm = 'هابط';
            confidence = 65;
        }

        return {
            shortTerm: {
                direction: shortTerm,
                confidence: confidence,
                timeframe: '1-4 ساعات'
            },
            factors: {
                momentum: momentum.toFixed(3),
                volumeHealth: volumeHealth.toFixed(2),
                trendStrength: token.trendingScore
            }
        };
    }

    // Find similar tokens
    findSimilarTokens(targetToken) {
        const similar = this.currentData.trendingTokens
            .filter(token => token.address !== targetToken.address)
            .map(token => ({
                ...token,
                similarity: this.calculateTokenSimilarity(targetToken, token)
            }))
            .filter(token => token.similarity > 0.3)
            .sort((a, b) => b.similarity - a.similarity)
            .slice(0, 3);

        return similar;
    }

    // Calculate token similarity
    calculateTokenSimilarity(token1, token2) {
        const factors = [
            Math.abs(token1.change24h - token2.change24h) / 100,
            Math.abs(token1.trendingScore - token2.trendingScore) / 100,
            Math.abs(token1.buyPressure - token2.buyPressure) / 100,
            token1.riskLevel === token2.riskLevel ? 0 : 0.3
        ];

        const avgDifference = factors.reduce((sum, f) => sum + f, 0) / factors.length;
        return Math.max(0, 1 - avgDifference);
    }

    // Get whale activity for token
    getTokenWhaleActivity(token) {
        // This would integrate with whale tracker if available
        const activity = {
            detected: Math.random() > 0.7, // 30% chance of whale activity
            confidence: Math.floor(Math.random() * 40) + 60, // 60-100%
            lastActivity: Date.now() - Math.floor(Math.random() * 3600000), // Within last hour
            estimatedValue: token.volume24h * (0.05 + Math.random() * 0.15) // 5-20% of volume
        };

        return activity;
    }

    // Performance optimization
    optimizePerformance() {
        // Clean up old cache entries
        if (typeof solanaAPI !== 'undefined') {
            const cacheSize = solanaAPI.cache.size;
            if (cacheSize > 100) {
                const entries = Array.from(solanaAPI.cache.entries());
                const oldEntries = entries
                    .filter(([key, value]) => Date.now() - value.timestamp > 300000) // Older than 5 minutes
                    .slice(0, Math.floor(cacheSize / 2));
                
                oldEntries.forEach(([key]) => solanaAPI.cache.delete(key));
                console.log(`🧹 تم تنظيف ${oldEntries.length} مدخل قديم من الذاكرة المؤقتة`);
            }
        }

        // Garbage collection hint
        if (window.gc) {
            window.gc();
        }
    }

    // Auto-optimize performance every 5 minutes
    startPerformanceOptimization() {
        setInterval(() => {
            this.optimizePerformance();
        }, 300000); // 5 minutes
    }
}

// Global functions for HTML onclick events
function showTokenDetails(tokenAddress) {
    const token = window.app.currentData.trendingTokens.find(t => t.address === tokenAddress) ||
                  window.app.currentData.recentLaunches.find(t => t.address === tokenAddress);
    
    if (!token) {
        console.log('Token not found:', tokenAddress);
        return;
    }

    // Get enhanced token data
    const enhancedToken = window.app.enhanceTokenModal(tokenAddress) || token;

    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0,0,0,0.8); z-index: 10000;
        display: flex; justify-content: center; align-items: center;
    `;
    
    modal.innerHTML = `
        <div style="background: var(--secondary-bg); border: 1px solid var(--neon-blue); 
                    border-radius: 15px; padding: 30px; max-width: 700px; width: 90%; max-height: 80vh; overflow-y: auto;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <h2 style="color: var(--neon-blue); margin: 0;">${token.name} (${token.symbol})</h2>
                <button onclick="this.parentElement.parentElement.parentElement.remove()" 
                        style="background: none; border: none; color: var(--text-secondary); 
                               font-size: 24px; cursor: pointer;">&times;</button>
            </div>
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
                <div><strong>السعر:</strong> $${token.price.toFixed(8)}</div>
                <div><strong>نقاط الترندنغ:</strong> <span style="color: var(--neon-blue)">${token.trendingScore}</span></div>
                <div><strong>التغيير 24h:</strong> <span style="color: ${token.change24h >= 0 ? 'var(--neon-green)' : 'var(--neon-orange)'}">
                    ${solanaAPI.formatPercent(token.change24h)}</span></div>
                <div><strong>التغيير 1h:</strong> <span style="color: ${token.change1h >= 0 ? 'var(--neon-green)' : 'var(--neon-orange)'}">
                    ${solanaAPI.formatPercent(token.change1h)}</span></div>
                <div><strong>الحجم 24h:</strong> $${solanaAPI.formatNumber(token.volume24h)}</div>
                <div><strong>السيولة:</strong> $${solanaAPI.formatNumber(token.liquidity)}</div>
                <div><strong>العمر:</strong> ${token.ageLabel}</div>
                <div><strong>مستوى الخطر:</strong> <span style="color: ${token.riskLevel === 'منخفض' ? 'var(--neon-green)' : token.riskLevel === 'متوسط' ? 'var(--neon-blue)' : 'var(--neon-orange)'}">${token.riskLevel}</span></div>
                <div><strong>ضغط الشراء:</strong> <span style="color: var(--neon-green)">${token.buyPressure}%</span></div>
                <div><strong>المنصة:</strong> ${token.dex.toUpperCase()}</div>
            </div>

            ${enhancedToken.analysis ? `
                <div style="background: rgba(0,0,0,0.3); padding: 15px; border-radius: 10px; margin-bottom: 15px;">
                    <h4 style="color: var(--neon-orange); margin-bottom: 10px;">⚠️ تحليل المخاطر</h4>
                    ${enhancedToken.analysis.risks.length > 0 ? `
                        <div style="margin-bottom: 10px;">
                            <strong style="color: var(--neon-orange);">عوامل الخطر:</strong>
                            <ul style="margin: 5px 0; padding-right: 20px;">
                                ${enhancedToken.analysis.risks.map(risk => `<li style="color: var(--text-secondary);">${risk}</li>`).join('')}
                            </ul>
                        </div>
                    ` : ''}
                    ${enhancedToken.analysis.strengths.length > 0 ? `
                        <div>
                            <strong style="color: var(--neon-green);">نقاط القوة:</strong>
                            <ul style="margin: 5px 0; padding-right: 20px;">
                                ${enhancedToken.analysis.strengths.map(strength => `<li style="color: var(--text-secondary);">${strength}</li>`).join('')}
                            </ul>
                        </div>
                    ` : ''}
                </div>
            ` : ''}

            <div style="background: rgba(0,0,0,0.3); padding: 15px; border-radius: 10px; margin-bottom: 15px;">
                <h4 style="color: var(--neon-green); margin-bottom: 10px;">إحصائيات المعاملات (24h)</h4>
                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
                    <div>شراء: <span style="color: var(--neon-green)">${token.txns24h.buys}</span></div>
                    <div>بيع: <span style="color: var(--neon-orange)">${token.txns24h.sells}</span></div>
                    <div>المجموع: <span style="color: var(--neon-blue)">${token.txns24h.total}</span></div>
                </div>
            </div>
            
            <div style="margin-bottom: 20px; padding: 10px; background: rgba(0,0,0,0.3); border-radius: 5px;">
                <small style="font-family: monospace; word-break: break-all; color: var(--text-muted);">
                    عنوان العقد: ${token.address}
                </small>
            </div>
            
            ${token.url ? `<div style="text-align: center;">
                <a href="${token.url}" target="_blank" 
                   style="color: var(--neon-green); text-decoration: none; 
                          background: rgba(0, 255, 136, 0.1); padding: 10px 20px; border-radius: 20px;">
                   🔗 عرض على DexScreener
                </a>
            </div>` : ''}
        </div>
    `;
    
    document.body.appendChild(modal);
    
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

function showTraderDetails(traderAddress) {
    const trader = window.app.currentData.topTraders.find(t => t.address === traderAddress);
    
    if (!trader) {
        console.log('Trader not found:', traderAddress);
        return;
    }

    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0,0,0,0.8); z-index: 10000;
        display: flex; justify-content: center; align-items: center;
    `;
    
    modal.innerHTML = `
        <div style="background: var(--secondary-bg); border: 1px solid var(--neon-green); 
                    border-radius: 15px; padding: 30px; max-width: 700px; width: 90%; max-height: 85vh; overflow-y: auto;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <h2 style="color: var(--neon-green); margin: 0;">🏆 متداول ماهر</h2>
                <button onclick="this.parentElement.parentElement.parentElement.remove()" 
                        style="background: none; border: none; color: var(--text-secondary); 
                               font-size: 24px; cursor: pointer;">&times;</button>
            </div>
            
            <div style="background: rgba(0,0,0,0.3); padding: 15px; border-radius: 10px; margin-bottom: 20px;">
                <div style="font-family: monospace; font-size: 0.9rem; color: var(--text-muted); margin-bottom: 10px;">
                    عنوان المحفظة: ${trader.address}
                </div>
                ${trader.isSimulated ? '<div style="color: var(--neon-orange); font-size: 0.8rem; margin-bottom: 10px;">📊 هذه بيانات محاكاة للعرض</div>' : '<div style="color: var(--neon-green); font-size: 0.8rem; margin-bottom: 10px;">✅ بيانات حقيقية من APIs</div>'}
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                    <div style="text-align: center; padding: 10px; background: rgba(0, 255, 136, 0.1); border-radius: 8px;">
                        <div style="color: var(--neon-green); font-size: 1.5rem; font-weight: bold;">${trader.winRate}%</div>
                        <div style="font-size: 0.8rem; color: var(--text-muted);">نسبة النجاح</div>
                    </div>
                    <div style="text-align: center; padding: 10px; background: rgba(0, 212, 255, 0.1); border-radius: 8px;">
                        <div style="color: var(--neon-blue); font-size: 1.5rem; font-weight: bold;">+${trader.monthlyReturn.toFixed(1)}%</div>
                        <div style="font-size: 0.8rem; color: var(--text-muted);">العائد الشهري</div>
                    </div>
                </div>
            </div>

            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 20px;">
                <div><strong>إجمالي الأرباح:</strong><br><span style="color: var(--neon-green);">$${solanaAPI.formatNumber(trader.totalProfit)}</span></div>
                <div><strong>الصفقات الناجحة:</strong><br><span>${trader.successfulTrades}/${trader.totalTrades}</span></div>
                <div><strong>متوسط فترة الإمساك:</strong><br><span>${trader.averageHoldTime}</span></div>
            </div>

            <div style="background: rgba(0,0,0,0.3); padding: 15px; border-radius: 10px; margin-bottom: 20px;">
                <h4 style="color: var(--neon-blue); margin-bottom: 15px;">المراكز الحالية (${trader.activePositions})</h4>
                ${trader.currentTokens.map(token => `
                    <div style="display: flex; justify-content: space-between; align-items: center; 
                               padding: 10px; margin: 8px 0; background: rgba(255,255,255,0.05); border-radius: 8px;">
                        <div>
                            <div style="font-weight: bold; color: var(--neon-blue);">${token.symbol}</div>
                            <div style="font-size: 0.8rem; color: var(--text-muted);">${token.name}</div>
                            <div style="font-size: 0.7rem; color: var(--text-muted);">
                                حجم المركز: $${solanaAPI.formatNumber(token.positionSize)}
                            </div>
                        </div>
                        <div style="text-align: right;">
                            <div class="${token.traderProfit >= 0 ? 'profit-positive' : 'profit-negative'}" 
                                 style="font-weight: bold; font-size: 1.1rem;">
                                ${solanaAPI.formatPercent(token.traderProfit)}
                            </div>
                            <div style="font-size: 0.8rem; color: var(--text-muted);">
                                القيمة: $${solanaAPI.formatNumber(token.currentValue)}
                            </div>
                        </div>
                    </div>
                `).join('')}
                <div style="margin-top: 15px; padding: 10px; background: rgba(0, 255, 136, 0.1); border-radius: 8px;">
                    <strong style="color: var(--neon-green);">إجمالي القيمة الحالية: $${solanaAPI.formatNumber(trader.totalCurrentValue)}</strong>
                </div>
            </div>

            <div style="margin-bottom: 20px;">
                <h4 style="color: var(--neon-purple); margin-bottom: 10px;">التخصصات</h4>
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                    ${trader.specialties.map(specialty => `
                        <span style="background: rgba(184, 74, 255, 0.1); color: var(--neon-purple); 
                                     padding: 5px 12px; border-radius: 15px; font-size: 0.8rem;">
                            ${specialty}
                        </span>
                    `).join('')}
                </div>
            </div>

            ${trader.bestPerformingToken ? `
                <div style="background: rgba(0, 255, 136, 0.1); padding: 15px; border-radius: 10px;">
                    <h4 style="color: var(--neon-green); margin-bottom: 10px;">🎯 أفضل أداء</h4>
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <strong>${trader.bestPerformingToken.symbol}</strong>
                            <div style="font-size: 0.8rem; color: var(--text-muted);">${trader.bestPerformingToken.name}</div>
                        </div>
                        <div style="color: var(--neon-green); font-size: 1.3rem; font-weight: bold;">
                            ${solanaAPI.formatPercent(trader.bestPerformingToken.traderProfit)}
                        </div>
                    </div>
                </div>
            ` : ''}
        </div>
    `;
    
    document.body.appendChild(modal);
    
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

// Create and initialize the app
const app = new SolanaWhaleScope();

// Make app globally available
if (typeof window !== 'undefined') {
    window.SolanaWhaleScope = app;
    window.app = app;
    
    // Add global functions
    window.showTokenDetails = showTokenDetails;
    window.showTraderDetails = showTraderDetails;
    window.exportData = () => app.exportData();
    window.getStats = () => app.getPerformanceStats();
}

// Auto-start when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        app.init();
        app.initializeWhaleTracker();
        app.startPerformanceOptimization();
    });
} else {
    app.init();
    app.initializeWhaleTracker();
    app.startPerformanceOptimization();
}

// Cleanup on page unload
window.addEventListener('beforeunload', () => app.cleanup());

// Performance monitoring
setInterval(() => {
    const stats = app.getPerformanceStats();
    console.log('📊 App Stats:', stats);
}, 300000); // Every 5 minutes

// Add CSS for animations if not already present
if (!document.getElementById('app-animations')) {
    const style = document.createElement('style');
    style.id = 'app-animations';
    style.textContent = `
        @keyframes slideInRight {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        .trending-token:hover {
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(0, 212, 255, 0.2);
        }
        .top-trader:hover {
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(0, 255, 136, 0.2);
        }
        .recent-launch:hover {
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(184, 74, 255, 0.2);
        }
        .error-notification {
            border-left: 4px solid var(--neon-orange);
        }
        .whale-notification {
            border-left: 4px solid var(--neon-green);
        }
    `;
    document.head.appendChild(style);
}

// Additional utility functions
window.utils = {
    // Copy wallet address to clipboard
    copyToClipboard: function(text) {
        navigator.clipboard.writeText(text).then(() => {
            console.log('📋 تم نسخ العنوان');
            // Show temporary notification
            const notification = document.createElement('div');
            notification.style.cssText = `
                position: fixed; bottom: 20px; left: 20px;
                background: var(--neon-green); color: var(--primary-bg);
                padding: 10px 20px; border-radius: 5px;
                font-size: 0.9rem; z-index: 10000;
                animation: slideInLeft 0.3s ease-out;
            `;
            notification.textContent = 'تم نسخ العنوان!';
            document.body.appendChild(notification);
            setTimeout(() => notification.remove(), 2000);
        });
    },

    // Format time ago
    timeAgo: function(timestamp) {
        const now = Date.now();
        const diff = now - timestamp;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (days > 0) return `منذ ${days} ${days === 1 ? 'يوم' : 'أيام'}`;
        if (hours > 0) return `منذ ${hours} ${hours === 1 ? 'ساعة' : 'ساعات'}`;
        if (minutes > 0) return `منذ ${minutes} ${minutes === 1 ? 'دقيقة' : 'دقائق'}`;
        return 'الآن';
    },

    // Open token on external sites
    openToken: function(address, site = 'dexscreener') {
        const urls = {
            dexscreener: `https://dexscreener.com/solana/${address}`,
            solscan: `https://solscan.io/token/${address}`,
            jupiter: `https://jup.ag/swap/SOL-${address}`
        };
        
        if (urls[site]) {
            window.open(urls[site], '_blank');
        }
    },

    // Show/hide loading overlay
    showLoading: function(message = 'جاري التحميل...') {
        const existing = document.getElementById('global-loading');
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.id = 'global-loading';
        overlay.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0, 0, 0, 0.8); z-index: 15000;
            display: flex; justify-content: center; align-items: center;
            backdrop-filter: blur(5px);
        `;
        
        overlay.innerHTML = `
            <div style="text-align: center; color: var(--text-primary);">
                <div class="loading" style="width: 40px; height: 40px; margin: 0 auto 20px;"></div>
                <div style="font-size: 1.2rem;">${message}</div>
            </div>
        `;
        
        document.body.appendChild(overlay);
    },

    hideLoading: function() {
        const overlay = document.getElementById('global-loading');
        if (overlay) overlay.remove();
    },

    // Show success message
    showSuccess: function(message) {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed; top: 20px; right: 20px;
            background: var(--neon-green); color: var(--primary-bg);
            padding: 15px 20px; border-radius: 10px;
            font-size: 1rem; z-index: 10000;
            box-shadow: 0 10px 30px rgba(0, 255, 136, 0.3);
            animation: slideInRight 0.3s ease-out;
        `;
        notification.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px;">
                <i class="fas fa-check-circle"></i>
                <span>${message}</span>
            </div>
        `;
        
        document.body.appendChild(notification);
        setTimeout(() => notification.remove(), 4000);
    },

    // Validate Solana address
    isValidSolanaAddress: function(address) {
        return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
    },

    // Format currency
    formatCurrency: function(amount, currency = 'USD') {
        return new Intl.NumberFormat('ar-SA', {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 6
        }).format(amount);
    },

    // Get trend emoji
    getTrendEmoji: function(change) {
        if (change > 50) return '🚀';
        if (change > 20) return '📈';
        if (change > 5) return '⬆️';
        if (change > -5) return '➡️';
        if (change > -20) return '⬇️';
        return '📉';
    },

    // Risk level emoji
    getRiskEmoji: function(level) {
        switch (level) {
            case 'منخفض': return '🟢';
            case 'متوسط': return '🟡';
            case 'عالي': return '🔴';
            default: return '⚪';
        }
    }
};

// Global keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Alt + S for search focus
    if (e.altKey && e.key === 's') {
        e.preventDefault();
        const searchInput = document.getElementById('tokenSearch');
        if (searchInput) {
            searchInput.focus();
        }
    }
    
    // Alt + R for refresh
    if (e.altKey && e.key === 'r') {
        e.preventDefault();
        app.forceRefresh();
    }
    
    // Alt + E for export
    if (e.altKey && e.key === 'e') {
        e.preventDefault();
        app.exportData();
    }
    
    // Alt + T for trending view
    if (e.altKey && e.key === 't') {
        e.preventDefault();
        app.handleNavigation('trending');
    }
    
    // Alt + W for whales view
    if (e.altKey && e.key === 'w') {
        e.preventDefault();
        app.handleNavigation('whales');
    }
    
    // Escape to close modals
    if (e.key === 'Escape') {
        const modals = document.querySelectorAll('[style*="position: fixed"][style*="z-index"]');
        modals.forEach(modal => {
            if (modal.style.zIndex >= 10000) {
                modal.remove();
            }
        });
    }
});

// Auto-save user preferences
const preferences = {
    save: function(key, value) {
        try {
            localStorage.setItem(`solana_whale_scope_${key}`, JSON.stringify(value));
        } catch (e) {
            console.warn('Cannot save preference:', e);
        }
    },
    
    load: function(key, defaultValue = null) {
        try {
            const stored = localStorage.getItem(`solana_whale_scope_${key}`);
            return stored ? JSON.parse(stored) : defaultValue;
        } catch (e) {
            return defaultValue;
        }
    },
    
    init: function() {
        // Load saved sorting preference
        const savedSort = this.load('sort_preference', 'trending');
        const sortSelect = document.getElementById('sortTrending');
        if (sortSelect && savedSort) {
            sortSelect.value = savedSort;
        }
        
        // Load saved risk filter
        const savedRisk = this.load('risk_filter', 'all');
        const riskFilter = document.getElementById('riskFilter');
        if (riskFilter && savedRisk) {
            riskFilter.value = savedRisk;
        }
    }
};

// Initialize preferences
setTimeout(() => preferences.init(), 1000);

// Save preferences on change
document.addEventListener('change', (e) => {
    if (e.target.id === 'sortTrending') {
        preferences.save('sort_preference', e.target.value);
    }
    if (e.target.id === 'riskFilter') {
        preferences.save('risk_filter', e.target.value);
    }
});

// Enhanced error handling
window.addEventListener('error', (e) => {
    console.error('Global error:', e.error);
    if (e.error && e.error.message) {
        app.showError('خطأ في التطبيق: ' + e.error.message);
    }
});

window.addEventListener('unhandledrejection', (e) => {
    console.error('Unhandled promise rejection:', e.reason);
    if (e.reason && e.reason.message) {
        app.showError('خطأ في الشبكة: ' + e.reason.message);
    }
});
// Final initialization log
console.log(`
🎉 SolanaWhaleScope v2.0 تم تحميله بنجاح!

📋 الاختصارات المتاحة:
• Alt + S: التركيز على البحث
• Alt + R: تحديث البيانات
• Alt + E: تصدير البيانات  
• Alt + T: عرض الترندنغ
• Alt + W: عرض المتداولين
• Escape: إغلاق النوافذ المنبثقة

🔧 لتفعيل البيانات الحقيقية:
• احصل على Helius API key من helius.xyz
• احصل على Solscan token من solscan.io
• عدّل السطر 28-30 في main.js

🌟 المميزات الجديدة:
✅ تتبع حقيقي للمتداولين
✅ كشف تحركات الحيتان
✅ تحليل مخاطر متقدم
✅ تحديث تلقائي للبيانات
✅ نظام إشعارات ذكي
`);
