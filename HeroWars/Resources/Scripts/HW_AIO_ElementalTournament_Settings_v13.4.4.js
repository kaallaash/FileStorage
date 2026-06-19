// ============================================================
// HW AIO - Настройки Турнира Стихий (Elemental Tournament)
// Версия: 13.4.4
// ============================================================

(function (global) {
    'use strict';

    // ============================================================
    // КОНСТАНТЫ
    // ============================================================

    const MODULE_VERSION = '13.4.4';
    const DEBUG_KEY = 'hw_aio_debug';

    // ============================================================
    // УТИЛИТЫ ДЛЯ ЛОГИРОВАНИЯ
    // ============================================================

    function debugLog(level, ...args) {
        const isDebugEnabled = localStorage.getItem(DEBUG_KEY) === 'true';
        if (!isDebugEnabled) return;

        const consoleMethods = {
            'log': console.log,
            'warn': console.warn,
            'error': console.error,
            'info': console.info
        };

        const method = consoleMethods[level] || console.log;
        const prefix = '[HW AIO Settings]';
        method(prefix, ...args);
    }

    // ============================================================
    // НАСТРОЙКИ ПО УМОЛЧАНИЮ (DEFAULT)
    // ============================================================

    const DEFAULT_SETTINGS = {
        soundAlertEnabled: true,
        startFromPackId: null,
        testBattleCount: 5,
        finalCheckBattleCount: 50,
        finalCheckPacksCount: 5,
        testBattleCountStage8: 10,
        finalCheckBattleCountStage8: 50,
        finalCheckPacksCountStage8: 5,
        minRivalPower: 700,
        hideAllStageRaid: true
    };

    // ============================================================
    // ПЕРЕМЕННЫЕ СОСТОЯНИЯ
    // ============================================================

    let isSettingsModalOpen = false;
    let tempSettings = { ...DEFAULT_SETTINGS };
    let maxPackId = 0;
    let onSettingsSavedCallback = null;

    // ============================================================
    // ФУНКЦИИ ДЛЯ РАБОТЫ С НАСТРОЙКАМИ (ИЗ ОСНОВНОГО СКРИПТА)
    // ============================================================

    function loadSettingsFromCookies(callback) {
        const match = document.cookie.match(/(?:^|;\s*)hw_defence_settings=([^;]*)/);
        if (match) {
            try {
                const settingsObj = JSON.parse(decodeURIComponent(match[1]));
                callback(settingsObj);
                return;
            } catch (e) {
                debugLog('error', 'Ошибка парсинга настроек из Cookies', e);
            }
        }
        callback(null);
    }

    function saveSettingsToCookies(settingsObj) {
        const expires = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toUTCString();
        document.cookie = `hw_defence_settings=${encodeURIComponent(JSON.stringify(settingsObj))}; expires=${expires}; path=/`;
    }

    // ============================================================
    // ФУНКЦИЯ ПОЛУЧЕНИЯ ТЕКУЩИХ НАСТРОЕК
    // ============================================================

    function getCurrentSettings() {
        if (global.HW_AIO_SETTINGS) {
            return { ...global.HW_AIO_SETTINGS };
        }

        let settings = { ...DEFAULT_SETTINGS };
        loadSettingsFromCookies(function (cookieSettings) {
            if (cookieSettings) {
                settings = { ...DEFAULT_SETTINGS, ...cookieSettings };
            }
        });
        return settings;
    }

    // ============================================================
    // СОЗДАНИЕ МОДАЛЬНОГО ОКНА НАСТРОЕК
    // ============================================================

    function createSettingsModal(options = {}) {
        if (isSettingsModalOpen) {
            closeSettingsModal();
            return;
        }

        const {
            maxPackId: maxId = 0,
            onSave = null,
            onCancel = null,
            onReset = null,
            hideAllStageRaid: hideAllStageRaidOption
        } = options;

        maxPackId = maxId;
        onSettingsSavedCallback = onSave;

        const currentSettings = getCurrentSettings();

        tempSettings = {
            soundAlertEnabled: currentSettings.soundAlertEnabled !== undefined ? currentSettings.soundAlertEnabled : DEFAULT_SETTINGS.soundAlertEnabled,
            startFromPackId: currentSettings.startFromPackId !== undefined ? currentSettings.startFromPackId : DEFAULT_SETTINGS.startFromPackId,
            testBattleCount: currentSettings.testBattleCount !== undefined ? currentSettings.testBattleCount : DEFAULT_SETTINGS.testBattleCount,
            finalCheckBattleCount: currentSettings.finalCheckBattleCount !== undefined ? currentSettings.finalCheckBattleCount : DEFAULT_SETTINGS.finalCheckBattleCount,
            finalCheckPacksCount: currentSettings.finalCheckPacksCount !== undefined ? currentSettings.finalCheckPacksCount : DEFAULT_SETTINGS.finalCheckPacksCount,
            testBattleCountStage8: currentSettings.testBattleCountStage8 !== undefined ? currentSettings.testBattleCountStage8 : DEFAULT_SETTINGS.testBattleCountStage8,
            finalCheckBattleCountStage8: currentSettings.finalCheckBattleCountStage8 !== undefined ? currentSettings.finalCheckBattleCountStage8 : DEFAULT_SETTINGS.finalCheckBattleCountStage8,
            finalCheckPacksCountStage8: currentSettings.finalCheckPacksCountStage8 !== undefined ? currentSettings.finalCheckPacksCountStage8 : DEFAULT_SETTINGS.finalCheckPacksCountStage8,
            minRivalPower: currentSettings.minRivalPower !== undefined ? currentSettings.minRivalPower : DEFAULT_SETTINGS.minRivalPower,
            hideAllStageRaid: hideAllStageRaidOption !== undefined
                ? hideAllStageRaidOption !== false
                : currentSettings.hideAllStageRaid !== false
        };

        // ========== СОЗДАНИЕ DOM ЭЛЕМЕНТОВ ==========

        const overlay = document.createElement('div');
        overlay.id = 'hw-settings-modal';

        const modal = document.createElement('div');
        modal.className = 'modal';

        const closeBtn = document.createElement('div');
        closeBtn.className = 'close-btn';
        closeBtn.textContent = '✕';
        closeBtn.onclick = function () {
            closeSettingsModal();
            if (onCancel) onCancel();
        };

        const title = document.createElement('div');
        title.className = 'modal-title';
        title.textContent = '⚙️ Настройки';

        let tabStyle = document.getElementById('hw-settings-tabs-style');
        if (!tabStyle) {
            tabStyle = document.createElement('style');
            tabStyle.id = 'hw-settings-tabs-style';
            document.head.appendChild(tabStyle);
        }
        tabStyle.textContent = [
            '#hw-settings-modal .modal{padding:22px 30px 18px;max-height:94vh;overflow-y:auto}',
            '#hw-settings-modal .modal-title{margin-bottom:14px;padding-bottom:10px;font-size:19px}',
            '#hw-settings-modal .settings-tabs{position:relative;display:flex;gap:0;margin:0;padding:0;border-bottom:1px solid rgba(255,255,255,.08)}',
            '#hw-settings-modal .settings-tab{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;padding:9px 8px 11px;border:none;background:transparent;color:#8b90a5;cursor:pointer;font-size:13px;font-weight:600;font-family:Arial,sans-serif;text-align:center;user-select:none;line-height:1.2;transition:color .2s ease}',
            '#hw-settings-modal .settings-tab:hover{color:#d7dbe8}',
            '#hw-settings-modal .settings-tab.active{color:#fff}',
            '#hw-settings-modal .settings-tab svg{width:16px;height:16px;flex-shrink:0;opacity:.8}',
            '#hw-settings-modal .settings-tab.active svg{opacity:1}',
            '#hw-settings-modal .settings-tab-indicator{position:absolute;left:0;bottom:-1px;height:2px;border-radius:2px 2px 0 0;background:linear-gradient(90deg,#667eea,#9b7bff);box-shadow:0 0 10px rgba(102,126,234,.55);transition:transform .22s ease,width .22s ease;pointer-events:none}',
            '#hw-settings-modal .settings-panels{position:relative;margin:12px 0 10px}',
            '#hw-settings-modal .settings-panel{display:none;flex-direction:column;gap:11px;background:#1e1e2e;transition:none!important}',
            '#hw-settings-modal .settings-panel.active{display:flex}',
            '#hw-settings-modal .sound-row{padding:7px 12px;margin-bottom:2px}',
            '#hw-settings-modal .settings-field{padding:3px 0}',
            '#hw-settings-modal .info-block{padding:8px 13px;margin:2px 0 4px}',
            '#hw-settings-modal .reset-btn{margin:2px 0}',
            '#hw-settings-modal .buttons-row{margin-top:4px}',
            '#hw-settings-modal .save-btn,#hw-settings-modal .cancel-btn{padding:9px 0}',
            '#hw-settings-modal .hw-settings-table th,#hw-settings-modal .hw-settings-table td{padding:5px 8px}'
        ].join('');

        const tabs = document.createElement('div');
        tabs.className = 'settings-tabs';
        tabs.setAttribute('role', 'tablist');

        function makeTabIcon(pathD) {
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', '0 0 24 24');
            svg.setAttribute('aria-hidden', 'true');
            svg.setAttribute('fill', 'none');
            svg.setAttribute('stroke', 'currentColor');
            svg.setAttribute('stroke-width', '2');
            svg.setAttribute('stroke-linecap', 'round');
            svg.setAttribute('stroke-linejoin', 'round');
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', pathD);
            svg.appendChild(path);
            return svg;
        }

        const tournamentTab = document.createElement('div');
        tournamentTab.className = 'settings-tab active';
        tournamentTab.setAttribute('role', 'tab');
        tournamentTab.setAttribute('aria-selected', 'true');
        tournamentTab.tabIndex = 0;
        tournamentTab.appendChild(makeTabIcon('M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2z'));
        tournamentTab.appendChild(document.createTextNode('Турнир Стихий'));

        const interfaceTab = document.createElement('div');
        interfaceTab.className = 'settings-tab';
        interfaceTab.setAttribute('role', 'tab');
        interfaceTab.setAttribute('aria-selected', 'false');
        interfaceTab.tabIndex = 0;
        interfaceTab.appendChild(makeTabIcon('M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0zM6 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0z'));
        interfaceTab.appendChild(document.createTextNode('Интерфейс'));

        const tabIndicator = document.createElement('div');
        tabIndicator.className = 'settings-tab-indicator';

        tabs.appendChild(tournamentTab);
        tabs.appendChild(interfaceTab);
        tabs.appendChild(tabIndicator);

        const panelsWrap = document.createElement('div');
        panelsWrap.className = 'settings-panels';

        const fieldsContainer = document.createElement('div');
        fieldsContainer.className = 'settings-panel active';
        fieldsContainer.setAttribute('role', 'tabpanel');

        const interfacePanel = document.createElement('div');
        interfacePanel.className = 'settings-panel';
        interfacePanel.setAttribute('role', 'tabpanel');

        function syncTabIndicator() {
            const active = tabs.querySelector('.settings-tab.active');
            if (!active)
                return;
            tabIndicator.style.width = active.offsetWidth + 'px';
            tabIndicator.style.transform = 'translateX(' + active.offsetLeft + 'px)';
        }

        function syncPanelsHeight() {
            const panels = [fieldsContainer, interfacePanel];
            let maxHeight = 0;
            panels.forEach(function (panel) {
                const isActive = panel.classList.contains('active');
                panel.style.display = 'flex';
                panel.style.visibility = isActive ? 'visible' : 'hidden';
                panel.style.position = isActive ? 'relative' : 'absolute';
                panel.style.left = '0';
                panel.style.right = '0';
                panel.style.width = '100%';
                maxHeight = Math.max(maxHeight, panel.offsetHeight);
            });
            panels.forEach(function (panel) {
                const isActive = panel.classList.contains('active');
                panel.style.display = isActive ? 'flex' : 'none';
                panel.style.visibility = '';
                panel.style.position = '';
                panel.style.left = '';
                panel.style.right = '';
                panel.style.width = '';
            });
            panelsWrap.style.minHeight = maxHeight + 'px';
        }

        function showSettingsTab(name) {
            const tournamentActive = name === 'tournament';
            tournamentTab.classList.toggle('active', tournamentActive);
            interfaceTab.classList.toggle('active', !tournamentActive);
            tournamentTab.setAttribute('aria-selected', tournamentActive ? 'true' : 'false');
            interfaceTab.setAttribute('aria-selected', tournamentActive ? 'false' : 'true');
            fieldsContainer.classList.toggle('active', tournamentActive);
            interfacePanel.classList.toggle('active', !tournamentActive);
            fieldsContainer.style.display = tournamentActive ? 'flex' : 'none';
            interfacePanel.style.display = tournamentActive ? 'none' : 'flex';
            syncTabIndicator();
            syncPanelsHeight();
        }

        tournamentTab.onclick = function () { showSettingsTab('tournament'); };
        interfaceTab.onclick = function () { showSettingsTab('interface'); };
        tournamentTab.onkeydown = function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                showSettingsTab('tournament');
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                showSettingsTab('interface');
                interfaceTab.focus();
            }
        };
        interfaceTab.onkeydown = function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                showSettingsTab('interface');
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                showSettingsTab('tournament');
                tournamentTab.focus();
            }
        };

        // ========== ПОЛЕ: ЗВУКОВОЕ ОПОВЕЩЕНИЕ ==========
        const soundRow = document.createElement('div');
        soundRow.className = 'sound-row';

        const soundLabelContainer = document.createElement('div');
        soundLabelContainer.style.cssText = 'display: flex; align-items: center;';

        const soundLabel = document.createElement('span');
        soundLabel.className = 'label';
        soundLabel.textContent = '🔊 Звуковое оповещение при нахождении 100% результата';

        soundLabelContainer.appendChild(soundLabel);

        const soundCheck = document.createElement('input');
        soundCheck.type = 'checkbox';
        soundCheck.checked = tempSettings.soundAlertEnabled;
        soundCheck.onchange = function () {
            tempSettings.soundAlertEnabled = this.checked;
        };

        soundRow.appendChild(soundLabelContainer);
        soundRow.appendChild(soundCheck);
        fieldsContainer.appendChild(soundRow);

        // ========== ТАБЛИЦА НАСТРОЕК ДЛЯ ЭТАПОВ ==========
        const tableLabel = document.createElement('div');
        tableLabel.style.cssText = 'color: #e8e8e8; font-weight: 600; font-size: 14px; margin-top: 2px; margin-bottom: 1px;';
        tableLabel.textContent = '📊 Настройки для этапов:';

        fieldsContainer.appendChild(tableLabel);

        const table = document.createElement('table');
        table.className = 'hw-settings-table';
        table.style.cssText = 'width: 100%; border-collapse: collapse; font-size: 13px;';

        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        headerRow.style.cssText = 'background: #2a2a2a;';

        const th1 = document.createElement('th');
        th1.textContent = '';
        th1.style.cssText = 'padding: 5px 8px; text-align: left; color: #e8e8e8; border-bottom: 2px solid #444;';

        const th2 = document.createElement('th');
        th2.textContent = '1-7 этап';
        th2.style.cssText = 'padding: 3px 8px; text-align: center; color: #e8e8e8; border-bottom: 2px solid #444;';

        const th3 = document.createElement('th');
        th3.textContent = '8 этап';
        th3.style.cssText = 'padding: 3px 8px; text-align: center; color: #e8e8e8; border-bottom: 2px solid #444;';

        headerRow.appendChild(th1);
        headerRow.appendChild(th2);
        headerRow.appendChild(th3);
        thead.appendChild(headerRow);
        table.appendChild(thead);

        const tbody = document.createElement('tbody');

        // Строка 1: Кол-во тестовых боёв
        const row1 = document.createElement('tr');
        row1.style.cssText = 'border-bottom: 1px solid #333;';

        const cell1_1 = document.createElement('td');
        cell1_1.textContent = 'Кол-во тестовых боёв';
        cell1_1.style.cssText = 'padding: 5px 8px; color: #d0d0d0;';

        const cell1_2 = document.createElement('td');
        cell1_2.style.cssText = 'padding: 3px 8px; text-align: center;';
        const input1_2 = document.createElement('input');
        input1_2.type = 'number';
        input1_2.min = '1';
        input1_2.max = '99';
        input1_2.value = tempSettings.testBattleCount;
        input1_2.style.cssText = 'width: 60px; padding: 4px 6px; background: #333; color: #fff; border: 1px solid #555; border-radius: 4px; text-align: center;';
        input1_2.onchange = function () {
            const val = parseInt(this.value);
            if (!isNaN(val) && val >= 1) {
                tempSettings.testBattleCount = val;
            } else {
                this.value = tempSettings.testBattleCount;
            }
        };
        cell1_2.appendChild(input1_2);

        const cell1_3 = document.createElement('td');
        cell1_3.style.cssText = 'padding: 3px 8px; text-align: center;';
        const input1_3 = document.createElement('input');
        input1_3.type = 'number';
        input1_3.min = '1';
        input1_3.max = '99';
        input1_3.value = tempSettings.testBattleCountStage8;
        input1_3.style.cssText = 'width: 60px; padding: 4px 6px; background: #333; color: #fff; border: 1px solid #555; border-radius: 4px; text-align: center;';
        input1_3.onchange = function () {
            const val = parseInt(this.value);
            if (!isNaN(val) && val >= 1) {
                tempSettings.testBattleCountStage8 = val;
            } else {
                this.value = tempSettings.testBattleCountStage8;
            }
        };
        cell1_3.appendChild(input1_3);

        row1.appendChild(cell1_1);
        row1.appendChild(cell1_2);
        row1.appendChild(cell1_3);
        tbody.appendChild(row1);

        // Строка 2: Кол-во тестовых боёв (финальная проверка)
        const row2 = document.createElement('tr');
        row2.style.cssText = 'border-bottom: 1px solid #333;';

        const cell2_1 = document.createElement('td');
        cell2_1.textContent = 'Кол-во боёв (финальная проверка)';
        cell2_1.style.cssText = 'padding: 5px 8px; color: #d0d0d0;';

        const cell2_2 = document.createElement('td');
        cell2_2.style.cssText = 'padding: 3px 8px; text-align: center;';
        const input2_2 = document.createElement('input');
        input2_2.type = 'number';
        input2_2.min = '1';
        input2_2.max = '99';
        input2_2.value = tempSettings.finalCheckBattleCount;
        input2_2.style.cssText = 'width: 60px; padding: 4px 6px; background: #333; color: #fff; border: 1px solid #555; border-radius: 4px; text-align: center;';
        input2_2.onchange = function () {
            const val = parseInt(this.value);
            if (!isNaN(val) && val >= 1) {
                tempSettings.finalCheckBattleCount = val;
            } else {
                this.value = tempSettings.finalCheckBattleCount;
            }
        };
        cell2_2.appendChild(input2_2);

        const cell2_3 = document.createElement('td');
        cell2_3.style.cssText = 'padding: 3px 8px; text-align: center;';
        const input2_3 = document.createElement('input');
        input2_3.type = 'number';
        input2_3.min = '1';
        input2_3.max = '99';
        input2_3.value = tempSettings.finalCheckBattleCountStage8;
        input2_3.style.cssText = 'width: 60px; padding: 4px 6px; background: #333; color: #fff; border: 1px solid #555; border-radius: 4px; text-align: center;';
        input2_3.onchange = function () {
            const val = parseInt(this.value);
            if (!isNaN(val) && val >= 1) {
                tempSettings.finalCheckBattleCountStage8 = val;
            } else {
                this.value = tempSettings.finalCheckBattleCountStage8;
            }
        };
        cell2_3.appendChild(input2_3);

        row2.appendChild(cell2_1);
        row2.appendChild(cell2_2);
        row2.appendChild(cell2_3);
        tbody.appendChild(row2);

        // Строка 3: Кол-во ТОП паков (финальная проверка)
        const row3 = document.createElement('tr');
        row3.style.cssText = 'border-bottom: 1px solid #333;';

        const cell3_1 = document.createElement('td');
        cell3_1.textContent = 'Кол-во ТОП паков (финальная проверка)';
        cell3_1.style.cssText = 'padding: 5px 8px; color: #d0d0d0;';

        const cell3_2 = document.createElement('td');
        cell3_2.style.cssText = 'padding: 3px 8px; text-align: center;';
        const input3_2 = document.createElement('input');
        input3_2.type = 'number';
        input3_2.min = '0';
        input3_2.max = '20';
        input3_2.value = tempSettings.finalCheckPacksCount;
        input3_2.style.cssText = 'width: 60px; padding: 4px 6px; background: #333; color: #fff; border: 1px solid #555; border-radius: 4px; text-align: center;';
        input3_2.onchange = function () {
            const val = parseInt(this.value);
            if (!isNaN(val) && val >= 0) {
                tempSettings.finalCheckPacksCount = val;
            } else {
                this.value = tempSettings.finalCheckPacksCount;
            }
        };
        cell3_2.appendChild(input3_2);

        const cell3_3 = document.createElement('td');
        cell3_3.style.cssText = 'padding: 3px 8px; text-align: center;';
        const input3_3 = document.createElement('input');
        input3_3.type = 'number';
        input3_3.min = '0';
        input3_3.max = '20';
        input3_3.value = tempSettings.finalCheckPacksCountStage8;
        input3_3.style.cssText = 'width: 60px; padding: 4px 6px; background: #333; color: #fff; border: 1px solid #555; border-radius: 4px; text-align: center;';
        input3_3.onchange = function () {
            const val = parseInt(this.value);
            if (!isNaN(val) && val >= 0) {
                tempSettings.finalCheckPacksCountStage8 = val;
            } else {
                this.value = tempSettings.finalCheckPacksCountStage8;
            }
        };
        cell3_3.appendChild(input3_3);

        row3.appendChild(cell3_1);
        row3.appendChild(cell3_2);
        row3.appendChild(cell3_3);
        tbody.appendChild(row3);

        table.appendChild(tbody);
        fieldsContainer.appendChild(table);

        // ========== ПОЛЕ: МИНИМАЛЬНАЯ МОЩЬ СОПЕРНИКОВ ==========
        const minPowerRow = document.createElement('div');
        minPowerRow.className = 'settings-field';

        const minPowerLabelContainer = document.createElement('div');
        minPowerLabelContainer.style.cssText = 'display: flex; align-items: center;';

        const minPowerLabel = document.createElement('span');
        minPowerLabel.className = 'label';
        minPowerLabel.textContent = 'Минимальная мощь соперников (в тыс.):';

        minPowerLabelContainer.appendChild(minPowerLabel);

        const minPowerInput = document.createElement('input');
        minPowerInput.type = 'number';
        minPowerInput.min = '0';
        minPowerInput.max = '99999';
        minPowerInput.placeholder = '700';
        minPowerInput.value = tempSettings.minRivalPower;
        minPowerInput.onchange = function () {
            const val = parseInt(this.value);
            if (!isNaN(val) && val >= 0) {
                tempSettings.minRivalPower = val;
            } else {
                this.value = tempSettings.minRivalPower;
            }
        };

        minPowerRow.appendChild(minPowerLabelContainer);
        minPowerRow.appendChild(minPowerInput);
        fieldsContainer.appendChild(minPowerRow);

        // ========== ПОЛЕ: НАЧАТЬ ПРОВЕРКУ С ПАКА ==========
        const startPackRow = document.createElement('div');
        startPackRow.className = 'settings-field';

        const startPackLabelContainer = document.createElement('div');
        startPackLabelContainer.style.cssText = 'display: flex; align-items: center;';

        const startPackLabel = document.createElement('span');
        startPackLabel.className = 'label';
        startPackLabel.textContent = 'Начать проверку с пака:';

        startPackLabelContainer.appendChild(startPackLabel);

        const startPackInput = document.createElement('input');
        startPackInput.type = 'number';
        startPackInput.min = '1';
        startPackInput.max = maxPackId > 0 ? maxPackId : 9999;
        startPackInput.placeholder = '1';
        startPackInput.value = tempSettings.startFromPackId !== null ? tempSettings.startFromPackId : '';
        startPackInput.onchange = function () {
            const val = this.value.trim();
            const num = parseInt(val);
            if (val === '') {
                tempSettings.startFromPackId = null;
            } else if (!isNaN(num) && num >= 1) {
                tempSettings.startFromPackId = num;
            } else {
                this.value = tempSettings.startFromPackId !== null ? tempSettings.startFromPackId : '';
            }
        };

        startPackRow.appendChild(startPackLabelContainer);
        startPackRow.appendChild(startPackInput);
        fieldsContainer.appendChild(startPackRow);

        const raidRow = document.createElement('div');
        raidRow.className = 'sound-row';

        const raidLabelContainer = document.createElement('div');
        raidLabelContainer.style.cssText = 'display: flex; align-items: center;';

        const raidLabel = document.createElement('span');
        raidLabel.className = 'label';
        raidLabel.textContent = 'Убрать Рейд всех этапов ТС';

        raidLabelContainer.appendChild(raidLabel);

        const raidCheck = document.createElement('input');
        raidCheck.type = 'checkbox';
        raidCheck.checked = tempSettings.hideAllStageRaid;
        raidCheck.onchange = function () {
            tempSettings.hideAllStageRaid = this.checked;
        };

        raidRow.appendChild(raidLabelContainer);
        raidRow.appendChild(raidCheck);
        interfacePanel.appendChild(raidRow);

        // ========== ИНФОРМАЦИОННЫЙ БЛОК (СВЁРНУТЫЙ, С КНОПКОЙ "?") ==========
        const infoBlock = document.createElement('div');
        infoBlock.className = 'info-block';

        // Заголовок с кнопкой "?" — вся строка кликабельна
        const infoHeader = document.createElement('div');
        infoHeader.style.cssText = [
            'display: flex',
            'align-items: center',
            'justify-content: space-between',
            'gap: 8px',
            'cursor: pointer',
            'user-select: none',
            'padding: 4px 0'
        ].join(';');

        const infoHeaderLeft = document.createElement('div');
        infoHeaderLeft.style.cssText = 'display: flex; align-items: center; gap: 8px;';

        const infoQuestionBtn = document.createElement('span');
        infoQuestionBtn.textContent = '?';
        infoQuestionBtn.style.cssText = [
            'display: inline-flex',
            'align-items: center',
            'justify-content: center',
            'width: 20px',
            'height: 20px',
            'border-radius: 50%',
            'background: #667eea',
            'color: #fff',
            'font-size: 13px',
            'font-weight: bold',
            'flex-shrink: 0',
            'transition: background 0.2s ease, transform 0.2s ease',
            'font-family: Arial, sans-serif',
            'line-height: 1'
        ].join(';');

        const infoTitle = document.createElement('span');
        infoTitle.textContent = 'Как работает проверка';
        infoTitle.style.cssText = 'color: #e8e8e8; font-weight: 600; font-size: 13px; transition: color 0.2s ease;';

        infoHeaderLeft.appendChild(infoQuestionBtn);
        infoHeaderLeft.appendChild(infoTitle);

        const infoToggleArrow = document.createElement('span');
        infoToggleArrow.textContent = '▼';
        infoToggleArrow.style.cssText = 'color: #667eea; font-size: 12px; transition: transform 0.3s ease;';

        infoHeader.appendChild(infoHeaderLeft);
        infoHeader.appendChild(infoToggleArrow);

        // Скрытый контент
        const infoContent = document.createElement('div');
        infoContent.style.cssText = 'padding-left: 28px; line-height: 1.6; color: #d0d0d0; display: none; margin-top: 6px; font-size: 13px;';
        infoContent.innerHTML = `
            1️⃣ Сначала каждый пак проверяется N раз, где N - кол-во тестовых боёв<br>
            2️⃣ При нахождении 100% результата, производится <span class="final-check-highlight">финальная проверка</span> данного пака N раз, где N - кол-во тестовых боёв (финальная проверка)
            <br>Если <span class="final-check-highlight">финальная проверка</span> так же дала 100% результат, то проверка останавливается<br>
            3️⃣ Если после проверки всех паков 100% результат не найден, то делается <span class="final-check-highlight">финальная проверка</span> топ N лучших паков, где N - кол-во ТОП паков (финальная проверка)
        `;

        // Функция переключения
        function toggleInfo() {
            const isHidden = infoContent.style.display === 'none';
            infoContent.style.display = isHidden ? 'block' : 'none';
            infoToggleArrow.style.transform = isHidden ? 'rotate(180deg)' : 'rotate(0deg)';
            infoQuestionBtn.style.background = isHidden ? '#4CAF50' : '#667eea';
            infoQuestionBtn.textContent = isHidden ? '✓' : '?';
            syncPanelsHeight();
        }

        // Клик по всей верхней строке
        infoHeader.onclick = toggleInfo;

        // Ховер на всю строку (для десктопа)
        infoHeader.onmouseenter = function () {
            infoQuestionBtn.style.transform = 'scale(1.15)';
            infoTitle.style.color = '#fff';
        };
        infoHeader.onmouseleave = function () {
            infoQuestionBtn.style.transform = 'scale(1)';
            infoTitle.style.color = '#e8e8e8';
        };

        infoBlock.appendChild(infoHeader);
        infoBlock.appendChild(infoContent);
        fieldsContainer.appendChild(infoBlock);

        // ========== КНОПКА СБРОСА ==========
        const resetBtn = document.createElement('button');
        resetBtn.className = 'reset-btn';
        resetBtn.textContent = '🔄 Сбросить';
        resetBtn.onclick = function () {
            // Сбрасываем только временные настройки
            tempSettings = {
                soundAlertEnabled: DEFAULT_SETTINGS.soundAlertEnabled,
                startFromPackId: DEFAULT_SETTINGS.startFromPackId,
                testBattleCount: DEFAULT_SETTINGS.testBattleCount,
                finalCheckBattleCount: DEFAULT_SETTINGS.finalCheckBattleCount,
                finalCheckPacksCount: DEFAULT_SETTINGS.finalCheckPacksCount,
                testBattleCountStage8: DEFAULT_SETTINGS.testBattleCountStage8,
                finalCheckBattleCountStage8: DEFAULT_SETTINGS.finalCheckBattleCountStage8,
                finalCheckPacksCountStage8: DEFAULT_SETTINGS.finalCheckPacksCountStage8,
                minRivalPower: DEFAULT_SETTINGS.minRivalPower,
                hideAllStageRaid: DEFAULT_SETTINGS.hideAllStageRaid
            };

            // Обновляем поля в модальном окне
            soundCheck.checked = tempSettings.soundAlertEnabled;
            input1_2.value = tempSettings.testBattleCount;
            input1_3.value = tempSettings.testBattleCountStage8;
            input2_2.value = tempSettings.finalCheckBattleCount;
            input2_3.value = tempSettings.finalCheckBattleCountStage8;
            input3_2.value = tempSettings.finalCheckPacksCount;
            input3_3.value = tempSettings.finalCheckPacksCountStage8;
            minPowerInput.value = tempSettings.minRivalPower;
            startPackInput.value = tempSettings.startFromPackId !== null ? tempSettings.startFromPackId : '';
            raidCheck.checked = tempSettings.hideAllStageRaid;

            if (onReset) onReset();
        };

        fieldsContainer.appendChild(resetBtn);

        // ========== КНОПКИ ДЕЙСТВИЙ ==========
        const buttonsRow = document.createElement('div');
        buttonsRow.className = 'buttons-row';

        const saveBtn = document.createElement('button');
        saveBtn.className = 'save-btn';
        saveBtn.textContent = '💾 Сохранить';
        saveBtn.onclick = function () {
            const finalSettings = {
                soundAlertEnabled: tempSettings.soundAlertEnabled,
                startFromPackId: tempSettings.startFromPackId,
                testBattleCount: tempSettings.testBattleCount,
                finalCheckBattleCount: tempSettings.finalCheckBattleCount,
                finalCheckPacksCount: tempSettings.finalCheckPacksCount,
                testBattleCountStage8: tempSettings.testBattleCountStage8,
                finalCheckBattleCountStage8: tempSettings.finalCheckBattleCountStage8,
                finalCheckPacksCountStage8: tempSettings.finalCheckPacksCountStage8,
                minRivalPower: tempSettings.minRivalPower,
                hideAllStageRaid: tempSettings.hideAllStageRaid === true
            };

            saveSettingsToCookies(finalSettings);

            if (global.HW_AIO_SETTINGS) {
                Object.assign(global.HW_AIO_SETTINGS, finalSettings);
            }

            if (onSettingsSavedCallback) {
                onSettingsSavedCallback(finalSettings);
            }

            closeSettingsModal();
        };

        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'cancel-btn';
        cancelBtn.textContent = 'Отмена';
        cancelBtn.onclick = function () {
            closeSettingsModal();
            if (onCancel) onCancel();
        };

        buttonsRow.appendChild(saveBtn);
        buttonsRow.appendChild(cancelBtn);

        panelsWrap.appendChild(fieldsContainer);
        panelsWrap.appendChild(interfacePanel);

        modal.appendChild(closeBtn);
        modal.appendChild(title);
        modal.appendChild(tabs);
        modal.appendChild(panelsWrap);
        modal.appendChild(buttonsRow);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        requestAnimationFrame(function () {
            syncTabIndicator();
            syncPanelsHeight();
        });

        isSettingsModalOpen = true;

        overlay.onclick = function (e) {
            if (e.target === overlay) {
                closeSettingsModal();
                if (onCancel) onCancel();
            }
        };

        const onEscape = function (e) {
            if (e.key === 'Escape' && isSettingsModalOpen) {
                closeSettingsModal();
                if (onCancel) onCancel();
                document.removeEventListener('keydown', onEscape);
            }
        };
        document.addEventListener('keydown', onEscape);

        debugLog('log', '✅ Модальное окно настроек открыто');
    }

    // ============================================================
    // ЗАКРЫТИЕ МОДАЛЬНОГО ОКНА
    // ============================================================

    function closeSettingsModal() {
        const modal = document.getElementById('hw-settings-modal');
        if (modal) {
            modal.remove();
            isSettingsModalOpen = false;
            debugLog('log', '✅ Модальное окно настроек закрыто');
        }
    }

    // ============================================================
    // ПРОВЕРКА, ОТКРЫТО ЛИ МОДАЛЬНОЕ ОКНО
    // ============================================================

    function isSettingsOpen() {
        return isSettingsModalOpen;
    }

    // ============================================================
    // ЭКСПОРТ ФУНКЦИЙ В ГЛОБАЛЬНЫЙ ОБЪЕКТ
    // ============================================================

    global.HW_AIO_SettingsModal = {
        create: createSettingsModal,
        close: closeSettingsModal,
        isOpen: isSettingsOpen,
        version: MODULE_VERSION,
        DEFAULT_SETTINGS: DEFAULT_SETTINGS
    };

    // Для совместимости со старым названием
    global.HW_AIO_Settings = global.HW_AIO_SettingsModal;

    debugLog('log', `✅ Модуль настроек загружен (v${MODULE_VERSION})`);

})(typeof window !== 'undefined' ? window : this);