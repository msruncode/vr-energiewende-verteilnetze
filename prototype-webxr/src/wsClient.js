/**
 * Async WebSocket client implementing the 5-step JSON simulation protocol.
 * Includes anti-stale revision protection, last-valid-state retention and auto-reconnect.
 */
export class GridWebSocketClient {
  constructor(handlers = {}) {
    this.handlers = handlers;
    this.ws = null;
    this.connected = false;
    this.reqCounter = 0;
    this.sessionId = 'DEMO-01';
    this.mode = 'single';
    this.role = 'student';
    this.lang = 'de';
    this.userId = null;
    this.revision = 0;
    this.reconnectTimer = null;
    this.reconnectDelayMs = 1000;
    this.intentionalClose = false;
    this.pendingInit = null;
  }

  _buildUrl() {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  connect({ sessionId = 'DEMO-01', mode = 'single', role = 'student', lang = 'de' } = {}) {
    this.sessionId = sessionId;
    this.mode = mode;
    this.role = role;
    this.lang = lang;
    this.intentionalClose = false;
    this._openSocket();
  }

  _openSocket() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      this.ws.close();
    }
    this.handlers.onStatus?.('connecting');
    const url = this._buildUrl();
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.connected = true;
      this.reconnectDelayMs = 1000;
      this.handlers.onStatus?.('connected');
      this.send({
        type: 'init_scenario',
        session_id: this.sessionId,
        mode: this.mode,
        role: this.role,
        lang: this.lang,
      });
    };

    ws.onmessage = (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        this.handlers.onError?.({ message_de: 'Ungültige Serverantwort', message_en: 'Invalid server response' });
        return;
      }

      if (msg.type === 'state_snapshot') {
        const rev = Number(msg.revision || 0);
        // Anti-stale guard: never let an older snapshot overwrite a newer revision in the same session
        if (msg.session_id === this.sessionId && msg.reason !== 'init_scenario' && msg.reason !== 'switch_session' && rev < this.revision) {
          return;
        }
        this.sessionId = msg.session_id;
        this.userId = msg.user_id || this.userId;
        this.revision = rev;
        this.handlers.onSnapshot?.(msg);
      } else if (msg.type === 'avatars_update') {
        if (msg.session_id === this.sessionId) {
          this.handlers.onAvatars?.(msg.avatars || []);
        }
      } else if (msg.type === 'sessions_list') {
        this.handlers.onSessionsList?.(msg.sessions || []);
      } else if (msg.type === 'timeseries_data') {
        this.handlers.onTimeseries?.(msg);
      } else if (msg.type === 'error') {
        this.handlers.onError?.(msg);
      }
    };

    ws.onerror = () => {
      // handled cleanly by onclose
    };

    ws.onclose = () => {
      this.connected = false;
      this.handlers.onStatus?.('offline');
      if (!this.intentionalClose) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = setTimeout(() => {
          this.reconnectDelayMs = Math.min(8000, this.reconnectDelayMs * 1.5);
          this._openSocket();
        }, this.reconnectDelayMs);
      }
    };
  }

  send(payload) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    const reqId = `req-${++this.reqCounter}`;
    this.ws.send(JSON.stringify({ ...payload, request_id: reqId }));
    return true;
  }

  sendPatch(targetType, targetId, changes) {
    return this.send({
      type: 'state_patch',
      session_id: this.sessionId,
      base_revision: this.revision,
      patch: {
        target_type: targetType,
        target_id: targetId,
        changes,
      },
    });
  }

  sendTimeControl({ dayType, hour }) {
    const msg = { type: 'time_control' };
    if (dayType !== undefined) msg.day_type = dayType;
    if (hour !== undefined) msg.hour = hour;
    return this.send(msg);
  }

  requestSessionsList() {
    return this.send({ type: 'list_sessions' });
  }

  switchSession(sessionId, mode = 'multi', role = this.role) {
    this.sessionId = sessionId;
    this.mode = mode;
    this.role = role;
    this.revision = 0;
    return this.send({ type: 'switch_session', session_id: sessionId, mode, role });
  }

  sendAvatarPose(pos, rotY, view = 'street') {
    if (this.mode !== 'multi') return false;
    return this.send({ type: 'avatar_pose', pos, rot_y: rotY, view });
  }

  sendPrivacyPause(paused) {
    return this.send({ type: 'privacy_pause', paused: Boolean(paused) });
  }

  resetScenario() {
    return this.send({ type: 'reset_scenario' });
  }

  close() {
    this.intentionalClose = true;
    clearTimeout(this.reconnectTimer);
    this.ws?.close();
  }
}
