import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { GridWebSocketClient } from './wsClient.js';
import { GridScene } from './scene/gridScene.js';
import { MeterNodes } from './scene/meterNodes.js';
import { VrWorldPanel } from './scene/vrWorldPanel.js';
import { VrControls } from './scene/vrControls.js';
import { AudioEngine } from './scene/audioEngine.js';
import { DesktopHud } from './ui/desktopHud.js';
import { ModalManager } from './ui/modals.js';

const VIEW_PRESETS = {
  overview: { rigPos: [0, 0, 0], camPos: [4, 24, 38], target: [-2, 1.5, -1] },
  street: { rigPos: [0, 0, 0], camPos: [-11.2, 2.35, 3.0], target: [7.5, 2.55, -5.2] },
  trafo: { rigPos: [-25, 0, -4.0], camPos: [-25, 1.78, -2.5], target: [-25.1, 1.35, -6.8] },
  house1: { rigPos: [-16.2, 0, -6.0], camPos: [-16.2, 1.75, -5.0], target: [-16.2, 1.45, -11.2] },
};

const urlParams = new URLSearchParams(window.location.search);
const noConsentParam = urlParams.get('noconsent') === '1';
const hideHudParam = urlParams.get('hidehud') === '1';
if (hideHudParam) {
  document.body.classList.add('xr-active');
}

const appState = {
  lang: 'de',
  status: 'connecting',
  sessionId: 'DEMO-01',
  userId: null,
  mode: 'multi',
  role: 'student',
  participantsCount: 1,
  state: null,
  sim: null,
  view: 'overview',
  radarEnabled: false,
  selected: { targetType: 'house', targetId: 'house_1' },
  playing: false,
  paused: false,
  ultraGfx: urlParams.get('gfx') !== 'fast',
  soundEnabled: false,
  badgesVisible: urlParams.get('labels') !== '0',
  baseline: null,
};

const canvas = document.getElementById('scene-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.94;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.xr.enabled = true;
if (typeof renderer.xr.setFoveation === 'function') renderer.xr.setFoveation(0.5);
if (typeof renderer.xr.setFramebufferScaleFactor === 'function') renderer.xr.setFramebufferScaleFactor(1.25);

const labelLayer = document.getElementById('label-layer');
const labelRenderer = new CSS2DRenderer({ element: labelLayer });
labelRenderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const cameraRig = new THREE.Group();
scene.add(cameraRig);
const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 320);
camera.position.set(...VIEW_PRESETS.overview.camPos);
cameraRig.add(camera);

const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.dampingFactor = 0.08;
orbit.maxPolarAngle = Math.PI * 0.49;
orbit.minDistance = 2.0;
orbit.maxDistance = 82;
orbit.target.set(...VIEW_PRESETS.overview.target);
orbit.update();

// 2026 Desktop Post-Processing Pipeline (MSAA -> Contact GTAO -> Selective HDR Bloom -> ACES Output)
// Automatically bypassed in Meta Quest 3 immersive-vr for rock-solid 72-90 FPS stereo rendering.
const w = window.innerWidth;
const h = window.innerHeight;
const renderTarget = new THREE.WebGLRenderTarget(w, h, {
  type: THREE.HalfFloatType,
  samples: 4,
});
const composer = new EffectComposer(renderer, renderTarget);
composer.addPass(new RenderPass(scene, camera));

const gtaoPass = new GTAOPass(scene, camera, w, h);
gtaoPass.output = GTAOPass.OUTPUT.Default;
gtaoPass.blendIntensity = 0.58;
gtaoPass.updateGtaoMaterial({
  radius: 0.72,
  distanceExponent: 1.5,
  thickness: 1.2,
  scale: 1.0,
  samples: 12,
  distanceFallOff: 1.0,
  screenSpaceRadius: false,
});
composer.addPass(gtaoPass);

const bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.14, 0.38, 1.22);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

const gridScene = new GridScene(scene, renderer);
gridScene.setBadgesVisible(!hideHudParam);
const meterNodes = new MeterNodes(scene);
meterNodes.setLabelsVisible(appState.badgesVisible);
const audioEngine = new AudioEngine();

let wsClient;
let hud;
let modals;
let vrPanel;
let currentXrSession = null;

function refreshUi() {
  hud.render(appState);
  vrPanel.update({
    state: appState.state,
    sim: appState.sim,
    lang: appState.lang,
    selected: appState.selected,
    radarEnabled: appState.radarEnabled,
    playing: appState.playing,
  });
}

function setView(presetName) {
  const preset = VIEW_PRESETS[presetName] || VIEW_PRESETS.overview;
  appState.view = presetName;
  if (renderer.xr.isPresenting) {
    if (presetName === 'overview') {
      cameraRig.position.set(0, 14, 24);
      cameraRig.rotation.set(0, 0, 0);
    } else if (presetName === 'street') {
      cameraRig.position.set(-10, 0, 2.2);
      cameraRig.rotation.set(0, -Math.PI / 2, 0);
    } else if (presetName === 'trafo') {
      cameraRig.position.set(-25, 0, -4.0);
      cameraRig.rotation.set(0, 0, 0);
    } else if (presetName === 'house1') {
      cameraRig.position.set(-16.2, 0, -6.5);
      cameraRig.rotation.set(0, 0, 0);
    }
    vrPanel.placeInFrontOf(camera, 2.5);
  } else {
    cameraRig.position.set(0, 0, 0);
    cameraRig.rotation.set(0, 0, 0);
    camera.position.set(...preset.camPos);
    orbit.target.set(...preset.target);
    orbit.update();
  }
  audioEngine.updateGrid(appState.sim, appState.view);
  refreshUi();
}

function toggleRadar() {
  appState.radarEnabled = !appState.radarEnabled;
  gridScene.setRadarMode(appState.radarEnabled);
  if (appState.state && appState.sim) {
    gridScene.applySnapshot(appState.state, appState.sim);
  }
  audioEngine.playClick();
  refreshUi();
}

function openExport(kind) {
  const sid = encodeURIComponent(appState.sessionId);
  window.open(`/api/export/${kind}?session_id=${sid}&lang=${appState.lang}`, '_blank', 'noopener');
}

function selectObject(targetType, targetId) {
  appState.selected = { targetType, targetId };
  gridScene.setSelected(targetType, targetId);
  audioEngine.playClick();
  if (renderer.xr.isPresenting) {
    vrPanel.tab = 'object';
    vrPanel.setVisible(true, camera);
  }
  refreshUi();
}

vrPanel = new VrWorldPanel(scene, {
  onToggleRadar: toggleRadar,
  onSetView: setView,
  onPatch: (type, id, changes) => { audioEngine.playClick(); wsClient.sendPatch(type, id, changes); },
  onTime: (hour, dayType) => wsClient.sendTimeControl({ hour, dayType }),
  onTogglePlay: () => { appState.playing = !appState.playing; refreshUi(); },
  onToggleLang: () => {
    appState.lang = appState.lang === 'de' ? 'en' : 'de';
    if (appState.sim) meterNodes.applySnapshot(appState.sim, appState.lang);
    refreshUi();
  },
  onPause: () => {
    appState.paused = true;
    appState.playing = false;
    audioEngine.setPaused(true);
    wsClient.sendPrivacyPause(true);
    modals.openPause(appState.lang);
  },
  onReset: () => wsClient.resetScenario(),
  onExport: openExport,
});

const vrControls = new VrControls({
  renderer,
  scene,
  camera,
  cameraRig,
  gridScene,
  vrPanel,
  onSelectObject: selectObject,
});

async function enterVr() {
  if (!navigator.xr) {
    hud.showToast(
      appState.lang === 'en'
        ? 'WebXR not available. Open the HTTPS URL in Meta Quest Browser on Quest 3.'
        : 'WebXR nicht verfügbar. Öffne die HTTPS-URL im Meta Quest Browser auf der Quest 3.',
      true
    );
    return;
  }
  try {
    if (currentXrSession) {
      await currentXrSession.end();
      return;
    }
    const supported = await navigator.xr.isSessionSupported('immersive-vr');
    if (!supported) {
      hud.showToast('immersive-vr wird auf diesem Gerät nicht unterstützt.', true);
      return;
    }
    const session = await navigator.xr.requestSession('immersive-vr', {
      optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'],
    });
    currentXrSession = session;
    session.addEventListener('end', () => {
      currentXrSession = null;
      document.body.classList.remove('xr-active');
      vrPanel.setVisible(false);
      setView('overview');
    });
    await renderer.xr.setSession(session);
    document.body.classList.add('xr-active');
    cameraRig.position.set(-10, 0, 2.2);
    cameraRig.rotation.set(0, -Math.PI / 2, 0);
    vrPanel.setVisible(true, camera);
  } catch (err) {
    hud.showToast(`VR-Start fehlgeschlagen: ${err.message}`, true);
  }
}

modals = new ModalManager({
  onResume: () => {
    appState.paused = false;
    audioEngine.setPaused(false);
    wsClient.sendPrivacyPause(false);
    hud.showToast(appState.lang === 'en' ? 'Session resumed' : 'Sitzung fortgesetzt');
  },
  onJoinSession: (sid) => {
    appState.sessionId = sid;
    wsClient.switchSession(sid, 'multi', appState.role);
  },
  onTutorialStep: (stepIdx) => {
    // Guided 3D camera tours synchronized with the 7-step tutorial
    if (stepIdx === 0) setView('overview');
    else if (stepIdx === 1) setView('street');
    else if (stepIdx === 2) setView('trafo');
    else if (stepIdx === 3) { selectObject('house', 'house_1'); setView('house1'); }
    else if (stepIdx === 4) setView('street');
    else if (stepIdx === 5) { if (!appState.radarEnabled) toggleRadar(); setView('overview'); }
    else if (stepIdx === 6) setView('overview');
  },
});

hud = new DesktopHud({
  onSetView: setView,
  onToggleRadar: toggleRadar,
  onPatch: (type, id, changes) => { audioEngine.playClick(); wsClient.sendPatch(type, id, changes); },
  onTime: (hour, dayType) => wsClient.sendTimeControl({ hour, dayType }),
  onTogglePlay: () => { appState.playing = !appState.playing; refreshUi(); },
  onToggleGfx: () => { appState.ultraGfx = !appState.ultraGfx; audioEngine.playClick(); refreshUi(); },
  onToggleSound: () => {
    appState.soundEnabled = !appState.soundEnabled;
    audioEngine.setEnabled(appState.soundEnabled);
    audioEngine.updateGrid(appState.sim, appState.view);
    refreshUi();
  },
  onToggleBadges: () => {
    appState.badgesVisible = !appState.badgesVisible;
    gridScene.setBadgesVisible(appState.badgesVisible);
    meterNodes.setLabelsVisible(appState.badgesVisible);
    refreshUi();
  },
  onSaveBaseline: () => {
    if (!appState.sim) return;
    appState.baseline = {
      maxLoad: appState.sim.gamification.kpis.max_line_load_pct,
      maxDu: appState.sim.gamification.kpis.max_abs_delta_u_pct,
      capex: appState.sim.economics.capex_grid_eur,
      score: appState.sim.gamification.score,
    };
    audioEngine.playClick();
    refreshUi();
  },
  onClearBaseline: () => { appState.baseline = null; refreshUi(); },
  onToggleLang: () => {
    appState.lang = appState.lang === 'de' ? 'en' : 'de';
    if (appState.sim) meterNodes.applySnapshot(appState.sim, appState.lang);
    refreshUi();
  },
  onModeChange: (newMode) => {
    appState.mode = newMode;
    const sid = newMode === 'single' ? `SOLO-${Math.random().toString(16).slice(2, 6).toUpperCase()}` : 'DEMO-01';
    appState.sessionId = sid;
    wsClient.switchSession(sid, newMode, appState.role);
  },
  onRoleChange: (newRole) => {
    appState.role = newRole;
    wsClient.switchSession(appState.sessionId, appState.mode, newRole);
    if (newRole === 'lecturer') wsClient.requestSessionsList();
  },
  onOpenSessions: () => wsClient.requestSessionsList(),
  onOpenTutorial: () => modals.openTutorial(appState.lang, 0),
  onPause: () => {
    appState.paused = true;
    appState.playing = false;
    audioEngine.setPaused(true);
    wsClient.sendPrivacyPause(true);
    modals.openPause(appState.lang);
  },
  onEnterVr: enterVr,
  onReset: () => wsClient.resetScenario(),
  onExport: openExport,
});

if (navigator.xr) {
  navigator.xr.isSessionSupported('immersive-vr').then((ok) => {
    hud.setVrSupported(ok);
    refreshUi();
  }).catch(() => {});
}

let appliedUrlParams = false;

wsClient = new GridWebSocketClient({
  onStatus: (st) => {
    appState.status = st;
    refreshUi();
  },
  onSnapshot: (msg) => {
    appState.sessionId = msg.session_id;
    appState.userId = msg.user_id;
    appState.mode = msg.mode || appState.mode;
    appState.state = msg.state;
    appState.sim = msg.simulation;
    appState.participantsCount = (msg.participants || []).length || 1;
    gridScene.applySnapshot(msg.state, msg.simulation);
    meterNodes.applySnapshot(msg.simulation, appState.lang);
    audioEngine.updateGrid(msg.simulation, appState.view);

    if (!appliedUrlParams && msg.reason === 'init_scenario') {
      appliedUrlParams = true;
      const vParam = urlParams.get('view');
      if (vParam && VIEW_PRESETS[vParam]) setView(vParam);
      if (urlParams.get('radar') === '1' && !appState.radarEnabled) toggleRadar();
      const dayP = urlParams.get('day');
      const hourP = urlParams.get('hour');
      if (dayP || hourP !== null) {
        wsClient.sendTimeControl({
          dayType: dayP || msg.state.day_type,
          hour: hourP !== null ? Number(hourP) : msg.state.hour,
        });
      }
      if (urlParams.get('ev1') === '1') {
        wsClient.sendPatch('house', 'house_1', { vehicle_type: 'ev' });
      }
      if (urlParams.get('cable240') === '1') {
        wsClient.sendPatch('line', 'line_1', { cable_type: 'NAYY_4x240' });
      }
      if (hideHudParam) {
        gridScene.setSelected(null, null);
      }
    }

    if (msg.last_change && msg.reason === 'state_patch' && !hideHudParam) {
      const text = appState.lang === 'en' ? msg.last_change.summary_en : msg.last_change.summary_de;
      hud.showToast(`${msg.last_change.user_id}: ${text}`);
    }
    refreshUi();
  },
  onAvatars: (avatars) => gridScene.updateAvatars(avatars, appState.userId),
  onSessionsList: (sessions) => modals.openSessions(sessions, appState.lang),
  onError: (err) => hud.showToast(appState.lang === 'en' ? err.message_en : err.message_de, true),
});

const desktopRay = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };
canvas.addEventListener('pointerdown', (e) => { downPos = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
  if (renderer.xr.isPresenting) return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  desktopRay.setFromCamera(pointer, camera);
  const hits = desktopRay.intersectObjects(gridScene.interactables, false);
  if (hits.length > 0) {
    const ud = hits[0].object.userData;
    if (ud?.targetType && ud?.targetId) selectObject(ud.targetType, ud.targetId);
  }
});

window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  if (e.key.toLowerCase() === 'r') toggleRadar();
  if (e.key === '1') setView('overview');
  if (e.key === '2') setView('street');
  if (e.key === '3') setView('trafo');
  if (e.key === '4') setView('house1');
});

window.addEventListener('resize', () => {
  const nw = window.innerWidth;
  const nh = window.innerHeight;
  camera.aspect = nw / nh;
  camera.updateProjectionMatrix();
  renderer.setSize(nw, nh);
  composer.setSize(nw, nh);
  gtaoPass.setSize(nw, nh);
  bloomPass.setSize(nw, nh);
  labelRenderer.setSize(nw, nh);
});

if (!hideHudParam) gridScene.setSelected('house', 'house_1');
refreshUi();
wsClient.connect({ sessionId: 'DEMO-01', mode: 'multi', role: 'student', lang: 'de' });
if (!noConsentParam) modals.openConsent('de');

let lastTime = performance.now();
let playAccum = 0;
let avatarAccum = 0;

renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (!renderer.xr.isPresenting) orbit.update();
  const isVr = renderer.xr.isPresenting;
  vrControls.tick(dt);
  gridScene.tick(dt);
  meterNodes.tick(dt, camera, isVr);

  if (appState.playing && !appState.paused && appState.state) {
    playAccum += dt;
    if (playAccum >= 0.85) {
      playAccum = 0;
      const nextHour = (appState.state.hour + 1) % 24;
      wsClient.sendTimeControl({ hour: nextHour, dayType: appState.state.day_type });
    }
  }

  if (!appState.paused && appState.mode === 'multi' && wsClient.connected) {
    avatarAccum += dt;
    if (avatarAccum >= 0.25) {
      avatarAccum = 0;
      const wp = new THREE.Vector3();
      const wd = new THREE.Vector3();
      camera.getWorldPosition(wp);
      camera.getWorldDirection(wd);
      wsClient.sendAvatarPose([wp.x, wp.y, wp.z], Math.atan2(wd.x, wd.z), appState.view);
    }
  }

  if (appState.ultraGfx && !renderer.xr.isPresenting) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
  if (!renderer.xr.isPresenting) {
    labelRenderer.render(scene, camera);
  }
});
