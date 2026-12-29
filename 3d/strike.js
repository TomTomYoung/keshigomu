// Input and simulation meet in stage coordinates. A table may be tilted,
// and the same pair of screen pixels spans a different length at each height.
function strokeRay(pixel) {
  const viewRay = aimRay(pixel).ray;
  const inv = stage.quaternion.clone().invert();
  return new T.Ray(viewRay.origin.clone().applyQuaternion(inv),
    viewRay.direction.clone().applyQuaternion(inv));
}
function strokeHit(a, b, forward) {
  const from = forward ? a : b, to = forward ? b : a;
  const dx = to.x - from.x, dy = to.y - from.y, d2 = dx * dx + dy * dy;
  if (d2 < 1e-9) return null;
  const start = strokeRay(from), end = strokeRay(to);
  const sight = new R.Ray(start.origin, start.direction);
  let best = null;
  function take(o, point, normal, along) {
    // Compare in screen space, because raw ray parameters at different
    // heights aren't comparable under perspective projection.
    const pixel = screen(point);
    const t = ((pixel.x - from.x) * dx + (pixel.y - from.y) * dy) / d2;
    if (!Number.isFinite(t) || t < -1e-5 || t > 1.00001) return;
    const depth = start.origin.distanceTo(point);
    if (best && (t > best.t + 1e-5 || (Math.abs(t - best.t) <= 1e-5 && depth >= best.depth))) return;
    const impulse = Segment.transfer(along.x, along.z, normal.x, normal.z);
    if (!impulse) return;
    best = { o, point, pixel, t, depth, dir: V(impulse.x, 0, impulse.y), gain: impulse.gain };
  }
  for (const o of pieces) {
    if (o.out || o.kind === 'bolt') continue;
    for (const c of o.cols) {
      // Direct swipes can start on an exposed top face. Use the actual ray
      // hit, never the generous touch radius used for selecting a piece.
      if (forward) {
        const face = c.castRayAndGetNormal(sight, cam.far, true);
        if (face) {
          const point = start.at(face.timeOfImpact, V());
          const q = end.intersectPlane(new T.Plane(V(0, 1, 0), -point.y), V());
          if (q) take(o, point, V(), q.sub(point));
          continue;
        }
      }
      // Cast a finite horizontal stroke through the individual collider.
      // Retaining the full displacement makes maxToi=1 exactly the endpoint.
      const plane = new T.Plane(V(0, 1, 0), -c.translation().y);
      const u = start.intersectPlane(plane, V()), v = end.intersectPlane(plane, V());
      if (!u || !v) continue;
      const delta = v.sub(u);
      if (delta.lengthSq() < 1e-12) continue;
      const ray = new R.Ray(u, delta);
      const h = c.castRayAndGetNormal(ray, 1, true);
      if (!h) continue;
      const point = u.clone().addScaledVector(delta, h.timeOfImpact);
      take(o, point, h.timeOfImpact === 0 ? V() : h.normal, delta);
    }
  }
  return best;
}
// Apply an impulse with a fixed energy budget. The inverse inertia tensor
// converts r cross direction into the angular part of inverse effective mass.
function impactScale(body, lever, direction) {
  const v = V().crossVectors(lever, direction);
  const [xx, xy, xz, yy, yz, zz] = body.effectiveWorldInvInertiaSqrt().elements;
  const x = xx*v.x + xy*v.y + xz*v.z;
  const y = xy*v.x + yy*v.y + yz*v.z;
  const z = xz*v.x + yz*v.y + zz*v.z;
  return 1 / Math.sqrt(1 + body.mass() * (x*x + y*y + z*z));
}
