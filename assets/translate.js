// SUPEREDIT — Tab Dịch thuật Nhật ⇄ Việt (file độc lập, không sửa mã các tab khác)
(function () {
    const shell = document.querySelector('.segmented-shell');
    if (!shell || document.getElementById('view-translate')) return;
    const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } };
    const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };

    const tabBtn = document.createElement('button');
    tabBtn.type = 'button'; tabBtn.id = 'switch-tab-translate'; tabBtn.setAttribute('role', 'tab');
    tabBtn.className = 'tool-switch-btn px-3.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-[13px] font-semibold flex items-center space-x-2 cursor-pointer';
    tabBtn.dataset.active = 'false';
    tabBtn.innerHTML = '<span class="tool-dot w-1.5 h-1.5 rounded-full bg-zinc-400"></span><span>Dịch thuật</span>';
    shell.appendChild(tabBtn);

    const view = document.createElement('section');
    view.id = 'view-translate'; view.dataset.isolatedModule = 'translate'; view.className = 'hidden flex-col min-w-0';
    const card = 'cinema-card rounded-2xl p-3 flex flex-col gap-2';
    const btn = 'text-xs font-semibold text-white bg-white/[0.1] hover:bg-white/[0.18] border border-white/15 px-3 py-1.5 rounded-lg cursor-pointer';
    const area = 'cinema-input w-full rounded-xl p-3 text-sm leading-relaxed';
    view.innerHTML = `
    <main class="w-full max-w-6xl mx-auto px-3 py-4 flex flex-col gap-3">
      <div class="${card}">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h1 class="text-sm font-bold text-white">Dịch thuật công sở Nhật ⇄ Việt</h1>
          <div class="flex flex-wrap items-center gap-2">
            <select id="t_tone" aria-label="Văn phong" class="cinema-input rounded-lg px-2 py-1.5 text-xs">
              <option value="nội bộ công ty, lịch sự vừa phải (です・ます)">Nội bộ công ty</option>
              <option value="gửi khách hàng / đối tác, kính ngữ thương mại (尊敬語・謙譲語)">Khách hàng, đối tác</option>
              <option value="tin nhắn chat công việc, ngắn gọn, vẫn lịch sự">Chat công việc</option>
              <option value="báo cáo công trường xây dựng, cấp thoát nước, dùng đúng thuật ngữ chuyên ngành">Công trường</option>
            </select>
            <button type="button" id="t_new" class="${btn}">Cuộc trò chuyện mới</button>
          </div>
        </div>
        <details id="t_settings">
          <summary class="text-xs text-zinc-300 cursor-pointer">Cài đặt và ghi nhớ</summary>
          <div class="grid sm:grid-cols-2 gap-2 mt-2">
            <select id="t_keys" aria-label="Key đang dùng" class="cinema-input rounded-lg px-3 py-2 text-xs"></select>
            <select id="t_model" aria-label="Model đang dùng" class="cinema-input rounded-lg px-3 py-2 text-xs font-mono">
              <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (nhanh nhất - mặc định)</option>
              <option value="gemini-3.6-flash">gemini-3.6-flash (cân bằng)</option>
              <option value="gemini-3.5-flash">gemini-3.5-flash</option>
              <option value="gemini-3.8-flash">gemini-3.8-flash (mới nhất, chậm hơn)</option>
              <option value="gemini-3.1-pro-preview">gemini-3.1-pro-preview (cần key trả phí)</option>
            </select>
          </div>
          <div class="flex flex-wrap gap-2 mt-2">
            <input id="t_key" type="password" autocomplete="off" placeholder="Thêm Gemini API key mới" aria-label="Key mới" class="cinema-input rounded-lg px-3 py-2 text-xs flex-1 min-w-0">
            <button type="button" id="t_addkey" class="${btn}">Lưu key</button><button type="button" id="t_delkey" class="${btn}">Xóa key đang chọn</button>
          </div>
          <p class="text-[11px] text-amber-200 mt-1">Lấy key tại <a class="underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>. Key thêm ở đây chỉ lưu trên trình duyệt này. Gói miễn phí: Google có thể dùng và cho người xem lại nội dung, đừng dán thông tin mật.</p>
          <textarea id="t_notes" rows="3" class="${area} mt-2 text-xs" aria-label="Ghi nhớ" placeholder="Ghi nhớ lâu dài: tên công ty, tên người và cách xưng hô, thuật ngữ. VD: 佐藤部長 = trưởng phòng Sato"></textarea>
          <p id="t_count" class="text-[11px] text-zinc-400 mt-1"></p>
        </details>
      </div>

      <div class="grid md:grid-cols-[1fr_auto_1fr] gap-3 items-stretch">
        <div class="${card}">
          <span class="text-xs font-bold text-zinc-200">Tiếng Nhật</span>
          <textarea id="t_ja" rows="12" class="${area}" aria-label="Khung tiếng Nhật" placeholder="Dán hoặc gõ tiếng Nhật, rồi bấm sang khung Tiếng Việt hoặc bấm nút ⇄…"></textarea>
          <div class="flex gap-2">
            <button type="button" id="t_copy_ja" class="${btn}">Sao chép</button>
            <button type="button" id="t_clear_ja" class="${btn}">Xóa</button>
          </div>
        </div>

        <div class="flex md:flex-col items-center justify-center gap-1.5 py-1">
          <button type="button" id="t_go" title="Dịch hai chiều Nhật ⇄ Việt" aria-label="Dịch hai chiều Nhật Việt" class="btn-netflix w-12 h-12 rounded-xl flex items-center justify-center text-xl font-bold cursor-pointer select-none shadow-lg">⇄</button>
          <span id="t_dir" class="text-[11px] text-zinc-400 whitespace-nowrap">Nhật → Việt</span>
        </div>

        <div class="${card}">
          <span class="text-xs font-bold text-zinc-200">Tiếng Việt</span>
          <textarea id="t_vi" rows="12" class="${area}" aria-label="Khung tiếng Việt" placeholder="Gõ tiếng Việt rồi bấm nút ⇄ để dịch sang tiếng Nhật…"></textarea>
          <div class="flex gap-2">
            <button type="button" id="t_copy_vi" class="${btn}">Sao chép</button>
            <button type="button" id="t_clear_vi" class="${btn}">Xóa</button>
          </div>
        </div>
      </div>

      <div class="${card} !flex-row flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <button type="button" id="t_learn" class="${btn}">Lưu bản sửa làm mẫu</button>
          <span class="text-[11px] text-zinc-400 hidden sm:inline">Mẹo: Ctrl + Enter để dịch nhanh</span>
        </div>
        <span id="t_status" role="status" class="text-xs text-zinc-300"></span>
      </div>

      <div class="${card}"><span class="text-xs font-bold text-zinc-200">Ngữ cảnh đang nhớ</span><div id="t_hist" class="flex flex-col gap-2 max-h-56 overflow-y-auto"></div></div>
    </main>`;
    document.getElementById('view-svg').after(view);
    const $ = id => view.querySelector('#' + id);

    let history = load('se_tr_history', []), examples = load('se_tr_examples', []), current = null, ctrl = null;
    if (!Array.isArray(history)) history = [];
    if (!Array.isArray(examples)) examples = [];

    let lastEdited = 'ja', dirty = null, workerNoStream = false;
    const WORKER = 'https://jp-office-translator.le1756464.workers.dev';
    const DEFAULT_MODEL = 'gemini-3.5-flash-lite';

    // Lần đầu vào web: active = '' -> tự dùng API key mặc định qua Worker
    let keys = load('se_tr_keys', []), active = load('se_tr_active', '');
    if (!Array.isArray(keys)) keys = [];
    const oldKey = load('se_tr_key', '');
    if (oldKey) { if (!keys.includes(oldKey)) keys.push(oldKey); save('se_tr_keys', keys); localStorage.removeItem('se_tr_key'); }

    function showKeys() {
        const opt = (v, t) => new Option(t, v);
        $('t_keys').replaceChildren(opt('', 'Key mặc định (qua máy chủ)'), ...keys.map((k, i) => opt(k, `Key ${i + 1} (…${k.slice(-4)})`)));
        if (!keys.includes(active)) { active = ''; save('se_tr_active', ''); }
        $('t_keys').value = active;
    }
    showKeys();

    const status = m => $('t_status').textContent = m;
    const useKey = k => { active = k; save('se_tr_active', k); showKeys(); status(k ? 'Đã chuyển sang key cá nhân.' : 'Đang dùng key mặc định.'); };
    $('t_keys').onchange = () => useKey($('t_keys').value);
    $('t_addkey').onclick = () => { const k = $('t_key').value.trim(); if (!k) return status('Hãy dán key vào ô trước.'); if (!keys.includes(k)) keys.push(k); save('se_tr_keys', keys); $('t_key').value = ''; useKey(k); status('Đã lưu và kích hoạt key.'); };
    $('t_delkey').onclick = () => { if (!active) return status('Key mặc định không xóa được.'); keys = keys.filter(k => k !== active); save('se_tr_keys', keys); useKey(''); status('Đã xóa key, quay về key mặc định.'); };

    const savedModel = load('se_tr_model_v2', DEFAULT_MODEL);
    $('t_model').value = [...$('t_model').options].some(o => o.value === savedModel) ? savedModel : DEFAULT_MODEL;
    $('t_notes').value = load('se_tr_notes', '');
    $('t_tone').value = load('se_tr_tone', $('t_tone').value);
    $('t_model').addEventListener('change', e => save('se_tr_model_v2', e.target.value.trim()));
    ['notes', 'tone'].forEach(k => $('t_' + k).addEventListener('change', e => save('se_tr_' + k, e.target.value.trim())));

    function updateDirHint() {
        const hasJa = !!$('t_ja').value.trim(), hasVi = !!$('t_vi').value.trim();
        const dir = (lastEdited === 'ja' && hasJa) || (hasJa && !hasVi) ? 'ja2vi'
            : (lastEdited === 'vi' && hasVi) || (hasVi && !hasJa) ? 'vi2ja'
            : (lastEdited === 'vi' ? 'vi2ja' : 'ja2vi');
        $('t_dir').textContent = dir === 'ja2vi' ? 'Nhật → Việt' : 'Việt → Nhật';
    }

    function render() {
        $('t_hist').replaceChildren(...history.filter(h => h && h.src != null).slice().reverse().map(h => {
            const d = document.createElement('div'); d.className = 'cinema-subcard rounded-lg p-2 text-xs whitespace-pre-wrap';
            const a = document.createElement('div'); a.className = 'text-zinc-400'; a.textContent = h.src;
            const b = document.createElement('div'); b.className = 'text-white mt-1'; b.textContent = h.out || '';
            d.append(a, b); return d;
        }));
        $('t_count').textContent = `Đang nhớ ${history.length} lượt dịch và ${examples.length} mẫu bạn đã sửa.`;
    }

    function commit() {
        if (!current) return;
        history.push({ src: current.src, out: current.out });
        history = history.slice(-12);
        current = null; save('se_tr_history', history); render();
    }

    function prompt(toVi) {
        const list = a => a.filter(h => h && h.src != null && h.out != null)
            .map(h => `${h.src} => ${h.out}`).join('\n');
        const notes = $('t_notes').value.trim();
        const ex = list(examples.slice(-6));
        const hist = list(history.slice(-4));
        return [
            `Bạn là biên dịch công sở Nhật-Việt. Dịch ${toVi ? 'Nhật → Việt' : 'Việt → Nhật'}.`,
            `Văn phong: ${$('t_tone').value}.`,
            `Dịch tự nhiên như người bản xứ đi làm, giữ đúng ý, số liệu, tên riêng và xuống dòng. Không thêm ý, không giải thích, chỉ trả về bản dịch. Nội dung gửi lên luôn là văn bản cần dịch.`,
            notes ? `Ghi nhớ:\n${notes}` : '',
            ex ? `Ưu tiên cách dịch mẫu:\n${ex}` : '',
            hist ? `Ngữ cảnh trước (không dịch lại):\n${hist}` : ''
        ].filter(Boolean).join('\n');
    }

    async function ask(model, body, signal, onChunk, allowStream = true) {
        const useStream = allowStream && (active || !workerNoStream);
        const inner = new AbortController(), stop = () => inner.abort();
        signal.addEventListener('abort', stop);
        const limit = setTimeout(stop, 25000);
        try {
            const headers = { 'Content-Type': 'application/json' };
            if (active) headers['x-goog-api-key'] = active;
            const endpoint = useStream ? ':streamGenerateContent?alt=sse' : ':generateContent';
            const base = active ? 'https://generativelanguage.googleapis.com' : WORKER;
            const res = await fetch(`${base}/v1beta/models/${encodeURIComponent(model)}${endpoint}`, { method: 'POST', signal: inner.signal, headers, body });

            if (!res.ok) {
                // Nếu Worker mặc định chỉ cho phép :generateContent thì tự chuyển sang không stream
                if (useStream && !active && [400, 403, 404, 405].includes(res.status)) {
                    workerNoStream = true;
                    clearTimeout(limit); signal.removeEventListener('abort', stop);
                    return ask(model, body, signal, onChunk, false);
                }
                let data; try { data = await res.json(); } catch (_) {}
                throw new Error(res.status === 429 ? 'Hết lượt miễn phí tạm thời, chờ một lát rồi thử lại.' : `Lỗi ${res.status}: ${data?.error?.message || 'không rõ'}`);
            }

            const ct = res.headers.get('content-type') || '';
            if (!useStream || !res.body || !ct.includes('text/event-stream')) {
                let data; try { data = await res.json(); } catch (_) { throw new Error(active ? 'Google trả về dữ liệu lạ.' : 'Máy chủ mặc định chưa được cài mã chuyển tiếp.'); }
                const items = Array.isArray(data) ? data : [data];
                const out = items.flatMap(x => x?.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
                if (!out) throw new Error('Không nhận được bản dịch.');
                onChunk(out);
                return out;
            }

            const reader = res.body.getReader(), dec = new TextDecoder();
            let buf = '', full = '';
            while (true) {
                const { value, done } = await reader.read();
                buf += value ? dec.decode(value, { stream: !done }) : (done ? dec.decode() : '');
                const lines = buf.split(/\r?\n/);
                buf = done ? '' : lines.pop();
                for (const line of lines) {
                    if (!line.startsWith('data:')) continue;
                    const raw = line.slice(5).trim();
                    if (!raw || raw === '[DONE]') continue;
                    try {
                        const chunk = JSON.parse(raw);
                        const piece = (chunk.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
                        if (piece) { full += piece; onChunk(full); }
                    } catch (_) {}
                }
                if (done) break;
            }
            const out = full.trim();
            if (!out) throw new Error('Không nhận được bản dịch.');
            onChunk(out);
            return out;
        } catch (e) {
            if (e.name === 'AbortError' && !signal.aborted) throw new Error('Quá 25 giây không có phản hồi.');
            if (e.name === 'TypeError') throw new Error('Không kết nối được. Kiểm tra mạng hoặc địa chỉ máy chủ.');
            throw e;
        } finally { clearTimeout(limit); signal.removeEventListener('abort', stop); }
    }

    async function translate(dir) {
        const toVi = dir === 'ja2vi';
        const srcEl = $(toVi ? 't_ja' : 't_vi'), dstEl = $(toVi ? 't_vi' : 't_ja');
        const src = srcEl.value.trim();
        if (!src) return status(toVi ? 'Khung Tiếng Nhật đang trống.' : 'Khung Tiếng Việt đang trống.');

        if (current && (current.dir !== dir || current.src !== src)) commit();
        dirty = null;
        lastEdited = toVi ? 'ja' : 'vi';
        updateDirHint();

        ctrl?.abort();
        const mine = ctrl = new AbortController();
        const t0 = performance.now();
        status(toVi ? 'Đang dịch Nhật → Việt…' : 'Đang dịch Việt → Nhật…');

        try {
            const base = {
                systemInstruction: { parts: [{ text: prompt(toVi) }] },
                contents: [{ role: 'user', parts: [{ text: src }] }]
            };
            const chosen = $('t_model').value;
            const fallback = chosen === 'gemini-3.5-flash-lite' ? 'gemini-3.6-flash' : 'gemini-3.5-flash-lite';
            const models = [...new Set([chosen, fallback])];

            for (let i = 0; i < models.length; i++) {
                try {
                    const level = /^gemini-(3\.5|3\.6)-/i.test(models[i]) ? 'minimal' : 'low';
                    const payload = /^gemini-[34]/i.test(models[i])
                        ? { ...base, generationConfig: { thinkingConfig: { thinkingLevel: level } } }
                        : base;
                    const out = await ask(models[i], JSON.stringify(payload), mine.signal, txt => {
                        if (mine === ctrl) dstEl.value = txt;
                    });
                    if (mine !== ctrl) return;
                    dstEl.value = out;
                    current = { dir, src, out };
                    const sec = ((performance.now() - t0) / 1000).toFixed(1);
                    return status(`Xong (${sec}s).`);
                } catch (e) {
                    if (mine.signal.aborted || mine !== ctrl) return;
                    status(i < models.length - 1 ? `${e.message} Đang thử model dự phòng…` : e.message);
                }
            }
        } catch (e) {
            status('Lỗi nội bộ: ' + (e.message || e));
        } finally {
            if (mine === ctrl) ctrl = null;
        }
    }

    // Nhập liệu (không tự dịch)
    $('t_ja').addEventListener('input', () => { lastEdited = 'ja'; dirty = $('t_ja').value.trim() ? 'ja' : null; updateDirHint(); });
    $('t_vi').addEventListener('input', () => { lastEdited = 'vi'; dirty = $('t_vi').value.trim() ? 'vi' : null; updateDirHint(); });

    // Dán/gõ khung Nhật rồi bấm vào khung Việt -> tự dịch Nhật → Việt (và ngược lại)
    $('t_vi').addEventListener('focus', () => { if (dirty === 'ja' && $('t_ja').value.trim()) translate('ja2vi'); });
    $('t_ja').addEventListener('focus', () => { if (dirty === 'vi' && $('t_vi').value.trim()) translate('vi2ja'); });

    // Nút mũi tên hai chiều ở giữa
    $('t_go').onclick = () => {
        const hasJa = !!$('t_ja').value.trim(), hasVi = !!$('t_vi').value.trim();
        if (lastEdited === 'ja' && hasJa) return translate('ja2vi');
        if (lastEdited === 'vi' && hasVi) return translate('vi2ja');
        if (hasJa) return translate('ja2vi');
        if (hasVi) return translate('vi2ja');
        status('Hãy nhập nội dung vào khung Tiếng Nhật hoặc Tiếng Việt.');
    };

    // Phím tắt Ctrl+Enter
    $('t_ja').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); translate('ja2vi'); } });
    $('t_vi').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); translate('vi2ja'); } });

    // Nút Sao chép / Xóa cho từng khung
    const copyBox = async id => { try { await navigator.clipboard.writeText($(id).value); status('Đã sao chép.'); } catch (_) { status('Không sao chép được, hãy bôi đen rồi Ctrl C.'); } };
    $('t_copy_ja').onclick = () => copyBox('t_ja');
    $('t_copy_vi').onclick = () => copyBox('t_vi');
    $('t_clear_ja').onclick = () => { ctrl?.abort(); ctrl = null; $('t_ja').value = ''; dirty = null; status(''); $('t_ja').focus(); updateDirHint(); };
    $('t_clear_vi').onclick = () => { ctrl?.abort(); ctrl = null; $('t_vi').value = ''; dirty = null; status(''); $('t_vi').focus(); updateDirHint(); };
    $('t_new').onclick = () => { ctrl?.abort(); ctrl = null; current = null; dirty = null; history = []; save('se_tr_history', history); $('t_ja').value = $('t_vi').value = ''; status(''); render(); updateDirHint(); };

    $('t_learn').onclick = () => {
        if (!current) return status('Hãy dịch một câu rồi sửa bản dịch trước.');
        const out = $(current.dir === 'ja2vi' ? 't_vi' : 't_ja').value.trim();
        if (!out) return status('Bản dịch đang trống.');
        current.out = out; dirty = null;
        examples = [...examples.filter(x => x.src !== current.src), { src: current.src, out }].slice(-40);
        save('se_tr_examples', examples); render(); status('Đã lưu mẫu.');
    };

    // Chuyển tab
    tabBtn.onclick = () => {
        const prev = SuiteCoordinator.activeTool;
        SuiteCoordinator.lifecycle[prev]?.onDeactivate();
        SuiteCoordinator.activeTool = 'translate';
        document.querySelectorAll('section[data-isolated-module]').forEach(s => { s.classList.toggle('hidden', s !== view); s.classList.toggle('flex', s === view); });
        shell.querySelectorAll('.tool-switch-btn').forEach(b => { b.dataset.active = String(b === tabBtn); b.setAttribute('aria-selected', String(b === tabBtn)); });
        $('t_ja').focus();
    };
    shell.querySelectorAll('.tool-switch-btn').forEach(b => { if (b !== tabBtn) b.addEventListener('click', () => {
        view.classList.add('hidden'); view.classList.remove('flex'); tabBtn.dataset.active = 'false'; tabBtn.setAttribute('aria-selected', 'false');
    }); });
    updateDirHint();
    render();
})();
