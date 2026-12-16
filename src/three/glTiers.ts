/** Settings for the WebGL context, from richest to plainest. The first one this device accepts is used,
 *  so a browser that refuses antialiasing or the high-power GPU still gets the 3D room. */
export const GL_TIERS: WebGLContextAttributes[] = [
  { antialias: true, powerPreference: 'high-performance' },
  { antialias: true },
  { antialias: false, powerPreference: 'low-power' },
  {},
];
