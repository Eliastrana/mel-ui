"use client";

import { Canvas, useLoader, useThree, useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState, useLayoutEffect } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three-stdlib";

type SceneProps = {
  url: string;
  dragging: boolean;
  dragDeltaRef: React.MutableRefObject<number>;
};

function Scene({ url, dragging, dragDeltaRef }: SceneProps) {
  const gltf = useLoader(GLTFLoader, url);
  const { camera } = useThree();

  const rootRef = useRef<THREE.Group>(null);
  const modelWrapperRef = useRef<THREE.Group>(null);

  useLayoutEffect(() => {
    const scene = gltf.scene;

    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const height = size.y;
    const footMargin = height * 0.06;

    if (modelWrapperRef.current) {
      modelWrapperRef.current.position.set(
          -center.x,
          -box.min.y + footMargin,
          -center.z,
      );
    }

    const persp = camera as THREE.PerspectiveCamera;
    if (!persp.isPerspectiveCamera) return;

    const effectiveHeight = height + footMargin;
    const fov = (persp.fov * Math.PI) / 180;
    const distance = effectiveHeight / 2 / Math.tan(fov / 2);

    const targetY = height * 0.55;

    persp.position.set(0, targetY, distance * 1.1);
    persp.lookAt(0, targetY, 0);
    persp.updateProjectionMatrix();
  }, [gltf, camera]);

  useFrame(() => {
    if (!rootRef.current) return;

    const autoSpeed = dragging ? 0 : 0.004;
    const dragDelta = dragDeltaRef.current;

    rootRef.current.rotation.y += autoSpeed + dragDelta;
    dragDeltaRef.current = 0;
  });

  return (
      <group ref={rootRef}>
        <group ref={modelWrapperRef}>
          <primitive object={gltf.scene} />
        </group>
      </group>
  );
}

export default function MeloymojiViewer({ modelUrl }: { modelUrl: string }) {
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<"checking" | "ready" | "missing">(
      "checking",
  );

  const lastXRef = useRef(0);
  const dragDeltaRef = useRef(0);

  useEffect(() => {
    let cancelled = false;

    async function checkModel() {
      if (!modelUrl) {
        setStatus("missing");
        return;
      }

      try {
        const res = await fetch(modelUrl, { method: "HEAD" });

        if (!cancelled) {
          setStatus(res.ok ? "ready" : "missing");
        }
      } catch {
        if (!cancelled) {
          setStatus("missing");
        }
      }
    }

    setStatus("checking");
    checkModel();

    return () => {
      cancelled = true;
    };
  }, [modelUrl]);

  const onPointerDown = (e: React.PointerEvent) => {
    setDragging(true);
    lastXRef.current = e.clientX;
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - lastXRef.current;
    lastXRef.current = e.clientX;
    dragDeltaRef.current += dx * 0.01;
  };

  const stopDragging = () => {
    setDragging(false);
  };

  if (status === "checking") {
    return (
        <div className="w-full h-[600px] rounded-xl overflow-hidden flex items-center justify-center">
          <p className="text-sm text-neutral-500">Laster modell...</p>
        </div>
    );
  }

  if (status === "missing") {
    return (
        <div className="w-full h-[600px] rounded-xl overflow-hidden flex items-center justify-center border border-neutral-200">
          <p className="text-sm text-neutral-500">
            Kunne ikke laste modellen.
          </p>
        </div>
    );
  }

  return (
      <div
          className="w-full h-[600px] rounded-xl overflow-hidden cursor-grab active:cursor-grabbing"
          style={{ background: "transparent" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={stopDragging}
          onPointerLeave={stopDragging}
      >
        <Canvas
            camera={{ fov: 40 }}
            gl={{ alpha: true, antialias: true }}
            style={{ background: "transparent" }}
        >
          <ambientLight intensity={1.2} />
          <directionalLight position={[2, 0, 3]} intensity={1.5} />
          <Suspense fallback={null}>
            <Scene
                url={modelUrl}
                dragging={dragging}
                dragDeltaRef={dragDeltaRef}
            />
          </Suspense>
        </Canvas>
      </div>
  );
}