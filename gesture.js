// Pointer coordinates are CSS pixels. Apply only the canvas pixel ratio here,
// never the board zoom, orientation, camera projection or capped shot power.
const DragGuide = (() => {
  function draw(ctx, start, end, forward, power, armed, danger, contact) {
    const tail = forward ? start : end, tip = forward ? end : start;
    const dx = tip.x - tail.x, dy = tip.y - tail.y;
    const length = Math.hypot(dx, dy);
    const ink = '#152d44';
    const color = !armed || contact?.miss ? '#d1dde6' : danger ? '#ff5047' : power >= 1 ? '#ff9835' : '#ffde43';
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineCap = ctx.lineJoin = 'round';
    if (length > 0) {
      ctx.save();
      ctx.translate(tail.x, tail.y);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(length, 0);
      const scale = Math.min(1, length / 38);
      if (armed) {
        ctx.moveTo(length - 15 * scale, -10 * scale);
        ctx.lineTo(length, 0);
        ctx.lineTo(length - 15 * scale, 10 * scale);
      }
      ctx.lineWidth = 3 + 7 * scale;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.lineWidth = 1 + 4.5 * scale;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.restore();
    }
    // The white dot is the tail. When the drag returns to its start, the
    // arrow disappears without keeping any previous direction on screen.
    ctx.beginPath();
    ctx.arc(tail.x, tail.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf5';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = ink;
    ctx.stroke();
    if (contact?.point) {
      const { x, y } = contact.point;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = contact.miss || danger ? '#ff6054' : '#56ffd8';
      ctx.lineWidth = 2.7;
      ctx.stroke();
    }
    ctx.restore();
  }
  return { draw };
})();
