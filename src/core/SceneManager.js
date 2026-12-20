import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { clamp, lerpHexColor } from '../utils/MathUtils.js';

export class SceneManager {
  constructor(canvas, quality = 'high') {
    this.canvas = canvas;
    this.quality = quality;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05060b);
    this.scene.fog = new THREE.FogExp2(0x080b18, 0.0068);

    this.camera = new THREE.PerspectiveCamera(
      62,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.2,
      460
    );
    this.camera.position.set(0, 4.2, 10.2);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: quality !== 'low',
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.composer = null;
    this.bloomPass = null;

    this.setupLights();
    this.setupSkyDome();
    this.setQuality(quality);

    this._onResize = this.resize.bind(this);
    window.addEventListener('resize', this._onResize);
  }

  setupLights() {
    this.hemiLight = new THREE.HemisphereLight(0x3a6cff, 0x160a28, 1.35);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xaad8ff, 1.35);
    this.dirLight.position.set(16, 28, 18);
    this.scene.add(this.dirLight);

    this.rimLight = new THREE.DirectionalLight(0xff2e93, 0.85);
    this.rimLight.position.set(-18, 14, -20);
    this.scene.add(this.rimLight);

    // Local neon chase point light following player car
    this.playerGlowLight = new THREE.PointLight(0x00e5ff, 3.2, 18, 1.6);
    this.playerGlowLight.position.set(0, 2.2, 1.8);
    this.scene.add(this.playerGlowLight);
  }

  setupSkyDome() {
    // Stylized synthwave horizon gradient + glowing digital moon/core sun
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#04050c');
    grad.addColorStop(0.35, '#0b1028');
    grad.addColorStop(0.49, '#2b1256');
    grad.addColorStop(0.55, '#68196b');
    grad.addColorStop(0.62, '#0a0e20');
    grad.addColorStop(1.0, '#05060b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Faint horizon cyber-stars
    ctx.fillStyle = 'rgba(200,235,255,0.65)';
    for (let i = 0; i < 160; i++) {
      const sx = Math.random() * 512;
      const sy = Math.random() * 210;
      const sz = Math.random() < 0.15 ? 2 : 1;
      ctx.fillRect(sx, sy, sz, sz);
    }

    this.skyTexture = new THREE.CanvasTexture(canvas);
    this.skyTexture.colorSpace = THREE.SRGBColorSpace;
    const skyGeo = new THREE.SphereGeometry(380, 24, 16);
    this.skyMat = new THREE.MeshBasicMaterial({
      map: this.skyTexture,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    this.skyDome = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(this.skyDome);

    // Giant glowing synthwave city core sun/disc far on the horizon
    const sunCanvas = document.createElement('canvas');
    sunCanvas.width = 256;
    sunCanvas.height = 256;
    const sCtx = sunCanvas.getContext('2d');
    const sg = sCtx.createLinearGradient(0, 16, 0, 240);
    sg.addColorStop(0, '#00e5ff');
    sg.addColorStop(0.45, '#9d4edd');
    sg.addColorStop(1, '#ff2e93');
    sCtx.fillStyle = sg;
    sCtx.beginPath();
    sCtx.arc(128, 128, 112, 0, Math.PI * 2);
    sCtx.fill();
    // Classic retro scanline stripes cutting lower half
    sCtx.globalCompositeOperation = 'destination-out';
    for (let y = 132; y < 245; y += 14) {
      sCtx.fillRect(0, y, 256, (y - 120) * 0.06 + 2);
    }
    this.sunTex = new THREE.CanvasTexture(sunCanvas);
    this.sunTex.colorSpace = THREE.SRGBColorSpace;
    this.horizonSun = new THREE.Mesh(
      new THREE.PlaneGeometry(88, 88),
      new THREE.MeshBasicMaterial({
        map: this.sunTex,
        transparent: true,
        opacity: 0.42,
        fog: false,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.horizonSun.position.set(0, 34, -290);
    this.scene.add(this.horizonSun);
  }

  setQuality(quality = 'high') {
    this.quality = quality;
    const dpr = Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : quality === 'medium' ? 1.5 : 1);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);

    if (quality === 'high') {
      try {
        if (!this.composer) {
          this.composer = new EffectComposer(this.renderer);
          const renderPass = new RenderPass(this.scene, this.camera);
          this.composer.addPass(renderPass);
          this.bloomPass = new UnrealBloomPass(
            new THREE.Vector2(window.innerWidth, window.innerHeight),
            0.38, // subtle premium neon bloom
            0.32,
            0.72
          );
          this.composer.addPass(this.bloomPass);
        }
        this.composer.setSize(window.innerWidth, window.innerHeight);
        this.bloomPass.setSize(window.innerWidth, window.innerHeight);
        this.composer.setPixelRatio(dpr);
      } catch {
        this.composer = null;
      }
    } else {
      this.composer = null;
    }

    this.resize();
  }

  applyZoneAtmosphere(zone, blendFactor = 1.0) {
    const t = clamp(blendFactor, 0, 1);
    this.scene.fog.color.setHex(lerpHexColor(this.scene.fog.color.getHex(), zone.fogColor, t));
    this.scene.fog.density = zone.fogDensity;
    this.scene.background.setHex(lerpHexColor(this.scene.background.getHex(), zone.bgColor, t));
    this.hemiLight.color.setHex(lerpHexColor(this.hemiLight.color.getHex(), zone.hemiColor, t));
    this.rimLight.color.setHex(lerpHexColor(this.rimLight.color.getHex(), zone.accentColor, t));
    this.horizonSun.material.color.setHex(lerpHexColor(this.horizonSun.material.color.getHex(), zone.accentColor, t));
  }

  resize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(w, h);
    }
  }

  render() {
    if (this.composer && this.quality === 'high') {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
  }
}
