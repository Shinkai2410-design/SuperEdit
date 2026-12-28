// SUPEREDIT — Sửa chữ trực tiếp & Tìm/Thay hàng loạt cho PDF điện tử (file độc lập)
(function () {
    const mk = t => document.createElement(t);
    const toZenkaku = s => String(s).replace(/[!-~]/g, c => String.fromCharCode(c.charCodeAt(0) + 0xFEE0)).replace(/ /g, '\u3000');
    const toHankaku = s => String(s).replace(/[！-～]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/\u3000/g, ' ');
    const hexToRgb01 = hex => {
        const h = String(hex || '#ffffff').replace('#', '').padEnd(6, 'f');
        return PDFLib.rgb(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255);
    };
    const getVisualSize = ed => {
        const rw = Math.max(2, ed.pdfRect.maxX - ed.pdfRect.minX);
        const rh = Math.max(2, ed.pdfRect.maxY - ed.pdfRect.minY);
        return ((ed.textRot || 0) % 180 === 0) ? { w: rw, h: rh } : { w: rh, h: rw };
    };

    // Vẽ lớp chữ đã sửa ở độ phân giải cao (hỗ trợ đầy đủ Kanji, Kana, Tiếng Việt)
    function renderTextPatchCanvas(ed, scale = 4, includeBg = false) {
        const vis = getVisualSize(ed);
        const cw = Math.max(2, Math.ceil(vis.w * scale));
        const ch = Math.max(2, Math.ceil(vis.h * scale));
        const c = mk('canvas'); c.width = cw; c.height = ch;
        const ctx = c.getContext('2d');
        ctx.scale(scale, scale);
        if (includeBg && !ed.bgTransparent) {
            ctx.fillStyle = ed.bgColor || '#ffffff';
            ctx.fillRect(0, 0, vis.w, vis.h);
        }
        const text = ed.text || '';
        if (!text) return c;
        const sz = Math.max(4, +ed.sizePt || 10);
        ctx.font = `${ed.weight || '400'} ${sz}px ${ed.font || "'Noto Sans JP', sans-serif"}`;
        ctx.fillStyle = ed.color || '#111111';
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'left';
        const m = ctx.measureText(text);
        const tw = m.width || 1;
        const asc = m.actualBoundingBoxAscent || sz * 0.8;
        const desc = m.actualBoundingBoxDescent || sz * 0.18;
        const maxW = Math.max(2, vis.w - 1);
        const sx = (ed.fitWidth !== false && tw > maxW) ? maxW / tw : 1;
        const drawW = tw * sx;
        const x0 = ed.align === 'center' ? Math.max(0.5, (vis.w - drawW) / 2)
            : (ed.align === 'right' ? Math.max(0.5, vis.w - drawW - 0.5) : 0.5);
        const baseY = Math.max(asc * 0.9, Math.min(vis.h - desc * 0.5, (vis.h + asc - desc) / 2));
        ctx.save();
        ctx.translate(x0, baseY);
        if (sx !== 1) ctx.scale(sx, 1);
        ctx.fillText(text, 0, 0);
        ctx.restore();
        return c;
    }

    // Áp dụng các chữ đã sửa lên canvas (thumbnail, xem trước, xuất ảnh)
    function applyToCanvas(pageObj, canvas, vp) {
        if (!pageObj?.textEdits?.length || !vp) return;
        const ctx = canvas.getContext('2d');
        for (const ed of pageObj.textEdits) {
            const p1 = vp.convertToViewportPoint(ed.pdfRect.minX, ed.pdfRect.minY);
            const p2 = vp.convertToViewportPoint(ed.pdfRect.maxX, ed.pdfRect.maxY);
            const x = Math.min(p1[0], p2[0]), y = Math.min(p1[1], p2[1]);
            const w = Math.max(2, Math.abs(p2[0] - p1[0])), h = Math.max(2, Math.abs(p2[1] - p1[1]));
            const pad = Math.max(0.8, 0.8 * (vp.scale || 1));
            if (!ed.bgTransparent) {
                ctx.save();
                ctx.fillStyle = ed.bgColor || '#ffffff';
                ctx.fillRect(x - pad, y - pad, w + pad * 2, h + pad * 2);
                ctx.restore();
            }
            if (!ed.text) continue;
            const relRot = (((vp.rotation || 0) - (ed.textRot || 0)) % 360 + 360) % 360;
            const patch = renderTextPatchCanvas(ed, Math.max(1.5, (vp.scale || 1) * 2), false);
            const dw = (relRot % 180 === 0) ? w : h;
            const dh = (relRot % 180 === 0) ? h : w;
            ctx.save();
            ctx.translate(x + w / 2, y + h / 2);
            if (relRot) ctx.rotate((relRot * Math.PI) / 180);
            ctx.drawImage(patch, -dw / 2, -dh / 2, dw, dh);
            ctx.restore();
        }
    }

    // Ghi các chữ đã sửa trực tiếp vào trang PDF xuất ra (giữ nguyên 100% vector gốc của phần còn lại)
    async function applyToPdfPage(outDoc, pg, pageObj) {
        if (!pageObj?.textEdits?.length) return;
        for (const ed of pageObj.textEdits) {
            const { minX, minY, maxX, maxY } = ed.pdfRect;
            const rw = Math.max(2, maxX - minX), rh = Math.max(2, maxY - minY), pad = 0.8;
            if (!ed.bgTransparent) {
                pg.drawRectangle({ x: minX - pad, y: minY - pad, width: rw + pad * 2, height: rh + pad * 2, color: hexToRgb01(ed.bgColor) });
            }
            if (!ed.text) continue;
            const c = renderTextPatchCanvas(ed, 4, false);
            const blob = await new Promise(res => c.toBlob(res, 'image/png'));
            const u8 = new Uint8Array(await blob.arrayBuffer());
            const emb = await outDoc.embedPng(u8);
            const rot = (((ed.textRot || 0) % 360) + 360) % 360;
            if (rot === 0) pg.drawImage(emb, { x: minX, y: minY, width: rw, height: rh });
            else if (rot === 90) pg.drawImage(emb, { x: minX, y: maxY, width: rh, height: rw, rotate: PDFLib.degrees(-90) });
            else if (rot === 180) pg.drawImage(emb, { x: maxX, y: maxY, width: rw, height: rh, rotate: PDFLib.degrees(180) });
            else if (rot === 270) pg.drawImage(emb, { x: maxX, y: minY, width: rh, height: rw, rotate: PDFLib.degrees(90) });
        }
    }

    // Trích xuất & gộp các mảnh chữ cùng dòng trên trang PDF điện tử
    async function extractSegments(pp, vp) {
        const tc = await pp.getTextContent();
        const raw = [];
        for (const it of tc.items || []) {
            if (!it.str || !it.str.trim()) continue;
            const tx = pdfjsLib.Util.transform(vp.transform, it.transform);
            const fh = Math.hypot(tx[2], tx[3]) || Math.hypot(tx[0], tx[1]) || 10;
            const angle = Math.atan2(tx[1], tx[0]);
            const fw = Math.max(3, (it.width || 0) * vp.scale || fh * it.str.length * 0.55);
            let x, y, w, h;
            if (Math.abs(angle) < 0.15) {
                x = tx[4]; y = tx[5] - fh * 0.88; w = fw; h = fh * 1.1;
            } else {
                const cos = Math.cos(angle), sin = Math.sin(angle);
                const pts = [[0, -fh * 0.88], [fw, -fh * 0.88], [fw, fh * 0.22], [0, fh * 0.22]]
                    .map(([dx, dy]) => [tx[4] + dx * cos - dy * sin, tx[5] + dx * sin + dy * cos]);
                const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
                x = Math.min(...xs); y = Math.min(...ys); w = Math.max(4, Math.max(...xs) - x); h = Math.max(4, Math.max(...ys) - y);
            }
            const style = tc.styles?.[it.fontName];
            const fname = `${it.fontName || ''} ${style?.fontFamily || ''}`;
            const isSerif = /mincho|明朝|serif|times/i.test(fname);
            const isBold = /bold|heavy|black|w7|w8|w9/i.test(fname);
            raw.push({ str: it.str, x, y, w, h, baseY: tx[5], fh, angle, isSerif, isBold });
        }
        raw.sort((a, b) => Math.abs(a.baseY - b.baseY) > Math.min(a.fh, b.fh) * 0.35 ? a.baseY - b.baseY : a.x - b.x);
        const segs = [];
        for (const it of raw) {
            const prev = segs[segs.length - 1];
            const horiz = Math.abs(it.angle) < 0.15 && prev && Math.abs(prev.angle) < 0.15;
            const sameLine = horiz && Math.abs(prev.baseY - it.baseY) <= Math.max(prev.fh, it.fh) * 0.35;
            const sameSize = sameLine && Math.abs(prev.fh - it.fh) <= Math.max(prev.fh, it.fh) * 0.35;
            const gap = sameSize ? it.x - (prev.x + prev.w) : Infinity;
            if (sameSize && gap >= -prev.fh * 0.35 && gap <= prev.fh * 0.85) {
                const needSp = gap > prev.fh * 0.22 && /[A-Za-z0-9]$/.test(prev.str) && /^[A-Za-z0-9]/.test(it.str);
                prev.str += (needSp ? ' ' : '') + it.str;
                const r = Math.max(prev.x + prev.w, it.x + it.w);
                const b = Math.max(prev.y + prev.h, it.y + it.h);
                prev.x = Math.min(prev.x, it.x); prev.y = Math.min(prev.y, it.y);
                prev.w = r - prev.x; prev.h = b - prev.y;
                prev.fh = (prev.fh + it.fh) / 2;
            } else {
                segs.push({ ...it });
            }
        }
        return segs;
    }

    // Quét màu nền và màu chữ gốc quanh vùng chọn trên ảnh xem trước
    function sampleColors(clean, vx, vy, vw, vh) {
        const W = clean.width, H = clean.height;
        const x0 = Math.max(0, Math.floor(vx)), y0 = Math.max(0, Math.floor(vy));
        const x1 = Math.min(W, Math.ceil(vx + vw)), y1 = Math.min(H, Math.ceil(vy + vh));
        const rw = x1 - x0, rh = y1 - y0;
        if (rw < 2 || rh < 2) return { bg: '#ffffff', fg: '#111111' };
        const d = clean.getContext('2d', { willReadFrequently: true }).getImageData(x0, y0, rw, rh).data;
        const med = a => a.length ? a.sort((m, n) => m - n)[a.length >> 1] : 255;
        const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
        const edge = [[], [], []];
        for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
            if (x < 2 || y < 2 || x >= rw - 2 || y >= rh - 2) {
                const i = (y * rw + x) * 4;
                edge[0].push(d[i]); edge[1].push(d[i + 1]); edge[2].push(d[i + 2]);
            }
        }
        const bg = edge.map(med);
        let maxD = 0;
        for (let i = 0; i < d.length; i += 4) maxD = Math.max(maxD, Math.hypot(d[i] - bg[0], d[i + 1] - bg[1], d[i + 2] - bg[2]));
        let fg = [17, 17, 17];
        if (maxD > 28) {
            const fa = [[], [], []], th = maxD * 0.7;
            for (let i = 0; i < d.length; i += 4) {
                if (Math.hypot(d[i] - bg[0], d[i + 1] - bg[1], d[i + 2] - bg[2]) >= th) {
                    fa[0].push(d[i]); fa[1].push(d[i + 1]); fa[2].push(d[i + 2]);
                }
            }
            if (fa[0].length) fg = fa.map(med);
        }
        return { bg: hex(...bg), fg: hex(...fg) };
    }

    let host = null;
    const cur = { page: null, doc: null, canvas: null, clean: null, vp: null, editMode: false, segments: [], hoverIdx: -1, activeEditId: null, drag: null, zoom100: false };
    const ui = {};

    function rectToPdf(vx, vy, vw, vh) {
        const a = cur.vp.convertToPdfPoint(vx, vy);
        const b = cur.vp.convertToPdfPoint(vx + vw, vy + vh);
        return { minX: Math.min(a[0], b[0]), minY: Math.min(a[1], b[1]), maxX: Math.max(a[0], b[0]), maxY: Math.max(a[1], b[1]) };
    }

    function editToViewport(ed) {
        const a = cur.vp.convertToViewportPoint(ed.pdfRect.minX, ed.pdfRect.minY);
        const b = cur.vp.convertToViewportPoint(ed.pdfRect.maxX, ed.pdfRect.maxY);
        return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.max(4, Math.abs(b[0] - a[0])), h: Math.max(4, Math.abs(b[1] - a[1])) };
    }

    const getActiveEdit = () => cur.page?.textEdits?.find(e => e.id === cur.activeEditId) || null;

    function cloneEdits(list) { return (list || []).map(e => ({ ...e, pdfRect: { ...e.pdfRect } })); }

    function mutateEdits(fn, recordHistory = true) {
        if (!cur.page) return;
        const next = cloneEdits(cur.page.textEdits);
        fn(next);
        cur.page.textEdits = next;
        host.st.cache.delete(cur.page.tk);
        if (recordHistory) host.commit();
        redrawPreview();
        host.renderGrid();
    }

    function syncOverlaySize() {
        if (!ui.overlay || !cur.canvas) return;
        ui.overlay.width = cur.canvas.width;
        ui.overlay.height = cur.canvas.height;
        ui.overlay.style.pointerEvents = cur.editMode ? 'auto' : 'none';
        ui.overlay.style.cursor = cur.editMode ? 'crosshair' : 'default';
    }

    function redrawPreview() {
        if (!cur.canvas || !cur.clean || !cur.page || !cur.vp) return;
        const x = cur.canvas.getContext('2d');
        x.clearRect(0, 0, cur.canvas.width, cur.canvas.height);
        x.drawImage(cur.clean, 0, 0);
        applyToCanvas(cur.page, cur.canvas, cur.vp);
        drawOverlay();
    }

    function drawOverlay() {
        if (!ui.overlay) return;
        const ctx = ui.overlay.getContext('2d');
        ctx.clearRect(0, 0, ui.overlay.width, ui.overlay.height);
        if (!cur.editMode || !cur.vp) return;

        // Vẽ khung mờ các khối chữ nhận diện được
        for (let i = 0; i < cur.segments.length; i++) {
            const s = cur.segments[i], hov = i === cur.hoverIdx;
            ctx.save();
            ctx.strokeStyle = hov ? '#38bdf8' : 'rgba(56,189,248,0.28)';
            ctx.fillStyle = hov ? 'rgba(56,189,248,0.16)' : 'rgba(56,189,248,0.03)';
            ctx.lineWidth = hov ? 2 : 1;
            ctx.fillRect(s.x, s.y, s.w, s.h);
            ctx.strokeRect(s.x, s.y, s.w, s.h);
            ctx.restore();
        }
        // Vẽ khung các mục đã sửa
        for (const ed of cur.page?.textEdits || []) {
            const r = editToViewport(ed), sel = ed.id === cur.activeEditId;
            ctx.save();
            ctx.strokeStyle = sel ? '#fbbf24' : '#34d399';
            ctx.lineWidth = sel ? 2.2 : 1.4;
            ctx.setLineDash([5, 3]);
            ctx.strokeRect(r.x, r.y, r.w, r.h);
            ctx.restore();
        }
        // Vẽ khung đang kéo
        if (cur.drag?.mode === 'draw' && cur.drag.box) {
            const b = cur.drag.box;
            ctx.save();
            ctx.strokeStyle = '#fbbf24';
            ctx.fillStyle = 'rgba(251,191,36,0.15)';
            ctx.lineWidth = 1.8;
            ctx.fillRect(b.x, b.y, b.w, b.h);
            ctx.strokeRect(b.x, b.y, b.w, b.h);
            ctx.restore();
        }
    }

    function syncEditBar() {
        if (!ui.bar) return;
        ui.bar.classList.toggle('hidden', !cur.editMode);
        ui.bar.classList.toggle('flex', cur.editMode);
        const ed = getActiveEdit();
        ui.emptyTip.classList.toggle('hidden', !!ed);
        ui.controls.classList.toggle('hidden', !ed);
        ui.controls.classList.toggle('flex', !!ed);
        if (!ed) return;
        if (ui.inpText.value !== ed.text) ui.inpText.value = ed.text;
        ui.selFont.value = ed.font;
        ui.selWeight.value = ed.weight;
        ui.inpSize.value = ed.sizePt;
        ui.inpColor.value = ed.color;
        ui.inpBg.value = ed.bgColor;
        ui.chkNoBg.checked = !!ed.bgTransparent;
    }

    async function loadSegments() {
        if (!cur.doc?.pdfjs || !cur.page || !cur.vp) return;
        const pp = await cur.doc.pdfjs.getPage(cur.page.idx + 1);
        cur.segments = await extractSegments(pp, cur.vp);
        if (!cur.segments.length) {
            host.toast('Trang này là PDF scan/ảnh (không có chữ điện tử). Bạn vẫn có thể kéo khung để chèn chữ đè lên!');
        }
    }

    async function setEditMode(on) {
        cur.editMode = !!on;
        cur.activeEditId = null; cur.hoverIdx = -1; cur.drag = null;
        if (ui.toggleBtn) {
            ui.toggleBtn.textContent = on ? '✓ Đang sửa chữ' : '✦ Sửa chữ';
            ui.toggleBtn.className = on
                ? 'px-2.5 py-1.5 rounded-lg bg-amber-500 text-zinc-950 font-bold text-xs cursor-pointer'
                : 'px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-400/40 font-semibold text-xs cursor-pointer';
        }
        syncOverlaySize();
        if (on && cur.vp && !cur.segments.length) await loadSegments();
        drawOverlay();
        syncEditBar();
    }

    function createEditFromBox(vx, vy, vw, vh, initText, isSerif = false, isBold = false, estFh = null) {
        const cols = cur.clean ? sampleColors(cur.clean, vx, vy, vw, vh) : { bg: '#ffffff', fg: '#111111' };
        const sizePt = Math.max(5, Math.min(120, Math.round(((estFh || vh * 0.8) / (cur.vp.scale || 1)) * 2) / 2));
        const ed = {
            id: 'pe_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            pdfRect: rectToPdf(vx, vy, vw, vh),
            textRot: (((cur.vp.rotation || 0) % 360) + 360) % 360,
            text: initText,
            font: isSerif ? "'Noto Serif JP', 'Yu Mincho', serif" : "'Noto Sans JP', 'Yu Gothic', 'Meiryo', sans-serif",
            weight: isBold ? '700' : '400',
            sizePt,
            color: cols.fg,
            bgColor: cols.bg,
            bgTransparent: false,
            align: 'left',
            fitWidth: true
        };
        mutateEdits(list => list.push(ed), true);
        cur.activeEditId = ed.id;
        syncEditBar();
        ui.inpText.focus();
        ui.inpText.select();
    }

    function getCanvasPt(e) {
        const r = ui.overlay.getBoundingClientRect();
        return {
            x: (e.clientX - r.left) * (ui.overlay.width / (r.width || 1)),
            y: (e.clientY - r.top) * (ui.overlay.height / (r.height || 1))
        };
    }

    async function onModalDrawn(page, doc, canvas, vp) {
        cur.page = page; cur.doc = doc; cur.canvas = canvas; cur.vp = vp;
        cur.segments = []; cur.hoverIdx = -1; cur.activeEditId = null; cur.drag = null;
        if (!vp || !doc || page.type !== 'pdf') {
            cur.clean = null;
            setEditMode(false);
            if (ui.toggleBtn) ui.toggleBtn.classList.add('hidden');
            return;
        }
        if (ui.toggleBtn) ui.toggleBtn.classList.remove('hidden');
        const clean = mk('canvas'); clean.width = canvas.width; clean.height = canvas.height;
        clean.getContext('2d').drawImage(canvas, 0, 0);
        cur.clean = clean;
        applyToCanvas(page, canvas, vp);
        syncOverlaySize();
        if (cur.editMode) await loadSegments();
        drawOverlay();
        syncEditBar();
    }

    // Tìm & Thay hàng loạt trên nhiều trang PDF điện tử
    async function runBatchReplace(findStr, repStr, onlySelected, colorHex, bgHex) {
        if (!findStr) return host.toast('Hãy nhập nội dung cần tìm.', 'error');
        const targets = host.st.pages.filter(p => p.type === 'pdf' && (!onlySelected || host.st.sel.has(p.id)));
        if (!targets.length) return host.toast('Không có trang PDF nào để quét.', 'error');
        host.load(true, 'Đang tìm & thay chữ...', `0 / ${targets.length} trang`, 5);
        let hits = 0, pagesChanged = 0;
        try {
            for (let i = 0; i < targets.length; i++) {
                const p = targets[i], doc = host.st.docs.get(p.docId);
                if (!doc?.pdfjs) continue;
                if (i % 4 === 0) {
                    host.load(true, 'Đang tìm & thay chữ...', `Trang ${i + 1} / ${targets.length}`, Math.round(((i + 1) / targets.length) * 90));
                    await new Promise(r => setTimeout(r, 0));
                }
                const pp = await doc.pdfjs.getPage(p.idx + 1);
                const baseRot = ((pp.rotate || 0) % 360 + 360) % 360;
                const vp = pp.getViewport({ scale: 1, rotation: baseRot });
                const segs = await extractSegments(pp, vp);
                const list = cloneEdits(p.textEdits);
                let changed = false;

                // Kiểm tra thay trong các mục đã sửa trước đó
                for (const ed of list) {
                    if (ed.text && ed.text.includes(findStr)) {
                        ed.text = ed.text.split(findStr).join(repStr);
                        hits++; changed = true;
                    }
                }
                // Quét trên văn bản gốc của trang
                for (const s of segs) {
                    if (!s.str.includes(findStr)) continue;
                    const a = vp.convertToPdfPoint(s.x, s.y), b = vp.convertToPdfPoint(s.x + s.w, s.y + s.h);
                    const pdfRect = { minX: Math.min(a[0], b[0]), minY: Math.min(a[1], b[1]), maxX: Math.max(a[0], b[0]), maxY: Math.max(a[1], b[1]) };
                    const dup = list.some(e => Math.abs(e.pdfRect.minX - pdfRect.minX) < 3 && Math.abs(e.pdfRect.minY - pdfRect.minY) < 3);
                    if (dup) continue;
                    list.push({
                        id: 'pe_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                        pdfRect, textRot: baseRot,
                        text: s.str.split(findStr).join(repStr),
                        font: s.isSerif ? "'Noto Serif JP', 'Yu Mincho', serif" : "'Noto Sans JP', 'Yu Gothic', 'Meiryo', sans-serif",
                        weight: s.isBold ? '700' : '400',
                        sizePt: Math.max(5, Math.min(120, Math.round(s.fh * 2) / 2)),
                        color: colorHex, bgColor: bgHex, bgTransparent: false, align: 'left', fitWidth: true
                    });
                    hits++; changed = true;
                }
                if (changed) {
                    p.textEdits = list;
                    host.st.cache.delete(p.tk);
                    pagesChanged++;
                }
            }
            if (hits) {
                host.commit();
                host.renderAll();
                host.toast(`Đã thay ${hits} vị trí trên ${pagesChanged} trang!`, 'success');
            } else {
                host.toast(`Không tìm thấy "${findStr}" trong các trang PDF điện tử.`);
            }
        } catch (e) {
            host.toast('Lỗi khi quét chữ: ' + (e.message || e), 'error');
        } finally {
            host.load(false);
        }
    }

    function attach(h) {
        if (host) return;
        host = h;
        const root = host.rootEl;
        const $ = id => root.querySelector('#' + CSS.escape(id));

        // 1. Nút "✦ Tìm & Thay chữ" trên thanh công cụ PDF
        const toolbarRight = $('f_btn-rotate-left')?.parentElement;
        if (toolbarRight && !$('f_btn-batch-replace')) {
            const brBtn = mk('button');
            brBtn.type = 'button'; brBtn.id = 'f_btn-batch-replace';
            brBtn.className = 'px-2.5 py-1.5 rounded-lg font-semibold text-amber-200 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 cursor-pointer';
            brBtn.textContent = '✦ Tìm & Thay chữ';
            toolbarRight.prepend(brBtn);

            const modal = mk('div');
            modal.id = 'f_replace-modal';
            modal.className = 'hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center p-4';
            modal.innerHTML = `
              <div class="cinema-card rounded-2xl max-w-md w-full overflow-hidden border border-white/20">
                <div class="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
                  <h3 class="text-sm font-bold text-white">✦ Tìm & Thay chữ hàng loạt (PDF điện tử)</h3>
                  <button type="button" id="f_rep-close" class="text-zinc-300 hover:text-white px-1 cursor-pointer">✕</button>
                </div>
                <div class="p-5 space-y-3 text-xs">
                  <div>
                    <label class="block text-zinc-300 mb-1">Chữ cần tìm (chính xác từng ký tự):</label>
                    <input type="text" id="f_rep-find" placeholder="VD: 令和7年 hoặc φ150" class="cinema-input w-full rounded-xl px-3 py-2 text-sm">
                  </div>
                  <div>
                    <label class="block text-zinc-300 mb-1">Thay bằng:</label>
                    <input type="text" id="f_rep-to" placeholder="VD: 令和8年 hoặc φ200" class="cinema-input w-full rounded-xl px-3 py-2 text-sm">
                  </div>
                  <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <label class="flex items-center gap-1.5 text-zinc-200 cursor-pointer"><input type="checkbox" id="f_rep-only-sel" class="accent-[#E50914]"><span>Chỉ thay trên trang đang chọn</span></label>
                    <div class="flex items-center gap-2">
                      <label class="flex items-center gap-1 text-zinc-300">Chữ <input type="color" id="f_rep-fg" value="#111111" class="w-5 h-5 border-0 bg-transparent"></label>
                      <label class="flex items-center gap-1 text-zinc-300">Nền <input type="color" id="f_rep-bg" value="#ffffff" class="w-5 h-5 border-0 bg-transparent"></label>
                    </div>
                  </div>
                  <p class="text-[11px] text-zinc-400">Mẹo: Để sửa từng vị trí lẻ với xem trước trực tiếp, hãy nhấn đúp mở trang PDF rồi bấm nút "✦ Sửa chữ".</p>
                </div>
                <div class="px-5 py-3 bg-black/35 border-t border-white/10 flex justify-end gap-2">
                  <button type="button" id="f_rep-cancel" class="px-3.5 py-2 text-xs text-zinc-300 cursor-pointer">Hủy</button>
                  <button type="button" id="f_rep-run" class="btn-netflix px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">Tìm & Thay ngay</button>
                </div>
              </div>`;
            root.appendChild(modal);

            const closeRep = () => modal.classList.add('hidden');
            brBtn.onclick = () => {
                $('f_rep-only-sel').checked = host.st.sel.size > 0;
                $('f_rep-only-sel').disabled = host.st.sel.size === 0;
                modal.classList.remove('hidden');
                $('f_rep-find').focus();
            };
            $('f_rep-close').onclick = $('f_rep-cancel').onclick = closeRep;
            modal.onclick = e => { if (e.target === modal) closeRep(); };
            $('f_rep-run').onclick = async () => {
                const f = $('f_rep-find').value, t = $('f_rep-to').value;
                const onlySel = $('f_rep-only-sel').checked && host.st.sel.size > 0;
                const fg = $('f_rep-fg').value, bg = $('f_rep-bg').value;
                closeRep();
                await runBatchReplace(f, t, onlySel, fg, bg);
            };
        }

        // 2. Nút "✦ Sửa chữ" & Thanh sửa chữ trực tiếp trong Modal Xem trước trang PDF
        const prevModal = $('f_preview-modal');
        const rotLeftBtn = $('f_modal-rotate-left');
        const prevCanvas = $('f_modal-preview-canvas');
        if (!prevModal || !rotLeftBtn || !prevCanvas) return;

        const toggleBtn = mk('button');
        toggleBtn.type = 'button'; toggleBtn.id = 'f_modal-edit-text';
        toggleBtn.textContent = '✦ Sửa chữ';
        toggleBtn.className = 'px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-400/40 font-semibold text-xs cursor-pointer';
        rotLeftBtn.parentElement.prepend(toggleBtn);
        ui.toggleBtn = toggleBtn;

        const bar = mk('div');
        bar.id = 'f_text-edit-bar';
        bar.className = 'hidden flex-wrap items-center gap-2 px-4 py-2 bg-[#141224] border-b border-amber-400/30 text-xs';
        bar.innerHTML = `
          <span id="f_te-empty" class="text-amber-200">Click trực tiếp vào chữ trên trang PDF để sửa, hoặc kéo khoanh vùng bất kỳ để chèn/đè chữ mới.</span>
          <div id="f_te-controls" class="hidden flex-wrap items-center gap-1.5 w-full">
            <input type="text" id="f_te-text" placeholder="Nhập nội dung mới..." class="cinema-input rounded-lg px-2.5 py-1 text-xs flex-1 min-w-[170px]">
            <button type="button" id="f_te-zen" title="Chuyển sang 全角" class="px-1.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white font-mono text-[10px] cursor-pointer">全角</button>
            <button type="button" id="f_te-han" title="Chuyển sang 半角" class="px-1.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white font-mono text-[10px] cursor-pointer">半角</button>
            <select id="f_te-font" class="cinema-input rounded-lg px-1.5 py-1 text-[11px]">
              <option value="'Noto Sans JP', 'Yu Gothic', 'Meiryo', sans-serif">Gothic (JP)</option>
              <option value="'Noto Serif JP', 'Yu Mincho', serif">Mincho (JP)</option>
              <option value="'MS Gothic', 'Noto Sans JP', sans-serif">MS Gothic</option>
              <option value="'Inter', sans-serif">Inter (VN/EN)</option>
            </select>
            <select id="f_te-weight" class="cinema-input rounded-lg px-1.5 py-1 text-[11px] font-mono">
              <option value="400">400</option><option value="500">500</option><option value="700">700</option>
            </select>
            <label class="flex items-center gap-1 text-zinc-300">Cỡ<input type="number" id="f_te-size" min="4" max="120" step="0.5" class="cinema-input w-14 rounded-lg px-1.5 py-1 text-[11px] font-mono"></label>
            <label class="flex items-center gap-1 text-zinc-300">Chữ<input type="color" id="f_te-fg" value="#111111" class="w-5 h-5 border-0 bg-transparent cursor-pointer"></label>
            <label class="flex items-center gap-1 text-zinc-300">Nền<input type="color" id="f_te-bg" value="#ffffff" class="w-5 h-5 border-0 bg-transparent cursor-pointer"></label>
            <label class="flex items-center gap-1 text-zinc-300 cursor-pointer"><input type="checkbox" id="f_te-nobg" class="accent-[#E50914]"><span>Trong suốt</span></label>
            <div class="flex items-center gap-0.5 font-mono">
              <button type="button" data-n="-1,0" class="f-te-n px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer">←</button>
              <button type="button" data-n="1,0" class="f-te-n px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer">→</button>
              <button type="button" data-n="0,-1" class="f-te-n px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer">↑</button>
              <button type="button" data-n="0,1" class="f-te-n px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer">↓</button>
            </div>
            <button type="button" id="f_te-del" class="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 border border-rose-400/35 cursor-pointer">Xóa sửa</button>
            <button type="button" id="f_te-done" class="btn-netflix px-2.5 py-1 rounded-lg font-bold cursor-pointer">✓ Xong</button>
          </div>
          <button type="button" id="f_te-zoom" class="ml-auto px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] cursor-pointer">Phóng 100%</button>`;
        prevModal.querySelector('.border-b').after(bar);

        ui.bar = bar;
        ui.emptyTip = $('f_te-empty');
        ui.controls = $('f_te-controls');
        ui.inpText = $('f_te-text');
        ui.selFont = $('f_te-font');
        ui.selWeight = $('f_te-weight');
        ui.inpSize = $('f_te-size');
        ui.inpColor = $('f_te-fg');
        ui.inpBg = $('f_te-bg');
        ui.chkNoBg = $('f_te-nobg');

        // Bọc canvas xem trước + đặt lớp overlay tương tác khớp 100%
        const wrap = mk('div');
        wrap.className = 'relative inline-block leading-none';
        prevCanvas.parentNode.insertBefore(wrap, prevCanvas);
        wrap.appendChild(prevCanvas);
        const overlay = mk('canvas');
        overlay.id = 'f_text-overlay';
        overlay.className = 'absolute inset-0 w-full h-full';
        overlay.style.pointerEvents = 'none';
        wrap.appendChild(overlay);
        ui.overlay = overlay;

        toggleBtn.onclick = () => setEditMode(!cur.editMode);
        $('f_te-zoom').onclick = () => {
            cur.zoom100 = !cur.zoom100;
            prevCanvas.classList.toggle('max-w-full', !cur.zoom100);
            prevCanvas.classList.toggle('max-h-[70vh]', !cur.zoom100);
            $('f_te-zoom').textContent = cur.zoom100 ? 'Vừa khung' : 'Phóng 100%';
        };

        const patchActive = (fn, rec = false) => {
            if (!cur.activeEditId) return;
            mutateEdits(list => { const e = list.find(x => x.id === cur.activeEditId); if (e) fn(e); }, rec);
        };
        ui.inpText.oninput = () => patchActive(e => e.text = ui.inpText.value);
        ui.inpText.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); host.commit(); cur.activeEditId = null; drawOverlay(); syncEditBar(); } };
        $('f_te-zen').onclick = () => { ui.inpText.value = toZenkaku(ui.inpText.value); patchActive(e => e.text = ui.inpText.value, true); };
        $('f_te-han').onclick = () => { ui.inpText.value = toHankaku(ui.inpText.value); patchActive(e => e.text = ui.inpText.value, true); };
        ui.selFont.onchange = () => patchActive(e => e.font = ui.selFont.value, true);
        ui.selWeight.onchange = () => patchActive(e => e.weight = ui.selWeight.value, true);
        ui.inpSize.oninput = () => patchActive(e => e.sizePt = Math.max(4, +ui.inpSize.value || 10));
        ui.inpColor.oninput = () => patchActive(e => e.color = ui.inpColor.value);
        ui.inpBg.oninput = () => patchActive(e => e.bgColor = ui.inpBg.value);
        ui.chkNoBg.onchange = () => patchActive(e => e.bgTransparent = ui.chkNoBg.checked, true);
        bar.querySelectorAll('.f-te-n').forEach(b => b.onclick = () => {
            const [dx, dy] = b.dataset.n.split(',').map(Number);
            patchActive(e => {
                const r = editToViewport(e), sc = cur.vp.scale || 1;
                e.pdfRect = rectToPdf(r.x + dx * sc, r.y + dy * sc, r.w, r.h);
            }, true);
        });
        $('f_te-del').onclick = () => {
            const id = cur.activeEditId; if (!id) return;
            mutateEdits(list => { const idx = list.findIndex(x => x.id === id); if (idx !== -1) list.splice(idx, 1); }, true);
            cur.activeEditId = null; drawOverlay(); syncEditBar();
        };
        $('f_te-done').onclick = () => { host.commit(); cur.activeEditId = null; drawOverlay(); syncEditBar(); };

        // Tương tác chuột trên trang PDF
        overlay.addEventListener('mousedown', e => {
            if (!cur.editMode || e.button !== 0 || !cur.vp) return;
            const pt = getCanvasPt(e);
            // 1. Trúng mục đã sửa -> chọn hoặc kéo di chuyển
            for (const ed of (cur.page?.textEdits || []).slice().reverse()) {
                const r = editToViewport(ed);
                if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) {
                    cur.activeEditId = ed.id;
                    cur.drag = { mode: 'move', startX: pt.x, startY: pt.y, orig: r, moved: false };
                    drawOverlay(); syncEditBar();
                    return;
                }
            }
            // 2. Bắt đầu kéo chọn vùng (hoặc click trúng chữ nhận diện)
            cur.drag = { mode: 'draw', startX: pt.x, startY: pt.y, box: { x: pt.x, y: pt.y, w: 0, h: 0 } };
        });

        overlay.addEventListener('mousemove', e => {
            if (!cur.editMode || !cur.vp) return;
            const pt = getCanvasPt(e);
            if (cur.drag?.mode === 'move') {
                const dx = pt.x - cur.drag.startX, dy = pt.y - cur.drag.startY;
                if (Math.hypot(dx, dy) > 2) cur.drag.moved = true;
                if (cur.drag.moved) {
                    const o = cur.drag.orig;
                    patchActive(ed => { ed.pdfRect = rectToPdf(o.x + dx, o.y + dy, o.w, o.h); }, false);
                }
                return;
            }
            if (cur.drag?.mode === 'draw') {
                cur.drag.box = {
                    x: Math.min(cur.drag.startX, pt.x), y: Math.min(cur.drag.startY, pt.y),
                    w: Math.abs(pt.x - cur.drag.startX), h: Math.abs(pt.y - cur.drag.startY)
                };
                drawOverlay();
                return;
            }
            let idx = -1;
            for (let i = cur.segments.length - 1; i >= 0; i--) {
                const s = cur.segments[i];
                if (pt.x >= s.x && pt.x <= s.x + s.w && pt.y >= s.y && pt.y <= s.y + s.h) { idx = i; break; }
            }
            if (idx !== cur.hoverIdx) {
                cur.hoverIdx = idx;
                overlay.style.cursor = idx !== -1 ? 'pointer' : 'crosshair';
                drawOverlay();
            }
        });

        window.addEventListener('mouseup', e => {
            if (!cur.drag) return;
            const d = cur.drag; cur.drag = null;
            if (d.mode === 'move') {
                if (d.moved) host.commit();
                else ui.inpText.focus();
                return;
            }
            if (d.mode === 'draw') {
                const b = d.box;
                if (b.w < 8 || b.h < 8) {
                    // Click đơn -> mở đúng khối chữ dưới con trỏ
                    if (cur.hoverIdx !== -1) {
                        const s = cur.segments[cur.hoverIdx];
                        createEditFromBox(s.x, s.y, s.w, s.h, s.str, s.isSerif, s.isBold, s.fh);
                    } else {
                        cur.activeEditId = null; drawOverlay(); syncEditBar();
                    }
                } else {
                    // Kéo vùng -> gom tất cả chữ nằm trong khung (hoặc tạo ô chữ mới nếu trống)
                    const inside = cur.segments.filter(s => {
                        const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
                        return cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h;
                    });
                    const txt = inside.map(s => s.str).join(' ');
                    const ref = inside[0];
                    createEditFromBox(b.x, b.y, b.w, b.h, txt, ref?.isSerif, ref?.isBold, ref?.fh);
                }
            }
        });

        $('f_modal-close-preview')?.addEventListener('click', () => setEditMode(false));
    }

    window.__SE_PDF_TEXT__ = { attach, onModalDrawn, applyToCanvas, applyToPdfPage };
    if (window.__SE_PDF_HOST__) attach(window.__SE_PDF_HOST__);
})();
