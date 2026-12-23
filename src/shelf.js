export function mapPosition(pos, left, right) {
  return left + (pos / 100) * (right - left);
}

function getLayout(width, height) {
  const margin = Math.round(Math.min(width, height) * 0.08);
  const shelfLeft = margin;
  const shelfRight = width - margin;
  const shelfY = Math.round(height * 0.62);
  return { margin, shelfLeft, shelfRight, shelfY };
}

export function getSnackIndexAtPoint(state, x, y, width, height) {
  const { shelfLeft, shelfRight, shelfY } = getLayout(width, height);
  const hitRadius = Math.max(18, Math.min(width, height) * 0.04);
  for (let i = 0; i < state.snacks.length; i++) {
    const snack = state.snacks[i];
    const sx = mapPosition(snack.position, shelfLeft, shelfRight);
    const sy = shelfY - 18;
    if (Math.hypot(x - sx, y - sy) <= hitRadius) return i;
  }
  return -1;
}

function drawSnack(ctx, snack, x, y) {
  ctx.save();
  ctx.translate(x, y);
  switch (snack.id) {
    case 'chips':
      ctx.fillStyle = '#f4d35e';
      ctx.fillRect(-12, -18, 24, 30);
      ctx.fillStyle = '#d62828';
      ctx.fillRect(-12, -18, 24, 6);
      ctx.fillRect(-12, 2, 24, 4);
      ctx.fillStyle = '#003049';
      ctx.font = 'bold 8px monospace';
      ctx.fillText('CHIPS', -11, -4);
      break;
    case 'cookies':
      ctx.fillStyle = '#a97142';
      ctx.beginPath();
      ctx.arc(0, -8, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5a3a1a';
      for (let d = 0; d < 5; d++) {
        const angle = (d / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * 6, -8 + Math.sin(angle) * 6, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'gummies':
      ctx.fillStyle = '#ef476f';
      ctx.beginPath();
      ctx.arc(-4, -12, 4, 0, Math.PI * 2);
      ctx.arc(4, -12, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef476f';
      ctx.beginPath();
      ctx.ellipse(0, -8, 7, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(-2, -11, 1.2, 0, Math.PI * 2);
      ctx.arc(2, -11, 1.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'pretzels':
      ctx.strokeStyle = '#b07d62';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-4, -12, 6, 0.3 * Math.PI, 1.6 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(4, -12, 6, -0.4 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = '#d4a373';
      ctx.beginPath();
      ctx.arc(0, -18, 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'popcorn':
      ctx.fillStyle = '#fefae0';
      for (let p = -1; p <= 1; p++) {
        for (let q = -1; q <= 1; q++) {
          ctx.beginPath();
          ctx.arc(p * 5, -16 + q * 5, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = '#e9c46a';
      ctx.fillRect(-6, -6, 12, 8);
      break;
    default:
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -12, 10, 0, Math.PI * 2);
      ctx.fill();
  }
  ctx.restore();
}

function drawGerald(ctx, state, shelfLeft, shelfRight, shelfY) {
  const x = mapPosition(state.geraldPosition, shelfLeft, shelfRight);
  const y = shelfY - 24;
  const sleepy = state.phase === 'dawn';
  ctx.save();
  ctx.translate(x, y);
  // tail
  ctx.fillStyle = '#6c757d';
  ctx.beginPath();
  ctx.ellipse(18, 10, 10, 4, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#343a40';
  ctx.beginPath();
  ctx.ellipse(18, 10, 10, 2, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // body
  ctx.fillStyle = '#8d99ae';
  ctx.beginPath();
  ctx.ellipse(0, 6, 14, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // head
  ctx.fillStyle = '#8d99ae';
  ctx.beginPath();
  ctx.arc(0, -12, 12, 0, Math.PI * 2);
  ctx.fill();
  // ears
  ctx.fillStyle = '#6c757d';
  ctx.beginPath();
  ctx.moveTo(-10, -20);
  ctx.lineTo(-6, -28);
  ctx.lineTo(-4, -20);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, -20);
  ctx.lineTo(6, -28);
  ctx.lineTo(4, -20);
  ctx.fill();
  // mask
  ctx.fillStyle = '#212529';
  ctx.beginPath();
  ctx.ellipse(0, -13, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // eyes
  if (sleepy) {
    ctx.strokeStyle = '#f8f9fa';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-3, -14, 3, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(3, -14, 3, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#f8f9fa';
    ctx.beginPath();
    ctx.arc(-3, -14, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(3, -14, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(-3, -14, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(3, -14, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // nose
  ctx.fillStyle = '#212529';
  ctx.beginPath();
  ctx.arc(0, -9, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawJar(ctx, state, width, height) {
  const jarX = width - 60;
  const jarY = height - 140;
  const jarW = 40;
  const jarH = 80;
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(jarX, jarY, jarW, jarH);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(jarX, jarY, jarW, jarH);
  const crumbs = state.crumbCount;
  const target = state.crumbTarget;
  const dotY = jarY + 10;
  const dotX = jarX + 5;
  for (let i = 0; i < target; i++) {
    ctx.fillStyle = i < crumbs ? '#e9c46a' : 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.arc(dotX + (i % 5) * 7, dotY + Math.floor(i / 5) * 7, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '10px monospace';
  ctx.fillText(`crumbs ${crumbs}/${target}`, jarX - 10, jarY - 5);
}

function drawCaseCards(ctx, state, width, height) {
  const logs = state.heistLog.slice(-3).reverse();
  const cardW = 100;
  const cardH = 30;
  const startX = 16;
  const startY = 16;
  ctx.font = '10px monospace';
  logs.forEach((log, i) => {
    const y = startY + i * (cardH + 6);
    ctx.fillStyle = 'rgba(20,20,30,0.8)';
    ctx.fillRect(startX, y, cardW, cardH);
    ctx.strokeStyle = '#ffd166';
    ctx.strokeRect(startX, y, cardW, cardH);
    ctx.fillStyle = '#fff';
    ctx.fillText(`#${log.heistNumber} ${log.snackId}`, startX + 6, y + 14);
    ctx.fillText(`pos ${Math.round(log.position)}`, startX + 6, y + 24);
  });
}

function drawDawn(ctx, width, height) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#ffd166';
  ctx.font = `bold ${Math.floor(height * 0.12)}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DAWN', width / 2, height / 2 - 20);
  ctx.font = `${Math.floor(height * 0.05)}px monospace`;
  ctx.fillStyle = '#fff';
  ctx.fillText('The joint jar is full of crumbs.', width / 2, height / 2 + 30);
  ctx.restore();
}

export function drawScene(ctx, state, width, height) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#2b2d42';
  ctx.fillRect(0, 0, width, height);
  const { shelfLeft, shelfRight, shelfY } = getLayout(width, height);
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(shelfLeft, shelfY, shelfRight - shelfLeft, 10);
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(shelfLeft + 10, shelfY + 10, 18, 20);
  ctx.fillRect(shelfRight - 28, shelfY + 10, 18, 20);
  state.snacks.forEach((snack, i) => {
    const x = mapPosition(snack.position, shelfLeft, shelfRight);
    drawSnack(ctx, snack, x, shelfY - 18);
  });
  drawGerald(ctx, state, shelfLeft, shelfRight, shelfY);
  if (state.targetSnackIndex !== null && state.targetSnackIndex >= 0) {
    const target = state.snacks[state.targetSnackIndex];
    if (target) {
      const tx = mapPosition(target.position, shelfLeft, shelfRight);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tx, shelfY - 18, 22, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  drawJar(ctx, state, width, height);
  drawCaseCards(ctx, state, width, height);
  if (state.phase === 'dawn') {
    drawDawn(ctx, width, height);
  }
}