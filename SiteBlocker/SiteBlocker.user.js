// ==UserScript==
// @name         Site Blocker
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Полноэкранная блокировка сайтов
// @author       kaallaash
// @match        *://*.youtube.com/*
// @match        *://youtube.com/*
// @match        *://*.youtu.be/*
// @match        *://youtu.be/*
// @match        *://*.youtube-nocookie.com/*
// @match        *://*.google.com/*
// @match        *://google.com/*
// @downloadURL  https://kaallaash.github.io/FileStorage/SiteBlocker/SiteBlocker.user.js
// @updateURL    https://kaallaash.github.io/FileStorage/SiteBlocker/SiteBlocker.meta.js
// @run-at       document-start
// @grant        GM_xmlhttpRequest
// @connect      site-block-info.vh407.by2040.ihb.by
// ==/UserScript==

(function (gmRequest) {
    'use strict';

    const API_HOST = 'site-block-info.vh407.by2040.ihb.by';
    const OVERLAY_ID = 'site-blocker-overlay';
    const CACHE_KEY = 'siteBlocker_status';
    const DEBUG_KEY = 'siteBlocker_debug';
    const POLL_MS = 20000;

    const targetHost = resolveHost(location.hostname);
    if (!targetHost) {
        return;
    }

    let currentStatus = readCache();
    if (currentStatus && currentStatus.isBlocked) {
        ensureBlocked();
    }

    refreshStatus();
    setInterval(refreshStatus, POLL_MS);

    document.addEventListener('DOMContentLoaded', function () {
        if (currentStatus && currentStatus.isBlocked) {
            ensureBlocked();
        }
    });

    const startObserver = function () {
        if (!document.documentElement) {
            setTimeout(startObserver, 10);
            return;
        }

        const observer = new MutationObserver(function () {
            if (!currentStatus || !currentStatus.isBlocked) {
                return;
            }

            if (!document.getElementById(OVERLAY_ID)) {
                createOverlay(currentStatus);
            }
        });
        observer.observe(document.documentElement, { childList: true, subtree: true });
    };
    startObserver();

    setInterval(function () {
        if (currentStatus && currentStatus.isBlocked) {
            ensureBlocked();
        }
    }, 1000);

    function refreshStatus() {
        const url = 'https://' + API_HOST + '/api/BlockedSites/status?host=' + encodeURIComponent(targetHost);
        gmRequest({
            method: 'GET',
            url: url,
            timeout: 8000,
            onload: function (response) {
                if (response.status === 404) {
                    applyStatus(null);
                    return;
                }

                if (response.status !== 200) {
                    debug('API status', response.status);
                    return;
                }

                try {
                    applyStatus(JSON.parse(response.responseText));
                } catch (error) {
                    debug('Не удалось разобрать ответ API', error);
                }
            },
            onerror: function (error) {
                debug('Сетевая ошибка API', error);
            },
            ontimeout: function () {
                debug('Таймаут API');
            }
        });
    }

    function applyStatus(status) {
        if (!status || !status.isBlocked) {
            currentStatus = null;
            sessionStorage.removeItem(CACHE_KEY);
            removeOverlay();
            return;
        }

        currentStatus = {
            host: status.host || targetHost,
            displayName: status.displayName || targetHost,
            isBlocked: true,
            isFullyBlocked: status.isFullyBlocked === true,
            blockedUntil: status.blockedUntil || null
        };
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(currentStatus));
        ensureBlocked();
    }

    function ensureBlocked() {
        createOverlay(currentStatus);
        stopVideos();
    }

    function createOverlay(status) {
        if (!status || document.getElementById(OVERLAY_ID) || !document.documentElement) {
            return;
        }

        const text = describe(status);
        const overlay = document.createElement('div');
        overlay.id = OVERLAY_ID;
        overlay.style.cssText = [
            'position: fixed',
            'top: 0', 'left: 0',
            'width: 100vw', 'height: 100vh',
            'background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
            'color: #fff',
            'display: flex',
            'flex-direction: column',
            'align-items: center',
            'justify-content: center',
            'text-align: center',
            'z-index: 2147483647',
            'font-family: "Segoe UI", Roboto, Arial, sans-serif',
            'padding: 20px',
            'box-sizing: border-box',
            'user-select: none',
            'pointer-events: all',
            'margin: 0'
        ].join(' !important; ') + ' !important;';

        const emojiDiv = document.createElement('div');
        emojiDiv.style.cssText = 'font-size: clamp(60px, 15vw, 160px); margin-bottom: 20px;';
        emojiDiv.textContent = '🚫';

        const titleH1 = document.createElement('h1');
        titleH1.style.cssText = 'font-size: clamp(28px, 6vw, 64px); margin: 0 0 20px 0; font-weight: 700; letter-spacing: 1px;';
        titleH1.textContent = text.title;

        const messageP = document.createElement('p');
        messageP.style.cssText = 'font-size: clamp(16px, 3vw, 28px); max-width: 800px; line-height: 1.5; opacity: 0.85; white-space: pre-line; margin: 0;';
        messageP.textContent = text.message;

        const footerDiv = document.createElement('div');
        footerDiv.style.cssText = 'margin-top: 40px; font-size: clamp(12px, 1.5vw, 16px); opacity: 0.4;';
        footerDiv.textContent = 'Займитесь чем-нибудь полезным 😊';

        overlay.appendChild(emojiDiv);
        overlay.appendChild(titleH1);
        overlay.appendChild(messageP);
        overlay.appendChild(footerDiv);
        document.documentElement.appendChild(overlay);

        document.documentElement.style.overflow = 'hidden';
        if (document.body) {
            document.body.style.overflow = 'hidden';
        }
    }

    function removeOverlay() {
        const overlay = document.getElementById(OVERLAY_ID);
        if (overlay) {
            overlay.remove();
        }

        document.documentElement.style.overflow = '';
        if (document.body) {
            document.body.style.overflow = '';
        }
    }

    function describe(status) {
        const name = status.displayName || status.host;
        const until = status.blockedUntil ? formatLocal(status.blockedUntil) : null;

        if (status.isFullyBlocked && until) {
            return {
                title: name + ' недоступен',
                message: 'Сайт заблокирован полностью.\nТаймер до ' + until + '.'
            };
        }

        if (status.isFullyBlocked) {
            return {
                title: name + ' недоступен',
                message: 'Сайт заблокирован.'
            };
        }

        if (until) {
            return {
                title: name + ' недоступен',
                message: 'Сайт заблокирован до ' + until + '.'
            };
        }

        return {
            title: name + ' недоступен',
            message: 'Сайт временно не работает.\nПопробуйте позже.'
        };
    }

    function formatLocal(value) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            return value;
        }

        return date.toLocaleString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    function stopVideos() {
        document.querySelectorAll('video').forEach(function (video) {
            try {
                if (!video.paused) {
                    video.pause();
                }
                video.muted = true;
                video.removeAttribute('src');
                video.load();
            } catch (error) {
            }
        });
    }

    function resolveHost(hostname) {
        const host = (hostname || '').toLowerCase();
        if (host === 'youtube.com' || host.endsWith('.youtube.com') ||
            host === 'youtu.be' || host.endsWith('.youtu.be') ||
            host === 'youtube-nocookie.com' || host.endsWith('.youtube-nocookie.com')) {
            return 'youtube.com';
        }

        if (host === 'google.com' || host.endsWith('.google.com')) {
            return 'google.com';
        }

        return null;
    }

    function readCache() {
        try {
            const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
            if (!cached || cached.host !== targetHost || !cached.isBlocked) {
                return null;
            }

            return cached;
        } catch (error) {
            return null;
        }
    }

    function debug() {
        try {
            if (localStorage.getItem(DEBUG_KEY) !== 'true') {
                return;
            }
        } catch (error) {
            return;
        }

        console.log.apply(console, ['[SiteBlocker]'].concat([].slice.call(arguments)));
    }
})(GM_xmlhttpRequest);
