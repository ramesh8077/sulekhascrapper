/**
 * [SC-3] Browser Fingerprint Spoofing scripts.
 * Injected into Playwright context via addInitScript.
 */

export const FINGERPRINT_SCRIPT = `
  // Canvas Noise Injection
  const origToDataURL = HTMLCanvasElement.prototype.toDataURL;
  HTMLCanvasElement.prototype.toDataURL = function(type, ...args) {
    const context = this.getContext('2d');
    if (context) {
      context.fillStyle = 'rgba(255,255,255,0.01)';
      context.fillRect(0, 0, 1, 1);
    }
    return origToDataURL.apply(this, [type, ...args]);
  };

  // WebGL Spoofing
  const origGetParameter = WebGLRenderingContext.prototype.getParameter;
  WebGLRenderingContext.prototype.getParameter = function(parameter) {
    // UNMASKED_VENDOR_WEBGL
    if (parameter === 37445) return 'Intel Inc.';
    // UNMASKED_RENDERER_WEBGL
    if (parameter === 37446) return 'Intel Iris OpenGL Engine';
    return origGetParameter.call(this, parameter);
  };

  // Navigator Randomization
  const PLATFORMS = ["Win32", "MacIntel", "Linux x86_64"];
  const platform = PLATFORMS[Math.floor(Math.random() * PLATFORMS.length)];
  const cores = [4, 8, 12, 16][Math.floor(Math.random() * 4)];
  const memory = [4, 8, 16][Math.floor(Math.random() * 3)];

  Object.defineProperty(navigator, 'platform', { get: () => platform });
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => cores });
  Object.defineProperty(navigator, 'deviceMemory', { get: () => memory });
  Object.defineProperty(navigator, 'languages', { get: () => ['en-IN', 'hi', 'en-US'] });
  
  // Webdriver stealth
  Object.defineProperty(navigator, 'webdriver', { get: () => false });
`;
