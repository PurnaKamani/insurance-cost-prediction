import { Component, ReactNode, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RiskTier } from "../types";

const TIER_CONFIG: Record<RiskTier, { color: string; speed: number; wireframe: string }> = {
  Low: { color: "#146B4F", speed: 0.25, wireframe: "#0F523C" },
  Moderate: { color: "#B7791F", speed: 0.45, wireframe: "#8E5B13" },
  High: { color: "#B84A39", speed: 0.72, wireframe: "#8C3224" },
};

function ShieldMesh({ riskTier }: { riskTier: RiskTier }) {
  const groupRef = useRef<THREE.Group>(null);
  const innerMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const outerMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const targetColor = useMemo(() => new THREE.Color(TIER_CONFIG[riskTier].color), [riskTier]);
  const targetWireColor = useMemo(
    () => new THREE.Color(TIER_CONFIG[riskTier].wireframe),
    [riskTier]
  );

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const speed = TIER_CONFIG[riskTier].speed;

    // Gentle continuous rotation + smooth pointer parallax
    groupRef.current.rotation.y += delta * speed;
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      state.pointer.y * 0.35 + 0.15,
      0.06
    );
    groupRef.current.rotation.z = THREE.MathUtils.lerp(
      groupRef.current.rotation.z,
      -state.pointer.x * 0.25,
      0.06
    );

    if (innerMatRef.current) {
      innerMatRef.current.color.lerp(targetColor, 0.08);
    }
    if (outerMatRef.current) {
      outerMatRef.current.color.lerp(targetWireColor, 0.08);
    }
  });

  return (
    <group ref={groupRef}>
      {/* Faceted low-poly inner core */}
      <mesh>
        <icosahedronGeometry args={[1.05, 0]} />
        <meshStandardMaterial
          ref={innerMatRef}
          color={TIER_CONFIG[riskTier].color}
          roughness={0.42}
          metalness={0.18}
          flatShading
        />
      </mesh>

      {/* Crisp geometric wireframe cage */}
      <mesh scale={1.32}>
        <octahedronGeometry args={[1.05, 1]} />
        <meshBasicMaterial
          ref={outerMatRef}
          color={TIER_CONFIG[riskTier].wireframe}
          wireframe
          transparent
          opacity={0.28}
        />
      </mesh>
    </group>
  );
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function RiskSculpture({ riskTier }: { riskTier: RiskTier }) {
  const fallback = (
    <div className="flex h-full w-full items-center justify-center">
      <div
        className="h-20 w-20 rotate-45 border border-hairline transition-colors duration-500"
        style={{ backgroundColor: `${TIER_CONFIG[riskTier].color}18` }}
      />
    </div>
  );

  return (
    <div className="relative h-44 w-full sm:h-48" aria-label={`3D ${riskTier} risk indicator`}>
      <CanvasErrorBoundary fallback={fallback}>
        <Canvas
          camera={{ position: [0, 0, 3.6], fov: 42 }}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={0.85} />
          <directionalLight position={[4, 5, 4]} intensity={1.35} />
          <directionalLight position={[-4, -3, -2]} intensity={0.45} />
          <ShieldMesh riskTier={riskTier} />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
