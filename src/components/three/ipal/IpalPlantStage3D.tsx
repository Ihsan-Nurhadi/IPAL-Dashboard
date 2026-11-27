import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCw, Tag } from 'lucide-react';
import * as THREE from 'three';
import { IpalUnitId } from '../../../types/ipal';
import { IPAL_UNITS, getUnitMeta } from '../../../data/mockIpalData';
import { translations } from '../../../i18n/translations';
import { Language, ThemeMode } from '../../../types/sparing';
import { createIpalPlantSite } from './plantSite';
import { createIpalPlantUnits } from './plantUnits';

interface IpalPlantStage3DProps {
  lang: Language;
  theme: ThemeMode;
  selectedUnit: IpalUnitId;
  onSelectUnit: (unit: IpalUnitId) => void;
}

const CAMERA_PRESETS: Record<
  IpalUnitId,
  { t: [number, number, number]; th: number; ph: number; d: number }
> = {
  all: { t: [0.5, 1.0, 0.0], th: -0.68, ph: 0.96, d: 34.0 },
  inlet: { t: [-11.4, 0.9, 11.2], th: -0.5, ph: 1.05, d: 10.5 },
  equalization: { t: [3.2, 2.0, -9.8], th: -0.6, ph: 1.0, d: 13.5 },
  chemical: { t: [10.2, 1.2, 2.8], th: 0.5, ph: 1.05, d: 11.0 },
  aeration_1: { t: [-7.4, 1.4, -7.2], th: -0.55, ph: 0.98, d: 14.5 },
  aeration_2: { t: [3.8, 1.4, 7.6], th: -0.45, ph: 0.98, d: 14.5 },
  clarifier_1: { t: [-1.8, 1.2, -9.2], th: -0.4, ph: 0.95, d: 12.5 },
  clarifier_2: { t: [9.6, 1.2, -1.2], th: 0.55, ph: 0.95, d: 12.5 },
  sludge: { t: [9.4, 1.8, -7.2], th: 0.45, ph: 1.02, d: 12.0 },
  control_building: { t: [-1.6, 1.6, 0.2], th: -0.45, ph: 1.1, d: 16.5 },
  sparing_outlet: { t: [14.5, 1.0, 4.6], th: 0.72, ph: 1.08, d: 11.5 },
};

const HOTSPOT_COORDS: Record<Exclude<IpalUnitId, 'all'>, [number, number, number]> = {
  inlet: [-11.4, 2.1, 11.2],
  equalization: [3.2, 4.4, -9.8],
  chemical: [10.5, 2.7, 2.7],
  aeration_1: [-7.4, 3.0, -7.2],
  aeration_2: [3.8, 3.0, 7.6],
  clarifier_1: [-1.8, 2.6, -9.2],
  clarifier_2: [9.6, 2.6, -1.2],
  sludge: [9.4, 3.9, -7.2],
  control_building: [-1.6, 4.0, 0.2],
  sparing_outlet: [14.2, 3.2, 3.8],
};

export const IpalPlantStage3D: React.FC<IpalPlantStage3DProps> = ({
  lang,
  theme,
  selectedUnit,
  onSelectUnit,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hsElsRef = useRef<Record<string, HTMLButtonElement | null>>({});

  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [showHotspots, setShowHotspots] = useState<boolean>(true);
  const [webglFailed, setWebglFailed] = useState<boolean>(false);

  const latestRef = useRef({
    theme,
    selectedUnit,
    autoRotate,
    showHotspots,
    onSelectUnit,
  });
  latestRef.current = {
    theme,
    selectedUnit,
    autoRotate,
    showHotspots,
    onSelectUnit,
  };

  const apiRef = useRef<{
    go: (unit: IpalUnitId) => void;
    zoomBy: (factor: number) => void;
    highlight: () => void;
    applyTheme: () => void;
  } | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.NoToneMapping;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.2, 260);
    const disposables: Array<{ dispose: () => void }> = [];

    // Skybox Cubemap from SPARING (/forest/) for Light Mode
    const cubeLoader = new THREE.CubeTextureLoader();
    cubeLoader.setPath('/forest/');
    const skyboxTex = cubeLoader.load([
      'px.jpg',
      'nx.jpg',
      'py.jpg',
      'ny.jpg',
      'pz.jpg',
      'nz.jpg',
    ]);
    skyboxTex.colorSpace = THREE.SRGBColorSpace;

    // Dedicated Dark Night Sky Cubemap (Dark Mode)
    const makeNightFace = (type: 'side' | 'top' | 'bottom') => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const g = c.getContext('2d');
      if (g) {
        if (type === 'top') {
          g.fillStyle = '#040609';
          g.fillRect(0, 0, 256, 256);
        } else if (type === 'bottom') {
          g.fillStyle = '#090c10';
          g.fillRect(0, 0, 256, 256);
        } else {
          const grad = g.createLinearGradient(0, 0, 0, 256);
          grad.addColorStop(0, '#040609');
          grad.addColorStop(0.5, '#0b1017');
          grad.addColorStop(0.55, '#111821');
          grad.addColorStop(1, '#090c10');
          g.fillStyle = grad;
          g.fillRect(0, 0, 256, 256);
        }
      }
      return c;
    };
    const nightSide = makeNightFace('side');
    const nightSkyTex = new THREE.CubeTexture([
      nightSide,
      nightSide,
      makeNightFace('top'),
      makeNightFace('bottom'),
      nightSide,
      nightSide,
    ]);
    nightSkyTex.colorSpace = THREE.SRGBColorSpace;
    nightSkyTex.needsUpdate = true;
    disposables.push(skyboxTex, nightSkyTex);

    // Subtle crisp starfield dome (Dark Mode only)
    const starCount = 420;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    let starSeed = 2026;
    const starRand = () => {
      starSeed = (starSeed * 16807) % 2147483647;
      return starSeed / 2147483647;
    };
    const palette = [
      new THREE.Color('#eef2f6'),
      new THREE.Color('#d6e0ec'),
      new THREE.Color('#f0ebe1'),
    ];
    for (let i = 0; i < starCount; i++) {
      const theta = starRand() * Math.PI * 2;
      const cosPhi = 0.08 + starRand() * 0.92;
      const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
      const r = 145 + starRand() * 25;
      starPositions[i * 3] = r * sinPhi * Math.cos(theta);
      starPositions[i * 3 + 1] = r * cosPhi;
      starPositions[i * 3 + 2] = r * sinPhi * Math.sin(theta);

      const col = palette[i % palette.length];
      const dim = 0.45 + starRand() * 0.55;
      starColors[i * 3] = col.r * dim;
      starColors[i * 3 + 1] = col.g * dim;
      starColors[i * 3 + 2] = col.b * dim;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 1.6,
      sizeAttenuation: false,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      fog: false,
      depthWrite: false,
    });
    const starField = new THREE.Points(starGeo, starMat);
    starField.visible = latestRef.current.theme === 'dark';
    scene.add(starField);
    disposables.push(starGeo, starMat);

    // Lighting (Matte Daylight / Matte Night)
    const hemi = new THREE.HemisphereLight(0xf6f3eb, 0x6f7a6d, 0.7 * Math.PI);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff9ef, 0.72 * Math.PI);
    sun.position.set(-18, 28, 20);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = -28;
    sc.right = 28;
    sc.top = 28;
    sc.bottom = -28;
    sc.near = 2;
    sc.far = 90;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xdfe9ef, 0.22 * Math.PI);
    fill.position.set(20, 14, -16);
    scene.add(fill);

    // Site & Units
    const texLoader = new THREE.TextureLoader();
    const site = createIpalPlantSite(texLoader, disposables);
    scene.add(site.group);

    const units = createIpalPlantUnits(disposables);
    scene.add(units.group);

    // Selection wireframe box
    const unitBox = new THREE.Box3Helper(new THREE.Box3(), 0x1d5887);
    unitBox.visible = false;
    scene.add(unitBox);

    const highlight = () => {
      const { selectedUnit: cur, theme: curTheme } = latestRef.current;
      if (cur === 'all') {
        unitBox.visible = false;
        return;
      }
      const target = units.unitGroups[cur];
      if (!target) {
        unitBox.visible = false;
        return;
      }
      const b = new THREE.Box3().setFromObject(target);
      b.expandByScalar(0.35);
      unitBox.box.copy(b);
      (unitBox.material as THREE.LineBasicMaterial).color.set(
        curTheme === 'dark' ? '#7db0d8' : '#1d5887'
      );
      unitBox.visible = true;
    };

    const applyTheme = () => {
      const isDark = latestRef.current.theme === 'dark';
      site.setTheme(isDark);
      units.setTheme(isDark);
      scene.background = isDark ? nightSkyTex : skyboxTex;
      scene.backgroundIntensity = 1.0;
      starField.visible = isDark;
      scene.fog = new THREE.FogExp2(isDark ? '#090d12' : '#d6cfc2', isDark ? 0.011 : 0.0065);

      const k = isDark ? 0.54 : 1.0;
      hemi.color.set(isDark ? '#8ba0b5' : '#f6f3eb');
      sun.color.set(isDark ? '#c2d2e3' : '#fff9ef');
      hemi.intensity = 0.7 * Math.PI * k;
      sun.intensity = 0.72 * Math.PI * k;
      fill.intensity = 0.22 * Math.PI * k;
      highlight();
    };

    // Orbit Camera Controller
    let W = 1;
    let H = 1;
    const aspectK = () => clamp(1.05 / camera.aspect, 1, 1.38);

    const view = { t: new THREE.Vector3(), th: -0.68, ph: 0.96, d: 34 };
    const goal = { t: new THREE.Vector3(), th: -0.68, ph: 0.96, d: 34 };

    const go = (unit: IpalUnitId) => {
      const p = CAMERA_PRESETS[unit] || CAMERA_PRESETS.all;
      goal.t.set(p.t[0], p.t[1], p.t[2]);
      goal.th = p.th;
      goal.ph = p.ph;
      goal.d = p.d * (unit === 'all' ? aspectK() : 1);
    };

    const zoomBy = (factor: number) => {
      goal.d = clamp(goal.d * factor, 7.0, 56.0);
    };

    const resize = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!w || !h) return;
      W = w;
      H = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (latestRef.current.selectedUnit === 'all') {
        goal.d = CAMERA_PRESETS.all.d * aspectK();
      }
    };

    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    // Pointer controls & raycasting
    const pts = new Map<number, { x: number; y: number }>();
    let moved = 0;
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    const onPointerDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      const q = pts.get(e.pointerId);
      if (!q) return;
      const dx = e.clientX - q.x;
      const dy = e.clientY - q.y;
      q.x = e.clientX;
      q.y = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 4 && latestRef.current.autoRotate) {
        setAutoRotate(false);
      }
      goal.th -= dx * 0.0055;
      goal.ph = clamp(goal.ph - dy * 0.0045, 0.3, 1.42);
    };

    const onPointerUp = (e: PointerEvent) => {
      const had = pts.delete(e.pointerId);
      if (!had || moved > 5) return;
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(units.pickList, false)[0];
      if (!hit) return;
      const unitId = hit.object.userData.unitId as IpalUnitId | undefined;
      if (unitId) {
        latestRef.current.onSelectUnit(
          unitId === latestRef.current.selectedUnit ? 'all' : unitId
        );
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      pts.delete(e.pointerId);
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      goal.d = clamp(goal.d * Math.exp(e.deltaY * 0.001), 7.0, 56.0);
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerCancel);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    // 3D-to-2D Hotspot Projection
    const tmp = new THREE.Vector3();
    const hsVectors = IPAL_UNITS.map((u) => ({
      id: u.id,
      vec: new THREE.Vector3(...HOTSPOT_COORDS[u.id]),
    }));

    const placeLabels = () => {
      const visible = latestRef.current.showHotspots;
      hsVectors.forEach((h) => {
        const el = hsElsRef.current[h.id];
        if (!el) return;
        if (!visible) {
          el.style.display = 'none';
          return;
        }
        tmp.copy(h.vec).project(camera);
        const x = (tmp.x * 0.5 + 0.5) * W;
        const y = (-tmp.y * 0.5 + 0.5) * H;
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        el.style.display = tmp.z > 1 || tmp.z < -1 ? 'none' : '';
      });
    };

    apiRef.current = { go, zoomBy, highlight, applyTheme };

    // Boot
    applyTheme();
    resize();
    go(latestRef.current.selectedUnit);
    view.t.copy(goal.t);
    view.th = goal.th;
    view.ph = goal.ph;
    view.d = goal.d;
    highlight();

    let rafId = 0;
    let prevTs = 0;
    const frame = (ts: number) => {
      rafId = requestAnimationFrame(frame);
      if (document.hidden) {
        prevTs = ts;
        return;
      }

      const dt = prevTs ? (ts - prevTs) / 1000 : 0.016;
      prevTs = ts;
      const t = ts / 1000;
      const k = 0.085;

      if (latestRef.current.autoRotate) {
        goal.th += dt * 0.09;
      }

      view.t.lerp(goal.t, k);
      view.th += (goal.th - view.th) * k;
      view.ph += (goal.ph - view.ph) * k;
      view.d += (goal.d - view.d) * k;

      const sp = Math.sin(view.ph);
      camera.position.set(
        view.t.x + view.d * sp * Math.sin(view.th),
        view.t.y + view.d * Math.cos(view.ph),
        view.t.z + view.d * sp * Math.cos(view.th)
      );
      camera.lookAt(view.t);

      units.updateAnimations(t, dt, !reduceMotion);
      site.update(t, dt, !reduceMotion);

      camera.updateMatrixWorld();
      placeLabels();
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('wheel', onWheel);
      unitBox.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      apiRef.current = null;
    };
  }, []);

  useEffect(() => {
    apiRef.current?.go(selectedUnit);
    apiRef.current?.highlight();
  }, [selectedUnit]);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      apiRef.current?.applyTheme();
    });
    return () => cancelAnimationFrame(id);
  }, [theme]);

  const t = translations[lang];
  const activeMeta = getUnitMeta(selectedUnit);
  const infoTitle = activeMeta
    ? lang === 'id'
      ? activeMeta.nameId
      : activeMeta.nameEn
    : t.ipalAllUnits;
  const infoDesc = activeMeta
    ? lang === 'id'
      ? activeMeta.descriptionId
      : activeMeta.descriptionEn
    : t.ipalAllDesc;

  return (
    <div
      ref={stageRef}
      className="relative w-full h-full overflow-hidden select-none"
      style={{
        background: 'linear-gradient(180deg, var(--stage-a), var(--stage-b))',
      }}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block cursor-grab active:cursor-grabbing"
        style={{ touchAction: 'pan-y' }}
        aria-label="IPAL 3D Plant"
      />

      {/* 3D-Projected Unit Hotspots */}
      {!webglFailed && (
        <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-[2]">
          {IPAL_UNITS.map((u) => {
            const active = selectedUnit === u.id;
            return (
              <button
                key={u.id}
                ref={(el) => {
                  hsElsRef.current[u.id] = el;
                }}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectUnit(active ? 'all' : u.id)}
                className={`pointer-events-auto absolute left-0 top-0 -ml-3 -mt-3 inline-flex items-center gap-1.5 py-0.5 pr-2 pl-1 rounded-full border text-[11px] whitespace-nowrap transition-colors will-change-transform ${
                  active
                    ? 'bg-ink border-ink text-surface font-semibold'
                    : 'bg-surface/95 border-line-strong text-ink font-medium hover:border-ink'
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full border-2 ${
                    active ? 'border-surface bg-surface' : 'border-ink bg-surface'
                  }`}
                />
                <span className="hidden sm:inline">
                  {lang === 'id' ? u.shortLabelId : u.shortLabelEn}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Top-Left Unit Focus Presets */}
      {!webglFailed && (
        <div className="absolute top-3 left-3 right-40 z-[3] flex flex-wrap gap-1.5 pointer-events-none">
          <div
            className="pointer-events-auto inline-flex flex-wrap gap-1 p-1 rounded-md border border-line-strong bg-surface/95"
            role="group"
            aria-label="IPAL Unit Focus"
          >
            <button
              type="button"
              aria-pressed={selectedUnit === 'all'}
              onClick={() => onSelectUnit('all')}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors ${
                selectedUnit === 'all' ? 'bg-ink text-surface' : 'text-ink hover:bg-subtle'
              }`}
            >
              {t.ipalAllUnits}
            </button>
            {IPAL_UNITS.map((u) => {
              const active = selectedUnit === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectUnit(u.id)}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors ${
                    active ? 'bg-ink text-surface' : 'text-ink hover:bg-subtle'
                  }`}
                >
                  {lang === 'id' ? u.shortLabelId : u.shortLabelEn}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Top-Right Controls: Hotspot Labels, Auto-Rotate, Zoom */}
      {!webglFailed && (
        <div className="absolute top-3 right-3 z-[3] flex items-center gap-1.5">
          <button
            type="button"
            aria-pressed={showHotspots}
            onClick={() => setShowHotspots((v) => !v)}
            title={t.ipalToggleHotspots}
            className={`w-8 h-8 grid place-items-center rounded-md border transition-colors ${
              showHotspots
                ? 'bg-ink text-surface border-ink'
                : 'bg-surface text-ink border-line-strong hover:bg-subtle'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-pressed={autoRotate}
            onClick={() => setAutoRotate((v) => !v)}
            title={t.autoRotateTitle}
            className={`w-8 h-8 grid place-items-center rounded-md border transition-colors ${
              autoRotate
                ? 'bg-accent text-white border-accent'
                : 'bg-surface text-ink border-line-strong hover:bg-subtle'
            }`}
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => apiRef.current?.zoomBy(0.8)}
            title={t.zoomInTitle}
            className="w-8 h-8 grid place-items-center rounded-md border border-line-strong bg-surface text-ink hover:bg-subtle transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => apiRef.current?.zoomBy(1.25)}
            title={t.zoomOutTitle}
            className="w-8 h-8 grid place-items-center rounded-md border border-line-strong bg-surface text-ink hover:bg-subtle transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Bottom-Left Active Unit Info Card */}
      {!webglFailed && (
        <div className="absolute left-3 bottom-3 z-[3] max-w-[330px] px-3.5 py-2.5 rounded-md border border-line-strong bg-surface/95">
          <div className="flex items-center gap-2">
            {activeMeta && (
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-subtle text-ink border border-line">
                {activeMeta.code}
              </span>
            )}
            <h2 className="text-xs font-semibold text-ink truncate">{infoTitle}</h2>
          </div>
          <p className="text-[11px] text-muted mt-1 leading-relaxed">{infoDesc}</p>
        </div>
      )}

      {/* Bottom-Right Interaction Hint */}
      {!webglFailed && (
        <p className="hidden md:block absolute right-3 bottom-3 z-[2] text-[11px] text-ink bg-surface/95 px-2.5 py-1 rounded border border-line-strong m-0 pointer-events-none">
          {t.ipalStageHint}
        </p>
      )}

      {webglFailed && (
        <div className="absolute inset-0 grid place-items-center p-6 text-center text-xs text-muted">
          {lang === 'id'
            ? 'Tampilan 3D kawasan IPAL tidak dapat dimuat di perangkat ini.'
            : '3D WWTP plant view could not be initialized on this device.'}
        </div>
      )}
    </div>
  );
};
