import { DEFAULT_ZOOM, MIN_ZOOM, MAX_ZOOM } from '../config.js';

export function createCamera(worldW, worldH) {
  const camera = {
    x: worldW * 0.5,
    y: worldH * 0.5,
    zoom: DEFAULT_ZOOM,
    targetZoom: DEFAULT_ZOOM,
    shakeTime: 0,
    shakeIntensity: 0,
    shakeOffsetX: 0,
    shakeOffsetY: 0,

    snapTo(tx, ty) {
      this.x = tx;
      this.y = ty;
    },

    follow(tx, ty, dt, viewportW = window.innerWidth, viewportH = window.innerHeight) {
      // Smooth exponential follow (crisp yet buttery at 60 FPS)
      const smoothing = 1 - Math.exp(-Math.min(dt, 0.1) * 10);
      this.x += (tx - this.x) * smoothing;
      this.y += (ty - this.y) * smoothing;

      // Smooth zoom interpolation
      const zoomLerp = 1 - Math.exp(-Math.min(dt, 0.1) * 12);
      this.zoom += (this.targetZoom - this.zoom) * zoomLerp;
      if (Math.abs(this.zoom - this.targetZoom) < 0.005) {
        this.zoom = this.targetZoom;
      }

      // Clamp camera cleanly within world boundaries so zero black void shows
      const halfViewW = viewportW / (2 * this.zoom);
      const halfViewH = viewportH / (2 * this.zoom);

      if (worldW <= halfViewW * 2) {
        this.x = worldW * 0.5;
      } else {
        this.x = Math.max(halfViewW, Math.min(worldW - halfViewW, this.x));
      }

      if (worldH <= halfViewH * 2) {
        this.y = worldH * 0.5;
      } else {
        this.y = Math.max(halfViewH, Math.min(worldH - halfViewH, this.y));
      }

      // Camera shake decay (e.g., UC Seal curse rumble / Stadium cheer!)
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        const decay = this.shakeTime > 0 ? this.shakeIntensity * (this.shakeTime / 0.35) : 0;
        this.shakeOffsetX = (Math.random() * 2 - 1) * decay;
        this.shakeOffsetY = (Math.random() * 2 - 1) * decay;
      } else {
        this.shakeOffsetX = 0;
        this.shakeOffsetY = 0;
      }
    },

    setZoom(z, immediate = false) {
      const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(z) || DEFAULT_ZOOM));
      this.targetZoom = clamped;
      if (immediate) this.zoom = clamped;
    },

    shake(amt = 3, duration = 0.35) {
      this.shakeIntensity = Math.max(this.shakeIntensity, amt);
      this.shakeTime = Math.max(this.shakeTime, duration);
    },

    screenToWorld(sx, sy, vw, vh) {
      const wx = (sx - vw * 0.5) / this.zoom + this.x;
      const wy = (sy - vh * 0.5) / this.zoom + this.y;
      return { x: wx, y: wy };
    },

    worldToScreen(wx, wy, vw, vh) {
      const sx = (wx - this.x + this.shakeOffsetX) * this.zoom + vw * 0.5;
      const sy = (wy - this.y + this.shakeOffsetY) * this.zoom + vh * 0.5;
      return { x: sx, y: sy };
    },

    getVisibleBounds(vw, vh, padPx = 48) {
      const halfW = vw / (2 * this.zoom) + padPx;
      const halfH = vh / (2 * this.zoom) + padPx;
      return {
        left: this.x - halfW,
        right: this.x + halfW,
        top: this.y - halfH,
        bottom: this.y + halfH,
      };
    },
  };

  return camera;
}
