// 3D surface renderer using Three.js

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { SurfaceDef } from '../surfaces/types';
import type { OptimizerState } from '../optimizers/types';
import { state } from '../store/appState';

// Viridis-inspired color ramp
const VIRIDIS: [number, number, number][] = [
  [0.267, 0.004, 0.329],
  [0.282, 0.140, 0.458],
  [0.253, 0.265, 0.530],
  [0.207, 0.372, 0.553],
  [0.163, 0.471, 0.558],
  [0.128, 0.567, 0.551],
  [0.135, 0.659, 0.518],
  [0.267, 0.749, 0.441],
  [0.478, 0.821, 0.318],
  [0.741, 0.873, 0.150],
  [0.993, 0.906, 0.144],
];

function viridisColor(t: number): THREE.Color {
  t = Math.max(0, Math.min(1, t));
  const idx = t * (VIRIDIS.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.min(lo + 1, VIRIDIS.length - 1);
  const f = idx - lo;
  return new THREE.Color(
    VIRIDIS[lo][0] + f * (VIRIDIS[hi][0] - VIRIDIS[lo][0]),
    VIRIDIS[lo][1] + f * (VIRIDIS[hi][1] - VIRIDIS[lo][1]),
    VIRIDIS[lo][2] + f * (VIRIDIS[hi][2] - VIRIDIS[lo][2]),
  );
}

export class Surface3DRenderer {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private container: HTMLElement;
  private surfaceMesh: THREE.Mesh | null = null;
  private wireframeMesh: THREE.LineSegments | null = null;
  private pathLines: Map<string, THREE.Line> = new Map();
  private startMarker: THREE.Mesh | null = null;
  private zScale = 1.0;

  constructor(container: HTMLElement) {
    this.container = container;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.setClearColor(0x0d1117, 1);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
    this.camera.position.set(4, 3, 4);
    this.camera.lookAt(0, 0, 0);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;

    // Lighting
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(5, 10, 5);
    this.scene.add(dirLight);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.4));

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  buildSurface(surface: SurfaceDef, meshN: number) {
    // Remove old mesh
    if (this.surfaceMesh) this.scene.remove(this.surfaceMesh);
    if (this.wireframeMesh) this.scene.remove(this.wireframeMesh);
    this.clearPaths();

    const [xMin, xMax] = surface.rangeX;
    const [yMin, yMax] = surface.rangeY;
    const N = Math.min(meshN, 120); // cap

    // Evaluate surface
    const values: number[][] = [];
    let vmin = Infinity, vmax = -Infinity;
    for (let i = 0; i <= N; i++) {
      values[i] = [];
      for (let j = 0; j <= N; j++) {
        const x = xMin + (xMax - xMin) * i / N;
        const y = yMin + (yMax - yMin) * j / N;
        const z = surface.fn(x, y);
        values[i][j] = isFinite(z) ? z : 0;
        if (isFinite(z)) {
          vmin = Math.min(vmin, z);
          vmax = Math.max(vmax, z);
        }
      }
    }

    // Build geometry
    const geom = new THREE.BufferGeometry();
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const range = vmax - vmin || 1;
    const scaleXY = 3; // normalize surface to [-3,3] visual range

    for (let i = 0; i <= N; i++) {
      for (let j = 0; j <= N; j++) {
        const x = xMin + (xMax - xMin) * i / N;
        const y = yMin + (yMax - yMin) * j / N;
        const z = values[i][j];
        const nx = ((x - xMin) / (xMax - xMin) - 0.5) * 2 * scaleXY;
        const ny = ((z - vmin) / range) * this.zScale * 2;
        const nz = ((y - yMin) / (yMax - yMin) - 0.5) * 2 * scaleXY;
        positions.push(nx, ny, nz);

        const c = viridisColor((z - vmin) / range);
        colors.push(c.r, c.g, c.b);

        if (i < N && j < N) {
          const a = i * (N + 1) + j;
          const b = a + 1;
          const c = (i + 1) * (N + 1) + j;
          const d = c + 1;
          indices.push(a, b, c, b, d, c);
        }
      }
    }

    geom.setIndex(indices);
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geom.computeVertexNormals();

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.surfaceMesh = new THREE.Mesh(geom, mat);
    this.scene.add(this.surfaceMesh);

    // Wireframe
    const wireGeo = new THREE.WireframeGeometry(geom);
    const wireMat = new THREE.LineBasicMaterial({ color: 0xffffff, opacity: 0.08, transparent: true });
    this.wireframeMesh = new THREE.LineSegments(wireGeo, wireMat);
    this.scene.add(this.wireframeMesh);

    // Store transform info
    (this as any)._surfaceInfo = { xMin, xMax, yMin, yMax, vmin, vmax, scaleXY, range };
  }

  private toWorld(x: number, y: number, z: number): THREE.Vector3 {
    const info = (this as any)._surfaceInfo;
    if (!info) return new THREE.Vector3(0, 0, 0);
    const { xMin, xMax, yMin, yMax, vmin, range, scaleXY } = info;
    const nx = ((x - xMin) / (xMax - xMin) - 0.5) * 2 * scaleXY;
    const ny = ((z - vmin) / range) * this.zScale * 2;
    const nz = ((y - yMin) / (yMax - yMin) - 0.5) * 2 * scaleXY;
    return new THREE.Vector3(nx, ny, nz);
  }

  updatePaths(paths: Map<string, OptimizerState>, surface: SurfaceDef, stepLimit: number) {
    this.clearPaths();

    paths.forEach((os, id) => {
      const points: THREE.Vector3[] = [];
      const len = Math.min(os.path.length, stepLimit);
      for (let i = 0; i < len; i++) {
        const [px, py, pf] = os.path[i];
        points.push(this.toWorld(px, py, pf));
      }
      if (points.length < 2) return;

      const geom = new THREE.BufferGeometry().setFromPoints(points);
      const mat = new THREE.LineBasicMaterial({ color: new THREE.Color(os.path.length ? '#fff' : '#fff'), linewidth: 2 });
      // Get color from optimizer registry
      const colorMap: Record<string, string> = { sgd: '#E85D24', adam: '#1D9E75', rmsprop: '#378ADD', adagrad: '#D4537E' };
      mat.color = new THREE.Color(colorMap[id] || '#ffffff');
      const line = new THREE.Line(geom, mat);
      this.scene.add(line);
      this.pathLines.set(id, line);
    });

    // Start marker
    if (state.startPoint) {
      const [sx, sy] = state.startPoint;
      const sz = surface.fn(sx, sy);
      const pos = this.toWorld(sx, sy, sz);
      if (this.startMarker) this.scene.remove(this.startMarker);
      const geo = new THREE.SphereGeometry(0.06, 16, 16);
      const mat = new THREE.MeshBasicMaterial({ color: 0xf0c040 });
      this.startMarker = new THREE.Mesh(geo, mat);
      this.startMarker.position.copy(pos);
      this.scene.add(this.startMarker);
    }
  }

  clearPaths() {
    this.pathLines.forEach(l => this.scene.remove(l));
    this.pathLines.clear();
    if (this.startMarker) {
      this.scene.remove(this.startMarker);
      this.startMarker = null;
    }
  }

  render() {
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  get domElement() { return this.renderer.domElement; }

  getScreenshot(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }
}
