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
            <select id="t_tone" aria-label="Bối cảnh giao tiếp" class="cinema-input rounded-lg px-2.5 py-1.5 text-xs">
              <option value="nội bộ công ty">Nội bộ công ty</option>
              <option value="công việc công trình cấp nước, lắp đặt/tháo dỡ ống và nhập liệu, dùng đúng thuật ngữ chuyên ngành">Công trình cấp nước</option>
              <option value="gửi khách hàng / đối tác / Cục Cấp nước">Khách hàng, đối tác</option>
              <option value="tin nhắn chat công việc, ngắn gọn">Chat công việc</option>
            </select>
            <select id="t_style" aria-label="Kiểu nói" class="cinema-input rounded-lg px-2.5 py-1.5 text-xs">
              <option value="soft">Mềm</option>
              <option value="polite">Lịch sự</option>
              <option value="formal">Trang trọng</option>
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
          <div class="flex gap-2">
            <button type="button" id="t_copy_vi" class="${btn}">Sao chép</button>
            <button type="button" id="t_clear_vi" class="${btn}">Xóa</button>
          </div>
        </div>
      </div>

      <div class="${card} !flex-row flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="t_learn" class="${btn}">Lưu bản sửa làm mẫu</button>
          <div id="t_depth_wrap" class="hidden items-center gap-2">
            <label for="t_depth" class="text-xs text-zinc-300 whitespace-nowrap">Mức độ trả lời:</label>
            <select id="t_depth" aria-label="Mức độ trả lời chuyên sâu" class="cinema-input rounded-lg px-2.5 py-1.5 text-xs">
              <option value="basic">Cơ bản</option>
              <option value="medium">Trung bình</option>
              <option value="deep">Chuyên sâu</option>
            </select>
          </div>
          <span class="text-[11px] text-zinc-400 hidden sm:inline">Mẹo: Ctrl + Enter để gửi nhanh</span>
        </div>
        <span id="t_status" role="status" class="text-xs text-zinc-300"></span>
      </div>

      <details id="t_refs" class="hidden ${card}">
        <summary class="text-xs font-bold text-zinc-200 cursor-pointer">Tài liệu & Web uy tín: Ống GX / NS / K & Hoàn trả đường Tokyo (本復旧)</summary>
        <div id="t_refs_list" class="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-2"></div>
      </details>

      <div class="${card}"><span id="t_hist_title" class="text-xs font-bold text-zinc-200">Ngữ cảnh đang nhớ</span><div id="t_hist" class="flex flex-col gap-2 max-h-56 overflow-y-auto"></div></div>
    </main>`;
    document.getElementById('view-svg').after(view);
    const $ = id => view.querySelector('#' + id);

    // Quy tắc ngầm cho Kiểu nói (không hiển thị đối tượng lên giao diện)
    const SPEECH_STYLES = {
        soft: {
            ja: 'Kiểu nói MỀM: nói chuyện với senpai thân quen trong công ty Nhật — vẫn dùng です・ます lịch sự, giữ phép trên dưới nhưng câu từ mềm mỏng, uyển chuyển, thân thiện, không cứng nhắc hay khuôn mẫu (dùng cách nói tự nhiên như 〜ですね, 〜でしょうか, 〜てもらえますか, すみません, ありがとうございます khi phù hợp).',
            vi: 'Văn phong tiếng Việt mềm mỏng, tự nhiên, lịch sự thân thiện, không cứng nhắc.'
        },
        polite: {
            ja: 'Kiểu nói LỊCH SỰ: nói chuyện với senpai ít khi trao đổi — dùng 丁寧語 (です・ます) chuẩn chỉnh, rõ ràng, giữ khoảng cách tôn trọng vừa phải, chuyên nghiệp (như お手数ですが, 〜していただけますでしょうか, よろしくお願いいたします).',
            vi: 'Văn phong tiếng Việt lịch sự, chuẩn mực công sở.'
        },
        formal: {
            ja: 'Kiểu nói TRANG TRỌNG: nói chuyện/báo cáo với cấp trên hẳn (trưởng phòng, giám đốc, lãnh đạo cấp cao) — dùng đầy đủ 敬語 (尊敬語・謙譲語), câu từ chỉn chu, khiêm nhường và trang trọng (như いたします, 拝見いたしました, ご確認のほどよろしくお願いいたします, 申し訳ございません).',
            vi: 'Văn phong tiếng Việt trang trọng, tôn kính cấp trên.'
        }
    };

    // Danh sách web uy tín chuyên sâu ống GX (80%), NS (15%), K (5%) & Hoàn trả đường Tokyo
    const TRUSTED_SITES = [
        { name: 'JDPA — Ống GX形 (Chuyên mục chính)', url: 'https://www.jdpa.gr.jp/product/p_01_01.html', desc: 'Cấu tạo khớp nối, góc uốn, khóa chống tuột & tiêu chuẩn ống GX' },
        { name: 'Kubota — Ống GENEX (GX形)', url: 'https://www.kubota.co.jp/product/ironpipe/product/gx/', desc: 'Thông số chi tiết ống GX φ75~400, gioăng, khóa & phụ kiện GX' },
        { name: 'JDPA — Kho Cẩm nang PDF & CAD (GX/NS/K)', url: 'https://www.jdpa.gr.jp/library/index.html', desc: 'Tải hướng dẫn thi công lắp đặt ống GX, NS, K và bản vẽ kỹ thuật' },
        { name: 'JDPA — Kỹ thuật & Thi công (GX/NS/K)', url: 'https://www.jdpa.gr.jp/technical/t_01.html', desc: 'Bảng kích thước, lắp đặt ライナ, cắt ống, đấu nối & FAQ thực tế' },
        { name: 'Kubota — Ống NS形', url: 'https://www.kubota.co.jp/product/ironpipe/product/ns/', desc: 'Cấu tạo khớp nối chịu địa chấn NS (ống vừa & lớn / honkan)' },
        { name: 'Kubota — Kho Catalog & Sổ tay (GX/NS/K)', url: 'https://www.kubota.co.jp/product/ironpipe/download/', desc: 'Tải catalog kỹ thuật, bảng kích thước phụ kiện & hướng dẫn lắp GX/NS/K' },
        { name: '栗本鐵工所 Kurimoto — Ống GX / NS / K', url: 'https://www.kurimoto.co.jp/products/pipe/', desc: 'Tài liệu kỹ thuật ống gang dẻo GX, NS, K và phụ kiện đường ống' },
        { name: '日本鋳鉄管 Nichu — Ống GX / NS / K', url: 'https://www.nichu.co.jp/product/ductile/', desc: 'Hãng lớn thứ 3 Nhật Bản về ống gang dẻo chịu địa chấn GX, NS, K' },
        { name: '東京都水道局 — Tiêu chuẩn thi công Tokyo', url: 'https://www.waterworks.metro.tokyo.lg.jp/business/construction/', desc: '工事標準仕様書, tiêu chuẩn ống GX/NS, thử áp & hồ sơ hoàn công Tokyo' },
        { name: '東京都建設局 — Quản lý đường & 本復旧', url: 'https://www.kensetsu.metro.tokyo.lg.jp/jigyo/road/', desc: 'Quy định chiếm dụng & hoàn trả mặt đường (都道 / 道路復旧基準)' },
        { name: '日本水道協会 (JWWA)', url: 'https://www.jwwa.or.jp/', desc: 'Tiêu chuẩn quốc gia JWWA cho ống gang dẻo, van & phụ kiện cấp nước' },
        { name: 'コスモ工機 (Cosmo Koki)', url: 'https://www.cosmo-koki.co.jp/', desc: 'Thi công không cắt nước (不断水工法), tê kẹp & khớp nối sửa chữa' }
    ];

    $('t_refs_list').replaceChildren(...TRUSTED_SITES.map(s => {
        const a = document.createElement('a');
        a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.className = 'cinema-subcard rounded-lg p-2 text-xs hover:bg-white/[0.12] transition flex flex-col gap-0.5';
        const t = document.createElement('span'); t.className = 'font-semibold text-amber-200'; t.textContent = s.name;
        const d = document.createElement('span'); d.className = 'text-[11px] text-zinc-400'; d.textContent = s.desc;
        a.append(t, d); return a;
    }));

    // Bộ kiến thức chuyên ngành cấp nước Tokyo + GX(80%)/NS(15%)/K(5%) + 本復旧 đường Tokyo (luôn bật ngầm)
    const WATERWORKS_TOKYO_KB = `Ngành: Cấp nước Tokyo (東京都水道局) — shokan/honkan, lắp đặt, thay thế, tháo dỡ, hoàn trả đường (本復旧), nhập liệu GIS/台帳. Tỷ lệ ống thực tế: GX ~80%, NS ~15%, K ~5%.
Thuật ngữ ống & thi công: 配水小管/小管(shokan)=ống nhỏ φ50-300; 配水本管/本管(honkan)=ống chính ≥φ400; 給水管=ống vào nhà; 撤去(tekkyo)=tháo dỡ; 布設=lắp đặt; 布設替(fusetsugae)=thay thế ống; 更新=thay mới; 仮設=ống tạm; 切替=chuyển nối; 連絡工=đấu nối; 不断水=không cắt nước; 断水=cắt nước; 洗管=súc rửa; 水圧試験=thử áp; 残置管=ống bỏ lại; 制水弁/仕切弁=van chặn; 消火栓=trụ cứu hỏa; 空気弁=van xả khí; 分水栓=khởi thủy; 割T字管=tê kẹp; 異形管=phụ kiện ống; 量水器=đồng hồ nước; 掘削=đào; 試掘=đào thăm dò; 埋戻し=lấp; 土被り=độ sâu chôn; 地先=đoạn đường trước địa chỉ; 台帳入力=nhập sổ ống; 竣工図=bản vẽ hoàn công; 出来形=khối lượng hoàn công.
Đặc trưng ống gang dẻo (DIP — JDPA/Kubota/Kurimoto/Nichu):
- GX形 (80%, chủ lực φ75-400): khớp nối đẩy (プッシュオン) chịu địa chấn (耐震管), 1 gioăng cao su 2 lớp (GX形ゴム輪) + vòng khóa chống tuột (ロックリング), không cần bu-lông, thi công nhanh.
- NS形 (15%, φ75-1000+, hay dùng cỡ vừa/lớn & honkan): khớp chịu địa chấn dùng ロックリング + ロックリング押え + バックアップリング + NS形ゴム輪; khi cắt ống (切管) dùng vòng hàn 溶接ビード hoặc phụ kiện EF/GF.
- K形 (5%, ống cũ/đấu nối sửa chữa): khớp cơ học (メカニカル継手) dùng 押輪(oshiwa) + K形ゴム輪 + T頭ボルト(bu-lông chữ T); KHÔNG tự chống tuột trừ khi gắn thêm 離脱防止金具.
GX形ライナ (Raina — tấm chêm lắp vào 受口 để khóa nhất thể hóa 一体化, KHÔNG phải gioăng ゴム輪; chuẩn φ / ngoài D / rộng A / giãn A-Y / thiết kế / cắm P-A):
- φ75: D=93.0, A=74mm, A-Y=29mm(0.03m), P-A=130.5mm | φ100: D=118.0, A=74mm, A-Y=29mm(0.03m), P-A=136.0mm
- φ150: D=169.0, A=99mm, A-Y=39mm(0.04m), P-A=147.0mm | φ200: D=220.0, A=99mm, A-Y=39mm(0.04m), P-A=156.0mm
- φ250: D=271.6, A=99mm, A-Y=39mm(0.04m), P-A=157.0mm (thường P-Y=196mm)
- φ300: D=322.8, A=126mm, A-Y=54mm(0.05m), P-A=172.0mm | φ350: D=374.0, A=130mm, A-Y=56mm, P-A=180.0mm | φ400: D=425.6, A=130mm, A-Y=55mm(0.06m), P-A=186.0mm
Hoàn trả mặt đường Tokyo (仮復旧=tạm As30-50; 本復旧/honfukkyuu=chính thức: カッター入れ cắt mạch -> bóc -> 転圧 lu -> 乳剤 tưới dính bám -> 舗装 thảm -> 区画線 kẻ vạch):
- 私道(watashidou/đường tư nhân, ngõ dân): thường As20~As30 (hoặc As40 / Con bê tông), móng mỏng ~100mm theo hiện trạng & thỏa thuận chủ đất.
- 区道(kudou/23 quận Tokyo): ngõ/đường dân sinh (生活道路/L交通) thường As40 hoặc As50 (密粒度As + móng RC-40 100-150mm); đường quận chính/xe buýt (幹線区道/A-B交通) thường As100 (表層50+基層50 + móng 200-350mm); vỉa hè (歩道) thường As30-40, 透水性舗装(thấm nước) hoặc gạch ILB/平板.
- 都道(todou/TP Tokyo — 東京都建設局): tuyến chính (N4-N6) thường As100 (50+50) hoặc As150 (50+50+50), hay dùng 排水性舗装/低騒音舗装(thoát nước giảm ồn), khu trung tâm có thể có 遮熱性舗装(chống nóng); thường yêu cầu 車線復旧(hoàn trả cả làn) hoặc mở rộng 影響幅(+30~50cm mỗi bên).
- 国道(kokudou/MLIT — QL1,4,6,14,15,17,20,246): kết cấu nặng nhất, thường As150~As200+ (表層+基層+As安定処理+RC-40). Lưu ý: mỗi quận có 道路占用工事復旧基準 riêng, cần đối chiếu 道路占用許可条件/舗装復旧構成図 của từng công trình.
Địa danh Tokyo (CẤM dịch nghĩa đen; giữ Romaji khi dịch Việt, viết Kanji khi dịch Nhật): 日本橋=Nihonbashi, 水道橋=Suidobashi, 新橋=Shinbashi, 京橋=Kyobashi, 飯田橋=Iidabashi, 大手町=Otemachi, 丸の内=Marunouchi, 八重洲=Yaesu, 銀座=Ginza, 築地=Tsukiji, 月島=Tsukishima, 勝どき=Kachidoki, 豊洲=Toyosu, 秋葉原=Akihabara, 神田=Kanda, 御茶ノ水=Ochanomizu, 五反田=Gotanda, 虎ノ門=Toranomon, 六本木=Roppongi, 赤坂=Akasaka, 青山=Aoyama, 浜松町=Hamamatsucho, 芝浦=Shibaura, 上野=Ueno, 浅草=Asakusa, 錦糸町=Kinshicho, 門前仲町=Monzen-Nakacho, 木場=Kiba, 亀戸=Kameido, 両国=Ryogoku, 池袋=Ikebukuro, 王子=Oji, 赤羽=Akabane, 北千住=Kita-Senju, 蒲田=Kamata, 吉祥寺=Kichijoji. 23 quận: 千代田 Chiyoda, 中央 Chuo, 港 Minato, 新宿 Shinjuku, 文京 Bunkyo, 台東 Taito, 墨田 Sumida, 江東 Koto, 品川 Shinagawa, 目黒 Meguro, 大田 Ota, 世田谷 Setagaya, 渋谷 Shibuya, 中野 Nakano, 杉並 Suginami, 豊島 Toshima, 北 Kita, 荒川 Arakawa, 板橋 Itabashi, 練馬 Nerima, 足立 Adachi, 葛飾 Katsushika, 江戸川 Edogawa. Đường: 環七 Kannana(VĐ7), 環八 Kanpachi(VĐ8), 明治 Meiji, 山手 Yamate, 昭和 Showa, 晴海 Harumi, 永代 Eitai, 靖国 Yasukuni, 外堀 Sotobori, 桜田 Sakurada, 第一/第二京浜 Daiichi/Daini Keihin, 甲州街道 Koshu Kaido, 青梅街道 Ome Kaido, 玉川通り Tamagawa, 首都高 Cao tốc Shuto.`;

    // Loại bỏ mọi dấu Markdown (** , __ , # , ` , * ) để hiển thị chữ sạch trong textarea
    const cleanPlain = t => String(t || '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/__([^_]+)__/g, '$1')
        .replace(/^\s*#{1,6}\s+/gm, '')
        .replace(/^\s*\*\s+/gm, '- ')
        .replace(/\*\*/g, '')
        .replace(/`([^`]+)`/g, '$1');

    let history = load('se_tr_history', []), qaHistory = load('se_tr_qa_history', []), examples = load('se_tr_examples', []);
    if (!Array.isArray(history)) history = [];
    if (!Array.isArray(qaHistory)) qaHistory = [];
    if (!Array.isArray(examples)) examples = [];

    let mode = 'tr', current = null, ctrl = null, lastEdited = 'ja', dirty = null, workerNoStream = false;
    const drafts = { tr: { ja: '', vi: '' }, qa: { q: '', a: '' } };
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
    const savedDepth = load('se_tr_depth', 'basic');
    $('t_depth').value = [...$('t_depth').options].some(o => o.value === savedDepth) ? savedDepth : 'basic';
    const savedTone = load('se_tr_tone_v2', '');
    if ([...$('t_tone').options].some(o => o.value === savedTone)) $('t_tone').value = savedTone;
    const savedStyle = load('se_tr_style', 'polite');
    $('t_style').value = [...$('t_style').options].some(o => o.value === savedStyle) ? savedStyle : 'polite';
    $('t_notes').value = load('se_tr_notes', '');

    $('t_model').addEventListener('change', e => save('se_tr_model_v2', e.target.value.trim()));
    $('t_depth').addEventListener('change', e => save('se_tr_depth', e.target.value));
    $('t_tone').addEventListener('change', e => save('se_tr_tone_v2', e.target.value.trim()));
    $('t_style').addEventListener('change', e => save('se_tr_style', e.target.value));
    $('t_notes').addEventListener('change', e => save('se_tr_notes', e.target.value.trim()));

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
        else drafts.qa = { q: $('t_ja').value, a: $('t_vi').value };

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
        $('t_style').classList.toggle('hidden', isQA);
        $('t_learn').classList.toggle('hidden', isQA);
        $('t_depth_wrap').classList.toggle('hidden', !isQA);
        $('t_depth_wrap').classList.toggle('flex', isQA);
        $('t_refs').classList.toggle('hidden', !isQA);
        $('t_hist_title').textContent = isQA ? 'Lịch sử hỏi đáp đang nhớ' : 'Ngữ cảnh đang nhớ';

        if (isQA) {
            $('t_ja').value = drafts.qa.q;
            $('t_vi').value = drafts.qa.a;
        } else {
            $('t_ja').value = drafts.tr.ja;
            $('t_vi').value = drafts.tr.vi;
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
        const styleRule = (SPEECH_STYLES[$('t_style').value] || SPEECH_STYLES.polite)[toVi ? 'vi' : 'ja'];
        return [
            `Biên dịch công sở cấp nước Nhật-Việt. Dịch ${toVi ? 'Nhật → Việt' : 'Việt → Nhật'}. Bối cảnh: ${$('t_tone').value}.`,
            styleRule,
            `Dịch tự nhiên, đúng ý, số liệu, đường kính (φ), tên riêng và xuống dòng. Không giải thích, không dùng dấu Markdown (** hay *). Chỉ trả về bản dịch.`,
            WATERWORKS_TOKYO_KB,
            notes ? `Ghi nhớ riêng:\n${notes}` : '',
            ex ? `Mẫu ưu tiên:\n${ex}` : '',
            hist ? `Ngữ cảnh trước:\n${hist}` : ''
        ].filter(Boolean).join('\n');
    }

    const DEPTH_CFG = {
        basic: {
            turns: 2, maxTokens: 450, think: 'minimal',
            rule: 'Mức CƠ BẢN: Trả lời CỰC NGẮN GỌN, đi thẳng vào đáp án đúng câu hỏi trong 1-4 dòng (tối đa ~70 từ). Không chào hỏi, không mở bài, không giải thích dài dòng, không thêm lời khuyên thừa.'
        },
        medium: {
            turns: 3, maxTokens: 900, think: 'minimal',
            rule: 'Mức TRUNG BÌNH: Trả lời gọn, trọng tâm bằng 4-7 gạch đầu dòng ngắn. Đi thẳng vào thông số/đáp án chính và 1-2 lưu ý thi công/nhập liệu/hoàn trả đường quan trọng. Không chào hỏi.'
        },
        deep: {
            turns: 4, maxTokens: 1800, think: 'low',
            rule: 'Mức CHUYÊN SÂU: Giải thích chi tiết kỹ thuật, thông số chuẩn (東京都水道局, 東京都建設局, JDPA, JWWA, Kubota, Kurimoto, Nichu), quy trình và các lưu ý thực tế ngoài công trường/hồ sơ. Không chào hỏi rườm rà.'
        }
    };

    function qaPrompt(depth) {
        const notes = $('t_notes').value.trim();
        return [
            `Kỹ sư cấp nước & hoàn trả đường tại Tokyo (chuẩn 東京都水道局, 東京都建設局, JDPA, JWWA, Kubota, Kurimoto, Nichu, Cosmo Koki). Ưu tiên chuyên sâu ống GX (80%), tiếp theo NS (15%) và K (5%), và quy chuẩn 本復旧 tại Tokyo.`,
            DEPTH_CFG[depth].rule,
            `Quy tắc bắt buộc: Trả lời tiếng Việt (trừ khi hỏi bằng tiếng Nhật), kèm thuật ngữ tiếng Nhật cần thiết trong ngoặc. KHÔNG dùng ký hiệu Markdown (**, *, #, \`), chỉ viết văn bản thuần và gạch đầu dòng bằng dấu "- ". Không bịa số liệu; nếu thông số phụ thuộc từng quận/công trình thì nói rõ cần đối chiếu giấy phép/catalog mới nhất.`,
            WATERWORKS_TOKYO_KB,
            notes ? `Ghi nhớ riêng:\n${notes}` : ''
        ].filter(Boolean).join('\n');
    }

    async function ask(model, body, signal, onChunk, allowStream = true, timeoutMs = 25000) {
        const useStream = allowStream && (active || !workerNoStream);
        const inner = new AbortController(), stop = () => inner.abort();
        signal.addEventListener('abort', stop);
        const limit = setTimeout(stop, timeoutMs);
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
                const out = cleanPlain(items.flatMap(x => x?.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('')).trim();
                if (!out) throw new Error('Không nhận được phản hồi.');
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
                        if (piece) { full += piece; onChunk(cleanPlain(full)); }
                    } catch (_) {}
                }
                if (done) break;
            }
            const out = cleanPlain(full).trim();
            if (!out) throw new Error('Không nhận được phản hồi.');
            onChunk(out);
            return out;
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
                    const out = await ask(models[i], JSON.stringify(payload), mine.signal, txt => {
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
        const depth = $('t_depth').value;
        const cfg = DEPTH_CFG[depth] || DEPTH_CFG.basic;
        const hasUrl = /https?:\/\//i.test(q);
        status(hasUrl ? 'Đang đọc link & trả lời…' : 'Đang trả lời…');

        try {
            const base = {
                systemInstruction: { parts: [{ text: qaPrompt(depth) }] },
                contents: [
                    ...qaHistory.slice(-cfg.turns).flatMap(h => [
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
                    const genCfg = { maxOutputTokens: cfg.maxTokens };
                    if (/^gemini-[34]/i.test(models[i])) {
                        const level = /^gemini-(3\.5|3\.6)-/i.test(models[i]) ? cfg.think : 'low';
                        genCfg.thinkingConfig = { thinkingLevel: level };
                    }
                    const payload = { ...base, generationConfig: genCfg };
                    if (hasUrl) payload.tools = [{ url_context: {} }];

                    const onChunk = txt => { if (mine === ctrl) $('t_vi').value = txt; };
                    let out;
                    try {
                        out = await ask(models[i], JSON.stringify(payload), mine.signal, onChunk, true, 30000);
                    } catch (err) {
                        if (payload.tools && [400, 403, 429].includes(err.status) && !mine.signal.aborted && mine === ctrl) {
                            delete payload.tools;
                            out = await ask(models[i], JSON.stringify(payload), mine.signal, onChunk, true, 30000);
                        } else {
                            throw err;
                        }
                    }
                    if (mine !== ctrl) return;
                    $('t_vi').value = out;
                    drafts.qa = { q, a: out };
                    qaHistory.push({ src: q, out });
                    qaHistory = qaHistory.slice(-12);
                    save('se_tr_qa_history', qaHistory);
                    render();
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
    $('t_clear_vi').onclick = () => { ctrl?.abort(); ctrl = null; $('t_vi').value = ''; dirty = null; status(''); $('t_vi').focus(); updateDirHint(); };
    $('t_new').onclick = () => {
        ctrl?.abort(); ctrl = null; dirty = null; status('');
        $('t_ja').value = $('t_vi').value = '';
        if (mode === 'qa') {
            qaHistory = []; save('se_tr_qa_history', qaHistory);
            drafts.qa = { q: '', a: '' };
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
