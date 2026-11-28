"use client";

import { useEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";
import type { AnimationName } from "@/lib/steps";

interface DoctorModelProps {
  animationName: AnimationName;
  position: [number, number, number];
  scale: number;
  rotationY: number;
  replayKey: number;
  onViewportMetrics?: (metrics: {
    viewportWidth: number;
    viewportHeight: number;
    feetY: number;
    baseX: number;
  }) => void;
}

// Root nodes in BahanWeb.glb (node_0 -90deg + Node_0 -15deg) rotate the mesh sideways.
// +Math.PI / 2 (+ 15deg) turns the character to face the user.
export const DEFAULT_DOCTOR_ROTATION_Y = Math.PI / 2 + (15 * Math.PI) / 180;

export default function DoctorModel({
  animationName,
  position,
  scale,
  rotationY,
  replayKey,
  onViewportMetrics,
}: DoctorModelProps) {
  const root = useRef<THREE.Group>(null!);
  const { scene, animations } = useGLTF("/models/BahanWeb.glb");
  const viewport = useThree((s) => s.viewport);

  // Clone clips and shift all track keyframes to start at t = 0
  const clips = useMemo(() => {
    return animations.map((clip) => {
      const cloned = clip.clone();
      cloned.tracks.forEach((track) => {
        if (track.times.length > 0 && track.times[0] > 0) {
          const offset = track.times[0];
          for (let i = 0; i < track.times.length; i++) {
            track.times[i] -= offset;
          }
        }
      });
      cloned.resetDuration();
      return cloned;
    });
  }, [animations]);

  const { actions } = useAnimations(clips, root);

  // Compute bounding box from skinned mesh & viewport height (no guessed numbers)
  const { normScale, normOffset, defaultFeetY, defaultBaseX } = useMemo(() => {
    scene.traverse((obj) => {
      if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
        (obj as THREE.SkinnedMesh).frustumCulled = false;
      }
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).castShadow = true;
        (obj as THREE.Mesh).receiveShadow = false;
      }
    });

    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const safeHeight = size.y > 0.001 ? size.y : 1;
    // Target ~76% of 3D viewport height so full body is visible above bottom panel
    const targetHeight = viewport.height * 0.76;
    const computedScale = targetHeight / safeHeight;
    const offset: [number, number, number] = [
      -center.x * computedScale,
      -box.min.y * computedScale,
      -center.z * computedScale,
    ];
    // Place feet right at the bottom edge of the 3D viewport at model depth;
    // on wide desktop screens, shift doctor slightly left so bottom center panel doesn't cover them.
    const feetY = -viewport.height / 2;
    const baseX = viewport.width > viewport.height ? -viewport.width * 0.2 : 0;

    return {
      normScale: computedScale,
      normOffset: offset,
      defaultFeetY: feetY,
      defaultBaseX: baseX,
    };
  }, [scene, viewport.height, viewport.width]);

  useEffect(() => {
    onViewportMetrics?.({
      viewportWidth: viewport.width,
      viewportHeight: viewport.height,
      feetY: defaultFeetY,
      baseX: defaultBaseX,
    });
  }, [viewport.width, viewport.height, defaultFeetY, defaultBaseX, onViewportMetrics]);

  // Play requested animation with 0.3s fadeIn/fadeOut
  useEffect(() => {
    const action = actions[animationName];
    if (!action) return;

    action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.3).play();
    return () => {
      action.fadeOut(0.3);
    };
  }, [actions, animationName, replayKey]);

  return (
    <group
      position={[defaultBaseX + position[0], defaultFeetY + position[1], position[2]]}
      scale={[scale, scale, scale]}
      rotation={[0, DEFAULT_DOCTOR_ROTATION_Y + rotationY, 0]}
    >
      <group
        ref={root}
        position={normOffset}
        scale={[normScale, normScale, normScale]}
      >
        <primitive object={scene} />
      </group>
    </group>
  );
}

useGLTF.preload("/models/BahanWeb.glb");
