/**
 * Sand Theft Detection & Monitoring System
 * Government of India
 * Main Application JavaScript
 */

const i18nT = (key, fallback) => {
    try {
        if (window.SandTheftI18n && typeof window.SandTheftI18n.t === 'function') {
            return window.SandTheftI18n.t(key);
        }
    } catch (e) {
        // ignore
    }
    return fallback ?? key;
};

// ============================================
// Authentication & Session Management
// ============================================

const Auth = {
    user: null,
    
    init() {
        const userData = sessionStorage.getItem('sandTheftUser');
        if (!userData) {
            window.location.href = 'index.html';
            return false;
        }
        this.user = JSON.parse(userData);

        // If i18n/location storage exists, prefer it (keeps all pages consistent)
        this.syncLocationFromStorage();

        this.updateUI();

        // Keep UI + session in sync when state/district selectors exist on this page
        this.bindLocationSelectors();

        return true;
    },

    syncLocationFromStorage() {
        if (!this.user) return;

        const hasI18n = window.SandTheftI18n && typeof window.SandTheftI18n.getDistrict === 'function';
        if (!hasI18n) return;

        const storedState = window.SandTheftI18n.getState ? window.SandTheftI18n.getState() : '';
        const storedDistrict = window.SandTheftI18n.getDistrict ? window.SandTheftI18n.getDistrict() : '';

        let changed = false;

        if (storedState && this.user.state !== storedState) {
            this.user.state = storedState;
            changed = true;
        }
        if (storedDistrict && this.user.district !== storedDistrict) {
            this.user.district = storedDistrict;
            changed = true;
        }

        // If storage is empty but session has values, seed storage so selectors populate.
        if (!storedState && this.user.state) {
            localStorage.setItem('sandTheftState', this.user.state);
        }
        if (!storedDistrict && this.user.district) {
            localStorage.setItem('sandTheftDistrict', this.user.district);
        }

        if (changed) {
            sessionStorage.setItem('sandTheftUser', JSON.stringify(this.user));
        }
    },

    bindLocationSelectors() {
        const districtSelect = document.getElementById('district');
        const stateSelect = document.getElementById('state');
        if (!districtSelect && !stateSelect) return;

        const persist = () => {
            if (!this.user) return;
            if (stateSelect && stateSelect.value) this.user.state = stateSelect.value;
            if (districtSelect && districtSelect.value) this.user.district = districtSelect.value;
            sessionStorage.setItem('sandTheftUser', JSON.stringify(this.user));
            this.updateUI();
        };

        if (stateSelect) stateSelect.addEventListener('change', persist);
        if (districtSelect) districtSelect.addEventListener('change', persist);
    },
    
    updateUI() {
        if (!this.user) return;

        const stateCode = (this.user.state || '').toString();
        const districtRaw = (this.user.district || '').toString();
        const districtPretty = (window.SandTheftI18n && typeof window.SandTheftI18n.getDistrictLabel === 'function')
            ? window.SandTheftI18n.getDistrictLabel(stateCode, districtRaw)
            : (districtRaw ? (districtRaw.charAt(0).toUpperCase() + districtRaw.slice(1)) : '');
        
        document.getElementById('userName').textContent = this.user.name;
        const userDistrictEl = document.getElementById('userDistrict');
        if (userDistrictEl) userDistrictEl.textContent = districtPretty || '--';
        document.getElementById('userAvatar').textContent = this.user.name.substring(0, 2).toUpperCase();
        document.getElementById('footerOfficerId').textContent = this.user.officerId;
        const footerDistrictEl = document.getElementById('footerDistrict');
        if (footerDistrictEl) footerDistrictEl.textContent = districtPretty || '--';

        const pOfficer = document.getElementById('profileOfficerId');
        const pName = document.getElementById('profileName');
        const pDistrict = document.getElementById('profileDistrict');
        const pRole = document.getElementById('profileRole');
        if (pOfficer && pName && pDistrict && pRole) {
            pOfficer.textContent = this.user.officerId || '--';
            pName.textContent = this.user.name || '--';
            pDistrict.textContent = districtPretty || '--';
            pRole.textContent = this.user.role || 'officer';
        }
    },
    
    logout() {
        sessionStorage.removeItem('sandTheftUser');
        window.location.href = 'index.html';
    }
};

// ============================================
// Real-time WebSocket (ESP32 + Dashboard)
// ============================================

const Realtime = {
    ws: null,
    reconnectDelayMs: 3000,

    connect() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.hostname || 'localhost';
        // ESP32 + backend WS server listens on 3000
        const wsUrl = `${protocol}//${host}:3000/`;

        try {
            this.ws = new WebSocket(wsUrl);
        } catch (e) {
            setTimeout(() => this.connect(), this.reconnectDelayMs);
            return;
        }

        this.ws.onopen = () => {
            console.log('[WS] Connected:', wsUrl);
        };

        this.ws.onclose = () => {
            console.log('[WS] Disconnected. Reconnecting...');
            setTimeout(() => this.connect(), this.reconnectDelayMs);
        };

        this.ws.onerror = () => {
            // onclose will handle reconnect
        };

        this.ws.onmessage = (event) => {
            try {
                const msg = JSON.parse(event.data);
                if (msg.type === 'device_update' && msg.data) {
                    // Optional: map backend state into local UI state
                    // Keep simple for now: only reflect tollgate/alarm changes if present
                    if (msg.data.tollgate && typeof msg.data.tollgate.angle === 'number') {
                        DeviceState.updateServo(parseInt(msg.data.tollgate.angle, 10), DeviceState.servo.isOn);
                    }
                    if (msg.data.emergencyLight && typeof msg.data.emergencyLight.active === 'boolean') {
                        DeviceState.updateRelay1(msg.data.emergencyLight.active);
                    }
                    if (msg.data.alarm && typeof msg.data.alarm.active === 'boolean') {
                        DeviceState.updateRelay2(msg.data.alarm.active);
                    }
                }
            } catch (e) {
                // ignore
            }
        };
    },

    send(data) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(data));
            return true;
        }
        console.warn('[WS] Not connected; command not sent');
        return false;
    }
};

// ============================================
// Device State Management
// ============================================

const DeviceState = {
    servo: {
        angle: 90,
        isOn: false,
        status: 'idle',
        lastUpdated: null
    },
    relay1: {
        isOn: false,
        status: 'closed',
        lastTriggered: null
    },
    relay2: {
        isOn: false,
        status: 'inactive',
        lastTriggered: null
    },
    
    load() {
        const saved = localStorage.getItem('sandTheftDevices');
        if (saved) {
            const data = JSON.parse(saved);
            Object.assign(this.servo, data.servo || {});
            Object.assign(this.relay1, data.relay1 || {});
            Object.assign(this.relay2, data.relay2 || {});
        }
    },
    
    save() {
        localStorage.setItem('sandTheftDevices', JSON.stringify({
            servo: this.servo,
            relay1: this.relay1,
            relay2: this.relay2
        }));
    },
    
    updateServo(angle, isOn) {
        this.servo.angle = angle;
        this.servo.isOn = isOn;
        this.servo.status = isOn ? 'running' : 'idle';
        this.servo.lastUpdated = new Date().toISOString();
        this.save();
        this.renderServo();
    },
    
    updateRelay1(isOn) {
        this.relay1.isOn = isOn;
        this.relay1.status = isOn ? 'on' : 'off';
        this.relay1.lastTriggered = new Date().toISOString();
        this.save();
        this.renderRelay1();
    },
    
    updateRelay2(isOn) {
        this.relay2.isOn = isOn;
        this.relay2.status = isOn ? 'active' : 'inactive';
        this.relay2.lastTriggered = new Date().toISOString();
        this.save();
        this.renderRelay2();
    },
    
    renderServo() {
        const card = document.getElementById('servoCard');
        const status = document.getElementById('servoStatus');
        const angle = document.getElementById('servoAngle');
        const slider = document.getElementById('servoSlider');
        const toggle = document.getElementById('servoToggle');
        const timestamp = document.getElementById('servoTimestamp');
        
        card.classList.toggle('active', this.servo.isOn);
        status.className = `status-badge ${this.servo.isOn ? 'running' : 'idle'}`;
        status.innerHTML = `<span class="status-dot"></span> ${this.servo.isOn ? i18nT('statusRunning', 'RUNNING') : i18nT('statusIdle', 'IDLE')}`;
        angle.textContent = this.servo.angle;
        slider.value = this.servo.angle;
        toggle.checked = this.servo.isOn;
        timestamp.textContent = this.servo.lastUpdated ? formatTime(this.servo.lastUpdated) : '--';
    },
    
    renderRelay1() {
        const card = document.getElementById('relay1Card');
        const status = document.getElementById('relay1Status');
        const toggle = document.getElementById('relay1Toggle');
        const timestamp = document.getElementById('relay1Timestamp');
        
        card.classList.toggle('active', this.relay1.isOn);
        status.className = `status-badge ${this.relay1.isOn ? 'open' : 'closed'}`;
        status.innerHTML = `<span class="status-dot"></span> ${this.relay1.isOn ? i18nT('statusOn', 'ON') : i18nT('statusOff', 'OFF')}`;
        toggle.checked = this.relay1.isOn;
        timestamp.textContent = this.relay1.lastTriggered ? formatTime(this.relay1.lastTriggered) : '--';
    },
    
    renderRelay2() {
        const card = document.getElementById('relay2Card');
        const status = document.getElementById('relay2Status');
        const toggle = document.getElementById('relay2Toggle');
        const timestamp = document.getElementById('relay2Timestamp');
        
        card.classList.toggle('active', this.relay2.isOn);
        status.className = `status-badge ${this.relay2.isOn ? 'running' : 'idle'}`;
        status.innerHTML = `<span class="status-dot"></span> ${this.relay2.isOn ? i18nT('statusActive', 'ACTIVE') : i18nT('statusInactive', 'INACTIVE')}`;
        toggle.checked = this.relay2.isOn;
        timestamp.textContent = this.relay2.lastTriggered ? formatTime(this.relay2.lastTriggered) : '--';
    },
    
    renderAll() {
        this.renderServo();
        this.renderRelay1();
        this.renderRelay2();
    }
};

// ============================================
// Alerts Management
// ============================================

const AlertsManager = {
    alerts: [],
    soundEnabled: true,
    
    init() {
        this.loadAlerts();
        this.render();
        this.updateBadge();
    },
    
    loadAlerts() {
        const saved = localStorage.getItem('sandTheftAlerts');
        if (saved) {
            this.alerts = JSON.parse(saved);
        } else {
            // Default demo alerts
            this.alerts = [
                {
                    id: 1,
                    type: 'danger',
                    icon: 'fa-exclamation-triangle',
                    title: 'Unauthorized Vehicle Detected',
                    message: 'Large truck detected at Cauvery Riverbed - Site A without valid permit.',
                    site: 'Cauvery Riverbed - Site A',
                    time: new Date(Date.now() - 15 * 60000).toISOString()
                },
                {
                    id: 2,
                    type: 'danger',
                    icon: 'fa-moon',
                    title: 'Night Movement Detected',
                    message: 'Suspicious activity detected during restricted hours (11:45 PM).',
                    site: 'Bhavani Junction',
                    time: new Date(Date.now() - 45 * 60000).toISOString()
                },
                {
                    id: 3,
                    type: 'warning',
                    icon: 'fa-satellite-dish',
                    title: 'Sensor Triggered',
                    message: 'Motion sensor activated at perimeter zone B.',
                    site: 'Kollidam Branch',
                    time: new Date(Date.now() - 2 * 3600000).toISOString()
                },
                {
                    id: 4,
                    type: 'info',
                    icon: 'fa-wrench',
                    title: 'Manual Override',
                    message: 'Barrier gate manually opened by Officer TN-PWD-5678.',
                    site: 'Site B',
                    time: new Date(Date.now() - 4 * 3600000).toISOString()
                },
                {
                    id: 5,
                    type: 'warning',
                    icon: 'fa-truck',
                    title: 'Vehicle Count Exceeded',
                    message: 'Daily vehicle limit exceeded at checkpoint.',
                    site: 'Vaigai River',
                    time: new Date(Date.now() - 6 * 3600000).toISOString()
                }
            ];
        }
    },
    
    save() {
        localStorage.setItem('sandTheftAlerts', JSON.stringify(this.alerts));
    },
    
    add(alert) {
        alert.id = Date.now();
        alert.time = new Date().toISOString();
        this.alerts.unshift(alert);
        this.save();
        this.render();
        this.updateBadge();
        
        if (this.soundEnabled) {
            this.playSound();
        }
    },
    
    dismiss(id) {
        this.alerts = this.alerts.filter(a => a.id !== id);
        this.save();
        this.render();
        this.updateBadge();
    },
    
    clearAll() {
        this.alerts = [];
        this.save();
        this.render();
        this.updateBadge();
    },
    
    playSound() {
        // Simple beep using Web Audio API
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            oscillator.frequency.value = 800;
            oscillator.type = 'sine';
            gainNode.gain.value = 0.1;
            
            oscillator.start();
            setTimeout(() => oscillator.stop(), 200);
        } catch (e) {
            console.log('Audio not available');
        }
    },
    
    render() {
        const list = document.getElementById('alertsList');
        if (!list) return;
        
        if (this.alerts.length === 0) {
            list.innerHTML = `
                <div style="text-align: center; padding: 2rem; color: var(--gray);">
                    <i class="fas fa-check-circle" style="font-size: 3rem; margin-bottom: 1rem; color: var(--success);"></i>
                    <p>${i18nT('noAlerts', 'No alerts at this time')}</p>
                </div>
            `;
            return;
        }
        
        list.innerHTML = this.alerts.map(alert => `
            <div class="alert-item ${alert.type}">
                <div class="alert-item-header">
                    <div class="alert-type">
                        <i class="fas ${alert.icon}"></i>
                        <span>${alert.title}</span>
                    </div>
                    <span class="alert-time">${formatTimeAgo(alert.time)}</span>
                </div>
                <div class="alert-content">
                    ${alert.message}
                    <br><small style="color: var(--gray);">📍 ${alert.site}</small>
                </div>
                <button class="alert-dismiss" onclick="AlertsManager.dismiss(${alert.id})">
                    ${i18nT('dismiss', 'Dismiss')}
                </button>
            </div>
        `).join('');
    },
    
    updateBadge() {
        const badge = document.getElementById('alertCount');
        if (badge) {
            badge.textContent = this.alerts.length;
            badge.style.display = this.alerts.length > 0 ? 'block' : 'none';
        }
    },
    
    toggleSound() {
        this.soundEnabled = !this.soundEnabled;
        const toggle = document.getElementById('soundToggle');
        if (toggle) {
            toggle.innerHTML = this.soundEnabled 
                ? `<i class="fas fa-volume-up"></i><span>${i18nT('soundOn', 'Sound On')}</span>`
                : `<i class="fas fa-volume-mute"></i><span>${i18nT('soundOff', 'Sound Off')}</span>`;
        }
    }
};

// ============================================
// Map Management
// ============================================

let map = null;
const MapManager = {
    markers: [],
    
    locations: [
        {
            id: 1,
            name: 'Cauvery Riverbed - Site A',
            district: 'tiruchirappalli',
            lat: 10.7905,
            lng: 78.7047,
            status: 'alert',
            lastChecked: new Date(Date.now() - 15 * 60000).toISOString()
        },
        {
            id: 2,
            name: 'Bhavani Junction',
            district: 'erode',
            lat: 11.4500,
            lng: 77.6833,
            status: 'warning',
            lastChecked: new Date(Date.now() - 45 * 60000).toISOString()
        },
        {
            id: 3,
            name: 'Kollidam Branch',
            district: 'thanjavur',
            lat: 10.7870,
            lng: 79.1378,
            status: 'normal',
            lastChecked: new Date(Date.now() - 30 * 60000).toISOString()
        },
        {
            id: 4,
            name: 'Vaigai River - Point 1',
            district: 'madurai',
            lat: 9.9252,
            lng: 78.1198,
            status: 'normal',
            lastChecked: new Date(Date.now() - 60 * 60000).toISOString()
        },
        {
            id: 5,
            name: 'Noyyal River Checkpoint',
            district: 'coimbatore',
            lat: 11.0168,
            lng: 76.9558,
            status: 'normal',
            lastChecked: new Date(Date.now() - 90 * 60000).toISOString()
        },
        {
            id: 6,
            name: 'Palar River - Site B',
            district: 'vellore',
            lat: 12.9165,
            lng: 79.1325,
            status: 'warning',
            lastChecked: new Date(Date.now() - 120 * 60000).toISOString()
        },
        {
            id: 7,
            name: 'Pennaiyar Crossing',
            district: 'cuddalore',
            lat: 11.7480,
            lng: 79.7714,
            status: 'normal',
            lastChecked: new Date(Date.now() - 45 * 60000).toISOString()
        },
        {
            id: 8,
            name: 'Amaravathi Dam Zone',
            district: 'salem',
            lat: 11.6500,
            lng: 78.1500,
            status: 'normal',
            lastChecked: new Date(Date.now() - 30 * 60000).toISOString()
        }
    ],
    
    init() {
        if (map) return;
        
        // Initialize Leaflet map centered on Tamil Nadu
        map = L.map('map').setView([10.8, 78.7], 7);
        
        // Add OpenStreetMap tiles
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(map);
        
        this.renderMarkers();
        
        // Add filter event listeners
        document.getElementById('mapDistrictFilter').addEventListener('change', () => this.filterMarkers());
        document.getElementById('mapStatusFilter').addEventListener('change', () => this.filterMarkers());
    },
    
    createMarkerIcon(status) {
        const colors = {
            normal: '#10B981',
            warning: '#F59E0B',
            alert: '#EF4444'
        };
        
        return L.divIcon({
            className: 'custom-marker',
            html: `<div class="custom-marker marker-${status}" style="background-color: ${colors[status]}; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">
                <i class="fas fa-map-pin" style="font-size: 14px;"></i>
            </div>`,
            iconSize: [30, 30],
            iconAnchor: [15, 30],
            popupAnchor: [0, -30]
        });
    },
    
    renderMarkers() {
        // Clear existing markers
        this.markers.forEach(m => map.removeLayer(m));
        this.markers = [];
        
        // Get filter values
        const districtFilter = document.getElementById('mapDistrictFilter').value;
        const statusFilter = document.getElementById('mapStatusFilter').value;
        
        // Filter and render
        this.locations
            .filter(loc => {
                if (districtFilter !== 'all' && loc.district !== districtFilter) return false;
                if (statusFilter !== 'all' && loc.status !== statusFilter) return false;
                return true;
            })
            .forEach(loc => {
                const marker = L.marker([loc.lat, loc.lng], {
                    icon: this.createMarkerIcon(loc.status)
                }).addTo(map);
                
                const districtSlugToKey = {
                    tiruchirappalli: 'districtTiruchirappalli',
                    salem: 'districtSalem',
                    erode: 'districtErode',
                    thanjavur: 'districtThanjavur',
                    cuddalore: 'districtCuddalore',
                };

                const siteNameKeyMap = {
                    'Cauvery Riverbed - Site A': 'siteCauveryRiverbedSiteA',
                    'Bhavani Junction': 'siteBhavaniJunction',
                    'Kollidam Branch': 'siteKollidamBranch',
                    'Vaigai River - Point 1': 'siteVaigaiRiverPoint1',
                    'Noyyal River Checkpoint': 'siteNoyyalRiverCheckpoint',
                    'Palar River - Site B': 'sitePalarRiverSiteB',
                    'Pennaiyar Crossing': 'sitePennaiyarCrossing',
                    'Amaravathi Dam Zone': 'siteAmaravathiDamZone',
                };

                const statusLabel = {
                    normal: `<span style="color: #10B981;">● ${i18nT('normal', 'Normal')}</span>`,
                    warning: `<span style="color: #F59E0B;">● ${i18nT('warning', 'Warning')}</span>`,
                    alert: `<span style="color: #EF4444;">● ${i18nT('alert', 'Alert')}</span>`
                };

                const popupDistrict = districtSlugToKey[loc.district]
                    ? i18nT(districtSlugToKey[loc.district], loc.district)
                    : (loc.district ? (loc.district.charAt(0).toUpperCase() + loc.district.slice(1)) : '');

                const popupName = siteNameKeyMap[loc.name]
                    ? i18nT(siteNameKeyMap[loc.name], loc.name)
                    : loc.name;
                
                marker.bindPopup(`
                    <h4>${popupName}</h4>
                    <p><strong>${i18nT('status', 'Status')}:</strong> ${statusLabel[loc.status]}</p>
                    <p><strong>${i18nT('district', 'District')}:</strong> ${popupDistrict}</p>
                    <p><strong>${i18nT('lastChecked', 'Last Checked')}:</strong> ${formatTimeAgo(loc.lastChecked)}</p>
                    <p><strong>${i18nT('coords', 'Coords')}:</strong> ${loc.lat.toFixed(4)}°N, ${loc.lng.toFixed(4)}°E</p>
                `);
                
                this.markers.push(marker);
            });
    },
    
    filterMarkers() {
        this.renderMarkers();
    }
};

// ============================================
// History / Activity Log
// ============================================

const HistoryManager = {
    entries: [],
    currentPage: 1,
    itemsPerPage: 10,
    
    init() {
        this.loadEntries();
        this.render();
        this.setupFilters();
    },
    
    loadEntries() {
        // Demo history data
        this.entries = [
            { id: 1, datetime: new Date(Date.now() - 15 * 60000), site: 'Cauvery Riverbed - Site A', eventType: 'Theft Detected', device: 'Motion Sensor', officer: 'TN-PWD-1234', status: 'active' },
            { id: 2, datetime: new Date(Date.now() - 45 * 60000), site: 'Bhavani Junction', eventType: 'Night Movement', device: 'IR Camera', officer: 'TN-PWD-5678', status: 'investigating' },
            { id: 3, datetime: new Date(Date.now() - 2 * 3600000), site: 'Kollidam Branch', eventType: 'Sensor Triggered', device: 'Perimeter Sensor', officer: 'TN-PWD-9012', status: 'resolved' },
            { id: 4, datetime: new Date(Date.now() - 3 * 3600000), site: 'Vaigai River', eventType: 'Manual Override', device: 'Barrier Gate', officer: 'TN-PWD-3456', status: 'resolved' },
            { id: 5, datetime: new Date(Date.now() - 4 * 3600000), site: 'Palar River', eventType: 'Vehicle Detected', device: 'ANPR Camera', officer: 'TN-PWD-7890', status: 'resolved' },
            { id: 6, datetime: new Date(Date.now() - 5 * 3600000), site: 'Cauvery Riverbed - Site A', eventType: 'Alert Cleared', device: 'System', officer: 'TN-PWD-1234', status: 'resolved' },
            { id: 7, datetime: new Date(Date.now() - 6 * 3600000), site: 'Noyyal River', eventType: 'Routine Check', device: 'All Sensors', officer: 'TN-PWD-2345', status: 'resolved' },
            { id: 8, datetime: new Date(Date.now() - 8 * 3600000), site: 'Pennaiyar Crossing', eventType: 'Barrier Activated', device: 'Barrier Gate', officer: 'TN-PWD-6789', status: 'resolved' },
            { id: 9, datetime: new Date(Date.now() - 10 * 3600000), site: 'Amaravathi Dam', eventType: 'System Test', device: 'All Devices', officer: 'TN-PWD-0123', status: 'resolved' },
            { id: 10, datetime: new Date(Date.now() - 12 * 3600000), site: 'Bhavani Junction', eventType: 'Siren Activated', device: 'Alert Siren', officer: 'TN-PWD-5678', status: 'resolved' },
            { id: 11, datetime: new Date(Date.now() - 14 * 3600000), site: 'Kollidam Branch', eventType: 'Theft Detected', device: 'Motion Sensor', officer: 'TN-PWD-9012', status: 'resolved' },
            { id: 12, datetime: new Date(Date.now() - 16 * 3600000), site: 'Vaigai River', eventType: 'Night Patrol', device: 'Mobile Unit', officer: 'TN-PWD-3456', status: 'resolved' },
        ];
    },
    
    setupFilters() {
        document.getElementById('historySearch').addEventListener('input', () => this.render());
        document.getElementById('historyDateFrom').addEventListener('change', () => this.render());
        document.getElementById('historyDateTo').addEventListener('change', () => this.render());
        document.getElementById('historyAlertFilter').addEventListener('change', () => this.render());
    },
    
    getFilteredEntries() {
        const search = document.getElementById('historySearch').value.toLowerCase();
        const dateFrom = document.getElementById('historyDateFrom').value;
        const dateTo = document.getElementById('historyDateTo').value;
        const statusFilter = document.getElementById('historyAlertFilter').value;
        
        return this.entries.filter(entry => {
            // Search filter
            if (search && !entry.site.toLowerCase().includes(search) && 
                !entry.eventType.toLowerCase().includes(search) &&
                !entry.officer.toLowerCase().includes(search)) {
                return false;
            }
            
            // Date filters
            if (dateFrom && entry.datetime < new Date(dateFrom)) return false;
            if (dateTo && entry.datetime > new Date(dateTo + 'T23:59:59')) return false;
            
            // Status filter (simplified mapping)
            if (statusFilter !== 'all') {
                const statusMap = {
                    'critical': ['active'],
                    'high': ['investigating'],
                    'medium': ['investigating'],
                    'low': ['resolved']
                };
                if (!statusMap[statusFilter]?.includes(entry.status)) return false;
            }
            
            return true;
        });
    },
    
    render() {
        const filtered = this.getFilteredEntries();
        const totalPages = Math.ceil(filtered.length / this.itemsPerPage);
        const start = (this.currentPage - 1) * this.itemsPerPage;
        const pageEntries = filtered.slice(start, start + this.itemsPerPage);
        
        const tbody = document.getElementById('historyTableBody');
        if (!tbody) return;
        
        const statusClasses = {
            'active': 'row-alert',
            'investigating': 'row-progress',
            'resolved': 'row-resolved'
        };

        const eventTypeKeyMap = {
            'Theft Detected': 'eventTheftDetected',
            'Night Movement': 'eventNightMovement',
            'Sensor Triggered': 'eventSensorTriggered',
            'Manual Override': 'eventManualOverride',
            'Vehicle Detected': 'eventVehicleDetected',
            'Alert Cleared': 'eventAlertCleared',
            'Routine Check': 'eventRoutineCheck',
            'Barrier Activated': 'eventBarrierActivated',
            'System Test': 'eventSystemTest',
            'Siren Activated': 'eventSirenActivated',
            'Night Patrol': 'eventNightPatrol',
        };

        const siteKeyMap = {
            'Cauvery Riverbed - Site A': 'siteCauveryRiverbedSiteA',
            'Bhavani Junction': 'siteBhavaniJunction',
            'Kollidam Branch': 'siteKollidamBranch',
            'Vaigai River': 'siteVaigaiRiver',
            'Palar River': 'sitePalarRiver',
            'Noyyal River': 'siteNoyyalRiver',
            'Pennaiyar Crossing': 'sitePennaiyarCrossing',
            'Amaravathi Dam': 'siteAmaravathiDam',
        };

        const deviceKeyMap = {
            'Motion Sensor': 'deviceMotionSensor',
            'IR Camera': 'deviceIrCamera',
            'Perimeter Sensor': 'devicePerimeterSensor',
            'Barrier Gate': 'deviceBarrierGate',
            'ANPR Camera': 'deviceAnprCamera',
            'System': 'deviceSystem',
            'All Sensors': 'deviceAllSensors',
            'All Devices': 'deviceAllDevices',
            'Alert Siren': 'deviceAlertSiren',
            'Mobile Unit': 'deviceMobileUnit',
        };

        const translateByMap = (value, keyMap) => {
            const mappedKey = keyMap[value];
            return mappedKey ? i18nT(mappedKey, value) : value;
        };

        const statusKeyMap = {
            active: 'caseActive',
            investigating: 'caseInvestigating',
            resolved: 'resolved',
        };
        
        const statusBadges = {
            'active': `<span class="alert-level critical">${i18nT('caseActive', 'Active')}</span>`,
            'investigating': `<span class="alert-level medium">${i18nT('caseInvestigating', 'Investigating')}</span>`,
            'resolved': `<span class="alert-level low">${i18nT('resolved', 'Resolved')}</span>`
        };
        
        tbody.innerHTML = pageEntries.map((entry, idx) => `
            <tr class="${statusClasses[entry.status] || ''}">
                <td>${start + idx + 1}</td>
                <td>${formatDateTime(entry.datetime)}</td>
                <td>${translateByMap(entry.site, siteKeyMap)}</td>
                <td>${translateByMap(entry.eventType, eventTypeKeyMap)}</td>
                <td>${translateByMap(entry.device, deviceKeyMap)}</td>
                <td>${entry.officer}</td>
                <td>${statusBadges[entry.status] || entry.status}</td>
            </tr>
        `).join('');
        
        this.renderPagination(totalPages);
    },
    
    renderPagination(totalPages) {
        const pagination = document.getElementById('historyPagination');
        if (!pagination) return;
        
        let html = `<button ${this.currentPage === 1 ? 'disabled' : ''} onclick="HistoryManager.goToPage(${this.currentPage - 1})"><i class="fas fa-chevron-left"></i></button>`;
        
        for (let i = 1; i <= Math.min(totalPages, 5); i++) {
            html += `<button class="${i === this.currentPage ? 'active' : ''}" onclick="HistoryManager.goToPage(${i})">${i}</button>`;
        }
        
        html += `<button ${this.currentPage === totalPages ? 'disabled' : ''} onclick="HistoryManager.goToPage(${this.currentPage + 1})"><i class="fas fa-chevron-right"></i></button>`;
        
        pagination.innerHTML = html;
    },
    
    goToPage(page) {
        this.currentPage = page;
        this.render();
    },
    
    exportCSV() {
        const filtered = this.getFilteredEntries();
        const headers = [
            '#',
            i18nT('dateTime', 'Date & Time'),
            i18nT('site', 'Site'),
            i18nT('eventType', 'Event Type'),
            i18nT('deviceTriggered', 'Device Triggered'),
            i18nT('officer', 'Officer'),
            i18nT('status', 'Status')
        ];

        const eventTypeKeyMap = {
            'Theft Detected': 'eventTheftDetected',
            'Night Movement': 'eventNightMovement',
            'Sensor Triggered': 'eventSensorTriggered',
            'Manual Override': 'eventManualOverride',
            'Vehicle Detected': 'eventVehicleDetected',
            'Alert Cleared': 'eventAlertCleared',
            'Routine Check': 'eventRoutineCheck',
            'Barrier Activated': 'eventBarrierActivated',
            'System Test': 'eventSystemTest',
            'Siren Activated': 'eventSirenActivated',
            'Night Patrol': 'eventNightPatrol',
        };

        const siteKeyMap = {
            'Cauvery Riverbed - Site A': 'siteCauveryRiverbedSiteA',
            'Bhavani Junction': 'siteBhavaniJunction',
            'Kollidam Branch': 'siteKollidamBranch',
            'Vaigai River': 'siteVaigaiRiver',
            'Palar River': 'sitePalarRiver',
            'Noyyal River': 'siteNoyyalRiver',
            'Pennaiyar Crossing': 'sitePennaiyarCrossing',
            'Amaravathi Dam': 'siteAmaravathiDam',
        };

        const deviceKeyMap = {
            'Motion Sensor': 'deviceMotionSensor',
            'IR Camera': 'deviceIrCamera',
            'Perimeter Sensor': 'devicePerimeterSensor',
            'Barrier Gate': 'deviceBarrierGate',
            'ANPR Camera': 'deviceAnprCamera',
            'System': 'deviceSystem',
            'All Sensors': 'deviceAllSensors',
            'All Devices': 'deviceAllDevices',
            'Alert Siren': 'deviceAlertSiren',
            'Mobile Unit': 'deviceMobileUnit',
        };

        const translateByMap = (value, keyMap) => {
            const mappedKey = keyMap[value];
            return mappedKey ? i18nT(mappedKey, value) : value;
        };

        const statusKeyMap = {
            active: 'caseActive',
            investigating: 'caseInvestigating',
            resolved: 'resolved',
        };
        const rows = filtered.map((entry, idx) => [
            idx + 1,
            formatDateTime(entry.datetime),
            translateByMap(entry.site, siteKeyMap),
            translateByMap(entry.eventType, eventTypeKeyMap),
            translateByMap(entry.device, deviceKeyMap),
            entry.officer,
            statusKeyMap[entry.status] ? i18nT(statusKeyMap[entry.status], entry.status) : entry.status
        ]);
        
        const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `sand_theft_log_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        
        URL.revokeObjectURL(url);
    }
};

// ============================================
// Timer Management
// ============================================

const TimerManager = {
    startTime: null,
    interval: null,
    
    init() {
        // Set start time to last alert time (demo: 45 minutes ago)
        this.startTime = new Date(Date.now() - 45 * 60 * 1000);
        this.update();
        this.interval = setInterval(() => this.update(), 1000);
    },
    
    update() {
        const elapsed = Date.now() - this.startTime.getTime();
        const hours = Math.floor(elapsed / 3600000);
        const minutes = Math.floor((elapsed % 3600000) / 60000);
        const seconds = Math.floor((elapsed % 60000) / 1000);
        
        const display = document.getElementById('alertTimer');
        if (display) {
            display.textContent = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
        }
    },
    
    reset() {
        this.startTime = new Date();
        this.update();
    }
};

// ============================================
// UI Helpers
// ============================================

function formatTime(isoString) {
    const date = new Date(isoString);
    return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function formatDateTime(date) {
    return date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatTimeAgo(isoString) {
    const date = new Date(isoString);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} min ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} hour${Math.floor(diff / 3600000) > 1 ? 's' : ''} ago`;
    return `${Math.floor(diff / 86400000)} day${Math.floor(diff / 86400000) > 1 ? 's' : ''} ago`;
}

function pad(num) {
    return num.toString().padStart(2, '0');
}

function updateDateTime() {
    const now = new Date();
    const display = document.getElementById('currentDateTime');
    if (display) {
        display.textContent = now.toLocaleString('en-IN', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }
}

// ============================================
// Modal Management
// ============================================

let confirmCallback = null;

function showConfirmModal(message, callback) {
    document.getElementById('confirmMessage').textContent = message;
    document.getElementById('confirmModal').classList.add('active');
    confirmCallback = callback;
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
    confirmCallback = null;
}

function openCameraModal(siteName) {
    document.getElementById('cameraModalTitle').textContent = siteName;
    document.getElementById('cameraModal').classList.add('active');
}

// ============================================
// Navigation
// ============================================

function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item[data-section]');
    
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            
            // Update active state
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');
            
            // Scroll to section
            const section = document.getElementById(`${item.dataset.section}-section`);
            if (section) {
                section.scrollIntoView({ behavior: 'smooth' });
            }
            
            // Close sidebar on mobile
            document.getElementById('sidebar').classList.remove('open');
            document.getElementById('sidebarOverlay').classList.remove('active');
        });
    });
}

// ============================================
// Device Control Event Handlers
// ============================================

function initDeviceControls() {
    // Servo slider
    const servoSlider = document.getElementById('servoSlider');
    servoSlider.addEventListener('input', (e) => {
        document.getElementById('servoAngle').textContent = e.target.value;
    });
    
    servoSlider.addEventListener('change', (e) => {
        const angle = parseInt(e.target.value);
        DeviceState.updateServo(angle, DeviceState.servo.isOn);
        // Send angle command to ESP32 (tollgate)
        Realtime.send({ type: 'control_command', device: 'tollgate', action: 'set_angle', angle });
    });
    
    // Servo toggle
    document.getElementById('servoToggle').addEventListener('change', (e) => {
        const desiredState = e.target.checked;
        const action = desiredState ? 'activate' : 'deactivate';
        showConfirmModal(`Are you sure you want to ${action} the Tollgate?`, () => {
            DeviceState.updateServo(DeviceState.servo.angle, desiredState);
            // If turning "on", apply current angle to ESP32
            if (desiredState) {
                Realtime.send({ type: 'control_command', device: 'tollgate', action: 'set_angle', angle: DeviceState.servo.angle });
            }
            closeModal('confirmModal');
        });
        // Revert toggle until confirmed
        e.target.checked = DeviceState.servo.isOn;
    });
    
    // Relay 1 toggle
    document.getElementById('relay1Toggle').addEventListener('change', (e) => {
        const desiredState = e.target.checked;
        const action = desiredState ? 'TURN ON' : 'TURN OFF';
        showConfirmModal(`Are you sure you want to ${action} the Emergency Light?`, () => {
            DeviceState.updateRelay1(desiredState);
            Realtime.send({ type: 'control_command', device: 'emergency_light', action: desiredState ? 'on' : 'off' });
            closeModal('confirmModal');
        });
        e.target.checked = DeviceState.relay1.isOn;
    });
    
    // Relay 2 toggle
    document.getElementById('relay2Toggle').addEventListener('change', (e) => {
        const desiredState = e.target.checked;
        const action = desiredState ? 'ACTIVATE' : 'DEACTIVATE';
        showConfirmModal(`Are you sure you want to ${action} the Alarm?`, () => {
            DeviceState.updateRelay2(desiredState);
            Realtime.send({ type: 'control_command', device: 'alarm', action: desiredState ? 'on' : 'off' });
            closeModal('confirmModal');
        });
        e.target.checked = DeviceState.relay2.isOn;
    });
    
    // Confirm button handler
    document.getElementById('confirmAction').addEventListener('click', () => {
        if (confirmCallback) {
            confirmCallback();
        }
    });
}

// ============================================
// Sidebar Toggle
// ============================================

function initSidebar() {
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    
    menuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('open');
        overlay.classList.toggle('active');
    });
    
    overlay.addEventListener('click', () => {
        sidebar.classList.remove('open');
        overlay.classList.remove('active');
    });
}

// ============================================
// Alerts Drawer
// ============================================

function initAlertsDrawer() {
    const notificationBtn = document.getElementById('notificationBtn');
    const alertsDrawer = document.getElementById('alertsDrawer');
    const closeAlerts = document.getElementById('closeAlerts');
    const clearAllBtn = document.getElementById('clearAllAlerts');
    const soundToggle = document.getElementById('soundToggle');
    
    notificationBtn.addEventListener('click', () => {
        alertsDrawer.classList.toggle('open');
    });
    
    closeAlerts.addEventListener('click', () => {
        alertsDrawer.classList.remove('open');
    });
    
    clearAllBtn.addEventListener('click', () => {
        showConfirmModal('Are you sure you want to clear all alerts?', () => {
            AlertsManager.clearAll();
            closeModal('confirmModal');
        });
    });
    
    soundToggle.addEventListener('click', () => {
        AlertsManager.toggleSound();
    });
}

// ============================================
// Export Functions
// ============================================

function initExportButtons() {
    document.getElementById('exportCSV').addEventListener('click', () => {
        HistoryManager.exportCSV();
    });
    
    document.getElementById('printReport').addEventListener('click', () => {
        window.print();
    });
}

// ============================================
// Logout Handler
// ============================================

function initLogout() {
    document.getElementById('logoutBtn').addEventListener('click', () => {
        showConfirmModal('Are you sure you want to logout?', () => {
            Auth.logout();
        });
    });
}

// ============================================
// Initialize Application
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // Check authentication
    if (!Auth.init()) return;
    
    // Initialize all modules
    DeviceState.load();
    DeviceState.renderAll();

    // Connect to plain WebSocket backend (ESP32 bridge)
    Realtime.connect();
    
    AlertsManager.init();
    HistoryManager.init();
    TimerManager.init();
    
    // Initialize map after a short delay to ensure DOM is ready
    setTimeout(() => {
        MapManager.init();
    }, 100);
    
    // Initialize UI
    initNavigation();
    initDeviceControls();
    initSidebar();
    initAlertsDrawer();
    initExportButtons();
    initLogout();
    
    // Update date/time
    updateDateTime();
    setInterval(updateDateTime, 1000);
    
    console.log('🏛️ Sand Theft Monitoring System initialized');
    console.log('📍 Government of India');
});

// ============================================
// Close modals on escape key
// ============================================

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeModal('confirmModal');
        closeModal('cameraModal');
        document.getElementById('alertsDrawer').classList.remove('open');
    }
});

// ============================================
// Click outside modal to close
// ============================================

document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
            overlay.classList.remove('active');
        }
    });
});
