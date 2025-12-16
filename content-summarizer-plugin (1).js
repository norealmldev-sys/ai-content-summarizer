/**
 * AI Content Summarizer + Audio Player Plugin
 * Version: 1.0.0
 * 
 * Installation:
 * <script>window.CODEWORDS_API_KEY='your_key_here';</script>
 * <script src="https://yoursite.com/content-summarizer-plugin.js"></script>
 */

(function() {
    'use strict';
    
    const CONFIG = {
        apiKey: window.CODEWORDS_API_KEY || '',
        serviceId: 'content_summarizer_audio_5e9e07ec',
        apiBaseUrl: 'https://api.codewords.agemo.ai/v1/run',
        voice: 'coral',
        buttonPosition: { bottom: '30px', right: '30px' },
        colors: { primary: '#667eea', secondary: '#764ba2', background: '#1a1a1a', text: '#e0e0e0' },
        autoSummarizeOnLoad: false,
        contentSelectors: ['article', 'main', '[role="main"]', '.post-content', '.article-content', '.entry-content', '.content']
    };
    
    if (!CONFIG.apiKey) {
        console.error('❌ CODEWORDS_API_KEY not set! Add: <script>window.CODEWORDS_API_KEY="your_key";</script>');
        return;
    }
    
    let isOpen = false, isLoading = false, currentSummary = null;
    
    function injectStyles() {
        const style = document.createElement('style');
        style.textContent = `.cw-summarizer-fab{position:fixed;bottom:${CONFIG.buttonPosition.bottom};right:${CONFIG.buttonPosition.right};width:60px;height:60px;border-radius:30px;background:linear-gradient(135deg,${CONFIG.colors.primary} 0%,${CONFIG.colors.secondary} 100%);box-shadow:0 4px 12px rgba(0,0,0,0.3);cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:10000;transition:all 0.3s ease}.cw-summarizer-fab:hover{transform:scale(1.1);box-shadow:0 6px 20px rgba(0,0,0,0.4)}.cw-summarizer-fab svg{width:28px;height:28px;fill:white}.cw-summarizer-panel{position:fixed;top:0;right:-450px;width:450px;height:100vh;background:${CONFIG.colors.background};box-shadow:-4px 0 20px rgba(0,0,0,0.5);z-index:9999;transition:right 0.4s cubic-bezier(0.4,0,0.2,1);overflow-y:auto;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}.cw-summarizer-panel.open{right:0}.cw-summarizer-header{background:linear-gradient(135deg,${CONFIG.colors.primary} 0%,${CONFIG.colors.secondary} 100%);padding:20px;color:white;display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;z-index:10}.cw-summarizer-header h2{margin:0;font-size:18px;font-weight:600}.cw-summarizer-close{background:rgba(255,255,255,0.2);border:none;color:white;font-size:24px;cursor:pointer;width:32px;height:32px;display:flex;align-items:center;justify-content:center;border-radius:4px;transition:background 0.2s}.cw-summarizer-close:hover{background:rgba(255,255,255,0.3)}.cw-summarizer-content{padding:25px;color:${CONFIG.colors.text}}.cw-loading{text-align:center;padding:40px 20px}.cw-loader{border:4px solid #333;border-top:4px solid ${CONFIG.colors.primary};border-radius:50%;width:50px;height:50px;animation:cw-spin 1s linear infinite;margin:0 auto 20px}@keyframes cw-spin{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}.cw-loading-text{color:#999;font-size:14px;margin-top:10px}.cw-badge{display:inline-block;background:${CONFIG.colors.primary};color:white;padding:4px 12px;border-radius:4px;font-size:11px;font-weight:bold;margin-bottom:15px;text-transform:uppercase;letter-spacing:0.5px}.cw-summary-headline{font-size:22px;font-weight:bold;color:#4a9eff;line-height:1.4;margin-bottom:20px}.cw-summary-bullets{background:#2a2a2a;padding:20px;border-radius:8px;margin-bottom:20px}.cw-summary-bullets strong{color:${CONFIG.colors.primary};display:block;margin-bottom:10px}.cw-summary-bullets ul{margin:10px 0;padding-left:20px}.cw-summary-bullets li{margin:10px 0;line-height:1.6;color:${CONFIG.colors.text}}.cw-summary-text{line-height:1.8;margin-bottom:25px;color:#d0d0d0}.cw-audio-player{background:#2a2a2a;padding:20px;border-radius:8px;text-align:center}.cw-audio-player strong{display:block;color:${CONFIG.colors.primary};margin-bottom:15px;font-size:16px}.cw-audio-player audio{width:100%;margin-top:10px}.cw-error{background:#ff4444;color:white;padding:15px;border-radius:8px;margin:20px 0}.cw-error strong{display:block;margin-bottom:8px}.cw-retry-btn{background:${CONFIG.colors.primary};color:white;border:none;padding:10px 20px;border-radius:6px;cursor:pointer;font-size:14px;margin-top:15px;transition:background 0.2s}.cw-retry-btn:hover{background:${CONFIG.colors.secondary}}@media (max-width:500px){.cw-summarizer-panel{width:100%;right:-100%}.cw-summarizer-fab{bottom:20px;right:20px;width:56px;height:56px}}`;
        document.head.appendChild(style);
    }
    
    function extractPageContent() {
        for (const selector of CONFIG.contentSelectors) {
            const el = document.querySelector(selector);
            if (el && el.innerText.length > 200) {
                return el.innerText.replace(/\s+/g, ' ').trim().substring(0, 15000);
            }
        }
        return document.body.innerText.replace(/\s+/g, ' ').trim().substring(0, 15000);
    }
    
    function createFAB() {
        const fab = document.createElement('button');
        fab.className = 'cw-summarizer-fab';
        fab.setAttribute('aria-label', 'Open AI Summarizer');
        fab.innerHTML = '<svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>';
        fab.onclick = togglePanel;
        document.body.appendChild(fab);
    }
    
    function createPanel() {
        const panel = document.createElement('div');
        panel.className = 'cw-summarizer-panel';
        panel.innerHTML = '<div class="cw-summarizer-header"><h2>🎧 AI Summary</h2><button class="cw-summarizer-close">×</button></div><div class="cw-summarizer-content" id="cw-summarizer-content"><div class="cw-loading"><div class="cw-loader"></div><p class="cw-loading-text">Ready to summarize...</p></div></div>';
        panel.querySelector('.cw-summarizer-close').onclick = togglePanel;
        document.body.appendChild(panel);
    }
    
    function togglePanel() {
        const panel = document.querySelector('.cw-summarizer-panel');
        isOpen = !isOpen;
        panel.classList.toggle('open', isOpen);
        if (isOpen && !isLoading && !currentSummary) generateSummary();
    }
    
    async function generateSummary() {
        if (isLoading) return;
        isLoading = true;
        const contentDiv = document.getElementById('cw-summarizer-content');
        contentDiv.innerHTML = '<div class="cw-loading"><div class="cw-loader"></div><p class="cw-loading-text">Analyzing content...</p><p style="font-size:12px;color:#666;margin-top:10px">This may take 30-45 seconds</p></div>';
        
        try {
            const pageContent = extractPageContent();
            const response = await fetch(`${CONFIG.apiBaseUrl}/${CONFIG.serviceId}`, {
                method: 'POST',
                headers: {'Content-Type': 'application/json', 'Authorization': `Bearer ${CONFIG.apiKey}`},
                body: JSON.stringify({text: pageContent, voice: CONFIG.voice})
            });
            
            if (!response.ok) {
                const err = await response.json().catch(() => ({}));
                throw new Error(err.detail || `API error: ${response.status}`);
            }
            
            const data = await response.json();
            currentSummary = data;
            
            const bullets = data.bullets.map(b => `<li>${b}</li>`).join('');
            contentDiv.innerHTML = `
                <div class="cw-badge">AI Generated</div>
                <div class="cw-summary-headline">${data.headline}</div>
                <div class="cw-summary-bullets"><strong>📌 Key Takeaways:</strong><ul>${bullets}</ul></div>
                <div class="cw-summary-text">${data.summary.replace(/
/g, '<br>')}</div>
                <div class="cw-audio-player">
                    <strong>🎧 Listen to this summary</strong>
                    <audio controls><source src="${data.audio_url}" type="audio/mpeg"></audio>
                </div>
            `;
            
        } catch (error) {
            contentDiv.innerHTML = `<div class="cw-error"><strong>⚠️ Error</strong><p>${error.message}</p><button class="cw-retry-btn" onclick="window.cwRetry()">🔄 Retry</button></div>`;
            window.cwRetry = () => { currentSummary = null; generateSummary(); };
        } finally {
            isLoading = false;
        }
    }
    
    function init() {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', init);
            return;
        }
        injectStyles();
        createFAB();
        createPanel();
        
        if (CONFIG.autoSummarizeOnLoad) setTimeout(togglePanel, 1000);
        
        window.ContentSummarizer = {
            open: () => { if (!isOpen) togglePanel(); },
            close: () => { if (isOpen) togglePanel(); },
            summarize: generateSummary,
            getSummary: () => currentSummary,
            version: '1.0.0'
        };
        
        console.log('✅ Content Summarizer Plugin v1.0.0 loaded');
    }
    
    init();
})();
