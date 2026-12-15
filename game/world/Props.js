// Low-poly furniture and prop builders. Each function returns a THREE.Group.

import * as THREE from '../../vendor/three.module.js';

export function addBox(parent, width, height, depth, material, x = 0, y = 0, z = 0, rotationY = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotationY;
  parent.add(mesh);
  return mesh;
}

export function addCylinder(parent, radiusTop, radiusBottom, height, material, x = 0, y = 0, z = 0, radialSegments = 12) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function addSphere(parent, radius, material, x = 0, y = 0, z = 0, segments = 12) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, segments, segments), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function addHandle(parent, material, x, y, z) {
  return addCylinder(parent, 0.025, 0.025, 0.18, material, x, y, z, 8);
}

export function buildBed(m) {
  const group = new THREE.Group();
  addBox(group, 2.05, 0.22, 2.2, m.darkWood, 0, 0.11, 0);
  addBox(group, 2.05, 0.18, 2.2, m.fabric, 0, 0.28, 0);
  addBox(group, 2.05, 0.18, 2.2, m.darkWood, 0, 0.4, 0);
  addBox(group, 2.05, 0.55, 0.16, m.darkWood, 0, 0.67, 1.02);
  addBox(group, 1.45, 0.35, 0.6, m.fabric, 0, 0.58, 0.45);
  addBox(group, 1.45, 0.35, 0.6, m.fabric, 0, 0.58, -0.45);
  group.userData = { hideSpot: true, label: 'Hide under the bed' };
  return group;
}

export function buildWardrobe(m) {
  const group = new THREE.Group();
  addBox(group, 1.15, 2.1, 0.65, m.darkWood, 0, 0.1, 0);
  addBox(group, 1.15, 2.05, 0.06, m.darkWood, 0, 0.18, 0.35);
  addBox(group, 0.52, 1.95, 0.06, m.fabric, -0.28, 0.18, 0.35);
  addBox(group, 0.52, 1.95, 0.06, m.fabric, 0.28, 0.18, 0.35);
  addHandle(group, m.metal, -0.12, 1.15, 0.4);
  addHandle(group, m.metal, 0.12, 1.15, 0.4);
  group.userData = { hideSpot: true, label: 'Hide in the wardrobe' };
  return group;
}

export function buildDresser(m) {
  const group = new THREE.Group();
  addBox(group, 1.15, 0.85, 0.5, m.darkWood, 0, 0.42, 0);
  const drawer = addBox(group, 1.0, 0.2, 0.05, m.wood, 0, 0.72, 0.28);
  drawer.userData = { drawer: true };
  addHandle(group, m.metal, 0, 0.82, 0.34);
  group.userData = { drawer, label: 'Open drawer' };
  return group;
}

export function buildSofa(m) {
  const group = new THREE.Group();
  addBox(group, 2.3, 0.55, 0.9, m.fabric, 0, 0.28, 0);
  addBox(group, 2.3, 0.55, 0.18, m.fabric, 0, 0.55, 0.38);
  addBox(group, 0.35, 0.55, 0.9, m.fabric, -1.0, 0.55, 0);
  addBox(group, 0.35, 0.55, 0.9, m.fabric, 1.0, 0.55, 0);
  addBox(group, 0.35, 0.35, 0.9, m.darkWood, -0.9, 0.18, 0);
  addBox(group, 0.35, 0.35, 0.9, m.darkWood, 0.9, 0.18, 0);
  return group;
}

export function buildTable(m) {
  const group = new THREE.Group();
  addBox(group, 1.2, 0.06, 0.8, m.wood, 0, 0.72, 0);
  addBox(group, 0.08, 0.72, 0.08, m.darkWood, -0.5, 0.36, -0.3);
  addBox(group, 0.08, 0.72, 0.08, m.darkWood, -0.5, 0.36, 0.3);
  addBox(group, 0.08, 0.72, 0.08, m.darkWood, 0.5, 0.36, -0.3);
  addBox(group, 0.08, 0.72, 0.08, m.darkWood, 0.5, 0.36, 0.3);
  return group;
}

export function buildFireplace(m) {
  const group = new THREE.Group();
  addBox(group, 1.5, 1.1, 0.25, m.darkWood, 0, 0.55, -0.12);
  addBox(group, 1.2, 0.55, 0.18, m.darkWood, 0, 0.3, -0.02);
  addBox(group, 0.85, 0.35, 0.08, m.metal, 0, 0.3, 0.05);
  addBox(group, 1.7, 0.1, 0.35, m.darkWood, 0, 1.15, -0.12);
  return group;
}

export function buildCabinet(m) {
  const group = new THREE.Group();
  addBox(group, 1.0, 1.8, 0.5, m.darkWood, 0, 0.9, 0);
  const drawer = addBox(group, 0.9, 0.18, 0.05, m.wood, 0, 0.72, 0.27);
  drawer.userData = { drawer: true };
  addHandle(group, m.metal, 0, 0.8, 0.33);
  group.userData = { drawer, label: 'Open drawer' };
  return group;
}

export function buildCounter(m) {
  const group = new THREE.Group();
  addBox(group, 1.8, 0.1, 1.0, m.wood, 0, 0.9, 0);
  addBox(group, 1.7, 0.9, 0.5, m.darkWood, 0, 0.45, -0.25);
  addBox(group, 0.2, 0.9, 0.5, m.darkWood, -0.85, 0.45, -0.25);
  addBox(group, 0.2, 0.9, 0.5, m.darkWood, 0.85, 0.45, -0.25);
  const drawer = addBox(group, 0.75, 0.16, 0.05, m.wood, 0, 0.82, 0.28);
  drawer.userData = { drawer: true };
  addHandle(group, m.metal, 0, 0.9, 0.34);
  group.userData = { drawer, label: 'Open drawer' };
  return group;
}

export function buildFridge(m) {
  const group = new THREE.Group();
  addBox(group, 0.95, 1.8, 0.7, m.metal, 0, 0.9, 0);
  addBox(group, 0.9, 0.8, 0.05, m.metal, 0, 1.45, 0.36);
  addBox(group, 0.9, 0.8, 0.05, m.metal, 0, 0.45, 0.36);
  addHandle(group, m.metal, 0.36, 1.45, 0.4);
  addHandle(group, m.metal, 0.36, 0.55, 0.4);
  group.userData = { container: true, label: 'Open fridge' };
  return group;
}

export function buildDesk(m) {
  const group = new THREE.Group();
  addBox(group, 1.5, 0.08, 0.75, m.wood, 0, 0.75, 0);
  addBox(group, 0.08, 0.75, 0.08, m.darkWood, -0.65, 0.37, -0.3);
  addBox(group, 0.08, 0.75, 0.08, m.darkWood, 0.65, 0.37, -0.3);
  addBox(group, 0.08, 0.75, 0.08, m.darkWood, -0.65, 0.37, 0.3);
  addBox(group, 0.08, 0.75, 0.08, m.darkWood, 0.65, 0.37, 0.3);
  const drawer = addBox(group, 0.6, 0.14, 0.05, m.wood, 0, 0.62, 0.38);
  drawer.userData = { drawer: true };
  addHandle(group, m.metal, 0, 0.7, 0.43);
  group.userData = { drawer, label: 'Open drawer' };
  return group;
}

export function buildBookshelf(m) {
  const group = new THREE.Group();
  addBox(group, 1.2, 1.8, 0.4, m.darkWood, 0, 0.9, 0);
  for (let row = 0; row < 4; row += 1) {
    addBox(group, 0.95, 0.03, 0.3, m.wood, 0, 0.35 + row * 0.42, 0.15);
    const bookColors = [m.fabric, m.darkWood, m.metal, m.fabric];
    for (let book = 0; book < 5; book += 1) {
      const color = bookColors[(book + row) % bookColors.length];
      addBox(group, 0.08 + (book % 3) * 0.02, 0.28, 0.12, color, -0.35 + book * 0.16, 0.4 + row * 0.42, 0.15);
    }
  }
  return group;
}

export function buildCar(m) {
  const group = new THREE.Group();
  addBox(group, 1.85, 0.55, 3.65, m.darkWood, 0, 0.65, 0);
  addBox(group, 1.25, 0.6, 1.6, m.darkWood, 0, 1.15, 0.35);
  addBox(group, 1.05, 0.45, 1.35, m.glass, 0, 1.18, 0.42);
  addBox(group, 0.25, 0.2, 0.06, m.metal, 1.55, 0.55, -1.45);
  addBox(group, 0.25, 0.2, 0.06, m.metal, 1.55, 0.55, 1.45);
  addCylinder(group, 0.38, 0.38, 0.3, m.metal, -0.75, 0.32, 1.55, 12);
  addCylinder(group, 0.38, 0.38, 0.3, m.metal, 0.75, 0.32, 1.55, 12);
  addCylinder(group, 0.38, 0.38, 0.3, m.metal, -0.75, 0.32, -1.55, 12);
  addCylinder(group, 0.38, 0.38, 0.3, m.metal, 0.75, 0.32, -1.55, 12);
  group.userData = { car: true, label: 'Inspect the car' };
  return group;
}

export function buildBush(m) {
  const group = new THREE.Group();
  addSphere(group, 0.45, m.fabric, 0, 0.45, 0, 8);
  addSphere(group, 0.35, m.fabric, -0.35, 0.35, 0.1, 8);
  addSphere(group, 0.35, m.fabric, 0.35, 0.35, 0.1, 8);
  return group;
}
