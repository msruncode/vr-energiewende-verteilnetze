import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

import { GridWebSocketClient } from './wsClient.js';
import { GridScene } from './scene/gridScene.js';
import { MeterNodes } from './scene/meterNodes.js';
import { MathSpacesScene, MATH_ROOMS } from './scene/mathSpaces.js';
import { ComputerArchScene, PC_LEVELS, TRACE_STEPS } from './scene/computerScene.js';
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
  world: 'grid',
  mathAutoFly: false,
  pc: {
    level: 'level1',
    ihsRemoved: false,
    thermalMode: false,
    traceStep: 0,
    tracePlaying: false,
    followTrace: true,
    nandA: 1,
    nandB: 1,
    selectedId: 'ram',
  },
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
const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.25, 320);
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

const gridScene = new GridScene(scene, renderer);
gridScene.setBadgesVisible(!hideHudParam);
const meterNodes = new MeterNodes(scene);
meterNodes.setLabelsVisible(appState.badgesVisible);
const mathSpaces = new MathSpacesScene(scene);
mathSpaces.setLabelsVisible(appState.badgesVisible);
const computerScene = new ComputerArchScene(scene);
computerScene.setLabelsVisible(appState.badgesVisible);
const audioEngine = new AudioEngine();

function applyGraphicsQuality() {
  const dpr = appState.ultraGfx ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  renderer.setPixelRatio(dpr);
  renderer.shadowMap.enabled = appState.ultraGfx;
  if (gridScene.sunLight) {
    gridScene.sunLight.castShadow = appState.ultraGfx;
  }
  renderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
}
applyGraphicsQuality();

let wsClient;
let hud;
let modals;
let vrPanel;
let currentXrSession = null;

function refreshUi() {
  const isMath = appState.world.startsWith('math_');
  const mathState = isMath ? mathSpaces.getRoomState(appState.world) : {};
  const mathTelemetry = isMath ? mathSpaces.getTelemetry(appState.world, appState.lang) : [];
  hud.render({ ...appState, mathState, mathTelemetry });
  vrPanel.update({
    state: appState.state,
    sim: appState.sim,
    lang: appState.lang,
    selected: appState.selected,
    radarEnabled: appState.radarEnabled,
    playing: appState.playing,
    world: appState.world,
    pcLevel: appState.pc.level,
    ihsRemoved: appState.pc.ihsRemoved,
    thermalMode: appState.pc.thermalMode,
    tracePlaying: appState.pc.tracePlaying,
    autoFly: appState.mathAutoFly,
  });
}

function setWorld(worldId) {
  appState.world = worldId;
  const isGrid = worldId === 'grid';
  const isMath = worldId.startsWith('math_');
  const isPc = worldId === 'computer_lab';

  gridScene.setVisible(isGrid);
  meterNodes.setVisible(isGrid);
  mathSpaces.setVisible(isMath);
  computerScene.setVisible(isPc);

  if (isGrid) {
    orbit.maxPolarAngle = Math.PI * 0.49;
    orbit.minDistance = 2.0;
    orbit.maxDistance = 82;
    scene.background = null;
    setView(appState.view || 'overview');
  } else if (isMath) {
    mathSpaces.setActiveRoom(worldId);
    const meta = mathSpaces.getRoomMeta(worldId);
    orbit.maxPolarAngle = Math.PI * 0.96;
    orbit.minDistance = 1.5;
    orbit.maxDistance = 75;
    scene.background = new THREE.Color(0x040712);
    if (renderer.xr.isPresenting) {
      cameraRig.position.set(meta.camPos[0], meta.camPos[1] - 1.5, meta.camPos[2]);
      cameraRig.rotation.set(0, 0, 0);
      vrPanel.placeInFrontOf(camera, 2.8);
    } else {
      cameraRig.position.set(0, 0, 0);
      camera.position.set(...meta.camPos);
      orbit.target.set(...meta.target);
      orbit.update();
    }
  } else if (isPc) {
    orbit.maxPolarAngle = Math.PI * 0.94;
    orbit.minDistance = 0.8;
    orbit.maxDistance = 60;
    scene.background = new THREE.Color(0x050914);
    computerScene.setLevel(appState.pc.level, camera, orbit, cameraRig, renderer.xr.isPresenting, false);
    if (renderer.xr.isPresenting) vrPanel.placeInFrontOf(camera, 2.6);
  }
  audioEngine.playClick();
  refreshUi();
}

function setPcLevel(levelId) {
  appState.pc.level = levelId;
  const lvl = PC_LEVELS.find((l) => l.id === levelId);
  if (lvl && lvl.num >= 3) appState.pc.ihsRemoved = true;
  computerScene.setLevel(levelId, camera, orbit, cameraRig, renderer.xr.isPresenting);
  audioEngine.playClick();
  refreshUi();
}

function setPcTraceStep(idx) {
  computerScene.setTraceStep(idx);
  appState.pc.traceStep = computerScene.traceStep;
  appState.pc.selectedId = computerScene.selectedId;
  if (appState.pc.followTrace) {
    const step = TRACE_STEPS[appState.pc.traceStep];
    if (step?.level) {
      appState.pc.level = step.level;
      if (PC_LEVELS.find((l) => l.id === step.level)?.num >= 3) appState.pc.ihsRemoved = true;
      computerScene.setLevel(step.level, camera, orbit, cameraRig, renderer.xr.isPresenting);
    }
  }
  refreshUi();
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
  if (targetType === 'portal') {
    setWorld(targetId);
    return;
  }
  if (targetType === 'pc_component') {
    appState.pc.selectedId = targetId;
    computerScene.setSelected(targetId);
    audioEngine.playClick();
    refreshUi();
    return;
  }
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
  onSetWorld: setWorld,
  onMathAutoFly: () => {
    appState.mathAutoFly = !appState.mathAutoFly;
    mathSpaces.setAutoFly(appState.mathAutoFly);
    refreshUi();
  },
  onMathParamStep: (dir) => {
    const meta = mathSpaces.getRoomMeta(appState.world);
    const firstRange = meta.controls.find((c) => c.type === 'range');
    if (firstRange) {
      const cur = mathSpaces.getParam(appState.world);
      mathSpaces.setControl(firstRange.key, cur + dir * (firstRange.step || 1), appState.world);
      refreshUi();
    }
  },
  onMathPresetNext: () => {
    const meta = mathSpaces.getRoomMeta(appState.world);
    if (!meta.presets?.length) return;
    const idx = ((meta._lastPresetIdx ?? -1) + 1) % meta.presets.length;
    meta._lastPresetIdx = idx;
    mathSpaces.applyPreset(meta.presets[idx].id, appState.world);
    refreshUi();
  },
  onPcLevel: setPcLevel,
  onPcToggleIhs: () => {
    appState.pc.ihsRemoved = !appState.pc.ihsRemoved;
    computerScene.setIhsRemoved(appState.pc.ihsRemoved);
    refreshUi();
  },
  onPcToggleThermal: () => {
    appState.pc.thermalMode = !appState.pc.thermalMode;
    computerScene.setThermalMode(appState.pc.thermalMode);
    refreshUi();
  },
  onPcTracePlay: () => {
    appState.pc.tracePlaying = !appState.pc.tracePlaying;
    computerScene.setTracePlaying(appState.pc.tracePlaying);
    refreshUi();
  },
  onPcTraceNext: () => setPcTraceStep((appState.pc.traceStep || 0) + 1),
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
  getInteractables: () => (appState.world === 'computer_lab' ? computerScene.interactables : appState.world === 'grid' ? gridScene.interactables : []),
  isFlyMode: () => appState.world !== 'grid',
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
  onSetWorld: setWorld,
  onMathControl: (key, val, rerender = true) => {
    mathSpaces.setControl(key, val, appState.world);
    if (rerender) {
      audioEngine.playClick();
      refreshUi();
    }
    return mathSpaces.getTelemetry(appState.world, appState.lang);
  },
  onMathPreset: (presetId) => {
    mathSpaces.applyPreset(presetId, appState.world);
    audioEngine.playClick();
    refreshUi();
  },
  onMathAutoFly: () => {
    appState.mathAutoFly = !appState.mathAutoFly;
    mathSpaces.setAutoFly(appState.mathAutoFly);
    refreshUi();
  },
  onMathResetCam: () => {
    const meta = mathSpaces.getRoomMeta(appState.world);
    camera.position.set(...meta.camPos);
    orbit.target.set(...meta.target);
    orbit.update();
  },
  onPcLevel: setPcLevel,
  onPcToggleIhs: () => {
    appState.pc.ihsRemoved = !appState.pc.ihsRemoved;
    computerScene.setIhsRemoved(appState.pc.ihsRemoved);
    audioEngine.playClick();
    refreshUi();
  },
  onPcToggleThermal: () => {
    appState.pc.thermalMode = !appState.pc.thermalMode;
    computerScene.setThermalMode(appState.pc.thermalMode);
    audioEngine.playClick();
    refreshUi();
  },
  onPcToggleNand: (which) => {
    if (which === 'a') appState.pc.nandA = appState.pc.nandA ? 0 : 1;
    else appState.pc.nandB = appState.pc.nandB ? 0 : 1;
    computerScene.setNandInputs(appState.pc.nandA, appState.pc.nandB);
    audioEngine.playClick();
    refreshUi();
  },
  onPcTracePlay: () => {
    appState.pc.tracePlaying = !appState.pc.tracePlaying;
    computerScene.setTracePlaying(appState.pc.tracePlaying);
    refreshUi();
  },
  onPcTraceStep: setPcTraceStep,
  onPcFollowTrace: (flag) => {
    appState.pc.followTrace = Boolean(flag);
    refreshUi();
  },
  onToggleRadar: toggleRadar,
  onPatch: (type, id, changes) => { audioEngine.playClick(); wsClient.sendPatch(type, id, changes); },
  onTime: (hour, dayType) => wsClient.sendTimeControl({ hour, dayType }),
  onTogglePlay: () => { appState.playing = !appState.playing; refreshUi(); },
  onToggleGfx: () => {
    appState.ultraGfx = !appState.ultraGfx;
    applyGraphicsQuality();
    audioEngine.playClick();
    refreshUi();
  },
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
    mathSpaces.setLabelsVisible(appState.badgesVisible);
    computerScene.setLabelsVisible(appState.badgesVisible);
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
  const targets = appState.world === 'computer_lab'
    ? computerScene.interactables
    : appState.world === 'grid'
      ? gridScene.interactables
      : [];
  const hits = desktopRay.intersectObjects(targets, false);
  if (hits.length > 0) {
    const ud = hits[0].object.userData;
    if (ud?.targetType && ud?.targetId) selectObject(ud.targetType, ud.targetId);
  }
});

// Desktop Free-Flight keyboard state (WASD + Q/E + Shift) for Math Spaces & Computer Lab
const keysHeld = new Set();
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  keysHeld.add(e.key.toLowerCase());
  if (appState.world === 'grid') {
    if (e.key.toLowerCase() === 'r') toggleRadar();
    if (e.key === '1') setView('overview');
    if (e.key === '2') setView('street');
    if (e.key === '3') setView('trafo');
    if (e.key === '4') setView('house1');
  } else if (appState.world === 'computer_lab') {
    if (e.key >= '1' && e.key <= '5') setPcLevel(`level${e.key}`);
  }
});
window.addEventListener('keyup', (e) => { keysHeld.delete(e.key.toLowerCase()); });

window.addEventListener('resize', () => {
  const nw = window.innerWidth;
  const nh = window.innerHeight;
  camera.aspect = nw / nh;
  camera.updateProjectionMatrix();
  applyGraphicsQuality();
});

if (!hideHudParam) gridScene.setSelected('house', 'house_1');
refreshUi();
wsClient.connect({ sessionId: 'DEMO-01', mode: 'multi', role: 'student', lang: 'de' });
if (!noConsentParam) modals.openConsent('de');

// Deep-link URL support for Math Spaces & Computer Architecture Lab
const worldParam = urlParams.get('world');
if (worldParam && (worldParam === 'computer_lab' || MATH_ROOMS.some((r) => r.id === worldParam))) {
  if (worldParam === 'computer_lab') {
    const lv = urlParams.get('level');
    if (lv && /^[1-5]$/.test(lv)) appState.pc.level = `level${lv}`;
    if (urlParams.get('ihs') === '1') { appState.pc.ihsRemoved = true; computerScene.setIhsRemoved(true); }
    if (urlParams.get('thermal') === '1') { appState.pc.thermalMode = true; computerScene.setThermalMode(true); }
    const tr = urlParams.get('trace');
    if (tr !== null && /^[0-7]$/.test(tr)) {
      computerScene.setTraceStep(Number(tr));
      appState.pc.traceStep = computerScene.traceStep;
      appState.pc.selectedId = computerScene.selectedId;
    }
  }
  setWorld(worldParam);
}

let lastTime = performance.now();
let playAccum = 0;
let avatarAccum = 0;

renderer.setAnimationLoop((now) => {
  const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = now;

  // Desktop Free-Flight inside Math Spaces & Computer Lab
  if (!renderer.xr.isPresenting && appState.world !== 'grid' && keysHeld.size > 0) {
    const speed = (keysHeld.has('shift') ? 22 : 11) * dt;
    const fwd = new THREE.Vector3();
    camera.getWorldDirection(fwd);
    fwd.normalize();
    const right = new THREE.Vector3().crossVectors(fwd, THREE.Object3D.DEFAULT_UP).normalize();
    const move = new THREE.Vector3();
    if (keysHeld.has('w') || keysHeld.has('arrowup')) move.addScaledVector(fwd, speed);
    if (keysHeld.has('s') || keysHeld.has('arrowdown')) move.addScaledVector(fwd, -speed);
    if (keysHeld.has('d') || keysHeld.has('arrowright')) move.addScaledVector(right, speed);
    if (keysHeld.has('a') || keysHeld.has('arrowleft')) move.addScaledVector(right, -speed);
    if (keysHeld.has('e')) move.y += speed;
    if (keysHeld.has('q')) move.y -= speed;
    if (move.lengthSq() > 0) {
      camera.position.add(move);
      orbit.target.add(move);
    }
  }

  if (!renderer.xr.isPresenting) orbit.update();
  const isVr = renderer.xr.isPresenting;
  vrControls.tick(dt);
  gridScene.tick(dt);
  meterNodes.tick(dt, camera, isVr);
  mathSpaces.tick(dt, camera, orbit, isVr, appState.lang);
  computerScene.tick(dt, camera, orbit, isVr, appState.lang, (nextStep) => {
    appState.pc.traceStep = nextStep;
    appState.pc.selectedId = computerScene.selectedId;
    if (appState.pc.followTrace) {
      const st = TRACE_STEPS[nextStep];
      if (st?.level) {
        appState.pc.level = st.level;
        computerScene.setLevel(st.level, camera, orbit, cameraRig, isVr);
      }
    }
    refreshUi();
  });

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

  renderer.render(scene, camera);
  if (!renderer.xr.isPresenting) {
    labelRenderer.render(scene, camera);
  }
});
