// The house, furniture, doors, and collectible items.
// Coordinates: x 0..18, z 0..12, floor at y=0, ceiling at y=2.8.

import * as THREE from '../../vendor/three.module.js';
import { createTextures } from './Textures.js';
import {
  addBox,
  addCylinder,
  addHandle,
  addSphere,
  buildBed,
  buildWardrobe,
  buildDresser,
  buildSofa,
  buildTable,
  buildFireplace,
  buildCabinet,
  buildCounter,
  buildFridge,
  buildDesk,
  buildBookshelf,
  buildCar,
  buildBush
} from './Props.js';
import { ColliderWorld } from '../core/Collision.js';

const HOUSE = Object.freeze({ minX: 0, maxX: 18, minZ: 0, maxZ: 12, height: 2.8, wall: 0.25 });
const FLOOR_Y = 0;

function makeMaterials(textures) {
  const wall = new THREE.MeshLambertMaterial({ color: 0xb9aa92, map: textures.wallpaper });
  wall.map.repeat.set(4, 4);
  const trim = new THREE.MeshLambertMaterial({ color: 0x4b3524, map: textures.wood });
  trim.map.repeat.set(2, 1);
  const floor = new THREE.MeshLambertMaterial({ color: 0x6f4a2d, map: textures.wood });
  floor.map.repeat.set(8, 8);
  const ceiling = new THREE.MeshLambertMaterial({ color: 0x2a231d });
  const darkWood = new THREE.MeshLambertMaterial({ color: 0x3b2a1d, map: textures.wood });
  darkWood.map.repeat.set(2, 1);
  const wood = new THREE.MeshLambertMaterial({ color: 0x7a5233, map: textures.wood });
  wood.map.repeat.set(3, 1);
  const metal = new THREE.MeshLambertMaterial({ color: 0x555552, map: textures.metal });
  metal.map.repeat.set(2, 2);
  const fabric = new THREE.MeshLambertMaterial({ color: 0x6f6252 });
  const fabricDark = new THREE.MeshLambertMaterial({ color: 0x4d4338 });
  const foliage = new THREE.MeshLambertMaterial({ color: 0x4f6242 });
  const glass = new THREE.MeshLambertMaterial({ color: 0x7d98a8, transparent: true, opacity: 0.32 });
  const paper = new THREE.MeshLambertMaterial({ color: 0xd6c9b0, map: textures.paper });
  paper.map.repeat.set(1, 1);
  const tile = new THREE.MeshLambertMaterial({ color: 0x77736b, map: textures.tile });
  tile.map.repeat.set(4, 4);
  const carpet = new THREE.MeshLambertMaterial({ color: 0x4a3a2d, map: textures.carpet });
  return { wall, trim, floor, ceiling, darkWood, wood, metal, fabric, fabricDark, foliage, glass, paper, tile, carpet };
}

function addWallSegment(group, colliders, x1, z1, x2, z2, material, height = HOUSE.height) {
  const alongX = Math.abs(x2 - x1) >= Math.abs(z2 - z1);
  const length = alongX ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
  const width = alongX ? length : HOUSE.wall;
  const depth = alongX ? HOUSE.wall : length;
  const centerX = (x1 + x2) / 2;
  const centerZ = (z1 + z2) / 2;
  addBox(group, width, height, depth, material, centerX, height / 2, centerZ);
  if (alongX) {
    colliders.add({ minX: Math.min(x1, x2), maxX: Math.max(x1, x2), minZ: z1 - HOUSE.wall / 2, maxZ: z1 + HOUSE.wall / 2 });
  } else {
    colliders.add({ minX: x1 - HOUSE.wall / 2, maxX: x1 + HOUSE.wall / 2, minZ: Math.min(z1, z2), maxZ: Math.max(z1, z2) });
  }
}

function addWindow(group, material, frameMaterial, x, z, width, height, orientation) {
  const frame = new THREE.Group();
  if (orientation === 'north-south') {
    addBox(frame, width + 0.16, height + 0.16, 0.12, frameMaterial, x, 1.1 + height / 2, z);
    addBox(frame, width, height, 0.06, material, x, 1.1 + height / 2, z + 0.06);
  } else {
    addBox(frame, 0.12, width + 0.16, height + 0.16, frameMaterial, x, 1.1 + height / 2, z);
    addBox(frame, 0.06, width, height, material, x + 0.06, 1.1 + height / 2, z);
  }
  group.add(frame);
}

function createDoor({ id, wallAxis, fixed, start, width, height = 2.2, material, frameMaterial, swing = 1, locked = false }) {
  const group = new THREE.Group();
  group.position.set(wallAxis === 'x' ? fixed : start, 0, wallAxis === 'x' ? start : fixed);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.08), material);
  if (wallAxis === 'x') {
    mesh.rotation.y = Math.PI / 2;
    mesh.position.set(0, height / 2, width / 2);
  } else {
    mesh.position.set(width / 2, height / 2, 0);
  }
  group.add(mesh);

  // Trim around the opening.
  if (wallAxis === 'x') {
    addBox(group, 0.16, height + 0.2, 0.34, frameMaterial, 0, height / 2 + 0.1, -0.17);
    addBox(group, 0.16, height + 0.2, 0.34, frameMaterial, 0, height / 2 + 0.1, width + 0.17);
  } else {
    addBox(group, 0.34, height + 0.2, 0.16, frameMaterial, -0.17, height / 2 + 0.1, 0);
    addBox(group, 0.34, height + 0.2, 0.16, frameMaterial, width + 0.17, height / 2 + 0.1, 0);
  }

  const collider = wallAxis === 'x'
    ? { minX: fixed - 0.06, maxX: fixed + 0.06, minZ: start, maxZ: start + width }
    : { minX: start, maxX: start + width, minZ: fixed - 0.06, maxZ: fixed + 0.06 };

  const applyOpen = (open) => {
    if (wallAxis === 'x') {
      mesh.rotation.y = Math.PI / 2 - (open ? swing * Math.PI / 2 : 0);
      mesh.position.z = open ? width * 0.98 : width / 2;
    } else {
      mesh.rotation.y = open ? swing * Math.PI / 2 : 0;
      mesh.position.x = open ? 0 : width / 2;
    }
  };
  applyOpen(false);

  const door = {
    id,
    group,
    mesh,
    applyOpen,
    wallAxis,
    fixed,
    start,
    width,
    height,
    swing,
    open: false,
    locked,
    unlocked: !locked,
    collider,
    padlockRemoved: false,
    padlock: null,
    keypad: null
  };

  if (locked) {
    const padlock = new THREE.Group();
    addBox(padlock, 0.18, 0.18, 0.1, new THREE.MeshLambertMaterial({ color: 0xb8a98f }), 0, 0.09, 0);
    addCylinder(padlock, 0.06, 0.06, 0.2, new THREE.MeshLambertMaterial({ color: 0x8d7a5c }), 0, 0.2, 0, 8);
    padlock.position.set(0.02, height * 0.55, wallAxis === 'x' ? width - 0.12 : width - 0.12);
    group.add(padlock);
    door.padlock = padlock;
  }

  return door;
}

function addItemMesh(parent, itemId, materialSet) {
  const group = new THREE.Group();
  switch (itemId) {
    case 'key':
      addCylinder(group, 0.05, 0.05, 0.32, materialSet.metal, 0, 0.16, 0, 8);
      addBox(group, 0.08, 0.08, 0.12, materialSet.metal, 0, 0.05, 0.1);
      break;
    case 'code':
      addBox(group, 0.24, 0.02, 0.16, materialSet.paper, 0, 0.01, 0);
      addBox(group, 0.24, 0.01, 0.16, materialSet.metal, 0, 0.025, 0);
      break;
    case 'carKey':
      addBox(group, 0.16, 0.08, 0.08, materialSet.metal, 0, 0.04, 0);
      addCylinder(group, 0.035, 0.035, 0.16, materialSet.metal, 0.12, 0.04, 0, 8);
      break;
    case 'battery':
      addBox(group, 0.22, 0.34, 0.12, materialSet.metal, 0, 0.17, 0);
      addBox(group, 0.12, 0.08, 0.12, materialSet.darkWood, 0, 0.38, 0);
      break;
    case 'gasoline':
      addCylinder(group, 0.13, 0.13, 0.3, materialSet.darkWood, 0, 0.15, 0, 10);
      addCylinder(group, 0.08, 0.08, 0.08, materialSet.metal, 0, 0.34, 0, 8);
      break;
    case 'sparkPlug':
      addCylinder(group, 0.08, 0.08, 0.2, materialSet.metal, 0, 0.1, 0, 8);
      addCylinder(group, 0.13, 0.13, 0.06, materialSet.darkWood, 0, 0.24, 0, 8);
      break;
    case 'wrench':
      addBox(group, 0.32, 0.06, 0.06, materialSet.metal, 0, 0.06, 0);
      addCylinder(group, 0.07, 0.07, 0.1, materialSet.metal, 0.19, 0.06, 0, 8);
      break;
    case 'enginePart':
      addCylinder(group, 0.16, 0.16, 0.18, materialSet.metal, 0, 0.12, 0, 12);
      for (let i = 0; i < 8; i += 1) {
        const angle = (Math.PI * 2 * i) / 8;
        addBox(group, 0.12, 0.05, 0.06, materialSet.metal, Math.cos(angle) * 0.18, 0.12, Math.sin(angle) * 0.18, angle);
      }
      break;
    default:
      addBox(group, 0.1, 0.1, 0.1, materialSet.metal, 0, 0.05, 0);
  }
  return group;
}

function addItemAt(group, interactables, items, itemId, x, y, z, materials) {
  const mesh = addItemMesh(group, itemId, materials);
  mesh.position.set(x, y, z);
  group.add(mesh);
  mesh.userData.itemId = itemId;
  mesh.userData.interactable = true;
  interactables.push(mesh);
  items.push(mesh);
  return mesh;
}

export function buildLevel() {
  const textures = createTextures();
  const m = makeMaterials(textures);
  const group = new THREE.Group();
  const colliders = new ColliderWorld();
  const interactables = [];
  const doors = [];
  const items = [];
  const furniture = [];

  // Floor and ceiling.
  addBox(group, HOUSE.maxX - HOUSE.minX, 0.12, HOUSE.maxZ - HOUSE.minZ, m.floor, (HOUSE.minX + HOUSE.maxX) / 2, -0.06, (HOUSE.minZ + HOUSE.maxZ) / 2);
  addBox(group, HOUSE.maxX - HOUSE.minX, 0.1, HOUSE.maxZ - HOUSE.minZ, m.ceiling, (HOUSE.minX + HOUSE.maxX) / 2, HOUSE.height - 0.05, (HOUSE.minZ + HOUSE.maxZ) / 2);

  // Outer walls, split around the front door.
  addWallSegment(group, colliders, 0, 0, 8.5, 0, m.wall);
  addWallSegment(group, colliders, 10.5, 0, 18, 0, m.wall);
  addWallSegment(group, colliders, 0, 12, 18, 12, m.wall);
  addWallSegment(group, colliders, 0, 0, 0, 12, m.wall);
  addWallSegment(group, colliders, 18, 0, 18, 12, m.wall);

  // Interior partitions.
  addWallSegment(group, colliders, 6, 0, 6, 2.5, m.wall);
  addWallSegment(group, colliders, 6, 4, 6, 9.5, m.wall);
  addWallSegment(group, colliders, 6, 11, 6, 12, m.wall);
  addWallSegment(group, colliders, 12, 0, 12, 2.5, m.wall);
  addWallSegment(group, colliders, 12, 4, 12, 9.5, m.wall);
  addWallSegment(group, colliders, 12, 11, 12, 12, m.wall);
  addWallSegment(group, colliders, 0, 8, 6, 8, m.wall);
  addWallSegment(group, colliders, 12, 8, 18, 8, m.wall);

  // Windows (decorative glass over solid wall).
  addWindow(group, m.glass, m.trim, 2.2, 12, 1.6, 1.2, 'north-south');
  addWindow(group, m.glass, m.trim, 15.5, 12, 1.6, 1.2, 'north-south');
  addWindow(group, m.glass, m.trim, 0, 5, 1.6, 1.2, 'east-west');
  addWindow(group, m.glass, m.trim, 18, 4, 1.6, 1.2, 'east-west');

  // Doors.
  doors.push(createDoor({ id: 'living-hall', wallAxis: 'x', fixed: 6, start: 2.5, width: 1.5, material: m.darkWood, frameMaterial: m.trim, swing: 1 }));
  doors.push(createDoor({ id: 'bedroom-hall', wallAxis: 'x', fixed: 6, start: 9.5, width: 1.5, material: m.darkWood, frameMaterial: m.trim, swing: -1 }));
  doors.push(createDoor({ id: 'kitchen-hall', wallAxis: 'x', fixed: 12, start: 2.5, width: 1.5, material: m.darkWood, frameMaterial: m.trim, swing: -1 }));
  doors.push(createDoor({ id: 'study-hall', wallAxis: 'x', fixed: 12, start: 9.5, width: 1.5, material: m.darkWood, frameMaterial: m.trim, swing: 1 }));
  const frontDoor = createDoor({ id: 'front', wallAxis: 'z', fixed: 0, start: 8.5, width: 2.0, material: m.darkWood, frameMaterial: m.trim, swing: -1, locked: true });
  doors.push(frontDoor);
  for (const door of doors) {
    door.group.userData = { door };
    group.add(door.group);
    door.collider = colliders.add(door.collider);
    interactables.push(door.group);
  }

  // Keypad on the front door.
  const keypad = new THREE.Group();
  addBox(keypad, 0.18, 0.22, 0.06, m.metal, 0, 0, 0);
  addBox(keypad, 0.14, 0.14, 0.02, new THREE.MeshLambertMaterial({ color: 0x2a2a28 }), 0, -0.04, 0.04);
  keypad.position.set(9.35, 1.1, 0.14);
  group.add(keypad);
  frontDoor.keypad = keypad;

  // Bedroom.
  const bed = buildBed(m);
  bed.position.set(3, 0, 10.3);
  group.add(bed);
  furniture.push(bed);
  colliders.add({ minX: 1.9, maxX: 4.1, minZ: 9.1, maxZ: 11.5 });
  const wardrobe = buildWardrobe(m);
  wardrobe.position.set(5.1, 0, 10.5);
  group.add(wardrobe);
  furniture.push(wardrobe);
  colliders.add({ minX: 4.5, maxX: 5.7, minZ: 10.1, maxZ: 10.9 });
  const dresser = buildDresser(m);
  dresser.position.set(2.5, 0, 9.2);
  group.add(dresser);
  furniture.push(dresser);
  colliders.add({ minX: 1.9, maxX: 3.1, minZ: 8.9, maxZ: 9.5 });
  interactables.push(dresser);
  addItemAt(group, interactables, items, 'carKey', 2.5, 0.95, 9.2, m);
  addItemAt(group, interactables, items, 'sparkPlug', 3.0, 0.95, 9.2, m);

  // Living room.
  const sofa = buildSofa(m);
  sofa.position.set(2.5, 0, 3.2);
  sofa.rotation.y = Math.PI / 2;
  group.add(sofa);
  furniture.push(sofa);
  colliders.add({ minX: 1.3, maxX: 3.7, minZ: 2.2, maxZ: 4.2 });
  const table = buildTable(m);
  table.position.set(3.2, 0, 1.8);
  group.add(table);
  furniture.push(table);
  colliders.add({ minX: 2.6, maxX: 3.8, minZ: 1.4, maxZ: 2.2 });
  const fireplace = buildFireplace(m);
  fireplace.position.set(0.9, 0, 5.5);
  group.add(fireplace);
  furniture.push(fireplace);
  colliders.add({ minX: 0.1, maxX: 1.7, minZ: 5.2, maxZ: 5.8 });
  const cabinet = buildCabinet(m);
  cabinet.position.set(5.1, 0, 5.5);
  group.add(cabinet);
  furniture.push(cabinet);
  colliders.add({ minX: 4.55, maxX: 5.65, minZ: 5.25, maxZ: 5.75 });
  interactables.push(cabinet);
  addItemAt(group, interactables, items, 'gasoline', 5.1, 1.8, 5.5, m);

  // Kitchen.
  const counter = buildCounter(m);
  counter.position.set(15.6, 0, 2.5);
  counter.rotation.y = -Math.PI / 2;
  group.add(counter);
  furniture.push(counter);
  colliders.add({ minX: 14.7, maxX: 16.5, minZ: 1.9, maxZ: 3.1 });
  interactables.push(counter);
  const fridge = buildFridge(m);
  fridge.position.set(16.8, 0, 4.4);
  group.add(fridge);
  furniture.push(fridge);
  colliders.add({ minX: 16.35, maxX: 17.25, minZ: 4.05, maxZ: 4.75 });
  interactables.push(fridge);
  addItemAt(group, interactables, items, 'key', 15.6, 1.0, 2.5, m);
  addItemAt(group, interactables, items, 'battery', 16.8, 1.85, 4.4, m);
  addItemAt(group, interactables, items, 'enginePart', 15.6, 1.0, 3.3, m);

  // Study.
  const desk = buildDesk(m);
  desk.position.set(14.8, 0, 10.2);
  group.add(desk);
  furniture.push(desk);
  colliders.add({ minX: 14.0, maxX: 15.6, minZ: 9.8, maxZ: 10.6 });
  interactables.push(desk);
  const bookshelf = buildBookshelf(m);
  bookshelf.position.set(17.2, 0, 9.2);
  group.add(bookshelf);
  furniture.push(bookshelf);
  colliders.add({ minX: 16.6, maxX: 17.8, minZ: 9.0, maxZ: 9.4 });
  addItemAt(group, interactables, items, 'code', 14.8, 0.8, 10.2, m);
  addItemAt(group, interactables, items, 'wrench', 15.4, 0.8, 10.2, m);

  // Hall console and artwork.
  const console = buildTable(m);
  console.position.set(9, 0, 6.2);
  console.scale.set(1.2, 1, 0.8);
  group.add(console);
  furniture.push(console);
  colliders.add({ minX: 8.2, maxX: 9.8, minZ: 5.8, maxZ: 6.6 });
  addBox(group, 0.8, 0.02, 0.12, m.darkWood, 9.2, 1.8, 12 - 0.05);

  // Backyard and car.
  addBox(group, 12, 0.12, 8, new THREE.MeshLambertMaterial({ color: 0x3e4a36 }), 15, -0.06, -2);
  const car = buildCar(m);
  car.position.set(12.5, 0, -2.6);
  car.rotation.y = Math.PI / 2;
  group.add(car);
  furniture.push(car);
  colliders.add({ minX: 11.4, maxX: 13.6, minZ: -4.5, maxZ: -0.7 });
  interactables.push(car);
  const bush1 = buildBush(m);
  bush1.position.set(15.5, 0, -1.5);
  group.add(bush1);
  const bush2 = buildBush(m);
  bush2.position.set(10.5, 0, -3.8);
  group.add(bush2);

  // Porch light.
  addBox(group, 0.1, 2.4, 0.1, m.darkWood, 8.3, 1.2, -0.1);
  const lamp = new THREE.PointLight(0xffd7a0, 18, 8, 2);
  lamp.position.set(8.35, 2.3, -0.15);
  group.add(lamp);

  // Interior lamps.
  const hallLamp = new THREE.PointLight(0xffd7a0, 12, 7, 2);
  hallLamp.position.set(9, 2.35, 5.8);
  group.add(hallLamp);
  addSphere(group, 0.08, new THREE.MeshLambertMaterial({ color: 0xffe8c4 }), 9, 2.35, 5.8, 8);
  const kitchenLamp = new THREE.PointLight(0xffd7a0, 10, 6, 2);
  kitchenLamp.position.set(15.5, 2.35, 6.5);
  group.add(kitchenLamp);
  const studyLamp = new THREE.PointLight(0xffd7a0, 10, 6, 2);
  studyLamp.position.set(15.5, 2.35, 11);
  group.add(studyLamp);

  return { group, colliders, interactables, doors, items, frontDoor, car, materials: m, textures };
}
