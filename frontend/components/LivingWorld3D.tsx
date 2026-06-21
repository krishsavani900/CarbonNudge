"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, OrbitControls, Stars } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";

interface LivingWorld3DProps {
  impactScore: number;
  className?: string;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function getWorldState(impactScore: number) {
  const health = clamp(impactScore, 0, 100);
  const normalized = health / 100;

  return {
    health,
    normalized,
    fogDensity: THREE.MathUtils.lerp(0.075, 0.012, normalized),
    skyColor: new THREE.Color().lerpColors(
      new THREE.Color("#5f6671"),
      new THREE.Color("#8ee8ff"),
      normalized
    ),
    groundColor: new THREE.Color().lerpColors(
      new THREE.Color("#5f5145"),
      new THREE.Color("#2f9e57"),
      normalized
    ),
    leafColor: new THREE.Color().lerpColors(
      new THREE.Color("#6b6f55"),
      new THREE.Color("#31d158"),
      normalized
    ),
    lightIntensity: THREE.MathUtils.lerp(0.85, 2.2, normalized),
    smogOpacity: THREE.MathUtils.lerp(0.42, 0.05, normalized),
  };
}

function MiniEarth({ impactScore }: { impactScore: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const state = getWorldState(impactScore);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.12;
    }
  });

  const treePositions = useMemo(
    () => [
      [-1.2, 0.82, 0.38],
      [-0.55, 1.02, -0.62],
      [0.18, 1.16, 0.44],
      [0.78, 0.92, -0.1],
      [1.18, 0.76, 0.56],
      [-0.95, 0.9, -0.18],
      [0.42, 1.04, -0.74],
    ],
    []
  );

  const leafScale = THREE.MathUtils.lerp(0.08, 0.32, state.normalized);

  return (
    <Float speed={1.1} rotationIntensity={0.18} floatIntensity={0.38}>
      <group ref={groupRef} position={[0, -0.15, 0]}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[1.55, 64, 64]} />
          <meshStandardMaterial
            color={state.groundColor}
            roughness={0.78}
            metalness={0.04}
          />
        </mesh>

        <mesh position={[-0.55, 1.17, 0.15]} rotation={[0.35, -0.35, -0.25]}>
          <sphereGeometry args={[0.5, 24, 16]} />
          <meshStandardMaterial color="#1f7a8c" roughness={0.72} />
        </mesh>
        <mesh position={[0.74, 1.03, -0.12]} rotation={[-0.2, 0.55, 0.35]}>
          <sphereGeometry args={[0.42, 24, 16]} />
          <meshStandardMaterial color="#126782" roughness={0.76} />
        </mesh>

        {treePositions.map(([x, y, z], index) => (
          <group key={`${x}-${z}`} position={[x, y, z]}>
            <mesh castShadow position={[0, 0.12, 0]}>
              <cylinderGeometry args={[0.035, 0.055, 0.32, 8]} />
              <meshStandardMaterial color="#6f4e37" roughness={0.75} />
            </mesh>
            <mesh castShadow position={[0, 0.35, 0]} scale={leafScale + index * 0.01}>
              <icosahedronGeometry args={[1, 1]} />
              <meshStandardMaterial
                color={state.leafColor}
                roughness={0.65}
                emissive={state.leafColor}
                emissiveIntensity={state.normalized * 0.08}
              />
            </mesh>
          </group>
        ))}

        <mesh scale={[2.05, 2.05, 2.05]}>
          <sphereGeometry args={[1, 40, 40]} />
          <meshBasicMaterial
            color="#8a8f98"
            transparent
            opacity={state.smogOpacity}
            depthWrite={false}
            side={THREE.BackSide}
          />
        </mesh>
      </group>
    </Float>
  );
}

export default function LivingWorld3D({ impactScore, className = "" }: LivingWorld3DProps) {
  const state = getWorldState(impactScore);
  const atmosphereLabel =
    state.health < 40 ? "Recovering" : state.health > 80 ? "Thriving" : "Stabilizing";

  return (
    <section
      className={`relative h-[520px] overflow-hidden rounded-3xl border border-white/10 bg-[#08111f] sm:h-[560px] ${className}`}
      aria-label={`Living world status: ${atmosphereLabel}`}
    >
      <Canvas
        shadows
        camera={{ position: [0, 1.35, 4.6], fov: 42 }}
        gl={{ antialias: true, alpha: false, preserveDrawingBuffer: true }}
      >
        <color attach="background" args={[state.skyColor]} />
        <fog attach="fog" args={[state.skyColor, 3.2, 10 - state.normalized * 3]} />
        <ambientLight intensity={0.45 + state.normalized * 0.35} />
        <directionalLight
          castShadow
          position={[3, 5, 4]}
          intensity={state.lightIntensity}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <pointLight position={[-4, 2, -3]} intensity={0.5} color="#06b6d4" />
        <Stars
          radius={40}
          depth={18}
          count={state.health > 80 ? 450 : 180}
          factor={state.health > 80 ? 3.2 : 1.4}
          saturation={0.2}
          fade
        />
        <MiniEarth impactScore={impactScore} />
        <Environment preset="sunset" />
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          minPolarAngle={Math.PI / 2.7}
          maxPolarAngle={Math.PI / 1.8}
        />
      </Canvas>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#08111f] via-[#08111f]/70 to-transparent" />
      <div className="absolute left-4 top-4 rounded-2xl border border-white/10 bg-black/25 px-4 py-3 backdrop-blur-md sm:left-6 sm:top-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-white/45">
          Living World
        </p>
        <p className="mt-1 text-xl font-bold text-white">{atmosphereLabel}</p>
      </div>
    </section>
  );
}
