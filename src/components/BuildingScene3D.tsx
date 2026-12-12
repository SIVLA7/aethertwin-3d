import { useRef, useMemo, useState, useEffect, Suspense, type FC } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows, useGLTF, Html, Edges } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { SENSOR_NODES, type SensorNode, type ViewMode, type IncidentId } from '../data/twinData';

interface BuildingSceneProps {
  viewMode: ViewMode;
  autoTour: boolean;
  incident: IncidentId;
  selectedSensor: SensorNode;
  onSelectSensor: (sensor: SensorNode) => void;
  cameraResetTrigger: number;
}

const MODEL_URL = `${import.meta.env.BASE_URL}models/building.glb`;

const FLOOR_ZONES: Record<
  1 | 2 | 3,
  { x: number; y: number; z: number; height: number; width: number; depth: number; sensorId: string }
> = {
  1: { x: -0.05, y: 0.19, z: 0.08, height: 0.31, width: 3.38, depth: 0.82, sensorId: 'l1-server' },
  2: { x: -0.05, y: 0.54, z: 0.08, height: 0.31, width: 3.46, depth: 0.84, sensorId: 'l2-climate' },
  3: { x: -0.05, y: 0.89, z: 0.08, height: 0.31, width: 3.46, depth: 0.84, sensorId: 'roof-solar' },
};

const RealArchitecturalModel: FC<{ viewMode: ViewMode }> = ({ viewMode }) => {
  const { scene } = useGLTF(MODEL_URL);

  const normalizedModel = useMemo(() => {
    const clone = scene.clone();
    clone.position.set(0, 0, 0);
    clone.scale.set(1, 1, 1);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = maxDim > 0 ? 4.4 / maxDim : 1;

    const wrapper = new THREE.Group();
    clone.scale.setScalar(scale);
    clone.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (!mesh.userData.originalMaterial) {
          mesh.userData.originalMaterial = mesh.material;
        }
      }
    });

    wrapper.add(clone);
    return wrapper;
  }, [scene]);

  const xrayMaterials = useMemo(() => {
    return {
      thermal: new THREE.MeshStandardMaterial({
        color: '#1e1b18',
        emissive: '#ea580c',
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.22,
        roughness: 0.3,
        metalness: 0.7,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      energy: new THREE.MeshStandardMaterial({
        color: '#041624',
        emissive: '#00f0ff',
        emissiveIntensity: 0.32,
        transparent: true,
        opacity: 0.2,
        roughness: 0.2,
        metalness: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    };
  }, []);

  useEffect(() => {
    normalizedModel.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const origMat = mesh.userData.originalMaterial as THREE.Material | undefined;
        const isGlass = origMat?.name === 'Translucent_Glass_Blue';

        if (viewMode === 'glass') {
          mesh.visible = true;
          if (origMat) mesh.material = origMat;
        } else if (isGlass) {
          mesh.material = viewMode === 'thermal' ? xrayMaterials.thermal : xrayMaterials.energy;
        } else {
          if (origMat) mesh.material = origMat;
        }
      }
    });
  }, [viewMode, normalizedModel, xrayMaterials]);

  return <primitive object={normalizedModel} />;
};

const InteractiveFloorZones: FC<{
  viewMode: ViewMode;
  incident: IncidentId;
  selectedSensor: SensorNode;
  onSelectSensor: (s: SensorNode) => void;
}> = ({ viewMode, incident, selectedSensor, onSelectSensor }) => {
  const meshRefs = useRef<Record<number, THREE.Mesh | null>>({});
  const [hoveredFloor, setHoveredFloor] = useState<number | null>(null);

  useEffect(() => {
    document.body.style.cursor = hoveredFloor !== null ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredFloor]);

  useFrame(({ clock }) => {
    const pulse = (Math.sin(clock.getElapsedTime() * 1.8) + 1) / 2;

    ([1, 2, 3] as const).forEach((floor) => {
      const mesh = meshRefs.current[floor];
      if (!mesh) return;
      const mat = mesh.material as THREE.MeshBasicMaterial;

      const isAlertFloor =
        (incident === 'thermal_spike' && floor === 1) ||
        (incident === 'water_leak' && floor === 2) ||
        (incident === 'grid_surge' && floor === 3);

      const isSelectedFloor = selectedSensor.floor === floor;
      const isHovered = hoveredFloor === floor;

      if (isAlertFloor) {
        mat.color.set('#ff3b5c');
        mat.opacity = 0.16 + pulse * 0.14;
      } else if (isSelectedFloor) {
        mat.color.set(viewMode === 'thermal' ? '#f59e0b' : '#ffd600');
        mat.opacity = 0.14 + pulse * 0.04;
      } else if (isHovered) {
        mat.color.set('#00f0ff');
        mat.opacity = 0.12;
      } else if (viewMode === 'thermal') {
        mat.color.set(floor === 1 ? '#f59e0b' : floor === 2 ? '#fb923c' : '#38bdf8');
        mat.opacity = 0.09 + pulse * 0.04;
      } else if (viewMode === 'energy') {
        mat.color.set(floor === 3 ? '#ffd600' : '#00f0ff');
        mat.opacity = 0.09 + pulse * 0.05;
      } else {
        mat.color.set('#00f0ff');
        mat.opacity = 0.015;
      }
    });
  });

  const activeZone = FLOOR_ZONES[selectedSensor.floor];
  const isSelectedAlert =
    (incident === 'thermal_spike' && selectedSensor.floor === 1) ||
    (incident === 'water_leak' && selectedSensor.floor === 2) ||
    (incident === 'grid_surge' && selectedSensor.floor === 3);

  return (
    <group>
      {([1, 2, 3] as const).map((floor) => {
        const zone = FLOOR_ZONES[floor];
        const isSelected = selectedSensor.floor === floor;
        const isHovered = hoveredFloor === floor;

        return (
          <mesh
            key={floor}
            ref={(el) => {
              meshRefs.current[floor] = el;
            }}
            position={[zone.x, zone.y, zone.z]}
            renderOrder={2}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredFloor(floor);
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              setHoveredFloor((prev) => (prev === floor ? null : prev));
            }}
            onClick={(e) => {
              e.stopPropagation();
              const target = SENSOR_NODES.find((s) => s.id === zone.sensorId);
              if (target) onSelectSensor(target);
            }}
          >
            <boxGeometry args={[zone.width, zone.height, zone.depth]} />
            <meshBasicMaterial color="#00f0ff" transparent opacity={0.015} depthWrite={false} />
            {(isSelected || isHovered || viewMode !== 'glass') && (
              <Edges
                threshold={15}
                color={
                  isSelected
                    ? isSelectedAlert
                      ? '#ff3b5c'
                      : '#ffd600'
                    : isHovered
                    ? '#00f0ff'
                    : '#0ea5e9'
                }
              />
            )}
          </mesh>
        );
      })}

      {activeZone && (
        <Html
          position={[activeZone.x + 1.1, activeZone.y + 0.22, activeZone.z + 0.45]}
          center
          style={{ pointerEvents: 'none' }}
        >
          <div
            className={`px-3 py-1.5 rounded-lg backdrop-blur-md border border-t-white/25 text-[11px] font-mono whitespace-nowrap shadow-2xl ${
              isSelectedAlert
                ? 'bg-rose-950/90 border-rose-500/80 text-rose-100'
                : 'bg-slate-950/90 border-cyan-400/70 text-cyan-100'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold">
              <span
                className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                  isSelectedAlert ? 'bg-rose-400' : 'bg-cyan-400'
                }`}
              />
              <span>LVL 0{selectedSensor.floor}</span>
              <span className="text-white/40">|</span>
              <span className={isSelectedAlert ? 'text-rose-300' : 'text-amber-300'}>
                {selectedSensor.metrics.primaryValue}
              </span>
            </div>
            <div className="text-[10px] text-slate-300 mt-0.5">{selectedSensor.name}</div>
          </div>
        </Html>
      )}
    </group>
  );
};

const EnergyBusConduits: FC<{ viewMode: ViewMode; incident: IncidentId }> = ({
  viewMode,
  incident,
}) => {
  const pulseRefs = useRef<(THREE.Mesh | null)[]>([]);
  const isCritical = incident !== 'none';
  const isActive = viewMode !== 'glass' || isCritical;

  // Перенесли магистрали на лицевой фасад (-Z), чтобы они были видны перед камерой
  const conduits = useMemo(
    () => [
      { x: -1.15, z: -0.26 },
      { x: 1.05, z: -0.26 },
    ],
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const speed = isCritical ? 0.55 : 0.25;

    pulseRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const conduitIdx = Math.floor(idx / 3);
      const particleIdx = idx % 3;
      const phase = (t * speed + conduitIdx * 0.5 + particleIdx / 3) % 1;

      mesh.position.y = 1.04 - phase * 0.96;

      const edgeFade = Math.sin(phase * Math.PI);
      mesh.scale.setScalar(isActive ? 0.6 + edgeFade * 0.7 : 0.001);
    });
  });

  const busColor = isCritical
    ? '#ff3b5c'
    : viewMode === 'thermal'
    ? '#f59e0b'
    : '#00f0ff';

  return (
    <group>
      {conduits.map((c, cIdx) => (
        <group key={cIdx} position={[c.x, 0, c.z]}>
          <mesh position={[0, 0.56, 0]} renderOrder={3}>
            <cylinderGeometry args={[0.011, 0.011, 0.96, 12]} />
            <meshBasicMaterial
              color={busColor}
              transparent
              opacity={isActive ? 0.38 : 0.08}
              depthWrite={false}
            />
          </mesh>

          {[0, 1, 2].map((pIdx) => {
            const refIdx = cIdx * 3 + pIdx;
            return (
              <mesh
                key={pIdx}
                ref={(el) => {
                  pulseRefs.current[refIdx] = el;
                }}
                position={[0, 0.5, 0]}
                renderOrder={4}
              >
                <cylinderGeometry args={[0.025, 0.025, 0.11, 12]} />
                <meshBasicMaterial color={busColor} transparent opacity={0.95} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
};


const SpatialScanEffect: FC<{
  viewMode: ViewMode;
  incident: IncidentId;
  selectedSensor: SensorNode;
}> = ({ viewMode, incident, selectedSensor }) => {
  const scanFrameRef = useRef<THREE.Mesh>(null);
  const radarRingRef = useRef<THREE.Mesh>(null);
  const scanProgress = useRef<number>(1);
  const lastTrigger = useRef<string>('');

  const triggerKey = `${viewMode}-${incident}-${selectedSensor.id}`;
  if (lastTrigger.current !== triggerKey) {
    lastTrigger.current = triggerKey;
    scanProgress.current = 0;
  }

  const isCritical = incident !== 'none';
  const scanColor = isCritical
    ? '#ff3b5c'
    : viewMode === 'thermal'
    ? '#f59e0b'
    : '#00f0ff';

  useFrame(({ clock }, delta) => {
    if (scanFrameRef.current) {
      if (scanProgress.current < 1) {
        scanProgress.current = Math.min(1, scanProgress.current + delta * 0.75);
        const p = scanProgress.current;
        const eased = 1 - Math.pow(1 - p, 3);
        scanFrameRef.current.position.y = 0.02 + eased * 1.12;
        const mat = scanFrameRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.sin(p * Math.PI) * 0.25;
        scanFrameRef.current.visible = true;
      } else {
        scanFrameRef.current.visible = false;
      }
    }

    if (radarRingRef.current) {
      const wave = (clock.getElapsedTime() * (isCritical ? 0.35 : 0.16)) % 1;
      const scale = 1 + wave * 1.15;
      radarRingRef.current.scale.set(scale, scale, 1);
      const mat = radarRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - wave) * (isCritical ? 0.28 : 0.14);
    }
  });

  return (
    <group>
      <mesh ref={scanFrameRef} position={[-0.05, 0.02, 0.08]}>
        <boxGeometry args={[3.68, 0.015, 1.08]} />
        <meshBasicMaterial color={scanColor} transparent opacity={0} depthWrite={false} />
        <Edges color={scanColor} />
      </mesh>

      <mesh ref={radarRingRef} position={[-0.05, 0.004, 0.08]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.05, 2.075, 96]} />
        <meshBasicMaterial
          color={scanColor}
          transparent
          opacity={0.14}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};


const CameraRig: FC<{
  selectedSensor: SensorNode;
  autoTour: boolean;
  resetTrigger: number;
}> = ({ selectedSensor, autoTour, resetTrigger }) => {
  const { camera, size } = useThree();
  const controlsRef = useRef<any>(null);
  const isTransitioning = useRef<boolean>(false);
  const lastTargetKey = useRef<string>('');

  const isMobilePortrait = size.width < 640 && size.height > size.width;
  const zoomFactor = isMobilePortrait ? 1.48 : 1;
  // На телефоне смещаем центр фокуса чуть ниже, чтобы здание поднялось в верхнюю половину экрана над шторкой
  const mobileYOffset = isMobilePortrait ? -0.35 : 0;

  const targetVec = useMemo(() => new THREE.Vector3(-0.05, 0.65, 0.08), []);
  const posVec = useMemo(() => new THREE.Vector3(-3.8, 2.3, -4.8), []);

  const currentKey = `${selectedSensor.id}-${resetTrigger}-${isMobilePortrait}`;
  if (lastTargetKey.current !== currentKey) {
    lastTargetKey.current = currentKey;
    isTransitioning.current = true;

    if (resetTrigger > 0) {
      targetVec.set(-0.05, 0.65 + mobileYOffset, 0.08);
      posVec.set(-3.8 * zoomFactor, 2.3 * zoomFactor, -4.8 * zoomFactor);
    } else {
      const floorY = FLOOR_ZONES[selectedSensor.floor]?.y || 0.65;
      targetVec.set(-0.05, floorY + mobileYOffset, 0.08);
      posVec.set(-3.2 * zoomFactor, (floorY + 1.15) * zoomFactor, -4.1 * zoomFactor);
    }
  }

  useFrame((_, delta) => {
    if (!controlsRef.current) return;

    if (autoTour) {
      isTransitioning.current = false;
      controlsRef.current.autoRotate = true;
      controlsRef.current.autoRotateSpeed = 0.55;
      controlsRef.current.update();
      return;
    }

    controlsRef.current.autoRotate = false;

    if (isTransitioning.current) {
      const step = Math.min(delta * 2.2, 1);
      controlsRef.current.target.lerp(targetVec, step);
      camera.position.lerp(posVec, step);

      if (camera.position.distanceTo(posVec) < 0.05) {
        isTransitioning.current = false;
      }
    }

    controlsRef.current.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.06}
      minDistance={1.8}
      maxDistance={15}
      maxPolarAngle={Math.PI / 2 - 0.02}
      onStart={() => {
        isTransitioning.current = false;
      }}
    />
  );
};

const ModelLoadingFallback: FC = () => (
  <Html center>
    <div className="px-4 py-2.5 rounded-xl bg-slate-950/90 border border-cyan-400/50 text-cyan-300 font-mono text-xs flex items-center gap-2.5 shadow-2xl whitespace-nowrap">
      <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
      LOADING 3D ARCHITECTURAL TWIN...
    </div>
  </Html>
);

export const BuildingScene3D: FC<BuildingSceneProps> = (props) => {
  const isCritical = props.incident !== 'none';

  return (
    <div className="w-full h-full relative touch-none">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [-3.8, 2.3, -4.8], fov: 38 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}
      >
        <color attach="background" args={['#020408']} />
        <fog attach="fog" args={['#020408', 12, 28]} />

        <ambientLight intensity={0.95} />
        <directionalLight position={[8, 14, 10]} intensity={2.2} color="#ffffff" />
        <directionalLight position={[-8, 6, -8]} intensity={1.1} color="#38bdf8" />
        <pointLight
          position={[0, 1.2, -1.5]}
          intensity={isCritical ? 2.4 : 1.1}
          color={isCritical ? '#ff3b5c' : '#38bdf8'}
        />

        <Suspense fallback={<ModelLoadingFallback />}>
          <RealArchitecturalModel viewMode={props.viewMode} />
        </Suspense>

        <gridHelper args={[14, 28, '#0e7490', '#071120']} position={[0, -0.01, 0]} />

        <InteractiveFloorZones
          viewMode={props.viewMode}
          incident={props.incident}
          selectedSensor={props.selectedSensor}
          onSelectSensor={props.onSelectSensor}
        />

        <EnergyBusConduits viewMode={props.viewMode} incident={props.incident} />

        <SpatialScanEffect
          viewMode={props.viewMode}
          incident={props.incident}
          selectedSensor={props.selectedSensor}
        />

        <ContactShadows position={[0, -0.01, 0]} opacity={0.55} scale={10} blur={2} far={4} frames={1} />
        <CameraRig
          selectedSensor={props.selectedSensor}
          autoTour={props.autoTour}
          resetTrigger={props.cameraResetTrigger}
        />

        <EffectComposer multisampling={4}>
          <Bloom intensity={0.45} luminanceThreshold={0.85} luminanceSmoothing={0.9} />
          <Vignette eskil={false} offset={0.18} darkness={0.72} />
        </EffectComposer>
      </Canvas>
    </div>
  );
};

useGLTF.preload(MODEL_URL);

