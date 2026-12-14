// components/meloyverse/HousePin.tsx
import { Suspense, useLayoutEffect, useRef, useState } from "react";
import { Canvas, useLoader, useThree } from "@react-three/fiber";
import { GLTFLoader } from "three-stdlib";
import * as THREE from "three";

type HouseModelProps = {
  url: string;
  rotationY?: number;
};

function HouseModel({ url, rotationY = Math.PI }: HouseModelProps) {
  const gltf = useLoader(GLTFLoader, url);
  const { camera } = useThree();
  const wrapperRef = useRef<THREE.Group>(null);
  const [sceneClone] = useState(() => gltf.scene.clone(true));

  useLayoutEffect(() => {
    // Sørg for at transforms er oppdatert
    sceneClone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(sceneClone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    if (wrapperRef.current) {
      // Sett huset slik at det står på "bakken" og er sentrert
      wrapperRef.current.position.set(-center.x, -box.min.y, -center.z);
      wrapperRef.current.rotation.set(0, rotationY, 0);
    }

    const height = size.y || 1;
    const persp = camera as THREE.PerspectiveCamera;
    if (!persp.isPerspectiveCamera) return;

    // 🔁 Samme perspektiv-logikk som MeløymojiPin
    const fov = (persp.fov * Math.PI) / 180;
    const distance = height / 2 / Math.tan(fov / 2);

    const targetY = height * 0.5;
    const camY = height * 2.0;
    const camZ = distance * 0.5; // ganske nært → mer zoomet inn

    persp.position.set(0, camY, camZ);
    persp.lookAt(0, targetY, 0);
    persp.updateProjectionMatrix();
  }, [sceneClone, camera, rotationY]);

  return (
    <group ref={wrapperRef}>
      <primitive object={sceneClone} />
    </group>
  );
}

type HousePinProps = {
  modelUrl: string;
  rotationY?: number;
};

export default function HousePin({ modelUrl, rotationY }: HousePinProps) {
  return (
    // 🔎 Større container → ca. dobbelt så stor visning
    <div className="h-14 w-14 overflow-hidden">
      <Canvas
        frameloop="demand"
        camera={{ fov: 40 }}
        gl={{ alpha: true, antialias: true }}
        style={{ width: "100%", height: "100%", background: "transparent" }}
      >
        {/* Lys rigg – lys og tydelig */}
        <ambientLight intensity={1.0} />
        <hemisphereLight
          intensity={1.3}
          groundColor={"#020617"}
          color={"#f9fbff"}
        />
        <directionalLight position={[3, 4, 5]} intensity={2.1} />
        <directionalLight position={[-4, 3, -2]} intensity={1.4} />
        <directionalLight position={[0, 7, 0]} intensity={1.3} />
        <pointLight position={[2, 2, 3]} intensity={1.6} distance={15} />

        <Suspense fallback={null}>
          <HouseModel url={modelUrl} rotationY={rotationY} />
        </Suspense>
      </Canvas>
    </div>
  );
}
