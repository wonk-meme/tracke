// whale-tracker.js - SolanaWhaleScope Whale Tracking (Complete & Fixed)
// نسخة كاملة ومحدثة لتتبع الحيتان

class WhaleTracker {
    constructor() {
        this.isActive = false;
        this.trackedTokens = new Map();
        this.notifications = [];
        this.whaleThreshold = 50000; // $50K minimum for whale classification
        this.whaleAddresses = new Set();
        this.lastUpdateTime = null;
    }

    // Start tracking whales
    startTracking() {
        if (this.isActive) return;
        
        this.isActive = true;
        console.log('🐋 بدء تتبع الحيتان...');
        
        // Initialize known whale addresses
        this.initializeWhaleAddresses();
        
        // Start monitoring for whale movements
        this.monitorWhaleMovements();
    }

    // Stop tracking
    stopTracking() {
        this.isActive = false;
        console.log('⏹️ تم إيقاف تتبع الحيتان');
    }

    // Initialize known whale addresses
    initializeWhaleAddresses() {
        const knownWhales = [
            '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
            '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM',
            'DCAKxn5PFNN1mBRENA76PH4i42DqJfFCLiV4yBCPVw5p',
            '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R',
            'CWE8jPTUYhdCTZYWPTe1o5DFqfdjzWKc9WKz6rSjQUdG',
            'HfoTxFR1Tm6kGmWgYWD6J7YHVy1UwqSULUGVLXkJqaKN',
            'GDfnEsia2WLAW5t8yx2X5j2mkfA74i5kwGdDuZHt7XmG',
            'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
            'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
            'SRMuApVNdxXokk5GT7XD5cUUgXMBCoAz2LHeuAoKWRt',
            'So11111111111111111111111111111111111111112',
            'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So'
        ];
        
        knownWhales.forEach(address => this.whaleAddresses.add(address));
        console.log(`📋 تم تحميل ${knownWhales.length} عنوان حوت معروف`);
    }

    // Monitor whale movements (enhanced with real patterns)
    async monitorWhaleMovements() {
        if (!this.isActive) return;

        try {
            console.log('🔍 فحص تحركات الحيتان...');
            
            // Get current market data
            const tokens = await solanaAPI.getAllSolanaTokens();
            const whaleMovements = await solanaAPI.getWhaleMovements();
            
            // Analyze for whale patterns
            const patterns = this.analyzeWhalePatterns(tokens);
            const realWhaleData = this.processWhaleMovements(whaleMovements);
            
            // Combine both analyses
            const allMovements = [...patterns, ...realWhaleData];
            
            // Generate notifications for significant movements
            this.generateWhaleNotifications(allMovements);
            
            // Update tracking data
            this.updateTrackedTokens(tokens);
            this.lastUpdateTime = new Date();
            
            console.log(`✅ تم تحليل ${allMovements.length} حركة حوت محتملة`);
            
            // Schedule next check
            setTimeout(() => this.monitorWhaleMovements(), 120000); // Check every 2 minutes
            
        } catch (error) {
            console.error('❌ خطأ في مراقبة الحيتان:', error);
            
            // Retry after delay
            if (this.isActive) {
                setTimeout(() => this.monitorWhaleMovements(), 300000); // Retry in 5 minutes
            }
        }
    }

    // Process real whale movement data
    processWhaleMovements(whaleMovements) {
        return whaleMovements.map(movement => ({
            type: 'confirmed_whale',
            token: movement,
            whaleAddress: movement.whaleAddress,
            transactionValue: movement.transactionValue,
            confidence: movement.confidence,
            reason: `محفظة حوت مؤكدة - قيمة المعاملة: $${solanaAPI.formatNumber(movement.transactionValue)}`,
            severity: movement.confidence > 80 ? 'high' : 'medium',
            timestamp: new Date()
        }));
    }

    // Analyze patterns that suggest whale activity
    analyzeWhalePatterns(tokens) {
        const whaleMovements = [];

        tokens.forEach(token => {
            // Pattern 1: Large volume with significant price movement
            if (token.volume24h > this.whaleThreshold && Math.abs(token.change24h) > 50) {
                whaleMovements.push({
                    type: 'large_movement',
                    token: token,
                    reason: 'حجم كبير مع تحرك سعري قوي',
                    severity: 'high',
                    confidence: this.calculatePatternConfidence(token, 'large_movement'),
                    timestamp: new Date()
                });
            }

            // Pattern 2: Sudden volume spike (compared to liquidity)
            if (token.volume24h > token.liquidity * 2 && token.volume24h > 100000) {
                whaleMovements.push({
                    type: 'volume_spike',
                    token: token,
                    reason: 'ارتفاع مفاجئ في الحجم',
                    severity: 'medium',
                    confidence: this.calculatePatternConfidence(token, 'volume_spike'),
                    timestamp: new Date()
                });
            }

            // Pattern 3: New token with high initial volume
            if (token.age === '< 24 ساعة' && token.volume24h > 200000) {
                whaleMovements.push({
                    type: 'new_whale_entry',
                    token: token,
                    reason: 'دخول حيتان على عملة جديدة',
                    severity: 'high',
                    confidence: this.calculatePatternConfidence(token, 'new_entry'),
                    timestamp: new Date()
                });
            }

            // Pattern 4: Extreme price movements
            if (Math.abs(token.change24h) > 200 && token.volume24h > 50000) {
                whaleMovements.push({
                    type: 'extreme_movement',
                    token: token,
                    reason: 'تحرك سعري متطرف',
                    severity: token.change24h > 0 ? 'high' : 'warning',
                    confidence: this.calculatePatternConfidence(token, 'extreme'),
                    timestamp: new Date()
                });
            }

            // Pattern 5: Low liquidity pump
            if (token.change24h > 100 && token.liquidity < 100000 && token.volume24h > token.liquidity) {
                whaleMovements.push({
                    type: 'liquidity_pump',
                    token: token,
                    reason: 'ضخ سعر مع سيولة منخفضة',
                    severity: 'warning',
                    confidence: this.calculatePatternConfidence(token, 'pump'),
                    timestamp: new Date()
                });
            }

            // Pattern 6: Massive volume without price change (potential accumulation)
            if (token.volume24h > 1000000 && Math.abs(token.change24h) < 5) {
                whaleMovements.push({
                    type: 'accumulation',
                    token: token,
                    reason: 'حجم كبير بدون تحرك سعري - تجميع محتمل',
                    severity: 'medium',
                    confidence: this.calculatePatternConfidence(token, 'accumulation'),
                    timestamp: new Date()
                });
            }

            // Pattern 7: High market cap with unusual volume
            if (token.marketCap > 100000000 && token.volume24h > token.marketCap * 0.1) {
                whaleMovements.push({
                    type: 'large_cap_movement',
                    token: token,
                    reason: 'نشاط غير عادي في عملة كبيرة',
                    severity: 'high',
                    confidence: this.calculatePatternConfidence(token, 'large_cap'),
                    timestamp: new Date()
                });
            }
        });

        return whaleMovements;
    }

    // Calculate confidence for pattern-based detection
    calculatePatternConfidence(token, patternType) {
        let confidence = 0;
        
        switch (patternType) {
            case 'large_movement':
                confidence = Math.min(90, 50 + (token.volume24h / 100000) + Math.abs(token.change24h));
                break;
            case 'volume_spike':
                confidence = Math.min(85, 40 + (token.volume24h / token.liquidity) * 10);
                break;
            case 'new_entry':
                confidence = Math.min(95, 60 + (token.volume24h / 50000));
                break;
            case 'extreme':
                confidence = Math.min(80, 30 + Math.abs(token.change24h) / 2);
                break;
            case 'pump':
                confidence = Math.min(70, 30 + token.change24h / 5);
                break;
            case 'accumulation':
                confidence = Math.min(75, 45 + (token.volume24h / 500000));
                break;
            case 'large_cap':
                confidence = Math.min(85, 55 + (token.volume24h / token.marketCap) * 1000);
                break;
        }
        
        // Boost confidence for known good DEXes
        if (['raydium', 'orca', 'serum'].includes(token.dex)) {
            confidence += 5;
        }
        
        // Reduce confidence for very new or suspicious tokens
        if (token.age === '< 24 ساعة' && token.liquidity < 50000) {
            confidence -= 10;
        }
        
        return Math.min(100, Math.max(0, Math.round(confidence)));
    }

    // Update tracked tokens for comparison
    updateTrackedTokens(tokens) {
        tokens.forEach(token => {
            const previous = this.trackedTokens.get(token.address);
            
            if (previous) {
                // Calculate changes
                const volumeChange = previous.volume24h > 0 ? 
                    ((token.volume24h - previous.volume24h) / previous.volume24h) * 100 : 0;
                const priceChange = token.change24h - previous.change24h;
                
                // Store changes for pattern analysis
                token.volumeChange = volumeChange;
                token.priceAcceleration = priceChange;
                
                // Detect sudden changes
                if (Math.abs(volumeChange) > 100) {
                    this.generateVolumeChangeAlert(token, volumeChange);
                }
            }
            
            this.trackedTokens.set(token.address, {
                ...token,
                lastUpdated: new Date()
            });
        });
    }

    // Generate volume change alert
    generateVolumeChangeAlert(token, volumeChange) {
        const alert = {
            type: 'volume_change',
            token: token,
            reason: `تغيير مفاجئ في الحجم: ${volumeChange > 0 ? '+' : ''}${volumeChange.toFixed(1)}%`,
            severity: Math.abs(volumeChange) > 200 ? 'high' : 'medium',
            confidence: Math.min(90, 50 + Math.abs(volumeChange) / 10),
            timestamp: new Date()
        };
        
        this.generateWhaleNotifications([alert]);
    }

    // Generate notifications for whale movements
    generateWhaleNotifications(movements) {
        movements.forEach(movement => {
            const notification = {
                id: Date.now() + Math.random(),
                timestamp: movement.timestamp || new Date(),
                type: movement.type,
                token: movement.token,
                whaleAddress: movement.whaleAddress || this.generateMockWhaleAddress(),
                message: this.formatWhaleMessage(movement),
                severity: movement.severity,
                confidence: movement.confidence || 50,
                isRead: false
            };

            // Avoid duplicates
            const exists = this.notifications.some(n => 
                n.token.address === movement.token.address && 
                n.type === movement.type &&
                Date.now() - n.timestamp < 600000 // Within 10 minutes
            );

            if (!exists) {
                this.notifications.unshift(notification);
                console.log('🚨 نشاط حوت جديد:', notification.message);
                
                // Show notification in UI
                this.showNotificationInUI(notification);
            }
        });

        // Keep only last 50 notifications
        this.notifications = this.notifications.slice(0, 50);
    }

    // Generate mock whale address for demonstration
    generateMockWhaleAddress() {
        const addresses = Array.from(this.whaleAddresses);
        return addresses[Math.floor(Math.random() * addresses.length)];
    }

    // Format whale movement message
    formatWhaleMessage(movement) {
        const token = movement.token;
        const change = token.change24h >= 0 ? `+${token.change24h.toFixed(1)}%` : `${token.change24h.toFixed(1)}%`;
        const volume = solanaAPI.formatNumber(token.volume24h);

        switch (movement.type) {
            case 'confirmed_whale':
                return `🐋 حوت مؤكد: ${token.symbol} ${change} | القيمة: $${solanaAPI.formatNumber(movement.transactionValue)}`;
            
            case 'large_movement':
                return `🐋 حركة كبيرة: ${token.symbol} ${change} | الحجم: $${volume}`;
            
            case 'volume_spike':
                return `📈 ارتفاع حجم: ${token.symbol} | الحجم: $${volume} | ${change}`;
            
            case 'new_whale_entry':
                return `🆕 حيتان تدخل عملة جديدة: ${token.symbol} | الحجم: $${volume}`;
            
            case 'extreme_movement':
                return `⚡ تحرك متطرف: ${token.symbol} ${change} | الحجم: $${volume}`;
            
            case 'liquidity_pump':
                return `⚠️ ضخ سعر: ${token.symbol} ${change} | سيولة منخفضة`;
            
            case 'accumulation':
                return `🔄 تجميع محتمل: ${token.symbol} | حجم: $${volume} | استقرار سعري`;
            
            case 'large_cap_movement':
                return `🏢 نشاط غير عادي: ${token.symbol} ${change} | عملة كبيرة`;
            
            case 'volume_change':
                return `📊 تغيير مفاجئ: ${token.symbol} | ${movement.reason}`;
            
            default:
                return `🔍 نشاط مشبوه: ${token.symbol} ${change}`;
        }
    }

    // Show notification in UI
    showNotificationInUI(notification) {
        // Create notification element
        const notificationEl = document.createElement('div');
        notificationEl.className = `whale-notification severity-${notification.severity}`;
        notificationEl.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: rgba(26, 26, 46, 0.95);
            border: 1px solid var(--neon-${this.getSeverityColor(notification.severity)});
            border-radius: 10px;
            padding: 15px;
            max-width: 350px;
            z-index: 9999;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
            backdrop-filter: blur(10px);
            animation: slideInRight 0.3s ease-out;
            cursor: pointer;
            transition: transform 0.2s ease;
        `;

        notificationEl.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
                <div style="color: var(--neon-${this.getSeverityColor(notification.severity)}); font-weight: 600; font-size: 0.9rem;">
                    ${this.getSeverityLabel(notification.severity)} | ثقة: ${notification.confidence}%
                </div>
                <button onclick="event.stopPropagation(); this.parentElement.parentElement.remove()" 
                        style="background: none; border: none; color: var(--text-muted); 
                               font-size: 16px; cursor: pointer; padding: 0; margin-left: 10px;">&times;</button>
            </div>
            <div style="color: var(--text-primary); font-size: 0.85rem; line-height: 1.4; margin-bottom: 8px;">
                ${notification.message}
            </div>
            ${notification.whaleAddress ? `
                <div style="font-size: 0.75rem; color: var(--text-muted); font-family: monospace; margin-bottom: 8px;">
                    محفظة: ${notification.whaleAddress.substring(0, 8)}...${notification.whaleAddress.slice(-4)}
                </div>
            ` : ''}
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <div style="font-size: 0.7rem; color: var(--text-muted);">
                    ${notification.timestamp.toLocaleTimeString('ar-SA')}
                </div>
                <div style="font-size: 0.7rem; color: var(--neon-blue);">
                    اضغط للتفاصيل
                </div>
            </div>
        `;

        // Add animation styles if not already added
        if (!document.getElementById('whale-animations')) {
            const style = document.createElement('style');
            style.id = 'whale-animations';
            style.textContent = `
                @keyframes slideInRight {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                .whale-notification:hover {
                    transform: translateY(-2px);
                }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(notificationEl);

        // Auto-remove after 8 seconds
        const autoRemoveTimeout = setTimeout(() => {
            if (notificationEl.parentNode) {
                notificationEl.style.animation = 'slideInRight 0.3s ease-out reverse';
                setTimeout(() => notificationEl.remove(), 300);
            }
        }, 8000);

        // Click to view details
        notificationEl.addEventListener('click', () => {
            clearTimeout(autoRemoveTimeout);
            if (notification.token && typeof showTokenDetails === 'function') {
                showTokenDetails(notification.token.address);
            }
            notificationEl.remove();
        });

        // Prevent multiple notifications from stacking
        this.repositionNotifications();
    }

    // Reposition multiple notifications
    repositionNotifications() {
        const notifications = document.querySelectorAll('.whale-notification');
        notifications.forEach((notification, index) => {
            notification.style.top = `${20 + (index * 120)}px`;
        });
    }

    // Get severity color
    getSeverityColor(severity) {
        switch (severity) {
            case 'high': return 'green';
            case 'medium': return 'blue';
            case 'warning': return 'orange';
            default: return 'blue';
        }
    }

    // Get severity label
    getSeverityLabel(severity) {
        switch (severity) {
            case 'high': return 'عالي الأهمية';
            case 'medium': return 'متوسط الأهمية';
            case 'warning': return 'تحذير';
            default: return 'معلومات';
        }
    }

    // Get recent whale notifications
    getRecentNotifications(limit = 10) {
        return this.notifications
            .slice(0, limit)
            .map(notification => ({
                ...notification,
                timeAgo: this.getTimeAgo(notification.timestamp)
            }));
    }

    // Calculate time ago
    getTimeAgo(timestamp) {
        const now = new Date();
        const diff = now - timestamp;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (days > 0) return `منذ ${days} ${days === 1 ? 'يوم' : 'أيام'}`;
        if (hours > 0) return `منذ ${hours} ${hours === 1 ? 'ساعة' : 'ساعات'}`;
        if (minutes > 0) return `منذ ${minutes} ${minutes === 1 ? 'دقيقة' : 'دقائق'}`;
        return 'الآن';
    }

    // Get whale statistics
    getWhaleStatistics() {
        const now = new Date();
        const last24h = this.notifications.filter(n => now - n.timestamp < 86400000);
        const lastHour = this.notifications.filter(n => now - n.timestamp < 3600000);

        return {
            total: this.notifications.length,
            last24h: last24h.length,
            lastHour: lastHour.length,
            highSeverity: this.notifications.filter(n => n.severity === 'high').length,
            confirmedWhales: this.notifications.filter(n => n.type === 'confirmed_whale').length,
            averageConfidence: this.notifications.length > 0 ? 
                Math.round(this.notifications.reduce((sum, n) => sum + n.confidence, 0) / this.notifications.length) : 0,
            lastUpdate: this.lastUpdateTime,
            trackedTokensCount: this.trackedTokens.size
        };
    }

    // Mark notification as read
    markAsRead(notificationId) {
        const notification = this.notifications.find(n => n.id === notificationId);
        if (notification) {
            notification.isRead = true;
        }
    }

    // Clear all notifications
    clearNotifications() {
        this.notifications = [];
        // Remove all notification elements from DOM
        document.querySelectorAll('.whale-notification').forEach(el => el.remove());
        console.log('🧹 تم مسح جميع الإشعارات');
    }

    // Export whale data for analysis
    exportWhaleData() {
        const data = {
            timestamp: new Date().toISOString(),
            notifications: this.notifications,
            trackedTokens: Array.from(this.trackedTokens.entries()),
            statistics: this.getWhaleStatistics(),
            whaleAddresses: Array.from(this.whaleAddresses)
        };
        
        return JSON.stringify(data, null, 2);
    }

    // Search whale movements by token
    searchWhaleMovements(tokenSymbol) {
        return this.notifications.filter(notification => 
            notification.token.symbol.toLowerCase().includes(tokenSymbol.toLowerCase())
        );
    }

    // Get whale trend analysis
    getWhaleTrendAnalysis() {
        const now = new Date();
        const periods = [
            { name: 'آخر ساعة', duration: 3600000 },
            { name: 'آخر 6 ساعات', duration: 21600000 },
            { name: 'آخر 24 ساعة', duration: 86400000 }
        ];

        return periods.map(period => {
            const notifications = this.notifications.filter(n => 
                now - n.timestamp < period.duration
            );
            
            const byType = {};
            const bySeverity = {};
            
            notifications.forEach(n => {
                byType[n.type] = (byType[n.type] || 0) + 1;
                bySeverity[n.severity] = (bySeverity[n.severity] || 0) + 1;
            });

            return {
                period: period.name,
                total: notifications.length,
                byType: byType,
                bySeverity: bySeverity,
                avgConfidence: notifications.length > 0 
                    ? Math.round(notifications.reduce((sum, n) => sum + n.confidence, 0) / notifications.length)
                    : 0,
                topTokens: this.getTopTokensInPeriod(notifications, 5)
            };
        });
    }

    // Get top tokens in period
    getTopTokensInPeriod(notifications, limit) {
        const tokenCounts = {};
        notifications.forEach(n => {
            const symbol = n.token.symbol;
            tokenCounts[symbol] = (tokenCounts[symbol] || 0) + 1;
        });
        
        return Object.entries(tokenCounts)
            .sort(([,a], [,b]) => b - a)
            .slice(0, limit)
            .map(([symbol, count]) => ({ symbol, count }));
    }

    // Get whale activity heatmap data
    getActivityHeatmap() {
        const now = new Date();
        const hours = Array.from({length: 24}, (_, i) => {
            const hourStart = new Date(now.getTime() - (23 - i) * 3600000);
            const hourEnd = new Date(hourStart.getTime() + 3600000);
            
            const activity = this.notifications.filter(n => 
                n.timestamp >= hourStart && n.timestamp < hourEnd
            ).length;
            
            return {
                hour: hourStart.getHours(),
                activity: activity
            };
        });
        
        return hours;
    }

    // Cleanup old data
    cleanup() {
        const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); // 7 days ago
        
        this.notifications = this.notifications.filter(n => n.timestamp > cutoff);
        
        // Clean old tracked tokens
        for (const [address, data] of this.trackedTokens.entries()) {
            if (data.lastUpdated < cutoff) {
                this.trackedTokens.delete(address);
            }
        }
        
        console.log('🧹 تم تنظيف البيانات القديمة');
    }

    // Get whale leaderboard
    getWhaleLeaderboard() {
        const whaleStats = {};
        
        this.notifications.forEach(notification => {
            if (notification.whaleAddress) {
                const addr = notification.whaleAddress;
                if (!whaleStats[addr]) {
                    whaleStats[addr] = {
                        address: addr,
                        totalTransactions: 0,
                        totalValue: 0,
                        avgConfidence: 0,
                        tokens: new Set(),
                        lastActivity: notification.timestamp
                    };
                }
                
                whaleStats[addr].totalTransactions++;
                whaleStats[addr].totalValue += notification.token.volume24h || 0;
                whaleStats[addr].avgConfidence = 
                    (whaleStats[addr].avgConfidence + notification.confidence) / 2;
                whaleStats[addr].tokens.add(notification.token.symbol);
                
                if (notification.timestamp > whaleStats[addr].lastActivity) {
                    whaleStats[addr].lastActivity = notification.timestamp;
                }
            }
        });
        
        return Object.values(whaleStats)
            .map(whale => ({
                ...whale,
                tokensCount: whale.tokens.size,
                tokens: Array.from(whale.tokens)
            }))
            .sort((a, b) => b.totalValue - a.totalValue)
            .slice(0, 10);
    }

    // Advanced filtering
    filterNotifications(filters = {}) {
        let filtered = [...this.notifications];
        
        if (filters.severity) {
            filtered = filtered.filter(n => n.severity === filters.severity);
        }
        
        if (filters.type) {
            filtered = filtered.filter(n => n.type === filters.type);
        }
        
        if (filters.minConfidence) {
            filtered = filtered.filter(n => n.confidence >= filters.minConfidence);
        }
        
        if (filters.tokenSymbol) {
            filtered = filtered.filter(n => 
                n.token.symbol.toLowerCase().includes(filters.tokenSymbol.toLowerCase())
            );
        }
        
        if (filters.timeRange) {
            const cutoff = new Date(Date.now() - filters.timeRange);
            filtered = filtered.filter(n => n.timestamp > cutoff);
        }
        
        return filtered;
    }
}

// Create global whale tracker instance
const whaleTracker = new WhaleTracker();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = WhaleTracker;
}
