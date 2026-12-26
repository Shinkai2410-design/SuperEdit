// SUPEREDIT — Tab Dịch thuật Nhật ⇄ Việt & Hỏi đáp Cấp nước (file độc lập, không sửa mã các tab khác)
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
          <h1 id="t_title" class="text-sm font-bold text-white">Dịch thuật công sở Nhật ⇄ Việt</h1>
          <div class="flex flex-wrap items-center gap-2">
            <label class="flex items-center gap-1.5 text-xs text-zinc-200 cursor-pointer select-none px-2.5 py-1.5 rounded-lg bg-white/[0.07] border border-white/15" title="Bật bộ từ vựng thi công ống nước, nhập liệu và địa danh Tokyo">
              <input type="checkbox" id="t_domain" class="accent-red-500 cursor-pointer">
              <span>Cấp nước Tokyo</span>
            </label>
            <select id="t_tone" aria-label="Văn phong" class="cinema-input rounded-lg px-2 py-1.5 text-xs">
              <option value="công việc công trình cấp nước, lắp đặt/tháo dỡ ống và nhập liệu, dùng đúng thuật ngữ chuyên ngành, ngắn gọn rõ ràng">Công trình cấp nước</option>
              <option value="nội bộ công ty, lịch sự vừa phải (です・ます)">Nội bộ công ty</option>
              <option value="gửi khách hàng / đối tác / Cục Cấp nước, kính ngữ thương mại (尊敬語・謙譲語)">Khách hàng, đối tác</option>
              <option value="tin nhắn chat công việc, ngắn gọn, vẫn lịch sự">Chat công việc</option>
            </select>
            <button type="button" id="t_new" class="${btn}">Cuộc trò chuyện mới</button>
            <button type="button" id="t_qa" class="${btn}" aria-pressed="false">Hỏi đáp</button>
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
          <textarea id="t_notes" rows="3" class="${area} mt-2 text-xs" aria-label="Ghi nhớ" placeholder="Ghi nhớ riêng của bạn: tên công ty, tên người và cách xưng hô, quy ước riêng. VD: 佐藤部長 = trưởng phòng Sato; giữ từ shokan/honkan trong ngoặc"></textarea>
          <p id="t_count" class="text-[11px] text-zinc-400 mt-1"></p>
        </details>
      </div>

      <div class="grid md:grid-cols-[1fr_auto_1fr] gap-3 items-stretch">
        <div class="${card}">
          <span id="t_lbl_left" class="text-xs font-bold text-zinc-200">Tiếng Nhật</span>
          <textarea id="t_ja" rows="12" class="${area}" aria-label="Khung nhập bên trái" placeholder="Dán hoặc gõ tiếng Nhật, rồi bấm sang khung Tiếng Việt hoặc bấm nút ⇄…"></textarea>
          <div class="flex gap-2">
            <button type="button" id="t_copy_ja" class="${btn}">Sao chép</button>
            <button type="button" id="t_clear_ja" class="${btn}">Xóa</button>
          </div>
        </div>

        <div class="flex md:flex-col items-center justify-center gap-1.5 py-1">
          <button type="button" id="t_go" title="Dịch hai chiều Nhật ⇄ Việt" aria-label="Thực hiện dịch hoặc gửi câu hỏi" class="btn-netflix w-12 h-12 rounded-xl flex items-center justify-center text-xl font-bold cursor-pointer select-none shadow-lg">⇄</button>
          <span id="t_dir" class="text-[11px] text-zinc-400 whitespace-nowrap">Nhật → Việt</span>
        </div>

        <div class="${card}">
          <span id="t_lbl_right" class="text-xs font-bold text-zinc-200">Tiếng Việt</span>
          <textarea id="t_vi" rows="12" class="${area}" aria-label="Khung bên phải" placeholder="Gõ tiếng Việt rồi bấm nút ⇄ để dịch sang tiếng Nhật…"></textarea>
          <div id="t_sources" class="hidden flex-wrap gap-1.5 pt-1"></div>
          <div class="flex gap-2">
            <button type="button" id="t_copy_vi" class="${btn}">Sao chép</button>
            <button type="button" id="t_clear_vi" class="${btn}">Xóa</button>
          </div>
        </div>
      </div>

      <div class="${card} !flex-row flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="t_learn" class="${btn}">Lưu bản sửa làm mẫu</button>
          <label id="t_web_wrap" class="hidden items-center gap-1.5 text-xs text-zinc-200 cursor-pointer select-none px-2.5 py-1.5 rounded-lg bg-white/[0.07] border border-white/15" title="Google chỉ mở tìm kiếm trực tiếp trên Gemini 3 cho API key trả phí (Paid Tier)">
            <input type="checkbox" id="t_web" class="accent-red-500 cursor-pointer">
            <span>Tìm Google (cần key trả phí)</span>
          </label>
          <span class="text-[11px] text-zinc-400 hidden sm:inline">Mẹo: Ctrl + Enter để gửi nhanh</span>
        </div>
        <span id="t_status" role="status" class="text-xs text-zinc-300"></span>
      </div>

      <details id="t_refs" class="hidden ${card}">
        <summary class="text-xs font-bold text-zinc-200 cursor-pointer">Nguồn web uy tín chuyên ngành cấp nước Nhật Bản (AI ưu tiên tham khảo)</summary>
        <div id="t_refs_list" class="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-2"></div>
      </details>

      <div class="${card}"><span id="t_hist_title" class="text-xs font-bold text-zinc-200">Ngữ cảnh đang nhớ</span><div id="t_hist" class="flex flex-col gap-2 max-h-56 overflow-y-auto"></div></div>
    </main>`;
    document.getElementById('view-svg').after(view);
    const $ = id => view.querySelector('#' + id);

    // Danh sách web uy tín chuyên ngành cấp nước Nhật Bản
    const TRUSTED_SITES = [
        { name: '東京都水道局 (Cục Cấp nước Tokyo)', url: 'https://www.waterworks.metro.tokyo.lg.jp/', desc: 'Tiêu chuẩn thi công, bản vẽ chuẩn, vật tư & quy định Tokyo' },
        { name: '日本ダクタイル鉄管協会 (JDPA)', url: 'https://www.jdpa.gr.jp/', desc: 'Cẩm nang thiết kế, lắp đặt ống GX/NS/K/T & FAQ thi công' },
        { name: '日本水道協会 (JWWA)', url: 'https://www.jwwa.or.jp/', desc: 'Tiêu chuẩn JWWA, quy trình kiểm định ống, van & thiết bị' },
        { name: '水道技術研究センター (JWRC)', url: 'https://www.jwrc-net.or.jp/', desc: 'Nghiên cứu kỹ thuật, quản lý đường ống & dữ liệu cấp nước' },
        { name: '国土交通省 上下水道 (MLIT)', url: 'https://www.mlit.go.jp/', desc: 'Luật Cấp nước, tiêu chuẩn kỹ thuật hạ tầng quốc gia' },
        { name: '日本水道鋼管協会 (WSP)', url: 'https://wsp.gr.jp/', desc: 'Kỹ thuật thiết kế & thi công ống thép cấp nước (SP)' },
        { name: 'POLITEC (Ống nhựa PE cấp nước)', url: 'https://www.politec.gr.jp/', desc: 'Tài liệu thiết kế, hàn nhiệt & thi công ống HPPE' },
        { name: 'PPFA (Ống & phụ kiện PVC)', url: 'https://www.ppfa.gr.jp/', desc: 'Tài liệu kỹ thuật ống nhựa VP/HIVP & độ bền' },
        { name: 'クボタ ダクタイル鉄管 (Kubota)', url: 'https://www.kubota.co.jp/product/ironpipe/', desc: 'Catalog, tài liệu kỹ thuật & FAQ ống GENEX (GX), NS, van' },
        { name: '栗本鐵工所 (Kurimoto)', url: 'https://corp.kurimoto.co.jp/', desc: 'Ống gang dẻo, van, giải pháp cải tạo đường ống' },
        { name: 'コスモ工機 (Cosmo Koki)', url: 'https://www.cosmo-koki.co.jp/', desc: 'Thi công không cắt nước (不断水工法), khớp nối & sửa rò rỉ' }
    ];

    $('t_refs_list').replaceChildren(...TRUSTED_SITES.map(s => {
        const a = document.createElement('a');
        a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.className = 'cinema-subcard rounded-lg p-2 text-xs hover:bg-white/[0.12] transition flex flex-col gap-0.5';
        const t = document.createElement('span'); t.className = 'font-semibold text-amber-200'; t.textContent = s.name;
        const d = document.createElement('span'); d.className = 'text-[11px] text-zinc-400'; d.textContent = s.desc;
        a.append(t, d); return a;
    }));

    // Bộ kiến thức & từ điển chuyên ngành cấp nước + nhập liệu + địa danh Tokyo
    const WATERWORKS_TOKYO_KB = `Chuyên ngành: Công trình hệ thống ống cấp nước tại Tokyo (東京都水道局 — thay thế, lắp đặt, tháo dỡ ống shokan/honkan và nhập liệu hồ sơ/bản đồ).
Thuật ngữ ống & thi công:
- 配水小管/小管 (shokan)=ống phân phối nhỏ (φ50~300mm); 配水本管/本管 (honkan)=ống cấp nước chính (≥φ400mm); 給水管=ống cấp nước vào hộ/nhà; 新設管=ống lắp mới; 既設管=ống hiện hữu; 廃止管=ống ngừng dùng; 残置管=ống bỏ lại dưới đất (モルタル充填=bơm lấp vữa).
- 撤去 (tekkyo)=tháo dỡ/nhổ bỏ ống cũ; 布設 (fusetsu)=lắp đặt/rải đặt ống mới; 布設替/布設替え (fusetsugae)=thay thế ống (tháo cũ lắp mới); 更新 (koushin)=thay mới/cải tạo; 仮設/仮設配管 (kasetsu)=ống tạm; 切替 (kirikae)=đấu nối chuyển sang ống mới; 連絡工=đấu nối liên kết; 不断水工法/不断水穿孔/不断水分岐 (fudansui)=thi công/khoan/tách nhánh không cắt nước; 断水 (dansui)=cắt nước; 濁水=nước đục; 洗管=súc rửa ống; 水圧試験=thử áp.
- Loại ống & phụ kiện: ダクタイル鋳鉄管(DIP/GX形/NS形/K形/A形/T形)=ống gang dẻo; ステンレス鋼管(SUS)=ống inox; 波状ステンレス管=ống inox gợn sóng; 鋼管(SP)=ống thép; 塩ビ管(VP/HIVP)=ống nhựa PVC; ポリエチレン管(PE/HPPE)=ống nhựa PE; 鋳鉄管(CIP)=ống gang cũ; 石綿管(ACP)=ống xi măng amiăng; 制水弁/仕切弁=van chặn; ソフトシール弁=van cổng gioăng mềm; 消火栓=trụ/họng cứu hỏa; 空気弁=van xả khí; 排水栓=van xả cặn; サドル付分水栓/分水栓=đai khởi thủy; 止水栓=van khóa; 割T字管=tê kẹp; 異形管=phụ kiện ống (曲管=cút/co, T字管=tê, 片落管=côn thu, 栓=nắp bịt); 継手=khớp nối; 量水器/メータ=đồng hồ nước; 弁筐=hộp van.
- Hiện trường: 掘削=đào đất; 試掘=đào thăm dò; 埋戻し=lấp đất; 仮復旧/本復旧=hoàn trả mặt đường tạm/chính thức; 舗装=thảm nhựa/mặt đường; 土留め/矢板=chống vách/cừ; 覆工板=tấm thép che hố; 埋設物=công trình ngầm; 土被り=độ sâu chôn ống; オフセット=khoảng cách định vị (offset); 地先=đoạn đường trước địa chỉ; 交通誘導員=người điều tiết giao thông; 道路占用/道路使用許可=giấy phép chiếm dụng/sử dụng đường bộ.
Nhập liệu & hồ sơ:
- データ入力/入力=nhập liệu; 配水管台帳/給水台帳/台帳入力 (daicho)=nhập sổ quản lý đường ống; マッピング/GIS入力=nhập dữ liệu bản đồ đường ống (GIS/Mapping); 竣工図 (shunkozu)=bản vẽ hoàn công; 配管図=sơ đồ đường ống; 平面図=bản vẽ mặt bằng; 縦断図=trắc dọc; 施工図=bản vẽ thi công; 出来形=khối lượng/kích thước hoàn công; 工事写真/黒板=ảnh công trình/bảng đen; 属性入力=nhập thuộc tính; 路線番号=mã tuyến; 口径(φ)=đường kính ống; 延長(L)=chiều dài; 布設年度=năm lắp đặt; 照合/検図/修正=đối chiếu/kiểm tra bản vẽ/chỉnh sửa; 東京都水道局/支所/配水課/給水課=Cục Cấp nước Tokyo/chi nhánh/phòng phân phối/phòng cấp nước.
- Nếu đầu vào tiếng Việt trộn Romaji (shokan, honkan, tekkyo, fusetsugae, koushin, kasetsu, dansui, fudansui, daicho, shunkozu...) thì chuyển sang đúng Kanji tương ứng khi dịch sang Nhật.
QUY TẮC ĐỊA DANH & ĐƯỜNG TOKYO (BẮT BUỘC):
- TUYỆT ĐỐI KHÔNG dịch nghĩa đen tên địa danh, quận, ga, tuyến đường Nhật Bản. Giữ nguyên tên Romaji khi dịch sang Việt và dùng đúng Kanji khi dịch sang Nhật.
- 23 quận Tokyo: 千代田区 Chiyoda, 中央区 Chuo, 港区 Minato, 新宿区 Shinjuku, 文京区 Bunkyo, 台東区 Taito, 墨田区 Sumida, 江東区 Koto, 品川区 Shinagawa, 目黒区 Meguro, 大田区 Ota, 世田谷区 Setagaya, 渋谷区 Shibuya, 中野区 Nakano, 杉並区 Suginami, 豊島区 Toshima, 北区 Kita, 荒川区 Arakawa, 板橋区 Itabashi, 練馬区 Nerima, 足立区 Adachi, 葛飾区 Katsushika, 江戸川区 Edogawa (dịch "quận Chuo", "quận Kita"... không dịch nghĩa đen).
- Địa danh dễ bị dịch sai (PHẢI giữ nguyên): 日本橋=Nihonbashi (CẤM dịch "Cây cầu Nhật Bản"), 水道橋=Suidobashi (CẤM dịch "Cầu cấp nước"), 新橋=Shinbashi, 京橋=Kyobashi, 飯田橋=Iidabashi, 大手町=Otemachi, 丸の内=Marunouchi, 八重洲=Yaesu, 銀座=Ginza, 築地=Tsukiji, 月島=Tsukishima, 勝どき=Kachidoki, 豊洲=Toyosu, 秋葉原=Akihabara, 神田=Kanda, 御茶ノ水=Ochanomizu, 市ヶ谷=Ichigaya, 四ツ谷=Yotsuya, 五反田=Gotanda, 大崎=Osaki, 虎ノ門=Toranomon, 六本木=Roppongi, 赤坂=Akasaka, 青山=Aoyama, 浜松町=Hamamatsucho, 田町=Tamachi, 芝浦=Shibaura, 上野=Ueno, 浅草=Asakusa, 錦糸町=Kinshicho, 門前仲町=Monzen-Nakacho, 木場=Kiba, 亀戸=Kameido, 両国=Ryogoku, 池袋=Ikebukuro, 高田馬場=Takadanobaba, 大塚=Otsuka, 巣鴨=Sugamo, 王子=Oji, 赤羽=Akabane, 北千住=Kita-Senju, 蒲田=Kamata, 二子玉川=Futako-Tamagawa, 三軒茶屋=Sangenjaya, 吉祥寺=Kichijoji.
- Tuyến đường lớn Tokyo (giữ tên riêng + dịch 通り=đường, 街道=tuyến đường/quốc lộ, 国道=Quốc lộ, 都道=đường tỉnh/TP Tokyo): 環七通り(Kannana/Vành đai 7), 環八通り(Kanpachi/Vành đai 8), 環二・環三通り(Kanni/Kansan), 明治通り(Meiji), 山手通り(Yamate), 昭和通り(Showa), 中央通り(Chuo), 晴海通り(Harumi), 永代通り(Eitai), 靖国通り(Yasukuni), 新宿通り(Shinjuku), 青山通り(Aoyama), 桜田通り(Sakurada), 外堀通り(Sotobori), 内堀通り(Uchibori), 海岸通り(Kaigan), 第一京浜(Daiichi Keihin/QL15), 第二京浜(Daini Keihin/QL1), 甲州街道(Koshu Kaido/QL20), 青梅街道(Ome Kaido), 玉川通り(Tamagawa/QL246), 目黒通り(Meguro), 駒沢通り(Komazawa), 井の頭通り(Inokashira), 早稲田通り(Waseda), 目白通り(Mejiro), 春日通り(Kasuga), 清澄通り(Kiyosumi), 三ツ目通り(Mitsume), 四ツ目通り(Yotsume), 蔵前橋通り(Kuramaebashi), 水戸街道(Mito Kaido/QL6), 京葉道路(Keiyo/QL14), 日光街道(Nikko Kaido/QL4), 中山道(Nakasendo/QL17), 川越街道(Kawagoe Kaido/QL254), 首都高(Cao tốc Shuto).
- Địa chỉ ○丁目○番○号 giữ dạng "1-chome" hoặc "1-2-3" (VD: 中央区日本橋1丁目地先 = đoạn đường trước Nihonbashi 1-chome, quận Chuo).`;

    let history = load('se_tr_history', []), qaHistory = load('se_tr_qa_history', []), examples = load('se_tr_examples', []);
    if (!Array.isArray(history)) history = [];
    if (!Array.isArray(qaHistory)) qaHistory = [];
    if (!Array.isArray(examples)) examples = [];

    let mode = 'tr', current = null, ctrl = null, lastEdited = 'ja', dirty = null, workerNoStream = false;
    const drafts = { tr: { ja: '', vi: '' }, qa: { q: '', a: '', sources: [] } };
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
    $('t_domain').checked = load('se_tr_domain', true);
    $('t_web').checked = load('se_tr_web_v2', false); // Tắt mặc định để tránh lỗi 429 trên key miễn phí
    $('t_notes').value = load('se_tr_notes', '');
    const savedTone = load('se_tr_tone', '');
    if ([...$('t_tone').options].some(o => o.value === savedTone)) $('t_tone').value = savedTone;
    $('t_model').addEventListener('change', e => save('se_tr_model_v2', e.target.value.trim()));
    $('t_domain').addEventListener('change', e => save('se_tr_domain', e.target.checked));
    $('t_web').addEventListener('change', e => save('se_tr_web_v2', e.target.checked));
    ['notes', 'tone'].forEach(k => $('t_' + k).addEventListener('change', e => save('se_tr_' + k, e.target.value.trim())));

    function renderSources(list) {
        const box = $('t_sources');
        const valid = (list || []).filter(s => s && /^https?:\/\//i.test(s.uri));
        if (!valid.length || mode !== 'qa') { box.classList.add('hidden'); box.classList.remove('flex'); box.replaceChildren(); return; }
        box.classList.remove('hidden'); box.classList.add('flex');
        const lbl = document.createElement('span'); lbl.className = 'text-[11px] text-zinc-400 self-center'; lbl.textContent = 'Nguồn tham khảo:';
        box.replaceChildren(lbl, ...valid.slice(0, 6).map(s => {
            const a = document.createElement('a');
            a.href = s.uri; a.target = '_blank'; a.rel = 'noopener noreferrer';
            a.className = 'text-[11px] text-amber-200 bg-white/[0.08] hover:bg-white/[0.16] border border-white/15 px-2 py-0.5 rounded-md truncate max-w-[220px]';
            a.textContent = s.title || s.uri;
            a.title = s.title ? `${s.title} (${s.uri})` : s.uri;
            return a;
        }));
    }

    function updateDirHint() {
        if (mode === 'qa') { $('t_dir').textContent = 'Gửi câu hỏi'; return; }
        const hasJa = !!$('t_ja').value.trim(), hasVi = !!$('t_vi').value.trim();
        const dir = (lastEdited === 'ja' && hasJa) || (hasJa && !hasVi) ? 'ja2vi'
            : (lastEdited === 'vi' && hasVi) || (hasVi && !hasJa) ? 'vi2ja'
            : (lastEdited === 'vi' ? 'vi2ja' : 'ja2vi');
        $('t_dir').textContent = dir === 'ja2vi' ? 'Nhật → Việt' : 'Việt → Nhật';
    }

    function setMode(next) {
        if (next === mode) return;
        ctrl?.abort(); ctrl = null; status('');
        if (mode === 'tr') drafts.tr = { ja: $('t_ja').value, vi: $('t_vi').value };
        else drafts.qa = { q: $('t_ja').value, a: $('t_vi').value, sources: drafts.qa.sources };

        mode = next;
        const isQA = mode === 'qa';
        $('t_qa').setAttribute('aria-pressed', String(isQA));
        $('t_qa').textContent = isQA ? '← Về Dịch thuật' : 'Hỏi đáp';
        $('t_qa').className = isQA ? 'btn-netflix text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer' : btn;

        $('t_title').textContent = isQA ? 'Hỏi đáp chuyên ngành cấp nước (Nhật Bản / Tokyo)' : 'Dịch thuật công sở Nhật ⇄ Việt';
        $('t_lbl_left').textContent = isQA ? 'Câu hỏi' : 'Tiếng Nhật';
        $('t_lbl_right').textContent = isQA ? 'Câu trả lời' : 'Tiếng Việt';
        $('t_ja').placeholder = isQA ? '' : 'Dán hoặc gõ tiếng Nhật, rồi bấm sang khung Tiếng Việt hoặc bấm nút ⇄…';
        $('t_vi').placeholder = isQA ? '' : 'Gõ tiếng Việt rồi bấm nút ⇄ để dịch sang tiếng Nhật…';
        $('t_go').textContent = isQA ? '➤' : '⇄';
        $('t_go').title = isQA ? 'Gửi câu hỏi cho AI (Ctrl + Enter)' : 'Dịch hai chiều Nhật ⇄ Việt';

        $('t_tone').classList.toggle('hidden', isQA);
        $('t_learn').classList.toggle('hidden', isQA);
        $('t_web_wrap').classList.toggle('hidden', !isQA);
        $('t_web_wrap').classList.toggle('flex', isQA);
        $('t_refs').classList.toggle('hidden', !isQA);
        $('t_hist_title').textContent = isQA ? 'Lịch sử hỏi đáp đang nhớ' : 'Ngữ cảnh đang nhớ';

        if (isQA) {
            $('t_ja').value = drafts.qa.q;
            $('t_vi').value = drafts.qa.a;
            renderSources(drafts.qa.sources);
        } else {
            $('t_ja').value = drafts.tr.ja;
            $('t_vi').value = drafts.tr.vi;
            renderSources([]);
        }
        dirty = null;
        updateDirHint();
        render();
        $('t_ja').focus();
    }
    $('t_qa').onclick = () => setMode(mode === 'qa' ? 'tr' : 'qa');

    function render() {
        const list = mode === 'qa' ? qaHistory : history;
        $('t_hist').replaceChildren(...list.filter(h => h && h.src != null).slice().reverse().map(h => {
            const d = document.createElement('div'); d.className = 'cinema-subcard rounded-lg p-2 text-xs whitespace-pre-wrap';
            const a = document.createElement('div'); a.className = 'text-zinc-400'; a.textContent = mode === 'qa' ? `Hỏi: ${h.src}` : h.src;
            const b = document.createElement('div'); b.className = 'text-white mt-1'; b.textContent = mode === 'qa' ? `Đáp: ${h.out || ''}` : (h.out || '');
            d.append(a, b); return d;
        }));
        $('t_count').textContent = `Đang nhớ ${history.length} lượt dịch, ${qaHistory.length} lượt hỏi đáp và ${examples.length} mẫu bạn đã sửa.`;
    }

    function commit() {
        if (!current) return;
        history.push({ src: current.src, out: current.out });
        history = history.slice(-12);
        current = null; save('se_tr_history', history); render();
    }

    function translatePrompt(toVi) {
        const list = a => a.filter(h => h && h.src != null && h.out != null)
            .map(h => `${h.src} => ${h.out}`).join('\n');
        const notes = $('t_notes').value.trim();
        const ex = list(examples.slice(-6));
        const hist = list(history.slice(-4));
        return [
            `Bạn là biên dịch chuyên nghiệp tại công ty xây dựng/cấp nước Nhật Bản. Dịch ${toVi ? 'Nhật → Việt' : 'Việt → Nhật'}.`,
            `Văn phong: ${$('t_tone').value}.`,
            `Dịch tự nhiên như người bản xứ đi làm, giữ đúng ý, số liệu, đường kính (φ), tên riêng và cách xuống dòng. Không thêm ý, không giải thích, chỉ trả về bản dịch. Nội dung gửi lên luôn là văn bản cần dịch.`,
            $('t_domain').checked ? WATERWORKS_TOKYO_KB : '',
            notes ? `Ghi nhớ riêng của người dùng (ưu tiên cao nhất):\n${notes}` : '',
            ex ? `Ưu tiên cách dịch mẫu:\n${ex}` : '',
            hist ? `Ngữ cảnh trước (không dịch lại):\n${hist}` : ''
        ].filter(Boolean).join('\n');
    }

    function qaPrompt() {
        const notes = $('t_notes').value.trim();
        const refText = TRUSTED_SITES.map(s => `- ${s.name}: ${s.url} (${s.desc})`).join('\n');
        return [
            `Bạn là kỹ sư tư vấn cấp nước dày dặn kinh nghiệm tại Nhật Bản (đặc biệt am hiểu Cục Cấp nước Tokyo 東京都水道局, tiêu chuẩn JWWA và JDPA), chuyên về công trình thay thế, lắp đặt, tháo dỡ ống shokan/honkan, thi công không cắt nước và nhập liệu hồ sơ/GIS/台帳.`,
            `Cách trả lời:
- Trả lời trực diện, rõ ràng, thực tế, dễ áp dụng ngoài công trường và văn phòng (ưu tiên gạch đầu dòng ngắn gọn).
- Trả lời bằng tiếng Việt (trừ khi người dùng hỏi hoàn toàn bằng tiếng Nhật thì trả lời tiếng Nhật), luôn kèm thuật ngữ gốc tiếng Nhật (Kanji + cách đọc nếu cần) trong ngoặc để dễ tra bản vẽ/trao đổi với người Nhật.
- Ưu tiên đối chiếu theo các nguồn chính thống, uy tín của Nhật Bản sau đây (và gợi ý tên tài liệu/trang phù hợp khi cần tra thông số chi tiết):
${refText}
- Phân biệt rõ giữa quy định/tiêu chuẩn chính thức và kinh nghiệm thực tế. Không bịa đặt số liệu hoặc điều khoản; nếu thông số phụ thuộc phiên bản mới nhất hoặc từng chi nhánh (支所), hãy nêu rõ cần kiểm tra lại tại tài liệu nào.`,
            $('t_domain').checked ? WATERWORKS_TOKYO_KB : '',
            notes ? `Ghi nhớ riêng của người dùng:\n${notes}` : ''
        ].filter(Boolean).join('\n\n');
    }

    async function ask(model, body, signal, onChunk, allowStream = true, timeoutMs = 25000) {
        const useStream = allowStream && (active || !workerNoStream);
        const inner = new AbortController(), stop = () => inner.abort();
        signal.addEventListener('abort', stop);
        const limit = setTimeout(stop, timeoutMs);
        const sources = new Map();
        const collectSources = cand => {
            for (const c of cand?.groundingMetadata?.groundingChunks || []) {
                if (c?.web?.uri) sources.set(c.web.uri, c.web.title || c.web.uri);
            }
        };
        try {
            const headers = { 'Content-Type': 'application/json' };
            if (active) headers['x-goog-api-key'] = active;
            const endpoint = useStream ? ':streamGenerateContent?alt=sse' : ':generateContent';
            const base = active ? 'https://generativelanguage.googleapis.com' : WORKER;
            const res = await fetch(`${base}/v1beta/models/${encodeURIComponent(model)}${endpoint}`, { method: 'POST', signal: inner.signal, headers, body });

            if (!res.ok) {
                if (useStream && !active && [400, 403, 404, 405].includes(res.status)) {
                    workerNoStream = true;
                    clearTimeout(limit); signal.removeEventListener('abort', stop);
                    return ask(model, body, signal, onChunk, false, timeoutMs);
                }
                let data; try { data = await res.json(); } catch (_) {}
                const err = new Error(res.status === 429 ? 'Hết lượt miễn phí tạm thời, chờ một lát rồi thử lại.' : `Lỗi ${res.status}: ${data?.error?.message || 'không rõ'}`);
                err.status = res.status;
                throw err;
            }

            const ct = res.headers.get('content-type') || '';
            if (!useStream || !res.body || !ct.includes('text/event-stream')) {
                let data; try { data = await res.json(); } catch (_) { throw new Error(active ? 'Google trả về dữ liệu lạ.' : 'Máy chủ mặc định chưa được cài mã chuyển tiếp.'); }
                const items = Array.isArray(data) ? data : [data];
                items.forEach(x => collectSources(x?.candidates?.[0]));
                const out = items.flatMap(x => x?.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
                if (!out) throw new Error('Không nhận được phản hồi.');
                onChunk(out);
                return { out, sources: [...sources.entries()].map(([uri, title]) => ({ uri, title })) };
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
                        const cand = chunk.candidates?.[0];
                        collectSources(cand);
                        const piece = (cand?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
                        if (piece) { full += piece; onChunk(full); }
                    } catch (_) {}
                }
                if (done) break;
            }
            const out = full.trim();
            if (!out) throw new Error('Không nhận được phản hồi.');
            onChunk(out);
            return { out, sources: [...sources.entries()].map(([uri, title]) => ({ uri, title })) };
        } catch (e) {
            if (e.name === 'AbortError' && !signal.aborted) throw new Error(`Quá ${Math.round(timeoutMs / 1000)} giây không có phản hồi.`);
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
                systemInstruction: { parts: [{ text: translatePrompt(toVi) }] },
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
                    const { out } = await ask(models[i], JSON.stringify(payload), mine.signal, txt => {
                        if (mine === ctrl) dstEl.value = txt;
                    }, true, 25000);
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

    async function askQA() {
        const q = $('t_ja').value.trim();
        if (!q) return status('Hãy nhập câu hỏi vào khung bên trái.');

        ctrl?.abort();
        const mine = ctrl = new AbortController();
        const t0 = performance.now();
        const useSearch = $('t_web').checked;
        const hasUrl = /https?:\/\//i.test(q);
        renderSources([]);
        status(useSearch ? 'Đang tìm Google & trả lời…' : (hasUrl ? 'Đang đọc link & trả lời…' : 'Đang trả lời…'));

        try {
            const base = {
                systemInstruction: { parts: [{ text: qaPrompt() }] },
                contents: [
                    ...qaHistory.slice(-4).flatMap(h => [
                        { role: 'user', parts: [{ text: h.src }] },
                        { role: 'model', parts: [{ text: h.out }] }
                    ]),
                    { role: 'user', parts: [{ text: q }] }
                ]
            };
            const chosen = $('t_model').value;
            const fallback = chosen === 'gemini-3.5-flash-lite' ? 'gemini-3.6-flash' : 'gemini-3.5-flash-lite';
            const models = [...new Set([chosen, fallback])];

            for (let i = 0; i < models.length; i++) {
                try {
                    const payload = { ...base };
                    if (/^gemini-[34]/i.test(models[i])) {
                        payload.generationConfig = { thinkingConfig: { thinkingLevel: 'low' } };
                    }
                    const tools = [];
                    if (useSearch) tools.push({ google_search: {} });
                    if (hasUrl) tools.push({ url_context: {} });
                    if (tools.length) payload.tools = tools;

                    const onChunk = txt => { if (mine === ctrl) $('t_vi').value = txt; };
                    let res, fellBackNoTools = false;
                    try {
                        res = await ask(models[i], JSON.stringify(payload), mine.signal, onChunk, true, 35000);
                    } catch (err) {
                        // Key miễn phí không có quota google_search (429) hoặc bị từ chối tools (400/403) -> tự thử lại không dùng tools
                        if (payload.tools && [400, 403, 429].includes(err.status) && !mine.signal.aborted && mine === ctrl) {
                            delete payload.tools;
                            fellBackNoTools = true;
                            res = await ask(models[i], JSON.stringify(payload), mine.signal, onChunk, true, 35000);
                        } else {
                            throw err;
                        }
                    }
                    if (mine !== ctrl) return;
                    $('t_vi').value = res.out;
                    drafts.qa = { q, a: res.out, sources: res.sources };
                    renderSources(res.sources);
                    qaHistory.push({ src: q, out: res.out });
                    qaHistory = qaHistory.slice(-12);
                    save('se_tr_qa_history', qaHistory);
                    render();
                    const sec = ((performance.now() - t0) / 1000).toFixed(1);
                    const note = fellBackNoTools ? ' · bỏ tìm Google (key miễn phí)' : (res.sources.length ? ` · ${res.sources.length} nguồn` : '');
                    return status(`Xong (${sec}s)${note}.`);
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
    $('t_ja').addEventListener('input', () => { if (mode === 'tr') { lastEdited = 'ja'; dirty = $('t_ja').value.trim() ? 'ja' : null; updateDirHint(); } });
    $('t_vi').addEventListener('input', () => { if (mode === 'tr') { lastEdited = 'vi'; dirty = $('t_vi').value.trim() ? 'vi' : null; updateDirHint(); } });

    // Ở chế độ Dịch: dán/gõ khung Nhật rồi bấm vào khung Việt -> tự dịch Nhật → Việt (và ngược lại)
    $('t_vi').addEventListener('focus', () => { if (mode === 'tr' && dirty === 'ja' && $('t_ja').value.trim()) translate('ja2vi'); });
    $('t_ja').addEventListener('focus', () => { if (mode === 'tr' && dirty === 'vi' && $('t_vi').value.trim()) translate('vi2ja'); });

    // Nút ở giữa (Dịch hai chiều hoặc Gửi câu hỏi)
    $('t_go').onclick = () => {
        if (mode === 'qa') return askQA();
        const hasJa = !!$('t_ja').value.trim(), hasVi = !!$('t_vi').value.trim();
        if (lastEdited === 'ja' && hasJa) return translate('ja2vi');
        if (lastEdited === 'vi' && hasVi) return translate('vi2ja');
        if (hasJa) return translate('ja2vi');
        if (hasVi) return translate('vi2ja');
        status('Hãy nhập nội dung vào khung Tiếng Nhật hoặc Tiếng Việt.');
    };

    // Phím tắt Ctrl+Enter
    $('t_ja').addEventListener('keydown', e => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            mode === 'qa' ? askQA() : translate('ja2vi');
        }
    });
    $('t_vi').addEventListener('keydown', e => {
        if (mode === 'tr' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault(); translate('vi2ja');
        }
    });

    // Nút Sao chép / Xóa / Cuộc trò chuyện mới
    const copyBox = async id => { try { await navigator.clipboard.writeText($(id).value); status('Đã sao chép.'); } catch (_) { status('Không sao chép được, hãy bôi đen rồi Ctrl C.'); } };
    $('t_copy_ja').onclick = () => copyBox('t_ja');
    $('t_copy_vi').onclick = () => copyBox('t_vi');
    $('t_clear_ja').onclick = () => { ctrl?.abort(); ctrl = null; $('t_ja').value = ''; dirty = null; status(''); $('t_ja').focus(); updateDirHint(); };
    $('t_clear_vi').onclick = () => { ctrl?.abort(); ctrl = null; $('t_vi').value = ''; dirty = null; if (mode === 'qa') { drafts.qa.sources = []; renderSources([]); } status(''); $('t_vi').focus(); updateDirHint(); };
    $('t_new').onclick = () => {
        ctrl?.abort(); ctrl = null; dirty = null; status('');
        $('t_ja').value = $('t_vi').value = '';
        if (mode === 'qa') {
            qaHistory = []; save('se_tr_qa_history', qaHistory);
            drafts.qa = { q: '', a: '', sources: [] }; renderSources([]);
        } else {
            current = null; history = []; save('se_tr_history', history);
            drafts.tr = { ja: '', vi: '' };
        }
        render(); updateDirHint(); $('t_ja').focus();
    };

    $('t_learn').onclick = () => {
        if (mode !== 'tr' || !current) return status('Hãy dịch một câu rồi sửa bản dịch trước.');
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
