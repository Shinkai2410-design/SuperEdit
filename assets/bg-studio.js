// =========================================================================
// SUPEREDIT BACKGROUND & BRAND STUDIO (KHO ẢNH NỀN • CĂN CHỈNH • CROP • LOGO)
// =========================================================================
(function initSuperEditBgStudio() {
    const DEFAULT_LOGO_PATH = './assets/icon.png';
    const FALLBACK_SVG_LOGO = 'data:image/svg+xml;utf8,' + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
            <defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#e9d5ff"/><stop offset="50%" stop-color="#818cf8"/><stop offset="100%" stop-color="#f472b6"/>
            </linearGradient></defs>
            <rect x="6" y="6" width="116" height="116" rx="28" fill="#141029" stroke="url(#g)" stroke-width="6"/>
            <rect x="24" y="42" width="80" height="54" rx="14" fill="url(#g)"/>
            <rect x="44" y="31" width="26" height="13" rx="5" fill="#f3e8ff"/>
            <circle cx="64" cy="69" r="19" fill="#141029" stroke="#fff" stroke-width="4.5"/>
            <circle cx="64" cy="69" r="10" fill="#f472b6"/>
            <path d="M98 18l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fde047"/>
        </svg>`
    );

    // 👉 MUỐN THÊM ẢNH NỀN CỐ ĐỊNH CHO MỌI MÁY:
    // Upload ảnh vào thư mục assets/bg/ trên GitHub rồi thêm dòng vào đây:
    const REPO_WALLPAPERS = [
        // Ví dụ:
        // { id: 'repo_1', name: 'Nền Tokyo Đêm', url: './assets/bg/tokyo.jpg' },
        // { id: 'repo_2', name: 'Nền Chibi',     url: './assets/bg/chibi.png' },
    ];

    // Kho 6 ảnh nền nghệ thuật tích hợp sẵn (không cần mạng ngoài, chạy tốt cả máy công ty)
    const BUILTIN_PRESETS = [
        { id: 'nightsky',  name: 'Trời Đêm',     swatch: 'linear-gradient(135deg,#c7d2fe,#4f46e5,#04061a)', stars: true,  accent: '#818CF8', light: '#C7D2FE', dark: '#4F46E5', rgb: '129, 140, 248', glass: '10, 12, 30', bg: '#05081d' },
        { id: 'moonlake',  name: 'Trăng Hồ Đêm', swatch: 'linear-gradient(135deg,#e0f2fe,#2563eb,#061229)', stars: true,  accent: '#7DD3FC', light: '#E0F2FE', dark: '#0284C7', rgb: '125, 211, 252', glass: '8, 18, 36',  bg: '#061124' },
        { id: 'twilight',  name: 'Chiều Tím',    swatch: 'linear-gradient(135deg,#fbcfe8,#9333ea,#1a0a2e)', stars: true,  accent: '#C084FC', light: '#F3E8FF', dark: '#7E22CE', rgb: '192, 132, 252', glass: '22, 12, 34', bg: '#160a26' },
        { id: 'aurora',    name: 'Cực Quang',    swatch: 'linear-gradient(135deg,#6ee7b7,#0ea5e9,#0a1228)', stars: true,  accent: '#2DD4BF', light: '#CCFBF1', dark: '#0F766E', rgb: '45, 212, 191',  glass: '6, 18, 28',  bg: '#05121f' },
        { id: 'dawn',      name: 'Bình Minh',    swatch: 'linear-gradient(135deg,#fed7aa,#f472b6,#1e293b)', stars: false, accent: '#F472B6', light: '#FCE7F3', dark: '#BE185D', rgb: '244, 114, 182', glass: '24, 14, 28', bg: '#1a1024' },
        { id: 'obsidian',  name: 'Tối Giản',     swatch: 'linear-gradient(135deg,#334155,#0f172a,#020617)', stars: false, accent: '#94A3B8', light: '#E2E8F0', dark: '#475569', rgb: '148, 163, 184', glass: '14, 16, 24', bg: '#07090f' }
    ];

    const SOLIDS = [
        { bg: '#060608', a: '#818cf8' }, { bg: '#16161c', a: '#f4f4f5' },
        { bg: '#160e26', a: '#c084fc' }, { bg: '#220f1b', a: '#f472b6' },
        { bg: '#0a1426', a: '#38bdf8' }, { bg: '#0a1c15', a: '#34d399' },
        { bg: '#1e120d', a: '#fb923c' }, { bg: '#262630', a: '#fbbf24' }
    ];

    const KEY_CFG = 'superedit_bgstudio_cfg_v6';
    const KEY_ICON = 'superedit_custom_icon_v6';
    const DB_NAME = 'SuperEditBgDB', DB_STORE = 'walls';

    const DEFAULT_CFG = {
        mode: 'preset',          // 'preset' | 'repo' | 'upload' | 'solid'
        presetId: 'nightsky',
        repoId: '',
        fit: 'cover',            // 'cover' | 'contain' | 'stretch'
        zoom: 100,               // 100..300
        posX: 50,                // 0..100
        posY: 50,                // 0..100
        blur: 0,                 // 0..20
        dim: 12,                 // 0..75
        sceneOpacity: 100,       // 25..100
        glassOpacity: 64,        // 40..92
        wallStars: true,
        paused: false,
        solidBg: '#0b0e1e',
        solidAccent: '#818CF8'
    };

    let cfg = { ...DEFAULT_CFG };
    try {
        const s = JSON.parse(localStorage.getItem(KEY_CFG) || 'null');
        if (s && typeof s === 'object') cfg = { ...DEFAULT_CFG, ...s };
    } catch (_) {}
    const saveCfg = () => { try { localStorage.setItem(KEY_CFG, JSON.stringify(cfg)); } catch (_) {} };

    // --- IndexedDB để lưu ảnh nền nặng trên từng máy (vượt giới hạn 5MB localStorage) ---
    const dbOpen = () => new Promise((res, rej) => {
        if (!window.indexedDB) return rej(new Error('no-idb'));
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(DB_STORE)) req.result.createObjectStore(DB_STORE); };
        req.onsuccess = () => res(req.result);
        req.onerror = () => rej(req.error);
    });
    const dbPut = async (k, val) => { try { const db = await dbOpen(); await new Promise((res, rej) => { const tx = db.transaction(DB_STORE, 'readwrite'); tx.objectStore(DB_STORE).put(val, k); tx.oncomplete = res; tx.onerror = rej; }); } catch (_) {} };
    const dbGet = async (k) => { try { const db = await dbOpen(); return await new Promise((res, rej) => { const tx = db.transaction(DB_STORE, 'readonly'); const req = tx.objectStore(DB_STORE).get(k); req.onsuccess = () => res(req.result || null); req.onerror = rej; }); } catch (_) { return null; } };
    const dbDel = async (k) => { try { const db = await dbOpen(); await new Promise((res, rej) => { const tx = db.transaction(DB_STORE, 'readwrite'); tx.objectStore(DB_STORE).delete(k); tx.oncomplete = res; tx.onerror = rej; }); } catch (_) {} };

    // --- Helpers ---
    const h2r = h => { const c = (h || '#818CF8').replace('#', ''), f = c.length === 3 ? c.split('').map(x => x + x).join('') : c.padEnd(6, '0'), n = parseInt(f, 16); return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`; };
    const shade = (h, p) => { const c = (h || '#818CF8').replace('#', ''), f = c.length === 3 ? c.split('').map(x => x + x).join('') : c.padEnd(6, '0'), adj = v => Math.max(0, Math.min(255, Math.round(v + (p > 0 ? (255 - v) * p : v * p)))); return '#' + [0, 2, 4].map(i => adj(parseInt(f.slice(i, i + 2), 16)).toString(16).padStart(2, '0')).join(''); };
    const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
    const rng = seed => { let s = seed % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

    // --- CSS bổ sung cho Preview kéo vị trí & Modal Crop ---
    const style = document.createElement('style');
    style.id = 'se-bg-studio-css';
    style.textContent = `
        #se-pos-preview-wrap { position: relative; width: 100%; aspect-ratio: 16 / 9; border-radius: 10px; overflow: hidden; border: 1px solid rgba(255,255,255,.22); background: #040610; cursor: grab; touch-action: none; }
        #se-pos-preview-wrap:active { cursor: grabbing; }
        #se-pos-preview-canvas { width: 100%; height: 100%; display: block; }
        #se-crop-modal { position: fixed; inset: 0; z-index: 90; background: rgba(2,4,14,.92); backdrop-filter: blur(18px); display: flex; align-items: center; justify-content: center; padding: 16px; }
        #se-crop-modal.hidden { display: none; }
        #se-crop-canvas { max-width: 100%; max-height: 65vh; display: block; border-radius: 8px; cursor: crosshair; touch-action: none; box-shadow: 0 24px 60px rgba(0,0,0,.85); }
    `;
    document.head.appendChild(style);

    // --- Canvas nền toàn màn hình ---
    let canvas = document.getElementById('se-shinkai-canvas');
    if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.id = 'se-shinkai-canvas';
        document.body.insertBefore(canvas, document.body.firstChild);
    }
    const ctx = canvas.getContext('2d');
    const scenery = document.createElement('canvas'), sCtx = scenery.getContext('2d');

    let cw = window.innerWidth, ch = window.innerHeight;
    let stars = [], comets = [];
    let uploadImg = null, uploadRawUrl = null, uploadActiveUrl = null;
    let repoImgCache = new Map();
    let activeImageEl = null; // ảnh hiện tại dùng để vẽ / căn chỉnh / crop

    // --- Vẽ 6 ảnh nền nghệ thuật tích hợp sẵn ---
    function paintRange(c, yR, harms, top, bot, blur = 0, w = cw, h = ch) {
        c.save(); if (blur) c.filter = `blur(${blur}px)`; c.beginPath(); c.moveTo(-24, h + 24);
        for (let x = -24; x <= w + 24; x += 14) {
            const nx = x / Math.max(1, w); let dy = 0;
            for (const [f, a, p] of harms) dy += Math.sin(nx * Math.PI * 2 * f + p) * (h * a);
            c.lineTo(x, h * yR + dy);
        }
        c.lineTo(w + 24, h + 24); c.closePath();
        const g = c.createLinearGradient(0, h * (yR - 0.12), 0, h); g.addColorStop(0, top); g.addColorStop(1, bot);
        c.fillStyle = g; c.fill(); c.filter = 'none'; c.restore();
    }

    function drawPresetArt(c, id, w, h) {
        c.clearRect(0, 0, w, h);
        const fillSky = stops => { const g = c.createLinearGradient(0, 0, 0, h); stops.forEach(([p, col]) => g.addColorStop(p, col)); c.fillStyle = g; c.fillRect(0, 0, w, h); };

        if (id === 'moonlake') {
            fillSky([[0,'#020718'],[.35,'#0b1d45'],[.62,'#1e4280'],[.68,'#6096d4'],[.69,'#0f2b5c'],[1,'#020816']]);
            const mx = w * .64, my = h * .28, mr = Math.min(w, h) * .085;
            const halo = c.createRadialGradient(mx, my, mr * .5, mx, my, mr * 5.8);
            halo.addColorStop(0,'rgba(240,249,255,.78)'); halo.addColorStop(.28,'rgba(147,197,253,.32)'); halo.addColorStop(1,'rgba(0,0,0,0)');
            c.fillStyle = halo; c.fillRect(0,0,w,h);
            c.fillStyle = '#f0f7ff'; c.beginPath(); c.arc(mx, my, mr, 0, Math.PI * 2); c.fill();
            paintRange(c, .68, [[.8,.038,1.2],[1.7,.02,3.1]], 'rgba(56,96,158,.72)', 'rgba(8,22,52,.95)', 2.5, w, h);
            c.save(); c.filter='blur(12px)'; const ref=c.createLinearGradient(0,h*.68,0,h);
            ref.addColorStop(0,'rgba(224,242,254,.58)'); ref.addColorStop(.6,'rgba(125,211,252,.18)'); ref.addColorStop(1,'rgba(0,0,0,0)');
            c.fillStyle=ref; c.fillRect(mx-mr*1.2, h*.68, mr*2.4, h*.32); c.filter='none'; c.restore();
            paintRange(c, .88, [[.6,.024,.5]], 'rgba(10,22,48,.92)', '#020612', 1, w, h);
        } else if (id === 'twilight') {
            fillSky([[0,'#0c0621'],[.32,'#2d1457'],[.62,'#7e2d7d'],[.82,'#db5e9c'],[.94,'#fbbf9e'],[1,'#1e0e2e']]);
            c.save(); c.filter='blur(38px)'; const gl=c.createRadialGradient(w*.5,h*.82,10,w*.5,h*.82,w*.48);
            gl.addColorStop(0,'rgba(255,215,200,.5)'); gl.addColorStop(.45,'rgba(232,121,249,.22)'); gl.addColorStop(1,'rgba(0,0,0,0)');
            c.fillStyle=gl; c.fillRect(0,0,w,h); c.filter='none'; c.restore();
            paintRange(c, .76, [[.9,.035,2.2],[1.9,.016,.4]], 'rgba(134,58,128,.58)', 'rgba(42,14,56,.9)', 4, w, h);
            paintRange(c, .85, [[.65,.028,.8],[1.5,.014,3.5]], 'rgba(54,20,66,.92)', '#12071d', 1, w, h);
        } else if (id === 'aurora') {
            fillSky([[0,'#020613'],[.42,'#061c2e'],[.75,'#0b3648'],[1,'#020b15']]);
            c.save(); c.globalCompositeOperation='screen'; c.filter='blur(24px)';
            [[.30,.09,.45,'rgba(52,211,153,.42)','rgba(34,211,238,.2)'],[.38,.08,-.35,'rgba(129,140,248,.34)','rgba(192,132,252,.18)']].forEach(([yR,amp,ph,c1,c2])=>{
                c.beginPath(); c.moveTo(0, h*(yR+.25));
                for (let x=0; x<=w; x+=28) c.lineTo(x, h*yR + Math.sin(x/w*Math.PI*2.4+ph)*h*amp);
                for (let x=w; x>=0; x-=28) c.lineTo(x, h*(yR+.22) + Math.cos(x/w*Math.PI*1.9-ph)*h*amp*.6);
                c.closePath(); const g=c.createLinearGradient(0,h*.1,0,h*.65); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(.38,c2); g.addColorStop(.7,c1); g.addColorStop(1,'rgba(0,0,0,0)');
                c.fillStyle=g; c.fill();
            });
            c.filter='none'; c.restore();
            paintRange(c, .79, [[.8,.038,1.1],[1.8,.018,4.2]], 'rgba(20,66,94,.85)', 'rgba(4,16,32,.96)', 2, w, h);
            paintRange(c, .89, [[.55,.022,3.4]], 'rgba(8,26,42,.95)', '#020711', .6, w, h);
        } else if (id === 'dawn') {
            fillSky([[0,'#172554'],[.28,'#3b4f8c'],[.54,'#b06d9f'],[.76,'#f6a89c'],[.9,'#fde6c4'],[1,'#24162b']]);
            c.save(); c.filter='blur(36px)'; const sun=c.createRadialGradient(w*.62,h*.78,8,w*.62,h*.78,w*.4);
            sun.addColorStop(0,'rgba(255,248,220,.8)'); sun.addColorStop(.4,'rgba(251,146,60,.28)'); sun.addColorStop(1,'rgba(0,0,0,0)');
            c.fillStyle=sun; c.fillRect(0,0,w,h); c.filter='none'; c.restore();
            paintRange(c, .78, [[.75,.034,.9],[1.7,.015,2.7]], 'rgba(138,88,128,.55)', 'rgba(48,28,58,.9)', 4, w, h);
            paintRange(c, .87, [[.6,.024,4.0]], 'rgba(48,26,52,.92)', '#180c1c', 1, w, h);
        } else if (id === 'obsidian') {
            fillSky([[0,'#020617'],[.55,'#0b1120'],[1,'#02040a']]);
            c.save(); c.filter='blur(80px)';
            const a1=c.createRadialGradient(w*.2,h*.18,10,w*.2,h*.18,w*.36); a1.addColorStop(0,'rgba(99,102,241,.22)'); a1.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=a1; c.fillRect(0,0,w,h);
            const a2=c.createRadialGradient(w*.82,h*.8,10,w*.82,h*.8,w*.34); a2.addColorStop(0,'rgba(236,72,153,.14)'); a2.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=a2; c.fillRect(0,0,w,h);
            c.filter='none'; c.restore();
        } else {
            // nightsky (mặc định): dãy núi 3 tầng mềm mịn + Ngân Hà + sương tím
            fillSky([[0,'#020411'],[.32,'#080e2c'],[.62,'#161b4d'],[.84,'#2d2668'],[.95,'#593678'],[1,'#120d26']]);
            c.save(); c.translate(w*.52, h*.4); c.rotate(-.44); c.filter='blur(34px)';
            const mw=c.createRadialGradient(0,0,12,0,0,w*.54); mw.addColorStop(0,'rgba(199,210,254,.28)'); mw.addColorStop(.35,'rgba(139,92,246,.17)'); mw.addColorStop(.68,'rgba(56,189,248,.09)'); mw.addColorStop(1,'rgba(0,0,0,0)');
            c.scale(1.75,.36); c.fillStyle=mw; c.beginPath(); c.arc(0,0,w*.54,0,Math.PI*2); c.fill(); c.filter='none'; c.restore();
            const r = rng(2401), pal = ['#fff','#e0f2fe','#ddd6fe','#fef3c7','#fbcfe8'];
            for (let i=0;i<360;i++) { c.globalAlpha=.18+r()*.68; c.fillStyle=pal[Math.floor(r()*5)]; c.beginPath(); c.arc(r()*w, r()*h*.84, .35+Math.pow(r(),2.2)*1.15, 0, Math.PI*2); c.fill(); }
            for (let i=0;i<220;i++) { const u=(r()-.5)*w*1.15, v=(r()-.5)*h*.22*(.4+r()), x=w*.52+u*Math.cos(-.44)-v*Math.sin(-.44), y=h*.4+u*Math.sin(-.44)+v*Math.cos(-.44); if (y<0||y>h*.82) continue; c.globalAlpha=.14+r()*.52; c.fillStyle=pal[Math.floor(r()*3)]; c.beginPath(); c.arc(x,y,.35+r()*.85,0,Math.PI*2); c.fill(); }
            c.globalAlpha = 1;
            paintRange(c, .77, [[.85,.036,.5],[1.9,.018,2.1],[3.1,.008,.9]], 'rgba(116,108,206,.42)', 'rgba(26,23,64,.84)', 4.5, w, h);
            c.save(); c.filter='blur(22px)'; const mist=c.createLinearGradient(0,h*.72,0,h*.94);
            mist.addColorStop(0,'rgba(167,139,250,0)'); mist.addColorStop(.5,'rgba(167,139,250,.18)'); mist.addColorStop(.75,'rgba(244,114,182,.1)'); mist.addColorStop(1,'rgba(0,0,0,0)');
            c.fillStyle=mist; c.fillRect(0,h*.72,w,h*.22); c.filter='none'; c.restore();
            paintRange(c, .835, [[.7,.032,2.4],[1.6,.016,.4],[2.8,.007,4.1]], 'rgba(42,38,96,.88)', 'rgba(12,13,38,.96)', 1.6, w, h);
            paintRange(c, .905, [[.6,.024,4.2],[1.4,.012,1.3]], 'rgba(18,19,48,.95)', '#040512', .4, w, h);
        }
    }

    // --- Thuật toán vẽ ảnh nền có Zoom / Position X-Y / Fit / Blur / Dim đồng nhất ---
    function drawTransformedImage(c, img, w, h, t) {
        const iw = img.naturalWidth || img.width || 1, ih = img.naturalHeight || img.height || 1;
        let bw, bh;
        if (t.fit === 'stretch') { bw = w; bh = h; }
        else if (t.fit === 'contain') { const s = Math.min(w / iw, h / ih); bw = iw * s; bh = ih * s; }
        else { const s = Math.max(w / iw, h / ih); bw = iw * s; bh = ih * s; }
        const z = Math.max(1, (t.zoom || 100) / 100);
        const dw = bw * z, dh = bh * z;
        const dx = (w - dw) * ((t.posX ?? 50) / 100);
        const dy = (h - dh) * ((t.posY ?? 50) / 100);
        c.save();
        c.fillStyle = '#040610'; c.fillRect(0, 0, w, h);
        const bl = Math.max(0, +t.blur || 0);
        if (bl > 0) {
            c.filter = `blur(${bl}px)`;
            const pad = bl * 2;
            c.drawImage(img, dx - pad, dy - pad, dw + pad * 2, dh + pad * 2);
            c.filter = 'none';
        } else {
            c.drawImage(img, dx, dy, dw, dh);
        }
        if ((t.dim || 0) > 0) {
            c.fillStyle = `rgba(3, 5, 16, ${Math.min(0.85, t.dim / 100)})`;
            c.fillRect(0, 0, w, h);
        }
        c.restore();
        return { dx, dy, dw, dh };
    }

    function paintStatic() {
        sCtx.clearRect(0, 0, cw, ch);
        if (cfg.mode === 'solid') return;
        const imgToDraw = (cfg.mode === 'upload' && uploadImg) ? uploadImg
                        : (cfg.mode === 'repo' && repoImgCache.get(cfg.repoId)) ? repoImgCache.get(cfg.repoId)
                        : null;
        if (imgToDraw) {
            activeImageEl = imgToDraw;
            drawTransformedImage(sCtx, imgToDraw, cw, ch, cfg);
        } else {
            // Render preset vào offscreen rồi áp dụng blur/dim/zoom
            const pCanvas = document.createElement('canvas');
            pCanvas.width = cw; pCanvas.height = ch;
            drawPresetArt(pCanvas.getContext('2d'), cfg.presetId || 'nightsky', cw, ch);
            activeImageEl = pCanvas;
            drawTransformedImage(sCtx, pCanvas, cw, ch, { ...cfg, fit: 'cover' });
        }
        renderPreviewBox();
    }

    function buildStars() {
        stars = []; comets = []; const pal = ['#fff','#e0f2fe','#ddd6fe','#fef08a','#fbcfe8'];
        for (let i = 0; i < 74; i++) {
            const h = i < 20;
            stars.push({ x: Math.random()*cw, y: Math.random()*ch*(h?.66:.76), sz: h?2.2+Math.random()*2.4:.9+Math.random()*1.5, sp: h?8+Math.random()*11:0, h, col: pal[Math.floor(Math.random()*5)], ph: Math.random()*6.28, spd: h?.022+Math.random()*.026:.016+Math.random()*.032, min: h?.32:.15 });
        }
    }

    function renderLoop() {
        requestAnimationFrame(renderLoop);
        if (document.hidden || cfg.mode === 'solid' || document.documentElement.classList.contains('se-lite')) return;
        const now = performance.now(); if (now - (renderLoop.last || 0) < 16) return; renderLoop.last = now;
        ctx.clearRect(0, 0, cw, ch); ctx.globalAlpha = 1; ctx.drawImage(scenery, 0, 0, cw, ch);
        const curPreset = BUILTIN_PRESETS.find(p => p.id === cfg.presetId);
        const showStars = cfg.mode === 'preset' ? (curPreset?.stars && cfg.wallStars) : cfg.wallStars;
        if (!showStars) return;
        for (const s of stars) {
            if (!cfg.paused) s.ph += s.spd;
            const tw = .5 + .5 * Math.sin(s.ph) * Math.cos(s.ph * .45), a = s.min + (1 - s.min) * tw, gr = s.h ? s.sz * (4.2 + tw * 2.4) : s.sz * 3.2;
            ctx.save(); ctx.translate(s.x, s.y);
            const hl = ctx.createRadialGradient(0,0,0,0,0,gr); hl.addColorStop(0,s.col); hl.addColorStop(.35,'rgba(199,210,254,.35)'); hl.addColorStop(1,'rgba(0,0,0,0)');
            ctx.globalAlpha=a*(s.h?.75:.6); ctx.fillStyle=hl; ctx.beginPath(); ctx.arc(0,0,gr,0,Math.PI*2); ctx.fill();
            if (s.h) { const L=s.sp*(.58+tw*.62), tn=.75+tw*.55; ctx.globalAlpha=a*.92; ctx.fillStyle='#fff'; ctx.beginPath(); ctx.moveTo(0,-L); ctx.quadraticCurveTo(0,-tn,L,0); ctx.quadraticCurveTo(tn,0,0,L); ctx.quadraticCurveTo(0,tn,-L,0); ctx.quadraticCurveTo(-tn,0,0,-L); ctx.closePath(); ctx.fill(); }
            ctx.globalAlpha=Math.min(1,a+.12); ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(0,0,s.sz*(.55+tw*.35),0,Math.PI*2); ctx.fill(); ctx.restore();
        }
        if (!cfg.paused) {
            if (Math.random() < .014 && comets.length < 2) comets.push({ x: cw*(.22+Math.random()*.72), y: ch*(.04+Math.random()*.28), vx: -(7+Math.random()*6), vy: 3.2+Math.random()*3.4, l: 1 });
            for (let i = comets.length - 1; i >= 0; i--) {
                const c = comets[i]; c.x += c.vx; c.y += c.vy; c.l -= .022; if (c.l <= 0) { comets.splice(i, 1); continue; }
                const tx = c.x - c.vx*15, ty = c.y - c.vy*15, g = ctx.createLinearGradient(c.x,c.y,tx,ty);
                g.addColorStop(0,`rgba(255,255,255,${c.l})`); g.addColorStop(.35,`rgba(186,230,253,${c.l*.85})`); g.addColorStop(.7,`rgba(167,139,250,${c.l*.42})`); g.addColorStop(1,'rgba(0,0,0,0)');
                ctx.strokeStyle=g; ctx.lineWidth=2.2; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(c.x,c.y); ctx.lineTo(tx,ty); ctx.stroke();
                ctx.fillStyle=`rgba(255,255,255,${c.l})`; ctx.beginPath(); ctx.arc(c.x,c.y,2.2,0,Math.PI*2); ctx.fill();
            }
        }
        ctx.globalAlpha = 1;
    }

    function applyTheme() {
        const r = document.documentElement;
        if (cfg.mode === 'solid') {
            r.style.setProperty('--theme-bg', cfg.solidBg); r.style.setProperty('--theme-glass-rgb', '16, 16, 22');
            r.style.setProperty('--theme-accent', cfg.solidAccent); r.style.setProperty('--theme-accent-light', shade(cfg.solidAccent, .28));
            r.style.setProperty('--theme-accent-dark', shade(cfg.solidAccent, -.22)); r.style.setProperty('--theme-accent-soft', shade(cfg.solidAccent, .42));
            r.style.setProperty('--theme-accent-rgb', h2r(cfg.solidAccent)); canvas.style.opacity = '0';
        } else {
            const p = (cfg.mode === 'preset' ? BUILTIN_PRESETS.find(x => x.id === cfg.presetId) : null) || BUILTIN_PRESETS[0];
            r.style.setProperty('--theme-bg', p.bg); r.style.setProperty('--theme-glass-rgb', p.glass);
            r.style.setProperty('--theme-accent', p.accent); r.style.setProperty('--theme-accent-light', p.light);
            r.style.setProperty('--theme-accent-dark', p.dark); r.style.setProperty('--theme-accent-soft', p.light);
            r.style.setProperty('--theme-accent-rgb', p.rgb); canvas.style.opacity = String(Math.max(.2, Math.min(1, cfg.sceneOpacity / 100)));
        }
        r.style.setProperty('--theme-glass-alpha', (cfg.glassOpacity / 100).toFixed(2));
        paintStatic(); saveCfg();
    }

    const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5); cw = window.innerWidth; ch = window.innerHeight;
        canvas.width = scenery.width = Math.floor(cw * dpr); canvas.height = scenery.height = Math.floor(ch * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        paintStatic(); buildStars();
    };

    // --- Logo góc trái & Favicon cố định (./assets/icon.png -> fallback SVG) ---
    let curIcon = DEFAULT_LOGO_PATH;
    function applyIcon(url, persist = false) {
        if (!url) return; curIcon = url;
        const fav = document.getElementById('app-favicon'), logo = document.getElementById('se-logo-img'), prev = document.getElementById('se-icon-preview');
        if (fav) fav.href = url;
        if (logo) { logo.onerror = () => { logo.onerror = null; logo.src = FALLBACK_SVG_LOGO; if (fav) fav.href = FALLBACK_SVG_LOGO; if (prev) prev.src = FALLBACK_SVG_LOGO; }; logo.src = url; }
        if (prev) prev.src = url;
        if (persist) try { localStorage.setItem(KEY_ICON, url); } catch (_) {}
    }
    const exportIco = async () => {
        const src = curIcon || FALLBACK_SVG_LOGO;
        try {
            const img = await loadImg(src), sz = 256, c = document.createElement('canvas'); c.width = c.height = sz;
            const ra = Math.min(sz/img.naturalWidth, sz/img.naturalHeight), dw=Math.round(img.naturalWidth*ra), dh=Math.round(img.naturalHeight*ra);
            c.getContext('2d').drawImage(img, Math.round((sz-dw)/2), Math.round((sz-dh)/2), dw, dh);
            const png = new Uint8Array(await (await new Promise(res => c.toBlob(res, 'image/png'))).arrayBuffer()), buf = new ArrayBuffer(22 + png.length), v = new DataView(buf);
            v.setUint16(0,0,true); v.setUint16(2,1,true); v.setUint16(4,1,true); v.setUint16(10,1,true); v.setUint16(12,32,true);
            v.setUint32(14,png.length,true); v.setUint32(18,22,true); new Uint8Array(buf,22).set(png);
            triggerDownloadBlob(new Blob([buf], { type:'image/x-icon' }), 'SuperEdit.ico');
        } catch (_) {}
    };

    // --- Mini Preview kéo thả X/Y trong bảng cài đặt ---
    function renderPreviewBox() {
        const pc = document.getElementById('se-pos-preview-canvas');
        if (!pc || cfg.mode === 'solid' || !activeImageEl) return;
        const pCtx = pc.getContext('2d');
        drawTransformedImage(pCtx, activeImageEl, pc.width, pc.height, cfg);
    }

    // --- Crop Modal trực quan (Cắt ảnh nền theo ý thích) ---
    const cropModal = document.createElement('div');
    cropModal.id = 'se-crop-modal'; cropModal.className = 'hidden';
    cropModal.innerHTML = `
        <div class="cinema-card rounded-2xl border border-white/25 max-w-4xl w-full p-4 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2.5">
                <div><h3 class="text-sm font-bold text-white">✂ Cắt ảnh nền theo ý thích</h3><p class="text-[11px] text-zinc-300">Kéo bên trong để di chuyển khung • Kéo góc/cạnh để thay đổi kích thước vùng cắt</p></div>
                <div class="flex flex-wrap items-center gap-1 text-[10px]">
                    <button type="button" data-ar="free" class="se-ar-btn px-2 py-1 rounded bg-[#E50914] text-white font-bold">Tự do</button>
                    <button type="button" data-ar="screen" class="se-ar-btn px-2 py-1 rounded bg-white/10 text-zinc-200">Màn hình này</button>
                    <button type="button" data-ar="16:9" class="se-ar-btn px-2 py-1 rounded bg-white/10 text-zinc-200">16:9</button>
                    <button type="button" data-ar="16:10" class="se-ar-btn px-2 py-1 rounded bg-white/10 text-zinc-200">16:10</button>
                    <button type="button" data-ar="21:9" class="se-ar-btn px-2 py-1 rounded bg-white/10 text-zinc-200">21:9</button>
                </div>
            </div>
            <div class="flex items-center justify-center bg-black/50 rounded-xl p-2 min-h-[260px]"><canvas id="se-crop-canvas"></canvas></div>
            <div class="flex items-center justify-between">
                <span id="se-crop-info" class="text-[11px] font-mono text-zinc-300">—</span>
                <div class="flex gap-2">
                    <button type="button" id="se-crop-cancel" class="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white">Hủy</button>
                    <button type="button" id="se-crop-apply" class="btn-netflix px-5 py-1.5 rounded-xl text-xs font-bold">✓ Cắt &amp; Áp dụng</button>
                </div>
            </div>
        </div>`;
    document.body.appendChild(cropModal);

    let cropState = { img: null, rect: { x: 0, y: 0, w: 100, h: 100 }, ar: null, drag: null };
    const cropCv = document.getElementById('se-crop-canvas'), cropCtx = cropCv.getContext('2d');
    const getCropHandles = r => ({ nw:{x:r.x,y:r.y}, ne:{x:r.x+r.w,y:r.y}, se:{x:r.x+r.w,y:r.y+r.h}, sw:{x:r.x,y:r.y+r.h} });
    function drawCropModal() {
        const im = cropState.img; if (!im) return;
        const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
        cropCv.width = iw; cropCv.height = ih;
        cropCtx.drawImage(im, 0, 0, iw, ih);
        cropCtx.fillStyle = 'rgba(0,0,0,0.58)'; cropCtx.fillRect(0, 0, iw, ih);
        const r = cropState.rect;
        cropCtx.save(); cropCtx.beginPath(); cropCtx.rect(r.x, r.y, r.w, r.h); cropCtx.clip();
        cropCtx.drawImage(im, 0, 0, iw, ih); cropCtx.restore();
        const scale = (cropCv.getBoundingClientRect().width || iw) / iw;
        const lw = Math.max(1.5, 2 / Math.max(.1, scale)), hs = Math.max(8, 12 / Math.max(.1, scale));
        cropCtx.strokeStyle = '#ffffff'; cropCtx.lineWidth = lw; cropCtx.strokeRect(r.x, r.y, r.w, r.h);
        Object.values(getCropHandles(r)).forEach(pt => { cropCtx.fillStyle = '#fff'; cropCtx.fillRect(pt.x - hs/2, pt.y - hs/2, hs, hs); cropCtx.strokeRect(pt.x - hs/2, pt.y - hs/2, hs, hs); });
        document.getElementById('se-crop-info').textContent = `Vùng cắt: ${Math.round(r.w)} × ${Math.round(r.h)} px`;
    }
    function setCropAspect(arKey) {
        const im = cropState.img; if (!im) return;
        const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
        let ar = null;
        if (arKey === 'screen') ar = window.innerWidth / Math.max(1, window.innerHeight);
        else if (arKey === '16:9') ar = 16 / 9;
        else if (arKey === '16:10') ar = 16 / 10;
        else if (arKey === '21:9') ar = 21 / 9;
        cropState.ar = ar;
        if (ar) {
            let rw = iw * 0.9, rh = rw / ar;
            if (rh > ih * 0.9) { rh = ih * 0.9; rw = rh * ar; }
            cropState.rect = { x: (iw - rw)/2, y: (ih - rh)/2, w: rw, h: rh };
        }
        cropModal.querySelectorAll('.se-ar-btn').forEach(b => b.className = b.dataset.ar === arKey ? 'se-ar-btn px-2 py-1 rounded bg-[#E50914] text-white font-bold' : 'se-ar-btn px-2 py-1 rounded bg-white/10 text-zinc-200');
        drawCropModal();
    }
    async function openCropModal() {
        let srcImg = null;
        if (cfg.mode === 'upload' && (uploadRawUrl || uploadImg)) srcImg = uploadRawUrl ? await loadImg(uploadRawUrl) : uploadImg;
        else if (cfg.mode === 'repo' && repoImgCache.get(cfg.repoId)) srcImg = repoImgCache.get(cfg.repoId);
        else { const tmp = document.createElement('canvas'); tmp.width = 1600; tmp.height = 900; drawPresetArt(tmp.getContext('2d'), cfg.presetId || 'nightsky', 1600, 900); srcImg = tmp; }
        cropState.img = srcImg;
        const iw = srcImg.naturalWidth || srcImg.width, ih = srcImg.naturalHeight || srcImg.height;
        cropState.rect = { x: iw * 0.05, y: ih * 0.05, w: iw * 0.9, h: ih * 0.9 };
        cropState.ar = null;
        cropModal.classList.remove('hidden');
        requestAnimationFrame(() => setCropAspect('screen'));
    }
    const cropPt = e => { const rc = cropCv.getBoundingClientRect(); return { x: (e.clientX - rc.left) * (cropCv.width / (rc.width || 1)), y: (e.clientY - rc.top) * (cropCv.height / (rc.height || 1)) }; };
    cropCv.addEventListener('pointerdown', e => {
        const pt = cropPt(e), r = cropState.rect, hr = Math.max(18, 26 / Math.max(.1, (cropCv.getBoundingClientRect().width || cropCv.width) / cropCv.width));
        for (const [k, hp] of Object.entries(getCropHandles(r))) if (Math.abs(pt.x - hp.x) <= hr && Math.abs(pt.y - hp.y) <= hr) { cropState.drag = { mode:'resize', k, start: pt, orig: {...r} }; cropCv.setPointerCapture(e.pointerId); return; }
        if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) { cropState.drag = { mode:'move', start: pt, orig: {...r} }; cropCv.setPointerCapture(e.pointerId); }
    });
    cropCv.addEventListener('pointermove', e => {
        if (!cropState.drag || !cropState.img) return;
        const pt = cropPt(e), d = cropState.drag, o = d.orig, iw = cropCv.width, ih = cropCv.height;
        if (d.mode === 'move') {
            cropState.rect.x = Math.max(0, Math.min(iw - o.w, o.x + (pt.x - d.start.x)));
            cropState.rect.y = Math.max(0, Math.min(ih - o.h, o.y + (pt.y - d.start.y)));
        } else {
            let l = o.x, t = o.y, ri = o.x + o.w, b = o.y + o.h;
            if (d.k.includes('w')) l = Math.max(0, Math.min(ri - 40, pt.x));
            if (d.k.includes('e')) ri = Math.min(iw, Math.max(l + 40, pt.x));
            if (d.k.includes('n')) t = Math.max(0, Math.min(b - 40, pt.y));
            if (d.k.includes('s')) b = Math.min(ih, Math.max(t + 40, pt.y));
            let nw = ri - l, nh = b - t;
            if (cropState.ar) {
                nh = nw / cropState.ar;
                if (t + nh > ih) { nh = ih - t; nw = nh * cropState.ar; }
                if (d.k.includes('w')) l = ri - nw;
                if (d.k.includes('n')) t = b - nh;
            }
            cropState.rect = { x: Math.max(0, l), y: Math.max(0, t), w: Math.min(iw - Math.max(0, l), nw), h: Math.min(ih - Math.max(0, t), nh) };
        }
        drawCropModal();
    });
    cropCv.addEventListener('pointerup', () => { cropState.drag = null; });
    cropModal.querySelectorAll('.se-ar-btn').forEach(b => b.onclick = () => setCropAspect(b.dataset.ar));
    document.getElementById('se-crop-cancel').onclick = () => cropModal.classList.add('hidden');
    document.getElementById('se-crop-apply').onclick = async () => {
        const im = cropState.img, r = cropState.rect; if (!im) return;
        const maxW = 1920, sc = Math.min(1, maxW / Math.max(1, r.w));
        const out = document.createElement('canvas'); out.width = Math.max(1, Math.round(r.w * sc)); out.height = Math.max(1, Math.round(r.h * sc));
        out.getContext('2d').drawImage(im, r.x, r.y, r.w, r.h, 0, 0, out.width, out.height);
        const croppedUrl = out.toDataURL('image/jpeg', 0.91);
        uploadActiveUrl = croppedUrl; uploadImg = await loadImg(croppedUrl);
        await dbPut('activeWall', croppedUrl);
        cfg.mode = 'upload'; cfg.zoom = 100; cfg.posX = 50; cfg.posY = 50; cfg.fit = 'cover';
        cropModal.classList.add('hidden'); applyTheme(); if (window.__SE_SYNC_POP__) window.__SE_SYNC_POP__();
    };

    // --- Giao diện Popover "Giao diện & Icon" ---
    const nav = document.getElementById('suite-top-nav');
    if (nav) {
        const wrap = document.createElement('div'); wrap.className = 'relative flex items-center space-x-2';
        wrap.innerHTML = `
            <input type="file" id="se-wall-input" accept="image/png,image/jpeg,image/webp" class="hidden">
            <input type="file" id="se-icon-input" accept="image/png,image/jpeg,image/webp,image/svg+xml" class="hidden">
            <button type="button" id="se-theme-btn" class="px-3 py-1.5 rounded-xl bg-white/[0.1] hover:bg-white/[0.18] border border-white/20 text-xs font-bold text-white flex items-center space-x-2 cursor-pointer shadow-md">
                <span class="w-3 h-3 rounded-full border border-white/50" style="background:var(--theme-accent);box-shadow:0 0 10px rgba(var(--theme-accent-rgb),.95)"></span>
                <span>Giao diện &amp; Icon</span>
            </button>
            <div id="se-theme-pop" class="hidden absolute right-0 top-[calc(100%+10px)] w-[360px] sm:w-[405px] max-h-[85vh] overflow-y-auto cinema-card rounded-2xl border border-white/25 p-4 shadow-[0_28px_72px_rgba(0,0,0,.92)] z-50 space-y-3">
                <div class="flex items-center justify-between border-b border-white/15 pb-2">
                    <div><h3 class="text-xs font-extrabold uppercase text-white">Kho Ảnh Nền &amp; Căn Chỉnh</h3><p class="text-[10px] text-zinc-300">Lưu tự động trên máy này • Mặc định đồng bộ từ GitHub</p></div>
                    <button type="button" id="se-theme-close" class="text-zinc-300 hover:text-white px-1.5">✕</button>
                </div>

                <!-- Kho ảnh nền có sẵn (6 Preset + ảnh assets/bg/ GitHub) -->
                <div class="space-y-1.5">
                    <div class="flex items-center justify-between text-[10px] font-bold uppercase text-zinc-300">
                        <span>Kho ảnh nền có sẵn</span>
                        <button type="button" id="se-mode-solid-btn" class="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white">Màu đơn sắc</button>
                    </div>
                    <div id="se-wall-gallery" class="grid grid-cols-3 gap-1.5"></div>
                </div>

                <!-- Chọn ảnh từ máy tính & cắt -->
                <div class="grid grid-cols-2 gap-1.5">
                    <button type="button" id="se-pick-wall-btn" class="btn-netflix text-[11px] font-bold py-2 px-2 rounded-xl">+ Chọn ảnh từ máy</button>
                    <button type="button" id="se-open-crop-btn" class="bg-white/[0.12] hover:bg-white/[0.22] border border-white/20 text-white text-[11px] font-bold py-2 px-2 rounded-xl">✂ Cắt ảnh (Crop)</button>
                </div>

                <!-- Căn chỉnh thủ công + khung kéo vị trí trực tiếp -->
                <div id="se-adjust-box" class="space-y-2 p-2.5 rounded-xl cinema-subcard">
                    <div class="flex items-center justify-between text-[10px]">
                        <span class="font-bold uppercase text-zinc-300">Căn chỉnh (kéo để dời)</span>
                        <button type="button" id="se-reset-adj-btn" class="text-amber-300 hover:underline">Đặt lại</button>
                    </div>
                    <div id="se-pos-preview-wrap" title="Giữ chuột kéo để căn vị trí ảnh nền"><canvas id="se-pos-preview-canvas" width="320" height="180"></canvas></div>
                    <div class="grid grid-cols-3 gap-1 text-[10px]">
                        <button type="button" data-fit="cover" class="se-fit-btn py-1 rounded-lg bg-white/10 text-zinc-200 font-semibold">Lấp đầy</button>
                        <button type="button" data-fit="contain" class="se-fit-btn py-1 rounded-lg bg-white/10 text-zinc-200 font-semibold">Vừa màn</button>
                        <button type="button" data-fit="stretch" class="se-fit-btn py-1 rounded-lg bg-white/10 text-zinc-200 font-semibold">Kéo giãn</button>
                    </div>
                    <div class="grid grid-cols-2 gap-2 text-[10px]">
                        <div><div class="flex justify-between text-zinc-300"><span>Phóng to</span><span id="se-zoom-v" class="font-mono text-white">100%</span></div><input type="range" id="se-zoom-r" min="100" max="300" step="2" class="w-full"></div>
                        <div><div class="flex justify-between text-zinc-300"><span>Độ tối nền</span><span id="se-dim-v" class="font-mono text-white">12%</span></div><input type="range" id="se-dim-r" min="0" max="75" step="1" class="w-full"></div>
                        <div><div class="flex justify-between text-zinc-300"><span>Ngang (X)</span><span id="se-px-v" class="font-mono text-white">50%</span></div><input type="range" id="se-px-r" min="0" max="100" step="1" class="w-full"></div>
                        <div><div class="flex justify-between text-zinc-300"><span>Dọc (Y)</span><span id="se-py-v" class="font-mono text-white">50%</span></div><input type="range" id="se-py-r" min="0" max="100" step="1" class="w-full"></div>
                        <div><div class="flex justify-between text-zinc-300"><span>Làm mờ nền</span><span id="se-blur-v" class="font-mono text-white">0px</span></div><input type="range" id="se-blur-r" min="0" max="20" step="1" class="w-full"></div>
                        <div><div class="flex justify-between text-zinc-300"><span>Độ đậm kính</span><span id="se-gl-op-val" class="font-mono text-white">64%</span></div><input type="range" id="se-gl-op" min="40" max="92" step="2" class="w-full"></div>
                    </div>
                    <div class="flex items-center justify-between pt-1 border-t border-white/10 text-[10px] text-zinc-200">
                        <label class="flex items-center space-x-1.5 cursor-pointer"><input type="checkbox" id="se-wall-stars-chk" class="w-3.5 h-3.5 accent-[#E50914]"><span>Sao lấp lánh &amp; sao băng</span></label>
                        <label class="flex items-center space-x-1.5 cursor-pointer"><input type="checkbox" id="se-pause-chk" class="w-3.5 h-3.5 accent-[#E50914]"><span>Dừng động</span></label>
                    </div>
                </div>

                <!-- Bảng màu đơn sắc -->
                <div id="se-solid-box" class="hidden space-y-2 p-2.5 rounded-xl cinema-subcard">
                    <div id="se-solid-swatches" class="grid grid-cols-8 gap-1.5"></div>
                    <div class="grid grid-cols-2 gap-2">
                        <label class="flex items-center justify-between bg-black/50 border border-white/15 rounded-lg px-2 py-1 text-[11px] text-zinc-200"><span>Màu nền</span><input type="color" id="se-solid-bg" class="w-5 h-5 border-0 bg-transparent"></label>
                        <label class="flex items-center justify-between bg-black/50 border border-white/15 rounded-lg px-2 py-1 text-[11px] text-zinc-200"><span>Màu nhấn</span><input type="color" id="se-solid-acc" class="w-5 h-5 border-0 bg-transparent"></label>
                    </div>
                </div>

                <!-- Logo & Favicon -->
                <div class="pt-2 border-t border-white/15 flex items-center space-x-2.5 p-2 rounded-xl cinema-subcard">
                    <img id="se-icon-preview" src="${DEFAULT_LOGO_PATH}" alt="" class="w-10 h-10 rounded-xl object-contain bg-black/50 border border-white/20 p-0.5 shrink-0">
                    <div class="flex-1 flex flex-col gap-1 min-w-0">
                        <button type="button" id="se-pick-icon-btn" class="text-[10px] font-bold bg-white/[0.12] hover:bg-white/[0.22] text-white py-1 px-2 rounded-lg border border-white/15">Đổi tạm Logo / Favicon (máy này)</button>
                        <div class="flex gap-1">
                            <button type="button" id="se-reset-icon-btn" class="flex-1 text-[10px] text-zinc-300 hover:text-white bg-black/40 py-1 px-2 rounded-lg border border-white/10">Về Logo GitHub</button>
                            <button type="button" id="se-export-ico-btn" class="flex-1 text-[10px] text-zinc-300 hover:text-white bg-black/40 py-1 px-2 rounded-lg border border-white/10">Tải .ICO</button>
                        </div>
                    </div>
                </div>
            </div>`;
        nav.firstElementChild.appendChild(wrap);

        const pop = document.getElementById('se-theme-pop'), gal = document.getElementById('se-wall-gallery');
        const adjBox = document.getElementById('se-adjust-box'), solidBox = document.getElementById('se-solid-box');
        const zR = document.getElementById('se-zoom-r'), dR = document.getElementById('se-dim-r'), pxR = document.getElementById('se-px-r'), pyR = document.getElementById('se-py-r'), bR = document.getElementById('se-blur-r'), glR = document.getElementById('se-gl-op');

        let autoRepoWallpapers = [], repoLoaded = false, repoLoading = false;
        const REPO_CACHE_KEY = 'superedit_repo_bg_cache_v1';

        function getGithubRepoInfo() {
            const m = location.hostname.match(/^([^.]+)\.github\.io$/i);
            const seg = location.pathname.split('/').filter(Boolean)[0];
            if (m && seg) return { owner: m[1], repo: seg };
            return { owner: 'nishikata2401-cmd', repo: 'SuperEdit' };
        }

        async function loadAutoRepoWallpapers(force = false) {
            if (repoLoading) return;
            const btn = document.getElementById('se-refresh-gal-btn');
            if (!force) {
                try {
                    const cached = JSON.parse(localStorage.getItem(REPO_CACHE_KEY) || 'null');
                    if (cached && Array.isArray(cached.items) && (Date.now() - cached.ts) < 5 * 60 * 1000) {
                        autoRepoWallpapers = cached.items;
                        repoLoaded = true;
                        drawGalleryItems();
                        return;
                    }
                } catch (_) {}
            }
            repoLoading = true;
            if (btn) btn.textContent = '...';
            try {
                const { owner, repo } = getGithubRepoInfo();
                const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/assets/bg`, {
                    headers: { Accept: 'application/vnd.github+json' }
                });
                if (!res.ok) throw new Error('status ' + res.status);
                const data = await res.json();
                if (Array.isArray(data)) {
                    autoRepoWallpapers = data
                        .filter(it => it && it.type === 'file' && /\.(png|jpe?g|webp|gif)$/i.test(it.name))
                        .map(it => ({
                            id: 'gh_' + it.name,
                            name: it.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' '),
                            url: './assets/bg/' + encodeURIComponent(it.name),
                            fallbackUrl: it.download_url || ''
                        }));
                    try { localStorage.setItem(REPO_CACHE_KEY, JSON.stringify({ ts: Date.now(), items: autoRepoWallpapers })); } catch (_) {}
                }
                repoLoaded = true;
            } catch (_) {
                // Nếu mạng chặn API hoặc assets/bg chưa có ảnh thì giữ cache cũ (nếu có)
                try {
                    const stale = JSON.parse(localStorage.getItem(REPO_CACHE_KEY) || 'null');
                    if (stale && Array.isArray(stale.items)) autoRepoWallpapers = stale.items;
                } catch (__) {}
            } finally {
                repoLoading = false;
                if (btn) btn.textContent = '↻';
                drawGalleryItems();
            }
        }

        function drawGalleryItems() {
            gal.innerHTML = '';
            // Thêm nút ↻ Làm mới kho ảnh cạnh nút Màu đơn sắc
            const solidBtn = document.getElementById('se-mode-solid-btn');
            if (solidBtn && !document.getElementById('se-refresh-gal-btn')) {
                const holder = document.createElement('div');
                holder.className = 'flex items-center gap-1';
                const rBtn = document.createElement('button');
                rBtn.type = 'button'; rBtn.id = 'se-refresh-gal-btn';
                rBtn.title = 'Tải lại danh sách ảnh từ thư mục assets/bg trên GitHub';
                rBtn.className = 'px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold cursor-pointer';
                rBtn.textContent = '↻';
                rBtn.onclick = () => loadAutoRepoWallpapers(true);
                solidBtn.parentElement.insertBefore(holder, solidBtn);
                holder.appendChild(rBtn);
                holder.appendChild(solidBtn);
            }

            BUILTIN_PRESETS.forEach(p => {
                const b = document.createElement('button'); b.type = 'button';
                b.className = 'se-theme-chip p-1.5 rounded-xl border border-white/15 bg-black/45 text-left flex flex-col gap-1 cursor-pointer';
                b.dataset.selected = (cfg.mode === 'preset' && cfg.presetId === p.id) ? 'true' : 'false';
                b.innerHTML = `<div class="w-full h-7 rounded-lg border border-white/20" style="background:${p.swatch}"></div><span class="text-[10px] font-bold text-white truncate">${p.name}</span>`;
                b.onclick = () => { cfg.mode = 'preset'; cfg.presetId = p.id; cfg.zoom = 100; cfg.posX = 50; cfg.posY = 50; cfg.blur = 0; cfg.dim = 10; applyTheme(); syncPop(); };
                gal.appendChild(b);
            });

            // Gộp ảnh tự quét từ assets/bg/ + danh sách thủ công (không trùng lặp)
            const seen = new Set();
            const allRepo = [...autoRepoWallpapers, ...REPO_WALLPAPERS].filter(rw => {
                if (!rw || !rw.url || seen.has(rw.url)) return false;
                seen.add(rw.url); return true;
            });

            allRepo.forEach(rw => {
                const b = document.createElement('button'); b.type = 'button';
                b.className = 'se-theme-chip p-1.5 rounded-xl border border-white/15 bg-black/45 text-left flex flex-col gap-1 cursor-pointer';
                b.dataset.selected = (cfg.mode === 'repo' && cfg.repoId === rw.id) ? 'true' : 'false';
                b.innerHTML = `<img src="${rw.url}" alt="" loading="lazy" class="w-full h-7 object-cover rounded-lg border border-white/20"><span class="text-[10px] font-bold text-white truncate">${rw.name}</span>`;
                b.onclick = async () => {
                    try {
                        let im = repoImgCache.get(rw.id);
                        if (!im) {
                            try { im = await loadImg(rw.url); }
                            catch (_) { if (rw.fallbackUrl) im = await loadImg(rw.fallbackUrl); else throw _; }
                            repoImgCache.set(rw.id, im);
                        }
                        cfg.mode = 'repo'; cfg.repoId = rw.id; cfg.repoUrl = rw.url;
                        applyTheme(); syncPop();
                    } catch (_) {}
                };
                gal.appendChild(b);
            });
        }

        function renderGallery() {
            drawGalleryItems();
            if (!repoLoaded && !repoLoading) loadAutoRepoWallpapers(false);
        }

        function syncPop() {
            renderGallery();
            adjBox.classList.toggle('hidden', cfg.mode === 'solid');
            solidBox.classList.toggle('hidden', cfg.mode !== 'solid');
            document.getElementById('se-mode-solid-btn').className = cfg.mode === 'solid' ? 'px-2 py-0.5 rounded bg-[#E50914] text-white font-bold' : 'px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white';
            wrap.querySelectorAll('.se-fit-btn').forEach(b => b.className = b.dataset.fit === cfg.fit ? 'se-fit-btn py-1 rounded-lg bg-[#E50914] text-white font-bold' : 'se-fit-btn py-1 rounded-lg bg-white/10 text-zinc-200 font-semibold');
            zR.value = cfg.zoom; document.getElementById('se-zoom-v').textContent = `${cfg.zoom}%`;
            dR.value = cfg.dim; document.getElementById('se-dim-v').textContent = `${cfg.dim}%`;
            pxR.value = cfg.posX; document.getElementById('se-px-v').textContent = `${Math.round(cfg.posX)}%`;
            pyR.value = cfg.posY; document.getElementById('se-py-v').textContent = `${Math.round(cfg.posY)}%`;
            bR.value = cfg.blur; document.getElementById('se-blur-v').textContent = `${cfg.blur}px`;
            glR.value = cfg.glassOpacity; document.getElementById('se-gl-op-val').textContent = `${cfg.glassOpacity}%`;
            document.getElementById('se-wall-stars-chk').checked = cfg.wallStars;
            document.getElementById('se-pause-chk').checked = cfg.paused;
            document.getElementById('se-solid-bg').value = cfg.solidBg;
            document.getElementById('se-solid-acc').value = cfg.solidAccent;
            renderPreviewBox();
        }
        window.__SE_SYNC_POP__ = syncPop;

        const sw = document.getElementById('se-solid-swatches');
        SOLIDS.forEach(p => { const b = document.createElement('button'); b.type = 'button'; b.className = 'w-6 h-6 rounded-lg border border-white/30 hover:scale-110 transition-transform cursor-pointer'; b.style.background = p.bg; b.onclick = () => { cfg.mode = 'solid'; cfg.solidBg = p.bg; cfg.solidAccent = p.a; applyTheme(); syncPop(); }; sw.appendChild(b); });

        // Kéo thả trực tiếp trong khung Preview nhỏ để căn vị trí X/Y
        const pWrap = document.getElementById('se-pos-preview-wrap');
        let pDrag = null;
        pWrap.addEventListener('pointerdown', e => { pDrag = { x: e.clientX, y: e.clientY, px: cfg.posX, py: cfg.posY }; pWrap.setPointerCapture(e.pointerId); });
        pWrap.addEventListener('pointermove', e => {
            if (!pDrag || !activeImageEl) return;
            const dx = e.clientX - pDrag.x, dy = e.clientY - pDrag.y;
            cfg.posX = Math.max(0, Math.min(100, pDrag.px - dx * 0.45));
            cfg.posY = Math.max(0, Math.min(100, pDrag.py - dy * 0.45));
            pxR.value = cfg.posX; pyR.value = cfg.posY;
            document.getElementById('se-px-v').textContent = `${Math.round(cfg.posX)}%`;
            document.getElementById('se-py-v').textContent = `${Math.round(cfg.posY)}%`;
            paintStatic();
        });
        pWrap.addEventListener('pointerup', () => { if (pDrag) { pDrag = null; saveCfg(); } });

        document.getElementById('se-theme-btn').onclick = e => { e.stopPropagation(); pop.classList.toggle('hidden'); if (!pop.classList.contains('hidden')) syncPop(); };
        document.getElementById('se-theme-close').onclick = () => pop.classList.add('hidden');
        document.addEventListener('click', e => { if (!wrap.contains(e.target) && !cropModal.contains(e.target)) pop.classList.add('hidden'); });
        document.getElementById('se-mode-solid-btn').onclick = () => { cfg.mode = 'solid'; applyTheme(); syncPop(); };
        wrap.querySelectorAll('.se-fit-btn').forEach(b => b.onclick = () => { cfg.fit = b.dataset.fit; paintStatic(); saveCfg(); syncPop(); });
        zR.oninput = () => { cfg.zoom = +zR.value; document.getElementById('se-zoom-v').textContent = `${cfg.zoom}%`; paintStatic(); saveCfg(); };
        dR.oninput = () => { cfg.dim = +dR.value; document.getElementById('se-dim-v').textContent = `${cfg.dim}%`; paintStatic(); saveCfg(); };
        pxR.oninput = () => { cfg.posX = +pxR.value; document.getElementById('se-px-v').textContent = `${cfg.posX}%`; paintStatic(); saveCfg(); };
        pyR.oninput = () => { cfg.posY = +pyR.value; document.getElementById('se-py-v').textContent = `${cfg.posY}%`; paintStatic(); saveCfg(); };
        bR.oninput = () => { cfg.blur = +bR.value; document.getElementById('se-blur-v').textContent = `${cfg.blur}px`; paintStatic(); saveCfg(); };
        glR.oninput = () => { cfg.glassOpacity = +glR.value; document.getElementById('se-gl-op-val').textContent = `${cfg.glassOpacity}%`; document.documentElement.style.setProperty('--theme-glass-alpha', (cfg.glassOpacity/100).toFixed(2)); saveCfg(); };
        document.getElementById('se-wall-stars-chk').onchange = e => { cfg.wallStars = e.target.checked; saveCfg(); };
        document.getElementById('se-pause-chk').onchange = e => { cfg.paused = e.target.checked; saveCfg(); };
        document.getElementById('se-reset-adj-btn').onclick = () => { cfg.fit='cover'; cfg.zoom=100; cfg.posX=50; cfg.posY=50; cfg.blur=0; cfg.dim=12; paintStatic(); saveCfg(); syncPop(); };
        document.getElementById('se-solid-bg').oninput = e => { cfg.mode='solid'; cfg.solidBg=e.target.value; applyTheme(); };
        document.getElementById('se-solid-acc').oninput = e => { cfg.mode='solid'; cfg.solidAccent=e.target.value; applyTheme(); };

        document.getElementById('se-pick-wall-btn').onclick = () => document.getElementById('se-wall-input').click();
        document.getElementById('se-wall-input').onchange = e => {
            const f = e.target.files[0]; if (!f) return;
            const r = new FileReader();
            r.onload = async () => {
                uploadRawUrl = uploadActiveUrl = r.result;
                uploadImg = await loadImg(r.result);
                await dbPut('rawWall', r.result); await dbPut('activeWall', r.result);
                cfg.mode = 'upload'; cfg.zoom = 100; cfg.posX = 50; cfg.posY = 50; cfg.fit = 'cover';
                applyTheme(); syncPop();
            };
            r.readAsDataURL(f); e.target.value = '';
        };
        document.getElementById('se-open-crop-btn').onclick = openCropModal;

        const pickIcon = () => document.getElementById('se-icon-input').click();
        document.getElementById('se-pick-icon-btn').onclick = pickIcon;
        document.getElementById('se-nav-logo-box')?.addEventListener('click', pickIcon);
        document.getElementById('se-icon-input').onchange = async e => {
            const f = e.target.files?.[0]; if (!f) return;
            const raw = await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f);});
            const im = await loadImg(raw), sz = 192, c = document.createElement('canvas'); c.width = c.height = sz;
            const ra = Math.min(sz/im.naturalWidth, sz/im.naturalHeight), dw=Math.round(im.naturalWidth*ra), dh=Math.round(im.naturalHeight*ra);
            c.getContext('2d').drawImage(im, Math.round((sz-dw)/2), Math.round((sz-dh)/2), dw, dh);
            applyIcon(c.toDataURL('image/png'), true); e.target.value = '';
        };
        document.getElementById('se-reset-icon-btn').onclick = () => { try { localStorage.removeItem(KEY_ICON); } catch(_) {} applyIcon(DEFAULT_LOGO_PATH, false); };
        document.getElementById('se-export-ico-btn').onclick = exportIco;
    }

    // --- Khởi tạo Logo & nạp lại ảnh nền từ IndexedDB ---
    try { const sIcon = localStorage.getItem(KEY_ICON); applyIcon(sIcon || DEFAULT_LOGO_PATH, false); } catch(_) { applyIcon(DEFAULT_LOGO_PATH, false); }
    window.addEventListener('resize', resize);
    resize(); applyTheme(); renderLoop();

    (async () => {
        if (cfg.mode === 'upload') {
            const [raw, act] = await Promise.all([dbGet('rawWall'), dbGet('activeWall')]);
            if (act || raw) {
                uploadRawUrl = raw || act; uploadActiveUrl = act || raw;
                try { uploadImg = await loadImg(uploadActiveUrl); applyTheme(); } catch(_) {}
            } else { cfg.mode = 'preset'; applyTheme(); }
        } else if (cfg.mode === 'repo' && cfg.repoId) {
            const url = cfg.repoUrl || (REPO_WALLPAPERS.find(x => x.id === cfg.repoId) || {}).url;
            if (url) try { const im = await loadImg(url); repoImgCache.set(cfg.repoId, im); applyTheme(); } catch(_) { cfg.mode = 'preset'; applyTheme(); }
            else { cfg.mode = 'preset'; applyTheme(); }
        }
    })();
})();
