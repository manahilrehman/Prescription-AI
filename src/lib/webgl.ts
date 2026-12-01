/**
 * Detects whether WebGL rendering is available in the current browser environment.
 * Used to provide a graceful 2D/CSS fallback when WebGL is unsupported or disabled.
 */
export function isWebGLAvailable(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    return Boolean(gl && gl instanceof WebGLRenderingContext || (typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext));
  } catch {
    return false;
  }
}

/**
 * Determines a conservative DPR (device pixel ratio) ceiling so 3D scenes stay
 * smooth on laptops, tablets, and mobile devices.
 */
export function getOptimalDpr(): [number, number] {
  if (typeof window === "undefined") return [1, 1.5];
  const isSmallViewport = window.innerWidth < 768;
  return isSmallViewport ? [1, 1.25] : [1, 1.75];
}
