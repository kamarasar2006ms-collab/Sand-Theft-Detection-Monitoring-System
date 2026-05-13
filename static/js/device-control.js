(() => {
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

  const els = {
    connectionStatus: () => document.getElementById('connectionStatus'),
    lastSync: () => document.getElementById('lastSync'),

    tollgateIndicator: () => document.getElementById('tollgateIndicator'),
    tollgateStatus: () => document.getElementById('tollgateStatus'),
    tollgateAngle: () => document.getElementById('tollgateAngle'),

    alarmIndicator: () => document.getElementById('alarmIndicator'),
    alarmStatus: () => document.getElementById('alarmStatus'),
    alarmLastTriggered: () => document.getElementById('alarmLastTriggered'),

    emergencyLightIndicator: () => document.getElementById('emergencyLightIndicator'),
    emergencyLightStatus: () => document.getElementById('emergencyLightStatus'),
    emergencyLightLastTriggered: () => document.getElementById('emergencyLightLastTriggered'),

    weightValue: () => document.getElementById('weightValue'),
    vibrationStatus: () => document.getElementById('vibrationStatus'),

    gpsStatus: () => document.getElementById('gpsStatus'),
    gpsLat: () => document.getElementById('gpsLat'),
    gpsLng: () => document.getElementById('gpsLng'),
  };

  let ws = null;
  const reconnectDelayMs = 3000;

  const setConnection = (connected) => {
    const dot = els.connectionStatus();
    if (!dot) return;
    dot.classList.toggle('connected', connected);
    dot.classList.toggle('disconnected', !connected);

    const last = els.lastSync();
    if (last) {
      last.textContent = connected ? i18nT('connected', 'Connected') : i18nT('connecting', 'Connecting...');
    }
  };

  const formatWhen = (iso) => {
    if (!iso) return i18nT('never', 'Never');
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  };

  const applyState = (state) => {
    if (!state || typeof state !== 'object') return;

    const tollgate = state.tollgate || {};
    const alarm = state.alarm || {};
    const emergencyLight = state.emergencyLight || {};

    const angle = typeof tollgate.angle === 'number' ? tollgate.angle : parseInt(tollgate.angle || '0', 10);
    const tollStatus = (tollgate.status || (angle > 0 ? 'open' : 'closed')).toString().toLowerCase();

    const tollgateAngleEl = els.tollgateAngle();
    if (tollgateAngleEl) tollgateAngleEl.textContent = `${isNaN(angle) ? 0 : angle}°`;

    const tollgateStatusEl = els.tollgateStatus();
    if (tollgateStatusEl) {
      const isOpen = tollStatus === 'open';
      tollgateStatusEl.textContent = isOpen ? i18nT('open', 'OPEN') : i18nT('closed', 'CLOSED');
      tollgateStatusEl.className = `status-badge ${isOpen ? 'status-success' : 'status-danger'}`;

      const ind = els.tollgateIndicator();
      if (ind) {
        ind.className = `device-indicator ${isOpen ? 'indicator-success' : 'indicator-danger'}`;
      }
    }

    const alarmActive = !!alarm.active;
    const alarmStatusEl = els.alarmStatus();
    if (alarmStatusEl) {
      alarmStatusEl.textContent = alarmActive ? i18nT('statusActive', 'ACTIVE') : i18nT('statusInactive', 'INACTIVE');
      alarmStatusEl.className = `status-badge ${alarmActive ? 'status-danger' : 'status-inactive'}`;
    }
    const alarmInd = els.alarmIndicator();
    if (alarmInd) alarmInd.className = `device-indicator ${alarmActive ? 'indicator-danger' : 'indicator-inactive'}`;

    const alarmLast = els.alarmLastTriggered();
    if (alarmLast) alarmLast.textContent = formatWhen(alarm.lastTriggered);

    const lightActive = !!emergencyLight.active;
    const lightStatusEl = els.emergencyLightStatus();
    if (lightStatusEl) {
      lightStatusEl.textContent = lightActive ? i18nT('statusOn', 'ON') : i18nT('statusOff', 'OFF');
      lightStatusEl.className = `status-badge ${lightActive ? 'status-warning' : 'status-inactive'}`;
    }
    const lightInd = els.emergencyLightIndicator();
    if (lightInd) lightInd.className = `device-indicator ${lightActive ? 'indicator-warning' : 'indicator-inactive'}`;

    const lightLast = els.emergencyLightLastTriggered();
    if (lightLast) lightLast.textContent = formatWhen(emergencyLight.lastTriggered);

    const weightEl = els.weightValue();
    if (weightEl && typeof state.weight !== 'undefined') {
      const w = Number(state.weight);
      weightEl.textContent = `${Number.isFinite(w) ? w.toFixed(1) : 0.0} g`;
    }

    const vibEl = els.vibrationStatus();
    if (vibEl) {
      const vib = !!state.vibrationDetected || !!state.vibration;
      vibEl.textContent = vib ? i18nT('alert', 'ALERT') : i18nT('normal', 'NORMAL');
      vibEl.className = `status-badge ${vib ? 'status-danger' : 'status-success'}`;
    }

    const gps = state.gps || {};
    const gpsValid = !!gps.valid;
    const gpsStatusEl = els.gpsStatus();
    if (gpsStatusEl) {
      gpsStatusEl.textContent = gpsValid ? i18nT('statusOn', 'ON') : i18nT('noFix', 'NO FIX');
      gpsStatusEl.className = `status-badge ${gpsValid ? 'status-success' : 'status-inactive'}`;
    }
    const gpsLat = els.gpsLat();
    const gpsLng = els.gpsLng();
    if (gpsLat) gpsLat.textContent = gps.lat ?? '--';
    if (gpsLng) gpsLng.textContent = gps.lng ?? '--';

    const last = els.lastSync();
    if (last) {
      last.textContent = state.lastUpdate ? `${i18nT('lastUpdated', 'Last updated:')} ${formatWhen(state.lastUpdate)}` : i18nT('connected', 'Connected');
    }
  };

  const connect = () => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.hostname || 'localhost';
    const wsUrl = `${protocol}//${host}:3000/`;

    try {
      ws = new WebSocket(wsUrl);
    } catch {
      setConnection(false);
      setTimeout(connect, reconnectDelayMs);
      return;
    }

    ws.onopen = () => setConnection(true);

    ws.onclose = () => {
      setConnection(false);
      setTimeout(connect, reconnectDelayMs);
    };

    ws.onerror = () => {
      // onclose handles reconnect
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'initial_state' && msg.data) applyState(msg.data);
        if (msg.type === 'device_update' && msg.data) applyState(msg.data);
      } catch {
        // ignore
      }
    };
  };

  const send = (payload) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  };

  // Expose functions used by onclick handlers
  window.controlTollgate = (action) => {
    const isOpen = action === 'open';
    const angle = isOpen ? 180 : 0;
    send({ type: 'control_command', device: 'tollgate', action: 'set_angle', angle });
  };

  window.controlAlarm = (action) => {
    const on = action === 'on';
    send({ type: 'control_command', device: 'alarm', action: on ? 'on' : 'off' });
  };

  window.controlEmergencyLight = (action) => {
    const on = action === 'on';
    send({ type: 'control_command', device: 'emergency_light', action: on ? 'on' : 'off' });
  };

  document.addEventListener('DOMContentLoaded', () => {
    setConnection(false);
    connect();
  });
})();
