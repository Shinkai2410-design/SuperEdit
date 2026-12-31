// SuperEdit — Công cụ Xóa Vật Thể 100% Offline (Multi-Scale Content-Aware PatchMatch & Diffusion)
// Không tải model ngoài, không gọi mạng — an toàn tuyệt đối trên máy công ty bảo mật cao.
(() => {
    // Khởi tạo vùng lỗ bằng khuếch tán màu điều hòa mượt từ viền xung quanh
    function diffuseFill(data, mask, W, H, iters) {
        const N = W * H;
        // Gán giá trị ban đầu cho vùng mask bằng trung bình các pixel viền hợp lệ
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
            if (mask[i]) {
                R[i] = ar; G[i] = ag; B[i] = ab;
                holeIdx.push(i);
            } else {
                R[i] = data[i * 4]; G[i] = data[i * 4 + 1]; B[i] = data[i * 4 + 2];
            }
        }
        // Gauss-Seidel SOR (omega = 1.65 hội tụ nhanh gấp 4 lần Jacobi)
        const om = 1.65;
        for (let it = 0; it < iters; it++) {
            for (let k = 0; k < holeIdx.length; k++) {
                const i = holeIdx[k];
                const x = i % W, y = (i / W) | 0;
                if (x === 0 || y === 0 || x === W - 1 || y === H - 1) continue;
                const nr = 0.25 * (R[i - 1] + R[i + 1] + R[i - W] + R[i + W]);
                const ng = 0.25 * (G[i - 1] + G[i + 1] + G[i - W] + G[i + W]);
                const nb = 0.25 * (B[i - 1] + B[i + 1] + B[i - W] + B[i + W]);
                R[i] += (nr - R[i]) * om;
                G[i] += (ng - G[i]) * om;
                B[i] += (nb - B[i]) * om;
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

    // Chế độ Mịn nhanh: Khuếch tán nền mượt + tự đo & rải hạt nhiễu camera 2x2 khớp nền thật
    function runSmoothOffline(srcCanvas, maskCanvas) {
        const W = srcCanvas.width, H = srcCanvas.height;
        const out = document.createElement('canvas'); out.width = W; out.height = H;
        const ctx = out.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(srcCanvas, 0, 0);
        const im = ctx.getImageData(0, 0, W, H), d = im.data;
        const md = maskCanvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
        const mask = new Uint8Array(W * H);
        for (let i = 0; i < W * H; i++) if (md[i * 4 + 3] > 20) mask[i] = 1;

        // Đo độ hạt nhiễu cục bộ từ vòng nền hợp lệ sát ngoài vùng mask
        const diffs = [];
        for (let y = 2; y < H - 2; y++) {
            for (let x = 2; x < W - 2; x++) {
                const i = y * W + x;
                if (mask[i]) continue;
                if (mask[i - 2] || mask[i + 2] || mask[i - 2 * W] || mask[i + 2 * W]) {
                    const y0 = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
                    const j = i + 1;
                    if (!mask[j]) {
                        const y1 = 0.299 * d[j * 4] + 0.587 * d[j * 4 + 1] + 0.114 * d[j * 4 + 2];
                        diffs.push(Math.abs(y0 - y1));
                    }
                }
            }
        }
        diffs.sort((a, b) => a - b);
        const grain = diffs.length ? Math.min(12, diffs[diffs.length >> 1] * 1.45) : 1.5;

        // Khuếch tán đa tầng nhanh (nửa độ phân giải trước để phủ đều mảng lớn rồi tinh chỉnh 1:1)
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
        for (let i = 0; i < W * H; i++) {
            if (mask[i]) {
                d[i * 4] = upD[i * 4]; d[i * 4 + 1] = upD[i * 4 + 1]; d[i * 4 + 2] = upD[i * 4 + 2]; d[i * 4 + 3] = 255;
            }
        }
        // Khuếch tán nhẹ thêm ở 1:1 cho liền mép tuyệt đối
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

    // Khoảng cách SSD giữa 2 mảng (2P+1)x(2P+1) có cắt sớm (early exit) để chạy siêu nhanh
    function patchDist(img, w, ax, ay, bx, by, P, limit) {
        let sum = 0;
        for (let dy = -P; dy <= P; dy++) {
            let ia = ((ay + dy) * w + (ax - P)) * 4;
            let ib = ((by + dy) * w + (bx - P)) * 4;
            for (let dx = -P; dx <= P; dx++) {
                const dr = img[ia] - img[ib];
                const dg = img[ia + 1] - img[ib + 1];
                const db = img[ia + 2] - img[ib + 2];
                sum += dr * dr + dg * dg + db * db;
                if (sum >= limit) return sum;
                ia += 4; ib += 4;
            }
        }
        return sum;
    }

    // Chế độ Thông minh: Multi-Scale Coarse-to-Fine PatchMatch (kiểu Content-Aware Fill, 100% Offline)
    function runMultiScalePatchMatch(srcCanvas, maskCanvas) {
        const origW = srcCanvas.width, origH = srcCanvas.height;
        const P_PAD = 4;
        // Đệm thêm viền 4px (lặp mép) để xóa vật thể sát biên ảnh cũng không bị lỗi tọa độ
        const padW = origW + P_PAD * 2, padH = origH + P_PAD * 2;
        const padImgC = document.createElement('canvas'); padImgC.width = padW; padImgC.height = padH;
        const pix = padImgC.getContext('2d');
        pix.drawImage(srcCanvas, P_PAD, P_PAD);
        // Lặp 4 mép ra phần đệm
        pix.drawImage(srcCanvas, 0, 0, origW, 1, P_PAD, 0, origW, P_PAD);
        pix.drawImage(srcCanvas, 0, origH - 1, origW, 1, P_PAD, P_PAD + origH, origW, P_PAD);
        pix.drawImage(padImgC, P_PAD, 0, 1, padH, 0, 0, P_PAD, padH);
        pix.drawImage(padImgC, P_PAD + origW - 1, 0, 1, padH, P_PAD + origW, 0, P_PAD, padH);

        const padMskC = document.createElement('canvas'); padMskC.width = padW; padMskC.height = padH;
        padMskC.getContext('2d').drawImage(maskCanvas, P_PAD, P_PAD);

        // Xây tháp độ phân giải từ lớn → nhỏ (tối đa 4 tầng)
        const levels = [];
        let curImgC = padImgC, curMskC = padMskC;
        for (let lv = 0; lv < 4; lv++) {
            const w = curImgC.width, h = curImgC.height;
            const d = curImgC.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
            const md = curMskC.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
            const m = new Uint8Array(w * h);
            let minX = w, minY = h, maxX = -1, maxY = -1;
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
                const i = y * w + x;
                if (md[i * 4 + 3] > 25) {
                    m[i] = 1;
                    if (x < minX) minX = x; if (x > maxX) maxX = x;
                    if (y < minY) minY = y; if (y > maxY) maxY = y;
                }
            }
            levels.push({ w, h, data: new Uint8ClampedArray(d), mask: m, minX, minY, maxX, maxY });
            const holeSpan = Math.max(maxX - minX + 1, maxY - minY + 1);
            if (holeSpan <= 16 || Math.min(w, h) <= 44) break;
            const nw = Math.max(24, Math.round(w * 0.5)), nh = Math.max(24, Math.round(h * 0.5));
            const nImg = document.createElement('canvas'); nImg.width = nw; nImg.height = nh;
            const nix = nImg.getContext('2d'); nix.imageSmoothingQuality = 'high'; nix.drawImage(curImgC, 0, 0, nw, nh);
            const nMsk = document.createElement('canvas'); nMsk.width = nw; nMsk.height = nh;
            nMsk.getContext('2d').drawImage(curMskC, 0, 0, nw, nh);
            curImgC = nImg; curMskC = nMsk;
        }

        let seed = 1234567;
        const rnd = k => (seed = (seed * 48271) % 2147483647) % k;
        let prevNnfX = null, prevNnfY = null, prevW = 0, prevH = 0;

        // Xử lý từ tầng thô nhất lên tầng nét nhất (Coarse → Fine)
        for (let lv = levels.length - 1; lv >= 0; lv--) {
            const L = levels[lv], { w, h, data, mask } = L;
            const P = lv === 0 ? 3 : 2; // 7x7 ở mức gốc giữ kết cấu sắc nét, 5x5 ở mức thô chạy nhanh

            if (lv === levels.length - 1) {
                diffuseFill(data, mask, w, h, 60);
            } else {
                // Phóng tầng trước lên làm nền khởi tạo cho vùng mask của tầng hiện tại
                const prev = levels[lv + 1];
                const pC = document.createElement('canvas'); pC.width = prev.w; pC.height = prev.h;
                pC.getContext('2d').putImageData(new ImageData(prev.data, prev.w, prev.h), 0, 0);
                const uC = document.createElement('canvas'); uC.width = w; uC.height = h;
                const ux = uC.getContext('2d'); ux.imageSmoothingQuality = 'high'; ux.drawImage(pC, 0, 0, w, h);
                const ud = ux.getImageData(0, 0, w, h).data;
                for (let i = 0; i < w * h; i++) {
                    if (mask[i]) {
                        data[i * 4] = ud[i * 4]; data[i * 4 + 1] = ud[i * 4 + 1]; data[i * 4 + 2] = ud[i * 4 + 2]; data[i * 4 + 3] = 255;
                    }
                }
            }

            // Lập bảng các tâm mảng nguồn hoàn toàn sạch (không dính pixel lỗ nào)
            const validCenter = new Uint8Array(w * h);
            const validX = [], validY = [];
            for (let y = P; y < h - P; y++) {
                for (let x = P; x < w - P; x++) {
                    let ok = 1;
                    for (let dy = -P; dy <= P && ok; dy++) {
                        const row = (y + dy) * w + x;
                        for (let dx = -P; dx <= P; dx++) if (mask[row + dx]) { ok = 0; break; }
                    }
                    if (ok) { validCenter[y * w + x] = 1; validX.push(x); validY.push(y); }
                }
            }
            if (!validX.length) {
                if (lv === 0) diffuseFill(data, mask, w, h, 40);
                prevNnfX = prevNnfY = null;
                continue;
            }

            // Vùng hoạt động = vùng mask giãn thêm P pixel để mảng ghép đan khít qua mép lỗ
            const active = new Uint8Array(w * h);
            const ax0 = Math.max(P, L.minX - P), ay0 = Math.max(P, L.minY - P);
            const ax1 = Math.min(w - 1 - P, L.maxX + P), ay1 = Math.min(h - 1 - P, L.maxY + P);
            const activeList = [];
            for (let y = ay0; y <= ay1; y++) {
                for (let x = ax0; x <= ax1; x++) {
                    let near = 0;
                    for (let dy = -P; dy <= P && !near; dy++) {
                        const row = (y + dy) * w + x;
                        for (let dx = -P; dx <= P; dx++) if (mask[row + dx]) { near = 1; break; }
                    }
                    if (near) { active[y * w + x] = 1; activeList.push(y * w + x); }
                }
            }

            const nnfX = new Int16Array(w * h).fill(-1);
            const nnfY = new Int16Array(w * h).fill(-1);
            const nnfD = new Float32Array(w * h).fill(1e12);
            const vLen = validX.length;

            // Khởi tạo NNF từ tầng trước (nếu có) hoặc chọn ngẫu nhiên từ tập nguồn sạch
            for (let k = 0; k < activeList.length; k++) {
                const i = activeList[k], x = i % w, y = (i / w) | 0;
                let sx = -1, sy = -1;
                if (prevNnfX && prevW > 0) {
                    const px = Math.min(prevW - 1, Math.round((x * prevW) / w));
                    const py = Math.min(prevH - 1, Math.round((y * prevH) / h));
                    const pi = py * prevW + px;
                    if (prevNnfX[pi] >= 0) {
                        const cx = Math.max(P, Math.min(w - 1 - P, Math.round((prevNnfX[pi] * w) / prevW)));
                        const cy = Math.max(P, Math.min(h - 1 - P, Math.round((prevNnfY[pi] * h) / prevH)));
                        if (validCenter[cy * w + cx]) { sx = cx; sy = cy; }
                    }
                }
                if (sx < 0) { const ri = rnd(vLen); sx = validX[ri]; sy = validY[ri]; }
                nnfX[i] = sx; nnfY[i] = sy;
                nnfD[i] = patchDist(data, w, x, y, sx, sy, P, 1e12);
            }

            // Vòng lặp EM PatchMatch: Lan truyền láng giềng + Tìm ngẫu nhiên + Bỏ phiếu ghép mảng
            const emIters = lv === 0 ? 3 : 4;
            const accR = new Float32Array(w * h), accG = new Float32Array(w * h), accB = new Float32Array(w * h), accW = new Float32Array(w * h);

            for (let em = 0; em < emIters; em++) {
                // Cập nhật lại khoảng cách sau lần bỏ phiếu trước
                if (em > 0) {
                    for (let k = 0; k < activeList.length; k++) {
                        const i = activeList[k], x = i % w, y = (i / w) | 0;
                        nnfD[i] = patchDist(data, w, x, y, nnfX[i], nnfY[i], P, 1e12);
                    }
                }
                // 2 lượt quét xuôi & ngược (Barnes PatchMatch)
                for (let pass = 0; pass < 2; pass++) {
                    const fwd = (pass === 0);
                    const start = fwd ? 0 : activeList.length - 1;
                    const end = fwd ? activeList.length : -1;
                    const step = fwd ? 1 : -1;
                    for (let k = start; k !== end; k += step) {
                        const i = activeList[k], x = i % w, y = (i / w) | 0;
                        let bx = nnfX[i], by = nnfY[i], bd = nnfD[i];

                        // 1. Lan truyền từ láng giềng ngang & dọc
                        const nb1 = fwd ? (i - 1) : (i + 1);
                        if (active[nb1] && nnfX[nb1] >= 0) {
                            const cx = nnfX[nb1] + (fwd ? 1 : -1), cy = nnfY[nb1];
                            if (cx >= P && cx < w - P && validCenter[cy * w + cx]) {
                                const d1 = patchDist(data, w, x, y, cx, cy, P, bd);
                                if (d1 < bd) { bd = d1; bx = cx; by = cy; }
                            }
                        }
                        const nb2 = fwd ? (i - w) : (i + w);
                        if (nb2 >= 0 && nb2 < w * h && active[nb2] && nnfX[nb2] >= 0) {
                            const cx = nnfX[nb2], cy = nnfY[nb2] + (fwd ? 1 : -1);
                            if (cy >= P && cy < h - P && validCenter[cy * w + cx]) {
                                const d2 = patchDist(data, w, x, y, cx, cy, P, bd);
                                if (d2 < bd) { bd = d2; bx = cx; by = cy; }
                            }
                        }

                        // 2. Tìm kiếm ngẫu nhiên thu nhỏ bán kính dần
                        let rad = Math.max(w, h) >> 1;
                        while (rad >= 2) {
                            const cx = bx + rnd(rad * 2 + 1) - rad;
                            const cy = by + rnd(rad * 2 + 1) - rad;
                            if (cx >= P && cx < w - P && cy >= P && cy < h - P && validCenter[cy * w + cx]) {
                                const dr = patchDist(data, w, x, y, cx, cy, P, bd);
                                if (dr < bd) { bd = dr; bx = cx; by = cy; }
                            }
                            rad >>= 1;
                        }
                        nnfX[i] = bx; nnfY[i] = by; nnfD[i] = bd;
                    }
                }

                // 3. Bỏ phiếu trọng số từ tất cả các mảng chồng lấn để xóa sạch đường nối
                accR.fill(0); accG.fill(0); accB.fill(0); accW.fill(0);
                const normScale = (2 * P + 1) * (2 * P + 1) * 120;
                for (let k = 0; k < activeList.length; k++) {
                    const i = activeList[k], x = i % w, y = (i / w) | 0;
                    const sx = nnfX[i], sy = nnfY[i];
                    const wt = 1 / (1 + nnfD[i] / normScale);
                    for (let dy = -P; dy <= P; dy++) {
                        const ty = y + dy, ry = sy + dy;
                        let ti = ty * w + (x - P);
                        let si = (ry * w + (sx - P)) * 4;
                        for (let dx = -P; dx <= P; dx++, ti++, si += 4) {
                            if (mask[ti]) {
                                accR[ti] += data[si] * wt;
                                accG[ti] += data[si + 1] * wt;
                                accB[ti] += data[si + 2] * wt;
                                accW[ti] += wt;
                            }
                        }
                    }
                }

                // Cập nhật pixel lỗ; ở vòng cuối tầng nét nhất pha 30% pixel tâm khớp nhất để giữ độ sắc sỏi/hạt
                const keepCrisp = (lv === 0 && em === emIters - 1) ? 0.30 : 0;
                for (let k = 0; k < activeList.length; k++) {
                    const i = activeList[k];
                    if (!mask[i] || accW[i] <= 0) continue;
                    let nr = accR[i] / accW[i], ng = accG[i] / accW[i], nb = accB[i] / accW[i];
                    if (keepCrisp > 0 && nnfX[i] >= 0) {
                        const si = (nnfY[i] * w + nnfX[i]) * 4;
                        nr = nr * (1 - keepCrisp) + data[si] * keepCrisp;
                        ng = ng * (1 - keepCrisp) + data[si + 1] * keepCrisp;
                        nb = nb * (1 - keepCrisp) + data[si + 2] * keepCrisp;
                    }
                    data[i * 4] = Math.max(0, Math.min(255, Math.round(nr)));
                    data[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(ng)));
                    data[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(nb)));
                    data[i * 4 + 3] = 255;
                }
            }

            prevNnfX = nnfX; prevNnfY = nnfY; prevW = w; prevH = h;
        }

        // Bỏ phần viền đệm 4px, trả về ảnh kích thước gốc của vùng crop
        const fullPad = document.createElement('canvas'); fullPad.width = padW; fullPad.height = padH;
        fullPad.getContext('2d').putImageData(new ImageData(levels[0].data, padW, padH), 0, 0);
        const out = document.createElement('canvas'); out.width = origW; out.height = origH;
        out.getContext('2d').drawImage(fullPad, P_PAD, P_PAD, origW, origH, 0, 0, origW, origH);
        return out;
    }

    function attach(host) {
        if (!host || host._lamaAttached) return;
        host._lamaAttached = true;
        const { state, $, mk, getView, ensureWC, pushUndo, markImageDirty, refreshEdit, setToolMode, getPx, toast } = host;

        // 1. Chèn nút "✦ Xóa vật thể" ngay cạnh nút "✦ Edit chữ"
        const editTextBtn = $('p_tool-edittext');
        if (!editTextBtn) return;
        const eraseBtn = mk('button');
        eraseBtn.type = 'button';
        eraseBtn.id = 'p_tool-erase';
        eraseBtn.dataset.tmode = 'erase';
        eraseBtn.className = 'p-tool-btn px-2 py-0.5 rounded text-rose-200 hover:text-white font-semibold';
        eraseBtn.textContent = '✦ Xóa vật thể';
        editTextBtn.after(eraseBtn);
        eraseBtn.onclick = () => setToolMode('erase');

        // 2. Chèn thanh tùy chọn #p_sub-erase vào trong #p_tool-subbar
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
                <option value="smart">Thông minh (Khớp kết cấu)</option>
                <option value="smooth">Mịn nhanh (Nền phẳng)</option>
            </select>
            <button type="button" id="p_erase-clear" class="px-2 py-0.5 rounded text-zinc-300 hover:text-white">Xóa chọn</button>
            <span id="p_erase-status" class="text-emerald-300 font-mono text-[11px] truncate max-w-[200px]">Offline 100%</span>
            <button type="button" id="p_erase-run" class="ml-auto btn-netflix px-3 py-1 rounded-lg font-bold flex items-center space-x-1"><span>✨ Xóa vật thể</span></button>
        `;
        subBar.appendChild(subErase);

        // 3. Chèn lớp mask đỏ bán trong suốt + lớp SVG preview riêng trong #p_canvas-wrap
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
            mode: 'rect',
            brushSize: 28,
            hasMask: false,
            imgId: null,
            busy: false,
            drawing: false,
            startPt: null,
            curPt: null,
            lastPt: null,
            lassoPts: []
        };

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
        }
        subErase.querySelectorAll('.p-emode-btn').forEach(b => b.onclick = () => setEraseMode(b.dataset.emode));
        setEraseMode('rect');

        $('p_erase-brush-size').oninput = () => {
            es.brushSize = +$('p_erase-brush-size').value || 16;
            $('p_erase-brush-val').textContent = `${es.brushSize}px`;
        };
        $('p_erase-clear').onclick = () => { clearMask(); toast('Đã xóa vùng chọn.'); };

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
            if (w < 3 || h < 3) return;
            const ctx = maskCanvas.getContext('2d');
            ctx.save();
            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = '#ff2e5b';
            ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
            ctx.restore();
            es.hasMask = true;
        }

        function fillMaskPolygon(pts) {
            if (pts.length < 3) return;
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
        }

        const cv = $('p_editor-canvas');
        cv.addEventListener('mousedown', e => {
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
            if (es.mode === 'rect' && es.startPt && es.curPt) fillMaskRect(es.startPt, es.curPt);
            else if (es.mode === 'lasso' && es.lassoPts.length >= 3) fillMaskPolygon(es.lassoPts);
            es.lassoPts = [];
            es.startPt = null;
            drawEraseSvg(es.curPt);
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
            stEl.textContent = 'Đang phục hồi nền...';
            await new Promise(r => setTimeout(r, 25));

            try {
                // Giãn nhẹ vùng mask 2px để ăn hết viền bóng mờ quanh vật thể
                const dilC = mk('canvas'); dilC.width = W; dilC.height = H;
                const dilX = dilC.getContext('2d');
                for (const [ox, oy] of [[0,0],[-2,0],[2,0],[0,-2],[0,2],[-1,-1],[1,-1],[-1,1],[1,1]]) {
                    dilX.drawImage(maskCanvas, ox, oy);
                }
                const mw = maxX - minX + 1, mh = maxY - minY + 1;
                const pad = Math.max(48, Math.round(Math.max(mw, mh) * 0.85));
                const cx = Math.max(0, minX - pad), cy = Math.max(0, minY - pad);
                const cr = Math.min(W, maxX + 1 + pad), cb = Math.min(H, maxY + 1 + pad);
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
                    // Giới hạn cạnh xử lý tối đa 380px cho tốc độ < 1 giây, giữ 1:1 với vật thể vừa/nhỏ
                    const maxDim = 380;
                    const scale = Math.min(1, maxDim / Math.max(cropW, cropH));
                    if (scale < 0.99) {
                        const rw = Math.max(32, Math.round(cropW * scale)), rh = Math.max(32, Math.round(cropH * scale));
                        const rImg = mk('canvas'); rImg.width = rw; rImg.height = rh;
                        const rix = rImg.getContext('2d'); rix.imageSmoothingQuality = 'high'; rix.drawImage(srcCrop, 0, 0, rw, rh);
                        const rMsk = mk('canvas'); rMsk.width = rw; rMsk.height = rh;
                        rMsk.getContext('2d').drawImage(mskCrop, 0, 0, rw, rh);
                        const resSmall = runMultiScalePatchMatch(rImg, rMsk);
                        filledCrop = mk('canvas'); filledCrop.width = cropW; filledCrop.height = cropH;
                        const fx = filledCrop.getContext('2d'); fx.imageSmoothingQuality = 'high';
                        fx.drawImage(resSmall, 0, 0, rw, rh, 0, 0, cropW, cropH);
                    } else {
                        filledCrop = runMultiScalePatchMatch(srcCrop, mskCrop);
                    }
                }

                // Ghép mượt chỉ đúng bên trong vùng mask (mép mềm 2px), không đụng tới pixel ngoài
                const alphaC = mk('canvas'); alphaC.width = cropW; alphaC.height = cropH;
                const ax = alphaC.getContext('2d');
                ax.save();
                if ('filter' in ax) ax.filter = 'blur(2px)';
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
                stEl.textContent = '✓ Xong (Offline 100%)';
                toast('Đã xóa vật thể & phục hồi nền! Ctrl+S để lưu hoặc Ctrl+Z để hoàn tác.', 'success');
            } catch (err) {
                console.error(err);
                stEl.textContent = 'Lỗi xử lý';
                toast('Không thể xóa vùng này: ' + (err.message || err), 'error');
            } finally {
                es.busy = false;
                runBtn.disabled = false;
            }
        }

        $('p_erase-run').onclick = executeErase;

        window.addEventListener('keydown', e => {
            if ((typeof SuiteCoordinator !== 'undefined' && SuiteCoordinator.activeTool !== 'patcher') || state.toolMode !== 'erase') return;
            const tag = document.activeElement?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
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
