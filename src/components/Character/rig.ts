import * as THREE from "three";
import {
  ROPE_LENGTH,
  type CharacterBannerTone,
  type RikiPlacard,
  type RikiRig,
  type SpringPad,
  type TetherRocket,
} from "./types";

function createPlacardTexture(
  text: string,
  tone: CharacterBannerTone
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const isAlert = tone === "alert";
    ctx.fillStyle = isAlert ? "#FFA8A8" : "#FFE066";
    ctx.fillRect(0, 0, 512, 256);

    if (isAlert) {
      ctx.fillStyle = "#FFE066";
      ctx.fillRect(0, 0, 512, 38);
      ctx.fillStyle = "#18181B";
      ctx.fillRect(0, 38, 512, 8);
    }

    ctx.strokeStyle = "#18181B";
    ctx.lineWidth = 18;
    ctx.strokeRect(14, 14, 484, 228);

    // Neo-Brutalist corner rivets
    ctx.fillStyle = "#18181B";
    const rivetSize = 10;
    const rivets: Array<[number, number]> = [
      [28, isAlert ? 54 : 28],
      [512 - 28 - rivetSize, isAlert ? 54 : 28],
      [28, 256 - 28 - rivetSize],
      [512 - 28 - rivetSize, 256 - 28 - rivetSize],
    ];
    for (const [rx, ry] of rivets) {
      ctx.fillRect(rx, ry, rivetSize, rivetSize);
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (isAlert) {
      ctx.font = '900 138px "JetBrains Mono", "Space Grotesk", monospace';
      ctx.fillStyle = "#18181B";
      ctx.fillText(text, 256 + 9, 142 + 9);
      ctx.lineWidth = 18;
      ctx.strokeStyle = "#18181B";
      ctx.lineJoin = "round";
      ctx.strokeText(text, 256, 142);
      ctx.fillStyle = "#FAF7F2";
      ctx.fillText(text, 256, 142);
    } else {
      ctx.font = '900 124px "Space Grotesk", system-ui, sans-serif';
      ctx.fillStyle = "#4F46E5";
      ctx.fillText(text, 252 + 13, 128 + 13);
      ctx.fillStyle = "#FAF7F2";
      ctx.fillText(text, 252 + 8, 128 + 8);
      ctx.fillStyle = "#18181B";
      ctx.fillText(text, 252, 128);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function buildPlacardBanner(
  text: string,
  tone: CharacterBannerTone
): RikiPlacard {
  const group = new THREE.Group();
  group.position.set(0, -7.6, 1.4);

  const poleGeo = new THREE.CylinderGeometry(1.25, 1.25, 38, 10);
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x7c4a27,
    roughness: 0.72,
    metalness: 0.06,
  });
  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.position.set(0, 11, 0);
  group.add(pole);

  const finialGeo = new THREE.SphereGeometry(2.2, 10, 10);
  const finialMat = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    roughness: 0.35,
    metalness: 0.1,
  });
  const finial = new THREE.Mesh(finialGeo, finialMat);
  finial.position.set(0, 41.5, 0);
  group.add(finial);

  const shadowGeo = new THREE.BoxGeometry(48, 24.5, 1.8);
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x18181b });
  const signShadow = new THREE.Mesh(shadowGeo, shadowMat);
  signShadow.position.set(7.5, 26.5, -1.5);
  group.add(signShadow);

  const frameGeo = new THREE.BoxGeometry(48.5, 25, 3.2);
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.55,
    metalness: 0.08,
  });
  const frame = new THREE.Mesh(frameGeo, frameMat);
  frame.position.set(5.5, 28.5, 0);
  group.add(frame);

  const texture = createPlacardTexture(text, tone);
  const faceGeo = new THREE.PlaneGeometry(45.5, 22);
  const faceMat = new THREE.MeshBasicMaterial({ map: texture });

  const frontFace = new THREE.Mesh(faceGeo, faceMat);
  frontFace.position.set(5.5, 28.5, 1.72);
  const backFace = new THREE.Mesh(faceGeo, faceMat);
  backFace.position.set(5.5, 28.5, -1.72);
  backFace.rotation.y = Math.PI;
  group.add(frontFace, backFace);

  const applyTheme = (dark: boolean) => {
    if (dark) {
      poleMat.color.setHex(0xb07d4f);
      shadowMat.color.setHex(0x0d0e12);
      frameMat.color.setHex(0xedeae2);
      frameMat.emissive.setHex(0x2a2e39);
      frameMat.emissiveIntensity = 0.25;
      finialMat.color.setHex(0xdfbe4c);
    } else {
      poleMat.color.setHex(0x7c4a27);
      shadowMat.color.setHex(0x18181b);
      frameMat.color.setHex(0x18181b);
      frameMat.emissive.setHex(0x000000);
      frameMat.emissiveIntensity = 0;
      finialMat.color.setHex(0xffe066);
    }
  };

  const dispose = () => {
    texture.dispose();
    poleGeo.dispose();
    poleMat.dispose();
    finialGeo.dispose();
    finialMat.dispose();
    shadowGeo.dispose();
    shadowMat.dispose();
    frameGeo.dispose();
    frameMat.dispose();
    faceGeo.dispose();
    faceMat.dispose();
  };

  return { group, texture, applyTheme, dispose };
}

function createShirtLogoTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 128, 128);
    ctx.font = '900 94px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#4F46E5";
    ctx.fillText("R", 69, 71);
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#18181B";
    ctx.strokeText("R", 63, 65);
    ctx.fillStyle = "#FFE066";
    ctx.fillText("R", 63, 65);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createPart(
  geometry: THREE.BufferGeometry,
  color: number,
  roughness = 0.55
): THREE.Mesh {
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.08,
  });
  return new THREE.Mesh(geometry, material);
}

export function buildMiniRiki(options?: {
  bannerText?: string;
  bannerTone?: CharacterBannerTone;
}): RikiRig {
  const root = new THREE.Group();

  const shadowGeo = new THREE.CircleGeometry(13, 24);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x18181b,
    transparent: true,
    opacity: 0.28,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.position.y = 0.5;
  root.add(shadow);

  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.55,
    metalness: 0.08,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0xfaf7f2,
    roughness: 0.4,
    metalness: 0.08,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    roughness: 0.35,
    metalness: 0.08,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0x14223d,
    roughness: 0.6,
    metalness: 0.08,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x20355c,
    roughness: 0.55,
    metalness: 0.08,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x151517,
    roughness: 0.75,
    metalness: 0.08,
  });

  const pelvis = new THREE.Group();
  pelvis.position.set(0, 18, 0);
  root.add(pelvis);

  const makeLeg = (xOffset: number) => {
    const thigh = new THREE.Group();
    thigh.position.set(xOffset, 0, 0);

    const upperLeg = new THREE.Mesh(new THREE.BoxGeometry(6.2, 8.5, 6.6), pantsMat);
    upperLeg.position.y = -4.25;
    thigh.add(upperLeg);

    const shin = new THREE.Group();
    shin.position.set(0, -8.5, 0);
    thigh.add(shin);

    const lowerLeg = new THREE.Mesh(new THREE.BoxGeometry(5.6, 5.5, 6.2), pantsMat);
    lowerLeg.position.y = -2.75;
    shin.add(lowerLeg);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.8, 9.2), shoeMat);
    shoe.position.set(0, -6.8, 1.2);
    shin.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(7, 1.6, 9.8), soleMat);
    sole.position.set(0, -8.8, 1.2);
    shin.add(sole);

    return { thigh, shin };
  };

  const leftLeg = makeLeg(-4.2);
  const rightLeg = makeLeg(4.2);
  pelvis.add(leftLeg.thigh, rightLeg.thigh);

  const torsoGroup = new THREE.Group();
  pelvis.add(torsoGroup);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(15.5, 18, 9.6), shirtMat);
  torso.position.y = 9.5;
  torsoGroup.add(torso);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(10, 2.4, 10.2), collarMat);
  collar.position.set(0, 17.8, 0.2);
  torsoGroup.add(collar);

  const shirtLogoTex = createShirtLogoTexture();
  const logoMat = new THREE.MeshBasicMaterial({
    map: shirtLogoTex,
    transparent: true,
    alphaTest: 0.15,
  });
  const frontLogo = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 10.5), logoMat);
  frontLogo.position.set(0, 9.6, 4.92);
  const backLogo = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 8.5), logoMat);
  backLogo.position.set(0, 9.8, -4.92);
  backLogo.rotation.y = Math.PI;
  torsoGroup.add(frontLogo, backLogo);

  const makeArm = (xOffset: number) => {
    const upperArm = new THREE.Group();
    upperArm.position.set(xOffset, 16.5, 0);

    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(5.2, 8.2, 5.6), shirtMat);
    sleeve.position.y = -4.1;
    upperArm.add(sleeve);

    const forearm = new THREE.Group();
    forearm.position.set(0, -8.2, 0);
    upperArm.add(forearm);

    const armSkin = createPart(new THREE.BoxGeometry(4.4, 6.8, 4.6), 0xedb993);
    armSkin.position.y = -3.4;
    forearm.add(armSkin);

    const hand = createPart(new THREE.BoxGeometry(4.8, 3.2, 4.8), 0xedb993);
    hand.position.y = -7.6;
    forearm.add(hand);

    return { upperArm, forearm };
  };

  const leftArm = makeArm(-10.8);
  const rightArm = makeArm(10.8);
  torsoGroup.add(leftArm.upperArm, rightArm.upperArm);

  const energyBlade = new THREE.Group();
  energyBlade.position.set(0, -8.2, 2);
  const hilt = createPart(new THREE.BoxGeometry(2.2, 2.2, 6), 0x18181b);
  const bladeCore = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.4, 26),
    new THREE.MeshBasicMaterial({ color: 0x4f46e5 })
  );
  bladeCore.position.z = 15;
  const bladeEdge = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 1.2, 27),
    new THREE.MeshBasicMaterial({ color: 0xa5d8ff })
  );
  bladeEdge.position.set(0, 0.9, 15.5);
  energyBlade.add(hilt, bladeCore, bladeEdge);
  energyBlade.visible = false;
  rightArm.forearm.add(energyBlade);

  const placard = options?.bannerText
    ? buildPlacardBanner(options.bannerText, options.bannerTone ?? "greet")
    : null;
  if (placard) {
    rightArm.forearm.add(placard.group);
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 19, 0);
  torsoGroup.add(headGroup);

  const head = createPart(new THREE.BoxGeometry(15.6, 15, 14.5), 0xedb993, 0.55);
  head.position.y = 7.8;
  headGroup.add(head);

  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(16.8, 5.2, 16), hairMat);
  hairTop.position.set(0, 15, -0.2);
  headGroup.add(hairTop);

  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(16.4, 9.6, 3.8), hairMat);
  hairBack.position.set(0, 9.8, -6);
  headGroup.add(hairBack);

  const hairBang = new THREE.Mesh(new THREE.BoxGeometry(11.6, 2.8, 2.4), hairMat);
  hairBang.position.set(1.4, 13.5, 7);
  hairBang.rotation.z = -0.12;
  headGroup.add(hairBang);

  const eyeGeo = new THREE.BoxGeometry(2.3, 2.7, 0.8);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x151517 });
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-3.3, 8.4, 7.4);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(3.3, 8.4, 7.4);
  headGroup.add(leftEye, rightEye);

  const smile = createPart(new THREE.BoxGeometry(4.6, 1.2, 0.8), 0x7c4632);
  smile.position.set(0, 4.4, 7.4);
  headGroup.add(smile);

  const dizzyGroup = new THREE.Group();
  dizzyGroup.position.set(0, 21.5, 0);
  const starColors = [0xffe066, 0x4f46e5, 0xa5d8ff];
  for (let i = 0; i < 3; i++) {
    const angle = (Math.PI * 2 * i) / 3;
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(2.3, 0),
      new THREE.MeshBasicMaterial({ color: starColors[i] })
    );
    star.position.set(Math.cos(angle) * 11, (i % 2) * 1.4, Math.sin(angle) * 11);
    dizzyGroup.add(star);
  }
  dizzyGroup.visible = false;
  headGroup.add(dizzyGroup);

  const applyTheme = (dark: boolean) => {
    placard?.applyTheme(dark);
    if (dark) {
      // Lift dark navy/black clothing to crisp cobalt blue & steel slate so Mini Riki stays vivid over dark backgrounds
      shirtMat.color.setHex(0x3b67b8);
      shirtMat.emissive.setHex(0x1b366b);
      shirtMat.emissiveIntensity = 0.36;

      collarMat.color.setHex(0x6392ea);
      collarMat.emissive.setHex(0x21407a);
      collarMat.emissiveIntensity = 0.28;

      pantsMat.color.setHex(0x4c5873);
      pantsMat.emissive.setHex(0x1b212e);
      pantsMat.emissiveIntensity = 0.25;

      hairMat.color.setHex(0x2d303c);
      hairMat.emissive.setHex(0x151720);
      hairMat.emissiveIntensity = 0.18;

      shoeMat.color.setHex(0xedeae2);
      soleMat.color.setHex(0xdfbe4c);
      shadowMat.color.setHex(0x0a0b0f);
      shadowMat.opacity = 0.44;
    } else {
      shirtMat.color.setHex(0x14223d);
      shirtMat.emissive.setHex(0x000000);
      shirtMat.emissiveIntensity = 0;

      collarMat.color.setHex(0x20355c);
      collarMat.emissive.setHex(0x000000);
      collarMat.emissiveIntensity = 0;

      pantsMat.color.setHex(0x18181b);
      pantsMat.emissive.setHex(0x000000);
      pantsMat.emissiveIntensity = 0;

      hairMat.color.setHex(0x151517);
      hairMat.emissive.setHex(0x000000);
      hairMat.emissiveIntensity = 0;

      shoeMat.color.setHex(0xfaf7f2);
      soleMat.color.setHex(0xffe066);
      shadowMat.color.setHex(0x18181b);
      shadowMat.opacity = 0.28;
    }
  };

  return {
    root,
    pelvis,
    torsoGroup,
    headGroup,
    leftUpperArm: leftArm.upperArm,
    leftForearm: leftArm.forearm,
    rightUpperArm: rightArm.upperArm,
    rightForearm: rightArm.forearm,
    leftThigh: leftLeg.thigh,
    leftShin: leftLeg.shin,
    rightThigh: rightLeg.thigh,
    rightShin: rightLeg.shin,
    leftEye,
    rightEye,
    dizzyGroup,
    shirtLogoTex,
    energyBlade,
    placard,
    shadow,
    applyTheme,
  };
}

export function buildTetherRocket(): TetherRocket {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xfaf7f2,
    roughness: 0.35,
    metalness: 0.08,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.5, 26, 12), bodyMat);
  body.position.y = 13;
  bodyGroup.add(body);

  const nose = createPart(new THREE.ConeGeometry(8.8, 12, 12), 0x4f46e5, 0.35);
  nose.position.y = 32;
  bodyGroup.add(nose);

  const bandMat = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    roughness: 0.4,
    metalness: 0.08,
  });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 9.6, 4.5, 12), bandMat);
  band.position.y = 18;
  bodyGroup.add(band);

  const porthole = createPart(new THREE.CylinderGeometry(3.5, 3.5, 2, 12), 0xa5d8ff, 0.25);
  porthole.rotation.x = Math.PI / 2;
  porthole.position.set(0, 14, 8.5);
  bodyGroup.add(porthole);

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.55,
    metalness: 0.08,
  });
  const finGeo = new THREE.BoxGeometry(3.5, 9, 10);
  const finL = new THREE.Mesh(finGeo, trimMat);
  finL.position.set(-10, 4, 0);
  finL.rotation.z = 0.28;
  const finR = new THREE.Mesh(finGeo, trimMat);
  finR.position.set(10, 4, 0);
  finR.rotation.z = -0.28;
  bodyGroup.add(finL, finR);

  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(5, 7, 4, 10), trimMat);
  nozzle.position.y = -2;
  bodyGroup.add(nozzle);

  const flameGeo = new THREE.ConeGeometry(5.8, 18, 10);
  flameGeo.rotateX(Math.PI);
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xffe066,
    transparent: true,
    opacity: 0.92,
  });
  const flame = new THREE.Mesh(flameGeo, flameMat);
  flame.position.y = -13;
  bodyGroup.add(flame);

  const ropePivot = new THREE.Group();
  ropePivot.position.set(0, -3, 0);
  const ropeGeo = new THREE.CylinderGeometry(1.8, 1.8, ROPE_LENGTH, 8);
  const ropeMat = new THREE.MeshBasicMaterial({ color: 0x18181b });
  const rope = new THREE.Mesh(ropeGeo, ropeMat);
  rope.position.y = -ROPE_LENGTH / 2;
  ropePivot.add(rope);

  const knot = createPart(new THREE.SphereGeometry(2.8, 8, 8), 0xffe066, 0.4);
  knot.position.y = -ROPE_LENGTH;
  ropePivot.add(knot);
  group.add(ropePivot);

  group.visible = false;
  return {
    group,
    bodyGroup,
    flame,
    ropePivot,
    rope,
    applyTheme: (dark: boolean) => {
      if (dark) {
        trimMat.color.setHex(0x4c5873);
        ropeMat.color.setHex(0xd4d0c5);
        bodyMat.color.setHex(0xedeae2);
        bandMat.color.setHex(0xdfbe4c);
      } else {
        trimMat.color.setHex(0x18181b);
        ropeMat.color.setHex(0x18181b);
        bodyMat.color.setHex(0xfaf7f2);
        bandMat.color.setHex(0xffe066);
      }
    },
  };
}

/** 3D Neo-Brutalist Coil Spring Pad ("Per Pegas") for long jumps across sections */
export function buildSpringPad(): SpringPad {
  const group = new THREE.Group();

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.55,
    metalness: 0.08,
  });
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(14, 15, 3, 14), metalMat);
  basePlate.position.y = 1.5;
  group.add(basePlate);

  const coilGroup = new THREE.Group();
  coilGroup.position.y = 3;
  group.add(coilGroup);

  const helixPts: THREE.Vector3[] = [];
  const turns = 3.5;
  const steps = 42;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * Math.PI * 2 * turns;
    const radius = 8.5;
    helixPts.push(
      new THREE.Vector3(Math.cos(angle) * radius, t * 16, Math.sin(angle) * radius)
    );
  }
  const curve = new THREE.CatmullRomCurve3(helixPts);
  const coilGeo = new THREE.TubeGeometry(curve, 48, 1.7, 8, false);
  const coilMesh = createPart(coilGeo, 0x4f46e5, 0.35);
  coilGroup.add(coilMesh);

  const topPadMat = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    roughness: 0.35,
    metalness: 0.08,
  });
  const topPad = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 13.5, 3.6, 14), topPadMat);
  topPad.position.y = 17.5;
  coilGroup.add(topPad);

  const topRim = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 1.2, 14), metalMat);
  topRim.position.y = 15.8;
  coilGroup.add(topRim);

  group.visible = false;
  return {
    group,
    coilGroup,
    applyTheme: (dark: boolean) => {
      if (dark) {
        metalMat.color.setHex(0x4c5873);
        topPadMat.color.setHex(0xdfbe4c);
      } else {
        metalMat.color.setHex(0x18181b);
        topPadMat.color.setHex(0xffe066);
      }
    },
  };
}
