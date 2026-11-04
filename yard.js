// OXIO NOVA TRADE · штабель из шести 3D-контейнеров. Прокрутка выводит контейнеры по очереди.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('yard');
const stage = document.querySelector('.hero__stage');
const tip = document.querySelector('.tip');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const S = (window.__yard = window.__yard || { hero: 0, f: 0, fade: 1 });

const PRODUCTS = [
  { name: 'Cocoa beans', hs: 'HS 1801', text: 'Whole cocoa beans, the raw material for every cocoa product.', color: '#ff5a1f', dark: true },
  { name: 'Cocoa liquor', hs: 'HS 1803', text: 'Cocoa mass: ground cocoa nibs in solid form.', color: '#2a313c', dark: true },
  { name: 'Cocoa butter', hs: 'HS 1804', text: 'The natural fat pressed from cocoa liquor.', color: '#f4f4f1', dark: false },
  { name: 'Cocoa powder', hs: 'HS 1805', text: 'Cocoa solids ground into powder for food production.', color: '#c7ced6', dark: false },
  { name: 'Coconut oil', hs: 'HS 1513', text: 'Coconut oil for food production, by the container.', color: '#e7eaee', dark: false },
  { name: 'Specialty fats', hs: 'Vegetable fats', text: 'Vegetable fats for chocolate, coatings and fillings.', color: '#5f7387', dark: true },
];
// места в пирамиде 3-2-1 (порядок товаров совпадает с порядком в блоке ниже)
const L = 6.06, H = 2.59, Wd = 2.44, GAP = 0.16;
const SLOTS = [
  [0, H / 2, 0.1],               // какао-бобы, оранжевый в центре внизу
  [-(L + GAP) / 2, H * 1.5 + 0.02, -0.05], // какао тёртое
  [-(L + GAP), H / 2, -0.12],    // какао-масло
  [(L + GAP) / 2, H * 1.5 + 0.02, 0.06],   // какао-порошок
  [(L + GAP), H / 2, 0.08],      // кокосовое масло
  [0, H * 2.5 + 0.04, -0.02],    // специальные жиры, наверху
];

if (canvas) start();

async function start() {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  scene.environmentIntensity = 0.7;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 400);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xdfe5ec, 0.7));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(-10, 20, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 16, bottom: -10, near: 1, far: 70 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  // пол: мягкая тень и тонкая сетка площадки
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.ShadowMaterial({ opacity: 0.17 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uCol: { value: new THREE.Color('#9aa6b4') } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uCol; varying vec3 vW;
      void main(){
        vec2 c = vW.xz / 2.0;
        vec2 g = abs(fract(c - 0.5) - 0.5) / fwidth(c);
        float line = 1.0 - min(min(g.x, g.y), 1.0);
        float fade = 1.0 - smoothstep(6.0, 30.0, length(vW.xz - vec2(0.0, 3.0)));
        gl_FragColor = vec4(uCol, line * fade * 0.22);
      }`,
  }));
  grid.rotation.x = -Math.PI / 2; grid.position.y = 0.003; scene.add(grid);

  // шрифты для надписей на контейнерах
  try { await Promise.race([Promise.all([document.fonts.load('800 100px "Inter Tight"'), document.fonts.load('500 30px "JetBrains Mono"')]), new Promise((r) => setTimeout(r, 2500))]); } catch (e) {}

  // ---------- контейнер ----------
  const G = {
    body: new THREE.BoxGeometry(L - 0.1, H - 0.16, Wd - 0.1),
    ribV: new THREE.BoxGeometry(0.13, H - 0.36, 0.07),
    ribRoof: new THREE.BoxGeometry(0.16, 0.05, Wd - 0.34),
    ribEnd: new THREE.BoxGeometry(0.07, H - 0.36, 0.13),
    post: new THREE.BoxGeometry(0.17, H, 0.17),
    railL: new THREE.BoxGeometry(L, 0.15, 0.15),
    railW: new THREE.BoxGeometry(0.15, 0.15, Wd),
    door: new THREE.BoxGeometry(0.05, H - 0.32, Wd / 2 - 0.1),
    bar: new THREE.CylinderGeometry(0.03, 0.03, H - 0.42, 10),
  };
  const dummy = new THREE.Object3D();
  const inst = (geo, mat, list, parent) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([x, y, z], i) => { dummy.position.set(x, y, z); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  const label = (p) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 300;
    const x = c.getContext('2d');
    const ink = p.dark ? 'rgba(255,255,255,0.96)' : 'rgba(16,21,28,0.9)';
    x.fillStyle = ink;
    x.font = '500 38px "JetBrains Mono", monospace';
    x.fillText('OXIO NOVA TRADE', 10, 44);
    const name = p.name.toUpperCase();
    let size = 118; x.font = `800 ${size}px "Inter Tight", sans-serif`;
    while (x.measureText(name).width > 1000 && size > 40) { size -= 4; x.font = `800 ${size}px "Inter Tight", sans-serif`; }
    x.fillText(name, 6, 76 + size * 0.88);
    x.font = '500 44px "JetBrains Mono", monospace';
    x.fillStyle = p.dark ? 'rgba(255,255,255,0.75)' : 'rgba(16,21,28,0.6)';
    x.fillText(p.hs.toUpperCase(), 10, 286);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  };

  const boxes = [], bodies = [];
  PRODUCTS.forEach((p, i) => {
    const g = new THREE.Group();
    const col = new THREE.Color(p.color);
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.58, metalness: 0.22 });
    const frame = new THREE.MeshStandardMaterial({ color: col.clone().multiplyScalar(0.8), roughness: 0.5, metalness: 0.3 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x59626f, roughness: 0.35, metalness: 0.75 });

    const body = new THREE.Mesh(G.body, mat); body.castShadow = body.receiveShadow = true; body.userData.idx = i;
    g.add(body); bodies.push(body);

    const side = [], roof = [], end = [];
    for (let x = -L / 2 + 0.34; x <= L / 2 - 0.3; x += 0.3) { side.push([x, 0, Wd / 2 - 0.03]); side.push([x, 0, -Wd / 2 + 0.03]); }
    for (let x = -L / 2 + 0.4; x <= L / 2 - 0.3; x += 0.42) roof.push([x, H / 2 - 0.06, 0]);
    for (let z = -Wd / 2 + 0.3; z <= Wd / 2 - 0.25; z += 0.3) end.push([-L / 2 + 0.03, 0, z]);
    inst(G.ribV, mat, side, g); inst(G.ribRoof, mat, roof, g); inst(G.ribEnd, mat, end, g);

    const hx = L / 2 - 0.085, hy = H / 2 - 0.085, hz = Wd / 2 - 0.085;
    inst(G.post, frame, [[hx, 0, hz], [hx, 0, -hz], [-hx, 0, hz], [-hx, 0, -hz]], g);
    inst(G.railL, frame, [[0, hy, hz], [0, hy, -hz], [0, -hy, hz], [0, -hy, -hz]], g);
    inst(G.railW, frame, [[hx, hy, 0], [hx, -hy, 0], [-hx, hy, 0], [-hx, -hy, 0]], g);
    inst(G.door, mat, [[L / 2 - 0.04, 0, Wd / 4], [L / 2 - 0.04, 0, -Wd / 4]], g);
    inst(G.bar, steel, [[L / 2 + 0.01, 0, 0.32], [L / 2 + 0.01, 0, 0.88], [L / 2 + 0.01, 0, -0.32], [L / 2 + 0.01, 0, -0.88]], g);

    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 4.3 * 300 / 1024), new THREE.MeshBasicMaterial({ map: label(p), transparent: true, toneMapped: false, depthWrite: false }));
    sign.position.set(-0.25, 0.12, Wd / 2 + 0.035);
    g.add(sign);

    const [sx, sy, sz] = SLOTS[i];
    g.position.set(sx, sy, sz);
    g.rotation.y = (i % 2 ? 1 : -1) * 0.012;
    scene.add(g);
    boxes.push({ g, base: new THREE.Vector3(sx, sy, sz), drop: reduce ? 0 : 18, lift: 0, pull: 0 });
  });

  // ---------- размеры и кадр ----------
  let W = 1, Hh = 1, mobile = false;
  const heroBox = { cx: 0.7, cy: 0.5, w: 0.5, h: 0.6 };
  const measure = () => {
    W = innerWidth; Hh = innerHeight; mobile = W < 1100;
    renderer.setSize(W, Hh, false);
    camera.aspect = W / Hh;
    if (stage) {
      const r = stage.getBoundingClientRect();
      const top = r.top + scrollY;
      heroBox.cx = (r.left + r.width / 2) / W; heroBox.cy = (top + r.height / 2) / Hh;
      heroBox.w = r.width / W; heroBox.h = r.height / Hh;
    }
  };
  measure();
  addEventListener('resize', measure);

  const tanH = Math.tan((28 / 2) * Math.PI / 180);
  // расстояние, чтобы объект шириной ew и высотой eh занял долю кадра fw и fh
  const fitDist = (ew, eh, fw, fh) => Math.max(ew / (2 * tanH * camera.aspect * fw), eh / (2 * tanH * fh));

  const D = Math.PI / 180;
  const pose = { tx: 0, ty: 0, tz: 0, d: 40, az: 26 * D, el: 13 * D, cx: 0.7, cy: 0.5 };
  const want = { ...pose };
  const tmpV = new THREE.Vector3();
  let mouseX = 0, mouseY = 0;

  const heroPose = (o) => {
    const az = (mobile ? 40 : 28) * D, el = 12 * D;
    const ew = 18.5 * Math.cos(az) + Wd * Math.sin(az), eh = 7.9 + 2;
    o.tx = 0; o.ty = 3.8; o.tz = 0; o.az = az; o.el = el;
    o.d = fitDist(ew, eh, heroBox.w * 0.84, heroBox.h * 0.86);
    o.cx = heroBox.cx; o.cy = heroBox.cy - Math.min(scrollY / Hh, 1) * 0.3;
  };
  const prodPose = (i, o) => {
    const b = boxes[i];
    o.tx = b.base.x; o.ty = b.base.y + 0.3; o.tz = b.base.z + 3.4;
    o.az = (mobile ? 30 : 24) * D; o.el = 9 * D;
    o.d = mobile ? fitDist(L * 1.05, H, 0.8, 0.24) : fitDist(L * 1.05, H, 0.4, 0.34);
    o.cx = mobile ? 0.5 : 0.68; o.cy = mobile ? 0.72 : 0.52;
  };
  const A = { ...pose }, B = { ...pose };
  const mix = (a, b, t, o) => { for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t; };
  const ease = (t) => t * t * (3 - 2 * t);

  // ---------- наведение ----------
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(-9, -9);
  let hover = -1;
  addEventListener('pointermove', (e) => {
    ptr.x = (e.clientX / W) * 2 - 1; ptr.y = -(e.clientY / Hh) * 2 + 1;
    mouseX = e.clientX / W - 0.5; mouseY = e.clientY / Hh - 0.5;
  }, { passive: true });
  addEventListener('click', (e) => {
    if (hover < 0 || e.target.closest('a, button')) return;
    const sec = document.getElementById('products');
    const y = sec.offsetTop + (hover / (PRODUCTS.length - 1)) * (sec.offsetHeight - innerHeight) * 0.96 + 2;
    window.__lenis ? window.__lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: 'smooth' });
  });

  // ---------- появление ----------
  if (!reduce && window.gsap) {
    const order = [2, 0, 4, 1, 3, 5];
    order.forEach((idx, k) => gsap.to(boxes[idx], { drop: 0, duration: 1.25, delay: 0.35 + k * 0.16, ease: 'power4.out' }));
  }

  let visible = true;
  const loop = () => {
    requestAnimationFrame(loop);
    canvas.style.opacity = S.fade;
    if (S.fade <= 0.001) return;

    // кадр: первый экран → товар по прокрутке
    heroPose(A);
    const f = Math.max(0, Math.min(PRODUCTS.length - 1, S.f));
    const i0 = Math.floor(f), i1 = Math.min(PRODUCTS.length - 1, i0 + 1);
    const fr = ease(THREE.MathUtils.smoothstep(f - i0, 0.2, 0.8));
    prodPose(i0, B); const C = { ...B }; prodPose(i1, C); mix(B, C, fr, B);
    const h = ease(Math.min(1, S.hero * 1.15));
    mix(A, B, h, want);
    want.az += mouseX * (fine ? 5 : 0) * D * (1 - h * 0.6);
    want.el += mouseY * (fine ? 3 : 0) * D * (1 - h * 0.6);
    for (const k in pose) pose[k] += (want[k] - pose[k]) * 0.12;

    tmpV.set(Math.sin(pose.az) * Math.cos(pose.el), Math.sin(pose.el), Math.cos(pose.az) * Math.cos(pose.el)).multiplyScalar(pose.d);
    camera.position.set(pose.tx + tmpV.x, pose.ty + tmpV.y, pose.tz + tmpV.z);
    camera.lookAt(pose.tx, pose.ty, pose.tz);
    camera.setViewOffset(W, Hh, (0.5 - pose.cx) * W, (0.5 - pose.cy) * Hh, W, Hh);

    // наведение только на первом экране
    hover = -1;
    if (fine && S.hero < 0.25) {
      ray.setFromCamera(ptr, camera);
      const hit = ray.intersectObjects(bodies, false)[0];
      if (hit) hover = hit.object.userData.idx;
    }
    document.body.classList.toggle('is-hover', hover >= 0);
    if (hover >= 0) document.body.classList.add('is-hovered-once');

    boxes.forEach((b, i) => {
      const target = hover === i ? 0.45 : 0;
      b.lift += (target - b.lift) * 0.14;
      const pull = (1 - THREE.MathUtils.smoothstep(Math.abs(f - i), 0, 0.75)) * h;
      b.pull += (pull - b.pull) * 0.14;
      b.g.position.set(b.base.x, b.base.y + b.drop + b.lift + b.pull * 0.3, b.base.z + ease(b.pull) * 3.4);
    });

    // подсказка
    if (tip) {
      if (hover >= 0) {
        const b = boxes[hover], p = PRODUCTS[hover];
        tmpV.copy(b.g.position).add(new THREE.Vector3(0, H / 2 + 0.35, 0)).project(camera);
        tip.style.left = `${(tmpV.x * 0.5 + 0.5) * W}px`; tip.style.top = `${(-tmpV.y * 0.5 + 0.5) * Hh}px`;
        if (tip.dataset.idx !== String(hover)) {
          tip.dataset.idx = hover;
          tip.querySelector('.tip__hs').textContent = p.hs;
          tip.querySelector('.tip__name').textContent = p.name;
          tip.querySelector('.tip__text').textContent = p.text;
        }
        tip.classList.add('is-on');
      } else tip.classList.remove('is-on');
    }

    renderer.render(scene, camera);
  };
  requestAnimationFrame(loop);
}
