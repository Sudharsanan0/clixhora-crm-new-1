import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CONTINENT_POLYLINES } from '@/components/landing/continent-outlines';
import { useTheme } from '@/lib/theme-context';

function latLonToVector3(latDeg: number, lonDeg: number, radius: number): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - latDeg);
  const theta = THREE.MathUtils.degToRad(lonDeg + 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  return new THREE.Vector3(x, y, z);
}

function buildGraticulePositions(radius: number): Float32Array {
  const points: number[] = [];

  for (let lat = -72; lat <= 72; lat += 18) {
    const step = 6;
    for (let lon = -180; lon < 180; lon += step) {
      const p1 = latLonToVector3(lat, lon, radius);
      const p2 = latLonToVector3(lat, lon + step, radius);
      points.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
    }
  }

  for (let lon = -180; lon < 180; lon += 20) {
    const step = 6;
    for (let lat = -84; lat < 84; lat += step) {
      const p1 = latLonToVector3(lat, lon, radius);
      const p2 = latLonToVector3(lat + step, lon, radius);
      points.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
    }
  }

  return new Float32Array(points);
}

function buildContinentPositions(radius: number): Float32Array {
  const points: number[] = [];
  for (const polyline of CONTINENT_POLYLINES) {
    for (let i = 0; i < polyline.length - 1; i++) {
      const [lat1, lon1] = polyline[i];
      const [lat2, lon2] = polyline[i + 1];
      const p1 = latLonToVector3(lat1, lon1, radius);
      const p2 = latLonToVector3(lat2, lon2, radius);
      points.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
    }
  }
  return new Float32Array(points);
}

interface GlobeMaterials {
  sphereMat: THREE.MeshBasicMaterial;
  rimMat: THREE.MeshBasicMaterial;
  graticuleMat: THREE.LineBasicMaterial;
  continentMat: THREE.LineBasicMaterial;
  renderOnce: () => void;
}

export function WireframeGlobe() {
  const containerRef = useRef<HTMLDivElement>(null);
  const materialsRef = useRef<GlobeMaterials | null>(null);
  const initialThemeRef = useRef(useTheme().theme);
  const { theme } = useTheme();

  // Initialize WebGL renderer, scene, and geometry once.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
    } catch {
      return;
    }

    const isDark = initialThemeRef.current === 'dark';
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 0.15, 3.15);

    const globeGroup = new THREE.Group();
    globeGroup.rotation.x = 0.22;
    globeGroup.rotation.y = -0.8;
    scene.add(globeGroup);

    const sphereGeo = new THREE.SphereGeometry(0.996, 48, 36);
    const sphereMat = new THREE.MeshBasicMaterial({
      color: isDark ? 0x0f172a : 0xffffff,
      transparent: true,
      opacity: isDark ? 0.82 : 0.88,
      depthWrite: true,
    });
    globeGroup.add(new THREE.Mesh(sphereGeo, sphereMat));

    const rimGeo = new THREE.RingGeometry(1.0, 1.02, 72);
    const rimMat = new THREE.MeshBasicMaterial({
      color: isDark ? 0x5f41de : 0xeae4ff,
      transparent: true,
      opacity: isDark ? 0.35 : 0.75,
      side: THREE.DoubleSide,
    });
    scene.add(new THREE.Mesh(rimGeo, rimMat));

    const graticuleGeo = new THREE.BufferGeometry();
    graticuleGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(buildGraticulePositions(1.0), 3),
    );
    const graticuleMat = new THREE.LineBasicMaterial({
      color: 0xb9a6ff,
      transparent: true,
      opacity: isDark ? 0.32 : 0.55,
    });
    globeGroup.add(new THREE.LineSegments(graticuleGeo, graticuleMat));

    const continentGeo = new THREE.BufferGeometry();
    continentGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(buildContinentPositions(1.005), 3),
    );
    const continentMat = new THREE.LineBasicMaterial({
      color: isDark ? 0xb9a6ff : 0x5f41de,
      transparent: true,
      opacity: 0.95,
    });
    globeGroup.add(new THREE.LineSegments(continentGeo, continentMat));

    materialsRef.current = {
      sphereMat,
      rimMat,
      graticuleMat,
      continentMat,
      renderOnce: () => renderer?.render(scene, camera),
    };

    function handleResize() {
      if (!container || !renderer) return;
      const width = container.clientWidth || 320;
      const height = container.clientHeight || 320;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    }

    handleResize();
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);

    const prefersReducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const radiansPerSecond = (Math.PI * 2) / 38;
    let lastTime = performance.now();
    let frameId = 0;

    function animate(now: number) {
      const deltaSec = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      if (!prefersReducedMotion) {
        globeGroup.rotation.y += radiansPerSecond * deltaSec;
      }
      renderer?.render(scene, camera);
      if (!prefersReducedMotion) {
        frameId = window.requestAnimationFrame(animate);
      }
    }

    renderer.render(scene, camera);
    if (!prefersReducedMotion) {
      frameId = window.requestAnimationFrame(animate);
    }

    return () => {
      materialsRef.current = null;
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
      resizeObserver?.disconnect();
      sphereGeo.dispose();
      sphereMat.dispose();
      rimGeo.dispose();
      rimMat.dispose();
      graticuleGeo.dispose();
      graticuleMat.dispose();
      continentGeo.dispose();
      continentMat.dispose();
      renderer?.dispose();
      if (renderer?.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update material colors in-place when theme changes (<0.1ms, no WebGL context rebuild).
  useEffect(() => {
    const mats = materialsRef.current;
    if (!mats) {
      return;
    }
    const isDark = theme === 'dark';
    mats.sphereMat.color.setHex(isDark ? 0x0f172a : 0xffffff);
    mats.sphereMat.opacity = isDark ? 0.82 : 0.88;
    mats.rimMat.color.setHex(isDark ? 0x5f41de : 0xeae4ff);
    mats.rimMat.opacity = isDark ? 0.35 : 0.75;
    mats.graticuleMat.opacity = isDark ? 0.32 : 0.55;
    mats.continentMat.color.setHex(isDark ? 0xb9a6ff : 0x5f41de);
    mats.renderOnce();
  }, [theme]);

  return (
    <div
      className="relative mx-auto h-64 w-64 sm:h-72 sm:w-72 lg:h-80 lg:w-80"
      aria-label="Rotating 3D wireframe globe"
      role="img"
    >
      <div ref={containerRef} className="relative h-full w-full" />
    </div>
  );
}
