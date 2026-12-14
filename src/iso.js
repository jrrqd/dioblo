// DIOBLO — Loka Kadhaton · isometric projection and camera.
//
// 2:1 dimetric, the same scheme Diablo 1 used. A tile occupies TILE_W x TILE_H
// on screen and its footprint is a diamond. The camera keeps a world point at
// the centre of the viewport.

import { W, H, TILE_W, TILE_H } from './config.js';

const HW = TILE_W / 2;   // 10
const HH = TILE_H / 2;   // 5

// World tile centre -> screen pixels.
export function isoX(tx, ty) { return (tx - ty) * HW; }
export function isoY(tx, ty) { return (tx + ty) * HH; }

// Depth key. Larger draws later (in front).
export function depthAt(tx, ty) { return tx + ty; }

export class Camera {
  constructor() {
    this.zoom = 1;
    this.canvasScale = 1;
    this.x = 0;          // world tile coords at the viewport centre
    this.y = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.bounds = null;  // { minX, maxX, minY, maxY } in tile units
  }

  // Shared by projection, GL and inverse pointer aiming during giant fights.
  get shakeY(){return this.joltY+(this.giantLift||0);}
  set shakeY(value){this.joltY=value;}

  // Screen position of a world tile centre.
  //
  // `out` avoids allocating. The draw path projects hundreds of points per
  // frame; the short-lived objects that produced were collected by the
  // scavenger in a ~9ms hitch every fifth frame.
  project(tx, ty, out) {
    const p = out || { x: 0, y: 0 };
    p.x = W / 2 + (isoX(tx, ty) - isoX(this.x, this.y)) * this.zoom + this.shakeX;
    p.y = H / 2 + (isoY(tx, ty) - isoY(this.x, this.y)) * this.zoom + this.shakeY;
    return p;
  }

  // Screen pixels -> fractional tile coords.
  unproject(sx, sy) {
    sx=W*.5+(sx-W*.5)/this.canvasScale;
    sy=H*.5+(sy-H*.5)/this.canvasScale;
    const dx = (sx - W / 2 - this.shakeX) / this.zoom + isoX(this.x, this.y);
    const dy = (sy - H / 2 - this.shakeY) / this.zoom + isoY(this.x, this.y);
    const u = dx / HW;
    const v = dy / HH;
    return { tx: (u + v) / 2, ty: (v - u) / 2 };
  }

  // Which tile is under this screen pixel.
  pick(sx, sy) {
    const p = this.unproject(sx, sy);
    return { tx: Math.floor(p.tx), ty: Math.floor(p.ty) };
  }

  // Clamp the camera so the view never shows the void beyond the map edge.
  // The overshoot allows for the height of a raised wall face, otherwise the
  // player's head is clipped when the camera sits at the map border.
  clampTo(mapW, mapH) {
    if (!this.bounds) return;
    const b = this.bounds;
    const halfW = HW * 2;   // rough half-extent of the view in tile terms
    const halfH = HH * 2;
    const minX = b.minX + halfW * 0.5;
    const maxX = b.maxX - halfW * 0.5;
    const minY = b.minY + halfH * 0.5;
    const maxY = b.maxY - halfH * 0.5;
    if (minX <= maxX) this.x = Math.max(minX, Math.min(maxX, this.x));
    if (minY <= maxY) this.y = Math.max(minY, Math.min(maxY, this.y));
  }

  // The range of tiles that could be visible. Deliberately generous: a tile
  // far off the diagonal can still be on screen because the projection folds.
  visibleRange(mapW, mapH, out) {
    const r = out || {};
    const cx = this.x, cy = this.y;
    const rx = Math.ceil(W / TILE_W) + 2;
    const ry = Math.ceil(H / TILE_H) + 2;
    r.minX = Math.max(0, Math.floor(cx - rx));
    r.maxX = Math.min(mapW - 1, Math.ceil(cx + rx));
    r.minY = Math.max(0, Math.floor(cy - ry));
    r.maxY = Math.min(mapH - 1, Math.ceil(cy + ry));
    return r;
  }
}
