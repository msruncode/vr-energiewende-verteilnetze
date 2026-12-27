import * as THREE from 'three';

/**
 * Meta Quest 3 WebXR controller manager:
 * - Laser raycast interaction with 3D grid objects AND floating 3D VR panel
 * - Thumbstick locomotion (left) + snap turn (right)
 * - Grip button to summon VR panel or teleport on walkable surfaces
 */
export class VrControls {
  constructor({ renderer, scene, camera, cameraRig, gridScene, vrPanel, onSelectObject, getInteractables, isFlyMode }) {
    this.renderer = renderer;
    this.camera = camera;
    this.cameraRig = cameraRig;
    this.gridScene = gridScene;
    this.vrPanel = vrPanel;
    this.onSelectObject = onSelectObject;
    this.getInteractables = getInteractables || (() => this.gridScene.interactables);
    this.isFlyMode = isFlyMode || (() => false);
    this.raycaster = new THREE.Raycaster();
    this.tempMatrix = new THREE.Matrix4();
    this.snapCooldown = 0;

    this.controllers = [0, 1].map((idx) => {
      const c = renderer.xr.getController(idx);
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0, -1),
      ]);
      const line = new THREE.Line(
        lineGeo,
        new THREE.LineBasicMaterial({ color: idx === 0 ? 0x38bdf8 : 0x34d399 })
      );
      line.scale.z = 12;
      c.add(line);

      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      dot.visible = false;
      scene.add(dot);
      c.userData.hitDot = dot;
      c.userData.idx = idx;

      c.addEventListener('selectstart', () => this._handleSelect(c));
      c.addEventListener('squeezestart', () => this._handleSqueeze(c));
      cameraRig.add(c);
      return c;
    });
  }

  _buildRay(controller) {
    this.tempMatrix.identity().extractRotation(controller.matrixWorld);
    this.raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
    this.raycaster.ray.direction.set(0, 0, -1).applyMatrix4(this.tempMatrix);
  }

  _handleSelect(controller) {
    this._buildRay(controller);
    // 1. Floating VR dashboard buttons take priority
    if (this.vrPanel.visible) {
      const hits = this.raycaster.intersectObject(this.vrPanel.mesh, false);
      if (hits.length > 0 && hits[0].uv) {
        if (this.vrPanel.handleUvClick(hits[0].uv)) return;
      }
    }
    // 2. Active world 3D interactables (buildings, portals, PC components, etc.)
    const objHits = this.raycaster.intersectObjects(this.getInteractables(), false);
    if (objHits.length > 0) {
      const ud = objHits[0].object.userData;
      if (ud?.targetType && ud?.targetId) {
        this.onSelectObject?.(ud.targetType, ud.targetId);
        return;
      }
    }
    // 3. Teleport on street ground when not flying in a math/PC room
    if (!this.isFlyMode()) {
      const groundHits = this.raycaster.intersectObjects(this.gridScene.teleportMeshes, false);
      if (groundHits.length > 0) {
        const pt = groundHits[0].point;
        this.cameraRig.position.set(pt.x, Math.max(0, pt.y), pt.z);
      }
    }
  }

  _handleSqueeze(_controller) {
    this.vrPanel.setVisible(!this.vrPanel.visible || true, this.camera);
    this.vrPanel.placeInFrontOf(this.camera, 2.5);
  }

  tick(dt) {
    if (!this.renderer.xr.isPresenting) return;
    this.snapCooldown = Math.max(0, this.snapCooldown - dt);

    const session = this.renderer.xr.getSession();
    if (session) {
      for (const src of session.inputSources) {
        const gp = src.gamepad;
        if (!gp || gp.axes.length < 4) continue;
        const axX = gp.axes[2];
        const axY = gp.axes[3];
        if (src.handedness === 'left') {
          // Smooth locomotion: full 3D free-flight in Math Spaces & Computer Lab!
          if (Math.abs(axX) > 0.16 || Math.abs(axY) > 0.16) {
            const fly = this.isFlyMode();
            const fwd = new THREE.Vector3();
            this.camera.getWorldDirection(fwd);
            if (!fly) fwd.y = 0;
            if (fwd.lengthSq() > 0.0001) fwd.normalize();
            const right = new THREE.Vector3().crossVectors(fwd, THREE.Object3D.DEFAULT_UP).normalize();
            const speed = (fly ? 8.5 : 5.5) * dt;
            this.cameraRig.position.addScaledVector(fwd, -axY * speed);
            this.cameraRig.position.addScaledVector(right, axX * speed);
          }
        } else if (src.handedness === 'right') {
          // Right stick Y: vertical flight altitude adjustment in fly mode
          if (this.isFlyMode() && Math.abs(axY) > 0.18) {
            this.cameraRig.position.y -= axY * 6.5 * dt;
          }
          // Snap turn (30 deg)
          if (Math.abs(axX) > 0.72 && this.snapCooldown <= 0) {
            this.cameraRig.rotation.y -= Math.sign(axX) * (Math.PI / 6);
            this.snapCooldown = 0.28;
          }
        }
      }
    }

    // Update laser dot preview
    const activeInteractables = this.getInteractables();
    for (const c of this.controllers) {
      this._buildRay(c);
      const targets = this.vrPanel.visible
        ? [this.vrPanel.mesh, ...activeInteractables]
        : activeInteractables;
      const hits = this.raycaster.intersectObjects(targets, false);
      const dot = c.userData.hitDot;
      if (hits.length > 0) {
        dot.visible = true;
        dot.position.copy(hits[0].point);
      } else {
        dot.visible = false;
      }
    }
  }
}
