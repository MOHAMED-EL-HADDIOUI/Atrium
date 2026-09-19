import * as THREE from "three";

function noiseCanvas(size: number, paint: (ctx: CanvasRenderingContext2D, s: number) => void) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) paint(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeFloorTex() {
  return noiseCanvas(512, (ctx, s) => {
    ctx.fillStyle = "#4a3d32";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) {
      const x = (i / 40) * s;
      ctx.strokeStyle = `rgba(20,14,10,${0.08 + (i % 5) * 0.03})`;
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + Math.sin(i) * 6, s);
      ctx.stroke();
    }
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = `rgba(255,230,200,${Math.random() * 0.03})`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
    }
  });
}

function makePlasterTex() {
  return noiseCanvas(256, (ctx, s) => {
    ctx.fillStyle = "#d4cdc2";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = `rgba(90,80,70,${Math.random() * 0.05})`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
    }
  });
}

function makeCityTex() {
  const c = document.createElement("canvas");
  c.width = 1536;
  c.height = 768;
  const g = c.getContext("2d")!;
  const sky = g.createLinearGradient(0, 0, 0, 768);
  sky.addColorStop(0, "#12141c");
  sky.addColorStop(0.42, "#2a3142");
  sky.addColorStop(0.7, "#6a7184");
  sky.addColorStop(1, "#8a8680");
  g.fillStyle = sky;
  g.fillRect(0, 0, 1536, 768);
  for (let i = 0; i < 42; i++) {
    const bw = 40 + Math.random() * 90;
    const bh = 140 + Math.random() * 380;
    const x = i * 38 + Math.random() * 12;
    const y = 768 - bh - 40;
    g.fillStyle = i % 3 === 0 ? "#1a1c22" : "#14161c";
    g.fillRect(x, y, bw, bh);
    const cols = Math.max(2, Math.floor(bw / 14));
    const rows = Math.max(3, Math.floor(bh / 18));
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        if (Math.random() > 0.45) {
          g.fillStyle =
            Math.random() > 0.15 ? "rgba(232,214,180,0.55)" : "rgba(170,190,210,0.35)";
          g.fillRect(x + 5 + col * 12, y + 8 + r * 16, 6, 8);
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export type OfficeHandle = {
  group: THREE.Group;
  dispose: () => void;
};

export function buildOffice(scene: THREE.Scene): OfficeHandle {
  const group = new THREE.Group();
  const disposables: THREE.Object3D[] = [];
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const floorTex = makeFloorTex();
  floorTex.repeat.set(8, 6);
  textures.push(floorTex);
  const plasterTex = makePlasterTex();
  plasterTex.repeat.set(4, 1);
  textures.push(plasterTex);
  const cityTex = makeCityTex();
  textures.push(cityTex);

  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.42,
    metalness: 0.04,
    color: 0xffffff,
  });
  const plaster = new THREE.MeshStandardMaterial({
    map: plasterTex,
    roughness: 0.9,
    metalness: 0.02,
    color: 0xffffff,
  });
  const walnut = new THREE.MeshStandardMaterial({
    color: 0x5a4638,
    roughness: 0.5,
    metalness: 0.06,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0x8a9199,
    roughness: 0.35,
    metalness: 0.55,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x1c1d22,
    roughness: 0.6,
    metalness: 0.2,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0x8a7d6c,
    roughness: 0.4,
    metalness: 0.45,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: 0xb0c4d4,
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    metalness: 0.15,
  });
  const emit = new THREE.MeshStandardMaterial({
    color: 0xf0e6d6,
    emissive: 0xf0e6d6,
    emissiveIntensity: 2.4,
    roughness: 0.4,
  });
  const wool = new THREE.MeshStandardMaterial({
    color: 0x3a342e,
    roughness: 1,
    metalness: 0,
  });
  const leaf = new THREE.MeshStandardMaterial({
    color: 0x4a5a4c,
    roughness: 0.8,
  });
  mats.push(floorMat, plaster, walnut, steel, dark, brass, glass, emit, wool, leaf);

  const track = (mesh: THREE.Mesh | THREE.Group) => {
    group.add(mesh);
    disposables.push(mesh);
    return mesh;
  };

  const box = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
  ) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    geos.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    track(m);
    return m;
  };

  const floorGeo = new THREE.BoxGeometry(30.6, 0.22, 20.6);
  geos.push(floorGeo);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.y = -0.11;
  floor.receiveShadow = true;
  track(floor);

  box(30.6, 4.5, 0.28, plaster, 0, 2.25, 10.06);
  box(0.28, 4.5, 20.6, plaster, -15.14, 2.25, 0);
  box(0.28, 4.5, 20.6, plaster, 15.14, 2.25, 0);
  box(30.6, 0.18, 20.6, plaster, 0, 4.42, 0);

  const glassGeo = new THREE.PlaneGeometry(29.4, 4.1);
  geos.push(glassGeo);
  const glassMesh = new THREE.Mesh(glassGeo, glass);
  glassMesh.position.set(0, 2.1, -9.92);
  track(glassMesh);

  for (let i = -4; i <= 4; i++) {
    box(0.08, 4.2, 0.12, dark, i * 3.4, 2.1, -9.9);
  }
  box(30, 0.1, 0.12, dark, 0, 4.15, -9.9);
  box(30, 0.18, 0.16, dark, 0, 0.12, -9.9);
  box(0.16, 4.2, 0.16, dark, -14.7, 2.1, -9.9);
  box(0.16, 4.2, 0.16, dark, 14.7, 2.1, -9.9);

  const cityGeo = new THREE.PlaneGeometry(48, 16);
  geos.push(cityGeo);
  const cityMat = new THREE.MeshBasicMaterial({ map: cityTex });
  mats.push(cityMat);
  const city = new THREE.Mesh(cityGeo, cityMat);
  city.position.set(0, 3.2, -14.5);
  track(city);

  box(4.6, 0.06, 4.6, emit, 0, 4.33, 0);
  box(5.0, 0.2, 0.12, brass, 0, 4.32, 2.3);
  box(5.0, 0.2, 0.12, brass, 0, 4.32, -2.3);
  box(0.12, 0.2, 5.0, brass, 2.3, 4.32, 0);
  box(0.12, 0.2, 5.0, brass, -2.3, 4.32, 0);

  const ringGeo = new THREE.RingGeometry(2.35, 2.5, 64);
  geos.push(ringGeo);
  const ring = new THREE.Mesh(ringGeo, brass);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.015;
  ring.receiveShadow = true;
  track(ring);

  const rugGeo = new THREE.CylinderGeometry(2.2, 2.2, 0.03, 48);
  geos.push(rugGeo);
  const rug = new THREE.Mesh(rugGeo, wool);
  rug.position.y = 0.02;
  rug.receiveShadow = true;
  track(rug);

  const colGeo = new THREE.CylinderGeometry(0.28, 0.32, 4.3, 16);
  geos.push(colGeo);
  for (const [x, z] of [
    [-6.6, -4.6],
    [6.6, -4.6],
    [-6.6, 4.6],
    [6.6, 4.6],
  ] as const) {
    const col = new THREE.Mesh(colGeo, plaster);
    col.position.set(x, 2.15, z);
    col.castShadow = true;
    col.receiveShadow = true;
    track(col);
    box(0.72, 0.12, 0.72, brass, x, 0.06, z);
  }

  for (const z of [-3.1, 1.15, 5.2]) {
    box(1.7, 0.07, 0.86, walnut, -11.4, 0.74, z);
    box(1.5, 0.68, 0.08, walnut, -11.4, 0.38, z);
    box(0.08, 0.68, 0.7, walnut, -11.4 - 0.78, 0.38, z);
    box(0.08, 0.68, 0.7, walnut, -11.4 + 0.78, 0.38, z);
    box(0.48, 0.08, 0.48, dark, -10.55, 0.46, z + 0.55);
    box(0.42, 0.46, 0.42, dark, -10.55, 0.23, z + 0.55);
  }

  const tableGeo = new THREE.CylinderGeometry(1.7, 1.76, 0.08, 40);
  geos.push(tableGeo);
  const table = new THREE.Mesh(tableGeo, walnut);
  table.position.set(9.6, 0.74, -0.4);
  table.castShadow = true;
  table.receiveShadow = true;
  track(table);
  const pedestal = new THREE.CylinderGeometry(0.28, 0.4, 0.7, 16);
  geos.push(pedestal);
  const ped = new THREE.Mesh(pedestal, steel);
  ped.position.set(9.6, 0.36, -0.4);
  ped.castShadow = true;
  track(ped);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const cx = 9.6 + Math.cos(a) * 2.15;
    const cz = -0.4 + Math.sin(a) * 2.15;
    box(0.5, 0.08, 0.5, dark, cx, 0.46, cz);
    box(0.08, 0.46, 0.5, dark, cx + Math.cos(a) * 0.22, 0.23, cz + Math.sin(a) * 0.22);
  }

  box(2.8, 0.42, 0.9, dark, 4.2, 0.28, 7.55);
  box(2.8, 0.55, 0.1, dark, 4.2, 0.72, 7.95);

  const plant = (x: number, z: number, s: number) => {
    const potGeo = new THREE.CylinderGeometry(0.18 * s, 0.14 * s, 0.28 * s, 10);
    geos.push(potGeo);
    const pot = new THREE.Mesh(potGeo, brass);
    pot.position.set(x, 0.14 * s, z);
    pot.castShadow = true;
    track(pot);
    const foliage = new THREE.SphereGeometry(0.42 * s, 12, 10);
    geos.push(foliage);
    const f = new THREE.Mesh(foliage, leaf);
    f.position.set(x, 0.55 * s, z);
    f.castShadow = true;
    track(f);
  };
  plant(-13.6, -8.2, 1.3);
  plant(13.6, -8.2, 1.2);
  plant(-13.5, 8.3, 1.1);
  plant(5.8, 8.4, 0.9);
  plant(-4.8, 8.4, 0.85);

  for (const x of [-9, -3, 3, 9]) {
    box(3.4, 0.04, 0.08, emit, x, 4.28, 3.5);
    box(3.4, 0.04, 0.08, emit, x, 4.28, -3.5);
  }

  box(30.2, 0.12, 0.08, walnut, 0, 0.06, 9.92);
  box(30.2, 0.12, 0.08, walnut, 0, 0.06, -9.92);
  box(0.08, 0.12, 20.2, walnut, -14.98, 0.06, 0);
  box(0.08, 0.12, 20.2, walnut, 14.98, 0.06, 0);

  const hemi = new THREE.HemisphereLight(0x8a94a8, 0x3a322c, 0.55);
  group.add(hemi);
  const sun = new THREE.DirectionalLight(0xf0d4b4, 2.15);
  sun.position.set(4, 12, -14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 40;
  sun.shadow.camera.left = -16;
  sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 12;
  sun.shadow.camera.bottom = -12;
  sun.shadow.bias = -0.00025;
  group.add(sun);
  const fill = new THREE.PointLight(0xc8d0d8, 18, 28, 2);
  fill.position.set(0, 3.6, 0);
  group.add(fill);
  const warm = new THREE.PointLight(0xf0d2b0, 14, 16, 2);
  warm.position.set(9.6, 2.4, -0.4);
  group.add(warm);
  const wallWash = new THREE.PointLight(0xdce4ee, 22, 18, 2);
  wallWash.position.set(0, 2.6, -6.5);
  group.add(wallWash);

  scene.add(group);

  return {
    group,
    dispose: () => {
      scene.remove(group);
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
