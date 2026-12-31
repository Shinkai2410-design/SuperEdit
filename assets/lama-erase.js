// SuperEdit — Công cụ Xóa Vật Thể 100% Offline (Criminisi Bo Tròn + Ưu Tiên Dải Ngang + Hòa Mép Liền Sáng)
// Không tải model ngoài, không gọi mạng — an toàn tuyệt đối trên máy công ty bảo mật cao.
(() => {
    function diffuseFill(data, mask, W, H, iters) {
        const N = W * H;
        let sr = 0, sg = 0, sb = 0, sc = 0;
        for (let y = 1; y < H - 1; y++) {
            for (let x = 1; x < W - 1; x++) {
                const i = y * W + x;
                if (mask[i]) continue;
                if (mask[i - 1] || mask[i + 1] || mask[i - W] || mask[i + W]) {
                    sr += data[i * 4]; sg += data[i * 4 + 1]; sb += data[i * 4 + 2]; sc++;
                }
            }
        }
        const ar = sc ? sr / sc : 128, ag = sc ? sg / sc : 128, ab = sc ? sb / sc : 128;
        const R = new Float32Array(N), G = new Float32Array(N), B = new Float32Array(N);
        const holeIdx = [];
        for (let i = 0; i < N; i++) {
            if (mask[i]) { R[i] = ar; G[i] = ag; B[i] = ab; holeIdx.push(i); }
            else { R[i] = data[i * 4]; G[i] = data[i * 4 + 1]; B[i] = data[i * 4 + 2]; }
        }
        const om = 1.65;
        for (let it = 0; it < iters; it++) {
            for (let k = 0; k < holeIdx.length; k++) {
                const i = holeIdx[k], x = i % W, y = (i / W) | 0;
                if (x === 0 || y === 0 || x === W - 1 || y === H - 1) continue;
                R[i] += (0.25 * (R[i - 1] + R[i + 1] + R[i - W] + R[i + W]) - R[i]) * om;
                G[i] += (0.25 * (G[i - 1] + G[i + 1] + G[i - W] + G[i + W]) - G[i]) * om;
                B[i] += (0.25 * (B[i - 1] + B[i + 1] + B[i - W] + B[i + W]) - B[i]) * om;
            }
        }
        for (let k = 0; k < holeIdx.length; k++) {
            const i = holeIdx[k];
            data[i * 4] = Math.max(0, Math.min(255, Math.round(R[i])));
            data[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(G[i])));
            data[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(B[i])));
            data[i * 4 + 3] = 255;
        }
    }

    function runSmoothOffline(srcCanvas, maskCanvas) {
        const W = srcCanvas.width, H = srcCanvas.height;
        const out = document.createElement('canvas'); out.width = W; out.height = H;
        const ctx = out.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(srcCanvas, 0, 0);
        const im = ctx.getImageData(0, 0, W, H), d = im.data;
        const md = maskCanvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
        const mask = new Uint8Array(W * H);
        for (let i = 0; i < W * H; i++) if (md[i * 4 + 3] > 20) mask[i] = 1;

        const diffs = [];
        for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
            const i = y * W + x;
            if (mask[i]) continue;
            if (mask[i - 2] || mask[i + 2] || mask[i - 2 * W] || mask[i + 2 * W]) {
                const y0 = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
                if (!mask[i + 1]) {
                    const y1 = 0.299 * d[(i + 1) * 4] + 0.587 * d[(i + 1) * 4 + 1] + 0.114 * d[(i + 1) * 4 + 2];
                    diffs.push(Math.abs(y0 - y1));
                }
            }
        }
        diffs.sort((a, b) => a - b);
        const grain = diffs.length ? Math.min(12, diffs[diffs.length >> 1] * 1.45) : 1.5;

        const sw = Math.max(16, W >> 1), sh = Math.max(16, H >> 1);
        const sC = document.createElement('canvas'); sC.width = sw; sC.height = sh;
        sC.getContext('2d').drawImage(srcCanvas, 0, 0, sw, sh);
        const smC = document.createElement('canvas'); smC.width = sw; smC.height = sh;
        smC.getContext('2d').drawImage(maskCanvas, 0, 0, sw, sh);
        const sCtx = sC.getContext('2d', { willReadFrequently: true });
        const sIm = sCtx.getImageData(0, 0, sw, sh);
        const smD = smC.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, sw, sh).data;
        const sMask = new Uint8Array(sw * sh);
        for (let i = 0; i < sw * sh; i++) if (smD[i * 4 + 3] > 20) sMask[i] = 1;
        diffuseFill(sIm.data, sMask, sw, sh, 70);
        sCtx.putImageData(sIm, 0, 0);

        const upC = document.createElement('canvas'); upC.width = W; upC.height = H;
        upC.getContext('2d').drawImage(sC, 0, 0, W, H);
        const upD = upC.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
        for (let i = 0; i < W * H; i++) if (mask[i]) {
            d[i * 4] = upD[i * 4]; d[i * 4 + 1] = upD[i * 4 + 1]; d[i * 4 + 2] = upD[i * 4 + 2]; d[i * 4 + 3] = 255;
        }
        const om = 1.45, R = new Float32Array(W * H), G = new Float32Array(W * H), B = new Float32Array(W * H), hIdx = [];
        for (let i = 0; i < W * H; i++) { R[i] = d[i * 4]; G[i] = d[i * 4 + 1]; B[i] = d[i * 4 + 2]; if (mask[i]) hIdx.push(i); }
        for (let it = 0; it < 20; it++) {
            for (let k = 0; k < hIdx.length; k++) {
                const i = hIdx[k], x = i % W, y = (i / W) | 0;
                if (x === 0 || y === 0 || x === W - 1 || y === H - 1) continue;
                R[i] += (0.25 * (R[i - 1] + R[i + 1] + R[i - W] + R[i + W]) - R[i]) * om;
                G[i] += (0.25 * (G[i - 1] + G[i + 1] + G[i - W] + G[i + W]) - G[i]) * om;
                B[i] += (0.25 * (B[i - 1] + B[i + 1] + B[i - W] + B[i + W]) - B[i]) * om;
            }
        }
        const hash2 = (a, b) => {
            let s = ((a * 374761393) ^ (b * 668265263)) >>> 0;
            s = ((s ^ (s >>> 13)) * 1274126177) >>> 0;
            return (((s ^ (s >>> 16)) >>> 0) / 4294967295) - 0.5;
        };
        for (let k = 0; k < hIdx.length; k++) {
            const i = hIdx[k], x = i % W, y = (i / W) | 0;
            const n = (hash2(x >> 1, y >> 1) * 0.7 + hash2(x, y) * 0.3) * grain * 1.9;
            d[i * 4] = Math.max(0, Math.min(255, Math.round(R[i] + n)));
            d[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(G[i] + n)));
            d[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(B[i] + n)));
            d[i * 4 + 3] = 255;
        }
        ctx.putImageData(im, 0, 0);
        return out;
    }

    // Lượt cân sáng liền biên (Poisson Residual Harmonization): xóa vệt sáng/tối ở ranh giới mà giữ 100% vân sắc nét
    function harmonizeBorderSeams(data, origHole, W, H) {
        const N = W * H;
        const eR = new Float32Array(N), eG = new Float32Array(N), eB = new Float32Array(N);
        const fixed = new Uint8Array(N);
        const inner = [];
        for (let y = 1; y < H - 1; y++) {
            const row = y * W;
            for (let x = 1; x < W - 1; x++) {
                const i = row + x;
                if (!origHole[i]) continue;
                let dr = 0, dg = 0, db = 0, cnt = 0;
                const nbs = [i - 1, i + 1, i - W, i + W];
                for (let k = 0; k < 4; k++) {
                    const nb = nbs[k];
                    if (!origHole[nb]) {
                        dr += data[nb * 4] - data[i * 4];
                        dg += data[nb * 4 + 1] - data[i * 4 + 1];
                        db += data[nb * 4 + 2] - data[i * 4 + 2];
                        cnt++;
                    }
                }
                if (cnt > 0) {
                    // Kẹp biên độ lệch ±22 để không làm lem khi đường chân trời/sóng cắt qua mép
                    eR[i] = Math.max(-22, Math.min(22, (dr / cnt) * 0.72));
                    eG[i] = Math.max(-22, Math.min(22, (dg / cnt) * 0.72));
                    eB[i] = Math.max(-22, Math.min(22, (db / cnt) * 0.72));
                    fixed[i] = 1;
                } else {
                    inner.push(i);
                }
            }
        }
        const om = 1.55;
        for (let it = 0; it < 28; it++) {
            for (let k = 0; k < inner.length; k++) {
                const i = inner[k];
                eR[i] += (0.25 * (eR[i - 1] + eR[i + 1] + eR[i - W] + eR[i + W]) - eR[i]) * om;
                eG[i] += (0.25 * (eG[i - 1] + eG[i + 1] + eG[i - W] + eG[i + W]) - eG[i]) * om;
                eB[i] += (0.25 * (eB[i - 1] + eB[i + 1] + eB[i - W] + eB[i + W]) - eB[i]) * om;
            }
        }
        for (let i = 0; i < N; i++) {
            if (!origHole[i]) continue;
            data[i * 4] = Math.max(0, Math.min(255, Math.round(data[i * 4] + eR[i])));
            data[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(data[i * 4 + 1] + eG[i])));
            data[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(data[i * 4 + 2] + eB[i])));
        }
    }

    // Criminisi Cải Tiến: ưu tiên dải ngang (giữ thẳng đường chân trời/sóng/bảng) + bo tròn chống ô vuông mosaic + hòa mép
    function runCriminisiExemplar(srcCanvas, maskCanvas) {
        const origW = srcCanvas.width, origH = srcCanvas.height;
        const m0 = maskCanvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, origW, origH).data;
        let hMinX = origW, hMinY = origH, hMaxX = -1, hMaxY = -1;
        for (let y = 0; y < origH; y++) for (let x = 0; x < origW; x++) {
            if (m0[(y * origW + x) * 4 + 3] > 20) {
                if (x < hMinX) hMinX = x; if (x > hMaxX) hMaxX = x;
                if (y < hMinY) hMinY = y; if (y > hMaxY) hMaxY = y;
            }
        }
        if (hMaxX < hMinX) return srcCanvas;
        const holeW = hMaxX - hMinX + 1, holeH = hMaxY - hMinY + 1;
        const minSpan = Math.min(holeW, holeH);
        const P = minSpan <= 24 ? 4 : (minSpan <= 64 ? 5 : 6); // 9x9, 11x11 hoặc 13x13
        const PAD = P + 2;
        const W = origW + PAD * 2, H = origH + PAD * 2, N = W * H;

        const padImgC = document.createElement('canvas'); padImgC.width = W; padImgC.height = H;
        const pix = padImgC.getContext('2d', { willReadFrequently: true });
        pix.drawImage(srcCanvas, PAD, PAD);
        pix.drawImage(srcCanvas, 0, 0, origW, 1, PAD, 0, origW, PAD);
        pix.drawImage(srcCanvas, 0, origH - 1, origW, 1, PAD, PAD + origH, origW, PAD);
        pix.drawImage(padImgC, PAD, 0, 1, H, 0, 0, PAD, H);
        pix.drawImage(padImgC, PAD + origW - 1, 0, 1, H, PAD + origW, 0, PAD, H);

        const padMskC = document.createElement('canvas'); padMskC.width = W; padMskC.height = H;
        padMskC.getContext('2d').drawImage(maskCanvas, PAD, PAD);

        const imgData = pix.getImageData(0, 0, W, H);
        const data = imgData.data;
        const md = padMskC.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;

        const origHole = new Uint8Array(N);
        const hole = new Uint8Array(N);
        const conf = new Float32Array(N);
        let remaining = 0;
        let bMinX = W, bMinY = H, bMaxX = -1, bMaxY = -1;
        for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
                const i = y * W + x;
                if (md[i * 4 + 3] > 20) {
                    origHole[i] = 1; hole[i] = 1; conf[i] = 0; remaining++;
                    if (x < bMinX) bMinX = x; if (x > bMaxX) bMaxX = x;
                    if (y < bMinY) bMinY = y; if (y > bMaxY) bMaxY = y;
                } else {
                    conf[i] = 1;
                }
            }
        }
        if (!remaining) return srcCanvas;

        // Integral Image kiểm tra mảng nguồn sạch trong O(1)
        const sat = new Int32Array((W + 1) * (H + 1));
        const W1 = W + 1;
        for (let y = 0; y < H; y++) {
            let rowSum = 0;
            for (let x = 0; x < W; x++) {
                rowSum += origHole[y * W + x];
                sat[(y + 1) * W1 + (x + 1)] = sat[y * W1 + (x + 1)] + rowSum;
            }
        }
        const boxHasHole = (x0, y0, x1, y1) => {
            return (sat[(y1 + 1) * W1 + (x1 + 1)] - sat[y0 * W1 + (x1 + 1)] - sat[(y1 + 1) * W1 + x0] + sat[y0 * W1 + x0]) > 0;
        };

        const validCenter = new Uint8Array(N);
        const allCandX = [], allCandY = [];
        for (let y = PAD; y < H - PAD; y++) {
            for (let x = PAD; x < W - PAD; x++) {
                if (!boxHasHole(x - P, y - P, x + P, y + P)) {
                    validCenter[y * W + x] = 1;
                    if (((x - PAD) & 1) === 0 && ((y - PAD) & 1) === 0) {
                        allCandX.push(x); allCandY.push(y);
                    }
                }
            }
        }
        if (!allCandX.length) return runSmoothOffline(srcCanvas, maskCanvas);

        let candX = allCandX, candY = allCandY;
        if (allCandX.length > 3600) {
            candX = []; candY = [];
            const step = allCandX.length / 3600;
            for (let t = 0; t < 3600; t++) {
                const idx = Math.floor(t * step);
                candX.push(allCandX[idx]); candY.push(allCandY[idx]);
            }
        }
        const cLen = candX.length;
        const patchArea = (2 * P + 1) * (2 * P + 1);
        const offDx = new Int8Array(patchArea), offDy = new Int8Array(patchArea);
        const offR = new Uint8Array(patchArea), offG = new Uint8Array(patchArea), offB = new Uint8Array(patchArea);
        const subIdx = new Int16Array(patchArea);
        const lumaAt = i => 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
        const fillR2 = (P + 0.35) * (P + 0.35);
        const innerR2 = (P - 1.4) * (P - 1.4);

        let guard = 0;
        while (remaining > 0 && guard++ < 5000) {
            let bestX = -1, bestY = -1, bestPrio = -1, bestConf = 0;
            for (let y = bMinY; y <= bMaxY; y++) {
                const row = y * W;
                for (let x = bMinX; x <= bMaxX; x++) {
                    const i = row + x;
                    if (!hole[i]) continue;
                    if (hole[i - 1] && hole[i + 1] && hole[i - W] && hole[i + W]) continue;

                    let cSum = 0;
                    for (let dy = -P; dy <= P; dy++) {
                        const r2 = (y + dy) * W + x;
                        for (let dx = -P; dx <= P; dx++) cSum += conf[r2 + dx];
                    }
                    const C = cSum / patchArea;

                    const nx = hole[i + 1] - hole[i - 1];
                    const ny = hole[i + W] - hole[i - W];
                    const nLen = Math.hypot(nx, ny) || 1;
                    const unx = nx / nLen, uny = ny / nLen;

                    let maxG2 = 0, igx = 0, igy = 0;
                    for (let dy = -1; dy <= 1; dy++) {
                        for (let dx = -1; dx <= 1; dx++) {
                            const ni = (y + dy) * W + (x + dx);
                            if (hole[ni] || hole[ni - 1] || hole[ni + 1] || hole[ni - W] || hole[ni + W]) continue;
                            const gx = (lumaAt(ni + 1) - lumaAt(ni - 1)) * 0.5;
                            const gy = (lumaAt(ni + W) - lumaAt(ni - W)) * 0.5;
                            const g2 = gx * gx + gy * gy;
                            if (g2 > maxG2) { maxG2 = g2; igx = gx; igy = gy; }
                        }
                    }
                    const D = Math.abs(-igy * unx + igx * uny) / 255;
                    const prio = (C + 0.01) * (D + 0.06);
                    if (prio > bestPrio) { bestPrio = prio; bestX = x; bestY = y; bestConf = C; }
                }
            }
            if (bestX < 0) break;

            let kCount = 0, sCount = 0, sumPR = 0, sumPG = 0, sumPB = 0;
            for (let dy = -P; dy <= P; dy++) {
                const ty = bestY + dy;
                for (let dx = -P; dx <= P; dx++) {
                    const tx = bestX + dx, ti = ty * W + tx;
                    if (!hole[ti]) {
                        offDx[kCount] = dx; offDy[kCount] = dy;
                        const r = data[ti * 4], g = data[ti * 4 + 1], b = data[ti * 4 + 2];
                        offR[kCount] = r; offG[kCount] = g; offB[kCount] = b;
                        sumPR += r; sumPG += g; sumPB += b;
                        if (((dx + dy) & 1) === 0) subIdx[sCount++] = kCount;
                        kCount++;
                    }
                }
            }
            if (!kCount) break;
            if (sCount < 6) { sCount = kCount; for (let k = 0; k < kCount; k++) subIdx[k] = k; }

            // Quét thô: phạt lệch dọc (ddy) gấp 5 lần lệch ngang (ddx) để ưu tiên lấy mẫu cùng dải trời/sóng/bờ!
            const TOPK = 6;
            const topX = new Int16Array(TOPK).fill(-1), topY = new Int16Array(TOPK).fill(-1);
            const topD = new Float64Array(TOPK).fill(1e18);
            let worstD = 1e18, worstSlot = 0;
            const spX = 0.012 * sCount, spY = 0.075 * sCount;

            for (let c = 0; c < cLen; c++) {
                const sx = candX[c], sy = candY[c];
                const ddx = sx - bestX, ddy = sy - bestY;
                let dist = ddx * ddx * spX + ddy * ddy * spY;
                if (dist >= worstD) continue;
                for (let s = 0; s < sCount; s++) {
                    const k = subIdx[s];
                    const si = ((sy + offDy[k]) * W + (sx + offDx[k])) * 4;
                    const dr = offR[k] - data[si], dg = offG[k] - data[si + 1], db = offB[k] - data[si + 2];
                    dist += dr * dr + dg * dg + db * db;
                    if (dist >= worstD) break;
                }
                if (dist < worstD) {
                    topX[worstSlot] = sx; topY[worstSlot] = sy; topD[worstSlot] = dist;
                    worstD = -1;
                    for (let j = 0; j < TOPK; j++) if (topD[j] > worstD) { worstD = topD[j]; worstSlot = j; }
                }
            }

            // Tinh chỉnh chính xác từng pixel quanh Top 6 mảng khớp nhất
            let bestSX = topX[0], bestSY = topY[0], bestFullD = 1e18;
            const fSpX = 0.010 * kCount, fSpY = 0.065 * kCount;
            for (let j = 0; j < TOPK; j++) {
                const bx = topX[j], by = topY[j];
                if (bx < 0) continue;
                for (let ry = -2; ry <= 2; ry++) {
                    const sy = by + ry;
                    if (sy < PAD || sy >= H - PAD) continue;
                    for (let rx = -2; rx <= 2; rx++) {
                        const sx = bx + rx;
                        if (sx < PAD || sx >= W - PAD || !validCenter[sy * W + sx]) continue;
                        const ddx = sx - bestX, ddy = sy - bestY;
                        let dist = ddx * ddx * fSpX + ddy * ddy * fSpY;
                        if (dist >= bestFullD) continue;
                        for (let k = 0; k < kCount; k++) {
                            const si = ((sy + offDy[k]) * W + (sx + offDx[k])) * 4;
                            const dr = offR[k] - data[si], dg = offG[k] - data[si + 1], db = offB[k] - data[si + 2];
                            dist += dr * dr + dg * dg + db * db;
                            if (dist >= bestFullD) break;
                        }
                        if (dist < bestFullD) { bestFullD = dist; bestSX = sx; bestSY = sy; }
                    }
                }
            }
            if (bestSX < 0) break;

            let sumQR = 0, sumQG = 0, sumQB = 0;
            for (let k = 0; k < kCount; k++) {
                const si = ((bestSY + offDy[k]) * W + (bestSX + offDx[k])) * 4;
                sumQR += data[si]; sumQG += data[si + 1]; sumQB += data[si + 2];
            }
            const oR = Math.max(-16, Math.min(16, ((sumPR - sumQR) / kCount) * 0.5));
            const oG = Math.max(-16, Math.min(16, ((sumPG - sumQG) / kCount) * 0.5));
            const oB = Math.max(-16, Math.min(16, ((sumPB - sumQB) / kCount) * 0.5));

            // Chép theo vùng bo tròn (tránh góc vuông mosaic) + hòa nhẹ 30% mép chồng với mảng lân cận đã lấp
            let filled = 0;
            for (let dy = -P; dy <= P; dy++) {
                const ty = bestY + dy, sy = bestSY + dy;
                for (let dx = -P; dx <= P; dx++) {
                    const r2 = dx * dx + dy * dy;
                    if (r2 > fillR2) continue;
                    const tx = bestX + dx, ti = ty * W + tx;
                    const si = (sy * W + (bestSX + dx)) * 4;
                    const nr = Math.max(0, Math.min(255, Math.round(data[si] + oR)));
                    const ng = Math.max(0, Math.min(255, Math.round(data[si + 1] + oG)));
                    const nb = Math.max(0, Math.min(255, Math.round(data[si + 2] + oB)));
                    if (hole[ti]) {
                        data[ti * 4] = nr; data[ti * 4 + 1] = ng; data[ti * 4 + 2] = nb; data[ti * 4 + 3] = 255;
                        hole[ti] = 0;
                        conf[ti] = Math.max(0.18, bestConf);
                        remaining--;
                        filled++;
                    } else if (origHole[ti] && r2 >= innerR2) {
                        // Làm tan đường nối giữa 2 mảng ghép kế nhau
                        data[ti * 4] = Math.round(data[ti * 4] * 0.72 + nr * 0.28);
                        data[ti * 4 + 1] = Math.round(data[ti * 4 + 1] * 0.72 + ng * 0.28);
                        data[ti * 4 + 2] = Math.round(data[ti * 4 + 2] * 0.72 + nb * 0.28);
                    }
                }
            }
            if (!filled) break;
        }

        // Lượt cân sáng liền biên xóa sạch ranh giới sáng/tối
        harmonizeBorderSeams(data, origHole, W, H);

        pix.putImageData(imgData, 0, 0);
        const out = document.createElement('canvas'); out.width = origW; out.height = origH;
        out.getContext('2d').drawImage(padImgC, PAD, PAD, origW, origH, 0, 0, origW, origH);
        return out;
    }

    function attach(host) {
        if (!host || host._lamaAttached) return;
        host._lamaAttached = true;
        const { state, $, mk, getView, ensureWC, pushUndo, markImageDirty, refreshEdit, setToolMode, getPx, toast } = host;

        const editTextBtn = $('p_tool-edittext');
        if (!editTextBtn) return;
        const eraseBtn = mk('button');
        eraseBtn.type = 'button';
        eraseBtn.id = 'p_tool-erase';
        eraseBtn.dataset.tmode = 'erase';
        eraseBtn.className = 'p-tool-btn px-2 py-0.5 rounded text-rose-200 hover:text-white font-semibold';
        eraseBtn.textContent = '✦ Xóa vật thể';
        editTextBtn.after(eraseBtn);
        eraseBtn.onclick = () => { eraseBtn.blur(); setToolMode('erase'); };

        const subBar = $('p_tool-subbar');
        const subErase = mk('div');
        subErase.id = 'p_sub-erase';
        subErase.className = 'hidden flex-wrap items-center gap-2 w-full';
        subErase.innerHTML = `
            <div class="flex items-center bg-black/50 border border-white/15 rounded-lg p-0.5 gap-0.5">
                <button type="button" data-emode="rect" class="p-emode-btn px-2 py-0.5 rounded font-bold bg-[#E50914] text-white">▭ Khoanh khung</button>
                <button type="button" data-emode="lasso" class="p-emode-btn px-2 py-0.5 rounded text-zinc-200 hover:text-white">✎ Vẽ quanh</button>
                <button type="button" data-emode="brush" class="p-emode-btn px-2 py-0.5 rounded text-zinc-200 hover:text-white">🖌 Bút tô</button>
                <button type="button" data-emode="unmask" class="p-emode-btn px-2 py-0.5 rounded text-zinc-300 hover:text-white">⌫ Tẩy vùng</button>
            </div>
            <div id="p_erase-size-wrap" class="hidden items-center space-x-1.5">
                <span class="text-zinc-300">Cỡ bút:</span>
                <input type="range" id="p_erase-brush-size" min="4" max="120" value="28" class="w-24 cursor-pointer">
                <span id="p_erase-brush-val" class="font-mono text-white w-9">28px</span>
            </div>
            <select id="p_erase-engine" title="100% xử lý cục bộ trên máy, không tải file từ mạng" class="bg-black/60 text-zinc-100 border border-white/15 rounded-lg px-2 py-0.5 text-[11px] font-semibold focus:outline-none">
                <option value="smart">Sắc nét (Khớp kết cấu)</option>
                <option value="smooth">Mịn nhanh (Nền phẳng)</option>
            </select>
            <label class="flex items-center space-x-1.5 cursor-pointer select-none text-emerald-200 font-semibold" title="Tự động xóa ngay khi bạn thả chuột">
                <input type="checkbox" id="p_erase-auto" checked class="w-3.5 h-3.5 accent-[#E50914]">
                <span>Tự xóa</span>
            </label>
            <button type="button" id="p_erase-clear" class="px-2 py-0.5 rounded text-zinc-300 hover:text-white">Xóa chọn</button>
            <span id="p_erase-status" class="text-emerald-300 font-mono text-[11px] truncate max-w-[180px]"></span>
            <button type="button" id="p_erase-run" class="hidden ml-auto btn-netflix px-3 py-1 rounded-lg font-bold items-center space-x-1"><span>✨ Xóa vật thể</span></button>
        `;
        subBar.appendChild(subErase);

        const wrap = $('p_canvas-wrap');
        const maskCanvas = mk('canvas');
        maskCanvas.id = 'p_erase-mask-canvas';
        maskCanvas.className = 'hidden absolute inset-0 w-full h-full pointer-events-none';
        maskCanvas.style.cssText = 'z-index:8;opacity:0.52;';
        const eraseSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        eraseSvg.id = 'p_erase-svg';
        eraseSvg.setAttribute('class', 'absolute inset-0 w-full h-full pointer-events-none overflow-visible');
        eraseSvg.style.zIndex = '11';
        wrap.appendChild(maskCanvas);
        wrap.appendChild(eraseSvg);

        const es = {
            mode: 'brush', brushSize: 28, autoRun: true, hasMask: false,
            imgId: null, busy: false, drawing: false,
            startPt: null, curPt: null, lastPt: null, lassoPts: []
        };

        function blurCtrl() {
            const ae = document.activeElement;
            if (ae && ae !== document.body && !['TEXTAREA'].includes(ae.tagName) && !(ae.tagName === 'INPUT' && ['text', 'number', 'search'].includes(ae.type))) {
                ae.blur();
            }
        }

        function syncMaskSize(v, forceClear = false) {
            if (!v) return;
            if (forceClear || es.imgId !== v.id || maskCanvas.width !== v.width || maskCanvas.height !== v.height) {
                es.imgId = v.id;
                maskCanvas.width = v.width;
                maskCanvas.height = v.height;
                maskCanvas.getContext('2d').clearRect(0, 0, v.width, v.height);
                es.hasMask = false;
            }
        }

        function clearMask() {
            const v = getView();
            if (v) syncMaskSize(v, true);
            eraseSvg.innerHTML = '';
            es.lassoPts = [];
            es.startPt = null;
        }

        function syncAutoUI() {
            es.autoRun = $('p_erase-auto').checked;
            const rb = $('p_erase-run');
            rb.classList.toggle('hidden', es.autoRun);
            rb.classList.toggle('flex', !es.autoRun);
        }

        function setEraseMode(m) {
            es.mode = m;
            subErase.querySelectorAll('.p-emode-btn').forEach(b => {
                b.className = b.dataset.emode === m
                    ? 'p-emode-btn px-2 py-0.5 rounded font-bold bg-[#E50914] text-white'
                    : 'p-emode-btn px-2 py-0.5 rounded text-zinc-200 hover:text-white';
            });
            const sw = $('p_erase-size-wrap');
            const showSize = (m === 'brush' || m === 'unmask');
            sw.classList.toggle('hidden', !showSize);
            sw.classList.toggle('flex', showSize);
            eraseSvg.innerHTML = '';
            blurCtrl();
        }
        subErase.querySelectorAll('.p-emode-btn').forEach(b => b.onclick = () => setEraseMode(b.dataset.emode));
        setEraseMode('brush');
        syncAutoUI();

        $('p_erase-auto').onchange = () => { syncAutoUI(); blurCtrl(); };
        $('p_erase-engine').onchange = () => blurCtrl();
        $('p_erase-brush-size').oninput = () => {
            es.brushSize = +$('p_erase-brush-size').value || 16;
            $('p_erase-brush-val').textContent = `${es.brushSize}px`;
        };
        $('p_erase-brush-size').onchange = () => blurCtrl();
        $('p_erase-brush-size').onmouseup = () => blurCtrl();
        $('p_erase-clear').onclick = () => { clearMask(); blurCtrl(); toast('Đã xóa vùng chọn.'); };

        function getScale() {
            const cv = $('p_editor-canvas');
            const r = cv.getBoundingClientRect();
            return { sx: r.width / Math.max(1, cv.width), sy: r.height / Math.max(1, cv.height) };
        }

        function drawEraseSvg(hoverPt = null) {
            if (state.toolMode !== 'erase') { eraseSvg.innerHTML = ''; return; }
            const { sx, sy } = getScale();
            let html = '';
            if (es.drawing && es.mode === 'rect' && es.startPt && es.curPt) {
                const x = Math.min(es.startPt.x, es.curPt.x) * sx;
                const y = Math.min(es.startPt.y, es.curPt.y) * sy;
                const w = Math.abs(es.curPt.x - es.startPt.x) * sx;
                const h = Math.abs(es.curPt.y - es.startPt.y) * sy;
                const bx = Math.round(x) + 0.5, by = Math.round(y) + 0.5;
                html += `<rect x="${bx}" y="${by}" width="${Math.max(1, Math.round(w))}" height="${Math.max(1, Math.round(h))}" fill="rgba(244,63,94,0.28)" stroke="rgba(18,18,22,0.9)" stroke-width="1" shape-rendering="crispEdges"/>`;
                html += `<rect x="${bx}" y="${by}" width="${Math.max(1, Math.round(w))}" height="${Math.max(1, Math.round(h))}" fill="none" stroke="#ffffff" stroke-width="1" stroke-dasharray="4 4" shape-rendering="crispEdges"/>`;
            } else if (es.drawing && es.mode === 'lasso' && es.lassoPts.length > 1) {
                const pts = es.lassoPts.map(p => `${(p.x * sx).toFixed(1)},${(p.y * sy).toFixed(1)}`).join(' ');
                html += `<polygon points="${pts}" fill="rgba(244,63,94,0.28)" stroke="rgba(18,18,22,0.9)" stroke-width="1.5"/>`;
                html += `<polygon points="${pts}" fill="none" stroke="#ffffff" stroke-width="1" stroke-dasharray="4 4"/>`;
            } else if (hoverPt && (es.mode === 'brush' || es.mode === 'unmask')) {
                const cx = hoverPt.x * sx, cy = hoverPt.y * sy;
                const rad = Math.max(2, (es.brushSize / 2) * sx);
                const col = es.mode === 'unmask' ? '#38bdf8' : '#fb7185';
                html += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rad.toFixed(1)}" fill="${es.mode === 'unmask' ? 'rgba(56,189,248,0.14)' : 'rgba(244,63,94,0.18)'}" stroke="rgba(18,18,22,0.85)" stroke-width="1.6"/>`;
                html += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rad.toFixed(1)}" fill="none" stroke="${col}" stroke-width="1"/>`;
            }
            eraseSvg.innerHTML = html;
        }

        function paintMaskStroke(x0, y0, x1, y1, erase) {
            const ctx = maskCanvas.getContext('2d');
            ctx.save();
            ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
            ctx.strokeStyle = '#ff2e5b';
            ctx.fillStyle = '#ff2e5b';
            ctx.lineWidth = es.brushSize;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x1, y1, es.brushSize / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            if (!erase) es.hasMask = true;
        }

        function fillMaskRect(a, b) {
            const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
            const w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
            if (w < 4 || h < 4) return false;
            const ctx = maskCanvas.getContext('2d');
            ctx.save();
            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = '#ff2e5b';
            ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
            ctx.restore();
            es.hasMask = true;
            return true;
        }

        function fillMaskPolygon(pts) {
            if (pts.length < 3) return false;
            const ctx = maskCanvas.getContext('2d');
            ctx.save();
            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = '#ff2e5b';
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
            es.hasMask = true;
            return true;
        }

        const cv = $('p_editor-canvas');
        cv.addEventListener('mousedown', e => {
            blurCtrl();
            if (state.toolMode !== 'erase' || es.busy) return;
            const v = getView();
            if (!v) return;
            if (e.button === 1 || (e.button === 0 && e.shiftKey)) return;
            if (e.button !== 0) return;
            e.preventDefault();
            e.stopImmediatePropagation();
            syncMaskSize(v, false);
            maskCanvas.classList.remove('hidden');
            const pt = getPx(e);
            es.drawing = true;
            es.startPt = pt; es.curPt = pt; es.lastPt = pt;
            if (es.mode === 'lasso') es.lassoPts = [pt];
            else if (es.mode === 'brush' || es.mode === 'unmask') paintMaskStroke(pt.x, pt.y, pt.x, pt.y, es.mode === 'unmask');
            drawEraseSvg(pt);
        }, true);

        window.addEventListener('mousemove', e => {
            if (state.toolMode !== 'erase') return;
            const v = getView();
            if (!v) return;
            const r = cv.getBoundingClientRect();
            const inside = (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom);
            if (!es.drawing) {
                if (inside) {
                    cv.style.cursor = (es.mode === 'brush' || es.mode === 'unmask') ? 'none' : 'crosshair';
                    drawEraseSvg(getPx(e));
                } else {
                    eraseSvg.innerHTML = '';
                }
                return;
            }
            const pt = getPx(e);
            pt.x = Math.max(0, Math.min(v.width, pt.x));
            pt.y = Math.max(0, Math.min(v.height, pt.y));
            es.curPt = pt;
            if (es.mode === 'lasso') {
                const last = es.lassoPts[es.lassoPts.length - 1];
                if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 2) es.lassoPts.push(pt);
            } else if (es.mode === 'brush' || es.mode === 'unmask') {
                paintMaskStroke(es.lastPt.x, es.lastPt.y, pt.x, pt.y, es.mode === 'unmask');
                es.lastPt = pt;
            }
            drawEraseSvg(pt);
        });

        window.addEventListener('mouseup', () => {
            if (!es.drawing) return;
            es.drawing = false;
            let added = false;
            if (es.mode === 'rect' && es.startPt && es.curPt) added = fillMaskRect(es.startPt, es.curPt);
            else if (es.mode === 'lasso' && es.lassoPts.length >= 3) added = fillMaskPolygon(es.lassoPts);
            else if (es.mode === 'brush') added = true;
            es.lassoPts = [];
            es.startPt = null;
            drawEraseSvg(es.curPt);
            if (added && es.autoRun && es.mode !== 'unmask' && es.hasMask) {
                executeErase();
            }
        });

        async function executeErase() {
            const v = getView();
            if (!v || es.busy) return;
            syncMaskSize(v, false);
            const W = v.width, H = v.height;
            const md = maskCanvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
            let minX = W, minY = H, maxX = -1, maxY = -1;
            for (let y = 0; y < H; y++) {
                for (let x = 0; x < W; x++) {
                    if (md[(y * W + x) * 4 + 3] > 20) {
                        if (x < minX) minX = x; if (x > maxX) maxX = x;
                        if (y < minY) minY = y; if (y > maxY) maxY = y;
                    }
                }
            }
            if (maxX < minX) return toast('Hãy khoanh khung, vẽ quanh hoặc tô lên vật thể cần xóa trước!');

            es.busy = true;
            const runBtn = $('p_erase-run'), stEl = $('p_erase-status');
            runBtn.disabled = true;
            const engine = $('p_erase-engine').value;
            stEl.textContent = 'Đang phục hồi...';
            await new Promise(r => setTimeout(r, 18));

            try {
                const dilC = mk('canvas'); dilC.width = W; dilC.height = H;
                const dilX = dilC.getContext('2d');
                for (const [ox, oy] of [[0,0],[-2,0],[2,0],[0,-2],[0,2],[-1,-1],[1,-1],[-1,1],[1,1]]) {
                    dilX.drawImage(maskCanvas, ox, oy);
                }
                const mw = maxX - minX + 1, mh = maxY - minY + 1;
                // Đệm ngang rộng để lấy nhiều nền 2 bên, đệm dọc gọn để không bị ép thu nhỏ ảnh cao!
                const padX = Math.max(96, Math.round(mw * 1.45));
                const padY = Math.max(48, Math.round(Math.min(mh * 0.4, 120)));
                const cx = Math.max(0, minX - padX), cy = Math.max(0, minY - padY);
                const cr = Math.min(W, maxX + 1 + padX), cb = Math.min(H, maxY + 1 + padY);
                const cropW = cr - cx, cropH = cb - cy;

                const baseCanvas = ensureWC(v);
                const srcCrop = mk('canvas'); srcCrop.width = cropW; srcCrop.height = cropH;
                srcCrop.getContext('2d').drawImage(baseCanvas, cx, cy, cropW, cropH, 0, 0, cropW, cropH);
                const mskCrop = mk('canvas'); mskCrop.width = cropW; mskCrop.height = cropH;
                mskCrop.getContext('2d').drawImage(dilC, cx, cy, cropW, cropH, 0, 0, cropW, cropH);

                let filledCrop = null;
                if (engine === 'smooth') {
                    filledCrop = runSmoothOffline(srcCrop, mskCrop);
                } else {
                    const maxDim = 640;
                    const scale = Math.min(1, maxDim / Math.max(cropW, cropH));
                    if (scale < 0.99) {
                        const rw = Math.max(40, Math.round(cropW * scale)), rh = Math.max(40, Math.round(cropH * scale));
                        const rImg = mk('canvas'); rImg.width = rw; rImg.height = rh;
                        const rix = rImg.getContext('2d'); rix.imageSmoothingQuality = 'high'; rix.drawImage(srcCrop, 0, 0, rw, rh);
                        const rMsk = mk('canvas'); rMsk.width = rw; rMsk.height = rh;
                        rMsk.getContext('2d').drawImage(mskCrop, 0, 0, rw, rh);
                        const resSmall = runCriminisiExemplar(rImg, rMsk);
                        filledCrop = mk('canvas'); filledCrop.width = cropW; filledCrop.height = cropH;
                        const fx = filledCrop.getContext('2d'); fx.imageSmoothingQuality = 'high';
                        fx.drawImage(resSmall, 0, 0, rw, rh, 0, 0, cropW, cropH);
                    } else {
                        filledCrop = runCriminisiExemplar(srcCrop, mskCrop);
                    }
                }

                const alphaC = mk('canvas'); alphaC.width = cropW; alphaC.height = cropH;
                const ax = alphaC.getContext('2d');
                ax.save();
                if ('filter' in ax) ax.filter = 'blur(1.4px)';
                ax.drawImage(mskCrop, 0, 0);
                ax.restore();

                const patchC = mk('canvas'); patchC.width = cropW; patchC.height = cropH;
                const px = patchC.getContext('2d');
                px.drawImage(filledCrop, 0, 0);
                px.globalCompositeOperation = 'destination-in';
                px.drawImage(alphaC, 0, 0);

                pushUndo(v);
                baseCanvas.getContext('2d').drawImage(patchC, cx, cy);
                clearMask();
                markImageDirty(v);
                refreshEdit(v);
                stEl.textContent = '✓ Xong (Ctrl+Z hoàn tác)';
            } catch (err) {
                console.error(err);
                stEl.textContent = 'Lỗi xử lý';
                toast('Không thể xóa vùng này: ' + (err.message || err), 'error');
            } finally {
                es.busy = false;
                runBtn.disabled = false;
                blurCtrl();
            }
        }

        $('p_erase-run').onclick = () => { blurCtrl(); executeErase(); };

        window.addEventListener('keydown', e => {
            if (typeof SuiteCoordinator !== 'undefined' && SuiteCoordinator.activeTool !== 'patcher') return;
            const ae = document.activeElement, tag = ae?.tagName;
            const isTextTyping = (tag === 'TEXTAREA') || (tag === 'INPUT' && ['text', 'number', 'search', 'email', 'url', 'password'].includes(ae.type));
            if ((e.ctrlKey || e.metaKey) && !isTextTyping && (tag === 'INPUT' || tag === 'SELECT')) {
                const k = e.key.toLowerCase();
                if (k === 'z' && !e.shiftKey) { e.preventDefault(); $('p_btn-edit-undo')?.click(); return; }
                if (k === 'y' || (e.shiftKey && k === 'z')) { e.preventDefault(); $('p_btn-edit-redo')?.click(); return; }
            }
            if (state.toolMode !== 'erase' || isTextTyping) return;
            if (e.key === 'Enter' && es.hasMask && !es.busy) { e.preventDefault(); executeErase(); }
            else if (e.key === 'Escape' && es.hasMask) { e.preventDefault(); clearMask(); }
        });

        window.__SE_LAMA_ERASE__.onToolChange = m => {
            const on = (m === 'erase');
            subErase.classList.toggle('hidden', !on);
            subErase.classList.toggle('flex', on);
            maskCanvas.classList.toggle('hidden', !on);
            if (on) {
                const v = getView();
                if (v) syncMaskSize(v, false);
            } else {
                eraseSvg.innerHTML = '';
            }
        };

        const listObs = new MutationObserver(() => {
            const v = getView();
            if (v && es.imgId && es.imgId !== v.id) syncMaskSize(v, true);
        });
        const fnEl = $('p_canvas-filename');
        if (fnEl) listObs.observe(fnEl, { childList: true, characterData: true, subtree: true });
    }

    window.__SE_LAMA_ERASE__ = { attach, onToolChange: null };
    if (window.__SE_PATCHER_HOST__) attach(window.__SE_PATCHER_HOST__);
})();
