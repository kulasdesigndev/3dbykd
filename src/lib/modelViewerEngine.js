import {
  Box3,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Quaternion,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { STLLoader } from "three/addons/loaders/STLLoader.js";
import { ThreeMFLoader } from "three/addons/loaders/3MFLoader.js";

const ROTATION_SPEED = (Math.PI * 2) / 210;
const DAMPING = 0.08;
const PRESET_DURATION = 400;

function disposeObject(object) {
  object.traverse((child) => {
    if (!child.isMesh) return;
    child.geometry?.dispose();
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    materials.forEach((material) => material?.dispose());
  });
}

function isQuaternionArray(value) {
  return (
    Array.isArray(value) &&
    value.length === 4 &&
    value.every(Number.isFinite) &&
    Math.hypot(...value) > 0
  );
}

function getPresetQuaternion(preset) {
  const yAxis = new Vector3(0, 1, 0);
  const xAxis = new Vector3(1, 0, 0);
  switch (preset) {
    case "back":
      return new Quaternion().setFromAxisAngle(yAxis, Math.PI);
    case "left":
      return new Quaternion().setFromAxisAngle(yAxis, Math.PI / 2);
    case "right":
      return new Quaternion().setFromAxisAngle(yAxis, -Math.PI / 2);
    case "top":
      return new Quaternion().setFromAxisAngle(xAxis, Math.PI / 2);
    case "bottom":
      return new Quaternion().setFromAxisAngle(xAxis, -Math.PI / 2);
    case "isometric": {
      const rotateY = new Quaternion().setFromAxisAngle(yAxis, Math.PI / 4);
      const rotateX = new Quaternion().setFromAxisAngle(
        xAxis,
        (35.264 * Math.PI) / 180,
      );
      return rotateX.multiply(rotateY);
    }
    case "front":
    default:
      return new Quaternion();
  }
}

function normalizeAngle(angle) {
  const fullTurn = Math.PI * 2;
  return ((angle + Math.PI) % fullTurn + fullTurn) % fullTurn - Math.PI;
}

export async function mountModelPreview(
  container,
  record,
  onStatus,
  signal,
  options = {},
) {
  const {
    editable = false,
    initialOrientation = null,
    onOrientationChange,
    onModelInfo,
  } = options;
  const scene = new Scene();
  const spinGroup = new Group();
  const orientGroup = new Group();
  const cameraTarget = new Vector3();
  scene.add(spinGroup);
  spinGroup.add(orientGroup);

  const camera = new PerspectiveCamera(36, 1, 0.01, 1000);
  camera.up.set(0, 1, 0);
  camera.position.set(1, 0, 1);
  camera.lookAt(0, 0, 0);
  scene.add(new HemisphereLight(0xfff4ea, 0x746e82, 2.2));

  const keyLight = new DirectionalLight(0xffffff, 3.2);
  keyLight.position.set(4, 6, 8);
  scene.add(keyLight);

  const fillLight = new DirectionalLight(0xa7b9ff, 1.5);
  fillLight.position.set(-5, 1, -3);
  scene.add(fillLight);

  const renderer = new WebGLRenderer({ alpha: true, antialias: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.touchAction = "none";
  container.replaceChildren(renderer.domElement);

  let model;
  let modelRadius = 0;
  let spinVelocity = 0;
  let isDragging = false;
  let snapping = false;
  let pointerId = null;
  let pointerAction = "rotate";
  let lastPointerX = 0;
  let lastPointerY = 0;
  let lastPointerMoveTime = 0;
  let orientationAnimation = null;
  let previousFrameTime;
  let frameId = 0;
  let disposed = false;
  let idleSnapTimeout = 0;
  let renderFrame;

  const requestRender = () => {
    if (!disposed && !document.hidden && !frameId && renderFrame) {
      frameId = window.requestAnimationFrame(renderFrame);
    }
  };

  const scheduleIdleSnap = () => {
    if (editable || disposed || idleSnapTimeout) return;
    idleSnapTimeout = window.setTimeout(() => {
      idleSnapTimeout = 0;
      if (disposed || isDragging || Math.abs(spinVelocity) > 0.001) return;
      if (Math.abs(normalizeAngle(spinGroup.rotation.y)) <= 0.001) return;
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        spinGroup.rotation.y = 0;
      } else {
        snapping = true;
      }
      requestRender();
    }, 1000);
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      window.cancelAnimationFrame(frameId);
      frameId = 0;
    } else {
      requestRender();
    }
  };

  const recenterOrientedModel = () => {
    orientGroup.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(model);
    orientGroup.position.sub(bounds.getCenter(new Vector3()));
    orientGroup.updateMatrixWorld(true);
    return new Box3().setFromObject(model);
  };

  const fitCamera = () => {
    if (!modelRadius) return;
    const verticalHalfFov = (camera.fov * Math.PI) / 360;
    const horizontalHalfFov = Math.atan(
      Math.tan(verticalHalfFov) * camera.aspect,
    );
    const limitingHalfFov = Math.min(verticalHalfFov, horizontalHalfFov);
    const distance = (modelRadius / Math.sin(limitingHalfFov)) * 1.15;
    cameraTarget.set(0, 0, 0);
    camera.position.set(distance / Math.SQRT2, 0, distance / Math.SQRT2).add(cameraTarget);
    camera.lookAt(cameraTarget);
    camera.updateMatrixWorld(true);
  };

  const zoomBy = (factor) => {
    if (!modelRadius) return;
    const offset = camera.position.clone().sub(cameraTarget);
    const distance = offset.length();
    const nextDistance = Math.min(
      modelRadius * 10,
      Math.max(modelRadius * 1.08, distance * factor),
    );
    offset.setLength(nextDistance);
    camera.position.copy(cameraTarget).add(offset);
    camera.lookAt(cameraTarget);
    requestRender();
  };

  const getModelInfo = (root) => {
    let triangles = 0;
    const materials = new Set();
    root.traverse((child) => {
      if (!child.isMesh) return;
      const geometry = child.geometry;
      const positionCount = geometry?.attributes?.position?.count || 0;
      const indexCount = geometry?.index?.count || positionCount;
      triangles += Math.floor(indexCount / 3);
      (Array.isArray(child.material) ? child.material : [child.material])
        .forEach((material) => {
          if (material) materials.add(material);
        });
    });
    return { triangles, materials: materials.size };
  };

  const resize = () => {
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    fitCamera();
    requestRender();
  };

  const onPointerDown = (event) => {
    if (!model) return;
    if (editable && event.button !== 0 && event.pointerType !== "touch") return;
    if (!editable && event.button !== 0 && event.button !== 1 && event.button !== 2 && event.pointerType !== "touch") return;
    if (editable) orientationAnimation = null;
    else {
      window.clearTimeout(idleSnapTimeout);
      idleSnapTimeout = 0;
      snapping = false;
    }
    pointerAction = !editable && (event.button === 1 || event.button === 2 || event.shiftKey)
      ? "pan"
      : "rotate";
    pointerId = event.pointerId;
    isDragging = true;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    lastPointerMoveTime = window.performance.now();
    spinVelocity = 0;
    renderer.domElement.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  const onPointerMove = (event) => {
    if (event.pointerId !== pointerId) return;
    const deltaX = event.clientX - lastPointerX;
    const deltaY = event.clientY - lastPointerY;
    const now = window.performance.now();
    const moveDelta = Math.max((now - lastPointerMoveTime) / 1000, 1 / 240);
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    lastPointerMoveTime = now;
    if (editable) {
      const cameraUp = new Vector3(0, 1, 0);
      const cameraRight = new Vector3().setFromMatrixColumn(
        camera.matrixWorld,
        0,
      ).normalize();
      const horizontalRotation = new Quaternion().setFromAxisAngle(
        cameraUp,
        deltaX * ROTATION_SPEED,
      );
      const verticalRotation = new Quaternion().setFromAxisAngle(
        cameraRight,
        deltaY * ROTATION_SPEED,
      );
      orientGroup.quaternion
        .premultiply(horizontalRotation)
        .premultiply(verticalRotation)
        .normalize();
      recenterOrientedModel();
    } else if (pointerAction === "pan") {
      camera.updateMatrixWorld(true);
      const cameraRight = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0).normalize();
      const cameraUp = new Vector3().setFromMatrixColumn(camera.matrixWorld, 1).normalize();
      const panScale = camera.position.distanceTo(cameraTarget) / Math.max(container.clientHeight, 1);
      const panX = -deltaX * panScale;
      const panY = deltaY * panScale;
      cameraTarget.addScaledVector(cameraRight, panX).addScaledVector(cameraUp, panY);
      camera.position.addScaledVector(cameraRight, panX).addScaledVector(cameraUp, panY);
      camera.lookAt(cameraTarget);
    } else {
      const rotation = deltaX * ROTATION_SPEED;
      spinGroup.rotation.y += rotation;
      if (deltaX !== 0) {
        spinVelocity = (rotation / moveDelta) * DAMPING;
      }
      snapping = false;
    }
    event.preventDefault();
    requestRender();
  };

  const finishPointer = (event, releaseCapture) => {
    if (pointerId === null || (event && event.pointerId !== pointerId)) return;
    const releasedPointerId = pointerId;
    pointerId = null;
    isDragging = false;
    if (
      releaseCapture &&
      renderer.domElement.hasPointerCapture(releasedPointerId)
    ) {
      renderer.domElement.releasePointerCapture(releasedPointerId);
    }
    if (editable && model) {
      onOrientationChange?.(orientGroup.quaternion.toArray());
    } else {
      requestRender();
    }
  };
  const onPointerUp = (event) => finishPointer(event, true);
  const onLostPointerCapture = (event) => finishPointer(event, false);
  const onWindowBlur = () => finishPointer(null, true);
  const onPointerLeave = (event) => {
    if (
      pointerId === event.pointerId &&
      renderer.domElement.hasPointerCapture(event.pointerId)
    ) {
      return;
    }
    finishPointer(event, false);
  };
  const onWheel = (event) => {
    if (!model || editable) return;
    event.preventDefault();
    zoomBy(Math.exp(event.deltaY * 0.001));
  };
  const onContextMenu = (event) => event.preventDefault();

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerup", onPointerUp);
  renderer.domElement.addEventListener("pointercancel", onPointerUp);
  renderer.domElement.addEventListener("pointerleave", onPointerLeave);
  if (!editable) {
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });
    renderer.domElement.addEventListener("contextmenu", onContextMenu);
  }
  if (!editable) {
    renderer.domElement.addEventListener(
      "lostpointercapture",
      onLostPointerCapture,
    );
    window.addEventListener("blur", onWindowBlur);
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    signal?.removeEventListener("abort", cleanup);
    window.cancelAnimationFrame(frameId);
    resizeObserver.disconnect();
    renderer.domElement.removeEventListener("pointerdown", onPointerDown);
    renderer.domElement.removeEventListener("pointermove", onPointerMove);
    renderer.domElement.removeEventListener("pointerup", onPointerUp);
    renderer.domElement.removeEventListener("pointercancel", onPointerUp);
    renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
    if (!editable) {
      renderer.domElement.removeEventListener("wheel", onWheel);
      renderer.domElement.removeEventListener("contextmenu", onContextMenu);
      renderer.domElement.removeEventListener(
        "lostpointercapture",
        onLostPointerCapture,
      );
      window.removeEventListener("blur", onWindowBlur);
    }
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.clearTimeout(idleSnapTimeout);
    if (model) disposeObject(model);
    renderer.dispose();
    container.replaceChildren();
  };
  cleanup.zoomIn = () => zoomBy(0.8);
  cleanup.zoomOut = () => zoomBy(1.25);
  cleanup.resetView = () => {
    orientationAnimation = null;
    spinGroup.rotation.set(0, 0, 0);
    spinVelocity = 0;
    snapping = false;
    window.clearTimeout(idleSnapTimeout);
    idleSnapTimeout = 0;
    fitCamera();
    requestRender();
  };
  cleanup.setOrientationPreset = (preset) => {
    if (!editable || !model) return;
    orientationAnimation = {
      start: orientGroup.quaternion.clone(),
      target: getPresetQuaternion(preset),
      startTime: window.performance.now(),
    };
    requestRender();
  };
  signal?.addEventListener("abort", cleanup, { once: true });
  document.addEventListener("visibilitychange", onVisibilityChange);

  renderFrame = (frameTime) => {
    frameId = 0;
    const delta = previousFrameTime === undefined
      ? 0
      : Math.min(Math.max((frameTime - previousFrameTime) / 1000, 0), 0.1);
    previousFrameTime = frameTime;
    if (disposed) return;
    if (editable && orientationAnimation) {
      const progress = Math.min(
        (window.performance.now() - orientationAnimation.startTime) / PRESET_DURATION,
        1,
      );
      const easedProgress = 1 - (1 - progress) ** 3;
      orientGroup.quaternion.slerpQuaternions(
        orientationAnimation.start,
        orientationAnimation.target,
        easedProgress,
      );
      recenterOrientedModel();
      if (progress === 1) {
        orientationAnimation = null;
        onOrientationChange?.(orientGroup.quaternion.toArray());
      }
    } else if (!editable) {
      if (isDragging || Math.abs(spinVelocity) > 0.001) {
        snapping = false;
      }

      if (!isDragging && Math.abs(spinVelocity) > 0.001) {
        spinGroup.rotation.y += spinVelocity * delta;
      }
      spinVelocity *= Math.exp(-delta * 6);
      if (Math.abs(spinVelocity) <= 0.001) spinVelocity = 0;

      if (snapping) {
        spinGroup.rotation.y = normalizeAngle(spinGroup.rotation.y);
        spinGroup.rotation.y +=
          (0 - spinGroup.rotation.y) * (1 - Math.exp(-delta * 4));
        if (Math.abs(spinGroup.rotation.y) < 0.001) {
          spinGroup.rotation.y = 0;
          snapping = false;
        }
      }
    }
    renderer.render(scene, camera);
    if (editable && orientationAnimation) {
      requestRender();
    } else if (!editable) {
      if (snapping || (!isDragging && Math.abs(spinVelocity) > 0.001)) {
        requestRender();
      } else if (!isDragging) {
        scheduleIdleSnap();
      }
    }
  };
  requestRender();

  try {
    const name = record.name || "";
    const extension = name.split(".").pop()?.toLowerCase();
    const buffer = record.buffer ?? await record.file.arrayBuffer();
    if (disposed) return cleanup;

    if (extension === "stl") {
      const geometry = new STLLoader().parse(buffer);
      const material = new MeshStandardMaterial({
        color: 0xef554c,
        roughness: 0.56,
        metalness: 0.04,
      });
      model = new Mesh(geometry, material);
    } else if (extension === "3mf") {
      model = new ThreeMFLoader().parse(buffer);
    } else {
      throw new Error("Choose a supported .stl or .3mf model file.");
    }

    if (disposed) {
      disposeObject(model);
      return () => {};
    }

    model.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(model);
    const size = bounds.getSize(new Vector3());
    const largestSide = Math.max(size.x, size.y, size.z);
    if (!Number.isFinite(largestSide) || largestSide <= 0) {
      throw new Error("This 3D model does not contain a printable mesh.");
    }

    model.scale.multiplyScalar(1.7 / largestSide);
    model.updateMatrixWorld(true);
    const scaledBounds = new Box3().setFromObject(model);
    model.position.sub(scaledBounds.getCenter(new Vector3()));
    model.updateMatrixWorld(true);
    orientGroup.add(model);

    if (isQuaternionArray(initialOrientation)) {
      orientGroup.quaternion.fromArray(initialOrientation).normalize();
    }
    const orientedBounds = recenterOrientedModel();
    modelRadius = orientedBounds.getSize(new Vector3()).length() / 2;
    const modelInfo = getModelInfo(model);
    const pixelRatioScale = modelInfo.triangles > 750_000
      ? 0.72
      : modelInfo.triangles > 300_000
        ? 0.88
        : 1;
    renderer.setPixelRatio(
      Math.max(
        0.7,
        Math.min(window.devicePixelRatio || 1, 1.25) * pixelRatioScale,
      ),
    );
    resize();
    onStatus(
      editable
        ? "Drag to set the starting view · Save to keep your changes"
        : "Drag to orbit · scroll to zoom · right-drag to pan",
    );
    onModelInfo?.(modelInfo);

    return cleanup;
  } catch (error) {
    cleanup();
    throw error;
  }
}
