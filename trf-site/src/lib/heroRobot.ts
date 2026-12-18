import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Inner edges of 11002495 in metres. Trace each plate from the plane of
// the lettering out to its front edge, including the bend on the lower lip.
const fixedPad = [
  [.10, .1705, -.05], [.2979, .1682, -.05], [.2975, .1571, .1665],
  [.2915, .1573, .1725], [.2284, .1594, .1725], [.1593, .1595, .1725],
  [.1593, .1665, .1725], [.10, .1665, .1725],
];
const movingPad = [
  [.1593, -.1485, 0], [.3711, -.1485, 0], [.386, -.1265, 0],
  [.386, -.1265, .16], [.3831, -.1412, .1725], [.3711, -.1525, .1725],
  [.1593, -.1525, .1725],
];

function jawMask(camera: THREE.Camera) {
  const point = new THREE.Vector3();
  return (mount: THREE.Object3D, slider: THREE.Object3D, canvas: DOMRect, panel: DOMRect) => {
    const outline = (points: number[][], frame: THREE.Object3D) => points.map(([x, y, z]) => {
      point.set(x, y, z).applyMatrix4(frame.matrixWorld).project(camera);
      const px = canvas.left - panel.left + (1 + point.x) * canvas.width / 2;
      const py = canvas.top - panel.top + (1 - point.y) * canvas.height / 2;
      return px.toFixed(2) + ' ' + py.toFixed(2);
    }).join(' L');
    // Let the rendered metal show through the HTML at the two contact edges.
    return 'path(evenodd, "M-100 -100 H' + (panel.width + 100) + ' V' + (panel.height + 100) +
      ' H-100 Z M' + outline(fixedPad, mount) + ' Z M' + outline(movingPad, slider) + ' Z")';
  };
}

// Each child is centred on the corresponding bearing from assembly 9792706.
// ToolMount is the unoccupied flange, local +X outward. Units are metres.
function pose(root: THREE.Object3D, progress: number) {
  const { degToRad, smoothstep, lerp } = THREE.MathUtils;
  const sweep = smoothstep(progress, .04, .91);
  const reach = Math.sin(Math.PI * sweep);
  const turn = (axis: number, plane: 'x' | 'y' | 'z', degrees: number) => {
    root.getObjectByName('Axis' + axis)!.rotation[plane] = degToRad(degrees);
  };
  root.position.x = lerp(.43, -.43, sweep);
  root.rotation.y = degToRad(-148);
  turn(1, 'y', 116 * sweep);
  turn(2, 'z', 11 - 23 * reach);
  turn(3, 'z', -29 + 16 * reach + 13 * sweep);
  turn(4, 'x', 24 - 63 * reach - 35 * sweep);
  turn(5, 'z', -26 + 32 * reach + 21 * sweep);
  turn(6, 'x', -18 + 110 * sweep);
}

export async function createRobot(canvas: HTMLCanvasElement, url: string, signal: AbortSignal, toolUrl = '') {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(25, 1, .1, 25);
  camera.position.set(0, 1.76, 4.85);
  camera.lookAt(0, .90, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .88;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  const lighting = pmrem.fromScene(studio, .03);
  if ('dispose' in studio && typeof studio.dispose === 'function') studio.dispose();
  pmrem.dispose();
  function light(color: number, power: number, x: number, y: number, z: number) {
    const lamp = new THREE.DirectionalLight(color, power);
    lamp.position.set(x, y, z);
    scene.add(lamp);
    return lamp;
  }
  const key = light(0xfafff1, 2.5, -3, 5, 1.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -1.8, right: 1.8, top: 2.2, bottom: -1.4, near: .1, far: 12 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = .003;
  key.shadow.bias = -.0003;
  light(0xe7f2ff, 4, 3, 3, -3);
  light(0xcbff68, .9, -3, 1, -4);
  function dispose() {
    scene.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        obj.material.dispose();
      }
    });
    key.shadow.dispose();
    lighting.dispose();
    renderer.dispose();
  }
  let model: THREE.Group;
  try {
    const loader = new GLTFLoader();
    const [robot, tool] = await Promise.all([loader.loadAsync(url), toolUrl ? loader.loadAsync(toolUrl) : null]);
    model = robot.scene;
    if (tool) model.getObjectByName('ToolMount')!.add(tool.scene);
    model.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = obj.receiveShadow = true;
        obj.material.envMap = lighting.texture;
        obj.material.envMapIntensity = .24;
      }
    });
    scene.add(model);
    signal.throwIfAborted();
    if (!model.getObjectByName('ToolMount')) throw new Error('Missing IRB 4600 flange');
  } catch (error) {
    dispose();
    throw error;
  }
  signal.addEventListener('abort', dispose, { once: true });
  const grip = toolUrl ? (await import('./gripStudy')).mountGrip(scene, model) : null;
  const centre = new THREE.Vector3(), top = new THREE.Vector3(), bottom = new THREE.Vector3();
  const goal = new THREE.Vector3();
  const mask = jawMask(camera);
  let size = 0;
  function draw(f: number, word: string) {
    if (signal.aborted) return;
    const span = grip ? 2 : 1;
    const edge = Math.min(1280, Math.ceil(canvas.clientHeight * Math.min(devicePixelRatio, 1.5)));
    if (edge < 2) return;
    if (edge !== size) {
      renderer.setSize(edge * span, edge, false);
      if (grip) camera.setViewOffset(edge, edge, 0, 0, edge * span, edge);
      size = edge;
    }
    const action = grip?.(f, innerWidth / canvas.clientHeight, word);
    if (!action) pose(model, f);
    renderer.render(scene, camera);
    if (!action) return;
    // Project the 308 mm opening onto the viewport. Only the HTML text moves.
    const frame = action.word.matrixWorld;
    centre.setFromMatrixPosition(frame).project(camera);
    top.set(0, .154, 0).applyMatrix4(frame).project(camera);
    bottom.set(0, -.154, 0).applyMatrix4(frame).project(camera);
    goal.copy(action.release).project(camera);
    return {
      mask: (canvas: DOMRect, panel: DOMRect) => f >= .32 && f <= .96
        ? mask(action.contact.parent!, action.slider, canvas, panel) : '',
      x: (centre.x + 1) / 2, y: (1 - centre.y) / 2,
      endX: (goal.x + 1) / 2, endY: (1 - goal.y) / 2,
      height: Math.hypot((top.x - bottom.x) * span, top.y - bottom.y) / 2,
      angle: -Math.atan2(frame.elements[1], frame.elements[0]),
    };
  }
  return draw;
}
