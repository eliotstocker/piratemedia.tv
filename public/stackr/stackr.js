(function() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cards = Array.from(document.querySelectorAll('.app-card'));
    let focusTimer = null;

    //track pointer for per-card glow and subtle 3d tilt
    cards.forEach(card => {
        card.addEventListener('pointermove', e => {
            const rect = card.getBoundingClientRect();
            const px = e.clientX - rect.left;
            const py = e.clientY - rect.top;
            card.style.setProperty('--mx', `${px}px`);
            card.style.setProperty('--my', `${py}px`);

            if(!reducedMotion) {
                const rx = ((py / rect.height) - 0.5) * -2.4;
                const ry = ((px / rect.width) - 0.5) * 2.4;
                card.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
                card.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
            }
        });

        card.addEventListener('pointerleave', () => {
            card.style.setProperty('--rx', '0deg');
            card.style.setProperty('--ry', '0deg');
        });
    });

    function highlightTarget(id) {
        if(!id) {
            return;
        }
        const target = document.getElementById(id);
        if(!target || !target.classList.contains('app-card')) {
            return;
        }
        cards.forEach(card => card.classList.remove('focused'));
        target.classList.add('focused');
        clearTimeout(focusTimer);
        focusTimer = setTimeout(() => target.classList.remove('focused'), 1400);
    }

    document.querySelectorAll('.hero__pill, .workflow__link').forEach(link => {
        link.addEventListener('click', () => {
            const hash = link.getAttribute('href') || '';
            hash.startsWith('#') && highlightTarget(hash.slice(1));
        });
    });

    if(window.location.hash.length > 1) {
        highlightTarget(window.location.hash.slice(1));
    }

    //generate a crisp organic film grain tile once, then jitter via gpu transform
    const grainEl = document.querySelector('.synth-grain');
    let lastGrainTick = 0;

    if(grainEl) {
        const grainSize = 256;
        const grainCanvas = document.createElement('canvas');
        grainCanvas.width = grainSize;
        grainCanvas.height = grainSize;
        const gctx = grainCanvas.getContext('2d');
        if(gctx) {
            const img = gctx.createImageData(grainSize, grainSize);
            const data = img.data;
            for(let i = 0; i < data.length; i += 4) {
                //power-curved grain keeps deep shadows black while speckling highlights crisply
                const raw = (Math.random() + Math.random() - 1);
                const curved = Math.sign(raw) * Math.pow(Math.abs(raw), 1.65);
                const mag = Math.min(255, Math.floor(Math.abs(curved) * 255));
                if(curved >= 0) {
                    data[i] = 242;
                    data[i + 1] = 238;
                    data[i + 2] = 255;
                    data[i + 3] = Math.floor(mag * 0.9);
                } else {
                    data[i] = 0;
                    data[i + 1] = 0;
                    data[i + 2] = 2;
                    data[i + 3] = mag;
                }
            }
            gctx.putImageData(img, 0, 0);
            grainEl.style.backgroundImage = `url(${grainCanvas.toDataURL('image/png')})`;
        }
    }

    function stepGrain(time) {
        if(!grainEl || reducedMotion || time - lastGrainTick < 55) {
            return;
        }
        lastGrainTick = time;
        const ox = Math.floor(Math.random() * 256);
        const oy = Math.floor(Math.random() * 256);
        const fx = Math.random() > 0.5 ? 1 : -1;
        const fy = Math.random() > 0.5 ? 1 : -1;
        grainEl.style.transform = `translate3d(${ox - 128}px, ${oy - 128}px, 0) scale(${fx}, ${fy})`;
    }

    //3d synthwave + no man's sky horizon scene
    const canvas = document.getElementById('synth-canvas');
    if(!canvas) {
        return;
    }
    const ctx = canvas.getContext('2d');
    if(!ctx) {
        return;
    }

    let width = 0;
    let height = 0;
    let dpr = 1;
    let mouseX = 0;
    let mouseY = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;

    //calm starfield with sparse, slow, randomly scheduled twinkles
    const stars = Array.from({length: 130}, (_, i) => {
        const s1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
        const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
        const s3 = Math.sin(i * 419.2 + 74.7) * 43758.5453;
        const f1 = s1 - Math.floor(s1);
        const f2 = s2 - Math.floor(s2);
        const f3 = s3 - Math.floor(s3);
        const canTwinkle = Math.random() < 0.24;
        return {
            x: f1,
            y: f2 * 0.56,
            r: 0.5 + f3 * 1.3,
            baseAlpha: 0.14 + f3 * 0.34,
            depth: 0.25 + f3 * 0.6,
            tint: i % 5 === 0 ? '#ff9ee0' : (i % 7 === 0 ? '#7dd3fc' : '#f4f2ff'),
            canTwinkle,
            twinkleStart: canTwinkle ? (2000 + Math.random() * 26000) : Infinity,
            twinkleDur: 3800 + Math.random() * 4200,
        };
    });

    //unit cube geometry for nested 3d tesseract centerpiece
    const cubeVerts = [
        [-1, -1, -1],
        [1, -1, -1],
        [1, 1, -1],
        [-1, 1, -1],
        [-1, -1, 1],
        [1, -1, 1],
        [1, 1, 1],
        [-1, 1, 1],
    ];
    const cubeEdges = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
    ];
    const cubeFaces = [
        [0, 3, 2, 1],
        [4, 5, 6, 7],
        [0, 1, 5, 4],
        [2, 3, 7, 6],
        [0, 4, 7, 3],
        [1, 2, 6, 5],
    ];

    function resize() {
        const parent = canvas.parentElement;
        width = parent ? parent.clientWidth : window.innerWidth;
        height = parent ? parent.clientHeight : 960;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function terrainHeight(gx, gz) {
        const distFromCenter = Math.abs(gx);
        //keep central valley calm so hero copy stays crisp
        const valley = Math.max(0, Math.min(1, (distFromCenter - 2.6) / 6.2));
        const mask = valley * valley;
        const ridgeA = Math.sin(gx * 0.42 + gz * 0.24) * 1.45;
        const ridgeB = Math.cos(gx * 0.22 - gz * 0.38) * 1.15;
        const ridgeC = Math.sin(gx * 0.88 + gz * 0.62) * 0.52;
        const peaks = Math.max(0, ridgeA + ridgeB + ridgeC + 1.85);
        return peaks * mask * 1.22;
    }

    function project(x, y, z, horizonY, fov, camX, camY) {
        const scale = fov / Math.max(0.4, z);
        return {
            x: width * 0.5 + (x - camX) * scale,
            y: horizonY - (y - camY) * scale,
            scale,
        };
    }

    function drawSky(horizonY, time) {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 140);
        skyGrad.addColorStop(0, '#07060d');
        skyGrad.addColorStop(0.5, '#0f0921');
        skyGrad.addColorStop(0.84, '#1e0e34');
        skyGrad.addColorStop(1, '#07060d');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, height);

        //lush horizon nebula wash contrasting with deep mountain silhouettes
        const bloom = ctx.createRadialGradient(
            width * 0.5 + mouseX * 18,
            horizonY - 28,
            18,
            width * 0.5,
            horizonY,
            Math.max(width * 0.54, 500)
        );
        bloom.addColorStop(0, 'rgba(255, 110, 199, 0.22)');
        bloom.addColorStop(0.32, 'rgba(168, 85, 247, 0.14)');
        bloom.addColorStop(0.62, 'rgba(6, 182, 212, 0.045)');
        bloom.addColorStop(1, 'rgba(7, 6, 13, 0)');
        ctx.fillStyle = bloom;
        ctx.fillRect(0, 0, width, horizonY + 260);

        //mostly steady stars with rare, slow random shimmer pulses
        stars.forEach(star => {
            let alpha = star.baseAlpha;
            if(star.canTwinkle && !reducedMotion && time >= star.twinkleStart) {
                const elapsed = time - star.twinkleStart;
                if(elapsed < star.twinkleDur) {
                    const pulse = Math.sin((elapsed / star.twinkleDur) * Math.PI);
                    alpha = Math.min(0.85, star.baseAlpha + pulse * pulse * 0.36);
                } else {
                    star.twinkleStart = time + 9000 + Math.random() * 26000;
                    star.twinkleDur = 3800 + Math.random() * 4200;
                }
            }
            const sx = star.x * width + mouseX * 4 * star.depth;
            const sy = star.y * horizonY + mouseY * 2.5 * star.depth;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = star.tint;
            ctx.beginPath();
            ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1;
    }

    function drawSun(horizonY) {
        const sunRadius = Math.min(width * 0.22, 168);
        const cx = width * 0.5 + mouseX * 6;
        const cy = horizonY - sunRadius * 0.36 + mouseY * 4;

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, sunRadius, 0, Math.PI * 2);
        ctx.clip();

        const grad = ctx.createLinearGradient(cx, cy - sunRadius, cx, cy + sunRadius);
        grad.addColorStop(0, 'rgba(255, 176, 32, 0.23)');
        grad.addColorStop(0.5, 'rgba(255, 110, 199, 0.19)');
        grad.addColorStop(1, 'rgba(168, 85, 247, 0.09)');
        ctx.fillStyle = grad;
        ctx.fillRect(cx - sunRadius, cy - sunRadius, sunRadius * 2, sunRadius * 2);

        //carve horizontal synthwave slices out of lower sun
        ctx.globalCompositeOperation = 'destination-out';
        const slices = [0.06, 0.2, 0.35, 0.51, 0.68, 0.85];
        slices.forEach((ratio, idx) => {
            const sliceY = cy + sunRadius * ratio;
            const sliceH = 3.5 + idx * 2.4;
            ctx.fillRect(cx - sunRadius - 2, sliceY, sunRadius * 2 + 4, sliceH);
        });
        ctx.restore();
    }

    function rotatePoint(vx, vy, vz, cosY, sinY, cosX, sinX, cosZ, sinZ) {
        const x1 = vx * cosY - vz * sinY;
        const z1 = vx * sinY + vz * cosY;
        const y2 = vy * cosX - z1 * sinX;
        const z2 = vy * sinX + z1 * cosX;
        const x3 = x1 * cosZ - y2 * sinZ;
        const y3 = x1 * sinZ + y2 * cosZ;
        return {vx: x3, vy: y3, vz: z2};
    }

    function drawTesseract(horizonY, time) {
        const angleY = time * 0.0002 + mouseX * 0.28;
        const angleX = 0.52 + Math.sin(time * 0.00028) * 0.1 + mouseY * 0.14;
        const angleZ = 0.28 + Math.cos(time * 0.00024) * 0.08;
        const bob = Math.sin(time * 0.00085) * 0.07;

        const cosY = Math.cos(angleY);
        const sinY = Math.sin(angleY);
        const cosX = Math.cos(angleX);
        const sinX = Math.sin(angleX);
        const cosZ = Math.cos(angleZ);
        const sinZ = Math.sin(angleZ);

        //independent multi-axis drift for the inner cube so struts twist organically
        const innerAngleY = angleY + Math.sin(time * 0.00037) * 0.55 + mouseX * 0.16;
        const innerAngleX = angleX + Math.cos(time * 0.00043) * 0.42 + mouseY * 0.12;
        const innerAngleZ = angleZ + Math.sin(time * 0.00029 + 1.2) * 0.38;
        const iCosY = Math.cos(innerAngleY);
        const iSinY = Math.sin(innerAngleY);
        const iCosX = Math.cos(innerAngleX);
        const iSinX = Math.sin(innerAngleX);
        const iCosZ = Math.cos(innerAngleZ);
        const iSinZ = Math.sin(innerAngleZ);

        const fov = Math.min(width * 0.58, 660);
        const cx = 0;
        const cy = 2.08 + bob;
        const cz = 8.6;
        const outerScale = 0.96;
        const innerScale = 0.48 + Math.sin(time * 0.0009) * 0.03;

        const outer = cubeVerts.map(([vx, vy, vz]) => {
            const r = rotatePoint(vx * outerScale, vy * outerScale, vz * outerScale, cosY, sinY, cosX, sinX, cosZ, sinZ);
            const p = project(cx + r.vx, cy + r.vy, cz + r.vz, horizonY, fov, mouseX * 0.22, 0.3);
            return {x: p.x, y: p.y, vx: r.vx, vy: r.vy, vz: r.vz};
        });

        const inner = cubeVerts.map(([vx, vy, vz]) => {
            const r = rotatePoint(vx * innerScale, vy * innerScale, vz * innerScale, iCosY, iSinY, iCosX, iSinX, iCosZ, iSinZ);
            const p = project(cx + r.vx, cy + r.vy, cz + r.vz, horizonY, fov, mouseX * 0.22, 0.3);
            return {x: p.x, y: p.y, vx: r.vx, vy: r.vy, vz: r.vz};
        });

        //subtle dark translucent outer cube faces sorted back-to-front
        const faces = cubeFaces.map(indices => {
            const pts = indices.map(idx => outer[idx]);
            const avgZ = (pts[0].vz + pts[1].vz + pts[2].vz + pts[3].vz) * 0.25;
            const ux = pts[1].vx - pts[0].vx;
            const uy = pts[1].vy - pts[0].vy;
            const uz = pts[1].vz - pts[0].vz;
            const vx = pts[3].vx - pts[0].vx;
            const vy = pts[3].vy - pts[0].vy;
            const vz = pts[3].vz - pts[0].vz;
            const nx = uy * vz - uz * vy;
            const ny = uz * vx - ux * vz;
            const nz = ux * vy - uy * vx;
            const len = Math.hypot(nx, ny, nz) || 1;
            const light = Math.max(0, (nx / len) * 0.4 + (ny / len) * 0.65 - (nz / len) * 0.65);
            return {pts, avgZ, light};
        }).sort((f1, f2) => f2.avgZ - f1.avgZ);

        faces.forEach(f => {
            ctx.beginPath();
            ctx.moveTo(f.pts[0].x, f.pts[0].y);
            ctx.lineTo(f.pts[1].x, f.pts[1].y);
            ctx.lineTo(f.pts[2].x, f.pts[2].y);
            ctx.lineTo(f.pts[3].x, f.pts[3].y);
            ctx.closePath();

            const shadowAlpha = 0.26 - f.light * 0.18;
            ctx.fillStyle = `rgba(7, 6, 13, ${Math.max(0.05, shadowAlpha).toFixed(3)})`;
            ctx.fill();
        });

        //connecting hypercube struts between inner and outer vertices
        for(let i = 0; i < 8; i++) {
            const a = outer[i];
            const b = inner[i];
            const depth = Math.max(0, Math.min(1, 0.55 - (a.vz + b.vz) * 0.22));
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(168, 85, 247, ${(0.1 + depth * 0.18).toFixed(3)})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
        }

        //inner cube wireframe in cool cyan/pink highlight
        cubeEdges.forEach(([i, j]) => {
            const a = inner[i];
            const b = inner[j];
            const front = (a.vz + b.vz) * 0.5 < 0;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = front
                ? 'rgba(6, 182, 212, 0.34)'
                : 'rgba(168, 85, 247, 0.16)';
            ctx.lineWidth = front ? 0.95 : 0.7;
            ctx.stroke();
        });

        //outer cube wireframe with warm amber/pink depth contrast
        cubeEdges.forEach(([i, j]) => {
            const a = outer[i];
            const b = outer[j];
            const front = (a.vz + b.vz) * 0.5 < 0;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = front
                ? 'rgba(255, 176, 56, 0.34)'
                : 'rgba(255, 110, 199, 0.14)';
            ctx.lineWidth = front ? 1.0 : 0.7;
            ctx.stroke();
        });

        //crisp micro-nodes at the 8 inner corners
        inner.forEach(pt => {
            const alpha = pt.vz < 0 ? 0.42 : 0.16;
            ctx.fillStyle = `rgba(246, 244, 255, ${alpha})`;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 1.35, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    function drawTerrain(horizonY, time) {
        const cols = 32;
        const rows = 20;
        const spanX = 34;
        const stepX = spanX / cols;
        const stepZ = 1.45;
        const speed = reducedMotion ? 0 : (time * 0.0014);
        const zOffset = speed % stepZ;
        const rowShift = Math.floor(speed / stepZ);
        const fov = Math.min(width * 0.62, 680);
        const camX = mouseX * 0.65;
        const camY = 2.35 + mouseY * 0.2;

        //horizon glow hairline
        const hGrad = ctx.createLinearGradient(0, horizonY, width, horizonY);
        hGrad.addColorStop(0, 'rgba(168, 85, 247, 0)');
        hGrad.addColorStop(0.22, 'rgba(168, 85, 247, 0.22)');
        hGrad.addColorStop(0.5, 'rgba(255, 110, 199, 0.38)');
        hGrad.addColorStop(0.78, 'rgba(6, 182, 212, 0.22)');
        hGrad.addColorStop(1, 'rgba(6, 182, 212, 0)');
        ctx.strokeStyle = hGrad;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.lineTo(width, horizonY);
        ctx.stroke();

        //precompute projected 3d mesh vertices back-to-front
        const grid = [];
        for(let r = 0; r <= rows; r++) {
            const z = 1.8 + (rows - r) * stepZ - zOffset;
            const worldZ = (rows - r + rowShift) * stepZ;
            const rowPts = [];
            for(let c = 0; c <= cols; c++) {
                const gx = (c - cols * 0.5) * stepX;
                const h = terrainHeight(gx, worldZ);
                const p = project(gx, h, z, horizonY, fov, camX, camY);
                rowPts.push({x: p.x, y: p.y, h, z});
            }
            grid.push(rowPts);
        }

        //draw high-contrast shaded facets + glowing peak wireframes
        for(let r = 0; r < rows; r++) {
            const farRow = grid[r];
            const nearRow = grid[r + 1];
            const depthRatio = r / rows;
            const fade = Math.sin(Math.min(1, depthRatio * 1.15) * Math.PI * 0.5) * (1 - Math.max(0, (depthRatio - 0.72) / 0.28));
            if(fade <= 0.01) {
                continue;
            }

            for(let c = 0; c < cols; c++) {
                const p00 = farRow[c];
                const p10 = farRow[c + 1];
                const p01 = nearRow[c];
                const p11 = nearRow[c + 1];

                const avgH = (p00.h + p10.h + p01.h + p11.h) * 0.25;
                const ridgeBoost = Math.min(1, avgH / 2.0);
                //steep contrast curve so dark troughs fall off to #07060d while peaks glow crisply
                const lit = Math.pow(ridgeBoost, 1.45);

                ctx.fillStyle = `rgba(${Math.round(7 + lit * 10)}, ${Math.round(6 + lit * 4)}, ${Math.round(13 + lit * 16)}, ${(0.96 * Math.min(1, fade * 1.5)).toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(p00.x, p00.y);
                ctx.lineTo(p10.x, p10.y);
                ctx.lineTo(p11.x, p11.y);
                ctx.lineTo(p01.x, p01.y);
                ctx.closePath();
                ctx.fill();

                const edgeAlpha = (0.045 + lit * 0.34) * fade;
                if(ridgeBoost > 0.28) {
                    ctx.strokeStyle = c < cols * 0.5
                        ? `rgba(255, 110, 199, ${edgeAlpha.toFixed(3)})`
                        : `rgba(6, 182, 212, ${edgeAlpha.toFixed(3)})`;
                } else {
                    ctx.strokeStyle = `rgba(168, 85, 247, ${(edgeAlpha * 1.15).toFixed(3)})`;
                }
                ctx.lineWidth = ridgeBoost > 0.45 ? 0.95 : 0.65;
                ctx.stroke();

                //diagonal triangulation only on brightly lit upper ridges
                if(ridgeBoost > 0.24) {
                    ctx.beginPath();
                    ctx.moveTo(p00.x, p00.y);
                    ctx.lineTo(p11.x, p11.y);
                    ctx.strokeStyle = `rgba(192, 132, 252, ${(edgeAlpha * 0.36).toFixed(3)})`;
                    ctx.lineWidth = 0.55;
                    ctx.stroke();
                }
            }
        }
    }

    function render(time) {
        stepGrain(time);
        mouseX += (targetMouseX - mouseX) * 0.05;
        mouseY += (targetMouseY - mouseY) * 0.05;

        const horizonY = Math.min(height * 0.46, 430);
        drawSky(horizonY, time);
        drawSun(horizonY);
        drawTesseract(horizonY, time);
        drawTerrain(horizonY, time);

        //blend bottom of 3d canvas smoothly into #07060d page background
        const bottomFade = ctx.createLinearGradient(0, height - 240, 0, height);
        bottomFade.addColorStop(0, 'rgba(7, 6, 13, 0)');
        bottomFade.addColorStop(1, '#07060d');
        ctx.fillStyle = bottomFade;
        ctx.fillRect(0, height - 240, width, 240);

        if(!reducedMotion) {
            requestAnimationFrame(render);
        }
    }

    window.addEventListener('pointermove', e => {
        targetMouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        targetMouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    });

    window.addEventListener('resize', () => {
        resize();
        reducedMotion && render(0);
    });

    resize();
    requestAnimationFrame(render);
})();
