import {
  Box3,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";
import { ThreeMFLoader } from "three/addons/loaders/3MFLoader.js";

function disposeObject(object) {
  object.traverse((child) => {
    if (!child.isMesh) return;
    child.geometry?.dispose();
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    materials.forEach((material) => material?.dispose());
  });
}

export async function mountModelPreview(container, record, onStatus, signal, options = {}) {
  const {
    interactionMode = "hover",
    enableZoom = true,
    initialViewPosition,
    initialModelRotation,
    rotationDirection = "right",
    onViewPositionChange,
    onModelRotationChange,
  } = options;
  const scene = new Scene();
  const camera = new PerspectiveCamera(36, 1, 0.01, 1000);
  camera.position.set(0, 0, 4);
  scene.add(new HemisphereLight(0xfff4ea, 0x746e82, 2.2));

  const keyLight = new DirectionalLight(0xffffff, 3.2);
  keyLight.position.set(4, 6, 8);
  scene.add(keyLight);

  const fillLight = new DirectionalLight(0xa7b9ff, 1.5);
  fillLight.position.set(-5, 1, -3);
  scene.add(fillLight);

  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  container.replaceChildren(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = false;
  controls.enablePan = false;
  controls.enableZoom = enableZoom;
  controls.autoRotate = false;
  controls.autoRotateSpeed = rotationDirection === "left" ? -2 : 2;
  controls.minDistance = 1.5;
  controls.maxDistance = 7;

  let model;
  let modelPivot;
  let modelRadius = 0;
  let hasHomePosition = false;
  let isReturning = false;
  let returnStartTime = 0;
  const homeCameraPosition = new Vector3();
  const homeTarget = new Vector3();
  const returnFromTarget = new Vector3();
  const returnFromDirection = new Vector3();
  const returnHomeDirection = new Vector3();
  const returnDirection = new Vector3();
  let returnFromDistance = 0;
  let returnHomeDistance = 0;
  let pointerInteraction = false;
  let rotationInteraction = false;
  let rotationPointerId = -1;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let interactionBlocked = false;
  let frameId = 0;
  let disposed = false;
  const beginReturnToHome = () => {
    if (!hasHomePosition) return;
    returnFromTarget.copy(controls.target);
    returnFromDirection.copy(camera.position).sub(returnFromTarget).normalize();
    returnHomeDirection.copy(homeCameraPosition).sub(homeTarget).normalize();
    returnFromDistance = camera.position.distanceTo(controls.target);
    returnHomeDistance = homeCameraPosition.distanceTo(homeTarget);
    returnStartTime = window.performance.now();
    isReturning =
      camera.position.distanceToSquared(homeCameraPosition) > 1e-8 ||
      controls.target.distanceToSquared(homeTarget) > 1e-8;
  };
  const markPointerInteraction = (event) => {
    if (event.button !== 0 && event.pointerType !== "touch") return;
    pointerInteraction = true;
    interactionBlocked = true;
    controls.autoRotate = false;
    if (interactionMode !== "editor" || !event.ctrlKey || !modelPivot) return;
    rotationInteraction = true;
    rotationPointerId = event.pointerId;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    event.preventDefault();
    event.stopImmediatePropagation();
    renderer.domElement.setPointerCapture(event.pointerId);
  };
  const handlePointerMove = (event) => {
    if (!rotationInteraction || event.pointerId !== rotationPointerId) return;
    modelPivot.rotation.y += (event.clientX - lastPointerX) * 0.01;
    modelPivot.rotation.x += (event.clientY - lastPointerY) * 0.01;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  const finishModelRotation = (event) => {
    if (!rotationInteraction || event.pointerId !== rotationPointerId) return;
    rotationInteraction = false;
    rotationPointerId = -1;
    pointerInteraction = false;
    onModelRotationChange?.({
      x: modelPivot.rotation.x,
      y: modelPivot.rotation.y,
      z: modelPivot.rotation.z,
    });
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  const handlePointerEnter = (event) => {
    if (event.pointerType === "touch") return;
    isReturning = false;
    controls.autoRotate =
      interactionMode === "hover" && !interactionBlocked;
  };
  const handlePointerLeave = () => {
    interactionBlocked = false;
    controls.autoRotate = false;
    if (interactionMode === "hover" && !pointerInteraction) beginReturnToHome();
  };
  renderer.domElement.addEventListener("pointerdown", markPointerInteraction, true);
  renderer.domElement.addEventListener("pointermove", handlePointerMove, true);
  renderer.domElement.addEventListener("pointerup", finishModelRotation, true);
  renderer.domElement.addEventListener("pointercancel", finishModelRotation, true);
  renderer.domElement.addEventListener("pointerenter", handlePointerEnter);
  renderer.domElement.addEventListener("pointerleave", handlePointerLeave);
  controls.addEventListener("start", () => {
    if (pointerInteraction) {
      isReturning = false;
      controls.autoRotate = false;
    }
  });
  controls.addEventListener("end", () => {
    if (!pointerInteraction) return;
    pointerInteraction = false;
    if (!hasHomePosition) return;
    if (interactionMode === "editor") {
      onViewPositionChange?.({
        azimuth: controls.getAzimuthalAngle(),
        polar: controls.getPolarAngle(),
      });
      return;
    }
    beginReturnToHome();
  });
  const fitCamera = () => {
    if (!modelRadius) return;
    const verticalHalfFov = (camera.fov * Math.PI) / 360;
    const horizontalHalfFov = Math.atan(
      Math.tan(verticalHalfFov) * camera.aspect,
    );
    const limitingHalfFov = Math.min(verticalHalfFov, horizontalHalfFov);
    const distance = (modelRadius / Math.sin(limitingHalfFov)) * 1.15;
    const direction = camera.position.clone().sub(controls.target).normalize();
    camera.position.copy(controls.target).addScaledVector(direction, distance);
    controls.maxDistance = Math.max(7, distance * 2);
    if (hasHomePosition) {
      const homeDirection = homeCameraPosition.clone().sub(homeTarget).normalize();
      homeCameraPosition.copy(homeTarget).addScaledVector(homeDirection, distance);
    }
    controls.update();
  };
  const resize = () => {
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    fitCamera();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    signal?.removeEventListener("abort", cleanup);
    window.cancelAnimationFrame(frameId);
    resizeObserver.disconnect();
    renderer.domElement.removeEventListener("pointerdown", markPointerInteraction, true);
    renderer.domElement.removeEventListener("pointermove", handlePointerMove, true);
    renderer.domElement.removeEventListener("pointerup", finishModelRotation, true);
    renderer.domElement.removeEventListener("pointercancel", finishModelRotation, true);
    renderer.domElement.removeEventListener("pointerenter", handlePointerEnter);
    renderer.domElement.removeEventListener("pointerleave", handlePointerLeave);
    controls.dispose();
    if (model) disposeObject(model);
    renderer.dispose();
    container.replaceChildren();
  };
  signal?.addEventListener("abort", cleanup, { once: true });

  const render = () => {
    if (disposed) return;
    frameId = window.requestAnimationFrame(render);
    if (isReturning) {
      const progress = Math.min((window.performance.now() - returnStartTime) / 520, 1);
      const easedProgress = 1 - (1 - progress) ** 3;
      controls.target.lerpVectors(returnFromTarget, homeTarget, easedProgress);
      returnDirection.copy(returnFromDirection).lerp(returnHomeDirection, easedProgress).normalize();
      const distance =
        returnFromDistance + (returnHomeDistance - returnFromDistance) * easedProgress;
      camera.position.copy(controls.target).addScaledVector(returnDirection, distance);
      if (progress === 1) isReturning = false;
    }
    controls.update();
    renderer.render(scene, camera);
  };
  render();

  try {
    const name = record.name || "";
    const extension = name.split(".").pop()?.toLowerCase();
    const buffer = await record.file.arrayBuffer();
    if (disposed) return cleanup;

    if (extension === "stl") {
      const geometry = new STLLoader().parse(buffer);
      geometry.computeVertexNormals();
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

    const modelScale = 1.7 / largestSide;
    model.scale.multiplyScalar(modelScale);
    model.updateMatrixWorld(true);
    const scaledBounds = new Box3().setFromObject(model);
    const scaledSize = scaledBounds.getSize(new Vector3());
    model.position.sub(scaledBounds.getCenter(new Vector3()));
    model.updateMatrixWorld(true);
    modelRadius = scaledSize.length() / 2;
    modelPivot = new Group();
    modelPivot.rotation.set(
      Number.isFinite(initialModelRotation?.x) ? initialModelRotation.x : 0,
      Number.isFinite(initialModelRotation?.y) ? initialModelRotation.y : 0,
      Number.isFinite(initialModelRotation?.z) ? initialModelRotation.z : 0,
    );
    modelPivot.add(model);
    scene.add(modelPivot);
    camera.position.set(1, 0.8, 1);
    controls.target.set(0, 0, 0);
    fitCamera();
    if (
      Number.isFinite(initialViewPosition?.azimuth) &&
      Number.isFinite(initialViewPosition?.polar)
    ) {
      const distance = camera.position.distanceTo(controls.target);
      camera.position
        .setFromSphericalCoords(
          distance,
          Math.max(0.01, Math.min(Math.PI - 0.01, initialViewPosition.polar)),
          initialViewPosition.azimuth,
        )
        .add(controls.target);
      controls.update();
    }
    homeCameraPosition.copy(camera.position);
    homeTarget.copy(controls.target);
    hasHomePosition = true;
    onStatus(
      interactionMode === "editor"
        ? "Drag to set the starting view · Ctrl-drag to rotate the model"
        : "Hover to turn around · drag to orbit · release to reset",
    );

    return cleanup;
  } catch (error) {
    cleanup();
    throw error;
  }
}
