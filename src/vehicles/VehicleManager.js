import * as THREE from 'three';
import { PAINT_FINISHES } from './VehicleData.js';
import {
  getContactShadowTexture,
  getGlowTexture,
  getUnderglowTexture,
} from '../utils/ProceduralTextures.js';

/**
 * Builds stylized low-poly-meets-AAA cyberpunk 3D vehicles
 * for Player (all 6 models), Traffic, and Police units.
 */
export class VehicleManager {
  constructor() {
    this.sharedWheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 16);
    this.sharedWheelGeo.rotateZ(Math.PI / 2);
    this.sharedRimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.3, 10);
    this.sharedRimGeo.rotateZ(Math.PI / 2);
    this.sharedShadowGeo = new THREE.PlaneGeometry(2.9, 5.8);
    this.sharedUnderglowGeo = new THREE.PlaneGeometry(3.2, 6.2);
    this.sharedGlowGeo = new THREE.PlaneGeometry(1.1, 1.1);
  }

  getFinishProps(finishId) {
    return PAINT_FINISHES.find((f) => f.id === finishId) || PAINT_FINISHES[0];
  }

  /**
   * Builds a customizable player vehicle from VehicleData definition
   */
  buildPlayerVehicle(vehicleDef, customization = {}) {
    const group = new THREE.Group();
    const bodyColor = customization.bodyColor || vehicleDef.defaultColor;
    const underglowColor = customization.underglowColor || vehicleDef.defaultUnderglow;
    const wheelColor = customization.wheelColor || vehicleDef.defaultWheel;
    const finish = this.getFinishProps(customization.paintFinish || vehicleDef.defaultFinish);

    const w = vehicleDef.dimensions.width;
    const l = vehicleDef.dimensions.length;
    const style = vehicleDef.bodyStyle || 'wedge';

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(bodyColor),
      metalness: finish.metalness,
      roughness: finish.roughness,
      clearcoat: finish.clearcoat,
      clearcoatRoughness: finish.roughness * 0.6,
    });

    const darkTrimMat = new THREE.MeshStandardMaterial({
      color: 0x0b0f1d,
      metalness: 0.65,
      roughness: 0.45,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x060914,
      metalness: 0.9,
      roughness: 0.08,
      emissive: 0x071a30,
      emissiveIntensity: 0.55,
    });

    const underglowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(underglowColor),
      map: getUnderglowTexture(),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const accentMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(underglowColor),
    });

    const wheelRimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(wheelColor),
      emissive: new THREE.Color(wheelColor),
      emissiveIntensity: 0.65,
      metalness: 0.85,
      roughness: 0.2,
    });

    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x10131a,
      roughness: 0.85,
      metalness: 0.1,
    });

    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2148 });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xe6fbff });
    const exhaustMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.95,
    });

    // Contact shadow & underglow planes
    const shadow = new THREE.Mesh(
      this.sharedShadowGeo,
      new THREE.MeshBasicMaterial({
        map: getContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.88,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    shadow.scale.set(w / 2.0, l / 4.5, 1);
    group.add(shadow);

    const underglow = new THREE.Mesh(this.sharedUnderglowGeo, underglowMat);
    underglow.rotation.x = -Math.PI / 2;
    underglow.position.y = 0.04;
    underglow.scale.set(w / 2.0, l / 4.5, 1);
    group.add(underglow);

    // Lower chassis & front splitter
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w, 0.36, l), darkTrimMat);
    chassis.position.set(0, 0.42, 0);
    group.add(chassis);

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.08, 0.55), darkTrimMat);
    splitter.position.set(0, 0.25, -l / 2 - 0.06);
    group.add(splitter);

    // Glowing side skirt neon strips
    const skirtGeo = new THREE.BoxGeometry(0.05, 0.06, l * 0.62);
    const leftSkirt = new THREE.Mesh(skirtGeo, accentMat);
    leftSkirt.position.set(-w / 2 - 0.02, 0.27, 0);
    const rightSkirt = leftSkirt.clone();
    rightSkirt.position.x = w / 2 + 0.02;
    group.add(leftSkirt, rightSkirt);

    // Main sculpted body (varies slightly by vehicle style)
    const bodyHeight = style === 'aero' || style === 'longtail' ? 0.36 : 0.42;
    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, bodyHeight, l - 0.16), bodyMat);
    mainBody.position.set(0, 0.64, 0.05);
    group.add(mainBody);

    // Sloped front hood
    const hood = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.86, 0.18, l * 0.38),
      bodyMat
    );
    hood.position.set(0, 0.72, -l * 0.26);
    hood.rotation.x = 0.14;
    group.add(hood);

    // Wide rear fenders / haunches
    const fenderWidth = style === 'gt' || style === 'apex' ? 0.36 : 0.26;
    const fenderGeo = new THREE.BoxGeometry(fenderWidth, 0.28, l * 0.42);
    const leftFender = new THREE.Mesh(fenderGeo, bodyMat);
    leftFender.position.set(-w / 2 + fenderWidth * 0.42, 0.76, l * 0.22);
    const rightFender = leftFender.clone();
    rightFender.position.x = w / 2 - fenderWidth * 0.42;
    group.add(leftFender, rightFender);

    // Cabin / Canopy
    const cabinW = style === 'apex' ? w * 0.72 : w * 0.68;
    const cabinL = style === 'longtail' ? l * 0.42 : l * 0.46;
    const cabinH = style === 'aero' ? 0.4 : 0.46;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(cabinW, cabinH, cabinL), glassMat);
    cabin.position.set(0, 0.96, style === 'longtail' ? -0.15 : 0.08);
    group.add(cabin);

    // Roof shell cap
    const roofCap = new THREE.Mesh(
      new THREE.BoxGeometry(cabinW * 0.92, 0.08, cabinL * 0.62),
      bodyMat
    );
    roofCap.position.set(0, 0.96 + cabinH / 2 + 0.02, style === 'longtail' ? -0.12 : 0.12);
    group.add(roofCap);

    // Accent light spine on roof / rear deck
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, l * 0.32), accentMat);
    spine.position.set(0, 1.0, l * 0.25);
    group.add(spine);

    // Rear diffuser
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.22, 0.25), darkTrimMat);
    diffuser.position.set(0, 0.34, l / 2 - 0.05);
    group.add(diffuser);

    // Distinct spoilers per style
    if (style === 'wedge') {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.07, 0.38), bodyMat);
      wing.position.set(0, 1.06, l / 2 - 0.26);
      const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.2), darkTrimMat);
      strutL.position.set(-w * 0.28, 0.92, l / 2 - 0.24);
      const strutR = strutL.clone();
      strutR.position.x = w * 0.28;
      group.add(wing, strutL, strutR);
    } else if (style === 'gt' || style === 'fury') {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.08, 0.44), bodyMat);
      wing.position.set(0, 1.18, l / 2 - 0.2);
      wing.rotation.x = 0.12;
      const plateL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.48), accentMat);
      plateL.position.set(-(w + 0.14) / 2, 1.12, l / 2 - 0.22);
      const plateR = plateL.clone();
      plateR.position.x = (w + 0.14) / 2;
      const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.22), darkTrimMat);
      strutL.position.set(-w * 0.32, 0.96, l / 2 - 0.2);
      const strutR = strutL.clone();
      strutR.position.x = w * 0.32;
      group.add(wing, plateL, plateR, strutL, strutR);
      if (style === 'fury') {
        const shark = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 0.95), bodyMat);
        shark.position.set(0, 1.14, l * 0.22);
        group.add(shark);
      }
    } else if (style === 'aero' || style === 'apex') {
      const wingTop = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.07, 0.46), darkTrimMat);
      wingTop.position.set(0, 1.24, l / 2 - 0.22);
      const wingLow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.95, 0.06, 0.32), accentMat);
      wingLow.position.set(0, 1.02, l / 2 - 0.32);
      const endL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.56), accentMat);
      endL.position.set(-(w + 0.22) / 2, 1.1, l / 2 - 0.24);
      const endR = endL.clone();
      endR.position.x = (w + 0.22) / 2;
      group.add(wingTop, wingLow, endL, endR);
      if (style === 'apex') {
        // Side aero blades
        const bladeGeo = new THREE.BoxGeometry(0.08, 0.14, l * 0.5);
        const bl = new THREE.Mesh(bladeGeo, accentMat);
        bl.position.set(-w / 2 - 0.1, 0.56, 0.3);
        const br = bl.clone();
        br.position.x = w / 2 + 0.1;
        group.add(bl, br);
      }
    } else if (style === 'longtail') {
      const tailDeck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.22, 0.82), bodyMat);
      tailDeck.position.set(0, 0.78, l * 0.42);
      tailDeck.rotation.x = -0.1;
      const finL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 1.1), accentMat);
      finL.position.set(-w * 0.42, 0.98, l * 0.32);
      const finR = finL.clone();
      finR.position.x = w * 0.42;
      group.add(tailDeck, finL, finR);
    }

    // Full-width cyberpunk tail light bar
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.1, 0.08), tailMat);
    tailBar.position.set(0, 0.68, l / 2 - 0.05);
    group.add(tailBar);

    const tailGlowMat = new THREE.MeshBasicMaterial({
      color: 0xff2148,
      map: getGlowTexture(),
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tailGlowL = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.65), tailGlowMat);
    tailGlowL.position.set(-w * 0.3, 0.68, l / 2 + 0.02);
    const tailGlowR = tailGlowL.clone();
    tailGlowR.position.x = w * 0.3;
    group.add(tailGlowL, tailGlowR);

    // Front headlights + road light beams
    const headGeo = new THREE.BoxGeometry(w * 0.28, 0.08, 0.08);
    const headL = new THREE.Mesh(headGeo, headMat);
    headL.position.set(-w * 0.3, 0.6, -l / 2 + 0.06);
    const headR = headL.clone();
    headR.position.x = w * 0.3;
    group.add(headL, headR);

    const beamGeo = new THREE.PlaneGeometry(1.4, 8.5);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x8beeff,
      map: getUnderglowTexture(),
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beamL = new THREE.Mesh(beamGeo, beamMat);
    beamL.rotation.x = -Math.PI / 2;
    beamL.position.set(-w * 0.3, 0.06, -l / 2 - 4.2);
    const beamR = beamL.clone();
    beamR.position.x = w * 0.3;
    group.add(beamL, beamR);

    // Exhaust flames (scaled during nitro!)
    const exhaustGroup = new THREE.Group();
    const flameGeo = new THREE.ConeGeometry(0.16, 1.35, 10);
    flameGeo.rotateX(Math.PI / 2);
    const exhaustOffsets = style === 'apex' ? [-0.46, 0, 0.46] : [-0.42, 0.42];
    const flames = [];
    for (const ex of exhaustOffsets) {
      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.12, 0.2, 10),
        darkTrimMat
      );
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ex, 0.36, l / 2 + 0.02);
      group.add(pipe);

      const flame = new THREE.Mesh(flameGeo, exhaustMat);
      flame.position.set(ex, 0.36, l / 2 + 0.65);
      flame.visible = false;
      exhaustGroup.add(flame);
      flames.push(flame);
    }
    group.add(exhaustGroup);

    // Wheels
    const wheels = [];
    const wheelPositions = [
      [-w / 2 - 0.02, 0.36, -l * 0.31],
      [w / 2 + 0.02, 0.36, -l * 0.31],
      [-w / 2 - 0.02, 0.36, l * 0.3],
      [w / 2 + 0.02, 0.36, l * 0.3],
    ];
    for (const [wx, wy, wz] of wheelPositions) {
      const wheelPivot = new THREE.Group();
      wheelPivot.position.set(wx, wy, wz);
      const tire = new THREE.Mesh(this.sharedWheelGeo, tireMat);
      const rim = new THREE.Mesh(this.sharedRimGeo, wheelRimMat);
      wheelPivot.add(tire, rim);
      group.add(wheelPivot);
      wheels.push(wheelPivot);
    }

    // Shield bubble mesh (hidden by default)
    const shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(Math.max(w, l) * 0.56, 20, 14),
      new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.18,
        wireframe: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    shieldMesh.scale.set(0.75, 0.55, 1.08);
    shieldMesh.position.y = 0.72;
    shieldMesh.visible = false;
    group.add(shieldMesh);

    group.userData = {
      wheels,
      flames,
      shieldMesh,
      bodyMat,
      underglowMat,
      accentMat,
      wheelRimMat,
      exhaustMat,
      tailMat,
      dimensions: vehicleDef.dimensions,
    };

    return group;
  }

  applyCustomization(mesh, customization = {}) {
    if (!mesh || !mesh.userData) return;
    const u = mesh.userData;
    if (customization.bodyColor) {
      u.bodyMat.color.set(customization.bodyColor);
    }
    if (customization.underglowColor) {
      u.underglowMat.color.set(customization.underglowColor);
      u.accentMat.color.set(customization.underglowColor);
    }
    if (customization.wheelColor) {
      u.wheelRimMat.color.set(customization.wheelColor);
      u.wheelRimMat.emissive.set(customization.wheelColor);
    }
    if (customization.paintFinish) {
      const f = this.getFinishProps(customization.paintFinish);
      u.bodyMat.metalness = f.metalness;
      u.bodyMat.roughness = f.roughness;
      u.bodyMat.clearcoat = f.clearcoat;
    }
  }

  /**
   * Builds a procedural civilian traffic vehicle
   */
  buildTrafficVehicle(type = 'sedan') {
    const group = new THREE.Group();
    const specs = {
      sedan: { w: 1.9, h: 1.25, l: 4.3, colors: [0x2c3650, 0x3b425c, 0x223843, 0x4a344c] },
      truck: { w: 2.35, h: 2.65, l: 7.4, colors: [0x333a4a, 0x3d312e, 0x29323d] },
      sports: { w: 1.98, h: 1.05, l: 4.4, colors: [0x0088aa, 0x9933cc, 0xcc2255, 0xdd7700] },
      van: { w: 2.1, h: 1.95, l: 5.2, colors: [0x323b4f, 0x2d4048, 0x423a46] },
      taxi: { w: 1.92, h: 1.32, l: 4.35, colors: [0xd99b00] },
    };
    const s = specs[type] || specs.sedan;
    const color = s.colors[Math.floor(Math.random() * s.colors.length)];

    const bodyMat = new THREE.MeshStandardMaterial({
      color,
      metalness: type === 'sports' ? 0.72 : 0.4,
      roughness: type === 'sports' ? 0.25 : 0.55,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0b0d14, roughness: 0.7 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x081322, metalness: 0.85, roughness: 0.15 });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2846 });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff5d6 });

    // Ground contact shadow
    const shadow = new THREE.Mesh(
      this.sharedShadowGeo,
      new THREE.MeshBasicMaterial({
        map: getContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.78,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    shadow.scale.set(s.w / 1.9, s.l / 4.4, 1);
    group.add(shadow);

    if (type === 'truck') {
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h - 0.5, s.l * 0.72), bodyMat);
      cargo.position.set(0, (s.h - 0.5) / 2 + 0.48, s.l * 0.12);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(s.w * 0.92, 1.55, s.l * 0.26), darkMat);
      cab.position.set(0, 1.15, -s.l * 0.36);
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(s.w + 0.04, 0.12, s.l * 0.7),
        new THREE.MeshBasicMaterial({ color: 0xffaa2b })
      );
      stripe.position.set(0, 1.0, s.l * 0.12);
      group.add(cargo, cab, stripe);
    } else if (type === 'van') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h - 0.35, s.l), bodyMat);
      body.position.set(0, (s.h - 0.35) / 2 + 0.35, 0);
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(s.w * 0.88, 0.65, 0.1), glassMat);
      windshield.position.set(0, 1.25, -s.l / 2 + 0.05);
      const neonBand = new THREE.Mesh(
        new THREE.BoxGeometry(s.w + 0.03, 0.07, s.l * 0.75),
        new THREE.MeshBasicMaterial({ color: 0x00e5ff })
      );
      neonBand.position.set(0, 0.78, 0.1);
      group.add(body, windshield, neonBand);
    } else {
      const lower = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.52, s.l), bodyMat);
      lower.position.set(0, 0.52, 0);
      const cab = new THREE.Mesh(
        new THREE.BoxGeometry(s.w * 0.82, type === 'sports' ? 0.38 : 0.5, s.l * 0.52),
        glassMat
      );
      cab.position.set(0, 0.94, 0.1);
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(s.w * 0.78, 0.08, s.l * 0.42),
        bodyMat
      );
      roof.position.set(0, type === 'sports' ? 1.13 : 1.2, 0.1);
      group.add(lower, cab, roof);

      if (type === 'taxi') {
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 0.18, 0.25),
          new THREE.MeshBasicMaterial({ color: 0x00e5ff })
        );
        sign.position.set(0, 1.32, 0.05);
        group.add(sign);
      }
    }

    // Tail lights (facing player since traffic drives along -Z)
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(s.w * 0.82, 0.11, 0.08), tailMat);
    tailBar.position.set(0, 0.62, s.l / 2 + 0.02);
    const headBar = new THREE.Mesh(new THREE.BoxGeometry(s.w * 0.76, 0.1, 0.08), headMat);
    headBar.position.set(0, 0.58, -s.l / 2 - 0.02);
    group.add(tailBar, headBar);

    // Simple wheels
    const wheelOffsets = [
      [-s.w / 2, 0.34, -s.l * 0.32],
      [s.w / 2, 0.34, -s.l * 0.32],
      [-s.w / 2, 0.34, s.l * 0.32],
      [s.w / 2, 0.34, s.l * 0.32],
    ];
    for (const [wx, wy, wz] of wheelOffsets) {
      const tire = new THREE.Mesh(this.sharedWheelGeo, darkMat);
      tire.position.set(wx, wy, wz);
      group.add(tire);
    }

    group.userData = {
      type,
      halfWidth: s.w * 0.5,
      halfDepth: s.l * 0.5,
      bodyMat,
    };
    return group;
  }

  /**
   * Builds Police Interceptor or Elite Hunter unit
   */
  buildPoliceVehicle(isElite = false) {
    const group = new THREE.Group();
    const w = isElite ? 2.18 : 2.02;
    const l = isElite ? 4.85 : 4.55;

    const bodyMat = new THREE.MeshStandardMaterial({
      color: isElite ? 0x100814 : 0x0d1222,
      metalness: 0.78,
      roughness: 0.25,
    });
    const whiteMat = new THREE.MeshStandardMaterial({
      color: isElite ? 0xff2448 : 0xdbe6ff,
      metalness: 0.5,
      roughness: 0.3,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x050912,
      metalness: 0.9,
      roughness: 0.1,
    });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xff2040 });
    const blueMat = new THREE.MeshBasicMaterial({ color: 0x00c8ff });

    // Ground shadow
    const shadow = new THREE.Mesh(
      this.sharedShadowGeo,
      new THREE.MeshBasicMaterial({
        map: getContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    group.add(shadow);

    // Body
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w, 0.45, l), bodyMat);
    chassis.position.set(0, 0.52, 0);
    const roofBand = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.14, l * 0.36), whiteMat);
    roofBand.position.set(0, 1.18, 0.08);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.42, l * 0.48), glassMat);
    cab.position.set(0, 0.94, 0.08);
    const doorStripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, 0.18, l * 0.36), whiteMat);
    doorStripe.position.set(0, 0.58, 0.02);
    const ramBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.32, 0.25), whiteMat);
    ramBar.position.set(0, 0.45, -l / 2 - 0.1);
    group.add(chassis, cab, roofBand, doorStripe, ramBar);

    if (isElite) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.08, 0.42), whiteMat);
      wing.position.set(0, 1.15, l / 2 - 0.22);
      group.add(wing);
    }

    // Flashing lightbar
    const lightRed = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.28), redMat);
    lightRed.position.set(-0.34, 1.32, 0.02);
    const lightBlue = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.28), blueMat);
    lightBlue.position.set(0.34, 1.32, 0.02);
    group.add(lightRed, lightBlue);

    // Glow sprites for dramatic police beacon aura
    const glowRed = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.6),
      new THREE.MeshBasicMaterial({
        color: 0xff2040,
        map: getGlowTexture(),
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glowRed.position.set(-0.45, 1.36, 0.02);
    const glowBlue = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.6),
      new THREE.MeshBasicMaterial({
        color: 0x00d5ff,
        map: getGlowTexture(),
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glowBlue.position.set(0.45, 1.36, 0.02);
    group.add(glowRed, glowBlue);

    // Ground light reflection under siren
    const groundSiren = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, 6.2),
      new THREE.MeshBasicMaterial({
        color: 0xff2040,
        map: getUnderglowTexture(),
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    groundSiren.rotation.x = -Math.PI / 2;
    groundSiren.position.y = 0.04;
    group.add(groundSiren);

    // Tail lights & Headlights
    const headL = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.1, 0.08), blueMat);
    headL.position.set(-w * 0.3, 0.56, -l / 2 - 0.02);
    const headR = headL.clone();
    headR.position.x = w * 0.3;
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.85, 0.1, 0.08), redMat);
    tailBar.position.set(0, 0.62, l / 2 + 0.02);
    group.add(headL, headR, tailBar);

    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f1219, roughness: 0.85 });
    for (const [wx, wy, wz] of [
      [-w / 2, 0.34, -l * 0.32],
      [w / 2, 0.34, -l * 0.32],
      [-w / 2, 0.34, l * 0.32],
      [w / 2, 0.34, l * 0.32],
    ]) {
      const tire = new THREE.Mesh(this.sharedWheelGeo, tireMat);
      tire.position.set(wx, wy, wz);
      group.add(tire);
    }

    group.userData = {
      isElite,
      halfWidth: w * 0.5,
      halfDepth: l * 0.5,
      redMat,
      blueMat,
      glowRed,
      glowBlue,
      groundSiren,
    };
    return group;
  }

  /**
   * Builds Surveillance Drone Unit
   */
  buildDrone() {
    const group = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({
      color: 0x151929,
      metalness: 0.8,
      roughness: 0.25,
    });
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff304f });

    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), hullMat);
    body.scale.set(1.2, 0.55, 1.3);
    group.add(body);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.06, 8, 24), ringMat);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), eyeMat);
    eye.position.set(0, -0.18, 0.88);
    group.add(eye);

    // Sweeping scan laser cone pointing downward onto asphalt
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xff304f,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.85, 6.2, 14, 1, true), beamMat);
    beam.position.set(0, -3.2, 0);
    group.add(beam);

    group.userData = { ring, ringMat, eyeMat, beam, beamMat };
    return group;
  }
}
