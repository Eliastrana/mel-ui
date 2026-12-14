// components/meloyverse/MeloymojiPin.tsx
import { Suspense, useLayoutEffect, useRef, useState } from "react";
import { Canvas, useLoader, useThree } from "@react-three/fiber";
import { GLTFLoader } from "three-stdlib";
import * as THREE from "three";

function MiniAvatarModel({ url }: { url: string }) {
  const gltf = useLoader(GLTFLoader, url);
  const { camera } = useThree();
  const wrapperRef = useRef<THREE.Group>(null);
  const [sceneClone] = useState(() => gltf.scene.clone(true));

  useLayoutEffect(() => {
    const box = new THREE.Box3().setFromObject(sceneClone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    if (wrapperRef.current) {
      wrapperRef.current.position.set(-center.x, -box.min.y, -center.z);
    }

    const height = size.y || 1;
    const persp = camera as THREE.PerspectiveCamera;
    if (!persp.isPerspectiveCamera) return;

    const fov = (persp.fov * Math.PI) / 180;
    const distance = height / 2 / Math.tan(fov / 2);

    const targetY = height * 0.5;
    const camY = height * 2.0;
    const camZ = distance * 0.5;

    persp.position.set(0, camY, camZ);
    persp.lookAt(0, targetY, 0);
    persp.updateProjectionMatrix();
  }, [sceneClone, camera]);

  return (
    <group ref={wrapperRef}>
      <primitive object={sceneClone} />
    </group>
  );
}

export default function MeloymojiPin({ modelUrl }: { modelUrl: string }) {
  return (
    <div className="h-32 w-16 overflow-hidden">
      <Canvas
        frameloop="demand"
        camera={{ fov: 40 }}
        gl={{ alpha: true, antialias: true }}
        style={{ width: "100%", height: "100%", background: "transparent" }}
      >
        <ambientLight intensity={1.2} />
        <directionalLight position={[2, 0, 3]} intensity={1.5} />
        <Suspense fallback={null}>
          <MiniAvatarModel url={modelUrl} />
        </Suspense>
      </Canvas>
    </div>
  );
}
