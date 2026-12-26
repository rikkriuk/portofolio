import * as THREE from "three";
import {
  ROPE_LENGTH,
  type CharacterBannerTone,
  type CharacterPlacard,
  type CharacterRig,
  type SpringPad,
  type TetherRocket,
} from "./types";

function drawHazardStripeBand(
  ctx: CanvasRenderingContext2D,
  y: number,
  height: number,
  width: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y, width, height);
  ctx.clip();
  ctx.fillStyle = "#FFE066";
  ctx.fillRect(0, y, width, height);
  ctx.fillStyle = "#18181B";
  const stripeW = 28;
  for (let x = -height; x < width + height; x += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(x, y + height);
    ctx.lineTo(x + stripeW, y + height);
    ctx.lineTo(x + stripeW + height, y);
    ctx.lineTo(x + height, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fill: string,
  stroke = "#18181B"
) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI / 4) * i - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

function drawPlacardCanvas(
  canvas: HTMLCanvasElement,
  text: string,
  tone: CharacterBannerTone,
  header?: string
): void {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, W, H);
    const isAlert = tone === "alert";

    // Main vibrant panel background
    ctx.fillStyle = isAlert ? "#FF8787" : "#FAF7F2";
    ctx.fillRect(0, 0, W, H);

    // Subtle brutalist dot-grid texture across the sign
    ctx.fillStyle = isAlert
      ? "rgba(24, 24, 27, 0.14)"
      : "rgba(24, 24, 27, 0.08)";
    for (let gx = 40; gx < W - 20; gx += 32) {
      for (let gy = 56; gy < H - 40; gy += 32) {
        ctx.beginPath();
        ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (isAlert) {
      // Top & bottom hazard caution stripes
      drawHazardStripeBand(ctx, 18, 36, W);
      drawHazardStripeBand(ctx, H - 54, 36, W);
      ctx.fillStyle = "#18181B";
      ctx.fillRect(0, 54, W, 10);
      ctx.fillRect(0, H - 64, W, 10);

      // Small top pill badge
      ctx.fillStyle = "#18181B";
      ctx.fillRect(W / 2 - 120, 78, 240, 42);
      ctx.font = '800 23px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#FFE066";
      ctx.fillText(header || "! NOT FOUND !", W / 2, 100);

      // Corner sparkle accents
      drawFourPointStar(ctx, 94, 175, 22, 7, "#FFE066");
      drawFourPointStar(ctx, W - 94, 232, 20, 6, "#FAF7F2");

      // Giant bold 404 typography
      ctx.font = '900 186px "JetBrains Mono", "Space Grotesk", monospace';
      ctx.fillStyle = "#18181B";
      ctx.fillText(text, W / 2 + 12, 232 + 12);
      ctx.lineWidth = 24;
      ctx.strokeStyle = "#18181B";
      ctx.lineJoin = "round";
      ctx.strokeText(text, W / 2, 232);
      ctx.fillStyle = "#FAF7F2";
      ctx.fillText(text, W / 2, 232);
    } else {
      // Clean Neo-Brutalist palette aligned with Hero: paper cream + ink black + indigo + yellow accent
      ctx.fillStyle = "#18181B";
      ctx.fillRect(18, 18, W - 36, 56);

      ctx.fillStyle = "#FFE066";
      ctx.fillRect(18, H - 60, W - 36, 42);
      ctx.fillStyle = "#18181B";
      ctx.fillRect(18, H - 70, W - 36, 10);

      // Header text
      ctx.font = '800 25px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#FFE066";
      ctx.fillText(header || "★  SELAMAT DATANG  ★", W / 2, 47);

      // Minimal Neo-Brutalist sparkle accents
      drawFourPointStar(ctx, 96, 168, 22, 7, "#FFE066");
      drawFourPointStar(ctx, W - 96, 232, 20, 6, "#4F46E5");

      // Giant crisp bold typography matching Hero role accent
      ctx.font = '900 176px "Space Grotesk", system-ui, sans-serif';
      ctx.fillStyle = "#18181B";
      ctx.fillText(text, W / 2 + 10, 206 + 10);
      ctx.lineWidth = 10;
      ctx.strokeStyle = "#18181B";
      ctx.lineJoin = "round";
      ctx.strokeText(text, W / 2, 206);
      ctx.fillStyle = "#4F46E5";
      ctx.fillText(text, W / 2, 206);

      // Bottom tagline
      ctx.font = '800 21px "JetBrains Mono", monospace';
      ctx.fillStyle = "#18181B";
      ctx.fillText("RIKKRIUK.DEV", W / 2, H - 38);
    }

    // Thick outer poster border
    ctx.strokeStyle = "#18181B";
    ctx.lineWidth = 22;
    ctx.strokeRect(11, 11, W - 22, H - 22);

    // 4 Neo-Brutalist corner studs
    const stud = 14;
    const studs: Array<[number, number]> = [
      [30, 30],
      [W - 30 - stud, 30],
      [30, H - 30 - stud],
      [W - 30 - stud, H - 30 - stud],
    ];
    for (const [sx, sy] of studs) {
      ctx.fillStyle = "#FAF7F2";
      ctx.fillRect(sx, sy, stud, stud);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#18181B";
      ctx.strokeRect(sx, sy, stud, stud);
    }
  }
}

function buildPlacardBanner(
  text: string,
  tone: CharacterBannerTone,
  header?: string
): CharacterPlacard {
  const group = new THREE.Group();
  group.position.set(0, -7.6, 1.8);

  // Taller sturdy wooden pole
  const poleGeo = new THREE.CylinderGeometry(1.75, 1.75, 62, 12);
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x7c4a27,
    roughness: 0.7,
    metalness: 0.06,
  });
  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.position.set(0, 23, 0);
  group.add(pole);

  // Side extension brace (shown only when Home desktop offsets the board right of Hero badges)
  const sideBraceGeo = new THREE.BoxGeometry(58, 3.8, 2.8);
  const sideBrace = new THREE.Mesh(sideBraceGeo, poleMat);
  sideBrace.position.set(28, 24, -2.5);
  sideBrace.rotation.z = 0.08;
  sideBrace.visible = false;
  group.add(sideBrace);

  // Decorative wooden cross-support behind the big board
  const crossGeo = new THREE.BoxGeometry(58, 3.6, 2.4);
  const crossBar = new THREE.Mesh(crossGeo, poleMat);
  crossBar.position.set(16, 48, -2.6);

  // Glossy yellow top finial ball
  const finialGeo = new THREE.SphereGeometry(3.2, 12, 12);
  const finialMat = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    roughness: 0.3,
    metalness: 0.14,
  });
  const finial = new THREE.Mesh(finialGeo, finialMat);
  finial.position.set(0, 74, 0);
  group.add(finial);

  // Board group so desktop Home intro can shift the sign cleanly right without overlapping Hero badges
  const boardGroup = new THREE.Group();
  boardGroup.add(crossBar);
  group.add(boardGroup);

  // Bigger offset 3D Neo-Brutalist hard shadow slab
  const shadowGeo = new THREE.BoxGeometry(84, 45, 2.2);
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x18181b });
  const signShadow = new THREE.Mesh(shadowGeo, shadowMat);
  signShadow.position.set(19.2, 47.2, -2.2);
  boardGroup.add(signShadow);

  // Outer thick 3D frame board
  const frameGeo = new THREE.BoxGeometry(84.5, 45.5, 3.8);
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.55,
    metalness: 0.08,
  });
  const frame = new THREE.Mesh(frameGeo, frameMat);
  frame.position.set(16, 50.5, 0);
  boardGroup.add(frame);

  // Crisp double-sided textured faces
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 400;
  let currentTone = tone;
  drawPlacardCanvas(canvas, text, tone, header);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  const faceGeo = new THREE.PlaneGeometry(78.5, 40.5);
  const faceMat = new THREE.MeshBasicMaterial({ map: texture });

  const frontFace = new THREE.Mesh(faceGeo, faceMat);
  frontFace.position.set(16, 50.5, 2.02);
  const backFace = new THREE.Mesh(faceGeo, faceMat);
  backFace.position.set(16, 50.5, -2.02);
  backFace.rotation.y = Math.PI;
  boardGroup.add(frontFace, backFace);

  const setSideLayout = (enabled: boolean) => {
    sideBrace.visible = false;
    if (enabled) {
      // Extend the pole straight up on desktop (>= 920px) so the board clears "CIANJUR, INDONESIA"
      boardGroup.scale.set(1, 1, 1);
      boardGroup.position.set(0, 44, 0);
      pole.scale.set(1, 106 / 62, 1);
      pole.position.set(0, 45, 0);
      finial.scale.set(1, 1, 1);
      finial.position.set(0, 118, 0);
    } else {
      // Scale placard down slightly on mobile (< 920px) so it clears the hero card { } badge
      boardGroup.scale.set(0.76, 0.76, 1);
      boardGroup.position.set(0, 0, 0);
      pole.scale.set(1, 48 / 62, 1);
      pole.position.set(0, 16, 0);
      finial.scale.set(0.85, 0.85, 0.85);
      finial.position.set(0, 56.5, 0);
    }
  };

  const updateContent = (
    nextText: string,
    nextHeader?: string,
    nextTone?: CharacterBannerTone
  ) => {
    currentTone = nextTone ?? currentTone;
    drawPlacardCanvas(canvas, nextText, currentTone, nextHeader);
    texture.needsUpdate = true;
  };

  const applyTheme = (dark: boolean) => {
    if (dark) {
      poleMat.color.setHex(0xb88454);
      shadowMat.color.setHex(0x0b0c10);
      frameMat.color.setHex(0xedeae2);
      frameMat.emissive.setHex(0x2a2e39);
      frameMat.emissiveIntensity = 0.28;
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
    sideBraceGeo.dispose();
    crossGeo.dispose();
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

  return { group, texture, updateContent, setSideLayout, applyTheme, dispose };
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

export function buildCharacterRig(options?: {
  bannerText?: string;
  bannerHeader?: string;
  bannerTone?: CharacterBannerTone;
}): CharacterRig {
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
    ? buildPlacardBanner(
        options.bannerText,
        options.bannerTone ?? "greet",
        options.bannerHeader
      )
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
